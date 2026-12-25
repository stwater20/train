/* 捷運路網圖：座標來自 tools/metro_map.py，站名取自 METRO（依頁面語言）。拖曳、縮放、點車站設起訖。 */
'use strict';
(()=>{
  const frame=document.querySelector('#map .atlas');
  if(!frame||typeof METRO_MAP!=='object') return;
  const NS='http://www.w3.org/2000/svg', {stops,paths,tags}=METRO_MAP;
  const svg=frame.querySelector('svg'), card=frame.querySelector('.atlas-card'), chips=document.querySelector('.atlas-lines');
  const latin=guideLanguage.lang==='en', size=latin?14:17, lead=latin?15:19;
  const make=(tag,attrs,...kids)=>{ const n=document.createElementNS(NS,tag); for(const k in attrs) n.setAttribute(k,attrs[k]); n.append(...kids); return n; };
  const spot=code=>stops[METRO.stops[code][1]];
  const point=token=>typeof token==='string'?spot(token):token;

  // 轉角修圓：在轉角前後各退一小段，用二次曲線接起來
  function trace(row){
    const pts=row.map(point);
    let d='M'+pts[0][0]+' '+pts[0][1];
    for(let i=1;i<pts.length;i++){
      const [x,y]=pts[i], next=pts[i+1];
      if(typeof row[i]==='string'||!next){ d+='L'+x+' '+y; continue; }
      const back=Math.hypot(x-pts[i-1][0],y-pts[i-1][1]), ahead=Math.hypot(next[0]-x,next[1]-y), r=Math.min(16,back/2,ahead/2);
      d+='L'+(x+(pts[i-1][0]-x)*r/back)+' '+(y+(pts[i-1][1]-y)*r/back)+'Q'+x+' '+y+' '+(x+(next[0]-x)*r/ahead)+' '+(y+(next[1]-y)*r/ahead);
    }
    return d;
  }
  const lines=make('g',{class:'lines'}), trip=make('g',{class:'trip-line'}), marks=make('g',{class:'marks'}), labels=make('g',{class:'tags'});
  for(const [key,rows] of Object.entries(paths)){
    for(const row of rows) lines.append(make('path',{d:trace(row),'data-line':key,style:'--route:'+METRO.lines[key].color,class:METRO.lines[key].planned?'planned':''}));
  }
  for(const [a,b] of METRO.walk){
    const [x,y]=spot(a), [u,v]=spot(b);
    lines.append(make('path',{d:`M${x} ${y}L${u} ${v}`,class:'foot'}));
  }
  const wrap=(name,most)=>{
    if(!latin) return [name];
    const rows=[];
    for(const word of name.replace('/','/ ').split(' ')){
      if(rows.length&&(rows.at(-1)+' '+word).length<=most) rows[rows.length-1]+=' '+word; else rows.push(word);
    }
    return rows;
  };
  const nodes=new Map();
  for(const place of metroPlaces.values()){
    const [x,y,normal]=stops[place.id], [side,most]=(latin&&METRO_MAP.en[place.id]||normal).match(/[A-Z]+|\d+/g), keys=[...new Set(place.codes.map(c=>c.key))], hub=keys.length>1;
    const gap=hub?13:11, rows=wrap(place.name,most||(/[EW]/.test(side)?14:13)), tall=(rows.length-1)*lead;
    const anchor=/E/.test(side)?'start':/W/.test(side)?'end':'middle', dx=/E/.test(side)?gap+(side.length>1?-2:3):/W/.test(side)?-gap-(side.length>1?-2:3):0;
    const top=/N/.test(side)?-gap-2-tall:/S/.test(side)?gap+size*.86+(side.length>1?-4:0):size*.36-tall/2;
    const text=make('text',{'text-anchor':anchor,'font-size':size,style:`--x:${x}px;--y:${y}px;--flip:${(/N/.test(side)?1:-1)*(gap*2+size*.9+tall)}px`},...rows.map((r,i)=>{
      const t=make('tspan',{x:dx,y:top+i*lead}); t.textContent=r; return t;
    }));
    const link=make('a',{href:guideLanguage.path(place.path),class:'stop'+(hub?' hub':'')+(place.open?'':' planned'),tabindex:-1,'data-keys':keys.join(' '),
      'aria-label':place.name+' '+place.codes.map(c=>c.code).join(' '),style:'--route:'+METRO.lines[keys[0]].color},
      make('circle',{cx:x,cy:y,r:21,class:'hit'}),make('circle',{cx:x,cy:y,r:hub?8.5:5.5,class:'dot'}),text);
    link.addEventListener('click',e=>{
      if(e.metaKey||e.ctrlKey||e.shiftKey) return;
      e.preventDefault();
      if(!moved) openCard(place);
    });
    link.addEventListener('dragstart',e=>e.preventDefault());
    nodes.set(place.name,link);
    marks.append(link);
  }
  for(const [key,places] of Object.entries(tags)) for(const [x,y] of places){
    const line=METRO.lines[key], t=make('text',{x,y:y+6,'text-anchor':'middle'});
    t.textContent=line.badge;
    labels.append(make('g',{class:'tag'+(line.dark?' dark':''),'data-line':key,style:'--route:'+line.color},make('rect',{x:x-19,y:y-14,width:38,height:28,rx:7}),t));
  }
  svg.append(lines,trip,labels,marks);

  // ---- 視野 ----
  const all=Object.values(stops), left=Math.min(...all.map(p=>p[0]))-60, right=Math.max(...all.map(p=>p[0]))+150;
  const roof=Math.min(...all.map(p=>p[1]))-60, floor=Math.max(...all.map(p=>p[1]))+60;
  let view={x:850,y:560,k:.9}, moved=false, still;
  const box=()=>frame.getBoundingClientRect();
  function paint(){
    const {width,height}=box(), least=Math.min(width/(right-left),height/(floor-roof));
    view.k=Math.min(2.6,Math.max(least,view.k));
    // 不讓地圖整張拖出畫面
    view.x=Math.min(right,Math.max(left,view.x)); view.y=Math.min(floor,Math.max(roof,view.y));
    svg.setAttribute('viewBox',[view.x-width/2/view.k,view.y-height/2/view.k,width/view.k,height/view.k].map(n=>n.toFixed(1)).join(' '));
    // 縮得太小時只留轉乘站或起訖站的名字，並放大到看得清楚
    svg.classList.toggle('far',view.k<.62);
    svg.classList.toggle('tiny',view.k<.34);
    const need=13/size/view.k;
    svg.style.setProperty('--s',view.k<.62?Math.min(1.6,Math.max(1,need)):1);
    svg.style.setProperty('--sk',Math.max(1,need));
  }
  function glide(target){
    cancelAnimationFrame(still);
    if(matchMedia('(prefers-reduced-motion:reduce)').matches){ view={...view,...target}; paint(); return; }
    const from={...view}, start=performance.now(), goal={...view,...target};
    const tick=now=>{
      const t=Math.min(1,(now-start)/320), e=1-(1-t)**3;
      for(const key of ['x','y','k']) view[key]=from[key]+(goal[key]-from[key])*e;
      paint();
      if(t<1) still=requestAnimationFrame(tick);
    };
    still=requestAnimationFrame(tick);
  }
  let goalK=1;
  function fit(points,most=1.25){
    const {width,height:tall}=box(), under=card.hidden||width>900?0:card.offsetHeight+14, height=tall-under, xs=points.map(p=>p[0]), ys=points.map(p=>p[1]);
    const w=Math.max(...xs)-Math.min(...xs)+220, h=Math.max(...ys)-Math.min(...ys)+150;
    goalK=Math.min(most,width/w,height/h);
    glide({x:(Math.max(...xs)+Math.min(...xs))/2+20,y:(Math.max(...ys)+Math.min(...ys))/2+under/2/goalK,k:goalK});
  }
  function zoom(factor,cx,cy){
    const r=box(), px=(cx??r.left+r.width/2)-r.left-r.width/2, py=(cy??r.top+r.height/2)-r.top-r.height/2, before=view.k;
    cancelAnimationFrame(still);
    view.k*=factor;
    paint();
    view.x+=px/before-px/view.k; view.y+=py/before-py/view.k;
    paint();
  }
  const touches=new Map();
  let last=null;
  const middle=()=>{
    const p=[...touches.values()], x=p.reduce((n,q)=>n+q.x,0)/p.length, y=p.reduce((n,q)=>n+q.y,0)/p.length;
    return {x,y,d:p.length>1?Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y):0};
  };
  svg.addEventListener('pointerdown',e=>{
    if(e.button) return;
    cancelAnimationFrame(still);
    if(!touches.size) moved=false;
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY});
    last=middle();
  });
  addEventListener('pointermove',e=>{
    const t=touches.get(e.pointerId);
    if(!t) return;
    t.x=e.clientX; t.y=e.clientY;
    // 手指按下時會微微晃動，超過 6px 才當成拖曳，點車站才不會失靈
    if(!moved&&touches.size<2&&Math.hypot(t.x-t.sx,t.y-t.sy)<6) return;
    if(!moved) svg.classList.add('drag');
    moved=true;
    const now=middle();
    view.x-=(now.x-last.x)/view.k; view.y-=(now.y-last.y)/view.k;
    if(now.d&&last.d) zoom(now.d/last.d,now.x,now.y); else paint();
    last=now;
  });
  for(const type of ['pointerup','pointercancel']) addEventListener(type,e=>{
    if(!touches.delete(e.pointerId)) return;
    if(touches.size) last=middle(); else svg.classList.remove('drag');
  });
  const tip=frame.querySelector('.atlas-tip');
  let tipTimer;
  frame.addEventListener('wheel',e=>{
    if(e.target.closest('.atlas-card')) return;
    if(!e.ctrlKey&&!e.metaKey&&!frame.classList.contains('full')){
      tip.classList.add('on');
      clearTimeout(tipTimer);
      tipTimer=setTimeout(()=>tip.classList.remove('on'),1200);
      return;
    }
    e.preventDefault();
    zoom(Math.exp(-e.deltaY*(e.deltaMode?.05:e.ctrlKey?.01:.0022)),e.clientX,e.clientY);
  },{passive:false});
  frame.addEventListener('keydown',e=>{
    const step=90/view.k, move={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]}[e.key];
    if(e.key==='Escape'){ if(!card.hidden) shut(); else if(frame.classList.contains('full')) full.click(); return; }
    if(e.target!==frame) return;
    if(move){ e.preventDefault(); glide({x:view.x+move[0],y:view.y+move[1]}); }
    else if(e.key==='+'||e.key==='=') zoom(1.3);
    else if(e.key==='-') zoom(1/1.3);
  });
  frame.querySelector('[data-zoom="in"]').onclick=()=>glide({k:view.k*1.45});
  frame.querySelector('[data-zoom="out"]').onclick=()=>glide({k:view.k/1.45});
  frame.querySelector('[data-zoom="all"]').onclick=()=>glide({x:(left+right)/2,y:(roof+floor)/2,k:0});
  const full=frame.querySelector('[data-zoom="full"]');
  full.onclick=()=>{
    const on=frame.classList.toggle('full');
    document.documentElement.classList.toggle('atlas-open',on);
    full.setAttribute('aria-pressed',on);
    paint();
  };

  // ---- 標示：查到的路線，或單一條線 ----
  function mark(names,key,ends){
    svg.classList.toggle('focus',!!names);
    for(const [name,node] of nodes){ node.classList.toggle('on',!!names?.has(name)); node.classList.toggle('key',!!ends?.has(name)); }
    for(const node of svg.querySelectorAll('[data-line]')) node.classList.toggle('on',node.dataset.line===key);
  }
  function choose(key){
    for(const b of chips.children) b.setAttribute('aria-pressed',b.dataset.line===(key||''));
  }
  function showLine(key,move=true){
    const codes=[...new Set(METRO.lines[key].services.flat())];
    trip.replaceChildren();
    mark(new Set(codes.map(c=>METRO.stops[c][0])),key,new Set(METRO.lines[key].services.flatMap(p=>[p[0],p.at(-1)]).map(c=>METRO.stops[c][0])));
    choose(key);
    const link=el('a','start',say('看路線頁','Open line page','路線ページ'));
    link.href=guideLanguage.path('/metro/'+key+'/');
    fill(el('div','atlas-name',lineBadge(key),el('strong','',METRO.lines[key].name)),el('p','',METRO.lines[key].alias+' · '+stopText(codes.length)),el('div','atlas-do',link));
    if(move) fit(codes.map(spot));
  }
  function showTrip(legs){
    trip.replaceChildren();
    choose('');
    if(!legs){ mark(null); card.hidden=true; return; }
    const names=new Set(), points=[];
    for(const leg of legs){
      if(!leg.key){
        const row=[spot(leg.from),spot(leg.to)];
        trip.append(make('path',{d:trace(row),class:'foot'}));
        names.add(METRO.stops[leg.from][0]).add(leg.name); points.push(...row);
        continue;
      }
      const row=paths[leg.key][leg.service], i=row.indexOf(leg.from), j=row.indexOf(leg.to), part=row.slice(Math.min(i,j),Math.max(i,j)+1);
      const d=trace(part);
      trip.append(make('path',{d,class:'case'}),make('path',{d,style:'--route:'+METRO.lines[leg.key].color}));
      for(const token of part) if(typeof token==='string') names.add(METRO.stops[token][0]);
      points.push(...part.map(point));
    }
    mark(names,null,new Set(legs.flatMap(leg=>[leg.from,leg.to]).map(c=>METRO.stops[c][0])));
    for(const node of nodes.values()) node.classList.remove('picked','flip');
    // 起訖與轉乘站若排在一起，後面那個名字改放線的另一側
    const ends=[...new Set(legs.flatMap(leg=>[leg.from,leg.to]).map(c=>METRO.stops[c][0]))];
    summary(legs);
    fit(points);
    const k=goalK*Math.max(1,13/size/goalK), drawn=[];
    for(const name of ends){
      const [x,y]=stops[metroPlaces.get(name).id], node=nodes.get(name), wide=node.querySelector('text').getBBox().width*k+18;
      const clash=drawn.some(d=>Math.abs(d.y-y)*goalK<20&&Math.abs(d.x-x)*goalK<Math.max(d.wide,wide));
      node.classList.toggle('flip',clash);
      if(!clash) drawn.push({x,y,wide});
    }
  }
  chips.onclick=e=>{
    const button=e.target.closest('button');
    if(!button) return;
    if(!button.dataset.line||button.getAttribute('aria-pressed')==='true'){ showTrip(null); shut(); return; }
    showLine(button.dataset.line);
  };
  document.addEventListener('metro:trip',e=>showTrip(e.detail));

  // ---- 車站卡 ----
  function fill(...kids){
    const x=el('button','atlas-shut','×');
    x.type='button';
    x.setAttribute('aria-label',say('關閉','Close','閉じる'));
    x.onclick=()=>{ shut(); if(!trip.childElementCount) showTrip(null); };
    card.replaceChildren(...kids,x);
    card.hidden=false;
  }
  // 路線的摘要也放在地圖上，不必捲回上面看
  function summary(legs){
    const facts=tripFacts(legs), more=el('a','start',say('看詳細搭法','Trip details','乗り方を見る'));
    more.href='#itinerary';
    fill(el('div','atlas-name',el('strong','',METRO.stops[legs[0].from][0]+' → '+legs.at(-1).name)),
      el('p','',[facts.minutes?minuteText(facts.minutes):stopText(facts.stops),facts.fare&&say(facts.fare.full+' 元','NT$'+facts.fare.full,facts.fare.full+'元'),changeText(facts.changes)].filter(Boolean).join(' · ')),
      el('div','atlas-do',more));
  }
  function shut(){ card.hidden=true; for(const node of nodes.values()) node.classList.remove('picked'); }
  function openCard(place){
    for(const [name,node] of nodes) node.classList.toggle('picked',name===place.name);
    const page=el('a','plain',say('車站頁','Station page','駅ページ'));
    page.href=guideLanguage.path(place.path);
    const pick=(role,label)=>{
      const b=el('button',role==='to'?'action':'plain',label);
      b.type='button';
      b.onclick=()=>{
        shut();
        document.dispatchEvent(new CustomEvent('metro:pick',{detail:{role,name:place.name}}));
        if(window.metroTrip) return;
        nodes.get(place.name).classList.add('picked');
        fill(el('div','atlas-name',el('strong','',place.name)),el('p','',role==='from'?say('已設為起點，再點一個車站當終點。','Set as start. Now tap your destination.','出発駅に設定しました。到着駅を押してください。'):say('已設為終點，再點一個車站當起點。','Set as destination. Now tap where you start.','到着駅に設定しました。出発駅を押してください。')));
      };
      return b;
    };
    fill(el('div','atlas-name',el('strong','',place.name),codeBadges(place)),
      place.spot&&place.open?el('p','',place.spot.title):place.open?null:el('p','',say('規劃中，尚未通車','Planned, not open yet','計画中・未開業')),
      el('div','atlas-do',...(place.open?[pick('from',say('從這裡出發','Start here','ここから')),pick('to',say('到這裡','Go here','ここまで'))]:[]),page));
    // 車站若被卡片或邊緣擋住就移進來
    const [x,y]=stops[place.id], {width,height}=box(), sx=(x-view.x)*view.k, sy=(y-view.y)*view.k;
    if(Math.abs(sx)>width/2-60||sy<-height/2+50||sy>height/2-190) glide({x,y:y+70/view.k,k:Math.max(view.k,.8)});
  }

  new ResizeObserver(paint).observe(frame);
  if(box().width<700) view={x:790,y:600,k:.78};
  paint();
  const query=new URLSearchParams(location.search), line=query.get('line'), at=query.get('at')&&placeById(query.get('at'));
  if(window.metroTrip) showTrip(window.metroTrip);
  else if(METRO.lines[line]) showLine(line);
  else if(at){ openCard(at); glide({x:stops[at.id][0],y:stops[at.id][1]+50,k:1.1}); }
})();
