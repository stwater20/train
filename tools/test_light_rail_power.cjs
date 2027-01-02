// node tools/test_light_rail_power.cjs
'use strict';
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');
const T=require('../track/vendor/three.r149.min.js');
const source=file=>readFileSync(join(__dirname,'../js',file+'.js'),'utf8');
const {lines,metroRoute,buildLightRailWires,metroTrackOffset}=vm.runInNewContext(
  source('metro-loop')+'\n'+source('metro-network')+'\n'+source('metro-layout')+'\n'+source('metro-levels')+'\n'+source('metro-decks')+'\n'+source('metro-run')+'\n;({lines:METRO.lines,metroRoute,buildLightRailWires,metroTrackOffset})',
  {URLSearchParams,LANG:'zh',LANG_PATH:{zh:'/'},L:s=>s});
const route=q=>metroRoute({electric:true,thirdRail:true},'?line='+q);
for(const id in lines)assert.equal(route(id).thirdRail,!['v','k','c'].includes(id),id);
const c=route('c');
assert.equal(c.electric,true);
assert.equal(c.trainLen,34.16);
assert.equal(c.cars,5);
assert.equal(c.lineMax,50);
// An empty rendering kit would fail immediately if this tried to draw a pole.
buildLightRailWires({},c.wireGaps,c);

let trips=0;
for(const id of ['v','k'])for(const path of lines[id].services){
  // Check both directions and trips which start or end at the junction itself.
  for(const from of path)for(const to of path){
    if(from===to)continue;
    const r=route(id+'&start='+from+'&end='+to);
    const codes=r.stations.map(st=>st.code);
    const gap=codes.includes('V09')&&(codes.includes('V10')||codes.includes('V28'));
    assert.equal(r.wireGaps.length,Number(gap));
    if(gap){
      const v=r.stations.find(st=>st.code==='V09').pos;
      const [a,b]=r.wireGaps[0];
      assert.equal(b-a,120);
      assert.equal(a>v,codes.indexOf('V09')<codes.length-1&&['V10','V28'].includes(codes[codes.indexOf('V09')+1]));
      for(const st of r.stations)assert(b<st.pos-r.platLen||a>st.pos+29);
    }
    trips++;
  }
}

// A sloping track reveals absolute-height errors in the wire and supports.
for(const q of ['k','v','v&start=V28&end=V09','v&start=V09&end=V08']){
  const r=route(q), wires=[],supports=[];
  const RT=.52,LOOP_LAT=4.2,S0=-670,S1=r.stations.at(-1).pos+970;
  const fr=s=>({x:0,z:s,y:s*.01,rx:1,rz:0});
  const line=points=>{
    const wire=new T.Line(new T.BufferGeometry().setFromPoints(points));
    wires.push(points);return wire;
  };
  const inst=(geometry,material,items)=>{
    geometry.computeBoundingBox();
    const {min,max}=geometry.boundingBox;
    for(const {s,lat,h} of items){
      if(h+min.y<RT+5.28){
        for(const rail of [0,metroTrackOffset(s,r.stations,r.platLen,-LOOP_LAT)])
          assert(Math.abs(lat-rail)>1.6+max.x,'mast inside track envelope');
        supports.push(s);
      }
      for(const [a,b] of r.wireGaps)assert(s<=a||s>=b);
    }
  };
  buildLightRailWires({T,M:{},fr,line,inst,RT,LOOP_LAT,S0,S1},r.wireGaps,r);
  assert.equal(wires.length,2*(1+r.wireGaps.length));
  for(const [j,points] of wires.entries()){
    assert(supports.includes(points[0].z)&&supports.includes(points.at(-1).z));
    for(const p of points){
      assert(Math.abs(p.x-(j%2)*metroTrackOffset(p.z,r.stations,r.platLen,-LOOP_LAT))<1e-6);
      assert(Math.abs(p.y-p.z*.01-RT-5.29)<1e-6);
      for(const [a,b] of r.wireGaps)assert(p.z<=a||p.z>=b);
    }
  }
}
console.log(trips+' light rail trips, both contact wires and mast clearances verified');
