// All measurements are in the same 1200 × 814 coordinate space used for the postcard.
const images = {};
export async function prepareArt() {
  await Promise.all(['mains','sides','rice','coast'].map(async name => {
    const img = new Image();
    img.src = '/art/bento-maker/' + name + '.webp';
    await img.decode();
    images[name] = img;
  }));
}

function fill(c, color, x, y, w, h, r=0) {
  c.fillStyle=color;
  c.beginPath();
  c.roundRect(x,y,w,h,r);
  c.fill();
}

function fade(c,x,y,X,Y,colors) {
  const g=c.createLinearGradient(x,y,X,Y);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
  return g;
}

// Atlas crop bounds exclude transparent gutters, including the uneven edge cells.
const crops={
  main:[[12,24,482,461],[521,19,482,466],[1026,91,502,313],
        [11,498,490,518],[507,525,494,459],[1032,517,498,489]],
  side:[[11,45,388,366],[423,20,402,395],[842,14,400,401],
        [0,431,406,400],[411,430,411,400],[831,424,423,405],
        [4,844,399,402],[410,844,414,402],[844,844,402,402]]
};

function portion(c,group,index,x,y,size,angle=0,stretch=1) {
  const [sx,sy,w,h]=crops[group][index];
  const ratio=size/Math.max(w,h);
  c.save();
  c.translate(x,y);
  c.rotate(angle);
  c.scale(stretch,1);
  c.shadowColor='#44210088';
  c.shadowOffsetY=size*.021;
  c.shadowBlur=size*.034;
  c.drawImage(images[group+'s'],sx,sy,w,h,-w*ratio/2,-h*ratio/2,w*ratio,h*ratio);
  c.restore();
}

function rice(c,index,x,y,w,h,tile) {
  const sx=4+index%2*472,sy=4+Math.floor(index/2)*472;
  c.save();
  c.beginPath();
  c.rect(x,y,w,h);
  c.clip();
  for(let i=0;i<w/tile;i++) for(let j=0;j<h/tile;j++) {
    c.drawImage(images.rice,sx,sy,464,464,x+i*tile,y+j*tile,tile+1,tile+1);
  }
  c.restore();
}

const boxes={
  wood:  {w:956,h:610,r:54,colors:['#744526','#c1783b','#efba78','#ffe1a5','#a8632f']},
  steel: {w:682,h:682,colors:['#40464a','#828886','#d7dee0','#fff','#747974']},
  red:   {w:906,h:636,colors:['#401912','#782019','#c63e21','#fd8653','#641b12']},
  green: {w:956,h:640,colors:['#102c2b','#194434','#286459','#87ab78','#102d27']}
};

function rim(c,box,inset,dy=0) {
  const {w,h,r}=boxes[box],x=w/2-inset,y=h/2-inset;
  c.beginPath();
  if(box==='red') {
    const cut=144-inset*.57;
    c.moveTo(-x+cut,dy-y);
    for(const [a,b] of [[x-cut,-y],[x,-y+cut],[x,y-cut],[x-cut,y],[-x+cut,y],[-x,y-cut],[-x,-y+cut]]) c.lineTo(a,b+dy);
    c.closePath();
  } else if(r) c.roundRect(-x,dy-y,2*x,2*y,Math.max(r-inset,9));
  else c.ellipse(0,dy,x,y,0,0,2*Math.PI);
}

function shell(c,box) {
  const {w,h,colors:p}=boxes[box];
  const [dark,base,tone,light,inner]=p;
  const band=colors=>fade(c,-w/2,0,w/2,0,colors);
  function layer(d,paint,dy=0) {
    rim(c,box,d,dy);
    c.fillStyle=paint;
    c.fill();
  }
  c.save();
  c.shadowColor='#45210966';
  c.shadowBlur=24;
  c.shadowOffsetY=15;
  layer(1,dark,22);
  c.restore();
  layer(0,band([dark,base,tone,base,tone,base,dark]),19);
  layer(0,dark);
  layer(3,band([tone,light,tone,base,light,tone,light,tone]));
  layer(8,band([light,tone,base,tone,light,base,tone]));
  layer(17,inner);
  layer(20,fade(c,0,-h/2,0,h/2,[dark,base,base,dark]));
  layer(31,fade(c,-w/2,-h/2,w/2,h/2,[base,tone,base]));
  if(box==='wood') {
    c.save();
    rim(c,box,3);
    c.clip();
    c.lineWidth=2;
    for(let i=0;i<94;i++) {
      const x=Math.sin(i*4)*450,y=i*6.7-308;
      c.strokeStyle=i%2?'#ffd39861':'#8743223d';
      c.beginPath();
      c.moveTo(x-300,y);
      c.quadraticCurveTo(x,y+Math.sin(i)*14,x+300,y+3);
      c.stroke();
    }
    c.restore();
  }
}

// The main sits across the rice and overlaps the inner edges of the sides.
// Each cut has a different silhouette. Use the same crop order as the atlas.
const mains = [
  // x, y, size, tilt, horizontal scale
  [-158, 10, 558, -.18, 1.10], // pork
  [-127, -4, 612, -.22, 1.04], // chicken
  [-111, 16, 700, -.22, 1],    // salmon
  [ -62,  6, 670,  .59, 1],    // prawns
  [-164,  0, 561, -.07, 1.04], // eel
  [-145,  1, 612,  .08, 1.03]  // tofu
];

const tinMains = [
  [-64,51,460,-.37],
  [-44,58,488,-.39],
  [-37,64,510,-.32],
  [-31,38,509, .32],
  [-62,46,421,-.22],
  [-51,56,463,-.09]
];

// Reserve the gaps beside each main from the first side onwards. Adding another
// dish doesn't move the previous one, and a full box doesn't shrink the meat.
const sidesByCut = {
  tin:      [[-120,-150,338],[129,-131,332],[132,128,343]],
  chicken:  [[ -54, 142,356],[193,-121,412],[291,100,380]],
  diagonal: [[-281,-112,393],[274,-105,400],[191,119,410]],
  wide:     [[ 143,-131,378],[292, -59,352],[212,123,392]]
};

function toppings(c,{box,main,side}) {
  const round=box==='steel';
  const scale=box==='green' ? .94 : box==='red' ? .98 : 1;
  const spots=round ? sidesByCut.tin : main===1 ? sidesByCut.chicken :
    main===2 || main===3 ? sidesByCut.diagonal : sidesByCut.wide;
  side.forEach((index,i)=>{
    const [x,y,s]=spots[i];
    const amount=index===6 ? .94 : 1; // Radish slices sit in a smaller pile.
    portion(c,'side',index,x*scale,y*scale,s*scale*amount,[-.24,.19,-.12][i]);
  });
  const [x,y,size,tilt,stretch]=(round?tinMains:mains)[main];
  portion(c,'main',main,side.length?x*scale:0,side.length?y:0,size*scale,tilt,stretch);
}

function pack(c,recipe) {
  const {box,main}=recipe;
  const {w,h}=boxes[box];
  shell(c,box);
  if(recipe.rice<0) return;
  c.save();
  rim(c,box,25);
  c.clip();
  rice(c,recipe.rice,-w/2,-h/2,w,h,352);
  if(main>=0) toppings(c,recipe);
  // The inside lip casts a shadow on both the rice and the food tucked under it.
  rim(c,box,22);
  c.lineWidth=14;
  c.strokeStyle='#54260150';
  c.shadowColor='#5426049c';
  c.shadowBlur=24;
  c.stroke();
  c.restore();
}

let table;
function tabletop() {
  if(table) return table;
  table=document.createElement('canvas');
  table.width=1200;
  table.height=814;
  const c=table.getContext('2d');
  fill(c,fade(c,0,0,100,814,['#f5d099','#e5af74','#f6c98b']),0,0,1200,814);
  // Fixed wood grain, so the illustration doesn't flicker when changing a topping.
  for(let i=0;i<490;i++) {
    const x=Math.cos(i*5.278)*1040,y=(i*79)%828;
    c.beginPath();
    c.moveTo(x,y);
    c.bezierCurveTo(x+410,y-12,x+560,y+14,x+1350,y-7);
    c.lineWidth=1+2*(i%5)/5;
    c.strokeStyle=i%3?'#a55d2914':'#fff6c32b';
    c.stroke();
  }
  for (let i=0;i<3;i++) {
    fill(c,'#84522d61',0,135+i*274,1200,3);
    fill(c,'#fff9b980',0,138+i*274,1200,2);
  }
  c.save();
  c.translate(492,382);
  c.rotate(-.225);
  c.shadowColor='#59311266'; c.shadowBlur=18;
  fill(c,'#fff8df',-595,-402,1190,804,9);
  c.shadowColor='transparent';
  c.clip();
  for(let i=-640;i<=650;i+=52) {
    fill(c,'#2269623b',i,-420,25,900);
    fill(c,'#2269623b',-600,i,1200,25);
    fill(c,'#22696247',i+31,-420,2,900);
    fill(c,'#22696247',-600,i+31,1200,2);
  }
  c.setLineDash([7,6]);c.lineWidth=2;c.strokeStyle='#226962a6';
  c.strokeRect(-581,-388,1162,776);
  c.restore();
  return table;
}

function chopsticks(c,vertical) {
  c.save();
  c.translate(vertical?1040:632,vertical?400:737);
  c.rotate(vertical?-1.49:-.04);
  c.shadowOffsetY=5;c.shadowColor='#47250d77';c.shadowBlur=9;
  fill(c,'#18574c',-205,-52,44,104,13);
  for(const y of [-16,16]) {
    c.fillStyle=fade(c,0,y-11,0,y+11,['#6e341a','#d09351','#904321','#562111']);
    c.beginPath();
    c.moveTo(-372,y-5);c.lineTo(368,y-12);c.lineTo(368,y+12);c.lineTo(-372,y+5);
    c.closePath();c.fill();
    c.shadowColor='transparent';
    for(const x of [295,308,321])fill(c,'#facb77',x,y-11,5,22);
  }
  fill(c,'#fff4d5',86,-37,132,74,3);
  fill(c,'#ad4026',93,-37,4,74);
  fill(c,'#ad4026',207,-37,4,74);
  c.fillStyle='#a03923';c.font='bold 34px serif';c.textAlign='center';
  c.fillText('旅 食',152,12);
  c.restore();
}

export function drawTray(canvas,recipe) {
  const c=canvas.getContext('2d');
  c.save();
  c.drawImage(tabletop(),0,0);
  const round=recipe.box==='steel';
  chopsticks(c,round);
  c.translate(round?547:600,round?388:353);
  c.rotate(-.04);
  pack(c,recipe);
  c.restore();
}

export function drawOption(canvas,group,id,index) {
  const c=canvas.getContext('2d');
  c.save();
  c.translate(150,90);
  if(group==='box') {
    c.scale(.226,.226);
    shell(c,id);
  } else if(group==='rice') {
    c.shadowColor='#58250042';c.shadowBlur=8;c.shadowOffsetY=4;
    fill(c,'#faf2dc',-100,-75,200,150,60);
    c.shadowColor='transparent';
    fill(c,'#b67840',-94,-70,188,140,55);
    c.clip();
    rice(c,index,-94,-70,188,140,188);
  } else portion(c,group,index,0,0,index===2 && group==='main'?203:158);
  c.restore();
}

export function postcard(canvas,tray,name,ingredients,box) {
  const c=canvas.getContext('2d');
  fill(c,'#fff6dd',0,0,1200,1200);
  c.drawImage(images.coast,0,0,1200,400);
  c.fillStyle='#174e46';c.font='bold 31px monospace';
  c.fillText('R A I L W A Y   B E N T O',64,87);
  c.font='bold 66px "Songti TC",serif';
  c.fillText(name,60,185,596);
  c.fillStyle='#9b3926';c.font='bold 34px system-ui';
  c.fillText(box,65,254,540);
  c.save();
  fill(c,'#fff7e7',36,316,1128,778,16);
  fill(c,'#fff7e7',48,328,1104,750,8);
  c.clip();
  c.drawImage(tray,48,328,1104,750);
  c.restore();
  c.fillStyle='#174e46';c.font='bold 38px system-ui';
  c.fillText(ingredients,48,1133,1104);
  c.fillStyle='#905034';c.font='26px monospace';
  c.fillText('train.sectools.tw/bento/make/',48,1176);
}
