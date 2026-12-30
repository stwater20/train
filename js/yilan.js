'use strict';
// The Yilan Line goes from the Keelung and Mudan valleys through the Caoling
// divide and then runs south with the Pacific to the left. Distances in metres
// are relative to the departure station. This relief is drawn for the game.
const yilanSeaLevel=()=>-13;
const yilanCoastline=s=>{
  // Keep the two cycle portals and the forecourt above the beach. Vary the
  // headlands independently of the curve of the rails.
  const spit=1-smooth(4410,4660,s);
  const waiao=smooth(20730,20910,s)*(1-smooth(21150,21350,s));
  const toucheng=smooth(21400,22100,s);
  const crossing=smooth(12294,12366,s)*(1-smooth(12400,12463,s));
  return 21+spit*30+waiao*25+toucheng*105+12*crossing+4*Math.sin(s*.006)+3*Math.sin(.014*s)
    +10*smooth(4650,5060,s)*(1-smooth(5200,5620,s));
};
function yilanClearance(s){
  const id=ROUTE.journey.id;
  if(isNorth)return true;
  if(id==='yilanSuao')return s<290||s>=2825&&s<=9750||s>=10100;
  if(id==='yilanLuodong')return s<=165||s>=490&&s<=5900||s>=6550&&s<=6594||s>=8380;
  if(id==='yilanPlain')return s>=YILAN_PLAIN_RIVER[0]&&s<=YILAN_PLAIN_RIVER[1]||s>=9118&&s<=9176;
  return id==='yilanWest'&&(s>4415&&s<4625||s>5235&&s<5415)
      ||id==='yilanHills'&&s>7215&&s<7390;
}
// Tessellated strips allow the water to remain level as the road climbs
// and the valley floor shifts. Split at exactly the same chainages as other
// local geometry so a camera looking back always sees complete scenery.
function yilanStrip({T,scene},a,b,step,section,mat,uvScale=.12){
  for(let start=a;start<b;start+=step*64){
    const end=Math.min(b,start+step*64),vertices=[],uv=[],indices=[];
    const count=Math.ceil((end-start)/step);
    for(let i=0;i<=count;i++){
      const s=start+(end-start)*i/count,f=fr(s),row=section(s,f.y),n=row.length;
      let length=0;
      for(let j=0;j<n;j++){
        const [x,h,offset=x]=row[j],k=vertices.length/3;
        if(j)length+=Math.hypot(x-row[j-1][0],h-row[j-1][1]);
        // At the back of a ridge, blend to a parallel offset. Projecting
        // the entire mountain into a tight bend folds it across the track.
        const blend=smooth(95,325,Math.abs(offset));
        vertices.push(f.x+x*(f.rx+(1-f.rx)*blend),f.y+h,f.z+x*f.rz*(1-blend));
        if(mat.userData.sea||mat.userData.trackUV)uv.push(row[j][3]??x,s);
        else uv.push(length*uvScale,s*uvScale);
        if(i&&j)indices.push(k-n-1,k-n,k-1,k-1,k-n,k);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(indices);g.computeVertexNormals();
    const mesh=new T.Mesh(g,mat);
    mesh.receiveShadow=true;mesh.matrixWorldAutoUpdate=false;
    scene.add(mesh);R3x.yilanTiles.push([mesh,start,end]);
  }
}
function yilanTide(T,haze=.93){
  const env=R3x.valleyArt?.islandRidge?.uniforms;
  if(!env)return new T.MeshLambertMaterial({color:0x347f91,side:T.DoubleSide});
  // Highlights are sampled in world coordinates. The foam phase is tied to
  // the shoreline instead, so breakers roll up the beach and dissipate.
  const sea=new T.ShaderMaterial({uniforms:env,side:T.DoubleSide,toneMapped:false,
    vertexShader:`varying vec3 world;varying vec2 beach;
    void main(){world=(modelMatrix*vec4(position,1.)).xyz;beach=uv;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
    fragmentShader:`varying vec3 world;varying vec2 beach;
    uniform float time,rain,night,sunset;
    uniform vec3 air,sunDir;
    float hash(vec2 p){vec3 t=fract(p.xyx*vec3(.1031,.11369,.13787));t+=dot(t,t.yzx+19.19);return fract((t.x+t.y)*t.z);}
    float swell(vec2 p){
      vec2 q=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(q),hash(q+vec2(1.,0.)),f.x),mix(hash(q+vec2(0.,1.)),hash(q+1.),f.x),f.y);
    }
    void main(){
      vec3 ray=world-cameraPosition;float dist=length(ray);ray=normalize(ray);
      vec2 w=world.xz;
      float t=time*.5;
      float water=swell(w*.086+vec2(t*.31,.0));
      float r=swell(w*vec2(.45,.16)+vec2(-t*.44,t*.25)+water);
      float ripple=swell(w*vec2(2.6,.55)+t+water);
      float l=r*.52+ripple*.34+water*.14;
      float offshore=abs(beach.x);
      float roll=offshore*.83+3.7*water+1.5*sin(.14*beach.y+t)+1.95*t;
      float foam=smoothstep(.77,1.,sin(roll)+.41*(l-.46))*(1.-smoothstep(2.,16.,offshore));
      vec3 blue=mix(vec3(.23,.69,.68),vec3(.055,.38,.59),smoothstep(2.,87.,offshore+14.*water));
      blue=mix(blue,vec3(.11,.32,.49),smoothstep(80.,660.,dist));
      float gleam=pow(max(0.,dot(normalize(ray.xz),normalize(sunDir.xz))),10.);
      blue=mix(blue,vec3(.54,.46,.56)+gleam*vec3(.42,.19,.12),sunset*.75);
      blue=mix(blue,vec3(.28,.44,.49),rain*.72);
      blue+=(l-.52)*.24*(1.-smoothstep(80.,560.,dist));
      blue=mix(blue,vec3(.92,.97,.97),clamp(.92*foam+smoothstep(.73,.9,l)*(.46+gleam),0.,1.));
      blue=mix(blue,air,smoothstep(380.,2700.,dist)*${haze});
      blue=mix(blue,vec3(.026,.093,.16)+.16*blue,night);
      gl_FragColor=vec4(pow(max(blue,vec3(.0)),vec3(2.2)),1.);
      #include <encodings_fragment>
    }`});
  sea.userData.sea=true;
  return sea;
}
function yilanGround(api){
  const {T,ribbon,S0,S1,M,tex}=api;
  const coast=ROUTE.journey.id==='yilanCoast';
  const meadow=tex(384,384,(c,w,h)=>{
    c.fillStyle='#798447';c.fillRect(0,0,w,h);
    for(let i=0;i<11000;i++){
      c.fillStyle=['#434d339c','#99a35488','#738c424d','#d3ce8877'][i%4];
      c.fillRect(w*rnd(i),h*rnd(i+88),2+5*rnd(92+i),.8+rnd(59+i)*1.8);
    }
  },true);
  const grass=new T.MeshLambertMaterial({map:meadow,side:T.DoubleSide});
  const roadbed=new T.MeshLambertMaterial({color:0x706753,side:T.DoubleSide});
  const right=LOOP_LAT+2.3;
  const ground=(a,b)=>{
    ribbon(a,b,6,[[-2.65,-.015],[right,-.015]],roadbed);
    for(const [x,z] of [[-9.7,-2.6],[right,12.8]])ribbon(a,b,6,[[x,-.02],[z,-.02]],M.grass,{u:.14,v:.14});
  };
  if(!coast){
    ground(S0,7215);ground(7390,S1);
    const stream=yilanRiverMaterial(T,tex);
    for(const d of [-1,1]){
      const river=d<0?[[4760,7540],[10050,12940],[16090,19110]]:[[7230,7540],[13510,14310],[19450,22880]];
      const floor=s=>{
        let wet=0;
        for(const [a,b] of river)wet=Math.max(wet,smooth(a,a+110,s)*(1-smooth(b-110,b,s)));
        // The stream passes diagonally under the track. Its banks merge
        // into the narrow riverbed without a square cut at each bridge end.
        const y=-9.8*smooth(7206,7254,s)*(1-smooth(7341,7399,s));
        const inlet=d<0?34:-21;
        const toe=-9.8*smooth(7190-inlet,7238-inlet,s)*(1-smooth(7348-inlet,7405-inlet,s));
        const x=24+5*Math.sin(s*.013)+2.4*Math.sin(s*.036);
        const fan=4.1*Math.sin(.047*s)+1.75*Math.sin(.19*s)+.9*Math.sin(.44*s);
        return [[0,y-.12],[d*7,y-.12],[d*(x-2),toe-.12],[d*x,toe-.21-wet*2.2],[d*(x+9),toe-.32-wet*8.6],
          [d*(x+42+fan),toe-.4-wet*9.4],[d*(x+55+fan),-.26-wet*1.7],[d*(x+64),-.12],[d*235,-.28]];
      };
      yilanStrip(api,S0,S1,6,floor,grass);
      for(const [a,b] of river)ribbon(a,b,6,[[d*14,-5.75],[d*85,-5.75]],stream,{u:.065,v:.098});
    }
    ribbon(7215,7390,6,[[-82,-5.69],[92,-5.69]],stream,{u:.065,v:.098});
    return;
  }
  ground(S0,S1);
  const sea=yilanTide(T);
  const beach=tex(256,256,(c,w,h)=>{
    c.fillStyle='#a09278';c.fillRect(0,0,w,h);
    for(let i=0;i<6000;i++){
      c.fillStyle=['#ebd8a966','#483e3833','#42393755','#e4dec159'][i%4];
      c.fillRect(w*rnd(i+76),h*rnd(i),1+rnd(i+48)*3.8,1.3);
    }
  },true);
  const brown=new T.MeshLambertMaterial({map:beach,side:T.DoubleSide});
  yilanStrip(api,S0,S1,8,s=>[[-yilanCoastline(s),-.16],[-9,-.055],[13,-.055],[192,-.18]],grass);
  yilanStrip(api,S0,S1,5,(s,h)=>{
    const x=yilanCoastline(s),bed=yilanSeaLevel()-h;
    return [[-x-17,bed-2.6],[-x-11,bed+.44],[-x-9,bed+1.1],[-x-4,.58*bed],[-x,-.13]];
  },brown);
  // The water is a level surface even behind the bank. Mark the distance
  // from the waterline on the horizontal texture axis, in metres.
  const tileStart=R3x.yilanTiles.length;
  yilanStrip(api,S0,S1,7,(s,h)=>{
    const x=yilanCoastline(s),bed=yilanSeaLevel()-h;
    return [195,116,65,28,19,12,0,-7].map(v=>[-x-12-v,bed]);
  },sea);
  if(sea.userData.sea)for(const [mesh] of R3x.yilanTiles.slice(tileStart)){
    const uv=mesh.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setX(i,-uv.getX(i)-yilanCoastline(uv.getY(i))-12);
  }
  const distant=new T.Mesh(new T.PlaneGeometry(14400,END+7600),sea);
  distant.position.set(0,yilanSeaLevel()-.12,-END/2);distant.rotation.x=-Math.PI/2;
  const uv=distant.geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setX(i,1200);
  api.scene.add(distant);
}

// Raised green folds at the edge of the valley, rather than a single sawtooth
// skyline. Shape of the near shoulder and the distant ridge use different scales.
function yilanRelief(api){
  const {T,tree,shrub}=api,id=ROUTE.journey.id;
  const coast=id==='yilanCoast',west=id==='yilanWest';
  const forest=R3x.valleyArt?.islandRidge||new T.MeshLambertMaterial({color:0x506943,side:T.DoubleSide});
  for(const d of [-1,1]){
    const first=PMIN+31,last=PMAX-31;
    const hillside=s=>{
      const shelf=west&&d<0?142:west?61:coast?35:83;
      const low=coast?1-.49*smooth(19800,24000,s):1-.45*smooth(13600,19000,s);
      const brow=shelf+31+15*Math.sin(.0063*s+d*2)+12*Math.sin(.009*s)+6*Math.cos(.029*s);
      const valley=low*(1+.36*Math.sin(.0038*s+d)+.25*Math.cos(.006*s+d)+.12*Math.sin(.022*s)+.085*Math.sin(.043*s+3));
      const spur=low*(.83+.35*Math.sin(.0016*s+3*d)+.17*Math.cos(.012*s+d)+.06*Math.sin(.049*s));
      const peak=low*(1+.27*Math.cos(.003*s+d)+.22*Math.sin(.0011*s)+.082*Math.sin(.008*s+1.6));
      const row=[[shelf-10,-1.1],[brow,7*valley],[brow+23,31*valley],[brow+62,67*valley],
        [brow+95,64*valley],[brow+134,54*valley],[brow+183,96*spur],[brow+291,169*spur],
        [brow+321,133*spur],[brow+375,82*spur],[brow+470,170*peak],[brow+621,254*peak],
        [brow+709,203*peak],[brow+780,120*peak],[brow+950,298*peak],[brow+1300,361*peak]];
      return d<0?row.map(([x,y])=>[-x,y]).reverse():row;
    };
    if(!coast||d>0)yilanStrip(api,first,last,19,hillside,forest);
    else yilanStrip(api,first,3980,19,(s,h)=>hillside(s,h).map(([x,y])=>[x,y*(1-smooth(3340,3970,s))-28*smooth(3650,3970,s)]),forest);
    for(let i=-48;i<END/7+72;i++){
      const k=i*57+d,s=i*7+rnd(k+22)*4;
      if(railTunnel(s)||yilanClearance(s)||secondReserve(id,s,d))continue;
      const village=STATIONS.some(st=>s>platformEntry(st)-55&&s<st.pos+110);
      const outer=d<0&&coast&&s>3930;
      if(outer){
        if(s<5060||s>=20850&&s<=21205)continue;
        // Short glimpses between windbreaks, then open water at the cape.
        if(s<21800){
          if(!village&&Math.abs(s-12383)>13&&Math.sin(s*.011)+Math.sin(s*.033)*.51>.33){
            tree(s,-13-rnd(k+3)*4,0,4+rnd(k+4)*8,k);
            shrub(s-1,-11,0,3.2,2.6,k+8);
          }
          continue;
        }
      }
      if(coast&&(s<600||s>1030&&s<1350||s>1580&&s<2150||s>7800&&s<8350))continue;
      if(!west&&!coast&&s>=4130&&s<=4850)continue;
      const stream=!coast&&!west&&(d<0&&(s>4670&&s<7600||s>9980&&s<13000||s>16010&&s<19200)||
        d>0&&(s>7160&&s<7590||s>13400&&s<14400||s>19410&&s<22920));
      const grove=Math.sin(s*.019+d)+.43*Math.cos(s*.051);
      const x=d*(stream?92+rnd(k)*14:coast?25+10*rnd(k):46+rnd(k)*29);
      if(grove>-.95)tree(s,x,0,13+rnd(k+3)*14,k);
      if(grove>.1)tree(s+2,x+d*9,0,15+rnd(k+41)*23,k+23);
      if(village||CROSSINGS.some(c=>Math.abs(c-s)<20))continue;
      if(!stream&&grove>-.28){
        tree(s+1,d*(14+rnd(k+29)*9),0,6+rnd(k+8)*12,k+55);
        shrub(s-2,d*(10+rnd(k+81)*3),.03,3+rnd(k+121)*2,2+rnd(k+25)*3,k+12);
      }else if(stream&&rnd(k+25)<.34)shrub(s,d*10,.02,2.4,1.3+rnd(k+9)*1.4,k-3);
    }
  }
}
function yilanWaterfront(api){
  const {T,batch,box,tree,shrub,ribbon,M}=api;
  const rocks=[],dark=[],gray=0x828577;
  const level=yilanSeaLevel();
  for(let s=4600;s<21800;s+=3.75){
    if(railTunnel(s))continue;
    const base=level-visElev(s);
    const headland=Math.sin(s*.009)+.67*Math.cos(s*.016);
    if(headland>-.22&&s<19300){
      for(let j=0;j<(headland>.52?4:1);j++){
        const k=s*9+j,scale=.6+rnd(k+47)*2.9;
        const x=-yilanCoastline(s)-12-rnd(k+1)*14;
        rocks.push({s:s+rnd(k)*2,lat:x,h:base-.2,ax:.19+rnd(k+7)*.5,ry:k,
          sx:scale*2.05,sy:scale,sz:scale*2.94,c:[0x644f3e,0x585349,0x828374,0x45494a][j]});
      }
    }
    if(headland<.94||s<6600||s>17300)continue;
    const off=-yilanCoastline(s)-26;
    dark.push({s,lat:off,h:base+.03,sx:4,sy:1.2,sz:1.7,ax:s,c:gray});
    dark.push({s,lat:off,h:base+.57,sx:3,sy:1.5,sz:2,az:1.24,c:0x696c61});
  }
  batch(new T.DodecahedronGeometry(.62,0),new T.MeshLambertMaterial(),rocks,640);
  batch(new T.CylinderGeometry(.51,.64,1,6).rotateZ(1.57),new T.MeshLambertMaterial(),dark,510);
  // Weathered parapets, salt-stained posts, narrow maintenance paths.
  for(const [a,b] of [[5090,5530],[5650,6210],[6640,7250],[8410,9220],[9860,10900],
                      [12100,12377],[12389,12530],[13140,13530],[14650,15140],[15620,16940],[17720,18340],[19770,20550]]){
    ribbon(a,b,5,[[-15,-.1],[-15,.035],[-11.3,.035],[-11.3,-.1]],M.concrete);
    ribbon(a,b,4,[[-15,.05],[-15,.54],[-14.65,.54],[-14.65,.05]],M.concrete,{caps:true});
    for(let s=a;s<b-4;s+=4){
      box(s,-14.82,.78,.16,.76,.17,0x686e6c);
      box(s+2,-14.82,1.14,.101,.085,4.03,0x9fa99c);
      if(rnd(s)>.76)shrub(s,-10.68,0,1.3,.74,s+87);
    }
  }
  // Short grass and salt-tolerant scrub trace the uneven edge of the bluff.
  // Keep the panorama open below the window and away from the cycle path.
  for(let s=5080;s<21750;s+=4.5){
    if(railTunnel(s)||Math.abs(s-12383)<19||s>20840&&s<21270)continue;
    const x=yilanCoastline(s)-1.6;
    if(x<16||Math.sin(s*.018)+.45*Math.sin(s*.051)<-.6)continue;
    shrub(s,-x,-.11,1.35+1.92*rnd(s+7),.42+rnd(s)*.86,s);
    if(x>19&&rnd(s+3)>.66)shrub(s+1.2,-x+1.84,-.11,1.6,.54+rnd(s+2),s+8);
  }
  for(let s=21830;s<END;s+=17){
    tree(s,-58-rnd(s)*35,0,10+rnd(s+4)*10,s);
    if(rnd(s)>.53)tree(s,-49,0,7+rnd(s+5)*7,s+2);
  }
}
function yilanValley(api){
  const {box,lamp,ribbon,tree,shrub,M}=api;
  const {lot,flush}=touristLots(api);
  // Steel through girders where the line leaves Sandiaoling. The brook
  // below the rails sits in a lowered part of the actual terrain.
  for(const d of [-1,1]){
    const x=d<0?-2.33:LOOP_LAT+2.33;
    ribbon(7215,7390,3,[[x,-1.15],[x,0],[x-d*2.5,0],[x-d*2.5,-1.15]],M.concrete,{caps:true});
    for(let i=0;i<5;i++){
      const s=7215+i*35+17.5;
      const girder=lot(s,x);
      for(const h of [-1.21,.09])girder(0,0,h,35,.56,.13,0x344c49);
      girder(0,0,-.52,35,.19,1.28,0x507166);
      for(let j=0;j<14;j++){
        girder(-17.46+j*2.5,0,-.54,.13,.35,1.28,0x2f4846);
        girder(-17.48+j*2.5,.18,.64,.084,.09,1.13,0x506864);
      }
      for(const h of [.57,1.13])girder(0,.18,h,35,.081,.062,0x809184);
      if(i>0&&d<0){
        const support=lot(s-17.5,LOOP_LAT/2);
        support(0,0,-1.57,2.8,10.6,.54,0x78756a);
        support(0,0,-2.04,2.48,9.88,.49,0x939083);
        support(0,0,-4.9,1.95,7.82,5.47,0x837f71);
        for(const end of [-1,1])support(0,end*3.89,-4.9,1.95,1.94,5.47,0x807b6e,'round');
        support(0,0,-5.68,2.15,8.92,.71,0x514e45);
        for(const x of [-4.1,-.69,.69,4.1])support(0,x,-1.26,1.36,.59,.24,0x3b4746);
      }
    }
  }
  ribbon(7215,7390,4,[[-2.15,-.09],[6.26,-.09]],M.concrete);
  for(let a=4750;a<7000;a+=12){
    if(a>6810)continue;
    const x=-(18+3*Math.sin(a*.013));
    if(rnd(a)<.7)shrub(a,x,0,2.8,1.8,a+2);
    if(rnd(a)<.22)tree(a,x-1,.05,8,rnd(a+3)*4);
  }
  // Gravel bars and trees on the two separate levels, clear of the deck.
  const gravel=[];
  for(const d of [-1,1]){
    for(let s=7020;s<7560;s+=4){
      if(d>0&&s<7198||d<0&&s>7415){
        const x=d*(16+rnd(s+10)*13);
        if(rnd(s)<.7)tree(s,x,0,7+rnd(s+2)*13,s);
        shrub(s,x-d*4,0,4.5,2+rnd(s+1)*3,s+1);
      }
      if(s<7215||s>7390)continue;
      const x=75+5*Math.sin(s*.013)+2.4*Math.sin(s*.036);
      shrub(s,d*(x+5),-1.88,5.9,4.6+rnd(s+51)*3,s);
      for(let i=0;i<8;i++){
        const k=s*43+i*d,size=.8+3*rnd(k);
        gravel.push({s:s+rnd(k+77)*5,lat:d*(x-12*rnd(k+8)),h:-5.86,ry:k,ax:rnd(k+55),
          sx:size,sy:size*.7,sz:size*1.59,c:[0x767061,0x676b63,0x595646,0x938a77][i%4]});
      }
    }
  }
  // The inside bank curves away under the bridge. Keep the piers separate
  // from the irregular drift line visible behind the last coach.
  for(let i=0;i<125;i++){
    const k=i*53,x=9+51*rnd(k+8),size=.72+2.83*rnd(k+511);
    const s=7234+4.2*Math.sin(x*.18)+2.5*Math.cos(x*.34);
    gravel.push({s:s+rnd(k+16)*6,lat:x,h:-5.82,ax:rnd(k+7),ry:i,
      sx:size*1.92,sy:size*.81,sz:size*1.65,c:[0x797967,0x575952,0x7e7760][i%3]});
    if(i%4===0)shrub(7217+Math.sin(x*.34)*3,x,-1.17,2+rnd(k)*3,2.2+rnd(k+1)*2.6,k);
  }
  api.batch(new api.T.DodecahedronGeometry(.64),new api.T.MeshLambertMaterial(),gravel,520);
  // Narrow terraces gradually take over from the rock cuttings past Shuangxi.
  const mats=[0x9aaa55,0x758e4e,0x959e43,0xb6ac60].map(color=>new api.T.MeshLambertMaterial({color}));
  for(const [a,b,d] of [[16230,18730,1],[19510,22420,-1]]){
    for(let s=a;s<b-60;s+=62){
      if(rnd(s)<.23)continue;
      for(let j=0;j<3;j++){
        const x=d*(16+j*15);
        ribbon(s,s+60,6,[[x,.055],[x+d*14,.055]],mats[Math.floor(rnd(s+j)*4)]);
        for(let k=0;k<7;k++)box(s+30,x+d*(k*2+.9),.15,.52,.16,58,k%2?0x92a344:0xa3af56);
      }
    }
  }
  flush();
}

// Instanced pools of light. They share the weather clock, so switching
// from daylight to night never recreates the platform or adds point lights.
function yilanPools({T,batch},rows){
  const weather=R3x.valleyArt?.islandRidge?.uniforms;
  if(!weather||!rows.length)return;
  const mat=new T.ShaderMaterial({
    uniforms:weather,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
    vertexShader:`varying vec2 p; varying vec3 light;
      uniform float night,sunset;
      void main(){
        p=uv*2.-1.;
        light=instanceColor*(night+.44*sunset);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 p; varying vec3 light;
      void main(){
        float r=max(0.,1.-dot(p,p));
        gl_FragColor=vec4(light,.54*r*r*r);
      }`
  });
  const patches=rows.map(([s,lat,sz,sx,h=.177,c=0xffc994])=>({s,lat,h,c,sx,sz,
    ax:Math.atan2(visElev(s+3)-visElev(s-3),6)}));
  batch(new T.PlaneGeometry().rotateX(-Math.PI/2),mat,patches,380);
}

function yilanLandscape(api){
  yilanRelief(api);
  yilanCuttings(api);
  if(ROUTE.journey.id==='yilanCoast')yilanWaterfront(api);
  if(ROUTE.journey.id==='yilanHills')yilanValley(api);
  yilanStreets(api);
  yilanStations(api);
}

// Station profiles. The metalwork, waiting areas and footbridges are
// scenery, not representations of real platform assignments or exits.
function yilanStations(api){
  const {T,batch,box,lamp,tex,ribbon,M,tree,shrub}=api;
  const pools=[];
  const blue=0x39586a, jade=0x60877b, ivory=0xddd9c4, buff=0xb8ac94;
  const {lot,flush}=touristLots(api);
  const decks=new T.MeshLambertMaterial({color:0xc1bcaf,side:T.DoubleSide});
  const sides=new T.MeshLambertMaterial({color:0x706d62,side:T.DoubleSide});
  const canopy=new Map();
  function paint(tint){
    if(!canopy.has(tint))canopy.set(tint,new T.MeshLambertMaterial({color:tint,side:T.DoubleSide}));
    return canopy.get(tint);
  }
  function bridge(st,cat){
    const center=st.pos-(cat?73:57),s=lot(center,1),x0=cat?-22:-33,x1=cat?25:14;
    const oxide=cat?0x615249:0x457d6a;
    // Top of contact wire is 6.82 m above the track bed.
    for(const x of [-8,10,x0+1,x1-1]){
      s(0,x,3.79,1.3,1.1,7.56,cat?0x797269:0xc8cbbd);
      s(0,x,7.39,3.5,1.35,.44,oxide);
    }
    const w=x1-x0,at=(x1+x0)/2;
    s(0,at,7.64,3.16,w,.41,oxide);
    for(const face of [-1,1]){
      for(const y of [7.55,8.71])s(face*1.53,at,y,.16,w,.17,oxide);
      s(face*1.42,at,8.05,.14,w,.67,cat?0x6e645b:0xeae0c9);
      for(let x=x0;x<x1;x+=1.12){
        s(face*1.45,x,8.48,.095,.083,1.52,oxide);
        if(cat){
          s(face*1.45,x,9.4,.19,.16,2.3,0x554840);
          for(let i=0;i<2;i++)s(face*1.49,x+i*.49,9.11,.1,.18,1.15,0x938374);
          s(face*.84,x,10.59,1.89,1.17,.16,0x4d4e4a,'box',0,-face*.37);
        }else s(face*1.43,x,8.88,.085,.12,.66,ivory);
      }
    }
    for(const [sign,x] of [[-1,-6.2],[1,9.2]]){
      for(let i=0;i<31;i++){
        const h=7.78-i*.197;
        s(sign*(1.7+i*.305),x,h,.34,2.2,.18,0xbfb7a9);
      }
      for(const side of [-1,1]){
        const xx=x+side;
        for(const rise of [-.28,.92])s.bar([sign*1.45,xx,7.84+rise],[sign*11,xx,PT+rise],.14,oxide);
        for(let k=0;k<=10;k++)s(sign*(1.72+k*.91),xx,8.1-k*.59,.075,.08,1.34,oxide);
      }
    }
    if(!cat)return;
    // A raised passage links the station to the former miners' settlement.
    for(const d of [-1,1]){
      const x=d*(d<0?22:25);
      s(0,x,4.22,7,6.2,8.54,0x83776d);
      s(0,x,8.55,8,6.85,.43,0x4d4945);
      for(let k=-2;k<=2;k++)s(k*1.08,x-d*3.14,6.39,.82,.1,1.35,0x40545a);
    }
  }
  for(const [i,st] of STATIONS.entries()){
    const a=platformEntry(st),b=platformEnd(st);
    const warm=st.name==='暖暖',cat=st.name==='猴硐',coast=ROUTE.journey?.id==='yilanCoast';
    const small=['頂埔','石城','大里','龜山','外澳','牡丹','三貂嶺','暖暖'].includes(st.name);
    const tone=st.name==='礁溪'?0x596065:st.name==='四城'?0xb6ad96:st.name==='頂埔'?0x9fa79c:warm?jade:cat?0x664944:coast?(i%2?0x467181:0x48686d):i%2?0x5d7773:blue;
    const board=tex(768,320,(c,w,h)=>{
      c.fillStyle='#f6f4ec';c.fillRect(0,0,w,h);
      c.textBaseline='middle';c.textAlign='center';c.fillStyle='#1c2b2e';
      c.font='800 111px system-ui';c.fillText(st.name.split('').join(' '),w/2,81,540);
      c.font='600 48px system-ui';c.fillText(st.en,w/2,167,700);
      c.fillStyle='#16704d';c.fillRect(0,205,w,35);
      c.fillStyle='#fffbe9';c.beginPath();c.moveTo(671,208);c.lineTo(741,222);c.lineTo(671,237);c.fill();
      c.fillStyle='#1e3634';c.font='bold 43px system-ui';
      const next=STATIONS[i+1]?.name||({壽豐:'豐田',豐田:'林榮新光',南澳:'武塔',和平:'和仁',崇德:'新城',花蓮:'吉安',瑞芳:'猴硐',福隆:'石城',頭城:'頂埔',宜蘭:'二結',羅東:'冬山'})[st.name];
      const prev=STATIONS[i-1]?.name||({花蓮:'北埔',崇德:'和仁',和平:'漢本',南澳:'東澳',瑞芳:'四腳亭',福隆:'貢寮',頭城:'外澳',宜蘭:'四城',羅東:'中里'})[st.name];
      if(prev)c.fillText(prev,138,279,246);
      if(next)c.fillText(next,w-138,279,246);
    });
    const mat=new T.MeshLambertMaterial({map:board,emissiveMap:board,emissive:0x404040});
    const signPos=[];
    if(isLuodong&&st.plat==='I'){
      southIsland(api,st,mat,pools);
      continue;
    }
    if(isNorth||VALLEY){
      if(i===0&&ROUTE.journey?.id==='northNanao')suaoTownStation(api,st,mat,pools);
      else northStation(api,st,mat,pools);
      continue;
    }
    if(isSuao&&i>0){
      if(i===1)dongshanStation(api,st,mat,pools);
      else suaoTownStation(api,st,mat,pools);
      continue;
    }
    const concourse=(isLuodong||isSuao)&&st.name==='羅東';
    const hallStart=st.pos-130,hallEnd=st.pos-60;
    const canopyColor=concourse?0xd0c0aa:tone;
    for(const d of [-1,1]){
      const x=m=>(d>0?LOOP_LAT:0)+d*m;
      const edge=warm&&d<0?8.2:small?6.3:8.1;
      const deck=(profile,m,opt={})=>ribbon(a,b,3,profile.map(([u,y])=>[x(u),y]),m,opt);
      deck([[1.72,0],[1.72,PT-.18],[edge,PT-.18],[edge,0]],sides,{caps:true});
      deck([[1.68,PT-.17],[1.68,PT],[edge,PT],[edge,PT-.17]],decks,{caps:true});
      deck([[1.7,PT+.005],[1.89,PT+.005]],M.white);
      deck([[2.05,PT+.008],[2.36,PT+.008]],M.tact,{u:4,v:5});
      const start=st.pos-(small?98:cat?149:Math.min(PL-32,191)),end=st.pos-(small?22:13);
      const passing=(isLuodong||isSuao)&&d<0;
      if(passing){
        deck([[edge-.2,PT+.005],[edge-.02,PT+.005]],M.white);
        deck([[edge-.66,PT+.008],[edge-.35,PT+.008]],M.tact,{u:4,v:5});
      }
      for(let q=a+2;!passing&&q<b;q+=3){
        if(concourse&&q>=hallStart-3&&q<=hallEnd)continue;
        box(q,x(edge-.17),PT+.55,.085,1.1,.087,tone);
        if(q+3<=b)for(const h of [.43,1.07])box(q+1.5,x(edge-.17),PT+h,.069,.066,3.04,tone);
      }
      const overpass=cat||warm||st.name==='頂埔';
      const spans=concourse?[[start,hallStart],[hallEnd,end]]:overpass?[[start,st.pos-(cat?90:73)],[st.pos-(cat?56:41),end]]:[[start,end]];
      for(const [left,right] of spans){
        if(right<left+4)continue;
        const roof=[[1.77,3.55],[4.42,3.26],[edge+.21,3.53],[edge+.21,3.72],[4.42,3.45],[1.77,3.74]];
        ribbon(left,right,3,roof.map(([u,h])=>[x(u),PT+h]),paint(canopyColor),{caps:true,closed:true,cast:true});
        for(let q=left+2;q<right-1;q+=8.4){
          for(const [h,w] of [[1.57,.28],[.29,.44],[3.11,.46]])
            box(q,x(4.57),PT+h,w,h===1.57?3.17:.43,w,concourse?0xc99f94:warm?jade:h===1.57?(st.name==='礁溪'?0xa29e97:ivory):tone);
          box(q,x(4.3),PT+3.14,4.96,.16,.28,tone);
          box(q,x(2.88),PT+3,.28,.19,2.44,0x596867);
          lamp(q,x(2.88),PT+2.89,.24,.058,2.39,0xffefc5);
          pools.push([q,x(3.92),13.7,5.2,PT+.052,0xcbd9cf]);
          if(q+5>=right)continue;
          for(const z of [2.2,4.1])box(q+z,x(4.99),PT+.25,.62,.5,.17,tone);
          for(let j=0;j<5;j++){
            box(q+2+j*.56,x(4.99),PT+.51,.63,.13,.51,cat?0xad7854:0x61908e);
            box(q+2+j*.56,x(5.24),PT+.78,.1,.52,.51,cat?0xa56e46:0x598884);
          }
        }
      }
      for(let q=st.pos-9;q>=a+3;q-=54){
        if(concourse&&q>=hallStart&&q<=hallEnd)continue;
        if(overpass&&Math.abs(q-(st.pos-(cat?73:57)))<13)continue;
        const center=x(3.91);
        box(q,center,PT+1.98,.145,1.38,3.19,0x354748);
        for(const z of [-1.34,1.34])box(q+z,center,PT+.7,.09,1.4,.08,0x384949);
        signPos.push({s:q,lat:center-d*.079,h:PT+1.98,ry:-d*Math.PI/2});
      }
    }
    batch(new T.PlaneGeometry(3.1,1.29),mat,signPos,470);
    if(warm||cat)bridge(st,cat);
    // Broken rows of windbreaks leave the platform sight lines open.
    for(let q=a;q<b;q+=10){
      if(isSuao||isLuodong||ROUTE.journey?.id==='yilanPlain'||secondReserve(ROUTE.journey?.id,q,1)||cat||warm||st.name==='大里')continue;
      if(rnd(q)>.3)tree(q,19+rnd(q+7)*7,0,8+rnd(q+11)*9,q);
      shrub(q,15.2,.01,2.6,2.67+rnd(q+34),q);
    }
  }
  if(ROUTE.journey?.id==='yilanWest'){
    for(let i=-1;i<=1;i++)pools.push([1568+i*27,-18.6,23,16,-1.48]);
    for(const d of [-1,1]){
      for(let j=-3;j<=3;j++)pools.push([1568+d*5,-68.5+j*10.6,9,17,-1.38,0xffb878]);
    }
    for(let j=0;j<18;j++)pools.push([1377+j*30,-29,25,14,-1.46,0xb7cbd1]);
  }
  if(ROUTE.journey?.id==='yilanHills'){
    for(let s=4310;s<4690;s+=21)if(Math.abs(s-4527)>12)pools.push([s,-18,16,9,.089]);
  }
  yilanPools(api,pools);
  flush();
}

// A second, smaller scale of terrain. Embedded wooded shelves hide the
// straight join between the valley floor and the distant mountain slopes.
function yilanCuttings(api){
  const {T,box,tree,shrub,ribbon,M}=api;
  const id=ROUTE.journey.id,coast=id==='yilanCoast',west=id==='yilanWest';
  const slope=R3x.valleyArt?.islandRidge||M.grass;
  for(const [a,b] of ROUTE.tunnels){
    // Carry the cut up over the lining, returning to the hillside on each side.
    const left=coast&&a===1991?-9.4:coast?-16:-31;
    yilanStrip(api,a,b,6,s=>{
      const e=Math.min(s-a,b-s);
      const lift=smooth(0,39,e);
      const top=10.21+lift*(17+9*Math.sin(s*.048)+7*Math.cos(s*.018)+2.4*Math.cos(.18*s));
      return [[left,-1],[left*.77,6+lift*6],[-8.5,10.21+lift*8],[-3,top],
        [6,top*1.09],[13,10.2+lift*13],[26,6+lift*23],[39,2+lift*24],[59,-1]];
    },slope);
    for(let q=a+5;q<b;q+=11){
      const k=q*31;
      if(Math.min(q-a,b-q)>350)continue;
      tree(q,16+rnd(k)*7,7+rnd(k+1)*7,14+rnd(k+2)*15,k);
      if(left<-20)tree(q,-14-rnd(k+1)*6,6,17+rnd(k+3)*17,k+3);
    }
    for(const s of [a,b])for(const d of [-1,1]){
      if(d<0&&(coast&&(s>1200&&s<4500)||!coast&&s===4281))continue;
      for(let i=0;i<10;i++){
        const x=d*(10+rnd(i+s)*13)+(d>0?LOOP_LAT:0);
        tree(s+(s===a?1:-1)*(rnd(i*17+s)*29-11),x,0,7+14*rnd(i+12),s+i*9);
      }
    }
  }
  if(west)return;
  const nextToStream=(s,d)=>!coast&&(d<0&&s>4750&&s<7520||d>0&&s>7170&&s<7510);
  for(let s=36;s<END-40;s+=27){
    if(railTunnel(s)||yilanClearance(s)||STATIONS.some(st=>s>=platformEntry(st)-20&&s<=st.pos+74))continue;
    if(CROSSINGS.some(c=>Math.abs(c-s)<20))continue;
    for(const d of [-1,1]){
      if(coast&&(s<4950||d<0||s>7880&&s<8350))continue;
      if(!coast&&(s>4080&&s<4860||s>13600&&s<22600))continue;
      const k=(s+63)*d,near=nextToStream(s,d),lat=d*(d<0?8.3:11.8);
      if(!near&&Math.sin(s*.0046+d)>.11){
        const height=1.84+2.9*rnd(Math.floor(s/200));
        box(s,lat,height*.5,.52,height,27.22,0x727769);
        box(s,lat,height,.75,.19,27.32,0x95917b);
        for(let i=-3;i<=3;i++){
          const ss=s+4.16*i,tall=3+7*rnd(k+i);
          box(ss,lat-d*.28,height*.46,.12,height*.91,.26,0x8c8a7a);
          shrub(ss,lat+d*1.7,height-.42,2.15,2.71*rnd(k+9*i)+1,k+i);
          if(i%2===0)tree(ss,lat+d*5,0,height+tall,k+4*i);
        }
      }else{
        for(let i=-2;i<=2;i++){
          const ss=s+i*5.42;
          if(near&&Math.sin(ss*.042)<.18)continue;
          shrub(ss,lat+d*rnd(ss)*4,0,2+rnd(k+i)*1.8,1.9+rnd(k+3*i)*3,k+i);
          if(i===0&&rnd(k)>.26)tree(s,lat+d*3.4,0,11+rnd(s)*6,k);
        }
      }
    }
  }
  if(coast)return;
  // Pebble fans on the shallow side of the river, with vegetation only
  // above the waterline. The pier below Sandiaoling stays clear of the track.
  const stones=[];
  for(let s=4830;s<7460;s+=3.6){
    const x=24+5*Math.sin(s*.013)+2.4*Math.sin(s*.036);
    const far=x+49+4.1*Math.sin(.047*s)+1.75*Math.sin(.19*s)+.9*Math.sin(.44*s);
    const bar=Math.sin(s*.031)+.36*Math.sin(s*.117);
    // A second band of riparian trees hides the seam between the shore
    // and the first wooded ridge. Gravel bars grow out from the far bank.
    if(s<7215){
      const h=7.2+6*rnd(s+5);
      shrub(s,-far-7,-2.23,3.1+2*rnd(s+15),4.1+4*rnd(s+4),s);
      if(bar>-.91)tree(s,-far-10,-1.61,h,s);
      if(bar>-.1)tree(s,-far-14,-1.07,h*1.43,s+32);
      const count=bar>.31?9:3;
      for(let i=0;i<count;i++){
        const k=i+Math.floor(s)*17,r=.88+rnd(k)*2.7;
        stones.push({s:s+rnd(k+3)*4,lat:-(far+.33)+rnd(k+8)*count,h:-5.9,ax:rnd(k),ry:k,
          sx:1.55*r,sy:r*.64,sz:r*1.9,c:[0x6c705c,0x79786b,0x595b52,0x9b947f][i%4]});
      }
    }
    if(s<7030){
      const lat=-(x+5.62);
      for(let k=0;k<3;k++){
        const r=.62+2*rnd(s+k);
        stones.push({s:s+rnd(2*s+k)*3,lat:lat-rnd(s+k*9)*6,h:-5.72,sx:r,sy:r*.7,sz:r*1.45,ry:k+s,c:k%2?0x756f59:0x686a63});
      }
      if(Math.abs(s-5800)>40||rnd(s)>.6)shrub(s,5+rnd(s+3)*3-x,0,1.1+rnd(s+40)*1.8,1.2+rnd(2*s)*2,s);
      if(rnd(s)>.82)tree(s,-x+4,0,7+rnd(5*s)*7,s);
    }
    if(s>7100&&s<7230){
      // Rock outcrops between the meadow and the start of the steel span.
      const rim=13+(7230-s)*.18;
      for(let i=0;i<5;i++){
        const k=s*137+i,size=1.5+2.7*rnd(k);
        stones.push({s:s+2*rnd(k+7),lat:rim+rnd(k+49)*7,h:-.39,
          sx:size*1.79,sy:size*.72,sz:size,ry:k,c:i%2?0x6f705c:0x636853});
      }
      shrub(s,rim+6,0,3.7,1.7+rnd(s)*2.3,s);
      if(s<7220&&rnd(s)>.53)tree(s,rim+13,0,8+13*rnd(s+5),s);
    }
    if(s>6970){
      for(const d of [-1,1]){
        const base=87+rnd(s*d+12)*10;
        for(let j=0;j<2;j++)tree(s,d*(base+j*13),-.2,9+rnd(s+j)*17,s+31*j);
        shrub(s,d*(base-3),-1,4.3,5+rnd(s)*4,s);
      }
    }
  }
  api.batch(new T.DodecahedronGeometry(.58),new T.MeshLambertMaterial(),stones,410);
}

function yilanRiverMaterial(T,tex){
  const wake=tex(512,256,(c,w,h)=>{
    c.fillStyle='#446863';c.fillRect(0,0,w,h);
    for(let i=0;i<1650;i++){
      c.fillStyle=['#a7dbc929','#194a4930','#e3f3e035','#5b989429'][i%4];
      c.fillRect(rnd(i+2)*w,rnd(i+991)*h,1+15*rnd(i+48),.32+1.6*rnd(i+92));
    }
  },true);
  const water=new T.MeshLambertMaterial({map:wake});
  // Scroll two sheets of ripples in the local channel, retaining Lambert
  // shadows from the bridges. Use the weather clock shared by this route.
  const weather=R3x.valleyArt?.islandRidge?.uniforms;
  if(weather){
    water.onBeforeCompile=shader=>{
      shader.uniforms.flowTime=weather.time;
      shader.uniforms.skyWarm=weather.sunset;
      shader.uniforms.wet=weather.rain;
      shader.fragmentShader='uniform float flowTime, skyWarm, wet;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        vec2 uvA=vUv+vec2(.0035*sin(vUv.y*8.+flowTime),flowTime*.039);
        vec2 uvB=vUv*vec2(.54,1.8)+vec2(flowTime*.011,flowTime*.028);
        vec4 sheetA=texture2D(map,uvA);
        vec4 sheetB=texture2D(map,uvB);
        float shimmer=smoothstep(.23,.38,sheetA.g+sheetB.r*.57);
        vec3 riverTint=mix(vec3(.67,1.,.92),vec3(1.36,.85,.64),skyWarm);
        vec3 eddy=mix(sheetA.rgb,sheetB.rgb,.45);
        float reflection=.78+.22*sin(vUv.y*1.9+sheetB.g)*sin(vUv.x*1.8);
        vec3 surface=eddy*riverTint*reflection+shimmer*vec3(.19,.24,.22);
        diffuseColor.rgb*=mix(surface,vec3(.12,.19,.18),wet*.37);
      `);
    };
  }
  return water;
}

// Window prompts and film pans use the same subjects. The final three
// values give distance, lateral offset and height relative to the rail bed.
function yilanViews(id){
  if(id==='northNanao')return northViews();
  if(id==='northHeping')return hepingViews();
  if(id==='northChongde')return chongdeViews();
  if(id==='northHualien')return huabeiViews();
  const views={
    yilanSuao:[
      [2814,-22,1,L("珍珠一路平交道","Zhenzhu 1st Road","珍珠一路踏切"),
        L("過了這處平交道，鐵路開始爬升。從左窗看，屋頂漸漸低過車窗。","After this crossing the tracks climb. Watch the rooftops fall away on your left.","この踏切の先から上り勾配。左の車窓では屋根が眼下に遠ざかります。")],
      [3412,32,-5,L("冬山高架","Dongshan viaduct","冬山高架橋"),
        L("列車爬上高架橋，蘭陽平原在眼前展開。留意田間的水圳和農路。","The tracks rise above the Lanyang Plain. Look down for irrigation channels and farm roads.","高架に上がると、蘭陽平原の田んぼに水路と農道が見えてきます。")],
      [4018,42,0,L("楓樹溪","Fengshu Stream","楓樹渓"),
        L("弧形鋼架在田野上方交錯，冬山河就在前面。","The arches cross above the tracks. The Dongshan River lies ahead.","田園にアーチが重なり、その先に冬山河が広がります。")],
      [4530,55,-5,L("冬山河鐵橋","Dongshan River bridge","冬山河鉄橋"),
        L("淺綠色桁架間，能看見河面與生態綠舟的林蔭步道。","Look between the mint-green trusses for the river and the wooded paths of Dongshan River Ecoark.","淡い緑のトラスの隙間に、川面と生態緑舟の木陰の遊歩道が見えます。")],
      [4760,0,7,L("冬山站北口","Dongshan approach","冬山駅の北側"),
        L("正線旁的兩股軌道向外分開，兩座月台就在拱架下。","Two tracks fan out from the main lines, framing the island platforms under the arches.","本線の両側に線路が分かれ、アーチの下に島式ホームが二つ現れます。")],
      [4855,-6,5,L("冬山瓜棚","Dongshan canopy","冬山駅の大屋根"),
        L("冬山舊稱冬瓜山。抬頭看，菱形的棚布沿著鋼架交錯展開。","The canopy recalls the old name Winter Melon Hill. Diamond panels span the curving steel ribs.","かつての地名「冬瓜山」にちなんだ大屋根。鋼のアーチにひし形の膜が重なります。")],
      [4996,33,-6,L("冬山站前","Dongshan forecourt","冬山駅前"),
        L("車站大廳就在軌道下方。從站前廣場看，屋頂像一座巨大的瓜棚。","The station hall sits under the tracks. From the plaza the roof resembles a giant garden trellis.","線路の下にコンコースがあり、駅前広場から見上げる屋根は大きな瓜棚のようです。")],
      [8114,45,-3,L("武荖坑溪","Wulaokeng River","武荖坑渓"),
        L("出了冬山，稻田讓位給河灘，山腳越來越近。","Beyond Dongshan the rice fields give way to gravel banks and wooded hills.","冬山を過ぎると、田んぼが河原に変わり、緑の山裾が近づきます。")],
      [9225,0,2,L("新馬彎道","Xinma curve","新馬のカーブ"),
        L("列車在彎道上通過新馬，下一站是蘇澳新。","The train rounds the curve at Xinma without stopping. Next stop, Su’aoxin.","新馬を通過してカーブを進みます。次は蘇澳新です。")],
      [10040,-42,5,L("蘇澳新站場","Su’aoxin yard","蘇澳新駅構内"),
        L("兩座月台外排著多股側線。往花蓮的列車在這裡轉入北迴線。","Sidings line both sides of the platforms. Hualien services take the North-Link Line here.","二つのホームを側線が囲みます。花蓮方面の列車はここから北廻線へ。")],
      [10702,19,3,L("北迴線分岔","North-Link junction","北廻線分岐"),
        L("右手邊的兩股鐵路通往花蓮。我們留在宜蘭線，繼續開往蘇澳。","The two tracks on the right lead to Hualien. Stay on the Yilan Line for Su’ao.","右の複線は花蓮方面の北廻線。列車は宜蘭線を蘇澳へ進みます。")],
      [12004,0,3,L("蘇澳山腳","Su’ao foothills","蘇澳の山裾"),
        L("過了蘇澳新，鐵路沿著山腳連續轉彎，兩旁的屋舍又靠近了。","Past Su’aoxin the railway winds along the foothills, close to the houses on either side.","蘇澳新を出ると、山裾を縫うカーブの両側に家並みが迫ります。")],
      [13220,-32,4,L("蘇澳站前","Su’ao station plaza","蘇澳駅前"),
        L("從站前廣場看向月台，粉紅色的弧形站房沿著街角展開。","From the plaza, the pink station building curves around the corner in front of the platforms.","駅前広場からホームを望むと、街角を包むようにピンクの駅舎が続きます。")],
      [13370,-22,4,L("蘇澳終點","Su’ao terminus","終点の蘇澳"),
        L("宜蘭線的最後一站。月台盡頭往前看，幾股軌道向轉車台聚攏。","This is the end of the Yilan Line. Beyond the platform the tracks converge on a turntable.","宜蘭線の終点です。ホームの先で、数本の線路が転車台に集まります。")]
    ],
    yilanLuodong:[
      [435,-39,3,L('校舍路平交道','Xiaoshe Road','校舎路踏切'),
        L('出站後循著左彎，過平交道就開始爬坡。','Follow the left curve out of the station. The climb begins beyond the crossing.','宜蘭駅を出て左へ。踏切を過ぎると上り勾配です。')],
      [2780,-65,-4,L('濁北高架橋','Zhuobei Viaduct','濁北高架橋'),
        L('田間的小路從橋下穿過，一塊塊水田映著雲影。','Watch the farm lanes pass beneath the track and the clouds reflect in the paddies.','高架下を横切る農道。水を張った田んぼに雲が映ります。')],
      [4672,48,-2,L('蘭陽溪橋','Lanyang River bridge','蘭陽渓橋'),
        L('看右邊的蘭陽大橋。公路和鐵路並肩跨過寬闊的河床。','Look right at Lanyang Bridge. Road and rail cross the wide riverbed side by side.','右手の蘭陽大橋と並んで、広い河原を渡ります。')],
      [5740,-34,4,L('二結穀倉','Erjie granary','二結穀倉'),
        L('二結站的東邊，穀倉見證了蘭陽平原的稻作歷史。','The granary east of Erjie Station tells the story of rice farming on the plain.','二結駅東側の穀倉に蘭陽平野の米作りの歴史が残ります。')],
      [6962,-18,4,L('中里天橋','Zhongli footbridge','中里駅の跨線橋'),
        L('順著月台走到南端，綠色天橋通往中里路。','The green footbridge at the south end of the platform leads to Zhongli Road.','ホーム南端の緑の跨線橋を渡ると中里路です。')],
      [7790,69,1,L('羅東林場','Luodong log pond','羅東林場'),
        L('右側是昔日存放木材的貯木池。池畔還能看到林鐵的車輛。','Look right for the old log pond and the forest railway vehicles by the bank.','右手にかつての貯木池。岸辺には森林鉄道の車両も見えます。')],
      [8010,113,3,L('竹林車站','Zhulin Station','竹林駅'),
        L('隔著池水，綠色客車停在竹林車站前。太平山的木材曾由森林鐵路運到這裡。','Across the pond, green coaches stand by Zhulin Station. The forest railway once brought timber here from Taipingshan.','池の向こう、竹林駅前に緑の客車が並びます。かつて太平山から森林鉄道で木材が運ばれてきました。')],
      [8720,31,9,L('羅東車站','Luodong Station','羅東駅'),
        L('月台上方就是橫跨股道的車站大廳。','The station concourse spans the tracks above the platforms.','ホームの上には線路をまたぐ駅のコンコースがあります。')]
    ],
    yilanPlain:[
      [2151,0,4,L('頂埔天橋','Dingpu footbridge','頂埔の跨線橋'),
        L('平交道後面就是月台。兩邊月台之間的行人天橋，從駕駛席也看得見。','The platforms begin just past the crossing. Look ahead for the footbridge linking the two sides.','踏切の先がホームです。左右のホームを結ぶ跨線橋が見えてきます。')],
      [6195,19,4,L('礁溪溫泉街','Jiaoxi hot springs','礁渓の温泉街'),
        L('往右看，旅館沿著山腳聚在一起。車站廣場就有泡腳池。','Look right towards the hotels at the foot of the hills. There’s a footbath right in the station square.','右手の山裾に温泉宿が並びます。駅前広場には足湯もあります。')],
      [8390,68,2,L('蘭陽平原','Lanyang Plain','蘭陽平野'),
        L('田裡的水映著天空。順著田埂看過去，遠處是雪山山脈的山腳。','Water between rows of rice catches the sky. Follow the field banks towards the foothills of the Xueshan Range.','水を張った田んぼに空が映ります。あぜ道の向こうは雪山山脈のふもとです。')],
      [10942,19,3,L('四城車站','Sicheng Station','四城駅'),
        L('看一眼米黃色的小站房。過了四城，鐵路兩旁的房子就漸漸多了起來。','Look for the cream-coloured station building. The houses grow closer together as the train leaves Sicheng.','クリーム色の小さな駅舎にご注目。四城を出ると、少しずつ家が増えてきます。')],
      [13633,56,3,L('宜蘭河鐵橋','Yilan River bridge','宜蘭河鉄橋'),
        L('過橋時往右看，旁邊的宜興橋也通往市區。','Look right as you cross the river. The neighbouring Yixing Bridge also leads into town.','川を渡るとき、右手に市街へ続く宜興橋が見えます。')],
      [14628,29,9,L('宜蘭站前','Yilan Station square','宜蘭駅前'),
        L('鐘塔下的拱門就是前站入口。從頭城一路開來，這裡是這一段的終點。','Look for the arches below the clock tower. This is the last stop of the run from Toucheng.','時計塔の下のアーチが駅の入口です。頭城からの旅はここまで。')]
    ],
    yilanWest:[
      [1569,-67,6,L('暖暖・暖江橋','Nuannuan · Nuanjiang Bridge','暖暖・暖江橋'),
        L('看過綠色天橋，黃色拱橋就在基隆河上。','Beyond the green footbridge, a yellow arch spans the Keelung River.','緑の跨線橋の向こう、基隆河に黄色いアーチ橋が架かります。')],
      [3807,-18,4,L('四腳亭車站','Sijiaoting Station','四脚亭駅'),
        L('黃色站房就在月台後方。開車離站後，再找找紅磚水塔。','Look behind the platform for the yellow station building. Watch for the brick water tower after departure.','ホームの奥に黄色い駅舎。発車後にはレンガの給水塔も探してみてください。')],
      [4526,0,2.5,L('四瑞橋','Sijiaoting to Ruifang','四脚亭から瑞芳へ'),
        L('離開四腳亭後，鐵橋與隧道接連出現。','Beyond Sijiaoting, the track alternates between bridges and tunnels.','四脚亭を出ると、鉄橋とトンネルが続きます。')]
    ],
    yilanHills:[
      [4335,-42,8,L('猴硐・瑞三整煤廠','Houtong · Ruisan coal preparation plant','猴硐・瑞三選炭場'),
        L('出示德隧道就看左邊。深色木牆下方的漏斗，曾用來把煤裝進貨車。','Look left as the tunnel opens. Coal once dropped through the hoppers beneath the timber building into wagons.','トンネルを出たら左手へ。木造の建物の下にあるホッパーから石炭を貨車に積み込みました。')],
      [5800,-49,-4,L('基隆河谷','Keelung River valley','基隆河の渓谷'),
        L('樹林間有一條溪，鐵路沿著河彎往三貂嶺爬升。','The river appears through the trees as the track climbs to Sandiaoling.','木々の間に川を見ながら三貂嶺まで登ります。')],
      [7330,0,3,L('三貂嶺','Sandiaoling','三貂嶺'),
        L('過橋後留意前方，列車將穿過兩公里多的隧道，往牡丹溪谷去。','Watch ahead after the bridge. A tunnel of just over two kilometres leads into the Mudan valley.','鉄橋の先には約2キロのトンネル。抜けると牡丹渓の谷へ入ります。')],
      [17680,48,1,L('雙溪到貢寮','Shuangxi to Gongliao','双渓から貢寮へ'),
        L('視野漸漸開闊，山腳下出現一小塊一小塊的田。','The valley widens into a patchwork of fields at the foot of the hills.','谷が開け、山裾には小さな田んぼが連なります。')]
    ],
    yilanCoast:[
      [48,-23,3,L('福隆便當街','Fulong bento shops','福隆の駅弁店'),
        L('出發時往左看，便當店的招牌就在站前。','Look left just after departure for the signs of the station bento shops.','発車したら左手に並ぶ駅弁店の看板にご注目ください。')],
      [4360,-18,2,L('舊草嶺自行車道','Old Caoling cycleway','旧草嶺の自転車道'),
        L('穿出山腹後，留意左邊白色欄杆旁的自行車道。','After the tunnel, watch for the cycleway by the white railings.','トンネルを出ると、左手の白い柵に沿って自転車道が続きます。')],
      [6560,-65,-4,L('石城到大里','Shicheng to Dali','石城から大里へ'),
        L('沿海的樹林時疏時密，從枝葉的空隙能看到太平洋。','Look through the gaps in the windbreak for the Pacific.','海岸林の切れ間から太平洋が見えます。')],
      [17456,-108,-3,L('龜山海岸','Guishan coast','亀山の海岸'),
        L('列車往南開，海就在左邊。從這裡一路望向海平線。','The Pacific stays on your left as the train turns south.','南へ進む車窓の左に、太平洋の水平線が広がります。')],
      [21030,-23,4,L('外澳・龜山島','Wai’ao · Turtle Island','外澳・亀山島'),
        L('出站後找黃色建築。通道正對海面，試試從開口望見龜山島。','Watch for the yellow pavilion after the station. Its opening frames Turtle Island for an instant.','駅を出たら黄色い建物に注目。開口部から一瞬だけ亀山島が見えます。')]
    ]
  }[id];
  // Hold a trackside shot where a roof or a high bank hides the scene from
  // the cab. Each tuple gives camera and target offsets (along, across, up)
  // and the vertical field of view on a landscape screen.
  const lenses={
    2814:[32,-20,8,-21,4,2,38],
    3412:[32,33,8,-14,-1,-3,48],
    4018:[28,48,4,-6,0,2,45],
    4530:[31,-86,6,-5,0,0.1,39],
    4760:[-41,21,11,52,0,5,37],
    4855:[9,-3.7,2.96,-15,1.32,4.48,54],
    4996:[-91,56,-5,-79,12,-2.3,51],
    8114:[35,70,7,-13,0,1,43],
    9225:[35,11.9,4.5,-24,1,2.4,34],
    10040:[33,-34,17,-64,6,2,41],
    10702:[68,14,10,-34,5,1,34],
    12004:[43,12,5,-26,-1,2,31],
    13220:[119,-52,17,90,-22,4,51],
    13370:[283,9,20,223,3,0,43],
    435:[39,-17,9,5,0,2.8,42],
    2780:[32,17,13,-31,-22,2,35],
    4672:[35,-22,8,-31,6,-.15,33],
    5740:[-34,4,13,25,-25,4,36],
    6962:[-39,-19,13,21,3,2,36],
    7790:[34,-21,19,-23,24,0,36],
    8010:[-27,81,4,-7,121,3,38],
    8720:[-10,83,14,-15,20,7.8,37],
    2151:[23,14,11,-17,0,4,42],
    6195:[10,48.7,6,-1,25,4,48],
    8390:[25,-19,10,-8,8,3.6,40],
    10942:[-40,46,5,-22,20,3.2,39],
    13633:[32,-24,6,-16,10,0,36],
    14628:[-9,61,6.3,-19,26,7,37],
    1569:[23,13,15,-5,-24,3,45],
    3807:[15,-9,3.4,1,-15,4.1,51],
    4526:[19,14,6,-6,-5,2.7,41],
    5800:[21,9,13,-6,-14,1,52],
    7330:[22,15,7,-9,-3,1.6,40],
    17680:[15,-8,7,-6,6,2.9,49],
    48:[20,9,6,1,-6,3,49],
    4360:[16,8,8,-1,-9,3,51],
    6560:[16,8,6,-3,-5,3,49]
  };
  return views.map(([at,x,h,title,copy])=>[at,x<0?'L':x>0?'R':'F',title,copy,{at,x,h,lens:lenses[at]}]);
}

function yilanTunnels({T,tex,ribbon,box,lamp,shrub,tree,scene}){
  const extra=ROUTE.double?LOOP_LAT:0;
  const map=tex(256,256,(c,w,h)=>{
    const gradient=c.createLinearGradient(0,0,w,0);
    for(const [offset,color] of [[0,'#77716b'],[.25,'#635e5c'],[.44,'#434648'],[.7,'#555554'],[1,'#77716b']])gradient.addColorStop(offset,color);
    c.fillStyle=gradient;c.fillRect(0,0,w,h);
    for(let i=0;i<1800;i++){
      c.fillStyle=i%2?'#b3c1c313':'#140d101c';
      c.fillRect(rnd(i+9)*w,rnd(i+935)*h,1+7*rnd(i*2),1.5);
    }
    c.fillStyle='#1e262a';c.fillRect(0,0,w,2);
    for(let i=0;i<8;i++)c.fillRect(i*32,0,1,h);
  },true);
  const wall=new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x4d5158,side:T.DoubleSide});
  const concrete=new T.MeshLambertMaterial({color:0x989288,side:T.DoubleSide});
  const black=new T.MeshLambertMaterial({color:0x20252a,side:T.DoubleSide});
  const bank=R3x.valleyArt?.islandRidge||new T.MeshLambertMaterial({color:0x385343,side:T.DoubleSide});
  const masonry=new T.MeshLambertMaterial({side:T.DoubleSide,color:0xb9b5aa,map:tex(256,256,(ctx,w,h)=>{
    ctx.fillStyle='#d1d0c6';ctx.fillRect(0,0,w,h);
    for(let j=0;j<8;j++)for(let k=-1;k<5;k++){
      const x=k*64+(j%2)*32,y=j*32;
      ctx.fillStyle=['#bfbeb6','#afafa9','#aaa99e','#a8aaa3'][Math.floor(rnd(j*9+k)*4)];
      ctx.fillRect(x,y,62,30);
      ctx.fillStyle='#71786e';ctx.fillRect(x,y,64,2);ctx.fillRect(x,y,1,32);
    }
    for(let i=0;i<3400;i++){
      ctx.fillStyle=i%2?'#38534121':'#fffbe127';
      ctx.fillRect(w*rnd(i),h*rnd(i+670),1.7,1+rnd(i+41)*5);
    }
  },true)});
  // Build the portal wall around the bore. Filling the arch with flat end caps
  // would cap the track too, so only the masonry outside its outline is meshed.
  function facing(s,dir,rim){
    const f=fr(s),p=[],uv=[],index=[];
    function quad(a,b,c,d){
      const n=p.length/3;
      for(const [x,y] of [a,b,c,d]){
        p.push(f.x+f.rx*x,f.y+y,f.z+f.rz*x);uv.push(x/5,y/5);
      }
      index.push(n,n+1,n+2,n,n+2,n+3);
    }
    const x0=rim[0][0],x1=rim.at(-1)[0],top=10.1;
    quad([-9,-.6],[x0,-.6],[x0,top],[-9,top]);
    quad([x1,-.6],[extra+9,-.6],[extra+9,top],[x1,top]);
    for(let j=2;j<rim.length-1;j++){
      const [x,y]=rim[j-1],[u,v]=rim[j];quad([x,y],[u,v],[u,top],[x,top]);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();
    const face=new T.Mesh(g,masonry);face.receiveShadow=true;scene.add(face);
    box(s,extra/2,10.12,extra+18.5,.42,.95,0x878980);
    for(const d of [-1,1]){
      const x=d<0?-7.76:extra+7.76;
      box(s,x,4.98,.67,10.12,.76,0x8d928b);
      box(s,x,9.92,1.04,.76,1.14,0x636c65);
      for(let j=0;j<18;j++){
        const z=s+dir*(rnd(s+j)*16-3.2);
        const lat=x+d*(1.24+rnd(j+s)*7);
        shrub(z,lat,-.08,2.1+rnd(j+1)*2,3.9+rnd(j+17)*5,j+s);
        if(j%4===1)tree(z,lat+d*2,0,9+rnd(j+s)*9,j);
      }
    }
    for(let i=-6;i<=6;i++)shrub(s+dir*(2+rnd(i)*3),extra/2+i*1.46,9.4,2.65,3.5+rnd(i+s)*4,i+9);
  }
  const arch=[[-3.65,-.55]];
  for(let j=0;j<=10;j++){
    const angle=Math.PI*j/10;
    arch.push([extra/2-(3.65+extra/2)*Math.cos(angle),4.28+3.7*Math.sin(angle)]);
  }
  arch.push([3.65+extra,-.55]);
  function span(a,b){
    if(b<=a)return;
    ribbon(a,b,6,arch,wall,{u:1/(20+extra),v:.25});
    for(const d of [-1,1]){
      const x=d<0?-3.48:extra+3.48;
      for(const h of [.88,1.1,1.3,3.35])ribbon(a,b,6,[[x,h],[x,h+.085]],black);
      for(let s=a+4;s<b;s+=18){
        box(s,x,2.73,.28,.46,1.55,0x343637);
        lamp(s,x-d*.16,2.69,.085,.17,1.37,d<0?0xffdd9e:0xd7f2ff);
        box(s,x,1.12,.23,1.09,.15,0x444950);
      }
    }
  }
  for(const [lo,hi] of ROUTE.tunnels){
    span(lo,hi);
    // Continuous cover, with a rounded shoulder above the concrete liner.
    // Position the feet inland of the coastal rocks on either side.
    ribbon(lo,hi,9,[[-20,-.55],[-15,6],[-9,10.09],[-6,10.26],[extra+6,10.26],[extra+9,10.09],[extra+16,6],[extra+20,-.55]],bank);
    for(const s of [lo,hi]){
      if(s<0||s>END)continue;
      const rim=arch.map(([x,y])=>[(x-extra/2)*1.125+extra/2,y*1.115]);
      ribbon(s-1.6,s+1.6,3,rim,concrete);
      for(let j=1;j<arch.length;j++){
        const a=arch[j-1],b=arch[j],c=rim[j-1],e=rim[j];
        box(s,(a[0]+b[0]+c[0]+e[0])/4,(a[1]+b[1]+c[1]+e[1])/4,
          Math.hypot(e[0]-c[0],e[1]-c[1])+.11,.64,3.1,0x968e81,Math.atan2(e[1]-c[1],e[0]-c[0]));
      }
      facing(s,s===lo?1:-1,rim);
    }
  }
}
