/* 高雄環狀輕軌。里程和左右側一律依順行站序配置，反向時由 metroCorridor
   換算。港灣、建築與樹冠依駕駛視角縮景，並非測量圖。 */
'use strict';

// 連續支撐的槽狀鋼軌、草地和愛河橋。
// https://mtbu.kcg.gov.tw/Station/C001410?PageType=1&id=6ac2175e-c901-4458-a068-f092a791d391
function metroKaohsiungTrack({T,M,ribbon,tex,S0,S1},way,boxes,lamps){
  const strip=(points,mat,step=2)=>ribbon(S0,S1,step,points,mat,{project:way.project,u:.23,v:.23});
  strip([[-3.44,.31],[-3.35,RT-.066],[LOOP_LAT+3.35,RT-.066],[LOOP_LAT+3.44,.31]],M.grass);
  const flange=new T.MeshLambertMaterial({color:0x3d3934});
  const head=new T.MeshPhongMaterial({color:0xe0dcd3,specular:0xb4ccdc,shininess:24});
  for(const track of [0,LOOP_LAT])for(const side of [-1,1]){
    const x=track+side*ROUTE.gauge/2;
    // The dark groove sits on the gauge side of each running face.
    strip([[x-side*.145,RT-.055],[x-side*.133,RT-.016],[x+side*.089,RT-.016],[x+side*.11,RT-.055]],flange,1);
    strip([[x-.04,RT],[x+.04,RT]],head,1);
    strip([[x-side*.132,RT-.006],[x-side*.102,RT-.006]],M.gray,1);
  }
  const box=(s,lat,h,sx,sy,sz,c)=>boxes.push({s,lat,h,sx,sy,sz,c});
  const concrete=new T.MeshLambertMaterial({map:tex(256,256,(ctx,w,h)=>{
    ctx.fillStyle='#a1998e';ctx.fillRect(0,0,w,h);
    for(let i=0;i<3200;i++){
      ctx.fillStyle=i%2?'#45392942':'#f2e4cb70';
      ctx.fillRect(rnd(i)*w,rnd(i+63)*h,1+rnd(i+837)*3,2);
    }
    ctx.fillStyle='#655d53';ctx.fillRect(0,0,2,h);ctx.fillRect(0,0,w,2);
  },'tile')});
  for(const st of STATIONS){
    const a=st.pos-PL+21,b=st.pos+29;
    ribbon(a,b,3,[[-3.4,RT-.037],[LOOP_LAT+3.4,RT-.037]],concrete,{project:way.project,u:.5,v:.5});
    // Short rigid charging bars over the middle module at the stopping mark.
    // https://www.icsc.com.tw/pb3-1.html
    for(const {x,side} of st.banks){
      const s=st.pos-ROUTE.trainLen/2;
      for(const d of [-2.5,2.5]){
        box(s+d,x+side*4.36,RT+4.86,.19,1.98,.24,0x7a8d93);
        box(s+d,x+side*2.04,RT+5.89,4.96,.22,.25,0x556a77);
        box(s+d,x,RT+5.62,.19,.36,.18,0x37474d);
      }
      box(s,x,RT+5.39,.22,.17,7.2,0x7d6a55);
      box(s,x,RT+5.3,.12,.02,7.24,0xb47e4d);
    }
    if(st.code==='C11')continue;
    // Paved crossings at both ends of the platforms, with amber edge beacons.
    for(const s of [a-8.6,b+8.6]){
      const x=way.farEdge(s);
      ribbon(s-2.15,s+2.15,1,[[-x-8,RT-.03],[8,RT-.03]],concrete,{u:.67,v:.67});
      for(const side of [-1,1]){
        const edge=side===1?3.35:-x-3.35;
        for(const d of [-2.26,2.26]){
          box(s+d,edge,1.1,.16,1.34,.17,0x374550);
          box(s+d,edge,1.81,.17,.09,.17,0xdeece4);
          lamps.push({s:s+d,lat:edge,h:1.68,sx:.169,sy:.17,sz:.179,c:0xffac36});
        }
        for(let j=0;j<5;j++)box(s,edge+side*(.47+j*.81),RT-.016,.38,.017,3.18,0xf7f3da);
      }
    }
  }
}

// Near the waterfront the city sits on a level quay even as the tram
// climbs to Love Pier. Use the approach track as the datum on short trips.
function metroKaohsiung({T,inst,ribbon,M,tex,art,water,tree,detail,glow,building,ferrisWheel}){
  const dir=ROUTE.forward?1:-1,mid=-LOOP_LAT/2;
  const quay=STATIONS.find(st=>st.code==='C10'||st.code==='C12');
  const pier=STATIONS.find(st=>st.code==='C11');
  const level=quay?visElev(quay.pos):pier?visElev(pier.pos)-7:0;
  const rise=s=>level-visElev(s);
  const base=RT-.2,sea=base-1.02;
  const X=x=>mid+dir*x;
  const box=(s,x,y,w,h,d,c,az=0,ry=0,ax=0)=>detail(s,X(x),base+rise(s)+y,w,h,d,c,az*dir,ry,ax*dir);
  const lamp=(s,x,y,w,h,d,c,az=0)=>glow(s,X(x),base+rise(s)+y,w,h,d,c,az*dir);
  const band=(a,b,l,r,h,mat)=>ribbon(a,b,4,[[X(l),base+h],[X(r),base+h]],mat,{rise,u:.15,v:.15});
  const brick=new T.MeshLambertMaterial({color:0xa85647});

  // Twin legs, a recessed arch and the central spire of 85 Sky Tower.
  function tower(s){
    const x=69,glass=0x245366;
    const scale=draw=>(u,h,w,v,d,c,z=0)=>draw(s+z*.61,x+(u-x)*.61,h*.61,w*.61,v*.61,d*.61,c);
    const piece=scale(box),lit=scale(lamp);
    piece(x,4,55,8,32,0x3d6771);
    for(const y of [2.1,4.4,6.7])piece(x,y,55.6,.55,32.6,0xc0c6ba);
    for(const side of [-1,1]){
      const z=x+side*17;
      piece(z,30,17,61,27,glass);
      piece(z+side*7.7,33,2.8,66,27.8,0x659497);
      piece(z-side*6.7,34,2.6,68,28,0x40868b);
      for(let h=4;h<60;h+=2.2)piece(z,h,17.3,.34,27.4,0x79a7a6);
      for(const o of [-1,1])piece(z,29,1.55,58,1,0x539196,o*13.7);
      for(let i=0;i<5;i++)piece(x+side*(13+i*2.54),64-i*1.15,2.65,13,26.6,0x306276);
    }
    piece(x,56,34,15,26,glass);
    piece(x,91,23,62,24,0x205166);
    for(let h=62;h<=122;h+=2.2)piece(x,h,23.4,.25,24.3,0x99c5c0);
    for(const side of [-1,1]){
      piece(x+side*10,93,3.8,68,25.3,0x468587);
      lit(x+side*11.7,92,.4,64,25.4,0x8de0d3);
      for(let j=-2;j<=2;j++)piece(x+j*2.65,92,.37,61,.37,0x81afa9,side*12.15);
    }
    piece(x,123,15,6,19,0x549595);
    piece(x,129,5.6,8.6,6,0x355975);
    piece(x,139,.96,18,.96,0xb2c7c4);
    lit(x,148,.96,.83,.96,0xff4b35);
  }
  // A small passenger vessel, with an upper promenade and wheelhouse.
  function ferry(s,x){
    box(s,x,-.24,8.4,1.48,27,0x125477);
    box(s,x,.56,8.8,.41,27.1,0xe49c42);
    box(s,x,1.93,7.91,2.57,21,0xfcf8ef);
    box(s,x,3.16,8.6,.25,24,0xfaf3e1);
    box(s+dir*5,x,4.08,7.1,1.82,7,0xe4e6df);
    box(s+dir*5,x,4.26,7.2,.82,7.12,0x16465d);
    box(s+dir*5,x,5,7.8,.21,7.4,0xece7d3);
    box(s-dir*3.2,x,5,.12,4.4,.11,0x313c49);
    lamp(s-dir*3.2,x,7.23,.17,.17,.17,0xff6445);
    for(const side of [-1,1]){
      for(let j=-4;j<=4;j++)box(s+j*2.2,x+side*3.97,2.02,.16,1.18,1.79,0x294d59);
      box(s,x+side*4.12,3.9,.068,.09,23,0xe6e4d1);
      for(let j=-5;j<=5;j++)box(s+j*2.2,x+side*4.12,3.5,.086,.89,.08,0xede7d1);
    }
  }
  function crane(s,x){
    const red=0xc8502e,orange=0xf69043;
    for(const side of [-1,1]){
      for(const d of [-1,1])box(s+d*5,x+side*4,7,.82,14.8,.94,red,side*.3);
      box(s,x+side*6,.59,1.24,1.24,15,0x424345);
      box(s,x+side*6,1.48,1.43,.69,14.2,orange);
    }
    box(s,x,14.3,7,1.8,12,red);
    box(s,x+2.7,16.7,4.55,3.48,6.5,orange);
    box(s,x+2.7,17,4.64,1.76,6.62,0x274652);
    // The boom and its cables lie in one transverse section.
    for(const d of [-1,1]){
      const member=(u,h,v,k,w,c)=>box(s+d*1.74,x+(u+v)/2,(h+k)/2,Math.hypot(v-u,k-h),w,w,c,Math.atan2(k-h,v-u));
      member(-3,15,-.8,31,.63,orange);member(3,15,-.8,31,.63,red);
      member(0,15,-22,27,.81,orange);member(0,17,-22,29,.57,red);
      for(let j=0;j<11;j++)member(-2*j,15+12*j/11,-2*j-2,17+12*(j+1)/11,.21,red);
      member(-22,29,-.8,31,.11,0x363c45);member(-.8,31,6,18,.12,0x363c45);
    }
    box(s,x-22,28,.85,2.9,4.3,red);
    box(s,x-22,21,.1,12,.1,0x363c45);
    box(s,x-22,15,.97,1.19,.67,0x252e38);
    lamp(s,x-.8,31.5,.25,.25,3.6,0xff6039);
  }
  // Pier-2's red brick sheds share a single enamel sign.
  let sign;
  function shed(s,x){
    const side=Math.sign(x),front=x-side*9.1;
    box(s,x,4.3,18,8.6,42,0xb85d42);
    box(s,x,.66,18.4,1.33,42.3,0x92897c);
    for(let j=0;j<7;j++)box(s,x,8.6+j*.37,17.4-j*2.48,.44,41.98,0xa8563f);
    for(const d of [-1,1]){
      box(s,x+d*4.75,9.68,10.2,.41,43,0x526371,-d*.286);
      box(s+d*21.1,x,7.6,8.2,.92,.14,0x163946);
      for(const gap of [-3,-1,1,3])box(s+d*21.24,x+gap,7.6,.15,1.07,.15,0xf3e8c6);
    }
    for(let i=-3;i<=3;i++){
      const at=s+i*6;
      box(at,front,4.72,.33,7.81,.41,0x773d31);
      if(i===3)continue;
      const z=at+3;
      box(z,front,2.41,.19,4.81,4.76,0x394c4d);
      for(let j=0;j<5;j++)box(z+j*.87-1.74,front-side*.12,2.45,.08,4.16,.75,j%2?0x54635d:0x4e5856);
      box(z,front,6.97,.21,1.09,4.8,0x2a434e);
      for(const p of [-1.1,0,1.1])box(z+p,front-side*.13,6.97,.09,1.1,.08,0xf2ede1);
    }
    box(s,front-side*.72,5.23,2.01,.24,41.5,0xb5bcb5,.12*side);
    lamp(s,front-side*1.34,5.06,.14,.07,40,0xffdfac);
    if(!sign){
      const map=tex(512,128,(c,w,h)=>{
        c.fillStyle='#304e50';c.fillRect(0,0,w,h);
        c.strokeStyle='#f1e2c4';c.lineWidth=4;c.strokeRect(6,6,w-12,h-12);
        c.fillStyle='#f7e7c2';c.textAlign='center';c.font='800 75px sans-serif';
        c.fillText('駁二  PIER-2',256,90,462);
      });
      sign=new T.MeshBasicMaterial({map});
    }
    inst(new T.PlaneGeometry(8,2),sign,[{s,lat:X(front-side*.21),h:base+rise(s)+7.28,ry:-side*dir*Math.PI/2}]);
  }
  // Kaohsiung Music Center. Staggered honeycomb bays step up from the
  // waterfront, with white frames, shaded glazing and a warm backlight.
  function music(s){
    const bays=[],r=4.36;
    for(let i=-4;i<=4;i++){
      const n=[2,4,6,7,6,4,3,3,2][i+4];
      for(let j=0;j<n;j++){
        const x=-35-Math.abs(i)*.81-j*.87,at=s+dir*i*r*1.5,y=(j+.5+(i%2?.5:0))*Math.sqrt(3)*r;
        bays.push({s:at,lat:X(x-7),h:base+rise(at)+y,az:Math.PI/2});
        for(let k=0;k<6;k++){
          const angle=(k+.5)*Math.PI/3,l=r*Math.sqrt(3)/2;
          const z=at+dir*l*Math.cos(angle),h=y+l*Math.sin(angle);
          detail(z,X(x),base+rise(z)+h,1.42,.49,r+.27,0xfffceb,0,0,dir*(angle+Math.PI/2));
          glow(z,X(x+.73),base+rise(z)+h,.1,.073,r+.16,0xffda97,0,0,dir*(angle+Math.PI/2));
        }
      }
    }
    inst(new T.CylinderGeometry(r,r,14,6),new T.MeshPhongMaterial({color:0x38637b,specular:0x558791}),bays);
    box(s,-41,-1.1,40,2.5,75,0x8b928e);
    box(s,-44,3,26,6,71,0xd8dee2);
    for(let i=-8;i<=8;i++)box(s+dir*i*4,-30.8,2.6,.71,5.15,3.43,0x264250);
  }
  function bridge(a,b,station,river){
    const middle=(a+b)/2,span=station?9.7:5.65;
    ribbon(a,b,3,[[mid-span,RT-.062],[mid-span,-.69],[mid-span+.56,-1.26],[mid+span-.56,-1.26],[mid+span,-.69],[mid+span,RT-.062]],M.concrete,{closed:true});
    if(station){
      for(const d of [-1,1]){
        const x=mid+d*7.1;
        detail(middle,x,-3.4,2.2,5.4,4.41,0x738d9e);
        detail(middle,x,-1.65,4.9,2,7.8,0xaabcc6);
      }
    }else for(const d of [-1,1]){
      const x=mid+d*5.33;
      ribbon(a,b,3,[[x,RT-.12],[x,RT+.44],[x+.18*d,RT+.44]],M.concrete);
      for(const h of [.65,1.06])ribbon(a,b,4,[[x,RT+h],[x,RT+h+.083]],M.gray);
      for(let s=a+.45;s<b;s+=3.65){
        detail(s,x,RT+.71,.081,.8,.094,0x637d89);
        glow(s,x-d*.08,RT+.41,.093,.065,.77,0x8ce8f8);
      }
    }
    for(let s=a+15;s<b;s+=32){
      if(river&&s>river.a-9&&s<river.b+9)continue;
      const height=-rise(s)-1.04;
      if(height>0){
        detail(s,mid,-1.12-height/2,2.73,height+.46,2.17,0x899fa1);
        detail(s,mid,-1.49,8.31,1.07,2.44,0xa4b6af);
      }
    }
  }
  function shore(a,b,st,station,{key,parts,at}){
    const seed=stationDesign(st,0).seed;
    const above=key==='C10-C11'||key==='C11-C12'||key==='C11-C11';
    const docks=key==='C12-C13'||key==='C13-C14'||key==='C13-C13'||key==='C12-C12';
    const quayEdge=docks?-46:-22;
    // Keep the entire water plane level on the ramps and around the bend.
    ribbon(a,b,5,[[X(-218),sea],[X(210),sea]],water,{rise,u:.065,v:.043});
    if(above)bridge(a,b,station,parts.find(p=>p.wet));
    for(const part of parts){
      const {a:start,b:end,wet}=part;
      if(wet){
        ferry((start+end)/2,53);
        // Two river piers and the preserved bridge on the upstream side.
        for(const k of [.32,.68]){
          const at=start+k*(end-start);
          box(at,0,2.2,3.2,8.5,4.8,0x8b9290);
          box(at,0,5.49,8.4,.88,4.8,0xc1c7b8);
          box(at,12,1.2,3.2,6.2,4.8,0x967056);
        }
        const lo=start-32,hi=end+32;
        const ramp=s=>rise(s)-4.22*smooth(0,32,Math.max(start-s,s-end));
        for(const x of [10,14])ribbon(lo,hi,2,[[X(x),5.58],[X(x),5.68],[X(x+.15),5.68]],M.gray,{rise:ramp});
        ribbon(lo,hi,2,[[X(10),4.11],[X(10),4.6],[X(14),4.6],[X(14),4.11]],brick,{rise:ramp});
        for(let s=lo+1;s<hi;s+=3.4){
          for(const x of [10,14])box(s,x,4.76+ramp(s)-rise(s),.09,1.18,.09,0xb4c8cb);
        }
        continue;
      }
      band(start,end,quayEdge,206,0,M.grass);
      band(start,end,quayEdge,-8.46,.087,M.tile);
      band(start,end,-12,-8.5,.11,brick);
      band(start,end,10,15,.09,M.tile);
      ribbon(start,end,5,[[X(quayEdge),base+.093],[X(quayEdge),sea-.2]],M.concrete,{rise});
      for(let s=start+2.4;s<end;s+=5.4){
        box(s,quayEdge+.38,.61,.13,1.19,.13,0x455864);
        if((s-start)%27<5.4){
          box(s,-11.78,2.71,.114,5.34,.114,0x34404c);
          lamp(s,-11.78,5.51,.69,.26,.69,0xffdf9f);
        }
      }
      for(const y of [.68,1.18])ribbon(start,end,5,[[X(quayEdge+.38),y+base],[X(quayEdge+.38),y+base+.061]],M.gray,{rise});
      for(let s=start+11;s<end-9;s+=24){
        const k=Math.round(s)+seed;
        if(key!=='C8-C9'&&key!=='C8-C8'&&key!=='C13-C14'&&rnd(k)<.7)
          building(s,X(45+rnd(k+41)*12),k,rnd(k+6)>.55?1:0,dir,false,base+rise(s));
        if(rnd(k+54)>.2)building(s,X(112+rnd(k)*26),k+1,1+(rnd(k+3)>.55),dir,false,base+rise(s));
        if(art&&above)for(const x of [29,75,82])art.tree(s+3,X(x),base+rise(s),7.5+rnd(k+x)*11,k+x);
        if(art&&key==='C8-C9'){
          art.tree(s,X(31),base,3.4+rnd(k)*3,k);
          for(const d of [-1,1])art.reeds(s+d*3,X(15.6),base,.75+rnd(k+d),k+d);
        }
        if(key!=='C13-C14'&&key!=='C8-C9'){
          if(art)art.tree(s,X(17),base+rise(s),5.2+rnd(k+7)*4.8,k);
          else tree(s,X(17),k,.71);
        }
      }
    }
    if(station&&st.code==='C8')tower(st.pos-PL/2+25+dir*393);
    if(station&&st.code==='C11')music(st.pos-PL/2+25);
    if(key==='C8-C9'){
      ferry(at(.28),-64);ferry(at(.81),-88);
      crane(at(.54),-15);
    }
    if(key==='C9-C10'){
      ferry(at(.54),-89);
      for(let i=0;i<6;i++){
        const s=at(.67+i*.036);
        box(s,-18,2.21,6.7,4.56,14.17,0x417283);
        box(s,-18,4.64,8,.39,14.72,0xfaf3eb,-.16);
      }
    }
    if(key==='C10-C11')ferry(at(.51),-56);
    if(key==='C11-C12')ferry(at(.48),-66);
    if(key==='C12-C13'){
      for(const t of [.17,.305,.69,.84])shed(at(t),-25);
      crane(at(.42),-39);crane(at(.58),-39);
      ferry(at(.46),-87);
    }
    if(key==='C13-C14'){
      shed(at(.16),-23);shed(at(.28),-23);crane(at(.4),-37);
      yard(at(.38),at(.84));
    }
  }
  // Preserved sidings at Hamasen, looking back toward the harbour.
  function yard(from,to){
    const a=Math.min(from,to),b=Math.max(from,to);
    for(const x of [20,25,30,35,40]){
      for(const d of [-.535,.535])band(a,b,x+d-.05,x+d+.05,.14,M.rust);
      for(let s=a;s<b;s+=1.1)box(s,x,.083,2.4,.116,.26,0x7f6348);
    }
    for(let i=0;i<5;i++){
      const s=from+dir*(63+i*14);
      box(s,25,1.03,2.65,.35,13.8,0x2c3538);
      box(s,25,2.41,2.62,2.61,13.14,i===0?0x965136:0x42535e);
      box(s,25,3.8,2.77,.27,13.3,0x7a878b);
      for(const side of [-1,1]){
        box(s,25+1.32*side,1.81,.04,.122,13.2,0xe2b976);
        for(let n=-4;n<=4;n++)box(s+1.36*n,25+1.32*side,2.76,.05,.87,1.01,0x162a33);
        for(const z of [-4.41,4.41])box(s+z,25,.62,2.39,.97,2.5,0x242628);
      }
    }
  }

  // The C37 platforms run along the eastern edge of the former freight yard.
  // https://mtbu.kcg.gov.tw/FAQs/C004600?PageType=1&id=20f905b8-8123-474c-aac8-270f0992c977
  function depot(s){
    band(s-116,s+116,27,54,.08,M.concrete);
    const shed=s-dir*59;
    box(shed,40,4.1,28,8.25,84,0xb0c1ba);
    box(shed,40,8.36,29,.53,85,0x60844d);
    for(let i=-9;i<=9;i++){
      box(shed+4.1*i,25.94,5.6,.31,2,3.69,0x385260);
      box(shed+4.1*i,25.88,2.72,.39,5.46,.34,0x747e78);
    }
    for(let j=0;j<4;j++){
      const x=31+j*6;
      for(const d of [-.72,.72])band(s-112,s+112,x+d-.048,x+d+.048,.12,M.steel);
      for(const side of [-1,1])box(shed+side*42.02,x,3,4.7,5.8,.21,0x17252c);
      if(j===2)continue;
      for(let i=0;i<5;i++){
        const z=s+dir*(i*6.88+5+24*j);
        box(z,x,1.89,2.5,2.92,6.59,0xe7eedb);
        box(z,x,2.01,2.54,1.46,6.64,0x1f363d);
        box(z,x,1.12,2.56,.38,6.68,0x78b842);
        box(z,x,3.49,1.99,.34,4.28,0x64747a);
        for(const d of [-1,1])box(z+d*2.38,x,.52,2.33,.74,.81,0x272d2d);
      }
    }
  }

  // Small-leaved terminalia avenue south of the museum. Foliage fans in
  // over the rails above the swept train envelope. The crossed leaf meshes
  // and mottled shade are shared by both ends of this section.
  // https://khh.travel/zh-tw/attractions/detail/1273/
  function canopy(a,b,at){
    const timber=[],leaves=[];
    const greens=[0x72a146,0x7b9b41,0xb0c95f,0x458045,0x538355];
    for(const side of [-1,1]){
      let i=0;
      for(let s=at(0)+dir*(61+side*1.77);s>a+10&&s<b-10;s+=dir*(6.1+rnd(i++)*2.26)){
        const k=i*19+side,x=side*(6.63+.97*rnd(k)),h=7.75+2.32*rnd(k+1);
        const bark=[0x786654,0x756353,0x977453,0x675846][i%4];
        const wood=(x,y,w,length,angle=0)=>timber.push({s,lat:X(x),h:base+y,sx:w,sy:length,sz:w,az:angle*dir,c:bark});
        const lean=.49-rnd(k+7),width=.24+.093*rnd(k+22);
        wood(x,h*.46,width,h*.95,lean*.17);
        wood(x+lean*.57,.61,width*1.31,1.29,lean*.17);
        for(let j=0;j<4;j++){
          const width=2.4+j*.87+rnd(k+j)*1.65,reach=j===0?-2.82:width;
          const y=j===0?4.5:h-2.44+j*.68,z=s+dir*(rnd(k+j*3+4)-.5)*3;
          const rise=1.65+1.49*rnd(k+j+8),branch=x-lean*.17*(y-rise-h*.46);
          wood(branch-side*reach*.5,y-.5*rise,.16-j*.029,Math.hypot(reach,rise),Math.atan2(side*reach,rise));
          for(let q=-1;q<=1;q++){
            const r=1.7+.99*rnd(k+q+2*j);
            leaves.push({s:z+q*1.95,lat:X(x-side*(reach+q*.31)),h:base+y+.71+rnd(k+j+q),sx:r*1.46,sy:r*.91,sz:r*1.4,
              c:greens[Math.floor(rnd(k+j+q+37)*greens.length)],ry:rnd(k+j)*6});
          }
        }
      }
    }
    const mapBark=tex(128,256,(c,w,h)=>{
      c.fillStyle='#e1dbd2';c.fillRect(0,0,w,h);
      for(let i=0;i<680;i++){
        c.fillStyle=i%3?'#32261d46':'#fff6ef62';
        c.fillRect(w*rnd(i),h*rnd(i+451),1+3*rnd(i+81),1+29*rnd(i+473));
      }
    });
    inst(new T.CylinderGeometry(.55,1,1,8),new T.MeshLambertMaterial({map:mapBark}),timber);
    inst(M.canopy||new T.IcosahedronGeometry(1,0),M.leaves||M.crown,leaves);
    const map=tex(512,512,(ctx,w,h)=>{
      ctx.fillStyle='#0c2a185c';ctx.fillRect(0,0,w,h);
      for(let j=0;j<150;j++)for(let i=0;i<28;i++){
        const u=w*rnd(j+4)+53*(rnd(i+j*53)-.5),v=h*rnd(j+32)+92*(rnd(j+i*48)-.5);
        ctx.fillStyle=j%3?'#0b221929':'#0b221941';
        ctx.beginPath();ctx.ellipse(u,v,3+rnd(j+i)*8,2+rnd(i)*3,i,0,2*Math.PI);ctx.fill();
      }
    },'tile');
    ribbon(a+12,b-12,2,[[-11,RT+.002],[7,RT+.002]],new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),{u:1/18,v:1/27});
  }
  return (a,b,st,station,corridor)=>{
    const {key,at}=corridor;
    if(key==='C5-C5'&&station)ferrisWheel(st.pos-PL/2+25,dir);
    if(key==='C37-C37'&&station)depot(st.pos-PL/2+25);
    if(/^C2[5-8]-C2[6-9]$/.test(key)&&!station){
      // Keep the Dashun Road trunks centred and the branches above both trains.
      const crowns=[],trunks=[];
      for(let s=a+22;s<b-18;s+=19){
        const y=7.4+rnd(s)*2.2;
        trunks.push({s,lat:mid,h:base+y/2,sx:.34,sy:y,sz:.34});
        for(const side of [-1,1]){
          trunks.push({s,lat:mid+side*1.7,h:y-.83,sx:.18,sy:4.12,sz:.18,az:-side*.99});
          crowns.push({s,lat:mid+side*3,h:y+.64,sx:5.9,sy:2.71,sz:5.83,c:0x417545});
        }
        crowns.push({s,lat:mid,h:y+2.2,sx:6.2,sy:3,sz:5.29,c:0x74a345});
      }
      inst(new T.CylinderGeometry(.71,1,1,7),M.trunk,trunks);
      inst(M.canopy||new T.IcosahedronGeometry(1,0),M.leaves||M.crown,crowns);
    }
    if(key==='C21A-C21')canopy(a,b,at);
    if(/^C(?:8|9|1[0-3])-C(?:8|9|1[0-4])$/.test(key)){
      shore(a,b,st,station,corridor);
      return true;
    }
    return false;
  };
}
