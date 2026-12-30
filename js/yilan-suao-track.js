'use strict';
// The main through roads use the simulator's rail profile and actual gauge.
// The two island platforms and the deck flare follow the same easing curve.
const suaoLoopWidth=s=>11.4*smooth(4560,4740,s)*(1-smooth(5060,5250,s));

const suaoWorksAxis=s=>-4.6-25*(1-smooth(7440,7780,s))-4*smooth(8460,8750,s)+8.6*smooth(9230,9420,s);
// Track offsets in metres, positive to the right of the cab. The long
// siding across Wulaokeng has no overhead line. Only the two running
// roads continue to the port, the North-Link pair diverges to the right.
function suaoTrack(api){
  const {T,M,batch,scene,box}=api;
  const {lot,flush}=touristLots(api),ties=[],paths=[];
  const zinc=0x858e8f,steel=0x536065,iron=0x383c3d;
  const plain=()=>0,other=()=>LOOP_LAT;
  const ballast=M.ballast.clone();
  ballast.color=M.ballast.color;
  // Sample the crossing of the two inner rails for the common crossing
  // and check rails. The first switch faces the oncoming driver.
  function switchAt(q,dir,length,side,lead,axis){
    let l=0,r=length;
    for(let j=0;j<15;j++){
      const mid=(l+r)/2,p=q+dir*mid;
      if(Math.abs(axis(p)-lead(p))<ROUTE.gauge)l=mid;else r=mid;
    }
    const s=q+dir*r,f=lot(s,0),x=lead(s);
    f(0,x-side*(ROUTE.gauge/2-.118),.485,4.45,.073,.067,steel);
    f(0,x+side*(ROUTE.gauge/2-.109),.482,3.53,.067,.065,iron);
    for(const j of [-1,1])
      f.bar([j*2.19,x-side*.415,.485],[j*2.71,x-side*.342,.485],.064,steel);
    const m=lot(q+dir*6,0);
    m(0,lead(q)+side*1.3,.428,.76,.52,.24,iron);
    m(0,lead(q)+side*1.3,.567,.77,.54,.07,zinc);
    m(0,lead(q)+side*.81,.4,.079,.85,.055,iron);
  }
  function road(a,b,axis,lead,wired=true){
    paths.push({a,b,axis,wired});
    yilanStrip(api,a,b,2,s=>{
      const x=axis(s);
      return [[x-2.15,0],[x-1.42,.288],[x+1.42,.288],[x+2.15,0]];
    },ballast,.64);
    for(const dir of [-1,1]){
      const g=s=>axis(s)+dir*ROUTE.gauge/2;
      yilanStrip(api,a,b,1.5,s=>[[g(s)-.04,.38],[g(s)-.04,.502],[g(s)+.04,.502],[g(s)+.04,.38]],M.rust);
      yilanStrip(api,a,b,1.5,s=>[[g(s)-.034,.521],[g(s)+.034,.521]],M.steel);
    }
    for(let q=Math.ceil(a/.6)*.6;q<b;q+=.6){
      const x=axis(q),sep=Math.abs(x-lead(q));
      if(sep<.58||q>13545&&q<13555)continue;
      ties.push({s:q,lat:x,h:.335,sx:Math.min(2,sep+.31),sy:.102,sz:.218,
        ry:-Math.atan2(axis(q+1)-axis(q-1),2),c:wired?0x97958b:0x746256});
    }
    if(wired)for(const h of [RT+5.45,RT+6.3]){
      const pts=[];
      for(let s=a;;s=Math.min(s+2,b)){
        const f=fr(s),x=axis(s);
        pts.push(new T.Vector3(f.x+x*f.rx,f.y+h,f.z+x*f.rz));
        if(s===b)break;
      }
      const wire=new T.Line(new T.BufferGeometry().setFromPoints(pts),M.wire);
      scene.add(wire);R3x.yilanTiles.push([wire,a,b]);
    }
  }
  function siding(a,b,x,start,end,lead=plain,wired=true,fn=null){
    const ax=fn||(s=>lead(s)+x*smooth(a,a+start,s)*(1-smooth(b-end,b,s)));
    road(a,b,ax,lead,wired);
    switchAt(a,1,start,Math.sign(x),lead,ax);
    if(end)switchAt(b,-1,end,Math.sign(x),lead,ax);
    return ax;
  }
  siding(-405,304,-9.8,166,174);
  for(const d of [-1,1]){
    const base=d<0?plain:other;
    siding(4560,5250,d*11.4,180,190,base,true,s=>base()+d*suaoLoopWidth(s));
  }
  // Spur west of the works at Dongcheng leading back into the yard.
  // https://2blog.ilc.edu.tw/2528/2023/09/16/宜蘭線鐵道百年系列工礦漁業的故鄉冬山、新馬/
  const spur=suaoWorksAxis;
  road(7390,9420,spur,plain,false);
  switchAt(9420,-1,190,-1,plain,spur);

  // The intercity pair diverges south. A separate fan of yard ladders
  // serves the cement works to the left and the storage roads to the right.
  const east=siding(9540,10478,-11,209,284);
  // Keep the western loop as the outer North-Link road. Returning it to
  // the main here would introduce two spurious diamonds in the throat.
  const fork=10422,last=11065;
  const inner=s=>LOOP_LAT+.000214*Math.max(0,s-fork)**2;
  const outer=s=>inner(s)+11*smooth(9520,9744,s)-6.4*smooth(10238,fork,s);
  let west=siding(9520,last,11,224,0,other,true,outer);
  let lead=east;
  for(let i=0;i<3;i++)
    lead=siding(9736+74*i,10217-58*i,-4.5,70,54,lead,false);
  for(let i=0;i<6;i++)
    west=siding(9750+49*i,10415-49*i,4.5,47,46,west,false);
  road(fork,last,inner,other);
  switchAt(fork,1,114,1,other,inner);

  // Su'ao's short bay is set into the north end of platform 1.
  const stub=s=>-11*smooth(12984,13140,s);
  road(12984,13254,stub,plain,true);
  switchAt(12984,1,156,-1,plain,stub);
  for(const [s,x] of [[13252,-11],[13527,21.8]]){
    const end=lot(s,x);
    for(const d of [-1,1])end.bar([-1.7,d*.51,.39],[0,d*.51,1.34],.17,steel);
    end(0,0,1.37,.23,2.12,.27,0xe0dfce);
    for(const u of [-.84,0,.84])end(-.13,u,1.37,.05,.41,.27,0xbf4833);
  }
  // The five routes meet a circular pit of radius 10. The shared renderer
  // stops both running tracks abreast at s=13605. Close the short gap
  // between its second pair of rail ends and the rim at 0.22 radians.
  const table=13615,rim=10,angle=.22,fan=lot(table,0),second=loopLat(table-rim);
  for(const d of [-1,1]){
    const u=d*ROUTE.gauge/2;
    fan.bar([-rim,second+u,.45],[-rim*Math.cos(angle)+u*Math.sin(angle),
      rim*Math.sin(angle)+u*Math.cos(angle),.45],.077,zinc,'box',.14);
  }
  // Tangent circular arcs keep the track gauge constant. Offset both
  // coordinates along the instantaneous sleeper normal, including at the
  // final rail ends. Sampling only the lateral offset narrows the gauge.
  let anchor=other;
  for(let i=0;i<4;i++){
    const theta=angle*(i+2),x=8.6+i*4.4,start=12880+i*67;
    const prev=anchor,axis=s=>prev(s)+4.4*smooth(start,start+66,s);
    const radius=(x-rim*Math.sin(theta))/(1-Math.cos(theta));
    const first=table-rim*Math.cos(theta)-radius*Math.sin(theta);
    road(start,i===3?13529:first,axis,prev,false);
    switchAt(start,1,66,1,prev,axis);
    anchor=axis;
    if(i===3)break; // The outermost storage track ends short of the road.
    const length=radius*theta,n=Math.ceil(length/.6),step=theta/n;
    const point=(t,u)=>[first-table+(radius+u)*Math.sin(t),x-radius+(radius+u)*Math.cos(t)];
    for(let j=0;j<n;j++){
      const t=(j+.5)*step,[z,m]=point(t,0);
      fan(z,m,.23,step*radius+.055,2.31,.114,0x797569,'box',0,0,t);
      fan(z,m,.335,.218,2,.102,0x746256,'box',0,0,t);
      for(const d of [-1,1]){
        const u=d*ROUTE.gauge/2,[q,p]=point(t,u);
        const span=step*(radius+u)+.006;
        fan(q,p,.447,span,.079,.129,0x795848,'box',0,0,t);
        fan(q,p,RT-.005,span,.069,.011,0xc1c4c1,'box',0,0,t);
      }
    }
  }
  batch(new T.BoxGeometry(),new T.MeshLambertMaterial(),ties,410);
  // Portals span all tracks near the station. The trellis and trusses
  // carry their own supports, leaving the wire continuous underneath.
  const free=s=>![[-134,-56],[3986,4050],[4477,4583],[4752,5028],[7988,8240],
    [9942,9982],[13287,13344]].some(([a,b])=>a<=s&&s<=b)&&!CROSSINGS.some(c=>Math.abs(c-s)<13);
  const mount=[];
  for(let s=-626;s<13496;s+=43)if(free(s))mount.push(s);
  for(const q of [3983,4054,4473,4587,7983,8245,13494]){
    if(mount.every(s=>Math.abs(s-q)>18))mount.push(q);
  }
  mount.sort((a,b)=>a-b);
  // Each independent cantilever stands normal to its road, including
  // where the North-Link curves away while the playable line bends left.
  function cantilever(f,m,d,tilt=0){
    const p=(u,h)=>[-d*u*Math.sin(tilt),m+d*u*Math.cos(tilt),h];
    const [a,x]=p(3,0);
    f(a,x,3.87,.21,.2,7.82,steel,'box',0,0,-tilt);
    f(a,x,.28,.54,.52,.59,0xaaa89d,'box',0,0,-tilt);
    f.bar(p(3,6.72),p(-.45,6.82),.075,zinc);
    f.bar(p(3,7.51),p(0,6.82),.061,steel);
    f.bar(p(3,5.27),p(.41,6.75),.076,steel);
    f.bar(p(3,6.27),p(-.32,5.95),.057,iron);
    for(let k=0;k<4;k++){
      const u=2.71-.09*k;
      f.bar(p(u-.026,6.73),p(u+.026,6.73),.15,0x644c41);
    }
  }
  function northLink(s){
    const f=lot(s,0);
    for(const d of [-1,1]){
      const axis=d<0?inner:outer,m=axis(s);
      const tilt=Math.atan2(axis(s+1)-axis(s-1),2*(1-kAt(s)*m));
      cantilever(f,m,d,tilt);
    }
  }
  for(const s of mount){
    const split=s>=fork&&s<last&&inner(s)>=14;
    if(split)northLink(s);
    const f=lot(s,0),tracks=[0,4.2],wires=[0,4.2];
    for(const p of paths)if(s>p.a&&s<p.b){
      if(split&&(p.axis===inner||p.axis===outer))continue;
      const x=p.axis(s);
      if(tracks.every(v=>Math.abs(x-v)>.75)){
        tracks.push(x);
        if(p.wired)wires.push(x);
      }
    }
    const yard=s<310||s>9460&&s<10625||s>12880;
    if(yard||tracks.length>2){
      let x0=Math.min(...tracks)-2.76,x1=Math.max(...tracks)+2.76;
      if(s<310){x0=-12.4;x1=12.75}
      if(s>12985)x0=Math.min(x0,-13.63);
      if(s>13257)x0=-12.3;
      const w=x1-x0;
      for(const x of [x0,x1]){
        f(0,x,3.9,.26,.25,7.86,steel);
        f(0,x,.32,.52,.51,.72,0xb0aca5);
      }
      for(const h of [7.28,7.88])f(0,(x0+x1)/2,h,.19,w+.29,.106,steel);
      const n=Math.ceil(w/.93);
      for(let i=0;i<n;i++)f.bar([0,x0+w*i/n,i%2?7.28:7.88],[0,x0+w*(i+1)/n,i%2?7.88:7.28],.057,zinc);
      for(const x of wires){
        f(0,x,6.75,.066,.063,1.51,iron);
        f(0,x,6,.09,1.03,.075,zinc);
        for(let i=0;i<4;i++)f(0,x,7.03-i*.078,.16,.16,.05,0x67503e);
      }
    }else{
      cantilever(f,0,-1);
      cantilever(f,LOOP_LAT,1);
    }
    // The messenger and contact wires diverge together. Keep the hangers
    // over each wire even between the last common portal and the split.
    for(let q=s+8;q<=s+32&&q<=13494;q+=8)if(free(q)){
      const drops=[0,LOOP_LAT];
      if(q>=10238&&q<=last){
        if(inner(q)-LOOP_LAT>.12)drops.push(inner(q));
        drops.push(outer(q));
      }
      for(const x of drops)box(q,x,RT+5.875,.022,.85,.024,zinc);
    }
  }
  northLink(last);
  flush();
}
