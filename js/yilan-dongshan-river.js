'use strict';
// The old bridges establish the three water axes (K84+118, +630, +869).
// The new spans, paths, bends and buildings are visual approximations.
// https://www.railway.gov.tw/tra-tip-web/tip/file/b805e746-9353-412c-8551-234566fc4a83#page=141
// https://www.rb.gov.tw/public/files/artsinfo/1526564959-0.pdf#page=25
// https://tip.railway.gov.tw/tra-tip-web/tip/file/a0933511-0605-4c80-8f1d-00ae7e8728fc#page=7
function dongshanRiver(api){
  const {T,scene,M,box,lamp,tex,ribbon,tree,shrub,batch,facade}=api;
  const {lot,flush}=touristLots(api),pools=[];
  const start=3900,end=5900,ground=-9.5,centre=2.1;
  const maple=4018,river=4530,port=4769,faces=[-1,1];
  const width=s=>5.92+11.58*smooth(4560,4740,s)*(1-smooth(5060,5250,s));
  const paint=(color,map=null)=>new T.MeshLambertMaterial({color,map,side:T.DoubleSide});
  const grit=tex(256,256,(c,w,h)=>{
    c.fillStyle='#f2f0e9';c.fillRect(0,0,w,h);
    for(let i=0;i<5400;i++){
      c.fillStyle=['#463e373b','#68604933','#5364562a','#ffffffb8'][i%4];
      c.fillRect(w*rnd(i),h*rnd(i+91),.86+3.12*rnd(i+7),.58+1.33*rnd(i+62));
    }
  },true);

  // The deck flares with the station loops. Kerbs, cable troughs and safety
  // rail follow the same cross sections even around the station throat.
  function viaduct(){
    const finish=tex(128,512,(c,w,h)=>{
      c.fillStyle='#f6f5f2';c.fillRect(0,0,w,h);
      for(let i=0;i<520;i++){
        c.fillStyle=i%2?'#31454312':'#7b604c15';
        c.fillRect(0,rnd(i)*h,w*rnd(i+5),.64+2.4*rnd(i+12));
      }
      for(let i=0;i<5;i++){
        c.fillStyle='#292d3245';c.fillRect(0,i*h/5,w,1.7);
        c.fillStyle='#ffffffab';c.fillRect(0,i*h/5+1.7,w,1.48);
      }
    },true);
    const slab=paint(0xc5c3bb,finish),belly=paint(0x999991,finish);
    finish.repeat.set(.48,1/20);
    const panel=tex(128,256,(c,w,h)=>{
      for(let j=0;j<10;j++){
        const y=j*h/10;
        c.fillStyle='#667875';c.fillRect(0,y,w,3.2);
        c.fillStyle='#bdc3b5';c.fillRect(0,y,w,1);
      }
      for(const x of [0,55,119]){
        c.fillStyle='#637874';c.fillRect(x,0,8,h);
        c.fillStyle='#cad3c1';c.fillRect(x,0,3,h);
      }
      c.fillStyle='#637774';c.fillRect(0,0,w,11);
    },true);
    panel.repeat.set(1/.87,1/2.4);
    const grille=paint(0xffffff,panel);grille.alphaTest=.4;
    const steel=paint(0x7f958d);
    function strip(a,b,prof,mat,cast=false){
      const i=R3x.yilanTiles.length;
      yilanStrip(api,a,b,5,s=>prof(width(s)),mat,1);
      if(cast)for(const [mesh] of R3x.yilanTiles.slice(i))mesh.castShadow=true;
    }
    strip(start,end,w=>[[centre-w,-.47],[centre-w,-.03],[centre+w,-.03],[centre+w,-.47]],slab,true);
    for(const [a,b] of [[start,4482],[4578,end]]){
      strip(a,b,w=>[[centre-w,-.45],[centre-w+1.64,-.93],[centre-w+2.12,-2.15],
        [centre+w-2.12,-2.15],[centre+w-1.64,-.93],[centre+w,-.45]],belly);
    }
    for(const d of faces){
      const edge=(profile,mat)=>strip(start,end,w=>profile.map(([dx,y])=>[centre+(w-dx)*d,y]),mat);
      edge([[0,-.46],[0,.39],[.21,.39],[.21,.115],[1.01,.115],[1.01,-.03]],slab);
      edge([[.15,.39],[.15,1.26]],grille);
      edge([[.1,1.23],[.1,1.31],[.21,1.31],[.21,1.23]],steel);
      for(let s=start+6;s<end;s+=19.2)box(s,centre+d*(width(s)-.162),.82,.123,.98,.128,0x647c74);
    }
    // V-shaped supports below the two island platforms, then a single
    // shaft below each span. Leave openings for the hall and cross streets.
    function pier(s){
      const w=width(s),b=lot(s,centre),wide=w>8.2,cap=0xaca99e;
      b(0,0,-2.35,2.56,2*w-2.95,.56,0xc1bdb1);
      for(const d of faces){
        b(0,d*(w-2.38),-2.046,1.18,1.11,.38,0x5b605e);
        if(wide){
          const x=d*w*.45;
          b(0,x,-8.99,2.84,4.13,1.44,0x807e73);
          for(const side of faces){
            b.bar([0,x+side*.49,-9.22],[0,x+w*.27*side,-2.69],1.36,cap,'box',2.04);
          }
          b(0,x,-2.96,2.33,w*.67,.92,cap);
        }
      }
      if(!wide){
        b(0,0,-6.25,2.2,3.94,7.12,cap,'round');
        b(0,0,-8.99,2.46,4.31,1.45,0x888479,'round');
        b(0,0,-3.28,2.31,5.67,1.26,0x999789);
        b(0,0,-2.73,2.4,2*w-3.81,.71,cap);
      }
    }
    for(const [a,b,n] of [[3912,3988,3],[4048,4482,16],[4578,4750,6],[4788,4858,3],
      [4962,5056,4],[5096,5884,28]]){
      for(let i=0;i<=n;i++)pier(a+(b-a)*i/n);
    }
  }
  viaduct();

  function wireSupport(b,a,y){
    for(const d of faces){
      const x=2.1*d;
      b(a,x,(y+RT+6.3)/2,.11,.11,y-RT-6.3,0x546260);
      for(let j=0;j<4;j++)b(a,x,RT+6.39+j*.071,.196,.196,.046,0x50605c,'round');
      b.bar([a,x+d*.79,RT+6.28],[a,x,RT+5.47],.06,0x646c69);
    }
  }

  // Curved ribs over Fengshu Creek. The lightweight arcs overlap in
  // elevation like the open end of the trellis at Dongshan.
  function mapleArch(){
    const b=lot(maple,centre),pale=0xd9dfdc,grey=0x929e9f,iron=0x526464;
    for(const d of faces){
      const x=d*6.22;
      b(0,x,-.39,60.64,.86,1.44,iron);
      for(let j=-1;j<=1;j++){
        const r=30-6*Math.abs(j),w=x+j*.26;
        const node=i=>[6*j+r*(i-12)/12,w,-.31+(11.7-Math.abs(j)*1.26)*(1-((i-12)/12)**2)];
        for(let i=0;i<24;i++){
          b.bar(node(i),node(i+1),j?.26:.47,j?grey:pale);
          if(!j&&i>0&&i%2===0){
            const [a,,y]=node(i);
            b.bar([a,x,-.22],[a,x,y],.114,iron);
            b(a,x,.41,.28,.32,.8,grey);
            if(d===1&&Math.abs(a)<=15)b(a,0,y-.19,.28,12.61,.31,pale);
          }
        }
      }
    }
    wireSupport(b,0,11.24);
  }
  mapleArch();

  // The mint-green Guishan profile has distinct projecting end nodes.
  // Transverse and diagonal top bracing is visible through the cab window.
  function truss(){
    const b=lot(river,centre),mint=0x87c9aa,light=0xb1dec4,dark=0x4f957d;
    const top=[[-42,8.02],[-30,8.48],[-18,10.81],[-6,12.69],[6,13.22],[18,10.91],[30,8.71],[42,8.02]];
    const span=6.52;
    for(const d of faces){
      const x=d*span;
      b(0,x,-.62,96.81,.94,1.61,mint);
      for(const y of [-1.41,.186])b(0,x,y,97,1.08,.126,y>0?light:dark);
      for(const a of faces){
        b(a*47.93,x,-1.88,1.18,1.21,.79,dark);
        b(a*47.93,x,-2.42,2.63,1.67,.54,0xb4afa3);
        b(a*47.93,0,-2.48,2.66,13.87,.57,0xb4afa3);
      }
      for(const [i,[s,y]] of top.entries()){
        if(i){
          const [a,h]=top[i-1];
          b.bar([a,x,h],[s,x,y],.86,mint,'box',.81);
          b.bar([a,x,h+.39],[s,x,y+.39],1.02,light,'box',.11);
          b.bar([a,x,h-.38],[s,x,y-.38],1.02,dark,'box',.11);
          b.bar([a,x,h-.04],[s,-x,y-.04],.244,mint);
        }
        if(d===1){
          b(s,0,y-.08,.49,2*span,.6,mint);
          b(s,0,y-.38,.63,2*span,.087,dark);
          if(i===2||i===5)wireSupport(b,s,y-.37);
        }
        b(s,x,y,1.19,1.08,1.1,mint);
        for(const k of faces){
          const a=s+6*k,outer=Math.abs(a)===48;
          const t=outer?1.16:1;
          b.bar([a,x,-.56],[a-6*t*k,x,(y+.56)*t-.56],outer?.89:.58,mint,'box',outer?.89:.68);
          b.bar([a,x-d*.294,-.53],[s,x-d*.294,y],.066,light,'box',.72);
          if(k>0||outer){
            b(a,x,.008,1.69,1.03,1.54,dark);
            b(a,x,.12,1.36,1.07,1.23,mint);
            for(const j of faces)for(const row of [0,.37])b(a+.41*j,x-d*.544,row,.115,.047,.115,0x447f6e);
          }
        }
      }
    }
    for(let i=0;i<=16;i++){
      const a=i*6-48;
      b(a,0,-.91,.63,12.94,1.02,dark);
      b(a,0,-1.42,.81,13.1,.1,mint);
      if(i)b.bar([a-6,-span,-1.18],[a,span,-1.18],.28,dark);
    }
    for(const x of [-3.59,7.79]){
      const plate=lot(4486,x);
      plate(0,0,.94,2.94,.12,.72,0x284443);
      plate.board(0,-.07,.94,2.84,.66,'冬山河橋','#225448');
    }
  }
  truss();

  // https://travel.yilan.gov.tw/zh-tw/attraction/259/
  // https://travel.dongshan.gov.tw/tourist_spot_view.asp?id=36
  // The river sheet is level even when a track grade changes. Sample the
  // same undulating shoreline for the riprap, cycle trails and grove edges.
  const channels=[
    {s:maple,lo:start,hi:4104,depth:3.1,
      axis:x=>maple+32*Math.tanh(x/115)+6*Math.sin(x*.043),
      half:x=>15+1.4*Math.sin(x*.064)+2.4*Math.sin(x*.012)},
    {s:river,lo:4390,hi:4650,depth:3.62,
      axis:x=>river+31*Math.tanh(x/128)+5*Math.sin(x*.019),
      half:x=>29+4*Math.sin(x*.018)+6*smooth(18,113,Math.abs(x))},
    {s:port,lo:4650,hi:4820,depth:3.52,
      axis:x=>port-38*(1-Math.cos(x*.028))*.55+4.5*Math.sin(x*.037),
      half:x=>10+1.81*Math.sin(x*.057)+7*smooth(28,101,Math.abs(x))}
  ];
  const lawn=paint(0x91a955,grit),rice=plainRice(M);
  const bank=new T.MeshLambertMaterial({map:grit,vertexColors:true,side:T.DoubleSide});
  const water=yilanRiverMaterial(T,tex);
  water.side=T.DoubleSide;
  // Blend ripples into the sky near grazing angles. The darker strips
  // under both bridges are still visible with shadows switched off.
  if(R3x.valleyArt?.islandRidge?.uniforms){
    const build=water.onBeforeCompile;
    water.onBeforeCompile=shader=>{
      build(shader);
      shader.fragmentShader=shader.fragmentShader.replace('#include <output_fragment>',`
        float fresnel=pow(max(0.,1.-abs(dot(normalize(vViewPosition),normal))),2.);
        float gleam=smoothstep(.2,.51,sheetB.g+sheetA.r);
        vec3 sky=vec3(.42,.74,.89)*mix(vec3(1.),vec3(1.47,.73,.48),skyWarm);
        float shade=.52+.48*smoothstep(4.5,8.,abs(vUv.x/.045-737.1));
        outgoingLight=shade*(outgoingLight*vec3(.98,1.2,1.37)
          +(.09+fresnel*.52+gleam*.25)*sky*dot(outgoingLight,vec3(.51,1.5,.42)));
        #include <output_fragment>`);
    };
  }

  // Match suaoGround's unblended lateral offsets at both seams.
  const xs=[-735,-600,-460,-334,-265,-220,-166,-120];
  for(let i=-24;i<=24;i++)xs.push(i*4.5);
  xs.push(120,166,220,265,334,460,600,735);
  function channel({s,lo,hi,axis,depth,half}){
    const level=fr(s).y+ground-depth,pos=[],uv=[],colors=[],indices=[],tint=new T.Color();
    for(const x of xs){
      const z=axis(x),w=half(x),near=s!==river;
      const rows=[[lo,0,0x8da653]];
      const side=d=>{
        const r=z+w*d,offset=near?10:14;
        const points=[
          [offset+7,0,0x76934d],[offset+3.7,.1,0x93b653],[offset+3.3,.13,0xd8d3a6],
          [offset+3,.13,0xa46b51],[offset,.13,0xb17c58],[offset-.3,.1,0xc9c79b],
          [offset-1,-.01,0x9ea755],[offset-3,-.32,0x7b9a4b],
          [4.1,1.4-depth,0x587436],[2.1,.89-depth,0x96936c],[.26,.08-depth,0xa6a681],
          [-1,-.45-depth,0x556957],[-3,-1.37-depth,0x345145]
        ];
        for(const [dx,h,c] of d<0?points:points.reverse())rows.push([r+dx*d,h,c]);
      };
      side(-1);side(1);rows.push([hi,0,0x93ab53]);
      const shade=1-.53*(1-smooth(width(s)-1,width(s)+3,Math.abs(x-centre)));
      for(const [j,[at,h,c]] of rows.entries()){
        const f=fr(at),i=pos.length/3,n=rows.length;
        const y=h<-.4?level+depth:f.y+ground;
        pos.push(f.x+f.rx*x,y+h,f.z+f.rz*x);
        uv.push(x*.144,at*.144);
        tint.setHex(c).multiplyScalar(shade*(.87+.24*rnd(i+789)));
        colors.push(tint.r,tint.g,tint.b);
        if(j&&i>=n)indices.push(i-n-1,i-1,i-n,i-n,i-1,i);
      }
    }
    const geo=new T.BufferGeometry();
    for(const [name,data,stride] of [['position',pos,3],['color',colors,3],['uv',uv,2]])geo.setAttribute(name,new T.Float32BufferAttribute(data,stride));
    geo.setIndex(indices);geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,bank);
    mesh.receiveShadow=true;scene.add(mesh);R3x.yilanTiles.push([mesh,lo,hi]);
    yilanStrip(api,lo,hi,8,(_,y)=>xs.map(x=>[x,level-y,0]),water,.045);
  }
  for(const line of channels)channel(line);
  function plots(a,b,l,r){
    for(const [left,right,mat] of [[-735,l,rice],[l,r,lawn],[r,735,rice]]){
      yilanStrip(api,a,b,10,()=>[left,...xs.filter(x=>x>left&&x<right&&Math.abs(x)>90),right].map(x=>[x,ground,0]),mat);
    }
  }
  plots(4104,4390,-83,173);plots(4820,5240,-80,220);plots(5240,end,-16,56);

  function riverbanks(){
    const stones=[],tufts=[];
    const reed=tex(128,128,(c,w,h)=>{
      c.lineCap='round';
      for(let i=0;i<87;i++){
        const x=19+89*rnd(i+8),t=64+(x-64)*1.3,y=11+76*rnd(i+9);
        c.beginPath();c.moveTo(x,h);c.quadraticCurveTo(x,y-3,t,y);
        c.strokeStyle=['#566e28','#7f9b39','#b2b459','#87983a'][i%4];c.lineWidth=2.41;c.stroke();
        if(i%7)continue;
        c.beginPath();c.moveTo(t,y);c.lineTo(t+7,y-9);c.strokeStyle='#f2e6bf';c.lineWidth=3;c.stroke();
      }
    });
    for(const {s,axis,half,depth} of channels){
      const level=fr(s).y+ground-depth;
      for(const d of faces)for(let j=-91;j<=91;j++){
        const k=s+d*967+j*14,x=j*2.9+2*rnd(k),rim=axis(x)+d*half(x);
        const at=rim+d*(.32+2.11*rnd(k+1)),y=level-fr(at).y;
        if(Math.abs(x)<130){
          const r=.54+1.28*rnd(k+27);
          stones.push({s:at,lat:x,h:y+.55,sx:r*1.62,sy:r*.79,sz:r,c:[0x8b8b78,0x707660,0xaaa994][Math.abs(j)%3],ry:k});
          if(rnd(k+6)>.51){
            const sy=1.57+1.24*rnd(k+11),sx=3.51+3.01*rnd(k+12);
            for(const a of [0,1.5])tufts.push({s:at+d*2.2,lat:x,h:y+.99+sy*.5,sx,sy,ry:a+.63*rnd(k)});
          }
        }
        if(Math.abs(x-centre)<23||j%3||s===port&&d>0||Math.abs(x)>188)continue;
        const p=rim+d*(22+7*rnd(k));
        if(rnd(k+5)<.67)tree(p,x,ground,4+10*rnd(k+12),k);
        shrub(p-3*d,x+2,ground,2+2.6*rnd(k+6),1+2*rnd(k+41),k+9);
        if(j%12===0){
          const path=rim+d*(s===river?17.92:13.92);
          box(path,x,ground+1.81,.109,3.61,.109,0x484f43);
          lamp(path,x,ground+3.61,.53,.27,.53,0xffe3ae);
          pools.push([path,x,9,11,ground+.25]);
        }
      }
    }
    batch(new T.DodecahedronGeometry(.57),new T.MeshLambertMaterial(),stones,370);
    batch(new T.PlaneGeometry(),new T.MeshLambertMaterial({map:reed,alphaTest:.4,side:T.DoubleSide}),tufts,345);
  }
  riverbanks();

  // The former three-span crossing became the "Forest Vein" footbridge.
  // Cast a long shadow from its deck, with leaf-vein cutouts in the rails.
  function forestBridge(){
    const x=15,b=lot(river,x,ground),wood=0x956040,bronze=0x654232,deck=1.55;
    b(0,0,deck-.42,77,6.07,.66,0x908678);
    b(0,0,deck-.09,77,6.29,.21,wood);
    for(const a of [-36,-12,12,36]){
      b(a,0,-2.13,1.91,5.78,6.01,0x938775,'round');
      b(a,0,.54,2.17,6,.51,0x6a6758);
      b(a,0,-3.47,2.32,6.18,1.13,0x5b6354,'round');
    }
    const leaves=tex(128,512,(c,w,h)=>{
      c.strokeStyle='#694334';c.lineWidth=7;c.fillStyle='#402d22';
      for(const u of [0,256]){
        c.fillRect(0,u,w,12);
        for(const d of faces){
          c.beginPath();c.moveTo(w,u+128);c.quadraticCurveTo(10,u+128+d*48,0,u+128+d*124);
          c.lineTo(w,u+128+d*89);c.lineTo(0,u+128+d*22);c.stroke();
          c.beginPath();c.moveTo(0,u+128+d*124);c.lineTo(104,u+128+d*124);c.stroke();
        }
      }
      c.fillRect(0,0,9,h);c.fillRect(w-9,0,9,h);
    },true);
    const fence=paint(0xffffff,leaves);
    fence.alphaTest=.4;
    for(const d of faces){
      const t=x+3*d;
      ribbon(river-38.5,river+38.5,5,[[t,ground+deck],[t,ground+deck+1.21]],fence,{u:1/1.21,v:1/4.64});
      b(0,d*3,deck+1.23,77,.15,.13,bronze);
      b.bar([38.49*d,0,deck-.18],[64*d,0,-.04],5.91,wood,'box',.35);
      for(const k of faces){
        b.bar([38.49*d,3*k,deck+1.23],[64*d,3*k,1.31],.15,bronze);
        for(let j=0;j<=10;j++)b((38.5+j*2.55)*d,3*k,deck+.6-j*.147,.1,.11,1.29,bronze);
      }
    }
  }
  forestBridge();

  function launch(s,x,y,color){
    const b=lot(s,x,y),white=0xeae7cd;
    b(0,0,.23,2.43,7.8,.55,0x304956);
    b(0,0,.61,2.46,7.56,.28,white);
    for(const d of faces){
      b(d*1.11,0,.78,.23,7.8,.48,color);
      b(0,3.61*d,.62,2.36,.61,.66,white);
      for(const z of [-2.96,0,2.96])b(1.09*d,z,1.59,.065,.065,1.81,white);
      b(d*.62,0,2.49,1.28,6.52,.13,color,'box',0,-d*.18);
    }
    b(0,0,2.64,.14,6.76,.13,white);
    for(let i=-2;i<=2;i++){
      b(0,i*1.19,.96,1.94,.32,.51,0x977657);
      const a=i%2?.47:-.47;
      b(a,i*1.19,1.49,.44,.31,.57,0xe47727);
      b(a,i*1.19,1.91,.27,.28,.31,0xbf8964,'round');
    }
  }
  function park(){
    // Small dock in the oxbow. The other boat is on the main channel.
    const mooring=channels[2].axis(32)+9;
    const y=ground-3.52;
    const b=lot(mooring,32,y);
    b(0,0,.62,4.79,20,.62,0x956347);
    for(let k=-4;k<=4;k++){
      b(-2.28,k*2.38,.83,.26,.26,2.67,0x635137);
      b(-2.28,k*2.38,2.17,.31,.31,.11,0xd1b988);
    }
    b.bar([1.6,0,.74],[11,0,3.53],2.95,0x956347,'box',.34);
    b(13,0,5.1,4.31,5.34,3.04,0xbead84);
    b(13,-2.71,5.45,2.76,.08,1.32,0x304944);
    b(13,0,6.72,5.11,6.15,.34,0x425755);
    b.board(13,-2.79,6.43,3.03,.61,'冬山舊河港','#544633');
    launch(mooring-4.7,29,y,0x327978);
    launch(channels[1].axis(-43)+4,-43,ground-3.62,0xa54233);

    // Forest clearings, the grass-roofed lookout and the looping footpath.
    const hill=lot(4431,55,ground);
    hill(0,0,-1.04,42,39,15,0x809b43,'rock');
    hill(0,0,5.43,11,10,1.12,0x635541);
    for(const side of faces)for(const u of [-3.81,3.81])hill(4.18*side,u,7.09,.26,.26,2.89,0x573f2f);
    hill(0,0,8.61,10.34,9.48,.58,0x554b37);
    hill(0,0,8.87,10.62,9.58,.38,0x819936);
    const trail=paint(0xc6a379,grit);
    const curve=s=>43+12*Math.sin((s-4104)*.04)+8*Math.cos(s*.026);
    yilanStrip(api,4104,4405,3,s=>[[curve(s)-1.57,ground+.072],[curve(s)+1.57,ground+.072]],trail);
    for(const d of faces)for(let i=0;i<260;i++){
      const k=81*i+61*d,s=4108+rnd(k+11)*334,x=d*(12+155*rnd(k+5));
      if(Math.abs(curve(s)-x)<3||x<-81||Math.hypot(s-4431,x-55)<22||x>12&&x<33&&s>4260)continue;
      const h=5.4+9.3*rnd(k+51);
      tree(s,x,ground,h,k);
      shrub(s+1,x,ground,2.2+3*rnd(k),1.6+2.9*rnd(k+7),k+2);
    }
    for(let j=0;j<164;j++){
      const s=4600+122*rnd(j+53),x=(j%2?1:-1)*(24+121*rnd(j+88));
      if(s>channels[2].axis(x)-channels[2].half(x)-22||s<channels[1].axis(x)+channels[1].half(x)+24)continue;
      if(rnd(j+13)>.28)tree(s,x,ground,6.4+10*rnd(j+68),j);
      shrub(s,x+3,ground,2.16+3.18*rnd(j+4),1.92+2*rnd(j+6),j+3);
    }
    // Grass slide in the covered play area north of the station entrance.
    const play=lot(4848,10,ground);
    play(0,0,.07,16.45,13.67,.14,0x78a144);
    // Rounded artificial turf slopes up to the wide white chute.
    const turf=paint(0x83b343,grit);
    yilanStrip(api,4840.5,4855.5,.37,s=>{
      const height=3.05*smooth(4840.5,4846.1,s)*(1-smooth(4847.38,4853.64,s));
      return Array.from({length:29},(_,i)=>{
        const x=(i-14)*.455;
        return [10+x,ground+.145+height*(1-smooth(1.22,6.37,Math.abs(x)))];
      });
    },turf);
    for(let i=0;i<8;i++){
      const s=-7.35+i*.74,h=.48+.375*i;
      play(s,-1.91,h/2,.78,.87,h,0x9a9476);
    }
    const slide=[[-1.72,3.28],[-.25,3.27],[1,2.78],[4.17,.72],[5.33,.43],[7.04,.41]];
    for(let i=1;i<slide.length;i++){
      const [a,p]=slide[i-1],[z,q]=slide[i];
      play.bar([a,0,p],[z,0,q],2.43,0xeee9da,'box',.29);
      for(const d of faces)play.bar([a,d*1.2,p+.21],[z,d*1.2,q+.21],.15,0xffffff,'box',.5);
    }
  }
  park();

  // Zhongzheng Road leads from the station into the old street. The
  // opposite side opens towards parking, nurseries and the rice fields.
  // https://travel.yilan.gov.tw/zh-tw/attraction/660/
  // https://travel.dongshan.gov.tw/tourist_spot_view.asp?id=54
  function village(){
    const homes=new Map(),road=paint(0x676a68,grit),ash=paint(0xa7a793,grit);
    const walls=[0xe6ccb6,0xb4b9a5,0xd4c8ab,0xceb299,0xd7bcaf,0xb3a89d];
    const rainbow=[0x93d4cc,0xf9bcab,0x88b4d4,0xf5d679,0xc1d58c,0xe39075,0xc0a7c6];
    const roofs=[0x426e7a,0xa95e40,0x31696c,0x818e81,0x844836,0x646c69];
    const pick=(palette,k)=>palette[Math.floor(rnd(k)*palette.length)];
    function house(s,x,n,len,depth,k,bright=false){
      const b=lot(s,x,ground),h=n*3.24,accent=pick(roofs,k+33),tint=bright?rainbow[k%rainbow.length]:pick(walls,k);
      if(!homes.has(n))homes.set(n,[]);
      homes.get(n).push({s,lat:x,h:ground+h/2-.11,sx:depth,sy:h+.22,sz:len,c:tint});
      if(n===1){
        for(const d of faces)b(0,d*depth*.252,h+.48,len+.86,depth*.55+.51,.22,accent,'box',-d*.21);
        b(0,0,h+1.18,len+.86,.42,.36,0x80473a);
        return;
      }
      b(0,0,h+.04,len+.2,depth+.38,.33,tint);
      b(-len*.17,1.08,h+.91,len*.47,depth*.46,1.64,0xb2a998);
      b(-len*.17,1.08,h+1.77,len*.51,depth*.51,.25,accent);
      if(Math.abs(x)>108)return;
      b(len*.25,1.1,h+1.04,1.51,1.51,1.98,0xbfc3be,'round');
      for(const dy of [.34,1.44,1.98])b(len*.25,1.1,h+dy,1.58,1.58,.09,0x696e6a,'round');
      const side=-depth/2;
      for(let i=1;i<=n;i++){
        b(0,side-.67,3.24*i-.03,len,1.53,.24,tint);
        b(0,side-1.4,3.24*i+.31,len,.13,.72,tint);
        b(0,side-1.4,3.24*i+.69,len,.16,.08,0x526163);
      }
      b(0,side-1,2.79,len+.04,2.33,.16,accent,'box',.14);
      b(0,side-2.06,2.52,len,.16,.34,accent);
      for(const d of faces)b(d*(len/2-.26),side-1.84,1.3,.33,.33,2.65,tint);
      if(bright){
        for(const d of faces)b(d*(len/2-.19),side-.58,h/2,.34,1.72,h+1.46,tint);
        b(0,side-1.39,h+.93,len,.21,.61,tint);
        b(0,side-.08,1.11,len*.82,.16,2.22,0x636961);
      }
    }
    for(const [a,b,x] of [[4820,5240,53.89],[4820,5239,-33],[5240,end,22]]){
      ribbon(a,b,7,[[x-5.5,ground+.059],[x+5.5,ground+.059]],road,{u:.12,v:.12});
      for(const d of faces){
        ribbon(a,b,7,[[x+d*5.52,ground+.05],[x+d*5.65,ground+.22],[x+d*6.78,ground+.22]],ash);
        ribbon(a,b,7,[[x+d*4.7,ground+.079],[x+d*4.81,ground+.079]],M.white);
      }
      for(let s=a+3;s<b-2;s+=7.5)box(s,x,ground+.082,.13,.029,3.91,0xf5da85);
      for(let s=a+14;s<b;s+=32){
        if(Math.abs(s-4910)<8||Math.abs(s-5076)<11)continue;
        const f=lot(s,x,ground);
        f(0,5.83,3.41,.153,.153,6.65,0x657471,'taper');
        f.bar([0,5.83,6.67],[0,4.34,7.38],.11,0x647373);
        f(0,4.02,7.38,.41,.94,.17,0x444d4c);
        lamp(s,x+Math.sign(x)*4.02,ground+7.26,.81,.12,.36,0xffefc2);
        pools.push([s,x,18,16,ground+.27]);
      }
    }
    for(const [s,l,r] of [[4910,54,239],[5076,-274,280],[5240,-242,206],[5630,-281,220]]){
      box(s,(l+r)*.5,ground+.105,r-l,.061,11.1,0x646966);
      for(let x=l+3;x<r;x+=6.98)box(s,x,ground+.15,3.58,.022,.14,0xf2cc70);
      for(const d of faces)box(s+4.8*d,(l+r)*.5,ground+.15,r-l,.022,.14,0xe9dfc5);
    }
    for(const [x,from,to,step] of [[68,4822,5049,8.6],[95,4826,5220,11.2],[117,4826,5210,10.8],[153,4834,5190,14.35],[186,4887,5222,13.13],[-60,4980,5235,17],[39,5270,5810,18.92]]){
      for(let i=0,s=from+7;s<to-5;s+=step,i++){
        if([4910,5076,5240,5630].some(z=>Math.abs(s-z)<12.6))continue;
        const k=Math.round(s+x)*19+3,bright=x===68;
        if(!bright&&rnd(k+2)<(x>40?.27:.52)){
          tree(s,x,ground,8+7*rnd(k),k);shrub(s-3,x-2,ground,4.2,2.3,k+1);
          continue;
        }
        const floors=(x>43?2:1)+Math.floor(rnd(k+81)*(x>80?3:2));
        house(s,x,floors,step-(x>40?.32:3.6),x>40?11.83:12.6,bright?i:k,bright);
      }
    }
    for(let i=0;i<57;i++){
      const k=i*37+3,s=5260+i*11+21*rnd(k),x=(i%2?1:-1)*(71+182*rnd(k+18));
      if(Math.abs(s-5630)<16)continue;
      if(rnd(k+38)>.49)house(s,x,i%3?2:1,11.3,12,k);
      tree(s+7,x+8,ground,5+13*rnd(k),k);
    }
    for(const [n,items] of homes)batch(new T.BoxGeometry(),facade(n),items,795,true);

    // Parking and a line of young trees behind the platforms.
    ribbon(4822,5064,6,[[-27,ground+.075],[-17,ground+.075]],ash);
    for(let j=0;j<76;j++){
      const s=4826+j*3.07;
      if(s>4860&&s<4960)continue;
      box(s,-23,ground+.101,5.32,.013,.12,0xe9e5dd);
      if(rnd(j+2)<.46)continue;
      const b=lot(s+1.51,-23,ground+.08),paint=pick([0xeae9e1,0xc0bdb5,0x446278,0x823733,0x343b43],j+1);
      b(0,0,.76,1.83,4.26,.77,paint);
      b(0,.15,1.32,1.71,2.86,.53,0x425460);
      b(0,.15,1.61,1.71,2.58,.12,paint);
      for(const d of faces)for(const t of faces)b(.86*d,1.42*t,.34,.21,.66,.61,0x272c2f);
    }
    for(let i=0;i<64;i++){
      const s=4826+i*6.31;
      if(Math.abs(s-5076)<11)continue;
      tree(s,-42,ground,5.61+4.27*rnd(i),i+57);
      shrub(s+1,-42,ground,2.56,1.92,i+191);
      if(s>4964||s<4855)tree(s,38+2*rnd(i),ground,6.2+6*rnd(i+19),i+22);
    }
    // Scattered windbreaks and small farm roofs break up the flat view
    // to the east beyond the back of the station.
    for(let i=0;i<39;i++){
      const s=4828+10*i,k=19*i+75;
      if(Math.abs(s-5076)<21||Math.abs(s-5240)<21)continue;
      const x=-86-25*Math.sin(i*.29)-31*rnd(k);
      if(i%7===3)house(s,x-22,i%3?2:1,11.36,12.42,k);
      if(rnd(k+5)>.17)tree(s,x,ground,7+7*rnd(k+1),k);
      shrub(s+3,x+4,ground,4.2,3.1,k+3);
    }
    // Rounded summer plantings along the front of the play area.
    for(let i=0;i<46;i++){
      const s=4824+3.23*i;
      if(s>4855&&s<4964)continue;
      for(const x of [24,26])shrub(s,x,ground,.88+.27*rnd(i+x),1.27,i+x);
    }
    for(let i=0;i<107;i++){
      const s=5261+i*5.91,d=i%2?1:-1;
      if(s>end-5||Math.abs(s-5630)<12)continue;
      const x=d>0?11:-10-rnd(i+1)*7;
      if(rnd(i+2)>.32)tree(s,x,ground,7.2+8*rnd(i+7),i);
      shrub(s,x+1,ground,3.41,2.91,i+8);
    }
  }
  village();
  yilanPools(api,pools);
  flush();
}
