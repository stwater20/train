'use strict';
// The west entrance, east entrance and former storehouses are separate places.
// Reference photos: commons.wikimedia.org/wiki/File:Yilan_station_20240111.jpg
// and File:YilanStation_Back.jpg. The foliage on the arcade is drawn here.
// Warehouse construction: tcmb.culture.tw/zh-tw/detail?id=132501&indexCode=Culture_Place
function yilanCity(api){
  const {T,scene,tex,M,batch,facade,tree,shrub,box,ribbon}=api;
  const {lot,flush}=touristLots(api),pools=[];
  const origin=STATIONS.find(st=>st.name==='宜蘭').pos;
  const crossing=origin-453;
  // Preserve the same houses and vegetation on arrival and departure.
  const citySeed=s=>s-origin+14700;
  const at=origin-91,f=lot(at,0),angle=-fr(at).th;
  const sand=0xcac0a9,ivory=0xe8e1cc,granite=0x867f73,stone=0x929796;
  const brick=0xa66046,iron=0x404d52,slate=0x404c55,ink=0x263036;
  const glass=0x42606a,bronze=0x806441;
  const panel=(g,m,x,y=0,a=0,side=1)=>{
    const mesh=new T.Mesh(g,m);
    mesh.position.copy(f.point(a,x,y));
    mesh.rotation.y=angle+side*Math.PI/2;
    mesh.receiveShadow=true;scene.add(mesh);R3x.yilanTiles.push([mesh,origin-580,origin+300]);
    return mesh;
  };
  function facing(map,night=0x181818){
    const mat=new T.MeshLambertMaterial({map,emissiveMap:map,side:T.DoubleSide});
    mat.onBeforeRender=()=>mat.emissive.setHex(ENV.key==='night'?night:ENV.key==='dusk'?0x302725:0x101010);
    return mat;
  }
  // The LED on the tower follows the simulated station clock, including
  // time jumps in sightseeing mode. Redraw only when the minute changes.
  function clock(x,y,side,w,a=0){
    const screen=tex(192,60,()=>{}),c=screen.image.getContext('2d');
    const mat=new T.MeshBasicMaterial({map:screen,toneMapped:false});
    const display=panel(new T.PlaneGeometry(w,w/3.2),mat,x,y,a,side);
    let minute=-1;
    display.onBeforeRender=()=>{
      const now=Math.floor((BASE_CLOCK+S.t)/60);
      if(now===minute)return;
      minute=now;
      c.fillStyle='#201e19';c.fillRect(0,0,192,60);
      c.shadowColor='#ff6721';c.shadowBlur=4;c.fillStyle='#ffc349';
      c.textAlign='center';c.font='bold 54px monospace';
      c.fillText(fmtClock(BASE_CLOCK+S.t).slice(0,5),96,50);
      c.shadowBlur=0;screen.needsUpdate=true;
    };
  }
  const sign=facing(tex(512,128,(c,w,h)=>{
    c.fillStyle='#f1eee2';c.fillRect(0,0,w,h);
    c.fillStyle='#153250';c.textAlign='center';c.font='bold 76px sans-serif';
    c.fillText('宜 蘭 車 站',w/2,77);
    c.font='bold 37px serif';c.fillText('Yilan Station',w/2,118);
  }),0xd9c9a7);
  // A speckled brick forecourt at platform level, stepping down to taxis.
  const pavers=new T.MeshLambertMaterial({map:tex(256,256,(c,w,h)=>{
    c.fillStyle='#b69b84';c.fillRect(0,0,w,h);
    const colors=['#9d5940','#b77654','#9c5444','#ac634a','#b07554','#a86549'];
    for(let j=0;j<16;j++)for(let i=-1;i<8;i++){
      c.fillStyle=colors[Math.floor(rnd(i+17*j+29)*6)];
      c.fillRect(32*i+(j%2)*16,16*j,31,15);
    }
    for(let i=0;i<1800;i++){
      c.fillStyle=i%2?'#fff6b633':'#421a232f';
      c.fillRect(rnd(i)*w,rnd(i+73)*h,2,1);
    }
  },true)});
  // Trees and flowers in sunset colours, painted across the arch spandrels.
  function forest(c,w,h){
    const g=c.createLinearGradient(0,0,w,h);
    ['#285540','#a8af62','#246652','#416548','#d68955','#334d46'].forEach((v,i)=>g.addColorStop(i/5,v));
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<23;i++){
      const x=rnd(i+312)*w,lean=75*(rnd(i+109)-.5);
      c.strokeStyle=i%2?'#2a3735a6':'#d3bc8090';c.lineWidth=2+14*rnd(i+338);
      c.beginPath();c.moveTo(x,h);c.quadraticCurveTo(x+lean,h*.48,x+lean*1.3,-3);c.stroke();
      for(const d of [-1,1]){
        c.lineWidth=1.7+4*rnd(i*d+73);c.beginPath();
        c.moveTo(x+lean*.71,h*.61);c.quadraticCurveTo(x+lean+d*18,h*.32,x+d*85,h*.19);c.stroke();
      }
    }
    const leaves=['#c3b961','#b85a2a','#a2b349','#345c3c','#c79a5c','#46826e','#276256','#547243'];
    for(let i=0;i<74;i++){
      const u=rnd(i+611)*w,v=i%3===2?h-40*rnd(i+189):75*rnd(i+103);
      for(let j=0;j<42;j++){
        const k=i*42+j,t=k*2.369,r=47*rnd(k+4);
        c.fillStyle=leaves[(i+(j%5===1?1:0))%leaves.length];
        c.globalAlpha=.52+.46*rnd(k-7);
        c.beginPath();c.ellipse(u+Math.sin(t)*r,v+Math.cos(t)*r*.87,3+9*rnd(k+91),1+4*rnd(k),t,0,Math.PI*2);c.fill();
      }
    }
    c.globalAlpha=1;
  }
  const mural=facing(tex(768,256,forest),0x705846);
  // Reflections, timber door panels and backlit departure boards behind
  // the arcade. Use one texture for the three entrances.
  const lobby=facing(tex(768,160,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    ['#171f22','#3f5858','#263b44','#889590'].forEach((col,i)=>g.addColorStop(i/3,col));
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<3;i++){
      const m=128+i*256;
      c.fillStyle='#1e2a2a';c.fillRect(m-87,30,174,109);
      c.fillStyle='#b49468';c.fillRect(m-60,126,120,13);
      for(let j=-2;j<=2;j++){
        c.fillStyle='#cbd2b3';c.fillRect(m+j*29-12,45,25,53);
        c.fillStyle='#785740';c.fillRect(m+j*29-12,100,25,24);
        c.fillStyle='#43666a';c.fillRect(m+j*29-9,53,19,7);
        c.fillStyle='#898372';c.fillRect(m+j*29-9,67,19,22);
      }
      c.fillStyle='#ded2a2';c.fillRect(m-98,19,196,3);
      c.fillStyle='#193b40';c.fillRect(m-70,23,140,26);
      c.fillStyle='#ffedca';c.textAlign='center';c.font='bold 17px sans-serif';c.fillText(['售票處','進站　Entrance','旅客服務'][i],m,43);
      for(let j=-5;j<=5;j++){
        c.fillStyle=j%3?'#17282988':'#99b2b64f';c.fillRect(m+j*24-11,55,22,100);
      }
    }
    c.fillStyle='#3b3b33';c.fillRect(0,h-5,w,5);
  }),0xc7946a);
  function arcade(){
    const step=5.72,r=2.51,spring=1.84;
    panel(new T.PlaneGeometry(17.28,3.6),lobby,27.42,1.86);
    for(let i=-6;i<=6;i++){
      f(i*1.43,27.55,1.78,.07,.22,3.39,sand);
      if(i%2===0)f(i*1.43,27.57,.98,1.32,.13,.084,sand);
    }
    f(0,27.54,3.52,17.28,.13,.1,ivory);
    const wall=new T.Shape();
    wall.moveTo(-8.8,0);
    for(const a of [-step,0,step]){
      wall.lineTo(a-r,0);wall.lineTo(a-r,spring);
      wall.absarc(a,spring,r,Math.PI,0,true);wall.lineTo(a+r,0);
      // The pale stone reveals have depth and cast a shadow into the entrance.
      for(let i=0;i<18;i++){
        const t=(i+.5)*Math.PI/18;
        f(a+Math.cos(t)*r,32.1,spring+r*Math.sin(t),.465,1.27,.183,ivory,'box',0,t+Math.PI/2);
      }
      for(const d of [-1,1])f(a+d*r,32.1,spring/2,.18,1.27,spring,ivory);
      f(a,29.9,4.43,3.6,.15,.12,0xffe7a6,'arch');
      pools.push([at+a,33,9,17,.096,0xffb169]);
    }
    wall.lineTo(8.8,0);wall.lineTo(8.8,5.45);wall.lineTo(-8.8,5.45);wall.closePath();
    const g=new T.ExtrudeGeometry(wall,{depth:.85,bevelEnabled:false,curveSegments:14});
    const uv=g.getAttribute('uv');
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/17.6+.5,uv.getY(i)/5.45);
    panel(g,mural,31.79).castShadow=true;
    f(0,29.64,5.55,18.18,6.77,.31,granite);
    f(0,29.64,5.79,18.49,6.9,.175,ivory);
    f(0,32.95,4.99,17.75,.14,.14,bronze);
    for(const d of [-1,1]){
      for(const a of [2.86,8.42]){
        f(d*a,32.83,1.67,.115,.17,1.3,bronze);
        f(d*a,32.91,1.68,.072,.078,1.03,0xf5dfbb,'arch');
      }
    }
    for(const a of [-8.42,-2.86,2.86,8.42])f(a,32.16,.4,.85,1.36,.8,sand);
  }
  function entrance(){
    // The single pyramidal roof is set back from the three-arched portico.
    f(0,20,3.98,59,12.7,8.32,brick);
    for(const [y,w,h,c] of [[.32,13.1,.64,granite],[4.51,14.5,.22,slate],[4.69,14.6,.16,sand],
      [8.03,13.2,.36,sand],[8.37,13.49,.32,ivory],[8.59,13.69,.12,slate]])f(0,20,y,59.6,w,h,c);
    for(const d of [-1,1]){
      const x=20+d*6.42;
      for(let i=-7;i<=7;i++){
        const a=i*3.81;
        if(Math.abs(i)<=2&&d>0)continue;
        for(const y of [2.31,6.29]){
          f(a,x,y,3.17,.15,2.66,ivory);
          f(a,x+d*.083,y,3.02,.12,2.45,i%3===0?0x34434b:glass,i%3===0?'box':'arch');
          f(a,x+d*.17,y+.39,3.05,.058,.073,sand);
          for(const j of [-1,0,1])f(a+j*.746,x+d*.17,y,.07,.055,2.51,ivory);
        }
        f(a+1.897,x+d*.11,4.3,.32,.31,7.3,brick);
      }
      f(0,20+d*6.96,1.75,19.3,.4,3.5,ink);
      for(let j=-4;j<=4;j++){
        f(j*2,20+d*7.19,1.65,1.93,.09,2.91,0x485652,'arch');
        f(j*2,20+d*7.28,2.69,1.98,.13,.14,ivory);
      }
      for(const a of [-19.42,19.42]){
        f(a,x+d*.91,3.81,20.97,2.55,.17,slate,'box',-d*.14);
        for(let j=-2;j<=2;j++)f(a+j*4.89,x+1.92*d,1.8,.27,.27,3.6,brick);
      }
    }
    for(const d of [-1,1]){
      f(0,20+d*4,8.9,56,8.19,.2,0x645453,'box',-d*.123);
      for(let j=-13;j<=13;j++)f(j*2,20+d*4,9.02,.057,8.16,.047,0x927d66,'box',-d*.123);
    }
    f(0,20,9.43,56.4,.22,.25,slate);
    f(0,24,8.15,13.7,8.5,3.55,brick);
    f(0,24,9.91,14.3,8.93,.37,granite);
    f(0,24,10.13,14.41,9.09,.14,ivory);
    f(0,24.88,10.78,7.97,8.19,4.28,0x9f8e76);
    for(let j=-2;j<=2;j++){
      f(j*1.46,20.72,10.61,1.15,.19,.69,glass,'arch');
      for(const d of [-1,1])f(d*4.01,24.88+j*1.5,11.62,.17,1.12,1.26,j%2===0?glass:iron,'arch');
    }
    for(const y of [10.27,11,12.93]){
      f(0,24.88,y,8.29,8.42,.18,granite);
      f(0,24.88,y+.13,8.38,8.49,.071,ivory);
    }
    panel(new T.PlaneGeometry(13.71,3.72),mural,28.27,7.76);
    const center=new T.PlaneGeometry(7.96,3.06),uv=center.getAttribute('uv');
    // Continue the trees across the projecting face at the same scale.
    for(let k=0;k<uv.count;k++)uv.setXY(k,.5+(uv.getX(k)-.5)*7.96/13.71,.23+uv.getY(k)*.77);
    panel(center,mural,29,8.64);
    for(const d of [-1,1]){
      const x=24.88+d*4.34;
      panel(new T.PlaneGeometry(7.39,1.84),sign,x,11.78,0,d);
    }
    f(0,24.88,13.46,6.32,6.3,.96,granite);
    const tower=new T.ConeGeometry(4.76,2.97,4);
    tower.rotateY(Math.PI/4);
    panel(tower,new T.MeshLambertMaterial({color:0x9e4932,flatShading:true}),24.88,15.36,0,0).castShadow=true;
    for(const d of [-1,1])for(const j of [-1,1])
      f.bar([j*3.38,24.88+d*3.38,13.91],[0,24.88,16.94],.135,0xd1865d);
    for(let i=1;i<9;i++){
      const size=3.382*(1-i/9),h=13.862+i*2.97/9;
      for(const d of [-1,1]){
        f(0,24.88+d*size,h,2*size,.05,.069,0x854330);
        f(d*size,24.88,h,.05,2*size,.069,0x854330);
      }
    }
    f(0,28.54,13.57,3.52,.79,1.29,iron);
    clock(28.949,13.57,1,3.27);
    arcade();
    f.board(0,12.56,4,7.4,.97,'宜蘭車站　Yilan','#174745','#fdfcf0');
  }
  function eastHall(){
    // Recessed entrances and scalloped eaves of the Linsen Road building.
    const e=lot(at+11,-19);
    e(0,0,4.04,38.8,12.3,8.36,stone);
    e(0,0,.26,39.25,13,.59,iron);
    for(const d of [-1,1]){
      const z=d*6.2;
      for(let k=-7;k<=7;k++){
        const a=2.47*k;
        e(a,z,5.7,1.69,.22,2.6,glass,k%3?'box':'arch');
        for(const y of [5.32,6.32])e(a,z+.14*d,y,1.71,.063,.091,ivory);
        e(a,z+.13*d,5.77,.087,.06,2.75,iron);
        e(a,z,2,1.81,.16,3.54,ink);
        e(a,z+.079*d,1.68,1.64,.08,2.77,glass,'arch');
      }
      for(const a of [-13,13]){
        e(a,z+d*1.17,3.54,12.2,3,.46,stone);
        for(const j of [-1,0,1])e(a+5.7*j,z+d*2,1.78,.64,.58,3.56,stone);
      }
      for(const y of [7.92,8.28]){
        e(0,z+d*(y-7.86),y,39.86+(y-8)*1.4,1.62,.42,granite);
        e(0,z+d*(y-7.76),y+.29,40+(y-8)*1.4,1.74,.17,sand);
      }
    }
    e(0,0,8.29,39.5,13.62,.39,stone);
    e(0,6.6,5,12.27,1.04,2.4,0x576867);
    e(0,7.67,8.76,13.27,3.91,.63,stone);
    for(const a of [-5.68,-2.8,2.8,5.68])e(a,8.19,4.23,.72,.89,8.51,stone);
    for(let k=-9;k<=9;k++)e(k*.596,7.2,5,.052,.12,2.17,sand);
    for(let i=0;i<5;i++)e(0,7.23,4.14+.43*i,11.16,.07,.055,sand);
    clock(-26.5,4.98,-1,3.05,11);
    panel(new T.PlaneGeometry(9.03,2.25),sign,-28.65,9.84,11,-1);
    for(const a of [-4,-2,0,2,4])e(a,9.5,9.97,.11,.12,2.18,iron);
    for(const a of [-11,11]){
      e(a,11,.38,9,2,.75,granite);
      for(let n=-2;n<=2;n++)shrub(at+11+a+n*1.65,-30,.68,1.33,1.14,43+n+a);
    }
    for(let j=-8;j<=8;j++){
      const q=j*2.32;
      e(q,6.48,7.46,.47,.23,.47,sand,'box',0,.785);
      if(j%2===0)e(q,6.49,5.04,.23,.27,3.92,granite);
    }
    e.board(0,-6.41,5.02,6.37,1.04,'後站　East Exit','#254343','#eeeece');
    pools.push([at+11,-29,22,13,.102,0xbceedf]);
  }
  function sheds(){
    // The restored warehouses sit north of the station along Yixing Road.
    for(let k=0;k<3;k++){
      const s=origin-254+35*k,d=lot(s,24);
      d(0,0,2.61,30,12.5,5.65,k===2?0x945b43:0xb4a992);
      d(0,0,.31,30.42,12.9,.72,granite);
      for(let j=0;j<8;j++)d(0,0,5.31+j*.253,29.97,12.47-(j+.1)*1.53,.265,0x997454);
      for(const x of [-1,1]){
        d(0,x*3.46,6.3,31.86,7.42,.25,slate,'box',-x*.34);
        d(0,x*6.95,5.12,31.9,.18,.27,iron);
        for(let j=-3;j<=3;j++){
          const a=j*4.14;
          d(a,x*6.32,2.05,3.17,.27,3.66,j%2?0x564f46:ink);
          d(a,x*6.52,2.11,2.93,.17,3.45,j%2?0x685e4e:glass,j%2?'box':'arch');
          for(let i=-2;i<=2;i++)d(a+i*.53,x*6.64,2.04,.065,.085,3.53,j%2?0x574c41:iron);
          d(a,x*6.65,3.12,3.28,.08,.14,iron);
          d(a,x*6.29,4.46,3.76,.23,.37,0x503d31);
        }
        for(let j=-13;j<=13;j++)d(j*1.16,x*3.45,6.47,.094,7.44,.084,0x656868,'box',-x*.34);
        d.bar([x*15.27,-6.9,5.13],[x*15.27,0,7.7],.26,iron);
        d.bar([x*15.27,6.9,5.13],[x*15.27,0,7.7],.26,iron);
      }
      d(0,0,7.69,32.6,.36,.28,0x837466);
      d(0,-7.53,4.03,30.82,2.55,.15,0x625d55,'box',.23);
      if(k===1)d.board(0,-6.63,4.61,5.7,.82,'宜蘭行口','#453b30','#fff0bf');
      for(let j=-1;j<=1;j++){
        pools.push([s+j*9,16,13,8,.1,0xffb96b]);
        d(j*9,-7.8,3.67,2.6,.25,.11,0xffda92,'arch');
      }
    }
  }
  function vehicle(s,x,c,bus=false){
    const b=lot(s,x),d=bus?5.88:2.17;
    b(0,0,bus?1.67:.66,2*d,bus?2.46:1.83,bus?2.55:.74,c);
    b(-.19,0,bus?2.12:1.17,bus?11.7:2.55,bus?2.49:1.62,bus?.98:.67,0x2a454e);
    b(-.19,0,bus?2.93:1.52,bus?12.02:2.6,bus?2.53:1.62,.11,bus?ivory:c);
    if(bus){
      for(let i=-4;i<=4;i++)b(i*1.25,0,2.05,.083,2.55,1.17,slate);
      b(.15,0,1.28,11.66,2.52,.44,0x2f7d78);
      b(0,0,3.17,3.24,1.71,.39,stone);
    }else{
      b(-.31,0,1.66,.56,.46,.24,0xfdf2ca,'arch');
      b(-.4,0,1.19,.12,1.69,.65,c);
    }
    for(const j of [-1,1]){
      for(const q of [-1,1])b(j*d*.68,q*(bus?1.18:.85),bus?.57:.39,bus?1:.63,bus?1:.63,.23,ink,'round',1.57);
      b(d, j*.61,bus?.87:.64,.074,.35,.16,0xf6e7ba,'arch');
      b(-d,j*.62,bus?.88:.73,.08,.36,.18,0xb92c17,'arch');
    }
  }
  function forecourt(){
    ribbon(origin-290,origin+42,6,[[13,.062],[49,.062]],pavers,{u:.32,v:.32});
    ribbon(origin-142,origin-10,6,[[-43,.063],[-11,.063]],new T.MeshLambertMaterial({color:0xbdb7a8}));
    // The rail crossing built in render3d.js stops at +/-22 m. Extend it
    // through both intersections without covering the gates or stop lines.
    for(const [x,w] of [[54,12],[-48,13]]){
      const edge=Math.sign(x);
      ribbon(crossing-4,crossing+4,2,[[edge*22,.06],[x,.081],[edge*163,.081]],M.asphalt);
      ribbon(crossing-.12,crossing+.12,.24,[[edge*22,.07],[x-edge*(w/2+2),.09]],M.yellow);
      for(let i=-4;i<=4;i++)box(crossing+i*.81,x-edge*(w/2+1.5),.1,2.19,.016,.36,ivory);
      const plot=lot(crossing,edge*.01);
      for(const d of [-1,1]){
        // Concrete drains, cabling and striped bases of the roadside poles.
        const near=Math.abs(x)-w/2;
        for(const [start,end] of [[12,near],[Math.abs(x)+w/2,162]]){
          const span=end-start,m=(end+start)/2;
          plot(d*4.36,m,.073,.67,span,.15,granite);
          plot(d*4.31,m,.156,.31,span,.018,iron);
          plot(d*5.51,m,.071,1.73,span,.23,0xb9b297);
          plot(d*6.42,m,.13,.14,span,.21,sand);
        }
        for(const r of [17,39,72,98,124,150]){
          plot(d*5.74,r,3.51,.21,.21,7.1,stone,'round');
          for(let j=0;j<5;j++)plot(d*5.74,r,.36+j*.4,.246,.246,.397,j%2?0xe3b449:ink,'round');
          plot.bar([d*5.74,r,6.14],[d*4.04,r,6.82],.095,stone);
          plot(d*3.72,r,6.81,.84,.41,.15,0xfde3b3,'arch');
          if(r<90)pools.push([crossing+d*3.74,edge*r,10,17,.129]);
        }
        for(let i=0;i<8;i++){
          const r=[15,22,30,39,63,72,81,93][i];
          tree(crossing+d*9.84,r*edge,.01,5.1+rnd(r+d)*4,r+d*501);
          shrub(crossing+d*7.5,r*edge,.04,2.63,1.13+rnd(r+17*d),r+d*40);
        }
        for(let j=0;j<7;j++)tree(crossing+d*(1+j*4),edge*(157+4*rnd(j)),0,9+6*rnd(j+d*5),291+j*d);
      }
      for(const [a,b] of [[origin-580,crossing-4],[crossing+4,origin+300]]){
        ribbon(a,b,6,[[x-w/2,.081],[x+w/2,.081]],M.asphalt);
        for(const d of [-1,1]){
          const u=x+w/2*d;
          ribbon(a,b,6,[[u-.14,.088],[u+.14,.088]],M.white);
          ribbon(a,b,6,[[u+d*.26,.02],[u+d*.26,.2],[u+d*2.42,.2]],M.concrete);
        }
        for(let s=a+4;s<b-4;s+=8)box(s,x,.092,.15,.016,3.9,ivory);
      }
      for(let i=-6;i<=6;i++)box(at+i*.77,x,.105,w-.94,.017,.37,ivory);
      for(let i=-1;i<=1;i++)vehicle(at-26+i*6,x-edge*(w/2-1.5),0xe7a622);
      for(let j=-1;j<=1;j++){
        const s=at+24*j;
        for(const d of [-1,1]){
          const q=s+d*15;
          if(Math.abs(q-at)<11)continue;
          const x0=x>0?44:-40.5;
          const p=lot(q,x0);
          p(0,0,2.3,.15,.15,4.6,iron,'round');
          p(0,0,.45,.31,.31,.89,slate,'round');
          for(const l of [-1,1]){
            p.bar([0,0,3.67],[l*.83,0,4.4],.082,iron);
            p(l*.83,0,4.47,.47,.45,.47,0xffdeb0,'arch');
            p(l*.83,0,4.78,.58,.59,.14,ink,'taper');
          }
          pools.push([q,x0,12,14,.12]);
        }
      }
    }
    for(const d of [-1,1]){
      for(const dx of [37,44]){
        f(d*22,dx,.21,17.2,2.51,.34,sand);
        f(d*22,dx,.416,16.81,2.19,.086,0x70783c);
        for(const a of [16.8,22,28.8]){
          tree(at+d*a,dx,.42,7.5+rnd(a+d+dx)*3,a+d+dx);
          shrub(at+d*a,dx,.4,1.55,1.1,d*a);
        }
      }
      for(const a of [17.9,24.6]){
        f(d*a,39,.31,.13,.91,.59,iron);
        for(let j=-2;j<=2;j++)f(d*a,39+j*.168,.68,2.23,.153,.091,0x9f6638);
      }
      for(const a of [2.8,8.9]){
        f(a*d,34,.5,.78,.79,.9,ivory,'taper');
        shrub(at+a*d,34,.88,.69,1.16,a+d);
      }
    }
    // Coach stands line the east side of the rear plaza.
    for(const a of [26,42])vehicle(at+a,-36.84,ivory,true);
  }
  function blocks(){
    // Long townhouses and their corrugated lean-tos, interspersed with
    // taller blocks at the rear. Share the simulator's night window maps.
    const groups=new Map(),colors=[0xe2d5bb,0xdfe2da,0xd7c6b3,0xcbc3b4,0xafa69a];
    function house(s,x,n,w,depth,k){
      if(!groups.has(n))groups.set(n,[]);
      const h=n*(2.9+.71*rnd(k+87)),d=Math.sign(x);
      groups.get(n).push({s,lat:x,h:h/2-.15,sx:depth,sy:h+.3,sz:w,c:colors[Math.floor(rnd(k)*5)]});
      box(s,x,h,depth+.14,.2,w+.19,stone);
      if(n>3){
        box(s+w*.34,x-d*1.87,h+.86,2.4,1.71,2.74,0xb2a998);
        box(s+w*.34,x-d*1.87,h+1.73,2.55,.2,2.87,0x817f6d);
        box(s+w*.26,x-d*1.59,h+2.92,.077,2.41,.08,iron);
      }
      if(rnd(k+26)>.25){
        box(s-1,x+d*.64,h+.71,3.1,1.32,w*.32,0xbab7a4);
        box(s-1,x+d*.64,h+1.41,3.42,.16,w*.34,slate);
      }
      if(Math.abs(x)<40){
        const edge=x-d*depth/2;
        box(s,edge-d,2.88,2.23,.19,w+.09,k%3?0x788a86:0x865a47,d*.2);
        box(s,edge-d*2,2.69,.14,.14,w+.12,ivory);
        box(s,edge-d,.062,2.28,.15,w+.09,stone);
        for(let i=0;i<3;i++)box(s+(i-1)*w*.46,edge-d*1.96,1.36,.14,2.7,.14,ivory);
        box(s,edge-d*3.63,.48,.23,1.12,w+.41,granite);
        for(let i=0;i<2;i++)shrub(s+(i-.5)*w*.6,edge-d*4.77,.08,2.67,1.1+rnd(k+i),k+19*i);
      }
    }
    for(const side of [-1,1]){
      for(let s=origin-563;s<origin+290;s+=15){
        if(Math.abs(crossing-s)<20)continue;
        const k=citySeed(s)+72*side;
        const front=side<0?s<origin-152||s>origin-4:s<origin-297||s>origin+49;
        if(front&&rnd(k)>.18)house(s,side*(25+rnd(k+6)*5),rnd(k+20)>.53?3:5,11.96+2.5*rnd(k+35),11,k);
        if(front&&rnd(k*3)>.48)tree(s+7,side*15.3,0,5+6*rnd(k+11),k);
        if(front){
          tree(s+3,side*37,.05,6.2+4.1*rnd(k*4),k*6);
          shrub(s,side*38,.05,3.4,.72+rnd(k*9),k*10);
        }
        if(!front&&side>0&&Math.abs(s-at)>37){
          tree(s,43,.085,7+rnd(k+1)*6,k);
          shrub(s,40.55,.009,2.7,1.34,k);
        }
        if(!front&&side<0&&Math.abs(s-at)>36)tree(s,-14,0,6.6+6*rnd(k+2),k);
      }
      for(const [a,b] of [[origin-580,crossing-6],[crossing+6,origin-291],[origin+50,origin+300]]){
        const x=side*(side<0?12:14);
        ribbon(a,b,6,[[x-.13,-.21],[x-.13,.54],[x+.13,.54],[x+.13,-.21]],M.concrete,{caps:true});
        for(let s=a+2;s<b;s+=6){
          box(s,x,.45,.38,1.12,.38,stone);
          if(rnd(citySeed(s)*side)>.34)shrub(s+1.54,x-side*1.2,.02,1.65,.92+rnd(citySeed(s)),citySeed(s));
        }
      }
      for(let s=origin-565;s<origin+281;s+=23){
        if(Math.abs(s-crossing)<26||Math.abs(s-at)<42)continue;
        const k=citySeed(s)*side;
        house(s,side*(74+4*rnd(k)),rnd(k+84)>.41?5:3,20.73,15,k);
        if(rnd(k+77)>.48)house(s+1,side*(102+23*rnd(k+88)),rnd(k+988)>.44?9:5,21,19,k+100);
        tree(s-5,side*63,0,7+5*rnd(k+421),k+4);
      }
    }
    const g=new T.BoxGeometry();
    for(const [n,plots] of groups)batch(g,facade(n),plots,875,true);
  }
  entrance();eastHall();sheds();forecourt();blocks();
  yilanPools(api,pools);
  flush();
}
