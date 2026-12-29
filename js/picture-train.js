/* Exterior models shared by the player's train and passing trains.
   Distances are in metres. Profile dimensions are estimates from photographs. */
'use strict';

// 讓燈具、玻璃與車漆沿同一片曲面延伸到兩側，接回車殼。保留正面的 UV 比例。
function roundedCabShell(T,width,height,depth,sweep){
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
    const bow=depth+.035-sweep*(v-.62)**2-.17*lower-.18*top;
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
  return geo;
}
// EMU800 藍面車，連結器藏在有通風孔的兩片罩板內。
function emu800Cab({T,tex,emuLights},width,height,depth,display,tail){
  const geo=roundedCabShell(T,width,height,depth,.52);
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

// Dimensions for the prototype used by traffic on this route. A player-selected
// formation may have different car lengths, so always position it by car centre.
function pictureTrainDimensions(){
  const stock=TRAINS[ROUTE.key][0];
  const cars=stock.cars||ROUTE.cars, len=(stock.length||ROUTE.trainLen)/cars;
  const [w,h]=({
    alishan:[2.3,2.7],enoden:[2.5,3],tamsui:[3.1,3.3],keiyo:[2.95,3.3],
    keikyu:[2.8,3.2],haneda:[2.8,3.2],pingxi:[2.69,3.35],airport:[3,3.4],
    shinkansen:[3.34,3.37],thsr:[3.38,3.38]
  })[ROUTE.key]||({ap1000:[3,3.4],c321:[3.1,3.3],c381:[3.1,3.3],c371:[3.1,3.3]})[stock.key]||[2.9,3.2];
  return {cars,len,w,h};
}

function buildPictureTrain(options,stock,livery,destination){
  const {T,tex,scene,rail}=options;
  const key=stock.key,route=ROUTE.key;
  const mountain=route==='alishan',tram=route==='enoden',red=key.startsWith('kk');
  const jr=ROUTE.tokyoJR||route==='keiyo',loop=key==='e235',taroko=key==='taroko',puyuma=key==='puyuma';
  const express=key==='emu3000'||taroko||puyuma,chu=key==='chu',push=key==='ppush',hauled=chu||push;
  const smile=key==='emu800',dmu=key==='dr1000',wood=key==='hinoki',old=key==='e300'||key==='e10';
  const light=key==='danhai'||key==='ankeng',medium=key==='medium',wenhu=key==='c370';
  const airport=key==='ap1000'||key==='ap2000',wing=key==='c381',classic=key==='kk800';
  const silver='#c9d1d5',ivory='#fff3d5';
  const colour={
    emu800:'#164781',emu900:'#81ca33',emu3000:'#f6f7f4',emu500:'#173b8b',taroko:'#e67a1b',
    puyuma:'#d62b47',chu:'#e16b32',ppush:'#f57229',
    dr1000:'#e8762c',ap1000:'#1263c4',ap2000:'#bc64a5',c301:'#2358ac',c371:'#2358ac',c381:'#1b68bb',c321:'#2358ac',
    c370:'#2257a3',danhai:'#53cfe9',ankeng:'#d5bc8a',medium:ROUTE.metro==='y'?'#ffd332':'#5cbbe2',
    k201:'#39a9d1',e233:'#c21937',k205:'#ac223c',k209:'#bf1637',e233chuo:'#ee5e18',e235:'#92c739',
    e1000:'#859a73',e10:'#253e85',e300:'#125b4c',e500:'#13615a'
  }[key]||(mountain?'#a72724':options.yellow?'#f6cf25':red?'#bf1628':ROUTE.color||'#3a657b');
  const paint=mountain&&wood?'#bf8044':mountain||red||tram||key==='k201'?colour:
    express||wenhu||medium?'#f7f8f5':light?colour:silver;
  const body=mountain||tram||chu?ivory:red?'#fffbea':paint;
  const doors=tram||mountain||express||dmu||wenhu||key==='kk2100'?2:
    red&&!classic||TRA_LINE||airport||medium?3:4;
  const count=stock.cars||ROUTE.cars, len=(stock.length||ROUTE.trainLen)/count;
  const w=light?2.65:wenhu?2.54:medium?2.8:livery.w;
  const h=light?2.85:wenhu?2.74:livery.h,bottom=rail+(light?.36:mountain?.58:.83),roof=bottom+h;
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
  // Intercity stock. On hauled trains there are no passenger windows or
  // vestibules on the power car. E200 has a cab at both ends of the locomotive.
  function intercitySide(x,cab,mirror){
    const box=(...p)=>rect(x,...p),glass=(...p)=>pane(x,...p);
    const band=(c,y,h)=>box(c,0,y,1024,h);
    const line=(d,c,w)=>{x.strokeStyle=c;x.lineWidth=w;x.stroke(new Path2D(d));};
    if(chu){
      band(colour,cab?48:92,112);
      band(ivory,cab?51:94,cab?7:5);
      band('#ad4c28',151,4);
    }else if(push){
      band(colour,39,60);band('#b8182c',104,4);band('#bd2330',141,3);
      for(let i=0;i<8;i++)band('#3e46541f',118+2.7*i,1);
    }else if(taroko){
      band(graphite,38,55);band(colour,93,14);
    }else if(puyuma){
      box(colour,cab?183:0,116,1024,21);box(colour,cab?189:0,141,1024,7);
    }else box('#a93130',cab?100:0,8,1024,2);
    band('#151f2c',155,5);
    if(cab&&hauled){
      for(const end of chu?[0,1]:[0]){
        x.save();
        if(end){x.translate(1024,0);x.scale(-1,1);}
        glass(5,16,63,36);
        box('#512c27',76,16,41,136,3);box(colour,78,18,37,132,2);
        box(chu?ivory:silver,78,18,37,chu?30:22);
        box(chu?ivory:'#a5afb4',78,chu?51:100,37,chu?7:49);
        glass(83,25,26,32);
        for(const a of [71,121])box(silver,a,65,3,73);
        x.restore();
      }
      if(push){
        for(const a of [196,557,760]){
          box('#67727c',a,24,130,55,3);
          for(let i=0;i<12;i++)box(graphite,a+3,26+i*4.3,124,3);
        }
      }else for(let j=0;j<8;j++)box('#85411f4a',155+100*j,9,1.5,134);
      return;
    }
    if(cab){
      glass(4,28,57,58,9);
      box(steel,73,19,41,131,3);box(body,74,20,39,129,3);glass(80,33,27,49);
      if(puyuma){
        line('M21 90C74 30 240 27 180 82C148 114 85 44 87 87S94 132 139 108',colour,6);
        line('M74 137Q91 40 150 43M128 65Q108 112 212 131',colour,3);
      }
    }
    const first=cab?228:67,last=957;
    for(const a of [first,last]){
      box(steel,a-23,17,46,137,3);box(body,a-22,18,44,135,3);
      if(chu)box(colour,a-22,20,44,133);
      if(push)box(colour,a-22,39,44,60);
      if(taroko){box(graphite,a-22,38,44,55);box(colour,a-22,93,44,14);}
      if(puyuma){box(colour,a-22,116,44,21);box(colour,a-22,141,44,7);}
      glass(a-13,40,26,45);box(alloy,a-23,148,46,5);
      box(steel,a+14,94,4,11,1);
    }
    const windows=chu?10:push?12:key==='emu3000'?(cab?10:13):cab?8:10;
    const pitch=(last-first-87)/windows;
    for(let j=0;j<windows;j++){
      const a=first+45+pitch*j;
      glass(a,chu?34:41,pitch-(chu?11:push?7:14),chu?54:48,chu||push?5:9);
      if(chu)box(alloy,a,88,pitch-11,2);
    }
    if(!chu){
      x.save();
      if(mirror){x.translate(2*first+168,0);x.scale(-1,1);}
      led(x,first+52,17,64,15);
      x.restore();
    }
  }
  function flank(cab,twoDeck,bags,mirror,n){
    const map=tex(1024,160,(x,W,H)=>{
      if(mirror){x.translate(W,0);x.scale(-1,1);}
      const base=x.createLinearGradient(0,0,0,H);
      [body,'#f4f7f9',body,'#99a4a9',body].forEach((c,i)=>base.addColorStop(i/4,c));
      rect(x,body===silver?base:body,0,0,W,H);
      if(hauled||express)return intercitySide(x,cab,mirror);
      function belt(a,width){
        const band=(c,y,height)=>rect(x,c,a,y,width,height);
        if(smile){band('#f9c638',97,7);band(colour,104,4);}
        else if(wing||key==='emu500'){band(colour,96,12);band(colour,112,4);}
        else if(key==='e1000'){band(colour,96,8);band(colour,109,38);}
        else if(classic)band(body,94,9);
        else if(wenhu){band('#73b272',98,3);band(colour,104,49);}
        else if(key==='e10'||key==='e500'||wood)band('#cea050',99,3);
        else if(!express&&!tram&&!red&&!mountain&&!light&&!loop&&key!=='k201')band(colour,97,17);
      }
      if(wood)for(let i=0;i<W;i+=8)rect(x,i%3?'#be844d':'#c5905d',i,8,7,H);
      if(classic)rect(x,paint,0,0,W,H);
      else if((tram&&key!=='e1000')||mountain||red){
        if(!wood)rect(x,paint,0,96,W,H-96);
        rect(x,paint,0,0,W,red?28:14);
      }else if(dmu){
        rect(x,'#f2c230',0,19,W,5);rect(x,'#f2c230',0,114,W,4);
      }else if(light||medium||wenhu){
        rect(x,graphite,0,23,W,71);
        if(medium)rect(x,colour,0,9,W,9);
      }else if(smile)rect(x,'#f5c136',0,13,W,4);
      else if(airport||jr&&!['k201','k205','e235'].includes(key))rect(x,colour,0,6,W,8);
      belt(0,W);
      for(let i=0;i<4;i++)rect(x,'#14233622',0,131+i*6,W,1);
      rect(x,'#151f2c',0,155,W,5);
      const D=light?200:mountain?68:express||classic?47:tram?90:70;
      const lead=light?W/2:cab?108:n===2?70:106, interval=(W-2*lead)/Math.max(1,n-1);
      if(light){
        for(const f of n?[.23,.77]:[.21,.5,.79])pane(x,W*f-111,26,222,65);
        if(!n)return;
      }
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
      if(cab&&!light&&!medium&&!wenhu){
        rect(x,graphite,13,23,43,129,2);rect(x,paint,14,24,41,127);
        belt(14,41);
        pane(x,18,34,33,55);rect(x,'#dfd8c5',47,99,4,14);
        x.save();
        if(mirror){x.translate(374,0);x.scale(-1,1);}
        led(x,156,9,62,14);x.restore();
      }
      for(let i=0;i<n;i++){
        const a=lead+i*interval;
        rect(x,'#657278',a-D/2-1,17,D+2,138,5);
        rect(x,loop?colour:paint,a-D/2,18,D,135,4);
        if(tram||mountain||red&&!classic)rect(x,body,a-D/2,28,D,67);
        if(loop)rect(x,colour,a-D/2,0,D,19);
        if(!airport&&!wing)belt(a-D/2,D);
        const leaves=express||tram||mountain||classic?1:2;
        for(let j=0;j<leaves;j++){
          const m=a-D/2+D*j/leaves;
          pane(x,m+5,35,D/leaves-10,51);
          if(j)rect(x,graphite,m,21,1,132);
          rect(x,'#dbe7e6',m+7,89,10,2);
        }
        rect(x,alloy,a-D/2-3,149,D+6,4);
        if(i===n-1)break;
        const area=interval-D-24,windows=twoDeck?9:express?10:tram||mountain?7:dmu?8:TRA_LINE||red?3:2;
        for(let j=0;j<windows;j++){
          const m=a+D/2+12+j*area/windows,p=area/windows-(old?7:4);
          if(twoDeck){pane(x,m,14,p,42);pane(x,m,97,p,40);continue;}
          pane(x,m,express?39:32,p,express?45:58,express?10:5);
          if(!express&&!jr&&!medium&&!wenhu)rect(x,'#62727a',m,48,p,2);
          if(tram||mountain)rect(x,'#aaa796',m-2,91,p+4,3);
          if(jr)rect(x,'#a4b6be',m,32,p,2);
        }
      }
      rect(x,'#fff9de77',0,2,W,2);
    });
    return new T.MeshStandardMaterial({map,emissive:hauled||express?0x090908:0x302f2b,emissiveMap:map,roughness:.53,metalness:.16});
  }
  function nose(tail){
    const lamps=[];
    const map=tex(384,384,(x,W,H)=>{
      const image={x,W,H,key,display,tail,colour,paint,body,rect,pane,led,metro:ROUTE.metro};
      if(dmu)diesel(x,W,H,tail);
      else if(hauled||taroko||puyuma)intercityCab(x,tail,lamps);
      else if(mountain){
        // 林鐵客車尾端的貫通門，不另外加一組駕駛室與行先牌。
        rect(x,body,0,0,W,H);rect(x,paint,0,191,W,193);rect(x,paint,0,0,W,23);
        rect(x,graphite,126,35,132,349,8);rect(x,paint,136,43,112,327,4);
        for(const u of [14,143,272])pane(x,u,54,98,121);
        rect(x,alloy,149,208,9,34);
      }else if(!paintTaiwanCab(image)&&!paintJapanCab(image)){
        throw new Error('No cab artwork for '+key);
      }
      const shade=x.createLinearGradient(0,0,W,0);
      for(const [i,c] of [[0,'#0004'],[.055,'#fcfbda23'],[.14,'#fff0'],[.86,'#fff0'],[.96,'#fff3'],[1,'#0005']])shade.addColorStop(i,c);
      rect(x,shade,0,0,W,H);
    });
    // Keep illuminated glass visible in the dark without lighting the whole bodyshell.
    const glow=tex(384,384,x=>{
      // Cream paint on E200 is nearly the colour of a headlight. Use the
      // actual lens centres, including the pair on the EMU3000 cab texture.
      if(key==='emu3000')lamps.push(...(tail?[[110,222,8],[274,222,8]]:[[168,38,15],[216,38,15]]));
      if(lamps.length){
        rect(x,'#000',0,0,384,384);
        x.globalAlpha=.2;x.drawImage(map.image,0,0);x.globalAlpha=1;
        if(puyuma)x.drawImage(map.image,144,10,96,33,144,10,96,33);
        for(const [a,b,r] of lamps){
          const light=x.createRadialGradient(a,b,r*.5,a,b,r*2.2);
          light.addColorStop(0,tail?'#ff3b31':'#fffbdc');
          light.addColorStop(.23,tail?'#ff1610':'#ffe9ae');
          light.addColorStop(.36,tail?'#c1110d82':'#fabe697f');
          light.addColorStop(1,'#0000');
          rect(x,light,a-3*r,b-3*r,r*6,r*6);
        }
        return;
      }
      x.drawImage(map.image,0,0);
      const pixels=x.getImageData(0,0,384,384),rgba=pixels.data;
      for(let i=0;i<rgba.length;i+=4){
        const r=rgba[i],g=rgba[i+1],b=rgba[i+2];
        const lit=tail?r>235&&g<105&&b<105:r>246&&g>229&&b<231;
        if(!lit){rgba[i]=r*.2;rgba[i+1]=g*.2;rgba[i+2]=b*.2;}
      }
      x.putImageData(pixels,0,0);
    });
    return new T.MeshStandardMaterial({map,emissive:0xffffff,emissiveMap:glow,roughness:.42,metalness:.12});
  }
  // The four TRA liveries follow the photographs in art/rolling-stock.
  // Only the headlamps are lit at the leading end, markers at the trailing end.
  function intercityCab(x,tail,lamps){
    const box=(...v)=>rect(x,...v),ink='#111923';
    function line(d,c,r=0){
      const shape=new Path2D(d);
      if(r){x.lineWidth=r;x.strokeStyle=c;x.stroke(shape);}
      else{x.fillStyle=c;x.fill(shape);}
    }
    function both(draw){
      x.save();draw();x.translate(384,0);x.scale(-1,1);draw();x.restore();
    }
    function lens(a,b,r,red=false){
      const on=red===tail;
      for(const [s,c] of [[1.22,ink],[1,steel],[.82,on?red?'#ff2924':'#fff7d8':red?'#692e30':'#52616c'],[.53,on?red?'#ff5546':'#ffffdf':'#293443']]){
        x.beginPath();x.arc(a,b,s*r,0,2*Math.PI);x.fillStyle=c;x.fill();
      }
      if(on){
        lamps.push([x.getTransform().a<0?384-a:a,b,r]);
        const glow=x.createRadialGradient(a,b,r*.45,a,b,r*2.2);
        glow.addColorStop(0,red?'#ff150dbb':'#fff1b2a8');glow.addColorStop(1,'#0000');
        box(glow,a-3*r,b-3*r,r*6,r*6);
      }
      box('#fff8',a-r*.34,b-r*.49,.53*r,.33*r,2);
    }
    function wiper(arm){
      line(arm,'#8b98a3',5);line(arm,ink,3);
    }
    function label(txt,c,a,b,width,size){
      x.fillStyle=c;x.font='bold '+size+'px sans-serif';x.textAlign='center';x.fillText(txt,a,b,width);
    }
    function skirt(){
      box('#292f37',0,311,384,73);
      for(let j=-1;j<8;j++){
        x.save();x.translate(j*62,0);
        line('M0 311H30L76 384H46Z','#e2ae1b');
        x.restore();
      }
      box(steel,41,373,302,11);
    }
    if(chu){
      box(ivory,0,0,384,384);box(colour,0,126,384,258);
      if(tail){
        // The final vehicle is a coach with a gangway and marker lamps.
        box(colour,0,0,384,384);
        box(ink,107,42,170,321,8);box('#6f797f',121,55,142,296,6);
        box('#d5632a',131,60,122,276,4);pane(x,150,91,84,100,10);
        box(alloy,228,213,10,28,3);box(steel,109,332,166,21);
        both(()=>{lens(64,231,13,true);box(alloy,80,63,4,194);});
        return;
      }
      both(()=>{
        pane(x,14,49,161,57,9);
        wiper('M72 36L111 84M51 61L131 93M142 35L151 91M139 54L159 99');
        lens(86,23,9,true);
        line('M0 131Q97 149 192 245','#fff2cf',14);
        box('#392a22',79,134,64,26,5);
        line('M1 268H181M33 297V280H128V296','#8a371e',5);
        line('M1 266H181M33 295V278H128V294','#f1b685',2);
      });
      for(const a of [111,273])label('E229',ivory,a,154,60,21);
      box('#423d35',155,0,74,43,7);both(()=>lens(176,19,14));
      skirt();
      both(()=>{
        line('M57 315Q51 378 117 366Q140 364 146 314',ink,8);
        for(const a of [53,74,95])box('#973429',a,308,14,14,3);
      });
      return;
    }
    const base=x.createLinearGradient(0,0,0,384);
    [push?'#93a1ad':'#d1dbe0','#f5f7f6',push?'#bbc6cf':'#f9f8ef','#acb6ba'].forEach((c,i)=>base.addColorStop(i/3,c));
    box(base,0,0,384,384);
    if(push){
      both(()=>{
        pane(x,36,88,153,66,11);
        wiper('M106 71L163 110M157 99L168 144');
        line('M-5 96Q4 244 66 244H193V316L21 278Q-6 261 -5 212Z',colour);
        line('M-5 222Q0 275 21 285L193 328','#b01931',7);
        box('#903b22',65,253,60,24,10);lens(79,265,9,true);lens(106,265,9);
        for(const a of [156,164,172])box(ink,a,259,4,13,2);
      });
      line('M31 244Q192 184 353 244','#200f1033',2);
      box(ink,161,51,62,24,12);both(()=>lens(179,63,10));
      box('#ebeadf',48,96,62,12);label(tail?'E1036':'E1035','#aa331e',79,106,58,12);
      line('M144 318Q147 379 211 351L245 327',ink,6);
      box('#cda224',0,371,384,13);
      for(let j=0;j<8;j++)box(ink,j*54,371,24,13);
      return;
    }
    if(puyuma){
      line('M16 0H368C368 184 257 227 254 337H130C127 227 16 184 16 0',colour);
      line('M27 67Q192 29 357 67L344 119L293 133H91L40 119Z',ink);
      const glass=x.createLinearGradient(0,57,0,133);
      glass.addColorStop(0,'#142133');glass.addColorStop(.6,'#44647a');glass.addColorStop(1,'#1a3549');
      line('M31 70Q192 34 353 70L341 116L292 130H92L43 116Z',glass);
      line('M115 57L132 130M269 57L252 130','#16223099',3);
      for(const z of [0,128]){
        x.save();x.translate(z,0);wiper('M160 139L78 118M58 114L139 123');x.restore();
      }
      led(x,144,10,96,33);
      both(()=>{
        box('#192638',60,6,58,38,17);lens(89,25,15);
        line('M57 164Q51 140 78 146L126 162Q157 177 139 200H90Q65 196 57 164Z','#243344');
        lens(82,169,13);lens(116,182,8,true);
        for(let j=0;j<5;j++)box(steel,4,292+j*5,19,2,1);
      });
      line('M192 210H92Q59 210 58 264Q54 359 127 359H257Q330 359 326 264Q325 210 292 210ZM192 210V359','#422631a6',2);
    }else{
      line('M18 155L19 51Q23 0 192 0Q361 0 365 51L366 155Z',ink);
      pane(x,27,48,330,99,6);box(ink,191,50,2,98);
      box('#212630',151,4,82,47,9);
      both(()=>{
        lens(174,26,15);
        wiper('M102 148L43 109M91 136L32 86');
        line('M50 163H104L141 203Q69 229 50 163Z','#33404d');
        lens(79,180,10);lens(103,193,7,true);
      });
      box('#53616b',161,175,62,23,7);label('TRA',body,192,193,55,19);
      line('M192 219Q59 219 59 270V288Q59 366 144 366H240Q325 366 325 288V270Q325 219 192 219ZM192 219V366',graphite,2);
      line('M-4 228Q28 288 192 288T388 228',colour,13);
    }
  }
  // DR1000：黃色貫通門、黑框側窗、橘黃 V 形線條和警戒斜紋裙板。
  function diesel(x,W,H,tail){
    const poly=(c,...p)=>{x.beginPath();p.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.fillStyle=c;x.fill();};
    rect(x,colour,0,0,W,H);rect(x,silver,14,14,W-28,300,12);
    for(const [d,c] of [[0,colour],[30,'#f2c230'],[46,silver]])poly(c,[0,196+d],[192,268+d],[W,196+d],[W,H],[0,H]);
    for(const s of [0,1]){
      x.save();if(s){x.translate(W,0);x.scale(-1,1);}
      rect(x,graphite,20,52,112,142,10);pane(x,28,62,97,124,7);
      rect(x,graphite,24,30,46,46,22);
      x.beginPath();x.arc(47,53,16,0,7);x.fillStyle=tail?'#425160':'#fff6d6';x.fill();
      x.beginPath();x.arc(40,303,12,0,7);x.fillStyle=tail?'#ff3930':'#7e2927';x.fill();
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
  const bow=tram||red?.075:dmu?.06:.115;
  const noseDepth=(u,v)=>.009+bow*(1-u**4)*(.56+.44*(1-v*v));
  const faceGeo=new T.PlaneGeometry(w,h-.17,32,16);
  const coords=faceGeo.attributes.position;
  for(let i=0;i<coords.count;i++){
    const u=coords.getX(i)/a,v=coords.getY(i)*2/(h-.17);
    const shoulder=Math.max(0,(v-.75)*4);
    coords.setXYZ(i,u*(a-.21*shoulder**2),coords.getY(i),noseDepth(u,v));
  }
  faceGeo.computeVertexNormals();
  const cabDepth=smile?1.32:taroko?2.46:puyuma?2.31:push?1.51:express?1.75:key==='emu900'?1.12:light?.83:0;
  const wrap=cabDepth&&!smile?roundedCabShell(T,w,h+.44,cabDepth,taroko||puyuma?2.8:express||push?1.76:key==='emu900'?.97:.74):null;
  const headGlow=new T.MeshBasicMaterial({color:0xfff5ce}),tailGlow=new T.MeshBasicMaterial({color:0xfa4332});
  const wheelRadius=light?.26:mountain?.305:.39;
  const shellLength=half*2;
  function car(cab,tail,pan,twoDeck,n,len){
    const half=(len-.52)/2;
    const g=new T.Group();
    const {part,finish}=hardware();
    const steam=mountain&&cab&&key==='sl31',diesel=mountain&&cab&&!steam;
    const engine=hauled&&(cab||push&&tail);
    const face=tail?1:-1;
    const inset=cab||tail?cabDepth:0;
    if(!steam&&!diesel){
      const hull=shell.clone();
      hull.scale.z=(2*half-inset)/shellLength;hull.position.z=-face*inset/2;
      g.add(hull);
    }
    part(graphite,0,bottom-.08,-face*inset/2,w*.83,.29,half*2-inset);
    if(!light)part(steel,0,bottom-.32,0,w*.64,.36,len*.31);
    for(const d of [-1,1]){
      const pivot=light?0:d*(half-(engine&&chu?3.0:len>16?2.34:1.86));
      if(!light||d===-1){
        part(graphite,0,rail+.44,pivot,w*.75,.41,engine&&chu?4.52:2.83);
        for(const s of [-1,1]){
          part(steel,s*w*.381,rail+.39,pivot,.11,.18,engine&&chu?4.3:2.61);
          for(const t of engine&&chu?[-1.74,0,1.74]:[-1,1]){
            const z=pivot+t*(mountain?.83:1);
            part('#272c30',s*gauge/2,rail+wheelRadius,z,wheelRadius,.16,wheelRadius,0,cylinder,true);
            part(alloy,s*w*.386,rail+wheelRadius,z,.16,.16,.16,0,cylinder,true);
          }
        }
      }
      if(steam||diesel)continue;
      const bags=tail&&key==='ap2000',driver=cab||tail&&!mountain&&!chu,mirror=driver&&d===-face;
      const sides=new T.Mesh(sideGeo,prop('s'+driver+twoDeck+bags+mirror+n,()=>flank(driver,twoDeck,bags,mirror,n)));
      sides.scale.x=(2*half-.22-inset)/(shellLength-.22);
      sides.rotation.y=d*Math.PI/2;sides.position.set(d*(a+.06),bottom+h/2-.077,-face*inset/2);
      g.add(sides);
      if(light){
        if(d===1){
          part(steel,0,roof+.13,0,w*.74,.24,len*.62);
          for(let j=-4;j<=4;j++)part(alloy,0,roof+.26,j*.39,w*.58,.04,.22);
        }
        continue;
      }
      if(engine){
        part('#485360',d*.68,roof+.19,0,.4,.32,2.54);
        for(let j=0;j<7;j++)part(alloy,d*.68,roof+.37,-1+j*.33,.38,.05,.09);
        for(let j=0;j<4;j++)part(steel,d*(a-.05),bottom-.55+j*.17,face*(half-inset-1.65),.18,.05,.61);
        if(chu)part('#383945',d*.13,roof+.12,-half+.44,.1,.42,.1,Math.PI/2,cylinder);
        else part(graphite,d*.79,roof+.32,1.42,.41,.58,.17);
      }else if(dmu){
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
      const z=(tail?-1:1)*half*(engine?.56:.73);
      part(steel,0,roof+.15,z,1.2,.21,1.42);
      for(const s of [-1,1]){
        part(graphite,s*.19,roof+.13+rise*.235,z,.05,.06,1.48,Math.asin(rise*.33));
        part(graphite,s*.19,roof+.13+rise*.705,z,.05,.06,1.48,-Math.asin(rise*.33));
      }
      part(graphite,0,roof+.13+rise*.94,z+.61,1.58,.07,.14);
    }
    if(steam||diesel){
      part(steam?'#272e30':'#a72724',0,bottom+.02,0,w,.42,half*2);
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
        const plate=tex(192,192,x=>{
          for(const [radius,c] of [[96,steel],[87,'#ded6b3'],[79,'#aa211d']]){
            x.beginPath();x.arc(96,96,radius,0,Math.PI*2);x.fillStyle=c;x.fill();
          }
          x.font='bold 108px serif';x.textAlign='center';x.fillStyle='#fff3dc';x.fillText('31',96,134);
        });
        const badge=new T.Mesh(new T.CircleGeometry(.22,28),new T.MeshStandardMaterial({map:plate}));
        badge.rotation.y=Math.PI;badge.position.set(0,bottom+1,-half*.97-.061);g.add(badge);
        part('#3d4447',0,bottom+1,-half*.97,.55,.115,.55,Math.PI/2,cylinder);
        for(const s of [-1,1]){
          part('#48494a',s*.73,bottom+1.18,-half*.44,.03,.03,half*.97);
          for(let j=0;j<5;j++)part('#997946',s*.74,bottom+1.11,-half*(.9-j*.21),.025,.18,.035);
        }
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
        for(const s of [-1,1]){
          for(let i=0;i<12;i++)part(graphite,s*.71,bottom+.95,-half*.8+.2*i,.04,.76,.055);
          for(let i=0;i<10;i++)part(ivory,s*(i+.5)*.067,bottom+.92+i*.057,-half*.976,.068,.19,.022);
        }
      }
    }
    if(inset&&smile){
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
        const front=new T.Mesh(wrap||faceGeo,prop('f'+tail,()=>nose(tail)));
        front.name=key+(tail?'-tail':'-front');
        front.rotation.y=cab?Math.PI:0;
        if(wrap)front.position.set(0,bottom,face*(half-inset-.025));
        else front.position.set(0,bottom+h/2-.053,face*half);
        front.castShadow=true;
        g.add(front);
      }
      const z=face*half;
      if(key==='emu900'){
        part(steel,0,bottom-.18,z-.12*face,.51,.27,.51);
        part(graphite,0,bottom-.18,z+.19*face,.36,.21,.19);
      }else if(engine){
        const y=bottom+(push?.39:.41),reach=z+(push?.1:.21)*face;
        part('#3c3430',0,y,reach,.33,.4,.28);
        part(graphite,0,y,reach+face*.16,.2,.25,.16);
        if(chu)part(steel,0,bottom-.1,z,w*.73,.2,.22);
      }else if(!light&&!express){
        part(steel,0,bottom-.09,z,w*.79,.42,.16);
        for(const d of [-1,1]){
          part('#434d54',d*w*.272,bottom-.26,z-.065*face,w*.21,.22,.22);
          part(alloy,d*w*.273,bottom-.13,z+.085*face,w*.227,.034,.028);
          for(let i=0;i<3;i++)part(graphite,d*w*.27,bottom-.05+.044*i,z+.087*face,.46,.021,.018);
        }
        part(steel,0,bottom-.063,z+face*.1,.57,.28,.37);
        part(graphite,0,bottom-.08,z+face*.3,.36,.19,.23);
      }
      // 其餘車輛的燈具已整合在專用端面，林鐵機車保留立體燈殼。
      if(mountain){
        const marker=(x,y,z,r)=>{
          part(graphite,x,y,z,r*1.34,.18,r*1.34,Math.PI/2,cylinder);
          part(alloy,x,y,z+face*.09,r*1.12,.02,r*1.12,Math.PI/2,cylinder);
          const light=new T.Mesh(new T.CircleGeometry(r,20),tail?tailGlow:headGlow);
          light.position.set(x,y,z+face*.11);light.rotation.y=cab?Math.PI:0;g.add(light);
        };
        if(steam)marker(0,bottom+1.89,-half*.93,.135);
        else if(diesel){
          for(const s of [-1,1]){
            marker(s*.49,bottom+.57,-half*.98,.113);
            part(alloy,s*.92,bottom+.69,-half*.95,.045,1.16,.045);
            part(alloy,s*.92,bottom+1.25,-half*.43,.045,.045,half*1.09);
          }
        }else for(const s of [-1,1])marker(s*w*.35,bottom+.56,z+.08,.075);
      }
    }
    if(!tail&&!steam&&!diesel){
      if(engine)part(graphite,0,bottom+.28,half+.24,.38,.33,.54);
      else part(graphite,0,bottom+h*.42,half+.24,w*(light?.91:.57),h*(light?.92:.78),.54);
    }
    g.add(finish());
    return g;
  }
  const library=new Map();
  // Coupler-centre lengths for the E200 and E1000. Split the remaining
  // formation length among coaches so the rear stays on the simulation datum.
  const total=count*len;
  let start=0;
  return Array.from({length:count},(_,i)=>{
    const twoDeck=route==='chuo'&&(i===3||i===4);
    const end=i===0||i===count-1;
    const carLen=chu?(i===0?17.049:(total-17.049)/(count-1)):
      push?(end?17.211:(total-34.422)/(count-2)):
      puyuma?(end?(total-20.7*(count-2))/2:20.7):len;
    const pan=chu?i===0:push?end:taroko||puyuma||smile?i===2||i===5:
      key==='emu3000'?[2,6,9].includes(i):light?i===2:ROUTE.electric&&!ROUTE.thirdRail&&!twoDeck&&i<count-1&&i%3===1;
    const args=[i===0,i===count-1,pan,twoDeck,light?Number(i!==2):twoDeck?2:doors,carLen];
    const id=args.join('-');
    if(!library.has(id))library.set(id,car(...args));
    const g=library.get(id).clone();
    g.userData.center=start+carLen/2;
    start+=carLen;
    g.userData.stock=key;
    g.visible=false;scene?.add(g);
    return g;
  });
}
