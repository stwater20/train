'use strict';
// 水平面與陸地共用八斗子端的切線座標。風浪在地面座標移動，不跟著列車滑動。
const shenaoWater=`
  vec3 surfaceColor(float d){
    vec2 q=road;
    float swell=valueNoise(q*vec2(.19,.06)+vec2(.31*time,0.));
    float chop=valueNoise(q*vec2(1.46,.33)+vec2(time*.52,swell*1.8));
    float riffle=valueNoise(q*vec2(4.4,.84)+vec2(time*.68,chop*2.));
    float bay=smoothstep(26.,135.,q.x+17.*swell);
    float light=swell*.33+chop*.47+riffle*.20;
    vec3 c=mix(vec3(.045,.57,.59),vec3(.086,.34,.55),bay)*(.70+.59*light);
    float horizon=smoothstep(75.,510.,d);
    c=mix(c,vec3(.49,.73,.84),horizon*.62);
    float crest=sin(.81*q.x+2.5*swell+.9*time+chop);
    float surf=(1.-smoothstep(27.,46.,q.x-6.*light))*smoothstep(.28,.94,crest+.36*riffle);
    vec3 view=normalize(p-cameraPosition);
    float sun=pow(max(dot(normalize(view.xz),normalize(sunDir.xz)),0.),17.);
    float sparkle=smoothstep(.76-.13*sun,.88-.09*sun,light);
    c+=vec3(1.,.94,.83)*sparkle*(.30+sun*.44)*(1.-horizon);
    return mix(c,vec3(.89,.97,.96),surf*(.45+.30*riffle));
  }
`;

function shenaoGround({T,scene,M,ribbon,S0,S1,tex}){
  const end={...fr(END)}, rock=R3x.valleyArt?.islandRidge||
    new T.MeshLambertMaterial({color:0x3f6540,side:T.DoubleSide});
  // Between the museum and Badouzi the track has doubled back on itself.
  // Use a single world mesh, so a hillside cannot fold across the returning track.
  const samples=[];
  for(let s=S0;s<S1;s+=17)samples.push({s,...fr(s)});
  const step=20;
  for(let x0=-800;x0<3600;x0+=32*step)for(let z0=-2816;z0<896;z0+=32*step){
    const vertices=[],indices=[];
    const local=samples.filter(a=>Math.abs(a.x-x0-16*step)<1030&&Math.abs(a.z-z0-16*step)<1030);
    if(!local.length) continue;
    for(let j=0;j<=32;j++)for(let i=0;i<=32;i++){
      const x=x0+i*step,z=z0+j*step,u=x-end.x,v=z-end.z;
      const along=u*end.dx+v*end.dz, sea=-(u*end.rx+v*end.rz);
      let dist=Infinity,closest;
      for(const a of local){
        const r=(a.x-x)**2+(a.z-z)**2;
        if(r<dist){dist=r;closest=a;}
      }
      const s=closest.s, delta=Math.sqrt(dist);
      const ridge=.74+.21*Math.sin(.007*x+.013*z)+.16*Math.cos(.019*x-.011*z)
        +.045*Math.sin(x*.051+z*.062)+.047*rnd(x*617+z);
      const width=s<1000?68:s<2600?31:s<3600?48:s<4020?62:s<4360?126:s<4545?53:28;
      const low=Math.min(230,Math.max(0,delta-width)*.64)*ridge;
      const shore=sea-(along< -180?65+45*Math.cos(along*.009):0);
      let y=closest.y-2.7+low;
      if(along> -420&&sea>26)y+=smooth(26,54,sea)*Math.min(0,end.y-11-y);
      if(shore>0)y+=(Math.min(y,end.y-9)-y)*smooth(0,29,shore);
      if(along>300)y-=smooth(300,700,along)*smooth(-770,-184,sea)*Math.max(0,y-end.y+8);
      // Taper distant meshes into the haze so tile edges never appear as cliffs.
      if(along< -530)y-=Math.max(0,y-end.y+12)*(1-smooth(-1180,-530,along))*smooth(-420,130,sea);
      y+=(end.y-28-y)*smooth(395,675,delta);
      vertices.push(x,y,z);
      const k=vertices.length/3-1;
      if(i&&j)indices.push(k-34,k-1,k,k-34,k,k-33);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();
    scene.add(new T.Mesh(g,rock));
  }
  // Strips at rail level close the cut and meet the lowered road bench at the coast.
  const floor=M.grass.clone();
  floor.color.setHex(0x989889);
  ribbon(S0,4545,4,[[-11,-.06],[0,-.06],[15,-.06],[62,-.21],[77,-4]],floor,{u:.14,v:.13});
  // Narrow the shelf in stages. Finish under the rock apron below sea level.
  ribbon(S0,4400,4,[[-109,-8],[-97,-.14],[-11,-.06]],floor,{u:.14,v:.13});
  ribbon(4400,4545,3,[[-51,-7],[-41,-.14],[-22,-.06],[-22,-6]],floor,{u:.14,v:.13});
  ribbon(4400,4545,3,[[-11,-4],[-11,-.06]],M.concrete);
  ribbon(4544,4545,.5,[[-41,-7],[-41,-.06],[-22,-.06],[-22,-7]],M.concrete,{caps:true});
  ribbon(4545,S1,4,[[-11,-4.6],[-11,-1.8],[-9.8,-.06],[25,-.06],[62,-.21],[76,-4]],floor,{u:.14,v:.13});
  ribbon(S0,S1,3,[[-4,.005],[-2,.005]],M.grass,{u:.38,v:.36});
  ribbon(S0,S1,3,[[2,.005],[4,.005]],M.grass,{u:.38,v:.36});
  ribbon(4545,END+260,3,[[-11,-5],[-11,-.05],[-9.8,-.05]],M.concrete);
  // Continuous access path at the foot of the station stairs.
  ribbon(4611,4748,3,[[-10.82,-.27],[-10.82,.015],[-9,.015]],M.concrete);
  const sea=new T.BufferGeometry(),water=[],uv=[];
  for(const a of [-3300,3300])for(const x of [-160,4700]){
    water.push(end.x+end.dx*a-end.rx*x,end.y-5,end.z+end.dz*a-end.rz*x);
    uv.push(x,a);
  }
  sea.setAttribute('position',new T.Float32BufferAttribute(water,3));
  sea.setAttribute('uv',new T.Float32BufferAttribute(uv,2));sea.setIndex([0,1,2,2,1,3]);sea.computeVertexNormals();
  scene.add(new T.Mesh(sea,M.bay||new T.MeshLambertMaterial({color:0x327f92,side:T.DoubleSide})));
  // Offshore silhouette and the opposite side of the bay. Keep open water between headlands.
  function cape(offset,distance,w,depth,height,seed){
    const v=[],idx=[];
    for(let j=0;j<=16;j++)for(let i=0;i<=36;i++){
      const a=(i-18)/18,b=(j-8)/8,l=offset+w*a,x=distance+depth*b;
      const t=Math.max(0,1-a*a-b*b);
      const y=height*Math.pow(t,.77)*(.82+.15*Math.sin(a*7+seed)+.08*Math.cos(b*5-a*12)+.14*rnd(i*79+j))-9;
      v.push(end.x+end.dx*l-end.rx*x,end.y+y,end.z+end.dz*l-end.rz*x);
      const k=j*37+i;
      if(i&&j)idx.push(k-38,k-1,k,k-38,k,k-37);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(idx);geo.computeVertexNormals();
    scene.add(new T.Mesh(geo,rock));
  }
  cape(-840,258,462,209,67,3);
  cape(1004,126,530,320,151,7);
  cape(-1260,1710,217,141,99,1);
  cape(-1090,1705,93,79,29,2);
}

function shenaoLandscape({T,scene,tex,box,lamp,tree,shrub,ribbon,batch,M,facade}){
  const cube=new T.BoxGeometry(1,1,1);
  const masonry=tex(512,512,(ctx,w,h)=>{
    ctx.fillStyle='#4c5149';ctx.fillRect(0,0,w,h);
    for(let i=0;i<14;i++)for(let j=-1;j<=6;j++){
      const a=i*79+j,x=(j+.5*(i%2))*w/6,y=i*h/14;
      ctx.fillStyle=['#777970','#636963','#717572','#808278','#666d69'][Math.floor(rnd(a)*5)];
      ctx.fillRect(x,y,w/6-2,h/14-2);
      ctx.fillStyle='#b4b4a555';ctx.fillRect(x,y,w/6-3,1.8);
    }
    for(let i=0;i<21000;i++){
      ctx.fillStyle=i%3?'#1b201526':'#edebca21';
      ctx.fillRect(rnd(i)*w,rnd(i+91)*h,1+rnd(i+211)*4,1+rnd(i+331)*2);
    }
    for(let i=0;i<100;i++){
      ctx.fillStyle='#222c1e10';ctx.fillRect(rnd(i)*w,0,2+rnd(i+9)*17,rnd(i+3)*h);
    }
  },true);
  const stone=new T.MeshLambertMaterial({map:masonry,color:0xdedbd0,side:T.DoubleSide});
  const dark=stone.clone();dark.color.setHex(0x929697);
  const arch=[[-2.82,-.15]];
  for(let i=0;i<=24;i++){
    const t=i*Math.PI/24;
    arch.push([-2.82*Math.cos(t),3.28+2.82*Math.sin(t)]);
  }
  arch.push([2.82,-.15]);
  for(const [a,b] of ROUTE.tunnels){
    ribbon(a,b,2,arch,dark,{u:.27,v:.25});
    ribbon(a,b,3,[[-2.52,.32],[2.52,.32]],new T.MeshLambertMaterial({color:0x3b3a37}));
    for(const d of [-1,1]){
      const x=2.64*d;
      ribbon(a,b,2,[[x,.25],[x,.68],[x+d*.26,.68]],stone,{u:.22,v:.22});
      for(const h of [1.12,1.21,2.62])ribbon(a,b,2,[[x,h],[x,h+.045]],M.rust);
      for(let s=a+4;s<b;s+=11){
        box(s,x,2.62,.08,.36,.12,0x414642);
        if(d===1)lamp(s,x-.07,3,.13,.13,.62,0xf9d59c);
      }
      // Side retaining walls and short battered wings. No rectangular panel across the bore.
      ribbon(a,b,2,[[d*2.84,-.08],[d*2.84,5.6],[d*7,8],[d*7,-.36]],stone,{u:.25,v:.26});
    }
    for(const [mouth,sign] of [[a,-1],[b,1]]){
      for(const d of [-1,1])for(let j=0;j<5;j++){
        const x=d*(8.6+j*2.15);
        shrub(mouth+sign,x,-.05,2.4,3.71+.76*rnd(mouth+j),j+mouth);
        tree(mouth-sign*2,x,.12,7+5*rnd(mouth+j*d),j+mouth);
      }
      for(let i=1;i<=24;i++){
        const [x,y]=arch[i],[u,v]=arch[i+1];
        const w=(x+u)/2,h=(y+v)/2;
        const angle=Math.atan2(v-y,u-x);
        box(mouth,w*1.074,3.28+(h-3.28)*1.074,.46,.45,.72,i%3===1?0x888a7e:0xa0a094,angle);
        box(mouth-sign*.23,w,(h+8.4)/2,.42,8.43-h,.4,0x787971);
      }
      for(const d of [-1,1]){
        box(mouth,d*5.32,4.08,4.99,8.54,.64,0x787971);
        box(mouth,d*3.03,1.63,.46,3.42,.79,0xa1a294);
        box(mouth,d*3.04,3.19,.66,.22,.91,0xb9b8aa);
        box(mouth,d*6.91,3.93,.52,8.22,1.01,0x949388);
      }
      box(mouth,0,8.44,16.4,.31,1.18,0xa2a499);
      const panel=tex(512,128,c=>{
        c.fillStyle='#333a34';c.fillRect(0,0,512,128);
        c.strokeStyle='#cbb987';c.lineWidth=5;c.strokeRect(6,6,500,116);
        c.textAlign='center';c.textBaseline='middle';c.font='bold 88px serif';c.fillStyle='#e4d1a6';
        c.fillText(a<3000?'深澳隧道':'第一號隧道',256,67);
      });
      const plate=new T.Mesh(new T.PlaneGeometry(3.9,.98),new T.MeshLambertMaterial({map:panel}));
      place(plate,mouth+sign*.39,0,7.25,sign>0?Math.PI:0);scene.add(plate);
    }
    // Canopy across the crown, with a progressively higher crest in the middle.
    for(let s=a+3;s<=b-3;s+=3){
      const h=8+12*Math.sin((s-a)*Math.PI/(b-a));
      box(s,0,(h+6.27)/2,16,h-6.27,3.25,0x434a34);
      for(let j=-3;j<=3;j++){
        const k=Math.round(s*7+j),x=j*3.5;
        const y=h*(1-Math.abs(j)*.102);
        shrub(s,x,y-.95,4,2.85,k);
        if(rnd(k)>.47)tree(s,x,y-2.8,4+rnd(k+16)*8,k);
      }
    }
  }


  // The neighbouring electrified line diverges as the diesel train turns north.
  for(const x of [-5.2,-9.4]){
    const start=-202;
    const turnout=(s)=>x-Math.max(0,s-810)**2*.0016;
    const nodes=[];
    for(let s=start;s<=996;s+=2){
      const l=turnout(s),yaw=Math.atan(.0032*Math.max(0,s-810));
      for(const d of [-.53,.53]){
        nodes.push({s,lat:l+d,h:.43,sx:.092,sy:.145,sz:2.15/Math.cos(yaw),ry:yaw,c:0x8f969a});
      }
      for(let j=0;j<3;j++)nodes.push({s:s+j*.67,lat:turnout(s+j*.67),h:.28,sx:2.21,sy:.17,sz:.23,ry:yaw,c:0x6e685c});
      if((s-start)%36===0&&x===-9.4){
        box(s,l-3,4.52,.26,9.4,.25,0x686866);
        box(s,l,7.92,9.7,.23,.21,0x626a6a);
        box(s,l-.54,7,4.25,.09,.12,0x666963,.41);
      }
      if(s<966)for(const h of [6,7.85])nodes.push({s,lat:l,h,sx:.034,sy:.038,sz:2.12/Math.cos(yaw),ry:yaw,c:0x383a37});
    }
    batch(cube,new T.MeshLambertMaterial(),nodes,415);
    ribbon(start,817,3,[[x-2,0],[x-1.4,.26],[x+1.4,.26],[x+2,0]],M.ballast,{u:.5,v:.54});
  }
  // Elevated road at the Badouzi interchange, with segmented girders and scuppers.
  for(const [s,y,w] of [[1128,11,8.8],[1158,15,11.6],[1171,15,11.6]]){
    box(s,0,y,150,1.12,w,0xafa99e);
    for(const d of [-1,1]){
      box(s+d*(w/2-.18),0,y+.97,150,.88,.38,0xc1bfb5);
      for(const x of [13,46]){
        box(s,d*x,y*.45,2.88,y+.66,3.8,0x9c9e96);
        box(s,d*x,y-2.1,4.32,.93,w-.23,0x838885);
      }
    }
    for(let k=-2;k<=2;k++)box(s+k*1.76,0,y-1.14,150,1.25,.94,0x797f79);
  }
  for(const s of [1114,1435,1572,1749,3829]){
    const half=s===3829?20:5;
    for(const d of [-1,1]){
      const x=d*2.42;
      for(const h of [.46,.93,1.34])ribbon(s-half,s+half,2,[[x,h],[x,h+.059]],M.steel);
      for(let j=-half;j<=half;j+=2)box(s+j,x,.92,.098,1.17,.09,0x606b68);
    }
    if(half>10){
      ribbon(s-half-9,s+half+8,3,[[-24,-.4],[-24,2],[-32,2],[-32,-.4]],M.concrete);
    }
  }
  // Inhabited valley. Stagger lots and vary the balcony pattern, roof tanks and awnings.
  const groups=[[],[],[],[],[]];
  for(const [a,b,x] of [[-164,745,24],[-140,155,-27],[235,718,-23],[1418,1532,-24],
      [1500,1770,34],[2700,3120,-26],[2900,3370,33],[3500,3690,-33],[3936,4178,26]]){
    for(let s=a;s<b;s+=19+7*rnd(s)){
      if(CROSSINGS.some(p=>Math.abs(p-s)<20))continue;
      const j=Math.floor(rnd(s+48)*(s>2600?5:3)),h=6.4+3.08*j;
      const w=11+rnd(s+53)*5,l=x+Math.sign(x)*rnd(62+s)*7;
      groups[j].push({s,lat:l,h:h/2-.42,sx:12,sy:h+.84,sz:w,c:[0xd2bfaf,0xe3ddd2,0xe1cba6,0xc4d7cb][Math.floor(rnd(s+77)*4)]});
      box(s,l,h+.16,12.33,.35,w+.25,0x7f8073);
      box(s-2,l+2,h+1.31,5,2.4,7,0x9e988a);
      box(s-2,l+2,h+2.62,5.6,.23,7.2,j%2?0x456666:0x984b40);
      for(let k=0;k<=j;k++)box(s,l-Math.sign(x)*6.37,3+k*3.04,1.23,.16,w*.77,k%3===1?0x467674:0xa19785);
    }
  }
  groups.forEach((g,i)=>batch(cube,facade(i+2),g,680));
  for(const [a,b,d] of [[415,731,1],[1212,1380,-1],[1860,2255,1],[2395,2701,-1],[3240,3610,1],[4010,4309,1],[4427,END+320,1]]){
    const x=d*(a>4300?4.56:7.7);
    ribbon(a,b,3,[[x,-.18],[x+d*.76,3.62],[x+d*3.6,3.76],[x+d*4.04,-.19]],stone,{u:.24,v:.24});
    for(let s=a;s<b;s+=3.13){
      shrub(s,x+d*1.6,3.12,2.88,(s>4545?.51:1.4)+1.38*rnd(s),s);
      if((s<4554||s>4720)&&rnd(s+25)>.61)tree(s,x+d*3,3.07,6+6*rnd(s+42),s);
    }
  }
  // Museum approach under a thick canopy. The first glimpse of open water
  // is reserved for the final cut. Below the village, an irregular rocky spit
  // bridges the gap between the grassy shelf and the coastal highway.
  for(let s=4090;s<4440;s+=4){
    if(s<4318&&(s<4118||s>4192)){
      tree(s,-17-rnd(s)*5,0,7+7*rnd(s+51),s);
      shrub(s,-14,0,2.84,2+1.9*rnd(s+2),s);
    }
    if(s<4118||s>4192)tree(s,-40,0,12+5*rnd(s+33),s+5);
  }
  // Granite edging, footpath and low planting in front of the historic power plant.
  ribbon(4100,4311,3,[[-25,.04],[-21.3,.04]],M.concrete);
  for(let s=4101;s<4311;s+=4){
    shrub(s,-26.5,0,2.12,.61+.58*rnd(s),s);
    if((s-4101)%24===0){
      box(s,-20.9,2.07,.114,4.14,.114,0x424746);
      lamp(s,-20.9,4.23,.53,.22,.53,0xf5dc98);
    }
  }
  const rocks=[];
  for(let s=4382;s<4565;s+=3){
    const t=smooth(4390,4440,s);
    const x=-96+54*t+13*smooth(4520,4555,s);
    for(let j=0;j<3;j++)rocks.push({s,lat:x-j*3,h:-4.13-j*.47,sx:4.06,sy:3.71+rnd(s)*1.15,sz:5.14,ry:rnd(s+j)*6,c:j===0?0x888275:0x756f61});
    if(s<4546)tree(s,x+5,0,4.9+5*rnd(s+91),s);
  }
  for(let i=0;i<15;i++){
    const s=4542+Math.sin(i*1.3)*1.5,x=-24-i*1.65;
    rocks.push({s:s+3,lat:x,h:-3.28,sx:4,sy:4.32,sz:5,ry:rnd(i)*6,c:0x868072});
    shrub(s,x,.03,2.48,2.32+rnd(i),i);
    if(i%2)tree(s,x,.05,5.4+3*rnd(i+42),i);
  }
  const granite=tex(192,192,c=>{
    c.fillStyle='#b1a292';c.fillRect(0,0,192,192);
    for(let i=0;i<5300;i++){
      c.fillStyle=i%3?'#26252525':'#ffeec337';
      c.fillRect(192*rnd(i),192*rnd(i+7),1+3*rnd(i+4),2);
    }
  },true);
  batch(new T.DodecahedronGeometry(1,1),new T.MeshLambertMaterial({map:granite}),rocks,650);
  for(let s=4470;s<4590;s+=3){
    if(s>4542)shrub(s,-8,0,1.74,1.38+rnd(s),s);
    if(s<4550)tree(s,-9.46,0,5+3*rnd(s+103),s);
  }
  // The right-hand retaining wall holds up the slope, with a skirt of trees
  // behind the shrubs instead of an exposed strip of flat lawn.
  const embankment=M.grass.clone();
  embankment.color.setHex(0x535b42);
  ribbon(4460,END+260,3,[[7.6,3.74],[15,5.6],[24,7.1],[34,-1]],embankment,{u:.42,v:.41});
  for(let s=4470;s<END+235;s+=3.74){
    const k=Math.round(s*12);
    for(let i=0;i<4;i++){
      const x=10+2.4*i+1.47*rnd(k+i);
      const y=x<15?3.74+(x-7.6)*.25:5.6+(x-15)*.166;
      shrub(s+3.6*rnd(k+i*13),x,y-.11,1.3+rnd(k+23+i)*1.84,1.14+1.85*rnd(k+i+38),k+14+i);
    }
    tree(s,21+rnd(k)*4,5.78,4.45+2.86*rnd(k+100),k+23);
  }
  // Alternating clearings and dense thickets. Leave the compound and the sea side unobstructed.
  for(let s=-245;s<END+417;s+=5.7)for(const d of [-1,1]){
    if(d<0&&s>4120||railTunnel(s)||CROSSINGS.some(c=>Math.abs(c-s)<9))continue;
    const k=Math.floor(s*13+d*7);
    if(s>=1102&&s<=1183)continue;
    const x=s<990&&d<0?16:11;
    if(s>3800&&s<3900&&d<0)continue;
    if(s>4554&&s<4720){
      // Keep a gap between the coastal scrub and the woods for the tracking shot.
      shrub(s,9.1,3.6,2.63,1.6+rnd(k),k);
      tree(s,33+11*rnd(k),0,7+7*rnd(k+3),k);
      continue;
    }
    const scale=1.1+.31*Math.sin(s*.043+d)+.16*Math.sin(s*.105);
    tree(s,d*(x+6*rnd(k)),-.43,scale*(5.8+5*rnd(k+9)),k);
    if(rnd(k+14)>.36)tree(s+1.4,d*(32+10*rnd(k+4)),-.71,12+9*rnd(k+2),k+6);
    if(rnd(k+2)>.29)shrub(s,d*(x-.95),0,3.1,1.83+2.1*rnd(k+14),k+3);
  }
}
