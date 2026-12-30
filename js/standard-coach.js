/* Standard class, looking south from Nangang. The windows and seats use the
   same row pitch. Contours and materials are inferred from the linked photos. */
export function buildStandardCoach({T,group,batch,box,pad,shape,strip,doors,steel,TRAIN,THSR}){
  const st=TRAIN.key==='n700st', express=TRAIN.key==='ap2000', kq=TRAIN.key==='kk2100', tra=TRAIN.key==='emu3000';
  // Representative regular cars, not the accessible, group-table or business bays.
  // FPK10500: transport-museum.nat.gov.tw, exhibit 201608010012.
  // TEMU2000: 2427junction.com/taiwantratemu2000int.html.
  const chu=TRAIN.key==='chu',pp=TRAIN.key==='ppush',taroko=TRAIN.key==='taroko',puyuma=TRAIN.key==='puyuma';
  const classic=chu||pp,tilt=taroko||puyuma,paired=express||kq||classic;
  const span=THSR?1.575:1.34, pitch=THSR?1.04:tra||tilt?.98:kq?.89:.94, rows=THSR||tra||classic?16:14;
  const spacing=THSR?.512:.501, aisleX=THSR?-.256:0, wall=st?0xeeeae4:THSR?0xede8de:chu?0xc4c6c1:pp?0xeae6d8:0xe3e5e6;
  const doorPaint=puyuma?0xb52130:undefined;
  const trim=st?0xb4c1cf:THSR?0x948e85:0x829098;
  const glassW=st?.51:THSR?.70:tra?.81:taroko?.65:puyuma?.74:chu?1.36:1.54, glassH=st?.525:THSR?.59:tra?.63:tilt?.68:.79;
  const sill=1.186-glassH/2, nWin=paired?rows/2:rows;
  const places=[],arms=[],handles=[],frames=[],panes=[];
  const outer=span-.285;
  const rowZ=i=>(i-(rows-1)/2)*pitch;
  const seatZ=(classic?5:paired?4:4.5)*pitch;
  // Perforated wall with a rounded, recessed reveal. No glass decal over the landscape.
  function windowPanel(){
    const pos=[],colors=[],indices=[],c=new T.Color();
    const outline=(depth,w,h,r,paint,first=false)=>{
      const at=pos.length/3;
      for(let i=0;i<24;i++){
        const a=(Math.floor(i/6)+i%6/5)*Math.PI/2;
        const u=(i<6||i>=18?1:-1)*(w/2-r)+Math.cos(a)*r;
        const v=(i<12?1:-1)*(h/2-r)+Math.sin(a)*r;
        pos.push(depth,v+1.186,u);
        const f=.95-.10*Math.pow(2*v/h,2)+.042*Math.sin(a);
        c.set(paint);colors.push(c.r*f,c.g*f,c.b*f);
        if(!first){
          const k=at+i,j=at+(i+1)%24;
          indices.push(k-24,j-24,j,k-24,j,k);
        }
      }
    };
    const width=pitch*rows/nWin;
    outline(.02,width+.002,1.36,.001,wall,true);
    outline(-.019,width-.038,1.33,.085,wall);
    outline(-.035,glassW+.19,glassH+.18,.19,0xf8f6f2);
    outline(-.048,glassW+.118,glassH+.115,.154,wall);
    outline(-.045,glassW+.094,glassH+.09,.142,trim);
    outline(-.032,glassW+.079,glassH+.075,.136,0xfffdf7);
    outline(.034,glassW+.027,glassH+.024,.113,0xb8b4ad);
    outline(.04,glassW+.013,glassH+.011,.11,0x384454);
    outline(.08,glassW,glassH,.103,0x263748);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.setIndex(indices);
    instances(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}),frames);
  }
  const mat=new T.Matrix4(),rot=new T.Quaternion(),axis=new T.Vector3(0,1,0),scale=new T.Vector3(1,1,1),p=new T.Vector3();
  function positionAll(mesh,points){
    points.forEach(([x,z,reverse],i)=>{
      rot.setFromAxisAngle(axis,reverse?Math.PI:0);
      mesh.setMatrixAt(i,mat.compose(p.set(x,0,z),rot,scale));
    });
    mesh.frustumCulled=false;
  }
  function instances(geo,material,points){
    const mesh=new T.InstancedMesh(geo,material,points.length);
    positionAll(mesh,points);group.add(mesh);return mesh;
  }
  const countSide=side=>side>0&&THSR?3:2;
  for(const side of [-1,1]){
    const s=side*span;
    // Side panels, flush roller blind and the rack lip.
    const length=pitch*rows;
    box(wall,s,.255,0,.076,.52,length);
    box(wall,s,2.12,0,.072,.53,length);
    box(trim,s-side*.044,.076,0,.05,.152,length);
    const rail=span-.49;
    box(chu?0x8e7258:pp?0xc8b99c:0xc8c9c6,side*(span-.20),1.932,0,.56,.088,17.38);
    box(st?0xb0bbc2:THSR?0x3b6069:0x7c8991,side*rail,1.951,0,.047,.119,17.4);
    box(0xe9e6de,side*rail,2.014,0,.052,.014,17.4);
    box(0xfff9ec,side*(rail-.07),2.285,0,.115,.013,18.81);
    if(!st)box(0x5f6769,side*(rail+.06),1.885,0,.07,.014,17.38);
    strip(0xbdbeb7,side*(rail+.12),2.342,.36,.091);
    strip(0xffffeb,side*(rail-.072),2.298,.186,.037);
    strip(0xe6e4dd,side*(rail-.195),2.36,.073,.093);
    for(let i=0;i<4;i++)strip(0x989fa0,side*(rail+.073+.035*i),2.277,.019,.024);
    for(let j=-5;j<=5;j++){
      box(0xd3d4cc,side*rail,2.312,j*1.68,.358,.093,.043);
      box(0x596265,side*(rail+.226),1.881,j*1.52,.094,.016,.257);
      for(const k of [-1,1])box(0xfff8da,side*(rail+.226),1.869,j*1.52+.061*k,.064,.012,.071);
    }
    for(let i=0;i<nWin;i++){
      const z=(i-(nWin-1)/2)*length/nWin;
      frames.push([s,z,side<0]);
      if(side===1)panes.push([z,glassW,sill,sill+glassH]);
      const top=sill+glassH;
      box(0xb8b0a7,s-side*.012,top+.006,z,.037,.046,glassW-.115);
      pad(0xe1dcd7,s-side*.06,top-.008,z,.032,.03,.144);
      pad(0xe1ddd6,s-side*.058,sill-.044,z,.067,.026,glassW-.022);
      box(0x968d7e,s-side*.026,1.18,z+length/nWin/2,.012,1.317,.003);
      if(!st&&THSR)box(0xbcb7a7,s-side*.028,1.805,z+.405,.08,.103,.062);
      if(kq)box(steel,s+.032*side,1.19,z,.063,.8,.028);
      if(classic){
        const post=z+pitch;
        box(chu?0x317969:0x877f70,s-side*.041,1.184,post,.02,1.36,.016);
        box(steel,s-side*.245,1.996,post,.495,.031,.025,0,0,side*.29);
        box(steel,s-side*.038,1.877,post,.05,.162,.032);
      }
      if(tilt){
        box(0x576067,side*(rail+.22),1.882,z,.221,.024,.104);
        for(const d of [-1,1])box(0xfff3d6,side*(rail+.22+d*.045),1.867,z,.047,.01,.046);
        if(taroko)pad(steel,s-side*.065,1.604,z+.37,.053,.094,.024);
      }
    }
    for(let i=0;i<rows;i++){
      const z=rowZ(i), count=countSide(side);
      const reverse=express&&i>=rows/2;
      for(let k=0;k<count;k++) places.push([side*(outer-k*spacing),z,reverse]);
      // Shared armrests sit between the cushions, never through the upholstery.
      for(let k=0;k<=count;k++)arms.push([side*(outer+(.5-k)*spacing),z,reverse]);
      handles.push([side*(outer-(count-1)*spacing-.188),z,reverse]);
      const center=side*(outer-(count-1)*spacing/2);
      box(0x22282c,center,.305,z,.895*spacing*count,.086,.37);
      for(const d of [-1,1])box(0x363a41,center+d*.3,.138,z,.089,.29,.31);
    }
    // Vestibules beyond the last window bay.
    for(const d of [-1,1]){
      const edge=length/2, cz=d*8.94, end=8.415;
      box(wall,s,1.18,d*(edge+end)/2,.085,2.36,end-edge+.008);
      box(wall,s,2.17,cz,.106,.44,1.16);
      for(const k of [-1,1])box(trim,s,1.02,cz+k*.527,.114,2.04,.109);
      const slide=new T.Group(), door=batch(slide);
      door.box(doorPaint??wall,0,.425,0,.077,.85,1);
      door.box(doorPaint??wall,0,1.852,0,.076,.254,1);
      for(const k of [-1,1])door.box(doorPaint??wall,0,1.28,k*.359,.073,.9,.28);
      door.finish();slide.position.set(s+.046*side,0,cz);group.add(slide);
      doors.push({slide,side,base:cz,leaf:-d,travel:1.05});
      box(0xe8b94c,s-side*.091,.016,cz,.145,.021,1.01);
    }
  }
  windowPanel();

  // Procedural woven patterns. 700T has staggered bands, N700ST has a pale
  // chequerboard broken by rows of blue mountain peaks.
  const cloth=document.createElement('canvas');
  cloth.width=256;cloth.height=512;
  const ctx=cloth.getContext('2d');
  const palette=st?['#8eb6d2','#a3c7df','#99c1da','#afcfe1','#87afcf']:
    THSR?['#589297','#558189','#5d939b','#416777','#647888']:
    chu?['#892f40','#982d3c','#a33448']:pp?['#282f6a','#323b74','#384275']:
    taroko?['#23456b','#254d77','#20416b']:puyuma?['#343c59','#222e51','#263964']:
    tra?['#89888a','#858689','#919294']:express?['#684178','#775285','#6f507f']:['#443676','#453f91','#4a417f'];
  for(let j=0;j<64;j++){
    const w=st?16:THSR?[51,64,40,84][j%4]:8;
    for(let k=-1;k<=256/w;k++){
      ctx.fillStyle=palette[(j*5+k*7+Math.floor(j/4)*3+100)%palette.length];
      ctx.fillRect(k*w+(st?0:j*19%w),j*8,w,8);
    }
  }
  if(st)for(let y=0;y<512;y+=114)for(let i=0;i<6;i++){
    const x=i*48-14+(y/114%2)*16, h=30+12*((i+2*y/114)%3);
    ctx.fillStyle=['#47789e99','#507fa980','#436b9799'][i%3];
    ctx.beginPath();ctx.moveTo(x-25,y+h);ctx.lineTo(x,y);ctx.lineTo(x+25,y+h);ctx.fill();
  }
  if(kq)for(let y=0;y<512;y+=47)for(let x=0;x<256;x+=42){
    ctx.fillStyle='#cb345e';ctx.beginPath();ctx.ellipse(x+13,y+14,6,8,0,0,Math.PI*2);ctx.fill();
  }
  if(pp)for(let y=0;y<512;y+=21)for(let x=0;x<256;x+=22){
    ctx.fillStyle=['#b299bb','#ac7b98','#91a9dc'][(x/22+y/21)%3];
    ctx.fillRect(x+y%2*11,y,4,4);
  }
  if(puyuma){
    for(const x of [0,206]){
      ctx.fillStyle='#ac2339';ctx.fillRect(x,0,50,512);
      ctx.fillStyle='#db5756';ctx.fillRect(x?206:46,0,4,512);
    }
    ctx.fillStyle='#8292b5';
    for(let y=0;y<512;y+=12)for(let x=53;x<204;x+=13)ctx.fillRect(x+y%9,y,2,4);
  }
  for(let i=0;i<256;i+=3){ctx.fillStyle='#fcffff19';ctx.fillRect(i,0,1,512);}
  for(let i=0;i<512;i+=2){ctx.fillStyle='#20355021';ctx.fillRect(0,i,256,1);}
  const fabric=new T.CanvasTexture(cloth);fabric.encoding=T.sRGBEncoding;fabric.anisotropy=4;
  const upholstery=new T.MeshBasicMaterial({map:fabric,vertexColors:true,side:T.DoubleSide,toneMapped:false});
  // Continuous rounded sections, listed as height, centre, width, depth,
  // and forward sweep of the wings. The cloth follows the curvature of the seat.
  function cushion(levels,horizontal=false){
    const pos=[],color=[],uv=[],idx=[],n=32;
    for(let j=0;j<levels.length;j++){
      const [y,z,w,d,lip=0]=levels[j];
      for(let i=0;i<=n;i++){
        const a=2*Math.PI*i/n;
        const round=v=>Math.sign(v)*Math.pow(Math.abs(v),.36);
        const u=round(Math.cos(a)),v=round(Math.sin(a)),x=u*w/2;
        const slope=z+d*v/2-lip*u*u;
        pos.push(x,horizontal?slope:y,horizontal?y:slope);
        uv.push(.5+x/.49,(y-levels[0][0])/(levels.at(-1)[0]-levels[0][0])*(horizontal?.55:1));
        const shade=(.96-.23*Math.pow(Math.abs(u),7)+.05*u)*(horizontal?.69+.3*v:.79+.17*(y-.4)+.12*(j===levels.length-2)+.048*Math.sin(2*j));
        color.push(shade,shade,shade);
        const k=pos.length/3-1;
        if(j&&i)idx.push(k-1,k-n-2,k,k,k-n-2,k-n-1);
      }
    }
    const geo=new T.BufferGeometry();
    for(const [key,data,size] of [['position',pos,3],['color',color,3],['uv',uv,2]])geo.setAttribute(key,new T.Float32BufferAttribute(data,size));
    geo.setIndex(idx);instances(geo,upholstery,places);
  }
  cushion([[-.308,.425,.37,.001],[-.288,.424,.435,.107],[-.254,.42,.455,.146],[.08,.405,.455,.119],[.22,.4,.412,.083],[.23,.4,.37,.001]],true);
  const top=st?1.32:THSR?1.29:tra?1.265:tilt?1.244:classic?1.206:1.17;
  cushion([[.418,.154,.393,.002],[.47,.155,.448,.14,.022],[.564,.16,.46,.183,.027],[.737,.191,.444,.151,.027],
    [.939,.235,.434,.131,.03],[top-.228,.263,.437,.134,.027],[top-.108,.281,.456,.154,st?.077:.035],
    [top-.057,.288,st?.49:.458,.174,st?.081:.04],[top-.015,.288,.439,.139,st?.068:.04],[top,.286,.386,.002,.035]]);
  const backs=batch(group),soft=new T.BoxGeometry(1,1,1,5,5,5),v=new T.Vector3(),r=v.clone();
  const a=soft.attributes.position;
  for(let i=0;i<a.count;i++){
    v.fromBufferAttribute(a,i);r.copy(v).clampScalar(-.355,.355);v.sub(r).normalize().multiplyScalar(.145).add(r);
    a.setXYZ(i,v.x,v.y,v.z);
  }
  soft.computeVertexNormals();
  const detail=(factory,...args)=>factory.shape(soft,...args);
  if(!st){
    const clothColor=kq?0xb92940:0xf7f5ee;
    detail(backs,clothColor,0,top-.085,.184,.306,.197,.026,.14);
    detail(backs,clothColor,0,top-.011,.278,.312,.036,.185,0);
    detail(backs,clothColor,0,top-.037,.373,.308,.076,.013,.11);
  }else detail(backs,0x506c87,0,top-.008,.275,.287,.018,.046);
  if(classic||taroko){
    // No rear tray. The TEMU1000 table folds into the armrest.
    const rim=classic?0x777775:0x3d4755;
    detail(backs,rim,0,.758,.29,.382,.252,.037,.16);
    detail(backs,0x313a46,0,.765,.31,.354,.216,.019,.16);
    for(let i=-7;i<=7;i++)for(const d of [-1,1])backs.box(0x697681,i*.021,.761,.321,.004,.183,.004,.16,0,d*.25);
    detail(backs,rim,0,.864,.349,.373,.026,.031,.16);
    if(classic){
      detail(backs,0xabb3b2,0,.981,.352,.133,.027,.016,.14);
      detail(backs,0x333637,0,.979,.36,.116,.005,.005);
      detail(backs,0x393b40,0,.257,.292,.306,.047,.131,-.25);
    }
  }else if(!kq){
    const tray=st?0xd4d4d2:tra?0xb4b5b7:0xc3c3bc;
    detail(backs,0x525a61,0,.854,.311,.394,.36,.038,.16);
    detail(backs,tray,0,.854,.333,.38,.336,.034,.16);
    detail(backs,0x626c75,0,1.019,.38,.072,.025,.022);
    detail(backs,0xe2ddd6,0,1.02,.393,.061,.016,.012);
    detail(backs,0x343d47,0,.582,.259,.352,.191,.038,.16);
    for(let i=-7;i<=7;i++)for(const d of [-1,1])backs.box(0x707a83,i*.021,.58,.281,.003,.156,.004,.16,0,d*.28);
    detail(backs,0x434d55,0,.661,.304,.361,.023,.025,.16);
    if(st){
      detail(backs,0xd5d7d6,.124,1.121,.348,.052,.065,.026,.12);
      detail(backs,0xf6f6ee,.124,1.11,.368,.05,.021,.031);
    }
  }else{
    detail(backs,0x423771,0,.771,.286,.424,.509,.054,.158);
    detail(backs,0x8f2e49,0,top-.083,.387,.438,.184,.036,.056);
    for(let i=-3;i<=3;i++)for(let j=0;j<5;j++)
      backs.box(0x943e67,i*.054,.61+j*.074,.298+j*.012,.011,.014,.008);
  }
  if(tra)for(const d of [-1,1])backs.box(d<0?0xd6804f:0x376d99,d*.22,1.08,.24,.015,.045,.044,.1);
  positionAll(backs.finish(places.length),places);
  if(kq){
    // A curved rail wraps over the aisle side of each reversible seat pair.
    const railPath=[[.077,.819],[.139,.858],[.139,1.079],[.096,1.158],
      [.007,1.182],[-.089,1.173],[-.143,1.113],[-.143,.862],[-.076,.819]];
    const bar=new T.TubeGeometry(new T.CatmullRomCurve3(railPath.map(([z,y])=>new T.Vector3(0,y,z))),22,.014,10);
    const pair=batch(group);
    for(const d of [-1,1]){
      pair.shape(bar,0x3d4770,d*.321,0,.251,1,1,1);
      detail(pair,0x414d73,d*.321,.621,-.016,.051,.111,.326);
      detail(pair,0x79849a,d*.321,.67,-.078,.054,.036,.207);
    }
    bar.dispose();positionAll(pair.finish(rows),Array.from({length:rows},(_,i)=>[0,rowZ(i),false]));
    // Double grab straps at the door and every other bay.
    const ring=new T.TorusGeometry(.057,.011,6,20);
    for(const d of [-1,1]){
      strip(steel,d*.503,2.24,.033,.034);
      for(let i=0;i<rows;i++){
        const z=rowZ(i);
        box(0xe4daca,d*.503,2.125,z,.032,.226,.014);
        box(steel,d*.503,2.204,z,.045,.046,.022);
        shape(ring,0xf4efda,d*.503,1.954,z,1,1,1);
      }
    }
    ring.dispose();
  }
  const arm=batch(group),metal=st?0xcacbd0:THSR?0x938f88:0x545765;
  detail(arm,metal,0,.467,.102,.052,.38,.086,-.14);
  detail(arm,metal,0,.622,-.072,.057,.072,.469,.02);
  detail(arm,st?0xf1e6d5:THSR?0xa8a59b:0x565568,0,.661,-.073,.06,.029,.474,.021);
  detail(arm,metal,0,.584,-.255,.057,.071,.092,.38);
  detail(arm,metal,0,.32,-.009,.052,.106,.356,.3);
  if(st||express||tra){
    arm.box(st?0xf6edda:0x2a2e34,0,.587,-.313,.047,.027,.008,-.31);
    for(const d of [-1,1])arm.box(0x343a41,d*.009,.586,-.318,.004,.012,.003);
  }
  if(taroko)detail(arm,0x657080,0,.526,-.071,.051,.172,.406);
  positionAll(arm.finish(arms.length),arms);
  if(THSR){
    const h=batch(group);
    h.tube(st?0xbfbab0:0x645f59,0,top-.008,.248,.018,.068);
    h.shape(new T.SphereGeometry(1,12,9),st?0xe8e0d1:0x9d968e,0,top+.031,.248,.029,.029,.029);
    positionAll(h.finish(handles.length),handles);
  }
  soft.dispose();
  // The airport express has opposing rows. Use a forward-facing pair in
  // the front half, next to the rear half of a shared window. On the
  // Keikyu this places the centre window mullion ahead of the passenger.
  // The 16-row coaches have an even number of windows. Choose the rear
  // seat of a bay so the pillar falls behind the seated passenger.
  const selectedRow=rows/2+(express?-4:classic?5:4);
  const seated={x:outer,y:THSR?1.206:1.19,z:rowZ(selectedRow)+(express?.06:.025),
    yaw:st?1.05:THSR?.93:tra?.84:classic?.76:tilt?.94:kq?1.165:.77,tilt:-.06};
  if(express)seated.glassZ=-seatZ;
  // The shared Keikyu bay has a central mullion. A camera just ahead
  // of it lies inside a backrest. Look through the rear pane instead.
  const eyeZ=seatZ+(kq?.41:classic?.128:THSR?-.116:-.097);
  const eyeX=span-(kq?.461:Math.min(.638,glassW*.90));
  return {panes,seated,doorPaint,benchZ:express?seated.z:undefined,seatZ:eyeZ,aisleX,
    eyeX,portraitX:THSR?.204:.16,eyeY:1.184,doorZ:8.94,doorEyeX:.31,doorAngle:Math.PI/2};
}
