/* The passenger saloon sits 14 m behind the camera. Match its door bays
   (commuter.js) first, then distribute the remaining bays along the consist.
   Distances are measured back from the stop board, in travel order. */
'use strict';
function metroBoardingBays(route){
  if(!route.thirdRail)return [6.8,11.6,16.4,21.2,26,30.8].map(d=>({d}));
  const {metro,cars,trainLen}=route;
  const offsets=metro==='br'?[-5.6,5.6]:['a','y','lb','sb'].includes(metro)?[-6.3,0,6.3]:[-7.2,-2.4,2.4,7.2];
  const bays=offsets.map(z=>({d:14+z,car:1}));
  const rest=(cars-1)*offsets.length, last=bays.at(-1).d;
  for(let i=1;i<=rest;i++){
    const car=2+Math.floor((i-1)/offsets.length);
    bays.push({car,d:last+i*(trainLen-last-1.8)/rest});
  }
  return bays;
}

function metroGates({T,tex,inst,FONT},box,led){
  const flat=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2), panel=new T.PlaneGeometry(1,1);
  const bays=metroBoardingBays(ROUTE);
  const paint=[],screens=[],stations=[],groups=new Map();
  const mat=(map,options={})=>new T.MeshBasicMaterial({map,toneMapped:false,...options});
  const clear={transparent:true,depthWrite:false};
  const tall=['br','y','a','lb','sb'].includes(ROUTE.metro);
  const H=tall?2.36:1.68, gap=1.05, jamb=.108, tower=.445;
  const metal=(c,w)=>{
    const g=c.createLinearGradient(0,0,w,0);
    for(const [u,tint] of [[0,'#777b79'],[.018,'#dedad0'],[.13,'#c2bcb0'],[.46,'#d2cdbf'],[.92,'#b8b5ae'],[.986,'#eae4da'],[1,'#686965']])
      g.addColorStop(u,tint);
    return g;
  };
  // White boarding lanes turn inwards on either side of the exit path.
  const waiting=mat(tex(720,320,(c,w,h)=>{
    c.lineJoin='round';c.lineWidth=6;c.strokeStyle=c.fillStyle='#fffff7';
    for(const sign of [1,-1]){
      c.save();c.translate(w/2,0);c.scale(sign,1);
      for(const x of [102,204]){
        c.beginPath();c.moveTo(x+132,315);c.lineTo(x+132,192);c.lineTo(x,57);c.lineTo(x,6);c.stroke();
      }
      c.translate(198,104);c.rotate(-.77);
      c.beginPath();c.moveTo(0,-48);c.lineTo(30,-13);c.lineTo(10,-13);c.lineTo(10,44);
      c.lineTo(-10,44);c.lineTo(-10,-13);c.lineTo(-30,-13);c.fill();c.restore();
    }
    c.beginPath();c.moveTo(360,176);c.lineTo(321,129);c.lineTo(347,129);c.lineTo(347,44);
    c.lineTo(373,44);c.lineTo(373,129);c.lineTo(399,129);c.fill();
    c.fillStyle='#a62d37';c.fillRect(234,198,252,71);
    c.fillStyle='#fff';c.font='bold 32px '+FONT;c.textAlign='center';c.fillText('先 下 後 上',360,233);
    c.font='bold 20px Arial';c.fillText('Let passengers exit first',360,258,225);
  }),clear);
  function warning(c,left){
    const yellow='#ffdb30', black='#211e17';
    c.fillStyle=yellow;c.fillRect(24,40,464,95);
    c.fillStyle=black;c.textAlign='center';
    const x=left?211:301;
    c.font='900 40px '+FONT;c.fillText(left?'小心月台間隙':'關門時勿強行進出',x,87,344);
    c.font='bold 24px Arial';c.fillText(left?'Mind the platform gap':'Please stay clear of closing doors',x,117,346);
    c.save();c.translate(left?396:36,48);
    c.lineWidth=3;c.strokeStyle=black;c.strokeRect(0,0,79,79);
    if(left){
      c.fillRect(3,63,27,8);c.fillRect(46,63,30,8);
      c.beginPath();c.moveTo(46,58);c.lineTo(52,13);c.lineTo(74,13);c.lineTo(74,58);c.fill();
      c.fillStyle=yellow;c.fillRect(55,19,15,23);c.fillStyle=black;
    }else{
      for(const x of [5,56]){
        c.fillRect(x,6,18,35);
        c.fillStyle=yellow;c.fillRect(x+3,9,12,15);
        const dir=x===5?1:-1;
        c.beginPath();c.moveTo(x+9+7*dir,33);c.lineTo(x+9-4*dir,27);c.lineTo(x+9-4*dir,39);c.fill();c.fillStyle=black;
      }
    }
    const px=left?24:39;
    c.beginPath();c.arc(px,21,6,0,Math.PI*2);c.fill();
    c.lineWidth=6;c.lineCap='round';c.beginPath();c.moveTo(px-7,55);c.lineTo(px,43);c.lineTo(px,31);
    c.lineTo(px+13,37);c.moveTo(px,43);c.lineTo(px+11,50);c.lineTo(px+14,64);c.stroke();
    c.strokeStyle='#d3261b';c.lineWidth=5;
    const cx=left?35:40;
    c.beginPath();c.arc(cx,55,19,0,Math.PI*2);c.moveTo(cx-13,42);c.lineTo(cx+13,68);c.stroke();c.restore();
  }
  // Glass, rubber seals and brushed metal share one draw per bank. Only
  // the slim upper band carries print. Keep the window sightline clear.
  function glazing(kind){
    const sliding=kind!=='fixed', left=kind==='left';
    return mat(tex(sliding?512:768,tall?1152:820,(c,w,h)=>{
      const kick=h-180;
      const wash=c.createLinearGradient(0,0,0,kick);
      for(const [u,tint] of [[0,'#10253685'],[.17,'#bbe7f21c'],[.46,'#819aab0d'],[.78,'#5278921f'],[1,'#1424328c']])
        wash.addColorStop(u,tint);
      c.fillStyle=wash;c.fillRect(0,0,w,kick);
      c.save();c.transform(1,0,-.28,1,0,0);
      for(const [x,d] of [[153,5],[169,68],[572,124],[719,8]]){
        c.fillStyle='#f2faff0f';c.fillRect(x,0,d,kick);
      }
      c.restore();
      const rail=sliding?24:14;
      c.fillStyle=metal(c,w);
      c.fillRect(0,0,w,sliding?32:12);
      c.fillRect(0,0,rail,kick);c.fillRect(w-rail,0,rail,kick);
      c.fillRect(0,kick,w,h-kick);
      c.fillStyle='#181718';c.fillRect(0,h-10,w,10);
      c.fillStyle='#6f6e69';c.fillRect(0,h-18,w,8);
      c.fillStyle='#f6f0de';c.fillRect(0,kick,w,3);
      const seal=sliding?10:36, top=sliding?32:12;
      c.lineWidth=seal;c.strokeStyle='#17191e';
      c.strokeRect(rail+seal/2,top+seal/2,w-2*rail-seal,kick-top-seal);
      c.lineWidth=2;c.strokeStyle='#696969';
      c.strokeRect(rail+2,top+2,w-2*rail-4,kick-top-4);
      if(sliding){
        // A narrow black impact strip and release socket meet at the centre.
        c.fillStyle='#181c20';c.fillRect(0,0,5,h-8);c.fillRect(w-5,0,5,h-8);
        const lock=left?w-15:15;
        c.beginPath();c.arc(lock,kick*.67,4,0,Math.PI*2);c.fill();
        c.strokeStyle='#8d3732';c.lineWidth=2;c.beginPath();c.arc(lock,kick*.67,9,0,Math.PI*2);c.stroke();
        c.fillStyle='#88847e';c.fillRect(23,h-42,w-46,2);
        c.fillStyle='#fffae3';c.fillRect(23,h-40,w-46,2);
        c.save();c.translate(11,0);c.scale(.957,1);warning(c,left);c.restore();
        const key=left?36:w-64;
        c.fillStyle='#f2f1e8';c.fillRect(key,141,28,67);
        c.fillStyle='#22272b';c.fillRect(key+2,143,24,16);
        c.fillStyle='#ebb640';c.fillRect(key+2,165,24,13);
        c.fillStyle='#ba473a';c.fillRect(key+4,182,20,11);
      }else{
        // Recessed inspection hatch, two catches and the finger pull.
        c.strokeStyle='#4b4743';c.lineWidth=3;c.strokeRect(58,kick+3,w-116,103);
        c.fillStyle='#faf4e3';c.fillRect(58,kick+111,w-116,2);
        for(const x of [24,w-42]){
          c.fillStyle='#88857e';c.fillRect(x,kick+22,18,67);
          c.fillStyle='#d7d1c5';c.fillRect(x+2,kick+22,12,65);
          c.fillStyle='#f6f1db';c.fillRect(x+2,kick+22,12,3);
        }
        c.fillStyle='#222325';c.fillRect(w/2-31,kick+32,62,23);
        c.fillStyle='#655e52';c.fillRect(w/2-23,kick+43,46,7);
      }
    }),{...clear,side:sliding?T.FrontSide:T.DoubleSide});
  }
  // The same service diagram is reused at all stops. Reverse its station
  // sequence, never its lettering, on the other face of the glass.
  function stripMap(direction,service,positive){
    const {line,path}=service,ink=line.dark?'#102230':'#fff';
    const stops=path.slice();
    if(positive!==(direction>0))stops.reverse();
    const transfers=new Map();
    for(const other of Object.values(METRO.lines)){
      if(other===line||other.planned)continue;
      for(const code of new Set(other.services.flat())){
        const slug=METRO.stops[code][1];
        if(!transfers.has(slug))transfers.set(slug,[]);
        transfers.get(slug).push(other.color);
      }
    }
    return mat(tex(1280,256,(c,w,h)=>{
      c.fillStyle='#f2f1e8';c.fillRect(0,0,w,h);
      c.strokeStyle='#a7a49e';c.lineWidth=4;c.strokeRect(1,1,w-2,h-2);
      c.fillStyle=line.color;c.fillRect(18,108,w-36,9);
      for(const x of [15,w-66]){
        c.fillRect(x,93,51,39);c.fillStyle=ink;c.textAlign='center';
        c.font='bold 22px Arial';c.fillText(line.badge,x+25,121,46);c.fillStyle=line.color;
      }
      stops.forEach((code,i)=>{
        const slug=METRO.stops[code][1], [name,en]=metroPlaces[slug];
        const x=92+(w-184)*i/(stops.length-1);
        c.strokeStyle=line.color;c.lineWidth=4;c.fillStyle='#fff';
        c.beginPath();c.arc(x,112,8,0,Math.PI*2);c.fill();c.stroke();
        c.save();c.translate(x,95);c.rotate(-Math.PI*.27);
        c.fillStyle='#293341';c.textAlign='left';c.font='bold 15px Arial';c.fillText(en,0,0,115);c.restore();
        c.fillStyle='#192633';c.textAlign='center';c.font='bold 17px '+FONT;
        const step=Math.min(18,92/name.length);
        for(let j=0;j<name.length;j++)c.fillText(name[j],x,144+j*step,18);
        const dots=transfers.get(slug)||[];
        dots.forEach((t,j)=>{
          c.fillStyle=t;c.beginPath();c.arc(x+13*(j-(dots.length-1)/2),141+name.length*step,6,0,Math.PI*2);c.fill();
        });
      });
    }));
  }
  function carPanel(car,line){
    const ink=line.dark?'#102230':'#fff';
    return mat(tex(192,tall?1024:720,(c,w,h)=>{
      c.fillStyle='#1115229a';c.fillRect(0,0,w,h);
      c.fillStyle='#181819';c.fillRect(0,h-181,w,181);
      c.fillStyle='#111219';c.fillRect(0,h-147,w,3);
      c.fillStyle='#e8e3d9';c.fillRect(27,h-170,11,11);
      c.fillStyle='#4a433b';c.fillRect(30,h-167,5,5);
      c.lineWidth=11;c.strokeStyle='#191c1e';c.strokeRect(14,14,w-28,h-28);
      c.lineWidth=9;c.strokeStyle=metal(c,w);c.strokeRect(4,4,w-8,h-8);
      c.fillStyle=line.color;c.fillRect(21,20,w-42,100);
      c.fillStyle=ink;c.font='bold 32px '+FONT;c.fillText('車廂',29,65);
      c.font='bold 21px Arial';c.fillText('Car',30,91);
      c.font='bold 89px Arial';c.fillText(car,103,104);
    }),clear);
  }
  // A rounded enamel housing above each short door. Bake the highlights
  // once into the shared profile, including the bevel along the upper lip.
  function topCovers(line,covers){
    const shape=new T.Shape();
    shape.moveTo(-.33,0);shape.lineTo(.33,0);shape.lineTo(.33,.064);
    shape.quadraticCurveTo(.33,.158,.223,.158);shape.lineTo(-.28,.158);
    shape.quadraticCurveTo(-.33,.158,-.33,.12);shape.closePath();
    const shell=new T.ExtrudeGeometry(shape,{depth:.26,curveSegments:3,bevelSegments:1,bevelSize:.009,bevelThickness:.008});
    shell.translate(0,0,-.13);
    const normals=shell.attributes.normal, colour=new T.Color(line.color), vertices=[];
    for(let i=0;i<normals.count;i++){
      const y=normals.getY(i), light=.85+.42*y;
      const sheen=y>.3&&y<.95?.14:0;
      vertices.push(colour.r*light+sheen,colour.g*light+sheen,colour.b*light+sheen);
    }
    shell.setAttribute('color',new T.Float32BufferAttribute(vertices,3));
    inst(shell,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),covers);
  }
  const fixed=ROUTE.thirdRail&&glazing('fixed');
  const leaves=ROUTE.thirdRail&&[glazing('left'),glazing('right')];
  const lamp=ROUTE.thirdRail&&mat(tex(96,96,c=>{
    const g=c.createRadialGradient(48,48,6,48,48,48);
    g.addColorStop(0,'#ff6125');g.addColorStop(.35,'#ff0512cf');g.addColorStop(1,'#ff001100');
    c.fillStyle=g;c.fillRect(0,0,96,96);
    c.fillStyle='#ff0b1c';c.fillRect(32,31,32,34);
    c.fillStyle='#ffda65';
    for(let x=38;x<60;x+=8)for(let y=37;y<62;y+=8)c.fillRect(x,y,5,5);
  }),clear);
  function build(st,index,side,X,bank,service){
    const {boarding}=bank;
    const positive=bank.ahead===service.forward;
    const key=service.key+positive+service.path.at(-1);
    if(!groups.has(key))groups.set(key,{service,positive,numbers:new Map(),diagrams:[[],[]],covers:[]});
    const {numbers,diagrams,covers}=groups.get(key);
    const moves=[[],[]],lights=[];
    let previous=st.pos-1.56;
    // A front-facing panel at +90° reads left to right in the +s direction.
    // Use separate instances for the two printed faces within the same bank.
    const face=(list,s,x,y,w,h,dir)=>list.push({s,lat:X(x),h:PT+y,ry:dir*Math.PI/2,sx:w,sy:h});
    const infill=end=>{
      const len=previous-end;
      if(len<=0)return;
      const n=Math.ceil(len/2.65),w=len/n;
      for(let i=0;i<n;i++){
        const s=previous-(i+.5)*w;
        face(screens,s,1.995,H/2,w,H,side);
        box(s,X(1.995),PT+H,.135,.038,w,0xbcbcb6);
        box(s,X(1.995),PT+.064,.132,.128,w,0xa59e94);
        if(i)box(s+w/2,X(1.995),PT+H/2,.1,H,.042,0x394950);
        if(!i&&w>1.24){
          const width=Math.min(1.52,w-.22),height=Math.min(.247,width*.2);
          for(const dir of [-1,1])face(diagrams[dir>0?1:0],s,1.995+dir*side*.004,H-.052-height/2,width,height,dir);
        }
      }
    };
    for(const {d,car} of bays){
      const s=st.pos-d;
      paint.push({s,lat:X(3.37),h:PT+.024,sx:3.95,sz:1.75,ry:side*Math.PI/2});
      if(!car)continue;
      infill(s+gap+jamb+tower);previous=s-gap-jamb-tower;
      if(!numbers.has(car))numbers.set(car,[]);
      for(const dir of [-1,1]){
        const post=s+dir*(gap+jamb/2), window=s+dir*(gap+jamb+tower/2);
        box(post,X(2),PT+H*.5,.18,H,jamb,0xbfbab1);
        box(post,X(2),PT+H*.5,.187,H,jamb-.017,0xd8d3c6);
        box(window,X(2),PT+H-.01,.164,.035,tower,0x2d3033);
        box(window,X(2),PT+.184,.164,.368,tower,0x201e1f);
        box(window+dir*tower*.5,X(2),PT+H*.5,.155,H,.032,0xc8c5bb);
        const lampHeight=H+.093;
        if(!tall)covers.push({s:s+dir*(gap+.274),lat:X(2),h:PT+H,ry:dir*Math.PI/2});
        else box(window,X(2),PT+H+.062,.21,.19,tower,0x354044);
        box(post,X(2),PT+lampHeight,.285,.088,.092,0x521621);
        led(post,X(2),PT+lampHeight,.289,.069,.073,0x9e1b20);
        for(const normal of [-1,1]){
          face(numbers.get(car),window,2+normal*side*.085,H/2,tower,H,normal);
          face(moves[dir>0?1:0],s+dir*gap/2,1.896,H/2,gap,H,normal);
          if(boarding)face(lights,post,2+normal*side*.147,lampHeight,.245,.245,normal);
        }
      }
      if(tall){
        box(s,X(1.967),PT+H+.062,.21,.19,gap*2+jamb*2,0x354044);
        led(s,X(1.967),PT+H-.033,.22,.025,1.77,0xc9faff);
      }
      box(s,X(1.93),PT+.016,.38,.03,gap*2,0x646f71);
    }
    if(!ROUTE.thirdRail)return;
    infill(st.pos-ROUTE.trainLen-1.5);
    // The warning about the gap is on the left when viewed from the platform.
    const interval=[st.pos-ROUTE.trainLen-2,st.pos];
    const banks=moves.map((list,i)=>inst(panel,leaves[side>0?i:1-i],list,{interval}));
    for(const bank of banks)bank.name='platform-gate-'+st.code+(boarding?'-boarding':'-opposite');
    if(boarding){
      const {dx,dz}=fr(st.pos);
      const warningLights=inst(panel,lamp,lights,{interval});
      warningLights.visible=false;warningLights.renderOrder=1;
      stations[index]=amount=>{
        warningLights.visible=amount>0;
        for(const [i,bank] of banks.entries()){
          const slide=(i?1:-1)*gap*amount;
          bank.position.set(dx*slide,0,dz*slide);
        }
      };
    }
  }
  function finish(){
    inst(flat,waiting,paint);
    if(!ROUTE.thirdRail)return;
    inst(panel,fixed,screens);
    for(const {service,positive,numbers,diagrams,covers} of groups.values()){
      if(covers.length)topCovers(service.line,covers);
      for(const [i,list] of diagrams.entries())if(list.length)inst(panel,stripMap(i?1:-1,service,positive),list);
      for(const [car,list] of numbers)inst(panel,carPanel(car,service.line),list);
    }
    let active;
    R3x.gateMotion=()=>{
      const next=S.doors?stations[S.next]:null;
      if(active&&active!==next)active(0);
      active=next;
      if(next)next(smooth(0,.85,Math.min(S.t-S.boarded[S.next],S.dwell)));
    };
  }
  return {build,finish,bays};
}
