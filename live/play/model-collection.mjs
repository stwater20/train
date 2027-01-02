// The box contains individual pieces. Save their slot numbers so two coaches
// with the same type can still be taken out in the order the player chose.
const carNames={electric:'電力機車',steam:'蒸汽機車',diesel:'柴油機車',coach:'客車',container:'貨櫃車',tank:'罐車'};
import {collectionBoxes} from './model-boxes.mjs?v=2027010404';
export {collectionBoxes};
const shelfKey='rail-model-collection-v1';
const validSlots=(box,slots)=>Array.isArray(slots)&&slots[0]===0&&new Set(slots).size===slots.length&&
  slots.every(i=>Number.isInteger(i)&&i>=0&&i<box.cars.length);
export function readCollection(raw){
  const shelf={selected:0,trays:collectionBoxes.map(()=>[])};
  try{
    const json=JSON.parse(raw);
    if(Number.isInteger(json?.selected)&&collectionBoxes[json.selected])shelf.selected=json.selected;
    collectionBoxes.forEach((box,i)=>{
      const saved=json?.trays?.[i];
      if(validSlots(box,saved))shelf.trays[i]=saved;
    });
  }catch{/* An older or incomplete save must not block opening a box. */}
  return shelf;
}
export function takeCar(slots,index){
  if(slots.includes(index))return index===0?[]:slots.filter(i=>i!==index);
  return !slots.length&&index!==0?[0,index]:[...slots,index];
}
export function collectionTrain(box,slots){
  if(!validSlots(box,slots))return null;
  return {name:box.name,consist:slots.map(i=>box.cars[i]),livery:{...box.livery}};
}

// Simulated DC supply. A small dead band, load-dependent acceleration and
// coasting at zero volts keep power, braking and direction distinct.
export function newController(){
  return {volts:0,speed:0,reverse:false,lights:false,braking:false,travel:0};
}
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
export function adjustController(state,action,value){
  switch(action){
    case 'volts':
      if(!Number.isFinite(value))return false;
      state.volts=clamp(Math.round(value*2)/2,0,12);
      state.braking=false;
      break;
    case 'brake':
      state.volts=0;state.braking=state.speed>0;
      break;
    case 'reverse':
      if(state.speed||state.volts)return false;
      state.reverse=!state.reverse;
      break;
    case 'lights':state.lights=!state.lights;break;
    default:return false;
  }
  return true;
}
export function advanceController(state,seconds,count){
  const target=86*Math.max(0,state.volts-1)/11;
  const rate=state.braking?54:target>state.speed?26/(1+.17*(count-1)):state.volts?15:5;
  const prev=state.speed,duration=Math.abs(target-prev)/rate,dt=Math.min(seconds,duration);
  state.speed=duration<=seconds?target:prev+Math.sign(target-prev)*rate*dt;
  state.travel+=(state.reverse?-1:1)*((prev+state.speed)*.5*dt+target*(seconds-dt))/3.6;
  if(!state.speed)state.braking=false;
  return state.speed!==target||state.speed>0;
}

const color=n=>'#'+n.toString(16).padStart(6,'0');
const tau=2*Math.PI;
function pen(g){
  function gradient(x,y,x2,y2,...colors){
    const grad=g.createLinearGradient(x,y,x2,y2);
    colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));
    return grad;
  }
  function rect(c,x,y,w,h,r=0){
    g.fillStyle=c;
    if(!r)g.fillRect(x,y,w,h);
    else{g.beginPath();g.roundRect(x,y,w,h,r);g.fill();}
  }
  function disc(c,x,y,r){
    g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=c;g.fill();
  }
  function path(c,coords,width=0){
    g.beginPath();g.moveTo(coords[0],coords[1]);
    for(let i=2;i<coords.length;i+=2)g.lineTo(coords[i],coords[i+1]);
    if(width){g.strokeStyle=c;g.lineWidth=width;g.stroke();}
    else{g.closePath();g.fillStyle=c;g.fill();}
  }
  function label(c,text,x,y,size,bold=700){
    g.font=bold+' '+size+'px system-ui,sans-serif';g.fillStyle=c;g.fillText(text,x,y);
  }
  const metal=(y,h,...colors)=>gradient(0,y,0,y+h,...colors);
  return {gradient,metal,rect,disc,path,label};
}

// Hand-drawn side elevations in a 400 × 140 space. The same wheels, cab
// windows and coupling bars are used on the box, in the foam and on rollers.
function vehicle(g,box,slot,turn=0,lights=false,reverse=false){
  const {body,accent,roof}=box.livery,kind=box.cars[slot];
  const {rect,disc,path,metal,gradient,label}=pen(g);
  const base=color(body),trim=color(accent),top=color(roof);
  const black='#17242b',steel='#98a4a1',ivory='#fff2d5',last=kind==='coach';
  const glass=metal(43,32,lights?'#fff6b2':'#698b94',lights?'#ffc46b':'#243e4c',lights?'#be7938':'#172c39');
  const roller=metal(20,85,'#ffffff45','#ffffff16','#03061f00','#11182c36');
  const pipe=metal(100,8,'#202b30','#718080','#112129');
  const wheel=(x,y,r)=>{
    disc('#101c21',x,y,r);
    disc(steel,x,y,r-1.2);disc('#33434a',x,y,r-2.8);
    for(let k=0;k<8;k++){
      const a=turn+k*tau/8;
      path('#77888a',[x,y,x+Math.cos(a)*(r-3),y+Math.sin(a)*(r-3)],1.7);
    }
    disc(black,x,y,4.4);disc('#cab888',x,y,2.3);
  };
  const windowAt=(x,y,w,h)=>{
    rect('#142631',x-2,y-2,w+4,h+4,4);rect(glass,x,y,w,h,2);
    path('#fffbe832',[x+1,y+1,x+w-1,y+1,x+w-3,y+h*.25,x+1,y+h*.6]);
    rect('#fffce276',x,y+h+1,w,1);
  };
  function lamp(x,y,isRed){
    disc(black,x,y,5.1);
    g.save();
    if(lights){g.shadowColor=isRed?'#ff3c1e':'#fff2ad';g.shadowBlur=14;}
    disc(lights?(isRed?'#ff492d':'#fff8bd'):'#bda780',x,y,3.6);
    if(lights)disc('#fff8c3',x,y,1.9);
    g.restore();
  }
  function grating(x,y,w,h){
    rect('#16273162',x-1,y-1,w+2,h+2,1);
    for(let dy=0;dy<h-1;dy+=4){
      rect('#172431bd',x,y+dy,w,2);rect('#fff5d772',x,y+dy+2,w,1);
    }
  }
  function door(x){
    rect('#101d3675',x,40,24,58,2);
    rect(base,x+1,41,22,56,1);windowAt(x+5,46,14,19);
    rect(trim,x+1,79,22,6);
    rect(black,x+16,70,4,2);rect(ivory,x+16,69,4,1);
    rect('#1d3136',x,97,24,3);
  }
  // Couplers, cast frame, battery boxes, air reservoirs and two bogies.
  rect(black,2,103,396,5,2);rect(black,2,99,8,12,2);rect(black,390,99,8,12,2);
  rect(pipe,17,97,364,10,2);
  rect('#242c31',130,102,82,15,3);rect('#455257',136,105,70,10);
  for(let x=142;x<210;x+=16)rect(black,x,105,2,10);
  rect(pipe,216,105,62,9,4);
  if(kind!=='steam'){
    for(const x of [38,296]){
      for(const dx of [3,58])wheel(x+dx,115,12);
      rect('#1e282d',x-8,103,78,11,4);rect('#475358',x-5,106,72,7,3);
      for(const dx of [3,58]){disc(black,x+dx,114,5);disc(steel,x+dx,114,2.5);}
      for(const dx of [17,35])grating(x+dx,107,10,10);
    }
  }
  if(kind==='electric'||last){
    // A folded diamond pantograph, ventilator pods and ribbed roof cap.
    if(!last)for(const x of [68,255]){
      rect(black,x,22,65,6,2);
      path('#32434c',[x+7,23,x+35,14,x+17,5,x+46,5],3);
      path('#5a6a6c',[x+50,23,x+22,14,x+36,5],2);
      rect('#ad5836',x+10,3,42,3,1);
    }
    for(const x of (last?[69,175,277]:[155,200])){
      rect(top,x,21,43,10,3);grating(x+4,22,35,7);
    }
    const corner=last?380:361;
    path(top,[18,41,23,31,35,26,corner,26,corner+6,34,382,58,382,90,16,90]);
    rect(metal(26,15,'#f4ebde91','#fffaee30','#0a1a28a6'),26,27,corner-1-26,14,3);
    for(let x=30;x<corner-3;x+=6)rect('#212b372e',x,30,1,8);
    path(base,[16,38,corner+5,38,386,65,386,93,379,100,16,100]);
    rect('#fff6d0ba',17,39,corner-12,2);
    rect(trim,16,77,368,10);
    rect(trim,16,90,368,3);
    if(last){
      door(27);door(349);
      for(let i=0;i<10;i++){
        const x=64+i*28;
        windowAt(x,48,21,20);
        rect('#d0d8cb82',x,54,21,1);
      }
      rect(black,191,81,22,13,2);label(ivory,'0'+(slot+1),195,91,10);
    }else{
      door(39);door(291);
      windowAt(21,49,11,19);
      windowAt(325,47,23,21);
      path(black,[354,41,370,41,385,65,355,64]);
      path(glass,[357,44,369,44,380,61,358,61]);
      path('#ecebca99',[369,45,376,57],2);
      path(trim,[317,78,353,78,386,68,386,88,370,93,317,87]);
      for(let i=0;i<5;i++){
        const x=79+i*41;
        grating(x,48,29,20);rect('#14192030',x-6,42,1,55);
      }
      rect(black,146,73,71,18,3);label(ivory,box.id,162,87,14);
      path(top,[337,98,387,93,390,115,371,113,357,104,338,102]);
      grating(367,95,17,10);
      lamp(379,76,reverse);lamp(22,79,!reverse);
    }
    if(last)rect(top,380,41,8,57,3);
    rect(roller,17,38,345,60);
  }else if(kind==='diesel'){
    rect(base,20,49,259,48,3);rect(top,19,44,253,7,2);
    for(const x of [47,132,201]){
      rect(top,x,39,40,7,3);grating(x-14,55,52,30);
    }
    rect(top,161,27,17,18,2);rect(black,157,26,25,5,2);
    rect(base,261,28,88,70,4);
    rect(top,254,23,101,9,4);
    windowAt(272,38,27,22);windowAt(312,38,26,22);
    rect(base,337,59,42,40,4);rect(trim,20,82,358,7);
    rect(trim,21,90,358,2);rect(trim,261,33,88,3);
    rect(roller,21,49,315,49);
    rect('#3f342e',284,64,42,15,2);label(ivory,box.id,289,76,12);
    for(const x of [18,45,80,115,150,185,220,253,350,380])rect(steel,x,71,2,28);
    rect(ivory,18,70,237,2);rect(ivory,350,70,31,2);lamp(371,65,reverse);lamp(25,58,!reverse);
    for(let x=334;x<373;x+=10)path('#ffb845',[x,97,x+6,97,x+12,104,x+6,104]);
  }else if(kind==='steam'){
    rect(base,20,45,88,53,3);rect(trim,20,87,88,3);
    for(let i=0;i<6;i++)disc(black,34+i*11,46-i%3*3,8);
    rect(top,119,27,79,72,4);rect(base,123,33,72,65);
    rect(trim,124,64,70,2);rect(black,116,22,85,11,5);
    windowAt(132,38,23,19);windowAt(164,38,21,19);
    label(ivory,box.id,140,83,14);
    rect(metal(47,47,black,'#3f5753',base,'#172528',black),193,47,177,49,18);
    rect(metal(42,55,black,'#516465',black,'#253337'),319,43,53,54,7);
    for(let x=206;x<351;x+=38){rect('#0a192580',x,47,6,49);rect(trim,x,47,2,45);}
    for(const x of [225,275]){rect(top,x,30,22,20,8);rect(trim,x,34,22,3);}
    path(black,[331,45,333,32,327,22,327,17,353,17,353,22,347,32,349,46]);
    rect(trim,326,18,28,5);rect(trim,191,72,151,2);
    rect(black,355,55,29,21,6);lamp(379,64,reverse);
    rect('#b33e29',16,95,370,7,2);
    for(const x of [35,89,352])wheel(x,114,13);
    for(const x of [140,190,240,290]){disc(black,x,106,24);wheel(x,106,21);}
    const xx=Math.cos(turn)*11,yy=Math.sin(turn)*11;
    path('#0d171c',[140+xx,106+yy,290+xx,106+yy,340,105],7);
    path(steel,[140+xx,106+yy,290+xx,106+yy,340,105],4);
    for(const x of [140,190,240,290])disc('#f3c671',x+xx,106+yy,3.2);
  }else if(kind==='tank'){
    rect(metal(31,63,'#79858b','#f8ead2','#abbab6','#384b50'),34,31,332,65,31);
    for(const x of [94,293])rect(top,x,31,6,65);
    rect(top,163,24,73,10,3);rect(black,178,20,42,5);
    for(let y=28;y<96;y+=7)rect(black,188,y,25,1.5);
    rect(top,187,23,2,76);rect(top,212,23,2,76);
    rect(base,52,57,130,13);rect(base,218,57,129,13);
    path('#d96c2f',[140,52,152,64,140,76,128,64]);
  }else{
    for(const x of [23,204]){
      rect(x===23?top:base,x,36,174,60,2);
      for(let i=x+6;i<x+173;i+=8){
        rect('#111d2b45',i,39,4,53);rect('#fff9e34d',i,39,1,53);
      }
      rect(trim,x+9,54,85,22,1);label(black,'貨 運',x+26,71,16);
      rect('#ffe5a8',x+149,44,15,8);rect(roller,x,36,174,60);
    }
  }
}

function backdrop(g,which){
  const {rect,disc,path,metal}=pen(g);
  const [sky,sun,far,near,ground,grass]=[
    ['#96cbd0','#fff0bf','#89aaa3','#396c68','#459590','#23473c'],
    ['#e1aa94','#ffd69c','#b88378','#6a5d68','#687f8c','#293f50'],
    ['#96c4b9','#ffeba8','#869887','#497062','#daab48','#59672e'],
    ['#8bb7af','#ffe6bd','#71948c','#426e66','#345c53','#183c33']
  ][which];
  // Seeded brush marks keep a box's printed landscape stable between visits.
  let seed=923+which;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  rect(metal(0,260,sky,sun),0,0,1000,510);
  disc('#fff1ba42',785,117,100);
  disc('#fff4cfaa',785,117,78);
  disc('#fff5d3',785,117,69);
  for(let i=0;i<47;i++){
    const x=rand()*980,y=10+rand()*185;
    path('#fff4cd62',[x,y,x+32,y-rand()*8,x+60,y-2,x+rand()*185,y+4,x-25,y+3]);
  }
  for(const [x,y] of [[535,90],[572,110],[602,83],[665,114]]){
    path('#263f47',[x-16,y-6,x-5,y-4,x,y,x+7,y-7,x+17,y-9,x+6,y-3,x,y+4,x-6,y-1]);
  }
  for(let layer=0;layer<3;layer++){
    const pts=[0,310];
    const base=which===3?109:136;
    for(let x=0;x<=1000;x+=5){
      const y=base+layer*33+Math.sin(x*.018+layer*4)*19+Math.sin(x*.039+layer)*8+
        Math.sin(x*.077)*4+rand()*5+Math.max(0,150-Math.abs(x-780))*(which===3?.26:.63);
      pts.push(x,y);
    }
    path([far,near,grass][layer],pts.concat([1000,316]));
    for(let i=6;i<pts.length;i+=8){
      const x=pts[i],y=pts[i+1];
      path('#ffdda128',[x,y,x+rand()*25,y+32,x+6,y+26]);
    }
  }
  rect(metal(230,160,sun,ground,ground),0,230,1000,280);
  for(let i=0;i<270;i++){
    const x=rand()*1000,y=230+rand()*160;
    rect(Math.abs(x-780)<rand()*110?'#fff3bfab':'#fff8da36',x,y,rand()*77,rand()*3+.5);
  }
  if(which===1||which===0){
    for(const x of [807,915]){
      const y=x===807?260:245;
      path('#334e59',[x-9,y,x+15,y,x+11,y+4,x-6,y+4]);
      path('#fff6d8',[x,y-21,x-8,y-2,x,y-2]);
    }
  }
  const tree=(x,y,h)=>{
    const w=h*.2;
    rect('#382c28',x-2,y-h,4,h);
    for(let i=0;i<4;i++){
      const b=y-h+i*h*.175;
      path(grass,[x,b,x+w*(.5+i*.21),b+h*.36,x-w*(.5+i*.21),b+h*.36]);
      path('#d9d98d3d',[x,b,x+w*.51,b+h*.36,x,b+h*.3]);
    }
  };
  for(let i=0;i<65;i++)tree(rand()*465,338,90+rand()*95);
  if(which>1)for(let i=0;i<31;i++)tree(868+rand()*152,348,40+rand()*139);
  for(let i=0;i<9000;i++)rect(i%2?'#f8e2b826':'#2b434214',rand()*1000,rand()*420,rand()*3,1.3);
}
function drawCar(g,box,index,x,y,scale,state={}){
  g.save();g.translate(x,y);g.scale(scale,scale);
  vehicle(g,box,index,(state.travel||0)/(box.cars[index]==='steam'?.79:.47),state.lights,state.reverse);
  g.restore();
}
function cover(canvas,box,which){
  const g=canvas.getContext('2d'),{rect,disc,path,metal}=pen(g);
  backdrop(g,which);
  rect('#524638',0,377,1000,135);
  rect(metal(385,105,'#392e2e','#7b4f3d','#312d2f'),0,385,1000,125);
  for(let x=-60;x<1000;x+=110){
    path('#ba6748',[x,391,x+55,502,x+110,391],17);
    rect('#cc8153',x,392,8,117);
    for(let y=410;y<500;y+=23)disc('#704236',x+4,y,3);
  }
  for(let x=0;x<1000;x+=38)rect('#322727',x,381,30,11,1);
  rect(metal(373,9,'#fff8d7','#806558','#422e25'),0,373,1000,9);
  if(which===3){
    for(let i=0;i<13;i++)disc('#fffae08c',789-i*28,194-i*7+Math.sin(i*.8)*11,10+i*1.85);
  }else if(which<=1){
    path('#283734',[0,175,1000,175],3);
    path('#283734',[0,118,330,173,650,159,1000,118],2);
    for(let x=390;x<990;x+=145)rect('#283734',x,170-(x-350)*.071,2,6+(x-350)*.071);
    rect('#2b3b37',957,72,10,305);rect('#e1cd9d',954,76,3,301);
    path('#233633',[960,118,846,118,960,169],7);
  }
  drawCar(g,box,1,-386,169,1.625);
  drawCar(g,box,0,264,169,1.625);
  // Foreground vegetation and layered print border.
  for(let i=0;i<150;i++){
    const x=(37*i)%1000,y=422+Math.sin(i*4)*34+Math.min(x,1000-x)*.29;
    disc(['#183e39','#325742','#456731','#163730'][i%4],x,y,20+i%22);
    for(let j=0;j<4;j++)disc(i%3?'#799049':'#ffc152',x+j*6,y-17-Math.cos(j+i)*10,3+i%4);
  }
  rect('#21333150',0,490,1000,20);
}

function stageBase(which){
  const layer=document.createElement('canvas');layer.width=1000;layer.height=410;
  const g=layer.getContext('2d'),{rect,metal,disc}=pen(g);
  backdrop(g,which);
  rect(metal(0,340,'#0a283137','#16323938','#031a21cf'),0,0,1000,350);
  rect(metal(309,18,'#8d806a','#b78e63','#52301d'),0,309,1000,18);
  rect(metal(327,95,'#674332','#ac7144','#744326'),0,327,1000,95);
  for(let i=0;i<78;i++)rect('#40271730',Math.sin(i*32)*500+220,i+327,271+i*9,1.15);
  rect('#142628',0,323,1000,37);
  rect(metal(310,18,'#2b3437','#acb4b1','#747776','#2d3d39'),0,310,1000,18);
  for(let x=32;x<1000;x+=58){
    disc('#001923',x,340,7);disc('#aaa78e',x-1,339,4);rect('#15242d',x-4,338,7,2);
  }
  rect('#c7a766',0,360,1000,3);
  for(let i=0;i<125;i++)rect('#ffe5ad96',i*8,365,1.5,i%5?7:15);
  return layer;
}

function testRollers(canvas,layer,box,slot,state){
  const g=canvas.getContext('2d'),{rect,disc,path,gradient}=pen(g);
  const steam=box.cars[slot]==='steam';
  g.drawImage(layer,0,0);
  if(state.lights){
    rect('#13263892',0,0,1000,322);
    const left=state.reverse,edge=left?135:859;
    if(!slot||left){
      const beam=gradient(edge,0,left?0:1000,0,'#fff7b1fa','#fff6af05');
      const y=steam?188:208;
      path(beam,[edge,y-10,left?0:1000,y-55,left?0:1000,y+73,edge,y+10]);
    }
  }
  const axles=steam?[35,89,140,190,240,290,352]:[41,99,299,357];
  for(const axle of axles){
    const x=112+axle*1.94;
    rect('#253434',x-43,304,86,41,10);
    for(const dx of [-19,19]){
      disc('#071b23',x+dx,323,19);disc('#aaae9f',x+dx,323,16);disc('#344951',x+dx,323,13);
      for(let j=0;j<3;j++){
        const a=j*tau/3-state.travel/.31;
        disc('#a2b8b9',x+dx+Math.cos(a)*8,323+Math.sin(a)*8,3.5);
      }
      disc('#e5b75b',x+dx,323,4);
    }
  }
  if(steam&&state.speed){
    for(let j=0;j<6;j++){
      const d=(Math.abs(state.travel)*.06+j/6)%1;
      g.globalAlpha=(1-d)*.54;disc('#fff5d9',772-d*85,90-d*96,15+d*28);
    }
    g.globalAlpha=1;
  }
  drawCar(g,box,slot,112,60,1.94,state);
}
function thumbnail(canvas,box,i){
  const g=canvas.getContext('2d');
  g.clearRect(0,0,400,140);vehicle(g,box,i);
}

const thumb='<canvas width="400" height="140" aria-hidden="true"></canvas>';
const allSlots=box=>box.cars.map((_,i)=>i);
const sameOrder=(a,b)=>a.join()===b.join();

export function createCollection(parent,{use,sound=()=>{}}){
  const modal=document.createElement('dialog');
  modal.id='modelCollection';
  modal.setAttribute('aria-labelledby','mcTitle');
  modal.innerHTML=`
    <div class="mcBar">
      <button id="mcBack" hidden>‹ 車盒</button>
      <h2 id="mcTitle" tabindex="-1">我的收藏</h2>
      <button id="mcClose" aria-label="關閉收藏室">關閉</button>
    </div>
    <div class="mcBody">
      <section id="mcShelf">
        <button id="mcCover" aria-label="打開收藏車盒">
          <canvas width="1000" height="510" aria-hidden="true"></canvas>
          <span class="mcPrint"><small>臺灣風景線</small><b id="mcName"></b></span>
          <span class="mcBand"><b id="mcSerial"></b><span id="mcRoute"></span><b>N <em>9 mm</em></b></span>
        </button>
        <p id="mcStory"></p>
        <div class="mcBoxRow" role="group" aria-label="挑選收藏車盒">
          ${collectionBoxes.map((b,i)=>'<button data-box="'+i+'">'+thumb+'<b>'+b.name+'</b></button>').join('')}
        </div>
        <div class="mcLine"><strong id="mcContents"></strong><span id="mcStored"></span></div>
        <div class="mcRow">
          <button id="mcRecall" hidden>接續試車</button>
          <button class="mcGold" id="mcOpenBox">打開車盒</button>
        </div>
      </section>
      <section id="mcPacking" hidden>
        <div class="mcLine"><strong id="mcBoxName"></strong><button id="mcAll">整列裝好</button></div>
        <div id="mcTray" class="mcFoam" role="group" aria-label="點選車輛裝車或放回"></div>
        <div class="mcLine"><strong id="mcCount"></strong><button id="mcSave">保存編組</button></div>
        <div class="mcTrain" id="mcTrain" aria-label="已連結車輛"></div>
        <p class="mcTip" id="mcAssembly" role="status"></p>
        <div class="mcRow">
          <button id="mcTest">上試車台</button>
          <button class="mcGold" id="mcDeploy">帶上模型桌</button>
        </div>
      </section>
      <section id="mcTesting" hidden>
        <div class="mcBench">
          <canvas width="1000" height="410" aria-label="滾輪試車台"></canvas>
          <span id="mcPlate"></span>
        </div>
        <div class="mcTrain" id="mcInspect" role="group" aria-label="選擇要近看的車輛"></div>
        <div class="mcController">
          <div class="mcScreen">
            <span><small>DC</small> <b id="mcVolt">0.0</b> V</span>
            <span><b id="mcSpeed">0</b> km/h</span>
          </div>
          <div class="mcDeck">
            <div class="mcWheel">
              <div id="mcDial" role="slider" aria-valuemin="0" aria-valuemax="12" aria-valuenow="0"
                tabindex="0" aria-label="電壓旋鈕，順時針加速">
                <i></i><b>0</b><b>12</b>
              </div>
              <button id="mcDown" aria-label="電壓降低一伏">−</button>
              <button id="mcUp" aria-label="電壓增加一伏">＋</button>
            </div>
            <div class="mcSwitches">
              <button id="mcReverse">前進 →</button>
              <button id="mcLamp" aria-pressed="false">車燈</button>
              <button id="mcHorn">鳴笛</button>
              <button id="mcBrake">煞車</button>
            </div>
          </div>
        </div>
        <p class="mcTip" id="mcInfo" role="status"></p>
        <button class="mcGold" id="mcUse">帶上模型桌</button>
      </section>
    </div>`;
  parent.append(modal);
  const $=id=>modal.querySelector('#mc'+id);
  let shelf;
  try{shelf=readCollection(localStorage.getItem(shelfKey));}
  catch{shelf=readCollection(null);}
  const trays=shelf.trays.map(row=>row.slice());
  let selected=shelf.selected,box=collectionBoxes[selected],slots=trays[selected];
  let page='Shelf',active=false,frame=0,lastTime=0,controller,inspected=0,layer,pointer;
  const body=modal.querySelector('.mcBody');
  const scene=$('Testing').querySelector('canvas');
  const buttons=Array.from(modal.querySelectorAll('[data-box]'));
  const cancelFrame=()=>{cancelAnimationFrame(frame);frame=0;lastTime=0;pointer=null;};
  function close(){
    if(!active)return;
    active=false;cancelFrame();layer=null;
    if(modal.open)modal.close();
    parent.dispatchEvent(new CustomEvent('modelreturn'));
  }
  function persist(){
    const next={selected,trays:shelf.trays.slice()};
    next.trays[selected]=slots.slice();
    try{
      localStorage.setItem(shelfKey,JSON.stringify(next));
      shelf=next;return true;
    }catch{return false;}
  }
  function deploy(){
    const train=collectionTrain(box,slots);
    if(!train)return;
    persist();sound('stamp');close();use(train);
  }
  function navigate(to,title){
    cancelFrame();
    page=to;modal.dataset.page=to;
    for(const id of ['Shelf','Packing','Testing'])$(id).hidden=id!==to;
    $('Title').textContent=title;
    $('Back').hidden=to==='Shelf';
    $('Back').textContent=to==='Testing'?'‹ 車盒':'‹ 選車';
    body.scrollTop=0;
    if(modal.open)$('Title').focus({preventScroll:true});
  }
  function select(index){
    selected=index;box=collectionBoxes[index];slots=trays[index];
    buttons.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===index)));
    cover($('Cover').querySelector('canvas'),box,index);
    $('Name').textContent=box.name;
    $('Story').textContent=box.subtitle;
    $('Serial').textContent=box.id;
    $('Route').textContent=box.route;
    $('Contents').textContent=carNames[box.cars[0]]+' · '+box.cars.length+' 輛組';
    const saved=shelf.trays[index];
    $('Stored').textContent=saved.length?'已保存 '+saved.length+' 輛':'';
    $('Recall').hidden=!saved.length;
  }
  function showShelf(){
    layer=null;navigate('Shelf','我的收藏');
    select(selected);
  }
  function lineup(where,inspect=false){
    where.replaceChildren();
    for(const [order,i] of slots.entries()){
      const cell=document.createElement(inspect?'button':'span');
      cell.innerHTML=thumb;
      thumbnail(cell.firstChild,box,i);
      const name='第 '+(order+1)+' 輛，'+carNames[box.cars[i]];
      cell.setAttribute('aria-label',name);
      if(inspect){
        cell.setAttribute('aria-pressed',String(i===inspected));
        cell.onclick=()=>{
          sound('click');inspected=i;
          for(const item of where.children)item.setAttribute('aria-pressed',String(item===cell));
          renderBench();
        };
      }
      where.append(cell);
    }
  }
  function syncTray(){
    trays[selected]=slots;
    for(const [i,btn] of [...$('Tray').children].entries()){
      const position=slots.indexOf(i);
      btn.setAttribute('aria-pressed',String(position!==-1));
      btn.lastChild.textContent=position===-1?'＋':String(position+1);
      btn.setAttribute('aria-label',carNames[box.cars[i]]+' '+(i+1)+'，'+
        (position===-1?'裝車':i===0?'整列收回':'放回車盒'));
    }
    $('Count').textContent=slots.length?'已連結 '+slots.length+' 輛':'選車裝上軌道';
    $('All').textContent=slots.length===box.cars.length?'整列收回':'整列裝好';
    $('Save').disabled=$('Test').disabled=$('Deploy').disabled=!slots.length;
    const saved=sameOrder(shelf.trays[selected],slots)&&slots.length;
    $('Save').textContent=saved?'已保存':'保存編組';
    $('Save').disabled=!slots.length||!!saved;
    $('Assembly').textContent=slots.length?'再點一次可放回，點機車收回整列。':'依序點選車輛，機車會自動排在最前面。';
    lineup($('Train'));
  }
  function pack(){
    layer=null;navigate('Packing','收藏車盒');
    $('BoxName').textContent=box.name+' · '+box.id;
    const tray=$('Tray');
    tray.innerHTML=box.cars.map(kind=>'<button>'+thumb+'<span>'+carNames[kind]+'</span><b></b></button>').join('');
    [...tray.children].forEach((btn,i)=>{
      thumbnail(btn.firstChild,box,i);
      btn.onclick=()=>{
        slots=takeCar(slots,i);sound('points');syncTray();
      };
    });
    syncTray();
  }
  function renderBench(){
    const s=controller;
    $('Plate').textContent=box.id+'  /  '+carNames[box.cars[inspected]];
    const v=s.volts.toFixed(1),k=String(Math.round(s.speed));
    if($('Volt').textContent!==v)$('Volt').textContent=v;
    if($('Speed').textContent!==k)$('Speed').textContent=k;
    testRollers(scene,layer,box,inspected,s);
  }
  function frameAt(now){
    frame=0;
    if(page!=='Testing'||!active)return;
    if(lastTime&&now-lastTime<30){frame=requestAnimationFrame(frameAt);return;}
    const seconds=lastTime?Math.min(.1,(now-lastTime)/1000):0;
    lastTime=now;
    const moving=advanceController(controller,seconds,slots.length);
    renderBench();
    if(moving)frame=requestAnimationFrame(frameAt);
    else{
      lastTime=0;
      if(!controller.volts)$('Info').textContent='已停穩，可以換向或提高電壓。';
    }
  }
  function control(action,value){
    const s=controller;
    if(!adjustController(s,action,value)){
      $('Info').textContent='換向前，請先按「煞車」停穩。';return;
    }
    if(action==='volts'||action==='brake'){
      $('Dial').style.setProperty('--mc-angle',(s.volts*22.5-135)+'deg');
      $('Dial').setAttribute('aria-valuenow',s.volts);
      $('Dial').setAttribute('aria-valuetext',s.volts+' 伏');
      $('Info').textContent=s.braking?'煞車中…':s.volts>1?'收回至 0 V 可滑行，按煞車快速停車。':
        s.volts?'電壓太低，再加一點就能起步。':s.speed?'滑行中，按煞車快速停車。':'順時針轉旋鈕或點 ＋ 起步。';
      if(!frame&&(s.speed||s.volts>1))frame=requestAnimationFrame(frameAt);
    }
    if(action==='reverse')$('Info').textContent=s.reverse?'已切換為倒車。':'已切換為前進。';
    $('Reverse').textContent=s.reverse?'← 倒車':'前進 →';
    $('Reverse').setAttribute('aria-label',(s.reverse?'倒車':'前進')+'，按一下換向');
    $('Lamp').setAttribute('aria-pressed',String(s.lights));
    renderBench();
  }
  function test(){
    if(!slots.length)return;
    sound('stamp');navigate('Testing',box.name+'試車台');
    controller=newController();inspected=0;
    lineup($('Inspect'),true);
    layer=stageBase(selected);
    control('volts',0);
  }
  for(const [i,btn] of buttons.entries()){
    thumbnail(btn.firstChild,collectionBoxes[i],0);
    btn.onclick=()=>{sound('click');select(i);};
  }
  $('Cover').onclick=$('OpenBox').onclick=()=>{sound('stamp');pack();};
  $('All').onclick=()=>{
    slots=slots.length===box.cars.length?[]:allSlots(box);
    sound('stamp');syncTray();
  };
  $('Save').onclick=()=>{
    if(persist()){
      sound('stamp');syncTray();$('Assembly').textContent='編組已保存在這台裝置。';
    }else $('Assembly').textContent='無法寫入瀏覽器，只保留到本次遊戲結束。';
  };
  $('Recall').onclick=()=>{trays[selected]=slots=shelf.trays[selected].slice();test();};
  $('Test').onclick=test;
  $('Deploy').onclick=$('Use').onclick=deploy;
  $('Lamp').onclick=()=>{sound('click');control('lights');};
  $('Horn').onclick=()=>sound('horn');
  $('Reverse').onclick=()=>{sound('points');control('reverse');};
  $('Brake').onclick=()=>{sound('click');control('brake');};
  const volts=v=>{
    if(clamp(Math.round(v*2)/2,0,12)!==controller.volts)sound('detent');
    control('volts',v);
  };
  $('Up').onclick=()=>volts(controller.volts+1);
  $('Down').onclick=()=>volts(controller.volts-1);
  const dial=$('Dial');
  dial.onkeydown=e=>{
    const v=controller.volts;
    const changes={ArrowUp:v+.5,ArrowRight:v+.5,ArrowDown:v-.5,ArrowLeft:v-.5,Home:0,End:12};
    if(Object.hasOwn(changes,e.key)){e.preventDefault();volts(changes[e.key]);}
  };
  function rotate(e){
    if(e.pointerId!==pointer)return;
    const r=dial.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
    if(Math.hypot(x,y)<r.width*.15)return;
    const angle=Math.atan2(x,-y)*180/Math.PI;
    if(Math.abs(angle)>140&&Math.sign(angle)!==Math.sign(controller.volts-6))return;
    volts(6+angle/22.5);
  }
  dial.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    pointer=e.pointerId;dial.setPointerCapture(pointer);rotate(e);
  };
  dial.onpointermove=rotate;
  dial.onlostpointercapture=()=>{pointer=null;};
  $('Back').onclick=()=>{sound('click');if(page==='Testing')pack();else showShelf();};
  $('Close').onclick=close;
  modal.oncancel=e=>{e.preventDefault();close();};
  modal.onclose=()=>{if(!modal.open)close();};
  modal.addEventListener('keydown',e=>e.stopPropagation());
  return {
    open(){
      if(active)return;
      active=true;showShelf();modal.showModal();$('Title').focus({preventScroll:true});
    },
    close
  };
}
