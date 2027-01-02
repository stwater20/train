/* Longitudinal passenger saloons. Bay lengths are adapted to the game's shared
   19.2 m shell. Use the selected car, including when chosen from a metro guide. */
'use strict';

export function buildCommuterInterior({T,group,batch,box,tube,shape,pad,strip,steel,rubber,doors,hasPosters,anchors,railX,railY}){
  const key=TRAIN.key;
  // The same EMU800 runs on the Hualien line and on electrified branch trips.
  const dmu=key==='dr1000',tra=key.startsWith('emu')||dmu,airport=key==='ap1000';
  const jr=!!ROUTE.tokyoJR||ROUTE.key==='keiyo',keikyu=key.startsWith('kk');
  const classic=key==='k201'||key==='k205'||key==='kk800';
  const light=key==='urbos'||key==='danhai'||key==='ankeng',wenhu=key==='c370',medium=key==='medium';
  const circular=ROUTE.metro==='y',japan=jr||keikyu;
  const rack=tra||japan;
  const loop=key==='e235',modern=loop||key.startsWith('e233'),refit=key==='kk600';
  const panes=[],cushions=[],stanchions=[];
  const modernKQ=key==='kk1000';
  // Blue-faced first generation. Later yellow-faced trains use longitudinal seating.
  const smile=key==='emu800';
  // Taipei has both layouts within individual fleets. Show representative
  // mixed bays for the 301 / 381 and the longitudinal refit for the 321 / 371.
  const mixed=key==='c301'||key==='c381';
  const [fabric,priority,trim]=({
    emu500:[0x347465,0x636ba1,0x476860], emu800:[0x8599cb,0xba6389,0x3656a4],
    emu900:[0x8bbcd2,0xe5a2b7,0x657884],dr1000:[0x3f7f6d,0x6b6a9a,0x5d7a70], ap1000:[0x3699ce,0x563b85,0x2075ab],
    e235:[0x565c65,0x4a4c56,0x81b144],e233chuo:[0x60443b,0x413c3b,0xd77333],
    e233:[0x273965,0x413c3b,0xbf2748],k209:[0x485d90,0xa04759,0x40678a],
    k201:[0x9e5054,0x50608c,0x9c7763],k205:[0x416998,0x98506c,0x668093],
    kk1000:[0xac4353,0x627a9b,0x9c343c],kk600:[0x9c3546,0x5a7390,0x8c3039],
    kk800:[0x984449,0x666f87,0x9c4b3e],
    urbos:[0x77bfa3,0x576daf,0x66a72f],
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
  const seatZ=smile?4.14:dmu?2.2:wenhu?2.18:signZs.length===3?3.15:mixed?4.8:jr?4.43:light?4.08:4.33;
  const dividerZ=mixed?4.8-.752:signZs.at(-2)+doorWidth/2+.14;
  const sill=smile?1.038:light?.83:jr?.99:.946,top=light?2.012:tra?1.815:1.91;
  const strapColor=circular?0xf9ca37:loop?0x6eae35:modern?0x20232b:0xf1efe1;
  const strapPriority=smile?0xffcf22:circular?0xf5bf21:0xffb54a;

  // A moulded bucket or padded bench, with a raised lip, curved lumbar support
  // and a shallow depression across the cushion. Mirror by rotating, not scaling.
  const padded=rack||airport;
  const profile=new T.Shape();
  if(!smile){
    profile.moveTo(.747,.389);
    profile.lineTo(.758,.443);
    profile.quadraticCurveTo(.763,.476,.833,.471);
    profile.lineTo(1.103,.443);
    profile.quadraticCurveTo(1.166,.445,1.159,.527);
    profile.quadraticCurveTo(1.138,.66,1.237,.894);
    profile.quadraticCurveTo(1.249,.926,1.286,.918);
    profile.lineTo(1.308,.902);profile.lineTo(1.267,.416);
    profile.lineTo(1.23,.372);profile.lineTo(.79,.372);profile.closePath();
  }else{
    // Taller upholstered backs on the original EMU800 have a distinct lumbar roll.
    profile.moveTo(.774,.346);profile.quadraticCurveTo(.739,.364,.754,.426);
    profile.quadraticCurveTo(.763,.474,.824,.474);profile.lineTo(1.077,.453);
    profile.quadraticCurveTo(1.155,.449,1.144,.509);
    profile.quadraticCurveTo(1.093,.654,1.202,.983);
    profile.quadraticCurveTo(1.219,1.048,1.291,1.015);
    profile.lineTo(1.31,.995);profile.lineTo(1.268,.381);
    profile.lineTo(1.219,.336);profile.closePath();
  }
  // Sweep intermediate sections across each cushion to retain its actual dip.
  const seats=[];
  const seat=japan?new T.ExtrudeGeometry(profile,{depth:.92,bevelEnabled:true,bevelSize:.011,bevelThickness:.03,bevelSegments:2,curveSegments:4}):null;
  if(seat){
    seat.translate(0,0,-.46);
    const pos=seat.attributes.position;
    for(let i=0;i<pos.count;i++){
      const u=pos.getZ(i)*2,v=pos.getY(i);
      pos.setY(i,v+.013*u*u);
      if(v>.54)pos.setX(i,pos.getX(i)-.018*u*u);
    }
    seat.computeVertexNormals();
  }
  function chair(c,x,z,width,yaw){
    if(japan)shape(seat,c,x,0,z,1,1,width,0,yaw);
    else seats.push({c,x,z,width,yaw});
  }
  function buildBench(){
    if(!seats.length)return;
    const cloth=padded,vertices=[],tints=[],uv=[],indices=[];
    const rows=profile.getPoints(6);
    if(rows[0].equals(rows.at(-1)))rows.pop();
    const n=rows.length,arc=[0];
    for(let j=1;j<n;j++)arc.push(arc[j-1]+rows[j].distanceTo(rows[j-1]));
    const slices=[-.491,-.485,-.465,-.432,-.357,-.21,0,.21,.357,.432,.465,.485,.491];
    const bell=v=>Math.exp(-v*v);
    for(const [i,z] of slices.entries()){
      const u=z*2,r=u*u,edge=Math.abs(u);
      const seam=Math.max(0,(edge-.93)/.052);
      for(let j=0;j<n;j++){
        const {x,y}=rows[j];
        const back=Math.max(0,Math.min(1,(y-.48)/.19));
        const pan=1-Math.min(1,Math.max(0,(y-.43)/.13));
        const lip=(cloth?.014:.023)*r;
        const radius=.011*seam*seam;
        vertices.push(x-(cloth?.022:.035)*r*back+radius*back,
          y+lip*(pan+.24*back)-radius,z);
        // Piping catches the ceiling lights. Reduce fill at seat gaps,
        // beneath the window ledge and inside the seat/back junction.
        const join=bell((x-1.142)/.082)*bell((y-.488)/.101);
        const bevel=bell((edge-.925)/.043);
        const sheen=bell((y-.852+.035*r)/.062)*back;
        const front=bell((x-.804)/.091)*pan;
        const ambient=.93+.08*back+.06*pan-.48*join-.14*r-.43*seam;
        const grain=smile?.86+.25*bell((y-.94)/.07)+.09*bell((x-.87)/.068):1;
        const l=(ambient+.37*bevel+(cloth?.27:.52)*sheen+.28*front)*grain
          *(y<.421?.61:1)*(y>(smile?1.004:.899)?.82:1);
        tints.push(l,l,l);
        // Keep the weave continuous around the lumbar roll, with plain
        // piping at the crown. Don't wrap a second motif onto the headrest.
        if(cloth)uv.push(z+.5,smile?Math.min(.998,arc[j]/1.24):arc[j]*.93);
        if(i>0){
          const a=i*n+j,b=i*n+(j+1)%n;
          indices.push(a-n,a,b,a-n,b,b-n);
        }
      }
    }
    const far=(slices.length-1)*n;
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(rows,[]))indices.push(a,c,b,a+far,b+far,c+far);
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geom.setAttribute('color',new T.Float32BufferAttribute(tints,3));
    if(cloth)geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geom.setIndex(indices);
    let map=null;
    if(cloth){
      const canvas=document.createElement('canvas');canvas.width=256;canvas.height=512;
      const ctx=canvas.getContext('2d');
      ctx.fillStyle='#f0f0f0';ctx.fillRect(0,0,256,512);
      if(smile){
        // Short, alternating weft strokes on an indigo ground. A low
        // contrast rib runs over the bolsters and around the front lip.
        ctx.fillStyle='#748495';ctx.fillRect(0,0,256,512);
        ctx.save();ctx.beginPath();ctx.roundRect(32,111,192,309,12);ctx.clip();
        ctx.fillStyle='#745f95';ctx.fillRect(0,0,256,512);
        for(let j=0;j<12;j++)for(let k=0;k<6;k++){
          const id=78+57*j+k,x=18+k*37+10*rnd(id),y=94+j*29+rnd(id+52)*10;
          ctx.save();ctx.translate(x,y);if((j+k)%2)ctx.rotate(Math.PI/2);
          for(let n=0;n<5;n++){
            const f=n+9*id;
            ctx.fillStyle=['#ddd9dc','#998ea8','#bcb8ba','#534c72'][Math.floor(rnd(f)*4)];
            ctx.fillRect(rnd(f+923)*6-16,n*4-10,17+13*rnd(f+36),2.8);
          }
          ctx.restore();
        }
        ctx.restore();
        for(let y=0;y<512;y+=3){
          ctx.fillStyle='#182b454a';ctx.fillRect(0,y,256,1);
          ctx.fillStyle='#b0bbcd55';ctx.fillRect(0,y+1,256,1);
        }
      }
      for(let i=0;i<9600;i++){
        ctx.fillStyle=i%2?(smile?'#efefef3c':'#ffffff78'):'#191e2318';
        ctx.fillRect(256*rnd(329+i),512*rnd(i+741),1+2*rnd(i+32),1+4*rnd(i+98));
      }
      for(let j=0;j<512;j+=3){ctx.fillStyle='#4d536414';ctx.fillRect(0,j,256,1);}
      for(const x of [14,241]){
        ctx.fillStyle='#2831434d';ctx.fillRect(x,0,1.5,512);
        ctx.fillStyle='#ffffffa6';
        for(let j=0;j<512;j+=6)ctx.fillRect(x-1,j,1.2,3.8);
      }
      map=new T.CanvasTexture(canvas);map.encoding=T.sRGBEncoding;map.wrapT=T.RepeatWrapping;
    }
    const mat=new T.MeshBasicMaterial({map,vertexColors:true,toneMapped:false,fog:false});
    const row=new T.InstancedMesh(geom,mat,seats.length),matrix=new T.Matrix4();
    seats.forEach(({c,x,z,width,yaw},i)=>{
      matrix.makeRotationY(yaw).scale(new T.Vector3(1,1,width));matrix.setPosition(x,0,z);
      row.setMatrixAt(i,matrix);row.setColorAt(i,new T.Color(c));
    });
    row.name='commuter-seat-shells';row.frustumCulled=false;group.add(row);
  }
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
    if(side===1)panes.push([z,w-.102,sill+.052,top-.052]);
    const h=top-sill,y=(top+sill)/2,rad=light?.125:.091;
    for(const [x,c,t] of [[1.326,rim,.028],[1.337,rubber,.052]]){
      shape(frame(w,h,rad,t),c,side*x,y,z,1,1,1,0,-side*Math.PI/2);
    }
    pad(rim,side*1.297,sill+.004,z,.096,.036,w+.035);
    if(smile){
      // Line the reveal to the outside skin. Otherwise the white shell
      // bleeds through the corners of the black gasket at oblique angles.
      shape(frame(w,h,rad,.018),0x1a2226,side*1.486,y,z,1,1,1,0,-side*Math.PI/2);
      for(const d of [-1,1]){
        box(0x555f63,side*1.415,y,z+d*(w*.5-.009),.157,h,.019);
        box(0x697278,side*1.415,y+d*(h*.5-.009),z,.157,.019,w-.03);
      }
    }
    box(0xf3f4ec,side*1.284,sill+.024,z,.065,.008,w);
    // Recess the pane between a bright metal lip and a soft inner gasket.
    if(!japan)for(const d of [-1,1]){
      box(0x73818a,side*1.313,y,z+d*(w/2-.012),.025,h-.021,.015);
      box(0xd7dcdb,side*1.298,y,z+d*(w/2-.005),.021,h-.039,.016);
      box(0x96a3a6,side*1.31,y+d*(h/2-.009),z,.023,.014,w-.023);
    }
    if(japan){
      box(0x788184,side*1.296,sill-.027,z,.071,.011,w);
      for(const d of [-1,1]){
        box(0x727e81,side*1.319,y,z+d*(w*.5-.012),.022,h-.015,.016);
        box(0xe6ebea,side*1.301,y,z+d*(w*.5-.021),.012,h-.032,.011);
      }
    }
    if(tra||jr&&!classic){
      const drop=.054+(z<-1&&z>-6?.125:0);
      box(0xd9d7ce,side*1.305,top-drop*.5,z,.02,drop,w-.046);
      box(shade,side*1.294,top-drop,z,.025,.019,w-.049);
      if(smile){
        box(0xf0efe9,side*1.274,top-drop+.01,z,.021,.011,w-.055);
        box(0xb8bdc2,side*1.262,top-drop-.01,z,.04,.026,.13);
        box(0x434952,side*1.241,top-drop-.01,z,.008,.01,.079);
        box(0xd5dadb,side*1.318,.698,z,.044,.012,w);
        box(0x67757a,side*1.319,.093,z,.04,.17,w);
        for(const d of [-1,1])box(0xa9afb2,side*1.31,.474,z+d*(w/2-.026),.046,.936,.011);
      }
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
      const skin=modern?0xeeeef0:jr?0xbbc2c3:smile?0xffffff:tra?0xc7cdd0:0xd3dadd;
      const gap=leafWidth-.155;
      b.box(skin,0,.393,0,.079,.786,leafWidth);
      b.box(skin,0,1.924,0,.079,.202,leafWidth);
      for(const k of [-1,1])b.box(skin,0,1.305,k*(leafWidth-.0775)/2,.079,1.042,.0775);
      b.shape(frame(gap+.01,1.05,.068,.042),rubber,-side*.041,1.305,0,1,1,1,0,yaw);
      b.box(rubber,-side*.023,1.014,-leaf*(leafWidth/2-.009),.055,2.028,.021);
      if(smile){
        b.box(0x758285,-side*.042,.036,0,.006,.058,leafWidth-.018);
        for(const d of [-1,1])b.box(0xe7e8e3,-side*.042,1.281,d*(gap*.5+.015),.004,1.028,.007);
      }else if(!japan)b.box(trim,-side*.041,.679,0,.006,.041,leafWidth-.04);
      else b.box(steel,-side*.042,.064,0,.006,.11,leafWidth-.022);
      if(side===1)panes.push([z+(singleLeaf?0:leaf*leafWidth/2),gap-.084,.83,1.78]);
      if(!smile)b.box(0xf6c433,-side*.044,1.919,-leaf*(leafWidth/2-.164),.008,.058,.233);
      if(jr||light)b.box(0xf2b22a,-side*.042,1.007,-leaf*(leafWidth/2-.03),.01,1.96,.019);
      const mesh=b.finish();
      if(smile)smileKit.doorSkin(mesh,side,leafWidth);
      slide.position.set(side*1.413,0,z+(singleLeaf?0:leaf*leafWidth/2));
      group.add(slide);
      doors.push({slide,side,leaf,base:slide.position.z,travel:leafWidth+.016});
    }
    for(const leaf of [-1,1]){
      const p=z+leaf*(doorWidth/2+.021);
      box(rim,side*1.33,1.028,p,.049,2.056,.052);
      box(rubber,side*1.3,1.023,p,.009,2.046,.014);
      if(smile){
        tube(steel,side*1.254,.78,p,.012,1.08);
        for(const y of [.24,1.32])tube(steel,side*1.288,y,p,.018,.082,0,Math.PI/2);
      }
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
      if(insert)shape(insert,loop?0xaab9b0:0xbccaca,0,0,z,1,1,1,0,side===-1?Math.PI:0);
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
    for(const i of [-1,0,1])chair(fabric,0,c+i*.47,.467,side<0?Math.PI:0);
    for(const d of [-1,1]){
      const edge=c+d*.752;
      box(0x536572,side*.906,.205,edge+d*.277,.65,.304,.335);
      box(rim,side*.887,.352,edge+d*.293,.884,.05,.543);
      for(const k of [0,1]){
        const color=side===d?priority:fabric;
        chair(color,side*(.667+k*.441),edge+d*1.352,.438,d*Math.PI/2);
      }
      pad(0xd9e2e4,side*.885,.696,edge,.897,.51,.047);
      tube(steel,side*.883,.956,edge,.021,.889,0,Math.PI/2);
      tube(steel,side*.45,.942,edge,.022,1.18);
      tube(steel,side*.571,1.829,edge,.021,.654,0,-side*.39);
      if(hasPosters&&side===1&&Math.abs(edge-dividerZ)<.01)
        box(steel,1.036,1.203,edge,.47,.69,.046);
    }
  }
  // Blue-front first generation, regular intermediate car. Opposed pairs
  // sit at a mullion with a sideways bench at each adjacent doorway.
  function bay800(side,a,b,outer){
    const sign=Math.sign(a+b),width=b-a,c=(a+b)*.5;
    const center=outer?c+sign*.403:c;
    const panes=outer?[[center,1.475]]:[[c-.975,1.596],[c+.975,1.596]];
    let start=a;
    for(const [z,w] of panes){
      const space=z-w*.5-start;
      if(space>0)box(wall,side*1.418,(top+sill)*.5,start+space*.5,.16,top-sill,space);
      glass(side,z,w);start=z+w*.5;
    }
    box(wall,side*1.418,(top+sill)*.5,(start+b)*.5,.16,top-sill,b-start);
    // Two transverse pairs share a plinth. The shoulder grip projects just
    // past the aisle edge. Each complete row uses the same upholstered shell.
    smileKit.shadow(side,center,.583,.622);
    box(0x252d33,side*.894,.152,center,.747,.293,.644);
    box(0x404953,side*.894,.211,center,.749,.203,.657);
    for(let k=0;k<5;k++)box(0x1e242b,side*.518,.153+k*.029,center,.017,.011,.443);
    for(const d of [-1,1])box(0x818787,side*.514,.215,center+d*.286,.022,.185,.019);
    box(0x6a777a,side*.86,.317,center,.937,.052,.979);
    box(0x111e34,side*.86,.344,center,.93,.033,.996);
    for(const facing of [-1,1])for(const x of [.641,1.097])
      chair(fabric,side*x,center-facing*1.319,.455,-facing*Math.PI/2);
    smileKit.shoulder(side,center);
    for(const d of outer?[-sign]:[-1,1]){
      const z=(d<0?a:b)-d*.65;
      const reserved=outer||(sign===side&&d===-sign);
      const tone=reserved?priority:fabric;
      const stop=z+d*.508;
      for(const k of [-1,1])chair(tone,0,z+k*.228,.454,side<0?Math.PI:0);
      if(!outer&&sign>0&&d>0){
        benchZ=z-.228;
        windowZ=c+.975;
      }
      smileKit.shadow(side,z,.81,.902);
      box(0x37454a,side*1.109,.169,z,.426,.321,.909);
      box(0x737d81,side*.889,.196,z,.017,.266,.901);
      box(0x242834,side*1.025,.318,z,.545,.042,.918);
      if(reserved){
        smileKit.priorityFloor(side,z);
        box(0x0e6953,side*.876,.163,z,.012,.099,.171);
        box(0xf6f4ef,side*.866,.163,z,.01,.042,.074);
        smileKit.priority(side,z);
      }
      smileKit.guard(side,stop,z,d,reserved);
      if(hasPosters&&side===1&&Math.abs(stop-dividerZ)<.012)
        box(steel,1.036,1.203,stop,.47,.69,.046);
    }
    for(let j=0;j<7;j++)tube(steel,side*(.913+j*.066),1.93,c,.009,width-.239,Math.PI/2);
    box(0xc1c5cc,side*.887,1.931,c,.069,.068,width-.23);
    box(trim,side*.849,1.937,c,.009,.049,width-.235);
    box(0x263c66,side*.851,1.903,c,.012,.016,width-.23);
    for(const z of [a+.134,center,b-.134]){
      box(0xa0a8a9,side*1.08,1.907,z,.424,.035,.038);
      tube(steel,side*1.088,2.001,z,.014,.46,0,side*1.194);
    }
  }
  function bay(side,a,b){
    const width=b-a,c=(a+b)/2,outer=a< -9||b>9;
    box(wall,side*1.418,sill/2,c,.16,sill,width);
    box(wall,side*1.418,(top+2.08)/2,c,.16,2.08-top,width);
    // Each car has complete end bays; no bench intersects the gangway.
    if(smile){bay800(side,a,b,outer);return;}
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
      const reserved=japan?outer&&(loop||a<0):outer||(side===1?i===0:i===n-1);
      const color=reserved?priority:fabric;
      chair(color,0,z,span,side<0?Math.PI:0);
      if(japan)cushions.push({side,z,span,reserved});
      if(keikyu&&!classic&&i===Math.floor(n/2))pad(0xdfcab6,side*.97,.561,z-span/2,.385,.177,.046);
      if(japan){
        // Narrow piping on the leading edge and vertical seams in the moquette.
        box(shade,side*.752,.407,z,.007,.012,span*.91);
        for(const d of [-1,1])box(rim,side*1.185,.787,z+d*span*.463,.014,.188,.004,0,0,-side*.3);
      }
    }
    if(!outer&&!classic){
      for(const i of n===7?[2,5]:n>7?[3,n-3]:[Math.floor(n/2)]){
        const z=start+.0345+i*span;
        if(modern){
          stanchions.push({side,z});
        }else tube(pole,side*.746,1.288,z,.016,1.684);
        tube(pole,side*.722,railY,z,.023,.087,0,Math.PI/2);
        if(!modern)tube(pole,side*.746,.455,z,.025,.045);
      }
    }
    if(!japan){
      for(let i=0;i<4;i++)box(shade,side*.897,.17+i*.034,c,.037,.016,width-.35);
      box(0x1b2f39,side*.832,.346,c,.207,.052,width-.339);
      box(0xc2cbcb,side*.806,.367,c,.171,.028,width-.352);
    }
    if(rack){
      if(japan){
        // A dark return under the cushion and a slotted heater grille.
        box(0x273033,side*.898,.216,c,.027,.24,width-.325);
        for(let i=0;i<5;i++)box(0x546067,side*.881,.17+i*.031,c,.012,.008,width-.349);
        box(0x1a2831,side*.805,.339,c,.069,.026,width-.337);
      }
      for(let i=0;i<6;i++)tube(steel,side*(.889+i*.079),1.953,c,.009,width-.23,Math.PI/2);
      box(rim,side*.885,1.959,c,.049,.084,width-.226);
      if(!japan)box(trim,side*.859,1.955,c,.007,.031,width-.234);
      for(const z of [start,end])box(rim,side*1.079,1.982,z,.473,.071,.045);
    }
  }
  const smileKit=smile?emu800Fixtures({T,group,box,tube,shape,pad,strip,steel,signZs,anchors,railX,railY}):null;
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
    for(const z of smileKit?.anchors??anchors)tube(steel,side*railX,railY,z,.029,.059,Math.PI/2);
    let a=-9.535;
    for(const z of signZs){
      bay(side,a,z-doorWidth/2);doorPair(side,z);
      a=z+doorWidth/2;
    }
    bay(side,a,9.535);
  }
  let handleGeometry,handle,display,drawSign;
  if(japan){
    if(stanchions.length){
      // The arm rest curves out from the sill, then bends upward into the rack.
      const path=[[1.252,.944],[1.025,.918],[.851,.934],[.759,1.027],[.753,1.245],
        [.837,1.72],[.887,1.94],[.846,2.04],[.687,2.13]];
      const g=new T.TubeGeometry(new T.CatmullRomCurve3(path.map(([x,y])=>new T.Vector3(x,y,0))),23,.017,12);
      const tones=[],n=g.attributes.normal;
      for(let i=0;i<n.count;i++){
        const t=.23+.71*Math.pow(Math.abs(n.getZ(i)),9)+.11*n.getY(i);
        tones.push(t*.94,t*.98,t);
      }
      g.setAttribute('color',new T.Float32BufferAttribute(tones,3));
      const m=new T.InstancedMesh(g,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),stanchions.length);
      const transform=new T.Matrix4();
      stanchions.forEach(({side,z},i)=>m.setMatrixAt(i,transform.makeRotationY(side<0?Math.PI:0).setPosition(0,0,z)));
      group.add(m);
    }
    // Differentiate the central, ordinary and priority sections of the car.
    for(const d of [-1,1])for(const x of [.701,.78])
      strip(0xe9e8e1,d*x,2.274,.012,.031);
    if(!classic&&!modernKQ&&!refit){
      const x=loop?0x913530:modern?0xad655a:0x4c657b;
      for(const d of (loop?[-1,1]:[-1])){
        box(x,0,.005,d*8.673,1.522,.004,1.62);
        if(loop)for(const z of [8.53,8.72,8.91])box(0xe4d2b5,0,.009,z*d,.26,.003,.041);
      }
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
    if(modern||keikyu&&!classic){
      // Three house designs share a single atlas. Give both sides of a
      // hanging card their own UVs so text reads correctly in either direction.
      const scenic=key==='e233chuo'?'高尾山':loop?'東京散歩':jr?'東京湾':HANEDA?'羽田空港':'品川宿';
      const card=document.createElement('canvas');card.width=512;card.height=512;
      const c=card.getContext('2d');
      for(let i=0;i<3;i++){
        c.save();c.translate(0,168*i);
        c.fillStyle=['#f3ebd5','#23394a','#8d3e36'][i];c.fillRect(0,0,512,168);
        c.fillStyle=['#cd654a','#ffd988','#f3e6ca'][i];c.beginPath();c.arc(384,68,44,0,Math.PI*2);c.fill();
        if(i===0){
          for(let layer=0;layer<2;layer++){
            c.fillStyle=layer?'#264b50':'#658584';
            for(let j=0;j<23;j++){
              const h=32+rnd(j+27*layer)*53-24*layer;
              c.fillRect(245+j*12,168-h,13,h);
            }
          }
        }else if(i===1){
          c.fillStyle='#8ea69b';
          for(let j=0;j<47;j++)c.fillRect(250+rnd(j*21)*240,rnd(j*33+8)*155,2,2);
          for(let j=0;j<14;j++){
            c.fillStyle=j%2?'#244953':'#39606d';
            c.fillRect(246,110+j*4,266,4);
            c.fillStyle='#ffdfaa';c.fillRect(353+rnd(j)*43,110+j*4,21,2);
          }
        }else{
          for(let j=0;j<18;j++){
            c.fillStyle=j%2?'#263f50':'#4e6764';
            c.beginPath();c.moveTo(235+j*17,168);c.lineTo(253+j*17,62+rnd(j)*81);c.lineTo(277+j*17,168);c.fill();
          }
        }
        c.fillStyle=i?'#fffae9':'#203442';c.font='bold 16px sans-serif';
        c.fillText(['WEEKEND  /  01','NIGHT  /  02','TRAVEL  /  03'][i],24,38);
        c.font='bold 43px serif';c.fillText([scenic,'夜の水辺','季節の旅'][i],23,98,218);
        c.font='18px serif';c.fillText(['電車で出かけよう','街の灯を訪ねて','小さな駅から'][i],25,136);
        c.restore();
      }
      const map=new T.CanvasTexture(card);map.encoding=T.sRGBEncoding;
      const pos=[],uv=[],idx=[];
      function print(i,x,z,w,h,y,yaw){
        const k=pos.length/3;
        for(const [u,v] of [[0,0],[1,0],[0,1],[1,1]]){
          pos.push(x+(u-.5)*w*Math.cos(yaw),y+(v-.5)*h,z-(u-.5)*w*Math.sin(yaw));
          uv.push(.009+u*.982,1-(168*i+164-v*160)/512);
        }
        idx.push(k,k+1,k+2,k+2,k+1,k+3);
      }
      for(const [i,z] of [-5.52,-.71,2.13].entries()){
        print(i,0,z,1.17,.33,2.12,0);print((i+1)%3,0,z,1.17,.33,2.12,Math.PI);
        box(steel,0,2.292,z,1.208,.018,.023);
        box(rim,0,1.955,z,1.177,.012,.016);
        for(const d of [-1,1])box(steel,d*.534,2.339,z,.032,.099,.018);
      }
      // Centre each ribbon on a window bay. Keikyu has a door at z=0.
      for(const side of [-1,1])for(const z of (keikyu?[-3.15,3.15]:[-4.8,0,4.8])){
        if(loop)box(0x283034,side*1.303,2.203,z,.033,.298,1.561);
        for(let j=-1;j<=1;j++){
          const off=j*(loop?.512:.84);
          print((j+4+Math.round(z/4.8))%3,side*1.281,z+off,loop?.494:.823,.267,2.203,-side*Math.PI/2);
        }
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
      group.add(new T.Mesh(g,new T.MeshBasicMaterial({map,toneMapped:false})));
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
  if(japan){
    // E235 dotted moquette and E233 flecked fabric. Avoid an obvious
    // repeating diagonal by sampling the warp and weft independently.
    const cloth=document.createElement('canvas');cloth.width=512;cloth.height=256;
    const ctx=cloth.getContext('2d');
    for(let i=0;i<2;i++){
      ctx.save();ctx.translate(i*256,0);ctx.beginPath();ctx.rect(0,0,256,256);ctx.clip();
      const base=modern?(i?'#ad3443':loop?'#84b74b':key==='e233chuo'?'#ab664b':'#4168a7'):
        '#'+(i?priority:fabric).toString(16).padStart(6,'0');
      ctx.fillStyle=base;ctx.fillRect(0,0,256,256);
      if(loop)for(let y=-1;y<=15;y++)for(let x=-1;x<=14;x++){
        const a=18*x+9*(y&1),b=y*17;
        ctx.fillStyle=['#edf2cc55','#22362e5d','#f7f8db24','#345a3174'][(rnd(x*38+y)*4)|0];
        ctx.beginPath();ctx.ellipse(a,b,5.7,7.1,-.19,0,Math.PI*2);ctx.fill();
      }
      for(let j=0;j<5600;j++){
        ctx.fillStyle=j%2?'#f7f2d13f':'#17162d46';
        ctx.fillRect(rnd(46711+j)*256,rnd(25721+j)*256,modern&&!loop?3.1:1.3,rnd(j)*7+1);
      }
      for(let j=0;j<256;j+=3){ctx.fillStyle='#13222c1f';ctx.fillRect(0,j,256,1);}
      ctx.restore();
    }
    const map=new T.CanvasTexture(cloth);map.encoding=T.sRGBEncoding;map.anisotropy=2;
    const geom=new T.BoxGeometry(1,1,1,3,5,5),p=geom.attributes.position,uv=geom.attributes.uv;
    const colors=[],point=new T.Vector3(),centre=new T.Vector3();
    for(let i=0;i<p.count;i++){
      point.fromBufferAttribute(p,i);centre.copy(point).clampScalar(-.352,.352);
      point.sub(centre).normalize().multiplyScalar(.148).add(centre);
      const {x,y,z}=point;
      const shade=.85+.32*y-.96*z*z-.32*y*y;
      colors.push(shade,shade,shade);p.setXYZ(i,x+.17*z*z+.14*y*y,y,z);
      uv.setXY(i,.004+(z+.5)*.492,y+.5);
    }
    geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const finish=new T.MeshBasicMaterial({map,vertexColors:true,toneMapped:false});
    const matrix=new T.Matrix4();
    for(const priority of [true,false]){
      const points=cushions.filter(q=>q.reserved===priority),shape=geom.clone();
      if(priority)for(let i=0;i<uv.count;i++)shape.attributes.uv.setX(i,uv.getX(i)+.5);
      const row=new T.InstancedMesh(shape,finish,points.length);
      points.forEach(({side,z,span},i)=>{
        matrix.makeRotationZ(-side*.19).scale(new T.Vector3(.121,.431,span*.992));
        matrix.setPosition(side*1.163,.691,z);row.setMatrixAt(i,matrix);
      });
      row.name=priority?'priority-backrests':'ordinary-backrests';group.add(row);
    }
    geom.dispose();
  }
  buildBench();
  wing?.dispose();insert?.dispose();seat?.dispose();
  for(const g of frames.values())g.dispose();
  const x=1.034;
  const seated=rack?
    {x,y:1.218,z:benchZ,glassZ:windowZ,yaw:-Math.atan2(x+1.33,benchZ-windowZ-(jr?.3:0)),tilt:-.017}:
    {x,y:1.17,z:benchZ,yaw:-1.34,tilt:-.088};
  return {strapAnchors:anchors,strapX:railX,strapY:railY,strapColor,strapPriority,
    handleGeometry,handle,panes,isPriority:japan?z=>loop?Math.abs(z)>7.9:z<-7.9:undefined,
    display,drawSign,doorScreens:!!display,doorZ,doorAngle:Math.PI/2,doorEyeX:-.04,seatZ:jr?windowZ-(modern?.06:0):seatZ,benchZ,seated,
    eyeX:modern?.526:.21,portraitX:modern?.063:.29,eyeY:1.352,signZs,dividerZ,...smileKit?.layout};
}

// References for the 2013 saloon, rather than the later all-bench variant:
// https://2427junction.com/taiwantraemu800int.html
// https://mrt.icefish.space/2014/02/emu800.html
function emu800Fixtures({T,group,box,tube,shape,pad,strip,steel,signZs,anchors,railX,railY}){
  const line=(points,r,n=16,closed=false)=>new T.TubeGeometry(
    new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)),closed),n,r,9,closed);
  const grip=line([[-.015,.072,0],[.015,.072,0],[.072,-.028,0],[.065,-.052,0],
    [0,-.059,0],[-.065,-.052,0],[-.072,-.028,0]],.012,22,true);
  const support=line([[.73,.018,0],[.73,1.583,0],[.752,1.72,0],[.842,1.847,0],[.967,1.918,0],[1.31,1.926,0]],.018);
  const returnRail=line([[.73,.018,0],[.73,.624,0],[.772,.718,0],[.885,.762,0],[1.287,.762,0]],.014);
  const ring=new T.TorusGeometry(.682,.018,8,44);
  const grey=0x737e88;
  // One brushed steel laminate for all sliding leaves. Reserve a white
  // swatch for the rubber gasket and kick plate in the same draw call.
  const sheet=document.createElement('canvas');sheet.width=384;sheet.height=1024;
  const steelFace=sheet.getContext('2d'),gradient=steelFace.createLinearGradient(0,0,0,1024);
  for(const [y,tint] of [[0,'#62615f'],[.06,'#b9b4a8'],[.1,'#e5dfcc'],[.14,'#9f9f90'],
    [.42,'#abb4ae'],[.6,'#e0e0d8'],[.68,'#b4aaa0'],[.718,'#fff8e5'],[.741,'#dfd9c8'],
    [.79,'#96a2a8'],[.92,'#6b7e8b'],[1,'#4e5b65']])gradient.addColorStop(y,tint);
  steelFace.fillStyle=gradient;steelFace.fillRect(0,0,384,1024);
  for(let i=0;i<2100;i++){
    steelFace.fillStyle=i%2?'#fff9d91b':'#22242c20';
    steelFace.fillRect(rnd(i+412)*512-222,rnd(i+92)*1024,76+210*rnd(i+637),.85);
  }
  // Keep text upright in the two opposed local coordinate systems.
  steelFace.fillStyle='#302911';steelFace.fillRect(15,635,354,65);
  steelFace.fillStyle='#f3c64a';steelFace.fillRect(17,637,350,61);
  steelFace.fillStyle='#362e18';steelFace.textAlign='center';
  steelFace.font='bold 21px sans-serif';steelFace.fillText('小心車門    請勿倚靠',192,664);
  steelFace.font='bold 13px sans-serif';steelFace.fillText('CAUTION   •   KEEP CLEAR',192,684);
  for(const x of [50,334]){
    steelFace.beginPath();steelFace.moveTo(x-20,684);steelFace.lineTo(x,646);
    steelFace.lineTo(x+20,684);steelFace.closePath();
    steelFace.lineWidth=3;steelFace.strokeStyle='#362e18';steelFace.stroke();
    steelFace.font='bold 25px sans-serif';steelFace.fillText('!',x,679);
  }
  steelFace.fillStyle='#fff';steelFace.fillRect(133,330,118,118);
  const laminate=new T.CanvasTexture(sheet);laminate.encoding=T.sRGBEncoding;
  const doorSkin=(mesh,side,width)=>{
    const p=mesh.geometry.attributes.position,uv=[];
    for(let i=0;i<p.count;i++){
      if(Math.abs(p.getX(i)+side*.0395)<.00001)uv.push(.5+side*p.getZ(i)/width,p.getY(i)/2.025);
      else uv.push(.5,.62);
    }
    mesh.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    mesh.material.map=laminate;
  };
  // Floor tint, joints and contact shadows are baked into the floor canvas.
  // Keep the existing window projection and reflection shader.
  const floor=group.getObjectByName('lit-coach-floor').material.map;
  const tile=document.createElement('canvas');tile.width=256;tile.height=2048;
  const ctx=tile.getContext('2d');
  for(let j=0;j<4;j++)ctx.drawImage(floor.image,0,j*512);
  ctx.fillStyle='#42629159';ctx.fillRect(0,0,256,2048);
  floor.image=tile;floor.repeat.y=1;floor.needsUpdate=true;
  const priorityFloor=(side,z)=>{
    ctx.fillStyle='#dda527';ctx.fillRect(128+side*27,1024+(z-.528)*107.22,side*81,113.2);
    for(let i=0;i<800;i++){
      ctx.fillStyle=i%2?'#99632660':'#ffda7454';
      ctx.fillRect(128+side*(27+rnd(i+376)*81),1024+(z-.528)*107.22+rnd(i+57)*113,1,1.5);
    }
    shadow(side,z,.81,.902);
  };
  const shadow=(side,z,x,d)=>{
    ctx.save();ctx.filter='blur(7px)';ctx.fillStyle='#111b2a93';
    ctx.fillRect(128+side*88*x,1024-(d*.5-z)*107.22,side*89,d*107.22);
    ctx.filter='blur(3px)';ctx.fillStyle='#070e16bf';
    ctx.fillRect(128+side*(88*x+2),1024-(d*.5-z)*107.22,side*79,d*107.22);
    ctx.restore();
  };
  // Door controls occupy the jamb, never the sliding leaves.
  const regular=anchors.filter(z=>signZs.every(k=>Math.abs(k-z)>.716));
  for(const z of signZs){
    shape(ring,steel,0,railY,z,1,1,1,Math.PI/2);
    for(let j=0;j<8;j++){
      const a=Math.PI*j/4,x=.682*Math.cos(a),p=z+.682*Math.sin(a);
      if(!(j%2))tube(grey,x,2.255,p,.015,.252);
      box(0xbec1b8,x,1.996,p,.035,.257,.015,0,-a);
      box(0xebe9e3,x,1.887,p,.042,.063,.028,0,-a);
      shape(grip,0xf8f8ef,x,1.799,p,1,1,1,0,-a);
    }
    for(const side of [-1,1]){
      box(0xecad2d,side*1.12,.008,z,.414,.009,1.198);
      box(0x505759,side*1.31,2.212,z,.044,.171,.88);
      for(const d of [-1,1])tube(0x104630,side*1.283,2.212,z+d*.53,.024,.023,0,Math.PI/2);
      const cabinet=z+side*.674;
      box(0x8a8c85,side*1.278,1.344,cabinet,.049,.302,.091);
      for(const [i,tint] of [0x821e18,0x125d46,0x612128].entries()){
        tube(0x292f32,side*1.244,1.432-i*.082,cabinet,.03,.027,0,Math.PI/2);
        tube(tint,side*1.23,1.432-i*.082,cabinet,.021,.026,0,Math.PI/2);
      }
    }
  }
  // The two LCD housings hang from the central ceiling panels, each with
  // screens facing both directions. Their artwork is drawn in one shared map.
  const lcd=document.createElement('canvas');lcd.width=512;lcd.height=288;
  const c=lcd.getContext('2d');
  const screen=new T.CanvasTexture(lcd);screen.encoding=T.sRGBEncoding;
  const material=new T.MeshBasicMaterial({map:screen,toneMapped:false,fog:false});
  const tilt=.40;
  const housing=new T.BoxGeometry(.694,.368,.334),p=housing.attributes.position;
  for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+Math.sign(p.getZ(i))*p.getY(i)*Math.tan(tilt));
  housing.computeVertexNormals();
  for(const z of [-3.15,3.15]){
    box(0x61686a,0,2.375,z,.704,.027,.49);
    shape(housing,0xd8d7ce,0,2.184,z,1,1,1);
    for(const d of [-1,1]){
      box(0x474c4f,0,2.184,z+d*.168,.593,.337,.014,d*tilt);
      for(let i=-4;i<=4;i++)box(0x787e7e,d*.348,2.205,z+i*.025,.003,.085,.009);
    }
  }
  housing.dispose();
  // Shallow transverse ribs, louvres and the central return-air grilles.
  for(let j=-4;j<=4;j++){
    const z=j*2.11;
    if(Math.abs(z)<1)continue;
    box(0xf0eee6,0,2.382,z,.888,.021,2.103);
    for(const d of [-1,1])box(0x858b8c,d*.434,2.369,z,.021,.016,2.1);
    if(Math.abs(j)===2){
      box(0x61686b,0,2.363,z,.669,.014,1.076);
      for(let k=-14;k<=14;k++)box(0xafb3b0,0,2.352,z+k*.036,.662,.01,.018);
    }
  }
  const badge=document.createElement('canvas');badge.width=256;badge.height=128;
  const label=badge.getContext('2d');
  label.fillStyle='#194789';label.fillRect(0,0,256,128);
  label.fillStyle='#fff';label.textAlign='center';label.font='bold 53px sans-serif';
  label.fillText('優先席',128,61);label.font='bold 29px sans-serif';label.fillText('Priority seats',128,107);
  const tag=new T.CanvasTexture(badge);tag.encoding=T.sRGBEncoding;
  const decal=new T.MeshBasicMaterial({map:tag,toneMapped:false,fog:false});
  const knob=new T.SphereGeometry(.049,14,9);
  const shoulder=(side,z)=>{
    // A single handhold bridges the two opposing backs at the aisle end.
    box(0x374356,side*.862,.66,z,.872,.656,.059);
    pad(0x8a9092,side*.416,.567,z,.034,.456,.173);
    shape(knob,0x201e37,side*.47,1.056,z,.921,.966,1.38,0,0,-side*.28);
    tube(0x252434,side*.47,1.01,z,.043,.06);
  };
  const labels=[],tints=[];
  const labelsGeo=new T.PlaneGeometry(.294,.147);
  const badgeMesh=new T.InstancedMesh(labelsGeo,decal,6);
  badgeMesh.name='emu800-priority-seats';
  group.add(badgeMesh);
  const priority=(side,z)=>labels.push({side,z});
  const guard=(side,end,z,d,reserved)=>{
    const yaw=side<0?Math.PI:0;
    shape(support,steel,0,0,end,1,1,1,0,yaw);
    tube(grey,side*.73,.064,end,.027,.115);
    tube(steel,side*.731,2.012,end,.018,.25,0,side*.33);
    tints.push({side,end});
    for(const x of [.77,1.317])box(0x596063,side*x,1.015,end,.024,1.552,.037);
    for(const y of [.244,1.788])box(0x96958f,side*1.045,y,end,.559,.026,.056);
    for(const y of [.48,1.597])tube(steel,side*.754,y,end,.025,.096);
    if(reserved){
      shape(returnRail,steel,0,0,z-d*.484,1,1,1,0,yaw);
      tube(steel,side*1.02,.758,z+d*.48,.014,.568,0,Math.PI/2);
    }
  };
  const display=board=>{
    for(const side of [-1,1]){
      for(const z of signZs)board(side*1.283,2.212,z,-side*Math.PI/2,.855,.145);
      for(const z of [-3.15,3.15]){
        const face=new T.Mesh(new T.PlaneGeometry(.565,.314),material);
        face.position.set(0,2.184,z+side*.178);
        face.rotation.set(side*tilt,side<0?Math.PI:0,0);
        group.add(face);
      }
    }
    const tr=new T.Matrix4();
    for(const [j,{side,z}] of labels.entries()){
      const dir=Math.sign(z),at=Math.abs(z)>6.9?dir*7.099:dir*.962;
      badgeMesh.setMatrixAt(j,tr.makeRotationY(-side*Math.PI/2).setPosition(side*1.315,1.398,at));
    }
    const tint=document.createElement('canvas');tint.width=96;tint.height=256;
    const fill=tint.getContext('2d'),f=fill.createLinearGradient(0,0,112,236);
    for(const [p,v] of [[0,'#c8bfa9'],[.24,'#8a7e70'],[.26,'#a69c8e'],[.43,'#796755'],[.83,'#453b36'],[1,'#48382b']])f.addColorStop(p,v);
    fill.fillStyle=f;fill.fillRect(0,0,96,256);
    const map=new T.CanvasTexture(tint);map.encoding=T.sRGBEncoding;
    const glass=new T.InstancedMesh(new T.PlaneGeometry(.554,1.536),new T.MeshBasicMaterial({
      transparent:true,map,opacity:.66,depthWrite:false,side:T.DoubleSide,toneMapped:false
    }),tints.length);
    glass.name='emu800-bronze-guards';group.add(glass);
    for(const [j,{side,end}] of tints.entries()){
      glass.setMatrixAt(j,tr.makeTranslation(side*1.045,1.016,end));
    }
  };
  const drawSign=(c1,next,side)=>{
    const arr=STATIONS,idx=arr.indexOf(next),colour='#f6ad4e';
    c1.fillStyle='#101516';c1.fillRect(0,0,1024,160);
    c1.textAlign='center';c1.font='bold 68px '+SHARE_FONT;
    for(const [off,x] of [[-1,175],[0,508],[1,841]]){
      if(!arr[idx+off])continue;
      c1.fillStyle=off===0?'#ffc168':off>0?'#70d58d':'#f67660';
      c1.fillText(stName(arr[idx+off]),x,67,299);
    }
    c1.fillStyle=colour;c1.font='bold 59px '+SHARE_FONT;
    c1.fillText((S.doors?L('停靠','At','停車中'):L('下一站','Next','次は'))+'   '+stName(next)+'     '+(side<0?L('左側開門','Doors left','左側'):L('右側開門','Doors right','右側')),512,143,957);
    c.fillStyle='#132b4c';c.fillRect(0,0,512,288);
    c.fillStyle='#f1efe2';c.fillRect(62,9,441,222);
    c.fillStyle='#ffd04f';c.textAlign='center';c.font='bold 47px sans-serif';c.fillText('2',31,62);
    c.font='bold 27px sans-serif';c.fillText(L('車','Car','号車'),31,99,52);
    c.fillStyle='#20487f';c.fillRect(62,9,441,56);
    c.fillStyle='white';c.font='bold 32px '+SHARE_FONT;
    c.fillText(S.doors?'本站   At station':'下一站   Next stop',280,50);
    c.fillStyle='#143258';c.font='bold 78px '+SHARE_FONT;c.fillText(next.name,280,151,421);
    c.font='bold 42px sans-serif';c.fillText(next.en,280,207,420);
    c.fillStyle='#f9db81';c.font='bold 32px '+SHARE_FONT;c.fillText(side<0?'左側開門   Doors left':'右側開門   Doors right',280,274,435);
    screen.needsUpdate=true;
  };
  const handle=(p,ring,reserved)=>{
    const color=reserved?0xffcc24:0xf6f5ed;
    for(const d of [-1,1])p.box(reserved?0xe7ba31:0xc1bdb3,d*.011,-.099,0,.015,.205,.027,0,0,-d*.071);
    p.box(color,0,-.196,0,.045,.054,.032);
    p.shape(grip,color,0,-.285,0,1,1,1);
  };
  return {guard,priority,priorityFloor,shadow,shoulder,doorSkin,anchors:regular,layout:{
    display,drawSign,doorScreens:true,handleGeometry:grip,handle,strapAnchors:regular,
    isPriority:z=>Math.abs(z)>7&&Math.abs(z)<8||Math.abs(z)<1.692,
    onBuilt(body){
      body.name='emu800-fixtures';
      support.dispose();returnRail.dispose();ring.dispose();knob.dispose();
    }
  }};
}
