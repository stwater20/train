/* Logical platform edges and physical track centres share one coordinate
   system. The diagram reads left to right facing the reference direction.
   A P between rails has two faces. A passing track need not have a face. */
'use strict';
const metroDeckIndex={...metroTaipeiDecks,...metroOtherDecks};
const metroDeckGroups=new Map();
for(const [code,decks] of Object.entries(metroDeckIndex)){
  const slug=METRO.stops[code][1];
  if(!metroDeckGroups.has(slug))metroDeckGroups.set(slug,new Set());
  for(const deck of decks)metroDeckGroups.get(slug).add(deck);
}
function metroSection(deck){
  const {plan,faces}=deck;
  const light=faces.some(f=>/^[vkc][+*-]/.test(f));
  const half=light?7.35:8.85;
  const rails=[],edges=[];
  let x=0;
  for(let i=0;i<plan.length;i++){
    if(plan[i]!=='T')continue;
    if(rails.length)x+=plan[i-1]==='P'?half*2:4.2;
    rails.push(x);
    for(const side of [-1,1]){
      if(plan[i+side]!=='P')continue;
      const spec=faces[edges.length];
      const [,key,dir,num]=spec?.match(/^([a-z0-9]+)([+*-])(\d*)$/)||[];
      edges.push({key,dir,num,side,x,island:plan[i+2*side]==='T',index:edges.length});
    }
  }
  const bounds=[plan[0]==='P'?-half:-3.7,x+(plan.at(-1)==='P'?half:3.7)];
  return {edges,rails,bounds};
}
function metroDeckLayout(key,code,forward,layout){
  const native=metroDeckIndex[code];
  const decks=native?[...metroDeckGroups.get(METRO.stops[code][1])]:[];
  // Qizhang branch trains share the main line's two platform faces.
  const branch=key==='g03a'&&code==='G03';
  const line=branch?'g':key, positive=forward!==branch;
  const sign=positive?'+':'-';
  const matches=(edge,s)=>edge.key===line&&(edge.dir===s||edge.dir==='*');
  const fallback={plan:layout.island?'TPT':'PTTP',faces:[key+'-',key+'+']};
  const deck=native?.find(d=>metroSection(d).edges.some(e=>matches(e,sign)))||fallback;
  const {edges,rails,bounds}=metroSection(deck);
  const choose=(s,exclude)=>edges.filter(e=>e!==exclude&&matches(e,s)).sort((a,b)=>
    Number(!!deck.local?.includes(b.index))-Number(!!deck.local?.includes(a.index))||
    Number(b.dir===s)-Number(a.dir===s)||
    (a.dir==='*'?(s==='+'?b.x-a.x:a.x-b.x):0))[0];
  const active=choose(sign);
  const mirror=(positive!==(deck.opposed===line))?1:-1;
  const scale=x=>Math.round((x-active.x)*mirror*100)/100;
  const tracks=rails.map(scale).sort((a,b)=>a-b);
  const opposite=choose(positive?'-':'+',active);
  const candidate=opposite&&scale(opposite.x);
  const returnX=candidate<=-4.19?candidate:null;
  const banks=edges.map(e=>({...e,x:scale(e.x),side:e.side*mirror,boarding:e===active,
    ahead:e.dir==='*'?(METRO.lines[e.key].services[0][0]===code)===(mirror===1):((e.dir==='+')!==(deck.opposed===e.key))===(mirror===1)}));
  const level=deck.level||'';
  return {tracks,returnX,banks,bounds:bounds.map(scale).sort((a,b)=>a-b),level,
    decks,deck,island:active.island,plat:active.side*mirror>0?'R':'L',
    underground:level?/^B\d/.test(level):layout.underground};
}
// Use the station and terminus of this face's line, even if it is the
// other half of a cross-platform interchange or a short-turn branch.
function metroFaceService(st,bank){
  const key=st.code==='G03'&&ROUTE.metro==='g03a'&&bank.boarding?'g03a':bank.key||ROUTE.metro;
  const line=METRO.lines[key];
  const path=key===ROUTE.metro?ROUTE.service:
    line.services.find(p=>p.some(c=>METRO.stops[c][1]===st.slug))||line.services[0];
  const code=path.find(c=>METRO.stops[c][1]===st.slug)||st.code;
  const forward=key==='g03a'&&st.code==='G03'?ROUTE.forward:bank.dir==='*'?code!==path.at(-1):bank.dir==='+';
  const num=bank.num||metroPlatformNumber(key,code,forward);
  // A1 platforms 1/2 and A8 platforms 2/3 handle express trains.
  // https://www.tymetro.com.tw/tymetro-new/tw/_pages/service/FAQ.php?v=2
  const express=key==='a'&&(code==='A1'&&[1,2].includes(+num)||code==='A8'&&[2,3].includes(+num));
  let terminus=forward?path.at(-1):path[0];
  if(line.loop)terminus=path[(path.indexOf(code)+(forward?1:-1)+path.length)%path.length];
  if(code==='R22'&&Number(num)===3)terminus='R05';
  if(express&&forward)terminus='A13';
  return {key,code,line,path,forward,num,terminus,express};
}
