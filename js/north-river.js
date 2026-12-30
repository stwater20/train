'use strict';
// TRA bridge inventory, North Link. Nominal chainages treated as centres,
// lengths rounded to metres. Channel profiles and substructure are scenic.
// https://tip.railway.gov.tw/tra-tip-web/tip/file/1a29a443-f64f-476b-8bd4-f488afd063e9#page=59
// Relative sides of the industrial lines and highways checked against
// © OpenStreetMap contributors https://www.openstreetmap.org/copyright
const northRivers=[[2019,2063],[4317,4509],[10156,10344],[11142,11366],[17688,17752],[18508,18562]];

function railBridgeMaterials({T,tex}){
  const paint=color=>new T.MeshLambertMaterial({color,side:T.DoubleSide});
  const concrete=paint(0xb4b2a8),metal=paint(0x798b8e),beam=paint(0x83817a);
  const water=yilanRiverMaterial(T,tex);water.side=T.DoubleSide;
  const riffles=new T.MeshLambertMaterial({color:0xc4e3d6,side:T.DoubleSide,transparent:true,opacity:.42,depthWrite:false});
  const gravel=tex(256,256,(ctx,w,h)=>{
    ctx.fillStyle='#eeede8';ctx.fillRect(0,0,w,h);
    for(let i=0;i<3950;i++){
      ctx.fillStyle=['#453f3547','#80785e47','#ffffffa1','#5a574141'][i%4];
      ctx.fillRect(w*rnd(i+5),h*rnd(i+91),.67+4.1*rnd(i+7),.72+2.96*rnd(i+65));
    }
  },true);
  const bed=new T.MeshLambertMaterial({map:gravel,side:T.DoubleSide,vertexColors:true});
  return {paint,concrete,metal,beam,water,riffles,bed};
}

function railBridgeBatch({T,scene},bed,water){
  const hard=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  // [chainage, lateral offset, relative height, tint]. One indexed mesh
  // per material and sector, in the same moving frame as the rails.
  function batch(a,b,mat){
    const p=[],uv=[],rgb=[],idx=[],tint=new T.Color();
    function strip(n,section){
      if(n<1)return;
      for(let j=0;j<=n;j++){
        const row=section(j/n),m=row.length;
        for(let k=0;k<m;k++){
          const [s,x,h,c]=row[k],f=fr(s),i=p.length/3;
          p.push(f.x+f.rx*x,f.y+h,f.z+f.rz*x);
          if(mat===water)uv.push((s-a)*.085,x*.061);
          else if(mat===bed)uv.push((s-a)*.091,x*.102);
          if(mat.vertexColors){
            tint.setHex(c);
            if(mat===bed)tint.multiplyScalar(.71+.44*rnd(i+Math.floor(a)));
            rgb.push(tint.r,tint.g,tint.b);
          }
          if(k&&j)idx.push(i-m-1,i-m,i-1,i-1,i-m,i);
        }
      }
    }
    function finish(){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));
      if(rgb.length)g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      if(uv.length)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setIndex(idx);g.computeVertexNormals();
      const m=new T.Mesh(g,mat);m.castShadow=mat===hard;m.receiveShadow=true;
      scene.add(m);R3x.yilanTiles.push([m,a,b]);
    }
    return {strip,finish};
  }
  bed.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      vec3 shale=texture2D(map,vUv).rgb;
      vec3 gravel=texture2D(map,vec2(vUv.y,-vUv.x)*.182).rgb;
      vec3 sand=texture2D(map,vUv*.046+shale.xy*.009).rgb;
      diffuseColor.rgb*=shale*(gravel*.88+.27)*(sand*1.1+.09);
    `);
  };
  return {hard,batch};
}

function northRiver(api){
  const {T,scene,tex,ribbon,tree,shrub}=api;
  const heping=ROUTE.journey.id==='northHeping';
  const {lot,flush}=touristLots(api);
  const sides=[-1,1],zinc=0x94a2a3,shadow=0x566262;
  const {paint,concrete,metal,beam,water,riffles,bed}=railBridgeMaterials(api);

  if(ROUTE.journey.id==='northHualien'){
    huabeiBridges(api,{lot,paint,concrete,beam,bed,water});
    flush();
    return;
  }
  if(ROUTE.journey.id==='northChongde'){
    chongdeBridges(api,{lot,paint,concrete,beam,bed,water});
    flush();
    return;
  }

  function railway(a,b,datum,spur,name){
    // Two through tracks. A separate single-track beam carries the
    // limestone line on the west at Baimi and Dong'ao South only.
    const west=spur?6.7:8.16;
    const decks=[[-3.96,west,2.1]];
    if(spur)decks.push([6.93,12.92,9.4]);
    for(const [left,right,x] of decks){
      const r=(right-left)*.5,c=(left+right)*.5;
      ribbon(a,b,3,[[left,-.034],[right,-.034],[right,-.5],[left,-.5]],concrete,{closed:true,cast:true});
      ribbon(a,b,3,[[c-r*.86,-.49],[c+r*.86,-.49],[c+r*.66,-1.72],[c-r*.66,-1.72]],beam,{closed:true,caps:true});
      const spans=Math.round((b-a)/(x===9.4?24:heping?32:31));
      for(let j=0;j<=spans;j++){
        const s=a+(b-a)*j/spans,f=lot(s,0),bottom=datum-fr(s).y-1.31;
        f(0,c,-2.29,2.66,2*r-.72,1.02,0xa5a297);
        f(0,c,-2.77,2.52,2*r-1.37,.32,0x868479);
        f(0,c,-1.96,2.77,2*r-.59,.17,0xbdbbbb);
        f(0,c,-.269,.063,2*r+.03,.49,shadow);
        for(const d of sides)f(0,c+d*r*.54,-1.75,1.07,.92,.21,shadow);
        const abut=!j||j===spans;
        for(const q of abut||x===9.4?[c]:[.04,4.16]){
          f(0,q,(bottom-2.67)/2,2.24,abut?r*2:2.79,-2.67-bottom,0x9d9b90,abut?'box':'round');
          if(abut)continue;
          f(0,q,bottom+1.46,2.42,3.02,1.35,0x787568,'round');
          f(0,q,-3.11,2.51,3.1,.45,0x8b897d,'round');
          f(0,q,-3.39,2.4,2.93,.18,0xafaca4,'round');
          f(0,q,bottom+2.19,2.42,3.05,.19,0x959082,'round');
        }
      }
    }
    for(const d of sides){
      const x=d<0?-3.96:spur?12.92:west;
      ribbon(a,b,4,[[x,-.5],[x,.29],[x-d*.25,.29],[x-d*.25,.09],[x-d*1.12,.09],[x-d*1.12,-.04]],concrete);
      ribbon(a,b,4,[[x,-.4],[x+d*.116,-.4],[x+d*.116,-.57],[x-d*.32,-.57]],beam);
      const rail=heping?.142:.075;
      for(const y of [.64,1.16])ribbon(a,b,4,[[x,y],[x,y+rail],[x-d*rail,y+rail]],heping?concrete:metal);
      for(let s=a+.34;s<b;s+=2.55){
        const f=lot(s,0);
        f(0,x-.05*d,.739,heping?.18:.105,heping?.16:.105,.93,heping?0xaaa698:0x6a787a);
        f(0,x-.09*d,.319,.24,.18,.055,zinc);
        f(0,x+.031*d,-.16,.33,.081,.25,0x717b78);
        if((s-a)%10.2<1)f(.03,x-d*.082,1.05,.16,.12,.23,0xe4b358);
      }
    }
    const plate=lot(a+2.13,-3.75);
    plate(0,0,.8,2.65,.13,.73,shadow);
    plate.board(0,-.07,.8,2.58,.66,name,'#23475a');
  }

  function river(a,b,i){
    const length=b-a,mid=(a+b)*.5,big=length>100,park=!heping&&i===2,spur=!heping&&(i===1||i===3);
    const estuary=heping&&i===2;
    const datum=fr(mid).y-(heping?[11.1,10.4,11.8]:[5.8,9.4,10.1,9.7,6.7,5.8])[i];
    railway(a,b,datum,spur,(heping?['南澳北溪橋','南澳南溪橋','新和平溪橋']:['聖湖溪橋','白米溪橋','東澳北溪橋','東澳南溪橋','武雲橋','南澳橋'])[i]);
    // Work in fractions of the available gap. An asymmetric channel at
    // Dong'ao leaves room for the spring and grassy floodplain to its north.
    function banks(x){
      // At Heping a narrow braided channel meanders towards the sea
      // between broad, pale shingle bars. Keep the outlet at water level.
      if(estuary){
        const z=a+length*.551+28*Math.sin(x*.018)-.24*x;
        const half=65+19*Math.cos(x*.029)+56*smooth(100,222,-x);
        return [z-half,z+half];
      }
      const phase=i*1.82+x*.042;
      const axis=a+length*((park?.677:.5)+.055*Math.sin(phase)+.046*Math.tanh(x/59));
      const width=length*((big?.078:.116)+.021*Math.sin(phase*1.6)+.008*Math.cos(x*.23));
      return [axis-width,axis+width];
    }
    const pos=[],uv=[],color=[],idx=[],tone=new T.Color(),xs=[];
    for(let x=-230;x<=(estuary?280:230);x+=5){
      xs.push(x);
      const [l,r]=banks(x),z=(l+r)/2,w=r-l;
      const delta=Math.min(19,length*.091,(b-r)*.56);
      const dark=.48+.52*smooth(spur?9:6,spur?14:11,Math.abs(x-(spur?4:2)));
      const side=park&&x>10&&x<125;
      const bar=estuary?.36*Math.cos(x*.037)+.11*Math.sin(x*.23)-1.18*smooth(155,218,-x):big?.46*Math.sin(x*.046+i)+.079*Math.sin(x*.31):-.92;
      const terrace=l-delta,berm=a+delta*1.27;
      const shoal=estuary?z+w*.11*Math.sin(x*.056):z;
      const braid=estuary?w*(.54+.38*Math.cos(x*.065)):w;
      const grass=estuary?.29+.17*Math.sin(x*.024):side?.73:.41+.26*Math.sin(.071*x+2*i)+.15*Math.cos(.139*x+.14);
      const tongue=berm+(terrace-berm)*grass;
      const rows=[
        [a,fr(a).y-.1,0x788e47],[a+delta*.24,fr(a).y-.15,0x91a859],
        [a+delta,datum+2.21,0x8e9271],[a+delta*1.27,datum+2,0x9bad5d],
        [tongue,datum+1.96,side?0x89aa52:0x9aad6c],
        [tongue+.16*(terrace-tongue),datum+1.91,side?0x93af5e:0xabb38a],
        [terrace,datum+1.81,side?0x86aa51:0xbcb9a7],[l-delta*.37,datum+.86,0xb0aa97],
        [l-delta*.109,datum+.26,0x86877e],
        [l,datum-.04,0x797e74],[l+.09*w,datum-.72,0x534f3d],
        [shoal-.13*braid,datum+bar*.79,0x968b76],[shoal+.04*braid,datum+bar,0xc4beaf],
        [shoal+.17*braid,datum+bar*.53,0xc8bca3],[r-.13*w,datum-.56,0x5f6452],
        [r,datum-.04,0x747e6d],[r+delta*.105,datum+.27,0x8c8d81],[r+delta*.31,datum+.71,0xbeb6a4],
        [r+delta*.63,datum+1.54,0xbab9ac],
        [r+delta*.63+(b-delta*1.63-r)*(1-grass),datum+1.78,0xb0ac8a],
        [b-delta,datum+2.23,0x728d4a],[b-delta*.22,fr(b).y-.15,0x848d64],
        [b,fr(b).y-.1,0x7b8e47]
      ];
      for(const [j,[s,h,c]] of rows.entries()){
        const f=fr(s),k=pos.length/3,n=rows.length;
        const elevation=estuary?h-(h-datum+1.3)*smooth(201,227,-x)*smooth(a,a+36,s)*(1-smooth(b-36,b,s)):h;
        pos.push(f.x+x*f.rx,elevation,f.z+x*f.rz);
        const surface=heping?.62+.24*rnd(a+k)+.13*Math.sin(x*.083+s*.047):.82+.33*rnd(a+k);
        tone.setHex(c).multiplyScalar(dark*surface);
        color.push(tone.r,tone.g,tone.b);uv.push(x*.17,s*.17);
        if(k>=n&&j)idx.push(k-n-1,k-1,k-n,k-n,k-1,k);
      }
    }
    const g=new T.BufferGeometry();
    for(const [key,data,size] of [['position',pos,3],['color',color,3],['uv',uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(data,size));
    g.setIndex(idx);g.computeVertexNormals();
    const mesh=new T.Mesh(g,bed);mesh.receiveShadow=true;scene.add(mesh);R3x.yilanTiles.push([mesh,a,b]);
    yilanStrip(api,mid-length*.31,mid+length*(park?.41:.31),estuary?12:6,
      (_,y)=>xs.map(x=>[x,datum-y-(estuary?.09*smooth(201,227,-x):0),0]),water,.064);

    // Rock size clusters at the waterline. Bias the small stones towards
    // the moving train so the close-up passenger view retains parallax.
    const stone=[0x78746b,0xc1bba7,0x777973,0x91856f,0x9b9a90];
    for(let j=0;j<(big?318:108);j++){
      const k=j*43+a,x=(j%2?1:-1)*(4+181*rnd(k+7)**1.52);
      const d=rnd(k)>.5?1:-1,edge=banks(x)[d<0?0:1],q=rnd(k+6)**2;
      const s=edge+d*q*(estuary?19:length*.052),size=.36+1.36*rnd(k+8)**2;
      lot(s,0)(0,x,datum-fr(s).y+q*1.19-.09,size*1.19,size*1.42,size*.78,
        stone[j%5],'rock',rnd(k+22)*.48,0,k);
    }
    if(heping){
      // Long bars of rounded stone give scale to the floodplain, even
      // where the main stream lies far beyond the window.
      for(let j=0;j<(estuary?940:186);j++){
        const k=a+23*j,x=(j%2?1:-1)*(6+140*rnd(k));
        const side=rnd(k+5)>.52?1:0;
        const z=banks(x)[side],end=side?b:a;
        const s=z+(end-z)*(.2+.58*rnd(k+7));
        const l=.56+1.53*rnd(k+43),h=datum-fr(s).y+1.69;
        lot(s,x)(0,0,h,1.31*l,l,.63*l,stone[j%5],'rock',.47*rnd(k+31),0,k);
        if(j%10===0)shrub(s+1,x,h,2.18*l,.91*l,k+59);
      }
    }
    for(let j=0;j<(big?109:42);j++){
      const k=a+87*j,x=(j%2?1:-1)*(15+161*rnd(k+23));
      const d=rnd(k+66)>.52?1:-1,s=d<0?a+length*.105:b-length*.096;
      if(park&&x>25&&x<89&&d<0)continue;
      const h=datum-fr(s).y+1.87;
      shrub(s,x,h,1.4+3.1*rnd(k),1.7+2.53*rnd(k+14),k);
      if(j%3===0)tree(s,x,h,5.7+4.7*rnd(k+54),k);
    }
    // Broken bright seams in the shallow water, parallel to the local
    // current. Clip naturally against gravel and the tops of the stones.
    const seams=[];
    for(let j=0;j<(big?156:62);j++){
      const k=j*13+a,x=308*(rnd(k)-.5),d=j%2?1:0;
      const edge=banks(x)[d],ds=(banks(x+3)[d]-banks(x-3)[d])/6;
      const s=edge+(d?-1:1)*(.32+length*.033*rnd(k+3));
      const span=.69+2.66*rnd(k+4),width=.058+.121*rnd(k+11);
      for(let m=0;m<3;m++){
        const bend=rnd(k+m+6)*.3-.15;
        for(const [u,v] of [[-1,0],[.2,1],[1,bend],[1,bend],[.2,1],[.08,-.34]]){
          const t=span*(u*.74+.27*(rnd(k+m+17)-.5)),lat=x+t;
          const f=fr(s+t*ds+width*(m*3+v));
          seams.push(f.x+lat*f.rx,datum+.036,f.z+lat*f.rz);
        }
      }
    }
    const foam=new T.BufferGeometry();foam.setAttribute('position',new T.Float32BufferAttribute(seams,3));
    foam.computeVertexNormals();
    const glints=new T.Mesh(foam,riffles);glints.receiveShadow=true;scene.add(glints);R3x.yilanTiles.push([glints,a,b]);
    for(let j=0;j<(big?85:24);j++){
      const k=j*29+a,x=(j%2?1:-1)*(14+114*rnd(k+7));
      const d=rnd(k)>.5?1:-1,edge=banks(x)[d<0?0:1],scale=rnd(k+1);
      const s=edge+d*(estuary?19:length*.055);
      if(park&&d<0&&x>24&&x<92)continue;
      const size=.57+scale*1.38,h=datum+1.28-fr(s).y,f=lot(s,0);
      for(let n=0;n<3;n++){
        const q=size*(.5+.64*rnd(k+n+2));
        f(.29*n,n*.87,h,q*1.62,q*2.13,q*.91,stone[(n+j)%5],'rock',.55*n,0,k);
      }
      if(j%3)shrub(s+d*1.73,x+1.92,h+.19,size,.5+.87*scale,k);
    }
    if(heping){
      // Reeds and washed stones break up the long shingle bars left by
      // the receding channels. Thin out growth near the active braid.
      for(let j=0;j<(estuary?184:126);j++){
        const k=j*23+a,x=(j%2?1:-1)*(10+175*rnd(k+37));
        const d=rnd(k+4)>.44?1:-1,edge=banks(x)[d===1?1:0];
        const bank=d<0?a+26:b-26,s=bank+(edge-bank)*(.07+.72*rnd(k+89));
        const w=.76+2.9*rnd(k+47),h=datum+1.53-fr(s).y;
        if(Math.abs(edge-s)<17)continue;
        const f=lot(s,0);
        if(j%4===1){
          shrub(s,x,h,w*2.3,w*.85,k);
          shrub(s+2,x-1,h,w*1.6,w*.62,k+4);
          if(j%7===1)tree(s+3,x-1,h,w*1.2+3,k+6);
        }
        for(let n=0;n<4;n++){
          const scale=w*(.42+.66*rnd(k+n));
          f(w*(rnd(k+n+7)-.5),n*w-1.47*w,h-.09,scale*1.48,scale,scale*.79,stone[(j+n)%5],'rock',.25,0,k+n);
        }
      }
    }
    if(park)dongyue(a,b,datum);
  }

  // Looking west over the older single-track alignment into Dongyue
  // Springs. Low, grassed banks contrast with the gravel channel beyond.
  // https://www.yestome.com/page.php?f=doss
  function dongyue(a,b,datum){
    const stone=paint(0x907f62),path=paint(0xcbbda0);
    ribbon(a,b,4,[[42.81,-.57],[47.19,-.57],[47.19,-1.08],[42.81,-1.08]],stone,{closed:true,cast:true});
    ribbon(a,b,4,[[43.29,-1.07],[46.71,-1.07],[46.71,-2.21],[43.29,-2.21]],beam,{closed:true});
    for(let s=a+6;s<=b;s+=16){
      const f=lot(s,0),base=datum-fr(s).y-1;
      f(0,45,-2.48,2.3,4.03,.63,0x817969);
      f(0,45,(base-2.71)/2,2.03,3.34,-2.71-base,0x948a73,'round');
      f(0,45,base+1.26,2.26,3.69,1.35,0x6e6859,'round');
      f(0,45,-.49,.11,4.43,.17,shadow);
      f(0,45,-2.83,2.32,3.92,.13,0x635b4f);
      for(const d of sides){
        f(0,45+1.78*d,-.45,16.01,.33,.38,0x837663);
        f(0,45+1.78*d,-.265,15.87,.34,.05,0xb4af9d);
      }
    }
    const u=a+29,v=a+74,level=datum+2.43;
    const strip=(lo,hi,profile,mat)=>yilanStrip(api,lo,hi,3,(_,y)=>profile.map(([x,h])=>[x,level+h-y,0]),mat);
    strip(u-5,v+5,[[49,-1],[49,.04],[54,.04],[54,-.44]],path);
    strip(u-5,v+5,[[65,-.44],[65,.04],[68,.04],[68,-1]],path);
    for(const s of [u-5,v])strip(s,s+5,[[54,.04],[65,.04]],path);
    const spring=water.clone();spring.color.setRGB(.84,1.76,1.57);spring.onBeforeCompile=water.onBeforeCompile;
    strip(u,v,[[54,-.15],[65,-.15]],spring);
    for(let s=u;s<=v;s+=5){
      const f=lot(s,0),base=level-fr(s).y;
      for(const x of [53.86,65.15])f(0,x,base+.058,4.94,.29,.14,0xe3dfcd);
      for(const x of [33,73,85]){
        const k=s+x;
        tree(s,x,base-.74,5.4+3.45*rnd(k),k);
        shrub(s,x+1.6,base-.76,1.5,1.33,k+9);
      }
      if(s%2){
        f(0,51,base+.54,2,.54,.1,0x765536);
        for(const d of sides)f(d*.8,51,base+.27,.21,.44,.5,shadow);
      }
    }
    // Irregular boulders immediately below the spring apron, then a
    // planted margin. The floodplain stays open under the older deck.
    for(let j=0;j<78;j++){
      const k=j+131,x=j%2?48.1:69.3,s=u-5+55*rnd(k),r=.5+1.34*rnd(k+88);
      lot(s,0)(0,x,datum+1.91-fr(s).y,r*1.16,r,r*.91,j%3?0x998f7d:0x807b67,'rock',.35,0,k);
      if(j%6===0)shrub(s,69.95,datum+1.79-fr(s).y,1.14,1.32,k);
    }
    // Stone footpath meandering through the park at the edge of the water.
    yilanStrip(api,a+25,a+83,3,s=>{
      const x=20+Math.sin((s-a)*.062)*3.1;
      return [[x,datum+2.27-fr(s).y,0],[x+2.74,datum+2.27-fr(s).y,0]];
    },path);
  }

  // The Suhua Highway through the valley. Keep the two carriageways
  // distinct and run columns to the bed where the road also spans water.
  // https://ws.thb.gov.tw/001/Upload/OldFile_suhua/upload/file/20220225152623_2067.pdf#page=30
  function viaduct(a,b,x,y,baimi){
    const road=paint(0x585b5c),line=paint(0xede5cc),rim=paint(0xcacbc5);
    function strip(profile,mat){
      const start=R3x.yilanTiles.length;
      yilanStrip(api,a,b,7,s=>profile.map(([dx,h])=>[x(s)+dx,y(s)+h,0]),mat);
      if(mat===concrete)for(const [mesh] of R3x.yilanTiles.slice(start))mesh.castShadow=true;
    }
    for(const d of sides){
      const outer=11.99*d;
      const profile=(coords,mat)=>strip(coords.map(([dx,h])=>[dx*d,h]),mat);
      profile([[.43,0],[11.71,0]],road);
      profile([[.43,0],[.43,-.78],[1.96,-.78],[3.33,-2.78],[8.93,-2.78],
        [10.13,-.78],[11.71,-.78],[11.71,0]],concrete);
      profile([[.42,0],[.42,.94],[.82,.94],[.91,.06]],rim);
      profile([[11.21,0],[11.34,1.19],[11.83,1.19],[11.99,-.58],[11.7,-.59]],rim);
      profile([[11.91,.35],[12.01,-.32]],beam);
      profile([[9.93,.04],[10.13,.04]],line);
      for(let s=a+12;s<b-8;s+=11.2){
        const f=lot(s,0),turn=Math.atan2(x(s+1)-x(s-1),2);
        f(0,x(s)+5.9*d,y(s)+.067,5.2,.19,.065,0xe9e2cc,'box',0,0,-turn);
      }
      for(let s=a+7;s<b;s+=49){
        const f=lot(s,0),lat=x(s)+outer,h=y(s);
        f(0,lat,h+3.7,.13,.13,6.92,shadow);
        f.bar([0,lat,h+7.12],[0,lat-d*1.88,h+7.89],.13,shadow);
        f(0,lat-d*1.88,h+7.86,1.1,.47,.18,0xf9db99,'arch');
      }
    }
    const piers=[];
    if(baimi){
      for(let s=4333;s>a;s-=39)piers.push(s);
      for(let s=4493;s<b;s+=39)piers.push(s);
    }else{
      // Keep the crossing and its contact system clear of both rows.
      for(let s=9819;s>a;s-=63)piers.push(s);
      for(let s=9950;s<b;s+=63)piers.push(s);
    }
    for(const s of piers){
      const f=lot(s,0),h=y(s),cross=baimi&&s>=4333&&s<=4493;
      const under=northRivers.find(([lo,hi])=>s>=lo&&s<=hi);
      const bottom=under?-17:-2;
      for(const d of sides){
        const c=x(s)+d*6.04;
        f(0,c,h-2.79,3.61,10.86,.36,0x8b877f);
        f(0,c,h-3.29,3.38,10.54,1.28,0xa9a89f);
        f(0,c,h-4.15,3.11,7.6,1.18,0x96978e);
        f(0,c,(bottom+h-4.61)/2,cross?5.91:3.38,cross?7.25:4.76,h-4.61-bottom,0xb0b0a8);
        f(0,c,bottom+2.2,cross?6.55:3.78,cross?7.83:5.12,4.4,0x898981);
      }
    }
  }

  // Baimi landscape bridge. Two rice-grain pylons and a fan of stays
  // above the east bank, visible behind the train from the west side.
  // https://www.thb.gov.tw/News_Content.aspx?n=87&s=55051&sms=13235
  function baimiBridge(){
    const x=s=>-88-64*(1-smooth(3810,4220,s))-78*smooth(4610,5140,s);
    const y=s=>16.4-11*(1-smooth(3810,4170,s))-10.7*smooth(4670,5140,s);
    viaduct(3810,5140,x,y,true);
    const ivory=0xdddeda,stone=0xc3c6c1;
    for(const s of [4333,4493]){
      const f=lot(s,0),origin={...fr(s)},c=x(s),h=y(s);
      f(0,c,h-2.85,5.21,28.52,3.97,stone);
      for(const d of sides){
        const edge=t=>[0,c+d*(12.86+3.75*Math.sin(Math.PI*t)-12.72*t*t),h+t*32.48];
        for(let j=0;j<12;j++)f.bar(edge(j/12),edge((j+1)/12),2.11,ivory,'box',3.93);
        f(0,c+d*12.86,h-.18,5.4,3.9,4.3,stone);
        f(0,c+d*.31,h+32.94,3.33,.33,.28,0xe9b39c,'arch');
        for(const dir of sides)for(let j=0;j<7;j++){
          const q=s+dir*(20+j*8.65),anchor=fr(q),v=x(q)+d*11.77;
          const dx=anchor.x+anchor.rx*v-origin.x,dz=anchor.z+anchor.rz*v-origin.z;
          const foot=[dx*origin.dx+dz*origin.dz,dx*origin.rx+dz*origin.rz,anchor.y+y(q)+.75-origin.y];
          f.bar(edge(.34+j*.075),foot,.21,0xc9cdc8);
          lot(q,0)(0,v,y(q)+.78,1.92,1.06,1.51,stone);
        }
      }
    }
  }

  if(heping){
    hepingRivers.forEach(([a,b],i)=>river(a,b,i));
    hepingRoads(api,{lot,paint,concrete,beam});
    flush();
    return;
  }
  northRivers.forEach(([a,b],i)=>river(a,b,i));
  baimiBridge();
  viaduct(9470,10408,s=>(s-9884)*.373,s=>20.8-4.9*smooth(10055,10408,s),false);
  flush();
}
