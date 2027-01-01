/* Standard class, looking south from Nangang. The windows and seats use the
   same row pitch. Contours and materials are inferred from the linked photos. */
export function buildStandardCoach({T,group,batch,box,pad,shape,strip,doors,steel,TRAIN,THSR,thsrStops}){
  const st=TRAIN.key==='n700st', express=TRAIN.key==='ap2000', kq=TRAIN.key==='kk2100', tra=TRAIN.key==='emu3000';
  // The walkable Live saloon provides its own signs, seat trim and textures.
  const hsr=THSR&&!!thsrStops;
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
  const places=[],arms=[],handles=[],frames=[],panes=[],sockets=[];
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
        const f=hsr?.88-.12*Math.pow(2*v/h,2)-.12*Math.sin(a):.95-.10*Math.pow(2*v/h,2)+.042*Math.sin(a);
        c.set(paint);colors.push(c.r*f,c.g*f,c.b*f);
        if(!first){
          const k=at+i,j=at+(i+1)%24;
          indices.push(k-24,j-24,j,k-24,j,k);
        }
      }
    };
    const width=pitch*rows/nWin;
    if(hsr){
      // One moulding per window. A narrow glass seal sits on the far edge
      // of the reveal, leaving the rounded sill facing the passenger.
      outline(-.018,width,1.36,.001,0x817e78,true);
      outline(-.024,width-.006,1.355,.003,0xb3aea6);
      outline(-.032,width-.028,1.34,.013,wall);
      outline(-.036,glassW+.18,glassH+.19,.174,st?0xf3efe9:0xf7f1db);
      outline(-.039,glassW+.11,glassH+.11,.133,0xfffcf4);
      outline(-.038,glassW+.084,glassH+.08,.123,st?0xdce5ed:0xebe3d4);
      outline(-.026,glassW+.054,glassH+.05,.114,st?0xa9bfd1:0xbcb4a8);
      outline(.022,glassW+.025,glassH+.02,.107,st?0xc4d5e3:0xe1d8c7);
      outline(.039,glassW+.019,glassH+.016,.106,0xfdf9ef);
      outline(.043,glassW+.011,glassH+.009,.104,0x736e64);
      outline(.051,glassW,glassH,.103,0x303736);
    }else{
      outline(.02,width+.002,1.36,.001,wall,true);
      outline(-.019,width-.038,1.33,.085,wall);
      outline(-.035,glassW+.19,glassH+.18,.19,0xf8f6f2);
      outline(-.048,glassW+.118,glassH+.115,.154,wall);
      outline(-.045,glassW+.094,glassH+.09,.142,trim);
      outline(-.032,glassW+.079,glassH+.075,.136,0xfffdf7);
      outline(.034,glassW+.027,glassH+.024,.113,0xb8b4ad);
      outline(.04,glassW+.013,glassH+.011,.11,0x384454);
      outline(.08,glassW,glassH,.103,0x263748);
    }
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
    box(st?0xb0bbc2:hsr?0x158998:THSR?0x3b6069:0x7c8991,side*rail,1.951,0,.047,.119,17.4);
    box(0xe9e6de,side*rail,2.014,0,.052,.014,17.4);
    box(0xfff9ec,side*(rail-.07),2.285,0,.115,.013,18.81);
    if(!st)box(0x5f6769,side*(rail+.06),1.885,0,.07,.014,17.38);
    strip(0xbdbeb7,side*(rail+.12),2.342,.36,.091);
    strip(0xffffeb,side*(rail-.072),2.298,.186,.037);
    strip(0xe6e4dd,side*(rail-.195),2.36,.073,.093);
    for(let i=0;i<4;i++)strip(0x989fa0,side*(rail+.073+.035*i),2.277,.019,.024);
    for(let j=-5;j<=5;j++){
      box(0xd3d4cc,side*rail,2.312,j*1.68,.358,.093,.043);
      if(hsr)continue;
      box(0x596265,side*(rail+.226),1.881,j*1.52,.094,.016,.257);
      for(const k of [-1,1])box(0xfff8da,side*(rail+.226),1.869,j*1.52+.061*k,.064,.012,.071);
    }
    for(let i=0;i<nWin;i++){
      const z=(i-(nWin-1)/2)*length/nWin;
      frames.push([s,z,side<0]);
      if(side===1)panes.push([z,glassW,sill,sill+glassH]);
      const top=sill+glassH;
      if(hsr){
        const shade=st?0xdce0e1:0xe9e4d8;
        pad(shade,s,top-.004,z,.041,.039,glassW-.063);
        pad(0x8d8881,s-side*.022,top-.005,z,.012,.017,.107);
        pad(0xf7f3eb,s-side*.033,top-.002,z,.026,.013,.125);
        pad(shade,s-side*.047,sill-.02,z,st?.058:.078,.022,glassW-.086);
        for(const d of [-1,1]){
          pad(trim,s-side*.039,sill-.052,z+d*glassW*.32,.009,.014,.014);
          const hook=z+d*(pitch/2-.105);
          pad(0x978e81,s-side*.035,1.689,hook,.009,.084,.026);
          pad(shade,s-side*.04,1.69,hook,.012,.077,.021);
        }
        const count=countSide(side);
        if(!st){
          box(0x656966,side*(rail+.23),1.882,z,.178,.016,.34);
          for(let k=0;k<count;k++)
            pad(0xfff6ce,side*(rail+.23),1.871,z+(k-(count-1)/2)*.101,.134,.01,.082);
        }
        continue;
      }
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
      for(let k=0;k<=count;k++){
        const location=[side*(outer+(.5-k)*spacing),z,reverse];
        arms.push(location);
        if(hsr&&st&&k)sockets.push(location);
      }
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
  let cabinControls,rackGlow;
  windowPanel();

  if(hsr){
    // The 700T has a lit ceiling slot and a turquoise baggage lip.
    // The N700ST's indirect light washes the luggage shelf before arrival.
    // https://www.thsrc.com.tw/event/thsr20/n700st/index.html
    // https://commons.wikimedia.org/wiki/File:THSR_700T_seat_2nd.jpg
    const length=pitch*rows+.56;
    const cove=new T.PlaneGeometry(.534,length,8,1);
    const shelf=new T.PlaneGeometry(.455,length,8,1);
    const tint=(geo,ramp)=>{
      const col=[];
      for(let i=0;i<18;i++){
        const c=new T.Color(ramp[i%9]);col.push(c.r,c.g,c.b);
      }
      geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
    };
    tint(cove,st?[0xc1b9ac,0xe4daca,0xffebcd,0xfff9e7,0xfffefb,0xfff3d9,0xf2e5c7,0xcac3b5,0x706860]:
      [0xb2afa5,0xc9c1b4,0xe4ddcb,0xffffed,0xfffffc,0xfffffe,0xfff7dc,0xc0b5a1,0x7f7361]);
    tint(shelf,[0x8e8778,0xb6ac98,0xded7c8,0xffefdd,0xfff6e6,0xfbeedc,0xf6eada,0xe7dfd4,0xc4beb2]);
    const light=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
    rackGlow=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
    for(const side of [-1,1]){
      const arch=new T.Mesh(cove,light);
      arch.position.set(side*.94,2.258,0);arch.rotation.x=Math.PI/2;
      arch.scale.x=side;group.add(arch);
      if(st){
        const lip=new T.Mesh(shelf,rackGlow);
        lip.position.set(side*1.325,1.874,0);lip.rotation.x=Math.PI/2;lip.scale.x=side;group.add(lip);
      }
      box(0xcccac0,side*.36,2.353,0,.692,.033,length,0,0,-side*.034);
      box(0xdad7cc,side*.676,2.289,0,.079,.129,length);
      box(0x867f6e,side*.712,2.261,0,.02,.014,length);
      for(let j=0;j<3;j++)box(0x837e77,side*(.028+.023*j),2.338,0,.014,.025,length);
      for(let j=-4;j<=4;j++)box(0xa8a295,side*.363,2.329,j*2.034,.692,.019,.012,0,0,-side*.034);
      box(0x817769,side*1.539,1.852,0,.062,.052,length);
      box(0x736958,side*1.102,1.896,0,.035,.021,length);
      box(0xaaa69b,side*1.078,1.887,0,.042,.011,length);
    }
    // Window A, aisle C / D, window E. Number the model's regular rows
    // from the Zuoying end. Individual car plans and accessible bays vary.
    const card=document.createElement('canvas');card.width=512;card.height=512;
    const g=card.getContext('2d'),pos=[],uv=[],idx=[];
    g.fillStyle=st?'#eeece7':'#eee9df';g.fillRect(0,0,512,512);
    g.textAlign='center';g.textBaseline='middle';
    for(const side of [-1,1])for(let i=0;i<rows;i++){
      const u=side>0?256:0,v=i*32,z=rowZ(i);
      g.fillStyle='#354456';g.fillRect(u+10,v+1,52,30);
      g.font='bold 27px sans-serif';g.fillStyle='#fff';g.fillText(i+1,u+36,v+17);
      const letters=side>0?'ABC':'DE';
      g.fillStyle='#283743';g.font='600 24px sans-serif';
      for(let k=0;k<letters.length;k++)
        g.fillText(letters[k],u+155+54*(k-(letters.length-1)/2),v+17);
      const a=pos.length/3,x=side*(span-.043);
      for(const [dx,dy] of [[-1,1],[1,1],[-1,-1],[1,-1]]){
        pos.push(x,1.746+dy*.023,z+dx*side*.184);
        uv.push((u+128+dx*126)/512,1-(v+16-dy*15)/512);
      }
      idx.push(a,a+2,a+1,a+1,a+2,a+3);
    }
    const geo=new T.BufferGeometry(),labels=new T.CanvasTexture(card);
    labels.encoding=T.sRGBEncoding;labels.anisotropy=4;
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);
    group.add(new T.Mesh(geo,new T.MeshBasicMaterial({map:labels,toneMapped:false})));
  }

  // Procedural woven patterns. 700T has staggered bands, N700ST has a pale
  // chequerboard broken by rows of blue mountain peaks.
  const cloth=document.createElement('canvas');
  cloth.width=256;cloth.height=512;
  const ctx=cloth.getContext('2d');
  const palette=hsr?(st?['#96bad3','#7e9fbf','#c3dce2','#99bfd4','#b6d3e2']:['#418c94','#47828b','#484e68','#39465d','#6da5b0','#31696b','#82859b']):
    st?['#8eb6d2','#a3c7df','#99c1da','#afcfe1','#87afcf']:
    THSR?['#589297','#558189','#5d939b','#416777','#647888']:
    chu?['#892f40','#982d3c','#a33448']:pp?['#282f6a','#323b74','#384275']:
    taroko?['#23456b','#254d77','#20416b']:puyuma?['#343c59','#222e51','#263964']:
    tra?['#89888a','#858689','#919294']:express?['#684178','#775285','#6f507f']:['#443676','#453f91','#4a417f'];
  if(hsr&&!st){
    // Short bands are woven in columns of varying heights on the 700T.
    for(let x=0;x<256;x+=39){
      for(let y=0;y<512;){
        const seed=Math.floor((1+Math.sin(81*x+43*y))*684);
        const h=4+seed%8;
        ctx.fillStyle=palette[y%3===0?seed%2:seed%palette.length];
        ctx.fillRect(x,y,39,h);y+=h;
      }
    }
  }else for(let j=0;j<64;j++){
    const w=hsr?14:st?16:THSR?[51,64,40,84][j%4]:8;
    for(let k=-1;k<=256/w;k++){
      const swatch=hsr?Math.floor((Math.cos(37*k+14*j)+1)*143.8):j*5+k*7+Math.floor(j/4)*3+100;
      ctx.fillStyle=palette[swatch%palette.length];
      ctx.fillRect(k*w+(st?0:j*19%w),j*8,w,8);
    }
  }
  if(hsr&&st){
    for(let y=16;y<512;y+=97){
      for(let i=0;i<6;i++){
        const x=i*50-17+29*Math.cos(y*.2), h=22+11*((i+Math.floor(y/97))%2);
        ctx.fillStyle=i%3?'#2e557f90':'#38597b6e';
        ctx.beginPath();ctx.moveTo(x-19,y+35);ctx.lineTo(x,y+35-h);ctx.lineTo(x+19,y+35);ctx.fill();
      }
    }
    for(const y of [107,204,302,400]){
      ctx.fillStyle='#2c3e5190';ctx.fillRect(0,y,256,2);
      ctx.fillStyle='#e5f7ffac';ctx.fillRect(0,y+2,256,1);
    }
  }else if(st)for(let y=0;y<512;y+=114)for(let i=0;i<6;i++){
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
  if(hsr){
    for(let i=1;i<=8000;i++){
      ctx.fillStyle=i%2?'#f4f7f639':'#15202b4a';
      ctx.fillRect(i*127%256,(i*211+Math.floor(i/256)*79)%512,1,2);
    }
    for(const x of [25,230]){
      ctx.fillStyle='#101a2b30';ctx.fillRect(x,0,2,512);
      ctx.fillStyle='#dbffff35';ctx.fillRect(x+2,0,1,512);
    }
  }
  const fabric=new T.CanvasTexture(cloth);fabric.encoding=T.sRGBEncoding;fabric.anisotropy=4;
  const upholstery=new T.MeshBasicMaterial({map:fabric,vertexColors:true,side:T.DoubleSide,toneMapped:false});
  // Continuous rounded sections, listed as height, centre, width, depth,
  // and forward sweep of the wings. The cloth follows the curvature of the seat.
  function cushion(levels,horizontal=false){
    const pos=[],color=[],uv=[],idx=[],n=hsr?(horizontal?20:40):32;
    for(let j=0;j<levels.length;j++){
      const [y,z,w,d,lip=0]=levels[j];
      for(let i=0;i<=n;i++){
        const a=2*Math.PI*i/n;
        const round=v=>Math.sign(v)*Math.pow(Math.abs(v),hsr?.475:.36);
        const u=round(Math.cos(a)),v=round(Math.sin(a)),x=u*w/2;
        const slope=z+d*v/2-lip*u*u;
        pos.push(x,horizontal?slope:y,horizontal?y:slope);
        uv.push(.5+x/.49,(y-levels[0][0])/(levels.at(-1)[0]-levels[0][0])*(horizontal?.55:1));
        let shade=(.96-.23*Math.pow(Math.abs(u),7)+.05*u)*(horizontal?.69+.3*v:.79+.17*(y-.4)+.12*(j===levels.length-2)+.048*Math.sin(2*j));
        if(hsr){
          // Extra occlusion at the sewn side bolster and seat crease.
          const seam=Math.exp(-Math.pow((Math.abs(u)-.78)*22,2));
          shade*=1-.17*seam-.23*Math.pow(Math.abs(u),8);
          if(horizontal)shade*=1-.55*Math.max(0,(y-.02)*6);
          else if(v<0)shade*=.57+.43*Math.min(1,(y-.42)*3.4)+.32*Math.pow(Math.abs(u),3);
          else if(y<1.055)shade*=.72;
        }
        color.push(shade,shade,shade);
        const k=pos.length/3-1;
        if(j&&i)idx.push(k-1,k-n-2,k,k,k-n-2,k-n-1);
      }
    }
    const geo=new T.BufferGeometry();
    for(const [key,data,size] of [['position',pos,3],['color',color,3],['uv',uv,2]])geo.setAttribute(key,new T.Float32BufferAttribute(data,size));
    geo.setIndex(idx);
    const seats=instances(geo,upholstery,places);
    if(hsr){
      // Bake window fill and contact shade per position, not per frame.
      const c=new T.Color();
      places.forEach(([x,z],i)=>{
        const sky=Math.abs(x)/outer,bounce=.77+.19*sky+.046*Math.cos(z*8+x);
        seats.setColorAt(i,c.setRGB(bounce+.055,bounce+.018*sky,bounce+.061*sky));
      });
    }
  }
  cushion([[-.308,.425,.37,.001],[-.288,.424,.435,.107],[-.254,.42,.455,.146],[.08,.405,.455,.119],[.22,.4,.412,.083],[.23,.4,.37,.001]],true);
  const top=st?1.32:THSR?1.29:tra?1.265:tilt?1.244:classic?1.206:1.17;
  // Standard N700ST: the top rolls towards the passenger and the wings
  // wrap forward. Proportions are inferred from the published preview.
  if(hsr&&st)cushion([[.418,.154,.393,.002],[.47,.159,.445,.13,.019],[.515,.151,.457,.165,.02],
    [.61,.163,.459,.188,.041],[.71,.187,.452,.16,.041],[.946,.237,.441,.115,.036],
    [1.084,.266,.458,.109,.048],[1.171,.27,.468,.133,.061],[1.22,.26,.477,.152,.071],
    [1.27,.243,.484,.166,.072],[1.297,.229,.479,.136,.068],[1.315,.212,.46,.072,.064],[top,.208,.419,.002,.058]]);
  else cushion([[.418,.154,.393,.002],[.47,.155,.448,.14,.022],[.564,.16,.46,.183,.027],[.737,.191,.444,.151,.027],
    [.939,.235,.434,.131,.03],[top-.228,.263,.437,.134,.027],[top-.108,.281,.456,.154,st?.077:.035],
    [top-.057,.288,st?.49:.458,.174,st?.081:.04],[top-.015,.288,.439,.139,st?.068:.04],[top,.286,.386,.002,.035]]);
  // Three bevel bands suffice on fittings once the fabric and the folding
  // table have their own surfaces. This geometry repeats on every seat.
  const cuts=hsr?3:5;
  const backs=batch(group),soft=new T.BoxGeometry(1,1,1,cuts,cuts,cuts),v=new T.Vector3(),r=v.clone();
  const a=soft.attributes.position;
  for(let i=0;i<a.count;i++){
    v.fromBufferAttribute(a,i);
    if(hsr)for(const axis of ['x','y','z'])if(Math.abs(v[axis])<.3)v[axis]=Math.sign(v[axis])*.355;
    r.copy(v).clampScalar(-.355,.355);v.sub(r).normalize().multiplyScalar(.145).add(r);
    a.setXYZ(i,v.x,v.y,v.z);
  }
  soft.computeVertexNormals();
  const detail=(factory,...args)=>factory.shape(soft,...args);
  function standardSeat(){
    // One small atlas and one instanced draw for every row. A simulator
    // route diagram replaces the operator's printed notices and adverts.
    const print=document.createElement('canvas');print.width=512;print.height=512;
    const pen=print.getContext('2d');
    const paper=pen.createLinearGradient(0,0,0,182);
    paper.addColorStop(0,'#c8c9c6');paper.addColorStop(.12,'#fffdf6');paper.addColorStop(1,'#e5e5df');
    pen.fillStyle=paper;pen.fillRect(0,0,512,182);
    pen.fillStyle='#244052';pen.font='bold 20px sans-serif';
    pen.fillText('台灣高鐵',19,36);
    pen.font='bold 15px sans-serif';pen.fillText('Taiwan High Speed Rail',114,35);
    pen.fillStyle='#ba5519';pen.fillText(st?'N700ST':'700T',433,35);
    pen.fillStyle='#c56223';pen.fillRect(23,116,466,5);
    pen.textAlign='center';pen.font='bold 20px sans-serif';
    thsrStops.forEach((station,i)=>{
      const x=23+i*466/(thsrStops.length-1);
      pen.fillStyle='#344856';pen.fillText(station.name,x,i%2?158:97,40);
      pen.beginPath();pen.arc(x,118,6,0,Math.PI*2);
      pen.fillStyle='#fff';pen.fill();pen.lineWidth=3;pen.strokeStyle='#ad4f21';pen.stroke();
    });
    // Illustrated magazine and the edge of the safety card behind a net.
    pen.fillStyle='#243543';pen.fillRect(0,184,512,200);
    pen.fillStyle='#be4826';pen.fillRect(32,184,335,200);
    pen.fillStyle='#fff4dc';pen.fillRect(42,204,325,184);
    pen.fillStyle='#577b89';pen.fillRect(164,184,319,200);
    pen.fillStyle='#fdcf89';pen.beginPath();pen.arc(415,259,35,0,Math.PI*2);pen.fill();
    pen.fillStyle='#193849';pen.beginPath();pen.moveTo(164,252);pen.lineTo(288,307);
    pen.lineTo(420,251);pen.lineTo(483,281);pen.lineTo(483,384);pen.lineTo(164,384);pen.fill();
    pen.fillStyle='#fff3ce';pen.font='bold 49px serif';pen.fillText('鐵 道 旅 行',315,241);
    pen.lineWidth=3;pen.strokeStyle='#141e28ce';pen.beginPath();
    for(let x=-100;x<612;x+=20)for(const d of [-1,1]){
      pen.moveTo(x,210);pen.lineTo(x+d*100,384);
    }
    pen.stroke();
    pen.fillStyle='#faf8ef';pen.fillRect(0,385,512,127);
    for(let i=386;i<512;i+=3){pen.fillStyle='#968e7a13';pen.fillRect(0,i,512,1);}
    pen.fillStyle='#d57a33';pen.fillRect(45,228,91,5);
    pen.fillStyle='#8c4035';pen.font='600 19px sans-serif';pen.fillText('安全須知',95,223);
    pen.fillStyle='#5f635a';pen.font='12px sans-serif';pen.fillText('Safety Guide',95,249);
    for(let y=258;y<360;y+=6)pen.fillRect(57,y,y%9?77:48,1);
    for(let x=0;x<512;x+=5){
      pen.fillStyle=x%10?'#c0c6cd19':'#5042340e';pen.fillRect(x,390,2,115);
    }
    const texture=new T.CanvasTexture(print);texture.encoding=T.sRGBEncoding;
    texture.anisotropy=4;
    const pos=[],col=[],uv=[],idx=[];
    function wrap(width,sections,bend=0){
      const steps=bend?8:1;
      sections.forEach(([y,z,pixel,light],row)=>{
        for(let j=0;j<=steps;j++){
          const u=j/steps,edge=(2*u-1)**2;
          const k=pos.length/3;
          pos.push((u-.5)*width,y,z-bend*edge);
          const f=light*(bend?1-.13*edge+.043*Math.cos(j*2.4):1);
          col.push(f,f,f);uv.push(.004+.992*u,1-pixel/512);
          if(j&&row)idx.push(k-steps-2,k-steps-1,k,k-steps-2,k,k-1);
        }
      });
    }
    if(!st)wrap(.256,[
      [1.056,.178,510,.46],[1.06,.175,504,.86],[1.071,.179,495,1],
      [1.15,.197,459,.9],[1.216,.195,419,.96],[1.237,.196,410,1.08],
      [1.26,.204,404,1.1],[1.282,.221,395,1.15],[1.295,.286,390,1.2],
      [1.28,.361,395,1.08],[1.256,.379,426,.93],[1.222,.38,485,.84],[1.217,.379,510,.54]
    ],.012);
    const wide=st?.407:.38,paint=st?0xe2e1dd:0xcac8be;
    const table=batch(group);
    detail(table,0xb9b7af,0,.852,.321,wide+.012,.313,.022,.16);
    detail(table,paint,0,.852,.334,wide,.306,.025,.16);
    detail(backs,0x626668,0,1.011,.367,.073,.029,.022);
    detail(backs,0xeae6d9,0,1.008,.382,.058,.015,.017);
    for(const d of [-1,1]){
      backs.box(0x878886,d*(wide/2-.018),.698,.315,.027,.016,.027,.16);
      backs.box(0xbbbab5,d*(wide/2-.018),.699,.33,.021,.011,.005,.16);
    }

    detail(backs,0x464c4e,0,.576,.264,.343,.195,.038,.16);
    wrap(.298,[[.677,.304,186,.9],[.495,.274,380,.52]]);
    detail(backs,0x333c42,0,.655,.306,.345,.02,.018,.16);
    if(st){
      detail(backs,0xc7c9cd,.119,1.103,.313,.05,.063,.035,.12);
      detail(backs,0xf2efea,.119,1.089,.333,.05,.021,.032);
    }
    // One hinge transform is shared by the tray, its printed back and
    // the recessed cup well. The rest of the coach stays instanced.
    const finish=new T.MeshBasicMaterial({map:texture,vertexColors:true,side:T.DoubleSide,toneMapped:false});
    function printed(){
      const geo=new T.BufferGeometry();
      for(const [name,data,size] of [['position',pos,3],['color',col,3],['uv',uv,2]])
        geo.setAttribute(name,new T.Float32BufferAttribute(data,size));
      geo.setIndex(idx);
      pos.length=col.length=uv.length=idx.length=0;
      return instances(geo,finish,places);
    }
    printed();
    wrap(.318,[[.897,.359,3,.99],[.785,.341,178,.9]]);
    const routeMap=printed(),folding=table.finish(places.length);
    positionAll(folding,places);folding.name='thsr-trays';
    const reading=new T.Group();
    group.add(reading);
    function surface(w,h,paint){
      const sheet=document.createElement('canvas');sheet.width=w;sheet.height=h;
      paint(sheet.getContext('2d'),w,h);
      const map=new T.CanvasTexture(sheet);map.encoding=T.sRGBEncoding;map.anisotropy=4;
      return map;
    }
    function plane(parent,map,w,h,transparent=false){
      const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,
        transparent,depthWrite:!transparent,side:T.DoubleSide,toneMapped:false}));
      parent.add(m);return m;
    }
    const laminate=surface(512,384,(g,w,h)=>{
      const c=g.createLinearGradient(0,0,0,h);
      for(const [t,v] of [[0,'#b2afa5'],[.03,'#dad6ca'],[.06,'#eeece5'],[.1,'#d3d0c5'],[.9,'#e3e0d6'],[1,'#f8f8f4']])
        c.addColorStop(t,v);
      g.fillStyle=c;g.fillRect(0,0,w,h);
      for(let i=0;i<6500;i++){
        g.fillStyle=i%2?'#927d5e16':'#ffffff35';g.fillRect(i*87%509,i*i%383,3,1);
      }
      const ring=g.createRadialGradient(131,252,35,131,252,66);
      for(const [t,col] of [[0,'#d1cfc4'],[.42,'#c3c1b5'],[.66,'#929081'],[.72,'#f1f0ed'],[.8,'#dbd9cc'],[1,'#d8d6cd']])
        ring.addColorStop(t,col);
      g.fillStyle=ring;g.beginPath();g.arc(131,252,66,0,Math.PI*2);g.fill();
    });
    const desk=plane(reading,laminate,wide-.021,.281);
    desk.rotation.x=.16;desk.position.set(0,.852,.308);
    // Short angular travel for the 700T; damp the larger N700ST table.
    const lit=surface(256,256,(g,w,h)=>{
      const l=g.createRadialGradient(126,143,15,128,130,124);
      l.addColorStop(0,'#ffda7ee6');l.addColorStop(.55,'#ffd98c96');l.addColorStop(1,'#ffba4900');
      g.fillStyle=l;g.fillRect(0,0,w,h);
    });
    const wash=plane(reading,lit,wide,.317,true);
    wash.material.blending=T.AdditiveBlending;
    const low=plane(group,lit,.418,.407,true);
    low.material.blending=T.AdditiveBlending;
    low.rotation.x=.144;
    // The player only handles the shade at their window. The roller is
    // wound from the top, with a solid, independently moving lower rail.
    const cloth=surface(512,512,(g,w,h)=>{
      const grad=g.createLinearGradient(0,0,w,0);
      for(const [t,c] of [[0,'#74716c'],[.06,'#bfb9a8'],[.22,'#e7dfc8'],[.56,'#ede7d6'],[.94,'#d5cbb4'],[1,'#9e9889']])grad.addColorStop(t,c);
      g.fillStyle=grad;g.fillRect(0,0,w,h);
      for(let i=0;i<h;i+=3){
        g.fillStyle='#806e5527';g.fillRect(0,i,w,1);
        g.fillStyle='#fffbe648';g.fillRect(i,0,1,h);
      }
    });
    const shade=plane(group,cloth,glassW+.026,glassH+.025),handle=new T.Group();
    shade.name='thsr-sunshade';shade.rotation.y=Math.PI/2;group.add(handle);
    const pull=batch(handle);
    pull.box(0xb8b5ad,0,0,0,.019,.026,glassW+.01);
    pull.box(0x817d77,0,-.014,0,.026,.005,glassW);
    detail(pull,0xe5e1d7,0,-.016,0,.069,.018,.131);pull.finish();

    // Match the three 330 ml cans in the vending machine. The profile,
    // rolled rim and ring pull remain visible when the can tips up.
    const can=new T.Group();can.name='thsr-drink';group.add(can);
    const metal=new T.MeshPhongMaterial({color:0xb5bec1,shininess:51,specular:0xe3eef0});
    const profile=[[0,0],[.028,0],[.028,.002],[.032,.007],[.032,.115],[.028,.12],
      [.028,.123],[.027,.124],[.026,.123],[.026,.12],[0,.12]];
    const body=new T.Mesh(new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),28),metal);
    const ring=new T.Mesh(new T.TorusGeometry(.006,.0013,5,16),metal);
    ring.rotation.x=Math.PI/2;ring.position.y=.122;ring.scale.y=1.64;
    const tab=new T.Mesh(new T.CircleGeometry(.007,16),new T.MeshBasicMaterial({color:0x545c61}));
    tab.rotation.x=-Math.PI/2;tab.position.set(0,.1203,.011);tab.scale.x=1.22;
    const band=new T.Mesh(new T.CylinderGeometry(.0322,.0322,.108,30,1,true),new T.MeshBasicMaterial({toneMapped:false}));
    band.position.y=.061;band.rotation.y=Math.PI/2;
    can.add(body,ring,tab,band);
    const under=plane(group,surface(64,64,(g,w,h)=>{
      const c=g.createRadialGradient(32,32,10,32,32,32);
      c.addColorStop(0,'#38291fcf');c.addColorStop(1,'#20181300');
      g.fillStyle=c;g.fillRect(0,0,w,h);
    }),.126,.104,true);
    under.rotation.x=-Math.PI/2;
    const wraps=new Map();
    function label(id){
      const [name,en,color,accent]=[
        ['清泉','SPRING','#3189bb','#b2eff8'],['山霧','OOLONG','#156858','#cdda89'],['日和','YUZU','#dc662d','#ffdb58']
      ][id];
      if(!wraps.has(id))wraps.set(id,surface(512,352,(g,w,h)=>{
        g.scale(2,2);g.fillStyle=color;g.fillRect(0,0,256,176);
        g.fillStyle=accent;g.beginPath();g.moveTo(0,114);g.bezierCurveTo(65,68,179,179,256,108);
        g.lineTo(256,176);g.lineTo(0,176);g.fill();g.textAlign='center';
        for(const x of [64,192]){
          g.fillStyle='#ffffff36';g.beginPath();g.arc(x,29,13,0,Math.PI*2);g.fill();
          for(let n=0;n<4;n++){
            g.fillStyle=color+'87';const a=x-52+n*32;
            g.beginPath();g.moveTo(a,138);g.lineTo(a+9,124+id*3);g.lineTo(a+21,138);g.fill();
          }
          g.fillStyle='white';g.font='bold 34px sans-serif';g.fillText(name,x,73);
          g.font='bold 13px sans-serif';g.fillText(en,x,97);
          g.fillStyle='#13232b';g.fillText('330 ml',x,159);
        }
        const g2=g.createLinearGradient(0,0,256,0);
        for(let i=0;i<=4;i++)g2.addColorStop(i/4,i%2?'#ffffff25':'#11130e90');
        g.fillStyle=g2;g.fillRect(0,0,256,176);
      }));
      band.material.map=wraps.get(id);band.material.needsUpdate=true;
    }
    // Transparent hit proxy covers just the current window including its
    // handle when the shade is stowed. Never occlude the exterior view.
    const target=new T.Mesh(new T.PlaneGeometry(glassW,glassH),new T.MeshBasicMaterial({
      colorWrite:false,depthWrite:false,transparent:true,opacity:0,side:T.DoubleSide}));
    target.rotation.y=Math.PI/2;group.add(target);
    let sipping=0;
    const state={tray:false,shade:false,lamp:false,drink:null};
    const value={tray:0,shade:0,lamp:0},targetRow=rows/2+4;
    const travel=new T.Matrix4(),point=new T.Matrix4().makeTranslation(0,-.698,-.315);
    let prev=-1,prevDrink=null,prevPosition=-1;
    const localZ=rowZ(targetRow-1);
    const localSeats=[-outer,outer].map(x=>places.findIndex(([a,b])=>a===x&&b===localZ));
    const reset=new T.Matrix4();
    const setMatrix=(i,m)=>{
      for(const mesh of [folding,routeMap]){
        mesh.setMatrixAt(i,m);mesh.instanceMatrix.needsUpdate=true;
      }
    };
    function update(dt){
      const side=S.benchSide===-1?-1:1,x=side*outer,z=localZ;
      const seat=localSeats[side>0?1:0];
      const moved=prev!==seat;
      if(moved&&prev>=0)setMatrix(prev,reset.makeTranslation(places[prev][0],0,z));
      prev=seat;
      for(const k of ['tray','shade','lamp']){
        const rate=k==='lamp'?4:k==='shade'?1.38:st?1.04:1.6;
        const step=reduceMotion.matches?1:Math.max(0,dt)*rate;
        value[k]=state[k]?Math.min(1,value[k]+step):Math.max(0,value[k]-step);
      }
      const easing=t=>t*t*(3-2*t);
      const open=easing(value.tray),down=easing(value.shade);
      if(moved||prevPosition!==open){
        prevPosition=open;
        travel.makeRotationX(open*(Math.PI/2-.16)).setPosition(x,.698,z+.315).multiply(point);
        setMatrix(seat,travel);reading.matrixAutoUpdate=false;
        reading.matrix.copy(travel);reading.matrixWorldNeedsUpdate=true;
      }
      desk.visible=open>.04;
      wash.position.set(0,.852,open>.6?.305:.363);wash.rotation.x=.16;
      wash.material.opacity=value.lamp*.23;wash.visible=low.visible=value.lamp>.001;
      low.position.set(x,open>.6?.962:.601,z+(open>.6?.376:.321));
      low.material.opacity=value.lamp*.3;
      const extent=down*(glassH+.025);
      shade.position.set(side*(span+.012),sill+glassH+.011-extent/2,rowZ(targetRow));
      shade.scale.y=down;shade.visible=handle.visible=extent>.001;
      handle.position.copy(shade.position);handle.position.y-=extent/2;
      target.position.set(side*(span-.036),sill+glassH/2,rowZ(targetRow));
      if(open>.986||state.drink==null)sipping=Math.max(0,sipping-dt*.88);
      const serving=sipping>0?prevDrink:state.drink;
      can.visible=under.visible=serving!=null&&open>.986;
      if(can.visible){
        if(prevDrink!==serving){prevDrink=serving;label(serving);}
        const lift=Math.sin(sipping*Math.PI)**2;
        under.position.set(x-(wide-.021)*.244,.730,z+.42);
        under.material.opacity=1-lift;
        can.position.copy(under.position);
        can.position.x+=lift*.084;
        can.position.y+=lift*.247;
        can.position.z+=lift*.345;
        can.rotation.x=.89*lift;
        can.scale.setScalar(Math.min(1,(open-.986)/.014));
      }
      if(st)rackGlow.color.setScalar(.71+.29*(1-smooth(55,740,STATIONS[S.next]?.pos-S.pos||0)));
    }
    cabinControls={
      set(options){Object.assign(state,options);},
      targets(){return {tray:folding,trayIndex:prev,shade:target,drink:can};},
      sip(){if(!reduceMotion.matches&&state.drink!=null){prevDrink=state.drink;label(prevDrink);sipping=1;}},
      update
    };
    update(0);
  }
  if(!hsr&&!st){
    const clothColor=kq?0xb92940:0xf7f5ee;
    detail(backs,clothColor,0,top-.085,.184,.306,.197,.026,.14);
    detail(backs,clothColor,0,top-.011,.278,.312,.036,.185,0);
    detail(backs,clothColor,0,top-.037,.373,.308,.076,.013,.11);
  }else if(!hsr)detail(backs,0x506c87,0,top-.008,.275,.287,.018,.046);
  if(hsr)standardSeat();
  else if(classic||taroko){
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
  if(hsr){
    // Sweep the moulded armrest from the pedestal to the tapered nose.
    const profile=new T.Shape();
    profile.moveTo(-.31,.61);
    profile.lineTo(-.304,.642);profile.quadraticCurveTo(-.299,.66,-.277,.663);
    profile.quadraticCurveTo(-.115,.676,.13,.645);
    profile.quadraticCurveTo(.167,.64,.167,.586);
    profile.lineTo(.154,.327);profile.lineTo(-.171,.317);
    profile.lineTo(-.109,.366);profile.quadraticCurveTo(.09,.38,.091,.462);
    profile.lineTo(.092,.522);profile.quadraticCurveTo(.09,.599,.006,.604);
    profile.quadraticCurveTo(-.19,.64,-.243,.593);profile.lineTo(-.301,.593);
    profile.closePath();
    const arch=new T.ExtrudeGeometry(profile,{depth:.042,curveSegments:4,bevelSegments:1,bevelThickness:.004,bevelSize:.004});
    arch.translate(0,0,-.021).rotateY(-Math.PI/2);
    arm.shape(arch,metal,0,0,0,1,1,1);arch.dispose();
    detail(arm,st?0xf3e9d9:0xaba699,0,.659,-.086,.054,.023,.409,.045);
  }else{
    detail(arm,metal,0,.467,.102,.052,.38,.086,-.14);
    detail(arm,metal,0,.622,-.072,.057,.072,.469,.02);
    detail(arm,st?0xf1e6d5:THSR?0xa8a59b:0x565568,0,.661,-.073,.06,.029,.474,.021);
    detail(arm,metal,0,.584,-.255,.057,.071,.092,.38);
    detail(arm,metal,0,.32,-.009,.052,.106,.356,.3);
  }
  if(sockets.length){
    const plug=batch(group);
    plug.box(0x827e77,0,.617,-.312,.044,.027,.009,-.16);
    plug.box(0xf6edda,0,.617,-.317,.041,.023,.004,-.16);
    for(const d of [-1,1])plug.box(0x343a41,d*.009,.617,-.32,.003,.012,.003,-.16);
    positionAll(plug.finish(sockets.length),sockets);
  }else if(st||express||tra){
    arm.box(st?0xf6edda:0x2a2e34,0,.587,-.313,.047,.027,.008,-.31);
    for(const d of [-1,1])arm.box(0x343a41,d*.009,.586,-.318,.004,.012,.003);
  }
  if(taroko)detail(arm,0x657080,0,.526,-.071,.051,.172,.406);
  positionAll(arm.finish(arms.length),arms);
  if(THSR){
    const h=batch(group);
    const knob=hsr&&st?.178:.248;
    h.tube(st?0xbfbab0:0x645f59,0,top-.008,knob,.018,.068);
    h.shape(new T.SphereGeometry(1,12,9),st?0xe8e0d1:0x9d968e,0,top+.031,knob,.029,.029,.029);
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
    yaw:hsr?(st?1.23:1.105):st?1.05:THSR?.93:tra?.84:classic?.76:tilt?.94:kq?1.165:.77,tilt:-.06};
  if(express)seated.glassZ=-seatZ;
  // The shared Keikyu bay has a central mullion. A camera just ahead
  // of it lies inside a backrest. Look through the rear pane instead.
  const eyeZ=seatZ+(kq?.41:classic?.128:hsr?-.13:THSR?-.116:-.097);
  const eyeX=span-(hsr?(st?.436:.51):kq?.461:Math.min(.638,glassW*.90));
  if(hsr)for(const d of [-1,1]){
    box(0x212b34,aisleX,2.217,d*9.436,1.49,.33,.145);
    box(0x75818a,aisleX,2.051,d*9.434,1.49,.018,.145);
  }
  return {panes,seated,doorPaint,cabinControls,updateInterior:cabinControls?.update,benchZ:express?seated.z:undefined,seatZ:eyeZ,aisleX,
    doorScreens:hsr,display:hsr?board=>{
      board(aisleX,2.218,-9.359,0,1.43,.243);
      board(aisleX,2.218,9.359,Math.PI,1.43,.243);
    }:undefined,
    eyeX,portraitX:hsr?-.016:THSR?.204:.16,eyeY:1.184,doorZ:8.94,doorEyeX:.31,doorAngle:Math.PI/2};
}
