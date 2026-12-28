/* Southbound 700T. Build a bounded moving window, including the track itself.
 * Chainage follows the map. Portals and the terrain between landmarks are illustrative. */
'use strict';
function buildHighSpeed({T,M,scene,tex,ribbon,inst,nature}){
  const tunnels=[[-700,21050],[23800,27500],[29400,32000],[67200,69500],[87900,90700],
    [94100,96800],[101400,102500],[112200,114200],[116400,120500],[125000,126300],
    [130500,132300],[135300,139000],[145500,150600],[157200,158300],[335500,337400]];
  const rivers=[[73400,74200],[103000,103490],[123200,124260],[148200,148800],[171600,172800],
    [209300,210700],[238300,239200],[269200,270100],[291100,291600],[320200,320720]];
  const inside=s=>tunnels.some(([a,b])=>s>=a&&s<b);
  const stops=STATIONS.map(st=>[st.pos-PL-30,st.pos+61]);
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
      if(!sideLight)return;
      for(const y of [0,h]){
        const glow=x.createRadialGradient(.55*w,y,0,.55*w,y,.48*w);
        for(const [f,c] of [[0,'#fff5dc'],[.24,'#fdd8a894'],[.6,'#f7c8933d'],[1,'#c3b08e00']])glow.addColorStop(f,c);
        x.fillStyle=glow;x.fillRect(0,0,w,h);
      }
    },true);
  }
  const concrete=new T.MeshLambertMaterial({color:0x96948e});
  const parapet=new T.MeshLambertMaterial({map:surface([[0,'#747773'],[.42,'#757879'],[.52,'#a5a39e'],[.95,'#cfcbc0'],[1,'#abaa9b']])});
  const wall=new T.MeshBasicMaterial({map:surface([[0,'#101821'],[.23,'#394250'],[.55,'#5c6363'],[.88,'#38393a'],[1,'#10131a']],true)});
  const walkway=new T.MeshBasicMaterial({color:0x494b4a});
  const darkDeck=new T.MeshBasicMaterial({color:0x2a3037});
  const trackTex=tex(256,512,(x,w,h)=>{
    x.fillStyle='#797873';x.fillRect(0,0,w,h);
    for(let i=0;i<4800;i++){
      x.fillStyle=i%2?'#f1eee321':'#201a1e30';x.fillRect(rnd(i+3887)*w,rnd(i+98)*h,1+i%3,2);
    }
    x.fillStyle='#2a252f4c';
    for(const u of [.29,.71])x.fillRect(w*u-11,0,22,h);
    x.fillRect(0,0,w,3);
  },true);
  const ballast=new T.MeshLambertMaterial({map:trackTex});
  const darkBed=new T.MeshBasicMaterial({map:trackTex,color:0x676a71});
  const roof=new T.MeshBasicMaterial({color:0x23262a}),stone=new T.MeshBasicMaterial({color:0xc8b89e});
  const ground=new T.MeshLambertMaterial({color:0x93aa6b});
  const water=new T.MeshPhongMaterial({shininess:27,map:tex(256,256,(x,w,h)=>{
    x.fillStyle='#719ca8';x.fillRect(0,0,w,h);
    for(let i=0;i<1200;i++){
      x.fillStyle=i%3?'#33637430':'#f2fbfb45';
      x.fillRect(w*rnd(i),h*rnd(i+3),1+13*rnd(i+20),1+rnd(i+4));
    }
  },true)});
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
  const length=600, chunks=new Map();
  function create(k){
    const a=Math.max(k*length,PMIN+5),b=Math.min((k+1)*length,PMAX-5);
    if(a>=b)return;
    const fields=[],trees=[[],[]],ponds=[],apartments=[],towers=[];
    const start=scene.children.length, boxes=[],lamps=[],housing=[],groves=[],lining=[];
    const put=(list,s,lat,h,sx,sy,sz,c,az=0)=>list.push({s,lat,h,sx,sy,sz,c,az});
    const box=(...p)=>put(boxes,...p),lit=(...p)=>put(lamps,...p),tile=(...p)=>put(lining,...p);
    const skin=(from,to,profile,material,step=5,uv={})=>ribbon(from,to,step,profile,material,{...uv,managed:true});
    const cuts=[a,...breaks.filter(s=>s>a&&s<b),b];
    const plant=(s,lat,height,seed)=>{
      for(const ry of [.5,-.97])trees[seed&1].push({s,lat,h:-15+height*.48,sx:height*.92,sy:height,ry:ry+rnd(seed)*.33});
    };
    for(const x of [0,LOOP_LAT]){
      for(const d of [-1,1]){
        const rail=x+d*ROUTE.gauge/2;
        skin(a,b,[[rail-.05,.34],[rail-.05,RT],[rail+.05,RT],[rail+.05,.34]],M.rust);
        skin(a,b,[[rail-.049,RT+.003],[rail+.049,RT+.003]],M.steel);
      }
      skin(a,b,[[x-.017,RT+5.45],[x+.017,RT+5.45]],M.dark);
      skin(a,b,[[x-.014,RT+6.25],[x+.014,RT+6.25]],M.dark);
      for(let s=Math.ceil(a/.625)*.625;s<b;s+=.625){
        if(inside(s))tile(s,x,.333,2.43,.13,.24,isPlatform(s)?0x8c877e:0x656361);
        else box(s,x,.333,2.43,.13,.24,0xa4a29a);
      }
    }
    for(let j=1;j<cuts.length;j++){
      const s0=cuts[j-1],s1=cuts[j],s=(s0+s1)/2,stop=isPlatform(s);
      const tunnel=inside(s),dark=tunnel&&!stop;
      skin(s0,s1,[[-4.1,-.04],[8.6,-.04]],dark?darkDeck:concrete);
      for(const x of [0,LOOP_LAT]){
        skin(s0,s1,[[x-1.68,0],[x-1.43,.275],[x+1.43,.275],[x+1.68,0]],dark?darkBed:ballast,5,{u:1/3.6,v:1/5});
      }
      if(tunnel){
        const l=stop?-11:-3.72,r=stop?15.4:7.92;
        skin(s0,s1,[[l,-.2],[l,7.67]],stop?stone:wall,4,{u:1/7.9,v:1/20});
        skin(s0,s1,[[r,-.2],[r,7.67]],stop?stone:wall,4,{u:1/7.9,v:1/20});
        skin(s0,s1,[[l,7.61],[r,7.61]],roof);
        if(!stop){
          for(const x of [l+.28,r-.28]){
            skin(s0,s1,[[x-.26,-.2],[x-.26,.64],[x+.26,.64],[x+.26,-.2]],walkway);
            for(const y of [1.3,1.56,3.59])skin(s0,s1,[[x,y],[x,y+.075]],darkDeck);
          }
        }else{
          for(const edge of [s0,s1])if(stops.some(row=>row.includes(edge)))for(const d of [-1,1]){
            tile(edge,2.1+9*d,3.76,6.4,7.9,.18,0x756b5e);
            for(let n=0;n<11;n++)tile(edge-d*3,2.1+d*(4.4+n*.48),3,.06,2.5,.075,0x756b5e);
          }
          for(const x of [-2.12,6.32])skin(s0,s1,[[x,5.98],[x+.21,5.98]],ceilingLight);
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
            skin(s0,s1,[[x,1.39],[x+d*.26,1.39]],M.steel);
          }
        }
      }
    }
    for(const s of tunnels.flat()){
      if(s<a||s>=b||s<0)continue;
      box(s,2.1,9.34,48,3.56,2,0x8b9190);
      for(const d of [-1,1])box(s,2.1+15.8*d,2,20,12,2,0x86887d);
    }
    for(let s=Math.ceil(a/5)*5;s<b;s+=5){
      const stop=isPlatform(s),under=inside(s);
      if(under){
        tile(s,2.1,7.4,stop?26:11.7,.32,.2,0x292625);
        for(const d of [-1,1]){
          const x=2.1+5.66*d;
          if(stop){
            tile(s,2.1+9*d,4.25,.56,6.27,.56,0xe6d5b6);
            tile(s,2.1+9*d,3.4,.59,.18,.59,0xe5792c);
            tile(s,2.1+9*d,1.85,.6,.65,.61,0x9a9489);
            tile(s,2.1+9*d,6.73,.78,.42,.78,0xaba597);
            lit(s,2.1+7*d,6.4,.3,.28,4.6,0xffe4aa);
          }else{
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
      const wet=rivers.some(([u,v])=>Math.abs(s-(u+v)*.5)<(v-u)/2+25);
      for(const d of [-1,1]){
        const seed=s+d*2637;
        if(s%100===0){
          const h=(ridge?85:d<0?48:15)+rnd(seed)*85;
          put(groves,s,d*(ridge?410:710),-36,220,h,238,nature?(d<0?0x97c5ca:0xc3d8db):d<0?0x567f80:0x74988b);
        }
        if(wet)continue;
        box(s,d*10.6,-14.75,4,.7,25.2,d>0?0x779899:0x85857a);
        box(s,d*13,-14.56,.7,.8,25.2,0xc9c5a5);
        for(let i=0;i<5;i++){
          const seed2=seed+27*i,x=d*(42+i*58);
          if(nature){
            // Scattered windbreaks follow the field boundaries, not the tracks.
            const group=rnd(seed2+87)>.76?4:rnd(seed2+140)>.69?1:0;
            for(let n=0;n<group;n++){
              const offset=d*(25-n*6-rnd(seed2+n)*3);
              plant(s-11.55+rnd(seed2+n+13)*1.7,x+offset,(urban?4:3)+rnd(seed2+n+11)*9,seed2+n);
            }
          }
          if(!urban&&rnd(seed2)>.936){
            const color=i%2?0x718b95:0xa85538;
            box(s,x,-12.38,14,5.44,11,0xe3d4bc);
            for(const face of [-1,1]){
              box(s,x+face*3.64,-8.72,7.84,.35,12,color,-face*.28);
              for(let window=0;window<4;window++){
                box(s+face*5.57,x+window*3-4.5,-11.79,1.59,1.73,.095,0x425768);
              }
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
            if(height>49)box(s,lot,height-10,.23,8,.23,0x8b9094);
          }else{
            const color=pond&&rnd(seed2+1)<.21?0x85aeb5:
              [0xb5c165,0x90a553,0x9daf56,0xd0b765,0x849d45,0xbabd61][Math.floor(rnd(seed2+2)*6)];
            if(color===0x85aeb5){
              put(ponds,s,x,-15.16,55,.9,22.5);
              for(const side of [-1,1])box(s+side*11.67,x,-14.7,56,.3,.68,0x91975c);
            }
            else if(nature)put(fields,s,x,-15.16,57,.94,23.9,[0xfff2c0,0xd1e5bd,0xbada96,0xf6d295,0xb1d6cb,0xf7fccc][Math.floor(rnd(seed2+2)*6)]);
            else box(s,x,-15.16,57,.94,23.9,color);
            if(i===1&&k%3===1)box(s,x,-14.38,5,.18,25.2,0x838b8e);
          }
        }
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
    inst(cube,homes,apartments,{managed:true});
    inst(cube,offices,towers,{managed:true});
    for(const [geo,mat,list] of [[cube,flat,boxes],[cube,raw,lining],[cube,glow,lamps],[cube,city,housing],[canopy,hills||flat,groves]]){
      // three r149 tests the bounds of the shared unit mesh, not its instances.
      // Chunks are already culled by the moving window.
      inst(geo,mat,list,{managed:true,receive:true});
    }
    const items=scene.children.slice(start);
    for(const o of items)o.name='thsr-'+k;
    chunks.set(k,items);
  }
  const ceilingLight=new T.MeshBasicMaterial({color:0xffe6b7});
  let last=null;
  function tick(pos){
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
