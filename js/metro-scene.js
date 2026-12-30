/* Schematic metro guideway. Reuse the cab renderer's track coordinates and lights.
   The two tracks are at lateral offsets 0 and LOOP_LAT. Keep the full platform envelope clear. */
'use strict';
function buildMetroScene(kit){
  const {T,ribbon,inst,M,tex,S0,S1}=kit;
  const platforms=metroPlatforms(kit);
  const boxes=[],lamps=[];
  const landscape=metroLandscape(kit,boxes,lamps);
  const {outdoors}=landscape;
  const wall=new T.MeshBasicMaterial({color:0x25303a});
  const ceiling=new T.MeshBasicMaterial({color:0x101820});
  const lining=new T.MeshBasicMaterial({color:0xbec9ce});
  const led=new T.MeshBasicMaterial({color:0xfff9dd,toneMapped:false});
  const solid=new T.BoxGeometry(1,1,1);
  const add=(list,s,lat,h,sx,sy,sz,c=0xffffff)=>list.push({s,lat,h,sx,sy,sz,c});
  const tubes=R3x.tubes=[];
  M.roof.color.setHex(0xb9c9d2);
  const slab=new T.MeshLambertMaterial({map:tex(128,384,(ctx,w,h)=>{
    ctx.fillStyle='#8f8c82';ctx.fillRect(0,0,w,h);
    for(let i=0;i<1370;i++){
      ctx.fillStyle=i%2?'#13171839':'#efe9d423';
      ctx.fillRect(w*rnd(i*7),h*rnd(i+31),.9+3*rnd(i+97),1+6*rnd(i+7));
    }
    ctx.fillStyle='#464b49';ctx.fillRect(0,0,w,3);
    ctx.fillStyle='#c1bdb1';ctx.fillRect(0,3,w,1);
    ctx.fillStyle='#5d5b55';ctx.fillRect(0,0,2,h);
  },true)});
  ribbon(S0,S1,4,[[-3.5,-1],[-3.5,0],[LOOP_LAT+3.5,0],[LOOP_LAT+3.5,-1]],slab,{closed:true,u:.68,v:1/6});
  metroGuideway(kit,boxes);
  // 燈池與環片接縫烘在牆材上，隧道長度不增加即時光源數量。
  const tubeWall=new T.MeshBasicMaterial({toneMapped:false,map:tex(384,768,(ctx,w,h)=>{
    ctx.fillStyle='#26323d';ctx.fillRect(0,0,w,h);
    // UV 的縱軸每 12 m 繞回原點，光暈必須與燈具在同一里程。
    for(const y of [0,h]){
      const g=ctx.createRadialGradient(209,y,8,209,y,337);
      g.addColorStop(0,'#e3faf7');g.addColorStop(.21,'#8ca6b2');g.addColorStop(.54,'#485769');g.addColorStop(1,'#26323d00');
      ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    }
    for(let i=0;i<1320;i++){
      ctx.fillStyle=i%2?'#ffffff14':'#040a1917';
      ctx.fillRect(rnd(i*7)*w,rnd(i+11)*h,1+rnd(i+7)*9,1+rnd(i+51)*3);
    }
    for(let i=0;i<6;i++) for(let j=0;j<3;j++){
      ctx.strokeStyle='#0a131e99';ctx.lineWidth=2.8;ctx.strokeRect(j*128,i*128,128,128);
      ctx.strokeStyle='#c3e1d536';ctx.lineWidth=1.5;ctx.strokeRect(j*128+2,i*128+2,124,124);
      for(const dx of [9,119]) for(const dy of [10,118]){
        ctx.fillStyle='#162432';ctx.fillRect(j*128+dx,i*128+dy,4,4);
      }
    }
    for(const x of [94,108,155]){
      ctx.fillStyle='#0004';ctx.fillRect(x-5,0,14,h);
      ctx.fillStyle='#d6e6f536';ctx.fillRect(x+9,0,2,h);
    }
  },'tile')});
  const soffit=new T.MeshBasicMaterial({map:tex(256,256,(ctx,w,h)=>{
    const g=ctx.createLinearGradient(0,0,w,0);
    g.addColorStop(0,'#374758');g.addColorStop(.5,'#182433');g.addColorStop(1,'#374758');
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    for(const x of [23,32,38,111,141,217,223,232]){
      ctx.fillStyle='#0f1b24';ctx.fillRect(x,0,4,h);
      ctx.fillStyle='#4b5e67';ctx.fillRect(x,0,1,h);
    }
    ctx.fillStyle='#131c26';ctx.fillRect(0,0,w,4);
  },'tile')});
  // Service walkways, with the same 12 m fixture phase as the wall.
  const ledge=new T.MeshBasicMaterial({map:tex(96,512,(ctx,w,h)=>{
    const wash=ctx.createLinearGradient(0,0,0,h);
    for(const [t,c] of [[0,'#748793'],[.27,'#354652'],[.5,'#1e2d37'],[.73,'#354652'],[1,'#748793']])wash.addColorStop(t,c);
    ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=64){
      ctx.fillStyle='#0b1521aa';ctx.fillRect(0,y,w,2);
      ctx.fillStyle='#ced9df55';ctx.fillRect(0,y+2,w,1);
      for(let i=0;i<4;i++){
        ctx.fillStyle='#09182b9c';ctx.fillRect(14,10+y+i*12,41,5);
      }
    }
    ctx.fillStyle='#142535b0';ctx.fillRect(0,0,9,h);
    ctx.fillStyle='#e6ce91';ctx.fillRect(w-13,0,7,h);
  },'tile')});
  const ribs=[];
  function tunnel(a,b){
    tubes.push([a,b,true]);
    ribbon(a,b,4,[[-1.63,6.28],[5.83,6.28]],soffit,{u:1/7.46,v:1/3});
    for(const side of [-1,1]){
      const x=side<0?-3.7:7.9;
      ribbon(a,b,3,[[x,.08],[x,4.4],[x-side*.57,5.45],[x-side*1.43,6.08],[x-side*2.08,6.3]],tubeWall,{u:1/7.35,v:1/12});
      const lip=x-side*.56;
      ribbon(a,b,4,[[x,1.25],[lip,1.25]],ledge,{u:1/.56,v:1/12});
      ribbon(a,b,4,[[lip,1.25],[lip,.18]],wall);
      ribbon(a,b,4,[[x-side*.56,1.22],[x-side*.56,1.12]],lining);
      for(const y of [1.88,2.16,3.08]){
        ribbon(a,b,4,[[x,y],[x-side*.18,y],[x-side*.18,y+.12],[x,y+.12]],ceiling);
      }
      for(let s=Math.ceil(a/6)*6;s<b;s+=6){
        add(ribs,s,x-side*.12,2.75,.22,3.25,.16,0x405361);
        for(const h of [2.02,3.15]) add(ribs,s,x-side*.22,h,.074,h<3?.56:.25,.135,0x88969c);
        if(s%12===0&&s+1.8<b){
          add(ribs,s,x-side*.18,4.09,.23,.38,3.45,0x102231);
          add(lamps,s,x-side*.31,4.08,.095,.145,3.22,0xe0f7ff);
        }
        if(s%48===0&&s+3<b){
          // 設備櫃防護框、把手、反光識別條，均位於檢修步道內側。
          add(ribs,s+2,x-side*.23,2.14,.32,1.82,1.24,0x172130);
          add(ribs,s+2,x-side*.39,2.14,.07,1.75,1.16,0x536676);
          add(ribs,s+2,x-side*.44,2.61,.045,.17,1.13,ROUTE.color);
          add(ribs,s+1.71,x-side*.44,2.04,.064,.28,.05,0xa4bec8);
          add(lamps,s+2.4,x-side*.45,2.81,.036,.073,.16,0x7df6ab);
        }
        add(lamps,s,x-side*.56,1.2,.09,.12,.36,0xffbb63);
      }
    }
    for(let s=a+2;s<b;s+=6) add(ribs,s,2.1,6.18,8.4,.26,.21,0x172331);
    for(const s of [a,b]){
      // 寬肩和拱上實牆完整遮住站體端面，不讓天光從側面穿進來。
      for(const side of [-1,1]){
        add(boxes,s,2.1+side*8.62,4.75,5.7,9.6,.42,0x434e59);
        add(ribs,s,2.1+side*5.78,3.02,.36,6,.51,0x263540);
        // Recessed portal, steel jambs and anti-slip edge at the refuge.
        const jamb=2.1+side*5.78;
        add(ribs,s,jamb+side*1.29,3.48,1.94,3.83,.52,0x364655);
        add(ribs,s,jamb+side*1.29,2.98,1.41,2.98,.55,0x182633);
        add(ribs,s,jamb+side*1.29,4.11,1.25,.32,.58,0x697c81);
        add(ribs,s,jamb+side*.65,3.02,.047,3.01,.59,0x7b8785);
        for(const h of [1.71,2.29,2.87])add(ribs,s,jamb+side*.52,h,1,.047,.72,0x84949b);
        add(lamps,s,2.1+side*5.57,2.47,.08,2.72,.54,0xffc66a);
      }
      add(boxes,s,2.1,7.7,12,3.4,.42,0x323d47);
      add(ribs,s,2.1,5.99,11.71,.32,.5,0x213241);
      add(ribs,s,2.1,6.26,11.71,.16,.6,0x506572);
      for(const x of [0,4.2])add(lamps,s,x,5.88,2.7,.05,.55,0xd5e6d9);
    }
  }
  const screen=new T.MeshLambertMaterial({color:0x658973});
  function outsideTrack(a,b,st){
    outdoors(a,b,st);
    if(!light){
      ribbon(a,b,5,[[-2.7,-.94],[-1.8,-2.16],[6,-2.16],[6.9,-.94]],M.gray);
    }
    for(const x of [-3.25,LOOP_LAT+3.25]){
      const side=Math.sign(x);
      ribbon(a,b,5,[[x,0],[x,1.1],[x+side*.15,1.1],[x+side*.15,0]],R3x.metroArt?.parapet||M.gray,{u:1/1.1,v:1/6});
      ribbon(a,b,5,[[x,1.1],[x,1.17]],lining);
      if(!light){
        ribbon(a,b,4,[[x,.39],[x-side*.68,.39],[x-side*.68,.12]],slab,{u:1.25,v:.54});
        ribbon(a,b,5,[[x-side*.65,.41],[x-side*.59,.41]],lining);
        if(ROUTE.metro==='br'&&Number(st.code.slice(2))>=13){
          ribbon(a,b,5,[[x,1.17],[x,1.68]],screen);
        }
      }
      for(let s=a+3;s<b;s+=6){
        add(boxes,s,x-side*.035,.57,.083,1.08,.088,0x858f8c);
        if(s+1<b&&Math.round((s-a-3)/6)%5===0)add(lamps,s+.54,x-side*.013,.78,.045,.087,.31,0xffdfa8);
      }
    }
  }
  const light=!ROUTE.thirdRail;
  let prev=S0, last=STATIONS[0];
  for(const [index,st] of STATIONS.entries()){
    const a=st.pos-PL+21,b=st.pos+29,mid=(prev+a)/2;
    if(last.underground===st.underground){
      if(st.underground) tunnel(prev,a); else outsideTrack(prev,a,st);
    }else if(st.underground){
      outsideTrack(prev,mid,last); tunnel(mid,a);
    }else{
      tunnel(prev,mid); outsideTrack(mid,a,st);
    }
    if(st.underground) tubes.push([a,b]);
    else outdoors(a,b,st,true);
    platforms.platform(a,b,st,index);
    prev=b;last=st;
  }
  if(last.underground) tunnel(prev,S1); else outsideTrack(prev,S1,last);
  R3x.tunnelTint=new T.Color(0x89afde);
  R3x.tunnelFog=new T.Color(0x070c12);
  inst(solid,new T.MeshBasicMaterial({toneMapped:false}),ribs);
  platforms.finish();
  landscape.finish();
  inst(solid,M.white,boxes);
  inst(solid,led,lamps);
}

// TRTC work rules §5.2.1 and Neihu CB410 engineering photo log, pp. 1–6.
// https://www-ws.gov.taipei/001/Upload/public/Attachment/721410382833.pdf#page=2
// https://www.kseco.com.tw/upload/13/2020022715320674743.pdf#page=6
// Wenhu runs on rubber tyres. Use the same running height as the wheels
// and platform models. The visible section dimensions are illustrative.
function metroGuideway({T,ribbon,tex,S0,S1},boxes){
  if(!ROUTE.thirdRail)return;
  const br=ROUTE.metro==='br';
  const material=new T.MeshLambertMaterial({color:0x9c9d99,side:T.DoubleSide});
  const plate=new T.MeshLambertMaterial({color:br?0x824733:0xbdb9ab,side:T.DoubleSide});
  const sides=[-1,1];
  function runningFace(metal){
    const map=tex(128,512,(ctx,w,h)=>{
      const stripe=ctx.createLinearGradient(0,0,w,0);
      const inner=metal?'#242d36':'#373a34',outer=metal?'#9da5a7':'#b7b6ad';
      for(const [t,color] of [[0,'#38404a'],[.028,'#d4d5c8'],[.12,outer],
        [.31,inner],[.49,metal?'#38414a':'#464742'],[.65,inner],[.86,outer],[.965,outer],[1,'#494a4b']])
        stripe.addColorStop(t,color);
      ctx.fillStyle=stripe;ctx.fillRect(0,0,w,h);
      for(let j=0;j<1950;j++){
        ctx.fillStyle=j%2?'#f7ebce18':'#15161b1f';
        ctx.fillRect(w*rnd(j+33),h*rnd(j+18),.5+1.62*rnd(j),1+rnd(j+66)*(metal?32:8));
      }
      ctx.fillStyle='#363835';ctx.fillRect(0,0,w,3);
      ctx.fillStyle='#eee3c7';ctx.fillRect(0,3,w,1);
      if(metal)for(const x of [9,w-13])for(const y of [14,h-18]){
        ctx.fillStyle='#30363a';ctx.fillRect(x,y,6,4);
        ctx.fillStyle='#c9ced0';ctx.fillRect(x,y+1,4,2);
      }
    },true);
    return new T.MeshStandardMaterial({map,metalness:metal?.39:.03,roughness:metal?.73:.96,side:T.DoubleSide});
  }
  const split=STATIONS.find(st=>st.code==='BR12')?.pos;
  const north=Number(STATIONS[0].code.slice(2))>12;
  const runs=br?(split===undefined?[[S0,S1,north]]:
    [[S0,split,Number(STATIONS[0].code.slice(2))>12],[split,S1,Number(STATIONS.at(-1).code.slice(2))>12]]):[];
  if(br)for(const run of runs)run[2]=runningFace(run[2]);
  for(const rail of [0,LOOP_LAT]){
    for(const d of br?sides:[rail?1:-1]){
      const x=rail+d*(br?1.31:1.396);
      if(br){
        const l=rail+d*.604,r=rail+d*1.137;
        for(const [a,b,mat] of runs)
          ribbon(a,b,3,[[l,RT],[r,RT]],mat,{u:1/Math.abs(r-l),v:1/7.5});
        ribbon(S0,S1,3,[[l,RT],[l,RT-.17],[r,RT-.17],[r,RT]],material);
      }
      // Side conductor on Wenhu, covered third rail on the steel lines.
      const h=RT+(br?.29:.18),w=br?.048:.107;
      ribbon(S0,S1,3,[[x-w,h-.161],[x-w,h],[x+w,h],[x+w,h-.161]],plate);
      for(let s=Math.ceil(S0/3)*3;s<S1;s+=br?3:6){
        boxes.push({s,lat:br?rail+d*.899:x,h:br?.178:.416,
          sx:br?.81:.26,sy:br?.36:.35,sz:br?.44:.25,c:br?0x8e918c:0x4c4e50});
        if(br)boxes.push({s,lat:x,h:.51,sx:.135,sy:.53,sz:.18,c:0xb0aba0});
      }
    }
  }
}

// 不規則的山稜與山腳陰影。同一份幾何以不同寬高、方向沿線重用。
function metroRidge(T){
  const vertices=[],colors=[],indices=[];
  const segments=30,levels=7;
  for(let k=0;k<=levels;k++){
    const t=k/levels;
    for(let i=0;i<segments;i++){
      const a=i*2*Math.PI/segments;
      const r=Math.pow(1-t,.63)*(.88+.1*Math.cos(a*5)+.22*rnd(i*5+k));
      const y=t+(rnd(i*9+k)-.48)*.19*Math.sin(t*Math.PI);
      vertices.push(r*Math.cos(a)+t*.22,y-.06,r*Math.sin(a)-t*.21);
      const c=.36+.12*Math.sin(a*4)+t*.42+rnd(27*i+k)*.09;
      colors.push(c*.74,c,c+.16*t);
      if(k===levels) continue;
      const m=k*segments+i,n=k*segments+(i+1)%segments;
      indices.push(m,m+segments,n,n,m+segments,n+segments);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeVertexNormals();
  return g;
}

function metroLandscape({T,inst,ribbon,M,tex,BLOCK},boxes,lamps){
  const art=R3x.metroArt;
  const light=['k','v'].includes(ROUTE.metro);
  const ground=light?-.24:-10;
  const solid=new T.BoxGeometry(1,1,1);
  const crowns=[],trunks=[],hills=[],blocks=[[],[],[]],tanks=[],roofs=[],landmarks=[];
  const facades=[railFacade(T,tex,5,false),railFacade(T,tex,10,false),railFacade(T,tex,17,true)];
  const plaster=[0xe5d1b8,0xf7efe4,0xb9c8c8,0xe6c1a9,0xd8dfe4,0xc7b2a3];
  const add=(list,s,lat,h,sx,sy,sz,c,az=0,ry=0,ax=0)=>list.push({s,lat,h,sx,sy,sz,c,az,ry,ax});
  const detail=(...args)=>add(landmarks,...args);
  // 河面細光，與岸線的方向一致。
  const water=art?.water||new T.MeshPhongMaterial({color:0x578da1,specular:0x567989,shininess:22,map:tex(256,256,ctx=>{
    ctx.fillStyle='#b1c9d4';ctx.fillRect(0,0,256,256);
    for(let i=0;i<470;i++){
      ctx.fillStyle=i%3?'#4e777e45':'#e5fafc8a';ctx.fillRect(rnd(i)*256,rnd(i+73)*256,1+rnd(i+228)*2,2+rnd(i+662)*36);
    }
  },true)});
  const coast=new Set(['淡水','淡水漁人碼頭','沙崙','竹圍','紅樹林']);
  const rivers=new Set(['大湖公園','文德','木柵','小碧潭','十四張','秀朗橋','頭前庄','陽光運動公園','關渡','三重','橋和','長壽山','新和國小']);
  function tree(s,x,seed,scale=1){
    const r=(2.1+rnd(seed)*1.75)*scale,h=r*(light?1.26:2.02);
    if(art){art.tree(s,x,ground,h+r*(light?1.15:1.54),seed);return;}
    add(trunks,s,x,ground+h*.49,.37,h,.41,0x614333);
    const colors=[0x27554c,0x37664a,0x728c4a,0x507342,0x849b4e];
    const base=seed%2===0?0:1;
    for(let k=0;k<3;k++){
      add(crowns,s+(k-1)*r*.54,x+r*(rnd(seed+k)-.5),ground+h+(k===1?.68:.1)*r,
        r*.82,r*(k===1?1.06:.77),r*.92,colors[base+Math.floor(3*rnd(seed+9+k))+(k===1?1:0)],0,rnd(seed+k)*2);
    }
  }
  function building(s,x,k,type,side){
    const h=[12,25,46][type]*(.88+rnd(k+3)*.4);
    const w=13+rnd(k+1)*6, d=15+rnd(k+2)*5;
    const y=ground+h;
    add(blocks[type],s,x,ground+h*.5,w,h,d,type===2?0xb6c7da:plaster[Math.floor(rnd(k+5)*plaster.length)]);
    add(boxes,s,x,y+.18,w+.6,.39,d+.64,0xb2b2ab);
    add(boxes,s+1,x+side*1.7,y+1.5,w*.42,2.84,d*.38,0xaaa69e);
    if(type===2){
      add(boxes,s-1,x,y+5,.16,9,.16,0x586876);
      add(lamps,s-1,x,y+9.55,.28,.28,.28,0xff6856);
    }else{
      add(tanks,s-4,x-side*3.6,y+1.44,1.14,2.5,1.14,0x9eacab);
      if(rnd(k+11)>.46) add(roofs,s,x,y+3.4,w*.58,1.5,d*.75,rnd(k+10)>.5?0x60829a:0xad6047);
      if(light) add(boxes,s,x-side*w*.5,ground+3.73,2.37,.43,d-.35,rnd(k+14)>.5?0x914038:0x26706f);
    }
  }
  // Crossings are compressed scenery. Sanchong uses the inverted Y of
  // New Taipei Bridge. Keep the Guandu truss and Dahu footbridge distinct.
  // https://newtaipei.travel/zh-tw/attractions/detail/403523
  function riverBridge(s,name){
    const y=ground+5.2,cable=name==='三重',red=name==='關渡';
    const low=name==='木柵'||name==='十四張'||name==='秀朗橋'||name==='橋和';
    const mid=cable?-107:low?-89:-74,tone=red?0xba4229:0xe0e1d6;
    const beam=(z,x,a,u,b,r,c)=>detail(s+z,(x+u)/2,(a+b)/2,
      Math.hypot(u-x,b-a)+.08,r,r,c,Math.atan2(b-a,u-x));
    detail(s,-90,y,164,1.28,7.55,0x859196);
    detail(s,-90,y+.66,164,.17,7.84,0xb5b6af);
    for(const z of [-3.73,3.73]){
      detail(s+z,-90,y+1.01,164,.55,.31,0xb8bfc1);
      if(cable){
        for(const d of sides){
          beam(z,mid+d*8,y,mid,y+19,2.18,tone);
          for(let j=0;j<9;j++)beam(z,mid,y+21+j*2,mid+d*(13+4.1*j),y+.98,.146,0xc3d3da);
        }
        detail(s+z,mid,y+29,2.18,22,2.05,tone);
        add(lamps,s+z,mid,y+40.31,.41,.32,.41,0xf78065);
      }else if(!low){
        const arch=t=>y+1.2+(red?24:15.2)*(1-t*t);
        for(let i=-12;i<12;i++){
          const x=mid+i*4,h=arch(i/12),next=arch((i+1)/12);
          beam(z,x,h,x+4,next,.91,tone);
          if(i!==-12)detail(s+z,x,(h+y)*.5,.11,h-y,.11,tone);
        }
      }
    }
    for(const x of low?[-158,-134,-110,-86,-62,-38,-14]:[-161,-130,-25,-12]){
      detail(s,x,ground+2.45,1.8,5,4.5,0x889197);
      detail(s,x,y-.92,2.1,.96,7.1,0xb3b6ae);
    }
    for(let x=-157;x< -13;x+=22){
      detail(s+3,x,y+3.07,.12,5.2,.14,0x626969);
      detail(s+2.54,x,y+5.62,.13,.12,1.09,0x626969);
      add(lamps,s+2,x,y+5.57,.41,.15,.85,0xffde9a);
    }
  }

  // Low riverside embankment, edge path and alternating groups of reed
  // beds break up the view from the side window without hiding the river.
  function embankment(a,b,seed,shore){
    const y=ground;
    ribbon(a,b,6,[[-23,y+.06],[-19,y+1.26],[-15.4,y+1.26],[-12,y+.07]],M.concrete);
    ribbon(a,b,6,[[-19,y+1.285],[-15.4,y+1.285]],path);
    for(let s=a+2;s<b;s+=5){
      const k=seed+Math.round(s);
      add(boxes,s,-18.82,y+1.72,.115,.91,.11,0x666f74);
      if(art&&rnd(k)>.28)art.reeds(s,-22.31,y+.17,1.38+rnd(k+7)*.86,k);
      if(rnd(k+4)>.87){
        add(boxes,s,-15.6,y+3.57,.11,4.63,.14,0x425056);
        add(lamps,s,-15.92,y+5.92,.88,.18,.21,0xffe2a6);
      }
      if(!shore&&Math.round((s-a-2)/5)%5===0&&rnd(k+17)<.66){
        const r=rnd(k+6);
        if(art)art.reeds(s,-154-r*5,y+.15,2.4+1.2*r,k+51);
        if(r>.24)building(s,-185-r*27,k+30,r>.77?1:0,-1);
      }
    }
    ribbon(a,b,5,[[-18.88,y+2.17],[-18.88,y+2.26],[-18.75,y+2.26]],M.gray);
  }
  const sides=[-1,1],path=new T.MeshLambertMaterial({color:0x914d43});
  function boulevard(a,b,side,edge,seed){
    const x=edge+side*9.5,y=ground;
    for(let s=a+11;s<b-5;s+=25){
      const key=seed+Math.round(s)+side*5;
      add(boxes,s,x+side*4.24,y+3.57,.137,7.04,.137,0x4f5f61);
      add(boxes,s,x+side*3.65,y+7.03,1.3,.14,.149,0x4f5f61);
      add(lamps,s,x+side*2.95,y+6.96,.76,.14,.29,0xffedbd);
      if(rnd(key)>.49)continue;
      const lane=x+side*(rnd(key+6)>.5?2.1:-2.1);
      const c=[0x627888,0xd0d1ca,0x742e23,0xf1bb4c,0x394454][Math.floor(rnd(key+44)*5)];
      add(boxes,s,lane,y+.73,1.81,.92,4.49,c);
      add(boxes,s,lane,y+1.36,1.71,.57,2.91,0x243b48);
      add(boxes,s,lane,y+1.67,1.74,.1,2.68,c);
      for(const d of sides)add(boxes,s+1.32*d,lane,y+.42,1.85,.59,.61,0x313033);
    }
  }
  function ferrisWheel(s){
    const x=106,y=ground+29,r=21, half=Math.PI/36;
    const radius=r*Math.cos(half), chord=2*r*Math.sin(half);
    for(let i=0;i<36;i++){
      const a=i*2*half, z=s+r*Math.cos(a),h=y+r*Math.sin(a);
      const mid=a+half, rz=s+radius*Math.cos(mid), rh=y+radius*Math.sin(mid);
      detail(rz,x,rh,1.2,.58,chord+.08,0xf0e2ce,0,0,mid+Math.PI/2);
      add(lamps,rz,x-.65,rh,.12,.18,chord,0xffedbc,0,0,mid+Math.PI/2);
      detail((s+z)*.5,x,(y+h)*.5,.19,.19,r,0xe6e0d5,0,0,a);
      detail(z,x,h-1.5,2.4,2.3,2.15,[0xe07535,0x1c776a,0x96395b,0xeac742][i%4]);
      add(lamps,z,x-1.25,h-1.22,.08,.61,1.65,0xffd689);
    }
    for(const sign of [-1,1]) detail(s+sign*5,x,y-14.5,2,31,1.85,0x78a3a8,0,0,-sign*.33);
    detail(s,x,y,3.2,5,5,0xe5a64d);
  }
  function lakeBridge(s){
    // 大湖公園的拱橋沿著湖面從近岸延伸至對岸。
    const base=ground+1.3,stone=0xeeddbf;
    const deck=t=>base+17.2*Math.max(0,1-(t/34)**2);
    for(let i=-82;i<58;i+=2){
      const t=i+1,x=t-73,y=(deck(i)+deck(i+2))/2,dy=deck(i+2)-deck(i);
      const len=Math.hypot(2,dy)+.05,angle=Math.atan2(dy,2);
      detail(s,x,y,len,.78,4,stone,angle);
      const arch=base+Math.sqrt(Math.max(0,16*16-t*t));
      if(Math.abs(t)<32) detail(s,x,(arch+y)*.5,2.05,y-arch,3.7,0xc7bca6);
      if(Math.abs(t)>18&&Math.abs(t)%8===1) detail(s,x,ground+.6,1.5,1.5,3.6,0x928b78);
      for(const side of [-1,1]){
        const z=s+side*1.85;
        detail(z,x,y+1.04,.22,1.35,.22,stone);
        detail(z,x,y+1.7,len,.23,.23,stone,angle);
      }
    }
    for(let i=-12;i<12;i++){
      const a=(i+.5)*Math.PI/24;
      detail(s,-73+16*Math.sin(a),base+16*Math.cos(a),2.18,1.6,4,stone,-a);
    }
  }
  function tower(s,x){
    // 跨過市中心時的遠景剪影。
    detail(s,x,ground+21,24,42,24,0x41787e);
    for(let j=0;j<8;j++){
      const y=ground+j*10+42;
      detail(s,x,y+5,16,10,16,0x246277);
      detail(s,x,y+9,18,2,18,0x548b93);
      detail(s,x,y+9.9,18.2,.34,18.2,0xb7cdbe);
    }
    detail(s,x,ground+128,7,14,7,0x41636e);
    detail(s,x,ground+142,1,16,1,0xc3c6bc);
  }
  function airportTower(s){
    const x=60;
    detail(s,x,ground+20,6,40,6,0xbfc5c9);
    for(const [h,w,d,c] of [[38,12,5,0xc6c8b7],[41,14,2,0x3d5262],[44,12,4,0x244257],[46,15,.9,0xe7e8dc],[50,.4,8,0xc6cbd1]]) detail(s,x,ground+h,w,d,w,c);
    detail(s-25,x+38,ground+5,14,10,89,0x8b9ca2);
    detail(s-25,x+38,ground+10,17,1,92,0xdfe5e4);
    for(let k=-5;k<6;k++) add(lamps,s+k*9,x-23,ground+.5,.36,.37,.42,0x448cff);
  }
  function outdoors(a,b,st,station=false){
    const name=metroSceneName(st);
    const isCoast=coast.has(name), river=isCoast||rivers.has(name);
    const country=['lb','sb','k'].includes(ROUTE.metro)||['山鼻','坑口','大園','橫山','關渡','動物園','萬芳社區','忠義','奇岩','雙城'].includes(name);
    const seed=stationDesign(st,STATIONS.indexOf(st)).seed;
    ribbon(a,b,10,[[-440,ground],[440,ground]],art?.plateau||M.grass,{u:.07,v:.07});
    for(const side of [-1,1]){
      const edge=side===1?LOOP_LAT:0;
      const shore=river&&side===-1;
      if(shore){
        embankment(a,b,seed,isCoast);
        ribbon(a,b,8,[[-(isCoast?370:160),ground+.12],[-16,ground+.12]],water,{u:.052,v:.03});
        ribbon(a,b,5,[[-16,ground+.18],[-12,ground+.18]],M.concrete);
        if(!isCoast){
          for(let at=a+4;at<b;at+=12){
            const n=seed+Math.round(at-st.pos);
            if(art)art.tree(at,-163,ground,9+rnd(n)*13,n);
            else add(crowns,at,-160,ground+1,7,4+rnd(n)*8,12,0x325943);
          }
        }
      }else{
        ribbon(a,b,5,[[edge+side*5,ground+.1],[edge+side*14,ground+.1]],M.road,{u:1/9,v:1/13});
        boulevard(a,b,side,edge,seed);
        for(let s=a+13;s<b-7;s+=24){
          const i=seed+Math.round(s-st.pos)+side*17;
          for(let row=0;row<3;row++){
            const k=i+row*103;
            if(rnd(k)<(country?.71:light?.52:.19)) continue;
            if(name==='劍南路'&&side>0&&Math.abs(st.pos-s)<144) continue;
            if(['坑口','大園'].includes(name)&&side>0) continue;
            const type=row>0&&!country&&rnd(k+9)>.52?2:country||light||rnd(k+8)<.55?0:1;
            building(s,edge+side*(30+row*38+rnd(k+4)*11),k,type,side);
          }
        }
      }
      if(art&&(light||shore))for(let s=a+1;s<b;s+=2){
        const key=seed+Math.round(s*17)+side;
        if(!shore&&station)continue;
        art.reeds(s,edge+side*(shore?11.66:4.16),ground,.96+rnd(key)*.73,key);
      }
      for(let s=a+3;s<b;s+=8){
        const k=seed+Math.round(s-st.pos)+side;
        if(rnd(k)<(shore?.78:country?.08:.32)) continue;
        tree(s,edge+side*((shore?12:16)+rnd(k+5)*2),k,country?1.47:1);
      }
      for(let s=a+25;s<b;s+=96){
        const k=seed+Math.round(s-st.pos);
        const high=country||river;
        const size=(high?54:25)+rnd(k)*42;
        const x=edge+side*(shore?(isCoast?481:292):high?261:290);
        add(hills,s,x,ground-4,high?96:125,size,159,rnd(k+2)>.54?0x30655f:0x385969,0,rnd(k+8)*.6);
        if(high) add(hills,s+41,x+side*90,ground-4,132,size*1.64,198,0x416788,0,.92*rnd(k+1));
      }
    }
    if(!light)for(let s=a+6;s<b;s+=24){
      add(boxes,s,2.1,-6.16,3,8.2,2.41,0x949a98);
      add(boxes,s,2.1,-2.43,8.85,.88,2.91,0xa9aaa1);
      add(boxes,s,2.1,-3.06,6.21,.5,2.67,0x888c89);
      for(const d of sides)add(boxes,s,2.1+d*4.86,-.57,.099,1.1,.12,0x6e7675);
    }
    if(!station) return;
    if(river&&!isCoast&&!['文德','大湖公園'].includes(name)) riverBridge(st.pos-55,name);
    if(name==='大湖公園') lakeBridge(st.pos-76);
    if(name==='劍南路') ferrisWheel(st.pos-108);
    if(['大安','六張犁','忠孝復興'].includes(name)) tower(st.pos+60,187);
    if(['坑口','大園'].includes(name)) airportTower(st.pos-46);
  }
  function finish(){
    for(let i=0;i<blocks.length;i++) inst(solid,facades[i],blocks[i]);
    inst(solid,M.white,landmarks);
    inst(new T.CylinderGeometry(1,1,1,9),M.post,tanks);
    inst(new T.ConeGeometry(.78,1,4).rotateY(Math.PI/4),M.metalRoof,roofs);
    inst(solid,M.trunk,trunks);
    inst(M.canopy||solid,M.leaves||M.crown,crowns);
    inst(metroRidge(T),art?.hills||new T.MeshLambertMaterial({vertexColors:true}),hills);
    art?.finish();
    R3x.facades=facades;
  }
  return {outdoors,finish};
}

// 即時光只照顧玩家附近的軌道、列車與柱體。進隧道漸暗，進站前恢復月台亮度。
function metroExposure(s){
  const lerp=(a,b,t)=>a+(b-a)*t;
  const segments=R3x.tubes;
  const tube=segments.find(([a,b])=>s>=a&&s<=b);
  const morning=R3x.outdoor;
  // Both ends of an underground stop join a tunnel. Interpolate from
  // skylight only at a surface portal, never between tunnel and platform.
  const station=.6;
  let dim=0;
  if(tube){
    if(!tube[2])dim=station;
    else{
      const i=segments.indexOf(tube);
      const left=segments[i-1]?.[1]===tube[0]?station:0;
      const right=segments[i+1]?.[0]===tube[1]?station:0;
      dim=Math.min(lerp(left,1,smooth(0,34,s-tube[0])),lerp(right,1,smooth(0,34,tube[1]-s)));
    }
  }
  R3.sun.intensity=lerp(morning.sun,.065,dim);
  R3.hemi.intensity=lerp(morning.hemi,.23,dim);
  R3.hemi.color.copy(morning.color).lerp(R3x.tunnelTint,dim);
  R3.scene.fog.color.copy(morning.fog).lerp(R3x.tunnelFog,dim);
  R3.scene.fog.near=lerp(120,23,dim);
  R3.scene.fog.far=lerp(800,227,dim);
  return !!tube;
}

// A long line can have thousands of static meshes. Keep a short window around the train.
// Bounding boxes are computed once; moving stock, signals and the camera are outside this set.
function metroVisibility(T,objects){
  const ranges=[];
  for(const object of objects){
    if(!object.visible) continue;
    if(object.isInstancedMesh){
      const interval=object.userData.interval;
      if(interval) ranges.push({object,interval});
    }else{
      const box=new T.Box3().setFromObject(object);
      if(!box.isEmpty()) ranges.push({object,box});
    }
  }
  const point=new T.Vector3();
  let previous=-Infinity, covered=false;
  return (position,f,inside)=>{
    if(inside===covered&&Math.abs(position-previous)<10) return;
    previous=position;covered=inside;
    const radius=inside?315:835;
    point.set(f.x,f.y,f.z);
    for(const {object,box,interval} of ranges){
      object.visible=box?box.distanceToPoint(point)<=radius
        :interval[0]<position+radius&&interval[1]>position-radius;
    }
  };
}
