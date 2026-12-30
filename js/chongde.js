'use strict';
// East of the original line, narrow strips of pale beach interrupt
// the dark shore. Relative distances here are compressed in metres.
// https://www.taroko.gov.tw/ch/trailsAttractions/trail-list/39
// https://www.pcl.org.tw/Pin.Since1979/2022/09/4142/
let chongdeSea;
const chongdeBeach=[[-700,209],[840,234],[1910,171],[2750,136],[3690,95],[6710,104],
    [7180,168],[7670,197],[8220,126],[8630,82],[10970,77],[11080,115],[11300,82],
    [13360,76],[13486,88],[13570,79],[16220,91],[16715,126],[17790,222],[18900,298]];
const chongdeSlope=[[-700,210],[790,180],[1530,132],[2260,163],[2660,166],[3000,188],[3490,140],
    [3660,31],[3980,16],[6400,20],[6755,37],[6890,176],[7255,211],[7700,173],[8040,146],
    [8300,75],[8470,27],[10800,31],[10980,109],[11184,125],[11265,54],
    [11356,24],[13180,23],[13405,116],[13528,129],[13640,30],[15968,25],[16260,44],
    [16528,61],[16873,117],[17150,120],[17450,132],[17816,111],[18350,137],[18900,148]];
function chongdeWidth(p,s){
  const n=p.findIndex(v=>v[0]>=s);
  if(n<1)return p[n===0?0:p.length-1][1];
  return p[n-1][1]+(p[n][1]-p[n-1][1])*smooth(p[n-1][0],p[n][0],s);
}
function chongdeShore(s){
  return chongdeWidth(chongdeBeach,s)+2.32*Math.sin(.029*s)+1.12*Math.sin(.055*s);
}
function chongdeSection(s,y){
  const x=chongdeShore(s),h=chongdeSea-y;
  return [[-x-4,h-.65,0],[-x,h+.05,0],[9-x,h+.84,0],[17-x,h+2.4,0],[35-x,-.12,0],
    [-26,-.12,0],[-5,-.12,0],[0,-.12,0],[10,-.12,0],[43,-.12,0],[115,-.12,0],[200,-.12,0]];
}
// Ballast follows the ladder of turnouts rather than ending in a
// rectangular apron across the whole valley.
function chongdeYard(s){
  if(s<7280)return [-25+20*smooth(132,334,s),52-42*smooth(421,550,s)];
  if(s<17420){
    const wide=smooth(7280,7450,s)*(1-smooth(8160,8344,s));
    return [-6-34*wide,13+29*wide];
  }
  const wide=smooth(17420,17585,s)*(1-smooth(18212,18467,s));
  return [-6-17*wide,12+20*wide];
}
function chongdeGround(api,ballast){
  chongdeSea=fr(7900).y-18;
  const {S0,S1,M,T}=api;
  for(const [a,b] of [[S0,550],[7280,8385],[17420,18550]]){
    yilanStrip(api,a,b,4,s=>{
      const [l,r]=chongdeYard(s);
      return [[l,-.024,0],[r,-.024,0]];
    },ballast,.4);
  }
  const gravel=R3x.valleyArt?.kit.surface(`
    vec3 surfaceColor(float d){
      vec2 q=vec2(road.x+.12*road.y,road.y);
      float shingle=valueNoise(q*vec2(7.,4.));
      float mottled=valueNoise(q*vec2(.29,.14));
      float wash=valueNoise(q*vec2(.83,.031));
      float wet=smoothstep(.02,1.8,p.y+21.+wash*.53);
      vec3 dry=mix(vec3(.31,.335,.35),vec3(.69,.675,.59),mottled*.63+wash*.45);
      vec3 c=mix(vec3(.15,.19,.205),dry,wet);
      return c+((shingle-.48)*.28)*(1.-smoothstep(50.,260.,d));
    }`)||new T.MeshLambertMaterial({color:0x887f70,side:T.DoubleSide});
  gravel.userData.trackUV=true;
  let from=S0;
  for(const [a,b] of [...chongdeRivers,[S1,S1]]){
    yilanStrip(api,from,a,5,(s,y)=>chongdeSection(s,y).slice(0,5),gravel);
    yilanStrip(api,from,a,5,(s,y)=>chongdeSection(s,y).slice(4),M.grass,.18);
    from=b;
  }
  const tide=yilanTide(T,.63);
  yilanStrip(api,S0,S1,10,(s,y)=>{
    const x=chongdeShore(s);
    return [-343,-x-38,-x-7,-x+1].map(u=>[u,chongdeSea-y,0,u+x]);
  },tide);
  // A single level sheet continues to the horizon. A row of water
  // tiles following these tight curves would buckle offshore.
  const ocean=new T.Mesh(new T.PlaneGeometry(45000,45000),tide);
  const uv=ocean.geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setX(i,2300);
  ocean.position.set(0,chongdeSea-.12,-END/2);
  ocean.rotation.x=-Math.PI/2;
  api.scene.add(ocean);
}

// Formwork seams, aggregate and runoff on the cuts between staggered portals.
// The strip's horizontal texture coordinate follows the face up from its toe.
function chongdeCut({T,tex}){
  const map=tex(384,512,(c,w,h)=>{
    c.fillStyle='#8b887c';c.fillRect(0,0,w,h);
    for(let i=0;i<160;i++){
      const y=rnd(i*44)*h;
      c.fillStyle=i%2?'#252e2024':'#39362d24';
      c.fillRect(w*.945,y,-w*(.06+.76*rnd(i+376)),.5+4*rnd(i+121));
      c.fillRect(0,y,w*(.02+.28*rnd(i+84)),2+8*rnd(i+7));
    }
    for(let i=0;i<22000;i++){
      c.fillStyle=i%3?'#292c2c32':'#ece5ce42';
      c.fillRect(w*rnd(i*6),h*rnd(i*6+1),.75+3*rnd(i+18),1+1.2*rnd(i+15));
    }
    for(let i=0;i<8;i++){
      const x=i*2.38*.5*w/10;
      c.fillStyle='#242c2d66';c.fillRect(x,0,1,h);
      c.fillStyle='#ded4af66';c.fillRect(x+1,0,1,h);
    }
    const tone=c.createLinearGradient(0,0,w,0);
    tone.addColorStop(0,'#2c30238e');tone.addColorStop(.18,'#4d513414');
    tone.addColorStop(.77,'#41412609');tone.addColorStop(1,'#18221999');
    c.fillStyle=tone;c.fillRect(0,0,w,h);
  },true);
  return new T.MeshLambertMaterial({map,side:T.DoubleSide});
}

// Each bore needs its own shoulder, especially at the Heren north
// portals where the first line stays in daylight for another 143 m.
function chongdePortals(api,{lot,a,b,start,end,rock}){
  const {tree,shrub}=api;
  // Concrete facing to the exposed inner wall. The benches are kept
  // outside the running envelope even where the tunnel mouths overlap.
  for(const [q,r,into] of [[a,start,1],[b,end,-1]]){
    const low=Math.min(q,r),high=Math.max(q,r);
    if(high-low<5)continue;
    const d=Math.sign(q-r)*into;
    const along=(x,h)=>[4.8+d*x,h,0];
    const cast=api.chongdeCutMat||(api.chongdeCutMat=chongdeCut(api));
    yilanStrip(api,low,high,3,()=>[along(-.91,-.2),along(-.15,9.5),along(.12,9.5)],cast,.1);
    for(let s=low+1;s<high;s+=3.68){
      const f=lot(s,0);
      f.bar([0,4.8-d,-.21],[0,4.8-d*.23,9.65],.27,0xa6a494);
      for(let i=1;i<=4;i++){
        const x=4.8-d*(1-i*.19),y=i*2.38;
        f(0,x,y,3.7,.26,.24,0x9e9989);
        f(1.71,x-d*.14,y-.24,.16,.085,.14,0x464843);
      }
      shrub(s,4.8+d*.9,8.51-1.6*rnd(s+2),1.5+1.1*rnd(s),4+rnd(s+21)*5,s);
      if(rnd(s+2)<.73)shrub(s,4.8-d*1.12,-.14,.62,.7+1.3*rnd(s+42),s+11);
    }
  }
  for(const [c,lo,hi,d] of [[0,a,b,-1],[9.6,start,end,1]]){
    yilanStrip(api,lo,hi,5,s=>{
      const t=Math.min(s-lo,hi-s),k=smooth(0,54,t);
      // A low reinforced cut faces the exposed track until both enter
      // the mountain. Do not raise the entire hillside between the bores.
      const core=smooth(0,53,Math.min(s-Math.max(a,start),Math.min(b,end)-s));
      const h=k*(5+3*Math.sin(s*.073))+core*22;
      return [[-4.8,-.2],[-4.8,9.44+core*14],[-1,9.61+h*.48],[4.86,9.35+h*.87],
        [9,8.2+h],[15,5.8+h*.81],[21,2+h*.38],[25,-.44]].map(([x,y])=>[c+d*x,y,0]);
    },rock);
    for(let q=lo+3;q<hi;q+=4.1){
      const t=Math.min(q-lo,hi-q);
      if(t>67&&q>Math.max(a,start)+32&&q<Math.min(b,end)-32)continue;
      const n=q*d,x=c+d*(6+3*rnd(n));
      const u=smooth(0,53,Math.min(q-Math.max(a,start),Math.min(b,end)-q));
      const h=9+u*13;
      shrub(q,x,h,3+4*rnd(n+11),5+6*rnd(n),n);
      shrub(q,x+d*10,h*.5,5+3*rnd(n-8),7+8*rnd(n+76),n+1);
      tree(q,c+d*.45,h,6+9*rnd(n+5),n+11);
    }
    for(const [at,v] of [[lo,1],[hi,-1]]){
      for(let k=0;k<15;k++){
        const z=at+d*k,q=at+v*(.45+3*rnd(z)),x=c-4.55+k*.65;
        shrub(q,x,8.93+.27*rnd(z+42),1.28+2*rnd(z),1.54+2*rnd(z+16),z);
        if(k%3===0)tree(q+v*5,x,9.36,6+rnd(z+9)*7,z);
      }
      // The outer retaining wing steps along the rock face. Keep the
      // inner wall straight and clear of the other track.
      const f=lot(at,0);
      for(let k=0;k<6;k++){
        const h=8.8-.94*k;
        f(v*.46,c+d*(5.41+1.1*k),h*.5,1.56,1.17,h,0x858479);
        f(v*.46,c+d*(5.41+1.1*k),h,1.73,1.22,.25,0xb3afa4);
      }
      for(let k=0;k<22;k++){
        const seed=at+32*d+k,x=c+d*(10.84+11*rnd(seed)),q=at+v*(rnd(seed+92)*6-2.6);
        shrub(q,x,-.1,2.6+2.2*rnd(seed+23),4+7*rnd(seed+56),seed);
        if(k%4===0)tree(q,x+d*4,1.6,9+9*rnd(seed+5),seed+11);
      }
      f(-v*1.04,c+d*3.23,1.28,.73,.54,2.6,0x8e8a7c);
      for(let i=0;i<4;i++)f(-v*1.04,c+d*3.23,.32+i*.62,.78,.6,.32,0x363c37);
    }
  }
}

// Pale outcrops break through forest on the steepest walls. The material
// is sampled in metres so that vertical rock has the same grain size on
// the valley floor as on the headland high above the sea.
function chongdeRock(){
  const art=R3x.valleyArt;
  const rock=art.kit.surface(`
    uniform sampler2D forest;
    varying vec3 slope;
    vec3 surfaceColor(float d){
      vec3 n=normalize(slope);
      if(dot(cameraPosition-p,n)<0.)n=-n;
      vec2 q=vec2(road.y+.61*road.x,p.y+.17*road.x);
      float run=valueNoise(q*vec2(.008,.012));
      vec2 strata=vec2(.38*road.y-road.x,p.y-.37*road.y);
      float rift=.59*valueNoise(q*vec2(.034,.019)+run*2.7)
                +.41*valueNoise(strata*vec2(.05,.03)+run*2.1);
      float vein=valueNoise(q*vec2(.11,.16)+rift*1.85);
      float rough=valueNoise(strata*vec2(.42,.29)+vein*1.57);
      vec3 w=n*n;
      vec3 leaf=texture2D(forest,p.zy*.008).rgb*w.x+
        texture2D(forest,p.xz*.008).rgb*w.y+texture2D(forest,p.xy*.008).rgb*w.z;
      float branch=texture2D(forest,(q+vec2(road.x*.31,rift*3.))*.034).g;
      float lit=smoothstep(-.3,.71,dot(n,sunDir)+.32*(rift-.42));
      float steep=1.-abs(n.y);
      float headland=smoothstep(8100.,8499.,road.y);
      float scarp=headland*(1.-smoothstep(0.,70.,road.x))*.145;
      float face=smoothstep(1.01,1.17,steep*.63+.49*rift+.30*vein+.21*rough+scarp+
        smoothstep(16240.,17130.,road.y)*.24+.05*(branch-.5));
      float band=sin(q.y*3.35+.68*q.x+12.*vein+8.*rough);
      vec3 shale=mix(vec3(.34,.365,.37),vec3(.94,.915,.81),.14+.4*vein+.4*rough+.075*band+.13*branch);
      vec3 foliage=mix(vec3(.005,.091,.112),vec3(.12,.218,.08),run);
      foliage+=leaf*vec3(.42,.56,.42)+.13*(rough-.5)+.165*(branch-.47);
      vec3 c=mix(foliage,shale,face);
      c*=.62+.39*lit+.13*(run-.5);
      c+=vec3(.012,.048,.098)*(1.-lit);
      if(p.y<0.){
        float ledge=sin(q.y*2.93+q.x*.85+2.*rift+rough*3.);
        float grain=valueNoise(strata*vec2(2.,4.5)+rough);
        vec3 schist=mix(vec3(.24,.25,.245),vec3(.73,.73,.69),
          .17+.39*rough+.18*grain+.16*branch+.07*ledge);
        schist*=.68+.32*lit;
        c=mix(c,schist,smoothstep(-.1,2.8,-p.y));
      }
      return mix(c,air,.32*smoothstep(46.,286.,p.y));
    }`,{forest:art.islandRidge.uniforms.forest});
  rock.vertexShader=`varying vec3 p,slope;varying vec2 road;
    void main(){p=position;road=uv;slope=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
  rock.userData.trackUV=true;
  return rock;
}
function chongdeLandscape(api){
  const {tree,shrub}=api;
  const rock=api.cliff;
  // The coastal flank of Qingshui Mountain falls almost vertically to
  // the water. Use a second wooded skyline inland to separate the spurs.
  const cut=s=>chongdeRivers.some(([a,b])=>s>=a-2&&s<=b+2);
  const side=s=>.85+.21*Math.sin(.0056*s)+.16*Math.cos(.0137*s)+.06*Math.sin(.044*s);
  yilanStrip(api,PMIN+34,PMAX-34,7,s=>{
    const foot=chongdeWidth(chongdeSlope,s);
    const high=side(s)*(s<3820?.78:1);
    const back=side(s+305);
    return [[-6,-29],[0,-.4],[9,7],[16,16],[25,24],[32,41],[40,44],[54,65],
      [67,84],[75,88],[82,115],[98,131],[120,150],[147,194],[176,216],[204,228],
      [232,177],[252,141],[286,182*back],[348,300*back],[401,280*back],[438,0]].map(([w,h],i)=>{
        const fold=1+.036*Math.sin(s*.059+w*.051)+.024*Math.sin(s*.092-w*.093);
        return [foot+w+(h>0?(1-fold)*Math.min(83,h):0),h>0?fold*h*(i<18?high:1):h,0];
      });
  },rock);
  for(const [a,b] of ROUTE.tunnels){
    // Fold the outer face behind each portal. The coast is exposed for
    // only a few seconds from a moving train, but persists in cinema mode.
    yilanStrip(api,a+6,b-6,4,(s,y)=>{
      const t=Math.min(s-a,b-s),rise=smooth(6,120,t);
      const x=chongdeShore(s),h=chongdeSea-y;
      const root=smooth(6,51,t);
      // The spurs descend eastward past the track. Vary the position
      // of each crest so the portals sit in the flank of a ridge.
      const profile=[[-x+3,h-.35,0],[-x+9,h+.46,0],[-x+15,h+1.25,14],
        [-x+22,h,33],[-x+28,h,39],[-x+34,h,54],[-x+38,h,69],
        [-x+43,h,64],[-x+51,h,86],[-18,8,63],[-12,9,60],[-6,10,70],
        [1,11,67],[7,11,76],[13,10,88],[18,9,94],[24,7,91],[32,-3+root*9,117],
        [44,-3+root*7,121],[58,-3+root*6,146],[72,-3,155],[88,-3,183],
        [105,-3,168],[126,-3,205],[148,-3,188],[172,-3,101],[196,-4,0]];
      return profile.map(([u,v,z],i)=>{
        if(i<2)return [u,v,0];
        const flank=s+u*.77;
        const fold=.31*Math.sin(flank*.047)+.34*Math.sin(.075*s-.13*u)
          +.24*Math.sin(.136*s+.188*u)+.11*Math.sin(.19*s-.63*u);
        const climb=smooth(6,171+13*fold-23*Math.sin(.03*flank),t);
        const wall=z*climb*(.86+.21*side(flank)+.042*fold+.055*Math.sin(.048*flank));
        return [u+rise*(1.3*Math.sin(.087*s+i)-2.8*fold),v+wall,0];
      });
    },rock);
  }
  for(let q=-540;q<18660;q+=7.35){
    if(railTunnel(q)||cut(q))continue;
    const x=chongdeWidth(chongdeSlope,q),k=q*2;
    tree(q,x-1.4,-.41,8+12*rnd(k),k);
    shrub(q+1,x-4,-.31,4+4*rnd(k+2),5+5*rnd(k+98),k);
    if(rnd(k+19)>.27)tree(q+4,x+10,4,10+9*rnd(k+63),k+7);
  }
}

// Keep the sea visible through gaps in the coastal windbreak, especially
// from a seated passenger's eye height. Groves follow the beach rather
// than copying the alignment of the line above it.
function chongdeTowns(api,{lot,road,home,pad,asphalt}){
  const {tree,shrub,T}=api;
  const greens=[0x6f823c,0x869050,0x7b7145,0x475f31].map(color=>
    new T.MeshLambertMaterial({color,side:T.DoubleSide}));
  const cut=(s,w=3)=>chongdeRivers.some(([a,b])=>s>=a-w&&s<=b+w);
  // The eastern freight yard and roadside at Heping continue from the
  // previous leg. Further south the village narrows at the Hezhong ramp.
  road(-495,579,-52,4.1);
  road(-527,612,111,5.2);
  road(956,2180,40,8.25);
  yilanStrip(api,603,960,6,s=>{
    const x=111-71*smooth(608,959,s);
    const w=5.2+3.05*smooth(610,959,s);
    return [[x-w,.021,0],[x+w,.021,0]];
  },asphalt);
  for(const d of [-1,1]){
    yilanStrip(api,608,956,6,s=>{
      const t=smooth(608,959,s),x=111-71*t+d*(4.92+3.05*t);
      return [[x-.081,.048,0],[x+.081,.048,0]];
    },api.M.white);
  }
  for(let s=-450;s<599;s+=23){
    home(s,138,1+Math.floor(rnd(s+61)*3),15,true);
    if(s>24&&s<405)home(s,83,2+Math.floor(rnd(s)*2),16);
    if(rnd(s)>.27)tree(s,121,-.21,6+6*rnd(s-34),s);
  }
  for(let s=1076;s<2120;s+=17+9*rnd(s+7)){
    if(rnd(s)>.18)home(s,65,1+Math.floor(rnd(s+231)*3),13,rnd(s-18)>.7);
    if(s<1840&&rnd(s+19)<.81)home(s,98,2,15,true);
    if(s<1520&&rnd(s-3)>.29)home(s,21,2,13);
    if(s>1545)tree(s,20,-.25,6+7*rnd(s+8),s);
  }
  // Low railings just outside the switch ladders. Leave gaps by
  // relay boxes and at the mouths of the service paths.
  for(const [a,b] of [[-260,535],[7300,8376],[17445,18360]]){
    for(let s=a;s<b-5;s+=4.5){
      const x=chongdeYard(s)[0]-.27,f=lot(s,x);
      const far=x-chongdeYard(s+4.5)[0]+.27;
      if(rnd(Math.floor(s/56))>.15){
        f(0,0,.7,.14,.12,1.65,0x858279);
        for(const h of [.49,1.17])f.bar([0,0,h],[4.5,far,h],.082,0x8c8a7c);
      }
      if(rnd(s+8)>.27)shrub(s,x-2,-.18,1.3+1.2*rnd(s+3),.72+1.04*rnd(s+75),s);
      if(s<530&&s>171&&rnd(s+34)<.27)tree(s,x-9,-.15,6+5*rnd(s),s);
    }
  }
  for(const s of [134,216,315,520,7445,8153,8293,17585,18100]){
    const f=lot(s,chongdeYard(s)[0]-2.11);
    f(0,0,.15,4.08,2.9,.52,0x837e70);
    f(0,0,1.52,3.46,2.27,2.34,0xb4b5ab);
    f(0,0,2.73,3.76,2.56,.16,0x666f70);
    for(const i of [-1,1]){
      f(i*.8,-1.16,1.46,1.37,.14,1.89,0x838f8b);
      for(let j=0;j<4;j++)f(i*.8,-1.24,1.86+j*.11,.91,.09,.06,0x454c49);
    }
  }
  // Low plots, short irrigation banks, and a scatter of tile roofs.
  function farms(a,b,near,width){
    const d=Math.sign(near);
    for(let s=a;s<b-30;){
      const l=Math.min(b-s,31+46*rnd(s+28));
      const w=width*(.71+.29*rnd(s+429));
      const u=near+d*w;
      if(rnd(s)>.76){
        home(s+l*.34,near+12*d,1,15,true);
        tree(s+l*.74,near+9*d,-.23,8+6*rnd(s+27),s);
      }else{
        const type=Math.floor(4*rnd(s+92));
        pad(s,s+l-2,near,u,-.041,greens[type]);
        const f=lot(s+l/2,0);
        for(let j=1;j<8;j++){
          const x=near+(u-near)*j/8;
          f(-1,x,-.032,l-2,.42,.12,type===2?0x928758:0x626d35);
        }
      }
      for(let j=2;j<w;j+=5.6)shrub(s-1,near+d*j,-.19,1.56,1+1.25*rnd(j+s),j+s);
      s+=l;
    }
  }
  farms(1580,2797,-35,48);
  farms(2390,2794,19,27);
  farms(2868,3380,34,34);
  farms(17230,17762,-54,61);
  for(let s=2865;s<3370;s+=22)
    if(rnd(s)<.74)home(s,79,1+Math.floor(rnd(s+82)*2),14,true);
  road(17600,18830,91,5.8);
  for(let s=17560;s<18638;s+=21){
    if(s<17622||s>17778)home(s,65,1+Math.floor(2*rnd(s-73)),16,rnd(s)>.42);
    if(rnd(s)>.22)tree(s,79,-.25,7+6*rnd(s-12),s+3);
  }

  // Weathered slabs and hanging scrub break up the lips of the fans.
  // Stay clear of abutments, including the adjacent through truss.
  for(const [i,[a,b]] of chongdeRivers.entries()){
    if(i<3)continue;
    for(const [s,d] of [[a,1],[b,-1]]){
      const width=chongdeShore(s);
      const run=(b-a)*.086;
      const toe=run*1.55;
      const base=i===3?-6.8:-11.7;
      const shoreY=chongdeSea-fr(s).y;
      const relief=x=>base+(shoreY-base)*smooth(18,width-2,x);
      // A broken, stepped rock shelf, continuous around the fan.
      const lo=s-d*2,hi=s+d*toe;
      yilanStrip(api,Math.min(lo,hi),Math.max(lo,hi),.72,q=>{
        const row=[],u=(q-s)*d/toe;
        for(let x=10;x<width-21;x+=1.33){
          const tip=smooth(10,18,x)*(1-smooth(width-37,width-23,x));
          const fault=.08*Math.sin(x*.32)+.047*Math.cos(x*.84);
          const k=u+fault+.05*Math.sin(x*.78-q*2);
          const rise=smooth(-.23,.08,u)*(1.-smooth(.34,.84,k));
          const rib=1.1*Math.sin(x*.52+u)+.73*Math.cos(x*.98)+.2*Math.sin(q*4+x*5);
          const v=relief(x)-3+tip*rise*(2.1-relief(x)+rib);
          row.push([-x,v,0]);
        }
        return row;
      },api.cliff);
      for(let x=14;x<width-31;x+=1.92+2.4*rnd(x)){
        const k=s+x;
        shrub(s+d*run*.41,-x,-.88-1.3*rnd(k+2),2+2*rnd(k+6),3+2.1*rnd(k+3),k);
        if(rnd(k+17)<.51)shrub(s+d*run,-x,relief(x)*.54,1.3+1.6*rnd(k+39),3.8,k+1);
      }
    }
  }

  for(const [a,b] of [[-586,3660],[6755,8588],[10999,11288],[13394,13557],[16239,18740]]){
    const gorge=a===10999||a===13394;
    for(let s=a+1;s<b;s+=2.57+1.62*rnd(s+7)){
      if(cut(s))continue;
      const k=s*11,x=chongdeShore(s),h=chongdeSea-fr(s).y;
      const wild=gorge||s>3340&&s<3659||s>8195&&s<17125;
      const shore=39-x+3*rnd(k+1);
      const sight=Math.min(s-a,b-s)<22||gorge&&s>11080&&s<11170;
      const canopy=.55+.26*Math.sin(s*.039)+.18*Math.sin(s*.14);
      shrub(s,shore,-.35,3+3.8*rnd(k+3),1.14+5*canopy*rnd(k),k);
      if(!sight&&rnd(k+12)<canopy*.82)tree(s,shore+5,-.39,5+10*rnd(k+8),k+1);
      if(!wild&&!gorge&&x>145){
        const strip=(x-86)*(.43+.22*Math.sin(s*.016));
        const u=Math.min(shore+strip,-55);
        if(s<1600||s>7290&&s<8300||s>=17762){
          if(rnd(k-5)<.46)tree(s,u,-.3,6+8*rnd(k+6),k+34);
          shrub(s,u-4,-.28,4+2*rnd(k+31),1.8+4*canopy,k-22);
        }
      }
      if(wild||rnd(k-5)<.22){
        const q=rnd(k-3),r=wild?1.1+q*q*4.8:1+q*2;
        const f=lot(s,13+6*rnd(k+4)-x,h+1.24);
        f(0,0,.3,1.72*r,1.3*r,r,[0x87877c,0x585c55,0xc0b6a9,0x74726a][Math.floor(q*4)],'rock',.29,.16,k);
        if(wild&&rnd(k+71)>.5)f(1.2,15+rnd(k+1)*9,-1.06,r*1.33,r*.82,r*.84,0x696d66,'rock',.34,.21,k);
      }
      // Outcrops along the eroded lip above the gravel strand.
      if(wild){
        const f=lot(s,29-x);
        const z=1.06+.2*rnd(k+5);
        f(0,0,h*.42,z*6,z*11,-h*.94,0x898779,'rock',.55+.17*rnd(k+8),.21,k%1-.5);
        shrub(s,34-x,-1.27,3+2*rnd(k),3.9+2*rnd(k+32),k);
      }
      const yard=(s<555||s>=7280&&s<8385||s>17405)?1-chongdeYard(s)[0]:0;
      for(const d of [-1,1]){
        if(s<=555&&d>0||s>=7280&&s<8150&&d>0||s>17405&&d>0)continue;
        const seed=k*d,x0=d<0?7.8:s>8300&&s<17390?17.8:12.4;
        const dx=Math.max(x0,yard)+rnd(seed+55)*3;
        if(dx>=x-38||yard&&d<0&&rnd(seed+47)<.6)continue;
        const low=sight||yard||gorge&&d<0;
        if(rnd(seed+31)<(wild?.98:.74))
          shrub(s,dx*d,-.26,1.6+1.8*rnd(seed),.8+rnd(seed+1)*(low?1.3:2.8),seed);
        if(!low&&rnd(seed+15)<.28)tree(s,d*(dx+4),-.45,5+7*rnd(seed+35),seed+11);
        if(gorge||s>8250&&s<8588||s>16239&&s<16910){
          for(let j=0;j<3;j++){
            const u=dx+7+7.5*j+6*rnd(seed+j);
            if(d<0&&u>x-32||d>0&&u>chongdeWidth(chongdeSlope,s)-5)break;
            const high=d>0||!sight;
            shrub(s+1.6*rnd(seed-j),u*d,-.32,3+3*rnd(seed-j),1.13+(high?5:1.4)*rnd(seed+16+j),seed+j);
            if(high&&rnd(seed+j+33)<.34)
              tree(s,d*u,-.43,8+9*rnd(seed-j),seed+80+j);
          }
        }
      }
    }
  }
}

function chongdeViews(){
  const points=[
    [206,27,6,L('和平站南端','Leaving Heping','和平駅南側'),
      L('列車開出和平，右手邊一排排貨運側線陸續併回正線。','Leaving Heping, watch the freight sidings on the right converge on the main line.','和平を出ると、右手の貨物側線が次々と本線に合流します。'),[58,-25,12,-62,15,4,34]],
    [1479,20,4,L('和平街屋','Heping streets','和平の街並み'),
      L('山腳下，鐵路從一排帶著騎樓的街屋旁穿過。','The railway skirts a row of covered shopfronts below the hills.','山裾の商店街をかすめて走ります。建物の軒下には歩道が続いています。'),[30,-11,7,-15,11,4,34]],
    [3559,0,5,L('新和平隧道','Xin Heping Tunnel','新和平トンネル'),
      L('兩股軌道一起進山。穿過這段 3,095 公尺的隧道，前面就是和仁溪。','Both tracks share this 3,095 m tunnel. The Heren River lies just beyond the exit.','上下線が並んで全長3,095 mのトンネルに入ります。抜けるとすぐ和仁渓です。'),[-54,4.1,10,61,.6,3.9,29]],
    [6810,0,4,L('和仁溪北岸','North bank of the Heren','和仁渓の北岸'),
      L('車頭已經上橋，後面的車廂還在新和平隧道裡。','The front car is on the bridge while the rear cars are still inside Xin Heping Tunnel.','先頭車が橋を渡り始めても、後ろの車両はまだ新和平トンネルの中です。'),[38,-14,6,-38,11,4,31]],
    [7050,-43,6,L('和仁溪口','Heren estuary','和仁渓の河口'),
      L('往左看，溪水繞過一片片淺色礫灘，在橋邊匯入太平洋。','Look left to follow the water between pale gravel bars and out into the Pacific.','左の車窓から、白い砂利の間を縫って太平洋へと流れる和仁渓が見えます。'),[65,39,14,-65,-68,5,36]],
    [7824,-6,3,L('月台上的站務室','Heren platform office','ホームにある駅務室'),
      L('和仁的站務室就在海側月台上。黃色直梯旁的屋簷下，掛著小小的站名牌。','Heren’s station office stands on the seaward platform. Look for the small station sign by the yellow ladder.','和仁の駅務室は海側のホームにあります。黄色いはしごの横に小さな駅名標が見えます。'),[14,-4.3,3.05,-11,-4,3,42]],
    [7915,33,5,L('和仁貨場','Heren freight yard','和仁の貨物ヤード'),
      L('山側的輸送廊道高過月台，底下並排停著等候裝車的貨車。','On the mountain side, a raised conveyor runs above the freight wagons waiting to load.','山側には高い位置にベルトコンベアが延び、その下に積み込みを待つ貨車が並びます。'),[46,-26,16,-21,30,7,38]],
    [8391,10,5,L('兩座和仁隧道','Two Heren portals','二つの和仁トンネル'),
      L('右邊的軌道先進新和仁隧道。我們這邊還要再走約 140 公尺才進山。','The right track enters Xin Heren Tunnel first. Our portal is about 140 m farther on.','右の線路が先に新和仁トンネルへ。こちらの坑口はさらに約140 m先です。'),[-47,-7,7,56,5,4.9,26]],
    [11049,-22,5,L('大清水溪橋','Daqingshui Creek','大清水渓橋'),
      L('兩個洞口之間，海會從左窗出現。下一座清水隧道就藏在前面的樹林裡。','Catch the Pacific on the left before the line disappears into Qingshui Tunnel among the trees.','左に海が見えたら、次の清水トンネルはもうすぐです。坑口は木立の中にあります。'),[31,15,8,-43,-19,5,30]],
    [13504,-37,5,L('小清水溪橋','Xiaoqingshui Creek','小清水渓橋'),
      L('左邊是太平洋。往右看，淺綠色鋼桁架橫跨溪谷，那是重建後的西小清水溪橋。','The Pacific is on the left. To the right, the rebuilt west bridge spans the creek in a single pale green steel truss.','左は太平洋。右手の谷に架かる薄緑のトラス橋が、架け替えられた西小清水渓橋です。'),[36,24,12,-40,-19,3,30]],
    [16306,0,5,L('崇德隧道南口','Out of Chongde Tunnel','崇徳トンネル南口'),
      L('駛出最後一座隧道，蘇花公路從鐵路上方跨過，轉到山側。','At the last tunnel exit, the Suhua Highway crosses overhead towards the mountains.','最後のトンネルを出ると、蘇花公路が線路の上を横切って山側へ回ります。'),[21,-8,5,-47,7,4,31]],
    [17002,-28,5,L('崇德海岸','Chongde shore','崇徳の海岸'),
      L('山壁慢慢退到身後。橋下的溪水穿過礫灘，往左流向大海。','The cliffs recede behind the train. A stream below the bridge heads left across the beach to the sea.','断崖が遠ざかり、橋の下を流れる水は左手の海へと注ぎます。'),[51,31,17,-67,-46,6,33]],
    [17690,48,5,L('崇德站房','Chongde station','崇徳駅舎'),
      L('沿著月台往右看，白色站房屋頂上立著紅線鑲邊的站名牌。這一段開到崇德。','Red stripes mark the rooftop signs on the white station building to the right. This leg ends at Chongde.','右手の白い駅舎の屋上には、赤い線の入った駅名標が並んでいます。今回の終点、崇徳です。'),[-5,83,10,0,42,4.2,41]]
  ];
  return points.map(([at,x,h,title,copy,lens])=>[at,x<0?'L':x>0?'R':'F',title,copy,{at,x,h,lens}]);
}
