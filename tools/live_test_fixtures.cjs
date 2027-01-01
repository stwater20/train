// 將 --offline 加到測試指令，使用與 /live/ 相同版本的 maplibre-gl@4.7.1。
// 可安裝於 NODE_PATH 或設定 MAPLIBRE_DIST 指向本機 dist 目錄。
'use strict';
const {join,dirname} = require('node:path');
const {gzipSync} = require('node:zlib');
const args = process.argv.slice(2);
const offline = args.includes('--offline');
const [base = 'http://127.0.0.1:8128', screenshots] = args.filter(x => x !== '--offline');
if (offline && !['127.0.0.1','localhost','[::1]'].includes(new URL(base).hostname)) {
  throw new Error('--offline requires a local server');
}
const dist = offline && (process.env.MAPLIBRE_DIST || dirname(require.resolve('maplibre-gl/dist/maplibre-gl.js')));

// 雙北兩個壓縮檔，含一輛跨市重複回報及過期、未出勤資料。
function buses(city, date) {
  const routes = require('../live/bus-routes.json')[city];
  const first = Object.keys(routes)[0];
  const info = {UpdateTime:date+' 10:00:00'};
  const row = {RouteID:first,DutyStatus:1,BusStatus:0,GoBack:0,Speed:25,DataTime:info.UpdateTime,
    Longitude:121.51,Latitude:25.05};
  const rows = Array.from({length:6},(_,i) => ({...row,BusID:city+'-'+i,Longitude:121.51+i*0.01}));
  if (city === 'Taipei') rows[0].RouteID = Object.keys(routes).find(k=>routes[k][0]==='652');
  else rows.push({...row,BusID:'Taipei-0',DataTime:date+' 09:59:00'});
  rows.push({...row,BusID:'stale',DataTime:date+' 09:54:00'},{...row,BusID:'off-duty',DutyStatus:0});
  return gzipSync(JSON.stringify({EssentialInfo:info,BusInfo:rows}));
}
function status(at,date) {
  const row = fields => ({now:{state:'ok',at,...fields},days:{[date]:{n:2,ok:2}}});
  return {at,rows:{
    site:row({checks:{home:true,map:true,net:true}}),tra:row({normal:true}),thsr:row({normal:true}),trtc:row({normal:true}),
    delay:row({timeAt:at,total:16,late:1,major:0,top:[{no:'176',min:4,station:'板橋'}]}),
    arrivals:row({timeAt:at,total:2,counts:{板南線:2}}),traDay:row({date}),thsrDay:row({date})
  }};
}
async function setupOffline(page,{initialize=true}={}) {
  const {date} = require('../live/timetable.json');
  const at = Date.parse(date+'T10:00:00+08:00');
  const origin = new URL(base).origin;
  if(initialize)await page.addInitScript(start=>{
    Date.now=()=>start+Math.floor(performance.now());
    sessionStorage.setItem('live-opening-seen','1');
  },at);
  // 不允許漏接的請求送到正式站，包括圖磚、廣告及其他 API。
  await page.route('**/*',r=>{
    const u = new URL(r.request().url()), path = u.pathname;
    if (u.origin === origin) return r.continue();
    if (u.hostname === 'rail-api.sectools.tw') {
      if (path === '/status') return r.fulfill({json:status(at,date)});
      if (path === '/layers/freeway') {
        const sections = Object.keys(require('../live/freeways.json'));
        const items = sections.map((id,i)=>({id,at,speed:i%2 ? 85:25,level:i%2 ? 1:4,seconds:100}));
        return r.fulfill({json:{source:'NFB',updated:at,items}});
      }
      if (path.endsWith('/TrainLiveBoard')) return r.fulfill({json:{TrainLiveBoards:[],UpdateTime:new Date(at).toISOString()}});
      return r.fulfill({json:[]});
    }
    if (u.hostname==='tcgbusfs.blob.core.windows.net' && path.endsWith('/GetBusData.gz')) {
      return r.fulfill({body:buses(path.startsWith('/blobbus/')?'Taipei':'NewTaipei',date),contentType:'application/gzip'});
    }
    if (/\/maplibre-gl\.(js|css)$/.test(path)) return r.fulfill({path:join(dist,path.split('/').at(-1))});
    if (u.hostname==='tiles.openfreemap.org' && path==='/planet') {
      return r.fulfill({json:{tilejson:'3.0.0',tiles:[u.origin+'/{z}/{x}/{y}.pbf'],maxzoom:1}});
    }
    if (path.endsWith('.pbf')) return r.fulfill({body:'',headers:{'access-control-allow-origin':'*'}});
    return r.abort();
  });
}
module.exports = {base,screenshots,offline,setupOffline};
