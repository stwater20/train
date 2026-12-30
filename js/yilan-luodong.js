'use strict';
// Southbound from Zhongli. West is the right-hand window.
// TRA station photos, yellow tiles, red columns and bridge concourse
// https://tip.railway.gov.tw/tra-tip-web/tip/file/25023555-051a-4b22-91c0-91bb1052398c#page=3
// https://jp-shitman.blogspot.com/2013/08/blog-post_6.html
// https://tip.railway.gov.tw/tra-tip-web/tip/file/f176c019-cca2-484d-856d-c631bf00c076#page=5
// Forest park map, unloading ramp, rolling stock and station
// https://recreation.forest.gov.tw/Forestry/CP?typ=10&typ_id=0100021
// https://recreation.forest.gov.tw/Files/Education/NC/photo/LD/08/電子版_(2026)第22期手冊.pdf#page=4
// https://janotts.pixnet.net/blog/posts/16605249
// The pond is narrowed in the game so the museum train and Jhulin's
// timber platform can still be seen across the water on small screens.
function yilanLuodong(api){
  const {T,M,scene,tex,ribbon,batch,box,facade,tree,shrub}=api;
  const {lot,flush}=touristLots(api),pools=[];
  const finish=PMAX-30,at=STATIONS.find(st=>st.name==='羅東').pos-95,pi=Math.PI;
  const ivory=0xece6d3,stone=0xb2a99a,slate=0x444d50,iron=0x344042,black=0x22292a;
  const bronze=0x996839,wood=0x735035,cedar=0xb57f50,tile=0xc27433,red=0xb7442c;
  const jade=0x466f72,glass=0x39535f,pink=0xce9992;
  const solid=color=>new T.MeshLambertMaterial({color,side:T.DoubleSide});
  const concrete=solid(0x92958b),paving=solid(0xc3b8a4);
  // Still water takes the sky colour from the same panorama as the wet
  // fields. Break up the far bank's dark reflection with short wind ripples.
  const kit=R3x.valleyArt?.kit,sky=M.ground?.uniforms?.panorama;
  const water=kit&&sky?kit.surface(`
    uniform sampler2D panorama;
    vec3 surfaceColor(float d){
      vec3 eye=normalize(p-cameraPosition);
      vec2 q=road*vec2(1.73,.21);
      float wave=valueNoise(q+vec2(.46,.18)*time);
      float glint=valueNoise(q*2.3-vec2(.73,.13)*time);
      float h=max(.02,-eye.y+(wave-.5)*.076+(glint-.5)*.032);
      float u=.49+atan(eye.x,-eye.z)*.63661977+time*.00022;
      vec3 reflection=texture2D(panorama,vec2(u,clamp(h*1.48,.06,.56))).rgb;
      float branch=valueNoise(vec2(road.y*.19,road.x*.046+wave*.54));
      float wooded=smoothstep(58.,108.,road.x+32.*(branch-.5)+23.*(wave-.5));
      vec3 deep=mix(vec3(.14,.29,.24),vec3(.24,.42,.36),wave);
      vec3 c=mix(deep,reflection,.29*(1.-wooded));
      c=mix(c,vec3(.15,.27,.17)+branch*.13,.67*wooded);
      return c+vec3(.14,.14,.11)*smoothstep(.69,.99,glint)*(.32+wave);
    }
  `,{panorama:sky}):yilanRiverMaterial(T,tex);
  if(kit&&sky)water.userData.trackUV=true;
  water.side=T.DoubleSide;

  // The original hall faces Gongzheng Road. Sweep the corners of all four
  // roof pitches upwards. Tile seams, hip rolls and bargeboards follow
  // exactly the same surface, including the upturns at the eaves.
  function palace(f){
    const pts=[],idx=[],tints=[],color=new T.Color();
    const surface=(side,u,v)=>{
      const a=(13+10*v)*u,b=10*v;
      const y=16.6-5.2*v+1.98*v*v+1.48*Math.pow(Math.abs(u),7)*v*v;
      return [a,26+side*b,y];
    };
    const vertex=([a,b,y],c)=>{
      const p=f.point(a,b,y);
      pts.push(p.x,p.y,p.z);
      color.setHex(c);tints.push(color.r,color.g,color.b);
    };
    for(const d of [-1,1]){
      for(let i=0;i<=64;i++){
        const u=i/32-1;
        for(let j=0;j<=8;j++){
          const p=surface(d,u,j/8),k=pts.length/3;
          vertex(p,j%2?0xce7632:0xd78a42);
          if(i&&j)idx.push(k-10,k-9,k-1,k-1,k-9,k);
          if(j&&i%2===0){
            const q=surface(d,u,(j-1)/8);
            f.bar(q,p,i===0||i===64?.33:.087,i===0||i===64?0xf0ae56:0xe69b45);
          }
        }
        if(i){
          const p=surface(d,u,1),q=surface(d,u-1/32,1);
          f.bar(p,q,.24,tile);
          p[2]-=.24;q[2]-=.24;f.bar(p,q,.26,red);
        }
      }
      // The ridge continues into a small triangular gable behind the
      // swept verge. Close both ends above the louvred red side walls.
      const start=pts.length/3;
      vertex([d*13,26,16.6],tile);
      for(let j=-8;j<=8;j++){
        const k=pts.length/3;
        const p=surface(Math.sign(j),d,Math.abs(j/8));
        p[0]=23*d;
        vertex(p,0xde893a);
        if(j>-8){
          idx.push(start,k-1,k);
          const q=surface(Math.sign(j-1),d,Math.abs((j-1)/8));
          q[0]=23*d;f.bar(p,q,.24,tile);
        }
      }
      for(let j=-8;j<=8;j++){
        const p=surface(Math.sign(j),d,Math.abs(j/8)),k=pts.length/3;
        p[0]=23*d;
        vertex(p,0xab4428);
        vertex([23*d,p[1],13.11],0x9b422e);
        if(j>-8)idx.push(k-2,k-1,k,k,k-1,k+1);
      }
      f(d*21.42,26,13.04,3.3,20,.28,red);
      f(d*23.06,26,13.48,.17,19.91,.18,0xedb968);
      for(let j=-4;j<=4;j++)f(d*23.07,26+j,14.36,.15,.6,1.27,0x7e372c);
      f.bar([13*d,26,16.6],[23*d,26,16.6],.29,0xe99a49);
      f.bar([21*d,26,16.7],[23.9*d,26,17.54],.38,0xeb9e53);
      for(const e of [-1,1]){
        const p=surface(d,e,1);
        f.bar(p,[24*e,26+d*10.5,p[2]+1.46],.36,0xed9c45);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    g.setAttribute('color',new T.Float32BufferAttribute(tints,3));
    g.setIndex(idx);g.computeVertexNormals();
    const m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true}));
    m.receiveShadow=m.castShadow=true;scene.add(m);R3x.yilanTiles.push([m,at-25,at+25]);
    f(0,26,16.63,27,.61,.57,tile);
    f(0,26,16.94,27.1,.64,.14,0xf5b24d);
    f(0,24.1,6.64,39.5,22.7,13.57,ivory);
    for(const d of [-1,1]){
      f(0,24.1+d*11.4,8.31,38.6,.28,6.68,jade);
      for(let j=-6;j<=6;j++){
        const x=24.1+d*11.55;
        f(j*3,x,8.22,.14,.21,6.42,ivory);
        f(j*3,x,3,2.62,.19,3.92,glass,'arch');
        f(j*3,x+d*.18,3,.11,.14,3.93,stone);
      }
      for(const y of [5.05,8.23,11.4,12.67])f(0,24.1+d*11.63,y,40,.3,.22,stone);
      f(20*d,26,8.7,.46,16.27,6.83,red);
      for(let j=-4;j<=4;j++)f(20.27*d,26+j*1.84,9.09,.17,1.46,4.99,j%2?glass:jade,'arch');
    }
    for(const [y,len,w,h,c] of [[.44,41,24,.97,stone],[5.39,42,26,.53,red],
      [5.73,42,26,.17,ivory],[11.98,40.8,24,.35,red],[12.57,41.9,24.1,.38,tile],
      [13.04,42.1,24.2,.32,red]])f(0,24,y,len,w,h,c);
    for(let j=-3;j<=3;j++){
      const a=j*6.37;
      f(a,36.93,6.4,.9,.9,12.81,red,'round');
      for(const y of [.68,11.86])f(a,36.93,y,1.22,1.22,.73,y<1?stone:tile,'round');
      for(let k=0;k<3;k++)f(a,36.93,12.1+k*.34,1.3+k*.78,1.5+.55*k,.34,k%2?red:tile);
    }
    // West-facing bilingual sign and red digital clock.
    const display=tex(512,180,()=>{}),c=display.image.getContext('2d');
    const face=new T.Mesh(new T.PlaneGeometry(12.86,4.52),new T.MeshBasicMaterial({map:display}));
    face.position.copy(f.point(0,37.5,9.74));face.rotation.y=-fr(at).th+pi/2;
    let last=-1;
    face.onBeforeRender=()=>{
      const tm=Math.floor((BASE_CLOCK+S.t)/60);
      if(tm===last)return;
      last=tm;
      c.fillStyle='#ebdfc4';c.fillRect(0,0,512,180);
      c.fillStyle='#243d58';c.textAlign='center';c.font='bold 82px serif';c.fillText('羅 東 車 站',256,78);
      c.font='bold 38px sans-serif';c.fillText('Luodong Station',256,121);
      c.fillStyle='#24231f';c.fillRect(180,129,152,51);
      c.fillStyle='#ff6237';c.font='bold 45px monospace';c.fillText(fmtClock(BASE_CLOCK+S.t).slice(0,5),256,171);
      display.needsUpdate=true;
    };
    scene.add(face);R3x.yilanTiles.push([face,at-28,at+28]);
  }

  function station(){
    const f=lot(at,0);
    palace(f);
    // Rear entrance, curtain walls and the upper ticket hall. There is no
    // pier between the two running tracks. Lowest soffit is 7.56 m up.
    f(0,-23.45,6.35,33.5,15.8,13,stone);
    f(0,-23.45,12.96,35.3,18.2,.5,ivory);
    for(const side of [-1,1]){
      for(let j=-5;j<=5;j++){
        const x=-23.45+side*7.96,a=j*2.94;
        f(a,x,6.7,2.63,.27,10.97,j%2?glass:jade,j%3?'box':'arch');
        for(const y of [4.2,7.77,10.86])f(a,x+side*.16,y,2.73,.13,.14,ivory);
        if(j%2===0)f(a,x+side*.26,6.4,.46,.56,12.8,ivory);
      }
    }
    f(0,-32.9,4.28,24.7,5.86,.54,stone);
    for(const a of [-10.8,-4.6,4.6,10.8])f(a,-35,2,.6,.6,4.2,ivory,'round');
    const rear=lot(at,-32);
    rear.board(0,-16.8,6.6,8,1.18,'羅東車站　Luodong','#e2ded2','#274152');
    f(0,-1,8.06,25.3,33.6,1,stone);
    f(0,-1,10.58,24.9,33.3,4.4,ivory);
    f(0,-1,12.97,26.4,34.1,.43,stone);
    f(0,-1,13.28,26.8,34.3,.26,ivory);
    for(const d of [-1,1]){
      const a=d*12.55;
      for(let j=-8;j<=8;j++){
        const x=-1+j*1.76;
        f(a,x,10.58,.27,1.58,2.39,j%2?0x53707a:glass,j%4?'box':'arch');
        f(a+.18*d,x,11.16,.11,1.59,.08,ivory);
        f(a+.18*d,x,10.58,.1,.064,2.39,ivory);
      }
      for(const y of [8.03,9.25,11.88,12.63])f(a+.2*d,-1,y,.29,32,.21,y<9?slate:stone);
    }
    for(const [x,n] of [[-4.92,2],[9.25,1]]){
      for(const d of [-1,1]){
        const a=d*10;
        f(a,x,4.63,.75,1.89,6.29,pink);
        f(a,x,7.28,2.57,3.84,.57,stone);
        // Stairs emerge on both sides of the concourse. Keep them behind
        // the yellow strips, including the second face of the island.
        for(let j=0;j<38;j++){
          const h=PT+(8.54-PT)*(j+1)/38;
          f(d*(24.5-j*.33),x,h-.11,.346,2.55,.22,stone);
        }
        for(const b of [-1,1]){
          const z=x+1.28*b;
          for(const t of [-.23,.96])f.bar([24.7*d,z,PT+.15+t],[12.1*d,z,8.54+t],t>0?.093:.37,t>0?slate:pink);
          for(let k=0;k<=10;k++)f((24.56-k*1.25)*d,z,PT+.49+.68*k,.086,.09,1.12,slate);
        }
        // Sloping railings and roofs meet the level platform canopies.
        for(const b of [-1,1]){
          const z=x+1.49*b;
          f.bar([26*d,z,5.12],[12.3*d,z,11.77],.24,pink);
          for(let j=0;j<6;j++){
            const q=25-j*2.28;
            f(q*d,z,3.44+1.105*j,.15,.14,4.19,pink);
          }
        }
        f(19.12*d,x,8.52,15.5,3.35,.18,ivory,'box',0,-d*.451);
        f(30.27*d,x,5.17,9.53,6.18,.21,ivory);
        f(30.27*d,x,4.97,9.53,.29,.26,stone);
        f(32.45*d,x,3.36,.39,.44,3.48,pink);
        f(32.45*d,x,PT+.27,.54,.56,.54,stone);
        f(32.45*d,x,4.88,.36,5.8,.24,ivory);
        for(const b of [-1,1]){
          f(30.27*d,x+b*3.06,5.29,9.52,.14,.23,stone);
          f(29.43*d,x+b*1.98,4.91,3.41,.23,.11,0xffeaca,'arch');
        }
        f(25.78*d,x,4.88,.24,2.98,.12,0xffeaca,'arch');
        pools.push([at+25*d,x,10,6,PT+.055,0xffddad]);
      }
      f(0,x,4.6,4.24,2.53,5.91,pink);
      for(const b of [-1,1]){
        const z=x+1.28*b;
        f(0,z,3.04,2.84,.13,2.73,slate);
        f(0,z+b*.074,3.07,2.47,.08,2.57,0x76857e);
        f(0,z+b*.134,3.07,.054,.06,2.56,slate);
      }
      f(0,x,7.43,25.42,4.7,.25,pink);
      const lift=lot(at,x);
      lift.board(0,-1.41,4.96,3.52,.79,n+' 月台　↑ 出口','#1b394b','#fff3d9');
      for(const a of [-6.1,6.1]){
        f(a,x,4.56,.66,.76,6.1,pink);
        f(a,x,PT+.32,.83,.99,.74,stone);
        f(a,x,5.68,.38,5.67,.21,ivory);
        for(const b of [-1,1]){
          f(a,x+b*2.1,5.51,3.42,.23,.11,0xffedc6,'arch');
          pools.push([at+a,x+b*2,11,5,PT+.06,0xffe4ae]);
        }
      }
    }
    f.board(0,12.26,4.66,6.27,.96,'羅 東　Luodong','#183653','#fffbe8');
  }

  // The five-fen railway is a separate, static museum exhibit. It ends
  // inside the grounds, with no switch into the electrified main line.
  function museum(){
    const line=112;
    ribbon(7660,8115,6,[[line-1.56,.09],[line+1.56,.09]],concrete);
    for(const d of [-1,1]){
      const x=line+d*.407;
      ribbon(7660,8115,6,[[x-.027,.16],[x-.027,.3],[x+.027,.3],[x+.027,.16]],M.mast);
    }
    for(let s=7661;s<8115;s+=.78)box(s,line,.144,1.5,.13,.154,wood);
    // Timber trestle on the northern walking trail.
    const bridge=lot(7641,line);
    bridge(0,0,.04,38,2.25,.14,wood);
    for(let j=-24;j<=24;j++)bridge(j*.772,0,.145,.21,1.65,.13,cedar);
    for(const d of [-1,1]){
      bridge(0,d*.407,.256,38,.057,.11,slate);
      bridge(0,d*1.08,1.22,38,.12,.15,bronze);
      bridge(0,d*1.08,.76,38,.094,.11,bronze);
      for(let j=-9;j<=9;j++)bridge(j*2,d*1.08,.66,.14,.15,1.24,wood);
    }
    const loco=lot(7980,line);
    loco(0,0,.97,6.6,1.89,.26,black);
    loco(-1.22,0,1.75,4.09,1.22,1.22,black,'round',0,pi/2);
    loco(-2.73,0,2.52,.4,.4,1.42,black,'round');
    loco(-2.73,0,3.25,.57,.57,.2,black,'round');
    loco(-3.3,0,1.75,.1,.97,.97,slate,'round',0,pi/2);
    loco(-3.35,0,2.36,.27,.34,.34,0xd4b986,'round',0,pi/2);
    for(const a of [-1.6,-.34])loco(a,0,2.37,.62,.62,.65,iron,'round');
    loco(1.99,0,1.56,2.29,2,1.14,black);
    loco(1.99,0,3.1,2.61,2.24,.17,slate);
    for(const d of [-1,1]){
      loco(d*3.23,0,.87,.21,2,.33,red);
      for(let j=0;j<3;j++)loco(1+j,d*.93,2.56,.12,.11,.96,black);
      for(let j=0;j<4;j++){
        const a=-2.28+j*1.41;
        loco(a,d*.48,.71,.83,.83,.24,slate,'round',pi/2);
        loco(a,d*.619,.71,.61,.61,.06,red,'round',pi/2);
      }
      loco(-.12,d*.69,.59,4.6,.092,.13,stone);
      loco(-1.36,d*.8,1.33,3.72,.51,.42,black);
    }
    for(const a of [8,16,24]){
      loco(a,0,.9,7.5,2.08,.26,wood);
      for(const d of [-1,1]){
        loco(a+d*2.64,0,.59,.61,.61,1.22,black,'round',pi/2);
        for(const b of [-1,1])loco(a+d*2.51,b,.99+1,.14,.13,2.27,iron);
      }
      if(a===8){
        for(let k=0;k<3;k++)for(let j=0;j<4-k;j++){
          const x=(j-1.5+k*.5)*.46;
          loco(a,x,1.28+.42*k,7.26,.47,.47,k%2?bronze:cedar,'round',0,pi/2);
        }
      }else{
        loco(a,0,1.48,7.54,2.12,.87,0x225b4e);
        loco(a,0,2.46,7.52,2.01,1.11,glass);
        loco(a,0,3.06,7.71,2.29,.25,0x30534c);
        for(let k=-4;k<=4;k++)loco(a+.913*k,0,2.44,.093,2.12,1.14,cedar);
      }
    }
    // Log rollers slope from the flat wagons into the pond.
    for(let a=-8;a<=8;a+=2.66){
      loco.bar([a,-1.58,1.27],[a,-12,.12],.31,wood);
      for(const x of [-3,-8])loco(a,x,.44,.35,.35,x===-3?1.39:.81,wood,'round');
    }
    for(const a of [-3.85,2.48])loco(a,-6.2,1.14,6.11,.68,.68,bronze,'round',0,pi/2);
    const f=lot(8015,124);
    f(0,-3.34,.39,33,13.76,.74,wood);
    f(0,-3.34,.8,33.4,14.07,.15,cedar);
    f(0,0,2.84,18,7.9,4.03,0xac7852);
    for(const d of [-1,1]){
      f(0,d*3.52,5.25,23.64,7.52,.26,slate,'box',-d*.34);
      for(let j=-5;j<=5;j++){
        f(j*1.64,d*4,2.99,1.41,.17,2.15,j%3?glass:jade,j%3?'box':'arch');
        f(j*1.64,d*4.12,3.13,.088,.11,2.21,wood);
        f(j*1.64,d*4.12,3.39,1.56,.12,.09,wood);
      }
      for(let j=-3;j<=3;j++)f(j*3.62,d*6.38,2.47,.23,.26,3.36,wood);
      f(0,d*6.89,3.98,23.88,.34,.29,black);
      f.bar([d*10.9,-6.76,4.05],[d*10.9,0,6.59],.35,wood);
      f.bar([d*10.9,6.76,4.05],[d*10.9,0,6.59],.35,wood);
    }
    f(0,0,6.59,24.12,.39,.39,slate);
    f.board(0,-7.12,3.56,4.48,1.11,'竹 林 車 站','#e7d6ab','#3c2a1b');
    for(const s of [7804,7888,7977,8015,8070]){
      const g=lot(s,125);
      g(0,0,2.15,.21,.21,4.38,wood);
      g(0,0,4.26,.59,.59,.32,0xffd59a,'arch');
      g(0,0,4.56,.86,.86,.27,slate,'taper');
      pools.push([s,125,17,13,.11]);
    }
    // Sawn timber stocks in the yard.
    for(let i=0;i<9;i++){
      const g=lot(7770+i*20,122+13*rnd(i));
      for(let j=0;j<5;j++)for(let k=0;k<3;k++)
        g(0,j*.78,.46+k*.75,8.4+rnd(i+j)*2,.79,.79,k%2?wood:cedar,'round',0,pi/2);
    }
  }

  function forest(){
    // Ripple and shade follow the existing weather uniforms.
    const edge=s=>21.6+1.87*Math.sin(s*.041)+1.1*Math.cos(s*.087);
    const banks=s=>{
      const a=edge(s),b=103+1.5*Math.cos(s*.038);
      const f=smooth(7630,7687,s)*(1-smooth(8045,8115,s));
      return [a+(1-f)*34,b-(1-f)*(b-a-34)];
    };
    ribbon(7500,8305,8,[[10,.017],[205,.017]],M.grass,{u:.16,v:.16});
    yilanStrip(api,7630,8115,4,s=>banks(s).map(x=>[x,.065,0]),water,.051);
    for(const d of [-1,1])yilanStrip(api,7630,8115,4,s=>{
      const x=banks(s)[d<0?0:1];
      return [[x-d*.05,.05,0],[x+d*.58,.34,0],[x+d*1.32,.26,0],[x+d*2,.02,0]];
    },solid(0x697141));
    // Filtered views through the trees on the near shore, two viewing
    // decks and the sheltered bird hide. Keep trunks off the timber trail.
    const path=solid(0x95704c);
    ribbon(7540,8280,7,[[14.36,.03],[14.36,.32],[17.28,.32],[17.28,.03]],path);
    for(let s=7540;s<8278;s+=3.1){
      box(s,17.16,.79,.159,1.23,.16,wood);
      for(const h of [.75,1.31])box(s+1.55,17.16,h,.11,.094,3.15,h>1?cedar:wood);
      if(s%4<1)shrub(s,13.45,.02,1.51,.59+.5*rnd(s),s);
    }
    for(let s=7510;s<8300;s+=6){
      const k=s*2.68,gap=Math.min(...[7779,7854,7973,8012].map(x=>Math.abs(x-s)));
      if(gap>17||(s<7920&&Math.abs(s-7779)>22&&rnd(s)>.91)){
        tree(s,11.76+rnd(k)*1.6,.01,7+9*rnd(s+6),k);
        if(gap>26)tree(s+2,18.66,.02,7.6+rnd(k+42)*11,k+9);
      }
      if(s<7630||s>8115){
        for(let i=0;i<4;i++)tree(s+2*rnd(i+s),26+25*i+12*rnd(k+i),0,7+11*rnd(i+3*s),k+i);
      }else{
        const [a,b]=banks(s);
        shrub(s,a-1.06,.13,2.51,.61+1.02*rnd(k),s+1);
        if(rnd(k-87)>.55)shrub(s,b+.74,.1,2.7,1.31,k);
        if(rnd(s-16)>.32&&gap>24)tree(s,b+4.13,.02,8+8*rnd(k+4),k+2);
      }
      for(let j=0;j<2;j++)tree(s+3*j,140+27*j+17*rnd(k+j),0,10+13*rnd(k+16*j),k+j*8);
    }
    for(const s of [7714,7893,8057]){
      const g=lot(s,20);
      g(0,0,.24,9.5,6.91,.34,wood);
      for(let j=-4;j<=4;j++){
        g(j,3.28,.99,.14,.13,1.33,wood);
        if(s===7893)for(const y of [.99,2.85])g(j,3.28,y,.97,.19,y>2?.86:1.51,bronze);
      }
      for(const y of [.86,1.51])g(0,3.26,y,9.51,.16,.13,cedar);
      if(s===7893){
        g(0,0,3.42,10.1,7.4,.19,slate,'box',-.055);
        for(const d of [-1,1])for(const b of [-3,3])g(4*d,b,1.78,.24,.23,3.37,wood);
      }
    }
    for(let s=7560;s<8269;s+=36){
      box(s,14.66,.81,.16,1.24,.16,wood);
      const g=lot(s,14.66);
      g(0,0,1.36,.23,.23,.26,0xffdeae,'arch');
      pools.push([s,15.7,8,5,.35,0xffbb7d]);
    }
    museum();
  }

  // The ring road crosses above the railway north of the park. The next
  // link is below it. Only the parapets are visible at rail level.
  // TRA inventory K79+833, length 22.4 m
  // https://www.railway.gov.tw/tra-tip-web/tip/file/b805e746-9353-412c-8551-234566fc4a83#page=141
  function bridges(){
    const f=lot(7360,0);
    f(0,0,9.68,21,270,1.17,stone);
    f(0,0,10.32,20.7,270,.17,slate);
    for(const d of [-1,1]){
      f(d*10.21,0,10.77,.69,270,1.23,ivory);
      f(d*10.5,0,10.06,.26,270,.43,0x558e80);
      f(d*10.28,0,11.61,.09,270,.12,iron);
      for(let x=-130;x<=130;x+=4)f(d*10.28,x,11.4,.1,.13,.51,iron);
      for(let j=0;j<5;j++)f(d*(1.15+1.79*j),0,8.68,.86,270,1.18,0x928f87);
      for(const x of [16,43,71,99,127]){
        f(0,d*x,7.83,19.36,2.5,.93,stone);
        for(const a of [-6,6])f(a,d*x,3.59,2.37,2.3,7.71,stone);
        f(-9,d*x,14.3,.22,.23,8.1,iron,'round');
        f.bar([-9,d*x,17.83],[-6.8,d*x,18.65],.15,slate);
        f(-6.73,d*x,18.65,1.24,.49,.16,0xffe1af,'arch');
        pools.push([7354,d*x,9,21,10.48]);
      }
    }
    const subway=lot(8533,0);
    for(const d of [-1,1]){
      for(const b of [-1,1]){
        subway(d*11.2,35*b,.51,.47,42,1.19,stone);
        subway(d*11.2,35*b,1.38,.13,42,.15,jade);
        for(let k=14;k<56;k+=2.8)subway(d*11.2,k*b,1.16,.12,.12,.44,iron);
      }
      subway(0,d*14,.56,22.4,.57,1.22,ivory);
      subway(0,d*14,1.32,22.4,.12,.12,jade);
      for(let j=-5;j<=5;j++)subway(j*2.2,d*14,1.13,.1,.12,.46,iron);
      subway(0,35*d,.084,22,41,.12,slate);
    }
  }

  function city(){
    const groups=new Map();
    const hues=[0xe0dacb,0xcfc9ba,0xbfa894,0xdbd2bf,0xacaea7];
    function block(s,x,w,depth,floors,k){
      const h=floors*(3.06+.48*rnd(k+14)),d=Math.sign(x);
      if(!groups.has(floors))groups.set(floors,[]);
      groups.get(floors).push({s,lat:x,sx:depth,sy:h+.2,sz:w,h:h/2-.1,c:hues[Math.floor(rnd(k)*5)]});
      box(s,x,h,depth+.38,.24,w+.39,stone);
      box(s+1.71,x+2*d,h+.84,3.8,1.69,3.27,stone);
      box(s+1.71,x+2*d,h+1.74,4.03,.19,3.46,slate);
      if(rnd(k+91)>.52){
        const r=lot(s,x);
        r(-1.84,1,h+1.02,1.53,1.53,1.95,0x9aa8a7,'round');
        r(-1.84,1,h+2.12,1.61,1.61,.28,0x89969a,'taper');
      }
      const edge=x-d*depth*.5,c=k%3?jade:0x9e5a44;
      box(s,edge-d*1.31,3.29,2.98,.18,w+.13,c,d*.11);
      box(s,edge-d*2.66,3,.13,.21,w+.2,ivory);
      for(const a of [-1,1])box(s+a*w*.44,edge-d*2.49,1.53,.19,3.05,.2,stone);
      if(floors>5){
        box(s+w*.41,edge-d*.26,h*.55,.76,h*.62,1.47,c);
        for(let i=-2;i<=2;i++)box(s+w*.41,edge-d*.69,h*.55+i*2.34,.13,1.42,.89,ivory);
      }
    }
    for(const d of [-1,1]){
      const x=d*51;
      // Zhanqian Road and Zhandong Road. Leave room for the west plaza,
      // the eastern pick-up area and the service lane behind the platform.
      for(const [a,b] of [[d<0?7250:8280,8521],[8545,9132],[9144,9363],[9375,finish]]){
        ribbon(a,b,8,[[x-6,.071],[x+6,.071]],M.asphalt);
        for(const e of [-1,1]){
          const t=x+e*6;
          ribbon(a,b,8,[[t,.06],[t,.23],[t+2*e,.23]],concrete);
          ribbon(a,b,8,[[t-.28*e,.087],[t-.48*e,.087]],M.white);
        }
        for(let s=a+5;s<b-3;s+=9)box(s,x,.098,.15,.023,4,ivory);
        for(let s=a+16;s<b-12;s+=32){
          const q=lot(s,d*44);
          q(0,0,3.63,.145,.15,7.26,iron,'round');
          q.bar([0,0,6.41],[0,2.87,7.42],.115,iron);
          q(0,3.28,7.46,.48,1.43,.18,0xffe2b8,'arch');
          pools.push([s,x,22,14,.126]);
        }
      }
      for(const s of [9138,9369]){
        ribbon(s-6,s+6,6,[[d*10,.06],[d*90,.06]],M.asphalt);
        box(s,d*27,.08,34,.018,.14,0xe8bb48);
      }
      ribbon(8560,8840,6,[[d*13,.091],[d*42.92,.091]],paving);
      ribbon(at-7,at+7,4,[[d*57,.088],[d*95,.088]],M.asphalt);
      for(let j=-7;j<=7;j++)box(at+j*.76,x,.111,11.31,.018,.34,ivory);
      // Forecourt taxi queue.
      for(let j=0;j<4;j++){
        const q=lot(at-14-j*5.77,d*41);
        q(0,0,.7,4.54,1.82,.81,0xefaa26);
        q(.12,0,1.34,2.69,1.69,.62,glass);
        q(.12,0,1.68,2.7,1.83,.11,0xe5a521);
        q(.12,0,1.89,.5,.57,.33,0xffe8b5,'arch');
        for(const e of [-1,1]){
          q(.15,e*.85,1.36,.1,.08,.7,0xf4b537);
          q(e*1.58,0,.41,.68,.68,1.92,black,'round',pi/2);
          q(2.27,e*.68,.79,.1,.35,.22,ivory);
        }
      }
      for(let s=7263;s<finish-9;s+=18){
        const k=s+23*d,dist=Math.abs(s-at);
        if(Math.abs(s-7360)<16||Math.abs(s-8533)<22||Math.abs(s-9138)<17||Math.abs(s-9369)<17)continue;
        if(d>0&&s>=7490&&s<8320)continue;
        const town=s>8270;
        if(dist>17&&(town||rnd(k)>.6))block(s,d*70,14.5+2.89*rnd(k+23),15,
          dist<148&&d>0?9:rnd(k+39)>.67?5:3,k);
        if(dist>151&&(town||rnd(k+56)>.69))block(s,d*(26+5*rnd(k+12)),13.51+3.5*rnd(k),12,
          town&&rnd(k+62)>.49?5:3,k+125);
        if(dist>26){
          const lat=d*(dist<151?24:15.2);
          tree(s+3,lat,.02,6.42+6.7*rnd(k+16),k);
          shrub(s,lat-d*1.66,.05,3.44,1+rnd(k),k+42);
          if((dist<151||rnd(k+11)>.36)&&dist>43)tree(s-6,d*39,.06,6.21+5*rnd(k*2),k+71);
        }
      }
      // Keep the concrete boundary fence clear of the platform and road cuts.
      for(const [a,b] of [[7250,8520],[8546,8670],[8740,9131],[9145,9362],[9376,finish]]){
        const x=d*(d>0?13.38:13.12);
        ribbon(a,b,6,[[x-.13,-.12],[x-.13,.49],[x+.13,.49],[x+.13,-.12]],concrete);
        for(let s=a+2;s<b-1;s+=5.4){
          box(s,x,.57,.34,1.23,.28,stone);
          if(s+5.4<b)box(s+2.7,x,1.04,.075,.09,5.42,iron);
        }
      }
    }
    const g=new T.BoxGeometry();
    for(const [n,plots] of groups)batch(g,facade(n),plots,810,true);
  }
  station();
  if(!isSuao){forest();bridges();city()}
  yilanPools(api,pools);
  flush();
}
