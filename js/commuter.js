/* Longitudinal passenger saloons. Bay lengths are adapted to the game's shared
   19.2 m shell. Use the selected car, including when chosen from a metro guide. */
'use strict';

export function buildCommuterInterior({T,group,batch,box,tube,shape,pad,strip,steel,rubber,doors,hasPosters,anchors,railX,railY}){
  const key=TRAIN.key;
  // The same EMU800 runs on the Hualien line and on electrified branch trips.
  const dmu=key==='dr1000',tra=key.startsWith('emu')||dmu,airport=key==='ap1000';
  const jr=!!ROUTE.tokyoJR||ROUTE.key==='keiyo',keikyu=key.startsWith('kk');
  const classic=key==='k201'||key==='k205'||key==='kk800';
  const light=key==='danhai'||key==='ankeng',wenhu=key==='c370',medium=key==='medium';
  const circular=ROUTE.metro==='y',japan=jr||keikyu;
  const rack=tra||japan;
  const loop=key==='e235',modern=loop||key.startsWith('e233'),refit=key==='kk600';
  const panes=[],cushions=[];
  const modernKQ=key==='kk1000';
  // EMU800 uses the all-longitudinal second batch. EMU500 uses the green trim.
  // Taipei has both layouts within individual fleets. Show representative
  // mixed bays for the 301 / 381 and the longitudinal refit for the 321 / 371.
  const mixed=key==='c301'||key==='c381';
  const [fabric,priority,trim]=({
    emu500:[0x347465,0x636ba1,0x476860], emu800:[0x3577b9,0x78568d,0x2b5e97],
    emu900:[0x8bbcd2,0xe5a2b7,0x657884],dr1000:[0x3f7f6d,0x6b6a9a,0x5d7a70], ap1000:[0x3699ce,0x563b85,0x2075ab],
    e235:[0x404855,0x3c4553,0x81b144],e233chuo:[0x60443b,0x413c3b,0xd77333],
    e233:[0x273965,0x413c3b,0xbf2748],k209:[0x485d90,0xa04759,0x40678a],
    k201:[0x9e5054,0x50608c,0x9c7763],k205:[0x416998,0x98506c,0x668093],
    kk1000:[0xac4353,0x627a9b,0x9c343c],kk600:[0x9c3546,0x5a7390,0x8c3039],
    kk800:[0x984449,0x666f87,0x9c4b3e],
    danhai:[0x59c1d7,0x265889,0x2da7c3],ankeng:[0xe7ad41,0x865546,0xd49e40],
    c370:[0x65adc4,0x23487c,0x497e9e],c301:[0x73b9bb,0x214c87,0x688c98],
    c321:[0x77bccc,0x254d89,0x668b9a],c371:[0x79bfca,0x255184,0x6299b2]
  })[key]||(circular?[0xf9ca3d,0x284881,0xeeba24]:[0x74c5d7,0x204982,0x347fa9]);
  const wall=classic?0xefe3ce:tra?0xe6e6e2:0xeff1ee;
  const rim=0xa6b4bc;
  const pole=circular?0xedae19:steel,shade=0x58656e;
  const signZs=wenhu||dmu?[-5.6,5.6]:tra||airport||medium||(keikyu&&!classic)?[-6.3,0,6.3]:[-7.2,-2.4,2.4,7.2];
  const doorZ=signZs.at(-1);
  const singleLeaf=key==='kk800';
  const doorWidth=singleLeaf?1:tra?1.2:japan?1.3:1.44;
  // Frame the view between the grab poles, clear of the window mullions.
  const seatZ=dmu?2.2:wenhu?2.18:signZs.length===3?3.15:mixed?4.8:jr?4.43:light?4.08:4.33;
  const dividerZ=mixed?4.8-.752:signZs.at(-2)+doorWidth/2+.14;
  const sill=light?.83:jr?.99:.946,top=light?2.012:tra?1.815:1.91;
  const strapColor=circular?0xf9ca37:loop?0x6eae35:modern?0x20232b:0xf1efe1;
  const strapPriority=circular?0xf5bf21:0xffb54a;

  // A moulded bucket or padded bench, with a raised lip, curved lumbar support
  // and a shallow depression across the cushion. Mirror by rotating, not scaling.
  const padded=rack||airport;
  const profile=new T.Shape();
  profile.moveTo(.747,.389);
  profile.lineTo(.758,.443);
  profile.quadraticCurveTo(.763,.476,.833,.471);
  profile.lineTo(1.103,.443);
  profile.quadraticCurveTo(1.166,.445,1.159,.527);
  profile.quadraticCurveTo(1.138,.66,1.237,.894);
  profile.quadraticCurveTo(1.249,.926,1.286,.918);
  profile.lineTo(1.308,.902);profile.lineTo(1.267,.416);
  profile.lineTo(1.23,.372);profile.lineTo(.79,.372);profile.closePath();
  const seat=new T.ExtrudeGeometry(profile,{depth:.92,bevelEnabled:true,bevelSize:.011,bevelThickness:.03,bevelSegments:2,curveSegments:4});
  seat.translate(0,0,-.46);
  const pos=seat.attributes.position;
  for(let i=0;i<pos.count;i++){
    const u=pos.getZ(i)*2,v=pos.getY(i);
    pos.setY(i,v+(padded?.013:.021)*u*u);
    if(v>.54)pos.setX(i,pos.getX(i)-.018*u*u);
  }
  seat.computeVertexNormals();
  // One continuous frame around an actual opening; there is no picture plane
  // over the window. A recessed rubber gasket and the sill catch the light.
  const frames=new Map();
  function frame(w,h,r,lip){
    const id=[w,h,r,lip].join('/');
    if(frames.has(id))return frames.get(id);
    const a=w/2,b=h/2,u=a-lip,v=b-lip;
    const outer=new T.Shape();
    outer.moveTo(-a,-b);outer.lineTo(-a,b);outer.lineTo(a,b);outer.lineTo(a,-b);outer.closePath();
    const hole=new T.Path();
    hole.moveTo(-u+r,-v);hole.lineTo(u-r,-v);hole.quadraticCurveTo(u,-v,u,-v+r);
    hole.lineTo(u,v-r);hole.quadraticCurveTo(u,v,u-r,v);hole.lineTo(-u+r,v);
    hole.quadraticCurveTo(-u,v,-u,v-r);hole.lineTo(-u,-v+r);hole.quadraticCurveTo(-u,-v,-u+r,-v);
    outer.holes.push(hole);
    const g=new T.ShapeGeometry(outer,5);frames.set(id,g);return g;
  }
  function glass(side,z,w){
    if(japan&&side===1)panes.push([z,w-.102,sill+.052,top-.052]);
    const h=top-sill,y=(top+sill)/2,rad=light?.125:.091;
    for(const [x,c,t] of [[1.326,rim,.028],[1.337,rubber,.052]]){
      shape(frame(w,h,rad,t),c,side*x,y,z,1,1,1,0,-side*Math.PI/2);
    }
    pad(rim,side*1.297,sill+.004,z,.096,.036,w+.035);
    box(0xf3f4ec,side*1.284,sill+.024,z,.065,.008,w);
    if(tra||jr&&!classic){
      const drop=.054+(z<-1&&z>-6?.125:0);
      box(0xd9d7ce,side*1.305,top-drop*.5,z,.02,drop,w-.046);
      box(shade,side*1.294,top-drop,z,.025,.019,w-.049);
    }
    if(classic){
      box(rim,side*1.322,y+.082,z,.047,.038,w);
      box(steel,side*1.292,y+.1,z,.018,.009,w);
    }
  }
  function doorPair(side,z){
    const leafWidth=singleLeaf?doorWidth:doorWidth/2;
    box(wall,side*1.41,2.07,z,.138,.061,doorWidth);
    box(shade,side*1.318,2.025,z,.035,.042,doorWidth);
    for(const leaf of singleLeaf?[z>0?-1:1]:[-1,1]){
      const slide=new T.Group(),b=batch(slide),yaw=-side*Math.PI/2;
      const skin=modern?0xeeeef0:jr?0xbbc2c3:tra?0xc7cdd0:0xd3dadd;
      const gap=leafWidth-.155;
      b.box(skin,0,.393,0,.079,.786,leafWidth);
      b.box(skin,0,1.924,0,.079,.202,leafWidth);
      for(const k of [-1,1])b.box(skin,0,1.305,k*(leafWidth-.0775)/2,.079,1.042,.0775);
      b.shape(frame(gap+.01,1.05,.068,.042),rubber,-side*.041,1.305,0,1,1,1,0,yaw);
      b.box(rubber,-side*.023,1.014,-leaf*(leafWidth/2-.009),.055,2.028,.021);
      if(!japan)b.box(trim,-side*.041,.679,0,.006,.041,leafWidth-.04);
      else{
        b.box(steel,-side*.042,.064,0,.006,.11,leafWidth-.022);
        if(side===1)panes.push([z+(singleLeaf?0:leaf*leafWidth/2),gap-.084,.83,1.78]);
      }
      b.box(0xf6c433,-side*.044,1.919,-leaf*(leafWidth/2-.164),.008,.058,.233);
      if(jr||light)b.box(0xf2b22a,-side*.042,1.007,-leaf*(leafWidth/2-.03),.01,1.96,.019);
      b.finish();
      slide.position.set(side*1.413,0,z+(singleLeaf?0:leaf*leafWidth/2));
      group.add(slide);
      doors.push({slide,side,leaf,base:slide.position.z,travel:leafWidth+.016});
    }
    for(const leaf of [-1,1]){
      const p=z+leaf*(doorWidth/2+.021);
      box(rim,side*1.33,1.028,p,.049,2.056,.052);
      box(rubber,side*1.3,1.023,p,.009,2.046,.014);
      if(light)tube(0x69c94f,side*1.289,1.08,p+leaf*.042,.046,.027,0,Math.PI/2);
    }
    if(jr&&!classic)box(0xf0be39,side*1.135,.007,z,.35,.009,doorWidth);
    box(0xfdbe32,side*1.295,.011,z,.131,.016,doorWidth);
    for(let i=-4;i<=4;i++)box(0x414b51,side*1.293,.021,z+i*doorWidth/10,.112,.005,.051,0,.47);
  }
  const guard=(inset)=>{
    const outline=new T.Shape();
    outline.moveTo(.749,.416);
    outline.quadraticCurveTo(.749,.31,.854,.31);outline.lineTo(1.365,.31);
    outline.lineTo(1.365,1.304);outline.lineTo(1.246,1.304);
    outline.quadraticCurveTo(1.201,1.304,1.152,1.268);
    outline.lineTo(.791,.987);outline.quadraticCurveTo(.749,.953,.749,.87);
    outline.closePath();
    const g=new T.ExtrudeGeometry(outline,{depth:.042,bevelEnabled:true,bevelSize:.007,bevelThickness:.006,bevelSegments:2,curveSegments:4});
    g.translate(0,0,-.021);
    if(inset){g.translate(-1.049,-.802,0);g.scale(.735,.74,1.09);g.translate(1.049,.802,0);}
    return g;
  };
  const wing=modern||keikyu&&!classic?guard(false):null;
  const insert=loop||modernKQ?guard(true):null;
  function partition(side,z,isPoster){
    const high=japan;
    const panel=keikyu?refit?0xdfbdbd:0xe4d2bf:high?0xebeae3:0xd3dce0;
    if(modern||keikyu&&!classic){
      // Sloped, moulded seat-end guards. E235 adds a frosted centre insert.
      shape(wing,panel,0,0,z,1,1,1,0,side===-1?Math.PI:0);
      if(insert)shape(insert,0xbccaca,0,0,z,1,1,1,0,side===-1?Math.PI:0);
      else if(modern)pad(0xf4f3ef,side*1.06,.636,z,.36,.234,.063);
      tube(steel,side*.743,1.282,z,.017,1.66);
      tube(steel,side*.91,.975,z,.016,.344,0,Math.PI/2);
      tube(steel,side*1.08,1.42,z,.016,.91);
      if(modern){
        tube(steel,side*.86,2.226,z,.018,.37,0,-side*.89);
        tube(steel,0,2.19,z,.018,1.48,0,Math.PI/2);
        if(z< -7)tube(0xf1bc32,side*.743,1.407,z,.021,1.10);
      }
      if(isPoster)box(steel,side*1.036,1.203,z,.47,.69,.046);
      return;
    }
    pad(panel,side*1.045,high?.774:.665,z,.565,high?1.009:.72,.063);
    pad(rim,side*1.04,.376,z,.572,.15,.068);
    if(isPoster)box(steel,side*1.036,1.203,z,.47,.69,.046);
    tube(pole,side*.745,1.285,z,.019,1.69);
    tube(pole,side*.745,2.237,z,.019,.225);
    tube(pole,side*(.745+railX)/2,railY,z,.026,.106,0,Math.PI/2);
    tube(pole,side*1.038,high?1.27:1.014,z,.019,.578,0,Math.PI/2);
    if(!high)tube(pole,side*1.318,1.048,z,.022,.154);
    if(airport||key==='c381'){
      tube(pole,side*.745,1.385,z,.022,.72);
      tube(pole,side*.744,1.023,z,.027,.06);
    }
  }
  // Sit on an actual cushion, independently of the unobstructed window view.
  let benchZ,windowZ;
  function mixedBay(side,c){
    if(Math.abs(c-seatZ)<.02)benchZ=c;
    // A three-place bench with a transverse pair backing onto each end.
    box(0x51616a,side*1.061,.207,c,.477,.31,1.4);
    box(rim,side*1.054,.353,c,.573,.051,1.414);
    for(const i of [-1,0,1])shape(seat,fabric,0,0,c+i*.47,1,1,.467,0,side<0?Math.PI:0);
    for(const d of [-1,1]){
      const edge=c+d*.752;
      box(0x536572,side*.906,.205,edge+d*.277,.65,.304,.335);
      box(rim,side*.887,.352,edge+d*.293,.884,.05,.543);
      for(const k of [0,1]){
        const color=side===d?priority:fabric;
        shape(seat,color,side*(.667+k*.441),0,edge+d*1.352,1,1,.438,0,d*Math.PI/2);
      }
      pad(0xd9e2e4,side*.885,.696,edge,.897,.51,.047);
      tube(steel,side*.883,.956,edge,.021,.889,0,Math.PI/2);
      tube(steel,side*.45,.942,edge,.022,1.18);
      tube(steel,side*.571,1.829,edge,.021,.654,0,-side*.39);
      if(hasPosters&&side===1&&Math.abs(edge-dividerZ)<.01)
        box(steel,1.036,1.203,edge,.47,.69,.046);
    }
  }
  function bay(side,a,b){
    const width=b-a,c=(a+b)/2,outer=a< -9||b>9;
    box(wall,side*1.418,sill/2,c,.16,sill,width);
    box(wall,side*1.418,(top+2.08)/2,c,.16,2.08-top,width);
    // Each car has complete end bays; no bench intersects the gangway.
    const count=outer?Math.ceil(width/2.4):
      wenhu?5:width>4?3:jr||light?2:1;
    const pitch=width/count,gap=Math.min(.38,pitch*.19);
    for(let j=0;j<count;j++){
      const z=a+pitch*(j+.5);
      glass(side,z,pitch-gap);
      for(const k of [-1,1])box(wall,side*1.418,(sill+top)/2,z+k*(pitch/2-gap/4),.16,top-sill,gap/2);
    }
    const luggage=airport&&a< -9;
    if(luggage){
      for(const z of [a+.11,b-.11])for(const x of [.74,1.246])tube(steel,side*x,.864,z,.022,1.72);
      for(const y of [.149,.906,1.734]){
        box(shade,side*.985,y,c,.572,.039,width-.17);
        box(trim,side*.706,y+.033,c,.031,.081,width-.16);
      }
      return;
    }
    if((refit||modernKQ)&&outer){
      // Updated 600 and 1501 sets have transverse pairs at the ends.
      const d=Math.sign(c),zc=d*8.05,paint=d<0?0x2e365f:0xa93243;
      box(0x3e4a52,side*.865,.24,zc,.9,.35,1.29);
      box(refit?0x2b9682:0x465677,side*.86,.009,zc-d*.87,1,.01,.61);
      for(const x of [.612,1.095])for(const end of [-1,1]){
        pad(paint,side*x,.449,zc+end*.52,.464,.142,.461);
        pad(paint,side*x,.83,zc+end*.755,.461,.798,.154,.095*end);
        pad(modernKQ?0xdfd6c5:0x514854,side*x,1.121,zc+end*.692,.30,.217,.079,.095*end);
      }
      for(const end of [-1,1]){
        const z=zc+end*.84;
        pad(modernKQ?0xb9b9b8:0xe9e1d7,side*.86,.60,z,.95,.725,.091);
        tube(steel,side*.86,1.305,z,.021,.94,0,Math.PI/2);
        for(const x of [.394,1.31])tube(steel,side*x,1.129,z,.021,.35);
      }
      return;
    }
    if(mixed&&!outer){mixedBay(side,c);return;}
    const start=a+.14,end=b-.14;
    if(a> -9)partition(side,start,hasPosters&&side===1&&Math.abs(start-dividerZ)<.01);
    if(b<9)partition(side,end,false);
    const n=Math.max(1,Math.round((end-start-.069)/(jr?.445:.467)));
    const span=(end-start-.069)/n;
    // Aim through a real pane across the aisle, clear of JR's two grab poles.
    // The independent window camera can sit between cushions or even near a mullion.
    const selected=side===1&&!outer&&seatZ>a&&seatZ<b;
    let target=seatZ;
    if(selected&&rack){
      const pane=jr?0:Math.floor(count/2);
      windowZ=a+pitch*(pane+.5);
      target=windowZ+(jr||dmu?.9:.7);
    }
    box(0x374853,side*1.107,.223,c,.397,.427,width-.318);
    box(0x9eabb1,side*.979,.351,c,.465,.056,width-.306);
    box(shade,side*1.294,.633,c,.044,.505,width-.33);
    for(let i=0;i<n;i++){
      const z=start+.0345+(i+.5)*span;
      if(selected&&(benchZ==null||Math.abs(z-target)<Math.abs(benchZ-target)))benchZ=z;
      const reserved=japan?outer&&a<0:outer||(side===1?i===0:i===n-1);
      const color=reserved?priority:fabric;
      shape(seat,color,0,0,z,1,1,span,0,side<0?Math.PI:0);
      if(modern)cushions.push({side,z,span,reserved});
      if(keikyu&&!classic&&i===Math.floor(n/2))pad(0xdfcab6,side*.97,.561,z-span/2,.385,.177,.046);
      if(padded){
        // Narrow piping on the leading edge and vertical seams in the moquette.
        box(shade,side*.752,.407,z,.007,.012,span*.91);
        for(const d of [-1,1])box(rim,side*1.185,.787,z+d*span*.463,.014,.188,.004,0,0,-side*.3);
      }
    }
    if(!outer&&!classic){
      for(const i of n===7?[2,5]:n>7?[3,n-3]:[Math.floor(n/2)]){
        const z=start+.0345+i*span;
        if(modern){
          tube(steel,side*.746,1.427,z,.017,1.405);
          tube(steel,side*.94,.734,z,.017,.396,0,Math.PI/2);
          tube(steel,side*1.132,.634,z,.017,.20);
        }else tube(pole,side*.746,1.288,z,.016,1.684);
        tube(pole,side*.722,railY,z,.023,.087,0,Math.PI/2);
        if(!modern)tube(pole,side*.746,.455,z,.025,.045);
      }
    }
    if(rack){
      for(let i=0;i<6;i++)tube(steel,side*(.889+i*.079),1.953,c,.009,width-.23,Math.PI/2);
      box(rim,side*.885,1.959,c,.049,.084,width-.226);
      if(!japan)box(trim,side*.859,1.955,c,.007,.031,width-.234);
      for(const z of [start,end])box(rim,side*1.079,1.982,z,.473,.071,.045);
    }
  }
  for(const side of [-1,1]){
    strip(wall,side*1.408,2.236,.151,.338);
    strip(rim,side*1.317,2.081,.038,.027);
    strip(trim,side*1.322,2.351,.027,.026);
    strip(wall,side*1.07,2.345,.498,.1);
    strip(shade,side*.755,2.342,.174,.115);
    strip(0xfffdf2,side*.755,2.276,.145,.026);
    strip(rim,side*.638,2.36,.014,.063);
    for(let i=0;i<5;i++)strip(0x919a99,side*(.22+.042*i),2.388,.018,.008);
    for(let j=-7;j<=7;j++)box(rim,side*.755,2.278,j*1.22,.184,.043,.026);
    tube(pole,side*railX,railY,0,.022,19.12,Math.PI/2);
    for(const z of anchors)tube(steel,side*railX,railY,z,.029,.059,Math.PI/2);
    let a=-9.535;
    for(const z of signZs){
      bay(side,a,z-doorWidth/2);doorPair(side,z);
      a=z+doorWidth/2;
    }
    bay(side,a,9.535);
  }
  let handleGeometry,handle,display,drawSign;
  if(japan){
    // Differentiate the central, ordinary and priority sections of the car.
    for(const d of [-1,1])for(const x of [.701,.78])
      strip(0xe9e8e1,d*x,2.274,.012,.031);
    if(!classic&&!modernKQ&&!refit){
      const x=loop?0x913530:modern?0xad655a:0x4c657b;
      box(x,0,.005,-8.673,1.522,.004,1.62);
      if(loop)for(const z of [-8.53,-8.72,-8.91])box(0xe4d2b5,0,.009,z,.26,.003,.041);
    }
    if(modern){
      const pts=[[-.014,.083],[.014,.083],[.071,-.033],[.065,-.054],[.045,-.056],[-.045,-.056],[-.065,-.054],[-.071,-.033]];
      handleGeometry=new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(([x,y])=>new T.Vector3(x,y,0)),true),24,.011,6,true);
    }
    handle=(p,ring,reserved)=>{
      const color=reserved?strapPriority:strapColor;
      p.box(steel,0,-.021,0,.037,.044,.026);
      p.box(modern?color:reserved?0xe39c34:0xd6c5a2,0,-.113,0,.029,.185,.011);
      p.box(color,0,-.185,0,.044,.054,.023);
      p.shape(handleGeometry||ring,color,0,-.262,0,1,1,1);
    };
    // Original in-car card designs. One shared texture per design.
    if(modern||keikyu&&!classic){
      const scenic=key==='e233chuo'?'高 尾 山':loop?'東 京 散 歩':jr?'東 京 湾':HANEDA?'羽 田 空 港':'品 川 宿';
      const card=document.createElement('canvas');card.width=512;card.height=144;
      const c=card.getContext('2d');
      c.fillStyle=loop?'#d8e7b8':key==='e233chuo'?'#f3dcac':'#badde8';c.fillRect(0,0,512,144);
      c.fillStyle='#fdf7dc';c.beginPath();c.arc(361,50,33,0,Math.PI*2);c.fill();
      for(const i of [0,1]){
        c.fillStyle=i?'#254356':'#557978';c.beginPath();c.moveTo(0,144);
        for(let j=0;j<=32;j++){
          const h=(loop||keikyu)?Math.floor(75*rnd(j+27*i)):32*Math.sin(j*.51+i)+43;
          const y=113-(j<17?0:h)+31*i;
          c.lineTo(j*16,y);c.lineTo(j*16+16,y);
        }
        c.lineTo(512,144);c.fill();
      }
      c.fillStyle='#203442';c.font='bold 45px serif';c.fillText(scenic,13,76,242);
      const map=new T.CanvasTexture(card);map.encoding=T.sRGBEncoding;
      const poster=new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false});
      for(const z of [-5.52,-.71,2.63]){
        const card=new T.Mesh(new T.PlaneGeometry(1.17,.33),poster);
        card.position.set(0,2.12,z);group.add(card);
        box(steel,0,2.292,z,1.208,.018,.023);
        box(rim,0,1.955,z,1.177,.012,.016);
      }
      if(loop)for(const side of [-1,1])for(const z of [-4.8,0,4.8]){
        const card=new T.Mesh(new T.PlaneGeometry(1.032,.288),poster);
        card.position.set(side*1.307,2.208,z);card.rotation.y=-side*Math.PI/2;group.add(card);
        box(rim,side*1.325,2.208,z,.033,.316,1.067);
      }
    }
    if(modern){
      // Two small landscape LCDs over each door. Route guidance stays on
      // the right. The left side is a short, bilingual ride reminder.
      display=board=>{
        for(const side of [-1,1])for(const z of signZs)
          board(side*1.29,2.213,z,-side*Math.PI/2,1.105,.284);
      };
      drawSign=(c,next,side)=>{
        c.fillStyle='#edeee8';c.fillRect(0,0,1024,160);
        c.fillStyle='#172331';c.fillRect(0,0,478,160);c.fillRect(546,0,478,160);
        c.fillStyle='#fff';c.font='bold 48px '+SHARE_FONT;c.textAlign='center';
        c.fillText('足元にご注意',239,73,417);
        c.font='24px sans-serif';c.fillText('Watch your step',239,119);
        c.fillStyle=ROUTE.color||LINE_COLOR[ROUTE.key]||'#29507f';c.fillRect(554,8,462,37);
        c.fillStyle='#f2f3ed';c.fillRect(554,48,462,104);
        c.fillStyle='#132535';c.font='bold 28px '+SHARE_FONT;c.fillText(S.doors?'停車中':'次は',616,91,100);
        c.font='bold 43px '+SHARE_FONT;c.fillText(next.ja||next.name,825,96,292);
        c.font='21px sans-serif';c.fillText(next.en,824,132,289);
        c.fillStyle='#fff';c.font='bold 24px '+SHARE_FONT;c.fillText((next.no||'')+'  '+(side<0?'左側':'右側'),786,35,434);
      };
    }
  }
  if(modern){
    // Separate the fabric of the backrest from the darker seat cushion.
    // Render all of the moquette as two instanced draws, including the red bay.
    const cloth=document.createElement('canvas');cloth.width=512;cloth.height=128;
    const ctx=cloth.getContext('2d');
    for(let i=0;i<2;i++){
      const base=i?'#aa2541':loop?'#69a436':key==='e233chuo'?'#b55f3e':'#3b5ead';
      ctx.fillStyle=base;ctx.fillRect(i*256,0,256,128);
      for(let j=0;j<2500;j++){
        ctx.fillStyle=j%2?'#f7f2d127':'#17162d37';
        ctx.fillRect(i*256+rnd(j)*253,rnd(j+14)*128,1.8,j%8+1);
      }
      if(i)for(let j=-2;j<9;j++){
        ctx.fillStyle='#4e0f253d';ctx.beginPath();ctx.moveTo(j*43,0);ctx.lineTo(j*43+19,0);
        ctx.lineTo(j*43+101,128);ctx.lineTo(j*43+82,128);ctx.fill();
      }
    }
    const map=new T.CanvasTexture(cloth);map.encoding=T.sRGBEncoding;
    const geom=new T.BoxGeometry(1,1,1,3,5,5),p=geom.attributes.position,uv=geom.attributes.uv;
    const colors=[],point=new T.Vector3(),centre=new T.Vector3();
    for(let i=0;i<p.count;i++){
      point.fromBufferAttribute(p,i);centre.copy(point).clampScalar(-.352,.352);
      point.sub(centre).normalize().multiplyScalar(.148).add(centre);
      const {x,y,z}=point;
      const shade=.74+.35*y-.54*z*z;
      colors.push(shade,shade,shade);p.setXYZ(i,x+.17*z*z+.14*y*y,y,z);
      uv.setXY(i,(z+.5)*.5,y+.5);
    }
    geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const fabric=new T.MeshBasicMaterial({map,vertexColors:true,toneMapped:false});
    const matrix=new T.Matrix4();
    for(const priority of [true,false]){
      const points=cushions.filter(q=>q.reserved===priority),shape=geom.clone();
      if(priority)for(let i=0;i<uv.count;i++)shape.attributes.uv.setX(i,uv.getX(i)+.5);
      const row=new T.InstancedMesh(shape,fabric,points.length);
      points.forEach(({side,z,span},i)=>{
        matrix.makeRotationZ(-side*.19).scale(new T.Vector3(.121,.392,span*.986));
        matrix.setPosition(side*1.163,.714,z);row.setMatrixAt(i,matrix);
      });
      row.name=priority?'priority-backrests':'ordinary-backrests';group.add(row);
    }
    geom.dispose();
  }
  wing?.dispose();insert?.dispose();seat.dispose();
  for(const g of frames.values())g.dispose();
  const x=1.034;
  const seated=rack?
    {x,y:1.218,z:benchZ,glassZ:windowZ,yaw:-Math.atan2(x+1.33,benchZ-windowZ-(jr?.3:0)),tilt:-.017}:
    {x,y:1.17,z:benchZ,yaw:-1.34,tilt:-.088};
  return {strapAnchors:anchors,strapX:railX,strapY:railY,strapColor,strapPriority,
    handleGeometry,handle,panes,isPriority:japan?z=>z<-7.9:undefined,
    display,drawSign,doorScreens:!!display,doorZ,seatZ,benchZ,seated,eyeX:.21,eyeY:1.31,signZs,dividerZ};
}
