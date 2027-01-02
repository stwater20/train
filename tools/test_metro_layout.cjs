// node tools/test_metro_layout.cjs
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const context=vm.createContext({URLSearchParams,LANG:'zh',LANG_PATH:{zh:'/'},L:s=>s,LOOP_LAT:4.2,
  smooth:(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);}});
for(const file of ['network','loop','layout','levels','decks','alignment','run','corridor','scene'])
  vm.runInContext(fs.readFileSync(__dirname+'/../js/metro-'+file+'.js','utf8'),context);
const {lines,stops,groups,layouts}=vm.runInContext(
  '({lines:METRO.lines,stops:METRO.stops,groups:metroDeckGroups,layouts:metroDeckIndex})',context);
const coverage=new Set(),observed=new Map();
const aligned=new Set(),tramPairs=new Set(),water=new Map();
let visits=0;
for(const [key,line] of Object.entries(lines))for(const path of line.services){
  const full=line.loop?[...path,path[0]]:path;
  for(const trip of [full,[...full].reverse()]){
    const query=new URLSearchParams({line:key,start:trip[0],end:trip.at(-1)});
    if(line.loop)query.set('dir',trip===full?'cw':'ccw');
    const route=context.ROUTE=context.metroRoute({},query);
    const length=context.PL=route.platLen,stations=context.STATIONS=route.stations;
    if(line.loop){
      assert.deepEqual(Array.from(stations,s=>s.code),Array.from(trip));
      assert.equal(stations.at(-1).pos,22102,'TDX KLRT full loop');
    }
    const plan=context.metroTrackPlan(-660,stations.at(-1).pos+950);
    for(let i=1;i<stations.length;i++){
      const a=stations[i-1],b=stations[i],pair=[a.code,b.code].sort().join('-');
      const shape=context.metroAlignment(a.code,b.code,length);
      if(['r','r22a','g','g03a','o','bl','br','c'].includes(key)){
        assert(shape,pair);
        (key==='c'?tramPairs:aligned).add(pair);
        assert.equal(b.pos-a.pos,shape.distance,pair);
        const back=context.metroAlignment(b.code,a.code,length);
        assert.equal(back.distance,shape.distance,pair);
        const margin=key==='c'?60:120;
        let end=margin+40;
        for(const [j,c] of shape.curves.entries()){
          assert(c.s>=end&&c.e>c.s&&c.e<=shape.distance-length-margin,pair);
          assert(Math.abs(c.k)<=1/(key==='c'?240:280),pair);
          const mirror=back.curves.at(-j-1);
          assert.equal(mirror.s+c.e,shape.distance+40-length,pair);
          assert.equal(mirror.k,-c.k,pair);
          assert(route.curves.some(r=>r.s===a.pos+c.s&&r.e===a.pos+c.e&&r.k===c.k),pair);
          end=c.e;
        }
      }else assert.equal(shape,null,pair);
      if(a.underground||b.underground)continue;
      const begin=a.pos+29,end=b.pos-length+21;
      const leg=context.metroCorridor(begin,end,b,false);
      assert.equal(leg.parts[0].a,begin);
      assert.equal(leg.parts.at(-1).b,end);
      if(leg.crossing)assert.equal(leg.parts.filter(p=>p.wet).length,1,pair);
      if(['BR20-BR21','R26-R27','R27-R28'].includes(pair)){
        const expected=(pair==='BR20-BR21'?1:-1)*(route.forward?1:-1);
        assert(leg.parts.some(p=>p.bank===expected),pair);
      }
      const profile=Array.from(leg.parts,p=>[p.b-p.a,p.bank,p.park,p.wet]);
      if(route.forward)water.set(pair,profile);
      else{
        const opposite=profile.reverse().map(([d,bank,park,wet])=>[d,-bank,park===2?2:-park,wet]);
        const forward=water.get(pair);
        assert.equal(forward.length,opposite.length,pair);
        for(const [j,row] of opposite.entries()){
          assert(Math.abs(row[0]-forward[j][0])<1e-6,pair+' changed width');
          assert(row.every((v,k)=>!k||v===forward[j][k]),pair+' changed bank');
        }
      }
    }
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
assert.equal(aligned.size,117);
assert.equal(tramPairs.size,38);
for(const [start,end,distance] of [['C37','C1',457],['C20','C21',871],['C21A','C21',469]]){
  for(const [a,b] of [[start,end],[end,start]]){
    const route=context.metroRoute({},new URLSearchParams({line:'c',start:a,end:b}));
    assert.equal(route.stations.at(-1).pos,distance,a+' → '+b);
  }
}
console.log(aligned.size,'TRTC and',tramPairs.size,'KLRT station pairs,',water.size,'two-way surface profiles');
assert.equal(coverage.size,Object.keys(stops).length);
for(const [id,level,count,side,num] of [
  ['bl:BL11+','B2',2,'R','1'],['g:G12-','B3',2,'R','4'],['bl:BL12-','B3',2,'L','4'],
  ['r:R10+','B4',2,'L','1'],['bl:BL06-','B5',1,'R','2'],['o:O06+','B2',2,'R','1'],
  ['r:R22+','2F',4,'L','1'],['r22a:R22+','2F',4,'R','4'],['a:A8+','3F',4,'L','1'],
  ['a:A9-','3F',4,'R','2'],['y:Y12-','5F',1,'R','2'],['k:K06+','2F',3,'L','3']
])assert.deepEqual(observed.get(id),[level,count,side,num],id);
console.log(visits,'stops,',coverage.size,'station codes,',groups.size,'sites with level data,',
  Array.from(groups.values()).reduce((n,g)=>n+g.size,0),'platform levels');
