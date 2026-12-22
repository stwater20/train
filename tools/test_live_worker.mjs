// node tools/test_live_worker.mjs [optional live data folder]
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import worker from '../workers/rail-live/worker.js';

import {withGate} from './tdx_mock.mjs';
const env=withGate({TDX_CLIENT_ID:'test',TDX_CLIENT_SECRET:'test'});
const fixture = process.argv[2];
const map = new Map();
globalThis.caches = { default: {
  async match(req) { return map.get(req.url)?.clone(); },
  async put(req,res) { map.set(req.url, res); },
} };
let calls = 0;
const date = '2026-12-20T12:00:00+08:00';
globalThis.fetch = async url => {
  calls++;
  if (url.endsWith('token')) return Response.json({access_token:'test'});
  if (url.includes('freeway.gov.tw')) return new Response(fixture ? readFileSync(fixture + '/LiveTraffic.xml') :
    '<UpdateTime>' + date + '</UpdateTime><LiveTraffic><SectionID>0001</SectionID><TravelSpeed>0</TravelSpeed><CongestionLevel>5</CongestionLevel></LiveTraffic>');
  if (url.includes('GetBusData')) return new Response(fixture ? readFileSync(fixture + '/GetBusData.gz-blobbus') :
    gzipSync(JSON.stringify({EssentialInfo:{UpdateTime:date}, BusInfo:[
      {RouteID:'123',BusID:'A-123',GoBack:'0',DutyStatus:'1',Longitude:'121.43',Latitude:'24.82',Speed:'0',DataTime:'2026-12-20 12:00:00'},
      {RouteID:'123',BusID:'B-123',DutyStatus:'2',Longitude:'121.43',Latitude:'24.82',DataTime:date}
    ]})));
  if (url.includes('/City/Taichung')) return Response.json([{RouteID:'42',RouteName:{Zh_tw:'42路'},PlateNumb:'C-123',GPSTime:date,BusPosition:{PositionLat:24.1,PositionLon:120.6},Speed:20}]);
  if (url.includes('/InterCity')) return new Response('',{status:429});
  if (url.includes('/Metro/LiveBoard/')) return new Response('',{status:429});
  if (url.includes('/Rail/TRA/TrainLiveBoard')) return Response.json({TrainLiveBoards:[]});
  throw new Error('unexpected URL ' + url);
};
const get = (p,method='GET') => worker.fetch(new Request('https://rail-api.sectools.tw/' + p, {method, headers:{origin:'https://train.sectools.tw'}}),
  env, {waitUntil(){}});
assert.equal((await get('layers/bus/Nowhere')).status,404);
assert.equal((await get('layers/bus/Taipei','POST')).status,405);
const [a,b] = await Promise.all([get('layers/bus/Taipei'),get('layers/bus/Taipei?ignored=1')]);
const bus = await a.json();
assert.deepEqual(bus,await b.json());
assert.equal(calls,1);
assert.equal(a.headers.get('Access-Control-Allow-Origin'),'https://train.sectools.tw');
const freeway = await (await get('layers/freeway')).json();
if (fixture) {
  assert.ok(freeway.items.length>400 && bus.items.length>200);
} else {
  assert.equal(bus.items.length,1);
  assert.equal(bus.items[0].at,Date.parse(date));
  assert.equal(bus.items[0].speed,0);
  assert.equal(bus.items[0].dir,0);
  assert.equal(freeway.items[0].speed,0);
}
assert.equal((await (await get('layers/bus/Taichung')).json()).items[0].line,'42路');
const before = calls;
const [tra,second] = await Promise.all([get('v3/Rail/TRA/TrainLiveBoard'),get('v3/Rail/TRA/TrainLiveBoard')]);
assert.ok((await tra.json()).TrainLiveBoards);
assert.equal(second.status,200);
assert.equal(calls,before+1);
const limit = await get('v2/Rail/Metro/LiveBoard/TRTC');
assert.equal(limit.status,429);
assert.equal((await limit.json()).status,429);
assert.ok(+limit.headers.get('Retry-After') >= 119);
assert.equal((await get('v2/Rail/Metro/LiveBoard/TRTC')).status,429);
assert.equal((await (await get('layers/bus/InterCity')).json()).status,429);
assert.equal(calls,before+2,'a throttled feed must not be retried immediately');
console.log('Worker tests OK. Buses:', bus.items.length, 'Freeway sections:',freeway.items.length);
