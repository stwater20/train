/* The approach to Shinagawa Shrine faces Daiichi Keihin. The broad flight of
   stairs and carved stone torii are visible between the trees on the right.
   https://shinagawa-kanko.or.jp/spot/shinagawajinja/ */
export function shrine({T,tex,box,lamp,batch,city}){
  yatsuyama({T,city,box,lamp,batch});
  yard(T,city,tex);
  const at=1170,base=s=>-8-elevAt(s),ash=0x8d9092,stone=0xb6b7af,bronze=0x354a43;
  const part=(s,x,h,w,y,d,c,tilt=0,roll=0)=>box(at+s,x,base(at+s)+h,w,y,d,c,tilt,roll);
  const light=(s,x,h,w,y,d,c)=>lamp(at+s,x,base(at+s)+h,w,y,d,c);
  // Road, pavements and crossing. Keep sightlines open between the approach
  // and the elevated railway, with the wooded bank set behind the street.
  part(0,26,.05,17,.2,145,0x596168);
  for(const x of [16,36.5]){
    part(0,x,.105,3.74,.29,145,0xb7b4a9);
    for(let s=-70;s<70;s+=5)part(s,x,.257,3.73,.012,.055,0x777875);
  }
  for(const x of [18.3,33.67,25.86,26.14])part(0,x,.165,.11,.018,145,x>20&&x<32?0xe8b05f:0xf6f0da);
  for(const x of [22,30])for(let s=-69;s<72;s+=7)if(Math.abs(s)>5)part(s,x,.16,.13,.012,3,0xe2e2dc);
  for(let j=0;j<17;j++)part(-5,19+j*.88,.179,.46,.016,3.3,0xf7f5ee);
  for(let s=-64;s<65;s+=16)for(const x of [16.6,35]){
    if(!s)continue;
    part(s,x,2.8,.11,5.42,.11,0x485054);
    light(s,x,5.55,.36,.42,.35,0xffe3a1);
    if(Math.abs(s)>18)city.tree(at+s+6,x,base(at+s+6),7+rnd(300+s)*4,s+811);
  }
  // Broad, planted terraces and a landing at the top of the stairs.
  for(const side of [-1,1]){
    for(let j=0;j<6;j++){
      const h=1.8+j*1.61;
      part(side*19,46+j*3,h/2,3.1,h,30,0x747970);
      part(side*19,46+j*3,h,3.2,.18,30,0x79935c);
      for(let z=0;z<5;z++){
        const s=side*(6.55+5.74*z+rnd(j*17+z));
        city.tree(at+s,46+j*3,base(at+s)+h,6+rnd(j+91*z)*9,j*147+z);
      }
    }
    for(let j=0;j<10;j++){
      const s=side*(6+j*3);
      part(s,40.2,1.04,.56,1.97,.56,stone);
      part(s,40.2,2.05,.72,.16,.77,ash);
      part(s+side*1.5,40.2,.54,.37,.86,3.1,ash);
      part(s+side*1.5,40.2,1.55,.42,.17,3.1,stone);
    }
  }
  const rise=9.75;
  part(0,79,rise/2,33,rise,68,0x73796e);
  part(0,79,rise,33,.14,68,0xb7b29d);
  for(let i=0;i<50;i++){
    const top=.21+(i+1)*(rise-.21)/50;
    part(0,44.8+i*.355,top/2,.37,top,8.16,i%3?0x8c8e89:0x858686);
    part(0,44.655+i*.355,top,.098,.036,8,0xccc8b9);
    if(i%5===0)for(const s of [-3.9,0,3.9])part(s,44.82+i*.355,top+.45,.065,.9,.065,bronze);
  }
  for(const s of [-3.9,0,3.9])part(s,53.46,rise*.5+1.1,20.2,.092,.094,bronze,.494);
  const cylinders=[],details=[];
  const pillar=(s,x,h,r,y,c,ax=0)=>cylinders.push({s:at+s,lat:x,h:base(at+s)+h,sx:r,sz:r,sy:y,c,ax});
  for(const d of [-1,1]){
    pillar(d*2.85,41.9,4.09,.404,7.8,stone,d*.05);
    pillar(d*3,41.9,.65,.61,.9,ash);
    pillar(d*3,41.9,1.18,.54,.2,0xbdbdb4);
    // Recessed, winding relief along each column.
    for(let i=0;i<38;i++){
      const angle=d*i*.31, s=d*(2.98-i*.006)+.34*Math.sin(angle);
      details.push({s:at+s,lat:41.9+.36*Math.cos(angle),h:base(at+s)+1.45+.113*i,
        sx:.132,sy:.145,sz:.148,c:i%3?0x747970:0x858a80});
    }
    part(d*2.85,41.9,7.67,1.04,.31,1.02,ash);
    for(const j of [0,1,2]){
      const x=43.9+j*9.3, z=d*4.16,h=.32+j*4.86;
      part(z,x,h+.73,.6,1.6,.6,ash);
      part(z,x,h+1.66,1.07,.24,1.07,stone);
      light(z,x,h+2.12,.78,.75,.78,0xffd089);
      part(z,x,h+2.58,1.22,.21,1.22,bronze);
      pillar(z,x,h+2.89,.23,.48,stone);
    }
  }
  part(0,41.9,6.28,.66,.45,7.72,ash);
  part(0,41.9,7.97,.84,.58,9.65,stone);
  part(0,41.9,8.32,1.12,.18,9.95,bronze);
  for(const side of [-1,1]){
    part(side*5.4,41.9,8.09,.85,.57,1.19,stone,0,side*.19);
    part(side*5.4,41.9,8.44,1.12,.19,1.26,bronze,0,side*.19);
  }
  part(0,41.5,7.09,.18,1.56,1.08,0x4f4531);
  // Receding eaves, copper roof and vermilion lattice above the gate.
  part(0,72,12.3,10,5,16.4,0x943528);
  for(let j=-6;j<=6;j++){
    part(j*1.24,66.93,12,.28,4.53,.24,0xa8341e);
    part(j*1.24,66.73,14.1,.85,.26,.55,0xe0c49c);
    if(j>-6)part(j*1.24-.62,66.96,12.4,.15,2.29,.85,0x3f2421);
  }
  for(const side of [-1,1]){
    for(let j=0;j<5;j++){
      const x=71.6+side*(.92+1.63*j),h=18.2-1.12*j+.089*j*j;
      part(0,x,h,2.2,.54,17+j*1.19,bronze,-side*(.6-.092*j));
    }
    part(side*10.5,71.6,15.02,16.6,.4,.37,0x20332e);
  }
  part(0,71.6,18.98,.77,.54,18.7,0x233931);
  const material=new T.MeshLambertMaterial();
  batch(new T.CylinderGeometry(.92,1,1,10),material,cylinders,440,true);
  batch(new T.IcosahedronGeometry(1,0),material,details,216);
  const plaque=tex(128,512,c=>{
    c.fillStyle='#585851';c.fillRect(0,0,128,512);
    c.fillStyle='#cacac2';c.fillRect(2,0,124,512);
    c.font='bold 100px serif';c.textAlign='center';c.fillStyle='#343936';
    [...'品川神社'].forEach((letter,i)=>c.fillText(letter,64,110+i*119));
  });
  part(5.36,40,2.56,1.14,5.12,1.16,stone);
  batch(new T.PlaneGeometry(1,1),new T.MeshLambertMaterial({map:plaque}),
    [{s:at+5.36,lat:39.4,h:base(at+5.36)+2.85,ry:-Math.PI/2,sx:1.1,sy:4.36}],390);
}

// The green through-truss predates the replacement viaduct. Use both rail
// frames for the ends of each diagonal so the joints meet on the S curve.
function yatsuyama({T,city,box,lamp,batch}){
  const anchor=315,origin={...fr(anchor)},group=new T.Group();
  group.name='yatsuyama-truss';
  const {beam,finish}=city.framework(group);
  const point=(s,x,y)=>{
    const f=fr(s),dx=f.x-origin.x+f.rx*x,dz=f.z-origin.z+f.rz*x;
    return [dx*origin.rx+dz*origin.rz,f.y-origin.y+y,-dx*origin.dx-dz*origin.dz];
  };
  const olive=0x667c42,edge=0x809654,shadow=0x334b32,oxide=0x79503c;
  const mid=LOOP_LAT*.5,span=5.88,top=9.52;
  // Reserve the throat below the bridge. Plant both outer edges and keep
  // the office blocks entirely outside the JR right of way.
  const blocks=[];
  for(const [s,x,height,w] of [[235,-37,26,23],[268,-45,47,31],[305,-61,53,28],
    [354,-66,32,21],[401,-78,27,19],[253,72,44,18],[331,60,29,28],[390,51,26,17]]){
    const y=-8-elevAt(s);
    blocks.push({s,lat:x,h:y+height*.5,sx:w,sy:height,sz:28,c:0xc1d0d5});
    box(s,x,y+height-1,w+.4,2.15,28.51,0xd6d5ca);
    box(s,x,y+height+.9,w*.58,1.84,14.4,0x899692);
    lamp(s-9,x+4,y+height+1.99,.32,.4,.3,0xef604a);
  }
  batch(new T.BoxGeometry(),city.facades[1],blocks,890);
  for(let s=208;s<393;s+=7){
    const verge=s<315?20+(s-208)*.16:37+(s-315)*.44;
    for(const x of [-verge,Math.max(30,58-(s-230)*.4)]){
      if(x>0&&s<318)continue;
      city.tree(s,x,-8-elevAt(s),6.41+rnd(s)*5,s+122);
    }
  }
  const bolt=[];
  for(const d of [-1,1]){
    const x=mid+d*span,inside=x-d*.24;
    for(let i=0;i<14;i++){
      const s=259+i*8,h=i%2?top:.18;
      const near=point(s,x,h),far=point(s+8,x,top+.18-h);
      beam(near,far,.46,(i===0||i===13)?oxide:olive,.45);
      beam(point(s,inside,h),point(s+8,inside,top+.18-h),.064,edge,.27);
      for(const y of [-.37,.23,top-.16,top+.18]){
        if(y>8&&(i===0||i===13))continue;
        beam(point(s,x,y),point(s+8,x,y),.52,y<0?shadow:olive,.31);
      }
      // Gusset plates and rows of rivets on the inward faces.
      box(s,x,h,.64,.86,1.34,edge);
      for(const off of [-.42,0,.42])for(const up of [-.23,.23])
        bolt.push({s:s+off,lat:x-d*.33,h:h+up,sx:.056,sy:.056,sz:.056,c:shadow});
      if(i>0&&i<13){
        beam(point(s,x,top-.15),point(s+8,mid-d*span,top-.15),.155,shadow);
        if(i%2)beam(point(s,x,top-.23),point(s,mid,top-.23),.27,olive,.42);
      }
      if(!(i%2)){
        beam(point(s,inside,.36),point(s,inside,1.53),.063,0xa6a49a);
        for(const height of [.95,1.5])
          beam(point(s,inside,height),point(s+16,inside,height),.061,0xb2b7ae);
        lamp(s,x-d*.31,1.29,.1,.26,.13,0xffda96);
      }
    }
    for(const s of [267,363]){
      beam(point(s,x,top-.2),point(s,x-1.95*d,top-1.63),.2,olive);
      beam(point(s,x-1.95*d,top-1.63),point(s,mid,top-1.63),.19,shadow);
    }
  }
  // Turquoise railings on the adjacent road bridge.
  for(let s=255;s<374;s+=3){
    box(s,16,-.45,11,.74,3.18,0x646864);
    box(s,12,-.012,3,.16,3.13,0xa59c8c);
    for(const x of [10.54,21.5]){
      box(s,x,.58,.16,1.24,.18,0x619f96);
      box(s,x,1.16,.18,.13,3.16,0x92c0b3);
      for(const d of [-1,1])box(s+d*.72,x,.61,.06,.076,1.83,0x62958a,0,d*.58);
    }
    if(s%9===3)box(s,17.5,-.068,.123,.03,4.1,0xf2efe0);
  }
  batch(new T.IcosahedronGeometry(1,0),new T.MeshLambertMaterial(),bolt,150);
  finish();
  group.children[0].castShadow=group.children[0].receiveShadow=true;
  city.anchored(group,anchor,0,0,680);
}

// JR tracks pass below the truss on a different alignment. Join the
// parallel station throat and the oblique crossing as a continuous fan.
function yard(T,city,tex){
  const group=new T.Group(),frame=city.framework(group),origin={...fr(315)};
  group.name='shinagawa-yard';city.anchored(group,315,0,-7.93-origin.y,885);
  const x=z=>z<0?.418*z:32*Math.tanh(z*.014);
  const gravel=tex(256,512,c=>{
    c.fillStyle='#655e57';c.fillRect(0,0,256,512);
    for(let i=0;i<12000;i++){
      c.fillStyle=['#685c4a','#8a8072','#514c44','#635449'][i%4];
      c.fillRect(rnd(i)*256,rnd(i+997)*512,3,3);
    }
    for(let i=0;i<12;i++){
      const y=i*512/12;
      c.fillStyle='#332e26';c.fillRect(58,y,140,17);
      c.fillStyle=i%3?'#857e74':'#756e64';c.fillRect(60,y,136,12);
    }
    for(const a of [96,157]){
      c.fillStyle='#503b2d';c.fillRect(a-4,0,14,512);
      c.fillStyle='#c1c1b5';c.fillRect(a,0,5,512);
    }
  },true);
  const pos=[],uv=[],face=[];
  for(let z=-180;z<=550;z+=5){
    const i=pos.length/3;
    for(const d of [-1,1]){
      pos.push(x(z)+d*19.2,0,z);
      uv.push(d*4,z/8);
    }
    if(z<550)face.push(i,i+2,i+1,i+1,i+2,i+3);
    if(z%35===0&&z>-176&&Math.abs(z)>92){
      for(const d of [-1,1]){
        const a=x(z)+d*19.85;
        frame.beam([a,0,z],[a,7.16,z],.29,0x707472);
        frame.beam([a,5.04,z],[a-d*2.76,6.43,z],.115,0x656764);
      }
      for(const h of [6.43,7])frame.beam([x(z)-20,h,z],[x(z)+20,h,z],.16,0x51595b);
      for(let j=-20;j<20;j++)frame.beam([x(z)+j,6.43,z],[x(z)+j+1,7,z],.093,0x545958);
    }
    for(const d of [-1,1]){
      for(const h of [.38,1.1])frame.beam([x(z)+d*20,h,z],[x(z+5)+d*20,h,z+5],.096,0x627074);
      frame.beam([x(z)+d*20,0,z],[x(z)+d*20,1.16,z],.12,0x627074);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(face);g.computeVertexNormals();
  const m=new T.Mesh(g,new T.MeshLambertMaterial({map:gravel,side:T.DoubleSide}));
  m.receiveShadow=true;group.add(m);frame.finish();
}
