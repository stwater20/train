// node tools/test_metro_layout.cjs
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const context=vm.createContext({URLSearchParams,LANG:'zh',LANG_PATH:{zh:'/'},L:s=>s,LOOP_LAT:4.2,
  smooth:(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);}});
for(const file of ['network','layout','levels','decks','run','scene'])
  vm.runInContext(fs.readFileSync(__dirname+'/../js/metro-'+file+'.js','utf8'),context);
const {lines,stops,groups,layouts}=vm.runInContext(
  '({lines:METRO.lines,stops:METRO.stops,groups:metroDeckGroups,layouts:metroDeckIndex})',context);
const coverage=new Set(),observed=new Map();
let visits=0;
for(const [key,line] of Object.entries(lines))for(const path of line.services){
  for(const trip of [path,[...path].reverse()]){
    const route=context.ROUTE=context.metroRoute({},new URLSearchParams({line:key,start:trip[0],end:trip.at(-1)}));
    const length=context.PL=route.platLen,stations=context.STATIONS=route.stations;
    const plan=context.metroTrackPlan(-660,stations.at(-1).pos+950);
    for(const st of stations){
      const marker=key+':'+st.code+(route.forward?'+':'-');
      coverage.add(st.code);
      const active=st.banks.filter(b=>b.boarding);
      assert.equal(active.length,1,marker);
      assert.equal(Math.abs(active[0].x),0,marker);
      assert.equal(st.plat,active[0].side>0?'R':'L',marker);
      assert.equal(st.banks.length,st.deck.faces.length,marker);
      if(layouts[st.code])assert.ok(st.decks.includes(st.deck),marker);
      for(const bank of st.banks){
        if(!bank.key)continue;
        const svc=context.metroFaceService(st,bank);
        assert.equal(stops[svc.code][1],st.slug,marker);
        assert.ok(stops[svc.terminus],marker);
        for(const rail of st.tracks){
          const distance=(rail-bank.x)*bank.side;
          assert(distance<=0||distance>=(route.thirdRail?12:10),marker+' platform fouls track');
        }
      }
      for(const s of [st.pos-length+21,st.pos,st.pos+29]){
        const xs=[0,...plan.lines.filter(l=>l.s<=s&&s<=l.e).map(l=>l.lat(s))].sort((a,b)=>a-b);
        assert.equal(xs.length,st.tracks.length,marker);
        xs.forEach((x,i)=>assert(Math.abs(x-st.tracks[i])<.0001,marker));
        if(st.returnX!=null)assert(Math.abs(context.metroReturnTrack(s)-st.returnX)<1e-6,marker);
      }
      if(/^Y1[234]$/.test(st.code)){
        const bridge=plan.stacked[0];
        assert.equal(Math.abs(bridge.lat(st.pos)),0);
        assert.equal(bridge.rise(st.pos),route.forward?8.15:-8.15);
      }
      observed.set(marker,[st.level,st.tracks.length,st.plat,active[0].num]);
      visits++;
    }
  }
}
assert.equal(coverage.size,Object.keys(stops).length);
for(const [id,level,count,side,num] of [
  ['bl:BL11+','B2',2,'R','1'],['g:G12-','B3',2,'R','4'],['bl:BL12-','B3',2,'L','4'],
  ['r:R10+','B4',2,'L','1'],['bl:BL06-','B5',1,'R','2'],['o:O06+','B2',2,'R','1'],
  ['r:R22+','2F',4,'L','1'],['r22a:R22+','2F',4,'R','4'],['a:A8+','3F',4,'L','1'],
  ['a:A9-','3F',4,'R','2'],['y:Y12-','5F',1,'R','2'],['k:K06+','2F',3,'L','3']
])assert.deepEqual(observed.get(id),[level,count,side,num],id);
console.log(visits,'stops,',coverage.size,'station codes,',groups.size,'sites with level data,',
  Array.from(groups.values()).reduce((n,g)=>n+g.size,0),'platform levels');
