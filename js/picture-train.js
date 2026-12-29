/* Exterior models shared by the player's train and passing trains.
   Distances are in metres. Profile dimensions are estimates from photographs. */
'use strict';

// 讓燈具、玻璃與車漆沿同一片曲面延伸到兩側，接回車殼。保留正面的 UV 比例。
function roundedCabShell(T,width,height,depth,sweep,series){
  const nx=56,ny=series?48:32,rim=4;
  const loco=series==='chu',pp=series==='ppush',puyuma=series==='puyuma';
  const temu=puyuma||series==='taroko';
  const [yc,ry,rx]=loco?[.205,.084,.91]:pp?[.31,.089,.81]:puyuma?[.216,.095,.831]:
    series==='taroko'?[.258,.126,.849]:[.324,.134,.586];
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
    // 狹窄的包角接回側板。舊型機車前端有折角，傾斜式電車的鼻罩則向前凸出。
    if(series){
      const corner=Math.max(0,(Math.abs(u)-(loco?.82:.69))/(loco?.18:.31));
      const round=1-Math.sqrt(Math.max(0,1-corner*corner));
      const topRoll=Math.max(0,1-v/(loco?.104:.165))**2;
      const foot=Math.max(0,(v-(loco?.795:.78))/(loco?.205:.22))**2;
      const taper=loco?.075:pp?.155:.23;
      const crown=(loco?.12:pp?.22:.28)*topRoll;
      x=u*(width/2+.06-crown-(loco?.186:puyuma?.142:.21)*foot-taper*Math.min(1,v*6)*(1-v)*(1-round));
      y=height*(1-v)-.44-(loco?.048:.095)*u*u*topRoll+(loco?.008:.135)*edge*foot;
      const rake=Math.max(0,1-v/(loco?.39:pp?.67:.72));
      if(pp||loco)y+=((pp?.104:.075)-(pp?.41:.24)*u*u)*Math.max(0,1-v/.23)**2*(1-round);
      const hood=temu?Math.max(0,1-((v-.716)/.274)**2)*Math.max(0,1-(u/.68)**4):0;
      const setback=(loco?.19:pp?.57:temu?1.51:1.04)*rake**1.57;
      z=(depth+.03-setback-(loco?.08:.19)*topRoll-(loco?.017:.46)*foot
         -(loco?.165:.31)*u*u+(hood**1.3-.85)*(temu?.218:0))*(1-round);
      if(puyuma){
        // TEMU2000 的鼻罩前方有折線，底端懸在白色裙板上方，兩側通風口向內收。
        const taper=Math.max(0,1-v/.779);
        const nose=Math.max(0,1-(u/.765)**6);
        const chin=Math.min(1,Math.max(0,(v-.858)/.079));
        const lowerLip=Math.max(0,(v-.947)/.053);
        z=(depth+.023-1.74*taper**1.6-.087*topRoll-.237*u*u-.31*(1-nose)
          -.352*chin+.096*lowerLip-.061*Math.max(0,1-((v-.56)/.06)**2)*nose)*(1-round);
        y-=.064*foot;
      }
      // Slightly sink the glass into the metal surround.
      z-=.025*Math.max(0,1-((v-yc)/ry)**4)*Math.max(0,1-(u/rx)**6);
    }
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
      // Two different stripes reach the cab. Only the roof stripe bends
      // around the face. The waist stripes end at the cab side window.
      for(const flip of [false,true]){
        x.save();
        if(flip){x.translate(512,0);x.scale(-1,1);}
        path('M0 57H13L22 145L15 152L8 77H0Z','#efba21');
        path('M0 120L6 121L19 292H0Z','#29333d');
        path('M0 130L5 131L17 285H0Z',gradient(130,283,'#122432','#3f5d74','#213d50'));
        rect('#f4be29',0,356,1,19);rect('#164781',0,375,1,20);
        path('M8 335Q24 310 27 358L21 361Q20 330 8 345L5 374L3 365Z','#345580');
        x.restore();
      }
      path('M47 113Q46 100 64 100H448Q466 100 465 113Q462 211 424 265Q420 272 409 272H103Q92 272 88 265Q50 211 47 113Z','#141f2e');
      path('M56 115Q56 109 68 109H444Q456 109 456 115Q453 206 417 259Q415 263 407 263H105Q97 263 95 259Q59 206 56 115Z',gradient(110,262,'#142438','#223b50','#49647b','#192f42'));
      path('M78 203L133 188L156 201L182 176L215 191L240 172L312 206L357 176L377 188L424 166L411 238H101Z','#122e4161');
      path('M70 136Q245 187 439 117M84 174L365 113M151 137V252M103 164H218L151 136','#0819265e',1.9);
      path('M120 111H214L147 262H111L93 250Z M327 111H367L287 262H251Z','#addaff16');
      path('M96 240H405L397 257H101Z','#1019218c');
      path('M210 110V260','#1425357d',2);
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
  // All Taiwan mainline car sides use the same 1024 × 160 design grid.
  function sideDetails(x){
    const box=(...p)=>rect(x,...p),band=(c,y,h)=>box(c,0,y,1024,h);
    function shade(a,b,u,v,...colors){
      const g=x.createLinearGradient(a,b,u,v);
      colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));
      return g;
    }
    function seam(a,b,w,h){
      box('#44383285',a,b,w,h);
      box('#ffffff9c',a+(w<h?w:0),b+(w<h?0:h),w,h);
    }
    // A single panorama across the glass. Reflected ridges, wire and mast
    // positions stay continuous over the individual panes and door windows.
    const ridge=new Path2D('M0 28L35 18L66 23L92 13L135 30L172 24L212 27L248 12L281 17L309 15L340 26L384 31L425 16L452 19L475 14L501 22L548 26L605 12L631 16L645 15L672 23L715 29L756 18L786 20L840 9L903 25L924 21L970 30L1001 17L1024 20V60H0Z');
    const wires=new Path2D('M0 14Q126 24 254 11T499 11T739 11T1024 11M0 19Q126 27 254 17T499 17T739 17T1024 17M193 0V58M480 0V60M798 0V60M173 5H216L193 14M460 5H504L480 14M776 5H819L798 14');
    function glass(a,b,w,h,r=5,coach=false){
      const gasket=shade(0,b,0,b+h,'#383934','#131e26','#060f15','#64717a');
      box('#fffefab8',a-1,b,w+2,h+2,r+1);
      box(gasket,a,b,w,h,r);
      x.save();
      x.beginPath();x.roundRect(a+2,b+2,w-4,h-4,r-1);x.clip();
      box(shade(a,b,a+5,b+h,'#0f202c','#334b5c','#77929e','#2f4a59','#132632'),a,b,w,h);
      x.save();x.translate(0,b);x.scale(1,h/48);
      x.fillStyle='#0a293d85';x.fill(ridge);
      x.strokeStyle='#0c283c65';x.lineWidth=1.2;x.stroke(wires);x.restore();
      if(coach){
        // Far window, seat tops and contrasting cloth headrest covers.
        const y=b+h*.56,seat=chu?'#133638':push?'#392c30':puyuma?'#44242f':'#15242e';
        box('#bacdd23a',a+6,b+10,w*.55,h*.52,3);
        box('#182b3d75',a+w*.64,b+5,3,h);
        box('#0b1c2b70',a,y+7,w,h*.45);
        const pitch=key==='emu3000'?w:w/2;
        for(let k=a+pitch*.45;k<a+w;k+=pitch){
          x.save();
          x.transform(1,0,.17,1,k-7,y+2);
          box('#0e2634a1',6,-2,11,24,4);
          box('#9aa8ad54',8,-2,7,6,2);
          box(seat,0,0,12,25,4);
          box('#51637187',1,3,1.5,14);
          box('#b8c4c788',1,0,9,5,2);
          box('#1222297a',9,5,3,15,1);
          x.restore();
        }
        box('#fff3b966',a+5,b+6,w*.68,1.2);
        if(Math.sin(a*.6)>.63)box('#c6bba068',a+2,b+3,6,h-6);
      }
      // Wide, soft highlights vary from bay to bay, with no repeated slash.
      const u=a+w*(.5+.4*Math.sin(a*.021));
      box(shade(u-20,b,u+20,b+16,'#d0f3ff08','#a4deff3b','#d0f3ff05'),a,b,w,h);
      box(shade(a,b,a+5,b,'#061422b0','#13223400'),a,b,5,h);
      box(shade(a,b,a,b+9,'#050e18db','#030e1800'),a,b,w,9);
      x.restore();
      box('#abcbd260',a+4,b+h-3,w-8,1);
    }
    const chrome=shade(0,0,0,5,'#252d32','#ffffff','#65737c');
    function rail(a,y,h){
      box('#39241789',a+1,y+1,3,h);
      box(shade(a,0,a+3,0,'#52535a','#f8ede0','#565050'),a,y,3,h,1);
      for(const b of [y,y+h-2])box('#534942',a-1,b,5,2);
    }
    function door(a,b,w,h,crew){
      box('#251b1627',a-2,b-1,w+4,h+4,4);
      box(shade(a,b,a+w,b,'#1b2a3031','#ffffff2e','#ffffff00','#1b2a3012'),a,b,w,h,3);
      x.beginPath();x.roundRect(a,b,w,h,3);x.lineWidth=1.5;x.strokeStyle='#393e42';x.stroke();
      box('#252b3450',a+1,b+3,2,h-6);
      box('#fffbecae',a+3,b+2,w-6,1);
      const k=a+w-8;
      box('#253234',k,90,5,13,2);
      box(shade(k,0,k+3,0,'#65757b','#ffefd7','#8b9494'),k+1,91,3,11,1);
      if(crew){
        box('#263239',k-6,94,10,3,1);box('#dddacf',k-6,94,10,1);
        for(const y of [b+10,b+67,b+h-16]){
          box('#1721206b',a-1,y,4,8,1);
          box(shade(a-2,0,a+2,0,'#494641','#c4c7c7','#534f48'),a-2,y,4,7,1);
          box('#534f48',a-2,y+3,4,1);
        }
      }
      box(shade(0,b+h-4,0,b+h,'#31343c','#d6dad8','#777c80','#24292d'),a,b+h-4,w,4);
    }
    return {box,band,shade,seam,glass,chrome,rail,door};
  }
  // Intercity stock. On hauled trains there are no passenger windows or
  // vestibules on the power car. E200 has a cab at both ends of the locomotive.
  function intercitySide(x,cab,mirror){
    const {box,band,shade,seam,glass,chrome,rail,door}=sideDetails(x);
    if(chu){
      band(shade(0,5,0,93,'#d4ccbe','#f8ecd4','#f3e7d1','#dfd1b6'),0,93);
      band(shade(0,cab?48:92,0,154,'#de672f','#e87840','#d96632','#ba4e24'),cab?48:92,112);
      band(ivory,cab?51:94,cab?7:5);
      if(cab){
        // Ripples in the long welded panels of the double-ended E200.
        for(let i=0;i<29;i++){
          const a=138+i*26,w=19+7*Math.cos(i*3.7);
          box(shade(a,0,a+w,4,'#fffaee00','#fff6da21','#72472b0c','#72472b00'),a,5,w,126);
        }
        for(const a of [136,512,888]){
          seam(a,3,1.6,131);
          for(const b of [9,126]){
            box('#754229',a-3,b,7,3);box('#ffdbac',a-2,b,5,1);
          }
        }
        seam(122,134,780,1.6);band('#71341980',151,4);
        for(const a of [145,855]){
          box('#81432d',a,140,22,5,1);box('#eb9a66',a+2,140,18,1);
          for(const k of [a+3,a+17])box('#54321c',k,141,2,2);
        }
      }
    }else if(push){
      band(shade(0,0,0,154,'#9ba9b2','#e4e5df','#d0d6d4','#858a87','#ccd1d2'),0,155);
      band(shade(0,39,0,99,'#ef722f','#f27c36','#eb641e'),39,60);
      band('#b8182c',104,4);band('#bd2330',141,3);
      for(let i=0;i<8;i++)seam(0,117+i*2.7,1024,.7);
    }else if(taroko){
      band(shade(0,38,0,93,'#1a212b','#2d3943','#181f28'),38,55);band(colour,93,14);
    }else if(puyuma){
      box(colour,cab?110:0,116,1024,21);box(colour,cab?110:0,141,1024,7);
    }else{
      // The EMU3000's hairline follows the shoulder above the doors.
      box('#b22c36',cab?53:0,9,1024,1.6);
      box('#ffebe1',cab?53:0,10.6,1024,.55);
    }
    // Long low-contrast reflections in the enamel. Keep these behind the
    // rubber seals and trim, and darken only the foot of each body panel.
    band(shade(0,79,0,153,'#1d385000','#41556919','#14283204','#ab866016','#25221832'),79,76);
    for(const [a,w] of [[24,83],[216,65],[371,114],[589,76],[806,155]]){
      const reflection=shade(a,0,a+w,7,'#fdf5db00','#fff9ec29','#ffefdf10','#20324212','#20324200');
      box(reflection,a-16,4,w+20,148);
    }
    // The same texture is shared between the driving cars. Mark the class
    // on the service plate, leaving individual running numbers on the ends.
    if(cab&&!chu){
      const a=push?151:puyuma?28:144,b=push?87:129;
      x.save();x.translate(a,b);if(mirror)x.scale(-1,1);
      box('#f3eee8',-18,-4,36,9,1);box('#666d71',-18,-5,36,9,1);
      for(const k of [-17,16])box('#b3bfc4',k,-1,1,1);
      x.font='bold 6px sans-serif';x.textAlign='center';x.fillStyle='#f7f6ed';
      x.fillText(push?'E1000':puyuma?'TEMU2000':taroko?'TEMU1000':'EMU3000',0,2,29);
      x.restore();
    }
    if(cab&&hauled){
      for(const end of chu?[0,1]:[0]){
        x.save();
        if(end){x.translate(1024,0);x.scale(-1,1);}
        const sill=push?36:46;
        glass(5,10,62,sill-10,4);
        box('#b5b6af',36,12,2,sill-14);box('#3d3835',3,sill,67,2);
        door(77,9,39,144,true);glass(84,14,25,push?22:32,3);
        for(const a of [71,120])rail(a,14,120);
        if(chu){
          // Locomotive insignia and stencil must read from either platform.
          x.translate(37,87);if(mirror!==!!end)x.scale(-1,1);
          x.strokeStyle=ivory;x.lineWidth=2.5;
          x.beginPath();x.arc(0,0,14,0,Math.PI*2);x.stroke();
          for(const b of [-4,2])box(ivory,-14,b,28,2);
          box(ivory,-1,-13,2,10);box(ivory,-1,3,2,10);
          x.textAlign='center';x.font='bold 11px sans-serif';x.fillStyle=ivory;x.fillText('E229',0,33);
        }
        x.restore();
      }
      if(push){
        for(const a of [196,557,760]){
          box('#edece7',a-1,23,133,58,3);box('#252b31',a,24,130,55,2);
          for(let i=0;i<12;i++){
            const y=26+i*4.3;
            box(shade(0,y,0,y+3,'#a4a9aa','#52575b','#191d20'),a+3,y,124,3);
          }
          box('#484d50',a+64,25,2,53);
          seam(a-6,12,1,128);seam(a+136,12,1,128);
        }
      }
    }else{
      if(cab){
        if(puyuma){
          // The taper and counter of the handwritten mark are painted
          // shapes, so the stroke ends stay sharp even at oblique angles.
          x.fillStyle=colour;
          x.fill(new Path2D('M30 105 C68 29 151 17 171 54 C185 83 138 102 99 78 C127 90 168 76 157 56 C143 29 67 53 30 105Z M68 129 Q80 69 119 31 Q95 65 68 129Z M99 78 C128 89 158 115 201 94 Q166 122 99 78Z'));
        }
        glass(2,24,36,44,8);
        door(58,17,38,134,true);glass(64,32,25,46,5);
      }
      const first=cab?228:67,last=957;
      for(const a of [first,last]){
        if(chu)box(colour,a-22,18,44,134,3);
        door(a-23,17,46,136,false);
        glass(a-13,push?43:39,26,push?42:46,chu?3:6);
        if(chu)for(const offset of [-29,26])rail(a+offset,51,80);
        if(!chu){
          box('#433d38',a+(a===first?26:-32),19,6,12,1);
          box('#ffe0a879',a+(a===first?27:-31),20,4,4,1);
        }
      }
      const windows=chu?10:push?12:key==='emu3000'?(cab?10:13):cab?8:10;
      const pitch=(last-first-87)/windows;
      for(let j=0;j<windows;j++){
        const a=first+45+pitch*j;
        glass(a,chu?34:push?43:41,pitch-(chu?11:push?7:14),chu?54:48,chu||push?5:8,true);
        if(chu)box(alloy,a,88,pitch-11,2);
      }
      if(!chu){
        x.save();
        if(mirror){x.translate(2*first+168,0);x.scale(-1,1);}
        led(x,first+52,17,64,15);
        x.restore();
      }
    }
    // Rolled shoulders, lower turn-under and a fine directional finish.
    band(shade(0,0,0,24,'#212b3985','#656d7928','#fffefe38','#ffffff00'),0,24);
    band(shade(0,88,0,155,'#fffef200','#fffef226','#51433c0a','#24242e63'),88,67);
    for(let i=0;i<150;i+=2)band(i%4?'#ffffff08':'#11233105',i,.6);
    band(chrome,0,5);band('#151f2c',155,5);
  }
  function commuterSide(x,cab,mirror){
    const {box,band,shade,seam,glass,chrome,rail,door}=sideDetails(x);
    const ribbed=key==='emu500',green=key==='emu900';
    const steel=shade(0,0,0,154,'#829198','#d3dcdf','#b3bfc1','#cbd1d0','#969896','#afb4b5','#797e82');
    band(steel,0,160);
    if(ribbed){
      // Pressed stainless fluting on the EMU500, not on the sliding doors.
      for(const b of [6,10,14,18,115,118,121,124,127,130,133,136,139,142,145,148]){
        band(shade(0,b,0,b+3,'#f3f6f4','#9fa3a4','#616b70'),b,3);
      }
      for(const b of [19,113,146])seam(0,b,1024,1.5);
    }
    function stripe(a,w){
      if(smile){
        box('#f4be29',a,96,w,6);box(colour,a,102,w,6);
      }else if(green){
        // Same rail height as the two edges of the curved cab stripe.
        const top=((h+.44)*234/384-.232)*160/(h-.216);
        box(colour,a,top,w,(h+.44)*38/384*160/(h-.216));
      }else{
        box('#edeff0',a,93,w,18);
        box(colour,a,93,w,9);box(colour,a,106,w,5);
      }
    }
    stripe(0,1024);
    if(smile)band('#f3c33f',5,6);
    for(let j=0;j<16;j++){
      const a=j*64,w=40+20*Math.sin(j*1.84);
      box(shade(a,12,a+w,14,'#ffffff00','#fbf7e523','#27343d10','#27343d00'),a-5,5,w+12,148);
    }
    if(cab){
      if(!ribbed){
        box('#27313e',0,23,21,57,3);
        glass(2,26,16,51,5);
      }
      const a=ribbed?10:28;
      box(steel,a,17,40,135,2);stripe(a,40);
      door(a,17,40,135,true);glass(a+6,26,28,53,5);
      rail(a-5,85,54);
    }
    function windows(a,b,pair){
      const count=pair?2:1,span=(b-a)/count;
      for(let i=0;i<count;i++){
        const w=Math.min(span-8,105),u=a+span*i+(span-w)/2;
        const top=green?34:36;
        box(shade(0,top,0,90,'#f5fcff','#4b5050','#c2c9c7','#313b43'),u-2,top-2,w+4,56,8);
        glass(u,top,w,52,7);
        if(!green&&i===0){
          box('#243238',u+2,top+15,w-4,3);box('#bccacd',u+2,top+15,w-4,1.2);
        }
        // Grab rails and a strip of the bench visible through tinted glass.
        box('#15213272',u+4,top+41,w-8,7,2);
        box('#d5e2dc75',u+w*.61,top+4,1.4,43);
        box('#fff5c974',u+7,top+5,w*.66,1.1);
        for(let k=u+14;k<u+w-6;k+=21){
          box('#0a1e2c90',k,top+4,1.4,6);
          x.beginPath();x.arc(k+.7,top+13,3,0,2*Math.PI);
          x.strokeStyle='#f1eed666';x.lineWidth=1.2;x.stroke();
        }
      }
    }
    const first=cab?146:132,last=892;
    if(!cab)windows(7,first-48,false);
    windows(last+48,1017,false);
    for(const a of [first,(first+last)/2,last]){
      // Recessed door pocket, two sliding leaves, rubber meeting stiles,
      // rain guard and a highlighted stainless step.
      box('#222e34',a-38,20,76,132,3);
      for(const u of [a-35,a+1]){
        box(steel,u,21,34,129,2);
        stripe(u,34);
        box(shade(u,0,u+34,0,'#020c183a','#edffff0c','#121e2834'),u,21,34,129);
        glass(u+6,35,22,51,6);
      }
      box('#101a22',a-1,21,2,128);
      box('#f1f2ea',a-37,149,74,2);
      box('#3f4d52',a-39,151,78,2);
      x.beginPath();x.moveTo(a-39,19);x.quadraticCurveTo(a,smile?7:16,a+39,19);
      x.strokeStyle='#434946';x.lineWidth=3;x.stroke();
      x.strokeStyle='#ecf1f0';x.lineWidth=1.2;x.stroke();
      box('#30353a',a+42,19,5,12,1);box('#962d30',a+43,20,3,4,1);
      if(!ribbed){
        box('#f1bf4f',a-47,23,6,10,1);
        box('#30587e',a-47,53,6,8,1);box('#d4e2eb',a-45,55,2,3);
      }
      if(a!==last)windows(a+66,a+(last-first)/2-66,true);
    }
    // Keep destination text readable on the opposite flank of each cab.
    const sign=first+141;
    x.save();x.translate(sign,15);if(mirror)x.scale(-1,1);
    box('#c6c9c6',-43,-1,86,17,2);
    led(x,-42,0,84,14);x.restore();
    band(shade(0,0,0,16,'#1a212b7c','#4b55591d','#f1f7f100'),0,16);
    band(shade(0,111,0,155,'#50433400','#6c594520','#1a1d294e'),111,44);
    band(chrome,0,4);band('#1a252b',155,5);
  }
  function flank(cab,twoDeck,bags,mirror,n){
    const commuter=detailed&&!intercity,sharp=detailed&&cab;
    const map=tex(sharp?1536:1024,sharp?240:160,(x,W,H)=>{
      if(mirror){x.translate(W,0);x.scale(-1,1);}
      if(commuter){x.scale(W/1024,H/160);return commuterSide(x,cab,mirror);}
      const base=x.createLinearGradient(0,0,0,H);
      [body,'#f4f7f9',body,'#99a4a9',body].forEach((c,i)=>base.addColorStop(i/4,c));
      rect(x,body===silver?base:body,0,0,W,H);
      if(hauled||express){x.scale(W/1024,H/160);return intercitySide(x,cab,mirror);}
      function belt(a,width){
        const band=(c,y,height)=>rect(x,c,a,y,width,height);
        if(wing){band(colour,96,12);band(colour,112,4);}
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
      }else if(airport||jr&&!['k201','k205','e235'].includes(key))rect(x,colour,0,6,W,8);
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
    return new T.MeshStandardMaterial({map,emissive:detailed?0x090908:0x302f2b,emissiveMap:map,roughness:.53,metalness:.16});
  }
  function nose(tail){
    const lamps=[];
    const scale=detailed?2:1;
    const map=tex(384*scale,384*scale,x=>{
      x.scale(scale,scale);
      const W=384,H=384;
      const image={x,W,H,key,display,tail,colour,paint,body,rect,pane,led,metro:ROUTE.metro};
      if(dmu)diesel(x,W,H,tail);
      else if(hauled||express)intercityCab(x,tail,lamps);
      else if(mountain){
        // 林鐵客車尾端的貫通門，不另外加一組駕駛室與行先牌。
        rect(x,body,0,0,W,H);rect(x,paint,0,191,W,193);rect(x,paint,0,0,W,23);
        rect(x,graphite,126,35,132,349,8);rect(x,paint,136,43,112,327,4);
        for(const u of [14,143,272])pane(x,u,54,98,121);
        rect(x,alloy,149,208,9,34);
      }else if(!paintTaiwanCab(image)&&!paintJapanCab(image)){
        throw new Error('No cab artwork for '+key);
      }
      if(key==='emu500')lamps.push(...(tail?[[58,245,14],[326,245,14]]:[[173,20,14],[211,20,14]]));
      if(key==='emu900'&&!tail)lamps.push([99,49,14],[285,49,14]);
      const shade=x.createLinearGradient(0,0,W,0);
      for(const [i,c] of [[0,'#0004'],[.055,'#fcfbda23'],[.14,'#fff0'],[.86,'#fff0'],[.96,'#fff3'],[1,'#0005']])shade.addColorStop(i,c);
      rect(x,shade,0,0,W,H);
    });
    // Keep illuminated glass visible in the dark without lighting the whole bodyshell.
    const glow=tex(384,384,x=>{
      // Use the recorded lens centres. Pale paint should stay dark at night.
      if(lamps.length||key==='emu900'){
        rect(x,'#000',0,0,384,384);
        x.globalAlpha=.11;x.drawImage(map.image,0,0,384,384);x.globalAlpha=1;
        if(puyuma)x.drawImage(map.image,144*scale,10*scale,96*scale,33*scale,144,10,96,33);
        if(key==='emu900'){
          x.drawImage(map.image,254,56,260,78,127,28,130,39);
          x.drawImage(map.image,226,544,316,46,113,272,158,23);
        }
        for(const [a,b,r] of lamps){
          const light=x.createRadialGradient(a,b,r*.44,a,b,r*1.76);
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
  // Intercity cab ends are drawn in 384 design units, independently of the
  // texture resolution. Lens positions are also used to build the night map.
  function intercityCab(x,tail,lamps){
    const box=(...v)=>rect(x,...v),ink='#121b24';
    const vertical=(a,b,...colors)=>{
      const grad=x.createLinearGradient(0,a,0,b);
      colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));
      return grad;
    };
    function line(d,c,r=0){
      const shape=typeof d==='string'?new Path2D(d):d;
      if(r){x.lineWidth=r;x.strokeStyle=c;x.stroke(shape);}
      else{x.fillStyle=c;x.fill(shape);}
    }
    function both(draw){
      x.save();draw();x.translate(384,0);x.scale(-1,1);draw();x.restore();
    }
    function disc(a,b,r,c){
      x.beginPath();x.arc(a,b,r,0,Math.PI*2);x.fillStyle=c;x.fill();
    }
    function lens(a,b,r,kind='head'){
      const on=kind===(tail?'rear':'head'),red=kind==='rear';
      disc(a,b,r*1.19,'#0c1018');
      disc(a,b,r*1.06,vertical(b-r,b+r,'#e0e1df','#343f4c','#adb5b8','#303747'));
      disc(a,b,r*.93,ink);
      const glass=x.createRadialGradient(a-r*.13,b-r*.15,0,a,b,r*.84);
      const ramp=on?(red?['#ffdcac','#ff4833','#b41310']:['#fffcec','#ffe7b6','#efb76e']):
        red?['#af5248','#45181b','#9a3033']:['#182838','#40536a','#aeb5b5'];
      ramp.forEach((c,i)=>glass.addColorStop(i/2,c));
      disc(a,b,r*.83,glass);
      if(on){
        lamps.push([x.getTransform().a<0?384-a:a,b,r*.92]);
        const glow=x.createRadialGradient(a,b,r*.42,a,b,r*2.04);
        glow.addColorStop(0,red?'#ff270875':'#ffdfa18f');glow.addColorStop(1,'#ffc59100');
        box(glow,a-3*r,b-3*r,r*6,r*6);
      }else{
        disc(a,b,r*.42,'#10171e85');disc(a,b,r*.21,'#b8cad589');
      }
      disc(a-r*.29,b-r*.39,.19*r,'#fffdeeaa');
    }
    function wiper(d){
      x.save();x.translate(0,2);line(d,'#00000065',4);x.restore();
      line(d,'#090e14',3.3);x.save();x.translate(0,-1);line(d,'#717a7f',.85);x.restore();
    }
    function label(txt,c,a,b,width,size){
      x.fillStyle=c;x.font='bold '+size+'px sans-serif';x.textAlign='center';x.fillText(txt,a,b,width);
    }
    // Recessed rubber seal, sun visor and instrument sill behind laminated
    // glass. Keep the reflected ridge, power lines and sky inside the seal.
    function glass(d,y1,y2){
      const window=new Path2D(d),h=y2-y1;
      line(window,'#fffbeaaa',10);line(window,'#131b24',8);
      x.save();x.clip(window);x.translate(0,y1);x.scale(1,h/100);
      box(vertical(0,100,'#0c1a26','#2d4862','#54768a','#384e5c','#172733'),0,0,384,100);
      line('M0 65L14 62L45 47L61 54L86 37L119 59L142 61L155 70L198 46L218 57L259 54L285 35L300 39L344 24L384 52V110H0Z','#112f4159');
      line('M0 72L26 61L66 73L81 68L97 79L138 65L148 72L194 71L232 59L249 66L272 64L308 48L328 63L342 51L384 73V105H0Z','#09213280');
      line('M-4 19Q182 75 389 1M-8 33Q162 68 387 24M324 4L43 81','#071d305b',1.15);
      line('M87 22V96M42 35H140L87 23M53 35L87 57','#0c233366',2.2);
      box('#0a1c2990',0,0,384,16);
      line('M0 94L61 81H96L107 87L156 84L171 94H217L222 83H312L326 87L384 83V110H0Z','#0a161ede');
      box('#9baebe94',225,83,84,2);box('#96b4c570',113,86,35,1);
      const glare=x.createLinearGradient(11,12,344,83);
      for(const [v,c] of [[0,'#d6f5ff3b'],[.28,'#bde2fb0c'],[.51,'#a0e1ff28'],[.58,'#ffffff02'],[1,'#b1e3ff38']])glare.addColorStop(v,c);
      box(glare,0,0,384,100);
      line('M95 -10L134 -10L70 112H34Z M144 -10H150L88 112H81Z M329 0H341L299 100H291Z','#dbf1ff11');
      x.restore();
      line(window,'#708393',1.25);
    }
    function panel(d){
      x.save();x.translate(0,1.4);line(d,'#fffeeab0',1.5);x.restore();
      line(d,'#322d2aaf',1.65);
    }
    function finish(){
      // Low-contrast dirt streaks and flecks share a seed at the two ends.
      let seed=173;
      const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      for(let i=0;i<(hauled?450:170);i++){
        const a=rnd()*384,b=rnd()*(hauled?380:162)+(hauled?0:217);
        box(i%3?'#3723130c':'#fffbeb11',a,b,rnd()*1.23,rnd()*(i%5?2:20));
      }
      // Accumulated dust on the lower fairing and indirect light from the track.
      box(vertical(250,384,'#34271900','#452b1412','#49311f32','#0e192669'),0,250,384,134);
      const glint=x.createLinearGradient(0,0,384,0);
      for(const [v,c] of [[0,'#1b273433'],[.12,'#94b7d420'],[.27,'#8699a100'],[.63,'#eefcff05'],[.86,'#ffecd628'],[1,'#3e515b12']])glint.addColorStop(v,c);
      box(glint,0,0,384,384);
    }
    x.lineCap='round';x.lineJoin='round';
    if(chu){
      box(vertical(0,125,'#adaea3','#f5e6cb','#f2e4c8','#e5d6bb'),0,0,384,384);
      if(tail){
        // The final vehicle is a coach with a gangway and marker lamps.
        box(colour,0,0,384,384);
        box(ink,107,42,170,321,8);box('#6f797f',121,55,142,296,6);
        box('#d5632a',131,60,122,276,4);pane(x,150,91,84,100,10);
        box(alloy,228,213,10,28,3);box(steel,109,332,166,21);
        both(()=>{lens(64,231,13,'rear');box(alloy,80,63,4,194);});
        finish();return;
      }
      box(vertical(119,334,'#e47236',colour,'#d3642c','#b94c21'),0,119,384,265);
      line('M-5 133C58 143 150 209 192 244C234 209 326 143 389 133',ivory,16);
      box(vertical(10,45,'#4a4744','#182028','#4d4136'),159,6,66,40,5);
      box('#28242160',0,283,384,3);
      box('#ffbd8a',0,281,384,2);
      box('#282729',0,307,384,77);
      both(()=>{
        x.save();x.beginPath();x.rect(0,307,192,77);x.clip();
        for(let j=-1;j<4;j++){
          x.save();x.translate(j*56,0);
          line('M0 307H26L88 384H62Z',vertical(307,384,'#a77920','#eac03f','#967222'));x.restore();
        }
        x.restore();
      });
      both(()=>{
        lens(177,26,12.2);
        disc(92,27,12,'#604c3b80');lens(92,26,7.6,'rear');
        glass('M26 52H167Q174 52 174 59V102Q174 108 167 108H22Q13 108 14 98L17 61Q17 52 26 52Z',52,108);
        wiper('M83 38L133 79M94 64L155 88M168 41L170 83M158 60L173 97');
        box('#6a321f66',82,132,63,26,4);box('#342b24',82,129,62,26,4);
        line('M86 132H141','#d6c788',1.4);
        line('M155 291Q177 313 192 308','#49392a',1.6);
        line('M34 116L40 111H54L58 115','#564336',2);
        line('M34 115L40 110H54L58 114','#f5e0b9',1);
        for(const a of [30,154]){
          disc(a,294,5,'#3c312b');disc(a,293,3,'#15191b');
        }
        for(const a of [43,142]){
          box('#873919',a-5,279,10,13,1);disc(a,283,3.5,'#e59a66');
          for(const b of [263,298,311])disc(a,b,2.2,'#74391f');
        }
        line('M45 279V267H127V278','#71361e',5);
        line('M45 278V266H127V277','#f5bd8e',2);
        for(const a of [53,73,93]){
          box('#661e1a',a,309,14,22,3);box('#ac4436',a,312,14,7,2);
          box('#b1a899',a+1,329,11,4);
        }
      });
      for(const a of [113,271])label('E229',ivory,a,149,56,18);
      finish();return;
    }
    box(push?vertical(0,384,'#757c80','#c1c8cb','#e3e6e4','#b1b7b8','#686b6e'):
      vertical(0,384,'#c6d2da','#f7f7f0','#faf8f1','#edece5','#c4c9c9'),0,0,384,384);
    if(push){
      box(vertical(0,69,'#53433277','#805c3a2e','#68544a00'),0,0,384,69);
      line('M0 101Q13 196 97 223L192 227L287 223Q371 196 384 101V219L192 309L0 219Z',colour);
      line('M-2 231L192 320L386 231','#b61c30',7);
      line('M-2 304H12M372 304H386','#af2334',5);
      line('M59 238Q192 184 325 238V293L192 349L59 293Z','#34241f50',1.8);
      box(ink,160,47,64,29,14);
      both(()=>{
        lens(178,61,10.5);
        glass('M40 86H179Q184 86 184 94V150Q184 157 177 157H39Q31 157 31 149L32 96Q32 86 40 86Z',86,157);
        wiper('M108 68L163 111M155 92L174 150');
        box('#703622',61,239,63,29,12);box('#262327',63,240,59,25,11);
        lens(78,252,9.7,'rear');lens(106,252,9.7,'off');
        for(const a of [151,160,169]){
          box('#f4b48b',a,249,5,15,2);box(ink,a,248,5,14,2);
        }
      });
      box('#e7d8c6',41,92,58,14);label(tail?'E1036':'E1035','#a33124',70,104,55,13);
      box('#38241f',153,279,78,60,16);box('#151617',161,283,62,54,12);
      box('#cda224',0,370,384,14);
      for(let j=0;j<8;j++)box(ink,j*54,370,24,14);
    }else if(puyuma){
      line('M17 0H367C363 125 334 155 294 224L260 301V344H124V301L90 224C50 155 21 125 17 0Z',
        vertical(0,348,'#d32642','#e02a47','#e42742','#e32b43','#bb1930'));
      line('M87 216L123 295H261L297 216','#fff6e91f');
      glass('M35 55Q192 34 349 55Q357 56 354 67L346 101L291 118H93L38 101L30 67Q29 55 35 55Z',44,118);
      line('M114 49L131 118M270 49L253 118','#11212f8e',2.5);
      for(const z of [0,128]){
        x.save();x.translate(z,0);
        wiper('M160 123L93 100M57 96L140 104');disc(160,123,4,ink);disc(160,122,2,'#56646e');
        x.restore();
      }
      both(()=>{
        box(ink,61,7,56,35,11);box('#4a4d55',65,10,48,29,10);lens(89,24,12);
        const well='M54 171Q52 141 82 150L129 164Q143 169 143 185Q143 204 127 204H82Q58 203 54 171Z';
        line(well,ink,5);line(well,vertical(146,205,'#465566','#303b4c','#152338'));
        lens(80,173,14,'off');lens(116,182,7.2,'rear');
        line(well,'#879db440');
        panel('M3 266L19 276L27 364M4 366H72');
        for(let j=0;j<5;j++){
          box('#f5f4ec',3,300+j*6,14+j,3,1);box('#3c4750',3,300+j*6,14+j,2.6,1);
        }
      });
      line('M54 296Q71 344 119 344H265Q313 344 330 296Q336 369 273 369H111Q48 369 54 296Z','#261b194f');
      panel('M192 212H75Q48 212 48 252V296Q48 366 103 366H281Q336 366 336 296V252Q336 212 309 212ZM192 212V378');
      box('#fffefa8a',0,372,384,10);
      led(x,144,10,96,33);
    }else if(taroko){
      line('M18 155L19 51Q23 0 192 0Q361 0 365 51L366 155Z',ink);
      glass('M30 53Q192 41 354 53L355 146H29Z',47,146);
      box('#101922',190,48,3,99);
      box('#e8ddcb',38,58,74,11);label(tail?'TED1011':'TED1012','#a2473d',75,67,69,11);
      box('#131b24',152,5,80,42,8);box('#2a3640',155,41,74,15,4);
      both(()=>{
        lens(174,24,13.4);
        wiper('M102 148L43 109M91 136L32 86');
        const well='M48 169Q43 161 55 161H94Q106 161 111 169L136 195Q141 205 125 206Q62 212 48 169Z';
        line(well,ink,3);line(well,vertical(161,206,'#424e5b','#606e78','#303c49'));
        lens(78,179,10,'off');lens(105,192,7,'rear');
        line(well,'#98a2ac70');
        x.save();x.clip(new Path2D(well));
        for(let i=0;i<10;i++)box('#b5c1c9a1',45,163+i*4,90,1);
        x.restore();
        panel('M0 290L59 292');
      });
      box('#505862',161,171,62,24,7);box('#ebece8',164,174,56,18,5);label('TRA',ink,192,190,48,18);
      line('M0 221Q65 279 192 279T384 221',colour,16);
      panel('M192 219Q59 219 59 270V288Q59 366 144 366H240Q325 366 325 288V270Q325 219 192 219ZM192 219V345L180 351V366');
    }else{
      // EMU3000: high-mounted twin lights and one swept wiper.
      line('M192 0Q402 0 368 105Q341 190 286 255Q192 318 98 255Q43 190 16 105Q-18 0 192 0Z',
        vertical(0,280,'#7f8a97','#515e71','#324051','#273140','#202735'));
      glass('M64 73Q192 48 320 73L276 173Q192 186 108 173Z',62,177);
      box(ink,144,12,96,40,6);
      both(()=>{
        box('#4d5a66',147,15,43,34,4);lens(169,32,13);
        line('M57 185L96 181L135 235L91 229Z',ink,3);
        line('M57 185L96 181L135 235L91 229Z','#566375');
        lens(88,202,11,'off');lens(110,222,7,'rear');
      });
      line('M192 2V379','#17243172',1.4);
      line('M172 195H211L207 201H178L172 195M182 203L173 212H181L190 203ZM192 203L201 212H210L201 203Z','#a4acb196');
      wiper('M191 185L253 147M190 181L245 146M241 167L277 97');
      panel('M82 254Q88 231 192 231Q296 231 302 254V309Q286 375 192 375Q98 375 82 309Z');
      box(ink,181,360,22,9,2);
    }
    finish();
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
  const intercity=express||hauled;
  const detailed=intercity||smile||key==='emu500'||key==='emu900';
  const smallRound=detailed?new T.CylinderGeometry(1,1,1,8).toNonIndexed():null;
  const sideGeo=new T.PlaneGeometry(half*2-.22,h-.36,detailed?7:1,detailed?4:1);
  if(detailed){
    // 車間端面背光，與相鄰車的連通道一起退入陰影。
    const wall=geometry.attributes.position;
    const tint=new T.BufferAttribute(new Float32Array(wall.count*3),3);
    for(let i=0;i<wall.count;i++){
      const value=Math.min(1,.058+10*(half-Math.abs(wall.getZ(i))));
      tint.setXYZ(i,value,value,value);
    }
    geometry.setAttribute('color',tint);
    shellMat.vertexColors=true;
    // 讓側面塗裝包到外殼的前後倒角與車底折邊，避免露出底漆。
    const {position:p,uv}=sideGeo.attributes;
    const cols=[-.004,.026,.067,.11],bevel=[.058,.018,.005,0];
    const rows=[h-.232,.174,.056,-.016,-.045],sill=[0,0,.01,.046,.095];
    for(let i=0;i<p.count;i++){
      const row=Math.floor(i/8),col=i%8,j=Math.min(col,7-col);
      const x=(col<4?-1:1)*(half-cols[j]);
      p.setXYZ(i,x,rows[row]-h/2+.077,-bevel[j]-sill[row]);
      uv.setXY(i,.5+x/(2*half),Math.max(0,(rows[row]+.016)/(rows[0]+.016)));
    }
    sideGeo.computeVertexNormals();
  }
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
  const cabDepth=chu?.59:smile?1.32:taroko?2.46:puyuma?2.31:push?1.51:express?1.75:key==='emu900'?1.12:light?.83:0;
  const wrap=cabDepth&&!smile?roundedCabShell(T,w,h+.44,cabDepth,key==='emu900'?.97:.74,intercity?key:null):null;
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
    const inset=cab||(tail&&!chu)?cabDepth:0;
    if(!steam&&!diesel){
      const hull=shell.clone();
      if(detailed&&(inset||key==='emu500'&&(cab||tail))){
        // 駕駛端是車鼻與車頂相接，保留原本車漆。
        hull.geometry=geometry.clone();
        const {position,color}=hull.geometry.attributes;
        for(let i=0;i<position.count;i++)if(position.getZ(i)*face>0)color.setXYZ(i,1,1,1);
      }
      hull.scale.z=(2*half-inset)/shellLength;hull.position.z=-face*inset/2;
      g.add(hull);
    }
    const frame='#182027',casting='#343c42',edge='#555d61';
    const commuter500=key==='emu500',commuter900=key==='emu900';
    if(detailed){
      // 車底離軌面不到一公尺，讓設備箱、風缸和側梁各有不同的退縮量。
      part(frame,0,bottom-.047,-face*inset/2,w*.87,.19,half*2-inset);
      const bay=len*(engine?.132:commuter500?.148:.159);
      for(const s of [-1,1]){
        part(casting,s*(a-.13),bottom-.024,-face*inset/2,.12,.12,half*2-inset);
        part(frame,s*.83,rail+.56,0,.14,.21,bay*2.88);
        part(casting,s*.82,rail+.45,-bay,.17,bay*.78,.17,Math.PI/2,cylinder);
        for(const z of [-1.27,-.73])part(edge,s*.82,rail+.45,bay*z,.184,.058,.184,Math.PI/2,smallRound);
        for(const i of [0,1]){
          const z=bay*(i-.045),depth=bay*(i?.82:.96),x=s*(i?1.08:1.15);
          part(frame,x*.55,rail+.497,z,Math.abs(x)*.89,.467,depth);
          part(commuter900?'#303639':i?casting:'#42484b',x,rail+.49,z,.05,.382,depth-.086);
          part(edge,x+s*.025,rail+.322,z,.027,.033,depth-.042);
          for(let j=0;j<4;j++)part(frame,x+s*.03,rail+.422+j*.053,z-depth*.21,.017,.025,depth*.42);
          part(frame,x+s*.03,rail+.49,z+depth*.09,.018,.36,.022);
          part('#95805b',x+s*.031,rail+.541,z+depth*.36,.017,.069,.112);
        }
      }
      // 900 型的排障板位在外露的連結器下方，800 型保留車鼻一體罩板。
      if(commuter900&&(cab||tail)){
        const lip=face*(half-.42);
        for(const s of [-1,1])part(frame,s*.69,rail+.452,lip-face*.14,.17,.502,.194,.2*face);
        part('#2c3033',0,rail+.307,lip,2.028,.322,.139,-face*.106);
        part(frame,0,rail+.151,lip,2.058,.037,.164);
      }else if(engine||express&&(cab||tail)){
        // 排障器向車內收，兩端支臂藏在車鼻下緣。
        const lip=face*(half-(chu?.102:push?.54:puyuma?.98:.81));
        const skirt=chu?'#4d4d49':push?'#282823':key==='emu3000'?casting:'#c1c5c2';
        for(const s of [-1,1])part(frame,s*.56,rail+.49,lip-face*.19,.16,.6,.22,.25*face);
        if(chu)part(frame,0,rail+.545,lip-face*.11,2.05,.336,.17);
        if(express){
          // The deflector narrows towards the rails below the fairing.
          const deflector=box.clone(),v=deflector.attributes.position;
          for(let i=0;i<v.count;i++){
            const k=v.getY(i)+.5;
            v.setX(i,v.getX(i)*(.85+.15*k));
          }
          part(frame,0,rail+.341,lip-face*.11,1.65,.366,.172);
          part('#484e51',0,rail+.249,lip,1.69,.094,.14);
          part(skirt,0,rail+.354,lip,1.87,.193,.152,-face*.25,deflector);
        }else{
          part(skirt,0,rail+.296,lip,chu?2.17:1.89,.217,.167,-face*.19);
          part(frame,0,rail+.193,lip+face*.014,chu?2.18:1.86,.042,.225);
        }
        if(push){
          const slash=box.clone().applyMatrix4(new T.Matrix4().makeShear(0,0,.51,0,0,0));
          for(const t of [-3,-1,1,3])part('#d3a52e',t*.226,rail+.304,lip+face*.089,.21,.18,.012,-face*.19,slash);
        }
      }
      // 軌頂下方的柔邊接觸陰影，整列共用一張小貼圖。
      const shadow=prop('underframe',()=>{
        const map=tex(64,128,x=>{
          const fade=x.createLinearGradient(0,0,64,0);
          for(const [u,c] of [[0,0],[.14,.52],[.31,.86],[.69,.86],[.86,.52],[1,0]])fade.addColorStop(u,'rgba(6,10,14,'+c+')');
          x.fillStyle=fade;
          for(let i=0;i<128;i++){
            const end=Math.min(i,127-i);
            x.globalAlpha=Math.min(1,end/9)*Math.max(.77,Math.min(1,1.45-end*.02));
            x.fillRect(0,i,64,1);
          }
        });
        return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false});
      });
      const contact=new T.Mesh(new T.PlaneGeometry(w*1.4,len),shadow);
      contact.rotation.x=-Math.PI/2;
      contact.position.y=rail-.04;
      g.add(contact);
    }else{
      part(graphite,0,bottom-.08,-face*inset/2,w*.83,.29,half*2-inset);
      if(!light)part(steel,0,bottom-.32,0,w*.64,.36,len*.31);
    }
    for(const d of [-1,1]){
      if(detailed){
        // 輪面正對兩根鋼軌。軸端向外延伸至軸箱，另以斜撐接回轉向架。
        const triple=engine&&chu,center=d*(half-(triple?3.17:engine?2.7:3.04));
        const r=engine?.46:.414,axis=rail+r;
        const spacing=triple?1.74:1.1;
        part(frame,0,rail+.602,center,1.93,.28,spacing*2+.39);
        for(const s of [-1,1]){
          part(casting,s*.994,rail+.526,center,.235,.176,spacing*2+.434);
          part(frame,s*1.04,rail+.383,center,.158,.153,spacing*1.44);
          for(const t of [-1,1]){
            const z=center+t*spacing*.52;
            part(frame,s*1.037,rail+.659,z,.18,.29,.18,0,smallRound);
            for(const y of [.57,.686])part(edge,s*1.037,rail+y,z,.195,.04,.195,0,smallRound);
            part(edge,s*1.124,rail+.478,z,.07,.064,.48,t*.638);
          }
        }
        for(const t of triple?[-1,0,1]:[-1,1]){
          const z=center+t*spacing;
          part(frame,0,axis,z,.12,2.156,.12,0,smallRound,true);
          for(const s of [-1,1]){
            part('#252a2d',s*gauge/2,axis,z,r,.154,r,0,cylinder,true);
            part('#101519',s*(gauge/2-.084),axis,z,r+.024,.026,r+.024,0,cylinder,true);
            part(casting,s*1.007,axis-.012,z,.295,.312,.371);
            part(commuter900?casting:edge,s*1.12,axis,z,.125,.125,.125,0,smallRound,true);
            part(frame,s*1.174,axis,z,.077,.041,.077,0,smallRound,true);
          }
        }
      }else if(!light||d===-1){
        const pivot=light?0:d*(half-(len>16?2.34:1.86));
        part(graphite,0,rail+.44,pivot,w*.75,.41,2.83);
        for(const s of [-1,1]){
          part(steel,s*w*.381,rail+.39,pivot,.11,.18,2.61);
          for(const t of [-1,1]){
            const z=pivot+t*(mountain?.83:1);
            part('#272c30',s*gauge/2,rail+wheelRadius,z,wheelRadius,.16,wheelRadius,0,cylinder,true);
            part(alloy,s*w*.386,rail+wheelRadius,z,.16,.16,.16,0,cylinder,true);
          }
        }
      }
      if(steam||diesel)continue;
      const bags=tail&&key==='ap2000',driver=cab||tail&&!mountain&&!chu,mirror=driver&&d===-face;
      const sides=new T.Mesh(sideGeo,prop('s'+driver+twoDeck+bags+mirror+n,()=>flank(driver,twoDeck,bags,mirror,n)));
      if(detailed){
        sides.scale.x=(2*half-inset)/shellLength;
        // 平直部分距外殼僅 2 mm，深度偏移避免遠景精度不足時露白。
        sides.material.polygonOffset=true;
        sides.material.polygonOffsetUnits=-2;
      }else sides.scale.x=(2*half-.22-inset)/(shellLength-.22);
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
        // 機車頂兩側的走板、通風百葉和檢修蓋。
        const ox=d*.677,lid=chu?'#79675b':'#858a8a';
        part(chu?'#544a40':steel,d*1.006,roof+.074,0,.177,.058,len*.79);
        part(lid,d*1.067,roof+.108,0,.026,.018,len*.79);
        part(casting,ox,roof+.116,0,.49,.14,3.97);
        part(lid,ox,roof+.19,0,.538,.068,4.02);
        for(const s of [-1,1]){
          part(graphite,ox,roof+.23,s*.97,.422,.03,1.66);
          for(let i=0;i<8;i++)part(lid,ox,roof+.252,s*(.26+i*.201),.427,.04,.113,s*.16);
        }
        const ladder=face*(half-inset-1.65);
        for(const s of [-1,1])part(casting,d*(a-.085),bottom-.26,ladder+s*.29,.09,.604,.049);
        for(let j=0;j<4;j++)part(edge,d*(a-.05),bottom-.55+j*.17,ladder,.18,.044,.61);
        if(chu){
          part('#404445',d*.13,roof+.095,-half+.78,.064,.43,.064,Math.PI/2,cylinder);
          part('#272828',d*.13,roof+.095,-half+.56,.089,.06,.089,Math.PI/2,cylinder);
          part('#0f171b',d*.13,roof+.095,-half+.525,.066,.015,.066,Math.PI/2,cylinder);
        }else{
          const z=face*half*.49+d*1.04;
          part(steel,0,roof+.136,z,1.72,.167,1.883);
          part(edge,0,roof+.226,z,1.493,.016,1.588);
          for(let j=-3;j<=3;j++)part('#888e8e',j*.201,roof+.25,z,.11,.035,1.588);
        }
      }else if(dmu){
        const z=d*len*.2;
        part('#8b9295',0,roof+.17,z,w*.62,.34,len*.2);
        part(graphite,0,roof+.36,z,w*.4,.05,len*.13);
        for(let n=0;n<4;n++)part('#777f83',d*w*.24,roof+.11,(n-1.5)*len*.05,.3,.2,.42);
        part(graphite,d*w*.36,roof+.3,-half*.8,.09,.62,.09,0,cylinder);
      }else if(detailed){
        // 空調外罩的斜肩、回風口、散熱風扇和壓條都併入同一批網格。
        const z=d*len*(pan?.171:.219),depth=chu?2.87:push||commuter500?3.26:smile?3.411:3.58;
        const top=roof+(chu?.396:push||commuter500?.364:taroko?.362:smile?.344:.324);
        const cover=chu?'#938c7f':push||commuter500?'#878e92':commuter900?'#d9dddc':'#afb6b9';
        const hood=box.clone(),p=hood.attributes.position;
        for(let i=0;i<p.count;i++)if(p.getY(i)>0){
          p.setX(i,p.getX(i)*.855);p.setZ(i,p.getZ(i)*.919);
        }
        part(casting,0,roof+.095,z,1.634,.096,depth-.19);
        part(cover,0,(roof+.124+top)/2,z,1.79,top-roof-.124,depth,0,hood);
        part('#61686c',0,top+.007,z-d*depth*.192,1.331,.018,depth*.411);
        for(let j=0;j<8;j++)part(cover,0,top+.026,z-d*depth*(.017+j*.05),1.342,.025,depth*.027,.18*d);
        for(const s of [-1,1]){
          const f=z+d*depth*.211;
          part(edge,s*.349,top+.012,f,.322,.028,.322,0,cylinder);
          part(casting,s*.349,top+.029,f,.285,.013,.285,0,cylinder);
          part('#80878a',s*.349,top+.039,f,.085,.018,.085,0,smallRound);
          part(cover,s*.349,top+.048,f,.024,.016,.611);
          part(cover,s*.349,top+.048,f,.611,.016,.024);
          const height=top-roof-.124;
          const vent=box.clone().scale(.014,.105,1).rotateZ(s*Math.atan(.13/height));
          part('#687074',s*.831,top-height/2,z,1,1,depth*.74,0,vent);
          part(cover,s*.839,top-height/2,z,.013,.015,depth*.742);
          part('#85898a',s*.973,roof+.071,z,.079,.049,depth+.67);
        }
        part(cover,0,top+.015,z+d*depth*.051,1.554,.031,.035);
        if(commuter900&&d===1&&inset){
          const cap=face*(half-inset-.418);
          part('#6a7377',0,roof+.093,cap,1.643,.087,.791);
          part('#e4e5e1',0,roof+.228,cap,1.606,.239,.743,0,hood);
          part(casting,0,roof+.192,cap+face*.362,.447,.083,.039);
          part(edge,0,roof+.232,cap+face*.386,.029,.194,.031);
          for(const s of [-1,1])part('#868481',s*.541,roof+.154,cap+face*.378,.25,.05,.11);
        }
      }else if(!mountain){
        const z=d*len*.211;
        part(alloy,0,roof+.18,z,w*.64,.265,len*.19);
        part(steel,0,roof+.32,z,w*.5,.036,len*.156);
        for(let n=-5;n<=5;n++)part('#95a2a7',0,roof+.35,z+n*len*.014,w*.51,.028,.05);
      }
    }
    if(pan&&detailed){
      // 單臂弓的三個關節共用端點，滑板頂面與場景接觸線等高。
      const wire=rail+5.45,ceramic=engine||commuter500?'#684339':commuter900?'#464241':'#829290';
      function insulator(x,z){
        part(ceramic,x,roof+.187,z,.054,.266,.054,0,smallRound);
        for(const y of [.119,.193,.267])part(ceramic,x,roof+y,z,.102,.039,.102,0,smallRound);
      }
      function arm(x,y1,z1,y2,z2,width){
        const dy=y2-y1,dz=z2-z1;
        part(casting,x,(y1+y2)/2,(z1+z2)/2,width,width,Math.hypot(dz,dy),Math.atan2(-dy,dz));
      }
      if(engine){
        part(edge,0,roof+.101,0,.673,.117,2.801);
        part('#754b39',0,roof+.347,chu?0:-face*1.46,.041,.038,chu?8.15:5.38);
        for(const s of [-1,1]){
          insulator(0,s*1.14);
          part(steel,0,roof+.321,s*1.14,.156,.065,.15);
        }
        part('#45494a',0,roof+.234,0,.486,.151,.697);
        part('#929487',0,roof+.33,0,.213,.054,.472);
      }else{
        const lead=half*.759-1.212;
        part(edge,0,roof+.094,lead,.67,.109,.813);
        part(steel,0,roof+.197,lead,.397,.159,.521);
        part('#725444',0,roof+.307,lead+.264,.029,.039,.739);
        for(const s of [-1,1])part('#85898a',s*.973,roof+.071,lead+1.03,.079,.049,3.695);
      }
      // E200 兩端各一具，前弓收折。E1000 的弓座在靠客車端。
      for(const sign of chu?[-1,1]:[engine?-face:1]){
        const raised=!chu||sign>0;
        const z=sign*(engine?half*.562:half*.759);
        const pivot=roof+.397,contact=raised?wire:roof+.641;
        const foot=z+sign*.593,elbow=z-sign*(raised?.748:.831),head=z+sign*.392;
        const joint=(pivot+contact-.094)/2;
        for(const s of [-1,1]){
          insulator(.434*s,foot);
          part(edge,0,roof+.334,z+s*.593,1.091,.064,.096);
          part(casting,s*.416,roof+.333,z,.073,.057,1.342);
          arm(s*.178,joint,elbow,contact-.099,head,.045);
          arm(s*.191,joint-.048,elbow,contact-.141,head,.021);
        }
        insulator(0,z-sign*.593);
        arm(0,pivot,foot,joint,elbow,.089);
        part(edge,0,pivot,foot,.068,.644,.068,0,smallRound,true);
        part(edge,0,joint,elbow,.066,.47,.066,0,smallRound,true);
        part(casting,0,contact-.117,head,.861,.051,.075);
        for(const s of [-1,1]){
          part(steel,s*.345,contact-.073,head,.055,.084,.335);
          part(frame,0,contact-.019,head+s*.131,1.536,.038,.069);
          const horn=box.clone().scale(.241,.036,.052).rotateZ(-s*.59);
          for(const t of [-1,1])part(casting,s*.86,contact-.085,head+t*.131,1,1,1,0,horn);
        }
      }
    }else if(pan){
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
        const front=new T.Mesh(inset?wrap:faceGeo,prop('f'+tail,()=>nose(tail)));
        front.name=key+(tail?'-tail':'-front');
        front.rotation.y=cab?Math.PI:0;
        if(inset)front.position.set(0,bottom,face*(half-inset-.025));
        else front.position.set(0,bottom+h/2-.053,face*half);
        front.castShadow=true;
        g.add(front);
      }
      const z=face*half;
      if(engine||key==='emu900'||key==='emu500'){
        // Cast knuckle, keeper and flexible hoses. Batch them with the
        // chassis so the extra fittings need no per-frame draw calls.
        const y=bottom+(push?.35:chu?.145:key==='emu900'?-.126:.13),rust=engine?'#53443b':'#475058';
        function fitting(c,x,v,t,w,h,l,angle=0,shape){
          part(c,x,y+v,z+t*face,w,h,l,angle,shape);
        }
        function hose(c,r,points){
          const path=new T.CatmullRomCurve3(points.map(([x,v,t])=>new T.Vector3(x,v,face*t)));
          const tube=new T.TubeGeometry(path,10,r,6,false).toNonIndexed();
          fitting(c,0,0,0,1,1,1,0,tube);
        }
        fitting('#292727',0,0,-.044,.46,.39,.2);
        fitting(rust,0,0,.066,.28,.289,.29);
        fitting('#292420',.032,0,.194,.23,.263,.114);
        fitting('#4b4038',-.115,0,.207,.071,.261,.14);
        fitting('#6f6055',.121,.03,.22,.056,.26,.13);
        fitting('#312c28',.044,0,.265,.064,.328,.064,0,smallRound);
        fitting('#877461',.047,.166,.265,.073,.016,.073,0,smallRound);
        if(!engine){
          const local=key==='emu500';
          fitting('#191d21',0,-.075,-.108,local?2.39:1.41,.36,.231);
          for(const s of [-1,1]){
            const a=local?1.02:.52;
            fitting('#555859',s*a,.014,.036,.076,.19,.076,Math.PI/2,smallRound);
            fitting('#9a6b45',s*a,.014,.118,.052,.061,.052,Math.PI/2,smallRound);
            hose('#181d21',.028,[[s*a,0,.144],[s*a,-.204,.116],[s*a*.72,-.345,.122],[s*.24,-.216,.16],[s*.197,-.12,.08]]);
            if(local){
              fitting('#1c2224',s*1.24,-.186,-.006,.345,.37,.17);
              for(let i=0;i<2;i++)fitting('#e7b437',s*1.24,-.076-.187*i,.088,.335,.089,.014);
            }
          }
          if(local)fitting('#262c30',0,-.413,-.089,2.76,.125,.341);
        }else if(chu){
          for(const s of [-1,1]){
            for(let j=0;j<3;j++){
              const u=s*(.78+j*.15),v=.04-.018*j;
              fitting('#842d23',u,v,-.071,.052,.15,.052,Math.PI/2,smallRound);
              fitting('#b68957',u,v,.013,.043,.036,.043,Math.PI/2,smallRound);
              hose(j===1?'#45372e':'#201e1f',.029,[[u,v,.027],[u,-.19,.104],[s*(.82+j*.106),-.43-j*.045,.113],[s*.49,-.371,.095],[s*(.32+.035*j),-.174,.038]]);
            }
            hose('#493529',.016,[[s*1.11,.388,-.083],[s*1.04,.391,.007],[s*.37,.391,.039],[s*.246,.277,.059],[0,.269,.075]]);
          }
          fitting('#302f2e',0,-.396,-.06,1.755,.094,.17);
        }else{
          hose('#211e1c',.036,[[-.317,-.14,-.022],[-.324,-.36,.118],[-.074,-.432,.17],[.437,-.215,.061],[.522,-.123,-.067]]);
          for(const s of [-1,1])fitting('#8a3329',s*.356,-.124,-.043,.062,.146,.062,Math.PI/2,smallRound);
        }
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
