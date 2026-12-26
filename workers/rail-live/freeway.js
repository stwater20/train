// 高公局即時路況。來源在台灣，從遠方節點連線常常逾時，所以由放在亞太區的共用物件統一抓取。
// 抓不到時先回上一份並標上 stale，超過 KEEP 就不再使用。
const SOURCE = 'https://tisvcloud.freeway.gov.tw/history/motc20/LiveTraffic.xml';
const FRESH = 55000, REST = 30000, KEEP = 15 * 60000;
const TRIES = [5000, 7500];     // 兩次合計要短於網頁的 15.5 秒
const PATIENCE = 3500;          // 手上有上一份時，最多讓訪客等這麼久

export const num = x => x == null || x === '' || !Number.isFinite(+x) ? null : +x;
export function time(value) {
  if (!value) return null;
  const s = String(value).replaceAll('/', '-').replace(' ', 'T');
  return Date.parse(/[Zz]|[+-]\d\d:?\d\d$/.test(s) ? s : s + '+08:00') || null;
}

// 高公局標準 XML。只接受路段編號與數字欄位，不轉送標記。
function parse(xml) {
  const updated = time(xml.match(/<UpdateTime>([^<]+)<\/UpdateTime>/)?.[1]);
  const items = [];
  for (const [,row] of xml.matchAll(/<LiveTraffic>([\s\S]*?)<\/LiveTraffic>/g)) {
    const id = row.match(/<SectionID>(\d+)<\/SectionID>/)?.[1];
    const speed = num(row.match(/<TravelSpeed>(-?\d+)<\/TravelSpeed>/)?.[1]);
    const level = num(row.match(/<CongestionLevel>(-?\d+)<\/CongestionLevel>/)?.[1]);
    const seconds = num(row.match(/<TravelTime>(-?\d+)<\/TravelTime>/)?.[1]);
    const at = time(row.match(/<DataCollectTime>([^<]+)<\/DataCollectTime>/)?.[1]) || updated;
    if (id && level != null) items.push({ id, speed, level, seconds, at });
  }
  if (!updated || !items.length) throw new Error('invalid traffic feed');
  return { source:'NFB', updated, items };
}

export async function readFreeway(tries = TRIES) {
  let error;
  for (const wait of tries) {
    try {
      const res = await fetch(SOURCE, {cache:'no-store', signal:AbortSignal.timeout(wait)});
      if (!res.ok) throw new Error(String(res.status));
      return parse(await res.text());
    } catch (e) { error = e; }
  }
  throw error;
}

export class Freeway {
  constructor(kv) { this.kv = kv; }
  async get() {
    const now = Date.now(), good = this.kv.get('freeway');
    if (good?.exp > now) return {...good.data, expires:good.exp};
    const usable = good && now - good.data.updated < KEEP;
    const old = () => ({...good.data, stale:true, expires:Date.now() + 20000});
    // 剛失敗過就先休息，不追著來源重試
    if (this.rest > now) {
      if (usable) return old();
      throw Object.assign(new Error('resting'), {retry:Math.ceil((this.rest - now) / 1000)});
    }
    this.pending ||= readFreeway().then(data => {
      const exp = Date.now() + FRESH;
      this.kv.put('freeway', {data, exp});
      return {...data, expires:exp};
    }).catch(error => {
      this.rest = Date.now() + REST;
      throw Object.assign(error, {retry:REST / 1000});
    }).finally(() => { this.pending = null; });
    if (!usable) return this.pending;
    let timer;
    const slow = new Promise(resolve => { timer = setTimeout(() => resolve(old()), PATIENCE); });
    try { return await Promise.race([this.pending.catch(old), slow]); } finally { clearTimeout(timer); }
  }
}
