'use strict';
// 宜蘭川橋. The TRA inventory gives 233 m and the retrofit schedule
// identifies K70+255 as the centre, not the north abutment.
// https://www.railway.gov.tw/tra-tip-web/tip/file/b805e746-9353-412c-8551-234566fc4a83#page=141
// https://www.railway.gov.tw/tra-tip-web/tip/file/38c73f0a-caa4-4fba-8223-a5a428217944#page=2
// River profile, piers and streets are scenery, not engineering dimensions.
const YILAN_PLAIN_RIVER=[13190,14120];

function yilanRiver(api){
  const {T,scene,tex,ribbon,box,lamp,shrub,tree,batch,facade}=api;
  const [start,end]=YILAN_PLAIN_RIVER,mid=70255-56600,span=233;
  const north=mid-span/2,south=mid+span/2,waterY=fr(mid).y-8.45;
  const {lot,flush}=touristLots(api),pools=[],halos=[];
  const mat=color=>new T.MeshLambertMaterial({color});
  const stone=mat(0xa6a297),concrete=mat(0x88867b),shadow=mat(0x585955);
  const rail=mat(0x827561),asphalt=mat(0x565b61),enamel=mat(0xeee8d8);
  // Water streaks below the construction joints, with a narrow darker
  // line at the rim. Ribbon UV runs along the track on the second axis.
  const face=tex(192,512,(c,w,h)=>{
    c.fillStyle='#f3f1ef';c.fillRect(0,0,w,h);
    for(let j=0;j<1150;j++){
      c.fillStyle=['#25332c18','#93855c17','#3c4a3716','#6b706010'][j%4];
      c.fillRect(0,rnd(j)*h,rnd(j+213)*w,1+3*rnd(j+36));
    }
    for(let j=0;j<4;j++){
      const x=j*h/4;
      c.fillStyle='#3c44393f';c.fillRect(0,x,w,2);
      for(let k=0;k<26;k++){
        c.fillStyle='#54574d11';
        c.fillRect(0,x+rnd(j+k)*16-6,w*(.2+.8*rnd(k+8)),1+4*rnd(k+21));
      }
    }
  },true);
  face.repeat.set(.39,1/23.3);
  concrete.map=stone.map=face;

  // A section across the river, swept west to east. The cycle path follows
  // the levee, while the water bends away from it. The saturated mud line
  // and the water surface have constant elevation, even under a grade.
  const channel=x=>mid-11-54*Math.tanh(x/180)+5*Math.sin(x*.037);
  const breadth=x=>18+3.3*Math.sin((x-42)*.029)+6*smooth(42,187,x);
  const bank=(x,d)=>channel(x)+d*breadth(x);
  const bend=x=>-26*Math.tanh(x/172);
  const turf=tex(256,256,(c,w,h)=>{
    c.fillStyle='#f9fbec';c.fillRect(0,0,w,h);
    for(let i=0;i<7500;i++){
      c.fillStyle=['#4a5f5035','#928e5144','#42504223','#f9ffd247'][i%4];
      c.fillRect(rnd(i+31)*w,rnd(i+829)*h,.8+4*rnd(i+27),.4+1.9*rnd(i+49));
    }
  },true);
  const positions=[],uv=[],colors=[],faces=[],tint=new T.Color();
  const cols=[];
  for(let x=-600;x<=600;x+=4)cols.push(x);
  for(const x of cols){
    const a=north+bend(x),z=south+bend(x),l=bank(x,-1),r=bank(x,1);
    const under=1-.46*(1-smooth(4,10,Math.abs(x-2.1)))-.4*(1-smooth(9,16,Math.abs(x-61)));
    const path=z-19, upper=a+14;
    // The cut under the northern span carries the cross street. Below the
    // south span there is a narrow paved path between the two lawns.
    const rows=[
      [start,0,0x93ab58],[a-62,0,0x779643],[a-9,-.18,0x93b052],
      [a,.08,0xa2ae5f],[a+5,1.6,0x717945],[upper-5.7,2,0x535d56],
      [upper-5.55,2,0x92908a],[upper-5,2,0x9e9e8f],[upper-4.96,1.89,0x52575a],
      [upper+4.96,1.89,0x555a5d],[upper+5,2,0x999b93],[upper+6,2,0xabae98],
      [upper+6.4,1.83,0x5d7a36],[l-14,1.65,0x9fbb50],[l-7,1.35,0x9ea948],
      [l-2,.58,0x787e37],[l,.05,0x696046],[l+2,-.55,0x565736],
      [r-2,-.55,0x565736],[r,.05,0x746e53],[r+2,.6,0x757e36],[r+6,1.22,0x8da541],
      [r+13,1.58,0xa8b951],[path-2,1.69,0x96ae47],[path-1.85,1.76,0xafa688],
      [path-1.56,1.76,0x7a7366],[path+1.56,1.76,0x706f60],[path+1.84,1.76,0xb5a889],
      [path+2,1.69,0x95ac47],[z-7,2.07,0xa0b94d],[z,.06,0x8b954b],
      [z+11,-.23,0x747644],[z+53,0,0x8b9f46],[end,0,0x869d4a]
    ];
    const n=rows.length;
    for(const [j,[s,h,color]] of rows.entries()){
      const f=fr(s),i=positions.length/3,blend=smooth(95,325,Math.abs(x));
      const y=j<=3||j>=n-4?f.y-.10+h:waterY+h;
      positions.push(f.x+x*(f.rx+(1-f.rx)*blend),y,f.z+x*f.rz*(1-blend));
      uv.push(x*.12,s*.12);
      tint.setHex(color).multiplyScalar((.91+.17*rnd(i+12))*(j<3||j>n-4?1:under));
      colors.push(tint.r,tint.g,tint.b);
      if(i>=n&&j)faces.push(i-n-1,i-1,i-n,i-n,i-1,i);
    }
  }
  const terrain=new T.BufferGeometry();
  terrain.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  terrain.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  terrain.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  terrain.setIndex(faces);terrain.computeVertexNormals();
  const meadow=new T.Mesh(terrain,new T.MeshLambertMaterial({map:turf,vertexColors:true,side:T.DoubleSide}));
  meadow.receiveShadow=true;scene.add(meadow);R3x.yilanTiles.push([meadow,start,end]);
  const water=yilanRiverMaterial(T,tex);
  water.side=T.DoubleSide;
  // Match the lateral projection of the adjoining alluvial plain.
  const waterCols=cols.filter(x=>Math.abs(x)<105||x%20===0);
  yilanStrip(api,mid-109,mid+105,5,(s,y)=>waterCols.map(x=>[x,waterY-y]),water,.047);

  function railSpan(){
    const depth=span/10;
    for(const x of [0,LOOP_LAT]){
      // Two separate prestressed decks, with one maintenance ledge on
      // each outside edge. Keep the upper slab below the ballast texture.
      const d=x?-1:1;
      ribbon(north,south,2,[[x-2.09,-.04],[x+2.09,-.04],[x+2.09,-.47],[x-2.09,-.47]],stone,{closed:true,caps:true,cast:true});
      for(const lat of [x-1.24,x+1.24]){
        ribbon(north,south,3,[[lat-.66,-.42],[lat+.66,-.42],[lat+.4,-.85],[lat+.36,-1.53],[lat+.58,-1.6],[lat+.58,-1.81],[lat-.58,-1.81],[lat-.58,-1.6],[lat-.36,-1.53],[lat-.4,-.85]],concrete,{closed:true,cast:true});
      }
      const out=x-d*3.74;
      ribbon(north,south,2,[[x-d*2,-.1],[out,-.1],[out,-.37],[x-d*2,-.63]],stone,{closed:true});
      ribbon(north,south,2,[[out,-.4],[out,.16],[out+d*.2,.16],[out+d*.2,-.39]],concrete,{closed:true});
      for(const y of [.4,.68,1.02])ribbon(north,south,3,[[out,y],[out,y+.061],[out+d*.07,y+.061],[out+d*.07,y]],rail,{closed:true});
      for(let s=north;s<south;s+=2.33)box(s,out,.58,.092,.98,.092,0x827967);
      for(let i=1;i<10;i++){
        const s=north+i*depth,b=lot(s,x);
        b(0,0,-5.97,1.68,3.43,7.89,0xa19888,'round');
        b(0,0,-2.55,2.17,4.06,.85,0x837e72);
        b(0,0,-2.2,2.41,4.16,.28,0xafa997);
        for(const t of [-1,1])b(0,t*1.24,-1.94,1.34,1.1,.29,0x474746);
        b(0,0,-.87,.15,4.21,1.64,0x696a63);
        b(0,0,-7.14,1.79,3.56,1.28,0x726f5e,'round');
      }
    }
    for(const s of [north,south])box(s,2.1,-3.25,11.9,6.4,1.45,0x827c70);
  }
  railSpan();

  // The lower Yixing Road deck runs just to the west of the train.
  // The roadside railing is a run of wavy tubes separated by stone posts.
  function yixing(){
    const x=61,roadA=north-18,roadB=south-6,lamps=0x47535c;
    ribbon(start,end,4,[[x-10,.18],[x+10,.18],[x+10,-.28],[x+8.36,-.53],[x+6.8,-1.55],[x-6.8,-1.55],[x-8.36,-.53],[x-10,-.28]],stone,{closed:true,cast:true});
    ribbon(start,end,4,[[x-8.4,.21],[x+8.4,.21]],asphalt);
    ribbon(start,end,4,[[x-.38,.235],[x-.38,.69],[x+.38,.69],[x+.38,.235]],concrete);
    for(const sign of [-1,1]){
      const out=x+sign*9.5;
      for(const d of [.65,8])ribbon(start,end,4,[[x+sign*d,.235],[x+sign*(d+.14),.235]],enamel);
      ribbon(start,end,4,[[out,.17],[out,.65],[out+sign*.42,.65],[out+sign*.42,.17]],concrete);
      for(let s=start;s<end;s+=12)box(s,out-sign*5.13,.232,.14,.02,5.9,0xe9e7d6);
      for(let s=roadA;s<roadB;s+=4.4){
        const b=lot(s,out+sign*.18);
        b(0,0,.98,.41,.4,.99,0xaea899);
        b(0,0,1.46,.47,.46,.17,0xd1d1bf);
        for(let j=0;j<4;j++){
          const y=.77+.12*Math.cos(j*Math.PI*.5);
          b.bar([1.1*j,0,y],[1.1*j,0,y+.57],.05,0x747d76);
          for(const h of [.96,1.32]){
            const wave=i=>h+.145*Math.cos(i*Math.PI*.5);
            b.bar([1.1*j,0,wave(j)],[1.1*j+1.1,0,wave(j+1)],.077,0xb0b3ae);
          }
        }
      }
      for(let s=start+23;s<end;s+=36){
        const b=lot(s,out);
        b(0,0,4.55,.17,.17,8.19,lamps,'taper');
        b.bar([0,0,8.61],[0,-sign*.41,9.53],.112,lamps);
        b.bar([0,-sign*.41,9.53],[0,-sign*1.51,9.93],.108,lamps);
        b(0,-sign*1.81,9.91,.48,1.09,.19,lamps);
        lamp(s,out-sign*1.81,9.8,.84,.09,.41,0xffe5ad);
        pools.push([s,out-sign*3.6,31,13,.32,0xffc487]);
        halos.push({s,lat:out-sign*1.81,h:9.8});
      }
    }
    for(let i=1;i<7;i++){
      const s=roadA+(roadB-roadA)*i/7,b=lot(s,x);
      b(0,0,-1.91,2.2,17.5,.82,0x8d897c);
      b(0,0,-2.41,2.13,14,.27,0x706f65);
      for(const off of [-5,5]){
        b(0,off,-6,2.42,2.42,7.73,0x9a9586,'round');
        b(0,off,-6.87,2.58,2.58,1.28,0x736c58,'round');
      }
    }
    // Sparse road traffic. All lights share the railway's night switch.
    for(let i=0;i<29;i++){
      const sign=i%2?1:-1,s=start+15+i*31+rnd(i)*13;
      const lat=x+sign*(rnd(i+91)<.6?2.55:6.21),b=lot(s,lat),cab=i%8===4;
      const shade=[0xd9dbd9,0xbab6af,0xd9ac32,0x595d61,0xebefe5,0x58697d][i%6];
      b(0,0,.98,4.46,1.88,.83,shade);
      b(-sign*.34,0,1.59,2.61,1.76,.61,0x364750);
      b(-sign*.34,0,1.93,2.44,1.83,.14,shade);
      if(cab)b(-sign*2.42,0,2,3.74,2.04,2.5,0xced0c9);
      for(const side of [-1,1]){
        for(const pos of [-1.43,1.43])b(pos,.83*side,.61,.69,.31,.7,0x272b2e,'round',Math.PI/2);
        lamp(s+sign*2.24,lat+side*.69,1,.37,.21,.08,0xffebc5);
        lamp(s-sign*(cab?4.3:2.24),lat+side*.69,1,.24,.25,.07,0xca4930);
      }
    }
  }
  yixing();

  function district(){
    const lots=new Map(),wall=[0xc8c8c2,0xd9c6ae,0xaca491,0xb1bfc2,0xcca48d,0xf4eedc];
    for(let i=0;i<68;i++){
      const side=i%2?1:-1;
      const s=i<22?start+9+Math.floor(i/2)*26:south+32+Math.floor((i-22)/4)*28;
      const row=i>21&&i%4<2;
      if(i<22&&i%3===1)continue;
      const x=side*(row?97+rnd(i+639)*24:20+rnd(i+11)*14);
      const n=row?5:i<22?2:3,h=n*3.28;
      const width=12+rnd(i+157)*5,length=13+9*rnd(i+15);
      if(!lots.has(n))lots.set(n,[]);
      lots.get(n).push({s,lat:x,h:h/2-.37,sy:h,sx:width,sz:length,c:wall[i%wall.length]});
      const b=lot(s,x),roof=h-.32;
      b(0,0,roof,length+.59,width+.43,.3,0xd3d3c3);
      b(1,2.5,roof+1.16,6,5,2.57,0xbaa68e);
      b(-2,2.6,roof+2.58,6.71,5.96,.29,[0x416e73,0x7d8b8e,0x964b37][i%3]);
      if(i%3){
        b(2,-3,roof+1,2.55,2.55,2.17,0xb2b6af,'round');
        for(const y of [.32,1.56,2])b(2,-3,roof+y,2.62,2.62,.1,0x7e8379,'round');
      }
      if(row)continue;
      b(0,-width/2-.7,2.47,length-.26,1.68,.27,[0x586d64,0xae6141,0x527382][i%3]);
      for(const j of [-1,1])tree(s+j*length*.36,x-side*(width/2+3),-.28,5.3+3*rnd(i+j),s+j);
    }
    // Low-rise blocks sit behind the open floodplain, punctuated by
    // rooftop water tanks and taller apartment buildings towards town.
    for(const d of [-1,1])for(const bank of [-1,1]){
      for(let i=0;i<13;i++){
        const k=i*16+d+bank*7,urban=bank>0;
        const x=d*(152+20*i),s=mid+bank*(171+57*rnd(k));
        const n=urban&&i%3===0?7:i%2?3:2;
        const sy=n*3.42,sx=13+7*rnd(k+2);
        if(!lots.has(n))lots.set(n,[]);
        lots.get(n).push({s,lat:x,h:sy/2-.85,sy,sx,sz:16+6*rnd(k+1),c:wall[i%6]});
        box(s,x,sy-.8,sx+.51,.36,20,0xa2aa9d);
        box(s,x-2,sy+.27,sx*.4,2.59,6,0xbfb9aa);
        for(let j=0;j<3;j++)tree(s-bank*(26+6*rnd(k+j)),x+j*5,-.4,6+8*rnd(k+9*j),k+j);
      }
    }
    for(const [n,group] of lots)batch(new T.BoxGeometry(),facade(n),group,690,true);
    // Recessed trackside drains and low boundaries lead to the bridge.
    for(const s of [start+8,end-12]){
      // Trees soften the joins to adjoining streets.
      for(const sign of [-1,1])for(let i=0;i<4;i++){
        tree(s+i,61+sign*(12+i*2),-.22,12+3*rnd(s+i),s+i*sign);
      }
    }
    for(const [a,b] of [[start,north],[south,end]])for(const x of [-5.57,9.77]){
      const sign=Math.sign(x);
      ribbon(a,b,3,[[x,-.18],[x,.56],[x+sign*.24,.56],[x+sign*.24,-.18]],stone);
      ribbon(a,b,3,[[x,.04],[x-sign*.89,.04]],shadow);
      for(let s=a;s<b;s+=5.5){
        box(s,x,.28,.38,.71,.33,0x858578);
        shrub(s,x+sign*1.96,-.28,2+rnd(s),.93+rnd(s)*1.62,s);
      }
    }
  }
  district();

  // Dense silvergrass lights up along the eastern shallows. A pair of
  // crossed clumps shares a procedurally painted blade and seed-head atlas.
  function reeds(){
    const map=tex(256,128,(c,w,h)=>{
      c.lineCap='round';
      for(let i=0;i<165;i++){
        const x=w*(.17+.68*rnd(i+32)),tip=3+55*rnd(i+200);
        const lean=(x-126)*.24+79*(rnd(i+223)-.49),tx=clamp(x+lean,3,w-3);
        const plume=i%8===0;
        const y=plume?tip+17:tip+35;
        const blade=c.createLinearGradient(x,h,tx,y);
        blade.addColorStop(0,'#2c491d');
        blade.addColorStop(.52,['#678b2d','#769942','#97a13c'][i%3]);
        blade.addColorStop(1,'#becf6b');
        c.strokeStyle=blade;c.lineWidth=plume?1.35:2.6;
        c.beginPath();c.moveTo(x,h);c.quadraticCurveTo(x,y+(plume?12:-24),tx,y);c.stroke();
        if(!plume)continue;
        c.strokeStyle=i%3?'#f5ecc6':'#e4ca8d';c.lineWidth=2.7;
        c.beginPath();c.moveTo(tx,y);c.lineTo(tx+8,y-14);c.lineTo(tx+15,y-18);c.stroke();
      }
    });
    const reeds=new T.MeshLambertMaterial({map,alphaTest:.43,side:T.DoubleSide});
    const weather=R3x.valleyArt?.islandRidge?.uniforms;
    if(weather)reeds.onBeforeCompile=shader=>{
      shader.uniforms.riverClock=weather.time;
      shader.vertexShader='uniform float riverClock;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        transformed.x+=.044*uv.y*uv.y*sin(1.74*riverClock+instanceMatrix[3].x*.34+uv.x*.7);
      `);
    };
    const clumps=[];
    for(const d of [-1,1])for(let x=-193;x<185;x+=2.15){
      if(Math.abs(x-2)<8||Math.abs(x-61)<12)continue;
      const k=Math.floor(x*77)+d;
      if(rnd(k+1)>(x<0?.97:.56))continue;
      const s=bank(x,d)+d*(3+rnd(k+5)*4);
      const h=waterY-fr(s).y+.5;
      const sy=1.84+1.81*rnd(k);
      for(const angle of [.21,1.53])clumps.push({s,lat:x,h:h+sy/2,sy,sx:4+4*rnd(k+5),ry:angle+rnd(k+3)});
      if(rnd(k+22)>.29)shrub(s+d*3,x,h,2.58,1.12+rnd(k+7),k+24);
    }
    batch(new T.PlaneGeometry(),reeds,clumps,485);
  }
  reeds();
  // The south bicycle path and north road keep their own clearances.
  for(let x=-235;x<237;x+=8){
    if(Math.abs(x-2)<10||Math.abs(x-61)<15)continue;
    for(const d of [-1,1]){
      const s=(d<0?north+29:south-28)+bend(x)+3*rnd(x*d);
      const h=waterY+1.58-fr(s).y;
      if(rnd(x*d+123)>.43)tree(s,x,h,4+rnd(x+3)*6,s);
      if(x<0)shrub(s,x,h,3.68,1+rnd(s)*2.65,s+12);
      if(d>0&&Math.abs(x)<170&&(x+235)%24===0){
        const a=south-16+bend(x),foot=waterY+1.69-fr(a).y;
        box(a,x,foot+1.88,.12,3.77,.12,0x344344);
        box(a,x,foot+3.68,.52,.13,.48,0x343d40);
        lamp(a,x,foot+3.52,.38,.24,.37,0xffe2a3);
        pools.push([a-2,x,9,15,foot+.16,0xffc376]);
        halos.push({s:a,lat:x,h:foot+3.52});
      }
    }
  }
  // The road descends to the level of the floodplain. A broken centre
  // line and shaded kerbs read clearly from high and low side views.
  for(let x=-108;x<149;x+=6){
    const s=north+14+bend(x),h=waterY+1.935-fr(s).y;
    box(s,x,h,3.8,.04,.16,0xe6c477,0,-.01);
  }

  // A quieter local crossing downstream, beyond the reed beds.
  const far=lot(mid+49,-358);
  far(0,0,-.51,263,9,1.28,0x8b9088);
  for(const d of [-1,1])far(0,4*d,.42,263,.42,.92,0xcac7b3);
  for(let i=-3;i<=3;i++){
    far(34*i,0,-5.32,1.7,7.18,9.1,0x8d9085);
    far(34*i,4,3.04,.33,.33,6,0x595d5b);
  }
  // Low riverbank trees leave an uninterrupted view of the bridge.
  for(const d of [-1,1])for(let i=0;i<44;i++){
    const x=-264+i*12;
    if(Math.abs(x-2)<12||Math.abs(x-61)<17)continue;
    const k=24*i+d*7,s=mid+d*(129+9*rnd(k))+bend(x);
    tree(s,x,-.52,6+9*rnd(k+2),k+547);
    shrub(s,x+3,-.4,5.5,1.5+4*rnd(k+99),k+726);
    if(x>-18&&x<92)continue;
    const at=bank(x,d)+d*(11+rnd(k+14)*12);
    if(rnd(k+6)>.4)tree(at,x,waterY+1.29-fr(at).y,3+6*rnd(k+33),k);
    shrub(at,x,waterY+1.38-fr(at).y,3+3*rnd(k+46),1.07+3*rnd(k-7),k+44);
  }
  const weather=R3x.valleyArt?.islandRidge?.uniforms;
  if(weather){
    const glow=new T.ShaderMaterial({
      uniforms:weather,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
      vertexShader:`varying vec2 p;
        void main(){
          p=2.*uv-1.;
          vec4 centre=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
          centre.xy+=p*4.2;
          gl_Position=projectionMatrix*centre;
        }`,
      fragmentShader:`varying vec2 p;uniform float night,sunset,rain;
        void main(){
          float r=length(p);
          float halo=exp(-3.7*r)+1.65*exp(-31.*r);
          gl_FragColor=vec4(1.,.73,.42,(night+.53*sunset)*halo*(.73+.2*rain));
        }`
    });
    batch(new T.PlaneGeometry(),glow,halos,570);
    const prepare=water.onBeforeCompile;
    water.onBeforeCompile=shader=>{
      prepare(shader);
      shader.uniforms.afterDark=weather.night;
      shader.fragmentShader='uniform float afterDark;\n'+shader.fragmentShader.replace('#include <output_fragment>',`
        float broken=smoothstep(.27,.56,sheetA.g*.6+sheetB.g+sin(vUv.x*29.+vUv.y*20.+flowTime)*.18);
        float post=pow(max(0.,cos((vUv.y/.047-13249.)*.17453+sheetB.g*3.+.23*broken)),6.);
        float beam=exp(-.039*abs(vUv.x/.047-657.));
        outgoingLight+=afterDark*beam*(.07+.69*broken)*post*vec3(.44,.21,.065);
        #include <output_fragment>
      `);
    };
  }
  yilanPools(api,pools);
  flush();
}
