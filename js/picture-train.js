/* Exterior models shared by the player's train and passing trains.
   Distances are in metres. Profile dimensions are estimates from photographs. */
'use strict';

// Longitudinal sections traced by eye from three-quarter and profile views.
// Each row: fraction down the cab, reach, cheek inset (m), corner depth (m).
// https://2427junction.com/taiwantratemu2000ext.html
// https://2427junction.com/taiwantratemu1000.html
// https://www.hitachi.com/content/dam/hitachi/global/ja_jp/press/articles/2022/06/0615/0615.pdf
const limitedSections={
  puyuma:[[0,.094,.046,.22],[.048,.207,.04,.31],[.149,.353,.037,.355],
    [.33,.597,.025,.502],[.51,.808,.013,.612],[.564,.847,.014,.604],
    [.688,.946,.024,.623],[.78,.995,.032,.725],[.845,1,.042,.76],
    [.867,.989,.047,.735],[.935,.884,.085,.63],[.966,.87,.117,.57],[1,.878,.16,.54]],
  taroko:[[0,.152,.035,.28],[.045,.26,.027,.32],[.145,.336,.024,.38],
    [.385,.584,.016,.535],[.477,.716,.015,.591],[.606,.872,.028,.712],
    [.736,.986,.072,.8],[.805,1,.108,.82],[.91,.942,.174,.734],[1,.825,.269,.483]],
  emu3000:[[0,.074,.035,.15],[.053,.223,.025,.339],[.125,.342,.018,.521],
    [.247,.521,.012,.592],[.451,.746,.005,.805],[.58,.878,.01,.847],
    [.706,.973,.03,.828],[.798,1,.056,.808],[.877,.997,.097,.773],[1,.92,.229,.645]]
};
// E229 and E1035. Fractions and overhangs are estimates from the front
// and profile photographs, not engineering drawings.
// https://blair-train.blogspot.com/2013/06/e229-tra-e229-electric-locomotive.html
// https://blair-train.blogspot.com/2010/02/e1000.html
const locomotiveSections={
  chu:[[0,.21,.028,.093],[.07,.399,.019,.113],[.297,.966,.002,.119],
    [.34,1,.002,.119],[.71,.998,.002,.12],[.742,.981,.003,.085],
    [.763,.871,.029,.083],[.93,.858,.129,.081],[1,.855,.245,.071]],
  ppush:[[0,.079,.109,.119],[.049,.257,.083,.143],[.129,.414,.049,.214],
    [.49,.852,.015,.262],[.614,.975,.009,.234],[.71,1,.019,.199],
    [.765,.99,.039,.18],[.961,.858,.176,.122],[1,.832,.239,.108]]
};
function limitedCabRow(sections,v){
  // Blend neighbouring slopes, flattening at extrema to keep the chin
  // within the car's length. Evaluate once per row, never per frame.
  let i=0;
  while(i<sections.length-2&&sections[i+1][0]<v)i++;
  const p=sections[i],q=sections[i+1],h=q[0]-p[0],t=(v-p[0])/h;
  return [1,2,3].map(k=>{
    const slope=(a,b)=>(b[k]-a[k])/(b[0]-a[0]);
    const m=slope(p,q);
    const blend=n=>m*n>0?2*m*n/(m+n):0;
    const left=i?blend(slope(sections[i-1],p)):m;
    const right=i+2<sections.length?blend(slope(q,sections[i+2])):m;
    return p[k]+(q[k]-p[k])*t*t*(3-2*t)+h*t*(1-t)*((1-t)*left-t*right);
  });
}


// 讓燈具、玻璃與車漆沿同一片曲面延伸到兩側，接回車殼。保留正面的 UV 比例。
function roundedCabShell(T,width,height,depth,sweep,series,inner=false){
  const sections=limitedSections[series],engine=locomotiveSections[series];
  const nx=inner?24:sections?88:series?72:74,ny=inner?18:sections?60:series?56:62,rim=4;
  const rows=(engine||sections)&&Array.from({length:ny+1},(_,i)=>limitedCabRow(engine||sections,i/ny));
  const loco=series==='chu',pp=series==='ppush',puyuma=series==='puyuma';
  const continuous=series==='emu900'||series==='light';
  const temu=puyuma||series==='taroko';
  const [yc,ry,rx]=loco?[.184,.069,.84]:pp?[.318,.086,.67]:puyuma?[.216,.095,.831]:
    series==='taroko'?[.258,.126,.849]:[.324,.134,.586];
  const geo=new T.PlaneGeometry(width,height,nx,ny+rim*2);
  const {position:pos,uv}=geo.attributes;
  for(let i=0;i<pos.count;i++){
    let u=i%(nx+1)*2/nx-1;
    const row=Math.floor(i/(nx+1))-rim;
    // Distribute the last few columns around the return of the EMU800 cab.
    // The previous last triangle stretched the window frame over 40 cm.
    if(!series&&Math.abs(u)>.81){
      const turn=(Math.abs(u)-.81)/.19;
      u=Math.sign(u)*(.81+.19*turn*(1+turn*(1-turn)));
    }
    const v=Math.max(0,Math.min(1,row/ny));
    const edge=Math.abs(u)**6, top=Math.max(0,1-v*7)**2;
    const lower=Math.max(0,(v-.74)/.26)**2;
    let x=u*(width/2+.055-.36*top-.13*lower);
    let y=height*(1-v)-.44-.10*u*u*top+.12*edge*lower;
    const bow=depth+.035-sweep*(v-.62)**2-.17*lower-.18*top;
    let z=bow*Math.sqrt(1-u**4);
    // 狹窄的包角接回側板。舊型機車前端有折角，傾斜式電車的鼻罩則向前凸出。
    if(sections){
      // The outer strips run lengthwise. They carry the cab side glass,
      // keeping its back edge vertical at the join with the car body.
      const [reach,narrow,corner]=rows[Math.round(v*ny)];
      const a=Math.abs(u),angle=Math.PI*.5*Math.min(1,Math.max(0,(a-.615)/.263));
      const side=Math.max(0,(a-.878)/.122);
      const curve=a<=.615?.718*a/.615:.718+.282*Math.sin(angle);
      const bow=(puyuma?.096:temu?.074:.142)*(curve/.718)**2;
      const roll=1-Math.cos(angle);
      const extent=depth*reach+.025;
      const rounded=Math.min(extent*.87,bow+corner*roll);
      const approach=Math.min(1,Math.max(0,1-side));
      z=(extent-rounded)*approach;
      const transition=Math.min(1,z/.45);
      const widthLoss=narrow*transition*(2-transition)+.005*Math.sin(angle*2);
      x=Math.sign(u)*curve*(width/2+.058-widthLoss);
      const foot=Math.max(0,1-(1-v)/.18);
      y=height*(1-v)-.44+foot*foot*((puyuma?.055:.09)*curve**3+.38*side**3);
      // A pronounced return under the TEMU2000 access doors. Keep the
      // skirt behind the projecting removable nose rather than pinching it.
      if(puyuma){
        const hood=Math.max(0,1-((v-.783)/.233)**4)**2;
        z-=.211*hood*Math.min(1,(a/.664)**6)*approach;
      }else if(temu){
        // Taroko's light box stands forward of the sloping black visor.
        const blend=Math.min(1,Math.max(0,(.192-a)/.046),
          Math.max(0,(.16-v)/.046),v/.033);
        z+=(depth*.362-z)*blend;
      }
      const pane=Math.max(0,1-Math.abs((v-yc)/ry)**6)**2*Math.max(0,1-(a/rx)**8)**2;
      z-=.023*pane;
    }else if(engine){
      // The E200 is essentially a flat panel with a small chamfer. On
      // the E1000 reserve a strip on each side for the cab quarter glass.
      const [reach,narrow,corner]=rows[Math.round(v*ny)];
      const a=Math.abs(u),start=loco?.813:.625,end=loco?.948:.845;
      const t=Math.min(1,Math.max(0,(a-start)/(end-start)));
      const turn=Math.sin(t*Math.PI/2),flat=loco?.921:.779;
      const side=Math.max(0,(a-end)/(1-end));
      const across=a<start?flat*a/start:flat+(1-flat)*turn;
      const dz=(loco?.012:.048)*(across/flat)**2+corner*(1-Math.cos(t*Math.PI/2));
      z=(depth*reach+.025-dz)*(1-side);
      const skirt=Math.max(0,(v-(loco?.74:.78))/(loco?.26:.22));
      x=Math.sign(u)*across*(width/2+.059-narrow*Math.min(1,z/.16));
      y=height*(1-v)-.44+skirt*skirt*(.442*side**2+(loco?.016:.063)*across**2*(1-side));
      z-=.019*Math.max(0,1-((v-yc)/ry)**6)**2*Math.max(0,1-(a/rx)**8)**2;
      if(loco){
        // Flush metal light box above the sloping twin windscreens.
        const housing=Math.min(1,Math.max(0,(.193-a)/.051),Math.max(0,(.124-v)/.027));
        z+=(.487-z)*housing;
      }
    }

    if(continuous){
      // A continuous glass mask. The 800's individual lamp recesses would
      // otherwise appear as dimples below the 900 and tram windscreens.
      const tram=series==='light',edge=Math.max(0,(Math.abs(u)-.61)/.39);
      const curve=Math.sqrt(Math.max(0,1-edge*edge));
      const rake=Math.max(0,1-v/.63);
      const visor=Math.max(0,1-((v-.32)/.17)**4)**2*Math.max(0,1-(u/.77)**6)**2;
      x=u*(width/2+.056-.28*top-.11*lower);
      y=height*(1-v)-.44-.125*u*u*top+.09*lower*u**4;
      // A low-floor tram has only 36 cm below the door sill. Keep its
      // skirt 16 cm above the rails without moving the window or lamps.
      if(tram)y+=.24*lower;
      z=(depth+.033-(tram?.24:.33)*rake**1.48-.155*top-.105*u*u-.132*lower-.022*visor)*curve;
    }else if(!series){
      // ED827 has a continuous, shallow crown over the upper lamps.
      // Round the cheeks into the skirt, with a small outward swell for
      // the two halves of the coupler cover, clear of the lower lights.
      const edgeRoll=Math.max(0,(Math.abs(u)-.6)/.4);
      const brow=Math.max(0,1-v/.116)**2;
      const foot=Math.max(0,(v-.78)/.22)**2;
      const cover=Math.max(0,1-((v-.79)/.17)**4)**2*Math.max(0,1-(u/.62)**8)**2;
      x=u*(width/2+.057-.165*brow-.177*foot);
      y=height*(1-v)-.44+.058*brow-.148*u**4*brow-.124*foot+.085*edge*foot;
      z=(depth+.033-.57*(v-.69)**2-.12*brow-.198*foot-.118*u*u+.071*cover)
        *Math.sqrt(Math.max(0,1-edgeRoll*edgeRoll));
      // Recess the lower side trim where the painted skirt returns to
      // the open chassis, rather than dropping directly to the rail.
      y+=.38*foot*edgeRoll**3;
      // Gently inset the glazing. The bezels and gasket have their own
      // profiles in the hardware batch, sampled from this same surface.
      const a=Math.abs(u)*256,b=v*640;
      const rx=Math.min(1,Math.max(0,(210-44*v-a)/14));
      const ry=Math.min(1,Math.max(0,(b-103)/15),Math.max(0,(250-b)/14));
      z-=.032*rx*ry;
      for(const [ax,by,r] of [[132,58,22],[56,346,29],[122,335,29]]){
        const rad=Math.hypot(a-ax,b-by)/r;
        if(rad<1.19)z-=.015*Math.max(0,1-(rad/1.19)**2)**2;
      }
    }
    // Match the shoulder of the extruded car at both ends. The 58 mm
    // bevel adds to the quadratic roll (440 mm across by 310 mm high).
    // Taper the blend out ahead of the joint to retain each cab's rake.
    const drop=height*v;
    if(!continuous&&drop<.57){
      const shoulder=Math.max(0,1-drop/.232)**2;
      const offset=drop+.06*(1-shoulder);
      const radius=Math.min(1,Math.sqrt(offset/.37));
      const widthAtY=width/2+.06-.5*(1-radius)**2;
      const join=Math.max(0,1-Math.abs(z)/Math.min(.53,depth*.32));
      const blend=join*join*(3-2*join)*Math.min(1,(.57-drop)/.2);
      if(series)x+=(u*(width/2-.44)-x)*shoulder;
      x+=(u*widthAtY-x)*blend;
      y+=(height-.44+.06-offset-y)*(series?Math.max(shoulder,blend):blend);
    }
    // 上下沿各延伸四排頂點，從側邊繞回車殼裡，保留正面燈具的 UV 比例。
    if(row<0||row>ny){
      const t=(row<0?-row:row-ny)/rim;
      const bend=Math.sin(t*Math.PI/2);
      z+=(-.25-z)*t;
      if(row<0&&!continuous){
        // The roof strip starts at the brow and terminates under the roof
        // skin. Do not flare the outer corners through the shoulder.
        y+=(height-.44+.06-y)*(2*t-t*t)-.035*t**6;
        x+=(u*(width/2-.44)-x)*t;
      }else if(row<0){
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

// The end plates use regular artwork grids with extra strips folded under
// the roof and sill. Interpolate the same triangle as the renderer so even
// a long wiper stays against a raked or curved windscreen at either end.
function cabPoint(T,geometry,u,v,lift){
  const {widthSegments:nx,heightSegments:rows}=geometry.parameters;
  const {position,normal,uv}=geometry.attributes,step=nx+1;
  const x=u*nx,i=Math.min(nx-1,Math.floor(x));
  let row=0;
  while(row<rows-1&&uv.getY((row+1)*step)>=v&&uv.getY((row+1)*step)>0)row++;
  const a=row*step+i,b=a+step,dx=x-i;
  const dy=(uv.getY(a)-v)/(uv.getY(a)-uv.getY(b));
  const point=new T.Vector3(),temp=new T.Vector3();
  function add(j,w){
    point.addScaledVector(temp.fromBufferAttribute(position,j),w);
    point.addScaledVector(temp.fromBufferAttribute(normal,j),lift*w);
  }
  if(dx+dy<=1){add(a,1-dx-dy);add(b,dy);add(a+1,dx);}
  else{add(b+1,dx+dy-1);add(a+1,1-dy);add(b,1-dx);}
  return point;
}
// EMU800 藍面車，連結器藏在有通風孔的兩片罩板內。外觀比例參考
// https://commons.wikimedia.org/wiki/File:TRA_ED827_at_Qiaotou_Station_20140502.jpg
// https://2427junction.com/taiwanreport80d.html
function emu800Cab({T,tex,emuLights,windows},width,height,depth,display,tail){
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
        const daylight=light==='day'&&!tail;
        glow.addColorStop(0,tail?'#ff3821':'#fffcec');
        glow.addColorStop(.18,tail?'#ff1808':daylight?'#ffc66d':'#ffedc3');
        glow.addColorStop(.38,tail?'#ef0b04':daylight?'#bd7331':'#ffcc73');
        glow.addColorStop(.52,tail?'#830c04':daylight?'#5d3210':'#ac7226');
        glow.addColorStop(1,'#0000');
        circle(glow,a,b,36);
        return;
      }
      if(role==='upper'){
        rect('#111922',a-43,b-31,86,62,24);
        rect(gradient(b-26,b+26,'#0b111d','#4c545e'),a-38,b-26,76,52,20);
      }
      const top=role==='upper',r=top?20:26;
      circle('#121825',a,b,r+4);
      circle(gradient(b-r,b+r,'#b6bdc2','#202a37','#67717b'),a,b,r+1);
      circle('#0b1520',a,b,r);
      // The reflector has fluted silver facets under a smoked outer lens.
      const lens=r-2;
      circle(gradient(b-r,b+r,'#253344','#7d8891','#414954','#d6dada'),a,b,lens);
      for(let j=0;j<22;j++){
        const t=j*Math.PI/11;
        x.beginPath();
        x.arc(a,b,lens-2,t,t+.097);
        x.arc(a,b,lens*.32,t+.075,t,true);
        x.fillStyle=j%3===0?'#17213561':'#ecf6f827';x.fill();
      }
      circle(role==='tail'?'#723e44':'#9ea59d',a,b,lens*.29);
      circle('#f7e6cd77',a,b,lens*.2);
      circle(gradient(b-r,b+r,'#2a435c76','#c1d9e476','#394f6885','#162b4359'),a,b,lens);
      x.beginPath();x.arc(a,b+1,lens-4,3.47,5.4);
      x.lineWidth=1.75;x.strokeStyle='#f0f9ffa3';x.stroke();
      circle('#fffedfca',a-lens*.42,b-lens*.25,1.5);
    }
    if(light){
      // 依底漆保留微弱的環境反射，避免月台背光時只剩懸空的燈點。
      rect('#000',0,0,512,640);
      x.save();
      x.globalAlpha=light==='night'?.22:.10;
      // Use the EMU800's own aspect ratio. Resizing to the generic square
      // cab atlas projects a second, displaced lamp cluster on the glass.
      x.drawImage(map.image,0,0);
      x.restore();
    }else{
      // Match the side painter's 160-unit grid at the cab joint, including
      // on stock with a different body height. One pane spans each return.
      const sideY=y=>(.232+(height-.656)*y/160)*640/height;
      rect(gradient(sideY(0),sideY(154),'#737e84','#a4acb0','#989fa3','#a6adb0','#97999a','#9ca1a4','#727882'),0,0,512,640);
      path('M6 0H506C496 285 430 488 256 488S16 285 6 0',gradient(38,488,'#ffcf42','#ffcd21','#ffd950'));
      rect('#f3c33f',0,sideY(5),512,sideY(11)-sideY(5));
      path('M6 0H506C485 259 418 432 256 432S27 259 6 0',gradient(0,432,'#3b69b4','#2654a6','#1f4ba1','#2855a7'));
      // Two different stripes reach the cab. Only the roof stripe bends
      // around the face. The waist stripes end at the cab side window.
      for(const flip of [false,true]){
        x.save();
        if(flip){x.translate(512,0);x.scale(-1,1);}
        path('M2 124Q2 113 5 113H12Q14 113 15 122L32 259H5Q2 259 2 248Z','#101923');
        path('M3 128Q3 121 5 121H12V250H5Q3 250 3 241Z',gradient(121,250,'#142131','#42576b','#1b344f'));
        path('M14 128L30 250H14Z',gradient(121,250,'#111d27','#253648','#0d1929'));
        path('M4 126H11V132L4 204Z','#cedfe81a');
        // On ED827 the straight waist bands terminate together at the
        // vertical joint beneath the cab quarter light, well short of the arc.
        const joint=13;
        rect('#f4be29',0,sideY(96),joint,sideY(102)-sideY(96));
        rect('#164781',0,sideY(102),joint,sideY(108)-sideY(102));
        rect('#222b33',joint-.56,117,1.12,142);
        rect('#36414d90',joint-.4,259,.8,sideY(154)-259);
        rect('#f4f7f740',joint+.4,259,.66,sideY(154)-259);
        rect('#192839',12.2,118,.5,139);
        x.restore();
      }
      // Rubber surround and a deep neutral visor. Keep the reflected sky
      // legible at dusk without painting a second mountain range in the cab.
      path('M53 115Q52 103 68 103H444Q460 103 459 115Q452 187 424 244Q421 252 411 252H101Q91 252 88 244Q60 187 53 115Z','#101928');
      path('M61 116Q61 110 70 110H442Q451 110 451 116Q445 179 418 238Q415 245 409 245H103Q97 245 94 238Q67 179 61 116Z',gradient(110,245,'#1c2d3e','#486378','#587786','#344958'));
      path('M65 124H449L448 131H66ZM102 222L135 210L178 211L196 223L213 224V238H102ZM314 232V211H375L404 224V239H314Z','#0e1e3059');
      path('M70 135Q245 153 445 119M85 177L393 112M151 115L156 243M107 152H229L151 130','#12223866',1.5);
      path('M76 111H178L117 245H105L98 241Z M364 111H384L324 245H298Z','#cee4ed13');
      path('M96 234H418L411 244H101Z','#101921a3');
      path('M183 110L184 244M224 110V244','#101c2a9a',1.6);
      x.font='bold 15px sans-serif';x.fillStyle='#f5f7fb';x.fillText(tail?'ED828':'ED827',78,125);
      for(const z of [0,134]){
        x.save();x.translate(z,0);x.lineCap='round';x.globalAlpha=.46;
        path('M222 262L110 220M97 217L191 228','#101b27',4);
        circle('#101923',222,262,5);x.restore();
      }
      const cover='M97 429Q100 411 131 407Q256 398 381 407Q412 411 415 429Q428 526 394 587Q380 612 350 612H162Q132 612 118 587Q84 526 97 429Z';
      path(cover,gradient(405,611,'#243a5300','#fffef537','#56667e0c','#281b1f69'));
      x.save();x.clip(new Path2D(cover));
      const crown=x.createRadialGradient(233,482,20,246,560,184);
      crown.addColorStop(0,'#e7eefc40');crown.addColorStop(.6,'#dce2df00');crown.addColorStop(1,'#1e273b66');
      rect(crown,90,400,332,218);
      rect('#ffffff5b',258,406,1.4,203);x.restore();
      path(cover,'#172029',4);path('M256 403V612','#2b3037',2.2);
      rect(gradient(564,640,'#342d3000','#231a1a64'),0,564,512,76);
      for(const a of [161,351])for(let i=0;i<4;i++){
        rect('#f1f3ed',a-21,537+i*10,42,7,3);
        rect('#1e252e',a-21,536+i*10,42,6,3);
      }
      rect('#121d28',201,28,110,59,22);rect('#070e17',206,33,100,49,18);
      rect(gradient(31,85,'#c8dbeb57','#23304119','#cddbe820'),207,33,98,49,18);
    }
    x.fillStyle='#ffb956';x.textAlign='center';x.textBaseline='middle';
    x.font='bold 24px sans-serif';x.fillText('往'+display,256,57,86);
    x.save();x.globalAlpha=.49;
    for(let j=43;j<=71;j+=3)rect('#151715',211,j,90,.8);
    x.restore();
    for(const sign of [-1,1]){
      lamp(256+sign*132,58,'upper');
      lamp(256+sign*56,346,'lower');
      lamp(256+sign*122,335,'tail');
    }
  }
  const layer=mode=>tex(512,640,x=>paint(x,mode));
  const map=layer(null),day=layer('day'),night=layer('night');
  // A small linear roughness mask separates glazing from the satin finish
  // without another glass mesh, transparency sort or environment camera.
  const roughnessMap=tex(128,160,x=>{
    x.fillStyle='#777';x.fillRect(0,0,128,160);x.scale(.25,.25);
    x.fillStyle='#383838';
    x.fill(new Path2D('M61 110H451Q445 179 418 238L409 245H103L94 238Q67 179 61 110Z'));
    x.fillRect(206,33,100,49);
    for(const s of [-1,1])for(const [dx,y] of [[132,58],[56,346],[122,335]]){
      x.beginPath();x.arc(256+s*dx,y,22,0,2*Math.PI);x.fill();
    }
  });
  roughnessMap.encoding=T.LinearEncoding;
  const mat=new T.MeshStandardMaterial({map,roughnessMap,roughness:1,metalness:.19,
    emissive:0xffffff,emissiveMap:day,emissiveIntensity:1.18});
  const dipped={value:0};
  emuLights.push(on=>{mat.emissiveMap=on?night:day;dipped.value=+on;});
  windows?.cityFinish(mat);
  const cab=new T.Mesh(geo,mat);
  const lenses=[];
  for(const d of [-1,1]){
    if(tail)lenses.push([256+d*122,335,20,true]);
    else lenses.push([256+d*132,58,20,false],[256+d*56,346,19,false,true]);
  }
  windows?.flares(T,cab,lenses,512,640,dipped);
  cab.name=tail?'EMU800-tail':'EMU800-front';
  cab.castShadow=true;cab.receiveShadow=true;
  return cab;
}

// Dimensions for the prototype used by traffic on this route. A player-selected
// formation may have different car lengths, so always position it by car centre.
// Trace only the actual panes as the car side is drawn. A low-resolution
// emissive texture follows its UVs, including on the opposite side of a car.
// Materials are shared across instances. Changing weather only updates a scalar.
function trainWindowLighting(tex,skyLight){
  const materials=[];
  const cityNight={value:0},urban={value:0},tunnel={value:0};
  let outdoor=0;
  let level=0;
  function add(material,panes,mirror=false,width=1024,height=160,localSign=0){
    if(!panes.length)return;
    const express=material.userData.express;
    const map=tex(768,120,(x,w,h)=>{
      x.fillStyle='#000';x.fillRect(0,0,w,h);
      x.globalAlpha=.19;x.drawImage(material.map.image,0,0,w,h);x.globalAlpha=1;
      if(mirror){x.translate(w,0);x.scale(-1,1);}
      x.scale(w/width,h/height);
      for(const [a,b,p,q,r,seated] of panes){
        x.save();x.translate(a,b);x.scale(p,q);
        x.beginPath();x.roundRect(.055,.059,.89,.878,Math.min(.25,r/p));x.clip();
        if(express){
          // Light the vestibules separately from the seating bays. The
          // opposite window remains dark, even in a fully lit coach.
          const fill=(c,x0,y,w,h)=>{x.fillStyle=c;x.fillRect(x0,y,w,h);};
          const glow=x.createLinearGradient(0,0,0,1);
          const warm=express.series==='puyuma';
          glow.addColorStop(0,'#25303c');glow.addColorStop(.23,warm?'#ffe9ba':'#fcf4df');
          glow.addColorStop(.67,warm?'#b8a689':'#9faea9');glow.addColorStop(1,'#384558');
          fill(glow,0,0,1,1);
          fill('#fffce7',.05,.135,.9,.06);
          if(seated){
            const shift=.085*Math.sin(.02*a),cover=warm?'#efdcca':'#dde1da';
            fill('#4b575d',.12+shift,.31,.76,.54);
            fill('#152435',.15+shift,.35,.7,.48);
            fill('#2e404a',.15+shift,.4,.7,.09);
            fill('#45515b',0,.264,1,.038);
            for(const s of [.07,.37]){
              fill('#253749',s,.56,.33,.44);
              fill(cover,s+.02,.565,.28,.124);
              fill('#111e2d',s+.287,.68,.06,.32);
            }
            const blind=Math.sin(a*.27);
            if(blind>.44)fill('#bcad94bf',.05,.085,.9,.22+blind*.21);
            fill('#0c2133'+(express.series==='taroko'?'53':'39'),0,0,1,1);
          }else{
            fill('#425461',.24,.32,.52,.4);
            fill('#233743',.28,.37,.44,.29);
            fill('#d9d1bf',.15,.79,.7,.043);
          }
          x.restore();
          continue;
        }
        if(localSign){
          // EMU800: trace the opposite saloon and strap rail in the same
          // night atlas as the doors. Narrow door lights look into the lobby.
          x.scale(1/p,1/q);
          const fill=(c,a,b,w,h)=>{x.fillStyle=c;x.fillRect(a,b,w,h);};
          const light=x.createLinearGradient(0,0,0,q);
          ['#24384a','#fff5cf','#9ca7a7','#7d8d92','#314356'].forEach((c,i)=>light.addColorStop(i/4,c));
          fill(light,0,0,p,q);
          fill('#f9fff6',p*.06,6,p*.88,2.8);
          fill('#34444e',0,10,p,1.8);
          if(p>45){
            const offset=6*Math.sin(a*.012);
            fill('#546267',9+offset,16,p-18,21);
            fill('#152630',10+offset,17,p-20,19);
            fill('#263f52',12+offset,18,p-24,6);
            fill('#bec5bf',p*.46+offset,16,2,21);
            // The blue seat backs are interrupted by a cream partition.
            for(let u=6;u<p-6;u+=20){
              fill('#33466a',u,36,19,14);fill('#a3aeb1',u,36,19,2);
            }
            fill('#d9d2b2',offset>0?p*.82:p*.16,26,3,21);
            fill('#b1bfc0',p*.61,8,1.7,38);
            for(let k=14;k<p-6;k+=21){
              fill('#252d32',k,9,1.9,7);
              x.beginPath();x.arc(k+1,18.5,3,0,2*Math.PI);
              x.strokeStyle='#dfd8bc';x.lineWidth=1.7;x.stroke();
            }
            if(offset<0)fill('#ffe8bb1b',0,0,p,q);
          }else{
            fill('#283945',p*.23,16,p*.54,19);
            fill('#748486',p*.24,16,p*.52,2);
            fill('#515d63',0,38,p,3);
          }
          x.restore();
          continue;
        }
        const glass=x.createLinearGradient(0,0,0,1);
        const warm=seated||width!==1024;
        glass.addColorStop(0,'#272e38');
        glass.addColorStop(.18,warm?'#e0c696':'#b6c4c7');
        glass.addColorStop(.48,warm?'#a39175':'#808f96');
        glass.addColorStop(1,'#142331');
        x.fillStyle=glass;x.fillRect(0,0,1,1);
        x.fillStyle=warm?'#ffeac4':'#ecf7f7';x.fillRect(.12,.135,.76,.06);
        x.fillStyle='#162a3896';x.fillRect(.62,.21,.042,.74);
        if(seated){
          x.fillStyle='#1d2935';x.fillRect(.094,.55,.41,.47);
          x.fillStyle='#7f8480';x.fillRect(.12,.55,.345,.081);
        }else{
          x.fillStyle='#142839ad';x.fillRect(.04,.739,.92,.23);
        }
        x.restore();
      }
      if(express){
        const source=material.map.image;
        x.setTransform(1,0,0,1,0,0);
        for(const [a,b,p,q] of express.signs){
          const u=(mirror?width-a-p:a)/width;
          x.drawImage(source,u*source.width,b*source.height/height,p*source.width/width,q*source.height/height,
            u*w,b*h/height,p*w/width,q*h/height);
        }
      }else if(localSign){
        // The source texture is already mirrored. Copy only the amber text
        // and its housing, without lighting the surrounding stainless steel.
        const source=material.map.image;
        const origin=mirror?width-localSign-42:localSign-42;
        x.setTransform(1,0,0,1,0,0);
        x.drawImage(source,origin*source.width/width,15*source.height/height,
          84*source.width/width,14*source.height/height,origin*w/width,15*h/height,84*w/width,14*h/height);
      }
    });
    material.emissiveMap=map;
    material.emissive.setHex(0xffffff);
    register(material);
  }
  function register(material){
    material.emissiveIntensity=level;
    materials.push(material);
  }
  function lighting(){
    const lamps=outdoor+(Math.max(1.36,outdoor)-outdoor)*tunnel.value;
    level=Math.min(.87,lamps*.68);
    cityNight.value=Math.min(1,Math.max(0,(lamps-.12)/1.06));
    for(const material of materials)material.emissiveIntensity=level;
  }
  function update(lamps,builtUp=false){
    outdoor=lamps;urban.value=+!!builtUp;
    lighting();
  }
  function underground(shade){
    shade=shade<.003?0:shade>.997?1:shade;
    if(shade===tunnel.value||shade>0&&shade<1&&Math.abs(tunnel.value-shade)<.003)return;
    tunnel.value=shade;
    lighting();
  }
  // Place one batch of small, depth-tested optical haloes exactly on the
  // painted lenses. Barycentric UV lookup works for both flat fronts and
  // swept fairings. Billboard offsets stay out of the turntable bounding box.
  function flares(T,mesh,lenses,width=384,height=384,dipped={value:1},direction=1,scatter=1){
    const {position:p,uv}=mesh.geometry.attributes,index=mesh.geometry.index;
    if(!lenses.length||!index)return;
    const pos=[],params=[],corners=[],tri=[];
    for(const [a,b,r,red,low] of lenses){
      const u=a/width,v=1-b/height;
      for(let i=0;i<index.count;i+=3){
        const j=index.getX(i),k=index.getX(i+1),l=index.getX(i+2);
        const x=uv.getX(j),y=uv.getY(j),dx=uv.getX(k)-x,dy=uv.getY(k)-y;
        const ex=uv.getX(l)-x,ey=uv.getY(l)-y,det=dx*ey-ex*dy;
        if(Math.abs(det)<1e-9)continue;
        const t=((u-x)*ey-(v-y)*ex)/det,s=((v-y)*dx-(u-x)*dy)/det;
        if(s<-.0001||t<-.0001||s+t>1.0001)continue;
        const point=['getX','getY','getZ'].map(f=>(1-s-t)*p[f](j)+t*p[f](k)+s*p[f](l));
        const q=pos.length/3;
        for(const corner of [[-1,-1],[1,-1],[1,1],[-1,1]]){
          pos.push(...point);corners.push(...corner);
          params.push(Math.min(.84,Math.max(.31,18*r/width))*scatter,+!!red,+!!low);
        }
        tri.push(q,q+1,q+2,q,q+2,q+3);
        break;
      }
    }
    if(!tri.length)return;
    const g=new T.BufferGeometry();
    for(const [key,array,size] of [['position',pos,3],['uv',corners,2],['lens',params,3]])
      g.setAttribute(key,new T.Float32BufferAttribute(array,size));
    g.setIndex(tri);
    const mat=new T.ShaderMaterial({
      uniforms:{cityNight,dipped,forward:{value:direction},gain:{value:scatter}},
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
      vertexShader:`
        attribute vec3 lens;
        uniform float cityNight,dipped,forward,gain;
        varying vec2 coord;
        varying vec4 tint;
        void main(){
          vec4 point=modelViewMatrix*vec4(position,1.);
          vec3 axis=normalize(modelViewMatrix[2].xyz)*forward;
          float face=dot(axis,normalize(-point.xyz));
          float activeLamp=mix(1.,dipped,lens.z);
          float power=smoothstep(.15,.91,face)*activeLamp*(.09+.83*cityNight)*gain;
          power*=1.-smoothstep(95.,240.,-point.z);
          tint=vec4(mix(vec3(1.,.78,.46),vec3(1.,.09,.018),lens.y),power);
          coord=uv;
          point.xy+=uv*lens.x*vec2(1.32,1.);
          gl_Position=projectionMatrix*point;
          // Pull only the depth forward. Moving the actual point would
          // displace the flare relative to the lens on close three-quarter views.
          vec4 bias=projectionMatrix*(point+vec4(0.,0.,.39,0.));
          gl_Position.z=bias.z*gl_Position.w/max(.01,bias.w);
        }`,
      fragmentShader:`
        varying vec2 coord;
        varying vec4 tint;
        void main(){
          float d=length(coord);
          float falloff=max(0.,1.-d);
          float scatter=falloff*falloff*(.33+.58*exp(-17.*d*d));
          float slit=exp(-abs(coord.y)*41.)*falloff*.24;
          gl_FragColor=vec4(tint.rgb,tint.a*(scatter+slit));
        }`
    });
    const halo=new T.Mesh(g,mat);
    halo.name='lens-scatter';mesh.add(halo);
  }
  // Approximate broad pools of light reflected
  // from the street in the polished metal and glass. A view-dependent sample
  // in world space lets the highlights travel across a moving consist without
  // a cube camera, new textures or draw calls. Keep the unlit areas between.
  function cityFinish(material){
    material.onBeforeCompile=shader=>{
      if(skyLight)Object.assign(shader.uniforms,skyLight);
      shader.uniforms.cityNight=cityNight;
      shader.uniforms.urban=urban;shader.uniforms.tunnel=tunnel;
      shader.vertexShader='varying vec3 streetPoint;\n'+shader.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nstreetPoint=(modelMatrix*vec4(transformed,1.)).xyz;');
      const lightHeader=skyLight?'uniform vec3 lineSun,lineSky,lineBeam;uniform float lineWet;\n':'';
      shader.fragmentShader=lightHeader+'varying vec3 streetPoint;\nuniform float cityNight,urban,tunnel;\n'+
        shader.fragmentShader.replace('#include <output_fragment>',`
          vec3 sight=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);
          vec3 mirror=inverseTransformDirection(reflect(-sight,normal),viewMatrix);
          vec3 wall=streetPoint+mirror*17.;
          float bay=dot(wall.xz,vec2(.553,.893));
          float wash=.5+.5*sin(.215*bay+1.7*sin(.117*bay));
          float lamp=smoothstep(.73,1.,sin(.821*bay+.89*cos(.437*bay)));
          float stripe=1.-smoothstep(.005,.105,abs(mirror.y-.135));
          float sky=smoothstep(-.21,.52,mirror.y);
          float grazing=1.-abs(dot(sight,normal));
          float shine=(.13+.87*grazing*grazing)*(.30+.70*sky);
          // Dark, polished glazing retains a little more reflected light.
          float glass=1.-smoothstep(.012,.084,dot(diffuseColor.rgb,vec3(.3,.6,.1)));
          vec3 city=mix(vec3(.52,.78,1.),vec3(1.,.78,.52),wash);
          float built=max(urban,tunnel);
          float pool=.5+.5*cos(dot(streetPoint.xz,vec2(.43,.57)));
          float skylight=(.36+.64*sky)*(1.-.82*tunnel);
          vec3 ambient=vec3(.56,.78,1.)*(.039+.047*wash+.033*skylight);
          vec3 sodium=mix(vec3(1.,.61,.32),vec3(.74,.91,1.),tunnel);
          vec3 bounce=ambient+sodium*(.034+.088*tunnel)*pool*pool*(.28+.72*built);
          outgoingLight+=cityNight*diffuseColor.rgb*bounce;
          float horizon=.15+.062*sin(.36*bay)+.021*cos(1.025*bay);
          float bank=smoothstep(horizon-.072,horizon+.061,mirror.y);
          float edge=1.-smoothstep(.0,.046,abs(mirror.y-horizon));
          vec3 terrain=mix(vec3(.12,.21,.19),vec3(.59,.81,1.),bank);
          float reflection=(.004+.067*glass+.092*shine)*(1.-.69*cityNight);
          ${skyLight?`
            // Upper panes take the warm sunset while the lower sill still
            // reflects the dark embankment. The lobe follows the reflected
            // view, not a timer, and disappears under cover.
            vec3 skylightTint=mix(vec3(.74,.88,1.),lineSky*1.64,.68);
            terrain*=mix(vec3(1.),skylightTint,bank);
            float spec=max(0.,dot(mirror,lineSun));
            float clearCoat=(.024+.24*glass+.08*lineWet)*(.42+.58*wash);
            vec3 edgeLight=lineBeam*(pow(spec,16.)+.96*pow(spec,104.));
            outgoingLight+=edgeLight*clearCoat*(1.-tunnel)*(.28+.72*bank);
            outgoingLight+=lineSky*lineWet*shine*.075*(1.-tunnel);
          `:''}
          outgoingLight+=terrain*reflection*(.73+.27*wash+.37*edge)*(1.-.44*glass)*(1.-.68*tunnel);
          outgoingLight+=shine*(.76+.95*glass)*(
            vec3(.62,.80,1.)*(.010+.031*sky)+city*lamp*(.043+.084*stripe)*(.51+.49*cityNight)*(.21+.79*built));
          #include <output_fragment>
        `);
    };
    return material;
  }
  // Cast metal below the saloon catches a small amount of diffuse light,
  // without the stronger moving glints of polished glass and steel.
  function underbody(material,forest=false){
    material.onBeforeCompile=shader=>{
      shader.uniforms.cityNight=cityNight;
      shader.uniforms.skyFill={value:forest?1:0};
      shader.fragmentShader='uniform float cityNight,skyFill;\n'+shader.fragmentShader.replace(
        '#include <output_fragment>',`
          outgoingLight+=cityNight*(.14*diffuseColor.rgb+vec3(.004,.005,.007));
          // Blue-hour sky on the curved ironwork of the forest engines.
          if(skyFill>0. && cityNight>0.){
            vec3 world=inverseTransformDirection(normal,viewMatrix);
            float sky=smoothstep(-.3,.9,world.y);
            float rim=1.-abs(dot(normal,normalize(vViewPosition)));
            outgoingLight+=cityNight*vec3(.043,.067,.103)*(.12+.46*sky+.42*rim*rim);
          }
          #include <output_fragment>
        `);
    };
  }
  // The contact patch must cover both the ballast and the polished tops
  // of the rails. Concentrate the darkest areas just below each bogie.
  function bogieShade(T,width,length,front,rear){
    const map=tex(96,256,(x,w,h)=>{
      const dark=x.createLinearGradient(0,0,w,0);
      for(const [p,a] of [[0,0],[.08,.22],[.18,.75],[.29,.97],[.71,.97],[.82,.75],[.92,.22],[1,0]])
        dark.addColorStop(p,'rgba(5,9,14,'+a+')');
      x.fillStyle=dark;
      for(let j=0;j<h;j++){
        const s=(j+.5)*length/h;
        const axle=Math.min(Math.abs(s-front),Math.abs(length-s-rear));
        const end=Math.min(1,s/.78,(length-s)/.78);
        x.globalAlpha=end*(.79+.21*Math.exp(-axle*axle*.29));
        x.fillRect(0,j,w,1);
      }
    });
    const contact=new T.Mesh(new T.PlaneGeometry(width*1.54,length+.34),
      new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
    contact.name='bogie-contact';
    contact.rotation.x=-Math.PI/2;
    contact.position.y=.018;
    return contact;
  }
  return {add,register,update,cityFinish,bogieShade,underbody,underground,flares};
}

// One transparent batch at the chimney. The caller supplies simulation
// time or diorama travel so pausing the train also freezes the plume.
function trainSteam(T,engine){
  const count=24,position=[],uv=[],index=[];
  for(let i=0;i<count;i++){
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      position.push(i/count,Math.sin(i*157.37),Math.cos(i*77.3));uv.push(u,v);
    }
    const a=i*4;
    index.push(a,a+1,a+2,a,a+2,a+3);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(position,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{clock:{value:0},speed:{value:0},level:{value:1}},
    vertexShader:`
      uniform float clock,speed;
      varying vec2 p;
      varying float opacity;
      void main(){
        float age=fract(position.x+clock*.47);
        float drift=age*(1.1+speed*age*1.35);
        vec3 offset=vec3((.37*position.y+.23*sin(6.*age))*age,
          age*(2.95+position.z*.76),drift);
        vec4 point=modelViewMatrix*vec4(offset,1.);
        float radius=.24+age*(1.22+position.y*.42);
        point.xy+=uv*radius;
        p=uv;
        opacity=.24*smoothstep(0.,.09,age)*(1.-age)*(1.-age)*smoothstep(1.,3.,-point.z);
        gl_Position=projectionMatrix*point;
      }`,
    fragmentShader:`
      uniform float level;
      varying vec2 p;
      varying float opacity;
      void main(){
        float mist=1.-smoothstep(.01,.98,dot(p,p));
        gl_FragColor=vec4(vec3(.67,.74,.84)*level,opacity*mist*mist);
        #include <encodings_fragment>
      }`
  });
  const vapour=new T.Mesh(g,material);
  vapour.name='stack-steam';vapour.frustumCulled=false;
  vapour.position.fromArray(engine.userData.stack);
  return vapour;
}

function pictureTrainDimensions(line=ROUTE,stock=TRAINS[line.key][0]){
  const cars=stock.cars||line.cars, len=(stock.length||line.trainLen)/cars;
  const [w,h]=({
    alishan:[2.3,2.7],enoden:[2.5,3],tamsui:[3.1,3.3],keiyo:[2.95,3.3],
    keikyu:[2.8,3.2],haneda:[2.8,3.2],pingxi:[2.69,3.35],airport:[3,3.4],
    shinkansen:[3.34,3.37],thsr:[3.38,3.38]
  })[line.key]||({ap1000:[3,3.4],c321:[3.1,3.3],c381:[3.1,3.3],c371:[3.1,3.3]})[stock.key]||[2.9,3.2];
  return {cars,len,w,h};
}

function buildPictureTrain(options,stock,livery,destination){
  const {T,tex,scene,rail,line=ROUTE,displayCars}=options;
  const gallery=displayCars!=null;
  const key=stock.key,route=line.key;
  const mountain=route==='alishan',tram=route==='enoden',red=key.startsWith('kk');
  const jr=line.tokyoJR||route==='keiyo',loop=key==='e235',taroko=key==='taroko',puyuma=key==='puyuma';
  const express=key==='emu3000'||taroko||puyuma,chu=key==='chu',push=key==='ppush',hauled=chu||push;
  const smile=key==='emu800',dmu=key==='dr1000',wood=key==='hinoki'||key==='sl31',old=key==='e300'||key==='e10';
  const light=key==='urbos'||key==='danhai'||key==='ankeng',medium=key==='medium',wenhu=key==='c370';
  const airport=key==='ap1000'||key==='ap2000',classic=key==='kk800';
  const japanese=!!(jr||red||tram);
  const city=(jr||red)&&!gallery&&options.windows;
  const coating=options.windows;
  const metroFleet=light||medium||wenhu||airport||/^c3(01|21|71|81)$/.test(key);
  const silver='#c9d1d5',ivory='#fff3d5';
  const colour={
    emu800:'#164781',emu900:'#81ca33',emu3000:'#f6f7f4',emu500:'#173b8b',taroko:'#e67a1b',
    puyuma:'#d62b47',chu:'#e16b32',ppush:'#f57229',
    dr1000:'#e8762c',ap1000:'#1263c4',ap2000:'#bc64a5',c301:'#2358ac',c371:'#2358ac',c381:'#1b68bb',c321:'#2358ac',
    c370:'#2257a3',danhai:'#53cfe9',ankeng:'#d5bc8a',urbos:'#eaf1e8',medium:line.metro==='y'?'#ffd332':'#5cbbe2',
    k201:'#39a9d1',e233:'#c21937',k205:'#ac223c',k209:'#bf1637',e233chuo:'#ee5e18',e235:'#92c739',
    e1000:'#99a676',e10:'#293a83',e300:'#32654b',e500:'#13615a'
  }[key]||(mountain?'#a72724':options.yellow?'#f6cf25':red?'#bf1628':line.color||'#3a657b');
  const paint=mountain&&wood?'#bf8044':mountain||red||tram||key==='k201'?colour:
    express||wenhu||medium?'#f7f8f5':light?colour:silver;
  const body=key==='e300'?'#e7ca91':mountain||tram||chu?ivory:red?'#fffbea':paint;
  const doors=tram||mountain||express||dmu||wenhu||key==='kk2100'?2:
    red&&!classic||route==='hualien'||route==='pingxi'||airport||medium?3:4;
  const count=stock.cars||line.cars, len=(stock.length||line.trainLen)/count;
  const w=key==='urbos'?2.65:light?2.54:wenhu?2.46:medium?(line.metro==='lb'?2.49:2.54):jr?(key==='k201'||key==='k205'?2.71:2.84):red?2.7:tram?2.36:livery.w;
  const h=light?2.85:wenhu?2.74:jr?2.62:red?2.71:tram?2.63:dmu?2.83:metroFleet?2.99:livery.h;
  const bottom=rail+(light?.36:mountain?.732:jr?1.02:red?.97:dmu?.92:.83),roof=bottom+h;
  const half=(len-.52)/2, gauge=line.gauge||1.435;
  const label=line.dest||STATIONS.at(-1),display=destination||(REGION==='JP'?label.ja||label.name:label.name);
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
  // All painted car sides use the same 1024 × 160 design grid.
  function sideDetails(x,panes){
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
    let skyline=new Path2D('M0 28L35 18L66 23L92 13L135 30L172 24L212 27L248 12L281 17L309 15L340 26L384 31L425 16L452 19L475 14L501 22L548 26L605 12L631 16L645 15L672 23L715 29L756 18L786 20L840 9L903 25L924 21L970 30L1001 17L1024 20V60H0Z');
    // The glass reflects the urban skyline along the Tokyo corridors. Keep a
    // single contour in car coordinates so it carries across the mullions.
    if(jr||red){
      const city=new Path2D();
      city.moveTo(0,60);
      for(let i=0;i<34;i++){
        const h=11+17*(options.random||rnd)(i+113),a=i*31;
        city.lineTo(a,h);city.lineTo(a+7,h);city.lineTo(a+7,h-3);
        city.lineTo(a+18,h-3);city.lineTo(a+18,h);city.lineTo(a+31,h);
      }
      city.lineTo(1024,60);city.closePath();
      skyline=city;
    }
    const wires=new Path2D('M0 14Q126 24 254 11T499 11T739 11T1024 11M0 19Q126 27 254 17T499 17T739 17T1024 17M193 0V58M480 0V60M798 0V60M173 5H216L193 14M460 5H504L480 14M776 5H819L798 14');
    function glass(a,b,w,h,r=5,coach=false){
      panes?.push([a,b,w,h,r,coach]);
      const gasket=shade(0,b,0,b+h,'#383934','#131e26','#060f15','#64717a');
      box(taroko?'#181a20':'#fffefab8',a-1,b,w+2,h+2,r+1);
      box(gasket,a,b,w,h,r);
      x.save();
      x.beginPath();x.roundRect(a+2,b+2,w-4,h-4,r-1);x.clip();
      box(shade(a,b,a+5,b+h,'#0f202c','#334b5c','#77929e','#2f4a59','#132632'),a,b,w,h);
      x.save();x.translate(0,b);x.scale(1,h/48);
      x.fillStyle='#0a293d85';x.fill(skyline);
      x.strokeStyle='#0c283c65';x.lineWidth=1.2;x.stroke(wires);x.restore();
      if(coach){
        // Far window, seat tops and contrasting cloth headrest covers.
        const y=b+h*.56,seat=chu?'#133638':push?'#392c30':puyuma?'#28304c':taroko?'#1c3753':'#15242e';
        box('#bacdd23a',a+6,b+10,w*.55,h*.52,3);
        box('#182b3d75',a+w*.64,b+5,3,h);
        box('#0b1c2b70',a,y+7,w,h*.45);
        const pitch=express?w:w/2;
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
      if(taroko)box('#0c182856',a,b,w,h,r);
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
  // Side elevations and working details drawn from photographs:
  // https://2427junction.com/taiwantratemu1000.html (no separate crew door)
  // https://2427junction.com/taiwantratemu2000ext.html
  // https://sllifetrip.com/wp-content/uploads/2022/01/DSC_6388.jpg
  // Use the same door stations for the raised sills and the painted panels.
  function vestibules(cab){
    if(taroko)return [cab?164:52,972];
    if(puyuma)return [cab?262:52,972];
    return [cab?133:53,cab?841:862];
  }
  function expressSide(x,cab,mirror,panes,signs){
    const {box,band,shade,seam,glass,door}=sideDetails(x,panes);
    const [first,last]=vestibules(cab),modern=key==='emu3000';
    const ink='#17222b',red='#d42941';
    function mark(d,c){x.fillStyle=c;x.fill(new Path2D(d));}
    function caption(a,b,text,size,width,c){
      x.save();x.translate(a,b);if(mirror)x.scale(-1,1);
      x.fillStyle=c;x.font='bold '+size+'px sans-serif';x.textAlign='center';x.textBaseline='middle';
      x.fillText(text,0,0,width);x.restore();
    }
    band(shade(0,0,0,160,'#9da7ac','#fdfcf9','#e4e7e7','#f7f7f5','#e2e5e5','#fcfcf5','#a5adb1'),0,160);
    for(const a of [17,244,401,547,798,908])
      box(shade(a,25,a+135,34,'#e7f5ff00','#99b0c521','#fff5df2b','#cae0ea00'),a,4,154,140);
    if(taroko){
      box(shade(0,38,0,93,'#141a21','#2d3136','#20272c'),cab?99:0,38,1024,55);
      band(colour,93,14);
      if(cab){
        mark('M5 89L17 72L22 84L34 71L39 89Z','#87b82b');
        mark('M16 89L26 78L29 86L33 80L38 89Z','#155a33');
        caption(66,81,'Taroko',14,49,'#126041');
      }
    }else if(puyuma){
      box(red,cab?108:0,111,1024,19);box(red,cab?109:0,135,1024,6);
      if(cab){
        mark('M103 108L120 142H99L96 108Z','#e5e7e7');
      }
    }else{
      box('#27323a',0,2,1024,3.8);box('#c82b3d',cab?44:0,6,1024,3);
    }
    if(cab){
      const [y,end,w]=taroko?[24,67,49]:puyuma?[25,66,34]:[15,57,11];
      x.save();x.beginPath();x.rect(0,0,w,160);x.clip();
      // Leave the leading edge open where it continues around the nose.
      box(ink,-6,y,w+6,end-y,4);
      box(shade(0,y,4,end,'#101b24','#304151','#14262e'),-7,y+2,w+5,end-y-4,3);
      if(taroko){
        box('#11181a',21,y,2,end-y);box('#0c1418',24,y,2,end-y);
        box('#9ba7ad',23,y+2,.9,end-y-4);
      }
      x.restore();
      if(!taroko){
        const a=puyuma?47:23;
        door(a,17,34,132,true);glass(a+6,31,22,42,3);
        for(const u of [a-4,a+38]){
          box('#5a6267',u,52,1.8,81);box('#ecede9',u,53,.7,79);
        }
      }
    }
    for(const a of [first,last]){
      const width=modern?58:puyuma&&cab&&a===first?56:47;
      const left=a-width/2,right=a+width/2;
      box('#35425474',left-1,16,width+2,2,1);
      box('#fdfdf7',left-1,15,width+2,1);
      x.beginPath();x.roundRect(left,22,width,127,2);
      x.strokeStyle='#282b2e';x.lineWidth=2;x.stroke();
      box('#080b1021',left+1,23,2,125);
      box('#fffef53a',right-2,23,1,124);
      glass(a-13,taroko?39:40,26,taroko?51:46,taroko?7:5);
      box('#40474b',left,148,width,2);
      const end=a===last?-1:1,k=a+end*(width/2-4);
      box('#151d22',k,71,2,7,1);
      box('#867d70',k,126,2,4,1);
      if(modern){
        const u=a+end*(width/2+12);
        box('#414a50',u-4,33,8,6,.6);
        for(const offset of [-2,1])box('#d5d9d7',u+offset,34,1.5,4);
        box('#646969',u-4,42,8,.8);box('#646969',u-4,44,5,.8);
      }
      if(cab&&a===first&&puyuma){
        box('#2b577d',right+4,22,11,11,1);
        caption(right+9.5,27,'♿︎',8,9,'#fff');
        box('#283942',right+1,54,2,12);
      }
      const ledX=modern?a+end*114:puyuma&&cab&&a===first?a+91:a+end*67;
      const ledW=modern?51:68;
      box('#111921',ledX-ledW/2,14,ledW,12,2);
      caption(ledX,20,display,8.8,ledW-7,taroko?'#ff5939':puyuma?'#ffb24b':'#ffb3a3');
      signs.push([ledX-ledW/2,14,ledW,12]);
    }
    // Separate the small equipment/accessible windows from the regular seat bays.
    if(puyuma&&cab){
      glass(114,43,30,38,5);glass(195,35,24,26,6);
      // A swept ribbon crossing the wide accessible vestibule and the
      // service door. Keep lettering upright on the opposite car side.
      x.save();
      const painted=new Path2D();
      painted.rect(35,30,292,81);
      for(const [u,v,w,h,r] of panes)if(u<327)painted.roundRect(u,v,w,h,r);
      x.clip(painted,'evenodd');
      if(mirror){x.translate(342,0);x.scale(-1,1);}
      mark('M26 63Q55 26 174 50Q75 40 40 69Z',red);
      mark('M86 90C134 48 173 43 219 56C258 68 182 83 151 78Q237 116 286 76C250 115 185 113 137 75C164 79 216 75 201 64Q160 45 86 90Z',red);
      mark('M161 74Q220 85 303 58Q261 97 308 109Q247 104 279 66Q232 82 161 74Z',red);
      x.restore();
    }
    if(modern)glass(965,43,28,26,6);
    const slots=modern?(cab?10:13):puyuma?(cab?10:13):(cab?12:14);
    const a=first+(modern?92:puyuma&&cab?111:53),stop=last-(modern?79:51);
    const pitch=(stop-a)/slots;
    for(let i=0;i<slots;i++){
      const u=a+pitch*i;
      glass(u,taroko?43:modern?47:46,pitch-(taroko?7:modern?12:14),taroko?45:modern?40:39,modern?7:taroko?6:9,true);
    }
    if(!taroko){
      const u=modern?last+60:cab?first+69:901;
      if(puyuma){
        box('#ebebe7',u-21,109,42,34,7);
      }
      const paint=modern?'#555d60':'#285286',v=modern?72:121;
      x.beginPath();x.arc(u,v,10.6,0,2*Math.PI);x.strokeStyle=paint;x.lineWidth=1.7;x.stroke();
      for(const s of [-1,1])box(paint,u+s*3-1,v-9,1.8,8);
      box(paint,u-10,v-2,20,1.7);box(paint,u-9,v+1,18,1.6);
      box(paint,u-1,v+2,2,6);box(paint,u-5,v+7,10,1.6);
      caption(u,v+16,modern?'EMU3000':'TEMU2000',4.9,32,paint);
    }
    if(modern){
      for(const u of [first+66,last+58]){
        seam(u-15,123,30,.8);seam(u-15,138,30,.8);
        for(const s of [-1,1])seam(u+s*15,123,.72,15);
        box('#9b2d29',u+19,129,4,4);
      }
    }
    band(shade(0,119,0,160,'#263e4900','#1d1c2410','#2c333961'),119,41);
    band('#2d353a',156,4);
  }
  // Intercity stock. On hauled trains there are no passenger windows or
  // vestibules on the power car. E200 has a cab at both ends of the locomotive.
  // A representative 35FPK10500 and 35PPT coach. Use the same bay
  // centres in metres as the passenger view, including the frosted pane.
  // https://blair-train.blogspot.com/2014/02/35fpk10500.html
  // https://blair-train.blogspot.com/2020/08/35ppt1000.html
  function hauledSide(x,cab,mirror,panes,trailing){
    const {box,band,shade,seam,glass,chrome,rail,door}=sideDetails(x,panes);
    const enamel=chu?'#d25a28':'#ee5c27',white='#f4e6cb',blue='#173e70';
    const length=(cab?powerLength-cabDepth*(chu?2:1):coachLength)-.52;
    const ratio=1024*(h-.216)/(160*length);
    function paint(d,c){
      x.fillStyle=c;x.fill(new Path2D(d));
    }
    function mark(a,b,r,c,number,reverse=mirror){
      x.save();x.translate(a,b);x.scale((reverse?-1:1)*ratio*r/10,r/10);
      x.strokeStyle=c;x.lineWidth=1.45;
      x.beginPath();x.arc(0,0,10,0,2*Math.PI);x.stroke();
      paint('M-2 -10H2L1 -6H5V-4H1V-2H10V0H-10V-2H-1V-4H-5V-6H-1Z M-9 2H9V4H2V6L4 9H-4L-2 6V4H-9Z',c);
      x.fillStyle=c;x.textAlign='center';x.font='bold 9px sans-serif';
      x.fillText(number,0,21,49);x.restore();
    }
    function hatch(a,b,w,h){
      box('#31262045',a,b,w,h,2);box('#fbf6ec49',a+1,b+1,w-2,h-2,1);
      for(const u of [a+3,a+w-4])for(const y of [b+3,b+h-4])box('#32261e',u,y,1.4,1.3);
    }
    if(chu){
      const shoulder=cab?47:91;
      band(shade(0,0,0,98,'#b4a999','#eadcc7','#f3e7d3','#dfd1bc'),0,160);
      band(shade(0,shoulder,0,159,'#d45823','#e4743c','#cc582c','#9a4522'),shoulder,160-shoulder);
      band(white,shoulder+4,cab?10:6);
      if(cab){
        for(let i=0;i<33;i++){
          const a=125+i*23,w=18+9*Math.cos(i*3.7);
          box(shade(a,0,a+w,5,'#fffaee00','#fff6da1b','#5431210e','#72472b00'),a,1,w,132);
        }
        for(const a of [139,512,885]){
          seam(a-6,1,1,132);seam(a+6,1,1.2,132);seam(a-6,133,13,1);
          for(const b of [8,128])for(const j of [-5,3])box('#433123',a+j,b,2,2);
        }
        seam(117,133,790,1);band('#71341980',151,4);
        for(const a of [129,882]){
          box('#773e20',a,139,13,3);box('#e6b888',a,139,13,1);
        }
      }else{
        for(const flip of [false,true]){
          x.save();if(flip){x.translate(1024,0);x.scale(-1,1);}
          paint('M0 0H57L85 84Q88 92 96 92H0Z',enamel);
          box('#f2dfac',55,9,12,8,1);box('#212521',57,10,2,5);
          box('#d5cdb0',11,7,38,7,1);box('#554b34',14,10,31,2);
          x.restore();
        }
      }
    }else{
      band(shade(0,0,0,160,'#9aa2a6','#e2e2df','#cbd0d1','#b4b7b7','#c4c6c3','#828482'),0,160);
      band(shade(0,30,0,94,'#e75924','#f77b3f','#ec5a22'),30,61);
      band('#f4e3d7',91,2);band('#b4162a',93,5);band('#b7132a',132,5);
      if(cab){
        // The ventilators are two small square intakes above the band.
        // The large dark radiator housings are on the roof.
        for(const a of [139,704]){
          hatch(a-3,10,52,46);box('#482d23',a+1,13,44,38);
          for(let i=0;i<9;i++){
            const y=15+i*3.9;
            box(shade(0,y,0,y+3.7,i<4?'#acaba3':'#db784b','#5b4640','#272429'),a+2,y,42,3.5);
          }
          if(!mirror||a<200)hatch(a-6,68,59,18);
        }
        if(mirror){
          for(const a of [754,886]){
            seam(a,62,1.6,74);seam(a,62,132,1.2);
            for(let j=0;j<6;j++)box('#554338',a+9+j*22,64,2,2);
            for(const v of [71,107,124])box('#432824',a-2,v,6,4,1);
          }
        }
        mark(450,114,12,blue,'');
        x.save();x.translate(450,149);if(mirror)x.scale(-1,1);
        x.font='bold 10px sans-serif';x.textAlign='center';x.fillStyle='#fff7e3';
        x.fillText(trailing?'E1036':'E1035',0,0,48);x.restore();
      }
    }
    band(shade(0,79,0,153,'#1d385000','#41556919','#14283204','#ab866016','#25221832'),79,76);
    for(const [a,w] of [[24,83],[216,65],[371,114],[589,76],[806,155]]){
      box(shade(a,0,a+w,7,'#fdf5db00','#fff9ec29','#ffefdf10','#20324212','#20324200'),a-16,4,w+20,148);
    }
    if(cab){
      if(chu)for(const end of [false,true]){
        x.save();if(end){x.translate(1024,0);x.scale(-1,1);}
        glass(0,6,60,41,2);box('#b5b6af',24,7,2,38);box('#28262a',0,46,63,2);
        door(68,4,48,141,true);glass(78,16,28,30,8);
        if(end)for(const pane of panes.slice(-2))pane[0]=1024-pane[0]-pane[2];
        for(const a of [63,118])rail(a,11,108);
        box('#fde78e',99,55,7,11,1);
        mark(27,87,12,white,'E229',mirror!==end);x.restore();
      }else{
        door(9,11,40,121,true);glass(14,15,30,45,8);
        for(const a of [3,53])rail(a,29,105);
        box('#eaad43',59,21,7,6);box('#333331',60,23,5,1);
      }
    }else{
      const first=34,last=990;
      for(const a of [first,last]){
        door(a-25,16,50,133,false);
        glass(a-14,chu?34:36,28,51,chu?5:9);
        box('#ebe3cd',a-16,19,32,8,1);box('#574d40',a-11,22,22,2);
        if(chu)rail(a+(a===first?-29:26),45,81);
        else{
          const k=a+(a===first?28:-35);
          box('#edeadd',k,21,8,12,1);box('#2e383a',k+2,24,4,6,1);
          box('#909593',k,108,8,16,1);box('#2a454d',k+2,110,4,7,1);
        }
      }
      const centres=chu?[-7.56,-6.35,-4.6,-2.3,0,2.3,4.6,6.35,7.47]:
        [-8,-5.9,-4.24,-2.04,.16,2.36,4.56,6.23,7.36];
      const y=chu?32:34,q=chu?53:52;
      for(const [i,metres] of centres.entries()){
        const small=i<2||i>6,toplight=i===1||i===(chu?7:8);
        const p=(small?.744:chu?1.84:1.805)*1024/length;
        const a=512+metres*1024/length-p*.5;
        glass(a,y,p,q,small?8:9,i!==0);
        if(!i)box('#c3d0d6ed',a+2,y+2,p-4,q-4,7);
        if(toplight){
          box('#131b21',a+1,y+13,p-2,3.5);box('#c0c2c1',a+1,y+14,p-2,1.6);
        }
        if(chu)box('#e9e6da',a,85,p,1.8);
      }
      mark(512,116,11,chu?white:blue,chu?'35FPK10500':'35PPT');
      for(const a of [78,931])for(let j=0;j<4;j++)box('#ede6ce9e',a,135+j*3,7+(j%3)*4,1);
      const u=chu?(mirror?754:270):(mirror?282:742);
      x.save();x.translate(u,0);if(mirror)x.scale(-1,1);
      box('#938579',-21,6,42,22,5);led(x,-19,7,38,19);x.restore();
    }
    band(shade(0,0,0,24,'#212b396c','#656d7928','#fffefe38','#ffffff00'),0,24);
    band(shade(0,88,0,155,'#fffef200','#fffef21b','#51433c0a','#24242e52'),88,67);
    band(chrome,0,3);band('#25272b',155,5);
  }
  const commuterDoor=cab=>cab?146:132;
  const commuterSign=cab=>commuterDoor(cab)+141;
  function commuterSide(x,cab,mirror,panes){
    const {box,band,shade,seam,glass,chrome,rail,door}=sideDetails(x,panes);
    const ribbed=key==='emu500',green=key==='emu900';
    const steel=smile?shade(0,0,0,154,'#737e84','#a4acb0','#989fa3','#a6adb0','#97999a','#9ca1a4','#727882'):
      shade(0,0,0,154,'#829198','#d3dcdf','#b3bfc1','#cbd1d0','#969896','#afb4b5','#797e82');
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
    if(smile){
      band('#f3c33f',5,6);
      // The stainless panels have a faint horizontal grain below the
      // windows. Keep the strips straight across the reflected highlights.
      band(shade(0,87,0,96,'#22334100','#cad5de18','#f5faf298'),87,9);
      for(let j=110;j<151;j+=2)band(j%6?'#fff8e808':'#171a230a',j,.55);
      band(shade(0,142,0,155,'#61646400','#2938472a','#c0c8c967'),142,13);
      band('#64727e',148,7);
    }
    for(let j=0;j<16;j++){
      const a=j*64,w=40+20*Math.sin(j*1.84);
      box(shade(a,12,a+w,14,'#ffffff00','#fbf7e523','#27343d10','#27343d00'),a-5,5,w+12,148);
    }
    if(cab){
      if(green){
        box('#27313e',5,23,21,57,3);
        glass(7,26,16,51,5);
      }
      // The EMU800's cab window is already on the contoured nose.
      const a=green?34:10;
      box(steel,a,17,40,135,2);stripe(a,40);
      door(a,17,40,135,true);glass(a+6,26,28,smile?47:53,5);
      rail(a-5,85,54);
      if(smile){
        // The inset step, door eave and lock belong only to the crew door.
        box('#364348',a+8,135,24,7);
        box('#b8b9b2',a+9,136,22,1.6);
        box('#b0b6bb',a+9,141,22,1);
        box('#47555d',a+31,108,3,3,1);
        box('#dde0d8',a+31.4,108.2,2,.85);
        box('#424a4f',a,17,40,1.8);
        box('#d5d9d9',a,16,40,1.2);
      }
    }
    function windows(a,b,pair){
      const count=pair?2:1,span=(b-a)/count;
      for(let i=0;i<count;i++){
        const w=Math.min(span-8,105),u=a+span*i+(span-w)/2;
        const top=green?34:36;
        box(shade(0,top,0,90,'#f5fcff','#4b5050','#c2c9c7','#313b43'),u-2,top-2,w+4,56,smile?13:8);
        glass(u,top,w,52,smile?12:7);
        if(!green&&i===0){
          const bar=top+(smile?22:15);
          box('#243238',u+2,bar,w-4,3);box('#bccacd',u+2,bar,w-4,smile?1.8:1.2);
        }
        // Grab rails and a strip of the bench visible through tinted glass.
        box('#15213272',u+4,top+41,w-8,7,2);
        box('#d5e2dc75',u+w*.61,top+4,1.4,43);
        box('#fff5c974',u+7,top+5,w*.66,1.1);
        for(let k=u+14;k<u+w-6;k+=21){
          box('#0a1e2c90',k,top+4,1.4,smile?11:6);
          x.beginPath();x.arc(k+.7,top+(smile?18.5:13),3,0,2*Math.PI);
          x.strokeStyle='#f1eed666';x.lineWidth=1.2;x.stroke();
        }
      }
    }
    const first=commuterDoor(cab),last=892;
    if(!cab)windows(7,first-48,false);
    windows(last+48,1017,false);
    for(const a of [first,(first+last)/2,last]){
      // Recessed door pocket, two sliding leaves, rubber meeting stiles,
      // rain guard and a highlighted stainless step.
      box('#222e34',a-38,20,76,132,3);
      for(const u of [a-35,a+1]){
        const leaf=smile?shade(0,21,0,150,'#727b82','#afb7bb','#979a9a','#cbcac2','#87857e','#b3b1ad','#908f89','#565c62'):steel;
        box(leaf,u,21,34,129,2);
        stripe(u,34);
        box(shade(u,0,u+34,0,'#020c183a','#edffff0c','#121e2834'),u,21,34,129);
        glass(u+6,35,22,51,6);
        if(smile){
          const grip=u+(u<a?30:2);
          box('#4a4f51',grip,126,2,6,1);
          box('#dedbcf',grip+.85,126.7,.7,4.8);
          box('#11171d80',u,21,34,2);
        }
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
        if(!(smile&&cab&&a===first)){
          box('#30587e',a-47,53,6,8,1);box('#d4e2eb',a-45,55,2,3);
        }
      }
      if(smile&&cab&&a===first){
        // Bicycle-space placard on the end cars. Draw upright on both sides.
        x.save();x.translate(a-50,63);if(mirror)x.scale(-1,1);
        box('#174582',-7,-8,14,15,1.4);
        x.strokeStyle='#dde5ef';x.lineWidth=.75;
        for(const j of [-3,3]){
          x.beginPath();x.arc(j,2,2,0,Math.PI*2);x.stroke();
        }
        x.stroke(new Path2D('M-3 2L-1 -1H2L0 2ZM3 2L1 -3H3M0 2L-2 -3H-3'));
        x.restore();
      }
      if(a!==last)windows(a+66,a+(last-first)/2-66,true);
    }
    // Keep destination text readable on the opposite flank of each cab.
    const sign=commuterSign(cab);
    x.save();x.translate(sign,15);if(mirror)x.scale(-1,1);
    box('#c6c9c6',-43,-1,86,17,2);
    led(x,-42,0,84,14);x.restore();
    band(shade(0,0,0,16,'#1a212b7c','#4b55591d','#f1f7f100'),0,16);
    band(shade(0,111,0,155,'#50433400','#6c594520','#1a1d294e'),111,44);
    band(chrome,0,4);band('#1a252b',155,5);
  }
  // The texture grid starts at the driving end. Keep all lettering upright on
  // the mirrored side and paint the waist stripes behind the door leaves.
  function regionalSide(x,cab,twoDeck,mirror,index,panes){
    const {box,band,shade,seam,glass,chrome,rail,door}=sideDetails(x,panes);
    const j201=key==='k201',j205=key==='k205',j209=key==='k209';
    const limited=key==='kk2100',retro=key==='e10',heritage=key==='e300';
    const cream=heritage?'#e7ca91':red?'#f9f1dc':'#ede6ce';
    const gold='#dcb963',lining=retro?gold:'#f1d58a';
    const brushed=shade(0,0,0,159,'#838888','#d7dedd','#b0b6b6','#c5cacb','#a8adae','#b9baba','#767b80');
    const rib=y=>band(shade(0,y,0,y+3,'#ffffff86','#44494c90','#22262b8c'),y,3);
    function facing(a,b,fn){
      x.save();x.translate(a,b);if(mirror)x.scale(-1,1);fn();x.restore();
    }
    function label(a,b,text,color,size,width){
      facing(a,b,()=>{
        x.textAlign='center';x.textBaseline='middle';x.fillStyle=color;
        x.font='bold '+size+'px '+(retro?'serif':'sans-serif');x.fillText(text,0,0,width);
      });
    }
    if(mountain){
      if(wood){
        band('#603619',0,160);
        for(let i=0;i<1024;i+=9){
          box(i%7?'#b27746':'#c6864b',i,3,8.4,153);
          box('#ecc28688',i+1,4,1.1,150);
          box('#70432752',i+3,7+i%34,1,75+i%43);
        }
        for(const y of [7,23,99,148]){band('#643f27',y,5);band('#e5b96e',y,1);}
      }else{
        band('#af2825',0,160);band('#f5ead5',13,84);band('#403f39',17,76);
      }
    }else if(dmu){
      band(brushed,0,160);
      for(let y=99;y<155;y+=4)rib(y);
      band('#ec802f',89,10);band('#484844',1,20);band('#e6a030',21,5);
    }else if(tram){
      band(cream,0,160);
      if(key==='e1000'){
        band(colour,99,10);band(colour,116,30);
      }else{
        band(colour,0,heritage?32:retro?20:18);
        const sill=heritage?103:retro?100:101;
        band(colour,sill,160-sill);
        if(!heritage)band(lining,retro?96:106,retro?4:2);
        if(retro)for(const y of [3,17,106,149])band(gold,y,1.8);
      }
    }else if(red){
      band(colour,0,160);
      if(!options.yellow){
        if(key==='kk1000'&&cab){
          // Set 1501 has a sloped end to the cream band behind the crew door.
          x.fillStyle=cream;x.fill(new Path2D('M98 27H1024V96H82Z'));
          box('#194b85',103,34,12,20,1);
          box('#cde8ed',106,38,6,2);box('#cde8ed',106,45,6,2);
        }else band(cream,classic?95:28,classic?9:68);
      }
      band(shade(0,0,0,160,'#fff2de31','#eeb38405','#50122100','#21091935'),0,160);
      band('#fbebd659',5,1.6);
      if(!classic)seam(0,147,1024,1);
    }else{
      band(j201?colour:brushed,0,160);
      if(j205)for(const y of [6,11,16,21,98,103,108,113,139,144,149])rib(y);
      if(!loop&&!j201){
        if(!j205)band(colour,4,j209?12:14);
        band(colour,j205?121:106,j205?17:j209?19:23);
      }
    }
    // Reflected light rolls along the steel instead of repeating per window.
    for(let i=0;i<19;i++){
      const a=i*54+6*Math.sin(i*17);
      box(shade(a,0,a+48,3,'#faf5db00','#faf5db0a','#3c383706','#faf5db00'),a,0,49,156);
    }
    if(twoDeck){
      // Central Line double-deck Green cars have vestibules at the bogies.
      band(brushed,0,160);
      band(colour,68,20);band('#fbfbf3',89,3);
      for(const y of [7,96]){
        box('#1a262d',202,y,620,55,6);
        for(let j=0;j<9;j++)glass(205+j*68.5,y+2,66,50,5,true);
      }
      for(const a of [0,824]){
        const left=a===0;
        box(colour,a,4,200,11);box(colour,a,104,200,19);
        const u=a+(left?96:28);
        door(u,20,76,132);glass(u+8,37,25,52);glass(u+43,37,25,52);
        seam(u+37,22,1.7,126);glass(a+(left?13:122),35,63,54,6,true);
        const clover=a+(left?186:14);
        box('#177d44',clover-8,32,16,16,3);
        for(const s of [-1,1])for(const t of [-1,1])box('#fff',clover+s*3-2.5,37+t*3,5,5,2.5);
      }
    }else{
      const leaves=classic||heritage||key==='e1000'||dmu||mountain?1:2;
      const size=mountain?61:tram?105:dmu?53:classic?56:red?78:70;
      const first=mountain?47:dmu?113:tram?215:classic?(cab?119:90):red?(cab?170:114):cab?148:102;
      const last=mountain?977:dmu?911:heritage?739:tram?853:classic?929:red?916:923;
      const pitch=(last-first)/(doors-1);
      function crew(a,flip){
        const cw=tram?52:dmu?36:40;
        door(a,tram?21:18,cw,135,true);
        glass(a+5,heritage?36:30,cw-10,heritage?53:58,3);
        if(tram||dmu)rail(a+(flip?-6:cw+3),83,53);
        if(red&&!classic)glass(a+cw+9,34,18,51,3);
        if(tram)glass(a+cw+12,heritage?36:29,58,62,4);
      }
      if(cab||dmu)crew(tram?18:15,false);
      if(dmu)crew(973,true);
      function bays(start,end,n){
        const step=(end-start)/n;
        for(let i=0;i<n;i++){
          const wideMiddle=tram&&n===4&&(retro||key==='e500');
          const u=wideMiddle?start+[0,.64,2,3.36][i]*step:start+i*step,b=heritage?37:mountain?22:red?33:tram?26:dmu?30:32;
          const width=step*(wideMiddle?(i===0||i===3 ? .64 : 1.36):1)-(heritage||j201?7:limited?4:mountain?6:3);
          const height=heritage?57:mountain?67:tram?63:dmu?55:red?57:61;
          glass(u,b,width,height,mountain?7:tram?3:5,limited||dmu||mountain);
          if((old&&(!heritage||i>0))||classic||j201||mountain||key==='e1000'){
            const y=b+height*.37;
            box('#243037',u+1,y,width-2,3);
            box('#a6b1af',u+2,y,width-4,1.1);
          }
          if(heritage||retro||wood){
            box(wood?'#754426':retro?'#c6a465':'#936842',u-2,b-2,2,height+5);
            box(retro?gold:'#b79569',u-2,b+height+1,width+4,2);
          }
        }
      }
      if(!cab&&!mountain&&!dmu)bays(10,first-size/2-8,1);
      if(!mountain&&!dmu)bays(last+size/2+11,1019,heritage?3:tram?2:1);
      for(let j=0;j<doors;j++){
        const pos=first+pitch*j,a=pos-size/2;
        if(loop){
          box(colour,a-3,0,size+6,155);
          box(shade(0,0,0,153,'#ffffff38','#ffffff00','#23362642'),a-3,0,size+6,155);
        }
        if(mountain)box(wood?'#77482a':'#bd352d',a-7,3,size+14,151);
        if(tram&&key==='e1000'){
          box('#e4bb60',a-3,19,size+6,136);
          box(cream,a,19,size,136);
          box(colour,a,99,size,10);box(colour,a,116,size,30);
        }
        if(j205||dmu)box(brushed,a,20,size,131);
        if(j205)box(colour,a,121,size,17);
        door(a,tram?22:19,size,134);
        for(let k=0;k<leaves;k++){
          const u=a+k*size/leaves;
          if(k)seam(u-1,21,1.7,128);
          const pad=classic||dmu?10:tram?8:6;
          glass(u+pad,heritage?37:32,size/leaves-2*pad,tram?57:54,dmu?7:4);
          if(!red&&!tram&&!mountain)box('#d4d4d1',u+pad+1,81,size/leaves-2*pad-2,3);
        }
        if(mountain){rail(a-6,64,75);rail(a+size+3,64,75);}
        box('#353c41',a-2,152,size+4,4);box('#dfd9c8',a,152,size,1.5);
        if(j===doors-1)break;
        const panes=mountain?9:dmu?8:tram?heritage?5:key==='e1000'?3:4:limited?5:j201?3:classic?2:red?1:2;
        const gap=dmu?40:mountain?13:tram?16:limited?22:red?38:26;
        const start=pos+size/2+gap,end=pos+pitch-size/2-gap;
        if(retro||limited)box('#252d31',start-3,retro?23:31,end-start+3,retro?69:61,3);
        bays(start,end,panes);
        if(key==='kk1000'&&!options.yellow){
          const center=(start+end)/2;
          box('#24303c',center-1.6,34,3.2,55);box('#9ea7a9',center-.4,35,1.2,54);
        }
      }
      if(retro){
        label(512,125,'FUJISAWA    –    KAMAKURA',gold,13,235);
        for(const a of [22,281,772,918])for(const s of [1,-1]){
          const u=a+(s===1?0:75);
          x.save();x.translate(u,110);x.scale(s,1);x.strokeStyle=gold;x.lineWidth=1.4;
          x.stroke(new Path2D('M1 27V0H32M3 18Q20 3 9 4Q5 4 7 8M7 26Q6 16 20 22T15 15M4 4L17 12L25 4'));
          x.restore();
        }
      }else if(!mountain&&!heritage&&!dmu){
        const pos=red?588:tram?697:512;
        facing(pos,11,()=>led(x,-35,-6,70,13));
      }
      if(!retro&&tram)label(93,122,String((heritage?305:key==='e500'?501:1001)+(/鎌倉|Kamakura/i.test(display)!==!!(index%2)?50:0)),'#fbebc1',11,39);
    }
    band(shade(0,0,0,20,'#121a248c','#111c2300'),0,20);
    band(shade(0,118,0,155,'#24170400','#21170a3e'),118,37);
    band(chrome,0,3);band('#283135',156,4);
  }
  function flank(cab,twoDeck,bags,mirror,n,index,trailingPower){
    const sharp=cab||twoDeck,panes=[],signs=[];
    const map=tex(sharp?1536:1024,sharp?240:160,(x,W,H)=>{
      if(mirror){x.translate(W,0);x.scale(-1,1);}
      x.scale(W/1024,H/160);
      if(express)return expressSide(x,cab,mirror,panes,signs);
      if(hauled)return hauledSide(x,cab,mirror,panes,trailingPower);
      if(japanese||mountain||dmu)return regionalSide(x,cab,twoDeck,mirror,index,panes);
      if(metroFleet&&paintMetroSide({x,key,display,cab,mirror,bags,colour,body,rect,led,doors:n,metro:line.metro,n:index,count,panes}))return;
      commuterSide(x,cab,mirror,panes);
    });
    const mat=new T.MeshStandardMaterial({map,roughness:.49,metalness:.15});
    mat.userData.panes=panes;
    if(express)mat.userData.express={series:key,signs};
    if(panes.length){
      // A lower roughness on glass lets the sunlight move across the panes.
      mat.roughness=1;
      mat.roughnessMap=tex(512,80,(x,w,h)=>{
        x.fillStyle=red?'#5e5e5e':'#828282';x.fillRect(0,0,w,h);
        if(mirror){x.translate(w,0);x.scale(-1,1);}
        x.scale(w/1024,h/160);
        for(const [a,b,u,v,r] of panes)rect(x,'#383838',a+2,b+2,u-4,v-4,r);
      });
    }
    // Power cabs stay dark. No illuminated passenger windows on a baggage car.
    if(gallery&&cab&&hauled){
      // Power cars in the display case have only the crew compartment.
      options.windows?.add(mat,panes,mirror);
    }else if(!bags&&!(cab&&hauled)){
      const crewWidth=tram?151:76;
      const glazing=panes.filter(([a])=>(!cab||mountain||light||a>crewWidth)&&(!dmu||a<964));
      options.windows?.add(mat,glazing,mirror,1024,160,smile?commuterSign(cab):0);
    }
    return coating?coating.cityFinish(mat):mat;
  }
  // One half of the face. Use the same coordinates for the glass,
  // its reflection mask, the rubber lip and the wiper pivots.
  const hauledPane=chu?[[46,45],[171,45],[177,48],[178,53],[178,84],[175,90],[169,91],
    [42,91],[36,88],[35,82],[39,51],[41,47]]:
    [[69,87],[180,87],[185,90],[186,97],[186,145],[183,151],[179,153],
    [68,153],[62,150],[61,144],[62,97],[64,91]];
  const panePath=hauled?'M'+hauledPane.map(p=>p.join(' ')).join('L')+'Z':'';
  const windscreen=puyuma?'M55 58Q192 34 329 58Q335 60 332 71L326 101L281 119H103L58 101L52 71Q49 60 55 58Z':
    taroko?'M63 57Q192 50 321 57L322 144H62Z':'M88 74Q192 50 296 74L262 171Q192 182 122 171Z';
  function nose(tail,coupled=false){
    const lamps=[],signs=[],wipers=[];
    const scale=coupled?1:2;
    const map=tex(384*scale,384*scale,x=>{
      x.scale(scale,scale);
      const W=384,H=384;
      const emit=(a,b,r,red=tail)=>lamps.push([a,b,r,red]);
      // Record coordinates while painting. This includes any mirrored
      // panes and keeps the distant artwork and the raised parts aligned.
      function link(a,b,c,d,blade=false){
        if(express){
          // The second TEMU2000 arm is translated, not mirrored.
          const m=x.getTransform();
          wipers.push([(m.a*a+m.e)/scale,b,(m.a*c+m.e)/scale,d,blade]);
          return;
        }
        const mirror=x.getTransform().a<0;
        wipers.push([mirror?W-a:a,b,mirror?W-c:c,d,blade]);
      }
      const image={x,W,H,key,display,tail,coupled,colour,paint,body,rect,pane,led,emit,metro:line.metro,yellow:!!options.yellow,service:options.service,signs,link};
      if(dmu)diesel(x,tail,emit,link,coupled);
      else if(hauled||express)intercityCab(x,tail,lamps,link,coupled);
      else if(mountain){
        // 林鐵客車尾端的貫通門，不另外加一組駕駛室與行先牌。
        rect(x,wood?'#ab6d39':body,0,0,W,H);rect(x,paint,0,191,W,193);rect(x,paint,0,0,W,23);
        if(wood){
          for(let i=0;i<384;i+=15){
            rect(x,'#75452b',i,0,1.7,384);rect(x,'#d9a672',i+2,0,1.3,384);
          }
          for(const y of [12,184,350])rect(x,'#68452d',0,y,384,9);
        }
        rect(x,graphite,126,35,132,349,8);rect(x,paint,136,43,112,327,4);
        for(const u of [14,143,272])pane(x,u,54,98,121);
        rect(x,alloy,149,208,9,34);
      }else if(!paintTaiwanCab(image)&&!paintJapanCab(image)){
        throw new Error('No cab artwork for '+key);
      }
      if(key==='emu500')lamps.push(...(tail?[[58,245,14],[326,245,14]]:[[173,20,14],[211,20,14]]));
      if(key==='emu900'&&!tail)lamps.push([99,49,14],[285,49,14]);
      if(!express){
        const shade=x.createLinearGradient(0,0,W,0);
        for(const [i,c] of [[0,'#0004'],[.055,'#fcfbda23'],[.14,'#fff0'],[.86,'#fff0'],[.96,'#fff3'],[1,'#0005']])shade.addColorStop(i,c);
        rect(x,shade,0,0,W,H);
      }
    });
    if(coupled){
      // Unoccupied inner cabs sit behind the other unit. Keep the paint
      // and rubber seals, without a second light map or headlamp flares.
      const mat=new T.MeshStandardMaterial({map,color:gallery?0xffffff:0xaaaeb2,roughness:.57,metalness:.12});
      mat.userData.wipers=wipers;
      return mat;
    }
    // Keep illuminated glass visible in the dark without lighting the whole bodyshell.
    const glow=tex(384,384,x=>{
      // Use the recorded lens centres. Pale paint should stay dark at night.
      if(lamps.length||key==='emu900'){
        rect(x,'#000',0,0,384,384);
        x.globalAlpha=regional?.201:.11;x.drawImage(map.image,0,0,384,384);x.globalAlpha=1;
        for(const [a,b,w,h] of signs){
          x.drawImage(map.image,a*scale,b*scale,w*scale,h*scale,a,b,w,h);
        }
        if(puyuma)x.drawImage(map.image,154*scale,11*scale,76*scale,30*scale,154,11,76,30);
        if(key==='emu900'){
          x.drawImage(map.image,254,56,260,78,127,28,130,39);
          x.drawImage(map.image,226,544,316,46,113,272,158,23);
        }
        for(const [a,b,r,red=tail] of lamps){
          if(city){
            // Use the original aperture and lens bezel, with a tight bloom
            // under the cover glass. Do not turn the whole fascia emissive.
            const led=loop||key==='e233'||key==='e233chuo';
            const glow=x.createRadialGradient(a,b,0,a,b,3.7*r);
            glow.addColorStop(0,red?'#ff4025':led?'#faffff':'#fff7e5');
            glow.addColorStop(.20,red?'#ff2014':led?'#effbff':'#ffeccb');
            glow.addColorStop(.31,red?'#bc1a0b':led?'#819baa':'#a07d58');
            glow.addColorStop(.52,red?'#74150980':led?'#7b96b27a':'#9876477a');
            glow.addColorStop(1,'#0000');
            x.globalCompositeOperation='lighter';
            rect(x,glow,a-4*r,b-4*r,r*8,r*8);
            x.globalCompositeOperation='source-over';
            continue;
          }
          const light=x.createRadialGradient(a,b,r*.44,a,b,r*1.76);
          light.addColorStop(0,red?'#ff3b31':'#fffbdc');
          light.addColorStop(.23,red?'#ff1610':'#ffe9ae');
          light.addColorStop(.36,red?'#c1110d82':'#fabe697f');
          light.addColorStop(1,'#0000');
          rect(x,light,a-3*r,b-3*r,r*6,r*6);
        }
        return;
      }
      x.drawImage(map.image,0,0,384,384);
      const pixels=x.getImageData(0,0,384,384),rgba=pixels.data;
      for(let i=0;i<rgba.length;i+=4){
        const r=rgba[i],g=rgba[i+1],b=rgba[i+2];
        const lit=tail?r>235&&g<105&&b<105:r>246&&g>229&&b<231;
        if(!lit){rgba[i]=r*.2;rgba[i+1]=g*.2;rgba[i+2]=b*.2;}
      }
      x.putImageData(pixels,0,0);
    });
    const mat=new T.MeshStandardMaterial({map,emissive:0xffffff,emissiveMap:glow,roughness:.42,metalness:.12});
    if(express||hauled&&!(chu&&tail)){
      // The sun glides across the glazing without turning the white paint
      // into a mirror. Both ends share one small linear roughness map.
      mat.roughness=1;
      mat.roughnessMap=prop('cab-glass',()=>{
        const mask=tex(192,192,c=>{
          c.scale(.5,.5);c.fillStyle='#818181';c.fillRect(0,0,384,384);
          c.fillStyle='#494949';
          if(hauled){
            c.fill(new Path2D(panePath));c.translate(384,0);c.scale(-1,1);c.fill(new Path2D(panePath));
          }else c.fill(new Path2D(windscreen));
        });
        mask.encoding=T.LinearEncoding;
        return mask;
      });
    }
    mat.userData.lenses=lamps.map(([a,b,r,red=tail])=>[a,b,r,red]);
    mat.userData.wipers=wipers;
    return coating?coating.cityFinish(mat):mat;
  }
  // Intercity cab ends are drawn in 384 design units, independently of the
  // texture resolution. Lens positions are also used to build the night map.
  function intercityCab(x,tail,lamps,link,coupled){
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
      const on=!coupled&&kind===(tail?'rear':'head'),red=kind==='rear';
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
      for(const [i,segment] of d.split('M').slice(1).entries()){
        link(...segment.split(/[ L]/).map(Number),i%2===1);
      }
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
      if(!express)line(window,'#fffbeaaa',10);
      line(window,'#131b24',express?5:8);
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
      line(window,express?'#2a3745':'#708393',1.25);
    }
    function panel(d){
      x.save();x.translate(0,1.4);line(d,'#fffeeab0',1.5);x.restore();
      line(d,express?'#1e2025e3':'#322d2aaf',express?1.81:1.65);
    }
    function finish(){
      // Low-contrast dirt streaks and flecks share a seed at the two ends.
      let seed=173;
      const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      for(let i=0;i<(hauled?450:170);i++){
        const a=rnd()*384,b=rnd()*(hauled?380:162)+(hauled?0:217);
        box(i%3?'#3723130c':'#fffbeb11',a,b,rnd()*1.23,rnd()*(i%5?2:20));
      }
      if(hauled){
        for(let i=0;i<1250;i++){
          const a=rnd()*384,b=272+rnd()*112;
          box(i%4?'#53311920':'#f4e1bd1f',a,b,rnd()*1.8,.3+rnd()*2.4);
        }
        for(let i=0;i<65;i++){
          const a=7+rnd()*370,b=rnd()*52;
          box(vertical(b,b+78,'#5435120c','#59372300'),a,b,rnd()*4+.3,78);
        }
      }
      // Accumulated dust on the lower fairing and indirect light from the track.
      box(vertical(250,384,'#34271900','#452b1412','#49311f32','#0e192669'),0,250,384,134);
      const glint=x.createLinearGradient(0,0,384,0);
      for(const [v,c] of [[0,express?'#1b273400':'#1b273433'],[.12,'#94b7d420'],[.27,'#8699a100'],[.63,'#eefcff05'],[.86,'#ffecd628'],[1,express?'#3e515b00':'#3e515b12']])glint.addColorStop(v,c);
      box(glint,0,0,384,384);
    }
    // Project the side's 160-unit stripe boundaries to the 384-unit cab.
    const joinY=y=>(.232+(h-.216)*y/160)*384/(h+.44);
    x.lineCap='round';x.lineJoin='round';
    if(chu){
      box(vertical(0,125,'#adaea3','#f5e6cb','#f2e4c8','#e5d6bb'),0,0,384,384);
      if(tail){
        // The final vehicle is a coach with a gangway and marker lamps.
        box(vertical(0,384,'#9e4025','#e46e35','#d05c29','#a14524'),0,0,384,384);
        box('#5d2b1d',102,39,180,333,11);box(ink,107,41,170,329,8);
        box('#646b6c',123,55,138,296,6);box('#b95229',131,60,122,276,4);
        x.save();x.beginPath();x.ellipse(192,141,34,53,0,0,2*Math.PI);x.clip();
        pane(x,158,88,68,106,34);x.restore();box(ivory,132,215,120,7);
        box(alloy,233,217,7,23,3);box(steel,109,333,166,19);
        both(()=>{
          lens(48,259,12,'rear');
          box('#763327',25,141,5,179,2);box(alloy,23,140,4,179,2);
          box('#ecb31c',44,31,17,29,2);
          line('M53 35L47 46H53L50 55L58 43H52Z','#922818');
          for(let i=0;i<6;i++)box('#934029',83,52+50*i,16,5);
        });
        finish();return;
      }
      const top=joinY(47),tip=joinY(56);
      box(vertical(top,308,'#de672e','#e6743b','#d16030','#b04823'),0,top,384,384-top);
      line(`M-1 ${tip}H20C69 ${tip} 156 191 192 226C228 191 315 ${tip} 364 ${tip}H385`, '#f4e6cb',19);
      // The diagonal warning stripes meet behind the coupling.
      box('#33221b77',0,235,384,2);box('#ffbd8a',0,234,384,1.1);
      box('#282729',0,276,384,108);
      both(()=>{
        x.save();x.beginPath();x.rect(10,276,182,108);x.clip();
        for(let i=-2;i<4;i++){
          x.save();x.translate(i*57,0);
          line('M0 276H28L115 384H87Z',vertical(276,384,'#96721c','#e6b634','#ae8729','#816422'));x.restore();
        }
        x.restore();
      });
      box('#562d1d',149,276,86,51,2);
      box(vertical(0,46,'#9e7d57','#c1a68d','#4a3b2f','#201e1b'),160,2,64,40,5);
      both(()=>{
        lens(177,22,11.7);
        disc(105,26,10,'#604c3b90');lens(105,25,7.1,'rear');
        glass(panePath,45,91);
        wiper('M85 34L119 60M109 55L141 70M148 33L163 65M156 50L169 83');
        // The trapezoidal sliding window crosses the wrap onto the slab.
        line('M0 37H1L7.1 114H0Z','#15212c');
        line('M0 39L.7 39L6 112H0Z',vertical(42,112,'#132939','#568096','#142834'));
        box('#6a321f66',89,119,56,24,4);box('#342b24',89,117,56,22,4);
        line('M92 119H141','#d6c788',1.1);
        line('M51 104H75M55 102Q62 112 72 102','#645341',2.2);
        line('M51 103H75M55 101Q62 111 72 101','#fff5df',1);
        for(const a of [58,136]){
          box('#863722',a-4,230,8,11,1);disc(a,233,2,'#e59a66');
          for(const b of [243,266])disc(a,b,1.6,'#74391f');
        }
        line('M29 274V248H138V257','#753a25',4);
        line('M29 273V247H138V256','#edb488',1.5);
        disc(66,261,6,'#914626');disc(66,261,4,'#281b1b');
        for(let j=0;j<3;j++)box('#d8996a',94,263+j*2,9-j,1);
      });
      for(const a of [117,267])label('E229',ivory,a,134,51,17);
      finish();return;
    }
    box(push?vertical(0,384,'#737877','#c8c9c4','#d6d8d6','#c9cbc8','#7a7e7b'):
      vertical(0,384,'#c6d2da','#f7f7f0','#faf8f1','#edece5','#c4c9c9'),0,0,384,384);
    if(push){
      const high=joinY(30),stripe=joinY(95.5),low=joinY(134.5);
      box(vertical(0,69,'#64482e89','#76604333','#68544a00'),0,0,384,69);
      // Two side pinstripes run together below the break in the nose.
      // The low stripe is horizontal on the side, not cut off at the seam.
      line(`M0 ${high}H4L12 90L23 163C30 222 63 229 103 229H281C321 229 354 222 361 163L372 90L380 ${high}H384V${stripe-6}H375L366 ${low-6}L192 309L18 ${low-6}L9 ${stripe-6}H0Z`,
        vertical(65,314,'#ea6526','#f57538','#ef5b22','#cd4820'));
      line(`M0 ${low}H18L192 315L366 ${low}H384`,'#b4182d',8);
      // Compensate for the very different texel scales along the flank.
      both(()=>{
        line(`M0 ${stripe-4}H9L18.5 ${low-3}H17.1L8.2 ${stripe+4}H0Z`,'#b4182d');
        line('M19 201C17 202 17 219 19 220C21 220 21 201 19 201Z','#a34524');
        box('#ed7434',18,203,2,15,1);box('#683822',18.7,208,.65,5);
      });
      panel('M87 231Q192 167 297 231V271Q297 283 285 285L192 303L99 285Q87 283 87 271Z');
      box(ink,169,61,46,22,11);
      both(()=>{
        lens(182,72,8.5);
        glass(panePath,87,153);
        wiper('M133 72L172 107M174 100L176 130');
        // Split triangular quarter lights, aft edge aligned with crew door.
        line('M1.7 74Q2 68 5 72L10 87L20 153Q21 163 19 164H3Q1 163 1.5 155Z','#24242a');
        line('M2.5 76L4.5 75L9 99H2.5Z M2.5 105H10.5L19 155L18 159H3Q2 159 2.5 151Z',vertical(67,164,'#233d50','#0d1d24','#36505d','#122231'));
        line('M2 103H10M6 104L5 161M12 112L10 161','#9c9689',.62);
        box('#7e301e',91,235,46,25,11);box('#221f1f',93,237,42,21,10);
        lens(103,247,8.5,'rear');lens(125,247,8.5,'off');
        for(const a of [165,171,177]){
          box('#f9ae78',a,245,3.6,12,2);box(ink,a,244,3.5,a===171?14:10,2);
        }
        for(const b of [239,258,270])disc(89,b,1.1,'#723522');
      });
      box('#f6edde',70,95,48,12);label(tail?'E1036':'E1035','#a33124',94,105,45,11);
      box('#473a32',168,274,48,51,7);box('#191c20',172,278,40,50,5);
      line('M40 381Q192 362 344 381V384H40Z','#252221');
      for(const a of [93,290]){
        line('M'+a+' 245v9','#8c241a',2);
        disc(a,265,1.4,'#793c23');
      }
    }else if(puyuma){
      // The red cheek rolls in under the four lower lenses. The front
      // cover stands proud of the white skirt and casts a narrow shadow.
      line('M44 0H340C337 104 321 151 287 209C265 245 250 269 250 291V330H134V291C134 269 119 245 97 209C63 151 47 104 44 0Z',
        vertical(0,344,'#c91b38','#d81938','#e1243f','#df1836','#bd1130'));
      line('M100 208L133 285H251L284 208','#fff7db15');
      glass(windscreen,46,119);
      line('M192 48V119','#172433ad',1.6);
      line('M193 48V118','#dce4eb6b',.8);
      label(tail?'TED2008':'TED2007','#f3f6f1d6',91,70,55,9);
      for(const z of [0,113]){
        x.save();x.translate(z,0);
        wiper('M161 122L99 102M72 96L143 108');
        disc(161,122,3.1,ink);disc(161,121,1.7,'#7c878c');x.restore();
      }
      both(()=>{
        box(ink,78,9,47,33,11);box('#414650',81,11,41,29,10);lens(101.5,25,11.8);
        const well='M84 166C87 150 99 147 112 153L146 166Q160 170 159 186Q158 201 147 202H109Q87 201 84 166Z';
        line(well,ink,4);line(well,vertical(149,202,'#47505c','#343341','#211e2a'));
        lens(103,173,12,'off');lens(136,182,6.5,'rear');
        line('M88 167C92 152 100 151 112 156L145 169','#cadde357',1.9);
        panel('M0 277L21 280L35 365M0 366H74');
        for(let j=0;j<5;j++){
          box('#fffdf4',3,299+j*6,11+j*.83,4,1);box('#343b43',3,299+j*6,11+j*.83,2.4,1);
        }
      });
      line('M72 283Q83 327 132 327H252Q301 327 312 283Q302 360 253 360H131Q82 360 72 283Z',
        vertical(284,362,'#36282708','#221a1a18','#2f1f2085','#30211f28'));
      panel('M192 210H98Q71 210 71 264V299Q71 361 132 361H252Q313 361 313 299V264Q313 210 286 210ZM192 210V361L189 380');
      box('#fdf9ec82',0,375,384,6);
      led(x,154,11,76,30);
      x.fillStyle='#1707054a';
      for(let y=12;y<41;y+=2.7)x.fillRect(155,y,74,.72);
    }else if(taroko){
      // Black visor over two flat panes, with an independent central light
      // box and a pair of louvred marker light covers below the glass.
      line('M53 152L55 58Q57 19 192 17Q327 19 329 58L331 152Z',vertical(16,152,'#10161e','#242530','#13191e'));
      glass(windscreen,51,144);
      box('#12191e',191,52,2.4,93);
      box('#e7e5de',71,60,58,10);label('太魯閣號','#914c45',100,68,51,8);
      box('#0a142178',157,39,70,27,5);
      box('#0e161d',159,4,66,45,6);
      both(()=>{
        lens(178,24,11.5);
        wiper('M125 146L80 119M119 141L71 101');
        const well='M76 171Q73 163 81 163H111Q117 163 125 174L143 197Q148 205 135 205Q91 208 76 171Z';
        line(well,'#bbbfc0',5);line(well,ink,3);line(well,vertical(162,206,'#29323c','#353747','#20242d'));
        lens(99,178,8.8,'off');lens(121,193,7.8,'rear');
        x.save();x.clip(new Path2D(well));
        for(let i=0;i<10;i++)box('#909cab70',70,164+i*4.2,80,1.1);
        x.restore();
        panel('M0 286L78 292');
      });
      line('M165 174Q164 169 170 169H214Q220 169 219 174L214 188Q213 191 209 191H175Q171 191 170 188Z','#f7f7f5');
      line('M165 171L170 190H214L219 171Z','#41434b',1.4);
      x.save();x.translate(192,0);x.transform(1,0,.23,1,-41,0);label('TRA','#292932',0,188,41,18);x.restore();
      line(`M0 ${joinY(93)}C68 ${joinY(93)} 68 271 192 271S316 ${joinY(93)} 384 ${joinY(93)}V${joinY(107)}C316 ${joinY(107)} 316 285 192 285S68 ${joinY(107)} 0 ${joinY(107)}Z`,colour);
      panel('M192 220Q79 220 79 272V298Q79 368 146 368H238Q305 368 305 298V272Q305 220 192 220ZM192 220V346L182 353V368');
    }else{
      // The 3000's dark mask extends over the roof, and curves down over
      // the coupler cover. The windscreen has a single pantograph wiper.
      line('M79 0H305Q367 26 332 108Q316 172 269 247Q192 305 115 247Q68 172 52 108Q17 26 79 0Z',
        vertical(0,278,'#353941','#282c33','#23262c','#171c22','#232930'));
      glass(windscreen,62,177);
      box(ink,157,18,70,35,5);
      both(()=>{
        box('#444b54',159,20,32,31,3);lens(175,35,11.9);
        line('M79 177L111 181L139 231L105 229Z',ink,2.5);
        line('M79 177L111 181L139 231L105 229Z',vertical(177,232,'#414754','#252835','#383b48'));
        lens(105,198,10,'off');lens(121,218,6.3,'rear');
        line('M82 180L110 184L130 217','#b5bdc944',1.4);
      });
      line('M192 2V380','#15233169',1.35);
      line('M100 249Q192 303 284 249','#cad4dc8c',1.4);
      wiper('M191 182L242 151M239 163L266 103M188 179L240 147');
      panel('M107 240Q117 222 192 222Q267 222 277 240V311Q259 375 192 375Q125 375 107 311Z');
      box(ink,183,359,18,10,2);
    }
    if(express)both(()=>{
      const top=joinY(puyuma?25:taroko?24:15),bottom=joinY(puyuma?66:taroko?67:57);
      const window=puyuma?`M0 ${top}H7C14 ${top} 19 104 22 ${bottom-12}Q22 ${bottom} 18 ${bottom}H0Z`:
        taroko?`M0 ${top}H6Q13 ${top} 22 ${bottom-15}V${bottom}H0Z`:
        `M0 ${top}Q15 ${top+16} 24 ${bottom-15}C21 ${bottom-7} 12 ${bottom} 0 ${bottom}Z`;
      line(window,'#151a20');
      x.save();x.clip(new Path2D(window));x.translate(-1,top+6);x.scale(.82,.86);
      line(puyuma||taroko?`M0 0H8Q14 2 21 ${bottom-top-11}Q19 ${bottom-top} 0 ${bottom-top}Z`:
        `M4 12Q12 18 22 ${bottom-top-18}Q14 ${bottom-top-4} 4 ${bottom-top}Z`,
        vertical(0,bottom-top,'#101b24','#304151','#14262e'));
      line('M2 86L6 13L7 13L5 89Z','#b7e3f130');x.restore();
    });
    finish();
  }
  // DR1000：黃色貫通門、黑框側窗、橘黃 V 形線條和警戒斜紋裙板。
  function diesel(x,tail,emit,link,coupled){
    const {box,shade,glass}=sideDetails(x);
    const steel=shade(0,0,0,384,'#767e7f','#e1e1d9','#79736b');
    const yellow=shade(0,0,0,384,'#d26e29','#ffbd31','#ffba27','#faaa25','#e27729');
    const disk=(a,b,r,c)=>{x.beginPath();x.arc(a,b,r,0,7);x.fillStyle=c;x.fill();};
    box(yellow,0,0,384,384);
    box('#de7128',0,0,384,20);
    box('#393231',123,21,138,363,16);
    box('#e89321',127,26,130,329,13);
    box('#553d28',140,39,104,308,11);
    box(yellow,142,41,100,301,10);
    glass(161,63,62,137,11);
    box('#393332',151,212,19,6,2);
    box('#c4c4b3',151,211,19,3,1);
    for(const y of [69,166,265])box('#9c661e',239,y,6,17);
    box(steel,137,309,110,29,4);box('#373135',134,334,116,6);
    for(let i=0;i<9;i++)box('#474641',145+i*11,316,2,10);
    for(const flip of [false,true]){
      x.save();if(flip){x.translate(384,0);x.scale(-1,1);}
      x.fillStyle='#ee672c';
      x.fill(new Path2D('M0 211H77L122 286V348L53 234H0ZM0 341H123V384H0Z'));
      box('#1a1d1f',13,25,110,186,13);
      glass(16,81,104,127,8);
      for(const [r,c] of [[20,'#0c0f12'],[16,'#575753'],[13,'#171d22'],[11,tail||coupled?'#766958':'#ffebc5'],[7,tail||coupled?'#46413f':'#fffff8']])disk(66,54,r,c);
      box('#14191b',39,204,6,9);
      x.strokeStyle='#0b1317';x.lineWidth=3;
      x.stroke(new Path2D('M42 207L73 146L82 133M46 94L104 177'));
      link(42,207,76,138);link(46,94,104,177,true);
      box(steel,28,257,29,7,2);
      for(const [r,c] of [[20,'#b46020'],[17,'#ffa923'],[13,'#432a24'],[10,tail&&!coupled?'#f92018':'#44201f'],[6,tail&&!coupled?'#ff9f86':'#241d1c']])disk(42,291,r,c);
      box('#27242b',23,322,35,4);
      box('#422b20',90,260,20,4,1);box('#d9cab4',90,259,20,2);
      for(const y of [240,292,337])for(const a of [9,114])disk(a,y,2,'#905332');
      box('#402b23',0,363,124,21);box('#e67d21',0,358,124,6);
      x.restore();
      const cx=flip?342:42;
      if(tail)emit(cx,291,10,true);else emit(flip?318:66,54,11);
    }
    if(coupled)return;
    box('#ede9d9',21,79,92,16,1);
    x.textAlign='center';x.fillStyle='#722d24';x.font='bold 13px monospace';
    x.fillText(tail?'DRC 1016':'DRC 1025',67,92);
  }
  // One batch of coloured hardware for a whole car. Reuse it across the consist.
  // Preserve indices in the shared batch. Axles and ducts get continuous
  // normals around their circumference, while each box keeps its hard creases.
  const box=new T.BoxGeometry(1,1,1),cylinder=new T.CylinderGeometry(1,1,1,16);
  const tyre=new T.CylinderGeometry(1,1,1,16,1,true);
  const partsMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.54,metalness:.26});
  coating?.underbody(partsMaterial,mountain);
  function hardware(){
    const points=[],colours=[],indices=[],p=new T.Vector3();
    function part(col,x,y,z,a,b,c,angle=0,shape=box,side=false){
      const color=new T.Color(col),v=shape.attributes.position,start=points.length/3;
      if(shape.index){
        for(const i of shape.index.array)indices.push(start+i);
      }else for(let i=0;i<v.count;i++)indices.push(start+i);
      const mat=new T.Matrix4().makeRotationFromEuler(new T.Euler(angle,0,side?Math.PI/2:0));
      for(let i=0;i<v.count;i++){
        p.fromBufferAttribute(v,i);
        p.set(p.x*a,p.y*b,p.z*c).applyMatrix4(mat);
        points.push(x+p.x,y+p.y,z+p.z);colours.push(color.r,color.g,color.b);
      }
    }
    // Axle caps, hinge rivets and vent plates have a concealed back.
    // A fan of triangles is sufficient for the exposed, machined face.
    function disc(col,x,y,z,r,side,steps=8){
      const c=new T.Color(col);
      const start=points.length/3;
      points.push(x,y,z);colours.push(c.r,c.g,c.b);
      for(let i=0;i<steps;i++){
        const t=i*Math.PI*2*side/steps;
        points.push(x,y+r*Math.cos(t),z+r*Math.sin(t));colours.push(c.r,c.g,c.b);
        indices.push(start,start+i+1,start+1+(i+1)%steps);
      }
    }
    // Coaming around each pane, including the door glass. The outside
    // edge is polished and the bevel into the glass is dark vulcanised
    // rubber. Share the hardware batch instead of drawing a mesh per pane.
    function rim(x,y,z,w,h,r,d){
      const lip=.017,outer=[],inner=[];
      for(let i=0;i<4;i++){
        const sy=i===0||i===3?1:-1,sz=i<2?1:-1;
        for(let j=0;j<3;j++){
          const t=(i+j*.5)*Math.PI/2;
          const dy=Math.cos(t),dz=Math.sin(t);
          const cy=y+sy*(h/2-r),cz=z+sz*(w/2-r);
          outer.push([x,cy+dy*r,cz+dz*r]);
          inner.push([x+d*lip,cy+dy*(r-lip),cz+dz*(r-lip)]);
        }
      }
      const rimColor=new T.Color(mountain?'#796451':'#68767e');
      for(let i=0;i<outer.length;i++){
        const j=(i+1)%outer.length;
        const k=points.length/3;
        indices.push(k,k+1,k+2,k+2,k+3,k);
        for(const point of (d===1?[outer[i],outer[j],inner[j],inner[i]]:[outer[i],inner[i],inner[j],outer[j]])){
          points.push(...point);
          const v=point[0]===x?.93:.19;
          colours.push(v*rimColor.r,v*rimColor.g,v*rimColor.b);
        }
      }
    }
    // Trace closed trim directly on the cab surface. The lip and its dark
    // return share the hardware draw, so no transparent lens shells are needed.
    function trim(mesh,outline,cx,cy,profile,width=512,height=640){
      let previous;
      for(const [scale,lift,paint] of profile){
        const loop=outline.map(([u,v])=>cabPoint(T,mesh.geometry,
          (cx+(u-cx)*scale)/width,1-(cy+(v-cy)*scale)/height,lift).applyMatrix4(mesh.matrix));
        if(previous){
          const col=new T.Color(paint);
          for(let i=0;i<loop.length;i++){
            const j=(i+1)%loop.length;
            const k=points.length/3;
            indices.push(k,k+1,k+2,k+2,k+1,k+3);
            for(const pt of [previous[i],loop[i],previous[j],loop[j]]){
              points.push(pt.x,pt.y,pt.z);colours.push(col.r,col.g,col.b);
            }
          }
        }
        previous=loop;
      }
    }
    function finish(){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(colours,3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return new T.Mesh(geo,partsMaterial);
    }
    return {part,finish,rim,trim,disc};
  }
  const mats=new Map(),shellMat=new T.MeshStandardMaterial({color:japanese||dmu||mountain?0x969b9e:body,roughness:.55,metalness:.16});
  coating?.cityFinish(shellMat);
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
  const detailed=!mountain&&!light;
  const smallRound=new T.CylinderGeometry(1,1,1,8);
  const sideGeo=new T.PlaneGeometry(half*2-.22,h-.36,7,4);
  {
    // 車間端面背光，與相鄰車的連通道一起退入陰影。
    const wall=geometry.attributes.position;
    const tint=new T.BufferAttribute(new Float32Array(wall.count*3),3);
    for(let i=0;i<wall.count;i++){
      const value=Math.min(1,(gallery?.48:.058)+10*(half-Math.abs(wall.getZ(i))));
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
  // Commuter stock has a nearly vertical end, with the bodyside curving
  // around to the windscreen. Depth and rake are estimated from 3/4 views.
  function commuterEnd(depth,inner=false){
    const nx=inner?20:64,ny=inner?12:44,geo=new T.PlaneGeometry(w,h,nx,ny+2);
    const {position:p,uv}=geo.attributes;
    const early=key==='k201'||key==='k205',fold=key==='c301'||key==='c371';
    const flat=dmu||key==='c321'||key==='emu500'||early||key==='e1000'||classic;
    const corner=loop?.33:tram?.26:flat?.135:red?.21:.255;
    const rake=flat?.025:fold?.21:airport||medium?.26:jr&&!loop?.155:.075;
    const arch=key==='e300'?.246:early||tram||red?.18:loop?.076:.118;
    for(let i=0;i<p.count;i++){
      const u=(i%(nx+1))*2/nx-1,t=Math.abs(u),row=Math.floor(i/(nx+1))-1;
      const v=Math.min(1,Math.max(0,row/ny)),k=Math.max(0,(t+corner-1)/corner);
      const shoulder=Math.max(0,1-v/.18)**2,hem=Math.max(0,(v-.85)/.15)**2;
      const roll=1-Math.sqrt(Math.max(0,1-k*k));
      const crown=shoulder*(arch+(loop?.11:.057));
      const x=u*(a+.061-crown-.07*hem);
      const y=(1-v)*(h+.056)-arch*shoulder*t*t-.043*v;
      const pitch=fold?Math.abs(v-.62):Math.max(0,1-v/.74);
      const door=key==='emu500'?.042*(1-T.MathUtils.smoothstep(t,.36,.436)):0;
      const z=depth+.025-rake*pitch-(tram?.13:.066)*t*t-.083*shoulder-.048*hem+door;
      // The two extra strips close the roof and the sill, using the edge
      // colour of the livery. Keep the right and left lamp lenses symmetric.
      const back=row<0||row>ny;
      p.setXYZ(i,x,y,back?0:z*(1-roll));
      uv.setXY(i,.5+.5*u,1-v);
    }
    geo.computeVertexNormals();
    return geo;
  }
  const regional=japanese||dmu||metroFleet&&!light;
  const flatDepth=key==='c321'||dmu?.235:red?.35:loop?.31:tram?.41:jr?.395:.52;
  const powerLength=chu?17.049:17.211,powerCount=chu?1:2;
  const coachLength=hauled?(count*len-powerCount*powerLength)/(count-powerCount):0;
  const cabDepth=chu?.747:smile?1.32:taroko?2.68:puyuma?2.77:push?2.335:express?2.88:key==='emu900'?1.12:light?.83:key==='emu500'?.208:regional?flatDepth:0;
  const wrap=regional||key==='emu500'?commuterEnd(cabDepth):cabDepth&&!smile?
    roundedCabShell(T,w,h+.44,cabDepth,.74,light?'light':key):null;
  const faceGeo=new T.PlaneGeometry(w,h-.17);
  // Forest locomotives have separate physical lamp housings. In a display
  // case even the backing reflector must go dark when the switch is off.
  function forestLight(tail){
    const color=tail?0xfa4332:0xfff5ce;
    if(!gallery)return new T.MeshBasicMaterial({color});
    const emissiveMap=tex(64,64,c=>{
      const lens=c.createRadialGradient(32,32,1,32,32,32);
      lens.addColorStop(0,'#fff');lens.addColorStop(.8,'#ffefcb');lens.addColorStop(1,'#392617');
      rect(c,lens,0,0,64,64);
    });
    return new T.MeshStandardMaterial({color:0x2b3541,emissive:color,emissiveMap,metalness:.36,roughness:.22});
  }
  const wheelRadius=light?.26:mountain?.305:.39;
  // Hardware below the cab: the silhouette of the cutout is as distinctive
  // as the windscreen. Build the opening around the actual coupler.
  function pilot(part,face,half,inner=false){
    const dark='#20252a',iron='#444a4d',fog='#c6c9c9';
    function fit(color,x,y,z,b,h,d,angle=0,geo){
      part(color,x,rail+y,face*(half+z),b,h,d,face*angle,geo);
    }
    function panel(c,points,z,thickness=.066){
      const s=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
      const plate=new T.ExtrudeGeometry(s,{depth:thickness,bevelEnabled:false});
      fit(c,0,0,z,1,1,1,0,plate.translate(0,0,-thickness/2));
    }
    const mount=bottom-rail, y=mount-(dmu?.086:mountain?.19:.093);
    const open=metroFleet||dmu||classic||mountain||tram&&key!=='e500';
    const ends=red||key==='e500',skirt=loop?'#373e44':airport||medium?'#494e53':jr?'#a7b0b3':fog;
    fit(dark,0,mount-.166,-.31,w*.81,.34,.36);
    fit('#14191c',0,y-.06,-.114,1.32,.33,.177);
    for(const s of [-1,1]){
      const a=w*(tram?.374:.401);
      fit(iron,s*a*.71,mount*.64,-.36,.19,mount*.68,.21,.21);
      if(!open){
        const floor=tram?.142:.201,top=ends?mount-.022:loop?.581:jr?.644:mount-.041;
        const mid=ends?.588:loop?.45:jr?.392:.415;
        const cut=ends?.368:loop?.437:jr?.411:.446;
        const lip=jr&&!loop&&key!=='k209'&&key!=='k205'&&key!=='k201';
        panel(skirt,[[s*a,top],[s*(mid+(lip?.316:.058)),top],[s*mid,cut],[s*mid,floor],
          [s*(a-.076),floor],[s*a,floor+.14]],-.084,.18);
        // Rolled edge, brackets, fasteners and a shadow under the cutout.
        const width=a-mid-.087;
        fit('#484f52',s*(mid+width*.5),floor+.015,.012,width,.031,.024);
        fit(loop?'#62696d':'#8b969a',s*(mid+.046),(floor+cut)/2,.01,.018,cut-floor,.025);
        fit('#363d41',s*(a-.154),top+.026,-.13,.114,.155,.132,.26);
        for(const u of [mid+.102,a-.134]){
          const v=floor+.123;
          fit('#454e55',s*u,v,.016,.027,.023,.027,Math.PI/2,smallRound);
          fit('#b4b9b9',s*u,v,.033,.014,.018,.014,Math.PI/2,smallRound);
        }
        fit(iron,s*(a-.047),top-.065,-.186,.05,.105,.15);
        if(ends){
          fit('#8e999f',s*(mid+.067),(floor+top)/2,.009,.012,top-floor,.012);
          for(const v of [.31,.62])fit(iron,s*(mid+.079),v,.018,.038,.026,.022);
        }
        if(lip&&s===face)for(const v of [.456,.511])fit(dark,s*.892,v,.011,.283,.025,.025);
        if(s===1){
          fit(jr&&!lip&&!loop?skirt:iron,0,(floor+cut)/2,-.08,mid*2+.02,cut-floor,.143);
          fit(dark,0,cut-.021,.004,mid*2,.036,.038);
          fit('#41494d',0,floor+.014,.004,mid*2,.029,.038);
        }
      }else if(dmu){
        panel('#262623',[[0,.55],[s*1.315,.55],[s*.947,.128],[0,.128]],-.143);
        for(let i=0;i<3;i++){
          const x=i*.423;
          panel('#e19e24',[[s*(x+.204),.548],[s*(x+.394),.548],
            [s*(x+.113),.134],[s*(x-.075),.134]],-.104,.012);
        }
      }else if(key==='e10'){
        for(let i=0;i<5;i++)fit('#293868',s*(.677+i*.095),.476,-.07,.031,.642,.032,-.14);
        for(let i=0;i<4;i++)fit('#293868',s*.867,.223+i*.161,-.094+.022*i,.43,.041,.036);
      }else{
        fit(iron,s*a*.87,mount-.072,-.12,.234,.155,.27);
        fit('#8d8e86',s*a*.87,mount-.083,.018,.178,.071,.023);
      }
      if(inner)continue;
      if(open||ends){
        const x=s*(dmu?.89:mountain?.665:.408);
        fit('#816040',x,y+.029,.051,.082,.161,.083,Math.PI/2,smallRound);
        const line=new T.CatmullRomCurve3([[x,y+.031,.105],[x,y-.129,.169],[x*.83,y-.29,.187],
          [s*.242,y-.26,.18],[s*.187,y-.117,.026]].map(([u,v,t])=>new T.Vector3(u,v,face*t)));
        fit('#181b1d',0,0,0,1,1,1,0,new T.TubeGeometry(line,10,.022,6,false).toNonIndexed());
      }
    }
    if(inner)return; // the coupling and cables are in connection()
    fit(iron,0,y,-.022,.43,.22,.376);
    fit('#222524',0,y,.16,.339,.318,.099);
    if(red||jr){
      // Shibata-type coupling. The central socket, locking pin, air ports
      // and cheeks catch highlights independently of the recessed pilot.
      const metal=red?'#8d989d':'#62554d';
      fit(metal,0,y,.22,.282,.264,.102);
      fit('#211e1d',.044,y,.274,.163,.146,.023);
      fit('#665d54',-.074,y,.312,.097,.154,.14);
      fit('#352e2c',-.074,y,.387,.048,.084,.014);
      for(const s of [-1,1]){
        fit('#32363a',s*.32,y-.018,-.068,.122,.223,.132);
        fit('#161a1d',s*.318,y-.025,.004,.07,.119,.026);
        for(let j=0;j<3;j++)fit(iron,s*.318,y-.057+.032*j,.018,.06,.009,.014);
        fit(metal,0,y+s*.132,.237,.144,.07,.101);
        fit('#232627',0,y+s*.129,.296,.036,.024,.036,Math.PI/2,smallRound);
        for(const v of [-.107,.107])fit('#999690',s*.105,y+v,.276,.012,.02,.012,Math.PI/2,smallRound);
      }
      fit('#22272b',0,y-.259,-.23,.914,.157,.187);
    }else{
      fit(red?'#879296':'#64554a',0,y,.22,.292,.266,.102);
      fit('#201e1c',.018,y,.285,.179,.153,.042);
      fit('#594840',-.094,y,.308,.075,.196,.086);
    }
    fit('#363940',0,y-.19,.069,.464,.047,.269);
    if(red||jr)part('#7c8180',0,rail+y-.247,face*(half+.054),.093,.324,.093,0,smallRound,true);
  }
  // Alishan Forest Railway. Keep the vestibule coaches independent of the
  // short-hood diesel or the asymmetric machinery of the Shay.
  function forestEngine(g,part,half,steam){
    const red='#be3029',wine='#832324',iron='#252729',edge='#555557',brass='#b58c52';
    const paint=steam?iron:red,glass='#172d35',deck=bottom+.195;
    const front=-half+.13;
    const head=(x,y,z,r,c)=>part(c,x,y,z,r,.04,r,Math.PI/2,cylinder);
    const placard=(x,y,z,w,h,angle,label)=>{
      const map=tex(160,70,ctx=>{
        rect(ctx,steam?'#e6e2cc':'#645852',0,0,160,70);
        rect(ctx,steam?'#97342c':'#ede5d3',4,4,152,62);
        ctx.fillStyle=steam?'#f7ebce':'#39302b';
        ctx.font='bold 53px serif';ctx.textAlign='center';ctx.fillText(label,80,53,141);
      });
      const plate=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map}));
      plate.rotation.y=angle;plate.position.set(x,y,z);g.add(plate);
    };
    part('#212020',0,bottom+.034,0,w*.921,.211,2*half-.008);
    for(const s of [-1,1]){
      part('#3d3935',s*w*.456,bottom+.065,0,.042,.077,2*half-.024);
      for(let i=0;i<24;i++)part('#665f57',s*w*.469,bottom+.061,half*(i/12-.96),.018,.024,.024);
    }
    part(edge,0,deck-.071,0,w*.95,.092,2*half-.045);
    const start=steam?.071:-half+1.53, span=steam?2.33:1.98;
    const mid=start+span*.5, cap=deck+(steam?2.15:2.08);
    // The cab is built from solids, so it has no passenger-window UVs.
    // Fit glass to the inside of each frame, behind the blades and rails.
    const panes={position:[],normal:[],uv:[]};
    function cabPane(x,y,z,width,height,angle){
      const plane=new T.PlaneGeometry(width,height).toNonIndexed().rotateY(angle).translate(x,y,z);
      for(const attr in panes)panes[attr].push(...plane.attributes[attr].array);
    }
    function fitGlass(){
      const map=tex(144,120,c=>{
        const sky=c.createLinearGradient(0,0,0,120);
        for(const [v,col] of [[0,'#101f2b'],[.15,'#405464'],[.36,'#71909f'],[.46,'#465c65'],[.58,'#263843'],[1,'#0d171c']])
          sky.addColorStop(v,col);
        rect(c,sky,0,0,144,120);
        rect(c,'#0b1a2455',91,21,7,93);
        rect(c,'#151f28ae',21,71,64,71,10);
        rect(c,'#60707785',27,73,53,5,2);
        rect(c,'#07101b94',0,98,144,22);
        c.fillStyle='#d5f6ff2b';
        c.fill(new Path2D('M0 60L83 0H110L0 74ZM39 120L144 32V39L45 120Z'));
        c.fillStyle='#08142157';c.fill(new Path2D('M0 21L144 44V46L0 23Z'));
      });
      const emissiveMap=tex(96,96,c=>{
        const glow=c.createLinearGradient(0,0,0,96);
        for(const [v,col] of [[0,'#47362f'],[.12,'#ffe8b3'],[.25,'#e3b676'],[.86,'#735038'],[1,'#271e21']])
          glow.addColorStop(v,col);
        rect(c,glow,0,0,96,96);
        rect(c,'#fff4d9',7,9,82,3);rect(c,'#3f3329',8,15,80,2);
        rect(c,'#261f22',18,62,49,44,7);rect(c,'#514238',21,65,43,6,2);
        rect(c,'#241f24',0,85,96,11);
      });
      const material=new T.MeshStandardMaterial({map,metalness:.21,roughness:.22,
        emissive:gallery?0xffebd2:0x865d3a,emissiveMap,emissiveIntensity:gallery?1:0});
      material.userData.saloon=true;
      if(!gallery){
        coating?.register(material);
        coating?.cityFinish(material);
      }
      const geo=new T.BufferGeometry();
      for(const attr in panes)geo.setAttribute(attr,new T.Float32BufferAttribute(panes[attr],attr==='uv'?2:3));
      const glazing=new T.Mesh(geo,material);
      glazing.name='crew-window';g.add(glazing);
    }
    part(paint,0,deck+.953,mid,w-.135,1.95,span);
    const arch=box.clone(),pos=arch.attributes.position;
    for(let i=0;i<pos.count;i++)if(pos.getY(i)>0)pos.setX(i,pos.getX(i)*.84);
    part(steam?'#202323':wine,0,cap-.079,mid,w+.035,.226,span+.245,0,arch);
    part(steam?'#575954':'#ce493e',0,cap+.041,mid,w-.326,.058,span+.23);
    for(const s of [-1,1]){
      const x=s*(a-.067);
      part(iron,s*.566,cap-.601,start-.015,.87,.768,.036);
      part('#a7a99e',s*.565,cap-.216,start-.063,.932,.034,.061);
      part('#a7a99e',s*.565,cap-.985,start-.063,.932,.031,.061);
      for(const t of [-1,1])part('#b0afa4',s*.566+t*.44,cap-.604,start-.065,.032,.764,.052);
      head(s*.709,cap-.905,start-.087,.037,edge);
      part('#101416',s*.584,cap-.698,start-.088,1,1,1,0,box.clone().scale(.026,.493,.034).rotateZ(s*.551));
      part(glass,s*.566,cap-.601,start-.04,.778,.661,.017);
      part('#101113',s*.46,cap-.493,start-.106,1,1,1,0,box.clone().scale(.028,.56,.033).rotateZ(-s*.32));
      cabPane(s*.566,cap-.601,start-.052,.766,.648,Math.PI);
      part(iron,x,cap-.643,mid,.05,.791,span-.23);
      for(let i=-1;i<=1;i++){
        part(glass,x+s*.026,cap-.641,mid+i*(span-.24)/3,.035,.718,(span-.39)/3);
        cabPane(x+s*.057,cap-.641,mid+i*(span-.24)/3,(span-.42)/3,.699,s*Math.PI/2);
      }
      part(edge,x,cap-1.047,mid,.064,.052,span-.13);
      {
        // Sliding window frames and drip rail along the projecting cab roof.
        for(const j of [-1.5,-.5,.5,1.5]){
          part('#807d73',x+s*.062,cap-.641,mid+j*(span-.24)/3,.025,.751,.029);
        }
        part('#a8a598',x+s*.061,cap-1.015,mid,.026,.038,span-.18);
        part('#383736',s*(a+.015),cap-.176,mid,.038,.033,span+.233);
        for(const z of [start+.08,start+span-.08]){
          part('#9e9787',x+s*.047,deck+.533,z,.022,.761,.022,0,smallRound);
          for(const dy of [.171,.889])part('#766f65',x+s*.022,deck+dy,z,.068,.022,.023);
        }
      }
      part(iron,s*(a-.085),bottom-.016,front-.15,.241,.37,.14);
      for(let i=0;i<4;i++){
        part('#414140',s*.853,rail+.174+i*.13,front-.174,.334,.038,.142);
        part(iron,s*.976,rail+.274+i*.13,front-.169,.054,.156,.061);
      }
      placard(x+s*.044,deck+.653,mid,.505,.222,s*Math.PI/2,steam?'31':'DL 42');
    }
    fitGlass();
    if(!steam){
      // DL-42 short hood and the much longer, louvred engine compartment.
      const end=start+span,depth=half-end-.25,base=deck+1.27;
      part(red,0,deck+.628,(front+start)/2,2.01,1.271,start-front);
      part('#d44b39',0,base,(front+start)/2,1.971,.051,start-front);
      part(red,0,deck+.644,end+depth/2,1.879,1.284,depth);
      part(wine,0,base+.015,end+depth/2,1.865,.134,depth,0,arch);
      part(iron,0,base+.214,end+.751,.237,.305,.324);
      part(edge,0,base+.368,end+.751,.292,.048,.413);
      {
        // Recessed fan grilles and removable panels on the long hood.
        for(const z of [end+depth*.51,end+depth*.8]){
          part('#8f2927',0,base+.089,z,1.5,.039,1.47);
          part('#4b302b',0,base+.118,z,.623,.031,.623,0,cylinder);
          part('#29272a',0,base+.136,z,.586,.016,.586,0,cylinder);
          for(let k=-6;k<=6;k++){
            const dz=k*.087;
            part('#7d7371',0,base+.151,z+dz,2*Math.sqrt(.338-dz*dz),.022,.027);
          }
          for(const x of [-.204,.204])part('#835652',x,base+.168,z,.026,.022,1.12);
        }
      }
      for(const s of [-1,1]){
        for(let j=0;j<9;j++){
          const z=end+depth*(j+.5)/9;
          part(wine,s*.944,deck+.611,z,.018,1.145,depth/9-.023);
          part(red,s*.957,deck+.61,z,.019,1.108,depth/9-.056);
          for(let i=0;i<(j>6?12:4);i++)part('#642623',s*.977,deck+1.078-i*.078,z,.035,.039,depth/9-.142);
          part('#e8e3cf',s*.989,deck+.74,z,.028,.153,depth/9);
          part('#712320',s*.973,deck+.435,z-.237,.028,.124,.05);
          part('#b38e79',s*.997,deck+.475,z-.203,.023,.022,.108);
          for(const dy of [.24,.866])part('#a0332d',s*.975,deck+dy,z+.261,.036,.103,.036);
        }
        part(ivory,s*1.01,deck+.738,(front+start)/2,.025,.155,start-front);
        // Raised fasteners and grab irons at the end of the running board.
        for(const z of [front+.073,start-.134]){
          part('#b1a58e',s*1.064,deck+.488,z,.016,.955,.016,0,smallRound);
          for(const y of [.093,.921])part('#807965',s*1.032,deck+y,z,.082,.024,.024);
        }
        part('#c6b695',s*1.064,deck+.96,(front+start-.061)/2,.033,.033,start-front-.176);
        part(ivory,s*(a-.057),deck+.738,mid,.025,.156,span);
        part('#514339',s*1.076,deck+.465,end+.071,.028,.971,.033);
        part('#a69973',s*1.076,deck+.465,end+.503,.028,.971,.033);
        part('#9b9b97',s*1.076,deck+.935,end+.285,.028,.032,.443);
      }
      const map=tex(768,480,x=>{
        const {box,shade}=sideDetails(x);
        box(shade(0,0,0,480,'#ae302d','#d94435','#b52826','#992721'),0,0,768,480);
        for(const s of [-1,1]){
          x.save();x.translate(384,0);x.scale(s,1);
          for(const [offset,y,n] of [[40,100,7],[26,341,8],[117,341,8]]){
            for(let j=0;j<n;j++){
              box('#571c19',offset,y+j*15,75,8,2);box('#e97365',offset,y+j*15,76,3);
            }
          }
          x.fillStyle='#f9f0dd';x.fill(new Path2D('M0 326Q118 173 384 165V225Q107 235 0 457Z'));
          box('#712522',1,0,3,480);box('#ed7960',4,0,1.2,480);
          for(const a of [21,361])for(let i=0;i<7;i++)box('#6a2620',a,25+i*69,5,6,2.5);
          x.restore();
        }
      });
      const plate=new T.Mesh(new T.PlaneGeometry(2.015,1.268),new T.MeshStandardMaterial({map,roughness:.65}));
      coating?.cityFinish(plate.material);
      plate.rotation.y=Math.PI;plate.position.set(0,deck+.633,front-.01);g.add(plate);
      placard(0,base-.171,front-.028,.444,.152,Math.PI,'DL 42');
      for(const s of [-1,1]){
        head(s*.807,deck+1.059,front-.052,.182,'#d8d4bd');
        for(let j=0;j<6;j++){
          const angle=Math.PI*j/3;
          head(s*.807+Math.cos(angle)*.164,deck+1.059+Math.sin(angle)*.164,front-.082,.013,edge);
        }
        part('#8f2523',s*.807,deck+1.243,front-.069,.385,.026,.159,.13);
        part('#d6bc95',s*.353,deck+.607,front-.056,.027,.421,.031);
        for(const dy of [.394,.82])part(iron,s*.353,deck+dy,front-.033,.049,.036,.085);
        head(s*.807,deck+.52,front-.048,.079,edge);
        head(s*.807,deck+.52,front-.076,.054,'#873631');
        part('#333535',s*.738,deck+.065,front-.09,.053,.327,.031);
      }
      head(0,cap-.193,start-.098,.103,'#b3b2a2');head(0,cap-.193,start-.128,.079,'#121212');
      return;
    }
    // Offset boiler, smokebox, right-hand cylinders and longitudinal shaft.
    const center=-.121,axis=deck+.823;
    const along=(c,x,y,z,r,length)=>part(c,x,y,z,r,length,r,Math.PI/2,cylinder);
    part('#252726',0,deck+.851,(start+span+half)/2,w-.232,1.709,half-start-span-.14);
    part(edge,0,deck+1.722,(start+span+half)/2,w-.169,.052,half-start-span-.045);
    {
      // Water tank seams, inspection cap, ladder and a pair of grab rails.
      const top=deck+1.755;
      for(const [r,y,tone] of [[.442,0,iron],[.38,.065,edge],[.342,.118,'#303133']])
        part(tone,0,top+y,half-.91,r,.081,r,0,cylinder);
      part('#756e60',0,top+.18,half-.91,.56,.036,.061);
      for(const s of [-1,1]){
        const x=s*(w/2-.107);
        for(const dy of [.076,1.611]){
          along('#4d4e4b',x,deck+dy,(start+span+half)/2,.019,half-start-span-.16);
          if(gallery)for(let z=start+span+.14;z<half-.08;z+=.152)
            part('#747168',x,deck+dy+.046,z,.02,.033,.033,0,smallRound,true);
        }
        for(const z of [start+span+.119,half-.16]){
          part(edge,x,deck+.84,z,.032,1.55,.063);
          part('#948570',x+s*.077,deck+.84,z,.024,1.405,.024,0,smallRound);
          for(const dy of [.161,1.497])part(edge,x+s*.037,deck+dy,z,.094,.031,.031);
        }
        part(edge,s*.385,deck+.873,half+.014,.035,1.701,.035,0,smallRound);
      }
      for(let k=0;k<7;k++)part('#777370',0,deck+.149+k*.247,half+.014,.782,.03,.031);
    }
    const smoke=front+.335;
    part('#303032',0,deck+.345,(smoke+start)/2,.761,.673,start-smoke+.09);
    part('#222324',0,deck+.273,smoke+.101,w*.835,.52,.269);
    for(let j=0;j<12;j++)head((j-5.5)*.149,deck+.39,smoke-.049,.018,'#656565');
    along('#252729',center,axis,(smoke+start)/2,.661,start-smoke+.054);
    for(const t of [.049,.264,.473,.719,.922])along('#404245',center,axis,smoke*(1-t),.677,.046);
    for(const [i,c] of [edge,iron,'#343435',iron].entries())head(center,axis,smoke-i*.039,.62-i*.066,c);
    for(let j=0;j<12;j++)head(center+.545*Math.sin(j*Math.PI/6),axis+.545*Math.cos(j*Math.PI/6),smoke-.104,.035,'#777470');
    // Smokebox door hinge and the hand rail around the inspection plate.
    const ring=new T.TorusGeometry(.456,.019,6,36).toNonIndexed();
    part('#65655f',center,axis,smoke-.169,1,1,1,0,ring);
    for(const d of [-1,1]){
      head(center+.453,axis+d*.166,smoke-.163,.048,edge);
      part('#515354',center+.403,axis+d*.166,smoke-.178,.294,.064,.043);
      part(brass,center-.366,axis+d*.172,smoke-.177,.093,.033,.05);
      head(center-.366,axis+d*.172,smoke-.217,.018,'#847151');
    }
    part('#444640',center+.531,axis,smoke-.159,.026,.471,.026,0,smallRound);
    const number=tex(180,180,x=>{
      for(const [radius,c] of [[90,'#3d3b34'],[85,'#e0cc99'],[74,'#a73528']]){
        x.beginPath();x.arc(90,90,radius,0,Math.PI*2);x.fillStyle=c;x.fill();
      }
      x.font='bold 106px serif';x.textAlign='center';x.fillStyle='#fff3dc';x.fillText('31',90,128);
    });
    const badge=new T.Mesh(new T.CircleGeometry(.212,40),new T.MeshStandardMaterial({map:number}));
    badge.rotation.y=Math.PI;badge.position.set(center,axis,smoke-.165);g.add(badge);
    const stack=smoke+.559;
    g.userData.stack=[center,axis+1.663,stack];
    part(iron,center,axis+.991,stack,.243,.998,.243,0,cylinder);
    part('#2d3031',center,axis+1.407,stack,.302,.406,.302,0,cylinder);
    part(edge,center,axis+1.62,stack,.345,.081,.345,0,cylinder);
    {
      part('#141518',center,axis+1.663,stack,.26,.008,.26,0,cylinder);
      for(const [dy,r] of [[.621,.296],[.772,.254],[1.212,.323]])
        part('#595853',center,axis+dy,stack,r,.037,r,0,cylinder);
      for(const z of [-2.238,-1.025]){
        part(brass,center,axis+.748,z,.056,.254,.056,0,cylinder);
        part('#463831',center,axis+.879,z,.102,.048,.102,0,cylinder);
      }
    }
    head(center,axis+.762,smoke-.084,.122,iron);
    for(const z of [-.52,-.265]){
      part(iron,center,axis+.782,half*z,.292,.618,.292,0,cylinder);
      part('#3f4040',center,axis+.599,half*z,.315,.052,.315,0,cylinder);
      part('#313436',center,axis+1.041,half*z,.293,.182,.293,0,new T.SphereGeometry(1,14,8).toNonIndexed());
    }
    for(const s of [-1,1]){
      along('#292a2c',s*.822,deck+.337,smoke+1.278,.252,1.948);
      for(const z of [.448,2.052])along(edge,s*.822,deck+.337,smoke+z,.275,.066);
      for(const z of [.303,2.253])along('#171a1a',s*.822,deck+.337,smoke+z,.216,.048);
      along(edge,s*.731,axis+.318,smoke*.524,.023,-smoke*.864);
      for(let j=0;j<5;j++)part(edge,s*.731,axis+.145,smoke*(j*.208+.085),.026,.37,.026);
    }
    // The vertical engine sits outboard of the cab wall and drives the
    // longitudinal shaft on this side of the locomotive.
    const shaftX=w*.5-.026;
    along('#675749',shaftX,rail+.38,0,.073,1.64*half);
    for(const d of [-1,1]){
      for(const dz of [-.83,.83]){
        const z=d*(half-1.912)+dz;
        along('#9b8667',shaftX,rail+.38,z,.113,.162);
        for(const t of [-1,1])along('#383733',shaftX,rail+.38,z+t*.12,.13,.064);
      }
    }
    for(let i=0;i<3;i++){
      const z=.134+i*.446;
      for(const [y,r,h,c] of [[1.681,.195,.687,iron],[1.94,.217,.081,edge],[1.481,.203,.067,brass],[.983,.068,.89,steel],[.554,.129,.26,iron]]){
        part(c,shaftX,rail+y,z,r,h,r,0,cylinder);
      }
      {
        part(edge,shaftX,rail+2.018,z,.17,.074,.17,0,cylinder);
        part(brass,shaftX,rail+2.084,z,.042,.085,.042,0,smallRound);
        part('#5d5347',shaftX+.174,rail+1.228,z,.025,.64,.025,0,smallRound);
        along('#504b48',shaftX,rail+.38,z,.148,.103);
      }
    }
  }
  // The shell stops 260 mm short of the coupler on each car. Span the
  // joint with one set of fittings in the existing per-car draw batch.
  function connection(part,half,loco,facingCabs){
    const cast='#3e4549',dark='#1c2327',rubber='#23282c';
    const y=bottom-(mountain?.165:.075),z=half+.26;
    if(!light&&(!tram||facingCabs)){
      // Drawbar, draft gear and the two sagging jumper cables. The two
      // articulated sections of an Enoden unit share a bogie instead.
      part(dark,0,y,z,.256,.174,.82);
      part('#60564c',0,y,z,.338,.235,.174);
      for(const side of [-1,1]){
        const x=side*(mountain?.49:.65);
        part(cast,0,y,z+side*.217,.51,.295,.139);
        for(const t of [-1,1])part(cast,x,y+.09,z+t*.24,.105,.094,.12);
        for(let i=-2;i<2;i++){
          const lo=.055*i*i,hi=.055*(i+1)*(i+1);
          part('#121719',x,y-.142+(lo+hi)/2,z+.123*(i+.5),.043,.046,
            Math.hypot(.123,hi-lo)+.014,-Math.atan2(hi-lo,.123));
        }
      }
    }
    if(loco||facingCabs)return;
    // Wide flush skirts on low-floor trams, a much narrower fabric
    // gangway over the centre door on a railcar or a wooden coach.
    const full=light||medium;
    const width=w*(light?.925:medium?.818:dmu?.363:mountain?.447:.534);
    const rise=h*(full?.966:dmu?.884:mountain?.841:.806);
    const base=bottom+(full?0:.039),mid=base+rise/2;
    part(rubber,0,mid,z,width,rise,.631);
    for(let i=0;i<7;i++){
      const edge=i===0||i===6,at=z+(i-3)*.079;
      const rim=edge?'#5c6364':full?'#434849':'#393f42',lip=edge?.053:.033;
      for(const side of [-1,1])part(rim,side*(width/2+.015),mid,at,.069,rise+.021,lip);
      part(rim,0,base+rise+.015,at,width+.092,.054,lip);
    }
    if(!light)part(cast,0,base+.009,z,width+.165,.075,.614);
  }
  const shellLength=half*2;
  function car(cab,tail,pan,twoDeck,n,len,index){
    const half=(len-.52)/2;
    const g=new T.Group();
    const {part,finish,rim,trim,disc}=hardware();
    const steam=mountain&&cab&&key==='sl31',diesel=mountain&&cab&&!steam;
    const engine=hauled&&(cab||push&&tail);
    // A four-car Enoden train is two articulated pairs coupled cab to
    // cab. Every DR1000 railcar has two driving ends. The E200 also
    // retains its second cab ahead of the first passenger coach.
    // https://trafficnews.jp/photo/563928
    // https://andersonsbookoftrans.blogspot.com/2012/04/dr1000.html
    const innerCab=!gallery&&!cab&&!tail&&(tram||dmu);
    const face=tail||innerCab&&tram&&index%2?1:-1;
    const inset=cab||tail&&!chu||innerCab?cabDepth:0;
    const backInset=chu||(dmu&&!gallery)?inset:0;
    const slabLength=2*half-inset-backInset,slabZ=-face*(inset-backInset)/2;
    if(!steam&&!diesel){
      const hull=shell.clone();
      if(inset||key==='emu500'&&(cab||tail)||mountain&&tail){
        // 駕駛端是車鼻與車頂相接，保留原本車漆。
        hull.geometry=geometry.clone();
        const {position,color}=hull.geometry.attributes;
        for(let i=0;i<position.count;i++)if(backInset||position.getZ(i)*face>0)color.setXYZ(i,1,1,1);
      }
      hull.scale.z=slabLength/shellLength;hull.position.z=slabZ;
      g.add(hull);
    }
    const frame='#182027',casting='#343c42',edge='#555d61';
    const commuter500=key==='emu500',commuter900=key==='emu900';
    if(detailed){
      // 車底離軌面不到一公尺，讓設備箱、風缸和側梁各有不同的退縮量。
      part(frame,0,bottom-.047,slabZ,w*.87,.19,slabLength);
      const bay=len*(engine?.132:commuter500?.148:.159);
      for(const s of [-1,1]){
        part(casting,s*(a-.13),bottom-.024,slabZ,.12,.12,slabLength);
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
      // The centre equipment rack screens the far rail between cabinets.
      // Stop short of both bogies and leave the pipes under the floor open.
      if(smile){
        part('#1a1f23',0,rail+.53,0,1.48,.427,2*bay*1.29);
        for(const s of [-1,1]){
          part('#34393d',s*.964,rail+.675,-bay,.035,bay*1.04,.035,Math.PI/2,smallRound);
          for(const off of [-.91,-.79,-.44]){
            const z=off*bay;
            part('#707271',s*1.069,rail+.528,z,.033,.336,.06);
            part('#878787',s*1.077,rail+.373,z,.044,.047,.098);
          }
          part('#464b4d',s*1.159,rail+.557,-bay*.671,.067,.28,.38);
          part('#888984',s*1.202,rail+.584,-bay*.671,.024,.1,.27);
          for(const t of [-1,1]){
            part('#56595a',s*1.117,rail+.49,bay*(.955+t*.19),.04,.356,.033);
            part('#a4a395',s*1.184,rail+.47,bay*(.139+t*.022),.036,.146,.028);
          }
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
        if(chu){
          part(frame,0,rail+.545,lip-face*.11,2.05,.336,.17);
          for(const u of [-.73,-.32,.32,.73])part('#44443f',u,rail+.308,lip+face*.099,.016,.152,.023);
        }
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
    }else{
      part(graphite,0,bottom-.08,-face*inset/2,w*.83,.29,half*2-inset);
      if(mountain&&!cab)part(casting,0,bottom-.246,0,w*.6,.288,len*.265);
    }
    if(!gallery&&coating?.bogieShade){
      // The contact patch follows the actual body length and bogie
      // locations, including the short forest locomotive and Jacobs truck.
      const pivot=light?len*.5:mountain?2.172:tram?2.03:engine?(chu?3.43:2.96):wenhu?2.18:red?2.79:3.30;
      const leading=tram&&index%2?0:pivot,trailing=tram&&index%2===0?0:pivot;
      const contact=prop('underframe'+[len,leading,trailing].join('/'),
        ()=>coating.bogieShade(T,w,len,leading,trailing)).clone();
      contact.position.y+=rail;
      g.add(contact);
    }else if(!gallery){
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
    }
    for(const d of [-1,1]){
      if(detailed&&!(tram&&index%2&&d>0)){
        // 輪面正對兩根鋼軌。軸端向外延伸至軸箱，另以斜撐接回轉向架。
        // A pair of articulated Enoden cars shares a single bogie.
        const triple=engine&&chu;
        const center=tram?(d<0?(index%2?half-1.77:-half+1.77):half+.26):d*(half-(triple?3.17:engine?2.7:wenhu?1.92:red?2.53:3.04));
        const r=engine?.46:tram||wenhu?.354:.414,axis=rail+r;
        const spacing=triple?1.74:tram?.818:1.1;
        part(frame,0,rail+.602,center,1.93,.28,spacing*2+.39);
        for(const s of [-1,1]){
          part(casting,s*.994,rail+.526,center,.235,.176,spacing*2+.434);
          part(frame,s*1.04,rail+.383,center,.158,.153,spacing*1.44);
          for(const t of [-1,1]){
            const z=center+t*spacing*.52;
            part(frame,s*1.037,rail+.659,z,.18,.29,.18,0,smallRound);
            for(const y of [.57,.686])part(edge,s*1.037,rail+y,z,.195,.04,.195,0,smallRound);
            part(edge,s*1.124,rail+.478,z,.07,.064,.48,t*.638);
            if(gallery)for(let j=0;j<5;j++){
              part('#70757a',s*1.037,rail+.57+j*.037,z,.202,.014,.202,0,cylinder);
            }
          }
        }
        for(const t of triple?[-1,0,1]:[-1,1]){
          const z=center+t*spacing;
          part(frame,0,axis,z,.12,2.156,.12,0,smallRound,true);
          for(const s of [-1,1]){
            part(gallery?'#252a2d':'#5a6062',s*gauge/2,axis,z,r,.154,r,0,gallery?cylinder:tyre,true);
            if(!gallery){
              // Steel tyre with a dark web. The axle boxes sit outboard
              // of the wheelset so the machined lip reads at platform level.
              disc('#565a59',s*(gauge/2+.077),axis,z,r,s,16);
              disc('#24292c',s*(gauge/2+.079),axis,z,r-.035,s,16);
            }
            part('#101519',s*(gauge/2-.084),axis,z,r+.024,.026,r+.024,0,cylinder,true);
            part(casting,s*1.007,axis-.012,z,.295,.312,.371);
            part(commuter900?casting:edge,s*1.12,axis,z,.125,.125,.125,0,smallRound,true);
            part(frame,s*1.174,axis,z,.077,.041,.077,0,smallRound,true);
            if(smile&&!gallery){
              disc('#5d666b',s*1.196,axis,z,.048,s);
              for(let i=0;i<4;i++){
                const angle=(i+.5)*Math.PI/2;
                disc('#b2aea0',s*1.184,axis+.095*Math.cos(angle),z+.095*Math.sin(angle),.014,s,6);
              }
              const bar=z-t*.234;
              part('#20272d',s*1.129,axis+.114,bar,.125,.203,.101,t*.204);
              part('#697176',s*1.19,axis+.176,bar,.044,.128,.058,t*.204);
              part('#878881',s*1.174,axis+.035,bar-t*.257,.052,.063,.346,t*.65);
              part('#3b4447',s*1.177,axis+.13,bar-t*.407,.093,.092,.206,t*.65);
              part('#454b4c',s*1.033,axis+.014,z+t*.239,.203,.293,.065,t*.095);
            }
            if(gallery){
              part('#a3a19d',s*gauge/2,axis,z,r+.002,.105,r+.002,0,cylinder,true);
              part('#646d76',s*1.199,axis,z,.061,.021,.061,0,cylinder,true);
              for(let i=0;i<6;i++){
                const angle=i*Math.PI/3;
                part('#bdb5a2',s*1.208,axis+.088*Math.cos(angle),z+.088*Math.sin(angle),.013,.022,.013,0,smallRound,true);
              }
            }
          }
        }
      }else if(!detailed&&(!light||d===-1)){
        const pivot=light?0:d*(half-1.912);
        part(graphite,0,rail+.456,pivot,w*.55,.26,2.44);
        for(const s of [-1,1]){
          const outer=light?w*.38:.837;
          part('#393c3a',s*outer,rail+.424,pivot,.131,.158,2.188);
          if(mountain){
            part(casting,s*.793,rail+.553,pivot,.126,.115,2.286);
            part(edge,s*.856,rail+.352,pivot,.036,.049,1.893);
            for(const t of [-1,1]){
              const z=pivot+t*.518;
              part('#1e2223',s*.859,rail+.458,z,.126,.37,.126,0,smallRound);
              for(let i=0;i<4;i++)part(edge,s*.859,rail+.345+i*.068,z,.129,.03,.129,0,smallRound);
              part('#353432',s*.863,rail+.36,z+t*.207,.164,.316,.364,t*.15);
            }
          }
          for(const t of [-1,1]){
            const z=pivot+t*(mountain?.83:1);
            part('#272c30',s*gauge/2,rail+wheelRadius,z,wheelRadius,.16,wheelRadius,0,cylinder,true);
            part('#1e2323',s*outer,rail+wheelRadius,z,.126,.28,.126,0,cylinder,true);
            part('#555959',s*(outer+.115),rail+wheelRadius,z,.102,.114,.102,0,smallRound,true);
            part('#292828',s*(outer+.181),rail+wheelRadius,z,.05,.024,.05,0,smallRound,true);
          }
        }
      }
      if(steam||diesel)continue;
      const bags=tail&&key==='ap2000',driver=tram||cab||tail&&!mountain&&!chu;
      const mirror=driver?d===(tram?(index%2?-1:1):-face):hauled&&d===1;
      const sides=new T.Mesh(sideGeo,prop('s'+driver+twoDeck+bags+mirror+n+'-'+(light?index:tram?index%2:push&&tail?1:0),()=>flank(driver,twoDeck,bags,mirror,n,index,push&&tail)));
      sides.scale.x=slabLength/shellLength;
      // 平直部分距外殼僅 2 mm，深度偏移避免遠景精度不足時露白。
      sides.material.polygonOffset=true;
      sides.material.polygonOffsetUnits=-2;
      sides.rotation.y=d*Math.PI/2;sides.position.set(d*(a+.06),bottom+h/2-.077,slabZ);
      const scaleU=slabLength/1024,scaleV=(h-.216)/160;
      for(const [u,v,p,q,r=5] of sides.material.userData.panes){
        if(p<14||q<16||u<3||u+p>1021)continue;
        const z=slabZ+d*(mirror?1:-1)*scaleU*(u+p/2-512);
        rim(d*(a+.061),bottom+h-.232-(v+q/2)*scaleV,z,p*scaleU,q*scaleV,
          Math.min(smile?.235:.18,.45*p*scaleU,.45*q*scaleV,Math.max(.04,r*scaleV)),d);
      }
      if(smile){
        // Use the actual sliding-door centres in the side atlas, including
        // the mirror and the reduced shell length at both driving ends.
        const first=commuterDoor(driver);
        const toZ=u=>slabZ+d*(mirror?1:-1)*scaleU*(u-512);
        const toY=v=>roof-.232-v*scaleV;
        for(const u of [first,(first+892)/2,892]){
          const z=toZ(u),span=76*scaleU;
          for(const s of [-1,1]){
            part('#4c5457',d*(a+.068),toY(85.5),z+s*span*.493,.041,130*scaleV,.033);
            part('#b8c0c2',d*(a+.092),toY(85.5),z+s*span*.499,.014,130*scaleV,.021);
            part('#9da3a3',d*(a+.09),toY(16.7),z+s*span*.38,.076,.028,span*.265,.198*s);
          }
          part('#afb4b3',d*(a+.09),toY(14.63),z,.076,.028,span*.51);
          part('#404849',d*(a+.084),toY(151),z,.101,.053,span*1.025);
          part('#c5cac9',d*(a+.11),toY(149.4),z,.086,.016,span);
        }
        if(driver){
          for(const u of [6,55]){
            const z=toZ(u);
            part('#9b9e99',d*(a+.124),toY(105),z,.019,.89,.019,0,smallRound);
            for(const s of [-1,1])part('#81898b',d*(a+.093),toY(105)+s*.431,z,.091,.046,.047);
          }
          part('#696d70',d*(a+.097),toY(152),toZ(30),.13,.062,40*scaleU);
        }
      }
      if(express){
        const toZ=u=>slabZ+d*(mirror?1:-1)*scaleU*(u-512);
        const stops=vestibules(driver);
        for(const u of stops){
          const z=toZ(u),span=(key==='emu3000'?58:puyuma&&driver&&u===stops[0]?56:47)*scaleU;
          part('#b1b7b6',d*(a+.084),roof-.232-16*scaleV,z,.063,.026,span+.067);
          part('#333b41',d*(a+.067),roof-.232-151*scaleV,z,.093,.062,span+.012);
          part('#949e9d',d*(a+.1),roof-.232-149*scaleV,z,.059,.018,span);
          if(taroko)part('#424950',d*(a-.03),bottom-.061,z,.178,.127,span*.86);
        }
        if(driver&&!taroko)for(const u of puyuma?[43,85]:[19,61]){
          const z=toZ(u);
          part('#afb7b7',d*(a+.098),roof-.232-92*scaleV,z,.016,79*scaleV,.016);
          for(const offset of [53,131])part('#616973',d*(a+.081),roof-.232-offset*scaleV,z,.062,.036,.038);
        }
      }
      if(hauled){
        const doors=engine?(chu?[92,932]:[29]):[34,990];
        for(const u of doors){
          const z=slabZ+d*(mirror?1:-1)*scaleU*(u-512);
          const sill=engine&&push?134:chu&&engine?146:150;
          const span=scaleU*(engine&&push?40:49);
          part('#383735',d*(a+.077),roof-.232-sill*scaleV,z,.078,.052,span+.026);
          part('#acaaa1',d*(a+.109),roof-.217-sill*scaleV,z,.03,.021,span);
          if(engine){
            for(const s of [-1,1]){
              const p=z+s*(span/2+.059),height=push?1.87:2.02;
              part(push?'#474440':'#a55b38',d*(a+.109),bottom+1.575,p,.016,height,.016,0,smallRound);
              for(const t of [-1,1])part('#7a6962',d*(a+.09),bottom+1.575+t*height*.49,p,.079,.031,.033);
            }
          }else{
            part(frame,d*(a-.084),bottom-.146,z,.148,.299,span*.73);
            for(const v of [.079,.247])part(edge,d*(a-.018),bottom-v,z,.173,.029,span*.69);
          }
        }
      }
      // Rubber drip edge, aluminium roof gutter and folded lower sill.
      if(!mountain&&!light){
        const span=slabLength-.26;
        const lap=inset&&(smile||intercity)?.104:0;
        const gutter=slabZ+face*lap/2;
        part('#343f48',d*(a+.058),roof-.245,gutter,.034,.039,span+lap);
        part('#abb2b3',d*(a+.063),roof-.214,gutter,.042,.027,span+lap);
        part('#68747c',d*(a+.043),bottom+.018,slabZ,.063,.047,span);
      }
      sides.receiveShadow=true;
      g.add(sides);
      if(mountain){
        if(d===1){
          // Recessed gangway, bellows and handrails on the locomotive end.
          part('#222221',0,bottom+1.21,-half-.028,1.046,2.217,.14);
          part(wood?'#85512a':'#982420',0,bottom+1.21,-half-.107,.79,2.053,.027);
          part('#192935',0,bottom+1.63,-half-.13,.624,.768,.032);
          for(const s of [-1,1])part('#8d8e81',s*.582,bottom+1.006,-half-.133,.042,1.642,.046);
          for(let i=0;i<4;i++)part('#464447',0,roof+.096,(i-1.5)*2.71,.52,.123,.335);
        }
        continue;
      }
      if(light){
        if(d===1){
          part(steel,0,roof+.13,0,w*.74,.24,len*.62);
          for(let j=-4;j<=4;j++)part(alloy,0,roof+.26,j*.39,w*.58,.04,.22);
        }
        continue;
      }
      if(engine){
        const ladder=face*(half-inset-(chu?92:29)*scaleU);
        for(const z of chu?[ladder,-ladder]:[ladder]){
          for(const s of [-1,1])part(casting,d*(a-.07),bottom-.26,z+s*.299,.076,.64,.052);
          for(let j=0;j<4;j++){
            part(edge,d*(a-.05),bottom-.55+j*.17,z,.184,.044,.631);
            part('#a19b8d',d*(a+.033),bottom-.544+j*.17,z,.037,.011,.622);
          }
        }
        // The E200 has a slanted mesh radiator just behind the front
        // collector, with a separate fan pack over each driving cab.
        if(chu){
          const tan='#b9a78f',dust='#85735e',z=d*(half-1.41);
          part('#564a3e',0,roof+.105,z,1.56,.104,1.033);
          part(tan,0,roof+.269,z,1.524,.301,1.023);
          part('#3e3a36',0,roof+.266,z+d*.518,1.393,.207,.034);
          for(let j=-2;j<=2;j++)part(dust,0,roof+.266+j*.043,z+d*.541,1.407,.013,.038);
          part('#564737',0,roof+.423,z,.326,.016,.326,0,cylinder);
          for(let j=-2;j<=2;j++)part('#292a2a',0,roof+.434,z+j*.09,.52,.009,.041);
          part('#39352c',d*.981,roof+.095,0,.149,.058,len*.789);
          part(dust,d*1.032,roof+.127,0,.022,.028,len*.789);
          const bank=box.clone().scale(.623,.069,2.89).rotateZ(-d*.761);
          part(tan,d*.716,roof+.23,-2.03,.18,.485,3.031);
          part('#272726',d*1.015,roof+.251,-2.03,1,1,1,0,bank);
          for(let j=-3;j<=3;j++){
            part('#544b42',d*(1.044+j*.067),roof+.284-j*.064,-2.03,.018,.018,2.89);
          }
          if(d===1){
            part('#b7a184',0,roof+.296,-2.03,1.637,.349,3.032);
            for(const z of [-3.51,-2.04,-.565])part('#766756',0,roof+.473,z,1.66,.022,.039);
          }
          for(const s of [-1,1])part(tan,d*1.015,roof+.251,-2.03+s*1.466,1,1,.027,0,bank);
          part(dust,d*.739,roof+.097,2.38,.089,.074,3.74);
          for(const i of [0,1]){
            const u=d*(.366+i*.276),k=1.58+i*1.11;
            part('#4a433c',u,roof+.219,k,.065,.33,.065,0,smallRound);
            for(const y of [.141,.229,.317])part('#b5b6af',u,roof+y,k,.119,.045,.119,0,smallRound);
            part('#58554c',u,roof+.408,k,.079,.061,.079,0,smallRound);
          }
          for(const side of [-1,1]){
            const mouth=side*(half-.295);
            part(dust,d*.107,roof+.111,mouth-side*.116,.061,.33,.061,Math.PI/2,cylinder);
            part('#a1805d',d*.107,roof+.111,mouth,.095,.069,.095,Math.PI/2,cylinder);
            part('#101215',d*.107,roof+.111,mouth+side*.045,.076,.017,.076,Math.PI/2,cylinder);
          }
        }else{
          // Twin roof resistor banks with open ends, insulated cable and
          // side valance between the bogies. The rear locomotive is reversed.
          const z=face*(1.305+d*2.074);
          part('#353535',0,roof+.118,z,1.502,.125,2.281);
          part('#4a4039',0,roof+.389,z,1.623,.447,2.21);
          part('#625b50',0,roof+.617,z,1.65,.032,2.25);
          part('#302e2c',0,roof+.635,z,1.535,.012,2.122);
          for(let j=-5;j<=5;j++)part('#514a42',0,roof+.647,z+j*.187,1.526,.017,.035);
          part('#786f5e',0,roof+.659,z,.063,.018,2.207);
          if(d===1){
            const hatch=face*5.11;
            part('#737472',0,roof+.098,hatch,1.72,.088,1.217);
            part('#94938f',0,roof+.152,hatch,1.635,.029,1.123);
            for(const t of [-1,1])part('#525351',t*.718,roof+.174,hatch,.032,.019,1.152);
          }
          for(const s of [-1,1]){
            part('#292725',0,roof+.394,z+s*1.111,1.531,.361,.038);
            for(let i=-3;i<=3;i++)part('#605b54',0,roof+.397+i*.049,z+s*1.14,1.53,.012,.013);
            for(const j of [-1,1])part('#766e60',s*.814,roof+.382,z+j*1.05,.022,.472,.076);
          }
          for(const sign of [-1,1])for(const offset of [-.214,.214]){
            const wheel=sign*(half-2.96)+offset;
            part('#3a3d3c',d*1.149,rail+.583,wheel,.146,.394,.146,0,smallRound);
            for(let i=0;i<4;i++)part('#93918d',d*1.149,rail+.419+i*.088,wheel,.166,.036,.166,0,smallRound);
          }
          const fairing=box.clone(),p=fairing.attributes.position;
          for(let j=0;j<p.count;j++)if(p.getY(j)<0)p.setZ(j,p.getZ(j)*.902);
          part('#827e78',d*1.22,bottom-.219,0,.133,.521,5.754,0,fairing);
          for(const j of [-1,1]){
            part('#423e39',d*1.288,bottom-.224,j*1.18,.011,.498,.026);
            for(const k of [.38,.8,1.43,2.04]){
              part('#504b44',d*1.289,bottom-.163,j*k,.017,.039,.081);
              part('#bab2a2',d*1.291,bottom-.145,j*k,.018,.016,.067);
            }
          }
          part('#7c7770',d*.974,roof+.085,slabZ,.062,.044,slabLength-.482);
          part('#9e4028',d*.564,roof+.267,-face*3.325,.04,.038,3.457);
        }
      }else if(dmu){
        const z=d*len*.2;
        part('#8b9295',0,roof+.17,z,w*.62,.34,len*.2);
        for(const s of [-1,1]){
          for(let i=0;i<5;i++)part(edge,s*w*.311,roof+.122+i*.037,z,.023,.021,len*.171);
          part('#353738',s*w*.25,roof+.353,z,.039,.025,len*.182);
        }
        part(graphite,0,roof+.36,z,w*.4,.05,len*.13);
        for(let n=0;n<4;n++)part('#777f83',d*w*.24,roof+.11,(n-1.5)*len*.05,.3,.2,.42);
        part(graphite,d*w*.36,roof+.3,-half*.8,.09,.62,.09,0,cylinder);
      }else if(twoDeck){
        // The high centre roof is clear. Put the air intakes above the vestibules.
        const z=d*(half-1.95);
        part('#898d8b',0,roof+.128,z,1.88,.21,2.48);
        for(let i=-5;i<=5;i++)part('#4f5656',0,roof+.237,z+i*.17,1.42,.027,.091);
      }else{
        // 空調外罩的斜肩、回風口、散熱風扇和壓條都併入同一批網格。
        // JR uses one centrally mounted air-conditioning pack. The two
        // ventilation banks share a housing. Enoden has a shorter roof.
        if((jr||tram)&&d<0)continue;
        const z=jr?0:tram?(pan?-1.12:0):d*len*(hauled?.381:pan?.171:.219);
        const depth=jr?4.82:tram?3.09:chu?2.87:push||commuter500?3.26:smile?3.411:3.58;
        const top=roof+(jr?.363:tram?.32:chu?.396:push||commuter500?.364:taroko?.362:smile?.344:.324);
        const cover=chu?'#938c7f':push||commuter500?'#878e92':commuter900?'#d9dddc':
          puyuma?'#8d9092':taroko?'#8a867e':key==='emu3000'?'#d4d7d6':'#afb6b9';
        const hood=box.clone(),p=hood.attributes.position;
        for(let i=0;i<p.count;i++)if(p.getY(i)>0){
          p.setX(i,p.getX(i)*.855);p.setZ(i,p.getZ(i)*.919);
        }
        if(smile){
          part('#535e62',0,roof+.084,z,1.858,.029,depth+.122);
          for(const inset of [-.31,0,.31])part('#818689',0,roof+.082,z+depth*inset,2.109,.042,.085);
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
          if(gallery){
            // Blades sit below the concentric guard wires, clear of the ribs.
            for(let j=0;j<7;j++){
              const t=j*2*Math.PI/7;
              const blade=box.clone().scale(.203,.009,.066).rotateY(t+.25);
              part('#677279',s*.349+.165*Math.cos(t),top+.039,f-.165*Math.sin(t),1,1,1,0,blade);
            }
            for(const radius of [.112,.169,.227,.279]){
              const guard=new T.TorusGeometry(radius,.008,4,24).rotateX(Math.PI/2).toNonIndexed();
              part('#bac0c1',s*.349,top+.057,f,1,1,1,0,guard);
            }
          }
          if((smile||express)&&!gallery){
            // Cross guard and fine impeller spokes over the fan opening.
            for(let i=1;i<=3;i++){
              const rib=box.clone().scale(.59,.01,.018).rotateY(i*Math.PI/4);
              part('#91989a',s*.349,top+.046,f,1,1,1,0,rib);
            }
          }
          const height=top-roof-.124;
          const vent=box.clone().scale(.014,.105,1).rotateZ(s*Math.atan(.13/height));
          part('#687074',s*.831,top-height/2,z,1,1,depth*.74,0,vent);
          part(cover,s*.839,top-height/2,z,.013,.015,depth*.742);
          if(express){
            part('#414950',s*.838,top-height/2,z,1.35,1.04,depth*.716,0,vent);
            for(const t of [-1,1]){
              part(cover,s*.845,top-height/2,z+t*depth*.182,1.04,1.22,.077,0,vent);
              part('#b3b6b6',s*(.849-.027*t),top-height/2+t*.039,z,.023,.011,depth*.722);
            }
          }
          if(smile){
            for(const t of [-1,1])part('#555e61',s*.837,top-height/2,z+t*depth*.194,1.28,1.92,depth*.33,0,vent);
            for(const t of [-1,0,1]){
              part('#bcc0bf',s*(.847-.032*t),top-height/2+t*.054,z,.015,.014,depth*.737);
            }
            part(cover,s*.838,top-height/2,z,1.5,2.05,.11,0,vent);
          }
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
      }
    }
    if(smile){
      // Folded longitudinal seams on the stainless roof, with a recessed
      // strip at each shoulder. Panels start behind the fibreglass cab.
      part('#9ca3a5',0,roof+.061,slabZ,1.986,.011,slabLength-.233);
      for(const s of [-1,1]){
        for(const x of [.43,.773,.947])part('#777e81',s*x,roof+.073,slabZ,.025,.021,slabLength-.273);
        part('#636c6f',s*1.058,roof+.052,slabZ,.035,.032,slabLength-.274);
      }
    }
    if(japanese){
      for(const s of [-1,1]){
        part('#696f70',s*(a-.307),roof+.036,-face*inset/2,.054,.04,half*2-inset-.087);
        if((cab||tail)&&!tram)part('#676967',s*.261,roof+.073,face*(half-.835),.038,.116,.52);
      }
      if((cab||tail)&&!tram){
        const z=face*(half-.84);
        part('#52585b',0,roof+.137,z,.664,.09,.46);
        part('#999f9f',0,roof+.208,z,.342,.073,.274);
        part('#4d5456',0,roof+.295,z,.031,.153,.031);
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
        const lead=half*(tram?.586:.759)-1.212;
        part(edge,0,roof+.094,lead,.67,.109,.813);
        part(steel,0,roof+.197,lead,.397,.159,.521);
        part('#725444',0,roof+.307,lead+.264,.029,.039,.739);
        for(const s of [-1,1])part('#85898a',s*.973,roof+.071,lead+1.03,.079,.049,3.695);
      }
      // E200 兩端各一具，前弓收折。E1000 的弓座在靠客車端。
      for(const sign of chu?[-1,1]:[engine?-face:1]){
        const raised=!chu||sign>0;
        const z=sign*(engine?half*.562:half*(tram?.586:.759));
        const pivot=roof+.397,contact=raised?wire:roof+.641;
        const diamond=key==='e1000'||key==='e300'||key==='k201'||key==='k205'||key==='kk800';
        const foot=z+sign*.593,elbow=z-sign*(raised?.748:.831),head=diamond?z:z+sign*.392;
        const joint=(pivot+contact-.094)/2;
        for(const s of [-1,1]){
          insulator(.434*s,foot);
          part(edge,0,roof+.334,z+s*.593,1.091,.064,.096);
          part(casting,s*.416,roof+.333,z,.073,.057,1.342);
          if(diamond){
            const bend=z+s*1.09;
            for(const x of [-.25,.25]){
              arm(x,pivot,z+s*.127,joint,bend,.05);
              arm(x,joint,bend,contact-.092,z+s*.068,.043);
            }
            part(edge,0,joint,bend,.056,.586,.056,0,smallRound,true);
          }else{
            arm(s*.178,joint,elbow,contact-.099,head,.045);
            arm(s*.191,joint-.048,elbow,contact-.141,head,.021);
          }
        }
        insulator(0,z-sign*.593);
        if(!diamond){
          arm(0,pivot,foot,joint,elbow,.089);
          part(edge,0,pivot,foot,.068,.644,.068,0,smallRound,true);
          part(edge,0,joint,elbow,.066,.47,.066,0,smallRound,true);
        }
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
    if(steam||diesel)forestEngine(g,part,half,steam);
    if(inset&&smile){
      const hood=face*(half-inset-.46);
      part('#647076',0,roof+.079,hood,1.014,.048,.568);
      part('#bcc2c4',0,roof+.12,hood,.904,.068,.478);
      part('#4e5a65',0,roof+.188,hood,.093,.089,.093,0,smallRound);
      part('#394049',0,roof+.236,hood,.088,.019,.088,0,smallRound);
      const end=emu800Cab(options,w,h+.44,inset,display,tail);
      end.rotation.y=cab?Math.PI:0;
      end.position.set(0,bottom,face*(half-inset-.025));
      g.add(end);
      // Independent rubber housings, with the inner pair slightly lower.
      end.updateMatrix();
      const surround=[[1,.003,''],[.947,.022,'#3f464c'],[.85,.024,'#292d33'],[.817,.003,'#11181d']];
      for(const s of [-1,1]){
        for(const [dx,y,r] of [[132,58,22],[56,346,32],[122,335,32]]){
          const x=256+s*dx;
          const outline=Array.from({length:20},(_,i)=>{
            const t=(i+.5)*Math.PI/10,u=Math.cos(t),v=Math.sin(t);
            return [x+u*r+(y===58?Math.sign(u)*21:0),y+v*r+(y===58?Math.sign(v)*9:0)];
          });
          trim(end,outline,x,y,surround);
        }
      }
      trim(end,[[53,115],[57,106],[68,103],[160,103],[256,103],[352,103],[444,103],[455,106],
        [459,115],[453,163],[440,211],[424,244],[415,252],[308,252],[204,252],[97,252],
        [88,244],[72,211],[59,163]],256,177,[[1,.004,''],[.981,.019,'#323a43'],[.954,.006,'#14202b']]);
      // A narrow recessed gasket surrounds the two ventilated coupler doors.
      // Sample the bulge along the whole lower edge to avoid a floating lip.
      const halfSeal=[[256,403],[290,403],[320,404],[348,405],[381,407],[397,410],
        [407,416],[413,422],[415,429],[418,456],[419,483],[417,511],[413,537],
        [406,562],[394,587],[385,599],[374,607],[363,611],[350,612],[321,612],[290,612],[256,612]];
      const seal=halfSeal.concat(halfSeal.slice(1,-1).reverse().map(([x,y])=>[512-x,y]));
      trim(end,seal,256,507,[[1.013,.002,''],[1.005,.009,'#495257'],[.987,.011,'#222a30'],[.981,.002,'#45494b']]);
      mountWipers(end,[0,134].flatMap(u=>[[u+222,259,u+111,218],[u+97,215,u+191,228,true]]),512,640);
    }else if(cab||tail||innerCab){
      // 駕駛室端的車頂斜罩。
      if(dmu){
        const cover=box.clone(),v=cover.attributes.position;
        for(let i=0;i<v.count;i++)if(v.getY(i)>0)v.setX(i,v.getX(i)*.793);
        for(const side of backInset?[face,-face]:[face]){
          part('#676b6c',0,roof+.125,side*half*.899,w*.61,.235,len*.089,-side*.052,cover);
          part('#40454a',0,roof+.096,side*(half-.084),.353,.086,.053);
          if(innerCab||side!==face)pilot(part,side,half,true);
        }
      }
      if(!steam&&!diesel){
        function fitEnd(direction,internal){
          const rear=direction>0;
          // The inner cab is mostly hidden by the neighbouring car.
          // Keep its livery and curvature with a lighter, unlit mesh.
          const geometry=internal&&!gallery?prop('inner-wrap',()=>chu
            ?roundedCabShell(T,w,h+.44,inset,.74,key,true)
            :commuterEnd(inset,true)):inset?wrap:faceGeo;
          const material=internal?prop('inner-face',()=>nose(false,true)):prop('f'+rear,()=>nose(rear));
          const front=new T.Mesh(geometry,material);
          front.name=key+(internal?'-coupled-end':rear?'-tail':'-front');
          front.rotation.y=rear?0:Math.PI;
          if(inset)front.position.set(0,bottom,direction*(half-inset-.025));
          // Separate flat paint from the shell enough to survive the depth test.
          else front.position.set(0,bottom+h/2-.053,direction*(half+.003));
          front.castShadow=true;front.receiveShadow=true;
          g.add(front);
          if(!internal&&express)fitExpressTrim(front);
          if(engine&&(gallery||!internal))fitLocomotiveTrim(front);
          if(!internal)coating?.flares(T,front,material.userData.lenses);
          if(!internal||gallery)mountWipers(front,material.userData.wipers);
        }
        fitEnd(face,innerCab);
        if(backInset){
          fitEnd(-face,true);
          if(chu){
            part('#4d4d49',0,rail+.38,half-.11,2.07,.51,.18);
            if(gallery)part(graphite,0,bottom+.044,half+.43,.29,.21,.23);
          }
        }
      }
      if(chu&&tail){
        // Folded rubber bellows, bridge and safety chains of the last coach.
        for(const d of [-1,1]){
          for(let i=0;i<4;i++)part(i===3?'#646366':'#242626',d*.611,bottom+1.535,half+.026+.038*i,.081,2.539,.026);
          part('#9ca3a0',d*1.323,bottom+1.246,half+.049,.015,1.514,.015,0,smallRound);
          for(let j=0;j<3;j++){
            const y=bottom+.474+j*.442;
            for(const t of [-1,1]){
              part('#63362c',d*(.962+t*.159),y,half+.102,.334,.027,.03,0,box.clone().rotateZ(d*t*.169));
            }
          }
        }
        part('#262724',0,bottom+2.798,half+.083,1.276,.089,.16);
        part('#575756',0,bottom+.252,half+.084,1.453,.085,.221);
        part('#332e2d',0,bottom+.018,half+.156,.27,.21,.462);
        part('#625148',.039,bottom,half+.379,.194,.244,.134);
      }
      const z=face*half;
      if(engine||key==='emu900'||key==='emu500'){
        // Cast knuckle, keeper and flexible hoses. Batch them with the
        // chassis so the extra fittings need no per-frame draw calls.
        const y=bottom+(push?.35:chu?.161:key==='emu900'?-.126:.13),rust=engine?'#53443b':'#475058';
        function fitting(c,x,v,t,w,h,l,angle=0,shape,side=false){
          part(c,x,y+v,z+t*face,w,h,l,angle,shape,side);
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
          // From the platform there are three red cocks to the left
          // of the E229 coupler and a shorter pair on the opposite side.
          for(const [u,v,colour] of [[1.12,.022,'#c84b47'],[.98,.022,'#c84b47'],[.84,.022,'#c84b47'],
            [.555,.036,'#bdc5c6'],[-.462,.024,'#b43c2e'],[-.733,.04,'#bfc6c7'],[-1.056,.015,'#67605a']]){
            const s=Math.sign(u),k=Math.abs(u);
            fitting('#272626',u,v,-.096,.067,.131,.067,Math.PI/2,smallRound);
            fitting(colour,u,v,-.012,.053,.073,.053,Math.PI/2,smallRound);
            fitting('#825f3d',u,v-.078,-.002,.029,.089,.029,0,smallRound);
            fitting(colour,u,v+.069,-.01,.023,.139,.021,-s*.171);
            const drop=u>0?.452+(k-.55)*.15:.267+k*.092;
            hose('#201e1f',.024,[[u,v-.114,.006],[u*.96,-.231,.061],[u*.726,-drop,.121],
              [s*.444,-drop*.878,.121],[s*(k>.79?.556:.29),-.123,.08]]);
            if(u>.75)hose('#b28b46',.012,[[u,-.135,.019],[u*.93,-.353,.086],[.691,-drop,.148],[.394,-.328,.152],[.33,-.15,.128]]);
          }
          fitting('#322f2c',0,-.398,-.072,1.77,.106,.17);
          fitting('#7c3028',-.665,-.307,-.031,.32,.113,.125);
          for(const s of [-1,1]){
            hose('#80563b',.014,[[s*1.27,.066,-.111],[s*1.23,.304,-.011],[s*.49,.303,.012],[s*.335,.25,.03],[0,.206,.043]]);
            fitting('#ad5931',s*.59,.311,.026,.062,.061,.064);
          }
        }else{
          for(const s of [-1,1]){
            const u=s*.42;
            fitting('#903831',u,-.124,-.068,.051,.207,.051,Math.PI/2,smallRound);
            fitting('#b8aca0',u,-.124,.042,.032,.091,.032,Math.PI/2,smallRound);
            fitting('#913b2a',u,-.106,.099,.022,.174,.022,Math.PI/2-.41,smallRound,true);
            hose('#201e1c',.031,[[u,-.131,.058],[u*.87,-.216,.135],
              [s*.051,-.369+s*.079,.162],[-s*.227,-.264,.079],[-s*.237,-.106,.041]]);
            fitting('#afa397',u*.96,-.176,.096,.044,.048,.044,.52,smallRound);
          }
        }
      }else if((regional||mountain)&&!innerCab){
        pilot(part,face,half);
      }
      // 其餘車輛的燈具已整合在專用端面，林鐵機車保留立體燈殼。
      if(mountain){
        const marker=(x,y,z,r)=>{
          part(graphite,x,y,z,r*1.34,.18,r*1.34,Math.PI/2,cylinder);
          part(alloy,x,y,z+face*.09,r*1.12,.02,r*1.12,Math.PI/2,cylinder);
          part('#252d33',x,y,z+face*.102,r*1.045,.011,r*1.045,Math.PI/2,cylinder);
          const light=new T.Mesh(new T.CircleGeometry(r,32),prop('forest-lamp-'+tail,()=>forestLight(tail)));
          light.position.set(x,y,z+face*.11);light.rotation.y=cab?Math.PI:0;g.add(light);
          coating?.flares(T,light,[[.5,.5,.039,tail]],1,1);
        };
        if(steam)marker(-.121,bottom+1.78,-half+.234,.093);
        else if(diesel){
          for(const s of [-1,1])marker(s*.801,bottom+1.254,-half+.037,.11);
        }else for(const s of [-1,1])marker(s*w*.35,bottom+.56,z+.08,.075);
      }
    }
    function fitLocomotiveTrim(end){
      end.updateMatrix();
      const seal=[[1.047,.001,''],[1.018,.014,'#16191a'],[1,.009,'#30383d']];
      const ring=[[1.14,.002,''],[1.08,.019,'#323335'],[.98,.021,'#968b78'],[.91,.006,'#373436']];
      for(const s of [-1,1]){
        const pane=s===-1?hauledPane:hauledPane.map(([u,v])=>[384-u,v]).reverse();
        trim(end,pane,s<0?(chu?107:124):(chu?277:260),chu?68:120,seal,384,384);
        for(const [offset,y,r] of chu?[[15,22,12],[87,25,7.2]]:[[10,72,8.7],[89,247,8.9],[67,247,8.9]]){
          const x=192+s*offset;
          const circle=Array.from({length:16},(_,i)=>[x+r*Math.cos(i*Math.PI/8),y+r*Math.sin(i*Math.PI/8)]);
          trim(end,circle,x,y,ring,384,384);
        }
      }
      if(chu){
        const caseEdge=[[162,3],[222,3],[224,5],[224,39],[221,42],[163,42],[160,39],[160,6]];
        trim(end,caseEdge,192,22,[[1.095,.001,''],[1.049,.029,'#786244'],[1,.018,'#c7b286']],384,384);
      }
    }
    // Sample the live cab surface at the gasket and reflector edges. All
    // three sets of surrounds use the existing indexed hardware draw.
    function fitExpressTrim(end){
      end.updateMatrix();
      const gasket=[[1.014,.002,''],[1,.016,'#1b2128'],[.986,.006,'#333f46']];
      const bezel=[[1,.003,''],[.962,.022,'#303842'],[.906,.009,'#15191d']];
      function outline(left,cy){
        const right=left.slice(1,-1).reverse().map(([x,y])=>[384-x,y]);
        trim(end,left.concat(right),192,cy,gasket,384,384);
      }
      function rimAt(cx,cy,w,h,r){
        const path=Array.from({length:16},(_,i)=>{
          const t=(i+.5)*Math.PI/8,c=Math.cos(t),s=Math.sin(t);
          return [cx+c*r+Math.sign(c)*(w-r),cy+s*r+Math.sign(s)*(h-r)];
        });
        trim(end,path,cx,cy,bezel,384,384);
      }
      const wells=puyuma?[[84,166],[86,157],[93,151],[103,151],[131,161],[148,167],
        [156,174],[159,182],[157,194],[150,201],[142,202],[108,202],[97,198],[90,189]]:
        taroko?[[76,169],[77,164],[82,163],[111,163],[119,167],[144,199],[141,204],[129,205],[107,201],[91,193],[82,182]]:
        [[79,177],[95,179],[111,181],[125,206],[139,231],[121,230],[105,229],[92,203]];
      for(const mirror of [false,true]){
        const side=x=>mirror?384-x:x;
        const loop=mirror?wells.map(([x,y])=>[side(x),y]).reverse():wells;
        trim(end,loop,side(puyuma?122:109),puyuma?177:taroko?184:204,bezel,384,384);
        if(puyuma)rimAt(side(101.5),25,24,16,11);
      }
      if(puyuma){
        outline([[192,46],[146,47],[107,50],[57,58],[52,60],[51,66],
          [58,101],[103,119],[149,119],[192,119]],81);
      }else if(taroko){
        rimAt(192,26,34,22,6);
        outline([[192,52],[150,53],[105,55],[63,57],[63,91],[62,144],
          [110,144],[154,144],[192,144]],98);
      }else{
        rimAt(192,35,35,18,5);
        outline([[192,62],[140,65],[88,74],[100,110],[122,171],
          [158,175],[192,177]],121);
      }
    }
    function mountWipers(end,links,width=384,height=384){
      end.updateMatrix();
      for(const [x,y,u,v,blade] of links){
        const points=[];
        for(let i=0;i<=6;i++){
          const t=i/6;
          const p=cabPoint(T,end.geometry,(x+(u-x)*t)/width,1-(y+(v-y)*t)/height,
            blade?.019:.031+.012*Math.sin(Math.PI*t));
          points.push(p.applyMatrix4(end.matrix));
        }
        const shape=new T.TubeGeometry(new T.CatmullRomCurve3(points),6,blade?.014:.011,5).toNonIndexed();
        part(blade?'#11171d':'#303840',0,0,0,1,1,1,0,shape);
        if(!blade){
          const pivot=points[0],pin=points.at(-1);
          part('#182029',pivot.x,pivot.y,pivot.z,.035,.055,.035,Math.PI/2,smallRound);
          part('#69737a',pivot.x,pivot.y,pivot.z,.014,.061,.014,Math.PI/2,smallRound);
          part('#303642',pin.x,pin.y,pin.z,.019,.031,.019,Math.PI/2,smallRound);
        }
      }
    }
    if(!tail){
      if(!gallery)connection(part,half,(chu&&engine)||steam||diesel,tram&&index%2);
      else if(engine||steam||diesel)part(graphite,0,bottom+.044,half+.24,.38,.29,.54);
      else{
        part(graphite,0,bottom+h*.42,half+.24,w*(light?.91:.57),h*(light?.92:.78),.54);
        if(gallery&&light){
          // Rubber bellows bridge the entire gap, with metal end frames.
          for(let i=0;i<8;i++){
            const z=half+.03+i*.066,edge=i===0||i===7;
            for(const d of [-1,1])part(edge?'#686c71':'#404548',d*w*.455,bottom+h*.45,z,.079,h*.93,.032);
            part(edge?'#686c71':'#404548',0,bottom+h*.92,z,w*.94,.054,.032);
          }
        }
        if(gallery&&!light){
          g.userData.gangway={y:bottom+h*.42,z:half+.51,width:w*.55,height:h*.755};
          // Reuse the hardware batch for the accordion folds around the door.
          for(let i=0;i<6;i++){
            const z=half+.051+i*.087;
            for(const s of [-1,1])part(casting,s*w*.285,bottom+h*.42,z,.062,h*.78,.043);
            part(casting,0,bottom+h*.81,z,w*.57,.049,.043);
          }
          part(steel,0,bottom+h*.043,half+.51,w*.55,.071,.071);
        }
      }
    }
    const fittings=finish();
    fittings.receiveShadow=true;
    g.add(fittings);
    return g;
  }
  const library=new Map();
  // Coupler-centre lengths for the E200 and E1000. Split the remaining
  // formation length among coaches so the rear stays on the simulation datum.
  const total=count*len;
  let start=0;
  // Keep the simulator count for vehicle lengths, cabs and articulated
  // joints, even when the exhibit only builds part of the formation.
  return Array.from({length:displayCars??count},(_,i)=>{
    const twoDeck=route==='chuo'&&(i===3||i===4);
    const end=i===0||i===count-1;
    const locoLength=key==='sl31'?10.8:11.2;
    const carLen=mountain?(i===0?locoLength:(total-locoLength)/(count-1)):
      hauled?(i===0||push&&end?powerLength:coachLength):
      puyuma?(end?(total-20.7*(count-2))/2:20.7):len;
    const pan=chu?i===0:push?end:taroko||puyuma||smile?i===2||i===5:
      key==='emu3000'?[2,6,9].includes(i):light?i===2&&key!=='urbos':tram?i%2===0:line.electric&&!line.thirdRail&&!twoDeck&&i<count-1&&i%3===1;
    const args=[i===0,i===count-1,pan,twoDeck,light?Number(i!==2):twoDeck?2:doors,carLen,light||tram?i:0];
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
