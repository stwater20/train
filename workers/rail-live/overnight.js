// A compact copy for 00:00–04:00 Taiwan time. Keep the complete stop list so
// clients can place a report before midnight on the right side of the rollover.
export const overnightKey = (sys,date) => 'overnight-v1-'+sys+'-'+date;
export const overnightExpiry = date => Date.parse(date+'T04:00:00+08:00')+86400000;

const suspended = row => Number(row?.SuspendedFlag)>0;
const time = value => typeof value==='string' && /^(?:[01]\d|2[0-9]):[0-5]\d(?::[0-5]\d)?$/.test(value);
const name = value => typeof value?.Zh_tw==='string' ? value.Zh_tw : '';

function packStops(list){
  const stops=[];
  let end=0;
  for(const s of list){
    if(suspended(s))continue;
    const arr=s?.ArrivalTime||s?.DepartureTime, dep=s?.DepartureTime||arr;
    if(!/^\d{4}$/.test(s?.StationID)||!time(arr)||!time(dep))return null;
    for(const clock of [arr,dep]){
      let at=Number(clock.slice(0,2))*60+Number(clock.slice(3,5));
      if(at<end-720)at+=1440; // e.g. 23:58 → 00:02, but not a small backward error
      if(at<end)return null;
      end=at;
    }
    stops.push([String(s.StationID),arr,dep]);
  }
  return stops.length>=2 ? {stops,end} : null;
}

// Same wire format as railData.unpack. A valid schedule with zero applicable
// trains (common on THSR) is different from a missing or wrong-day schedule.
export function overnightTimetable(sys,date,raw){
  const rail=sys==='tra', list=rail?raw?.TrainTimetables:raw;
  if((!rail&&sys!=='thsr')||!Array.isArray(list)||(rail&&raw.TrainDate!==date))
    throw Error('invalid daily timetable');
  const rows=[], seen=new Set();
  let valid=false;
  for(const t of list){
    if(!t||(!rail||t.TrainDate!=null)&&t.TrainDate!==date)continue;
    const info=rail?t.TrainInfo:t.DailyTrainInfo;
    const no=String(info?.TrainNo);
    if(!/^\d{1,6}$/.test(no)||seen.has(no)||!Array.isArray(t.StopTimes))continue;
    if(suspended(t)||suspended(info))continue;
    const packed=packStops(t.StopTimes);
    if(!packed)continue;
    valid=true;
    // A late TRA service may depart after midnight solely due to a delay.
    if(packed.end<(rail?20:24)*60)continue;
    seen.add(no);
    const first=t.StopTimes[0],last=t.StopTimes.at(-1);
    rows.push([no,String(info.TrainTypeCode||''),name(info.TrainTypeName),info.Direction,
      suspended(first)?'':name(info.StartingStationName),suspended(last)?'':name(info.EndingStationName),
      packed.stops]);
  }
  if(!valid)throw Error('empty daily timetable');
  return {date,rows};
}
