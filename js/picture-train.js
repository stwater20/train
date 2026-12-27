/* Exterior models for the player's train. Units are metres. Built on first
   use of a trackside camera, with shared geometry for repeated coaches.
   Shapes and markings are illustrative, not manufacturer drawings. */
'use strict';
// EMU800 藍面車。前罩從車側向前收圓，連結器藏在有通風孔的兩片罩板內。
// 燈具和發光區都使用同一組曲面座標，側看、轉彎時不會有光點浮在車窗外。
function emu800Cab({T,tex,emuLights},width,height,depth,display,tail){
  const nx=56,ny=32,rim=4;
  const geo=new T.PlaneGeometry(width,height,nx,ny+rim*2);
  const {position:pos,uv}=geo.attributes;
  for(let i=0;i<pos.count;i++){
    const u=i%(nx+1)*2/nx-1,row=Math.floor(i/(nx+1))-rim;
    const v=Math.max(0,Math.min(1,row/ny));
    const edge=Math.abs(u)**6, top=Math.max(0,1-v*7)**2;
    const lower=Math.max(0,(v-.74)/.26)**2;
    let x=u*(width/2+.055-.36*top-.13*lower);
    let y=height*(1-v)-.44-.10*u*u*top+.12*edge*lower;
    const bow=depth+.035-.52*(v-.62)**2-.17*lower-.18*top;
    let z=bow*Math.sqrt(1-u**4);
    // 上下沿各延伸四排頂點，從側邊繞回車殼裡，保留正面燈具的 UV 比例。
    if(row<0||row>ny){
      const t=(row<0?-row:row-ny)/rim;
      const bend=Math.sin(t*Math.PI/2);
      z+=(-.25-z)*t;
      if(row<0){
        y+=.065*bend-.04*t*t;
        x+=u*.07*t;
      }else{
        x-=u*.16*t;
        y+=.24*t*t+.36*t**8;
      }
    }
    uv.setY(i,1-v);
    pos.setXYZ(i,x,y,z);
  }
  geo.computeVertexNormals();
  // 512 × 640。內側下燈稍低，外側是尾燈。白天點亮上燈，低照度再開下燈。
  function paint(x,light){
    const path=(d,c,line=0)=>{
      const shape=new Path2D(d);
      if(line){x.strokeStyle=c;x.lineWidth=line;x.stroke(shape);}
      else{x.fillStyle=c;x.fill(shape);}
    };
    function rect(c,a,b,w,h,r=0){
      x.beginPath();x.roundRect(a,b,w,h,r);x.fillStyle=c;x.fill();
    }
    function circle(c,a,b,r){
      x.beginPath();x.arc(a,b,r,0,2*Math.PI);x.fillStyle=c;x.fill();
    }
    function gradient(a,b,...colours){
      const g=x.createLinearGradient(0,a,0,b);
      colours.forEach((c,i)=>g.addColorStop(i/(colours.length-1),c));
      return g;
    }
    function lamp(a,b,role){
      if(light){
        const on=tail ? role==='tail' : role==='upper'||(role==='lower'&&light==='night');
        if(!on)return;
        const glow=x.createRadialGradient(a,b,1,a,b,36);
        glow.addColorStop(0,tail?'#ff2815':'#fffcec');
        glow.addColorStop(.42,tail?'#ff1808':'#ffdd97');
        glow.addColorStop(.52,tail?'#830c04':'#ac7226');
        glow.addColorStop(1,'#0000');
        circle(glow,a,b,36);
        return;
      }
      if(role==='upper'){
        rect('#111922',a-43,b-31,86,62,24);
        rect(gradient(b-26,b+26,'#0b111d','#4c545e'),a-38,b-26,76,52,20);
      }
      circle('#101825',a,b,role==='upper'?23:31);
      circle(gradient(b-28,b+28,'#555f6c','#131a28','#38414d'),a,b,role==='upper'?21:28);
      circle('#0c1320',a,b,21);
      circle(gradient(b-20,b+20,'#45586a','#172535','#9caeb6'),a,b,19);
      circle(role==='tail'?'#2d1e2c':'#91a2ae',a,b,13);
      circle(role==='tail'?'#381d26':'#424d5c',a,b,10);
      circle('#fffee2aa',a+6,b-6,4);
    }
    if(light){
      // 依底漆保留微弱的環境反射，避免月台背光時只剩懸空的燈點。
      rect('#000',0,0,512,640);
      x.save();
      x.globalAlpha=light==='night'?.34:.16;
      x.drawImage(map.image,0,0);
      x.restore();
    }else{
      rect(gradient(0,640,'#9cabb6','#eef3f4','#bdc6ca','#e2e7e7','#787f84'),0,0,512,640);
      path('M8 0H504C486 305 415 486 256 486S26 305 8 0','#ffcb1b');
      path('M8 0H504C471 280 404 428 256 428S41 280 8 0',gradient(0,430,'#27569f','#124497','#10408e','#1e52aa'));
      path('M47 113Q46 100 64 100H448Q466 100 465 113Q462 211 424 265Q420 272 409 272H103Q92 272 88 265Q50 211 47 113Z','#141f2e');
      path('M56 115Q56 109 68 109H444Q456 109 456 115Q453 206 417 259Q415 263 407 263H105Q97 263 95 259Q59 206 56 115Z',gradient(110,262,'#142438','#223b50','#49647b','#192f42'));
      path('M120 111H242L147 262H111L93 250Z M327 111H383L287 262H236Z','#addaff19');
      x.font='bold 16px sans-serif';x.fillStyle='#f5f7fb';x.fillText(tail?'ED828':'ED827',75,130);
      for(const z of [0,153]){
        x.save();x.translate(z,0);x.lineCap='round';
        path('M215 280L110 235M96 233L196 238','#101b27',5);
        path('M214 278L121 237','#657785',1.3);
        circle('#17232d',215,280,6);x.restore();
      }
      const cover='M97 433Q102 407 141 407H371Q410 407 415 433Q428 526 394 587Q380 612 350 612H162Q132 612 118 587Q84 526 97 433Z';
      path(cover,'#28323a',3);path('M256 408V612','#354047',2);
      for(const a of [161,351])for(let i=0;i<4;i++){
        rect('#f1f3ed',a-21,537+i*10,42,7,3);
        rect('#1e252e',a-21,536+i*10,42,6,3);
      }
      rect('#121d28',201,28,110,59,22);rect('#070e17',206,33,100,49,18);
    }
    x.fillStyle='#ffb956';x.textAlign='center';x.textBaseline='middle';
    x.font='bold 26px sans-serif';x.fillText('往'+display,256,54,86);
    for(const sign of [-1,1]){
      lamp(256+sign*132,58,'upper');
      lamp(256+sign*56,346,'lower');
      lamp(256+sign*122,335,'tail');
    }
  }
  const layer=mode=>tex(512,640,x=>paint(x,mode));
  const map=layer(null),day=layer('day'),night=layer('night');
  const mat=new T.MeshStandardMaterial({map,roughness:.43,metalness:.17,
    emissive:0xffffff,emissiveMap:day,emissiveIntensity:1.18});
  emuLights.push(on=>{mat.emissiveMap=on?night:day;});
  const cab=new T.Mesh(geo,mat);
  cab.name=tail?'EMU800-tail':'EMU800-front';
  cab.castShadow=true;cab.receiveShadow=true;
  return cab;
}

function buildPictureTrain(options,stock,livery,destination){
  const {T,tex,scene,rail}=options;
  const key=stock.key,route=ROUTE.key;
  const mountain=route==='alishan',tram=route==='enoden',red=key.startsWith('kk');
  const jr=ROUTE.tokyoJR||route==='keiyo',loop=key==='e235',express=key==='emu3000';
  const smile=key==='emu800',dmu=key==='dr1000',wood=key==='hinoki',old=key==='e300'||key==='e10';
  const silver='#c9d1d5',ivory='#fff3d5',green=key==='e10'?'#1b4d43':'#125b4c';
  const colour={
    emu800:'#164781',emu900:'#77b834',emu3000:'#bb303a',emu500:'#173b8b',
    dr1000:'#e8762c',ap1000:'#1b71b3',ap2000:'#733895',c301:'#195590',c371:'#194990',c381:'#104c87',c321:'#164794',
    k201:'#1688ad',e233:'#b82246',k205:'#ac223c',k209:'#bf1637',e233chuo:'#ee5e18',e235:'#92c739'
  }[key]||(mountain?'#a72724':red?'#bf1628':tram?green:ROUTE.color||'#3a657b');
  const paint=mountain&&wood?'#bf8044':mountain||red||tram||key==='k201'?colour:express?'#faf8f3':silver;
  const body=mountain||tram?ivory:red?'#fffbea':paint;
  const doors=tram||mountain||express||dmu||key==='kk2100'?2:red&&key!=='kk800'||TRA_LINE||key==='ap1000'||key==='ap2000'?3:4;
  const count=stock.cars||ROUTE.cars, len=(stock.length||TRAIN_LEN)/count;
  const w=livery.w,h=livery.h,bottom=rail+(mountain?.58:.83),roof=bottom+h;
  const half=(len-.52)/2, gauge=ROUTE.gauge||1.435;
  const label=ROUTE.dest||STATIONS.at(-1),display=destination||(REGION==='JP'?label.ja||label.name:label.name);
  const graphite='#1c252d',steel='#636f79',alloy='#a9b2b8';
  // Opaque window reflections keep the coach readable even in dark tunnels.
  function rect(x,c,a,b,p,q,r=0){
    x.fillStyle=c;
    if(!r){x.fillRect(a,b,p,q);return;}
    x.beginPath();x.roundRect(a,b,p,q,r);x.fill();
  }
  function pane(x,a,b,p,q,r=5){
    rect(x,'#e2e7e1',a-1,b-1,p+2,q+3,r);
    rect(x,'#111e27',a,b,p,q,r);
    const glass=x.createLinearGradient(a,b,a+q*.35,b+q);
    glass.addColorStop(0,'#172a3a');glass.addColorStop(.57,'#38586a');glass.addColorStop(.61,'#243f50');glass.addColorStop(1,'#152633');
    rect(x,glass,a+3,b+3,p-6,q-6,r-2);
    x.beginPath();x.moveTo(a+p*.62,b+3);x.lineTo(a+p*.87,b+3);x.lineTo(a+p*.45,b+q-3);x.lineTo(a+p*.2,b+q-3);x.fillStyle='#ccf0ff20';x.fill();
  }
  function led(x,a,b,p,q){
    rect(x,'#10181e',a,b,p,q,3);
    x.fillStyle=old?ivory:'#ffcc69';x.textAlign='center';x.textBaseline='middle';
    x.font='bold '+Math.round(q*.76)+'px sans-serif';x.fillText(display,a+p/2,b+q*.54,p-8);
  }
  function flank(cab,twoDeck,bags,mirror){
    const map=tex(1024,160,(x,W,H)=>{
      if(mirror){x.translate(W,0);x.scale(-1,1);}
      const base=x.createLinearGradient(0,0,0,H);
      [body,'#f4f7f9',body,'#99a4a9',body].forEach((c,i)=>base.addColorStop(i/4,c));
      rect(x,body===silver?base:body,0,0,W,H);
      if(wood)for(let i=0;i<W;i+=8)rect(x,i%3?'#be844d':'#c5905d',i,8,7,H);
      if(tram||mountain||red){
        if(!wood)rect(x,paint,0,96,W,H-96);
        rect(x,paint,0,0,W,red?28:10);
        if(key==='e10'||wood)rect(x,'#d0a054',0,101,W,4);
      }else if(dmu){
        // 不鏽鋼車身：窗上細黃線，腰帶橘色。
        rect(x,'#f2c230',0,19,W,5);
        rect(x,colour,0,98,W,17);
        rect(x,'#f2c230',0,115,W,4);
      }else if(smile){
        rect(x,'#f5c136',0,13,W,4);
        rect(x,'#f9c638',0,97,W,7);
        rect(x,colour,0,104,W,4);
      }else if(!loop){
        rect(x,express?'#253440':colour,0,express?27:97,W,express?67:13);
        rect(x,colour,0,express?95:114,W,5);
        if(jr||key==='emu900')rect(x,colour,0,4,W,6);
      }
      for(let i=0;i<4;i++)rect(x,'#14233622',0,131+i*6,W,1);
      rect(x,'#151f2c',0,155,W,5);
      const n=twoDeck?2:doors,D=mountain?68:express?47:tram?90:70;
      const lead=cab?108:n===2?70:106, interval=(W-2*lead)/(n-1);
      if(bags){
        for(const pos of [185,425,665,905]){
          rect(x,steel,pos-74,12,148,141,3);
          rect(x,body,pos-72,14,144,137);
          rect(x,colour,pos-72,97,144,13);
          rect(x,graphite,pos,15,1,135);
          for(const s of [-1,1])rect(x,alloy,pos+s*14-3,69,6,9,2);
        }
        return;
      }
      if(cab){
        rect(x,graphite,13,23,43,129,2);rect(x,paint,14,24,41,127);
        if(smile){
          rect(x,'#f9c638',14,97,41,7);
          rect(x,colour,14,104,41,4);
        }
        pane(x,18,34,33,55);rect(x,'#dfd8c5',47,99,4,14);
        x.save();
        if(mirror){x.translate(374,0);x.scale(-1,1);}
        led(x,156,9,62,14);x.restore();
      }
      for(let i=0;i<n;i++){
        const a=lead+i*interval;
        rect(x,'#657278',a-D/2-1,17,D+2,138,5);
        rect(x,loop?colour:paint,a-D/2,18,D,135,4);
        if(tram||mountain||red)rect(x,body,a-D/2,28,D,67);
        const leaves=express||old||mountain||key==='kk800'?1:2;
        for(let j=0;j<leaves;j++){
          const m=a-D/2+D*j/leaves;
          pane(x,m+5,35,D/leaves-10,51);
          if(smile){
            rect(x,'#f9c638',m,97,D/leaves,7);
            rect(x,colour,m,104,D/leaves,4);
          }
          if(j)rect(x,graphite,m,21,1,132);
          rect(x,'#dbe7e6',m+7,89,10,2);
        }
        rect(x,alloy,a-D/2-3,149,D+6,4);
        if(i===n-1)break;
        const area=interval-D-24,windows=twoDeck?9:express?10:tram||mountain?7:dmu?8:TRA_LINE||red?3:2;
        for(let j=0;j<windows;j++){
          const m=a+D/2+12+j*area/windows,p=area/windows-(old?7:4);
          if(twoDeck){pane(x,m,14,p,42);pane(x,m,97,p,40);continue;}
          pane(x,m,32,p,58);
          if(!express&&!jr)rect(x,'#62727a',m,48,p,2);
          if(tram||mountain)rect(x,'#aaa796',m-2,91,p+4,3);
          if(jr)rect(x,'#a4b6be',m,32,p,2);
        }
      }
      rect(x,'#fff9de77',0,2,W,2);
    });
    return new T.MeshStandardMaterial({map,emissive:0x302f2b,emissiveMap:map,roughness:.53,metalness:.16});
  }
  function nose(){
    const map=tex(384,384,(x,W,H)=>{
      if(dmu){diesel(x,W,H);return;}
      const band=tram||red||mountain?paint:colour;
      rect(x,tram||red||mountain||loop?band:body,0,0,W,H);
      if(old||tram||red)rect(x,body,0,39,W,199);
      if(key==='emu900'){
        rect(x,'#243340',0,0,W,310);
        for(const [offset,c] of [[0,body],[26,colour]]){
          x.beginPath();x.moveTo(0,184+offset);
          x.bezierCurveTo(85,236+offset,75,257+offset,192,257+offset);
          x.bezierCurveTo(309,257+offset,299,236+offset,384,184+offset);
          x.lineTo(W,H);x.lineTo(0,H);x.fillStyle=c;x.fill();
        }
      }else if(!tram&&!red&&!mountain){
        if(!loop)rect(x,colour,0,232,W,47);
        if(express)rect(x,body,0,244,W,35);
        if(jr||express)rect(x,graphite,loop?33:13,2,loop?318:358,222,26);
      }
      const split=tram||red||key==='emu500'||mountain;
      if(split){
        rect(x,graphite,137,47,110,320,6);
        rect(x,body,140,49,104,315,4);
        for(let j=0;j<3;j++)pane(x,15+119*j,73,115,141,9);
        rect(x,alloy,145,261,5,29);
      }else{
        const inset=loop?39:23;
        pane(x,inset,60,W-inset*2,150,17);
        if(!express&&!jr)rect(x,graphite,187,61,10,149);
      }
      for(const m of [0,1]){
        x.save();x.translate((split?76:115)+m*(split?231:154),201);x.rotate(-.47);
        rect(x,graphite,-2,-82,5,82);rect(x,'#10181c',-36,-86,85,5);x.restore();
      }
      led(x,102,14,180,39);
      if(loop){
        for(let i=0;i<6;i++)for(let j=0;j<18;j++)if((i*11+j*5)%7>i)rect(x,'#f4f7dd',j*22,238+i*13,19,10);
      }
      if(!old&&!mountain&&!loop){
        x.font='bold 16px monospace';x.fillStyle=red||tram?ivory:graphite;
        x.fillText(key.toUpperCase().replace('KK','').replace(/^E(?=1000)/,''),192,318,84);
      }
      rect(x,graphite,0,352,W,32);rect(x,steel,0,357,W,5);
      const shade=x.createLinearGradient(0,0,W,0);
      for(const [i,c] of [[0,'#0004'],[.055,'#fcfbda23'],[.14,'#fff0'],[.86,'#fff0'],[.96,'#fff3'],[1,'#0005']])shade.addColorStop(i,c);
      rect(x,shade,0,0,W,H);
    });
    return new T.MeshStandardMaterial({map,emissive:0x36332e,emissiveMap:map,roughness:.42,metalness:.12});
  }
  // DR1000：黃色貫通門、黑框側窗、橘黃 V 形線條和警戒斜紋裙板。
  function diesel(x,W,H){
    const poly=(c,...p)=>{x.beginPath();p.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.fillStyle=c;x.fill();};
    rect(x,colour,0,0,W,H);rect(x,silver,14,14,W-28,300,12);
    for(const [d,c] of [[0,colour],[30,'#f2c230'],[46,silver]])poly(c,[0,196+d],[192,268+d],[W,196+d],[W,H],[0,H]);
    for(const s of [0,1]){
      x.save();if(s){x.translate(W,0);x.scale(-1,1);}
      rect(x,graphite,20,52,112,142,10);pane(x,28,62,97,124,7);
      rect(x,graphite,24,30,46,46,22);
      x.beginPath();x.arc(47,53,16,0,7);x.fillStyle='#fff6d6';x.fill();
      x.beginPath();x.arc(40,303,12,0,7);x.fillStyle='#b72e25';x.fill();
      x.save();x.translate(84,190);x.rotate(-.42);rect(x,'#10181c',-2,-76,5,76);rect(x,'#10181c',-28,-78,60,4);x.restore();
      x.restore();
    }
    rect(x,graphite,137,26,110,300,5);rect(x,'#f2c230',142,31,100,292,3);
    pane(x,160,64,64,118,6);rect(x,alloy,150,214,6,34);
    led(x,146,34,92,22);
    x.font='bold 17px monospace';x.fillStyle=graphite;x.textAlign='center';x.fillText('DRC 1015',192,286,84);
    rect(x,'#f2c230',0,336,W,48);
    for(let i=-1;i<13;i++)poly(graphite,[i*34,336],[i*34+17,336],[i*34+41,H],[i*34+24,H]);
  }
  // One batch of coloured hardware for a whole car. Reuse it across the consist.
  const box=new T.BoxGeometry(1,1,1).toNonIndexed(),cylinder=new T.CylinderGeometry(1,1,1,16).toNonIndexed();
  const partsMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.54,metalness:.26});
  function hardware(){
    const points=[],colours=[],p=new T.Vector3();
    function part(col,x,y,z,a,b,c,angle=0,shape=box,side=false){
      const color=new T.Color(col),v=shape.attributes.position;
      const mat=new T.Matrix4().makeRotationFromEuler(new T.Euler(angle,0,side?Math.PI/2:0));
      for(let i=0;i<v.count;i++){
        p.fromBufferAttribute(v,i);
        p.set(p.x*a,p.y*b,p.z*c).applyMatrix4(mat);
        points.push(x+p.x,y+p.y,z+p.z);colours.push(color.r,color.g,color.b);
      }
    }
    function finish(){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(colours,3));
      geo.computeVertexNormals();
      return new T.Mesh(geo,partsMaterial);
    }
    return {part,finish};
  }
  const mats=new Map(),shellMat=new T.MeshStandardMaterial({color:body,roughness:.55,metalness:.16});
  const prop=(name,build)=>{if(!mats.has(name))mats.set(name,build());return mats.get(name);};
  const profile=new T.Shape();
  const a=w/2;
  profile.moveTo(-a+.12,0);profile.lineTo(a-.12,0);
  profile.quadraticCurveTo(a,0,a,.18);profile.lineTo(a,h-.31);
  profile.quadraticCurveTo(a,h,a-.44,h);profile.lineTo(-a+.44,h);
  profile.quadraticCurveTo(-a,h,-a,h-.31);profile.lineTo(-a,.18);
  profile.quadraticCurveTo(-a,0,-a+.12,0);
  const geometry=new T.ExtrudeGeometry(profile,{depth:half*2-.22,bevelSegments:4,bevelThickness:.11,bevelSize:.058,curveSegments:6});
  geometry.translate(0,bottom,-half+.11);
  const shell=new T.Mesh(geometry,shellMat);
  shell.castShadow=true;shell.receiveShadow=true;
  const sideGeo=new T.PlaneGeometry(half*2-.22,h-.36);
  // Bow the cab in both axes. Older gangway doors stay closer to vertical.
  const bow=express?.43:key==='emu900'?.235:tram||red?.075:dmu?.06:.115;
  const noseDepth=(u,v)=>.009+bow*(1-u**4)*(.56+.44*(1-v*v));
  const faceGeo=new T.PlaneGeometry(w,h-.17,32,16);
  const coords=faceGeo.attributes.position;
  for(let i=0;i<coords.count;i++){
    const u=coords.getX(i)/a,v=coords.getY(i)*2/(h-.17);
    const shoulder=Math.max(0,(v-.75)*4);
    coords.setXYZ(i,u*(a-.21*shoulder**2),coords.getY(i),noseDepth(u,v));
  }
  faceGeo.computeVertexNormals();
  const headGlow=new T.MeshBasicMaterial({color:0xfff5ce}),tailGlow=new T.MeshBasicMaterial({color:0xfa4332});
  const wheelRadius=mountain?.305:.39;
  function car(cab,tail,pan,twoDeck){
    const g=new T.Group();
    const {part,finish}=hardware();
    const steam=mountain&&cab&&key==='sl31',diesel=mountain&&cab&&!steam;
    const face=tail?1:-1;
    const inset=smile&&(cab||tail)?1.32:0;
    if(!steam&&!diesel){
      const hull=shell.clone();
      hull.scale.z=1-inset/(2*half);hull.position.z=-face*inset/2;
      g.add(hull);
    }
    part(graphite,0,bottom-.08,-face*inset/2,w*.83,.29,half*2-inset);
    part(steel,0,bottom-.32,0,w*.64,.36,len*.31);
    for(const d of [-1,1]){
      const pivot=d*(half-(len>16?2.34:1.86));
      part(graphite,0,rail+.44,pivot,w*.75,.41,2.83);
      for(const s of [-1,1]){
        part(steel,s*w*.381,rail+.39,pivot,.11,.18,2.61);
        for(const t of [-1,1]){
          const z=pivot+t*(mountain?.83:1);
          part('#272c30',s*gauge/2,rail+wheelRadius,z,wheelRadius,.16,wheelRadius,0,cylinder,true);
          part(alloy,s*w*.386,rail+wheelRadius,z,.16,.16,.16,0,cylinder,true);
        }
      }
      if(steam||diesel)continue;
      const bags=tail&&key==='ap2000',driver=cab||(smile&&tail),mirror=driver&&d===-face;
      const sides=new T.Mesh(sideGeo,prop('s'+driver+twoDeck+bags+mirror,()=>flank(driver,twoDeck,bags,mirror)));
      sides.scale.x=1-inset/(2*half-.22);
      sides.rotation.y=d*Math.PI/2;sides.position.set(d*(a+.06),bottom+h/2-.077,-face*inset/2);
      g.add(sides);
      if(dmu){
        const z=d*len*.2;
        part('#8b9295',0,roof+.17,z,w*.62,.34,len*.2);
        part(graphite,0,roof+.36,z,w*.4,.05,len*.13);
        for(let n=0;n<4;n++)part('#777f83',d*w*.24,roof+.11,(n-1.5)*len*.05,.3,.2,.42);
        part(graphite,d*w*.36,roof+.3,-half*.8,.09,.62,.09,0,cylinder);
      }else if(!mountain){
        const z=d*len*.211;
        part(alloy,0,roof+.18,z,w*.64,.265,len*.19);
        part(steel,0,roof+.32,z,w*.5,.036,len*.156);
        for(let n=-5;n<=5;n++)part('#95a2a7',0,roof+.35,z+n*len*.014,w*.51,.028,.05);
      }
    }
    if(pan){
      const rise=Math.max(.7,rail+5.25-roof);
      const z=half*.73;
      part(steel,0,roof+.15,z,1.2,.21,1.42);
      for(const s of [-1,1]){
        part(graphite,s*.19,roof+.13+rise*.235,z,.05,.06,1.48,Math.asin(rise*.33));
        part(graphite,s*.19,roof+.13+rise*.705,z,.05,.06,1.48,-Math.asin(rise*.33));
      }
      part(graphite,0,roof+.13+rise*.94,z+.61,1.58,.07,.14);
    }
    if(steam||diesel){
      part(paint,0,bottom+.02,0,w,.42,half*2);
      const coat=steam?'#272e30':'#b91e26',top=bottom+2.32;
      part(coat,0,bottom+1.14,half*.46,w-.05,2.28,half*.68);
      for(const s of [-1,1])part('#658595',s*.57,bottom+1.76,half*.117,.81,.68,.11);
      part(graphite,0,top,half*.46,w+.15,.18,half*.75);
      for(const s of [-1,1]){
        part('#183747',s*w*.5,bottom+1.61,half*.46,.11,.92,half*.39);
        part(alloy,s*.88,bottom+.9,-half*.44,.037,.046,half*1.09);
        for(let i=0;i<5;i++)part(alloy,s*.88,bottom+.56,half*(-.96+i*.25),.042,.7,.042);
      }
      if(steam){
        part(graphite,0,bottom+1,-half*.37,.7,half*1.2,.7,Math.PI/2,cylinder);
        part('#252326',0,bottom+1.85,-half*.76,.21,1.28,.21,0,cylinder);
        part(steel,0,bottom+2.53,-half*.76,.29,.13,.29,0,cylinder);
        for(const z of [-.3,-.05])part('#222325',0,bottom+1.78,half*z,.31,.59,.31,0,cylinder);
        for(let i=0;i<5;i++)part('#64583b',0,bottom+1,half*(-.74+i*.19),.723,.045,.723,Math.PI/2,cylinder);
      }else{
        part(coat,0,bottom+.88,-half*.38,1.4,1.65,half*1.18);
        part(ivory,0,bottom+1.56,-half*.38,1.42,.19,half*1.18);
        for(let i=0;i<8;i++)part(graphite,0,bottom+.68+.06*i,-half*.973,1.13,.03,.024);
        part(ivory,0,bottom+1.56,-half*.973,1.42,.19,.024);
        for(const s of [-1,1])for(let i=0;i<12;i++)part(graphite,s*.71,bottom+.95,-half*.8+.2*i,.04,.76,.055);
      }
    }
    if(inset){
      const hood=face*(half-inset-.46);
      part(steel,0,roof+.075,hood,1.74,.06,.64);
      part(alloy,0,roof+.15,hood,1.54,.12,.52);
      for(const s of [-1,1])part(graphite,s*.62,roof+.21,hood,.08,.05,.38);
      const end=emu800Cab(options,w,h+.44,inset,display,tail);
      end.rotation.y=cab?Math.PI:0;
      end.position.set(0,bottom,face*(half-inset-.025));
      g.add(end);
    }else if(cab||tail){
      // 駕駛室端的車頂斜罩。
      if(dmu)part('#9aa1a4',0,roof+.1,face*half*.86,w*.66,.22,len*.1,-face*.07);
      if(!steam&&!diesel){
        const front=new T.Mesh(faceGeo,prop('f',nose));
        front.rotation.y=cab?Math.PI:0;
        front.position.set(0,bottom+h/2-.053,face*half);g.add(front);
      }
      const z=face*half;
      part(steel,0,bottom-.09,z,w*.79,.42,.16);
      for(const d of [-1,1]){
        part('#434d54',d*w*.272,bottom-.26,z-.065*face,w*.21,.22,.22);
        part(alloy,d*w*.273,bottom-.13,z+.085*face,w*.227,.034,.028);
        for(let i=0;i<3;i++)part(graphite,d*w*.27,bottom-.05+.044*i,z+.087*face,.46,.021,.018);
      }
      part(steel,0,bottom-.063,z+face*.1,.57,.28,.37);
      part(graphite,0,bottom-.08,z+face*.3,.36,.19,.23);
      const high=loop||key==='e233'||key==='e233chuo'||key==='c381'||dmu;
      for(const s of [-1,1]){
        const x=s*w*(dmu?.378:high?.307:mountain?.189:.335),y=bottom+h*(dmu?.86:high?.837:mountain&&cab?.42:.205);
        const round=tram||mountain||dmu;
        const depth=mountain&&cab?0:noseDepth(2*x/w,(y-bottom-h/2+.053)*2/(h-.17));
        const bezel=z+face*depth;
        part(graphite,x,y,bezel,.42,.23,.153);
        part(alloy,x,y,bezel+face*.074,.346,.151,.02);
        const light=new T.Mesh(round?new T.CircleGeometry(.087,16):new T.PlaneGeometry(.28,.096),tail?tailGlow:headGlow);
        light.position.set(x,y,bezel+face*.087);light.rotation.y=cab?Math.PI:0;g.add(light);
      }
    }
    if(!tail)part(graphite,0,bottom+h*.42,half+.24,w*.57,h*.78,.54);
    g.add(finish());
    return g;
  }
  const library=new Map();
  return Array.from({length:count},(_,i)=>{
    const args=[i===0,i===count-1,ROUTE.electric&&!ROUTE.thirdRail&&i%3===1,route==='chuo'&&(i===3||i===4)];
    const id=args.join('-');
    if(!library.has(id))library.set(id,car(...args));
    const g=library.get(id).clone();
    g.userData.center=(i+.5)*len;
    g.userData.stock=key;
    g.visible=false;scene?.add(g);
    return g;
  });
}
