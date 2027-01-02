/* Progressive enhancement. All stops, directions and game links are in the HTML. */
'use strict';
const guideLanguage=window.railLocale||{lang:'zh-Hant',tr:x=>x,path:x=>x};
const say=(zh,en,ja)=>({en,ja}[guideLanguage.lang]??zh);
const stopText=n=>say(n+' 站',n+(n===1?' stop':' stops'),n+'駅');
const loopLabel=dir=>dir==='cw'?say('順行','Clockwise','時計回り'):say('逆行','Counterclockwise','反時計回り');
const el=(tag,cls,...kids)=>{ const node=document.createElement(tag); if(cls) node.className=cls; node.append(...kids.filter(k=>k!=null&&k!==false)); return node; };
// 淺色／深色：跟首頁、即時地圖共用 localStorage theme
(()=>{
  const b=document.querySelector('#themeBtn'); if(!b) return;
  const sun='<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  const moon='<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/></svg>';
  const root=document.documentElement, paint=()=>{const l=root.dataset.theme==='light'; b.innerHTML=l?moon:sun; document.querySelector('meta[name=theme-color]').content=l?'#f4f6f8':'#0b1016';};
  b.onclick=()=>{root.dataset.theme=root.dataset.theme==='light'?'dark':'light'; try{localStorage.setItem('theme',root.dataset.theme)}catch(e){} paint();};
  paint();
})();

// ---- 車站索引：站名、站碼、別名、附近景點 ----
const squash=s=>s.toLowerCase().replace(/臺/g,'台').replace(/[\s\-–'’.]/g,'');
const metroPlaces=new Map();
for(const [key,line] of Object.entries(METRO.lines)){
  for(const code of new Set(line.services.flat())){
    const [name,id]=METRO.stops[code];
    if(!metroPlaces.has(name)) metroPlaces.set(name,{name,id,codes:[],open:false,path:'/metro/station/'+id+'/',spot:METRO.spots[name]});
    const place=metroPlaces.get(name);
    place.codes.push({code,key});
    if(!line.planned) place.open=true;
  }
}
const placeById=id=>[...metroPlaces.values()].find(p=>p.id===id)||[...metroPlaces.values()].find(p=>p.codes.some(c=>c.code.toLowerCase()===String(id).toLowerCase()));
// 輸入「台北車站」「台北車站站」「R10」「Taipei Main」都要找得到
function placeRank(place,q){
  const names=[place.name,METRO.aliases?.[place.name]||''].map(squash), codes=place.codes.flatMap(c=>[c.code,...c.code.split('/')]).map(squash);
  if(names.includes(q)||codes.includes(q)) return 0;
  if(names.some(n=>n.startsWith(q))) return 1;
  if(names.some(n=>n.includes(q))||codes.some(c=>c.startsWith(q))) return 2;
  if(place.spot&&[place.spot.place,place.spot.title].some(t=>squash(t).includes(q))) return 3;
  return 9;
}
const placeNames=new Set([...metroPlaces.keys()].map(squash));
function wanted(text){
  const q=squash(text);
  return q.length<2||placeNames.has(q)?q:q.replace(/(?<!車)站$|駅$|station$/,'')||q;
}
function findPlaces(text,open){
  const q=wanted(text);
  if(!q) return [];
  return [...metroPlaces.values()].filter(p=>!open||p.open).map(p=>[placeRank(p,q),p]).filter(r=>r[0]<9)
    .sort((a,b)=>a[0]-b[0]).map(r=>r[1]);
}
const exactPlace=(text,open)=>findPlaces(text,open).find(p=>placeRank(p,wanted(text))===0);
const lineBadge=(key,label)=>{
  const badge=el('b','badge'+(METRO.lines[key].dark?' dark':''),label||METRO.lines[key].badge);
  badge.style.setProperty('--route',METRO.lines[key].color);
  return badge;
};
const codeBadges=place=>el('span','codes',...[...new Map(place.codes.filter(c=>!METRO.lines[c.key].planned||!place.open).map(c=>[c.code,c])).values()].map(c=>lineBadge(c.key,c.code)));

// 只存在這台裝置：最近查過的起訖、收藏的車站
const store={
  get(key){ try{ const v=JSON.parse(localStorage.getItem(key)); return Array.isArray(v)?v:[]; }catch{ return []; } },
  set(key,v){ try{ localStorage.setItem(key,JSON.stringify(v)); }catch{} }
};

(()=>{
  const input=document.querySelector('#lookup'), results=document.querySelector('#results');
  document.addEventListener('keydown',e=>{
    const goal=input||document.querySelector('#destination');
    if(goal&&e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.target.matches('input,select,textarea')){ e.preventDefault(); goal.focus(); }
  });
  if(input){
    const lines=Object.entries(METRO.lines).map(([key,line])=>({key,line,names:[line.name,line.badge,line.alias].map(squash)}));
    function update(){
      const q=wanted(input.value);
      results.replaceChildren();
      results.hidden=!q;
      if(!q) return;
      for(const {key,line} of lines.filter(l=>l.names.some(n=>n===q||n.includes(q)&&q.length>1))){
        const link=el('a','',lineBadge(key),line.name,el('small','',line.planned?guideLanguage.tr('規劃中'):line.alias));
        link.href=guideLanguage.path('/metro/'+key+'/');
        results.append(link);
      }
      const via=Object.entries(METRO.lines).find(([,line])=>line.services.some(path=>path.some(c=>squash(c)===q)));
      for(const place of findPlaces(input.value).slice(0,40)){
        const link=el('a','',place.name,placeRank(place,q)===3?el('small','',place.spot.title):codeBadges(place));
        link.href=guideLanguage.path(place.path)+(via&&place.codes.some(c=>c.key===via[0])?'#'+via[0]:'');
        results.append(link);
      }
      if(!results.childElementCount) results.textContent=say('查無相符的站名、路線或景點。','No matching stations, lines or places.','該当する駅・路線・スポットがありません。');
    }
    input.oninput=input.onfocus=update;
    const box=input.closest('.lookup');
    box.hidden=false;
    box.addEventListener('keydown',e=>{
      if(e.isComposing) return;
      const links=[...results.querySelectorAll('a')], at=links.indexOf(document.activeElement);
      if(e.key==='Escape'){ input.focus(); results.hidden=true; }
      else if(e.key==='Enter'&&e.target===input){ e.preventDefault(); links[0]?.click(); }
      else if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        e.preventDefault();
        (links[at+(e.key==='ArrowDown'?1:-1)]||(e.key==='ArrowUp'?input:links.at(-1)))?.focus();
      }
    });
    box.addEventListener('focusout',e=>{ if(!box.contains(e.relatedTarget)) results.hidden=true; });
  }
  // 路線切換列：目前這條線捲到看得見的位置
  const here=document.querySelector('.line-nav [aria-current]');
  if(here) here.parentElement.scrollLeft=here.offsetLeft-here.parentElement.clientWidth/2+here.offsetWidth/2;
  const sign=document.querySelector('.station-sign');
  if(sign){
    const tabs=[...sign.querySelectorAll('[data-line]')];
    const current=()=>tabs.find(t=>t.hash===location.hash||'#'+t.dataset.line===location.hash)||tabs[0];
    const show=active=>{
      sign.style.setProperty('--route',METRO.lines[active.dataset.line].color);
      for(const tab of tabs) tab.setAttribute('aria-current',tab===active);
      for(const near of sign.querySelectorAll('[data-near]')) near.hidden=near.dataset.near!==active.dataset.line;
      for(const view of document.querySelectorAll('.directions')) view.hidden='#'+view.id!==active.hash;
    };
    tabs.forEach(tab=>tab.onclick=event=>{
      if(event.metaKey||event.ctrlKey||event.shiftKey) return;
      event.preventDefault();
      history.replaceState(null,'','#'+tab.dataset.line);
      show(tab);
    });
    show(current());
    // Jumping to the local walks must not reset a transfer station's active line.
    window.addEventListener('hashchange',()=>{if(location.hash!=='#discover')show(current());});
  }
  const star=document.querySelector('#keep');
  if(star){
    const id=star.dataset.station, label=star.querySelector('span');
    const paint=()=>{
      const on=store.get('metroKept').includes(id);
      star.setAttribute('aria-pressed',on);
      label.textContent=on?say('已收藏','Saved','保存済み'):say('收藏車站','Save station','駅を保存');
    };
    star.hidden=false;
    star.onclick=()=>{
      const kept=store.get('metroKept');
      store.set('metroKept',kept.includes(id)?kept.filter(x=>x!==id):[id,...kept].slice(0,12));
      paint();
    };
    paint();
  }
  const forms=[...document.querySelectorAll('.choose')];
  if(forms.length>1){
    const tabs=document.querySelector('.branches');
    tabs.hidden=false;
    function use(index){
      for(const button of tabs.children) button.setAttribute('aria-pressed',Number(button.dataset.service)===index);
      forms.forEach((form,i)=>form.hidden=i!==index);
    }
    for(const button of tabs.children) button.onclick=()=>use(Number(button.dataset.service));
    use(0);
  }
  for(const form of forms){
    const {start,end,dir,line}=form.elements;
    form.querySelector('.swap').onclick=()=>{
      [start.value,end.value]=[end.value,start.value];
      if(dir)dir.value=dir.value==='cw'?'ccw':'cw';
      form.onchange();
    };
    form.onchange=()=>{
      if(dir){
        const key=line.value, path=METRO.lines[key].services[0], i=start.selectedIndex, j=end.selectedIndex;
        for(const input of dir){
          const trip=metroLoop(path,i,j,input.value);
          const next=METRO.stops[path[trip.at(1)]][0];
          input.parentElement.querySelector('small').textContent='→ '+next;
          if(input.checked)form.querySelector('output').textContent=i===j?
            say('環行一圈','Full loop','一周'):stopText(trip.stops);
        }
        return;
      }
      const count=Math.abs(start.selectedIndex-end.selectedIndex);
      end.setCustomValidity(count?'':guideLanguage.tr('請選擇不同的起點和終點。'));
      form.querySelector('output').textContent=count?({en:count+(count===1?' stop':' stops'),ja:count+'駅'}[guideLanguage.lang]||'行駛 '+count+' 站'):'請選不同車站';
    };
    form.onchange();
  }
})();

// ---- 時間與票價：只用臺北捷運公司公開的數字，沒有的路線不估 ----
const TRTC=['br','r','r22a','g','g03a','o','bl'];
function rideSeconds(key,service,i,j,dir){
  const data=typeof METRO_TIME==='object'&&METRO_TIME.rides[key]?.[service];
  if(!data) return null;
  if(METRO.lines[key].loop){
    const path=METRO.lines[key].services[service];
    if(!dir)return Math.min(rideSeconds(key,service,i,j,'cw'),rideSeconds(key,service,i,j,'ccw'));
    const trip=metroLoop(path,i,j,dir);
    let seconds=0;
    // The two timing rows use the same edge index, including the closing edge.
    for(let k=0;k<trip.stops;k++)seconds+=trip.forward?data[0][trip.at(k)]:data[1][trip.at(k+1)];
    return seconds;
  }
  const [run,dwell]=data;
  let sum=0;
  for(let k=Math.min(i,j);k<Math.max(i,j);k++) sum+=run[k]+(k>Math.min(i,j)?dwell[k]:0);
  return sum;
}
function metroFare(from,to){
  const order=METRO_TIME.order, n=order.length;
  const a=order.indexOf(metroPlaces.get(from).id), b=order.indexOf(metroPlaces.get(to).id);
  if(a<0||b<0||a===b) return null;
  const [i,j]=a<b?[a,b]:[b,a];
  const full=(Number(METRO_TIME.fares[i*(2*n-i-1)/2+j-i-1])+4)*5;
  return {full,half:full*.4};
}
const inMinutes=sec=>Math.max(1,Math.round(sec/60));
const minuteText=m=>say('約 '+m+' 分','about '+m+' min','約'+m+'分');
const changeText=n=>n?say('轉乘 '+n+' 次',n+(n===1?' change':' changes'),'乗換 '+n+'回'):say('不用轉乘','Direct','乗換なし');

// Each ride edge is one uninterrupted trip on a single service. A transfer is
// necessary even when two branches share a colour. Costs are seconds: official run,
// dwell and transfer-walk times where they exist. Other lines use a rough figure that
// only ranks the options and is never shown.
function routeGraph(){
  const graph=new Map();
  function add(from,to,edge){
    const name=METRO.stops[from][0];
    if(!graph.has(name)) graph.set(name,[]);
    graph.get(name).push({from,to,name:METRO.stops[to][0],...edge});
  }
  for(const [key,line] of Object.entries(METRO.lines)){
    if(line.planned) continue;
    line.services.forEach((path,service)=>path.forEach((from,i)=>path.forEach((to,j)=>{
      if(i===j) return;
      if(line.loop){
        for(const dir of ['cw','ccw']){
          const {stops}=metroLoop(path,i,j,dir),sec=rideSeconds(key,service,i,j,dir);
          add(from,to,{key,service,stops,sec,dir,cost:sec??stops*140});
        }
        return;
      }
      const stops=Math.abs(j-i), sec=rideSeconds(key,service,i,j);
      const slow=key==='a'?190:140;
      add(from,to,{key,service,stops,sec,cost:sec??stops*slow,terminal:METRO.stops[path.at(j>i?-1:0)][0]});
    })));
  }
  for(const [a,b] of METRO.walk){
    // 官方步行時間有列新埔與新埔民生，沒有北門到機捷台北車站
    const [x,y]=[a,b].map(c=>changeMinutes(METRO.stops[c][0])), near=x!=null&&x===y?x:null;
    add(a,b,{cost:(near??8)*60,walk:near});
    add(b,a,{cost:(near??8)*60,walk:near});
  }
  return graph;
}
function changeMinutes(name){
  return typeof METRO_TIME==='object'?METRO_TIME.walk[metroPlaces.get(name)?.id]??null:null;
}

// 機捷普通車班距約 15 分，台北車站的月台也離捷運站遠。上車多算這段，免得市區短程都叫人改搭機捷，
// 往三重、新莊、迴龍也才有官方票價與時間可以看。直達車仍列在「少轉乘」，往機場的搭法不受影響
// 排序時也把轉至機捷月台的步行列入成本。這個估值只用來比較搭法，沒有逐站時刻就不顯示分鐘。
const AIRPORT_WAIT=960+240;
// 從一站到每一站的搭法。board：每搭一段車多算的秒數（候車與找月台），數字大就會少轉乘
function tripsFrom(graph,origin,destination,board=240){
  const open=new Set([origin]), costs=new Map([[origin,0]]), trips=new Map([[origin,[]]]);
  while(open.size){
    let current;
    for(const name of open) if(!current||costs.get(name)<costs.get(current)) current=name;
    if(current===destination) break;
    open.delete(current);
    const change=board+(changeMinutes(current)??3)*60;
    for(const edge of graph.get(current)){
      const score=costs.get(current)+edge.cost+(edge.key?change:0)+(edge.key==='a'?AIRPORT_WAIT:0);
      if(score>=(costs.get(edge.name)??Infinity)) continue;
      costs.set(edge.name,score);
      trips.set(edge.name,[...trips.get(current),edge]);
      open.add(edge.name);
    }
  }
  return trips;
}
function planMetro(graph,origin,destination,board){
  if(!graph.has(origin)||!graph.has(destination)) return null;
  return tripsFrom(graph,origin,destination,board).get(destination)||null;
}
function legCodes(leg){
  const path=METRO.lines[leg.key].services[leg.service], i=path.indexOf(leg.from), j=path.indexOf(leg.to);
  if(leg.dir)return metroLoop(path,i,j,leg.dir).codes();
  return i<j?path.slice(i,j+1):path.slice(j,i+1).reverse();
}
// 共線區間兩個方向的車都能搭，終點一起列出來
function legBound(leg){
  if(leg.dir)return loopLabel(leg.dir);
  const names=METRO.lines[leg.key].services.map(path=>{
    const i=path.indexOf(leg.from), j=path.indexOf(leg.to);
    return i<0||j<0?null:METRO.stops[path.at(j>i?-1:0)][0];
  });
  return [...new Set(names.filter(Boolean))].join(say('／',' / ','・'));
}
function tripFacts(trip){
  let sec=0, known=true;
  const missing=[];   // 官方沒列步行時間的轉乘站，總時間不含這一段，頁面會註明
  trip.forEach((leg,i)=>{
    if(leg.key){
      if(leg.sec==null) known=false; else sec+=leg.sec;
      if(i&&trip[i-1].key){
        const name=METRO.stops[leg.from][0], walk=changeMinutes(name);
        if(walk==null) missing.push(name); else sec+=walk*60;
      }
    }else if(leg.walk==null) known=false;
    else sec+=leg.walk*60;
  });
  const rides=trip.filter(l=>l.key);
  return {minutes:known?inMinutes(sec):null,missing:known?missing:[],stops:rides.reduce((n,l)=>n+l.stops,0),changes:Math.max(0,rides.length-1),
    fare:trip.every(l=>TRTC.includes(l.key))?metroFare(METRO.stops[trip[0].from][0],trip.at(-1).name):null};
}

let metroGraph;
const metroNetwork=()=>metroGraph||=routeGraph();

// ---- 首末班車：官方各站首末班時刻，轉乘時一段一段往回推。沒有公開時刻的路線不猜 ----
const clock=m=>String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(Math.floor(m)%60).padStart(2,'0');
// 台灣現在幾點幾分，不管使用者在哪個時區。凌晨四點前接著前一天算，00:10 是 1450。
// eve：跨年夜，12/31 早上六點到元旦早上六點整夜行駛，新北投與小碧潭支線除外
function taipeiNow(){
  const now=Date.now()+288e5, d=new Date(now), m=d.getUTCHours()*60+d.getUTCMinutes(), e=new Date(now-216e5);
  return {at:m<240?m+1440:m,eve:e.getUTCMonth()===11&&e.getUTCDate()===31};
}
const allNight=trip=>taipeiNow().eve&&!trip.some(l=>['r22a','g03a'].includes(l.key));
// 深夜的官方班距（分）：主線 12，新北投支線 15，小碧潭支線 20
const LATE_GAP={r22a:15,g03a:20};
const legHours=new Map();
// 一段車的首班、末班，以及末班車最晚幾點到（末班車會在轉乘站等人，到站時間看前一站的末班）。
// 共線區間兩個方向的車都能搭，取較早的首班與較晚的末班
function legEnds(leg){
  const id=leg.from+leg.to, rows=METRO_TIME.ends[leg.key];
  if(!rows) return null;
  if(legHours.has(id)) return legHours.get(id);
  let best=null;
  METRO.lines[leg.key].services.forEach((path,s)=>{
    const i=path.indexOf(leg.from), j=path.indexOf(leg.to);
    if(i<0||j<0) return;
    const [first,last]=j>i?rows[s]:rows[s].slice(2), before=j>i?j-1:j+1, ride=rideSeconds(leg.key,s,i,j)/60;
    const arrive=Math.max(last[i]+ride,last[before]+rideSeconds(leg.key,s,before,j)/60);
    best={first:Math.min(first[i],best?.first??Infinity),...(best?.last>=last[i]?{last:best.last,arrive:best.arrive}:{last:last[i],arrive}),ride};
  });
  legHours.set(id,best);
  return best;
}
// 要在 by 以前到下一段的月台，這一段最晚幾點要在月台上。趕不上末班車的那一班，就要多留一個班距
function boardBy(leg,by){
  const ends=legEnds(leg), gap=LATE_GAP[leg.key]||12;
  return ends.arrive<=by?ends.last:Math.min(ends.last-gap,by-ends.ride-gap);
}
const changeGap=name=>changeMinutes(name)??5;
function latestFor(trip){
  let by=Infinity;
  for(let i=trip.length-1;i>=0;i--){
    if(!trip[i].key||!legEnds(trip[i])) return null;
    by=boardBy(trip[i],by)-(i?changeGap(METRO.stops[trip[i].from][0]):0);
  }
  return by;
}
// 原本的搭法趕不上了，還有沒有別的走法：從終點往回找，每一站最晚還能上車的時間
const lastRoutes=new Map();
// 同一條線同方向下車再上車，坐的還是同一班，不算另一種走法
const sameTrain=(a,b)=>a.key===b?.key&&METRO.lines[a.key].services.some(p=>(p.indexOf(a.to)-p.indexOf(a.from))*(p.indexOf(b.to)-p.indexOf(b.from))>0&&[a.from,a.to,b.to].every(c=>p.includes(c)));
let ridesInto;
function lastTrip(origin,destination){
  if(!lastRoutes.has(destination)){
    if(!ridesInto){
      ridesInto=new Map();
      for(const [start,edges] of metroNetwork()) for(const leg of edges) if(leg.key&&METRO_TIME.ends[leg.key]){
        if(!ridesInto.has(leg.name)) ridesInto.set(leg.name,[]);
        ridesInto.get(leg.name).push([start,leg]);
      }
    }
    const found=new Map([[destination,{by:Infinity,trip:[]}]]), open=new Set([destination]);
    const later=(a,b)=>!b||a.by>b.by||a.by===b.by&&a.trip.length<b.trip.length;
    while(open.size){
      let name;
      for(const n of open) if(name===undefined||later(found.get(n),found.get(name))) name=n;
      open.delete(name);
      const {by,trip}=found.get(name), need=trip.length?by-changeGap(name):by;
      for(const [start,leg] of ridesInto.get(name)||[]){
        if(sameTrain(leg,trip[0])) continue;
        const way={by:boardBy(leg,need),trip:[leg,...trip]};
        if(later(way,found.get(start))){ found.set(start,way); open.add(start); }
      }
    }
    lastRoutes.set(destination,found);
  }
  return lastRoutes.get(destination).get(origin);
}
// 晚上倒數，過了就直說，清晨改寫首班車。change：要轉乘，時間是往回推的
function lastCall(by,first,change){
  const {at}=taipeiNow(), left=Math.floor(by)-at;
  if(at<first) return {state:'early',text:say('首班車 '+clock(first),'First train '+clock(first),'始発 '+clock(first))};
  if(left<0) return {state:'gone',text:say('末班車已過','Last train has gone','終電は終了'),more:say('首班 '+clock(first),'First '+clock(first),'始発 '+clock(first))};
  return {state:left<=60?'soon':'',text:change?say('最晚 '+clock(by)+' 上車','Board by '+clock(by),clock(by)+'までに乗車'):say('末班車 '+clock(by),'Last train '+clock(by),'終電 '+clock(by)),
    more:left<=60?say('剩 '+left+' 分',left+' min left','あと'+left+'分'):null};
}
// 每分鐘報時一次，畫面上的末班車跟著更新
let minute=taipeiNow().at;
setInterval(()=>{ const {at}=taipeiNow(); if(at!==minute){ minute=at; document.dispatchEvent(new CustomEvent('metro:clock')); } },5000);

// 車站頁：每個方向的末班車
(()=>{
  const rows=[...document.querySelectorAll('.ends[data-last]')];
  if(!rows.length) return;
  const show=()=>{
    for(const row of rows){
      const all=allNight([{key:row.dataset.key}]), {state,more}=all?{state:'soon',more:say('今晚整夜行駛','all night tonight','今夜は終夜運転')}:lastCall(Number(row.dataset.last),Number(row.dataset.first));
      const live=state==='gone'||state==='soon';
      row.className='ends'+(live?' '+state:'');
      row.querySelector('i')?.remove();
      if(live) row.append(el('i','',state==='gone'?say('已過','gone','終了'):more));
    }
  };
  show();
  document.addEventListener('metro:clock',show);
})();

// ---- 路線規劃 ----
(()=>{
  const planner=document.querySelector('#planner');
  if(!planner) return;
  const [from,to]=['#origin','#destination'].map(q=>planner.querySelector(q));
  const list=planner.querySelector('#choices'), hints=planner.querySelector('.hints'), result=document.querySelector('#itinerary');
  const hub=planner.hasAttribute('data-hub');
  const shelf=window.routeShelf?.({
    prefix:'metro',heading:planner.parentElement.querySelector('h1,h2'),t:say,
    modes:{best:say('建議搭法','Suggested','おすすめ'),few:say('少轉乘','Fewer changes','乗換少なめ'),late:say('末班車','Last train','終電'),cw:loopLabel('cw'),ccw:loopLabel('ccw')},
    label:id=>{const p=placeById(id);return p?.open&&p.name;},
    restore(a,b,mode){
      from.value=placeById(a).name;to.value=placeById(b).name;
      close();run(true,mode);
    },
    afterClear:()=>{if(hub)suggest();}
  });
  let options=[], active=-1, field=null, here=null;   // here：首頁的起點，一定有一站
  const southern=place=>place?.codes.some(c=>c.key==='c')||false;
  const popular=place=>(southern(place)?['c1','c5','c11','c14','c21','c24']:['r10','g12','bl18','br13','r03','r28','a12','c1']).map(placeById).filter(Boolean);
  // 首頁的狀態給路網圖用。圖較晚載入，會先讀這一份。
  window.metroView={from:null,trip:null,line:null,at:null};
  const tell=change=>{ Object.assign(window.metroView,{from:here,trip:null,line:null,at:null},change); document.dispatchEvent(new CustomEvent('metro:view')); };
  const address=params=>{ if(hub) history.replaceState(null,'',location.pathname+(params?'?'+new URLSearchParams(params):'')); };
  const pageOf=place=>guideLanguage.path(place.path);
  const driveTo=(line,start,end,dir)=>guideLanguage.path('/metro/drive/?')+new URLSearchParams({line,start,end,...dir&&{dir}});
  const button=(cls,label,click)=>{ const b=el('button',cls,label); b.type='button'; b.onclick=click; return b; };
  const anchor=(cls,href,...kids)=>{ const a=el('a',cls,...kids); a.href=href; return a; };
  // 黃色按鈕只給下一步：開這段車
  function driveButton(label,href){
    const a=anchor('action',href);
    a.innerHTML='<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 15V6q0-3 3-3h8q3 0 3 3v9q0 3-3 3H8q-3 0-3-3Zm0-4h14M9 18l-3 3m9-3 3 3M9 14h.1m5.9 0h.1M12 4v7"/></svg>';
    a.append(label);
    return a;
  }

  function choices(input,typing){
    field=input;
    const typed=input.value&&(typing||!metroPlaces.has(input.value));
    const other=(input===from?to:from).value;
    const recent=store.get('metroRecent').filter(Array.isArray).flatMap(r=>r.slice(0,2)).map(placeById), kept=store.get('metroKept').map(placeById);
    const origin=exactPlace(other,true)||here;
    options=(typed?findPlaces(input.value,true):[...new Set([...kept,...recent,...popular(origin)].filter(p=>p?.open&&(!other||southern(p)===southern(origin))))])
      .filter(p=>p.name!==other).slice(0,typed?30:8);
    active=typed&&options.length?0:-1;
    list.replaceChildren(...options.map((place,i)=>{
      const row=el('li','',el('span','',place.name),codeBadges(place));
      row.id='choice-'+i;
      row.setAttribute('role','option');
      row.onpointerdown=e=>e.preventDefault();
      row.onclick=()=>choose(place);
      return row;
    }));
    if(typed&&!options.length) list.append(el('li','none',say('找不到這個車站','No such station','該当する駅がありません')));
    list.style.top=input.closest('label').offsetTop+input.closest('label').offsetHeight+input.closest('.ports').offsetTop+'px';
    // 已打完整的站名就收起清單，別擋住查詢鈕
    list.hidden=!list.childElementCount||typed&&options.length===1&&options[0]===exactPlace(input.value,true);
    input.setAttribute('aria-expanded',!list.hidden);
    mark();
  }
  function mark(){
    [...list.children].forEach((row,i)=>{ row.setAttribute('aria-selected',i===active); if(i===active) row.scrollIntoView({block:'nearest'}); });
    if(active<0||list.hidden) field.removeAttribute('aria-activedescendant'); else field.setAttribute('aria-activedescendant','choice-'+active);
  }
  function close(){
    list.hidden=true;
    for(const input of [from,to]){ input.setAttribute('aria-expanded',false); input.removeAttribute('aria-activedescendant'); }
  }
  // 首頁換起點：圖上每站的數字跟著換，下次打開也從這裡開始
  function start(place,keep=true){
    here=place;
    from.value=place.name;
    if(keep) store.set('metroFrom',[place.id]);
  }
  function choose(place){
    const input=field, next=input===from?to:from;
    input.value=place.name;
    close();
    if(next.value){ input.blur(); return run(); }
    if(hub&&input===from){ start(place); tell(); address(); }
    // 手機上直接點地圖比較快，不要跳出鍵盤
    if(hub&&!matchMedia('(hover:hover)').matches) input.blur(); else next.focus();
  }
  function wipe(){ result.replaceChildren(); result.classList.remove('open'); }
  function reset(){ to.value=''; wipe(); tell(); address(); }
  for(const input of [from,to]){
    input.onfocus=()=>{ input.select(); choices(input); };
    input.oninput=()=>{ if(result.childElementCount){ wipe(); if(hub){ tell(); address(); } } choices(input,true); };
    input.onblur=()=>{
      close();
      const place=exactPlace(input.value,true);
      if(place){
        input.value=place.name;
        if(hub&&input===from&&place!==here&&!to.value){ start(place); tell(); address(); }
      }
      else if(hub&&input===from) from.value=here.name;
    };
    input.onkeydown=e=>{
      if(e.isComposing) return;
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        e.preventDefault();
        if(list.hidden) choices(input);
        if(!list.hidden&&options.length){
          active=active<0&&e.key==='ArrowUp'?options.length-1:(active+(e.key==='ArrowDown'?1:-1)+options.length)%options.length;
          mark();
        }
      }else if(e.key==='Escape'){ if(!list.hidden) e.preventDefault(); close(); }
      else if(e.key==='Enter'){
        const place=!list.hidden&&options[active]||exactPlace(input.value,true);
        if(place){ e.preventDefault(); choose(place); }
      }
    };
  }
  planner.querySelector('.swap').onclick=()=>{
    if(hub&&!to.value) return to.focus();
    [from.value,to.value]=[to.value,from.value];
    const mode=result.querySelector('.trip-tabs [aria-pressed=true]')?.dataset.mode;
    if(from.value&&to.value) run(undefined,mode==='cw'?'ccw':mode==='ccw'?'cw':mode);
  };
  function message(text){ wipe(); result.append(el('p','plan-msg',text)); if(hub){ tell(); address(); } }
  function run(scroll,mode){
    const a=exactPlace(from.value,true), b=exactPlace(to.value,true);
    if(!a||!b) return message(say('請選擇營運中的捷運站。','Choose two stations that are in service.','営業中の駅を選択してください。'));
    from.value=a.name; to.value=b.name;
    if(a===b) return hub?about(a):message(say('起點與終點相同。','Start and destination are the same.','出発駅と到着駅が同じです。'));
    if(hub) start(a);
    const best=planMetro(metroNetwork(),a.name,b.name);
    if(!best)return message(say('北部捷運與高雄輕軌不相連，請選同一地區的車站。','Choose two stops in the same region. Kaohsiung and the northern network are separate.','高雄と北部の路線は接続していません。同じ地域の駅を選んでください。'));
    const direct=planMetro(metroNetwork(),a.name,b.name,2400);
    const trips=[[say('建議','Suggested','おすすめ'),best,'best']];
    if(best[0].dir){
      const other=metroNetwork().get(a.name).find(l=>l.name===b.name&&l.dir!==best[0].dir);
      trips[0]=[loopLabel(best[0].dir),best,best[0].dir];
      trips.push([loopLabel(other.dir),[other],other.dir]);
    }
    if(direct.filter(l=>l.key).length<best.filter(l=>l.key).length) trips.push([say('少轉乘','Fewer changes','乗換少なめ'),direct,'few']);
    // 夜深了：建議的搭法趕不上時，先給還到得了的走法
    const {at}=taipeiNow(), usual=trips.map(([,t])=>latestFor(t));
    if(usual[0]!=null&&usual[0]<at&&!allNight(best)){
      const late=lastTrip(a.name,b.name);
      if(usual[1]>=at) trips.reverse();
      else if(late.by>=at) trips.unshift([say('還趕得上','Still running','まだ間に合う'),late.trip,'late']);
    }
    result.classList.remove('open');
    // 末班車前後會重新排序，用穩定代號還原分享的搭法，沒這個選項才用預設。
    draw(trips,Math.max(0,trips.findIndex(t=>t[2]===mode)),a,b);
    if(!hub&&scroll!==false&&(scroll||innerWidth<860)) result.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'nearest'});
  }
  function stationLink(code){
    const [name,id]=METRO.stops[code];
    return anchor('',guideLanguage.path('/metro/station/'+id+'/'),name);
  }
  // 首頁結果的外框：手機是底部面板，先看到標題、重點與黃色按鈕，展開才有其餘內容
  function show(cls,title,brief,rest,change){
    const shut=hub&&button('shut','×',reset);
    if(shut) shut.setAttribute('aria-label',say('關閉','Close','閉じる'));
    result.replaceChildren(el('article',cls,title,shut,...brief,rest&&el('div','rest',...rest)));
    if(hub) tell(change);
  }
  function postcard(place){
    if(!place.spot||!place.open) return null;
    const img=el('img'); img.src='/art/stops/'+place.spot.art+'.svg'; img.alt=''; img.width=96; img.height=72;
    return anchor('trip-spot',pageOf(place),img,el('span','',el('small','',say('到了可以','While you’re there','着いたら')),el('b','',place.spot.title)));
  }
  const stationPage=place=>anchor('plain',pageOf(place),say('車站頁','Station page','駅ページ'));

  function draw(trips,index,a,b){
    const trip=trips[index][1], facts=tripFacts(trip), rides=trip.filter(l=>l.key);
    const total=el('div','trip-total');
    if(facts.minutes) total.append(...say(['約 ',el('b','',String(facts.minutes)),' 分鐘'],['about ',el('b','',String(facts.minutes)),' min'],['約',el('b','',String(facts.minutes)),'分']));
    else total.append(el('b','',stopText(facts.stops)));
    const chips=el('ul','trip-facts');
    if(facts.fare) chips.append(el('li','',say('全票 '+facts.fare.full+' 元','NT$'+facts.fare.full,facts.fare.full+'元'),el('small','',say('優惠 '+facts.fare.half+' 元','Concession NT$'+facts.fare.half,'割引 '+facts.fare.half+'元'))));
    if(facts.minutes&&facts.stops) chips.append(el('li','',stopText(facts.stops)));
    if(rides.length) chips.append(el('li','',changeText(facts.changes)));
    const by=latestFor(trip), late=by!=null&&el('li','late');
    if(late){
      late.fill=()=>{
        const {state,text,more}=allNight(trip)?{state:'',text:say('跨年夜整晚有車','Trains all night (New Year’s Eve)','大晦日は終夜運転')}:lastCall(by,legEnds(trip[0]).first,trip.length>1);
        late.className='late '+state;
        late.replaceChildren(...[text,more&&' ',more&&el('small','',more)].filter(Boolean));
      };
      late.fill();
      chips.append(late);
    }
    const go=rides[0]&&driveButton(rides.length>1?say('開第一段車','Drive first leg','最初の区間を運転'):say('開這段車','Drive this trip','この区間を運転'),driveTo(rides[0].key,rides[0].from,rides[0].to,rides[0].dir));
    const legs=el('ol','trip-legs');
    trip.forEach((leg,i)=>{
      const row=el('li',leg.key?'ride':'on-foot'), start=METRO.stops[leg.from][0];
      if(leg.key){
        const line=METRO.lines[leg.key], codes=legCodes(leg), ends=legEnds(leg);
        const change=i&&trip[i-1].key?changeMinutes(start):null;
        const known=change!=null&&METRO_TIME.rides[leg.key]&&METRO_TIME.rides[trip[i-1].key];
        row.style.setProperty('--route',line.color);
        row.append(el('div','halt',lineBadge(leg.key,leg.from),stationLink(leg.from),
          i>0&&trip[i-1].key&&el('small','',known?say('轉乘步行約 '+change+' 分','Change here, about '+change+' min on foot','乗換 徒歩約'+change+'分'):say('在這裡轉乘','Change here','ここで乗り換え'))));
        const more=el('details','',el('summary','',stopText(leg.stops)+(leg.sec!=null?say('，',', ','、')+minuteText(inMinutes(leg.sec)):'')),
          el('ol','',...codes.slice(1).map(c=>el('li','',el('small','',c),stationLink(c)))));
        row.append(el('div','run',el('strong','',line.name),el('span','',leg.dir?loopLabel(leg.dir)+' → '+METRO.stops[codes[1]][0]:say('往'+legBound(leg),'To '+legBound(leg),legBound(leg)+'方面')),
          ends&&el('span','hours',say('首班 '+clock(ends.first)+'　末班 '+clock(ends.last),'First '+clock(ends.first)+' · last '+clock(ends.last),'始発 '+clock(ends.first)+'　終電 '+clock(ends.last))),more,
          leg!==rides[0]&&anchor('start',driveTo(leg.key,leg.from,leg.to),say('開這段','Drive this leg','この区間を運転'))));
      }else{
        row.append(el('div','halt',el('b','badge foot',leg.from),stationLink(leg.from),
          el('small','',say('出站步行到'+leg.name+(leg.walk?'，約 '+leg.walk+' 分':''),'Walk outside to '+leg.name+(leg.walk?', about '+leg.walk+' min':''),'改札を出て'+leg.name+'まで徒歩'+(leg.walk?'約'+leg.walk+'分':'')))));
      }
      legs.append(row);
    });
    const last=trip.at(-1), arrive=el('li','arrive',el('div','halt',last.key?lineBadge(last.key,last.to):el('b','badge foot',last.to),stationLink(last.to)));
    if(last.key) arrive.style.setProperty('--route',METRO.lines[last.key].color);
    legs.append(arrive);
    const tabs=trips.length>1&&el('div','trip-tabs',...trips.map(([label,t,mode],i)=>{
      const f=tripFacts(t), b1=button('',label,()=>{
        draw(trips,i,a,b);
        result.querySelector('.trip-tabs [aria-pressed=true]').focus({preventScroll:true});
      });
      b1.dataset.mode=mode;
      b1.append(el('small','',el('span','',f.minutes?minuteText(f.minutes):stopText(f.stops)),el('span','',changeText(f.changes))));
      b1.setAttribute('aria-pressed',i===index);
      return b1;
    }));
    const shared={from:a.id,to:b.id};
    if(index||trips[index][2]!=='best') shared.mode=trips[index][2];
    const mode=trips[index][2];
    if(shelf)shelf.remember(a.id,b.id,mode);
    else store.set('metroRecent',[[a.id,b.id],...store.get('metroRecent').filter(r=>Array.isArray(r)&&(r[0]!==a.id||r[1]!==b.id))].slice(0,5));
    if(hub)suggest();
    address(shared);
    const copy=button('plain',say('複製連結','Copy link','リンクをコピー'),async()=>{
      const url=new URL(guideLanguage.path('/metro/')+'?'+new URLSearchParams(shared),location.origin).href;
      try{ await navigator.clipboard.writeText(url); copy.textContent=say('已複製','Copied','コピーしました'); }
      catch{ prompt(say('複製這個連結','Copy this link','このリンクをコピー'),url); }
      setTimeout(()=>{ copy.textContent=say('複製連結','Copy link','リンクをコピー'); },2000);
    });
    const gap=facts.missing.join(say('、',', ','・'));
    const note=trip[0].dir?say('行車時間依高雄捷運公司站間行駛時間加總，不含候車。','Times use Kaohsiung Rapid Transit’s station intervals and exclude waiting. ','高雄捷運の駅間所要時間を合計し、待ち時間は含みません。'):facts.minutes?(gap?say('時間含行車與停站，不含候車，也不含'+gap+'的轉乘步行（官方未公布）。','Includes running and dwell, not waiting or the transfer walk at '+gap+', which is not published.','走行と停車を含み、待ち時間と'+gap+'の乗換徒歩（非公表）は含みません。')
        :say('時間含行車、停站與轉乘步行，不含候車。','Includes running, dwell and transfer walks, not waiting.','走行・停車・乗換徒歩を含み、待ち時間は含みません。'))+say('資料：臺北捷運公司，'+METRO_TIME.updated+'。',' Data: Taipei Metro, '+METRO_TIME.updated+'.','資料：台北MRT、'+METRO_TIME.updated+'。')
      :say('這段路包含沒有公開逐站時間的路線（機捷以普通車計），只列站數。票價請查營運單位。','Part of this trip has no published stop-to-stop times (Airport MRT counted as Commuter service), so only stops are listed. Check the operators for fares.','一部の路線は駅間所要時間が公開されていないため、駅数のみ表示します（空港線は各駅停車）。運賃は各社でご確認ください。');
    const lastNote=by!=null&&taipeiNow().eve?say('跨年夜北捷整晚行駛，新北投與小碧潭支線除外，班次以官方公告為準。',' Taipei Metro runs all night on New Year’s Eve, except the Xinbeitou and Xiaobitan branches. Check official notices.','大晦日は終夜運転です（新北投・小碧潭支線を除く）。運行は公式のお知らせをご確認ください。')
      :by==null?say('首末班車時間也請查各營運單位。',' Check the operators for first and last trains too.','始発・終電も各社でご確認ください。')
      :trip.length>1?say('最晚上車時間由官方末班車時刻往回推，已算轉乘步行與深夜班距，請再提早一點。',' The latest boarding time is worked back from official last trains, with transfer walks and late-night gaps. Leave a little earlier.','乗車期限は公式の終電時刻から、乗換徒歩と深夜の運転間隔を含めて逆算しています。余裕をもってお出かけください。')
      :say('首末班車是官方時刻，請提早到站。',' First and last trains are official times. Arrive early.','始発・終電は公式時刻です。余裕をもってお越しください。');
    const actions=hub?el('div','trip-actions',button('plain',say('改從這站出發','Start from here','この駅から出発'),()=>{ start(b); reset(); }),stationPage(b),copy)
      :el('div','trip-actions',anchor('plain',guideLanguage.path('/metro/')+'?'+new URLSearchParams(shared),say('在路網圖上看','Show on the map','路線図で見る')),copy);
    const more=hub&&button('plain unfold','',()=>{ result.classList.toggle('open'); fold(); });
    const details=tabs?say(trips.length+' 種搭法',trips.length+' routes',trips.length+' 経路'):say('逐站搭法','All stops','駅ごとの案内');
    const fold=()=>{ const on=result.classList.contains('open'); more.textContent=on?say('收起','Less','閉じる'):details; more.setAttribute('aria-expanded',on); };
    if(more) fold();
    show('trip',el('h2','',a.name+' → '+b.name),[total,chips,el('div','trip-go',go,more,shelf?.saveButton(a.id,b.id,mode,hub))],[tabs,legs,hub&&postcard(b),actions,el('p','',note+lastNote)],{trip});
  }
  // 點到起點自己，或尚未通車的規劃站
  function about(place){
    to.value='';
    result.classList.remove('open');
    const line=METRO.lines[place.codes[0].key];
    show('spot-info',el('h2','',place.name,codeBadges(place)),
      place.open?[postcard(place)||el('p','',METRO.notes[place.name]||''),el('div','trip-actions',stationPage(place))]
        :[el('p','',say(line.name+'尚未通車，站名與位置可能調整。',line.name+' is not open yet. Names and locations may change.',line.name+'は未開業です。駅名や位置は変更される場合があります。')),el('div','trip-actions',stationPage(place))],null,{at:place});
    address({at:place.id});
  }
  function aboutLine(key){
    const line=METRO.lines[key], [first]=line.services, name=c=>METRO.stops[c][0];
    if(southern(here)!==(key==='c')) start(placeById(line.planned?'r10':first[0]),false);
    to.value='';
    result.classList.remove('open');
    show('line-info',el('h2','',lineBadge(key),line.name),[
      el('p','',(line.loop?say('全環 22.1 公里','22.1 km loop','一周22.1 km'):name(first[0])+say(' 至 ',' – ',' 〜 ')+line.services.map(p=>name(p.at(-1))).join(say('／',' / ','・')))+' · '+stopText(new Set(line.services.flat()).size)),
      line.planned&&el('p','',say('尚未通車，先用規劃路線試駕。','Not open yet. Try the planned route.','未開業です。計画路線を試運転できます。')),
      driveButton(say('開這條線','Drive this line','この路線を運転'),driveTo(key,first[0],line.loop?first[0]:first.at(-1))),
      el('div','trip-actions',anchor('plain',guideLanguage.path('/metro/'+key+'/'),say('路線頁','Line page','路線ページ')))],null,{line:key});
    address({line:key});
  }
  const cards=[...document.querySelectorAll('.line-card')];
  function pressed(key){
    for(const card of cards){
      if(card.dataset.line!==key){ card.removeAttribute('aria-current'); continue; }
      card.setAttribute('aria-current','true');
      const shelf=card.parentElement, over=card.offsetLeft+card.offsetWidth+12-shelf.scrollLeft-shelf.clientWidth;
      if(over>0) shelf.scrollLeft+=over; else if(card.offsetLeft-12<shelf.scrollLeft) shelf.scrollLeft=card.offsetLeft-12;
    }
  }
  document.addEventListener('metro:view',()=>pressed(window.metroView.line));
  for(const card of cards) card.onclick=e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey) return;
    e.preventDefault();
    if(window.metroView.line===card.dataset.line) reset(); else aboutLine(card.dataset.line);
  };

  document.addEventListener('metro:clock',()=>result.querySelector('.late')?.fill());
  planner.onsubmit=event=>{ event.preventDefault(); close(); run(true); };
  document.addEventListener('metro:pick',({detail})=>{
    document.activeElement?.blur?.();
    if(detail.line&&Object.hasOwn(METRO.lines,detail.line)) return aboutLine(detail.line);
    const place=metroPlaces.get(detail.name);
    if(!place) return;
    if(place.open&&southern(place)!==southern(here)){start(place);suggest();return about(place);}
    if(!place.open||place===here) return about(place);
    from.value=here.name; to.value=place.name;
    run(false);
  });

  function suggest(){
    const chips=[];
    const origin=here||exactPlace(from.value,true), picks=popular(origin);
    if(hub){
      for(const [a,b,mode] of store.get('metroRecent').filter(Array.isArray).slice(0,3)){
        const x=placeById(a), y=placeById(b);
        if(x?.open&&y?.open) chips.push([x.name+' → '+y.name,()=>{ from.value=x.name; to.value=y.name; run(true,mode); }]);
      }
      const kept=store.get('metroKept').map(placeById).filter(Boolean);
      for(const p of kept.length?kept.slice(0,4):chips.length?[]:picks.filter(p=>p!==here).slice(0,4))if(southern(p)===southern(here)) chips.push([p.name,()=>{ to.value=p.name; run(); }]);
    }else for(const p of picks.filter(p=>p!==origin).slice(0,4)) chips.push([p.name,()=>{ to.value=p.name; if(from.value) run(); }]);
    hints.replaceChildren(...chips.map(([label,go])=>button('',label,go)));
    hints.hidden=!chips.length;
  }
  if(!hub){ from.value=planner.dataset.origin||''; suggest(); return; }
  const query=new URLSearchParams(location.search), asked=key=>placeById(query.get(key)||''), a=asked('from'), b=asked('to'), at=asked('at');
  const usual=placeById(store.get('metroFrom')[0]||store.get('metroRecent')[0]?.[0]||'');
  const given=[a,at].find(p=>p?.open);
  start(given||(usual?.open?usual:placeById('r10')),false);
  suggest();
  if(b?.open&&b!==here){ to.value=b.name; run(false,query.get('mode')); }
  else if(Object.hasOwn(METRO.lines,query.get('line'))) aboutLine(query.get('line'));
  else if(at&&!at.open) about(at);
  else tell({at:at||null});
})();

// ---- 路線頁：從選定的車站出發，到同一條線各站的時間與票價 ----
(()=>{
  const box=document.querySelector('#origins');
  if(!box||typeof METRO_TIME!=='object') return;
  const key=box.dataset.line, services=METRO.lines[key].services;
  if(!METRO_TIME.rides[key]) return;
  const select=box.querySelector('select'), graph=metroNetwork();
  const rows=[...document.querySelectorAll('.track li[data-code]')];
  function show(){
    const start=select.value, from=METRO.stops[start][0];
    for(const row of rows){
      const code=row.dataset.code, cell=row.querySelector('.eta'), to=METRO.stops[code][0];
      cell.replaceChildren();
      row.classList.toggle('from',code===start);
      if(code===start){ cell.append(say('出發','Start','出発')); continue; }
      const service=services.findIndex(p=>p.includes(start)&&p.includes(code));
      if(METRO.lines[key].loop){
        const best=graph.get(from).filter(l=>l.name===to).sort((a,b)=>a.cost-b.cost)[0];
        cell.append(minuteText(inMinutes(best.sec)),el('small','',loopLabel(best.dir)));
        continue;
      }
      let minutes;
      if(service>=0) minutes=inMinutes(rideSeconds(key,service,services[service].indexOf(start),services[service].indexOf(code)));
      else minutes=tripFacts(planMetro(graph,from,to)).minutes;
      const fare=TRTC.includes(key)&&metroFare(from,to);
      cell.append(minuteText(minutes),fare?el('small','',say(fare.full+' 元','NT$'+fare.full,fare.full+'元')):'');
    }
  }
  box.hidden=false;
  select.onchange=show;
  show();
})();
