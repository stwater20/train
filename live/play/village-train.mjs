import * as T from 'three';
import {pi,ink,cream,steel,brass,teal,text,texture} from './village-kit.mjs?v=2027010111';

// The rounded cab is drawn as a continuous shell across both shoulders.
// Positive offset moves the lead cab beyond the south end of the platform.
const vermilion=0xe85626,charcoal=0x203341,ivory=0xffeed3,glass=0x24455c;
function cab(parent,b,z,side){
  const {box,tube,rod,label,sign}=b;
  const profiles=[
    [-.81,.96,.54],[-.58,1.32,.77],[-.35,1.42,.91],[.04,1.44,.97],
    [.45,1.44,1],[.72,1.44,.99],[.83,1.44,.986],[1.91,1.44,.87],
    [2.23,1.43,.80],[2.44,1.34,.70],[2.57,1.15,.61],[2.64,.8,.53],[2.655,0,.50]];
  const xyz=[],rgb=[],tint=new T.Color();
  const paint=[charcoal,steel,vermilion,vermilion,vermilion,ivory,ivory,ivory,vermilion,vermilion,steel,steel];
  const at=([y,r,d],i)=>[1.6+r*Math.sin(pi*i/32),y,z+side*d*Math.cos(pi*i/32)**.62];
  for(let j=0;j<profiles.length-1;j++)for(let i=-16;i<16;i++){
    const a=at(profiles[j],i),c=at(profiles[j+1],i),
      d=at(profiles[j+1],i+1),e=at(profiles[j],i+1);
    tint.set(paint[j]);
    for(const v of side>0?[a,e,d,a,d,c]:[a,c,d,a,d,e]){
      xyz.push(...v);rgb.push(tint.r,tint.g,tint.b);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.computeVertexNormals();
  parent.add(new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true})));
  const panel=(color,x,y,depth,w,h,d=.032,slope=0)=>box(color,x,y,z+depth*side,w,h,d,0,side*slope);
  const lit=(color,x,y,depth,r)=>tube(color,x,y,z+depth*side,r,.022,pi/2,0,true);
  for(const s of [-1,1]){
    const x=1.6+s*.585;
    panel(ink,x,1.453,.923,1.112,1.092,.143,s*.232);
    panel(glass,x,1.456,.999,1.024,.978,.027,s*.232);
    panel(0x548293,x,1.68,1.018,1.016,.486,.019,s*.232);
    panel(0x8ab8be,x,1.835,1.03,1.011,.154,.012,s*.232);
    panel(ink,x,2.025,.964,1.167,.074,.194,s*.232);
    rod(charcoal,x-.28,1.012,z+side*(1.072+s*.065),x+.21,1.39,z+side*(1.072-s*.051),.021);
    rod(charcoal,x-.074,1.2,z+side*(1.072+s*.018),x+.396,1.579,z+side*(1.072-s*.095),.014);
    const lx=1.6+s*.917;
    tube(ink,lx,.352,z+side*.845,.214,.19,pi/2);
    tube(brass,lx,.352,z+side*.946,.169,.021,pi/2);
    lit(side>0?0xfff6cb:0xff3a28,lx,.352,.962,.134);
    lit(0xffe3a4,lx,.352,.981,.072);
    tube(ink,1.6+.335*s,2.295,z+side*.77,.117,.163,pi/2);
    lit(0xfff6ca,1.6+.335*s,2.295,.86,.085);
    panel(ink,1.6+s*.711,-.39,.885,.554,.11,.15);
  }
  panel(ink,1.6,.32,1.011,.815,.453);
  sign(label('logo',(c,w,h)=>{
    c.fillStyle='#193446';c.fillRect(0,0,w,h);
    text(c,'縱谷號',w/2,h*.40,h*.56,'#fffcdf',w*.82);
    text(c,'V A L L E Y',w/2,h*.8,h*.22,'#ffbe65');
  },248,120),1.6,.32,z+side*1.037,.8,.435,side<0?pi:0);
  panel(charcoal,1.6,-.33,.974,.56,.27,.19);
  panel(steel,1.6,-.337,1.09,.34,.17,.17);
  panel(ink,1.6,-.34,1.19,.218,.079,.03);
}

export function localTrain(parent,batch,destination){
  const group=new T.Group(),b=batch(group);
  group.name='valley-local';parent.add(group);
  const {box,sign,label,lamp,rod,shadow}=b;
  const windows=new T.Group(),light=batch(windows);group.add(windows);
  const shutters=[-1,1].map(side=>{
    const leaf=new T.Group();group.add(leaf);
    return {leaf,side,parts:batch(leaf)};
  });
  const board=label('service',(c,w,h)=>{
    c.fillStyle='#14262f';c.fillRect(0,0,w,h);
    text(c,'區間  '+destination,w/2,h*.54,76,'#ffb548',w*.93);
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
    box(steel,1.6,2.518,mid,2.277,.254,len);
    for(const s of [-1,1]){
      box(0x96a3a3,1.6+s*1.196,2.515,mid,.429,.136,len,0,0,-s*.4);
      box(vermilion,1.6+s*1.423,2.31,mid,.054,.25,len);
      box(charcoal,1.6+s*1.434,2.16,mid,.048,.056,len);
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
          box(glass,x+s*.069,1.407,z,.018,.817,w-.103);
          box(0x608496,x+s*.083,1.565,z,.011,.385,w-.111);
          box(0x9cb9b7,x+s*.089,1.699,z,.007,.121,w-.114);
          box(ink,x+s*.096,1.54,z,.006,.024,w-.092);
          light.lamp(i%3?0xffd58c:0xf6b35e,x+s*.093,1.416,z,.006,.747,w-.113);
          light.lamp(0xffecb8,x+s*.102,1.722,z,.008,.134,w-.113);
          for(const offset of [-.216,.216])
            light.box(0x234150,x+s*.105,1.141,z+offset,.007,.203,.352);
          if(s>0){
            box(glass,x-.041,1.406,z,.021,.915,w);
            box(0x85b3c4,x-.056,1.493,z,.012,.625,w-.095);
            box(0xffdaa1,x-.053,.831,z,.132,.061,w);
          }
        }
      }
      const z=door+s*.76;
      box(ink,.174,1.043,z,.158,2.157,.091);
      box(brass,.087,1.068,z,.03,1.993,.033);
      rod(steel,.41,.32,z,.41,1.767,z,.026);
      for(const y of [.32,1.767])rod(steel,.41,y,z,.221,y,z,.026);
      box(0x355463,1.624,1.07,door+s*1.372,2.704,2.14,.048);
      box(cream,1.593,1.073,door+s*1.337,2.612,2.09,.036);
      box(teal,2.579,.574,door+s*.827,.446,.264,.872);
      box(0x285765,2.648,.286,door+s*.827,.278,.45,.74);
      box(0x28767d,2.795,.859,door+s*.827,.102,.697,.872);
      box(cream,2.732,1.105,door+s*.827,.102,.137,.757);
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
      parts.box(glass,.234,1.349,z,.013,.819,.392);
      parts.box(vermilion,.25,.347,z,.023,.714,.687);
    }
    lamp(0xfff2cd,1.616,2.16,door,.24,.062,2.584);
    box(ink,.152,2.114,door,.126,.15,1.559);
    sign(welcome,.081,2.147,door,.731,.178,-pi/2);
    box(brass,.113,-.013,door,.233,.059,1.439);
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
    cab(group,b,s>0?24:-34,s);
    const z=-5+s*3;
    for(const x of [1.22,1.98]){
      rod(steel,x,2.702,z,x,3.39,z-s*1.295,.048);
      rod(ink,x,3.39,z-s*1.295,x,4.09,z,.034);
    }
    rod(ink,.67,4.09,z,2.53,4.09,z,.033);
  }
  shadow(1.6,-1.075,-5,2.84,60);
  b.finish();light.finish();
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
    windows.visible=light==='night'||light==='sunset'||weather==='rain';
    beams.material.opacity=light==='night'?.93:windows.visible?.61:.235;
    const desired=trainVisible&&trainOffset===0?1:0;
    open=last&&now-last<500?open+T.MathUtils.clamp(desired-open,-.004*(now-last),.0022*(now-last)):desired;
    for(const {leaf,side} of shutters)leaf.position.z=side*open*.756;
    last=now;
  };
}
