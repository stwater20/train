// Fixed stations from live/net.json and tools/data/japan-map.json. No device
// coordinates, navigation parameters or scene time are used for the forecast.
const stations = {
  hualien:   ['23.993', '121.601', 8, '花蓮站', 'Hualien Station', '花蓮駅'],
  taipei:    ['25.048', '121.517', 8, '臺北站', 'Taipei Station', '台北駅'],
  kaohsiung: ['22.639', '120.303', 8, '高雄站', 'Kaohsiung Station', '高雄駅'],
  tokyo:     ['35.681', '139.767', 9, '東京站', 'Tokyo Station', '東京駅'],
  kamakura:  ['35.319', '139.550', 9, '鎌倉站', 'Kamakura Station', '鎌倉駅']
};
const HOUR = 3600000, prefix = 'rail:lofi:forecast:v1:', memory = new Map(), pending = new Map();
const hour = ms => Math.floor(ms/HOUR)*HOUR;
const plausible = value => Number.isFinite(value) && value >= -100 && value <= 80;
const validTime = ms => Number.isFinite(ms) && ms < 8.64e15-9*HOUR; // Allow formatting at UTC+9.

function read(key) {
  let record = memory.get(key);
  try {
    const saved = JSON.parse(localStorage.getItem(prefix+key));
    if (validTime(saved?.until) && (!record || saved.until > record.until)) record=saved;
  } catch {} // Private browsing can disable local storage.
  return record?.until > Date.now() ? record : null;
}
function save(key, record) {
  memory.set(key,record);
  try { localStorage.setItem(prefix+key,JSON.stringify(record)); } catch {}
}
function stored(city) {
  const entry=read(city), backoff=read('cooldown');
  if (entry?.rows || !backoff) return entry;
  return !entry || entry.until < backoff.until ? backoff : entry;
}

async function fetchStation(city) {
  // Recheck after acquiring a cross-tab lock. A different tab may have just
  // refreshed this station or received a service-wide Retry-After.
  if (stored(city) || document.hidden || !navigator.onLine) return;
  const [lat,lon]=stations[city];
  const url='https://api.met.no/weatherapi/locationforecast/2.0/compact?lat='+lat+'&lon='+lon;
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),6000);
  try {
    const response=await fetch(url,{
      signal:controller.signal,credentials:'omit',referrerPolicy:'origin',redirect:'error'
    });
    if (!response.ok) {
      const {status}=response, retry=response.headers.get('Retry-After');
      const at=/^\d+$/.test(retry) ? Date.now()+Number(retry)*1000 : Date.parse(retry);
      let until=Date.now()+(status===429 ? 15 : 1)*60000;
      if (validTime(at)) until=Math.max(until,at);
      save([429,503].includes(status)?'cooldown':city,{until});
      return;
    }
    const {properties}=await response.json(), unit=properties.meta?.units?.air_temperature;
    if (unit && unit!=='celsius') throw Error('Unexpected temperature unit');
    const fetched=Date.now(), start=hour(fetched), rows={};
    // A one-hour cache can straddle the next local hour. Never substitute a
    // later forecast for a missing reading at the current hour.
    for (const step of properties.timeseries) {
      const time=Date.parse(step?.time), temp=step?.data?.instant?.details?.air_temperature;
      if ((time===start || time===start+HOUR) && plausible(temp)) rows[time]=temp;
    }
    if (!plausible(rows[start])) throw Error('Missing forecast for this hour');
    const updated=Date.parse(properties.meta?.updated_at);
    const expires=Date.parse(response.headers.get('Expires'));
    const until=validTime(expires) ? Math.max(fetched+HOUR,expires) : fetched+HOUR;
    save(city,{rows,fetched,updated:Number.isFinite(updated)?updated:null,until});
  } catch {
    // A device going offline should not prevent a retry on reconnect.
    if (navigator.onLine) save(city,{until:Date.now()+60000});
  } finally { clearTimeout(timeout); }
}

function load(city) {
  if (!pending.has(city)) {
    const run=()=>fetchStation(city);
    const request=navigator.locks ? navigator.locks.request(prefix+city,run).catch(run) : run();
    pending.set(city,request.finally(()=>pending.delete(city)));
  }
  return pending.get(city);
}

export function weather(root,lang) {
  const index=lang==='en'?1:lang==='ja'?2:0;
  const t=(...labels)=>labels[index];
  let city, timer, turn=0;
  function show(value,label) {
    root.textContent=value;
    root.title=label;
    root.setAttribute('aria-label',label);
  }
  function refresh() {
    clearTimeout(timer);
    const current=++turn;
    if (!city || document.hidden) return;
    const key=city, station=stations[key], offset=station[2], name=station[3+index];
    const clock=ms=>new Date(ms+offset*HOUR).toISOString().slice(5,16).replace('-','/').replace('T',' ');
    const now=Date.now(), start=hour(now), data=stored(key), offline=!navigator.onLine;
    const forecast=name+' · '+t('此時預報','Hourly forecast','現在の予報')+' '+clock(start)+' UTC+'+offset;
    const off=t('離線','Offline','オフライン');
    if (data) {
      const temp=data.rows?.[start];
      if (plausible(temp) && Number.isFinite(data.fetched) && data.fetched<=now && now-data.fetched<HOUR) {
        const value=Math.round(temp)+'°C';
        const label=Number.isFinite(data.updated) && data.updated>0 && data.updated<=now
          ? t('預報更新 ','Updated ','予報更新 ')+clock(data.updated)
          : t('讀取於 ','Fetched ','取得 ')+clock(data.fetched);
        show(value,forecast+' · '+value+' · '+label+(offline?' · '+off:''));
      } else {
        const retry=t('下次查詢 ','Next check ','次の取得 ')+clock(data.until);
        show('—',forecast+' · '+t('暫無資料','Unavailable','データなし')+' · '+(offline?off:retry));
      }
      // Only two relevant events: the hour rolls over or the cache expires.
      timer=setTimeout(refresh,Math.max(1,Math.min(start+HOUR,data.until)-now));
      return;
    }
    if (offline) {show('—',forecast+' · '+off);return;}
    show('…',forecast+' · '+t('讀取中','Loading','取得中'));
    // Skip intermediate stations when cycling quickly through backgrounds.
    timer=setTimeout(async()=>{
      await load(key);
      if (turn===current) refresh();
    },250);
  }
  document.addEventListener('visibilitychange',refresh);
  for (const event of ['online','offline','pageshow']) window.addEventListener(event,refresh);
  window.addEventListener('storage',event=>{
    if (event.key===prefix+city || event.key===prefix+'cooldown') refresh();
  });
  return next=>{
    city=typeof next==='string' && Object.hasOwn(stations,next) ? next : null;
    if (!city) show('—',t('未選擇車站','No station selected','駅が選択されていません'));
    refresh();
  };
}
