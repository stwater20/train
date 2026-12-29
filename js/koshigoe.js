/* 腰越 → 江ノ島，前進方向左為負。照片對照
   https://townphoto.net/kanagawa/koshigoe.html   神戸橋
   https://townphoto.net/kanagawa/koshigoe2.html  腰越電車通り
   https://townphoto.net/kanagawa/enoshima9.html  龍口寺前
   The model uses the simulator's smoothed track. Parcel widths and setbacks
   are representative, with the same cutouts used for both buildings and signs. */
export function shopLot(s,d){
  const {s:a,e:b}=ROUTE.street;
  if(s<a+37 || s>=b-(d===1?51:42) || Math.abs(s-a-159)<5 ||
     Math.abs(s-a-339)<5&&d===1 || Math.abs(s-a-447)<5&&d===-1)return false;
  const seed=s*3+(d>0?1:0),flat=rnd(seed+91)<.47;
  return {offset:10.5+rnd(seed)*1.5,height:flat?6.5+rnd(seed+3)*4:5.4+rnd(seed+1)*2,flat};
}

export function koshigoe({T,tex,box,lamp,batch,ribbon,scene,city,pools}){
  const {s:a,e:b}=ROUTE.street,y=RT-.015;
  const bridge=a+23,temple=b-27;
  const asphalt=tex(1024,1024,(c,w,h)=>{
    const rect=(color,x,t,dx,dy)=>{c.fillStyle=color;c.fillRect(x,t,dx,dy);};
    const stripe=(color,x,width)=>rect(color,x-width/2,0,width,h);
    rect('#66696c',0,0,w,h);
    // Anti-slip paving runs just outside each flangeway. The broken white line
    // marks its edge; it is not a bike lane or a pair of conventional tracks.
    const apron=c.createLinearGradient(400,0,624,0);
    apron.addColorStop(0,'#98743f');apron.addColorStop(.45,'#af8c55');apron.addColorStop(1,'#947642');
    stripe(apron,w/2,220);
    for(const d of [-1,1]){
      const pos=offset=>w/2+d*offset*w/15;
      for(let t=0;t<h;t+=256)rect('#e8e4d5',pos(1.68)-6,t,12,128);
      stripe('#89877c',pos(6.8),105);
      stripe('#525453',pos(5.25),12);
      stripe('#999586',pos(6.88),45);
      stripe('#8c8a84',pos(5.84),74);
      stripe('#b7b3aa',pos(6.32),3);
      for(let t=0;t<h;t+=64){
        rect('#5b6062',pos(6.92)-21,t,42,2);
        rect('#525457',pos(5.84)-37,t,74,1);
      }
      for(let t=6;t<h;t+=256){
        const x=pos(5.28)-9;
        rect('#212d31',x,t,18,34);
        for(let k=0;k<8;k++)rect('#7e7c76',x,t+k*4,18,2);
      }
      for(const offset of [2.34,4.17]){
        const x=pos(offset),r=23;
        const gradient=c.createLinearGradient(x-r,0,x+r,0);
        gradient.addColorStop(0,'#29273500');gradient.addColorStop(.5,'#2f324c4d');gradient.addColorStop(1,'#29273500');
        rect(gradient,x-r,0,2*r,h);
      }
      stripe('#4b443d',pos(ROUTE.gauge/2),14);
      stripe('#392e26',pos(ROUTE.gauge/2-.07),4);
      stripe('#897450',pos(1.57),2);
    }
    for(let i=0;i<64000;i++){
      const k=i*13,x=rnd(k)*w,z=rnd(k+5)*h;
      rect(i%2?'#2e312c39':'#dedaca38',x,z,1+2*rnd(k+6),1+rnd(k+3)*4);
    }
  },true);
  ribbon(a,b,2,[[-7.5,y],[7.5,y]],new T.MeshLambertMaterial({map:asphalt}),{u:1/15,v:1/15});
  // Stop the street surface level with the rails. Recess both ends into the
  // road deck so the cut edge is not floating above the ballast.
  for(const s of [a,b])box(s,0,y-.31,15,.618,.18,0x706c64);
  const road=0x606467,painted=0xeeeade;
  for(const d of [-1,1]){
    for(const start of [a-8,b]){
      box(start+5,d*5.24,y-.25,4.48,.49,10,road);
      box(start+5,d*2.98,y+.41,.14,.31,10,painted);
      for(let i=0;i<4;i++)box(start+.5+i*3,d*3.06,y+.24,.12,.71,.13,painted);
    }
  }
  function junction(s,d,size,depth){
    const x=5+depth/2;
    box(s,d*x,y-.27,depth,.555,size,road);
    for(const j of [-1,1]){
      box(s+j*(size/2-.21),d*x,y+.009,depth,.006,.11,painted);
      box(s+j*size/2,d*(x+2),y-.17,depth-4,.46,.29,0x999790);
    }
    if(size>7){
      for(let i=-3;i<=3;i++)box(s+i*.95,d*7.1,y+.016,2.88,.008,.46,painted);
      // Keep the steel crown above the stripes.
      for(let i=0;i<5;i++)box(s-5.52,d*(1.05+i*.95),y+.005,.48,.01,2.35,painted);
    }
  }
  for(const d of [-1,1]){
    junction(bridge,d,8.2,15);
    junction(temple,d,8.2,15);
    junction(a+159,d,4.7,13);
  }
  junction(a+339,1,4.7,13);
  junction(a+447,-1,4.7,13);

  // All rings are in the YZ plane. Their centre is at the hub, not the rail.
  const covers=[],tires=[],rims=[],frames=[],soft=[],lamps=[],panels=[],cloth=[];
  const circle=new T.CircleGeometry(1,28).rotateX(-Math.PI/2);
  const iron=tex(192,192,(c,w,h)=>{
    c.fillStyle='#34393d';c.fillRect(0,0,w,h);
    for(const r of [92,84,52,21]){
      c.strokeStyle='#828486';c.lineWidth=4;c.beginPath();c.arc(96,96,r,0,2*Math.PI);c.stroke();
    }
    for(let i=0;i<36;i++){
      c.translate(96,96);c.rotate(Math.PI/18);c.translate(-96,-96);
      c.strokeStyle='#696e70';c.lineWidth=3;
      c.beginPath();c.moveTo(95,13);c.lineTo(103,33);c.stroke();
    }
  });
  const shadow=tex(64,64,c=>{
    const g=c.createRadialGradient(32,32,5,32,32,32);
    g.addColorStop(0,'#191421b6');g.addColorStop(1,'#251c2300');
    c.fillStyle=g;c.fillRect(0,0,64,64);
  });
  function cycle(s,x,k){
    const paint=[0x497a87,0xf1d6af,0xb14938,0x40555f][k%4];
    for(const z of [-.55,.55]){
      tires.push({s:s+z,lat:x,h:y+.321});
      rims.push({s:s+z,lat:x,h:y+.321});
      for(let j=0;j<5;j++)box(s+z,x,y+.321,.008,.551,.009,0xbfc3bb,0,j*Math.PI/5);
    }
    // Sloping top tube, fork and chain stays meet the same two wheel hubs.
    const rod=(z0,h0,z1,h1,c,r=.037)=>{
      frames.push({s:s+(z1+z0)/2,lat:x,h:y+(h0+h1)/2,sx:r,sy:Math.hypot(h1-h0,z1-z0),sz:r,
        ax:Math.atan2(z0-z1,h1-h0),c});
    };
    rod(-.55,.32,-.25,.83,paint);rod(-.55,.32,-.05,.28,0x394350);
    rod(-.05,.28,-.25,.83,paint);rod(-.05,.28,.35,.63,paint);
    rod(-.25,.8,.35,.65,paint);rod(.55,.32,.23,1.03,paint);
    box(s-.25,x,y+.885,.15,.074,.23,0x503329);
    box(s+.23,x,y+1.03,.53,.027,.032,0x343b41);
    box(s+.53,x,y+.79,.34,.043,.33,0x65696b);
    for(const d of [-1,1]){
      box(s+.53,x+d*.166,y+.89,.021,.21,.33,0x757e7d);
      box(s+.53+d*.16,x,y+.97,.34,.04,.023,0x676968);
    }
    soft.push({s,lat:x,h:y+.013,sx:.92,sz:2.24});
  }
  const drinks=tex(256,380,(c,w,h)=>{
    const fill=(col,x,t,sx,sy)=>{c.fillStyle=col;c.fillRect(x,t,sx,sy);};
    fill('#e7e6df',0,0,w,h);fill('#3b4a51',7,6,242,184);fill('#aff0f7',11,10,234,176);
    for(let j=0;j<3;j++){
      const top=16+j*54;
      fill('#363737',10,top+39,236,10);fill('#f5f4ed',10,top+49,236,4);
      for(let i=0;i<11;i++){
        const x=17+i*21,n=i+j*11;
        const color=['#e64c35','#276398','#e6aa38','#599959','#d4924c','#2381a8','#7f5951'][Math.floor(rnd(n)*7)];
        fill(color,x,top+9,14,28);fill('#fff7de',x+1,top+15,12,6);
        fill('#f4eadd',x+3,top+(n%3?1:6),8,n%3?8:3);
        fill('#bc311c',x+3,top+41,7,4);
      }
    }
    fill('#416372',166,199,73,53);fill('#262c33',171,204,62,21);fill('#43c997',179,209,39,10);
    fill('#397c99',11,205,144,46);fill('#2a383f',22,279,212,59);fill('#586469',27,284,202,31);
    fill('#384853',0,361,w,19);
  });
  const banner=tex(512,160,(c,w,h)=>{
    c.fillStyle='#fffef9';c.fillRect(0,0,w,h);c.fillStyle='#aaa398';
    c.fillRect(0,10,w,3);c.fillRect(0,h-14,w,3);
    for(let i=1;i<6;i++){c.clearRect(w*i/6-2,15,4,h);c.fillStyle='#807a6d55';c.fillRect(w*i/6-5,10,4,h);}
    c.strokeStyle='#6f6b5f';c.lineWidth=6;
    c.beginPath();c.arc(w/2,h/2,47,0,Math.PI*2);c.stroke();
    for(let j=0;j<3;j++){
      const t=62+j*18;
      c.beginPath();c.moveTo(221,t);
      c.bezierCurveTo(244,t-16,268,t+16,291,t);c.stroke();
    }
  });
  const labels=[];
  const businesses=[
    ['生しらす　釜揚げしらす','#294356'],['甘味処 こしごえ','#586a48'],
    ['湘 南　珈 琲 店','#493932'],['お食事処　浜の家','#803c29'],
    ['海岸通り写真館','#30455c'],['腰越青果店','#20534c'],
    ['鮮 魚 ・ 干 物','#324b70'],['パンと焼菓子','#985742'],
    ['クリーニング','#296875'],['生花　花だより','#574967'],
    ['手打ちそば','#564638'],['自 転 車 店','#3d585b']
  ];
  for(let s=a+6;s<b-6;s+=9)for(const d of [-1,1]){
    const lot=shopLot(s,d);
    if(!lot)continue;
    const seed=s*3+(d>0?1:0),x=lot.offset-3.92,theme=Math.floor(rnd(seed+101)*6);
    const postal=s===a+78&&d<0;
    // A pharmacy, post office and blocks of apartments break up the rows
    // of low tiled shops. Roof parapets conceal the tops of the shop windows.
    if(lot.flat){
      box(s,d*lot.offset,lot.height,7.22,.25,8.65,0xd8d5ca);
      box(s,d*(x+.44),lot.height+.35,.23,.64,8.59,0xa59f94);
      box(s,d*(lot.offset+.4),lot.height+.53,1.81,.95,1.6,0x9a9d9b);
      if(lot.height>8){
        for(const h of [3.37,lot.height-.91]){
          box(s,d*(x-.04),h,1.49,.21,8.29,0xd0c7b7);
          box(s,d*(x-.64),h+.47,.13,.94,8.27,0xbdb5a6);
          box(s,d*(x-.65),h+.95,.17,.059,8.31,0x56565a);
        }
      }
    }
    if(postal||theme===5||theme===4||lot.flat&&theme===2){
      const [text,bg]=postal?['〒　腰越郵便局','#b84729']:businesses[Math.floor(rnd(seed+46)*businesses.length)];
      const projection=lot.flat?.94:.69;
      box(s,d*(x-projection),3.1,.29,.75,6.87,0xded8c8);
      labels.push({s,x:d*(x-projection-.15),h:3.1,d,text,bg});
    }
    // Storefront modules follow the actual shop setback. A narrow entrance
    // or existing streetlight leaves no space for an outside machine.
    const dark=[0x273c49,0x6f3131,0x454d3a,0x426663,0x805138,0x554949][theme];
    const front=d*(x-.68);
    if(!lot.flat&&theme!==4&&!postal){
      box(s,front,2.78,1.48,.12,6.67,dark,d*.17);
      box(s,d*(x-1.36),2.528,.08,.31,6.72,dark);
      box(s,d*(x-1.36),2.375,.081,.027,6.72,0xd8c095);
      for(const z of [-2.8,2.8])box(s+z,front,2.47,1.59,.077,.088,0x48433a,-d*.29);
      if(theme===3||theme===1||theme===0){
        box(s,d*(x-.28),2.36,.073,.069,3.37,0x654739);
        cloth.push({s,lat:d*(x-.33),h:1.93,sx:3.16,sy:.91,ry:-d*Math.PI/2,c:theme===1?0xb84932:theme===3?0x487c73:0x36567a});
      }
    }
    const open=z=>Math.abs((z-a-9)%27-13.5)<12.2&&(d<0||Math.abs((z+100)%32-16)<14.6);
    if(x>6.89&&theme===4){
      const q=s+(d>0?1:-1)*1.7;
      if(open(q)){
        const u=d*6.14;
        box(q,u,y+.93,.77,1.86,1.22,0xdee1df);
        box(q,u,y+.87,.79,1.56,1.234,0x387ba2);
        panels.push({s:q,lat:u-d*.405,h:y+.954,sx:1.16,sy:1.78,ry:-d*Math.PI/2});
        lamp(q,u-d*.405,y+1.858,.067,.056,1.19,0xd8feff);
        soft.push({s:q,lat:u,h:y+.014,sx:1.4,sz:1.7});
      }
    }
    if((theme===2||theme===5)&&open(s+1.12))cycle(s+1.12,d*5.88,seed);
    if((theme===1||theme===2)&&!lot.flat&&!postal){
      lamps.push({s:s-1.95,lat:d*(x-1.04),h:2.09,sx:.19,sy:.275,sz:.19,c:theme===1?0xea4c2b:0xffd8aa});
      box(s-1.95,d*(x-1.04),2.41,.083,.12,.077,0x393a32);
    }
    if(d<0&&(s-a)%54===24)covers.push({s:s+1,lat:3.36,h:y+.012});
    if(rnd(seed+150)>.82&&open(s-2.6)){
      box(s-2.6,d*5.93,y+.21,.52,.42,1.32,0x82533f);
      city.tree(s-2.6,d*5.93,y+.35,1.18+rnd(seed)*.64,seed+49);
    }
  }
  // One sign atlas for all shops, including the confectioner with the
  // historic 651 cab in its wall, on the left before Ryukoji.
  labels.push(
    {s:temple-10.37,x:-6.597,d:-1,h:5.45,sx:2.35,sy:.68,text:'江ノ電もなか',bg:'#578377'},
    {s:temple-11.24,x:-6.47,d:-1,h:3.22,sx:2.87,sy:.52,text:'和菓子司　扇屋',bg:'#60503b'},
    {s:temple-7.93,x:-6.221,d:-1,h:1.08,sx:.66,sy:.27,text:'651',bg:'#194930'},
    {s:temple-7.93,x:-6.22,d:-1,h:1.47,sx:.96,sy:.17,text:'江ノ島電鉄',bg:'#33302f'},
    {s:temple-11.5,x:10.01,d:1,h:4.37,sx:1.33,sy:.61,text:'寺口龍',bg:'#433429',fg:'#f5d388'}
  );
  const signs=streetSigns(T,tex,labels);
  scene.add(signs);
  precinct({T,batch,a,b,bridge,temple,y,box,lamp,pools,city,lamps});
  const wires=utilityLines(T,box,a,b);
  scene.add(wires);
  const traffic=roadTraffic({T,tex,scene,box,bridge,temple,y,signs,wires,shadow});
  batch(circle.scale(.35,1,.35),new T.MeshLambertMaterial({map:iron}),covers,120);
  batch(new T.PlaneGeometry().rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false}),soft,105);
  batch(new T.TorusGeometry(.294,.027,5,18).rotateY(Math.PI/2),new T.MeshLambertMaterial({color:0x1a2426}),tires,125);
  batch(new T.TorusGeometry(.268,.012,4,18).rotateY(Math.PI/2),new T.MeshLambertMaterial({color:0xb9b9b0}),rims,125);
  batch(new T.BoxGeometry(),new T.MeshLambertMaterial(),frames,125);
  batch(new T.PlaneGeometry(),new T.MeshLambertMaterial({map:drinks,emissiveMap:drinks,emissive:0x9aabae}),panels,150);
  batch(new T.PlaneGeometry(),new T.MeshLambertMaterial({map:banner,alphaTest:.4,emissive:0x0d0b07}),cloth,130);
  batch(new T.SphereGeometry(1,10,8),new T.MeshLambertMaterial({emissive:0x853718}),lamps,150);
  return traffic;
}

function streetSigns(T,tex,labels){
  const p=[],uv=[],idx=[],n=16,cols=2;
  const faces=[...new Map(labels.map(l=>[l.text,l])).values()];
  const map=tex(cols*512,n*64,(ctx,w,h)=>{
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold 43px "Hiragino Kaku Gothic ProN","Noto Sans CJK JP",sans-serif';
    faces.forEach(({bg,text,fg,sx=6.8,sy=.69},i)=>{
      const x=i%cols*512,y=Math.floor(i/cols)*64;
      ctx.fillStyle=bg;ctx.fillRect(x,y,512,64);
      ctx.fillStyle=fg||'#fff5dc';ctx.save();ctx.translate(x+256,y+34);
      const stretch=8*sy/sx;
      ctx.scale(stretch,1);ctx.fillText(text,0,0,478/stretch);ctx.restore();
      if(sx>1)for(const v of [4,58])ctx.fillRect(x+5,y+v,502,1);
    });
  });
  for(const {s,x,d,h,text,sx=6.8,sy=.69} of labels){
    const slot=faces.findIndex(f=>text===f.text),u=slot%cols/cols,v=1-Math.floor(slot/cols)/n;
    const f=fr(s),j=p.length/3;
    // Front of sign faces inward. Compute its four vertices in the same
    // tangent frame as the board, so the letters don't curve into the wall.
    for(const i of [-1,1])for(const k of [-1,1]){
      p.push(f.x+x*f.rx-d*k*f.dx*sx*.5,f.y+h+i*sy*.5,f.z+x*f.rz-d*k*f.dz*sx*.5);
      uv.push(u+(k>0?.99:.01)/cols,v-(i>0?.05:.95)/n);
    }
    idx.push(j,j+1,j+2,j+2,j+1,j+3);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0xaaa393}));
  mesh.name='koshigoe-fascias';mesh.receiveShadow=true;return mesh;
}

function precinct({T,batch,a,b,bridge,temple,y,box,lamp,pools,city,lamps}){
  const lots=[];
  function house(s,lat,h,width=8,deep=8){
    const d=Math.sign(lat),x=lat-d*deep/2;
    lots.push({s,lat,h:h/2,sx:deep,sy:h,sz:width,c:[0xd1cbc4,0xf0ebd8,0xe1bfac,0xe1e8e7][Math.floor(rnd(s)*4)]});
    box(s,lat,h+.08,deep+.4,.24,width+.46,0x5d5d5d);
    box(s,x-d*.42,3.1,1.13,.15,width*.94,0x585b59);
    box(s,lat-d*.47,.2,deep+1.37,.69,width+.44,0x87867d);
    if(h>7){
      box(s,x-d*.51,h-2.78,1.12,.22,width+.09,0xc2bbb1);
      box(s,x-d*.99,h-2.27,.13,.94,width+.09,0xdfd6ca);
      for(const j of [-1,1])box(s+j*(width/2-.07),x-d*.43,h-1.6,1,2.39,.15,0xb8b3a7);
    }
  }
  for(const d of [-1,1]){
    house(a-1,d*11,6.46,10);
    house(a+11,d*25,8.75,10.9);
    house(a+34,d*12,8.8,8);
    house(temple+10,d*11.44,6.09,8.4);
    house(temple+19,d*11.63,8.14,9.27);
    house(temple+29,d*10.26,6.3,10.35);
    house(temple+38.2,d*9.85,7.92,7.69);
    for(const [s,x] of [[a+4,17],[a+19,16],[b+6,5.14],[b+12,7.61]])city.tree(s,d*x,0,6+rnd(s)*4,s);
    box(temple+23,d*6.09,.25,3.65,.53,35.84,0xa7a197);
  }
  house(temple-18,-11.83,6.3,9.14);
  batch(new T.BoxGeometry(),city.facades[0],lots,470,true);
  // On the approach a pair of low bridge rails leaves the road open.
  for(const d of [-1,1]){
    const end=bridge-5;
    // Dark, narrow river and sloping concrete abutments under the road.
    box(a+10.5,d*14.6,.16,14.56,.18,13.45,0x466e75);
    for(const z of [a+3.98,a+16.91])box(z,d*14.55,.49,14.75,.69,.61,0x868379);
    box(a+3.5,d*10.78,.46,6.29,.19,.81,0xb9b7ab);
    box(a+17.58,d*12.91,.38,10.99,.3,1.13,0xb2afa0);
    for(const s of [a+3,end]){
      box(s,d*5.63,y+.61,.58,1.23,.61,0x928c82);
      box(s,d*5.63,y+1.27,.65,.12,.66,0xb9b4a7);
    }
    for(let s=a+3;s<end;s+=.48)box(s,d*5.63,y+.54,.076,1.09,.061,0x595448);
    for(const h of [.09,.33,1.05])box((a+3+end)/2,d*5.63,y+h,.13,.085,end-a-3,0x564f43);
    for(let s=a+36+(d===1?9:0);s<b-42;s+=27){
      if(!shopLot(s-3,d))continue;
      // Dark green hanging lanterns with milky glass shades and metal lids.
      const x=d*5.23;
      box(s,x,2.87,.092,4.81,.092,0x29403d);
      box(s,x,1.05,.18,1.12,.18,0x354a45);
      box(s,x-d*.34,5.26,.76,.078,.085,0x30443f);
      box(s,x-d*.37,5.05,.67,.059,.06,0x354840,d*.53);
      box(s,x-d*.68,5.11,.051,.36,.058,0x354a45);
      box(s,x-d*.68,4.97,.39,.074,.39,0x314144);
      lamp(s,x-d*.68,4.71,.28,.45,.28,0xffefc9);
      box(s,x-d*.68,4.45,.34,.07,.34,0x415456);
      pools.push({s,lat:d*4.25,h:y+.045,sx:7.4,sz:13});
    }
  }
  // Taper both sides of the right-of-way back to the private track.
  for(const d of [-1,1])for(let i=0;i<6;i++){
    const x=d*(2.8+.21*(6-i)),s=b-12.5+i*2;
    box(s,x,y+.3,.115,.73,.115,0xe0d9c9);
    box(s,x,y+.51,.13,.24,2.08,0xfff8e5);
    box(s,x,y+.68,.14,.055,.13,0xe69c2f);
  }
  // Historic shop with the green and cream front of Enoden 651.
  const shop=temple-8.5,front=-6.79;
  box(shop,-10.62,3.46,7.51,6.92,9.36,0x6c5848);
  box(shop,-10.7,7.04,8.74,.27,9.93,0x302d2b);
  box(shop,-6.87,2.33,.28,3.82,9.31,0xcebb9d);
  for(let i=-18;i<=18;i++)box(shop+i*.237,-6.8,5.49,.18,2.32,.093,0x482e22);
  box(shop,-6.5,4.08,1.96,.11,9.76,0x393739);
  box(shop,-5.57,3.99,.15,.14,9.72,0x6c4b32);
  box(shop-2.74,-6.58,3.22,.19,.54,2.97,0x60503b);
  box(shop-1.87,-6.7,5.46,.17,.72,2.44,0xd8d3be);
  // The diamond on the second storey is the shop's preserved pantograph.
  for(const d of [-1,1]){
    for(const j of [-1,1])box(shop+.96+d*.69,-6.52,5.43+j*.507,.054,1.72,.068,0xa69882,0,d*j*.94);
    box(shop+.96,-6.52,5.43+d*1.04,.21,.08,1.31,0xb9b0a5);
    box(shop+d*4.73,-5.57,2.23,.11,3.61,.12,0x745039);
  }
  box(shop,-5.02,1.01,.13,.29,9.1,0xf1ebdf);
  for(let i=-1;i<=1;i++)box(shop+4*i,-5.04,.78,.12,.67,.13,0xd0c9be);
  city.tree(shop+3.19,-5.53,y,6.55,840);
  for(const d of [-1,1]){
    const z=shop+d*2.96;
    box(z,front,1.93,.19,2.59,2.51,0x221e1b);
    box(z,front+.11,1.82,.1,2.05,2.33,0x465c65);
    for(let i=-1;i<=1;i++)box(z+i*.58,front+.17,1.82,.06,2.05,.06,0x986848);
    lamp(z,front+.19,2.73,.06,.051,2.31,0xffdeb0);
    if(d<0){
      for(const h of [1.2,1.66]){
        box(z,front+.22,h,.28,.075,2.31,0xb5a48c);
        for(let i=-3;i<=3;i++)box(z+i*.31,front+.21,h+.15,.18,.21,.28,i%2?0xebe3c1:0xc8ad86);
      }
      for(let i=-1;i<=1;i++)box(z+i*.58,front+.25,2.76,.07,.48,.557,0x42302a);
    }
  }
  const cab=shop+.57;
  box(cab,-6.58,2.04,.68,2.71,2.42,0x1b523d);
  box(cab,-6.53,2.35,.59,1.44,2.38,0xe4ce98);
  for(const d of [-1,1]){
    box(cab+d*.473,-6.19,2.38,.15,1.17,.757,0x292827);
    box(cab+d*.473,-6.101,2.38,.05,1.03,.669,0x53636b);
    box(cab+d*.473,-6.07,2.62,.052,.04,.721,0xb7ae97);
    box(cab+d*.473,-6.055,2.79,.042,.26,.658,0x9c9e8b);
    box(cab+d*.997,-6.19,2.38,.14,1.11,.23,0x241e1b);
    box(cab+d*.73,-6.19,1.29,.12,.25,.24,0x423a39);
    lamps.push({s:cab+d*.73,lat:-6.103,h:1.29,sx:.063,sy:.084,sz:.083,c:0xe2d5a6});
  }
  box(cab,-6.47,3.17,.99,.12,2.49,0x124330);
  // Ryukoji's Niomon is to the right of a train bound for Fujisawa.
  const gate=temple-11.5,wood=0x72372f,slate=0x484953;
  box(gate,11.22,.29,9.11,.52,14.26,0xaaa093);
  for(let i=0;i<20;i++)box(gate,13+i*.48,.59+i*.145,.5,.17,4.12,0xbab2a6);
  for(let i=0;i<=4;i++)box(gate,13+i*2.25,1.08+i*.68,.057,1.06,.057,0xc2beb3);
  box(gate,17.5,2.92,9.42,.08,.08,0xd1cabb,.296);
  for(let j=-3;j<=3;j++)city.tree(gate+j*1.2,22+3*rnd(j+16),0,9+9*rnd(j+6),j+16);
  box(gate,23,1.68,2,3.36,7.12,0x655f53);
  for(const d of [-1,1]){
    for(const z of [2.29,5.02]){
      box(gate+d*z,11.43,3.02,2.08,4.84,.31,wood);
      box(gate+d*z,11.43,.78,2.24,.39,.61,0xaaa6a2);
      box(gate+d*z,10.2,3.96,.24,.18,.44,0xb17954);
    }
    box(gate+d*3.62,11.2,2.55,.38,3.95,2.46,0x402d29);
    for(let i=0;i<11;i++)box(gate+d*(2.48+i*.223),10.91,1.36,.25,1.65,.092,0x945043);
    box(gate+d*3.62,10.91,2.26,.28,.15,2.39,0x945043);
    box(gate+d*2.29,10.29,2.02,.11,2.13,.43,0xf6ede0);
    box(gate+d*3.62,10.65,3.38,.31,.16,2.69,0x724137);
    for(const z of [1.7,4.55]){
      box(gate+d*z,10,4.6,2.35,.26,.31,0x57322b);
      box(gate+d*z,9.85,4.92,2.93,.23,.41,0x6b4131);
    }
    // Low stone wall and square lanterns at the entrance.
    box(gate+d*6.28,8.05,1.14,.69,1.2,3.51,0x989085);
    box(gate+d*6.28,8.05,1.79,.88,.16,3.73,0xb5afa0);
    box(gate+d*4.69,8.05,2.02,.46,1.72,.47,0xa99f8a);
    box(gate+d*4.69,8.05,2.76,.92,.15,.92,0x686862);
    lamp(gate+d*4.69,8.05,2.49,.64,.41,.66,0xffe1b7);
    for(let j=0;j<4;j++)city.tree(gate+d*(6.35+j*1.3),12.5+j,0,7+4*rnd(152+j+d),j+d);
  }
  for(const h of [3.84,4.61,5.1])box(gate,11.4,h,2.03,.31,10.96,wood);
  for(const j of [-1,1]){
    box(gate,11.46+j*1.67,5.89,3.83,.27,12.97,slate,-j*.36);
    for(let i=-24;i<=24;i++)box(gate+i*.26,11.46+j*1.67,6.05,3.81,.081,.09,0x727478,-j*.36);
  }
  box(gate,11.46,6.66,.37,.47,13.61,0x414149);
  for(let i=-19;i<=19;i++)box(gate+i*.317,8.17,5.19,.33,.1,.11,0xd1bda1);
  box(gate,10.17,4.37,.19,.78,1.53,0xb68f5a);
  box(gate,10.06,4.37,.06,.71,1.41,0x352727);
}

// Wires follow the actual spans. Connect consecutive poles in world space
// so the bundle never passes through a building on the exit curve.
function utilityLines(T,box,a,b){
  let prev=null;
  const points=[];
  for(let pole=Math.ceil((a+100)/32)*32-100;pole<b;pole+=32){
    const s=pole===3036?3043:pole;
    const f=fr(s);
    const nodes=[];
    for(const [x,h] of [[5.39,8.86],[5.91,8.86],[6.46,8.86],[5.76,7.97],[6.05,7.8],[6.24,7.94]]){
      if(h>8)box(s,x,8.73,.085,.32,.085,0xc0bdb2);
      nodes.push([f.x+x*f.rx,h+f.y,f.z+x*f.rz]);
    }
    box(s,6.62,8.67,.17,1.47,.17,0x918e88);
    box(s,6.1,8.61,1.91,.09,.12,0x59616b);
    box(s,6.1,7.93,1.27,.1,.11,0x59616b);
    if((pole+100)%96===0){
      box(s,6,7.42,.43,.7,.48,0x747779);
      box(s,6,7.8,.5,.09,.56,0x4b575e);
    }
    if(prev)for(let j=0;j<nodes.length;j++){
      const p=prev[j],q=nodes[j],sag=.24+.051*j;
      let last=p;
      for(let k=1;k<=8;k++){
        const u=k/8,next=p.map((v,i)=>v+(q[i]-v)*u-(i===1?sag*4*u*(1-u):0));
        points.push(...last,...next);
        last=next;
      }
    }
    prev=nodes;
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  const lines=new T.LineSegments(g,new T.LineBasicMaterial({color:0x303338}));
  lines.name='koshigoe-utilities';return lines;
}

// One lit draw for the bodywork and wheels, one unlit draw for the lamps.
// Origin is the centre of the footprint, front is -Z, pavement is Y=0.
export function streetCar(T,root,paint,compact=false){
  const pos=[],col=[],ink=new T.Color();
  const quad=(a,b,c,d,color)=>{
    pos.push(...a,...b,...c,...a,...c,...d);
    ink.set(color);
    for(let j=0;j<6;j++)col.push(ink.r,ink.g,ink.b);
  };
  const trim=0x252d33,glass=0x273b46,chrome=0xa7b0ae,tire=0x17191c;
  const width=compact?.735:.862,length=compact?1.69:2.11;
  const nose=compact?1.29:1.45,back=compact?1.58:1.79;
  const roof=compact?1.77:1.43;
  const topN=compact?1.03:.82,topB=compact?1.46:1.15;
  const ring=(h,w,n,b,r)=>[
    [-w+r,h,-n],[w-r,h,-n],[w,h,-n+r],[w,h,b-r],
    [w-r,h,b],[-w+r,h,b],[-w,h,b-r],[-w,h,-n+r]
  ];
  const skirt=(lo,hi,c)=>{
    for(let j=0;j<lo.length;j++){
      const k=(j+1)%lo.length;
      quad(lo[j],hi[j],hi[k],lo[k],Array.isArray(c)?c[j]:c);
    }
  };
  let edge=ring(.226,width-.083,length-.065,length-.076,.19);
  function layer(h,w,n,b,r,c){
    const top=ring(h,w,n,b,r);skirt(edge,top,c);edge=top;
  }
  layer(.32,width,length,length,.16,trim);
  layer(.59,width,length,length,.13,paint);
  layer(.76,width-.019,length-.043,length-.037,.13,paint);
  layer(.84,width-.036,nose,back,.128,paint);
  layer(.892,width-.053,nose-.035,back-.039,.089,trim);
  layer(roof-.104,width-.131,topN,topB,.12,[0x425f6d,trim,glass,trim,0x283a48,trim,glass,trim]);
  layer(roof-.043,width-.156,topN-.041,topB-.047,.127,paint);
  layer(roof,width-.238,topN-.14,topB-.119,.15,paint);
  for(let j=1;j<7;j+=2)quad(edge[0],edge[j],edge[j+1],edge[j+2],paint);
  function panel(x,y,z,w,h,c){
    quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],c);
  }
  const plate=compact?0xf1bd37:0xf4f0dc;
  panel(0,.529,-length-.006,width*.96,.37,trim);
  for(let i=0;i<3;i++)panel(0,.545+i*.061,-length-.014,width*.89,.017,chrome);
  for(const d of [-1,1]){
    panel(0,.443,d*(length+.019),.353,.173,plate);
    panel(0,.43,d*(length+.021),.24,.041,trim);
    panel(d*width*.638,.644,-length,.30,.146,trim);
    const x=d*width;
    const pillar=(z1,z2,w,c)=>quad(
      [x-.04*d,.887,z1],[x-.04*d,.887,z1+w],
      [x-.124*d,roof-.099,z2+w],[x-.124*d,roof-.099,z2],c
    );
    pillar(.034,.034,.104,trim);
    pillar(-nose+.101,-topN+.1,.096,paint);
    pillar(back-.227,topB-.215,.162,paint);
    for(const z of [-.16,topB-.39])quad([x,.661,z],[x,.693,z],[x,.693,z+.17],[x,.661,z+.17],chrome);
    quad([x,.91,-.88],[x+d*.155,.94,-.88],[x+d*.155,1.033,-.88],[x,1.013,-.88],trim);
    // Wheels are just proud of the body skin with inset alloy hubs.
    const wheel=(x,z,r)=>Array.from({length:16},(_,i)=>{
      const a=i*Math.PI/8;
      return [x,.306+r*Math.sin(a),z+r*Math.cos(a)];
    });
    for(const z of [-length*.647,length*.633]){
      const tread=wheel(x+d*.015,z,.306),rim=wheel(x+d*.023,z,.19);
      skirt(wheel(x-d*.17,z,.306),tread,tire);
      skirt(tread,rim,tire);skirt(rim,wheel(x+d*.031,z,.067),chrome);
      skirt(wheel(x+d*.031,z,.067),wheel(x+d*.031,z,0),0x67727b);
    }
  }
  const bodyCount=pos.length/3;
  for(const d of [-1,1]){
    panel(d*width*.638,.644,-length-.006,.265,.103,0xffefd1);
    panel(d*width*.634,.642,length+.004,.266,.171,0xc02a21);
    panel(d*width*.634,.623,length+.01,.188,.042,0xffd6a7);
  }
  const g=new T.BufferGeometry();
  g.addGroup(0,bodyCount,0);
  g.addGroup(bodyCount,pos.length/3-bodyCount,1);
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));
  g.computeVertexNormals();
  const body=new T.Mesh(g,[
    new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),
    new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
  ]);
  body.castShadow=body.receiveShadow=true;
  root.add(body);
}

function roadTraffic({T,tex,scene,box,bridge,temple,y,signs,wires,shadow}){
  // Motorists on Godo Bridge see a vertical LED panel. Keep it a separate
  // object from railway signals and light it only while the train is close.
  const warning=tex(96,384,(ctx,w,h)=>{
    ctx.fillStyle='#121920';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#ff5237';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold 80px "Hiragino Kaku Gothic ProN","Noto Sans CJK JP",sans-serif';
    [...'電車接近'].forEach((ch,i)=>ctx.fillText(ch,48,49+96*i));
    ctx.fillStyle='#200e0e65';
    for(let i=0;i<h;i+=4)ctx.fillRect(0,i,w,1);
  });
  const boards=[];
  for(const s of [bridge+5.81,temple-7.8]){
    box(s,5.24,3.24,.17,5.68,.17,0x695f56);
    box(s,5.24,1.43,.209,1.78,.209,0xe6b544);
    for(let i=0;i<4;i++)box(s,5.24,1.2+i*.29,.22,.142,.22,0x241e19);
    box(s,5.24,4.02,.63,2.29,.33,0x202732);
    const board=new T.Mesh(new T.PlaneGeometry(.538,2.17),new T.MeshBasicMaterial({map:warning,toneMapped:false}));
    board.name=s<temple-20?'koshigoe-approach':'ryukoji-approach';
    place(board,s-.173,5.24,4.02);
    board.visible=false;boards.push({s,board});scene.add(board);
    if(s<temple-20){
      // Japanese traffic signals have the green aspect to the left.
      box(s,3.73,5.61,3.16,.117,.12,0x85878a);
      box(s,3.22,5.6,1.44,.52,.28,0x364249);
      const lens=new T.CircleGeometry(.142,18);
      for(let i=-1;i<=1;i++){
        const dot=new T.Mesh(lens,new T.MeshBasicMaterial({color:i===-1?0x53f9ca:0x141a1c}));
        place(dot,s-.154,3.22+i*.44,5.6);
        scene.add(dot);
      }
    }
  }
  // Long lattice beam at the temple junction spans the entire roadway.
  for(const d of [-1,1])box(temple+5.82,d*6.18,4.18,.22,7.66,.23,0x85817a);
  for(const h of [7.23,7.91])box(temple+5.82,0,h,12.68,.093,.128,0x68666a);
  for(let i=0;i<16;i++)box(temple+5.82,(i-7.5)*.77,7.57,.067,1.02,.088,0x706f72,i%2?.85:-.85);
  const cars=[];
  const shadeG=new T.PlaneGeometry(3.03,5.28).rotateX(-Math.PI/2);
  const shadeM=new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false});
  const beamG=new T.PlaneGeometry(3.2,5.6).rotateX(-Math.PI/2);
  const glow=tex(64,128,ctx=>{
    ctx.scale(1,2);
    for(const x of [20,44]){
      const g=ctx.createRadialGradient(x,23,0,x,27,23);
      g.addColorStop(0,'#ffebae');g.addColorStop(1,'#ffebae00');
      ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
    }
  });
  const beamM=new T.MeshBasicMaterial({map:glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
  // Traffic emerges from the side roads, keeps left, then clears the
  // embedded rails before turning at the other end. Time is simulation time.
  for(const [i,c] of [0xf8f4eb,0x4d616a,0x792c22,0x284257,0xd7dad5,0xb5b6b8].entries()){
    const g=new T.Group();
    g.name='koshigoe-car-'+i;
    streetCar(T,g,c,i%3!==1);
    const beam=new T.Mesh(beamG,beamM);
    beam.position.set(0,.012,-4.27);
    g.add(new T.Mesh(shadeG,shadeM),beam);
    g.visible=false;
    scene.add(g);cars.push(g);
  }
  const r=5,arc=Math.PI*r/2,apron=arc+9,len=temple-bridge-2*r,period=len+apron*2;
  return (pos,t)=>{
    const close=pos>bridge-270&&pos<temple+350;
    if(!close&&!signs.visible)return;
    wires.visible=signs.visible=close;
    const rear=pos-TRAIN_LEN;
    for(const {s,board} of boards)board.visible=pos>s-120&&rear<s+22;
    beamM.visible=ENV.key!=='morning';
    beamM.opacity=ENV.key==='night'?.27:.09;
    for(let i=0;i<cars.length;i++){
      const g=cars[i],dir=i%2?1:-1;
      const u=(t*(dir>0?5.4:6.1)+i*period/cars.length)%period-apron;
      const sign=u<0?-1:1,into=Math.max(0,-u,u-len);
      const angle=Math.min(into,arc)/r;
      const s=(dir>0?bridge+r:temple-r)+dir*(clamp(u,0,len)+sign*r*Math.sin(angle));
      g.visible=Math.abs(pos-s)<200;
      if(!g.visible)continue;
      // Hold the extra gap until the last articulated car has passed.
      const clear=1-smooth(26,62,Math.max(s-pos,rear-s));
      const x=2.51+.84*clear+r*(1-Math.cos(angle))+Math.max(0,into-arc);
      place(g,s,-dir*x,y+.023,(dir>0?0:Math.PI)+dir*sign*angle);
    }
  };
}
