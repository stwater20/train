/* Independent passenger interiors. Local -Z points toward the front of the train. */
'use strict';

export function buildRailCoach({T,group,batch,box,tube,shape,pad,padGeo,strip,steel,rubber,doors}){
  const highSpeed=ROUTE.key==='shinkansen';
  const cypress=!highSpeed&&TRAIN.key!=='dl';
  const panel=highSpeed?0xf2f0e9:cypress?0xe2b07a:0xeaeae1;
  const edge=cypress?0x844823:0x98a5ac;
  const X=highSpeed?1.64:1.41;
  const doorZ=highSpeed?8.81:8.36;
  const trim=0x525e67;

  // Single sliding leaf on the Shinkansen, paired hinged leaves on the mountain railway.
  function entrance(side,end){
    const z=end*doorZ, w=highSpeed?.94:1.6;
    const jamb=highSpeed?panel:edge;
    box(jamb,side*X,2.18,z,.12,.46,w);
    box(highSpeed?0xffbd36:0xe6a93c,side*(X-.125),.018,z,.14,.02,w);
    for(const d of [-1,1]){
      const jambZ=z+d*(w/2+.02),handleZ=jambZ+d*.083;
      box(edge,side*X,.98,jambZ,.115,1.96,.046);
      box(trim,side*(X-.053),.98,jambZ-d*.017,.025,1.96,.012);
      tube(cypress?0xad8552:steel,side*(X-.144),1.239,handleZ,.017,.946);
      for(const sign of [-1,1]){
        const y=1.239+sign*.466;
        tube(edge,side*(X-.101),y,handleZ,.017,.093,0,Math.PI/2);
        box(trim,side*(X-.072),y,handleZ,.014,.054,.055);
      }
      box(0x758390,side*(X-.067),.088,jambZ+d*.107,.022,.167,.171);
    }
    box(trim,side*(X-.073),1.955,z,.03,.029,w+.082);
    const slide=new T.Group();
    slide.position.set(side*X,0,z);
    group.add(slide);
    const leaf=(holder,width,dz)=>{
      const a=batch(holder),skin=cypress?0xb97b45:steel;
      a.box(skin,0,.41,dz,.074,.82,width);
      a.box(skin,0,1.827,dz,.074,.246,width);
      for(const d of [-1,1]){
        a.box(skin,0,1.26,dz+d*(width/2-.082),.074,.89,.164);
        a.box(trim,-side*.031,1.26,dz+d*(width/2-.173),.027,.89,.025);
        a.box(trim,-side*.031,1.26+d*.433,dz,.027,.023,width-.335);
      }
      a.box(rubber,0,.975,dz+width/2-.011,.08,1.95,.021);
      a.finish();
    };
    if(highSpeed){
      leaf(slide,w,0);
      doors.push({side,slide,base:z,leaf:-end,travel:w});
      return;
    }
    const fold=new T.Group();
    slide.position.z=z-end*w/2;
    slide.add(fold);
    fold.position.z=end*w/2;
    leaf(slide,w/2,end*w/4);
    leaf(fold,w/2,end*w/4);
    doors.push({side,slide,base:slide.position.z,leaf:end,travel:0,setOpen(fraction){
      const a=-side*end*fraction*1.50;
      slide.rotation.y=a;
      fold.rotation.y=-2*a;
    }});
  }

  if(highSpeed){
    // Ordinary class, Tokyo to Shinagawa: ocean-side ABC, mountain-side DE.
    // A reusable row and 1.04 m pitch keep the texture and draw cost independent of seat count.
    const pitch=1.04,row=batch(group),seatX=[-1.285,-.777,-.269,1.285,.777];
    // Keep the near shoulder behind the edge of the window, even while looking sideways.
    const rowZ=j=>(j-7)*pitch+.11;
    const back=new T.BoxGeometry(1,1,1,12,14,6);
    const pos=back.attributes.position,uv=back.attributes.uv;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i);
      const ax=Math.max(-.37,Math.min(.37,x)),ay=Math.max(-.423,Math.min(.423,y)),az=Math.max(-.21,Math.min(.21,z));
      const k=Math.hypot((x-ax)/.13,(y-ay)/.077,(z-az)/.29)||1;
      const u=ax+(x-ax)/k;
      pos.setXYZ(i,u*(1-.05*Math.cos(y*7)),ay+(y-ay)/k,az+(z-az)/k-.61*u*u-.18*Math.cos(y*9+2));
      // Unwrap the cloth across the top edge so it follows the foam instead of floating over it.
      const coverFace=!back.attributes.normal.getX(i)&&back.attributes.normal.getY(i)>=0;
      const t=y===.5?.5+(z+.5)*.17:z<0?y:.67+(.5-y);
      if(coverFace)uv.setXY(i,.75+x*.497,(t+.5)/2.17);
      else uv.setX(i,uv.getX(i)*.496);
    }
    back.computeVertexNormals();
    // The blue moquette continues around the curved back. A white cloth only
    // covers the upper front, with a short return over the top.
    const fabric=document.createElement('canvas');
    fabric.width=256;fabric.height=512;
    const ctx=fabric.getContext('2d');
    ctx.fillStyle='#135798';ctx.fillRect(0,0,256,512);
    for(let y=0;y<512;y+=4)for(let x=0;x<256;x+=5){
      const tone=Math.sin((x+2*y)/25)+Math.sin((x-y)/16);
      ctx.fillStyle=tone>.7?'#4379aa':tone<-.55?'#133773':'#275ba3';
      ctx.fillRect(x+(y%8)/2,y,3,3);
    }
    // Woven fabric, with a small shadow under the folded head cloth.
    for(let i=0;i<6000;i++){
      ctx.fillStyle=i%2?'#b7e4fa24':'#02163030';
      ctx.fillRect(rnd(i)*256,rnd(i+7045)*512,1.3,3.2);
    }
    const white=ctx.createLinearGradient(148,0,236,0);
    for(const [stop,tone] of [[0,'#d2cfc8'],[.19,'#fffdf1'],[.37,'#eae6dd'],[.73,'#fffdf1'],[1,'#e3e1d7']])white.addColorStop(stop,tone);
    ctx.fillStyle='#082746';ctx.fillRect(147,219,90,121);
    ctx.fillStyle=white;ctx.fillRect(148,222,88,114);
    ctx.fillStyle='#d2cfc8';ctx.fillRect(148,332,88,1);
    const tex=new T.CanvasTexture(fabric);tex.encoding=T.sRGBEncoding;
    const shade=[],v=new T.Vector3();
    for(let i=0;i<pos.count;i++){
      v.fromBufferAttribute(back.attributes.normal,i);
      const light=.66+.14*v.y+.085*v.z+pos.getY(i)*.39-.15*Math.abs(pos.getX(i));
      shade.push(light,light,light);
    }
    back.setAttribute('color',new T.Float32BufferAttribute(shade,3));
    const upholstery=new T.InstancedMesh(back,new T.MeshBasicMaterial({
      map:tex,vertexColors:true,toneMapped:false,fog:false
    }),75);
    // The cushion shares the blue fabric atlas, without the strip used for the head cover.
    const cushion=new T.BoxGeometry(1,1,1,6,4,6);
    const cushionPos=cushion.attributes.position,cushionShades=[];
    for(let i=0;i<cushionPos.count;i++){
      v.fromBufferAttribute(cushionPos,i);
      const dx=v.x-Math.min(.424,Math.max(-.424,v.x));
      const dy=v.y-Math.min(.287,Math.max(-.287,v.y));
      const dz=v.z-Math.min(.417,Math.max(-.417,v.z));
      const k=1/(Math.hypot(dx/.076,dy/.213,dz/.083)||1)-1;
      v.x+=dx*k;v.y+=dy*k;v.z+=dz*k;
      const b=.61+.45*v.y-v.z*.21;
      cushionShades.push(b,b,b);
      cushionPos.setXYZ(i,v.x,v.y+Math.abs(v.x)*.118,v.z);
      cushion.attributes.uv.setXY(i,.25+v.x*.484,.5+v.z*.45+v.y*.14);
    }
    cushion.setAttribute('color',new T.Float32BufferAttribute(cushionShades,3));
    const seatsBase=new T.InstancedMesh(cushion,upholstery.material,75);
    const seat=new T.Object3D();
    for(let i=0;i<75;i++){
      seat.position.set(seatX[i%5],.877,.202+rowZ(Math.floor(i/5)));
      seat.rotation.x=.148;
      seat.scale.set(i%5===1?.501:.491,.856,.149);
      seat.updateMatrix();upholstery.setMatrixAt(i,seat.matrix);
      seat.position.set(seatX[i%5],.443,rowZ(Math.floor(i/5))-.045);
      seat.rotation.x=.045;seat.scale.set(i%5===1?.501:.491,.14,.502);
      seat.updateMatrix();seatsBase.setMatrixAt(i,seat.matrix);
    }
    group.add(upholstery,seatsBase);
    const shell=0xc2c6c5;
    const mould=new T.BoxGeometry(1,1,1,4,4,4);
    for(let i=0;i<mould.attributes.position.count;i++){
      v.fromBufferAttribute(mould.attributes.position,i);
      const inner=v.clone().clampScalar(-.375,.375);
      v.sub(inner).normalize().multiplyScalar(.125).add(inner);
      mould.attributes.position.setXYZ(i,v.x,v.y,v.z);
    }
    mould.computeVertexNormals();
    const cap=new T.SphereGeometry(1,10,6);
    for(const side of [-1,1]){
      const seats=side<0?seatX.slice(0,3):seatX.slice(3);
      const mid=(seats[0]+seats.at(-1))/2;
      row.box(0x3e4d59,mid,.34,.04,.49*seats.length,.069,.42);
      for(const d of [-1,1]){
        const leg=mid+d*(seats.length*.25-.16);
        row.box(trim,leg,.19,.06,.062,.30,.24);
        row.box(0x353f48,leg,.045,.01,.09,.08,.43);
      }
      for(const x of seats){
        row.shape(mould,0x838f97,x,.869,.296,.394,.355,.044,.148);
        row.shape(mould,shell,x,.868,.32,.372,.332,.02,.148);
        row.box(0x616c73,x,1.035,.358,.075,.032,.022);
        row.box(0x3977b0,x,.900,.337,.288,.021,.004,.148);
        for(let i=0;i<11;i++)row.box(0xf3f2eb,x-.123+i*.024,.9,.34,.019,.012,.004,.148);
        row.box(0x334962,x,.548,.28,.35,.202,.021,.127);
        row.box(0x60788b,x,.637,.296,.36,.017,.035);
        for(const d of [-1,1]){
          row.box(0x71808c,x+d*.175,1.081,.301,.024,.049,.029,.13);
          row.box(0xbdc4ca,x+d*.175,1.072,.322,.024,.023,.026,.13);
        }
        row.box(0x737d87,x-side*.25,.57,.097,.043,.21,.10,.29);
        row.shape(mould,0x657382,x-side*.25,.645,-.033,.057,.067,.423);
        row.shape(mould,0xe6e2d9,x-side*.25,.68,-.033,.056,.014,.407);
        row.box(0xe2e3db,x-side*.25,.637,-.248,.046,.035,.008);
        for(const d of [-1,1])row.box(trim,x-side*.25+d*.009,.637,-.254,.004,.016,.004);
      }
      row.shape(mould,0x77838b,side*1.53,.647,-.034,.048,.068,.405);
      row.box(0x868e97,side*1.546,.647,.088,.078,.049,.077);
      row.tube(0x8094a2,seats.at(-1)-side*.181,1.298,.24,.018,.029);
      row.shape(cap,0xb6c6d4,seats.at(-1)-side*.181,1.317,.24,.025,.022,.025);
    }
    mould.dispose();cap.dispose();
    const seating=row.finish(15);
    seating.name='n700s-standard-abc-de';
    const matrix=new T.Matrix4();
    for(let j=0;j<15;j++)seating.setMatrixAt(j,matrix.makeTranslation(0,0,rowZ(j)));

    // Extruded reveal around a real opening, not an opaque window decal.
    const rounded=(path,w,h,r)=>{
      path.moveTo(-w+r,-h);path.lineTo(w-r,-h);path.quadraticCurveTo(w,-h,w,-h+r);
      path.lineTo(w,h-r);path.quadraticCurveTo(w,h,w-r,h);
      path.lineTo(-w+r,h);path.quadraticCurveTo(-w,h,-w,h-r);
      path.lineTo(-w,-h+r);path.quadraticCurveTo(-w,-h,-w+r,-h);
      return path;
    };
    function frame(w,h,r,a,b,c){
      const ring=rounded(new T.Shape(),w,h,r);
      ring.holes.push(rounded(new T.Path(),a,b,c));
      return new T.ExtrudeGeometry(ring,{depth:.032,bevelEnabled:false,curveSegments:5});
    }
    const outer=frame(.52,.47,.001,.305,.333,.142),lip=frame(.309,.336,.143,.269,.29,.112),seal=frame(.273,.294,.116,.257,.277,.102);
    for(const side of [-1,1]){
      const x=side*X;
      for(const end of [-1,1]){
        entrance(side,end);
        box(panel,x,1.2,end*8.07,.12,2.4,.54);
        box(panel,x,1.2,end*9.44,.12,2.4,.32);
        // Leave the forward vestibule open for the reverse-facing seat preview.
        if(end===1){
          const inner=.254+side*.42,center=(side*1.58+inner)/2,width=1.58-side*inner;
          box(panel,center,1.06,7.93,width,2.12,.054);
          box(edge,inner,1.06,7.93,.043,2.12,.066);
          box(0x72818f,center,.076,7.93,width,.15,.063);
        }
      }
      box(panel,x,.414,0,.12,.83,15.6);
      box(panel,x,2.08,0,.12,.68,15.6);
      strip(0xb9b6af,side*1.23,1.95,.71,.077);
      strip(0x606f7d,side*.88,1.973,.042,.077);
      strip(0xc5ced4,side*.89,2.002,.053,.04);
      // N700S uses a continuous warm indirect band. Several adjacent
      // diffusers form the soft ceiling wash without another light source.
      strip(0xd7d5d1,side*1.26,2.346,.77,.109);
      strip(0x827a6b,side*.045,2.378,.022,.016);
      strip(0xbab3a5,side*.085,2.378,.05,.016);
      for(let j=-5;j<=5;j++)box(0xe1dbcf,side*.19,2.365,j*1.62,.39,.027,.052);
      for(const [i,paint] of [0xffedcb,0xfbe9d5,0xf7e9dc,0xf1e8df].entries()){
        strip(paint,side*(.684-.092*i),2.39+i*.001,.093,.033);
        strip(paint,side*(1.004+.069*i),2.30,.07,.025);
      }
      strip(0xfff4d9,side*.91,2.317,.092,.055);
      strip(0xfffbea,side*.81,2.352,.143,.027);
      for(let j=-7;j<=7;j++){
        const z=pitch*j;
        for(const [geo,col,offset] of [[outer,panel,.056],[lip,0xd6dce0,.031],[seal,0x485966,.005]]){
          shape(geo,col,x-side*offset,1.286,z,1,1,1,0,side*Math.PI/2);
        }
        box(0xc9d0d1,side*1.571,1.3,z+.52,.012,1.2,.005);
        box(0xe3e5e5,side*1.606,1.557,z,.033,.045,.396);
        box(0x7d959f,side*1.60,1.535,z,.021,.011,.38);
        box(0xb7b6ad,side*1.57,1.72,z,.009,.018,.118);
        box(0xddd8cf,side*1.549,.949,z,.131,.046,.49);
        box(0x979187,side*1.561,.918,z,.079,.014,.43);
        box(0xb0b7bc,side*1.565,1.607,z+.454,.024,.067,.022);
      }
    }
    for(const g of [outer,lip,seal])g.dispose();
    // Row 11, A/E. Keep the eyes on the window cushion, slightly ahead of
    // the headrest. The existing straight-out window view stays centred.
    const seated={x:seatX[3],y:1.246,z:rowZ(11)-.025,yaw:1.01,tilt:-.061};
    return {doorZ,seatZ:4*pitch,seated,eyeX:1.145,eyeY:1.277,aisleX:.254,doorEyeX:.66,doorAngle:Math.PI/2};
  }

  // The regular Alishan Express is an air-conditioned 1+2 coach. This
  // represents a 24-seat bay. The blue print, armrests, cream curtains
  // and high racks follow the 2024 trip photos. The cloth motif is drawn here.
  // https://wayfarer.idv.tw/Taiwan/2024/0715/0715.htm
  // https://www.travel-taiwan-rail.idv.tw/Taiwan_trains/page/AlishanExpress.htm
  // https://www.xinmedia.com/article/200897
  if(forestExpress()){
    const pitch=1.82,panes=[],linen=0xd4c6ab,ink=0x314348,wall=0xe2dccd;
    const aisleX=-.304,positions=[-1.013,.397,1.013],width=2*pitch;
    const row=batch(group);
    const cushion=(...args)=>row.shape(padGeo,...args);
    const cloth=document.createElement('canvas');
    cloth.width=256;cloth.height=128;
    const c=cloth.getContext('2d');
    c.fillStyle='#f6f6ee';c.fillRect(0,0,256,128);
    for(let j=0;j<5;j++){
      const x=22+52*j;
      c.fillStyle=j%2?'#9dc5bd':'#cae0ce';
      c.beginPath();c.moveTo(x-47,109);c.lineTo(x,19+j%3*13);c.lineTo(x+48,109);c.fill();
    }
    c.fillStyle='#4b4276';c.fillRect(48,82,152,12);c.fillRect(62,49,83,34);c.fillRect(134,25,57,59);
    c.fillRect(131,20,66,6);c.fillRect(70,33,15,24);c.fillRect(65,30,25,7);
    c.fillStyle='#e6e9e2';c.fillRect(143,33,36,25);
    for(const x of [86,123,164]){
      c.fillStyle='#333550';c.beginPath();c.arc(x,94,17,0,7);c.fill();
      c.fillStyle='#a25662';c.beginPath();c.arc(x,94,11,0,7);c.fill();
    }
    const print=new T.CanvasTexture(cloth);print.encoding=T.sRGBEncoding;
    const covers=new T.InstancedMesh(new T.PlaneGeometry(.49,.189),
      new T.MeshBasicMaterial({map:print,toneMapped:false}),24);
    const transform=new T.Matrix4();
    for(const [i,x] of positions.entries()){
      cushion(0x496781,x,.429,-.12,.563,.129,.824);
      cushion(0x445d60,x,.803,.312,.548,.791,.235,.116);
      cushion(0x587da2,x,.812,.19,.562,.832,.21,.119);
      for(const d of [-1,1]){
        cushion(0x3a607b,x+d*.24,.826,.137,.083,.742,.175,.125);
        row.box(0x273a45,x+d*.203,.18,0,.071,.362,.31);
        row.tube(0xa19b86,x+d*.165,.911,.523,.021,.141,Math.PI/2);
      }
      row.tube(0xd5cfba,x,.913,.589,.026,.367,0,Math.PI/2);
      row.box(0x384347,x,.593,.443,.451,.263,.03,.117);
      for(let j=-6;j<=6;j++)for(const d of [-1,1])
        row.box(0x968f75,x+.031*j,.587,.462,.005,.21,.006,.114,0,d*.26);
      row.box(0xaba590,x,.694,.488,.425,.027,.024,.111);
      cushion(0xeeeee3,x,1.151,.262,.496,.19,.484,.128);
      for(let j=0;j<8;j++){
        transform.makeRotationX(.12).setPosition(x,1.128,(j-3.5)*pitch+.52);
        covers.setMatrixAt(j*3+i,transform);
      }
    }
    covers.frustumCulled=false;group.add(covers);
    for(const x of [-1.297,-.716,.097,.705,1.299]){
      row.box(ink,x,.499,.106,.046,.311,.13);
      cushion(0x615b53,x,.642,-.097,.077,.068,.596);
      row.box(0xb9b9a7,x,.608,-.097,.073,.031,.58);
    }
    const seats=row.finish(8);seats.frustumCulled=false;
    for(let j=0;j<8;j++)seats.setMatrixAt(j,transform.makeTranslation(0,0,(j-3.5)*pitch));
    for(const side of [-1,1]){
      const x=side*X;
      strip(wall,x,.418,.14,.836);
      strip(wall,x,2.095,.14,.591);
      strip(0xc8bea8,side*1.034,1.929,.592,.093);
      strip(0x766e5d,side*.72,1.948,.069,.128);
      strip(linen,side*.732,2.203,.057,.331);
      strip(0xd1ccc2,side*1.035,2.298,.705,.168);
      strip(0x898879,side*1.305,.882,.089,.035);
      for(const end of [-1,1]){
        entrance(side,end);
        box(wall,x,1.18,end*7.42,.14,2.36,.29);
        box(wall,x,1.18,end*9.38,.14,2.36,.44);
      }
      for(let j=0;j<4;j++){
        const z=(j-1.5)*width;
        if(side>0)panes.push([z,width-.397,.875,1.748]);
        for(const d of [-1,1]){
          box(wall,x,1.32,z+d*1.742,.14,1.018,.156);
          box(ink,side*1.319,1.312,z+d*1.649,.052,.946,.059);
          box(ink,side*1.318,1.312+d*.46,z,.052,.057,3.29);
          box(0xd0c7b4,side*1.253,1.787,z,.122,.073,3.56);
          box(0xebe4d4,side*1.224,.838,z,.212,.046,3.61);
          for(let k=0;k<7;k++){
            const u=side*(1.246-(k%2)*.039),v=z+d*(1.534+.042*k);
            box([0xa18f75,0xe1ceb0,0xb9a78b][k%3],u,1.324,v,.059,.944,.06);
          }
          box(0x95785d,side*1.177,1.128,z+d*1.668,.068,.053,.326);
        }
        for(let k=-2;k<=2;k++)box(0x636355,side*1.134,1.873,z+k*.069,.122,.024,.034);
        box(0xf2eed9,side*.955,1.871,z,.141,.025,.365);
        box(0x929185,side*.998,2.16,z+1.75,.465,.417,.035);
      }
    }
    // A channel down the centre of the roof, lighting, and the end bulkheads.
    strip(0xc7bfae,0,2.35,.491,.076);
    strip(0x73838a,0,.01,2.82,.016);
    for(let j=-5;j<=5;j++){
      box(0x8c887f,0,2.293,j*1.65,.416,.073,1.319);
      box(0xfffae6,0,2.249,j*1.65,.28,.047,1.222);
    }
    for(const d of [-1,1]){
      box(wall,0,1.19,d*9.548,2.81,2.38,.083);
      box(ink,aisleX,.996,d*9.491,.921,1.993,.048);
      box(linen,aisleX,.975,d*9.448,.884,1.932,.044);
      box(0x405151,aisleX,1.323,d*9.396,.712,.806,.064);
    }
    const seated={x:1.013,y:1.18,z:1.5*pitch-.083,glassZ:pitch,yaw:.773,tilt:-.068};
    return {doorZ,seatZ:pitch+.51,panes,seated,eyeX:.471,portraitX:.089,eyeY:1.286,aisleX,doorEyeX:.132,doorAngle:Math.PI/2};
  }

  // https://ice2006.pixnet.net/blog/posts/42462715
  // Zhushan cars have seven high windows with sliding top lights, facing benches and end doors.
  // The cypress variant models the heritage bench coaches, not the Formosensis dining train.
  const pitch=2.08;
  const strapAnchors=cypress?null:Array.from({length:21},(_,i)=>(i-10)*.68);
  box(cypress?0x99623e:0x87bcca,0,-.03,0,2.84,.07,19.2);
  if(cypress)for(let j=-9;j<=9;j++)strip(0x5c3722,j*.14,.006,.008,.004);
  for(const end of [-1,1]){
    box(panel,0,1.196,end*9.55,2.85,2.398,.096);
    box(edge,0,.995,end*9.483,1.035,1.992,.059);
    box(cypress?0xb77b4b:0xc4cdd0,0,.99,end*9.443,.959,1.965,.036);
    box(rubber,0,1.316,end*9.418,.697,.912,.021);
    box(0x424e59,0,1.316,end*9.394,.63,.842,.016);
    box(0x756757,.394,.964,end*9.395,.056,.244,.035);
  }
  strip(cypress?0xe0ae78:0xe6e5db,0,2.365,2.85,.05);
  for(const side of [-1,1]){
    const x=side*X;
    strip(panel,x,2.171,.14,.438);
    strip(cypress?0x996336:0xcbd3d0,side*1.197,2.24,.47,.059);
    for(const end of [-1,1]){
      entrance(side,end);
      box(panel,x,.995,end*7.42,.136,2.01,.28);
      box(panel,x,.995,end*9.38,.136,2.01,.44);
    }
    for(let j=-3;j<=3;j++){
      const z=j*pitch;
      box(panel,x,.43,z,.14,.86,pitch);
      box(panel,x,1.932,z,.14,.134,pitch);
      for(const d of [-1,1]){
        box(panel,x,1.359,z+d*.968,.14,1.027,.144);
        box(edge,side*1.329,1.36,z+d*.885,.067,1.047,.056);
        box(rubber,side*1.365,1.36,z+d*.846,.025,.962,.02);
        box(edge,side*1.328,1.365+d*.496,z,.065,.06,1.8);
        box(edge,side*1.32,1.644,z+d*.065,.026,.074,.054);
        box(cypress?0xe0af68:0xd0d6d7,side*1.298,1.635,z+d*.065,.035,.022,.067);
      }
      box(edge,side*1.327,1.59,z,.084,.048,1.75);
      box(edge,side*1.337,1.71,z,.044,.24,.046);
      for(const d of [-1,1]){
        const v=z+d*.893;
        box(cypress?0xaa7044:steel,side*1.278,1.353,v,.026,.98,.046);
        box(cypress?0x724125:0x52636d,side*1.289,1.565+d*.021,z,.019,.012,1.746);
        box(cypress?0x5f3823:0x56636b,side*1.287,1.35,v+d*.024,.017,.91,.009);
        box(cypress?0xfcbd7f:0xf0f1e8,side*1.263,1.33,v-d*.011,.009,.917,.008);
      }
      box(0x516168,side*1.292,1.633,z,.059,.038,.173);
      box(cypress?0xdba971:0xe1e6e3,side*1.263,1.639,z,.027,.026,.135);
      box(cypress?0x88502a:0x829196,side*1.233,.807,z,.171,.023,2.064);
      box(cypress?0xedc599:0xe2e4e3,side*1.271,.836,z,.159,.038,2.07);
      if(cypress){
        for(let k=0;k<5;k++){
          const tone=[0xd99350,0xe6aa68,0xdc9d57][(k+j+3)%3];
          box(tone,side*(.756+.115*k),.435,z,.108,.076,pitch-.01);
          box(tone,side*(1.24+k*.016),.49+.072*k,z,.062,.067,pitch-.01);
        }
        for(const d of [-1,1])box(edge,side*.97,.2,z+d*.819,.48,.4,.067);
        tube(0x6d472f,side*.909,1.97,z,.026,pitch,Math.PI/2);
        box(edge,side*1.131,1.979,z+.925,.464,.049,.048);
        for(let k=0;k<13;k++)box(0xb38c5e,side*1.135,1.973,z-.96+k*.16,.464,.015,.025);
        for(let k=0;k<5;k++)box(0xbd9668,side*(.97+.077*k),1.966,z,.017,.017,pitch);
      }else{
        const color=j===-3?0xa35132:0x54c6af;
        box(0x708984,side*1.029,.201,z,.544,.396,pitch);
        pad(color,side*1.012,.423,z,.632,.113,pitch+.003);
        pad(color,side*1.27,.629,z,.122,.369,pitch+.003,0,0,-side*.165);
        box(0x6f847d,side*.758,.095,z,.022,.137,pitch);
        for(let k=-4;k<=4;k++)box(0x455b59,side*.754,.27,z+k*.059,.009,.04,.026);
        if(j%2===0){
          tube(steel,side*.713,1.082,z+.995,.022,2.146);
          tube(trim,side*.713,2.15,z+.995,.035,.059);
          tube(edge,side*.713,.036,z+.995,.049,.059);
        }
      }
      if(side<0)box(cypress?0xa36a3e:0xb2bcba,0,2.323,z+.981,2.65,.037,.055);
      box(cypress?0x865731:0xbac1bf,side*.628,2.317,z,.208,.063,1.79);
      box(0xfff3ce,side*.628,2.278,z,.151,.028,1.71);
    }
    if(!cypress){
      tube(steel,side*.713,2.151,0,.023,14.55,Math.PI/2);
      for(let j=-3;j<=3;j+=2)tube(steel,side*.713,2.231,j*pitch,.019,.21);
    }
    for(const end of [-1,1]){
      tube(edge,side*.715,1.065,end*7.243,.033,2.108);
      box(edge,side*1.028,.552,end*7.233,.624,.712,.045);
      box(panel,side*1.028,.549,end*7.261,.57,.65,.024);
    }
  }
  // Lateral bench at the centre of a window bay. Coordinates are in the
  // narrow coach's local space, before its width and length are scaled.
  const seated={x:cypress?.986:1.012,y:cypress?1.166:1.176,z:pitch*2,yaw:-1.40,tilt:-.085};
  return {doorZ,seatZ:pitch*2,seated,eyeX:.241,eyeY:1.285,aisleX:0,doorEyeX:.15,doorAngle:Math.PI/2,
    strapAnchors,strapX:.713,strapY:2.151,strapColor:0x28457a,strapPriority:0x28457a,
    isPriority:()=>false,handle(parts,ring){
      parts.tube(steel,0,-.021,0,.03,.048);
      parts.box(0x2d4674,0,-.119,0,.034,.196,.026);
      parts.shape(ring,0x224682,0,-.254,0,1.09,1,1,0,Math.PI/2);
    }};
}
