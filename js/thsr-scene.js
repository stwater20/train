/* Southbound 700T. Build a bounded moving window, including the track itself.
 * Chainage follows the map. Portals and the terrain between landmarks are illustrative. */
'use strict';
function buildHighSpeed({T,M,scene,tex,ribbon,inst,nature}){
  // The Taoyuan platforms are on B2. Approach lengths are illustrative.
  const taoyuan=[44450,45950];
  const tunnels=[[-700,21050],[23800,27500],[29400,32000],taoyuan,[67200,69500],[87900,90700],
    [94100,96800],[101400,102500],[112200,114200],[116400,120500],[125000,126300],
    [130500,132300],[135300,139000],[145500,150600],[157200,158300],[335500,337400]];
  const yunlinRiver=[209300,210700];
  const rivers=[[73400,74200],[103000,103490],[123200,124260],[148200,148800],[171600,172800],
    yunlinRiver,[238300,239200],[269200,270100],[291100,291600],[320200,320720]];
  const inside=s=>tunnels.some(([a,b])=>s>=a&&s<b);
  const stops=STATIONS.map(st=>inside(st.pos)?[platformEntry(st)-4,platformEnd(st)+4]:[st.pos-PL-30,st.pos+61]);
  const isPlatform=s=>stops.some(([a,b])=>s>=a&&s<b);
  const breaks=[...tunnels,...stops,...rivers].flat().sort((x,y)=>x-y);
  const cube=new T.BoxGeometry(1,1,1), canopy=new T.IcosahedronGeometry(1,1);
  const flat=new T.MeshLambertMaterial(), glow=new T.MeshBasicMaterial(), raw=new T.MeshBasicMaterial();
  // Bake the lamp spill and formwork into a single repeating lining. The pitch
  // matches the fixtures below and the UVs follow chainage across chunk edges.
  function surface(base,sideLight){
    return tex(256,512,(x,w,h)=>{
      const g=x.createLinearGradient(0,0,w,0);
      for(const [f,c] of base)g.addColorStop(f,c);
      x.fillStyle=g;x.fillRect(0,0,w,h);
      const bays=sideLight?4:1;
      for(let j=0;j<bays;j++){
        const y=h*j/bays;
        x.fillStyle='#121d2280';x.fillRect(0,y,w,2);
        x.fillStyle='#fff6dd60';x.fillRect(0,y+2,w,1);
        for(const u of [.51,.89])for(const v of [.12,.88]){
          x.fillStyle='#24363385';x.beginPath();x.arc(u*w,y+v*h/bays,2,0,7);x.fill();
          x.fillStyle='#e8d9b955';x.fillRect(u*w-2,y+v*h/bays+2,4,1);
        }
      }
      for(let i=0;i<9200;i++){
        x.fillStyle=i%2?'#11172117':'#ead7b90f';
        x.fillRect(rnd(i)*w,rnd(i+3378)*h,rnd(i+19)*5+1,1.6);
      }
      if(!sideLight){
        // Recessed expansion joints and a rain-darkened parapet toe.
        x.fillStyle='#494f52';x.fillRect(.41*w,0,.59*w,h*.019);
        x.fillStyle='#f4ecd1';x.fillRect(.45*w,.019*h,.54*w,h*.006);
        for(const [u,colour] of [[.46,'#343b3f'],[.49,'#bcb9ab'],[.94,'#e2ddce'],[.96,'#747875']]){
          x.fillStyle=colour;x.fillRect(w*u,0,w*.018,h);
        }
        for(let i=0;i<55;i++){
          x.fillStyle='#342b2915';x.fillRect(w*.95,rnd(i+43)*h,-w*(.025+.17*rnd(i)),1+6*rnd(i+18));
        }
        return;
      }
      for(const y of [0,h]){
        const glow=x.createRadialGradient(.55*w,y,0,.55*w,y,.48*w);
        for(const [f,c] of [[0,'#fff5dc'],[.24,'#fdd8a894'],[.6,'#f7c8933d'],[1,'#c3b08e00']])glow.addColorStop(f,c);
        x.fillStyle=glow;x.fillRect(0,0,w,h);
      }
    },true);
  }
  const concrete=new T.MeshLambertMaterial({color:0x96948e});
  // A single 12.7 m deck texture spans both tracks and the inspection paths.
  const deck=new T.MeshLambertMaterial({map:tex(768,256,(x,w,h)=>{
    x.fillStyle='#797c7b';x.fillRect(0,0,w,h);
    for(const [u,v] of [[.046,.188],[.484,.518],[.787,.927]]){
      const edge=w*u,width=w*(v-u);
      const panel=x.createLinearGradient(edge,0,edge+width,0);
      for(const [f,t] of [[0,'#363b40'],[.11,'#7d7d79'],[.27,'#a19e93'],[.7,'#b2b0a5'],[.9,'#928e82'],[1,'#525458']])panel.addColorStop(f,t);
      x.fillStyle=panel;x.fillRect(edge,0,width,h);
      x.fillStyle='#484b47';
      for(let i=0;i<4;i++)x.fillRect(edge,h*i/4,width,2);
      x.fillRect(edge+width*.28,0,1.6,h);
      x.fillRect(edge+width*.7,0,1.6,h);
    }
    for(let i=0;i<9800;i++){
      x.fillStyle=i%2?'#faf1cf19':'#2a241720';x.fillRect(rnd(i)*w,rnd(i+853)*h,2,2);
    }
  },true)});
  const parapet=new T.MeshLambertMaterial({map:surface([[0,'#747773'],[.42,'#757879'],[.52,'#a5a39e'],[.95,'#cfcbc0'],[1,'#abaa9b']])});
  const wall=new T.MeshBasicMaterial({map:surface([[0,'#101821'],[.23,'#394250'],[.55,'#5c6363'],[.88,'#38393a'],[1,'#10131a']],true)});
  const walkway=new T.MeshBasicMaterial({color:0x494b4a});
  const darkDeck=new T.MeshBasicMaterial({color:0x2a3037});
  // Track forms documented at https://tdiscovery.thsrc.com.tw/exhibition.html.
  // Use a five-metre repeat with fastenings registered to the two steel rails.
  // Baking the small hardware into the slab avoids thousands of sleeper boxes
  // per window and lets mipmaps filter it in motion at 300 km/h.
  const beds=new Map(),bedWidth=2*(1.43+Math.hypot(.25,.34));
  function trackBed(s,stop,tunnel){
    const kind=stop&&Math.abs(s-STATIONS[1].pos)<400?'embedded':
      s<stops[2][1]?'lvt':stop&&s>platformEntry(terminal)-100?'ballast':stop?'rheda':'slab';
    if(!beds.has(kind)){
      const map=tex(384,512,(x,w,h)=>{
        x.scale(w/bedWidth,h/5);
        x.translate(bedWidth/2,0);
        const rect=(c,a,b,u,v)=>{x.fillStyle=c;x.fillRect(a,b,u,v);};
        rect('#665f58',-2,0,4,5);
        rect('#908b7e',-1.41,0,2.82,5);
        if(kind==='ballast'){
          for(let i=0;i<5200;i++)rect(['#565755','#a9a18e','#776f64'][i%3],rnd(i)*3.8-1.9,5*rnd(i+167),.059,.056);
          for(let i=0;i<8;i++)rect('#aea69a',-1.24,i*.625+.19,2.48,.246);
        }
        if(kind==='slab'){
          // Precast frame, recessed centre, shear key and joint at each end.
          rect('#544f49',-1.23,0,2.46,5);
          rect('#b1ab9e',-1.16,.022,2.32,4.956);
          rect('#e2dac2',-1.16,.023,2.32,.025);
          rect('#4e4941',-.374,.52,.748,3.96);
          rect('#77746a',-.32,.63,.64,3.85);
          rect('#cdc5b6',-.385,4.48,.77,.033);
          for(const y of [0,5]){
            for(const [r,c] of [[.265,'#45423d'],[.213,'#c7bca9'],[.175,'#958f83']]){
              x.fillStyle=c;x.beginPath();x.arc(0,y,r,0,Math.PI*2);x.fill();
            }
          }
        }
        for(const d of [-1,1]){
          const rail=d*ROUTE.gauge/2;
          rect('#51443a6b',rail-.161,0,.322,5);
          if(kind==='embedded'){
            rect('#30312f',rail-.13,0,.26,5);
            continue;
          }
          for(let i=0;i<8;i++){
            const y=(i+.5)*.625;
            if(kind==='lvt'||kind==='rheda'){
              rect(kind==='lvt'?'#2b2926':'#6c665d',rail-.43,y-.187,.86,.374);
              rect('#aba59a',rail-.38,y-.147,.76,.294);
              rect('#d5cdbb',rail-.38,y-.15,.76,.025);
            }
            rect('#37332e',rail-.233,y-.115,.466,.23);
            for(const side of [-1,1]){
              const u=rail+side*.146;
              rect('#977764',u-.05,y-.087,.1,.174);
              rect('#524b44',u-.038,y-.045,.076,.09);
              rect('#dfc6a3',u-.029,y-.032,.058,.049);
            }
          }
        }
        for(let i=0;i<9600;i++)rect(i%2?'#f1eee320':'#201a1e30',3.8*rnd(i)-1.9,5*rnd(i+98),.01*(1+i%3),.02);
      },true);
      beds.set(kind,[new T.MeshLambertMaterial({map}),new T.MeshBasicMaterial({map,color:0xa4a0a1}),
        new T.MeshBasicMaterial({map,color:0x81848c})]);
    }
    return beds.get(kind)[tunnel?stop?1:2:0];
  }
  const roof=new T.MeshBasicMaterial({color:0x23262a});
  // The underground platforms have their own lighting. The strips in the
  // ceiling, highlights on the stone and joints align on the same 5 m grid.
  const finishes=new Map();
  function finish(kind){
    if(!finishes.has(kind))finishes.set(kind,new T.MeshBasicMaterial({map:tex(512,384,(x,w,h)=>{
      x.scale(w/512,h/384);
      const rect=(c,a,b,u,v)=>{x.fillStyle=c;x.fillRect(a,b,u,v);};
      const wash=stops=>{
        const g=x.createLinearGradient(0,0,512,0);
        for(const [u,c] of stops)g.addColorStop(u,c);
        rect(g,0,0,512,384);
      };
      const seam=(u,span,count)=>{
        for(let i=0;i<count;i++){
          const y=i*384/count;
          rect('#251e203f',u,y,span,1.3);
          rect('#fff9df3f',u,y+1.3,span,1);
        }
      };
      if(kind==='ceiling'){
        wash([[0,'#575356'],[.07,'#fffce5'],[.32,'#91897f'],[.52,'#d8d0bc'],[.57,'#514c47'],[.9,'#9f9d9c'],[1,'#46474c']]);
        seam(0,270,16);seam(285,227,32);
        for(const n of [26,108,272,402]){
          rect('#373639',n,0,7,384);rect('#e4dfd0',n+7,0,2,384);
        }
        for(const n of [33,344]){
          for(let i=0;i<2;i++)rect('#fffce8',n,4+192*i,n===33?16:9,184);
        }
        rect('#403c39',155,93,65,110);
        for(let i=0;i<18;i++)rect('#8c8984',157,96+6*i,61,2);
      }else if(kind==='wall'||kind==='jade'){
        const jade=kind==='jade';
        wash(jade?[[0,'#345450'],[.24,'#87afa6'],[.245,'#aba89e'],[.77,'#c4c5bd'],[.775,'#5c7d70'],[.95,'#a7c7ab'],[1,'#d9f2cc']]:
          [[0,'#494444'],[.17,'#878583'],[.64,'#bcb8b2'],[.92,'#f9efde'],[1,'#9b978e']]);
        seam(0,512,4);
        for(const n of jade?[126,396]:[14,108,212,319,420]){
          rect('#463b3b80',n,0,2,384);rect('#fffbf478',n+2,0,2,384);
        }
        rect('#434348',0,0,21,384);
        if(jade){
          for(let i=0;i<4;i++){
            const y=48+96*i;
            const g=x.createRadialGradient(512,y,1,512,y,55);
            g.addColorStop(0,'#ffffef');g.addColorStop(1,'#fff2cb00');
            rect(g,452,y-48,60,96);
          }
        }else{
          rect('#b6babf',221,0,15,384);rect('#4d5054',231,0,7,384);
        }
      }else if(kind==='tunnel'){
        wash([[0,'#181b21'],[.2,'#373a3d'],[.49,'#202731'],[.82,'#393a3c'],[1,'#191d21']]);
        seam(0,512,4);
        for(const n of [68,92,418,442]){
          rect('#14151a',n,0,6,384);rect('#565758',n+6,0,2,384);
        }
      }else{
        const taipei=kind==='taipei';
        wash(taipei?[[0,'#514c4b'],[.07,'#9e9688'],[.45,'#827d70'],[.63,'#575759'],[1,'#3b3a3a']]:
          [[0,'#736e6a'],[.07,'#eee7d5'],[.4,'#c9bead'],[.64,'#8f8983'],[1,'#5d5856']]);
        seam(0,512,8);
        for(let n=0;n<512;n+=50)rect('#473e344c',n,0,1.1,384);
        if(taipei)for(let n=46;n<220;n+=74){
          rect('#deb589',n,0,2,384);
          for(let i=0;i<2;i++){
            const y=115+192*i;
            rect('#e2bb8d',n+31,y,12,3);
            for(const d of [-1,1])for(let j=0;j<6;j++)rect('#e2bb8d',n+31+j,y+d*j,3,2);
          }
        }
      }
    },true)}));
    return finishes.get(kind);
  }
  const glassRail=new T.MeshBasicMaterial({color:0x567677,transparent:true,opacity:.32,depthWrite:false});
  const ground=new T.MeshLambertMaterial({color:0x93aa6b});
  const water=new T.MeshPhongMaterial({shininess:27,map:tex(256,256,(x,w,h)=>{
    x.fillStyle='#719ca8';x.fillRect(0,0,w,h);
    for(let i=0;i<1200;i++){
      x.fillStyle=i%3?'#33637430':'#f2fbfb45';
      x.fillRect(w*rnd(i),h*rnd(i+3),1+13*rnd(i+20),1+rnd(i+4));
    }
  },true)});
  // Soft spill at road level and a much smaller bloom on the luminaire.
  // No per-pole point lights or post-processing on the mobile renderer.
  const pool=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const flare=new T.PlaneGeometry(1,1);
  const halo=new T.MeshBasicMaterial({
    map:tex(64,64,(x,w,h)=>{
      const grad=x.createRadialGradient(32,32,0,32,32,32);
      for(const [f,a] of [[0,1],[.11,.74],[.23,.44],[.53,.16],[1,0]])grad.addColorStop(f,'rgba(255,255,255,'+a+')');
      x.fillStyle=grad;x.fillRect(0,0,w,h);
    }),side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false,transparent:true
  });
  const nightLight=new T.MeshBasicMaterial();
  const barriers=new T.MeshLambertMaterial({map:tex(256,256,(x,w,h)=>{
    const tint=x.createLinearGradient(0,0,0,h);
    tint.addColorStop(0,'#9cbdc7');tint.addColorStop(.47,'#7a9ca2');tint.addColorStop(1,'#556f71');
    x.fillStyle=tint;x.fillRect(0,0,w,h);
    for(let i=0;i<32;i++){x.fillStyle='#2c424655';x.fillRect(0,h*i/32,w,h/122);}
    x.fillStyle='#c4cec8';x.fillRect(0,0,w,h*.04);x.fillRect(0,h*.48,w,h*.025);
    x.fillStyle='#354849';x.fillRect(0,h*.04,w,h*.015);x.fillRect(0,h*.51,w,h*.012);
  })});
  const city=new T.MeshLambertMaterial({map:tex(128,256,(x,w,h)=>{
    x.fillStyle='#e4e3df';x.fillRect(0,0,w,h);
    for(let i=0;i<8;i++){
      x.fillStyle='#b7ada3';x.fillRect(0,32*i,128,4);
      for(let j=0;j<4;j++){
        x.fillStyle=['#566c7e','#7590a0','#9ea5a2'][(j*i+i)%3];
        x.fillRect(5+j*32,32*i+6,23,15);
        x.fillStyle='#fff9';x.fillRect(14+j*32,32*i+6,2,15);
      }
      x.fillStyle='#8e918f';x.fillRect(0,32*i+22,128,3);
    }
  })});
  // The existing atmosphere pass controls the high-speed line's city emissive.
  // Keep a shared light colour but use separate window patterns by building type.
  const homes=railFacade(T,tex,5,false),offices=railFacade(T,tex,14,true);
  homes.emissive=offices.emissive=city.emissive;
  const treePlanes=[0,1].map(i=>{
    const plane=new T.PlaneGeometry(1,1),uv=plane.attributes.uv;
    for(let j=0;j<uv.count;j++)uv.setX(j,(i+uv.getX(j))/2);
    return plane;
  });
  const leaves=nature&&new T.MeshLambertMaterial({map:nature.trees,alphaTest:.42,side:T.DoubleSide});
  const crops=nature&&new T.MeshLambertMaterial({map:nature.rice});
  const hills=nature&&new T.MeshLambertMaterial({map:nature.forest});
  const shoal=new T.MeshLambertMaterial({map:tex(256,128,(x,w,h)=>{
    x.fillStyle='#c9c3a7';x.fillRect(0,0,w,h);
    for(let i=0;i<3100;i++){
      x.fillStyle=i%3?'#696d724c':'#f0e6da6d';
      x.fillRect(rnd(i)*w,rnd(i+445)*h,2+6*rnd(33+i),1+i%3);
    }
  },true)});
  // Irregular slopes behind the fields. The radial variation is continuous at
  // the seam and identical for vertices shared by neighbouring triangles.
  const slope=new T.IcosahedronGeometry(1,2),points=slope.attributes.position;
  for(let i=0;i<points.count;i++){
    const x=points.getX(i),y=points.getY(i),z=points.getZ(i);
    const cut=.14*Math.sin(8*x+3*z)+.075*Math.sin(13*z-6*x)+.037*Math.sin(19*x+7*z);
    points.setY(i,y*(1+cut));
  }
  slope.computeVertexNormals();
  // Three illustrated approaches. Build these landmarks with the same 600 m
  // window as the track, with no extra loads or per-frame work on other lines.
  const reservoirs=[[33850,-1],[39350,1],[42700,-1]];
  const tank=new T.CylinderGeometry(.5,.5,1,20);
  const signPlane=new T.PlaneGeometry(1,1),stationSigns=new Map();
  const southbound=new T.MeshBasicMaterial({map:tex(512,144,(x,w,h)=>{
    x.fillStyle='#1c2228';x.fillRect(0,0,w,h);
    x.fillStyle='#fefcf5';x.textBaseline='middle';x.textAlign='center';
    x.font='bold 54px "Noto Sans TC","PingFang TC",sans-serif';
    x.fillText('南下',109,49);x.fillText('往 左營',356,49);
    x.font='bold 28px sans-serif';
    x.fillText('Southbound',109,103);x.fillText('To Zuoying',356,103);
    x.fillStyle='#7c8083';x.fillRect(216,18,2,105);
    x.fillStyle='#42da88';x.fillRect(15,h-10,190,10);
  })});
  function stationSign(st){
    if(!stationSigns.has(st)){
      const map=tex(384,128,(x,w,h)=>{
        x.fillStyle='#152c3c';x.fillRect(0,0,w,h);
        x.fillStyle='#ff7b29';x.fillRect(0,h-12,w,12);
        x.fillStyle='#fff5dc';x.textAlign='center';x.textBaseline='middle';
        x.font='bold 64px "Noto Sans TC","PingFang TC",sans-serif';
        x.fillText([...st.name].join(' '),w/2,41,w-34);
        x.font='bold 30px sans-serif';x.fillText(st.en,w/2,93,w-26);
      });
      stationSigns.set(st,new T.MeshBasicMaterial({map}));
    }
    return stationSigns.get(st);
  }
  const terminal=STATIONS.at(-1);
  const vault=Array.from({length:13},(_,i)=>{
    const t=i/6-1;
    return [LOOP_LAT/2+t*10.7,7.6+5.3*(1-t*t)];
  });
  const glazing=new T.MeshPhongMaterial({
    color:0x86bdce,emissive:0x061821,shininess:56,transparent:true,opacity:.63,depthWrite:false,
    side:T.DoubleSide
  });
  const length=600, chunks=new Map();
  function create(k){
    const a=Math.max(k*length,PMIN+5),b=Math.min((k+1)*length,PMAX-5);
    if(a>=b)return;
    const fields=[],trees=[[],[]],ponds=[],apartments=[],towers=[];
    const pools=[],flares=[],windows=[],banks=[],screens=[],glass=[];
    const start=scene.children.length, boxes=[],lamps=[],housing=[],groves=[],lining=[];
    const put=(list,s,lat,h,sx,sy,sz,c,az=0)=>list.push({s,lat,h,sx,sy,sz,c,az});
    const box=(...p)=>put(boxes,...p),lit=(...p)=>put(lamps,...p),tile=(...p)=>put(lining,...p);
    const skin=(from,to,profile,material,step=5,uv={})=>ribbon(from,to,step,profile,material,{...uv,managed:true});
    const cuts=[a,...breaks.filter(s=>s>a&&s<b),b];
    const plant=(s,lat,height,seed)=>{
      for(const ry of [.5,-.97])trees[seed&1].push({s,lat,h:-15+height*.48,sx:height*.92,sy:height,ry:ry+rnd(seed)*.33});
    };
    // Raised irrigation banks, an ochre pump house and striped water tower.
    function reservoir(s,d,q){
      const x=d*98;
      put(ponds,s,x,-15.12,166,1.06,25.12,0x74dfdf);
      for(const edge of [16,180]){
        box(s,d*edge,-14.55,3.7,1.54,25.1,0x929952);
        box(s,d*edge,-13.78,2.65,.19,25.1,0xd3c79d);
      }
      if(Math.abs(q)===175){
        box(s,x,-14.48,164,1.5,7,0x839247);
        box(s,x,-13.74,164,.28,3,0xd1bf96);
      }
      if(nature){
        plant(s,d*181,11+6*rnd(s),s);
        if(q>=-75&&q%50===0)plant(s,d*17,10+4*rnd(s+35),s+55);
        if(Math.abs(q)===175)for(let i=0;i<8;i++)plant(s+Math.sign(q)*3,d*(38+16*i),9+rnd(i)*9,i);
      }
      if(q!==-125)return;
      box(s,d*30,-14,29,2,35,0x819649);
      box(s,d*28,-9.65,13,6.7,19,0xffe1a6);
      for(const side of [-1,1]){
        box(s,d*28+side*3.55,-4.93,8.1,.47,21.7,0xcb4b28,-side*.34);
        for(const z of [-6,-2,2,6])box(s+z,d*28+side*6.53,-9.17,.1,2.5,2.6,0x366276);
      }
      box(s-9.56,d*28,-10.12,5.8,5.7,.17,0x2e645e);
      for(let i=0;i<12;i++)box(s-9.68,d*28,-12.68+i*.45,5.8,.08,.1,0x17393e);
      box(s-10.4,d*28,-7.1,7.2,.24,2.4,0x36515a);
      box(s-10.1,d*28,-7.3,2.4,.15,.27,0xf7e5b5);
      put(windows,s-10.31,d*28,-7.37,2.3,.13,.26,0xffc154);
      box(s-13.5,d*28,-12.96,7,.24,8.2,0x9f9c8d);
      for(const side of [-1,1]){
        box(s,d*28+side*6.59,-12.29,.26,1.47,19.3,0x7e8482);
        for(let i=0;i<12;i++)box(s-9.8+i*1.8,d*28+side*3.55,-4.7,8.2,.12,.097,0xab4224,-side*.34);
        box(s,d*28+side*6.5,-10.55,.74,.16,18.8,0x39555b);
        for(const z of [-6,-2,2,6])box(s+z,d*28+side*6.59,-9.17,.15,2.65,.093,0xefe2bf);
      }
      if(nature)for(const z of [-13,-6,1,8,15])plant(s+z,d*42,9+rnd(z+23)*7,z+23);
      box(s+9,d*53,-13.36,28,.47,2.5,0xa9936d);
      for(let i=0;i<7;i++)for(const side of [-1,1])box(s+9+side,d*(42+4*i),-14,.26,2.35,.26,0x71613c);
      for(const side of [-1,1])box(s+9+side,d*54,-12.8,25,.12,.12,0x6b533e);
      const tanks=[];
      for(const [y,w,h,color] of [[-1.1,3.3,24,0xe5dbb9],[9,7,.85,0x445e65],[11.8,8.8,5,0xefead7],
        [10.8,8.9,.76,0xda612c],[13,8.9,.46,0x3098a1],[14.4,9.2,.5,0x395565],[15,4.6,.75,0xd7d5c1]]){
        put(tanks,s+11,d*36,y,w,h,w,color);
      }
      inst(tank,flat,tanks,{managed:true});
      box(s+11,d*36,16.8,.16,3.5,.16,0x555f69);
      put(windows,s+11,d*36,18.7,.45,.45,.45,0xff4825);
    }
    // A parallel road bridge across the river at the Yunlin approach. Split
    // each rib at regular distances so that its two halves share a crown.
    function riverBridge(){
      const [from,to]=yunlinRiver;
      if(b<=from||a>to)return;
      const span=(to-from)/8, dx=span/16;
      const y=t=>-2.75+124*t*(1-t);
      for(let p=from;p<=to;p+=span){
        if(p>=a&&p<b){
          box(p,51,-10.4,6,12,4.3,0xa2a59a);
          box(p,51,-5.6,14.8,2.4,5.7,0xbeb8a7);
          box(p,51,-14.83,10,2.2,8.3,0x737e77);
        }
        if(p===to)break;
        for(let i=0;i<16;i++){
          const s=p+(i+.5)*dx;
          if(s<a||s>=b)continue;
          const lo=y(i/16),hi=y((i+1)/16),rise=hi-lo;
          box(s,51,-4.2,13,1.4,dx+.32,0x62777a);
          box(s,51,-3.49,12,.08,dx+.32,0x39474c);
          for(const d of [-1,1]){
            const x=51+d*5.85;
            box(s,x,-3.32,.8,1.6,dx+.32,0xc04c26);
            box(s,x,-2.36,.55,.18,dx+.32,0xffdda0);
            boxes.push({s,lat:x,h:(lo+hi)/2,sx:Math.hypot(dx,rise)+.53,sy:1.36,sz:1,
              az:Math.atan2(rise,dx),ry:Math.PI/2,c:0xe8582a});
            if(i>0)box(s-dx/2,x,(lo-2.8)/2,.16,lo+2.8,.16,0x852f23);
            put(windows,s-dx/2,x+d*.53,lo,.14,.28,.64,0xff9c41);
          }
          if(i>=3&&i<=13&&i%2===0){
            box(s-dx/2,51,lo,12.2,.5,.64,0xd65024);
            put(windows,s-dx/2,51,lo-.3,5.6,.14,.4,0xffdc93);
          }
        }
      }
    }
    function platforms(st){
      const entry=platformEntry(st),end=platformEnd(st);
      if(a>end||b<=entry)return;
      const signs=[],under=inside(st.pos);
      for(const d of [-1,1]){
        const x=offset=>(d===1?LOOP_LAT:0)+d*offset;
        if(under){
          const from=Math.max(entry,a),to=Math.min(end,b);
          const taipei=st===STATIONS[1];
          if(to>from){
            skin(from,to,[[x(2.45),PT+.025],[x(8.85),PT+.025]],finish(taipei?'taipei':'floor'),5,{u:1/6.4,v:1/5});
            skin(from,to,[[x(8.82),PT],[x(8.82),PT+3.23]],finish(st===STATIONS[3]?'jade':'wall'),5,{u:1/3.23,v:1/5});
            skin(from,to,[[x(2.22),PT+3.24],[x(8.9),PT+3.24]],finish('ceiling'),5,{u:1/6.68,v:1/5});
            skin(from,to,[[x(2.22),PT+3.21],[x(2.22),PT+3.64],[x(8.9),PT+3.64]],roof);
            skin(from,to,[[x(1.751),.18],[x(1.735),PT-.16],[x(1.735),PT-.1]],walkway);
          }
          const sign=st.pos+10;
          if(d<0&&sign>=a&&sign<b){
            tile(sign,x(3.93),PT+2.58,2.89,.86,.152,0x14171a);
            for(const n of [-1,1])tile(sign,x(3.93)+n,PT+3.12,.053,.31,.075,0x424245);
            inst(signPlane,southbound,[{s:sign-.098,lat:x(3.93),h:PT+2.58,sx:2.8,sy:.79}],{managed:true});
          }
          // Taipei's low, dark-framed glass barriers stop well short of the
          // door zones at the car ends (27 m, ten 25 m cars, 27 m).
          if(taipei)for(let car=0;car<12;car++){
            const tip=car===0||car===11;
            const center=st.pos-(car===0?16:car===11?288:14.5+car*25);
            const panels=tip?4:8;
            for(let i=0;i<panels;i++){
              const s=center+(i-panels/2+.5)*2.2;
              if(s<a||s>=b)continue;
              put(glass,s,x(2.03),PT+.59,.034,1.04,2.2,0xffffff);
              for(const h of [.09,1.12])tile(s,x(2.03),PT+h,.082,.115,2.21,0x302e2d);
              tile(s-1.1,x(2.03),PT+.58,.07,1.13,.072,0x353636);
              if(i===panels-1)tile(s+1.1,x(2.03),PT+.58,.07,1.13,.072,0x353636);
            }
          }
          // A service gate at each platform end. Terminate the wall and
          // suspended ceiling here too, so the approach has no exposed gap.
          for(const s of [entry+.22,end-.22]){
            if(s<a||s>=b)continue;
            const dir=s>st.pos?-1:1;
            tile(s,x(5.54),PT+3.43,6.69,.43,.29,0x514d49);
            for(const h of [.15,.57,1.07])tile(s,x(5.48),PT+h,6.72,.065,.073,0x585757);
            for(let i=0;i<9;i++)tile(s,x(2.14+i*.835),PT+.56,.068,1.12,.08,0x5a5956);
            tile(s,x(7.34),PT+1.59,2.55,3.19,.24,0x615e57);
            tile(s+dir*.13,x(7.34),PT+1.13,1.25,2.24,.08,0x3d4547);
            tile(s+dir*.18,x(7.34),PT+1.13,1.12,2.15,.06,0x8c8983);
            tile(s+dir*.23,x(6.95),PT+.98,.06,.26,.08,0xc7bfae);
            lit(s+dir*.21,x(7.34),PT+2.68,.95,.09,.06,0xfff4d9);
          }
        }
        for(let s=entry+5;s<end;s+=10){
          if(s<a||s>=b)continue;
          if(!under){
            box(s,x(5.45),-.38,7.24,.83,10.06,0x8e9493);
            box(s,x(8.75),PT+.68,.17,1.36,.17,0x42606c);
            for(const h of [.52,1.24])box(s,x(8.75),PT+h,.11,.09,10.06,0x627785);
            if((s-entry-5)%30===0){
              box(s,x(6),-8.18,2.1,15.65,2.8,0xa3a79e);
              box(s,x(5.55),-1.36,6.8,1.6,3.06,0xb1b4aa);
            }
          }
          if(under){
            tile(s,x(7.67),PT+1.62,.82,3.25,.87,0xb4b1ac);
            tile(s,x(7.24),PT+1.62,.054,3.25,.86,0xd3cec2);
            tile(s,x(7.67),PT+.136,.96,.27,.95,0x3b3939);
            tile(s,x(7.67),PT+3.09,.95,.32,.96,0xc5bfb3);
            tile(s,x(7.67),PT+1.51,.94,.053,.93,0x7a7772);
            // Structural piers separate the two tracks in Nangang. Keep
            // the full train envelope free on both sides of the island.
            if(d<0&&st===STATIONS[0]){
              tile(s,LOOP_LAT/2,3.55,.34,7.12,1.07,0x54524d);
              tile(s,LOOP_LAT/2-.18,3.61,.036,7.08,1.03,0x645e56);
              tile(s,LOOP_LAT/2,.38,.47,.76,1.23,0x464541);
              tile(s,LOOP_LAT/2,6.97,.85,.64,1.42,0x514c48);
              tile(s-.55,LOOP_LAT/2,3.39,.19,.32,.05,0xb8b2a4);
              tile(s,LOOP_LAT/2+.19,2.44,.048,.078,1.08,0x333335);
              tile(s-.535,LOOP_LAT/2,2.44,.37,.078,.06,0x383733);
            }
          }
          if(s<entry+25||s>st.pos-15)continue;
          if(d===1)box(s,x(5.55),PT+1.7,.22,3.46,.22,0x77848a);
          if(!under){
            box(s,x(2.42),PT+3.41,.2,.39,10.05,0x33495d);
            lit(s,x(2.3),PT+3.39,.07,.108,9.85,0xffa244);
            lit(s,x(3.61),PT+3.19,.3,.09,9.63,0xfff2ca);
          }
          if((s-entry-5)%30===0){
            box(s,x(6.17),PT+.46,.62,.13,3.65,0x598f99);
            box(s,x(6.47),PT+.84,.12,.68,3.65,0x40818d);
            for(const z of [-1.35,1.35])box(s+z,x(6.17),PT+.22,.46,.44,.17,0x495963);
          }
        }
        for(let s=st.pos-282;s<=st.pos-12;s+=54){
          if(s<a||s>=b)continue;
          box(s,x(4.08),PT+2.63,2.86,1,.19,0x203746);
          for(const n of [-1,1])box(s,x(4.08)+n,PT+3.17,.06,.44,.09,0x334953);
          // Leave depth clearance even at the far end of the 348 km world,
          // where float32 instance positions are several centimetres apart.
          signs.push({s:s-.19,lat:x(4.08),h:PT+2.63,sx:2.77,sy:.92});
          // Face the second set sideways for the passenger window.
          box(s,x(6.45),PT+1.98,.19,1.23,3.46,0x3d555c);
          for(const z of [-1.32,1.32])box(s+z,x(6.45),PT+.69,.11,1.38,.11,0x445060);
          signs.push({s,lat:x(6.26),h:PT+1.98,sx:3.34,sy:1.11,ry:-d*Math.PI/2});
        }
      }
      if(signs.length)inst(signPlane,stationSign(st),signs,{managed:true}).userData.thsrStop=st.en;
    }
    // The roof sits above the existing platforms and catenary. Every second
    // rib has a warm linear light, visible against the cool glazed panels.
    function concourse(){
      const u=platformEntry(terminal)+6,v=platformEnd(terminal)-3;
      if(b<=u||a>v)return;
      skin(Math.max(a,u),Math.min(b,v),vault,glazing,6,{receive:false});
      for(let i=0;i<=28;i++){
        const s=u+12*i;
        if(s<a||s>=b)continue;
        for(let j=1;j<vault.length;j++){
          const [x,h]=vault[j-1],[x2,h2]=vault[j];
          const width=Math.hypot(x2-x,h2-h)+.07,angle=Math.atan2(h2-h,x2-x);
          const cx=(x+x2)*.5,cy=(h+h2)*.5;
          box(s,cx,cy-.06,width,.48,.47,0xe2e7dc,angle);
          if(!(i%2))lit(s,cx,cy-.33,width,.07,.48,0xffe6ae,angle);
          if(i<28&&j%2===0)box(s+6,x,h-.06,.14,.17,12.15,0x4c7481);
        }
        for(const d of [-1,1]){
          const x=LOOP_LAT/2+d*10.7;
          box(s,x,4.44,.47,6.28,.5,0xabc1c2);
          box(s,x,3.9,.52,.63,.54,0xe87528);
          box(s,x-d*.73,7.47,.29,3.95,.35,0xc2d1ca,d*.4);
          if(i===28)continue;
          box(s+6,x,7.43,.77,.77,12.12,0x20485c);
          lit(s+6,x-d*.41,7.45,.08,.28,12.03,0xffb750);
          box(s+6,x,5.99,.25,.23,12.12,0x648088);
        }
      }
    }
    riverBridge();
    concourse();
    STATIONS.forEach(platforms);
    function lampPost(s,x,side,seed){
      const lamp=x-side*1.9;
      box(s,x,-10.28,.18,9.3,.18,0x78807c);
      box(s,x-side*.95,-5.65,2.05,.16,.15,0x647378);
      box(s,lamp,-5.75,.95,.26,.46,0x424f51);
      const color=rnd(seed)>.76?0xc3e4ff:0xffcb7d;
      put(windows,s,lamp,-5.91,.88,.13,.44,color);
      put(pools,s,lamp,-14.265,12,17,1,color);
      flares.push({s,lat:lamp,h:-5.91,sx:4.5,sy:4.5,ry:side*.72,c:color});
    }
    for(const x of [0,LOOP_LAT]){
      for(const d of [-1,1]){
        const rail=x+d*ROUTE.gauge/2;
        skin(a,b,[[rail-.05,.34],[rail-.05,RT],[rail+.05,RT],[rail+.05,.34]],M.rust);
        skin(a,b,[[rail-.049,RT+.003],[rail+.049,RT+.003]],M.steel);
      }
      skin(a,b,[[x-.017,RT+5.45],[x+.017,RT+5.45]],M.dark);
      skin(a,b,[[x-.014,RT+6.25],[x+.014,RT+6.25]],M.dark);
      for(let s=Math.ceil(a/10)*10;s<b;s+=10){
        if(s%50===0&&!isPlatform(s)&&!inside(s))continue;
        box(s,x,RT+5.85,.022,.81,.022,0x424749);
      }
    }
    for(let j=1;j<cuts.length;j++){
      const s0=cuts[j-1],s1=cuts[j],s=(s0+s1)/2,stop=isPlatform(s);
      const tunnel=inside(s),dark=tunnel&&!stop;
      skin(s0,s1,[[-4.1,-.04],[8.6,-.04]],tunnel?dark?darkDeck:concrete:deck,5,{u:1/12.7,v:1/5});
      for(const x of [0,LOOP_LAT]){
        skin(s0,s1,[[x-1.68,0],[x-1.43,.34],[x+1.43,.34],[x+1.68,0]],trackBed(s,stop,tunnel),5,{u:1/bedWidth,v:1/5});
      }
      if(tunnel){
        const l=stop?-11:-3.72,r=stop?15.4:7.92;
        for(const x of [l,r])skin(s0,s1,[[x,-.2],[x,7.67]],wall,4,{u:1/7.9,v:1/20});
        skin(s0,s1,[[l,7.61],[r,7.61]],finish('tunnel'),5,{u:1/(r-l),v:1/5});
        if(!stop){
          for(const x of [l+.28,r-.28]){
            skin(s0,s1,[[x-.26,-.2],[x-.26,.64],[x+.26,.64],[x+.26,-.2]],walkway);
            for(const y of [1.3,1.56,3.59])skin(s0,s1,[[x,y],[x,y+.075]],darkDeck);
          }
        }else{
          for(const edge of [s0,s1])if(stops.some(row=>row.includes(edge)))for(const d of [-1,1]){
            const x=2.1+d*5.84;
            tile(edge,x+d*3.74,3.76,7.54,7.9,.28,0x454344);
            tile(edge,x+d*.26,3.7,.53,7.8,.77,0x646058);
            tile(edge,x+d*1.74,3.2,1.29,2.21,.38,0x33363a);
            for(let y=0;y<7;y++)tile(edge,x+d*1.74,2.47+y*.24,1.17,.087,.45,0x6c6a63);
          }
        }
      }else{
        const wet=rivers.some(([u,v])=>s>=u&&s<v);
        skin(s0,s1,[[-1600,-15.38],[1600,-15.38]],wet?water:ground,30,{u:1/62,v:1/30});
        skin(s0,s1,[[-4,-.06],[-3,-2.25],[7.2,-2.25],[8.2,-.06]],concrete);
        for(let p=Math.ceil(s0/35)*35;p<s1;p+=35){
          box(p,2.1,-8.85,3.3,14.7,3.1,0xa8a598);
          box(p,2.1,-2.6,9.6,1.2,3.6,0xbab4aa);
        }
        if(!stop){
          for(const [x,d] of [[-3.52,-1],[7.72,1]]){
            skin(s0,s1,[[x,-1],[x,1.38],[x+d*.26,1.38],[x+d*.26,-1]],parapet,5,{u:1/2.38,v:1/3.5});
            // A raised cable trough leaves the full centre clearance free.
            const trough=x-d*.47;
            skin(s0,s1,[[trough,-.04],[trough,.26],[trough+d*.47,.26]],concrete);
            skin(s0,s1,[[x-d*.034,1.3],[x-d*.034,1.41],[x+d*.28,1.41]],M.steel);
          }
        }
      }
    }
    for(const s of tunnels.flat()){
      if(s<a||s>=b||s<0)continue;
      box(s,2.1,9.34,48,3.56,2,0x8b9190);
      for(const d of [-1,1])box(s,2.1+15.8*d,2,20,12,2,0x86887d);
    }
    // Retaining walls as the viaduct gives way to the covered station box.
    for(const [mouth,side] of [[taoyuan[0],-1],[taoyuan[1],1]]){
      if(mouth+200<a||mouth-200>b)continue;
      for(let i=0;i<20;i++){
        const s=mouth+side*(i+.5)*10;
        if(s<a||s>=b)continue;
        const top=7.53-.31*i;
        for(const d of [-1,1]){
          const x=2.1+d*6.37;
          box(s,x,(top-1)/2,.68,top+1,10.06,0xa3a399);
          box(s,x,top,.84,.17,10.06,0xd4cfc4);
          box(s-4.84*side,x-d*.33,top*.5,.18,top,.16,0x767c77);
          if(i<13)box(s,x-d*.38,2.51,.09,.18,10.05,0x728e87);
        }
      }
    }
    for(let s=Math.ceil(a/5)*5;s<b;s+=5){
      const stop=isPlatform(s),under=inside(s);
      if(under){
        tile(s,2.1,7.4,stop?26:11.7,.32,.2,0x292625);
        for(const d of [-1,1]){
          const x=2.1+5.66*d;
          if(!stop){
            tile(s,x,3.8,.1,7.5,.08,0x303338);
            tile(s,x-d*.15,1.32,.18,.76,.12,0x6d716e);
            if(s%20===0){
              tile(s,x-d*.17,4.3,.3,.35,2.7,0x39393a);
              lit(s,x-d*.34,4.21,.14,.17,2.34,0xffefd7);
              tile(s,x-d*.14,3.27,.29,.47,.3,0x8e8b79);
              tile(s,x-d*.36,.62,.16,.065,.61,0xe4b760);
            }
            if(s%100===50){
              tile(s,x-d*.13,2.38,.25,1.38,.71,0x933c31);
              lit(s,x-d*.28,2.8,.05,.11,.46,0xf8b57e);
            }
          }
        }
        if(s%25===0){
          tile(s,2.1,6.99,.48,1.02,.31,0x202326);
          tile(s,2.1,6.49,5.3,.096,.13,0x191a1c);
          for(const x of [0,LOOP_LAT])tile(s,x,6.37,.061,.81,.065,0x3c4245);
        }
        continue;
      }
      if(s%50===0)for(const d of [-1,1]){
        const offset=d<0?0:LOOP_LAT, x=offset+d*(stop?2.76:3.18);
        if(!stop){
          box(s,x,4.45,.24,8.9,.24,0x858e91);
          box(s,x,.75,.6,1.5,.59,0x9d9d98);
          box(s,x,1.51,.43,.09,.45,0x4e5a5d);
          box(s,x,2.55,.28,.63,.27,0xd5c9aa);
          box(s,x-d*.143,2.56,.025,.086,.278,0x554e41);
          if(s%250===0){
            box(s+1.32,x,1.04,.43,1.46,.85,0x9da5a3);
            box(s+1.32,x,1.78,.49,.075,.93,0x58646a);
            for(let j=0;j<3;j++)box(s+1.32,x-d*.23,1.16+j*.093,.055,.045,.59,0x596064);
          }
          box(s,x,8.81,.31,.09,.31,0x5c6d71);
          box(s,x-d*1.58,7.03,3.45,.115,.11,0x475462);
          box(s,x-d*1.59,7.71,3.46,.095,.11,0x717d7e,d*.4);
          box(s,offset,6.47,.086,1.02,.06,0x4d5150);
          box(s,x-d*1.59,6.22,3.26,.064,.06,0x48515a,-d*.18);
          box(s,x-d*.72,7.55,.075,1.05,.075,0x475462);
          for(let n=0;n<4;n++)box(s,x-d*.72,7.33+n*.13,.25,.075,.18,0xe2dfcf);
        }
      }
      if(s%25!==0)continue;
      const ridge=s>80000&&s<161000,pond=s<80000&&s>32000;
      const urban=corridor.left[Math.round(s/10)]==='U'||(s>74000&&s<81000)||s>338500;
      const river=rivers.find(([u,v])=>s>=u-25&&s<=v+25);
      for(const d of [-1,1]){
        const seed=s+d*2637;
        if(s%100===0){
          const h=(ridge?75:d<0?44:15)+rnd(seed)*77;
          put(groves,s,d*((ridge?485:740)+rnd(seed+5)*104),-37,205,h,197+rnd(seed+43)*95,
            nature?(d<0?0x8ba0ac:0xaac2c1):d<0?0x567f80:0x74988b);
        }
        // Narrow-panel sound barriers occur in short neighbourhood runs.
        // The panel centre is outside the parapet, away from both train paths.
        if(urban&&!river&&!stop&&!inside(s+25)&&!isPlatform(s+25)&&rnd(Math.floor(s/250)+d*31)>.58){
          const x=d<0?-3.75:7.95;
          for(let i=0;i<5;i++){
            const q=s+5*i;
            put(screens,q+2.5,x,2.17,.125,1.62,5.02,0xe2eff3);
            box(q,x,2.18,.21,1.75,.105,0x536b6d);
          }
          box(s+12.5,x,3.02,.2,.083,25.08,0x8a9a98);
        }
        if((river||s%100===0)&&!stop&&!isPlatform(s+4)&&!inside(s+4)){
          const x=d<0?-3.47:7.67;
          box(s+4,x,1,.076,.21,.42,0x394343);
          box(s+4,x-d*.045,1,.032,.095,.32,0xffd796);
        }
        if(river){
          // Low gravel bars cluster near the banks, leaving a continuous channel.
          const [u,v]=river,span=v-u,edge=Math.min(Math.abs(s-u),Math.abs(s-v));
          if(edge<span*.29&&s%50===0){
            for(let i=0;i<4;i++){
              const k=seed+i*93,x=d*(68+i*178+rnd(k+3)*87);
              put(banks,s,x,-16.6,85+rnd(k+13)*61,1.71+rnd(k)*1.34,43+rnd(k+17)*51,
                rnd(k+39)>.62?0xb5c0a0:0xfff0db);
            }
          }
          continue;
        }
        box(s,d*10.6,-14.75,4,.7,25.2,d>0?0x779899:0x85857a);
        box(s,d*13,-14.56,.7,.8,25.2,0xc9c5a5);
        if(s%50===0&&(urban||rnd(Math.floor(s/400)+357*d)>.62))lampPost(s,d*12.66,d,seed);
        // A second layer of compact villages gives the open plains a middle
        // distance. Place them beyond the crop grid, never on the track.
        if(!urban&&!ridge&&rnd(Math.floor(s/290)+d*17)>.39){
          const row=320+63*rnd(Math.floor(s/290)+d);
          const h=12+15*rnd(seed+15),x=d*(row+rnd(seed+26)*22);
          put(h>22?housing:apartments,s,x,-15.4+h*.5,15+rnd(seed+24)*15,h,16+rnd(seed)*7,0xe1d3ba);
          box(s,x,h-15.3,13,.78,18,0x888680);
          if(s%75===0)box(s,x,h-14.4,5,1.96,7,0x949897);
        }
        const lake=pond&&reservoirs.find(([center,side])=>d===side&&Math.abs(s-center)<=175);
        if(lake)reservoir(s,d,s-lake[0]);
        for(let i=lake?3:0;i<5;i++){
          const seed2=seed+27*i,x=d*(42+i*58);
          if(nature){
            // Scattered windbreaks follow the field boundaries, not the tracks.
            const group=rnd(seed2+87)>.76?4:rnd(seed2+140)>.69?1:0;
            for(let n=0;n<group;n++){
              const offset=d*(25-n*6-rnd(seed2+n)*3);
              plant(s-11.55+rnd(seed2+n+13)*1.7,x+offset,(urban?4:3)+rnd(seed2+n+11)*9,seed2+n);
            }
          }
          if(!urban&&!ridge&&i>0&&rnd(Math.floor(s/145)+i*151+d*72)>.91){
            // A few low-rise homes and alley lights amid the fields.
            const h=13+rnd(seed2+19)*9;
            put(apartments,s,x,-15.4+h*.5,14,h,17,0xfcdcb9);
            box(s,x,h-15.4,14.4,.46,17.4,0x797e78);
            box(s+3,x+d*2,h-14.2,4.2,2.3,4.5,0xa1a59b);
            box(s,x-d*17,-15,5,1.2,25.1,0x696e76);
            if(s%50===0)lampPost(s,x-d*14.8,d,seed2);
          }else if(!urban&&rnd(seed2)>.936){
            const color=i%2?0x718b95:0xa85538;
            box(s,x,-12.38,14,5.44,11,0xe3d4bc);
            for(const face of [-1,1]){
              box(s,x+face*3.64,-8.72,7.84,.35,12,color,-face*.28);
              for(let window=0;window<4;window++){
                const litRoom=rnd(seed2+window*31+face*21)>.39;
                put(litRoom?windows:boxes,s+face*5.57,x+window*3-4.5,-11.79,1.59,1.73,.095,
                  litRoom?(window%2?0xffdf92:0xffb962):0x425768);
              }
              put(windows,s+2,x+face*7.08,-11.84,.15,1.67,3.5,0xffcd81);
              box(s+2,x+face*7.17,-11.84,.06,1.73,.11,0x485453);
            }
            box(s+3,x+d*10,-13.03,6,3.99,8,0x928777);
            box(s+3,x+d*10,-10.9,6.65,.32,8.6,color);
            if(nature)for(let n=0;n<4;n++)plant(s+n*4-7,x-d*12,5+rnd(seed2+n)*6,n+seed2);
          }else if(urban){
            const height=11+rnd(seed2+7)**2*(i===0?31:54);
            const w=12+rnd(seed2+23)*12,z=12+rnd(seed2+51)*8;
            const lot=x+d*(rnd(seed2+42)-.35)*19;
            const tint=[0xffede0,0xc7d9dd,0xffdbb5,0xecf3f1,0xd1c4bf][Math.floor(rnd(seed2+17)*5)];
            put(height>36?towers:height<23?apartments:housing,s,lot,-15.6+height/2,w,height,z,tint);
            box(s,lot,height-15.5,w+1,.6,z+1,0x9a9c9a);
            box(s,lot,height-14,w*.4,3,z*.44,0x939898);
            if(height>49){
              box(s,lot,height-10,.23,8,.23,0x8b9094);
              put(windows,s,lot,height-5.9,.38,.33,.38,0xff8361);
            }else if(i===0&&height>=19){
              const edge=lot-d*(w/2+.18);
              box(s,edge,height-16,.68,.86,z+.5,0x51646d);
              put(windows,s,edge-d*.365,height-16,.11,.17,z-.2,0xfcd3a1);
              box(s-z*.36,edge,height*.5-15,.63,height,.62,0x7a8485);
            }
          }else{
            const color=pond&&rnd(seed2+1)<.21?0x85aeb5:
              [0xb5c165,0x90a553,0x9daf56,0xd0b765,0x849d45,0xbabd61][Math.floor(rnd(seed2+2)*6)];
            if(color===0x85aeb5){
              put(ponds,s,x,-15.16,55,.9,22.5,0xffffff);
              for(const side of [-1,1])box(s+side*11.67,x,-14.7,56,.3,.68,0x91975c);
            }
            else if(nature)put(fields,s,x,-15.16,57,.94,23.9,[0xfff2c0,0xd1e5bd,0xbada96,0xf6d295,0xb1d6cb,0xf7fccc][Math.floor(rnd(seed2+2)*6)]);
            else box(s,x,-15.16,57,.94,23.9,color);
            if(i===1&&k%3===1)box(s,x,-14.38,5,.18,25.2,0x838b8e);
          }
        }
        if(lake)continue;
        for(let j=0;j<(ridge?7:3);j++){
          const x=d*(16+rnd(seed+8*j)*(urban?11:15)),y=3+rnd(seed+j)*8;
          if(nature){
            plant(s+j*2.8,x,y*1.55,seed+j);
            continue;
          }
          box(s+j*2,x,-15+y*.5,.39,y,.47,0x62543c);
          put(groves,s+j*2,x,-15+y,3.1,y*.49,3.4,rnd(seed+j+9)>.5?0x4d7747:0x6d903d);
        }
      }
    }
    if(nature){
      treePlanes.forEach((plane,i)=>inst(plane,leaves,trees[i],{managed:true}));
      inst(cube,crops,fields,{managed:true});
    }
    inst(cube,water,ponds,{managed:true});
    inst(canopy,shoal,banks,{managed:true});
    inst(cube,barriers,screens,{managed:true});
    inst(cube,nightLight,windows,{managed:true});
    inst(pool,halo,pools,{managed:true});
    inst(flare,halo,flares,{managed:true});
    inst(cube,glassRail,glass,{managed:true});
    inst(cube,homes,apartments,{managed:true});
    inst(cube,offices,towers,{managed:true});
    for(const [geo,mat,list] of [[cube,flat,boxes],[cube,raw,lining],[cube,glow,lamps],[cube,city,housing],[slope,hills||flat,groves]]){
      // three r149 tests the bounds of the shared unit mesh, not its instances.
      // Chunks are already culled by the moving window.
      inst(geo,mat,list,{managed:true,receive:true});
    }
    const items=scene.children.slice(start);
    for(const o of items)o.name='thsr-'+k;
    chunks.set(k,items);
  }
  let last=null;
  function tick(pos){
    // Share dusk/night timing with the atmospheric lighting pass. Adjust the
    // materials before the chunk early-out, even when the train is stationary.
    const dusk=ENV.key==='dusk'?1:ENV.key==='golden'?.5:0;
    const night=ENV.key==='night'?1:ENV.night?1-dawnK():0;
    const lamps=Math.max(dusk*.58,night);
    nightLight.color.setScalar(.12+lamps*.94);
    halo.opacity=.69*lamps;
    halo.visible=lamps>.02;
    water.color.setRGB(1+dusk*.14,1-dusk*.02,1+dusk*.12);
    water.emissive.setRGB(.058*dusk+.006*night,.034*dusk+.018*night,.052*dusk+.04*night);
    const k=Math.floor(pos/length);
    if(k===last)return;
    last=k;
    for(const [i,items] of chunks){
      if(i>=k-2&&i<=k+3)continue;
      for(const o of items){
        scene.remove(o);
        if(o.isInstancedMesh)o.dispose();
        else o.geometry.dispose();
      }
      chunks.delete(i);
    }
    for(let i=k-2;i<=k+3;i++)if(!chunks.has(i))create(i);
  }
  return {tick,inside,city};
}
