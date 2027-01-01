import * as T from 'three';
import {pi,ink,cream,steel,brass,teal,text,texture} from './village-kit.mjs?v=2027010112';

// The rounded cab is drawn as a continuous shell across both shoulders.
// Positive offset moves the lead cab beyond the south end of the platform.
const vermilion=0xdb491f,charcoal=0x17262f,ivory=0xf1e9d3,glass=0x24455c,seal=0x14212a,zinc=0xa7b3b4;
function cab(parent,b,z,side,material){
  const {box,tube,rod,label,sign}=b;
  // The profile has a rolled steel skirt below the buffer and a raised
  // shoulder seam. Space colour changes independently of the normals.
  const profiles=[
    [-.81,.96,.54],[-.685,1.24,.675],[-.58,1.32,.77],[-.35,1.42,.91],
    [-.213,1.432,.945],[-.178,1.439,.95],[.04,1.44,.97],
    [.45,1.44,1],[.695,1.44,.995],[.741,1.44,.991],[.784,1.44,.989],
    [.824,1.44,.987],[.845,1.44,.986],[1.91,1.44,.87],
    [2.127,1.436,.82],[2.193,1.433,.81],[2.23,1.43,.80],
    [2.34,1.408,.76],[2.44,1.34,.70],[2.518,1.241,.653],[2.57,1.15,.61],
    [2.62,.96,.56],[2.64,.8,.53],[2.655,0,.50]];
  const xyz=[],rgb=[],normal=[],tint=new T.Color();
  const paint=[charcoal,0x526468,0x37505a,0x802717,zinc,0xb83214,
    vermilion,vermilion,ivory,0xee9329,ivory,0xb88155,ivory,ivory,
    charcoal,zinc,vermilion,vermilion,vermilion,vermilion,zinc,steel,steel];
  const at=(j,i)=>{
    const [y,r,d]=profiles[j],a=pi*i/48;
    return new T.Vector3(1.6+r*Math.sin(a),y,z+side*d*Math.pow(Math.max(0,Math.cos(a)),.62));
  };
  const rows=profiles.map((_,j)=>Array.from({length:49},(_,k)=>{
    const i=k-24,p=at(j,i);
    const dx=at(Math.min(j,profiles.length-2),Math.min(24,i+.5))
      .sub(at(Math.min(j,profiles.length-2),Math.max(-24,i-.5)));
    const dy=at(Math.min(profiles.length-1,j+1),i).sub(at(Math.max(0,j-1),i));
    const n=dx.cross(dy).multiplyScalar(side).normalize();
    return [p,n];
  }));
  for(let j=0;j<profiles.length-1;j++)for(let i=0;i<48;i++){
    const a=rows[j][i],c=rows[j+1][i],d=rows[j+1][i+1],e=rows[j][i+1];
    tint.set(paint[j]);
    for(const [v,n] of side>0?[a,e,d,a,d,c]:[a,c,d,a,d,e]){
      xyz.push(v.x,v.y,v.z);rgb.push(tint.r,tint.g,tint.b);normal.push(n.x,n.y,n.z);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
  parent.add(new T.Mesh(geo,material));
  const panel=(color,x,y,depth,w,h,d=.032,slope=0)=>box(color,x,y,z+depth*side,w,h,d,0,side*slope);
  const lit=(color,x,y,depth,r)=>tube(color,x,y,z+depth*side,r,.022,pi/2,0,true);
  for(const s of [-1,1]){
    const x=1.6+s*.585;
    panel(seal,x,1.453,.923,1.112,1.092,.143,s*.232);
    const trim=(color,y,w,h,depth)=>panel(color,x,y,depth,w,h,.029,s*.232);
    trim(zinc,.92,1.09,.018,1.001);trim(zinc,2.036,1.177,.019,.991);
    for(const k of [-1,1]){
      const u=x+.53*k,offset=1-s*.126*k;
      panel(steel,u,1.457,offset,.016,1.027,.021,s*.232);
      panel(seal,u,1.457,offset+.012,.009,.98,.011,s*.232);
    }
    b.glazing(x,1.456,z+side*.999,1.024,.978,.027,0,side*s*.232);
    panel(charcoal,x,2.025,.964,1.167,.061,.194,s*.232);
    panel(zinc,x,2.063,.981,1.167,.019,.213,s*.232);
    tube(zinc,x-.28,1.004,z+side*(1.052+s*.065),.046,.052,pi/2);
    tube(seal,x-.28,1.004,z+side*(1.082+s*.065),.032,.025,pi/2);
    rod(charcoal,x-.28,1.012,z+side*(1.072+s*.065),x+.21,1.39,z+side*(1.072-s*.051),.021);
    rod(charcoal,x-.074,1.2,z+side*(1.072+s*.018),x+.396,1.579,z+side*(1.072-s*.095),.014);
    const lx=1.6+s*.917;
    // Pressed metal headlamp bezels and two low shunting lights.
    tube(seal,lx,.352,z+side*.825,.214,.199,pi/2);
    tube(zinc,lx,.352,z+side*.932,.197,.027,pi/2);
    tube(charcoal,lx,.352,z+side*.951,.169,.021,pi/2);
    tube(brass,lx,.352,z+side*.963,.149,.019,pi/2);
    lit(side>0?0xffefba:0xff3a28,lx,.352,.975,.125);
    lit(0xfffaea,lx,.352,.989,.083);
    tube(zinc,lx,.044,z+side*.839,.092,.122,pi/2);
    tube(seal,lx,.044,z+side*.909,.078,.022,pi/2);
    lit(side<0?0xff3422:0x9e2a19,lx,.044,.925,.058);
    tube(seal,1.6+.335*s,2.295,z+side*.77,.132,.163,pi/2);
    tube(zinc,1.6+.335*s,2.295,z+side*.854,.117,.026,pi/2);
    tube(seal,1.6+.335*s,2.295,z+side*.871,.098,.016,pi/2);
    lit(0xfff6ca,1.6+.335*s,2.295,.886,.079);
    const dx=1.6+s*.641;
    for(let k=0;k<6;k++){
      panel(charcoal,dx,.178+.048*k,.955,.17,.029,.024,s*.198);
      panel(0xe3613c,dx,.194+.048*k,.965,.17,.009,.023,s*.198);
    }
    // Pneumatic hoses bend from the pipe unions to the coupler.
    const hose=[[.493,-.112,1.012],[.543,-.175,1.135],[.547,-.429,1.133],
      [.486,-.521,1.12],[.387,-.539,1.116],[.316,-.454,1.131]];
    for(let k=1;k<hose.length;k++){
      const [a,d,f]=hose[k-1],[e,g,h]=hose[k];
      rod(k===1?steel:seal,1.6+s*a,d,z+side*f,1.6+s*e,g,z+side*h,k===1?.047:.023);
    }
    tube(zinc,1.6+s*.492,-.101,z+side*.978,.079,.142,pi/2);
    tube(s<0?0xb52a1f:0xf2ba42,1.6+s*.493,-.103,z+side*1.041,.06,.065,pi/2);
    panel(charcoal,1.6+s*.924,-.38,.814,.546,.16,.158,.251*s);
    for(const k of [-1,0,1])panel(zinc,1.6+s*(.924+.143*k),-.343,.891-.035*k,.021,.021,.019);
    // Restrict wing mirrors to the train clearance envelope.
    const post=1.6+s*1.495;
    rod(steel,1.6+s*1.21,1.954,z+side*.61,post,1.954,z+side*.711,.02);
    rod(steel,post,1.954,z+side*.711,post,1.755,z+side*.711,.021);
    panel(charcoal,post,1.683,.719,.142,.29,.081,s*.633);
    panel(steel,post,1.683,.763,.099,.25,.019,s*.633);
  }
  for(const y of [2.273,2.317,2.36])panel(seal,1.6,y,.799,.281,.021,.074);
  panel(zinc,1.6,.32,1.005,.85,.482,.044);
  panel(seal,1.6,.32,1.023,.817,.448,.026);
  sign(label('logo',(c,w,h)=>{
    const enamel=c.createLinearGradient(0,0,0,h);
    enamel.addColorStop(0,'#375562');enamel.addColorStop(1,'#0b242d');
    c.fillStyle=enamel;c.fillRect(0,0,w,h);
    c.strokeStyle='#efce86';c.lineWidth=2;c.strokeRect(6,6,w-12,h-12);
    text(c,'縱谷號',w/2,h*.40,h*.56,'#fffcdf',w*.82);
    text(c,'V A L L E Y',w/2,h*.8,h*.22,'#ffbe65');
  },248,120),1.6,.32,z+side*1.037,.8,.435,side<0?pi:0);
  panel(charcoal,1.6,-.33,.974,.56,.27,.19);
  panel(steel,1.6,-.337,1.09,.34,.17,.17);
  panel(0x836553,1.6,-.267,1.134,.367,.07,.144);
  panel(0x324449,1.6,-.42,1.134,.354,.054,.136);
  for(const s of [-1,1])panel(zinc,1.6+s*.211,-.321,1.095,.034,.132,.103);
  panel(ink,1.6,-.34,1.19,.218,.079,.03);
}

export function localTrain(parent,batch,destination,art){
  const group=new T.Group(),b=batch(group,art.coach);
  group.name='valley-local';parent.add(group);
  const {box,sign,label,lamp,rod,shadow,glazing}=b;
  const shutters=[-1,1].map(side=>{
    const leaf=new T.Group();group.add(leaf);
    return {leaf,side,parts:batch(leaf,art.coach)};
  });
  const safety=label('mind',(c,w,h)=>{
    c.fillStyle='#f9cb50';c.fillRect(0,0,w,h);
    c.fillStyle='#263736';
    for(let i=0;i<16;i++){
      const x=31*i;
      c.beginPath();c.moveTo(x+15,0);c.lineTo(x+29,0);c.lineTo(x+16,21);c.lineTo(x+2,21);c.fill();
    }
    text(c,'小心月台間隙',w*.5,52,46,'#28393a',w*.93);
    text(c,'M I N D   T H E   G A P',w*.5,96,26,'#28393a',w*.93);
  },248,120);
  const emblem=label('wing',(c,w,h)=>{
    c.strokeStyle='#fff1d0';c.lineWidth=7;
    c.beginPath();c.arc(w*.5,h*.5,49,0,2*pi);c.stroke();
    c.fillStyle='#fff1d0';c.beginPath();c.moveTo(74,71);c.lineTo(105,34);c.lineTo(136,64);
    c.lineTo(149,48);c.lineTo(172,72);c.fill();
    for(let i=0;i<3;i++)c.fillRect(30+i*12,37+i*14,48-i*7,5);
    for(let i=0;i<3;i++)c.fillRect(w-78-i*5,37+i*14,48-i*7,5);
    text(c,'縱  谷',124,86,22,'#fff1d0');
  },248,120);
  const board=label('service',(c,w,h)=>{
    c.fillStyle='#14262f';c.fillRect(0,0,w,h);
    text(c,'區間  '+destination,w/2,h*.54,76,'#ffb548',w*.93);
    c.fillStyle='#14262f77';
    for(let j=0;j<h;j+=4)c.fillRect(0,j,w,1);
    for(let i=0;i<w;i+=4)c.fillRect(i,0,1,h);
  });
  const welcome=label('welcome',(c,w,h)=>{
    c.fillStyle='#193e48';c.fillRect(0,0,w,h);text(c,'往 '+destination,w/2,h*.53,87,'#ffe7a4');
  });
  for(const [car,center] of [-25,-5,15].entries()){
    const low=center-(car===0?9:9.86),high=center+(car===2?9:9.86),mid=(high+low)/2,len=high-low;
    const door=center+6;
    box(ink,1.6,-.595,mid,2.21,.71,len-.2);
    box(charcoal,1.6,-.237,mid,2.84,.247,len);
    box(0x796b5d,1.6,-.06,mid,2.83,.122,len);
    box(cream,1.6,2.306,mid,2.84,.272,len);
    box(0x425156,1.6,.003,door,2.791,.022,2.669);
    for(const x of [.265,.305,.345,.385,.425,.465,.505]){
      box(x<.32?brass:zinc,x,.02,door,.034,.029,1.495);
    }
    box(charcoal,1.606,.025,door,1.721,.012,1.357);
    for(let i=0;i<19;i++)box(steel,.81+.086*i,.035,door,.051,.01,1.327);
    box(steel,1.6,2.518,mid,2.277,.254,len);
    for(const s of [-1,1]){
      box(0x96a3a3,1.6+s*1.196,2.515,mid,.429,.136,len,0,0,-s*.4);
      box(vermilion,1.6+s*1.423,2.31,mid,.054,.25,len);
      box(charcoal,1.6+s*1.434,2.16,mid,.048,.056,len);
      box(0x819293,1.6+s*1.457,2.197,mid,.041,.018,len);
      box(0xce6035,1.6+s*1.454,2.403,mid,.044,.019,len);
      if(s>0)box(0xc3bdab,2.987,.365,mid,.08,.708,len);
      for(const [a,b] of s>0?[[low,high]]:[[low,door-.734],[door+.734,high]]){
        const x=1.6+s*1.405;
        box(ivory,x,1.062,(a+b)/2,.067,2.17,b-a);
        box(vermilion,x+s*.039,.337,(a+b)/2,.026,.736,b-a);
        box(0xa0371d,x+s*.049,.036,(a+b)/2,.019,.105,b-a);
        box(0xf9a040,x+s*.039,.767,(a+b)/2,.021,.029,b-a);
        const count=Math.max(1,Math.round((b-a)/1.58));
        for(let i=0;i<count;i++){
          const z=a+(b-a)*(i+.5)/count,w=(b-a)/count-.26;
          box(ink,x+s*.043,1.407,z,.044,.922,w);
          glazing(x+s*.069,1.407,z,.018,.817,w-.103);
          box(ink,x+s*.096,1.54,z,.006,.024,w-.092);
          box(zinc,x+s*.054,.948,z,.037,.023,w-.012);
          if(i%2===0&&i<count-1){
            const seam=z+.13+w*.5;
            box(0xbbaa99,x+s*.036,1.446,seam,.011,1.352,.012);
            box(0xb63c1b,x+s*.057,.349,seam,.012,.669,.013);
          }
          if(s>0){
            box(glass,x-.041,1.406,z,.021,.915,w);
            if(Math.abs(z-door)<1.9)glazing(x-.056,1.493,z,.012,.625,w-.095);
            box(0xffdaa1,x-.053,.831,z,.132,.061,w);
          }
        }
      }
      const z=door+s*.76;
      box(ink,.174,1.043,z,.158,2.157,.091);
      box(zinc,.116,1.022,z+s*.071,.027,2.061,.055);
      box(0x9e311a,.103,.379,z+s*.064,.017,.711,.05);
      box(0x404e52,1.453,2.118,z+s*.489,2.052,.139,.214);
      lamp(0xfff2c5,1.528,2.039,z+s*.489,1.841,.014,.103);
      box(0xd7c9a9,1.557,.169,z+s*.553,2.508,.077,.053);
      box(brass,.087,1.068,z,.03,1.993,.033);
      rod(steel,.41,.32,z,.41,1.767,z,.026);
      for(const y of [.32,1.767])rod(steel,.41,y,z,.221,y,z,.026);
      box(0x355463,1.624,1.07,door+s*1.372,2.704,2.14,.048);
      box(cream,1.593,1.073,door+s*1.337,2.612,2.09,.036);
      box(teal,2.579,.574,door+s*.827,.446,.264,.872);
      box(0x285765,2.648,.286,door+s*.827,.278,.45,.74);
      box(0x28767d,2.795,.859,door+s*.827,.102,.697,.872);
      box(cream,2.732,1.105,door+s*.827,.102,.137,.757);
      box(0x355a5a,2.441,.712,door+s*.803,.086,.058,.87);
      for(let j=0;j<5;j++){
        box(0x34646d,2.361,.589,door+s*(.501+.153*j),.032,.198,.011);
        box(0x39737a,2.747,.913,door+s*(.501+.153*j),.061,.246,.012);
      }
      for(const h of [.827,1.194,1.792])box(0x9a8c69,2.799,h,door+s*.807,.089,.018,.903);
      box(0x20333f,.078,.927,z+s*.123,.055,.239,.171);
      box(zinc,.047,.927,z+s*.123,.018,.198,.141);
      b.tube(ink,.026,.951,z+s*.123,.053,.035,0,pi/2);
      b.tube(0x6fe7af,.006,.951,z+s*.123,.037,.015,0,pi/2,true);
      rod(steel,2.275,.39,door+s*.362,2.275,2.14,door+s*.362,.026);
      rod(steel,2.269,1.846,door+s*.362,1.108,1.846,door+s*.362,.022);
      for(let j=0;j<3;j++){
        const hx=1.37+j*.276,hz=door+s*.362;
        box(ink,hx,1.773,hz,.019,.13,.034);
        box(brass,hx,1.666,hz,.021,.021,.136);
        for(const t of [-1,1])rod(brass,hx,1.747,hz,hx,1.668,hz+t*.067,.012);
      }
      lamp(0xffefbe,.173,2.039,door+s*.467,.2,.077,.367);
    }
    for(const {side,parts} of shutters){
      const z=door+side*.36;
      parts.box(steel,.294,1.015,z,.055,2.034,.718);
      parts.box(cream,.258,1.035,z,.018,1.962,.672);
      parts.box(ink,.245,1.349,z,.018,.887,.449);
      parts.glazing(.234,1.349,z,.013,.819,.392);
      parts.box(vermilion,.25,.347,z,.023,.714,.687);
    }
    lamp(0xfff2cd,1.616,2.16,door,.24,.062,2.584);
    box(ink,.152,2.114,door,.126,.15,1.559);
    sign(welcome,.081,2.147,door,.731,.178,-pi/2);
    box(brass,.113,-.013,door,.233,.059,1.439);
    sign(safety,.08,.589,door-.985,.278,.139,-pi/2);
    sign(safety,.08,.589,door+.985,.278,.139,-pi/2);
    sign(emblem,.093,.394,low+2.768,.617,.299,-pi/2);
    box(0xb93a1e,.141,.374,low+1.06,.02,.293,1.113);
    for(let j=0;j<8;j++)box(0x6c2f1c,.121,.251+.036*j,low+1.06,.024,.013,.943);
    for(let j=0;j<8;j++)box(0xed6937,.115,.257+.036*j,low+1.06,.021,.008,.921);
    box(ink,.129,2.025,door-1.65,.045,.261,1.345);
    sign(board,.103,2.025,door-1.65,1.118,.224,-pi/2);
    sign(label('car'+car,(c,w,h)=>{
      c.fillStyle='#184654';c.fillRect(0,0,w,h);text(c,(car+1)+' 車',w/2,h*.55,83);
    },248,120),.087,1.939,door+.97,.368,.182,-pi/2);
    for(const z of [center-6.48,center+6.48]){
      box(steel,1.6,2.717,z,1.18,.187,2.928);
      for(let k=-5;k<=5;k++)box(ink,1.6,2.82,z+k*.235,.94,.038,.085);
      for(const x of [1.07,2.13])for(const direction of [-1,1])
        b.tube(charcoal,x,-.763,z+direction*.937,.344,.118,0,pi/2);
    }
    if(car!==2)box(charcoal,1.6,.964,center+10,2.4,2.667,.3);
  }
  for(const s of [-1,1]){
    cab(group,b,s>0?24:-34,s,art.cab);
    const z=-5+s*3;
    for(const x of [1.22,1.98]){
      rod(steel,x,2.702,z,x,3.39,z-s*1.295,.048);
      rod(ink,x,3.39,z-s*1.295,x,4.09,z,.034);
    }
    rod(ink,.67,4.09,z,2.53,4.09,z,.033);
  }
  shadow(1.6,-1.075,-5,2.84,60);
  b.finish();
  const halo=texture(96,96,c=>{
    const g=c.createRadialGradient(48,48,0,48,48,48);
    g.addColorStop(0,'#fff7d6');g.addColorStop(.23,'#ffbf5dbb');g.addColorStop(1,'#ffaa3100');
    c.fillStyle=g;c.fillRect(0,0,96,96);
  });
  const beams=new T.InstancedMesh(new T.PlaneGeometry(1,1),
    new T.MeshBasicMaterial({map:halo,transparent:true,blending:T.AdditiveBlending,depthWrite:false}),4);
  const lens=new T.Object3D();let id=0;
  for(const s of [-1,1])for(const h of [false,true]){
    lens.position.set(1.6+s*(h?.335:.917),h?2.3:.352,h?24.914:25.135);
    lens.scale.setScalar(h?.71:1.34);lens.updateMatrix();beams.setMatrixAt(id++,lens.matrix);
  }
  group.add(beams);
  shutters.forEach(s=>s.parts.finish());
  let last=0,open=1;
  return ({now,trainVisible=true,trainOffset=0,light,weather})=>{
    group.visible=trainVisible;group.position.z=trainOffset;
    beams.material.opacity=light==='night'?.93:light==='sunset'||weather==='rain'?.61:.29;
    const desired=trainVisible&&trainOffset===0?1:0;
    open=last&&now-last<500?open+T.MathUtils.clamp(desired-open,-.004*(now-last),.0022*(now-last)):desired;
    for(const {leaf,side} of shutters)leaf.position.z=side*open*.756;
    last=now;
  };
}
