'use strict';
// Smooth ground under the track, falling away towards the sea on coastal runs.
function islandGround({T,scene,M,ribbon,S0,S1,tex}){
  if(SHENAO)return shenaoGround({T,scene,M,ribbon,S0,S1,tex});
  ribbon(S0,S1,9,[[-330,-.07],[-28,-.07],[ROUTE.coast?22:330,-.07]],M.ground,{u:1/160,v:1/160});
  for(const d of [-1,1])ribbon(S0,S1,5,d<0?[[-11,.01],[-2.5,.01]]:[[2.5,.01],[11,.01]],M.grass,{u:.23,v:.23});
  if(!ROUTE.coast)return;
  const waves=tex(512,512,(ctx,w,h)=>{
    ctx.fillStyle='#408ca0';ctx.fillRect(0,0,w,h);
    for(let i=0;i<1650;i++){
      ctx.fillStyle=['#64c1c877','#33789199','#abdbe966','#d5f2ff77'][i%4];
      ctx.fillRect(w*rnd(i),h*rnd(i+731),.5+1.5*rnd(i+31),4+18*rnd(i+64));
    }
  },true);
  M.sea=new T.MeshLambertMaterial({map:waves,side:T.DoubleSide});
  const shore=new T.MeshLambertMaterial({color:0x8a8673,side:T.DoubleSide});
  if(SOUTH_LINK){
    // Widen the coast only where station yards extend beyond the normal shoreline.
    for(const [a,b,w] of [[S0,80,34],[END-305,S1,70]]){
      ribbon(a,b,5,[[21.85,-.08],[w,-.08]],M.ground,{u:1/160,v:1/160});
      ribbon(a,b,5,[[w,-.08],[w+6,-4.15]],shore,{caps:true});
    }
  }
  ribbon(S0,S1,5,[[21.9,-.07],[27,-4.15]],shore);
  ribbon(S0,S1,5,[[26,-4],[145,-4],[300,-4]],M.sea,{u:.037,v:.021});
  // A continuous horizon beyond the curved foreshore.
  const water=new T.Mesh(new T.PlaneGeometry(7400,END+5600),M.sea.clone());
  water.material.map=waves.clone();water.material.map.repeat.set(176,210);water.material.map.needsUpdate=true;
  water.rotation.x=-Math.PI/2;water.position.set(0,-5.4,-END/2);scene.add(water);
}
function islandLandscape({batch,T,scene,tex,box,lamp,tree,shrub,ribbon,M,facade}){
  if(SHENAO)return shenaoLandscape({batch,T,scene,tex,box,lamp,tree,shrub,ribbon,M,facade});
  const {id,kind}=ROUTE.journey;
  const flat=!ROUTE.mountain;
  const field=id==='chishang'||id==='shalun'||id==='beimen';
  const built=id==='liujia'||id==='chengzhui';
  const clear=s=>!STATIONS.some(st=>s>st.pos-PL-55&&s<st.pos+58)&&!CROSSINGS.some(p=>Math.abs(s-p)<17);
  // A backdrop in world space stays continuous across reverse curves.
  for(const d of [-1,1]){
    if(ROUTE.coast&&d===1)continue;
    for(const layer of [0,1,2]){
      const points=[],indices=[],colors=[],tone=new T.Color();
      const height=(built||id==='shalun'||id==='beimen'?18:flat?42:144)*(layer+1)*.66;
      for(let i=0;i<(END+4300)/56;i++){
        const s=i*56-2000, f=fr(s), j=i*2;
        const offset=(flat?355:640)+layer*470+36*Math.sin(s*.007);
        const h=height*(.86+.2*Math.cos(s*.0033+layer)+.18*Math.sin(s*.0081+d+layer*3)+.086*rnd(i+d+layer));
        const y=f.y+(flat?0:-75),z=f.z+Math.min(0,s-PMIN)*-1-Math.max(0,s-PMAX);
        points.push(f.x+d*(offset*.4),y-(flat?7:188),z,f.x+d*offset,y+h,z);
        tone.setHex([0x315348,0x49666b,0x6e8994][layer]).multiplyScalar(.79+rnd(i+layer)*.3);
        colors.push(tone.r*.51,tone.g*.61,tone.b*.7,tone.r,tone.g,tone.b);
        if(i)indices.push(j-2,j,j-1,j,j+1,j-1);
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(points,3));
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
      scene.add(new T.Mesh(g,(R3x.plainsArt||R3x.valleyArt)?.islandRidge||new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})));
    }
  }
  if(flat){
    for(const edge of [-534,END+665]){
      for(let j=-15;j<=15;j++){
        if(ROUTE.coast&&j>3)continue;
        tree(edge+51*rnd(j),j*5,0,12+14*rnd(j+edge),j);
        tree(edge+115+18*rnd(j),j*5,0,23+9*rnd(j*3),j+2);
      }
    }
    for(let s=-240;s<END+350;s+=17)for(const d of [-1,1]){
      if(SOUTH_LINK&&STATIONS.some(st=>s>=st.pos-255&&s<=st.pos+65))continue;
      if(id==='neiwan'&&d>0&&Math.abs(s-(END-283))<58 || id==='jiji'&&d<0&&Math.abs(s-(END-236))<48)continue;
      const k=s+d*8;
      if(d>0&&ROUTE.coast){
        if(s%3===0)box(s,23,-1.25,3.4,2.2,5+rnd(k)*4,0x63675d,rnd(k)*.8);
        continue;
      }
      const x=d*(32+rnd(k)*35);
      if((built||!clear(s))&&rnd(k+71)>.34){
        const h=4+rnd(k+18)*(built?17:5);
        box(s,x,h/2,10,h,12,0xc7bfb1);
        box(s,x,h,10.5,.33,12.5,0x465557);
        for(let y=2;y<h;y+=3)box(s,x-d*5.03,y,.2,1.1,9,0x365062);
      }else{
        tree(s,x,0,6+rnd(k+3)*8,k);
        if(clear(s)&&rnd(k+146)>(field?.84:.45))tree(s,d*(22+rnd(k+87)*5),0,4+rnd(k)*6,k+1);
      }
    }
    if(field||id==='coast'||id==='jiji')for(const d of [-1,1]){
      if(ROUTE.coast&&d>0)continue;
      const palette=[0xadbc54,0xaebb69,0xb8b959,0x859d4f,0xbbad5b].map(color=>new T.MeshLambertMaterial({color}));
      for(let s=0;s<END;s+=54){
        if(id==='jiji'&&d<0&&Math.abs(s+27-(END-236))<75)continue;
        const land=palette[Math.floor(rnd(s+d)*5)];
        const side=d<0?[[-135,.036],[-21,.036]]:[[21,.036],[135,.036]];
        ribbon(s,s+53,6,side,land);
      }
    }
  }
  if(AL)forestStops({batch,tex,box,tree,shrub,lamp,ribbon,M,T,clear,kind});
}

// The main line is split at stations so a phone never has to load 71.6 km of forest.
function forestStops({batch,tex,box,tree,shrub,lamp,ribbon,M,T,clear,kind}){
  const petals=[];
  const wood=0x74432b,dark=0x402a24,eaves=0x343d42,cream=0xf3e3bd;
  // Timber waiting shelters, wall studs, glazed doors, shingles and station lamps.
  for(const [index,st] of STATIONS.entries()){
    const length=['北門','奮起湖','阿里山','沼平'].includes(st.name)?6:3;
    const s=st.pos-29,x=10.4;
    const roof=kind==='sakura'?0x754137:kind==='plain'?0x394845:eaves;
    box(s,x,.3,6.6,.55,length*3.1+.6,0x7a7163);
    box(s,x,2.04,4.8,3.06,length*3.1,wood);
    for(const side of [-1,1]){
      box(s,x+side*1.84,4.13,4,.26,length*3.1+2.1,roof,-side*.37);
      for(let k=0;k<7;k++)box(s,x+side*(k+.1)*.57,4.99-.22*k,.11,.09,length*3.1+2.1,0x62675d);
    }
    box(s,x,4.99,.31,.23,length*3.1+2.6,0x292d2a);
    for(let i=0;i<length;i++){
      const z=s+(i-(length-1)/2)*3.1;
      box(z,7.91,2.27,.14,1.94,2.93,cream);
      box(z,7.79,2.18,.12,1.84,2.49,i%3===0?0x6c5242:0x293e44);
      for(let j=-1;j<=1;j++){
        box(z+j*.84,7.69,2.18,.11,1.82,.07,wood);
        box(z,7.68,2.18+j*.63,.12,.085,2.49,dark);
      }
      box(z,6.96,2,.19,3.89,.21,wood);
      box(z,7.1,3.62,2.5,.22,3.15,dark,-.12);
      lamp(z+.64,7.11,3.35,.28,.19,.34,0xffd68a);
    }
    for(let n=0;n<9;n++){
      const q=s-12+n*3.7;
      box(q,5.9,.62,.13,1.04,.13,dark);
      for(const h of [.74,1.11])box(q,5.9,h,.09,.089,3.73,wood);
      if(n%3===0){
        box(q,6.22,1.52,.11,3.03,.11,0x36372d);
        lamp(q,6.22,3.12,.31,.49,.31,0xffe5a9);
        box(q,6.22,3.44,.54,.13,.54,eaves);
      }
    }
  }
  if(kind==='plain'){
    for(let s=380;s<1550;s+=76){
      box(s,15,2.3,8,4.6,48,0xc69d75);
      box(s,15,4.71,9,.36,50,0x566460);
      for(let k=-21;k<=21;k+=4)box(s+k,10.93,2.38,.16,3.8,3,0x57392e);
    }
  }
  if(['sakura','sun'].includes(kind)){
    for(let s=120;s<END;s+=17){
      if(!clear(s)||kind==='sun'&&s>1450)continue;
      const x=-5.6-rnd(s)*2;
      const h=3.7+1.2*rnd(s+34);
      box(s,x,h/2,.3,h,.31,0x483327);
      for(let j=-2;j<=2;j++){
        const r=1.28+rnd(s+j)*.73;
        const mesh=0xfffafa;
        box(s+j*.63,x+(rnd(s+j)-.5)*2,h-.84,.14,1.75,.14,wood,.39*j);
        petals.push({s:s+j*.84,lat:x+(rnd(s+j)-.5)*2,h:h+rnd(j+s),sx:r,sy:r*.79,sz:r,c:mesh});
      }
    }
  }
  if(petals.length){
    const bloom=tex(256,192,c=>{
      for(let i=0;i<48;i++){
        const x=30+196*rnd(i+8),y=42+88*rnd(i*18)+(x-128)**2*.002;
        c.strokeStyle='#644332';c.lineWidth=2;
        c.beginPath();c.moveTo(128,191);c.quadraticCurveTo(138,150,x,y);c.stroke();
      }
      for(let i=0;i<145;i++){
        const a=i*2.4,r=Math.sqrt(rnd(i*57+5)),x=128+107*r*Math.cos(a),y=94+65*r*Math.sin(a);
        for(let j=0;j<24;j++){
          const k=i*24+j;
          c.fillStyle=['#a05f84','#dc94ad','#e5acc1','#f6c6cc','#ffe6d3'][Math.floor(rnd(k+13)*3+(y<80?2:y<120?1:0))];
          c.beginPath();c.arc(x+31*rnd(k+5)-15,y+31*rnd(k+786)-15,1+5*rnd(k+223),0,Math.PI*2);c.fill();
        }
      }
    });
    batch(new T.PlaneGeometry(1.92,1.53),new T.MeshLambertMaterial({map:bloom,side:T.DoubleSide,alphaTest:.44}),
      petals.flatMap(p=>[0,1.57].map(r=>({...p,ry:r+rnd(p.s)*.9}))),360,true);
  }
  if(kind==='giant'||kind==='cedar'||kind==='logging'){
    for(let i=0;i<12;i++){
      const s=END-184-i*23.8, x=6.1+rnd(i)*1.5;
      if(!clear(s))continue;
      const r=1+rnd(i+15)*1.1;
      for(let j=0;j<9;j++){
        const a=2*Math.PI*j/9;
        box(s+r*Math.sin(a),x+r*Math.cos(a),9.4,.56,24,.71,j%2?0x644534:0x4e3528,.034*Math.cos(a));
        box(s+1.4*r*Math.sin(a),x+1.4*r*Math.cos(a),.48,.73,3.8,.87,0x553c29,.31*Math.cos(a));
      }
      tree(s,x,9,14,i);
    }
  }
  if(kind==='tea'||kind==='bamboo'||kind==='grove'){
    for(let s=64;s<END-85;s+=5){
      if(!clear(s))continue;
      if(kind==='tea'&&s%200<129){
        for(let row=0;row<6;row++){
          const x=-8-row*2;
          box(s,x,terrainH(s,x)+.55,1.56,1.04,5.04,row%2?0x739342:0x557337);
        }
      }else for(let j=0;j<4;j++){
        const x=-(5+rnd(s+j)*6),z=s+j*1.17,h=6+3*rnd(z);
        const base=terrainH(z,x);
        box(z,x,base+h/2,.12,h,.13,0x768647,.084*(rnd(s+j)-.5));
        shrub(z,x,base+h*.61,1.51,2.82,s+j);
      }
    }
  }
  if(['historic','logging','ridge','ravine','sun'].includes(kind)){
    const start=kind==='logging'?930:kind==='sun'?1500:Math.round(END*.37);
    const span=kind==='logging'?72:128;
    for(let z=start;z<start+span;z+=4)for(const d of [-1,1]){
      box(z,d*2.29,.27,1.05,.19,4.05,wood);
      box(z,d*2.68,.87,.12,1.28,.14,dark);
      for(const h of [.82,1.47])box(z,d*2.68,h,.1,.095,4.05,wood);
      for(let j=0;j<8;j++)box(z+j*.5-1.78,d*2.23,.39,.91,.062,.44,j%2?0x886141:0x76543b);
      if(z%8<4)box(z,d*2.81,1.16,.19,2.35,.18,dark);
    }
  }
  const tunnels={bamboo:[9530,9920,10390,10890,11430,11970,12430,12780],
    ravine:[630,1080,1440,1820,2250,2670,3160,3700],ridge:[3140,5020,7320],historic:[2880,5010,7300]};
  const bores=tunnels[kind]||[];
  if(!bores.length)return;
  const arch=[],inner=new T.MeshLambertMaterial({color:0x332e2c,side:T.DoubleSide});
  const rim=new T.MeshLambertMaterial({color:0x817665,side:T.DoubleSide});
  arch.push([-2.86,-.25]);
  for(let j=0;j<=12;j++)arch.push([-2.86*Math.cos(j*Math.PI/12),2.73+2.86*Math.sin(j*Math.PI/12)]);
  arch.push([2.86,-.25]);
  for(const [i,s] of bores.entries()){
    const end=s+(kind==='ridge'?458:88+i%3*47);
    ribbon(s,end,3,arch,inner);
    for(const a of [s,end]){
      ribbon(a-1.35,a+1.35,2,arch.map(([x,y])=>[x*1.1,y*1.08]),rim);
      for(const d of [-1,1])box(a,d*4,2.25,2.2,5.1,2.6,0x6b665b);
      box(a,0,5.99,9.8,.8,2.86,0x81786c);
      for(let i=-7;i<=7;i++){
        const theta=i*.207;
        box(a+(a===s?-1:1)*1.43,3.18*Math.sin(theta),2.73+3.18*Math.cos(theta),.67,.58,.5,i%3?0x99887a:0xad998a,-theta);
      }
      for(const d of [-1,1]){
        for(let j=0;j<5;j++)box(a,d*(5.45+j*1.2),1.9-j*.42,1.34,5-j*.59,7.8,0x555743);
        for(let j=0;j<11;j++)shrub(a+j*.71-3,d*(4.4+rnd(j)*3),3,1.9,3+rnd(j)*3,j*4);
      }
    }
    for(let q=s;q<end;q+=6){
      box(q,0,6.72,10,2.03,6.3,0x394d2f);
      for(const d of [-1,1])shrub(q,d*2.6,6.31,3.9,4+rnd(q)*4,q);
      if(q%24<6)lamp(q,-2.75,2.35,.09,.18,.32,0xffc98a);
    }
  }
}
