// A 31-slot ring in the shared SQLite object. One slot is today's partial day.
// Only a train number, report time and delay are retained. No client input or
// extra TDX queries are used to build this sample.
import {time} from './freeway.js';

const DAY=86400000, TW=8*3600000, WINDOW=30;
const dayIndex=at=>Math.floor((at+TW)/DAY);
const date=index=>new Date(index*DAY).toISOString().slice(0,10);
const slot=index=>'delay-v1:'+index%(WINDOW+1);
const valid=(at,now)=>at>now-300000 && at<=now+120000 && dayIndex(at)===dayIndex(now);

export function recordDelays(kv,body,now) {
  const data=JSON.parse(new TextDecoder().decode(body));
  const stamp=time(data.UpdateTime);
  if(!valid(stamp,now)||!Array.isArray(data.TrainLiveBoards)||!data.TrainLiveBoards.length)return;
  const index=dayIndex(now), key=slot(index), old=kv.get(key);
  const runs=old?.index===index?old.runs:{};
  let changed=false;
  for(const row of data.TrainLiveBoards) {
    const no=String(row?.TrainNo), delay=String(row?.DelayTime);
    if(!/^\d{1,6}$/.test(no)||!/^\d{1,4}$/.test(delay))continue;
    const at=row.UpdateTime?time(row.UpdateTime):stamp;
    if(!valid(at,now)||at<=runs[no]?.[0])continue;
    runs[no]=[at,Number(delay)];
    changed=true;
  }
  if(changed)kv.put(key,{index,runs});
}

// Recompute once per Taiwan date, then serve a common summary for every train.
export function delayHistory(kv,now) {
  const today=dayIndex(now);
  const cached=kv.get('delay-summary-v1');
  if(cached?.to===date(today-1))return cached;
  const runs={};
  for(let i=today-WINDOW;i<today;i++){
    const row=kv.get(slot(i));
    if(row?.index!==i)continue;
    for(const [no,[,minutes]] of Object.entries(row.runs)){
      const sample=runs[no]??={days:0,onTime:0,avg:0};
      sample.days++;
      if(minutes<3)sample.onTime++;
      sample.avg+=minutes;
    }
  }
  for(const item of Object.values(runs))item.avg=Math.round(10*item.avg/item.days)/10;
  const result={from:date(today-WINDOW),to:date(today-1),runs};
  kv.put('delay-summary-v1',result);
  return result;
}
