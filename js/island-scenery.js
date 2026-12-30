'use strict';
// Smooth ground under the track, falling away towards the sea on coastal runs.
function islandGround({T,scene,M,ribbon,S0,S1,tex}){
  if(isNorth)return northGround({T,scene,M,ribbon,S0,S1,tex});
  if(ROUTE.journey.id==='yilanSuao')return suaoGround({T,scene,M,ribbon,S0,S1,tex});
  if(ROUTE.journey.id==='yilanLuodong')return yilanSouthGround({T,scene,M,ribbon,S0,S1,tex});
  if(ROUTE.journey.id==='yilanPlain')return yilanPlainGround({T,scene,M,ribbon,S0,S1,tex});
  if(ROUTE.journey.id==='yilanWest')return yilanWestGround({T,scene,M,ribbon,S0,S1,tex});
  if(ROUTE.journey.chain==='yilan')return yilanGround({T,scene,M,ribbon,S0,S1,tex});
  if(SHENAO)return shenaoGround({T,scene,M,ribbon,S0,S1,tex});
  // The farm surface expects metres, not conventional 0..1 texture UVs.
  // Scaled UVs kept entire journeys in its first, urban 450 m.
  const field=!!M.ground.uniforms?.rice;
  const built=['liujia','chengzhui'].includes(ROUTE.journey.id);
  const base=built?M.grass:M.ground;
  ribbon(S0,S1,9,[[-330,-.07],[-28,-.07],[ROUTE.coast?22:330,-.07]],base,{fields:field&&!built,u:1/160,v:1/160});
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
  const beach=R3x.valleyArt?.kit?.surface(shenaoWater);
  ribbon(S0,S1,5,[[26,-4],[145,-4],[300,-4]],beach||M.sea,{fields:!!beach,u:.037,v:.021});
  // A continuous horizon beyond the curved foreshore.
  const water=new T.Mesh(new T.PlaneGeometry(7400,END+5600),M.sea.clone());
  water.material.map=waves.clone();water.material.map.repeat.set(176,210);water.material.map.needsUpdate=true;
  water.rotation.x=-Math.PI/2;water.position.set(0,-5.4,-END/2);scene.add(water);
}
function islandLandscape(api){
  if(isNorth)return northLandscape(api);
  if(ROUTE.journey.chain==='yilan'){
    if(ROUTE.journey.id==='yilanSuao')return suaoLandscape(api);
    if(ROUTE.journey.id==='yilanLuodong')return yilanSouthLandscape(api);
    if(ROUTE.journey.id==='yilanPlain')return yilanPlainLandscape(api);
    yilanTunnels(api);
    yilanLandmarks(api);
    yilanVillages(api);
    return yilanLandscape(api);
  }
  const {batch,T,scene,tex,box,lamp,tree,shrub,ribbon,M,facade}=api;
  if(SHENAO)return shenaoLandscape({batch,T,scene,tex,box,lamp,tree,shrub,ribbon,M,facade});
  const {id,kind}=ROUTE.journey;
  const flat=!ROUTE.mountain;
  // Anchor the landscape to this journey. Adjacent trips need not repeat
  // the same streets and trees at the same distance from the depot.
  const seed=[...id].reduce((value,c)=>(value*31+c.charCodeAt(0))%65521,0);
  const field=id==='chishang'||id==='shalun'||id==='beimen';
  const built=id==='liujia'||id==='chengzhui';
  const clear=s=>!STATIONS.some(st=>s>st.pos-PL-55&&s<st.pos+58)&&!CROSSINGS.some(p=>Math.abs(s-p)<17);
  // The mountain trips have their own ridge and cloud meshes.
  if(flat)for(const d of [-1,1]){
    if(ROUTE.coast&&d===1)continue;
    for(const layer of [0,1,2]){
      const points=[],indices=[],colors=[],tone=new T.Color();
      const height=({chishang:156,neiwan:105,jiji:112,south:137,coast:52,chengzhui:32}[id]||18)*(layer+1)*.66;
      for(let i=0;i<(END+4300)/56;i++){
        const s=i*56-2000, f=fr(s), j=i*2;
        const offset=(flat?355:640)+layer*470+36*Math.sin((s+seed)*.007);
        const h=height*(.86+.2*Math.cos(s*.0033+layer)+.18*Math.sin(s*.0081+d+layer*3)+.093*rnd(i+d+layer+seed)+.055*Math.cos(.024*s-d+layer)+.041*Math.sin(.05*s+seed));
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
    // Small towns and factories share window atlases. Keep the timber
    // landmarks in the inner strip and the fields beyond the last houses.
    const blocks=new Map(),cube=new T.BoxGeometry();
    const foothill=id==='neiwan'||id==='jiji';
    const dense=id==='liujia';
    const plots=field||id==='coast'||foothill;
    const walls=[0xd3bfad,0xeddcc7,0xc8c9c1,0xd9d8cc,0xadbdc1];
    function house(s,x,k,levels,office=false){
      const side=Math.sign(x),height=levels*3.32,w=10.6+rnd(k+981)*4.7,z=9+rnd(k+17)*3.2;
      const key=levels+(office?10:0);
      if(!blocks.has(key))blocks.set(key,[]);
      blocks.get(key).push({s,lat:x,h:height*.5-.08,sx:z,sy:height+.19,sz:w,c:walls[Math.floor(rnd(k+9)*walls.length)]});
      const street=x-side*(z*.5+1);
      if(levels<3&&rnd(k+18)>.36){
        const tile=rnd(k+371)>.51?0x905647:0x516874;
        for(const d of [-1,1])box(s,x+d*z*.25,height+.63,z*.54,.24,w+.83,tile,-d*.21);
        box(s,x,height+1.2,.29,.29,w+1.17,0x523f36);
      }else{
        box(s,x,height+.12,z+.51,.28,w+.55,0xd6d4c5);
        box(s-1.83,x,height+1.19,z*.46,2.15,w*.39,office?0x50636e:0xa2a099);
        box(s+3,x-1,height+1.04,1.57,1.82,1.57,0x979fa3);
        box(s+3,x-1,height+1.97,1.66,.12,1.66,0x56636a);
      }
      if(Math.abs(x)>70)return;
      const cap=[0x487e81,0x517069,0x965a43,0x485d70][Math.floor(4*rnd(s+3))];
      box(s,street,3.06,2.69,.24,w+.28,cap,-side*.11);
      for(const d of [-1,1])box(s+d*(w*.5-.25),street-side*.76,1.5,.23,3,.22,0xc5bca8);
      box(s,x,.034,z+6.3,.13,w+1.44,0x888780);
    }
    for(let s=-240;s<END+350;s+=19)for(const d of [-1,1]){
      if(SOUTH_LINK&&STATIONS.some(st=>s>=st.pos-255&&s<=st.pos+65))continue;
      if(id==='neiwan'&&d>0&&Math.abs(s-(END-283))<58 || id==='jiji'&&d<0&&Math.abs(s-(END-236))<48)continue;
      const k=s+d*8+seed;
      if(d>0&&ROUTE.coast){
        // Uneven rock armour, kept below the sight line to the horizon.
        for(let n=0;n<5;n++){
          const r=1.21+1.54*rnd(k+n),x=23.5+3*rnd(k-86+n);
          box(s+n*3.8,x,-.9-(x-23.5)*.58,r*1.46,1.3*r,1.5*r,0x696c61,.1+rnd(k-n*3),rnd(k+21+n));
        }
        continue;
      }
      const atStation=!clear(s), builtUp=atStation||built&&Math.sin(s*.0067+d+seed)>.07;
      // A narrow road, gutter and tree belt at the near edge of each lot.
      if(builtUp){
        const x=d*(38+3.7*rnd(k));
        box(s,d*26,.01,6.4,.081,19.12,0x70736e);
        box(s,d*29.3,.11,.39,.25,19.1,0xb3afa2);
        for(const o of [-6,3.5])box(s+o,d*26,.056,.13,.012,4.22,0xe7c97b);
        if(rnd(k+71)>.21)house(s,x,k,dense?4:1+(k%3===0?1:0));
        else tree(s,x,0,8+rnd(k+33)*4,k);
        if(s%2===0){
          box(s,d*23.1,3.65,.13,7.3,.13,0x78817d);
          box(s,d*24.1,7.22,2.02,.14,.15,0x566564);
          lamp(s,d*24.89,7.12,.87,.1,.26,0xffe4b3);
        }
        if(dense&&rnd(k+88)>.37)house(s,d*(79+13*rnd(s)),k+9,7,true);
      }else if(!built&&rnd(k+71)>(plots?.965:.9)){
        house(s,d*(54+14*rnd(k)),k,2);
      }
      if(!builtUp&&s%3===0){
        // Scattered windbreaks along the far bund, behind the farm plots.
        const u=d*(95+17*Math.sin(s*.0043+seed));
        const count=field?3:6;
        for(let j=0;j<count;j++)tree(s+j*7,u+d*rnd(k+j)*5,0,6+10*rnd(k+j*3),k-j);
        if(field&&rnd(k+314)>.68)house(s+31,u+d*12,k,1);
      }
      if(!builtUp&&rnd(k+44)>(field?.7:.24)){
        const x=d*(40+rnd(k)*37);
        for(let j=0;j<(foothill?4:2);j++)tree(s+4*j,x+j*d*3,0,7+rnd(k+j+3)*(foothill?13:7),k+51*j);
      }
      if(rnd(k+78)>(field?.55:.13)){
        const u=d*(21.2+rnd(k+916));
        if(!builtUp||rnd(k+17)>.61)tree(s,u,0,4+rnd(k)*6,k+1);
        for(let i=0;i<3;i++)shrub(s+4*i,u,0,1.5+rnd(k+i),1+1.6*rnd(i+k+8),k+i);
      }
    }
    for(const [n,items] of blocks)batch(cube,facade(n%10,n>=10),items,530,true);
  }
  if(AL)forestStops({box,tree,shrub,lamp,ribbon,T,clear,kind});
}

// The main line is split at stations so a phone never has to load 71.6 km of forest.
function forestStops({box,tree,shrub,lamp,ribbon,T,clear,kind}){
  const wood=0x74432b,dark=0x402a24;
  if(kind==='plain'){
    for(let s=380;s<1550;s+=76){
      box(s,15,2.3,8,4.6,48,0xc69d75);
      box(s,15,4.71,9,.36,50,0x566460);
      for(let k=-21;k<=21;k+=4)box(s+k,10.93,2.38,.16,3.8,3,0x57392e);
    }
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
