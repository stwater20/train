// node tools/test_freeway_worker.mjs   國道路況的重試、沿用上一份與過期，全程離線，時間加速一百倍
import { strict as assert } from 'node:assert';
import worker from '../workers/rail-live/worker.js';
import { withGate } from './tdx_mock.mjs';

const later = setTimeout, SPEED = 100;
globalThis.setTimeout = (fn,ms) => later(fn,ms / SPEED);
AbortSignal.timeout = ms => { const c = new AbortController(); later(() => c.abort(new Error('timeout')),ms / SPEED); return c.signal; };
let now = Date.parse('2026-12-26T09:00:00+08:00');
Date.now = () => now;

const good = () => new Response(`<UpdateTime>${new Date(now).toISOString()}</UpdateTime><LiveTraffic><SectionID>0001</SectionID><TravelSpeed>88</TravelSpeed><CongestionLevel>1</CongestionLevel></LiveTraffic>`);
const hang = (url,{signal}) => new Promise((_,no) => signal.addEventListener('abort',() => no(signal.reason)));
let calls, plan;
globalThis.fetch = (url,options) => { assert.match(url,/tisvcloud\.freeway\.gov\.tw/); calls++; return (plan.shift() || hang)(url,options); };

// 每個節點有自己的快取，共用同一個物件，與正式環境相同
const store = new Map(), hints = [], env = withGate({},store);
const get = env.TDX_GATE.get;
env.TDX_GATE.get = (id,options) => { hints.push([id,options?.locationHint]); return get(id); };
const cached = () => { const map = new Map(); return {async match(k) { return map.get(k.url)?.clone(); }, async put(k,v) { map.set(k.url,v); }}; };
const ask = async (nodeCache = cached(), bindings = env) => {
  globalThis.caches = {default:nodeCache};
  const r = await worker.fetch(new Request('https://rail-api.sectools.tw/layers/freeway',{headers:{origin:'https://train.sectools.tw'}}),bindings,{waitUntil(){}});
  return {status:r.status, retry:Number(r.headers.get('Retry-After')), body:await r.json()};
};
const run = (...steps) => { calls = 0; plan = steps; };
const settle = () => new Promise(r => later(r,200));

run(hang,hang);
let r = await ask();
assert.equal(r.status,503,'沒有上一份時照實回報失敗');
assert.equal(calls,2,'第一次逾時後重試一次');
assert.ok(r.retry <= 30);
assert.deepEqual(hints[0],['freeway','apac']);

run(good);
r = await ask();
assert.equal(calls,0,'剛失敗過先休息');
now += 31000;

run(hang,good);
r = await ask();
assert.equal(r.status,200); assert.equal(r.body.stale,undefined); assert.equal(r.body.items[0].speed,88);
assert.equal(calls,2,'第二次成功就用第二次');
const first = r.body.updated;

run();
r = await ask();
assert.equal(calls,0,'其他節點共用同一份，不重複抓'); assert.equal(r.body.updated,first);

now += 5 * 60000;
run(() => Promise.resolve(new Response('',{status:500})), () => Promise.reject(new Error('reset')));
r = await ask();
assert.equal(r.status,200); assert.equal(r.body.stale,true); assert.equal(r.body.updated,first,'抓不到就給上一份，時間照實標');
assert.equal(r.body.expires,undefined);

now += 31000;
run(hang,good);
const node = cached();
r = await ask(node);
assert.equal(r.body.stale,true,'來源太慢時先給上一份');
await settle();
now += 21000;
r = await ask(node);
assert.equal(r.body.stale,undefined,'背景抓到後換成新的'); assert.ok(r.body.updated > first);

now += 16 * 60000;
run(hang,hang);
r = await ask();
assert.equal(r.status,503,'超過 15 分鐘的舊資料不再使用');

now += 31000;
run(good);
const [a,b] = await Promise.all([ask(),ask()]);
assert.equal(calls,1,'同時來的訪客只抓一次'); assert.deepEqual(a.body,b.body);

run(good);
r = await ask(cached(),{});
assert.equal(r.status,200,'共用物件無法使用時由目前節點直接抓'); assert.equal(calls,1);
assert.ok(![...store.keys()].includes('usage'),'不計入 TDX 用量');
console.log('Freeway retries, shared copy, stale fallback and expiry OK');
