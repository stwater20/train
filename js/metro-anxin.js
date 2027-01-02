// 新北市捷運局「跨新店溪安心橋」及工程 BIM 圖 6、7、9（列車內透視及塗裝）。
// https://www.dorts.ntpc.gov.tw/documentary/articleInfo/pRG2leX9db5z
// https://www.dorts.ntpc.gov.tw/admin/content/upload/file/20211117/e24abaab-d892-4a63-b31a-dc61c6915f87.pdf#page=6
function metroAnxin({a,b,dir,detail,glow}){
  // Chainage increases from Xinhe Elementary School towards Shisizhang.
  // Fit the three spans between platform limits, leaving room at both ends.
  const length=Math.min(502,b-a-16);
  if(length<=0)return;
  const scale=length/502,at=t=>(a+b)/2+dir*(t-251)*scale;
  const silver=0xa8abad,edge=0xd2d6d6,web=0x767f86,shadow=0x48545c;
  const porcelain=0xf4f4ef,white=0xf9fcff,stone=0xb8b8ae;
  const sides=[-1,1];
  // fr reuses its return object. Convert both ends to world coordinates
  // before finding the midpoint so a long taut stay is a straight chord
  // even when the simulated alignment curves or changes gradient.
  function point(s,x,y){
    const f=fr(s);
    return {s,x:f.x+x*f.rx,y:f.y+y,z:f.z+x*f.rz};
  }
  function member(p,q,w,h,c,join=.04,lit=false){
    const x=(p.x+q.x)/2,y=(p.y+q.y)/2,z=(p.z+q.z)/2;
    let s=(p.s+q.s)/2;
    for(let i=0;i<3;i++){
      const f=fr(s);
      s+=f.dx*(x-f.x)+f.dz*(z-f.z);
    }
    const f=fr(s),lat=(x-f.x)*f.rx+(z-f.z)*f.rz;
    const dx=q.x-p.x,dy=q.y-p.y,dz=q.z-p.z;
    const ry=f.th+Math.atan2(dx,dz),ax=-Math.atan2(dy,Math.hypot(dx,dz));
    (lit?glow:detail)(s,lat,y-f.y,w,h,Math.hypot(dx,dy,dz)+join,c,0,ry,ax);
  }
  const deckY=-.65,top=9.35;
  // The outer rail widens towards K09. Let the maintenance walks, steel
  // webs and bracing follow that rail, keeping the overhead wire clear.
  const outer=(s,d)=>d>0?0:metroReturnTrack(s);
  const X=(s,d,x=0)=>outer(s,d)+d*(5.31+x);
  const node=(s,d,y,x=0)=>point(s,X(s,d,x),y);
  const bays=2*Math.max(12,Math.round(length/17));
  for(let i=0;i<=bays;i++){
    const s=at(502*i/bays),t=at(502*(i+1)/bays);
    const x1=X(s,-1),x2=X(s,1),mid=(x1+x2)/2;
    const upper=i%2===1,y=upper?top:deckY;
    if(!upper)detail(s,mid,-1.08,x2-x1+.97,.64,.84,web);
    else{
      detail(s,mid,top,x2-x1+.76,.61,.7,silver);
      detail(s,mid,top-.32,x2-x1+.83,.085,.82,edge);
      if(i+2<=bays){
        const end=at(502*(i+2)/bays);
        for(const d of sides)
          member(node(s,d,top+.1*d),node(end,-d,top+.1*d),.34,.21,web,.09);
      }
    }
    for(const d of sides){
      const x=X(s,d);
      detail(s,x,y,1.06,1.06,1.46,silver);
      detail(s,x-d*.555,y,.082,.79,1.29,web);
      if(!upper){
        detail(s,x-d*.35,1.01,.24,2.34,.25,shadow);
        detail(s,x-d*.44,2.14,.39,.28,.47,web);
        glow(s,x-d*.51,2.14,.31,.16,.5,0xffdf9d);
      }
      if(i===bays)continue;
      // Warren truss, cap plates, inner flange and the repaintable walk.
      const beam=(h,offset,w,depth,c)=>member(node(s,d,h,offset),node(t,d,h,offset),w,depth,c,.08);
      beam(deckY,0,1.01,1.19,silver);
      beam(top,0,.91,.85,silver);
      beam(top-.43,0,1.01,.096,edge);
      beam(.073,-1.02,1.89,.18,0x53786a);
      beam(1.22,-.58,.094,.099,shadow);
      beam(.76,-.58,.056,.064,web);
      detail((s+t)/2,X((s+t)/2,d,-.58),.69,.1,1.16,.093,web);
      const end=upper?deckY:top;
      member(node(s,d,y),node(t,d,end),.77,.73,silver,.12);
      member(node(s,d,y,-.39),node(t,d,end,-.39),.072,.81,edge,.07);
    }
  }
  // White A pylon leaning ten degrees towards the shorter cable span.
  // The proportions of the legs and sockets are illustrative.
  const base=at(225),axis=metroReturnTrack(base)/2;
  const height=130*scale-8,lean=Math.tan(Math.PI/18)*dir;
  const width=y=>9.36-8.47*Math.max(0,Math.min(1,y/(height*.82)));
  const tower=(d,y,offset=0)=>point(base+y*lean,axis+d*(width(y)+offset),y);
  const foot=(s,w)=>{
    const x=metroReturnTrack(s)/2;
    detail(s,x,-8.1,w+2.7,3.2,8.91,stone);
    detail(s,x,-6.54,w+1.3,.46,7.2,web);
    for(const d of sides)detail(s,x+d*(w*.33),-4.47,2.89,4.59,4.25,stone);
    detail(s,x,-1.97,w,1.45,4.91,stone);
  };
  foot(base,22.7);
  foot(at(374.3),16.9);
  const shoulder=.82*height;
  for(const d of sides){
    member(tower(d,-1.63),tower(d,shoulder),3.26,3.26,porcelain,.44);
    member(tower(d,.37,-1.64),tower(d,shoulder,-1.64),.26,.28,white,0,true);
    for(const t of [.12,.41,.68,.79]){
      const y=height*t;
      member(tower(d,y-.16),tower(d,y+.16),3.36,3.36,0xc1cbd0);
    }
    detail(base,axis+9.36*d,1.17,4.17,4.55,4.6,stone);
    detail(base,axis+9.36*d,3.31,4.26,.39,4.72,edge);
  }
  // Lower transverse beam above the train and traction power supply.
  const lintelY=14.5;
  detail(base+lean*lintelY,axis,lintelY,2*width(lintelY),2.2,3.35,porcelain);
  detail(base+lean*lintelY,axis,lintelY-1.13,2*width(lintelY),.14,3.41,web);
  member(tower(0,shoulder-.75),tower(0,height),4.08,4.08,porcelain);
  const cap=base+lean*height;
  detail(cap,axis,height,4.34,.47,4.34,edge);
  for(const d of sides)glow(cap,axis+1.6*d,height+.46,.43,.53,.43,0xff462e);
  // Six paired stays in each fan. The deck bushings and the shorter
  // protective sleeves continue along precisely the same axis as each stay.
  for(const bank of sides)for(let j=0;j<6;j++){
    const span=bank<0?225:149.3;
    const s=at(225+bank*span*(.23+.145*j));
    const y=height*(.675+.054*j);
    for(const d of sides){
      const p=node(s,d,top+.13),q=tower(d,y,.65);
      const mix=t=>({s:p.s+t*(q.s-p.s),x:p.x+t*(q.x-p.x),
        y:p.y+t*(q.y-p.y),z:p.z+t*(q.z-p.z)});
      member(p,q,.224,.224,white);
      member(p,mix(.032),.51,.51,web);
      member(mix(.029),mix(.038),.56,.56,edge);
      member(mix(.954),q,.51,.51,silver);
      detail(s,X(s,d),top+.09,1.16,.94,1.88,edge);
      glow(s,X(s,d,-.56),top-.31,.23,.19,.96,0xffe2ae);
    }
  }
}
