import * as T from 'three';

// Short consists for the shared route. Each horizontal section describes the
// height, half-width ratio, nose setback (centre and shoulder), mask and glass.
const profiles = {
  tra: [
    [.30,.56,.21,1.70,0,0],[.46,.79,.08,1.48,0,0],[.82,.97,0,1.31,0,0],
    [1.02,.99,.012,1.27,.32,0],[1.24,1,.04,1.26,.51,0],[1.52,1,.09,1.28,.62,0],[1.93,1,.17,1.33,.77,0],
    [2.13,1,.22,1.38,.82,.45],[2.24,1,.26,1.41,.84,.49],
    [3.15,1,.69,1.94,.97,.72],[3.26,.99,.77,2.00,.97,.68],
    [3.52,.97,1.01,2.13,.92,0],[3.76,.80,1.37,2.29,.62,0],[3.85,.55,1.67,2.36,0,0]
  ],
  thsr: [
    [.32,.53,.76,2.30,0,0],[.52,.81,.16,1.88,0,0],[.72,.89,0,1.69,0,0],
    [.82,.93,.04,1.82,.14,0],[1.10,.97,.32,2.22,.31,0],[1.35,1,.82,2.72,.41,0],
    [1.58,1,1.42,3.64,.52,0],[1.69,1,1.64,4.06,.57,0],[1.86,1,1.93,4.51,.61,.56],
    [2.18,1,2.48,4.93,.70,.65],[2.87,1,3.56,5.67,.78,.72],
    [3.12,1,4.02,5.96,.72,.65],[3.25,.99,4.29,6.15,.60,.48],
    [3.40,.96,4.67,6.30,0,0],[3.56,.88,5.21,6.55,0,0],[3.64,.67,5.74,6.69,0,0]
  ],
  trtc: [
    [.70,.93,.13,.31,0,0],[.87,1,0,.20,0,0],[1.12,1,0,.20,0,0],
    [1.45,1,0,.20,0,0],[1.76,1,.01,.21,.91,.86],[1.93,1,.02,.22,.91,.86],
    [2.97,1,.09,.29,.87,.82],[3.17,.99,.11,.31,.86,0],[3.38,.96,.15,.36,.81,0],
    [3.55,.78,.19,.41,.42,0],[3.64,.59,.24,.43,0,0]
  ]
};
const black=0x182231, metal=0x85939a, slate=0x3d4a54, orange=0xf97920, blue=0x1977ce;

// Batch painted metal and self-illuminated optics separately, per car.
function batch(car, lights=false) {
  const points=[],colors=[],paint=new T.Color();
  function quad(c,a,b,d,e) {
    paint.setHex(c);
    for (const p of [a,b,d,a,d,e]) {
      points.push(p[0],p[1],p[2]-10);
      colors.push(paint.r,paint.g,paint.b);
    }
  }
  function box(c,x,y,z,w,h,l) {
    const a=x-w/2,b=x+w/2,u=y-h/2,v=y+h/2,s=z-l/2,t=z+l/2;
    for(const k of [a,b])quad(c,[k,u,s],[k,u,t],[k,v,t],[k,v,s]);
    for(const k of [u,v])quad(c,[a,k,s],[a,k,t],[b,k,t],[b,k,s]);
    for(const k of [s,t])quad(c,[a,u,k],[a,v,k],[b,v,k],[b,u,k]);
  }
  function finish(reverse) {
    if (!points.length) return;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.computeVertexNormals();
    const Material=lights?T.MeshBasicMaterial:T.MeshLambertMaterial;
    const m=new T.Mesh(g,new Material({vertexColors:true,side:T.DoubleSide}));
    if(reverse)m.rotation.y=Math.PI;
    car.add(m);
  }
  return {quad,box,finish};
}

function buildCar(sys,index) {
  const car=new T.Group(), body=batch(car), lamps=batch(car,true);
  const {quad,box}=body;
  const fast=sys==='thsr', metro=sys==='trtc', cab=index!==1, rear=index===2;
  const rows=profiles[sys], width=fast?1.585:metro?1.55:1.445;
  const shell=metro?0xbac4c9:0xf0f0e9;
  const start=cab?(fast?6.86:metro?.48:2.45):.16, end=19.84;
  const front=([y,w,z,edge],u)=>[width*w*u,y,z+(edge-z)*(1-Math.sqrt(Math.max(0,1-u*u)))];
  // Interpolate the actual nose to seat headlamps on the curved surface.
  function lens(x,y,rx,ry,c,lit=false) {
    function at(u,h) {
      const j=rows.findIndex(row=>row[0]>=h);
      const a=rows[j-1],b=rows[j],f=(h-a[0])/(b[0]-a[0]);
      const p=front(a,u),q=front(b,u);
      return [p[0]+f*(q[0]-p[0]),h,p[2]+f*(q[2]-p[2])-(metro?(lit?.03:.022):(lit?.052:.035))];
    }
    for(let i=-5;i<5;i++) {
      const edge=j=>Math.sqrt(1-(j/5)**2)*ry;
      const u=x+rx*i/5,v=x+rx*(i+1)/5;
      (lit?lamps:body).quad(c,at(u,y-edge(i)),at(v,y-edge(i+1)),at(v,y+edge(i+1)),at(u,y+edge(i)));
    }
  }
  for(let i=1;i<rows.length;i++) {
    const a=rows[i-1],b=rows[i],y=(a[0]+b[0])/2;
    const band=fast&&y>=1.35&&y<1.69?(y<1.58?orange:slate):metro&&y>=1.12&&y<1.45?blue:
      (fast&&y<.82)||y<.46?slate:shell;
    for(const sign of [-1,1]) {
      const side=(r,z)=>[sign*width*r[1],r[0],z];
      quad(band,side(a,cab?a[3]:start),side(b,cab?b[3]:start),side(b,end),side(a,end));
      if(!cab)continue;
      const strip=(r,k)=>k<=7?r[5]*k/7:k<=10?r[5]+(r[4]-r[5])*(k-7)/3:
        r[4]+(1-r[4])*Math.sin((k-10)*Math.PI/14);
      for(let k=0;k<17;k++) {
        let color=band;
        if(fast&&y<1.69) color=y<.72?slate:k<10?shell:orange;
        else if((fast&&y>=1.69)||(!fast&&y>=(metro?1.76:.82))) {
          const glass=k<7&&a[5]&&b[5]&&(!metro||(k>2&&y>1.93));
          if(k<10)color=glass?(y>2.8?0x51768a:0x314e60):black;
        }
        const point=(r,j)=>front(r,sign*strip(r,j));
        quad(color,point(a,k),point(b,k),point(b,k+1),point(a,k+1));
      }
    }
    // Flat coupled ends sit behind a rubber gangway.
    for(const z of cab?[end]:[start,end]) {
      const u=width*a[1],v=width*b[1];
      quad(slate,[-u,a[0],z],[u,a[0],z],[v,b[0],z],[-v,b[0],z]);
    }
  }
  const [height,cap,,roof]=rows.at(-1);
  const edge=cap*width;
  quad(shell,[-edge,height,cab?roof:start],[edge,height,cab?roof:start],[edge,height,end],[-edge,height,end]);
  if(cab){
    const last=rows.at(-1);
    for(let i=-7;i<7;i++) {
      const a=front(last,i/7),b=front(last,(i+1)/7);
      quad(shell,a,b,[b[0],height,roof],[a[0],height,roof]);
    }
    for(const s of [-1,1]){
      const u=s*(fast?.35:metro?.625:.553), h=fast?1.806:metro?1.285:1.814;
      lens(u,h,fast?.16:.102,fast?.106:.15,slate);
      for(const dx of fast?[-.063,.063]:[0])
        lens(u+dx,h,fast?.05:.062,fast?.072:.093,rear?0xff3223:0xfff7d6,true);
      if(!fast&&!metro)lens(s*.095,3.426,.089,.106,rear?0x651e1e:0xfffdec,true);
      if(metro){
        lens(s*.78,1.285,.059,.082,0x63362e);
        lens(s*.649,3.249,.038,.057,0xffac41,true);
      }
    }
    if(metro) {
      box(black,0,.71,.135,.58,.355,.25);
      box(0x354653,0,2.43,.058,.98,1.417,.04);
      box(0x1c2e3a,0,2.43,.028,.90,1.36,.03);
      lamps.box(0xff8951,.87,3.111,.096,.51,.077,.025);
    }
  }
  for(const z of cab?[19.81]:[.19,19.81])box(black,0,2.08,z,2.4,2.47,.38);

  // Window recess, reflected upper sky and a shallow alloy door reveal.
  for(const s of [-1,1]) {
    function panel(c,z,y,w,h,offset) {
      const x=s*(width+offset);
      quad(c,[x,y-h/2,z-w/2],[x,y+h/2,z-w/2],[x,y+h/2,z+w/2],[x,y-h/2,z+w/2]);
    }
    function windowAt(z,w,h,offset=0) {
      panel(black,z,2.388,w,h,offset+.006);
      panel(0x365768,z,2.388,w-.068,h-.082,offset+.011);
      panel(0x62879b,z,2.388+h*.223,w-.068,h*.335,offset+.015);
    }
    const doors=metro?[2.18,7.31,12.44,17.57]:[start+.61,18.87];
    const dw=metro?1.56:.88;
    for(let i=0;i<doors.length;i++){
      const z=doors[i];
      panel(slate,z,2.089,dw,2.07,.005);
      panel(metro?0xa5b2b9:shell,z,2.089,dw-.064,2.01,.009);
      if(fast||metro)panel(fast?orange:blue,z,fast?1.463:1.285,dw-.066,fast?.226:.329,.012);
      if(metro)panel(black,z,2.098,.035,2.047,.018);
      for(const k of metro?[-.38,.38]:[0])windowAt(z+k,.455,.79,.013);
      if(i===doors.length-1)break;
      const span=doors[i+1]-z-dw;
      const n=metro?2:Math.round(span/(fast?.89:1.18));
      for(let j=0;j<n;j++)windowAt(z+dw/2+span*(j+.5)/n,span/n*(fast?.55:.81),fast?.747:.893);
    }
    if(cab&&!fast)windowAt(metro?.87:2.324,metro?.574:.616,.787);
    for(const z of [start+.56,18.88])panel(black,z,3.09,.388,.112,.012);
    if(metro)for(let r=0;r<3;r++)panel(metal,10,.935+r*.048,18.9,.013,.004);
  }
  // Articulated wheelsets, suspended underfloor equipment and roof vents.
  box(slate,0,.66,(end+start)/2,2.30,.31,end-start);
  box(black,0,.426,10.68,2.18,.34,8.7);
  for(const z of [cab&&fast?4.34:2.68,17.48]){
    box(black,0,.452,z,2.402,.332,3.22);
    for(const side of [-1,1])for(const k of [-1,1]){
      const x=side*(sys==='tra'?.534:.718);
      for(let i=0;i<12;i++){
        const point=(d,j)=>[x+d,.378+.378*Math.cos(j*Math.PI/6),z+k+.378*Math.sin(j*Math.PI/6)];
        quad(0x252d31,point(-.083,i),point(.083,i),point(.083,i+1),point(-.083,i+1));
        quad(slate,[x+side*.083,.378,z+k],point(side*.083,i),point(side*.083,i+1),[x+side*.083,.378,z+k]);
      }
      box(slate,side*1.214,.397,z+k,.145,.258,.342);
    }
  }
  for(const z of [fast?8.23:5.66,14.18]){
    box(metal,0,height+.064,z,1.55,.139,3.17);
    for(let j=-3;j<=3;j++)box(slate,0,height+.143,z+j*.33,1.24,.018,.166);
  }
  body.finish(rear);
  lamps.finish(rear);
  return car;
}

export function createPassingTrain(sys) {
  const result=new T.Group();
  result.userData.cars=[0,1,2].map(i=>{
    const car=buildCar(sys,i);
    car.position.z=10+i*20;
    result.add(car);
    return car;
  });
  return result;
}
