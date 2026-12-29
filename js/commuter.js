/* Longitudinal passenger saloons. Bay lengths are adapted to the game's shared
   19.2 m shell. Use the selected car, including when chosen from a metro guide. */
'use strict';

export function buildCommuterInterior({T,group,batch,box,tube,shape,pad,strip,steel,rubber,warm,doors,hasPosters,anchors,railX,railY}){
  const key=TRAIN.key;
  // The same EMU800 runs on the Hualien line and on electrified branch trips.
  const dmu=key==='dr1000',tra=key.startsWith('emu')||dmu,airport=key==='ap1000';
  const jr=!!ROUTE.tokyoJR||ROUTE.key==='keiyo',keikyu=key.startsWith('kk'),enoden=ROUTE.key==='enoden';
  const vintage=key==='e300'||key==='e10',classic=key==='k201'||key==='k205'||key==='kk800';
  const light=key==='danhai'||key==='ankeng',wenhu=key==='c370',medium=key==='medium';
  const circular=ROUTE.metro==='y',japan=jr||enoden||keikyu;
  const rack=tra||japan;
  // EMU800 uses the all-longitudinal second batch. EMU500 uses the green trim.
  // Taipei has both layouts within individual fleets. Show representative
  // mixed bays for the 301 / 381 and the longitudinal refit for the 321 / 371.
  const mixed=key==='c301'||key==='c381';
  const [fabric,priority,trim]=({
    emu500:[0x347465,0x636ba1,0x476860], emu800:[0x3577b9,0x78568d,0x2b5e97],
    emu900:[0x8bbcd2,0xe5a2b7,0x657884],dr1000:[0x3f7f6d,0x6b6a9a,0x5d7a70], ap1000:[0x3699ce,0x563b85,0x2075ab],
    e235:[0x89b843,0xb75646,0x6eae30],e233chuo:[0xcf643c,0xa24f4e,0xd77333],
    e233:[0x304c8c,0xa3425a,0x436598],k209:[0x485d90,0xa04759,0x40678a],
    k201:[0x9e5054,0x50608c,0x9c7763],k205:[0x416998,0x98506c,0x668093],
    kk1000:[0xac4353,0x627a9b,0x9c343c],kk600:[0x9c3546,0x5a7390,0x8c3039],
    kk800:[0x984449,0x666f87,0x9c4b3e],
    e1000:[0x9a4953,0x73707e,0x784939],e300:[0x456b5b,0x707288,0x70513d],
    e10:[0x71554a,0x67547c,0x855c3e],e500:[0x498993,0x706381,0x39868b],
    danhai:[0x59c1d7,0x265889,0x2da7c3],ankeng:[0xe7ad41,0x865546,0xd49e40],
    c370:[0x65adc4,0x23487c,0x497e9e],c301:[0x73b9bb,0x214c87,0x688c98],
    c321:[0x77bccc,0x254d89,0x668b9a],c371:[0x79bfca,0x255184,0x6299b2]
  })[key]||(circular?[0xf9ca3d,0x284881,0xeeba24]:[0x74c5d7,0x204982,0x347fa9]);
  const wall=vintage?0xe6d2a8:classic||enoden?0xefe3ce:tra?0xe6e6e2:0xeff1ee;
  const rim=vintage?0x936a47:0xa6b4bc;
  const pole=circular?0xedae19:steel,shade=0x58656e;
  const signZs=enoden||wenhu||dmu?[-5.6,5.6]:tra||airport||medium||(keikyu&&!classic)?[-6.3,0,6.3]:[-7.2,-2.4,2.4,7.2];
  const doorZ=signZs.at(-1);
  const singleLeaf=key==='kk800';
  const doorWidth=singleLeaf?1:tra?1.2:japan?1.3:1.44;
  // Frame the view between the grab poles, clear of the window mullions.
  const seatZ=enoden||dmu?2.2:wenhu?2.18:signZs.length===3?3.15:mixed?4.8:jr?4.43:light?4.08:4.33;
  const dividerZ=mixed?4.8-.752:signZs.at(-2)+doorWidth/2+.14;
  const sill=light?.83:jr?.99:.946,top=light?2.012:tra?1.815:1.91;
  const strapColor=circular?0xf9ca37:key==='e235'?0x5c6261:0xf1efe1;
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
    const h=top-sill,y=(top+sill)/2,rad=vintage?.027:light?.125:.091;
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
    if(vintage||classic){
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
      const skin=vintage?0xb9895e:jr?0xbbc2c3:tra?0xc7cdd0:0xd3dadd;
      const gap=leafWidth-.155;
      b.box(skin,0,.393,0,.079,.786,leafWidth);
      b.box(skin,0,1.924,0,.079,.202,leafWidth);
      for(const k of [-1,1])b.box(skin,0,1.305,k*(leafWidth-.0775)/2,.079,1.042,.0775);
      b.shape(frame(gap+.01,1.05,.068,.042),rubber,-side*.041,1.305,0,1,1,1,0,yaw);
      b.box(rubber,-side*.023,1.014,-leaf*(leafWidth/2-.009),.055,2.028,.021);
      b.box(trim,-side*.041,.679,0,.006,.041,leafWidth-.04);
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
    box(0xfdbe32,side*1.295,.011,z,.131,.016,doorWidth);
    for(let i=-4;i<=4;i++)box(0x414b51,side*1.293,.021,z+i*doorWidth/10,.112,.005,.051,0,.47);
  }
  function partition(side,z,isPoster){
    const high=japan&&!vintage;
    const panel=high?0xebeae3:vintage?trim:0xd3dce0;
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
    const count=enoden?Math.max(1,Math.round(width/1.12)):outer?Math.ceil(width/2.4):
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
      const pane=jr?0:Math.floor(count/2)+(enoden?1:0);
      windowZ=a+pitch*(pane+.5);
      target=windowZ+(enoden?1.05:jr||dmu?.9:.7);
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
      if(padded){
        // Narrow piping on the leading edge and vertical seams in the moquette.
        box(shade,side*.752,.407,z,.007,.012,span*.91);
        for(const d of [-1,1])box(rim,side*1.185,.787,z+d*span*.463,.014,.188,.004,0,0,-side*.3);
      }
    }
    if(!outer&&!enoden&&!classic){
      for(const i of n===7?[2,5]:n>7?[3,n-3]:[Math.floor(n/2)]){
        const z=start+.0345+i*span;
        tube(pole,side*.746,1.288,z,.016,1.684);
        tube(pole,side*.722,railY,z,.023,.087,0,Math.PI/2);
        tube(pole,side*.746,.455,z,.025,.045);
      }
    }
    if(rack){
      for(let i=0;i<6;i++)tube(steel,side*(.889+i*.079),1.953,c,.009,width-.23,Math.PI/2);
      box(rim,side*.885,1.959,c,.049,.084,width-.226);
      box(trim,side*.859,1.955,c,.007,.031,width-.234);
      for(const z of [start,end])box(rim,side*1.079,1.982,z,.473,.071,.045);
    }
  }
  for(const side of [-1,1]){
    strip(wall,side*1.408,2.236,.151,.338);
    strip(rim,side*1.317,2.081,.038,.027);
    strip(trim,side*1.322,2.351,.027,.026);
    strip(wall,side*1.07,2.345,.498,.1);
    strip(shade,side*.755,2.342,.174,.115);
    strip(vintage?warm:0xfffdf2,side*.755,2.276,.145,.026);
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
  seat.dispose();
  for(const g of frames.values())g.dispose();
  const x=1.034;
  const seated=rack?
    {x,y:1.218,z:benchZ,glassZ:windowZ,yaw:-Math.atan2(x+1.33,benchZ-windowZ-(jr?.3:0)),tilt:-.017}:
    {x,y:1.17,z:benchZ,yaw:-1.34,tilt:-.088};
  return {strapAnchors:anchors,strapX:railX,strapY:railY,strapColor,strapPriority,
    doorZ,seatZ,benchZ,seated,eyeX:.21,eyeY:1.31,signZs,dividerZ};
}
