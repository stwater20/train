// N gauge driver's desk. The projection is shared with the windscreen so a
// lever stays under the finger as the player looks around the cab.
import * as T from 'three';
import {assembly,windshield} from './cockpit.mjs?v=2027010501';
import {collectionBoxes} from './model-boxes.mjs?v=2027010404';

const pi=Math.PI, tau=2*pi, ink=0x0b191c, nickel=0x93a4a0, brass=0xbf9052;
const types={
  electric:['E 01',0xb3c8bb],diesel:['D 02',0xffac79],steam:['S 03',0xc79e7d]
};
const front=0.018;
function decal(parent,w,h,x,y,z,width,height){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const c=canvas.getContext('2d');
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.generateMipmaps=false;map.minFilter=T.LinearFilter;
  const mesh=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map,fog:false,toneMapped:false}));
  mesh.position.set(x,y,z);parent.add(mesh);
  function text(str,x,y,size,color,width,weight=750){
    c.font=weight+' '+size+'px "PingFang TC","Microsoft JhengHei",system-ui,sans-serif';
    c.fillStyle=color;c.textBaseline='middle';c.textAlign='center';c.fillText(str,x,y,width);
  }
  function rect(x,y,w,h,r,color){
    c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  }
  function circle(x,y,r,color){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  function wash(y,h,colors){
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
  }
  return {map,mesh,c,text,rect,circle,wash};
}
function gauge(root){
  const {map,c,text,circle,rect,wash}=decal(root,464,464,0,0,front+.004,.35,.35);
  const from=.765*pi,arc=1.47*pi;
  // Stamp the heavy rim, face and scale once per illumination change.
  const face=document.createElement('canvas');
  face.width=face.height=464;
  let lastDim,previous;
  function scale(dim){
    c.fillStyle='#192c2d';c.fillRect(0,0,464,464);
    for(const [r,color] of [[231,'#041315'],[224,wash(6,452,['#fff6d3','#79786e','#d2b987','#373e39'])],
       [211,'#111f20'],[202,wash(30,405,['#02090c','#425055','#131d1c'])],
       [194,wash(34,386,dim?['#2c423e','#183933','#132824']:['#d9cca2','#fff5cd','#f7daa3'])]])circle(232,232,r,color);
    const fg=dim?'#ffe4a1':'#192f31';
    for(let i=0;i<=50;i++){
      const a=from+arc*i/50,major=i%5===0;
      const color=i>43?'#dd5128':fg;
      c.strokeStyle=color;c.lineWidth=major?6:2.4;
      const d=major?151:168;
      c.beginPath();c.moveTo(232+183*Math.cos(a),232+183*Math.sin(a));
      c.lineTo(232+d*Math.cos(a),232+d*Math.sin(a));c.stroke();
      if(major)text(i*2,232+126*Math.cos(a),232+126*Math.sin(a),30,color,54);
    }
    text('km/h',232,178,24,fg,90);
    rect(145,286,174,90,14,'#866e50');rect(148,289,168,84,13,'#122325');
    face.getContext('2d').drawImage(c.canvas,0,0);
  }
  return (speed,target,dim)=>{
    const id=speed+' '+target+' '+dim;
    if(id===previous)return;
    previous=id;
    if(dim!==lastDim){scale(dim);lastDim=dim;}
    c.drawImage(face,0,0);
    c.save();c.translate(232,232);
    c.rotate(from+arc*target/100);
    c.fillStyle='#00a37c';c.beginPath();c.moveTo(152,0);c.lineTo(194,-17);c.lineTo(194,17);c.fill();
    c.rotate(arc*(speed-target)/100);
    c.shadowColor='#3a221675';c.shadowBlur=6;c.shadowOffsetY=5;
    c.beginPath();c.moveTo(-46,-9);c.lineTo(166,-3);c.lineTo(166,3);c.lineTo(-46,9);c.closePath();
    c.fillStyle=dim?'#ff8e5e':'#bc311f';c.fill();c.restore();
    circle(232,232,25,'#172825');circle(232,232,15,'#b09a6d');circle(232,232,9,'#e7ce98');
    text(speed,232,327,71,'#ffdf90',146,800);
    map.needsUpdate=true;
  };
}

function indicators(root,side){
  const {c,text,rect,circle,wash,map}=decal(root,316,344,side*.313,0,front,.239,.26);
  let previous;
  return ({id,length,caption,level,target,reverse,stop,dim})=>{
    const label=side<0?id:caption;
    const lower=side<0?length+' 輛':(reverse?'逆':'正')+'  '+(target?'P'+level:'B');
    const key=[label,lower,dim,stop].join();
    if(previous===key)return;
    previous=key;
    const mint=dim?'#63c5a4':'#adffcf',gold=dim?'#ffbd60':'#ffe3a4';
    rect(0,0,316,344,0,'#101e20');rect(3,3,310,338,17,wash(0,344,['#8a9993','#4a6161','#273b3c']));
    rect(10,10,296,324,13,'#071315');rect(16,16,284,312,10,wash(16,312,['#0f2829','#102022','#132d2e']));
    if(side<0){
      rect(31,35,254,98,8,wash(35,98,dim?['#906e43','#cca667']:['#fff1b8','#cba970']));
      text(label,158,80,69,'#172325',228);
      for(let i=0;i<12;i++){
        rect(32+(i%6)*43,158+Math.floor(i/6)*36,36,26,4,i<length?(i?mint:gold):'#2f4846');
      }
      text(lower,158,270,64,mint,231);
    }else{
      rect(27,32,262,89,7,stop?'#792f22':'#1b4944');
      text(label,158,74,49,stop?'#fff0b3':mint,251);
      circle(56,169,15,stop?'#ff835b':mint);
      text(lower,181,164,50,gold,206);
      rect(30,208,256,3,1,'#44615d');
      text('設定 '+target,158,266,55,gold,240);
    }
    map.needsUpdate=true;
  };
}
function lever(parent,side){
  const unit=new T.Group(),pivot=new T.Group();
  unit.position.x=side*.554;
  parent.add(unit);unit.add(pivot);
  const action=side<0?'brake':'power',color=side<0?0xb03d28:0x146b59;
  assembly(unit,({box,cylinder})=>{
    box(ink,0,-.008,0,.219,.336,.042);
    box(nickel,0,-.01,.024,.187,.309,.015);
    box(0x324341,0,-.01,.035,.168,.293,.015);
    box(ink,0,.002,.05,.062,.236,.02);
    for(let i=0;i<=6;i++){
      for(const s of [-1,1])box(i===0||i===6?brass:nickel,s*.059,.104-.034*i,.046,.03,.008,.005);
    }
    for(const s of [-1,1])cylinder(nickel,s*.065,-.136,.05,.009,.01,'z',10);
  }).userData.action=action;
  pivot.position.set(0,-.015,.053);
  assembly(pivot,({box,cylinder})=>{
    box(ink,0,0,.022,.052,.05,.045);
    cylinder(nickel,0,0,.065,.019,.072,'z');
    cylinder(ink,0,0,.119,.055,.227,'x',24);
    cylinder(color,0,0,.119,.0555,.159,'x',24);
    for(const s of [-1,1]){
      cylinder(brass,s*.084,0,.119,.057,.011,'x',24);
      for(let i=0;i<3;i++)cylinder(0x354140,s*(.096+i*.008),0,.119,.054,.003,'x',24);
    }
  }).userData.action=action;
  const tag=decal(pivot,216,109,0,0,.185,.15,.074);
  tag.rect(0,0,216,109,0,side<0?'#9d3422':'#135545');
  tag.text(side<0?'煞車':'加速',108,53,77,'#fff7d0',203);
  tag.mesh.userData.action=action;
  return {pivot,tag:tag.mesh};
}

function buttons(panel){
  return [['horn','鳴笛'],['wiper','雨刷'],['light','前燈'],['dim','夜錶']].map(([action,label],i)=>{
    const key=new T.Group();
    panel.add(key);
    key.position.set((i-1.5)*.293,-.26,0);
    assembly(key,({box})=>{
      box(ink,0,0,0,.286,.124,.035);
      box(0x84908b,0,0,.019,.274,.109,.014);
      box(ink,0,0,.028,.267,.102,.01);
    }).userData.action=action;
    const {map,mesh,rect,circle,wash,text}=decal(key,300,113,0,0,.038,.256,.096);
    mesh.userData.action=action;
    let last;
    return state=>{
      const on=state[action];
      if(last===on)return;
      last=on;
      rect(0,0,300,113,0,wash(0,113,on?['#38584d','#19584a']:['#354748','#1e3234']));
      circle(35,57,16,'#0e1d1c');circle(35,57,12,on?'#9afcc7':'#9eaa9d');
      text(label,173,54,65,on?'#ceffdc':'#f6eacb',196);
      key.position.z=on?.002:.015;
      map.needsUpdate=true;
    };
  });
}
export function createCab(){
  const group=new T.Group();
  const {frame,arm,lamp}=windshield(group);
  const desk=new T.Group();
  desk.rotation.x=-.405;
  group.add(desk);
  const casing=assembly(desk,({box,cylinder,bar})=>{
    box(ink,0,-.48,-.132,7,.7,.22);
    box(0x284844,0,-.335,-.155,7,.35,.35);
    box(nickel,0,-.185,-.258,7,.025,.014);
    box(ink,0,-.38,.02,7,.042,.07);
    box(0x485b55,0,-.407,.017,7,.011,.028);
    box(ink,0,-.134,-.09,1.54,.516,.152);
    box(0x22413f,0,-.075,-.056,1.452,.545,.095);
    box(0x17312f,0,.024,-.038,1.4,.354,.093);
    box(ink,0,.192,-.041,1.49,.032,.148);
    box(brass,0,.181,.022,1.465,.01,.03);
    for(const s of [-1,1]){
      box(0x1c322f,s*.955,-.082,-.088,.45,.221,.147);
      box(0x425c57,s*.955,.034,-.091,.45,.012,.158);
      for(let i=0;i<7;i++)box(ink,s*.955,-.124+.018*i,-.013,.26,.009,.007);
      for(const i of [-1,1])cylinder(brass,s*1.132,-.052+i*.062,-.01,.012,.01,'z');
      for(const i of [-1,1])cylinder(brass,s*.428,i*.151,.017,.008,.013,'z');
      bar(ink,s*.701,.17,s*.762,-.164,-.038,.033,.074);
      box(nickel,s*1.52,-.178,-.129,1.53,.009,.245);
      box(ink,s*1.52,-.195,-.011,1.53,.023,.037);
      box(brass,s*1.52,-.202,.014,1.53,.004,.008);
      for(let i=0;i<4;i++){
        const u=s*(.82+i*.109);
        cylinder(ink,u,-.28,.018,.041,.029,'z');
        cylinder(nickel,u,-.28,.042,.031,.018,'z');
        cylinder(i===3?0xb84823:0x233337,u,-.28,.061,.024,.024,'z');
        box(i===3?brass:nickel,u,-.27,.076,.005,.019,.003,.05);
      }
      for(let i=0;i<5;i++){
        const x=s*(1.29+i*.037);
        box(ink,x,-.27,.021,.021,.107,.016);
      }
    }
  });
  const display=gauge(desk),left=indicators(desk,-1),right=indicators(desk,1);
  const brake=lever(desk,-1),power=lever(desk,1),keys=buttons(desk);
  let phase=0;
  function resize(aspect){
    frame.scale.x=aspect/1.7;
    const scale=Math.min(.833,.817*aspect);
    desk.scale.setScalar(scale);
    desk.position.set(0,-.694+.316*scale,-1.045);
  }
  function update({train:L,speed,modelSign,props,hornUntil,night},dt){
    const step=Math.min(.08,Math.max(0,dt)),horn=performance.now()<hornUntil;
    const box=collectionBoxes[L.paint-1],type=types[L.consist?.[0]]||types.electric;
    const dim=props.dim??night;
    const data={id:box?.id||type[0],length:L.consist?.length||1,level:L.level,target:L.target||0,reverse:L.reverse,
      stop:!!(L.blocked||L.waiting||L.dwellUntil),caption:modelSign,dim};
    display(speed,data.target,dim);left(data);right(data);
    for(const change of keys)change({...props,horn,dim});
    casing.material.color.setHex(type[1]).multiplyScalar(dim?.55:1.4);
    casing.material.emissive.setHex(dim?0x010706:0x08110f);
    brake.pivot.rotation.x=L.level===0?.38:-.34;
    power.pivot.rotation.x=.43-.0101*data.target;
    for(const h of [brake,power])h.tag.rotation.x=-h.pivot.rotation.x*.67;
    lamp.material.color.setHex(dim?0x593521:0xffeac0);
    if(props.wiper)phase=(phase+step*2.9)%tau;
    else phase=Math.max(0,Math.min(phase,tau-phase)-step*3.7);
    arm.rotation.z=1.34*(1-Math.cos(phase));
    return !!(props.wiper||phase||horn);
  }
  return {group,resize,update};
}
