/* 捷運路網圖：座標來自 tools/metro_map.py，站名取自 METRO（依頁面語言）。
   像售票機上方那張圖：起點標「你在這裡」，每站標從起點過去的票價或分鐘數，點一站就查。
   起訖、路線等狀態由 js/metro-guide.js 放在 window.metroView，改變時發 metro:view；這裡點到車站或路線時發 metro:pick。 */
'use strict';
(()=>{
  const page=document.querySelector('#map'), frame=page?.querySelector('.atlas');
  if(!frame||typeof METRO_MAP!=='object'||!window.metroView||typeof METRO!=='object') return;
  const loader=frame.querySelector('.atlas-load');
  loader.querySelector('span').textContent=say('正在標示車站與票價','Placing stations and fares','駅名と運賃を表示中');
  const NS='http://www.w3.org/2000/svg', {stops,paths,tags}=METRO_MAP;
  const svg=frame.querySelector('svg'), desk=page.querySelector('.desk'), row=page.querySelector('.line-row'), sheet=page.querySelector('#itinerary');
  const latin=guideLanguage.lang==='en', size=latin?14:17, lead=latin?15:19;
  const make=(tag,attrs,...kids)=>{ const n=document.createElementNS(NS,tag); for(const k in attrs) n.setAttribute(k,attrs[k]); n.append(...kids); return n; };
  const spot=code=>stops[METRO.stops[code][1]];
  const point=token=>typeof token==='string'?spot(token):token;
  const pick=detail=>document.dispatchEvent(new CustomEvent('metro:pick',{detail}));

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

  // ---- 車站：圓點、數字、站名 ----
  const wrap=(name,most)=>{
    if(!latin) return [name];
    const rows=[];
    for(const word of name.replace('/','/ ').split(' ')){
      if(rows.length&&(rows.at(-1)+' '+word).length<=most) rows[rows.length-1]+=' '+word; else rows.push(word);
    }
    return rows;
  };
  const ROUND=16;   // 放得下兩位數的圓
  const nodes=new Map();
  for(const place of metroPlaces.values()){
    const [x,y,normal]=stops[place.id], [side,most]=(latin&&METRO_MAP.en[place.id]||normal).match(/[A-Z]+|\d+/g), keys=[...new Set(place.codes.map(c=>c.key))], hub=keys.length>1;
    // 新店區公所的英文名分成三行，起點標籤移位時才不會蓋到小碧潭。
    const rows=wrap(place.name,place.id==='g02'?10:most||(/[EW]/.test(side)?14:13));
    const name=make('text',{class:'name','font-size':size,style:`--x:${x}px;--y:${y}px`},...rows.map(r=>{ const t=make('tspan',{}); t.textContent=r; return t; }));
    const dot=make('circle',{cx:x,cy:y,class:'dot'}), num=make('text',{x,y:y+5.3,class:'num','text-anchor':'middle'});
    const link=make('a',{href:guideLanguage.path(place.path),class:'stop'+(hub?' hub':'')+(place.open?'':' planned'),tabindex:-1,'data-keys':keys.join(' '),
      style:'--route:'+METRO.lines[keys[0]].color},make('circle',{cx:x,cy:y,r:21,class:'hit'}),dot,num,name);
    link.addEventListener('click',e=>{ if(e.metaKey||e.ctrlKey||e.shiftKey) e.stopPropagation(); });
    link.addEventListener('dragstart',e=>e.preventDefault());
    nodes.set(place.name,{place,link,name,num,dot,x,y,side,hub,tall:(rows.length-1)*lead});
    marks.append(link);
  }
  // r：圓的半徑；half：站上的牌子左右實際有多寬（「你在這裡」比圓寬）
  function seat({tall},side,r,half=r){
    const slant=side.length>1, near=slant?r*.72+4:Math.max(15,r+6), dx=/E/.test(side)?(slant?near:half+6):/W/.test(side)?-(slant?near:half+6):0;
    const rise=slant?Math.max(20,near+4):near;
    return {dx,rise,top:/N/.test(side)?-rise-tall:/S/.test(side)?rise+size*.8:size*.36-tall/2};
  }
  const breadth=node=>node.wide||=Math.max(...[...node.name.children].map(t=>t.getComputedTextLength()));
  const anchor=side=>/E/.test(side)?'start':/W/.test(side)?'end':'middle';
  function label(node,r,half=r,side=node.side){
    const {name,tall}=node, {dx,rise,top}=seat(node,side,r,half);
    node.now=side;
    name.setAttribute('text-anchor',anchor(side));
    [...name.children].forEach((t,i)=>{ t.setAttribute('x',dx); t.setAttribute('y',top+i*lead); });
    name.style.setProperty('--flip',(/N/.test(side)?1:-1)*(rise*2+size*.8+tall)+'px');
  }
  for(const [key,places] of Object.entries(tags)) for(const [x,y] of places){
    const line=METRO.lines[key], t=make('text',{x,y:y+6,'text-anchor':'middle'});
    t.textContent=line.badge;
    const tag=make('g',{class:'tag'+(line.dark?' dark':''),'data-line':key,style:'--route:'+line.color},make('rect',{x:x-19,y:y-14,width:38,height:28,rx:7}),t);
    if(line.loop){
      const name=make('text',{class:'loop-name',x,y:y+44,'text-anchor':'middle'});
      const units=make('text',{class:'loop-units',x,y:y+70,'text-anchor':'middle'});
      name.textContent=line.name;
      units.textContent=say('數字為從起點出發的分鐘數','Minutes from the starting stop','出発駅からの所要時間（分）');
      tag.append(name,units);
    }
    tag.addEventListener('click',()=>{ if(!moved) pick({line:key}); });
    labels.append(tag);
  }
  // 起點的牌子
  const pinText=make('text',{'text-anchor':'middle',y:4.6}), pinBox=make('rect',{y:-13,height:26,rx:8}), pin=make('g',{class:'pin'},pinBox,pinText);
  pinText.textContent=say('你在這裡','You are here','現在地');
  // 查到搭法時，沿線跑到終點的光點
  const runner=make('g',{class:'runner'},make('circle',{r:15,class:'glow'}),make('circle',{r:7}));
  svg.append(lines,trip,labels,marks,pin);
  const pinHalf=pinText.getComputedTextLength()/2+9;
  pinBox.setAttribute('x',-pinHalf); pinBox.setAttribute('width',pinHalf*2);

  // ---- 牌子比圓寬，起點和隔壁的站名照原本的方向可能互相壓到：換到不壓站名、圓與路線的那一側 ----
  const rails=[];   // 路線上每隔幾步取一點
  for(const row of Object.values(paths).flat()) row.map(point).forEach(([x,y],i,pts)=>{
    if(!i) return;
    const [u,v]=pts[i-1], n=Math.ceil(Math.hypot(x-u,y-v)/6);
    for(let j=0;j<n;j++) rails.push([u+(x-u)*j/n,v+(y-v)*j/n]);
  });
  const badges=Object.values(tags).flat().map(([x,y])=>({l:x-19,r:x+19,t:y-14,b:y+14}));
  const meet=(a,b)=>a.l<b.r&&b.l<a.r&&a.t<b.b&&b.t<a.b;
  function detour(radius){
    const sides=new Map(), here=from&&nodes.get(from.name);
    if(!here) return sides;
    const board={l:here.x-pinHalf,r:here.x+pinHalf,t:here.y-13,b:here.y+13};
    const near=[...nodes.values()].filter(n=>Math.abs(n.x-here.x)<340&&Math.abs(n.y-here.y)<170);
    const track=rails.filter(([x,y])=>Math.abs(x-here.x)<340&&Math.abs(y-here.y)<170);
    const area=(node,side=sides.get(node)||node.side)=>{
      const {dx,top}=node===here?seat(node,side,ROUND,pinHalf):seat(node,side,radius(node)), wide=breadth(node);
      const l=node.x+dx-(/E/.test(side)?0:/W/.test(side)?wide:wide/2), t=node.y+top-size*.8;
      return {l,t,r:l+wide,b:t+size+node.tall};
    };
    const apart=(a,n)=>Math.hypot(Math.max(a.l,Math.min(n.x,a.r))-n.x,Math.max(a.t,Math.min(n.y,a.b))-n.y)-radius(n);
    const covers=(a,n)=>n===here?meet(a,board):apart(a,n)<-.5;
    // 站名可以讓，牌子、圓和路線代號不能
    const hits=(node,side)=>{
      const a=area(node,side), rest=near.filter(n=>n!==node);
      return rest.filter(n=>meet(a,area(n))).length+3*(rest.filter(n=>covers(a,n)).length+badges.filter(b=>meet(a,b)).length);
    };
    // 蓋到路線，或緊貼別站的圓（會被看成那一站的名字），都盡量避開
    const cover=(node,side)=>{
      const a=area(node,side);
      return track.filter(([x,y])=>x>a.l&&x<a.r&&y>a.t&&y<a.b).length+40*near.filter(n=>n!==node&&n!==here&&apart(a,n)<4).length;
    };
    // 自己換邊還不夠時，擋住的那一站也讓一下，再回頭排一次
    const queue=[...near.filter(n=>n!==here&&meet(area(n),board)),here];
    for(let step=0;queue.length&&step<24;step++){
      const node=queue.shift();
      if(!hits(node,node.side)&&!sides.has(node)) continue;
      let best=Infinity, pick;
      for(const side of new Set([node.side,'E','W','N','S','NE','NW','SE','SW'])){
        const cost=hits(node,side)*100+cover(node,side)+(side===node.side?0:.5);
        if(cost<best){ best=cost; pick=side; }
      }
      sides.set(node,pick);
      if(best>=100) queue.push(...near.filter(n=>n!==node&&n!==here&&meet(area(node),area(n))),node);
    }
    return sides;
  }

  // ---- 每站的數字：和面板裡查到的一樣，沒有官方資料的站不標 ----
  const countBox=frame.querySelector('.atlas-count'), countNote=countBox.querySelector('p');
  let wish='fare', values=new Map(), from=null, direction, far=false, routes=new Map(), late=new Set(), hours='';
  try{ if(localStorage.getItem('metroCount')==='time') wish='time'; }catch{}
  const has=kind=>[...values.values()].some(v=>v[kind]!=null);
  const mode=()=>has(wish)?wish:wish==='fare'&&has('time')?'time':wish==='time'&&has('fare')?'fare':null;
  function count(place,dir){
    from=place;
    direction=dir;
    values=new Map();
    // 選定環線方向後，站上的分鐘數也跟著改，避免用較快的另一方向標示目的地。
    const graph=metroNetwork();
    routes=dir?new Map(graph.get(place.name).filter(edge=>edge.dir===dir).map(edge=>[edge.name,[edge]])):tripsFrom(graph,place.name);
    for(const [name,legs] of routes){
      if(!legs.length) continue;
      const facts=tripFacts(legs);
      values.set(name,{fare:facts.fare?.full,time:facts.minutes});
    }
    curfew();
    dress();
  }
  // 晚上：現在出發已經趕不上末班車的站變暗。換別的走法還到得了就不算
  function curfew(){
    const {at,eve}=taipeiNow(), known=[...routes].filter(([,legs])=>legs.length&&latestFor(legs)!=null);
    late=new Set(); hours='';
    if(eve||!known.length||at>=390&&at<1320) return;   // 最早的一段在 22:37 截止
    const first=Math.min(...known.map(([,legs])=>legEnds(legs[0]).first));
    if(at>=first) for(const [name,legs] of known) if(latestFor(legs)<at&&lastTrip(from.name,name).by<at) late.add(name);
    if(at<first||late.size===known.length){
      late.clear();
      hours=at<first?say('還沒發車，這一站的首班車 '+clock(first)+'。','Not running yet. First train here '+clock(first)+'.','まだ運転前です。この駅の始発は '+clock(first)+'。')
        :say('今天的末班車都開走了，首班車 '+clock(first)+'。','The last trains have gone. First train '+clock(first)+'.','本日の終電は終了しました。始発は '+clock(first)+'。');
    }else if(late.size) hours=say('現在 '+clock(at)+'，變暗的站已經趕不上末班車。','It is '+clock(at)+'. You can no longer reach the dimmed stops tonight.','現在 '+clock(at)+'。暗い駅には終電が間に合いません。');
  }
  document.addEventListener('metro:clock',()=>{
    if(!from) return;
    const before=hours;
    curfew();
    if(hours!==before) dress();
  });
  function dress(){
    const kind=mode(), sides=detour(node=>kind&&values.get(node.place.name)?.[kind]!=null?ROUND+1:node.hub?8.5:5.5);
    for(const node of nodes.values()){
      const here=node.place===from, value=kind&&values.get(node.place.name)?.[kind], big=value!=null&&!far&&!here;
      node.num.textContent=value??'';
      node.link.classList.toggle('count',big);
      node.link.classList.toggle('here',here);
      node.link.classList.toggle('late',late.has(node.place.name));
      node.dot.setAttribute('r',big?ROUND:node.hub?8.5:5.5);
      if(here) label(node,ROUND,pinHalf,sides.get(node)); else label(node,big?ROUND+1:node.hub?8.5:5.5,undefined,sides.get(node));
      node.link.setAttribute('aria-label',[node.place.name,node.place.codes.map(c=>c.code).join(' '),here?pinText.textContent:value==null?'':kind==='fare'?say(value+' 元','NT$'+value,value+'元'):minuteText(value),late.has(node.place.name)&&say('末班車已過','last train has gone','終電は終了')].filter(Boolean).join(' '));
    }
    if(from) pin.setAttribute('data-at',stops[from.id].slice(0,2));
    for(const b of countBox.querySelectorAll('[data-count]')){
      b.setAttribute('aria-pressed',b.dataset.count===kind);
      b.disabled=!has(b.dataset.count);
    }
    countNote.classList.toggle('now',!!hours);
    countNote.textContent=hours?hours+(late.size?say('沒有官方時刻的路線請查營運單位。',' For lines without official times, check the operator.','時刻が非公開の路線は運営会社でご確認ください。'):''):kind==='fare'?say('全票，單位：元。沒標數字的站，票價請查營運單位。','Adult single fare in NT$. For stops without a number, check the operator.','大人片道運賃（元）。数字のない駅は運営会社でご確認ください。')
      :kind==='time'?say('約幾分鐘，不含候車。沒標數字的站，時間請查營運單位。','Approximate minutes, waiting not included. For stops without a number, check the operator.','おおよその所要時間（分）。待ち時間は含みません。数字のない駅は運営会社でご確認ください。')
      :say('從這站出發的票價與時間請查營運單位。點一站可以看搭法與站數。','Check the operator for fares and times from here. Tap a stop for directions.','この駅からの運賃と時間は運営会社でご確認ください。駅を押すと乗り方を表示します。');
    pinned();
  }
  countBox.onclick=e=>{
    const button=e.target.closest('[data-count]');
    if(!button||button.disabled) return;
    wish=button.dataset.count;
    try{ localStorage.setItem('metroCount',wish); }catch{}
    dress();
  };

  // ---- 視野 ----
  const all=Object.values(stops), left=Math.min(...all.map(p=>p[0]))-60, right=Math.max(...all.map(p=>p[0]))+150;
  const roof=Math.min(...all.map(p=>p[1]))-60, floor=Math.max(...all.map(p=>p[1]))+60;
  const wide=matchMedia('(min-width:861px)'), calm=matchMedia('(prefers-reduced-motion:reduce)');
  let view={x:850,y:560,k:.9}, moved=false, still, settle=null;
  const box=()=>frame.getBoundingClientRect();
  // 面板、路線列與結果蓋住的部分不算，剩下的才是看得到的地圖
  function clear(){
    const f=box();
    let l=14, r=14, t=14, b=14;
    if(wide.matches){ l+=desk.getBoundingClientRect().right-f.left; r+=48; b+=f.bottom-row.getBoundingClientRect().top; }
    else{
      t+=countBox.offsetHeight+6;
      if(sheet.childElementCount) b+=Math.min(f.height*.55,Math.max(0,f.bottom-sheet.getBoundingClientRect().top));
    }
    return {l,r,t,b,w:Math.max(120,f.width-l-r),h:Math.max(120,f.height-t-b)};
  }
  const least=()=>{ const {w,h}=clear(); return Math.min(w/(right-left),h/(floor-roof))*.88; };
  function pinned(){
    if(!from) return;
    const [x,y]=stops[from.id], need=12/12.5/view.k;
    pin.setAttribute('transform',`translate(${x} ${y}) scale(${(view.k<.62?need:Math.min(1.12,Math.max(1,need))).toFixed(3)})`);
  }
  let queued=0,lastScale=0;
  function deferPaint(){
    if(!queued)queued=requestAnimationFrame(()=>{queued=0;paint();});
  }
  function paint(){
    if(queued){cancelAnimationFrame(queued);queued=0;}
    const {width,height}=box();
    if(!width) return;
    view.k=Math.min(2.6,Math.max(least(),view.k));
    // 不讓地圖整張拖出畫面
    // 手機的查詢結果會蓋住下半部，最南端的車站也要能移到面板上方。
    const bottom=(!wide.matches&&sheet.childElementCount)?floor+height*.25/view.k:floor;
    view.x=Math.min(right,Math.max(left,view.x)); view.y=Math.min(bottom,Math.max(roof,view.y));
    const bounds=[view.x-width/2/view.k,view.y-height/2/view.k,width/view.k,height/view.k].map(n=>n.toFixed(1)).join(' ');
    if(svg.getAttribute('viewBox')!==bounds)svg.setAttribute('viewBox',bounds);
    if(lastScale===view.k)return;
    lastScale=view.k;
    // 縮得太小時數字改回圓點，只留轉乘站或起訖站的名字，並放大到看得清楚
    svg.classList.toggle('far',view.k<.62);
    svg.classList.toggle('tiny',view.k<.34);
    svg.classList.toggle('mini',view.k<.19);
    const need=13/size/view.k;
    svg.style.setProperty('--s',view.k<.62?Math.min(1.6,Math.max(1,need)):1);
    svg.style.setProperty('--sk',Math.max(1,need));
    if(far!==(far=view.k<.62)) dress(); else pinned();
  }
  function glide(target,now){
    cancelAnimationFrame(still);
    if(now||calm.matches){ view={...view,...target}; paint(); return; }
    const from={...view}, start=performance.now(), goal={...view,...target};
    const tick=now=>{
      const t=Math.min(1,(now-start)/320), e=1-(1-t)**3;
      for(const key of ['x','y','k']) view[key]=from[key]+(goal[key]-from[key])*e;
      paint();
      if(t<1) still=requestAnimationFrame(tick);
    };
    still=requestAnimationFrame(tick);
  }
  // 把一點放到看得到的地圖正中央
  const centre=(x,y,k)=>{ const {l,r,t,b}=clear(); return {x:x-(l-r)/2/k,y:y-(t-b)/2/k,k}; };
  let goalK=1;
  function fit(points,now,most=1.15){
    const {w,h}=clear(), xs=points.map(p=>p[0]), ys=points.map(p=>p[1]), dx=Math.max(...xs)-Math.min(...xs), dy=Math.max(...ys)-Math.min(...ys);
    // 邊上留給站名：放大時照地圖的比例，縮小時站名大小固定，照畫面算
    const ring=page.classList.contains('loop-view'), padding=latin&&ring?145:90;
    goalK=Math.min(most,w/(dx+150),h/(dy+padding),Math.max(60,w-(ring?110:140))/(dx||1),Math.max(60,h-(ring?48:60))/(dy||1));
    // 起訖與轉乘站的名字寫在哪一側，就往哪一側多留，左右都不切到
    const ends=[...nodes.values()].filter(n=>n.link.classList.contains('key')&&points.some(([x,y])=>x===n.x&&y===n.y)).map(n=>{
      const long=breadth(n), here=n.place===from?pinHalf:0, gap=(n.now.length>1?16:here||10)+8;
      return [n.x,Math.max(here,/W/.test(n.now)?long+gap:/E/.test(n.now)?0:long/2),Math.max(here,/E/.test(n.now)?long+gap:/W/.test(n.now)?0:long/2)];
    });
    let start, end;
    for(let i=0;i<4;i++){
      const s=Math.max(goalK,13/size);
      start=Math.min(Math.min(...xs)*goalK-20,...ends.map(([x,a])=>x*goalK-a*s)); end=Math.max(Math.max(...xs)*goalK+20,...ends.map(([x,,b])=>x*goalK+b*s));
      if(end-start<=w) break;
      goalK*=w/(end-start);
    }
    glide(centre((start+end)/2/goalK,(Math.max(...ys)+Math.min(...ys))/2,goalK),now);
  }
  // 都看得到就不動，連點幾站比價時畫面才不會一直跳
  function seen(points){
    const {width,height}=box(), {l,r,t,b}=clear();
    goalK=view.k;
    return view.k>=.62&&points.every(([x,y])=>{
      const px=(x-view.x)*view.k+width/2, py=(y-view.y)*view.k+height/2;
      return px>l+20&&px<width-r-20&&py>t+16&&py<height-b-16;
    });
  }
  function home(now){
    const {w,h}=clear(), k=Math.min(1.2,Math.max(.76,Math.min(w/1080,h/820))), [x,y]=from?stops[from.id]:[870,600];
    const core=x>430&&x<1330&&y>240&&y<900;
    glide(core?wide.matches?centre(890,590,k):centre(x+20,y,k):centre(x,y,k),now);
  }
  function zoom(factor,cx,cy){
    const r=box(), px=(cx??r.left+r.width/2)-r.left-r.width/2, py=(cy??r.top+r.height/2)-r.top-r.height/2, before=view.k;
    cancelAnimationFrame(still);
    settle=null;
    view.k=Math.min(2.6,Math.max(least(),view.k*factor));
    view.x+=px/before-px/view.k; view.y+=py/before-py/view.k;
    deferPaint();
  }

  // ---- 拖曳：滑鼠直接拖；手機單指上下滑留給頁面，左右拖或兩指才動地圖，全螢幕時不限 ----
  const tip=frame.querySelector('.atlas-tip');
  let tipTimer;
  function hint(text){
    tip.textContent=text;
    tip.classList.add('on');
    clearTimeout(tipTimer);
    tipTimer=setTimeout(()=>tip.classList.remove('on'),1400);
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
  svg.addEventListener('touchmove',e=>{ if(e.touches.length>1&&e.cancelable) e.preventDefault(); },{passive:false});
  addEventListener('pointermove',e=>{
    const t=touches.get(e.pointerId);
    if(!t) return;
    t.x=e.clientX; t.y=e.clientY;
    // 手指按下時會微微晃動，超過 6px 才當成拖曳，點車站才不會失靈
    if(!moved&&touches.size<2&&Math.hypot(t.x-t.sx,t.y-t.sy)<6) return;
    if(!moved) svg.classList.add('drag');
    moved=true;
    settle=null;
    const now=middle();
    view.x-=(now.x-last.x)/view.k; view.y-=(now.y-last.y)/view.k;
    if(now.d&&last.d) zoom(now.d/last.d,now.x,now.y); else deferPaint();
    last=now;
  });
  for(const type of ['pointerup','pointercancel']) addEventListener(type,e=>{
    if(!touches.delete(e.pointerId)) return;
    if(type==='pointercancel'&&e.pointerType==='touch'&&!moved) hint(say('用兩指移動地圖','Use two fingers to move the map','2本指で地図を動かせます'));
    if(touches.size) last=middle();
    else{svg.classList.remove('drag');if(queued)paint();}
  });
  // 手指常常點在圓點旁邊，取最近的一站
  svg.addEventListener('click',e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey) return;
    const link=e.target.closest('.stop');
    if(link) e.preventDefault();
    if(moved||e.target.closest('.tag')) return;
    const r=box(), x=view.x+(e.clientX-r.left-r.width/2)/view.k, y=view.y+(e.clientY-r.top-r.height/2)/view.k;
    const name=e.target.closest('.name');
    let best=name?[...nodes.values()].find(n=>n.link===link):null, reach=Math.max(21,24/view.k);
    if(!best) for(const n of nodes.values()){ const d=Math.hypot(n.x-x,n.y-y); if(d<reach){ reach=d; best=n; } }
    if(best) pick({name:best.place.name});
  });
  frame.addEventListener('wheel',e=>{
    if(!e.ctrlKey&&!e.metaKey&&!page.classList.contains('full')){
      hint(say('按住 Ctrl 或 ⌘ 滾動可以縮放','Hold Ctrl or ⌘ and scroll to zoom','Ctrl か ⌘ を押しながらスクロールで拡大・縮小'));
      return;
    }
    e.preventDefault();
    zoom(Math.exp(-e.deltaY*(e.deltaMode?.05:e.ctrlKey?.01:.0022)),e.clientX,e.clientY);
  },{passive:false});
  const full=frame.querySelector('[data-zoom="full"]');
  frame.addEventListener('keydown',e=>{
    if(e.target!==frame) return;
    const step=90/view.k, move={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]}[e.key];
    if(move){ e.preventDefault(); settle=null; glide({x:view.x+move[0],y:view.y+move[1]}); }
    else if(e.key==='+'||e.key==='=') zoom(1.3);
    else if(e.key==='-') zoom(1/1.3);
  });
  page.addEventListener('keydown',e=>{ if(e.key==='Escape'&&!e.defaultPrevented&&page.classList.contains('full')) full.click(); });
  const nudge=factor=>{ const {l,r,t,b}=clear(), f=box(); zoomTo(factor,f.left+l+(f.width-l-r)/2,f.top+t+(f.height-t-b)/2); };
  function zoomTo(factor,cx,cy){
    const r=box(), px=cx-r.left-r.width/2, py=cy-r.top-r.height/2, k=Math.min(2.6,Math.max(least(),view.k*factor));
    settle=null;
    glide({x:view.x+px/view.k-px/k,y:view.y+py/view.k-py/k,k});
  }
  frame.querySelector('[data-zoom="in"]').onclick=()=>nudge(1.45);
  frame.querySelector('[data-zoom="out"]').onclick=()=>nudge(1/1.45);
  frame.querySelector('[data-zoom="all"]').onclick=()=>{ settle=now=>glide(centre((left+right)/2,(roof+floor)/2,least()),now); settle(); };
  full.onclick=()=>{
    const on=page.classList.toggle('full');
    document.documentElement.classList.toggle('atlas-open',on);
    full.setAttribute('aria-pressed',on);
  };

  // ---- 錨定廣告貼在螢幕邊緣時把圖縮短，路線列與結果面板才不會被蓋住（做法同 js/live.js 的 yieldToAd） ----
  const AD_HANDLE=26;   // 廣告上方收合鈕的高度
  let adShown=0, adTimers=[];
  function yieldToAd(){
    let space=0;
    for(const ad of document.querySelectorAll('ins[data-anchor-status]')){
      const r=ad.getBoundingClientRect();
      if(!r.width||!r.height||r.height>innerHeight*.8) continue;
      const over=r.top+r.height/2>innerHeight/2?innerHeight-r.top:r.bottom;
      if(over>-4) space=Math.max(space,Math.round(over+AD_HANDLE));
    }
    if(space===adShown) return;
    adShown=space;
    page.style.setProperty('--ad',space+'px');
    page.classList.toggle('has-ad',space>0);
  }
  const adCheck=()=>{ adTimers.forEach(clearTimeout); adTimers=[0,350,900].map(ms=>setTimeout(yieldToAd,ms)); };   // 滑入滑出需要一點時間
  const adSeen=new WeakSet();
  const adLook=()=>{
    for(const ad of document.querySelectorAll('ins.adsbygoogle')) if(!adSeen.has(ad)){
      adSeen.add(ad);
      new MutationObserver(adCheck).observe(ad,{attributes:true,attributeFilter:['style','data-anchor-status']});
      ad.addEventListener('transitionend',adCheck);
      adCheck();
    }
  };
  for(const root of [document.documentElement,document.body]) new MutationObserver(adLook).observe(root,{childList:true});
  addEventListener('resize',adCheck);
  setInterval(()=>{ if(adShown) yieldToAd(); },1000);
  adLook();

  // ---- 標示：查到的搭法，或單一條線 ----
  function mark(names,key,ends){
    svg.classList.toggle('focus',!!names);
    for(const [name,{link}] of nodes){
      link.classList.toggle('on',!!names?.has(name)); link.classList.toggle('key',!!ends?.has(name)||link.classList.contains('here'));
      link.classList.remove('goal','flip');
    }
    for(const node of svg.querySelectorAll('[data-line]')) node.classList.toggle('on',node.dataset.line===key);
  }
  function showLine(key){
    const line=METRO.lines[key], codes=[...new Set(line.services.flat())];
    // 沒有終點的環線在縮小時標出相隔較遠的代表站，避免把 C1 和 C37 當成兩端。
    const ends=line.loop?['C1','C14','C24','C32']:line.services.flatMap(p=>[p[0],p.at(-1)]);
    mark(new Set(codes.map(c=>METRO.stops[c][0])),key,new Set(ends.map(c=>METRO.stops[c][0])));
    return codes.map(spot);
  }
  function ridePath(leg){
    // 高雄的示意圖只用站點連線，直接沿乘車方向走，包含 C37 和 C1 之間的閉合段。
    if(METRO.lines[leg.key].loop) return legCodes(leg);
    const row=paths[leg.key][leg.service], i=row.indexOf(leg.from), j=row.indexOf(leg.to);
    const part=row.slice(Math.min(i,j),Math.max(i,j)+1);
    return i>j?part.reverse():part;
  }
  let strokes=[];   // 這段路每一截畫出來的線，動畫照這個順序點亮
  function showTrip(legs){
    const names=new Set(), points=[];
    strokes=[];
    for(const leg of legs){
      if(!leg.key){
        const row=[spot(leg.from),spot(leg.to)], path=make('path',{d:trace(row),class:'foot'});
        trip.append(path);
        strokes.push({leg,path,stops:[]});
        names.add(METRO.stops[leg.from][0]).add(leg.name); points.push(...row);
        continue;
      }
      const part=ridePath(leg);
      const d=trace(part), rim=make('path',{d,class:'case'}), path=make('path',{d,style:'--route:'+METRO.lines[leg.key].color});
      trip.append(rim,path);
      // 各站在這一截的幾分之幾，光點經過才亮
      let run=0;
      const stops=part.map((token,n)=>{ if(n) run+=Math.hypot(point(token)[0]-point(part[n-1])[0],point(token)[1]-point(part[n-1])[1]); return [token,run]; })
        .filter(([token])=>typeof token==='string').map(([token,at])=>({link:nodes.get(METRO.stops[token][0]).link,at:at/run}));
      strokes.push({leg,path,rim,stops});
      for(const token of part) if(typeof token==='string') names.add(METRO.stops[token][0]);
      points.push(...part.map(point));
    }
    mark(names,null,new Set(legs.flatMap(leg=>[leg.from,leg.to]).map(c=>METRO.stops[c][0])));
    nodes.get(legs.at(-1).name).link.classList.add('goal');
    return points;
  }
  // ---- 從起點一路亮到終點：光點沿線跑，轉乘時停一下，面板的分鐘數跟著跳到總時間。只跑一次，隨時可以再點別站 ----
  let running, finish=null;
  function ride(legs){
    if(calm.matches) return;
    const total=sheet.querySelector('.trip-total b'), minutes=total&&tripFacts(legs).minutes, stations=legs.reduce((n,l)=>n+(l.stops||0),0);
    const steps=[], whole=strokes.reduce((n,s)=>n+(s.size=s.path.getTotalLength()),0), pace=Math.min(2200,700+70*stations)/whole;
    let sec=0;
    strokes.forEach((stroke,i)=>{
      const {leg}=stroke, walk=i&&leg.key&&legs[i-1].key?(changeMinutes(METRO.stops[leg.from][0])||0)*60:0;
      if(i) steps.push({stroke,ms:380,from:sec,to:sec+=walk});
      steps.push({stroke,ms:Math.max(280,stroke.size*pace),from:sec,to:sec+=leg.key?leg.sec||0:(leg.walk||0)*60,go:true});
      for(const p of [stroke.rim,stroke.path]) p?.style.setProperty('visibility','hidden');
      for(const {link,at} of stroke.stops) if(i||at) link.classList.add('ahead');
    });
    svg.insertBefore(runner,pin);
    if(minutes) total.dataset.now=0;
    const start=performance.now();
    finish=()=>{
      finish=null;
      cancelAnimationFrame(running);
      runner.remove();
      if(total) delete total.dataset.now;
      for(const {path,rim,stops} of strokes){
        for(const p of [rim,path]) if(p){ p.style.visibility=''; p.style.strokeDasharray=''; }
        for(const {link} of stops) link.classList.remove('ahead');
      }
    };
    // 走到 e（0 到 1）：線亮到這裡，經過的站也亮
    const light=(stroke,e)=>{
      if(stroke.done)return;
      const {path,rim,stops,size}=stroke;
      for(const p of [rim,path]) if(p){ p.style.visibility=''; if(rim) p.style.strokeDasharray=e<1?size*e+' '+size*2:''; }
      stroke.next??=0;
      while(stroke.next<stops.length&&stops[stroke.next].at<=e+.001)
        stops[stroke.next++].link.classList.remove('ahead');
      stroke.done=e>=1;
    };
    const tick=now=>{
      let left=now-start, i=0;
      while(i<steps.length&&left>=steps[i].ms){ if(steps[i].go) light(steps[i].stroke,1); left-=steps[i++].ms; }
      if(i===steps.length) return finish();
      const {stroke,ms,from,to,go}=steps[i], t=Math.max(0,left/ms), e=go?t*t*(3-2*t):0, {x,y}=stroke.path.getPointAtLength(stroke.size*e);
      if(go) light(stroke,e);
      runner.style.setProperty('--route',stroke.leg.key?METRO.lines[stroke.leg.key].color:'var(--muted)');
      // 停著轉乘時光暈放大一下，看得出在這裡換車
      runner.setAttribute('transform',`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(Math.max(1,.75/view.k)*(go?1:1+.5*Math.sin(Math.PI*t))).toFixed(3)})`);
      if(minutes){
        const minute=String(Math.min(minutes,Math.round((from+(to-from)*(go?e:t))/60)));
        if(total.dataset.now!==minute)total.dataset.now=minute;
      }
      running=requestAnimationFrame(tick);
    };
    tick(start);
  }

  // 縮小看長途時，起訖與轉乘站若排在一起，後面那個名字改放線的另一側
  function untangle(legs){
    const k=goalK*Math.max(1,13/size/goalK), drawn=[];
    for(const name of new Set(legs.flatMap(leg=>[leg.from,leg.to]).map(c=>METRO.stops[c][0]))){
      const node=nodes.get(name), wide=node.name.getBBox().width*k+18;
      const clash=drawn.some(d=>Math.abs(d.y-node.y)*goalK<20&&Math.abs(d.x-node.x)*goalK<Math.max(d.wide,wide));
      node.link.classList.toggle('flip',clash);
      if(!clash) drawn.push({x:node.x,y:node.y,wide});
    }
  }
  function show(now){
    const {from:start,trip:legs,line,at}=window.metroView;
    finish?.();
    page.classList.toggle('loop-view',!!METRO.lines[line]?.loop);
    const shifted=start&&start!==from;
    if(shifted||direction!==legs?.[0]?.dir) count(start,legs?.[0]?.dir);
    trip.replaceChildren();
    for(const {link,place} of nodes.values()) link.classList.toggle('picked',place===at);
    const points=legs?.length?showTrip(legs):line?showLine(line):null;
    if(points){
      if(line||now||!seen(points)){ settle=quick=>fit(points,quick); settle(now); }
      if(legs){ untangle(legs); ride(legs); }
      return;
    }
    mark(null);
    if(at){ const [x,y]=stops[at.id]; if(now||!seen([[x,y]])){ settle=quick=>glide(centre(x,y,Math.max(.95,Math.min(view.k,1.3))),quick); settle(now); } }
    else if(now){ settle=home; home(true); }
    else if(view.k<.62||shifted&&!seen([stops[from.id]])){ settle=home; home(); }   // 關掉長途結果後，回到看得到數字的大小
  }
  document.addEventListener('metro:view',()=>show());
  countBox.hidden=false;
  page.style.setProperty('--row',row.offsetHeight+'px');
  show(true);
  new ResizeObserver(()=>{
    page.style.setProperty('--row',row.offsetHeight+'px');
    if(settle)settle(true);else paint();
  }).observe(frame);
  loader.hidden=true;
})();
