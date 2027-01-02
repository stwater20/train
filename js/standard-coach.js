import {paintDrink} from './thsr-drinks.js?v=2027010106';
/* Standard class, looking south from Nangang. The windows and seats use the
   same row pitch. Contours and materials are inferred from the linked photos. */
export function buildStandardCoach({T,group,batch,box,pad,shape,strip,doors,steel,TRAIN,THSR,thsrStops,intercityTrim=false}){
  const st=TRAIN.key==='n700st', express=TRAIN.key==='ap2000', kq=TRAIN.key==='kk2100', tra=TRAIN.key==='emu3000';
  // The walkable Live saloon provides its own signs, seat trim and textures.
  const hsr=THSR&&!!thsrStops;
  // Representative regular cars, not the accessible, group-table or business bays.
  // FPK10500: transport-museum.nat.gov.tw, exhibit 201608010012.
  // TEMU2000: 2427junction.com/taiwantratemu2000int.html.
  const chu=TRAIN.key==='chu',pp=TRAIN.key==='ppush',taroko=TRAIN.key==='taroko',puyuma=TRAIN.key==='puyuma';
  const classic=chu||pp,tilt=taroko||puyuma,paired=express||kq||classic;
  // Standard-class reference views, not source textures:
  // https://commons.wikimedia.org/wiki/File:TRA_TEMU1000_interior_seats_20160802.jpg
  // https://commons.wikimedia.org/wiki/File:Taiwan_Railway_EMU3000_interior_April_2026.jpg
  // https://commons.wikimedia.org/wiki/File:Car_8,_TRA_EMU3000_interior_20211229.jpg
  // Live's walkable bento service uses the EMU3000 seating plan but dyes
  // every CanvasTexture as fabric. Keep the printed atlas simulator-only.
  const limited=intercityTrim&&(tilt||tra);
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
      outline(.052,glassW-.014,glassH-.014,.095,0x414444);
    }else if(limited){
      // Narrow black seal, square corners and a shallow roller-blind track.
      // Keep the reveal inside one bay even at the wide EMU3000 windows.
      const radius=tra?.057:taroko?.041:.045;
      outline(.009,width,1.36,.001,0x999890,true);
      outline(-.024,width-.007,1.354,.002,0xb7b7b1);
      outline(-.029,width-.012,1.35,.006,puyuma?0xe9e4d9:0xe9e9e6);
      outline(-.036,glassW+.108,glassH+.114,radius+.041,0xf7f6ee);
      outline(-.041,glassW+.074,glassH+.077,radius+.023,0xbbbdb9);
      outline(-.036,glassW+.061,glassH+.061,radius+.02,0xe2e0d7);
      outline(.031,glassW+.024,glassH+.027,radius+.012,0xaaa9a2);
      outline(.038,glassW+.015,glassH+.013,radius+.008,0x323536);
      outline(.063,glassW,glassH,radius,0x161d24);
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
  const targetRow=rows/2+4;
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
    box(st?0xb0bbc2:hsr?0x158998:THSR?0x3b6069:limited?0xc2c2be:0x7c8991,side*rail,1.951,0,.047,.119,17.4);
    box(0xe9e6de,side*rail,2.014,0,.052,.014,17.4);
    box(0xfff9ec,side*(rail-.07),2.285,0,.115,.013,18.81);
    if(!st)box(0x5f6769,side*(rail+.06),1.885,0,.07,.014,17.38);
    strip(0xbdbeb7,side*(rail+.12),2.342,.36,.091);
    strip(0xffffeb,side*(rail-.072),2.298,.186,.037);
    strip(0xe6e4dd,side*(rail-.195),2.36,.073,.093);
    for(let i=0;i<4;i++)strip(0x989fa0,side*(rail+.073+.035*i),2.277,.019,.024);
    for(let j=-5;j<=5;j++){
      box(0xd3d4cc,side*rail,2.312,j*1.68,.358,.093,.043);
      if(hsr||limited)continue;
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
        if(i!==targetRow){
          box(shade,s,top-.004,z,.041,.039,glassW-.063);
          box(0x8d8881,s-side*.022,top-.005,z,.012,.017,.107);
          pad(0xf7f3eb,s-side*.033,top-.002,z,.026,.013,.125);
        }
        pad(shade,s-side*.047,sill-.02,z,st?.058:.078,.022,glassW-.086);
        for(const d of [-1,1]){
          box(trim,s-side*.039,sill-.052,z+d*glassW*.32,.009,.014,.014);
          const hook=z+d*(pitch/2-.105);
          box(0x978e81,s-side*.035,1.689,hook,.009,.084,.026);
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
      if(limited){
        const slot=side*(rail+.16),shade=tra?0xe2e0db:0xdad7ca;
        box(shade,s-side*.015,top+.009,z,.047,.045,glassW-.033);
        box(0x928f85,s-side*.038,top-.008,z,.009,.008,glassW-.073);
        pad(0xece9df,s-side*.051,top-.008,z,.034,.025,.109);
        pad(0xe5e4db,s-side*.048,sill-.018,z,.089,.033,glassW+.014);
        const latch=z+pitch/2-.069;
        box(0x9f9c91,s-side*.035,1.631,latch,.01,.077,.02);
        box(0xf6f4e9,s-side*.043,1.633,latch,.008,.07,.016);
        // One two-lamp unit for each pair, with recessed lenses.
        box(0x878782,slot,1.882,z,.102,.015,.169);
        for(const d of [-1,1]){
          const lampZ=z+d*.041;
          box(0x383937,slot,1.871,lampZ,.066,.009,.056);
          box(0xbdbcb1,slot,1.865,lampZ,.046,.007,.04);
        }
        if(puyuma){
          box(0x737777,s-side*.049,.717,z-.175,.026,.142,.116);
          box(0xa2a5a4,s-side*.067,.712,z-.175,.024,.116,.109);
          box(0xd5d4cc,s-side*.079,.765,z-.175,.008,.008,.091);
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
  if(limited){
    // Indirect light above the luggage shelves and the central return grille.
    const floor=group.getObjectByName('lit-coach-floor');
    if(floor)floor.material.color.setHex(puyuma?0xffdbc1:tra?0xbabbbd:0xdadada);
    for(const d of [-1,1]){
      box(0xd8d7d1,d*.569,2.338,0,.36,.082,18.74,0,0,-d*.192);
      box(0xfff5dd,d*.451,2.306,0,.087,.026,18.72);
      for(let i=-5;i<=5;i++){
        box(taroko?0xbdbfbc:0x928f88,d*.618,2.268,i*1.64,.046,.028,1.632);
        box(0xfff7e8,d*.618,2.25,i*1.64,.032,.011,taroko?1.49:1.29);
      }
    }
    for(let i=-4;i<=4;i++){
      const z=i*2.06;
      box(0xcbc9c2,0,2.356,z,puyuma?.534:.36,.03,.334);
      for(const d of [-1,1])for(let j=-4;j<=4;j++)
        box(puyuma?0x72716d:0x92918b,d*(puyuma?.135:.094),2.335,z+j*.031,puyuma?.204:.14,.014,.012);
    }
  }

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
    for(let x=0;x<256;x+=27){
      for(let y=0;y<512;){
        const seed=Math.floor((1+Math.sin(81*x+43*y))*684);
        const h=3+seed%7;
        ctx.fillStyle=palette[y%3===0?seed%2:seed%palette.length];
        ctx.fillRect(x,y,27,h);y+=h;
      }
    }
  }else for(let j=0;j<64;j++){
    const w=hsr?12:st?16:THSR?[51,64,40,84][j%4]:8;
    for(let k=-1;k<=256/w;k++){
      const swatch=hsr?Math.floor((Math.cos(37*k+14*j)+1)*143.8):j*5+k*7+Math.floor(j/4)*3+100;
      ctx.fillStyle=palette[swatch%palette.length];
      ctx.fillRect(k*w+(st?0:j*19%w),j*8,w,8);
    }
  }
  if(hsr&&st){
    for(let y=16;y<512;y+=88){
      for(let i=0;i<6;i++){
        const x=i*50-17+29*Math.cos(y*.2), h=22+11*((i+Math.floor(y/97))%2);
        ctx.fillStyle=i%3?'#2e557f90':'#38597b6e';
        ctx.beginPath();ctx.moveTo(x-19,y+35);ctx.lineTo(x,y+35-h);ctx.lineTo(x+19,y+35);ctx.fill();
      }
    }
    for(const y of [115,203,291,379]){
      ctx.fillStyle='#2c3e5147';ctx.fillRect(0,y,256,2);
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
  if(limited){
    let seed=2441;
    const noise=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    ctx.fillStyle=puyuma?'#c02219':taroko?'#0d2136':'#605f64';ctx.fillRect(0,0,256,512);
    if(puyuma){
      ctx.fillStyle='#171b2c';ctx.fillRect(48,0,160,512);
      for(let i=59;i<208;i+=28){
        ctx.fillStyle='#7d849e';ctx.fillRect(i,0,1.65,512);
        ctx.fillStyle='#434e72';ctx.fillRect(i+3,0,3,512);
      }
      ctx.fillStyle='#171b2c';ctx.fillRect(0,0,256,129);
      for(let i=3;i<256;i+=28){
        ctx.fillStyle='#737996';ctx.fillRect(i,0,1.66,129);
        ctx.fillStyle='#404765';ctx.fillRect(i+3,0,3,129);
      }
    }else if(taroko){
      // Four overlapping fleck sizes, fixed in the fabric's local coordinates.
      for(let i=0;i<2062;i++){
        ctx.fillStyle=['#265471','#32607a','#172c3e','#436d7e','#16455f'][i%5];
        ctx.beginPath();ctx.ellipse(noise()*256,noise()*512,1+noise()*4,1+noise()*3,noise()*3,0,Math.PI*2);ctx.fill();
      }
    }
    for(let y=0;y<512;y+=3)for(let x=y%2;x<256;x+=3){
      ctx.fillStyle=noise()>.52?'#faf4ee43':'#1414284b';ctx.fillRect(x,y,1.6,2.1);
    }
    for(const seam of puyuma?[48,208]:[23,233]){
      ctx.fillStyle='#0b102671';ctx.fillRect(seam,0,3,512);
      for(let y=2;y<512;y+=5){
        ctx.fillStyle='#f6eee176';ctx.fillRect(seam-1,y,1,2.4);
      }
    }
  }
  for(let i=0;i<256;i+=3){ctx.fillStyle='#fcffff19';ctx.fillRect(i,0,1,512);}
  for(let i=0;i<512;i+=2){ctx.fillStyle='#20355021';ctx.fillRect(0,i,256,1);}
  if(hsr){
    // The fabric changes direction at a welt. The back has a subtle
    // inset field below the shoulder line and darker reinforcement tape.
    let seed=9173;
    const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const pixels=ctx.getImageData(0,0,256,512),data=pixels.data;
    for(let y=0;y<512;y++)for(let x=0;x<256;x++){
      const stitch=(x+2*y)%5===0?.119:((x+y)%2?.018:-.088);
      const f=.965+stitch+.29*(rnd()-.5),i=(y*256+x)*4;
      data[i]*=f;data[i+1]*=f;data[i+2]*=f;
    }
    ctx.putImageData(pixels,0,0);
    for(const x of [23,232]){
      const line=ctx.createLinearGradient(x-5,0,x+5,0);
      for(const [t,c] of [[0,'#ffffff00'],[.26,'#e4f4ff16'],[.48,'#070f2c75'],[.63,'#07112747'],[1,'#43536500']])line.addColorStop(t,c);
      ctx.fillStyle=line;ctx.fillRect(x-5,0,10,512);
      for(let i=2;i<512;i+=4){ctx.fillStyle='#e5f2ff5b';ctx.fillRect(x+.5,i,.68,2);}
    }
    if(!st){
      for(const row of [37,433]){
        ctx.fillStyle='#17273d86';ctx.fillRect(18,row,220,1.5);
        ctx.fillStyle='#c1ebff66';ctx.fillRect(18,row-.8,220,.78);
      }
    }
  }
  const fabric=new T.CanvasTexture(cloth);fabric.encoding=T.sRGBEncoding;fabric.anisotropy=4;
  const seatLight=[];
  const upholstery=new T.MeshBasicMaterial({map:fabric,vertexColors:true,side:T.DoubleSide,toneMapped:false});
  if(limited)upholstery.defines={EMU800_CLOTH:1};
  // Continuous rounded sections, listed as height, centre, width, depth,
  // and forward sweep of the wings. The cloth follows the curvature of the seat.
  function cushion(levels,horizontal=false){
    const pos=[],color=[],uv=[],idx=[],n=hsr||limited?(horizontal?20:32):32;
    for(let j=0;j<levels.length;j++){
      const [y,z,w,d,lip=0]=levels[j];
      for(let i=0;i<=n;i++){
        const a=2*Math.PI*i/n;
        const round=v=>Math.sign(v)*Math.pow(Math.abs(v),hsr?.475:.36);
        const u=round(Math.cos(a)),v=round(Math.sin(a)),x=u*w/2;
        let slope=z+d*v/2-lip*u*u;
        if(hsr&&!horizontal){
          const edging=Math.exp(-Math.pow((Math.abs(u)-.79)*19,2));
          slope-=Math.sign(v)*.004*edging;
          slope+=Math.sign(v)*.0045*Math.sin(y*8)*(1-u*u);
        }
        pos.push(x,horizontal?slope:y,horizontal?y:slope);
        uv.push(.5+x/.49,(y-levels[0][0])/(levels.at(-1)[0]-levels[0][0])*(horizontal?.55:1));
        let shade=(.96-.23*Math.pow(Math.abs(u),7)+.05*u)*(horizontal?.69+.3*v:.79+.17*(y-.4)+.12*(j===levels.length-2)+.048*Math.sin(2*j));
        if(limited){
          const wy=top-y;
          shade*=1-.18*Math.pow(Math.abs(u),6);
          if(horizontal)shade*=1-.31*Math.max(0,(y-.03)*5);
          else if(v>0){
            shade*=.59+.38*smooth(.52,1.14,y);
            if(!taroko)shade*=1-.37*Math.exp(-Math.pow((wy-.23)/.075,2)-u*u*7);
          }else shade*=.72+.31*smooth(.41,.75,y);
        }
        if(hsr){
          // Extra occlusion at the sewn side bolster and seat crease.
          const seam=Math.exp(-Math.pow((Math.abs(u)-.78)*22,2));
          shade*=1-.17*seam-.23*Math.pow(Math.abs(u),8);
          if(horizontal)shade*=1-.55*Math.max(0,(y-.02)*6);
          else if(v<0)shade*=.57+.43*Math.min(1,(y-.42)*3.4)+.32*Math.pow(Math.abs(u),3);
          else{
            const lower=smooth(.52,1.18,y);
            const shoulder=st?0:smooth(1.06,1.18,y)*(1-smooth(.49,.72,Math.abs(u)));
            shade*=(.51+.44*lower)*(1-.32*shoulder)*(1-.15*Math.abs(u)**3);
            const clamp=Math.exp(-Math.pow((y-(st?1:.976))/.055,2)-u*u*13);
            shade*=1-.36*clamp;
          }
          shade*=1-.13*Math.cos(3*u)*Math.cos(6.4*y)-.07*Math.pow(u,8);
          shade+=.067*Math.sin(3*y+u*2);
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
    if(hsr||limited){
      if(hsr)seatLight.push(seats);
      // Bake window fill and contact shade per position, not per frame.
      const c=new T.Color();
      places.forEach(([x,z],i)=>{
        const sky=Math.abs(x)/outer,bounce=.77+.19*sky+.046*Math.cos(z*8+x);
        seats.setColorAt(i,c.setRGB(bounce+.055,bounce+.018*sky,bounce+.061*sky));
      });
    }
  }
  const top=st?1.32:THSR?1.29:tra?1.265:tilt?1.244:classic?1.206:1.17;
  cushion([[-.308,.425,.37,.001],[-.288,.424,.435,.107],[-.254,.42,.455,.146],[.08,.405,.455,.119],[.22,.4,.412,.083],[.23,.4,.37,.001]],true);
  // Standard N700ST: the top rolls towards the passenger and the wings
  // wrap forward. Proportions are inferred from the published preview.
  if(hsr&&st)cushion([[.418,.154,.393,.002],[.47,.159,.445,.13,.019],[.515,.151,.457,.165,.02],
    [.61,.163,.459,.188,.041],[.71,.187,.452,.16,.041],[.946,.237,.441,.115,.036],
    [1.084,.266,.458,.109,.048],[1.171,.27,.468,.133,.061],[1.22,.26,.477,.152,.071],
    [1.27,.243,.484,.166,.072],[1.297,.229,.479,.136,.068],[1.315,.212,.46,.072,.064],[top,.208,.419,.002,.058]]);
  else if(hsr)cushion([[.411,.16,.393,.002],[.47,.155,.442,.14,.022],[.564,.16,.449,.17,.03],
    [.72,.185,.447,.156,.027],[.829,.208,.442,.148,.03],[.96,.231,.436,.14,.03],
    [1.048,.246,.439,.134,.022],[1.117,.266,.448,.142,.031],[1.174,.28,.458,.155,.032],
    [1.224,.285,.46,.17,.035],[1.257,.285,.45,.15,.032],
    [1.279,.285,.43,.105,.031],[1.288,.285,.39,.044,.032],[1.29,.284,.362,.001,.032]]);
  else if(limited)cushion([[.418,.154,.393,.002],[.47,.155,.448,.14,.022],[.564,.16,.46,.183,.027],[.737,.191,.444,.151,.027],
    [.94,.23,.445,.128,.025],[top-.217,.251,.446,.117,.022],[top-.154,.264,.46,.125,.025],
    [top-.079,.272,.466,.133,.03],[top-.031,.278,.46,.127,.027],[top-.008,.279,.44,.09,.022],[top,.279,.389,.002,.02]]);
  else cushion([[.418,.154,.393,.002],[.47,.155,.448,.14,.022],[.564,.16,.46,.183,.027],[.737,.191,.444,.151,.027],
    [.939,.235,.434,.131,.03],[top-.228,.263,.437,.134,.027],[top-.108,.281,.456,.154,st?.077:.035],
    [top-.057,.288,st?.49:.458,.174,st?.081:.04],[top-.015,.288,.439,.139,st?.068:.04],[top,.286,.386,.002,.035]]);
  // Three bevel bands suffice on fittings once the fabric and the folding
  // table have their own surfaces. This geometry repeats on every seat.
  const cuts=hsr||limited?3:5;
  const backs=batch(group),soft=new T.BoxGeometry(1,1,1,cuts,cuts,cuts),v=new T.Vector3(),r=v.clone();
  const a=soft.attributes.position;
  for(let i=0;i<a.count;i++){
    v.fromBufferAttribute(a,i);
    if(hsr||limited)for(const axis of ['x','y','z'])if(Math.abs(v[axis])<.3)v[axis]=Math.sign(v[axis])*.355;
    r.copy(v).clampScalar(-.355,.355);v.sub(r).normalize().multiplyScalar(.145).add(r);
    a.setXYZ(i,v.x,v.y,v.z);
  }
  soft.computeVertexNormals();
  const detail=(factory,...args)=>factory.shape(soft,...args);
  function standardSeat(){
    // One small atlas for the net, magazine, safety leaflet and cloth.
    const print=document.createElement('canvas');print.width=512;print.height=512;
    const pen=print.getContext('2d');
    // Creases run over the crown onto the rear hem, with a muted
    // graphic woven into the face of the antimacassar.
    const paper=pen.createLinearGradient(0,0,0,181);
    for(const [t,c] of [[0,'#c6c3bf'],[.03,'#faf9f2'],[.44,'#f4f2ed'],[.87,'#f6f5f0'],[1,'#deddd7']])paper.addColorStop(t,c);
    pen.fillStyle=paper;pen.fillRect(0,0,512,181);
    pen.fillStyle='#9fa5a7';pen.font='24px sans-serif';pen.textAlign='center';pen.fillText('台 灣 高 鐵',256,120);
    pen.font='15px sans-serif';pen.fillText('Taiwan High Speed Rail',256,141);
    pen.strokeStyle='#96999a';pen.lineWidth=2;
    pen.beginPath();pen.moveTo(170,80);pen.lineTo(221,80);pen.lineTo(260,43);pen.lineTo(282,62);
    pen.lineTo(291,56);pen.lineTo(312,80);pen.lineTo(345,80);pen.stroke();
    pen.beginPath();pen.arc(208,57,11,0,Math.PI*2);pen.fill();
    pen.fillStyle='#faf7ee';pen.fillRect(0,385,512,127);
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
    pen.fillStyle='#d57a33';pen.fillRect(45,228,91,5);
    pen.fillStyle='#8c4035';pen.font='600 19px sans-serif';pen.fillText('安全須知',95,223);
    pen.fillStyle='#5f635a';pen.font='12px sans-serif';pen.fillText('Safety Guide',95,249);
    for(let y=258;y<360;y+=6)pen.fillRect(57,y,y%9?77:48,1);
    for(const [start,end] of [[0,181],[386,512]]){
      for(let i=start;i<end;i+=3){pen.fillStyle='#8c8d800b';pen.fillRect(0,i,512,1);}
      for(let x=1;x<512;x+=3){
        pen.fillStyle='#60594c0f';pen.fillRect(x,start,1,end-start);
      }
      for(const x of [7,504]){
        pen.fillStyle='#c1bfb8';pen.fillRect(x,start,1,end-start);
      }
      pen.fillStyle='#d3d1c9';pen.fillRect(7,end-10,498,2);
      pen.fillStyle='#fffef9';pen.fillRect(7,end-8,498,2);
    }
    const texture=new T.CanvasTexture(print);texture.encoding=T.sRGBEncoding;
    texture.anisotropy=4;
    const pos=[],col=[],uv=[],idx=[];
    function wrap(width,sections,bend=0){
      const steps=bend===.012?13:bend?5:1;
      sections.forEach(([y,z,pixel,light],row)=>{
        for(let j=0;j<=steps;j++){
          const u=j/steps,edge=(2*u-1)**2;
          const k=pos.length/3;
          const drape=bend===.012;
          const fold=drape?.0022*Math.sin(u*19+.65*row)+.0011*Math.sin(43*u-.2*row):0;
          const sag=drape?.0032*Math.sin(u*5+.45*row)+.0044*edge:0;
          pos.push((u-.5)*width,y+sag,z-bend*edge+fold);
          const f=light*(bend?1-.15*edge+.072*Math.cos(j*2.4+.22*row)+.034*Math.sin(j*1.3):1);
          col.push(f,f,f);uv.push(.004+.992*(pixel<184?1-u:u),1-pixel/512);
          if(j&&row)idx.push(k-steps-2,k-steps-1,k,k-steps-2,k,k-1);
        }
      });
    }
    if(!st){
      // Short canvas drape. The outer surface follows the seat crown
      // closely, with turned-back lower edges rather than a flat decal.
      wrap(.254,[
        [1.047,.178,180,.55],[1.053,.175,176,.96],[1.064,.176,167,.91],
        [1.128,.186,126,.98],[1.197,.19,68,1],[1.239,.19,36,1.07],
        [1.264,.197,21,1.12],[1.285,.222,12,1.13],[1.297,.26,5,1.2]
      ],.012);
      wrap(.254,[
        [1.297,.26,390,1.19],[1.296,.305,395,1.14],[1.283,.362,414,1.03],
        [1.26,.38,432,.95],[1.231,.383,447,.94],[1.197,.377,472,.84],
        [1.178,.375,487,.79],[1.165,.374,501,.88],[1.162,.373,505,.79],[1.161,.365,510,.45]
      ],.012);
    }
    // TR31 reference: the folding cup hoop is on the right-hand side,
    // the hinge brackets remain attached when the tray is lowered.
    // https://commons.wikimedia.org/wiki/File:THSR_700T_TR31_seat_Table.jpg
    const wide=st?.403:.378,depth=st?.281:.256,hinge=.706,reach=.344;
    const rest=.143,paperZ=.011,upper=-.009;
    const paint=st?0xe7e3db:0xd6d1c7;
    // Real circular corner arcs, an inset face, a rolled lip and a dark
    // parting line. Vertex colours vary with the surface slope.
    function moulding(w,h,r,profile){
      const p=[],col=[],ids=[],steps=6,N=4*steps;
      for(let k=0;k<profile.length;k++){
        const [z,bevel,ink]=profile[k],color=new T.Color(ink);
        for(let i=0;i<N;i++){
          const a=(Math.floor(i/steps)+(i%steps)/(steps-1))*Math.PI/2;
          const x=(i<steps||i>=3*steps?1:-1)*(w/2-r)+(r-bevel)*Math.cos(a);
          const y=h/2+(i<2*steps?1:-1)*(h/2-r)+(r-bevel)*Math.sin(a);
          const v=p.length/3,u=i===N-1?v+1-N:v+1;
          const f=.87+.09*y/h+.072*Math.sin(a)+.031*Math.cos(a);
          p.push(x,y,z);col.push(color.r*f,color.g*f,color.b*f);
          if(k)ids.push(v-N,u-N,v,v,u-N,u);
        }
      }
      const m=p.length/3-N;
      for(let i=1;i<N-1;i++)ids.push(0,i+1,i,m,m+i,m+i+1);
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
      geo.setIndex(ids);return geo;
    }
    const trayBody=moulding(wide,depth,.022,[
      [upper,.009,paint],[upper-.002,.006,0xf1ede2],[upper-.002,.003,0xf8f3e9],
      [upper,.001,0xe1ddd1],[.002,0,0xadaaa0],[.003,.001,0x878681],
      [.004,0,0xc9c5bd],[.007,.002,paint],[.009,.006,paint]
    ]);
    const traySurface=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
    const folding=instances(trayBody,traySurface,places);folding.name='thsr-trays';
    const lockY=hinge+depth*Math.cos(rest),lockZ=reach+depth*Math.sin(rest);
    // Fixed, tapered side supports and metal axle bosses. The crossbar is
    // just behind the axis, clear of the rotating panel and magazine net.
    backs.box(0x8e908f,0,hinge-.004,reach-.026,wide+.016,.022,.019);
    const pivot=new T.CylinderGeometry(1,1,1,12);
    for(const d of [-1,1]){
      const x=d*(wide/2+.006);
      backs.box(0x565858,x,.525,.282,.014,.392,.028,.336);
      backs.box(0xb6b1a5,x+d*.003,.527,.289,.017,.387,.023,.336);
      backs.shape(pivot,0xb6b4af,x,hinge,reach,.017,.021,.017,0,0,Math.PI/2);
      backs.shape(pivot,0x595958,x+d*.011,hinge,reach,.01,.003,.01,0,0,Math.PI/2);
      backs.shape(pivot,0xe1ddd1,x+d*.013,hinge,reach,.006,.003,.006,0,0,Math.PI/2);
    }
    pivot.dispose();
    // Small turn latch. The lever turns clear *before* the tray drops.
    detail(backs,0x494c4d,0,lockY+.015,lockZ-.039,.067,.067,.066);
    detail(backs,0xd6d2c8,0,lockY+.017,lockZ-.022,.062,.058,.052);
    const latch=new T.Group(),l=batch(latch);
    detail(l,0x847e74,0,-.013,0,.023,.041,.014);
    detail(l,0xf3eee3,0,-.011,.003,.021,.038,.013);
    l.finish();group.add(latch);
    // The movable lever replaces the one at the selected seat.
    const substitute=batch(group);
    detail(substitute,0xddd8ce,0,lockY+.002,lockZ+.016,.021,.039,.014);
    const fixed=substitute.finish(places.length);positionAll(fixed,places);
    // Elastic pocket. Give the spine, cover and woven net distinct depths.
    for(const side of [-1,1])backs.box(0x262a31,side*.169,.577,.274,.008,.182,.011,.17);
    wrap(.324,[[.691,.301,185,.89],[.659,.301,218,1],[.571,.291,292,.79],[.49,.274,380,.37]],.023);
    backs.box(0x23282b,0,.653,.304,.346,.009,.009);
    if(st){
      detail(backs,0x828890,.119,1.103,.313,.05,.063,.035,.12);
      detail(backs,0xe9e7e1,.119,1.104,.33,.047,.059,.02,.12);
      detail(backs,0xd9d4ce,.119,1.087,.342,.047,.014,.029);
      detail(backs,0xf6efdf,.119,1.092,.355,.047,.016,.008);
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
    // Original miniature coach directory, following the dark information
    // plaque on the 700T. It is a map of game amenities, not an evacuation plan.
    // https://commons.wikimedia.org/wiki/File:Train_information_on_the_back_of_a_folding_table_on_the_back_of_a_seat_in_THSR_700T_train_2007-11-11.jpg
    const card=surface(960,548,(g,w,h)=>{
      const base=g.createLinearGradient(0,0,0,h);
      base.addColorStop(0,st?'#445569':'#595752');base.addColorStop(1,st?'#233344':'#393638');
      g.fillStyle=base;g.fillRect(0,0,w,h);
      g.fillStyle='#fbf9ed';g.font='bold 38px sans-serif';g.fillText('車上服務資訊',32,59);
      g.font='22px sans-serif';g.fillText('Onboard information',35,94);
      g.textAlign='right';g.font='bold 27px sans-serif';g.fillText('台灣高鐵    '+(st?'N700ST':'700T'),919,56);
      g.font='20px sans-serif';g.fillText('Taiwan High Speed Rail',919,88);
      g.fillStyle='#ece9dd';g.fillRect(33,112,887,2);
      g.font='bold 23px sans-serif';g.fillText('南港    ▸',914,155);
      g.textAlign='left';g.fillText('◂    左營',39,155);
      g.textAlign='center';
      for(let i=0;i<12;i++){
        const n=i+1,x=45+i%4*219,y=176+Math.floor(i/4)*82;
        g.fillStyle=n===6?'#8a7150':'#ffffff0b';g.strokeStyle='#e8e3d8';g.lineWidth=2;
        g.beginPath();g.roundRect(x,y,210,67,n===1?[32,3,3,32]:n===12?[3,32,32,3]:3);g.stroke();g.fill();
        g.fillStyle='white';g.font='bold 26px sans-serif';g.fillText(n,x+37,y+43);
        g.font='18px sans-serif';
        g.fillText([1,5,11].includes(n)?'自動販賣機':n===6?'商務車廂':'標準車廂',x+132,y+30);
        g.fillStyle='#dbd9ce';g.font='14px sans-serif';
        g.fillText([1,5,11].includes(n)?'Vending':n===6?'Business':'Standard',x+132,y+51);
      }
      g.fillStyle='#f0af4b';g.fillRect(48,450,860,3);
      thsrStops.forEach((station,i)=>{
        const x=908-i*860/(thsrStops.length-1);
        g.fillStyle='#f6eee3';g.beginPath();g.arc(x,451,6,0,7);g.fill();
        g.font='19px sans-serif';g.fillText(station.name,x,482,50);
      });
      g.fillStyle='#eac443';g.fillRect(34,496,213,38);g.fillStyle='#2e2a23';g.font='bold 20px sans-serif';
      g.fillText('餐桌限重 10 公斤',139,523);
      g.fillStyle='#fbf6ec';g.font='22px sans-serif';g.fillText('請輕聲交談，手機請切換為靜音模式。',568,523);
    });
    const face=new T.PlaneGeometry(wide-.037,depth-.068);
    face.translate(0,depth*.468,paperZ);
    const routeMap=instances(face,new T.MeshBasicMaterial({map:card,toneMapped:false}),places);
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
    const cupX=wide/2-.069,cupZ=.085,topY=-upper+.0006;
    const laminate=surface(704,512,(g,w,h)=>{
      const c=g.createLinearGradient(0,0,0,h);
      for(const [t,v] of [[0,'#a6a194'],[.05,'#c0bbb1'],[.12,'#d8d2c7'],[.36,'#e9e5dd'],[.9,'#e6e1d6'],[1,'#d6d1c5']])
        c.addColorStop(t,v);
      g.fillStyle=c;g.fillRect(0,0,w,h);
      for(let i=0;i<18000;i++){
        g.fillStyle=i%2?'#8e7f6d15':'#fffffe2e';g.fillRect(i*87%701,(i*939+Math.floor(i/701)*11)%510,1,1);
      }
      const x=w*(.5+cupX/(wide-.02)),y=(cupZ-.01)*h/(depth-.02);
      const ring=g.createRadialGradient(x,y,53,x,y,107);
      for(const [t,col] of [[0,'#c9c4b9'],[.42,'#c4c0b6'],[.56,'#999386'],[.65,'#f7f3ef'],[.7,'#dad7cc'],[1,'#d8d6cd00']])
        ring.addColorStop(t,col);
      g.fillStyle=ring;g.fillRect(x-108,y-108,216,216);
      const shade=g.createLinearGradient(0,0,w,0);
      shade.addColorStop(0,'#f0f3f645');shade.addColorStop(.37,'#fffffd0f');shade.addColorStop(1,'#46362216');
      g.fillStyle=shade;g.fillRect(0,0,w,h);
    });
    const desk=plane(reading,laminate,wide-.02,depth-.02);
    desk.position.set(0,depth/2,-topY);desk.rotation.x=Math.PI;
    // The cup hoop folds flat into the recess. Its two brackets make a
    // parallelogram so the collar stays parallel to the upper face.
    const collar=new T.Group(),brackets=new T.Group();
    if(!st){
      reading.add(collar,brackets);
      const hoop=new T.Shape(),cut=new T.Path();
      hoop.absarc(0,0,.044,0,2*Math.PI);cut.absarc(0,0,.038,0,2*Math.PI,true);hoop.holes.push(cut);
      const frame=new T.ExtrudeGeometry(hoop,{depth:.003,bevelSize:.0006,bevelThickness:.0007,bevelSegments:1,curveSegments:20});
      const a=batch(collar),b=batch(brackets);
      a.shape(frame,0xf3f1ed,0,0,0,1,1,1);frame.dispose();
      for(const d of [-1,1]){
        a.box(0xc6c1b5,d*.029,-.038,.0015,.023,.022,.004);
        b.box(0xe5e1da,d*.033,-.023,.001,.004,.047,.012);
        b.tube(0x948f86,d*.033,0,.001,.004,.007,0,Math.PI/2);
        b.tube(0xb5b3a9,d*.033,-.046,.001,.004,.007,0,Math.PI/2);
      }
      a.finish();b.finish();
    }
    // Soft, warm pool of light under the personal reading lamp.
    const lit=surface(256,256,(g,w,h)=>{
      const l=g.createRadialGradient(126,143,15,128,130,124);
      l.addColorStop(0,'#ffda7ee6');l.addColorStop(.55,'#ffd98c96');l.addColorStop(1,'#ffba4900');
      g.fillStyle=l;g.fillRect(0,0,w,h);
    });
    const wash=plane(reading,lit,wide,depth,true);
    wash.material.blending=T.AdditiveBlending;
    const low=plane(group,lit,.418,.407,true);
    low.material.blending=T.AdditiveBlending;
    low.rotation.x=.144;
    // The player only handles the shade at their window. The roller is
    // wound from the top, with a solid, independently moving lower rail.
    const cloth=surface(512,512,(g,w,h)=>{
      // Fine basket weave and broad bands of transmitted daylight.
      // Pan across fixed UVs instead of stretching the weave as it reels.
      const pixels=g.createImageData(w,h),data=pixels.data;
      let seed=629;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=(x+y*w)*4;
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const strands=((x+y)%3===0?-.043:.026)+((x-y)%5===0?-.03:.01);
        const edge=Math.exp(-Math.min(x,511-x)/22),bottom=Math.exp(-(511-y)/14);
        const f=.95+strands+.042*Math.sin(x*.026)+.015*Math.sin(x*.07)+.05*(seed/4294967296-.5)-.29*edge-.20*bottom;
        data.set([239*f,231*f,(st?224:205)*f,255],i);
      }
      g.putImageData(pixels,0,0);
      for(const y of [476,479,489]){
        g.fillStyle='#7368543d';g.fillRect(0,y,w,1);
        g.fillStyle='#fff9ed45';g.fillRect(0,y-1,w,1);
      }
      for(let x=6;x<w;x+=6){g.fillStyle='#655b4933';g.fillRect(x,486,4,1);}
    });
    const shade=plane(group,cloth,glassW+.026,glassH+.025),handle=new T.Group();
    shade.name='thsr-sunshade';shade.rotation.y=Math.PI/2;group.add(handle);
    const pull=batch(handle);
    pull.box(0x9d998f,0,0,0,.019,.026,glassW+.012);
    pull.box(0xd8d2c4,0,.005,0,.021,.014,glassW+.012);
    pull.box(0x7c7668,0,-.012,0,.022,.003,glassW+.011);
    pull.box(0xbeb9ad,0,-.015,0,.018,.004,glassW+.009);
    pull.box(0x55524e,0,-.002,0,.025,.017,.114);
    detail(pull,0xc6beae,0,-.01,0,.047,.017,.136);
    detail(pull,0xf4ede1,0,-.009,0,.057,.012,.13);
    for(let j=-1;j<=1;j++)pull.box(0xaaa191,0,-.01,j*.008,.0574,.006,.0018);
    pull.finish();
    const other=handle.clone();other.position.set(0,sill+glassH+.011,rowZ(targetRow));group.add(other);
    // Match the three 330 ml cans in the vending machine. The profile,
    // rolled rim and ring pull remain visible when the can tips up.
    const can=new T.Group();can.name='thsr-drink';group.add(can);
    const metal=new T.MeshPhongMaterial({color:0xb5bec1,shininess:51,specular:0xe3eef0});
    const profile=[[0,0],[.028,0],[.028,.002],[.032,.007],[.032,.115],[.028,.12],
      [.028,.123],[.027,.124],[.026,.123],[.026,.12],[0,.12]];
    const body=new T.Mesh(new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),28),metal);
    // Pressed metal lid with rolled bands, the scored cap and ring pull.
    const zinc=new T.MeshBasicMaterial({map:surface(256,256,g=>{
      const brushed=g.createLinearGradient(0,40,256,204);
      for(const [t,c] of [[0,'#686e73'],[.12,'#c1c8c9'],[.34,'#899697'],[.57,'#eff1ec'],[.82,'#9ba3a9'],[1,'#697578']])brushed.addColorStop(t,c);
      g.fillStyle=brushed;g.fillRect(0,0,256,256);
      for(let i=0;i<256;i+=2){g.fillStyle='#3b404112';g.fillRect(0,i,256,1);}
      for(const [r,c] of [[118,'#687178'],[113,'#d2d6d8'],[108,'#a1a2a3']]){
        g.beginPath();g.arc(128,128,r,0,Math.PI*2);g.lineWidth=4;g.strokeStyle=c;g.stroke();
      }
      g.beginPath();g.ellipse(128,185,47,37,0,0,2*Math.PI);g.strokeStyle='#525355';g.lineWidth=4;g.stroke();
      g.beginPath();g.ellipse(126,183,50,40,0,0,2*Math.PI);g.strokeStyle='#ffffffac';g.lineWidth=3;g.stroke();
    }),toneMapped:false});
    const lid=new T.Mesh(new T.CircleGeometry(.026,40),zinc);
    lid.rotation.x=-Math.PI/2;lid.position.y=.12025;
    const loop=new T.Shape(),circle=new T.Path();
    loop.moveTo(-.006,.001);loop.lineTo(-.006,.011);loop.absarc(0,.011,.006,Math.PI,0,true);
    loop.lineTo(.006,.001);loop.lineTo(.004,-.006);loop.lineTo(-.004,-.006);loop.closePath();
    circle.absellipse(0,.0106,.0045,.0052,0,Math.PI*2,false);loop.holes.push(circle);
    const ring=new T.Mesh(new T.ExtrudeGeometry(loop,{depth:.0006,bevelSize:.00025,
      bevelThickness:.00025,bevelSegments:1,curveSegments:14}),metal);
    ring.position.y=.121;ring.rotation.x=-Math.PI/2;
    const rivet=new T.Mesh(new T.CylinderGeometry(.002,.002,.002,16),metal);
    rivet.position.y=.121;
    const tab=new T.Mesh(new T.CircleGeometry(.007,24),new T.MeshBasicMaterial({color:0x202a29}));
    tab.rotation.x=-Math.PI/2;tab.position.set(0,.12045,.011);tab.scale.x=1.24;
    can.add(lid,rivet);tab.visible=false;
    const band=new T.Mesh(new T.CylinderGeometry(.0322,.0322,.108,30,1,true),new T.MeshBasicMaterial({toneMapped:false}));
    band.position.y=.061;band.rotation.y=Math.PI/2;
    can.add(body,ring,tab,band);
    const under=plane(group,surface(64,64,(g,w,h)=>{
      const c=g.createRadialGradient(32,32,14,32,32,30);
      c.addColorStop(0,'#261e19de');c.addColorStop(.18,'#39251293');c.addColorStop(.58,'#39251229');c.addColorStop(1,'#20181300');
      g.fillStyle=c;g.fillRect(0,0,w,h);
    }),.126,.104,true);
    under.rotation.x=-Math.PI/2;
    const cast=plane(group,surface(128,128,(g,w,h)=>{
      g.translate(65,63);g.rotate(.38);g.scale(.66,1.12);
      const shadow=g.createRadialGradient(0,0,20,0,0,59);
      shadow.addColorStop(0,'#36261d65');shadow.addColorStop(1,'#2f241d00');g.fillStyle=shadow;
      g.fillRect(-135,-72,270,144);
    }),.133,.15,true);
    cast.rotation.x=-Math.PI/2;
    const wraps=new Map();
    function label(id){
      if(!wraps.has(id))wraps.set(id,surface(512,352,(g,w,h)=>paintDrink(g,w,h,id)));
      band.material.map=wraps.get(id);band.material.needsUpdate=true;
    }
    // Transparent hit proxy covers just the current window including its
    // handle when the shade is stowed. Never occlude the exterior view.
    const target=new T.Mesh(new T.PlaneGeometry(glassW,glassH),new T.MeshBasicMaterial({
      colorWrite:false,depthWrite:false,transparent:true,opacity:0,side:T.DoubleSide}));
    target.rotation.y=Math.PI/2;group.add(target);
    // Keep taps disabled during placement, and target the body rather
    // than the tiny base of the can on a touch screen.
    const drinkHit=new T.Mesh(new T.CylinderGeometry(.039,.039,.128,12),target.material);
    drinkHit.geometry.translate(0,.061,0);group.add(drinkHit);
    let sipping=0,placing=0;
    const state={tray:false,shade:false,lamp:false,drink:null};
    const localZ=rowZ(targetRow-1);
    const localSeats=[-outer,outer].map(x=>places.findIndex(([a,b])=>a===x&&b===localZ));
    const value={tray:0,shade:0,lamp:0},travel=new T.Matrix4();
    const hide=new T.Matrix4().makeScale(0,0,0);
    let prev=-1,prevDrink=null,prevPosition=-1;
    function pose(i,angle){
      const [x,z]=places[i];
      travel.makeRotationX(angle).setPosition(x,hinge,z+reach);
      for(const mesh of [folding,routeMap]){
        mesh.setMatrixAt(i,travel);mesh.instanceMatrix.needsUpdate=true;
      }
    }
    places.forEach((_,i)=>pose(i,rest));
    const easing=t=>t*t*(3-2*t);
    const lightBase=localSeats.map(i=>new T.Color().fromArray(seatLight[0].instanceColor.array,i*3));
    const tint=new T.Color();
    // The first setColorAt allocates an array of zeroes in this Three build.
    // Unselected trays must retain the original material tint.
    places.forEach((_,i)=>folding.setColorAt(i,tint));
    let previousShade=-1;
    function setBlind(shade,side){
      const fill=1-shade*.37;
      for(let i=0;i<2;i++){
        const value=i===side?fill:1;
        tint.copy(lightBase[i]).multiplyScalar(value);
        for(const mesh of seatLight){
          mesh.setColorAt(localSeats[i],tint);mesh.instanceColor.needsUpdate=true;
        }
        tint.setScalar(value);
        folding.setColorAt(localSeats[i],tint);
        folding.instanceColor.needsUpdate=true;
      }
      desk.material.color.setScalar(fill);previousShade=shade;
    }
    function update(dt){
      const side=S.benchSide===-1?-1:1,x=side*outer,z=localZ;
      const seat=localSeats[side>0?1:0];
      const moved=prev!==seat;
      if(moved){
        if(prev>=0){
          pose(prev,rest);
          fixed.setMatrixAt(prev,travel.makeTranslation(places[prev][0],0,z));
        }
        fixed.setMatrixAt(seat,hide);fixed.instanceMatrix.needsUpdate=true;prev=seat;
      }
      for(const k of ['tray','shade','lamp']){
        const rate=k==='lamp'?4:k==='shade'?1.17:st?.975:1.06;
        const step=reduceMotion.matches?1:Math.max(0,dt)*rate;
        value[k]=state[k]?Math.min(1,value[k]+step):Math.max(0,value[k]-step);
      }
      const down=easing(value.shade);
      if(moved||previousShade!==down)setBlind(down,side>0?1:0);
      if(moved||prevPosition!==value.tray){
        prevPosition=value.tray;
        const open=smooth(.12,st?1:.8,value.tray);
        latch.position.set(x,lockY+.015,z+lockZ+.016);
        latch.rotation.z=smooth(0,.12,value.tray)*Math.PI*.5;
        pose(seat,rest+(Math.PI/2-rest)*open);
        reading.matrixAutoUpdate=false;
        reading.matrix.copy(travel);reading.matrixWorldNeedsUpdate=true;
        desk.visible=open>.01;
        if(!st){
          const angle=Math.PI*(1-.5*smooth(.8,1,value.tray));
          brackets.position.set(cupX,cupZ-.039,-topY-.005);
          brackets.rotation.x=angle;
          collar.position.set(cupX,cupZ-.046*Math.cos(angle),-topY-.006-.046*Math.sin(angle));
        }
        wash.position.set(0,depth/2,open>.5?-topY-.001:paperZ+.001);
        low.position.set(x,open>.5?.913:.6,z+(open>.5?.337:.322));
      }
      wash.material.opacity=value.lamp*.22;wash.visible=low.visible=value.lamp>.001;
      low.material.opacity=value.lamp*.18;
      const extent=down*(glassH+.025);
      shade.position.set(side*(span+.012),sill+glassH+.011-extent/2,rowZ(targetRow));
      shade.scale.y=down;
      shade.visible=extent>.001;
      cloth.repeat.y=down;
      handle.position.copy(shade.position);handle.position.y-=extent/2;
      other.position.x=-side*(span+.012);
      target.position.set(side*(span-.036),sill+glassH/2,rowZ(targetRow));
      const ready=value.tray>=.999;
      if(!ready||(state.drink==null&&sipping<=0))placing=0;
      else placing=reduceMotion.matches||sipping>0?1:Math.min(1,placing+dt*2.82);
      if(ready||state.drink==null)sipping=Math.max(0,sipping-dt*.88);
      const serving=sipping>0?prevDrink:state.drink;
      can.visible=under.visible=cast.visible=serving!=null&&ready;
      drinkHit.visible=can.visible&&placing===1;
      if(can.visible){
        if(prevDrink!==serving){prevDrink=serving;label(serving);}
        const entry=1-smooth(0,.72,placing);
        const lift=Math.max(1-easing(placing),Math.sin(sipping*Math.PI)**2);
        const approach=smooth(.22,1,lift);
        // First lift vertically out of the hoop. Never pivot through it.
        under.position.set(x+cupX,hinge+topY+.00045,z+reach+cupZ);
        under.material.opacity=1-lift*.9;
        cast.position.copy(under.position);cast.position.z+=.033;cast.position.x-=.014;
        cast.material.opacity=.72*under.material.opacity*(1-.65*down);
        can.position.copy(under.position);
        can.position.x+=entry*.284-approach*.076;
        can.position.y+=lift*.262;
        can.position.z+=approach*.448;
        can.rotation.x=.68*approach*(1-entry);
        ring.rotation.x=-Math.PI/2+.48*Math.max(0,1-Math.abs(sipping-.9)*10);
        can.rotation.z=.13*approach;
        drinkHit.position.copy(can.position);
        drinkHit.rotation.copy(can.rotation);
      }
      if(st)rackGlow.color.setScalar(.71+.29*(1-smooth(55,740,STATIONS[S.next]?.pos-S.pos||0)));
    }
    cabinControls={
      set(options){
        if(options.drink!=null&&options.drink!==state.drink){tab.visible=false;sipping=0;}
        Object.assign(state,options);
      },
      targets(){return {tray:folding,trayIndex:prev,shade:target,drink:drinkHit};},
      sip(){tab.visible=true;if(!reduceMotion.matches&&state.drink!=null){prevDrink=state.drink;label(prevDrink);sipping=1;}},
      update
    };
    update(0);
  }
  function intercitySeats(){
    // One print run for the entire car. No photographs, operator marks or
    // operational diagrams. The small car strip describes the game consist.
    const paper=document.createElement('canvas');
    paper.width=paper.height=512;
    const c=paper.getContext('2d'),ink=tra?'#353a43':'#f4efe6';
    const fill=(col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
    fill(tra?'#b7b6b5':'#eeeae1',0,0,512,144);
    for(let x=0;x<512;x+=4)fill('#30312f18',x,0,1,144);
    for(let y=0;y<145;y+=3)fill('#30312f17',0,y,512,1);
    for(const y of [6,128])fill('#57575454',0,y,512,2);
    if(taroko){
      // Draw an original turquoise mountain scene on the short rear drape.
      for(let j=0;j<3;j++){
        c.fillStyle=['#bcd7cf','#3c8b8b','#28596e'][j];
        c.beginPath();c.moveTo(118,101);
        for(let i=0;i<=8;i++)c.lineTo(118+i*34,99-Math.sin(i*Math.PI/8)*(52+Math.cos(i*2+j*4)*20-j*14));
        c.lineTo(390,102);c.fill();
      }
    }
    const inner=taroko?0x354458:tra?0x222427:0x817e76;
    const shell=taroko?0x566477:tra?0x414244:0xc1bbb0;
    const fittings=tra?0xa5a5a6:0xe1daca;
    const trayY=tra?.899:.855;
    if(!taroko){
      // Recessed tray with a hinge, side arms, and a raised turn latch.
      const z=tra?.319:.312;
      detail(backs,0x252832,0,trayY-.004,z-.009,.392,.32,.031,.16);
      detail(backs,fittings,0,trayY,z+.008,.377,.308,.028,.16);
      backs.tube(fittings,0,trayY-.148,z+.004,.014,.361,0,Math.PI/2);
      for(const dir of [-1,1]){
        backs.box(shell,dir*.184,trayY-.213,z-.015,.015,.14,.017,.18);
        backs.tube(shell,dir*.177,trayY-.148,z+.011,.017,.019,0,Math.PI/2);
      }
      backs.tube(shell,0,trayY+.15,z+.032,.045,.032,Math.PI/2);
      backs.tube(fittings,0,trayY+.15,z+.053,.038,.014,Math.PI/2);
      detail(backs,tra?0x818081:0xc4bcae,0,trayY+.146,z+.069,.013,.058,.016);
      fill(tra?'#a3a1a3':'#8e8883',0,150,512,183);
      c.font='bold 18px sans-serif';c.fillStyle=ink;
      c.fillText(tra?'EMU3000':'TEMU2000',24,184);
      c.font='14px sans-serif';c.fillText('TAIWAN   /   '+(tra?'12':'8')+' CARS',362,184);
      fill(ink,24,195,464,1);
      const n=tra?6:4;
      for(let i=0;i<n*2;i++){
        const x=32+(i%n)*454/n,y=i<n?212:264;
        c.strokeStyle=ink;c.lineWidth=1.7;
        c.beginPath();c.roundRect(x,y,451/n-7,27,6);c.stroke();
        c.fillStyle=ink;c.fillText(String(i+1).padStart(2,'0'),x+6,y+18);
        for(let j=0;j<4;j++)fill(ink,x+28+j*8,y+10,5,6);
      }
      fill(ink,24,305,464,1);
    }
    const pocket=taroko?.801:tra?.606:.565;
    detail(backs,shell,0,pocket,.274,.38,.21,.042,.154);
    detail(backs,inner,0,pocket,.291,.357,.179,.023,.154);
    // A booklet and a woven pocket. Keep the elastic quite fine at distance.
    fill(taroko?'#1f2b38':'#212225',0,344,512,168);
    fill('#e1ddd5',44,353,392,115);
    fill(tra?'#bc612b':'#305269',52,358,179,105);
    c.fillStyle='#fffcf3';c.font='bold 24px sans-serif';c.fillText('RAIL',69,389);
    for(let i=0;i<3;i++)fill('#7c858b',259,370+i*9,142-i*9,3);
    for(let i=0;i<12;i++)for(const dir of [-1,1]){
      c.strokeStyle=taroko?'#262e39':'#19191a';c.lineWidth=3.3;
      c.beginPath();c.moveTo(i*52-31,408);c.lineTo(i*52-31+dir*56,511);c.stroke();
    }
    fill(taroko?'#242d3b':'#242425',0,402,512,11);
    fill('#646467',0,402,512,2);
    const pos=[],col=[],uv=[],idx=[];
    function print(w,section,steps=1){
      section.forEach(([y,z,px,shade,bend=0],j)=>{
        for(let i=0;i<=steps;i++){
          const u=i/steps-.5,k=pos.length/3;
          const crease=bend?Math.sin(u*15+j*.21):0;
          pos.push(w*u,y+.002*crease,z-bend*4*u*u+.0012*crease);
          const tone=shade*(1+.082*crease);
          col.push(tone,tone,tone);uv.push(.5+.971*u,1-px/512);
          if(j&&i)idx.push(k-steps-2,k-steps-1,k,k-steps-2,k,k-1);
        }
      });
    }
    if(!taroko){
      const z=tra?.344:.337;
      print(.33,[[trayY+.098,z+.016,157,1],[trayY-.126,z-.02,326,.8]]);
    }
    print(.325,[[pocket+.069,.317,345,.93],[pocket-.083,.298,506,.65]]);
    // Puyuma has a red cushion in front of the striped seat back. Only the
    // Taroko cover reaches down the rear of the high-backed seat.
    if(puyuma)detail(backs,0xbc2018,0,top-.112,.168,.349,.185,.097,.04);
    const depth=puyuma?.109:.185;
    const cloth=[[top-.21,depth,133,.74,.011],[top-.205,depth-.003,127,.91,.012],
      [top-.095,depth+.004,50,.99,.012],[top-.04,depth+.017,25,1,.012],
      [top+.006,.245,7,1.03,.012],[top+.006,.29,4,1.02,.011]];
    if(taroko)cloth.push([top+.001,.327,9,1.02,.009],[top-.018,.346,17,1,.009],
      [top-.064,.352,48,.92,.01],[top-.169,.339,126,.9,.011],[top-.173,.338,133,.59,.01]);
    print(puyuma?.204:taroko?.224:.265,cloth,10);
    const g=new T.BufferGeometry(),texture=new T.CanvasTexture(paper);
    texture.encoding=T.sRGBEncoding;texture.anisotropy=4;
    g.setIndex(idx);
    for(const [key,values,n] of [['position',pos,3],['uv',uv,2],['color',col,3]])
      g.setAttribute(key,new T.Float32BufferAttribute(values,n));
    instances(g,new T.MeshBasicMaterial({vertexColors:true,map:texture,side:T.DoubleSide,toneMapped:false}),places);
    const grip=batch(group),paint=tra?0x333334:taroko?0x333e44:0xbfb7a9;
    if(taroko)detail(grip,paint,0,top-.088,.303,.078,.161,.075);
    else{
      grip.tube(paint,0,top,.268,.026,.046);
      detail(grip,paint,0,top+.025,.268,.075,.048,.072);
    }
    positionAll(grip.finish(handles.length),handles);
  }
  if(limited)intercitySeats();
  else if(!hsr&&!st){
    const clothColor=kq?0xb92940:0xf7f5ee;
    detail(backs,clothColor,0,top-.085,.184,.306,.197,.026,.14);
    detail(backs,clothColor,0,top-.011,.278,.312,.036,.185,0);
    detail(backs,clothColor,0,top-.037,.373,.308,.076,.013,.11);
  }else if(!hsr)detail(backs,0x506c87,0,top-.008,.275,.287,.018,.046);
  if(hsr)standardSeat();
  else if(classic){
    const rim=0x777775;
    detail(backs,rim,0,.758,.29,.382,.252,.037,.16);
    detail(backs,0x313a46,0,.765,.31,.354,.216,.019,.16);
    for(let i=-7;i<=7;i++)for(const d of [-1,1])backs.box(0x697681,i*.021,.761,.321,.004,.183,.004,.16,0,d*.25);
    detail(backs,rim,0,.864,.349,.373,.026,.031,.16);
    detail(backs,0xabb3b2,0,.981,.352,.133,.027,.016,.14);
    detail(backs,0x333637,0,.979,.36,.116,.005,.005);
    detail(backs,0x393b40,0,.257,.292,.306,.047,.131,-.25);
  }else if(!kq&&!limited){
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
  }else if(kq){
    detail(backs,0x423771,0,.771,.286,.424,.509,.054,.158);
    detail(backs,0x8f2e49,0,top-.083,.387,.438,.184,.036,.056);
    for(let i=-3;i<=3;i++)for(let j=0;j<5;j++)
      backs.box(0x943e67,i*.054,.61+j*.074,.298+j*.012,.011,.014,.008);
  }
  if(tra&&!limited)for(const d of [-1,1])backs.box(d<0?0xd6804f:0x376d99,d*.22,1.08,.24,.015,.045,.044,.1);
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
  const arm=batch(group),metal=st?0xcacbd0:THSR?0x938f88:limited?(tra?0xb4b3ad:puyuma?0xb7afa2:0x68717a):0x545765;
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
    detail(arm,st?0xf1e6d5:THSR?0xa8a59b:limited?(puyuma?0xa5a193:0x2b2e32):0x565568,0,.661,-.073,.06,.029,.474,.021);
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
  // On the TEMU1000 the small table stows in the armrest.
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
    yaw:hsr?(st?1.23:1.105):st?1.05:THSR?.93:limited?1.10:tra?.84:classic?.76:tilt?.94:kq?1.165:.77,tilt:-.06};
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
