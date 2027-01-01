// Japanese platform wayfinding. Original canvas artwork; no external textures.
// Neighbours follow the simulation's stopping pattern, including the longer JY run.
const readings={
  '東京':'とうきょう','神田':'かんだ','秋葉原':'あきはばら','御徒町':'おかちまち',
  '上野':'うえの','鶯谷':'うぐいすだに','日暮里':'にっぽり','西日暮里':'にしにっぽり',
  '田端':'たばた','駒込':'こまごめ','御茶ノ水':'おちゃのみず','四ツ谷':'よつや',
  '新宿':'しんじゅく','新木場':'しんきば','葛西臨海公園':'かさいりんかいこうえん',
  '舞浜':'まいはま','新浦安':'しんうらやす','市川塩浜':'いちかわしおはま',
  '京急蒲田':'けいきゅうかまた','糀谷':'こうじや','大鳥居':'おおとりい',
  '穴守稲荷':'あなもりいなり','天空橋':'てんくうばし','羽田空港第3ターミナル':'はねだくうこうだいさんターミナル',
  '羽田空港第1・第2ターミナル':'はねだくうこうだいいち・だいにターミナル',
  '品川':'しながわ','北品川':'きたしながわ','新馬場':'しんばんば',
  '青物横丁':'あおものよこちょう','鮫洲':'さめず','立会川':'たちあいがわ',
};
const typeface='"Hiragino Sans","Yu Gothic","Noto Sans JP","Noto Sans CJK JP",sans-serif';
const ink='#15202a';
function sign(c,w,h,st,previous,next,forward){
  const kk=st.no?.startsWith('KK'),central=!st.no;
  const line=kk?'#127fa9':central?'#ed6e28':({JY:'#84b83f',JE:'#b4264b',JC:'#ed6924'})[st.no.slice(0,2)];
  const paper=kk?'#0c359e':'#f5f7ee',fg=kk?'#ffffff':ink;
  const rect=(x,y,width,height,color)=>{c.fillStyle=color;c.fillRect(x,y,width,height);};
  const text=(value,x,y,px,max,color=fg,align='center',weight=700)=>{
    c.font=weight+' '+px+'px '+typeface;c.fillStyle=color;c.textAlign=align;
    c.fillText(value,x,y,max);
  };
  c.textBaseline='middle';
  rect(0,0,w,h,'#182129');
  const back=c.createLinearGradient(0,6,0,h-6);
  [kk?'#061958':'#b1b8b6',paper,kk?'#0e40ba':'#fffef7',paper,kk?'#071e6b':'#a5afb1']
    .forEach((v,i)=>back.addColorStop([0,.073,.55,.92,1][i],v));
  rect(6,6,w-12,h-12,back);
  const center=w/2;
  const short=st.ja.length===2;
  const title=short?st.ja.split('').join('　'):st.ja;
  const code=st.no?.slice(2);
  function roundel(x,y,r,n){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle='#e9fafb';c.fill();
    c.lineWidth=4;c.strokeStyle='#22afd0';c.stroke();
    text('KK',x,y-r*.41,r*.62,r*1.4,ink);text(n,x,y+r*.33,r*1.02,r*1.43,ink);
  }
  if(kk){
    roundel(105,101,51,code);
    text(readings[st.ja],center+28,31,26,640);
    text(title,center+28,94,short?85:71,620);
    text(st.en,center+28,154,35,674);
    rect(6,182,w-12,10,'#56deee');
    if(next){
      c.save();c.translate(center,224);c.scale(forward,1);
      c.strokeStyle='#fff';c.lineWidth=6;c.beginPath();
      c.moveTo(-30,0);c.lineTo(30,0);c.moveTo(11,-18);c.lineTo(30,0);c.lineTo(11,18);c.stroke();c.restore();
    }
  }else{
    if(!central){
      const x=short?207:94;
      c.beginPath();c.roundRect(x-46,26,92,92,15);
      c.strokeStyle=line;c.lineWidth=11;c.stroke();
      text(st.no.slice(0,2),x,53,29,68);text(code,x,91,49,75);
    }
    text(title,center,62,short?87:73,central?740:566);
    text(readings[st.ja],center,125,31,560);
    text(st.en,center,229,36,340);
    const band=central?line:'#198456',dir=next?forward:previous?-forward:1;
    c.save();c.translate(center,0);c.scale(dir,1);
    c.fillStyle=band;c.beginPath();c.moveTo(6-center,151);c.lineTo(center-43,151);
    c.lineTo(center-10,176);c.lineTo(center-43,201);c.lineTo(6-center,201);c.fill();
    if(!central)rect(-25,151,50,50,line);
    c.restore();
  }
  for(const [other,d] of [[previous,-forward],[next,forward]]){
    if(!other)continue;
    const right=d>0,align=right?'right':'left';
    if(kk){
      const x=right?w-36:36;
      if(other.no)roundel(x-d*258,224,23,other.no.slice(2));
      text(other.ja,x,211,24,225,fg,align);
      text(other.en,x,237,19,225,fg,align);
    }else{
      const x=right?w-56:56;
      text(other.ja,x,176,33,244,'#ffffff',align);
      text(other.en,x,228,25,213,ink,align,600);
    }
  }
}

// Raised dots and an inboard rib are drawn as relief in one repeating strip.
// Lay out from the track towards the interior on either platform face.
function warningBlocks(c,w,h){
  const rect=(x,y,a,b,col)=>{c.fillStyle=col;c.fillRect(x,y,a,b);};
  rect(0,0,w,h,'#675743');
  for(let n=0;n<4;n++){
    const v=n*h/4;
    rect(2,v+2,w-4,h/4-4,['#eec053','#efc754','#efc460','#efc452'][n]);
    rect(3,v+2,w-5,2,'#ffe492');
    rect(3,v+124,w-5,2,'#ba802f');
    for(let i=0;i<5;i++)for(let j=0;j<5;j++){
      const x=13+i*25,y=v+13+j*25;
      for(const [dy,r,color] of [[2.8,5.8,'#ae752f'],[-.5,5.4,'#fff3b0'],[1,4.6,'#efbc44']]){
        c.fillStyle=color;c.beginPath();c.arc(x,y+dy,r,0,2*Math.PI);c.fill();
      }
    }
    rect(139,v+8,10,114,'#ba8939');
    rect(137,v+6,10,114,'#fff0a3');
    rect(139,v+8,7,111,'#eab342');
  }
  for(let i=0;i<1100;i++)rect(w*rnd(i+212),h*rnd(i+916),1,1.6,i%2?'#663b1959':'#fff2bb88');
}

// A shallow perforated panel inside the existing end rails. Draw the small
// vertical bars into a cutout map rather than instancing a post for every rib.
function serviceScreen(c,w,h){
  const rect=(x,y,a,b,col)=>{c.fillStyle=col;c.fillRect(x,y,a,b);};
  const bright=BULLET?'#d4dad9':'#a3b1b1';
  for(let x=0;x<w;x+=16){
    rect(x,0,5,h,'#445158');rect(x+1,0,2,h,bright);
  }
  for(const [top,height] of [[0,8],[h-24,24]]){
    rect(0,top,w,height,'#47565d');rect(0,top,w,3,bright);
  }
  // Offset the plate so the short handrail at the end of the deck does
  // not cut across the lettering when the driver stops at the marker.
  const x=w*.3;
  rect(x-72,33,144,76,'#262e31');rect(x-70,35,140,72,'#eae9db');
  rect(x-68,38,136,43,'#b62922');
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='white';
  c.font='bold 28px '+typeface;c.fillText('立入禁止',x,60,125);
  c.fillStyle=ink;c.font='bold 16px '+typeface;c.fillText('KEEP OUT',x,94,125);
}

function columnName(c,w,h,st){
  const kk=st.no?.startsWith('KK');
  const band=BULLET?'#ef7521':kk?'#54bde2':'#167755';
  const name=readings[st.ja]||st.ja;
  const spacing=Math.min(82,412/name.length);
  c.fillStyle='#243540';c.fillRect(0,0,w,h);
  c.fillStyle=kk?'#173e88':'#e8ebe2';c.fillRect(5,5,w-10,h-10);
  c.fillStyle=band;c.fillRect(5,h-62,w-10,57);
  c.fillStyle=kk?'white':ink;c.textAlign='center';c.textBaseline='middle';
  c.font='bold '+Math.min(74,spacing*.97)+'px '+typeface;
  for(let i=0;i<name.length;i++)c.fillText(name[i],w/2,225+(i-(name.length-1)*.5)*spacing);
  c.fillStyle=kk?ink:'white';c.font='bold 35px '+typeface;
  c.fillText(st.no||st.en,w/2,h-31,w-19);
}

function platformDetails(T,tex){
  const face=new T.PlaneGeometry(1,1);
  const surface=(map,glow=0x444548)=>new T.MeshLambertMaterial({map,emissiveMap:map,emissive:glow});
  const footprint=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const soft=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:tex(64,64,c=>{
    const g=c.createRadialGradient(32,32,6,32,32,32);
    g.addColorStop(0,'#09111bc7');g.addColorStop(.42,'#101b2863');g.addColorStop(1,'#0e1b2600');
    c.fillStyle=g;c.fillRect(0,0,64,64);
  })});
  const stop=surface(tex(128,144,c=>{
    c.fillStyle='#edece0';c.fillRect(0,0,128,144);
    c.fillStyle='#cb291f';c.fillRect(0,0,128,47);
    c.textAlign='center';c.fillStyle='white';c.font='900 39px '+typeface;c.fillText('STOP',64,39,112);
    c.fillStyle='#282a2d';c.font='bold 24px '+typeface;c.fillText('非常停止',64,75,115);
    c.fillStyle='#cb291f';c.fillRect(54,85,20,28);
    c.beginPath();c.moveTo(36,107);c.lineTo(92,107);c.lineTo(64,137);c.fill();
  }));
  const blocks=surface(tex(160,512,warningBlocks,true));
  const screen=surface(tex(1024,160,serviceScreen));
  screen.alphaTest=.34;
  screen.name='jp-end-screen';blocks.name='jp-inboard-rib';
  return ({st,box,lamp,ribbon,mid,far,canopy:start,batch})=>{
    const island=st.plat==='I',a=platformEntry(st),b=platformEnd(st);
    const labels=[],screens=[],buttons=[],contact=[];
    const baseShade=(s,lat,sx=1.66,sz=1.66)=>contact.push({s,lat,h:PT+.025,sx,sz});
    const name=surface(tex(128,512,(c,w,h)=>columnName(c,w,h,st)),0x686968);
    name.name='jp-pillar-'+(st.no||st.en);
    const edge=(base,side)=>{
      ribbon(a,b,2,[[base+side*2.25,PT+.022],[base+side*2.625,PT+.022]],blocks,{u:1/.375,v:1/1.2});
    };
    edge(0,island?1:-1);
    if(island)edge(mid*2,-1);
    else if(far)edge(LOOP_LAT,1);
    for(const x of far?[mid,LOOP_LAT+5.5]:[mid]){
      const other=x!==mid,d=x<0?1:-1;
      const center=island?6.65:other?LOOP_LAT+5.58:-5.58;
      const z=st.pos+(island?24.4:24.5);
      screens.push({s:z-.044,lat:center,h:PT+.57,sx:island?8.62:6.39,sy:1.015});
      const pillar=(s,lat)=>{
        const side=lat<0?1:-1;
        const mount=BULLET&&st.pos&&s<=st.pos-14?.343:.196;
        baseShade(s,lat);
        labels.push({s,lat:lat+side*(mount+.036),h:PT+1.64,sx:.282,sy:1.23,ry:side*Math.PI/2});
        box(s,lat+side*mount,PT+1.64,.052,1.27,.306,0x565e60);
      };
      // The opposite platform has an independent spacing for its columns.
      for(let s=start+(other?6:4);s<=st.pos-14;s+=other?11:island?10:12){
        if(island&&Math.abs(s-(st.pos-PL*.52))<10)continue;
        pillar(s,x);
      }
      if(!other){
        const front=island?6.65:-5.45;
        pillar(st.pos-6,front);
        for(const z of [5,17])baseShade(st.pos+z,front);
        baseShade(st.pos+7.6,front-d*.5,1.48,3.87);
      }else baseShade(st.pos+10,LOOP_LAT+5.85,1.48,3.87);
      if(!island)baseShade(st.pos+18.7,x-d*1.21,2.2,1.67);
      // The press box sits on the end column. The track and the gangway to
      // the front of the platform remain clear, even on a curved approach.
      const post=other?start+6+11*Math.floor((st.pos+20-start-6)/11):st.pos+17;
      const xx=other?x:island?6.65:-5.45;
      box(post-.153,xx,PT+1.18,.35,1.35,.169,0xb8b9b0);
      box(post-.243,xx,PT+1.52,.312,.39,.087,0xbd311f);
      buttons.push({s:post-.29,lat:xx,h:PT+1.53,sx:.258,sy:.296});
      box(post-.255,xx,PT+1.16,.243,.311,.14,0xe79b21);
      box(post-.332,xx,PT+1.18,.138,.139,.03,0x691f1b);
      box(post-.358,xx,PT+1.18,.09,.09,.047,0xc82a21);
      box(post-.235,xx-d*.11,PT+2.31,.044,1.15,.048,0x626c73);
      for(const y of [.14,.42])box(post,xx,PT+y,.517,.057,.531,0x747d80);
    }
    if(BULLET){
      bulletGallery({st,box,ribbon,tex,T,lamp,labels,batch,face,surface,mid,start});
      for(let s=st.pos-412;s<st.pos+45;s+=12)baseShade(s,-10.4,2.12,2.12);
    }
    batch(footprint,soft,contact,92);
    batch(face,stop,buttons,120);
    batch(face,screen,screens,195);
    batch(face,name,labels,145);
  };
}

export function makeStops(T,tex){
  const details=platformDetails(T,tex);
  const signs=new Map();
  function nameplate(st){
    if(!signs.has(st)){
      const i=STATIONS.indexOf(st);
      let prev=STATIONS[i-1],next=STATIONS[i+1];
      if(st.no==='JY01')prev={ja:'有楽町',en:'Yūrakuchō'};
      if(!next&&st.no==='JY07')next={ja:'西日暮里',en:'Nishi-Nippori'};
      const map=tex(896,264,(c,w,h)=>sign(c,w,h,st,prev,next,platformRight(st)?-1:1));
      map.name='kanto-sign-'+(st.no||st.en);
      signs.set(st,map);
    }
    return signs.get(st);
  }
  const shade=tex(128,128,(c,w,h)=>{
    const a=c.createLinearGradient(0,0,w,0);
    for(const [t,color] of [[0,'#15233000'],[.16,'#19243132'],[.5,'#0d172856'],[.84,'#19243132'],[1,'#15233000']])
      a.addColorStop(t,color);
    c.fillStyle=a;c.fillRect(0,0,w,h);
  },true);
  const shadow=new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false});
  // Wayfinding across the tracks must not advertise our direction of travel.
  const guide=tex(640,188,c=>{
    c.fillStyle='#152232';c.fillRect(0,0,640,188);
    c.fillStyle='#ffca26';c.fillRect(7,7,313,174);
    c.textBaseline='middle';c.textAlign='center';
    for(const [x,top,sub,col] of [[163,'出口','Exit',ink],[480,'改札口','Ticket gates','#fff']]){
      c.fillStyle=col;c.font='700 72px '+typeface;c.fillText(top,x,66,256);
      c.font='600 36px '+typeface;c.fillText(sub,x,143,256);
    }
  });
  const exit=new T.MeshBasicMaterial({map:guide,toneMapped:false});
  const roof=new T.MeshLambertMaterial({color:0x737e81,emissive:0x111416});
  // Fluorescent spill on canopy fittings. One uniform for the line instead of
  // a point light per bay. Preserve the paint colour and the beam undersides.
  const fittings=new T.MeshLambertMaterial(),spill={value:0};
  fittings.onBeforeCompile=shader=>{
    shader.uniforms.shelterLight=spill;
    shader.fragmentShader='uniform float shelterLight;\n'+shader.fragmentShader.replace(
      '#include <output_fragment>',
      'outgoingLight+=diffuseColor.rgb*vec3(.91,.98,1.)*shelterLight;\n#include <output_fragment>');
  };
  fittings.customProgramCacheKey=()=>'kanto-canopy';
  const lighting=lamps=>{spill.value=.034+.29*Math.min(1,lamps/1.45);};
  return {nameplate,illustrate,exit,fittings,lighting,canopy:args=>{
    canopy(args,shadow);
    details(args);
    if(args.st.no==='KK01')shinagawaHall(args,roof,T,tex);
  }};
}

// Small original travel prints for the lightboxes. Paint once per station.
function illustrate(c,st,index){
  const route=ROUTE.key,s=st.ja;
  let seed=[...s].reduce((n,ch)=>Math.imul(n,31)+ch.charCodeAt(0),17);
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const palace=s==='東京',plane=s.startsWith('羽田空港'),park=/上野|鶯谷|駒込|四ツ谷/.test(s);
  const bridge=s==='御茶ノ水',wheel=s==='葛西臨海公園',torii=/穴守|大鳥居|天空橋|新馬場/.test(s);
  const bay=route==='keiyo'||bridge||plane||s==='品川'&&route==='shinkansen';
  const night=/秋葉原|新宿|市川塩浜|舞浜/.test(s);
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const circle=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();};
  const line=(a,b,x,y,width,color)=>{
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke();
  };
  const poly=(col,...p)=>{
    c.fillStyle=col;c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fill();
  };
  c.save();c.beginPath();c.rect(0,0,360,360);c.clip();
  const sky=c.createLinearGradient(0,0,0,243);
  sky.addColorStop(0,night?'#252750':plane?'#244f83':'#3b94ad');
  sky.addColorStop(.64,night?'#cf6f6e':plane?'#ffa25b':'#bee3da');
  sky.addColorStop(1,'#ffdc8c');
  rect(0,0,360,360,sky);
  circle(index%2?89:271,103,44,'#fff2c1');
  for(let i=0;i<36;i++)rect(rand()*400-40,rand()*124+35,12+rand()*80,rand()*4,'#fff3dd59');
  for(let layer=0;layer<2;layer++){
    for(let x=-10;x<360;){
      const w=16+rand()*39,y=228-rand()*(layer?96:138)*(park?.42:1);
      const wall=(layer?['#435971','#3e5266','#5c7883']:['#84a4b1','#9eaeb2','#90adaf'])[Math.floor(rand()*3)];
      rect(x,y,w,380-y,wall);rect(x+w*.74,y,w*.26,380-y,'#071e3654');
      rect(x+3,y-6,w*.41,6,wall);rect(x+7,y-16,1,12,wall);
      for(let u=x+3;u<x+w-3;u+=6)for(let v=y+6;v<240;v+=9)
        rect(u,v,3,4,night&&rand()<.33?'#ffce7e':'#03244259');
      x+=w+2;
    }
  }
  if(bay){
    const water=c.createLinearGradient(0,234,0,360);
    water.addColorStop(0,night?'#5d6181':'#5296aa');water.addColorStop(1,'#183952');
    rect(0,235,360,130,water);
    for(let i=0;i<140;i++)rect(rand()*360,236+rand()*124,rand()*28,1+rand()*2,rand()<.4?'#ffe49a78':'#4598af70');
  }
  if(palace){
    // Marunouchi facade with the gable, flanking wings and slate-roofed dome.
    rect(0,185,360,140,'#a84c39');
    for(const y of [181,195,232,273,312])rect(0,y,360,6,'#efd5ac');
    for(let x=4;x<360;x+=22){
      rect(x,185,4,125,'#f8deba');
      for(let y=204;y<305;y+=40){rect(x+8,y,10,23,'#373646');rect(x+12,y,1,23,'#d1a578');}
    }
    rect(111,151,138,166,'#8c3e30');
    circle(180,152,65,'#2a4050');rect(174,71,12,27,'#243647');rect(179,44,2,33,'#203645');
    for(let j=-2;j<=2;j++)line(180+4*j,94,180+j*28,143,3,'#577074');
    for(const x of [108,137,220,249]){
      rect(x-5,141,10,174,'#d49974');rect(x-9,139,18,11,'#ffe4b4');
      for(let j=0;j<9;j++)rect(x-6,160+j*17,12,4,'#f9e1bb');
    }
    for(const j of [173,221,280]){
      circle(180,j,25,'#f8dcad');rect(155,j,50,32,'#f8dcad');
      circle(180,j,19,'#263849');rect(161,j,38,32,'#263849');rect(179,j-20,2,51,'#fff2ce');
      rect(160,j,40,2,'#fff2ce');
    }
    for(const y of [139,200,253,313])rect(100,y,160,7,'#f7d7ad');
    rect(0,320,360,40,'#403a46');
    for(let j=0;j<32;j++)rect(rand()*360,325+rand()*34,rand()*82,1.6,'#d6915970');
  }else if(plane){
    c.save();c.translate(168,103);c.rotate(-.29);
    poly('#15324a',-138,1,-153,-35,-134,-35,-101,-6,79,-10,113,-7,138,0,110,6,-95,10);
    for(const d of [-1,1]){
      poly('#15324a',-59,d*4,-92,d*78,-78,d*78,27,d*4);
      rect(-39,d*39,26,9,'#15324a');
    }
    c.restore();rect(269,189,12,53,'#d8c1a0');rect(260,172,30,20,'#243847');
    rect(256,170,38,4,'#ecba70');rect(274,147,2,23,ink);
  }else if(wheel){
    for(const d of [-1,1])line(176,137,176+d*47,244,9,'#c5e3dc');
    for(let i=0;i<40;i++){
      const a=i*Math.PI/20,x=176+105*Math.cos(a),y=137+105*Math.sin(a);
      line(176,137,x,y,1.2,'#ebf5e1');circle(x,y,5,i%2?'#a32725':'#e47a30');
    }
    circle(176,137,10,'#eff5cf');
  }else if(bridge){
    c.strokeStyle='#214c4e';c.lineWidth=20;c.beginPath();c.arc(180,330,185,Math.PI,2*Math.PI);c.stroke();
    rect(0,122,360,16,'#224d4f');
    for(let x=0;x<360;x+=11)rect(x,103,3,21,'#36484b');
    rect(0,103,360,3,'#213738');rect(0,227,360,9,'#243c49');
    rect(66,200,199,27,'#ce3335');for(let x=70;x<254;x+=16)rect(x,203,12,10,ink);
  }else if(torii||park){
    rect(0,251,360,115,'#385641');
    poly('#d2a769',155,243,199,243,295,360,65,360);
    for(let i=0;i<140;i++)circle(rand()*360,144+rand()*109,rand()*21+4,['#446440','#2f5840','#798838'][i%3]);
    if(torii){
      for(const x of [98,262]){rect(x,99,20,197,'#a53323');rect(x,266,20,34,ink);}
      rect(50,137,260,13,'#ca4428');rect(75,82,210,25,'#d04629');
      poly('#132c31',38,56,105,68,260,68,322,56,306,81,52,81);
      rect(169,89,22,48,'#e9b863');rect(172,92,16,42,ink);
    }
  }else if(!bay){
    // An elevated local train, seen between buildings and wires.
    const stripe=route==='keikyu'||route==='haneda'?'#bd2029':route==='chuo'?'#e9671c':'#91ba38';
    c.save();c.translate(-18,212);c.rotate(-.108);
    rect(0,47,440,120,'#273b48');rect(0,47,440,17,'#506274');
    for(let a=0;a<5;a++){
      const x=103*a;rect(x,0,101,43,'#e7e5d9');rect(x,29,101,10,stripe);
      for(let j=0;j<6;j++)rect(x+4+j*16,6,12,18,'#253647');
      rect(x+6,44,18,4,ink);rect(x+74,44,18,4,ink);
    }
    for(let x=72;x<408;x+=143){rect(x,-75,5,130,'#27353c');line(x,-73,x+38,-46,3,ink);}
    rect(0,-46,420,2,ink);rect(0,-29,420,2,ink);c.restore();
  }
  if(park||palace||bridge||torii){
    for(const side of [0,360])for(let j=0;j<84;j++)
      circle(side+(rand()-.5)*135,rand()*190+96,5+rand()*16,
        park?['#c06465','#e9a994','#f2d1b4'][j%3]:['#354b3c','#3f6951','#69814c'][j%3]);
  }
  for(let j=0;j<3400;j++)rect(rand()*360,rand()*360,1,1,j%2?'#fdf7de42':'#202c3636');
  c.restore();
}

// Existing station geometry supplies the deck and roof. The steelwork follows
// its post spacing, using the renderer's culled batches instead of per-part draws.
function canopy({st,mid,box,lamp,ribbon,tone,far,canopy:start},shadow){
  const island=st.plat==='I',end=st.pos+21,span=island?8.8:6.4;
  const steel=BULLET?0x939ea4:JR_CITY||KY?0x9b9e94:0x687582;
  const dark=0x414c50,edge=0xc6c9c0;
  const top=PT+(island?3.55:3.32);
  const cols=far?[mid,LOOP_LAT+5.5]:[mid];
  for(const x of cols){
    const face=x<0?1:-1;
    const lip=x+face*(span/2-.05);
    const sideA=x-span*.5,sideB=x+span*.5;
    // The apron is evenly lit in low-quality mode. Feather the canopy shade
    // across its width, leaving the tactile strip and the gap to the train clear.
    ribbon(start,end,4,[[sideA,PT+.019],[sideB,PT+.019]],shadow,
      {u:1/span,v:.066,receive:false});
    const member=(s,lat,y,w,h,d,col)=>box(st.pos+s,lat,top+y,w,h,d,col);
    for(const s of [-6,5,17]){
      // Column cap, inspection plate, conduit and weathered post foot.
      member(s,x,-.39,.51,.095,.48,edge);
      member(s,x+face*.19,-1.26,.08,1.84,.07,steel);
      member(s,x+face*.19,-2.26,.15,.23,.13,edge);
      member(s,x,-.86,.34,.049,.4,edge);
      for(const u of [-1,1]){
        member(s+u*.21,x,-1.66,.38,3.11,.039,steel);
        member(s,x+u*(span*.5-.21),-.19,.16,.32,.26,steel);
        member(s,x+u*1.45,-.36,1.38,.075,.165,edge);
      }
      // Mark the side of a column facing the track. Keep the stop board clear.
      member(s,x+face*.202,-1.71,.045,.47,.29,0xe8dfcc);
      member(s,x+face*.237,-1.58,.043,.14,.27,0xa6291e);
      member(s,x+face*.25,-1.76,.045,.125,.126,0xf9b930);
    }
    for(const d of island?[-1,1]:[face]){
      const rim=x+d*(span/2-.05);
      for(const [dx,y,w,h,col] of [[.15,.3,.08,.06,edge],[.145,.035,.072,.11,dark],
        [.152,-.05,.083,.035,steel],[-.29,-.15,.22,.08,dark],[-.62,-.14,.085,.087,edge],
        [-.77,-.14,.08,.084,steel],[-1.18,-.12,.19,.13,dark]]){
        member(5.5,rim+d*dx,y,w,h,31,col);
      }
      for(let dz=-9;dz<20;dz+=3.7){
        member(dz,rim-d*.69,-.231,1.3,.06,.07,steel);
        member(dz,rim-d*1.18,-.2,.24,.09,2.83,edge);
        lamp(st.pos+dz,rim-d*1.18,top-.257,.18,.04,2.74,0xfff7dc);
      }
    }
    // Glancing highlights on the end girder and a row of vertical web stiffeners.
    for(const dy of [-.29,.14])member(20.76,x,dy,span,.055,.24,edge);
    member(20.76,x,-.07,span,.38,.088,steel);
    for(let i=0;i<=8;i++)member(20.76,x+(i/8-.5)*(span-.13),-.07,.043,.38,.209,dark);
    // Drainpipe tight against the platform column, with two mounting collars.
    member(17,x-face*.24,-1.74,.126,3.32,.126,dark);
    for(const y of [-2.87,-.92])member(17,x-face*.24,y,.16,.082,.16,edge);
    // Relay cabinet and a short safety rail behind it, clear of the tactile paving.
    if(!island){
      const body=x-face*1.21;
      box(st.pos+18.7,body,PT+.125,1.33,.25,.85,0x797e79);
      box(st.pos+18.7,body,PT+.98,1.16,1.52,.74,0xe1e0d2);
      box(st.pos+18.7,body,PT+1.76,1.24,.084,.82,0x798789);
      box(st.pos+18.32,body,PT+.99,.025,1.49,.025,dark);
      for(const d of [-1,1]){
        box(st.pos+18.31,body+d*.075,PT+.98,.03,.16,.06,dark);
        for(let j=0;j<4;j++) box(st.pos+18.31,body+d*.285,PT+1.39+j*.055,.34,.018,.032,0x526064);
      }
      box(st.pos+19,x+face*.56,PT+.46,.085,.92,.08,0xd6ad53);
      box(st.pos+21.64,x+face*.56,PT+.91,.085,.08,5.36,0xd6ad53);
      box(st.pos+24.28,x+face*.56,PT+.46,.085,.92,.08,0xd6ad53);
    }
    // Cable trays run parallel to the platform. Continue them through bends
    // as short track-aligned lengths rather than a single straight extrusion.
    for(let s=start+2.5;s<=st.pos-12.5;s+=5){
      box(s,lip-face*.42,top-.104,.22,.16,5.035,dark);
      box(s,lip-face*.42,top-.196,.25,.041,5.035,steel);
      box(s,lip-face*.82,top-.116,.066,.076,5.035,edge);
      box(s,lip-face*.61,top-.239,.73,.07,.065,steel);
    }
    for(let s=start+4;s<st.pos-16;s+=island?10:12){
      if(island&&Math.abs(s-(st.pos-PL*.52))<10)continue;
      box(s,x,PT+.54,.363,.047,.363,edge);
      box(s,x+face*.176,PT+2.1,.044,.51,.21,0xf3eedc);
      box(s,x+face*.209,PT+2.24,.029,.162,.193,tone);
      box(s,x,top-.34,span-.2,.044,.28,steel);
      box(s,x,top-.21,.55,.38,.31,steel);
    }
  }
}

// Shinagawa before the station relocation. A longitudinal skylight and the
// open web of the trainshed distinguish the terminal from the local stops.
function shinagawaHall({st,box,ribbon,lamp},roof,T,tex){
  const start=platformEntry(st)+4,end=platformEnd(st)-2,mid=LOOP_LAT/2;
  const iron=0x586165,trim=0xb4b9b3;
  // Keikyu Shinagawa's ridge is glazed, with transverse joints following
  // the roof bays. Mipmaps soften the thin bars at the vanishing point.
  const wired=tex(256,512,(c,w,h)=>{
    c.fillStyle='#c9e0dfab';c.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=16){
      c.fillStyle='#eef8f82f';c.fillRect(0,y,w,2);
    }
    for(let y=0;y<h;y+=128){
      c.fillStyle='#475259';c.fillRect(0,y,w,7);
      c.fillStyle='#ced3ce';c.fillRect(0,y,w,2);
    }
    for(let x=0;x<w;x+=64){
      c.fillStyle='#556266';c.fillRect(x,0,5,h);
      c.fillStyle='#cfdbde';c.fillRect(x,0,1.6,h);
    }
  },true);
  const glass=new T.MeshLambertMaterial({map:wired,emissiveMap:wired,emissive:0x7e8688,
    transparent:true,depthWrite:false});
  ribbon(start,end,4,[[mid-1.43,10.914],[mid+1.43,10.914]],glass,{u:1/2.86,v:.2});
  for(const side of [-1,1]){
    const a=mid+side*1.34,b=mid+side*10.86;
    ribbon(start,end,3,[[a,10.28],[b,8.24],[b,8.42],[a,10.46]],roof,
      {closed:true,caps:true,cast:true});
    ribbon(start,end,3,[[a,10.25],[a,10.84],[a+.09,10.84],[a+.09,10.25]],roof,{closed:true});
  }
  for(let s=end-.23;s>start;s-=10){
    box(s,mid,8.04,21.72,.21,.19,iron);
    for(const d of [-1,1]){
      const x=mid+7.39*d;
      box(s,x,6.8,.28,3.4,.3,trim);
      box(s,x-d*1.18,7.11,2.97,.17,.17,iron,-d*.66);
      box(s,mid+5.39*d,9.35,11.18,.2,.28,trim,-d*.21);
      // Every diagonal ends exactly on a chord, including at the ridge.
      for(let j=0;j<6;j++){
        const t=1.42*j+.71,y=2.46-(t+(j%2?.71:-.71))*Math.tan(.21);
        box(s,mid+t*d,8.04+y*.5,Math.hypot(1.42,y),.108,.132,iron,d*(j%2?1:-1)*Math.atan2(y,1.42));
      }
      if(s-10>start){
        box(s-5,mid+5.58*d,8.21,.22,.16,10.1,iron);
        lamp(s-5,mid+5.58*d,8.105,.13,.065,9.7,0xfff2cc);
      }
    }
    box(s,mid,10.84,2.93,.13,.15,trim);
  }
}

// The non-playable platform on the left of the two Shinkansen stations is
// a separate structure. Tie its canopy to the existing 12 m column grid.
function bulletGallery({st,box,lamp,tex,T,ribbon,labels,batch,face,surface,mid,start}){
  const steel=0x71818a,trim=0xcbd0c9,navy=0x354960;
  // A direction board, not a fabricated real-time departure board. The
  // opposite face of this simplified island is an up train to Tokyo.
  const boards=[],jackets=[];
  const guide=surface(tex(768,192,(c,w,h)=>{
    c.fillStyle='#192239';c.fillRect(0,0,w,h);c.fillStyle='#404c64';c.fillRect(0,0,w,57);
    c.fillStyle='#f97c26';c.fillRect(0,0,15,h);
    c.textBaseline='middle';c.fillStyle='#fcfff5';c.font='bold 39px '+typeface;
    c.fillText('東海道新幹線',34,30);c.font='600 29px '+typeface;
    c.fillText('Tokaido Shinkansen',382,29);
    c.fillStyle='#ffda76';c.font='bold 56px '+typeface;c.fillText('名古屋・新大阪方面',34,100);
    c.fillStyle='#f6fbff';c.font='600 36px '+typeface;c.fillText('for Nagoya and Shin-Osaka',35,156);
  }),0xced6e5);
  for(let s=st.pos-393;s<st.pos-14;s+=50){
    const x=mid-2.26;
    for(const d of [-1,1])box(s,x+d*1.17,4.83,.061,.58,.064,steel);
    box(s,x,4.19,3.42,.89,.195,0x191e28);
    for(const d of [-1,1])boards.push({s:s+d*.105,lat:x,h:4.19,sx:3.32,sy:.828,ry:d<0?0:Math.PI});
    // Camera housing under the eave, aimed along the door line.
    const cam=x-1.59;
    box(s-2.5,cam,4.89,.059,.46,.065,trim);
    box(s-2.5,cam,4.59,.184,.18,.39,trim,0,-.35);
    box(s-2.68,cam,4.52,.113,.118,.084,0x263238,0,-.35);
  }
  batch(face,guide,boards,180);
  if(st.pos){
    for(let s=start+4;s<=st.pos-14;s+=10){
      if(Math.abs(s-(st.pos-PL*.52))<10)continue;
      for(const [h,r,sy,c] of [[2.07,.338,.78,0xb0afaa],[2.43,.35,.064,0x828990],
          [3.59,.335,2.25,0xe9e5d6],[4.8,.362,.204,trim]]){
        jackets.push({s,lat:mid,h,sx:r,sz:r,sy,c});
      }
    }
    batch(new T.CylinderGeometry(1,1,1,12),new T.MeshLambertMaterial(),jackets,136);
  }
  if(st.pos===0){
    const windows=tex(128,768,(c,w,h)=>{
      // Local u goes from the sill up to the lintel, v runs along the track.
      const g=c.createLinearGradient(0,0,w,0);
      for(const [k,v] of [[0,'#233746'],[.32,'#475465'],[.85,'#899ba2'],[1,'#2b3942']])g.addColorStop(k,v);
      c.fillStyle=g;c.fillRect(0,0,w,h);
      for(let i=0;i<23;i++){
        const x=32+rnd(i+43)*46,y=rnd(i+56)*h;
        c.fillStyle='#0b1e323f';c.fillRect(0,y,x,13+rnd(i+91)*71);
        c.fillStyle='#dce0c13c';c.fillRect(x-7,y,2,23);
      }
      for(let k=0;k<6;k++){
        c.fillStyle='#d4efff24';c.beginPath();
        c.moveTo(w,k*128+8);c.lineTo(w,k*128+46);c.lineTo(0,k*128+124);c.lineTo(0,k*128+89);c.fill();
      }
      c.fillStyle='#31434f';c.fillRect(96,0,4,h);c.fillStyle='#cecfbf';c.fillRect(99,0,1.5,h);
    },true);
    ribbon(-417,37,3,[[-14.5,3.12],[-14.5,4.95]],new T.MeshLambertMaterial({
      map:windows,emissiveMap:windows,emissive:0x606777
    }),{u:1/1.83,v:1/12});
  }
  for(let z=-412;z<45;z+=12){
    const s=st.pos+z,x=-10.4;
    for(const d of [-1,1]){
      box(s,x+d*.91,5.62,2.35,.14,.21,steel,d*.57);
      box(s,x+d*3.86,6.39,.14,.32,12.07,navy);
      box(s,x+d*3.86,6.19,.21,.067,12.07,trim);
    }
    box(s,x,2.01,.63,.72,.66,navy);
    box(s,x,2.43,.65,.13,.68,trim);
    box(s,x+.27,3.58,.083,1.39,.37,navy);
    labels.push({s,lat:x+.32,h:3.58,sx:.33,sy:1.35,ry:Math.PI/2});
    box(s,x,4.53,.57,.08,.57,trim);
    box(s,x,6.04,.92,.33,.63,steel);
    // Additional narrow fixtures below the inner purlin. The outer side
    // is open at Shinagawa, sheltered by the trainshed wall in Tokyo.
    for(let k=-4;k<=4;k+=4){
      box(s+k,x-2.02,6.19,.32,.155,3.51,steel);
      lamp(s+k,x-2.02,6.1,.22,.038,3.34,0xf9f4df);
    }
    if(st.pos===0){
      box(s,x-4.2,3.72,.14,4.23,12.04,0x747f80);
      box(s,x-4.11,2.34,.072,1.35,12.04,0xadaba6);
      for(const y of [3.1,4.95,5.66])box(s,x-4.09,y,.091,.11,12.04,trim);
      for(let n=-5;n<=5;n+=2)box(s+n,x-4.09,4.03,.1,1.85,.09,trim);
    }else{
      for(let n=-6;n<6;n+=3)box(s+n,x-4.22,2.24,.067,1.16,.089,steel);
      for(const y of [1.87,2.37,2.78])box(s,x-4.22,y,.083,.065,12.05,steel);
    }
  }
}
