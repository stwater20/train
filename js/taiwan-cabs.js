// Taipei Metro route indicators, separate from the blue stripe on the body.
function taipeiIndicator(line){
  return ({r22a:'#fa8b95',g:'#69d5a9',g03a:'#84c78b',o:'#ffac33',bl:'#4d9bf9'})[line]||'#ec475e';
}

// Normalized 384 × 384 cab ends. The lamp housings stay on both ends,
// but only the leading end shows white and the trailing end shows red.
function paintTaiwanCab({x,W,H,key,metro,tail,rect,led,display,emit=()=>{},signs,link}){
  const paint={
    emu500:local500, emu900:local900,
    c301:taipei, c321:taipei, c371:taipei, c381:taipei, c370:wenhu,
    ap1000:airport, ap2000:airport, danhai:tram, ankeng:tram, urbos:kaohsiung,
    medium:metro==='lb'?sanying:circular
  }[key];
  if(!paint)return false;
  x.save();
  x.scale(W/384,H/384);
  const ink='#101821',white='#f3f6f6';
  const silver=gradient(0,384,'#fafbfa','#b5bfc8','#dfe6ea','#909eac');
  const mask=gradient(0,285,'#313d4e','#101a24','#1e2e3f','#10161e');
  const main=tail?null:'#fff7d9',rear=tail?'#ff3431':null;
  paint();
  x.restore();
  return true;

  function box(c,a,b,w,h,r){rect(x,c,a,b,w,h,r);}
  function gradient(y1,y2,...colors){
    const g=x.createLinearGradient(0,y1,0,y2);
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));
    return g;
  }
  function shape(d,c,line=0){
    const p=new Path2D(d);
    if(line){x.lineWidth=line;x.strokeStyle=c;x.stroke(p);}
    else{x.fillStyle=c;x.fill(p);}
  }
  function sides(fn){
    x.save();fn(false);x.translate(384,0);x.scale(-1,1);fn(true);x.restore();
  }
  function circle(a,b,r,c){
    x.fillStyle=c;x.beginPath();x.arc(a,b,r,0,Math.PI*2);x.fill();
  }
  function buffer(y){
    box('#151d26',14,y,356,19,3);
    for(let i=0;i<3;i++)box('#63707c',16,y+2+i*6,352,2);
  }
  // 區間車的前窗保留駕駛台暗部、玻璃接縫與微弱的天空倒影。
  function windscreen(path,b,h){
    const rim=new Path2D(path);
    shape(path,'#8392a0',5);
    shape(path,'#0d141d',3);
    x.save();x.clip(rim);
    box(gradient(b,b+h,'#172435','#364d61','#577386','#364355','#172234'),0,b,384,h);
    const light=x.createLinearGradient(0,b,384,b+h);
    for(const [at,color] of [[0,'#15223344'],[.11,'#a9dafa22'],[.36,'#27364b33'],[.72,'#b3d2e526'],[1,'#12243865']]){
      light.addColorStop(at,color);
    }
    box(light,0,b,384,h);
    for(const a of [10,85,165,254,309]){
      shape('M'+a+' '+b+'h21l-38 '+h+'h-25Z','#cbe8ff17');
      box('#c9ddea14',a+8,b,2,h*.7);
    }
    // 架空線與遠方橫梁在玻璃上留下淡淡的透視倒影。
    x.save();x.translate(0,b);x.scale(1,h/100);
    shape('M-13 3Q115 28 234 66M107 -6Q159 27 234 66M328 -5Q295 28 234 66','#1b30425e',1.05);
    shape('M28 73L37 21L152 28M37 39L64 23M306 62L302 39L219 43M303 52L281 40','#15273452',1.64);
    shape('M34 20L152 27M303 38L220 42','#d6eafb33',.72);
    x.restore();
    box(gradient(b+h*.62,b+h,'#09172000','#0b101756','#0a121bcf'),0,b+h*.62,384,h*.38);
    box('#d4eafa25',0,b+2,384,1.5);
    shape('M0 '+(b+h*.83)+'Q120 '+(b+h*.54)+' 384 '+(b+h*.84),'#10182738',1);
    x.restore();
  }
  function commuterLamp(a,b,r,lit,red=false,matrix=false){
    circle(a,b+.7,r+2.3,'#12191d');
    circle(a,b,r+.8,gradient(b-r,b+r,'#8292a2','#d5e1e5','#393f45','#72777b'));
    circle(a,b,r-.65,'#11151d');
    const bulb=x.createRadialGradient(a-r*.29,b-r*.35,.6,a,b,r*.86);
    const colors=lit?(red?['#ffcfa3','#ff3729','#b30a11']:['#fffef6','#fff5cf','#ffcb73']):
      red?['#a94842','#571b26','#260e1b']:['#c0ced5','#717e87','#222e37'];
    colors.forEach((c,i)=>bulb.addColorStop(i/2,c));
    circle(a,b,r*.81,bulb);
    if(matrix){
      for(let i=0;i<6;i++){
        const t=i*Math.PI/3;
        circle(a+r*.51*Math.cos(t),b+r*.51*Math.sin(t),r*.19,'#c1c3af');
      }
      circle(a,b,r*.175,'#e7d8b3');
    }
    circle(a-r*.22,b-r*.39,r*.126,'#f1fcff99');
  }
  function local500(){
    const blue=gradient(0,319,'#114695','#234985','#12387d','#1a3f90','#103173');
    box(blue,0,0,384,384);
    shape('M2 52Q1 8 47 6H337Q383 8 382 52','#b4defb75',1.55);
    sides(()=>{
      windscreen('M28 71H92Q106 71 106 86V160Q106 176 93 176H25Q13 176 13 164V87Q13 71 28 71Z',70,107);
      // 三條平行翼紋折向貫通門，與下方獨立的紅、白燈組分開。
      for(const b of [186,196,206]){
        shape('M0 '+b+'H73q18 0 27 11l17 19','#e8ece9',5.6);
      }
      box('#0c2d60',48,61,31,8,3);box('#7091b3',49,61,29,1.3);
      circle(64,65,4.1,ink);
      shape('M65 65L87 101M61 67L82 101',ink,2.4);
      shape('M89 90L73 164',ink,3);
      link?.(65,65,87,101);link?.(89,90,73,164,true);
      shape('M64 66L85 99M88 91L73 162','#a9b6bd',.72);
      box('#0b2451',35,224,82,42,4);
      box('#1e4380',36,225,79,40,3);
      commuterLamp(58,245,14,tail,true);
      commuterLamp(98,245,13,false);
      for(const a of [40,111])for(const b of [229,261])circle(a,b,1,'#a2a6a8');
      box('#092454',68,269,17,2);box('#7295b6',69,272,15,.8);
    });
    // 貫通門的波紋橡膠與不鏽鋼框條。
    box('#0b1523',112,36,160,291,13);
    box(gradient(40,317,'#7b8287','#e3e4dc','#8d999c','#b0b2b5','#79797a'),116,39,152,281,11);
    box('#36393a',124,45,136,269,10);
    box('#13181c',129,51,126,258,7);
    box(blue,138,57,108,245,5);
    sides(()=>{
      for(const a of [119,126,133])box('#e2e6df58',a,55,1.4,253);
      for(const b of [64,147,229,289]){
        box('#52595d',118,b,5,6,1);box('#b2b7b7',118,b,4,2);
      }
    });
    windscreen('M177 76H207Q218 76 218 89V157Q218 169 207 169H177Q166 169 166 157V89Q166 76 177 76Z',75,95);
    box('#e6ece8',159,177,66,21,3);
    box('#0d2553',169,183,46,11,5);
    box('#8aa6bd',173,185,38,2);
    box('#d1cfbd',230,182,6,10,1);
    box('#484b4d',233,184,6,5,1);
    box('#7b8488',143,.5,98,43,9);box('#161a1e',146,2,92,39,8);
    sides(()=>commuterLamp(173,20,15,!tail));
    led(x,282,39,81,21);
    signs?.push([282,39,81,21]);
    box('#161a1c',0,315,384,69);
    sides(()=>{
      shape('M0 315H38L88 382H58L12 324ZM0 346L32 384H0Z','#e4aa37');
      box('#252a2d',48,307,50,40,2);
      box('#10161a',54,312,38,31,2);
      box('#6a6b67',55,312,36,1.6);
      for(const a of [53,93])circle(a,341,1.5,'#878889');
    });
    box('#090f12',102,320,180,52,6);
    box('#676965',145,318,94,4);
  }
  function local900(){
    box(gradient(0,384,'#f5f7f7','#b3bec7','#dfe5e9','#b7c1c9','#878e99'),0,0,384,384);
    sides(()=>{
      shape('M7 44Q17 11 81 13L41 52Q16 106 32 201Q9 159 7 44Z','#f6fcfd35');
      shape('M0 234C40 234 38 202 66 183L94 216Q54 272 0 272Z','#81ca33');
    });
    const boundary='M192 8Q344 8 344 90Q344 137 319 182L345 205Q315 292 272 299Q192 307 112 299Q69 292 39 205L65 182Q40 137 40 90Q40 8 192 8Z';
    shape(boundary,'#161d23',2.8);
    shape(boundary,gradient(10,302,'#354250','#0d1621','#1e2c38','#0d1622','#10151a'));
    windscreen('M78 74Q192 70 306 74Q327 74 323 92Q320 129 305 166Q192 173 79 166Q64 129 61 92Q57 74 78 74Z',70,103);
    box('#17212b',126,25,132,42,3);
    box('#0d191e',128,28,128,36,2);
    x.fillStyle='#95f4c5';x.font='bold 24px sans-serif';x.textAlign='center';x.textBaseline='middle';
    x.fillText(display,192,47,120);
    for(let i=0;i<10;i++)box('#00000033',128,31+i*3.5,128,.77);
    shape('M192 9V173','#0c142099',1.75);
    shape('M194 10V173','#e1eff839',.9);
    shape('M185 74L187 82H197L199 74','#d4d7d990',1.4);
    const hood='M65 182Q192 190 319 182L266 258Q192 271 118 258Z';
    shape(hood,'#0d1318',3);
    shape(hood,gradient(182,264,'#26303e','#354452','#232e3c'));
    shape('M71 184Q192 191 313 184','#85949c85',1.2);
    sides(()=>{
      shape('M65 184Q48 195 42 206L73 260Q82 276 101 279L116 257Z','#2c3541');
      commuterLamp(99,49,16,!tail);
      commuterLamp(71,229,12,false,false,true);
      commuterLamp(90,258,12,false,false,true);
    });
    for(const a of [195,279]){
      link?.(a,190,a-71,172);link?.(a-100,172,a-24,179,true);
      circle(a,190,5,'#11181f');
      shape('M'+a+' 190q-19 -10 -71 -18','#080d13',4.3);
      shape('M'+a+' 187q-19 -10 -71 -17','#536370',1.2);
      shape('M'+(a-100)+' 172q43 -5 76 7','#0a1015',3.7);
      circle(a,188,1.5,'#74818a');
    }
    // 900 型車鼻的銀色鐵道識別、折線鈑件與日行燈燈槽。
    shape('M115 269Q192 277 269 269L280 294Q192 303 104 294Z','#090d11');
    shape('M119 275Q192 280 265 275L271 290Q192 299 113 290Z',main||rear);
    shape('M0 348L384 348','#464f59',1.4);
    shape('M0 350H384','#e8eef17a',1.1);
    const coupler='M83 384L91 332Q93 310 113 310H271Q291 310 293 332L301 384Z';
    shape(coupler,'#495259',2.5);
    shape(coupler,gradient(310,384,'#0b1014','#21262c','#11161a','#080d10'));
    box('#343b41',94,329,196,3,1);
    box('#0b1116',131,340,122,44,6);
  }
  // Third-rail trains reflect the skyline, platform and cab console.
  function cityGlass(d,top,end){
    const h=end-top;
    shape(d,'#ecf5fd55',6);
    shape(d,'#070e18',4);
    x.save();x.clip(new Path2D(d));
    box(gradient(top,end,'#132133','#304c68','#698195','#3d4f63','#192332'),0,top,384,h);
    x.translate(0,top);x.scale(1,h/100);
    shape('M0 85V64H23V54H36V68H49V64H78V71H87V37H95V69H121V70H146V67H174V65H183V58H201V67H209V69H258V48H276V72H288V60H332V70H345V34H373V72H384V101H0Z','#10223568');
    shape('M-10 18L194 77L394 18M-10 23L194 77L394 23','#1726366b',1);
    shape('M0 32Q178 24 384 33V0H0Z','#0d1c303f');
    shape('M0 91Q164 73 338 88L384 91V100H0Z','#11151b99');
    for(const a of [22,78,156,161,291,308])shape('M'+a+' 0h11l-25 99h-14Z','#d8f1ff11');
    box('#080e1652',0,0,384,8);
    box('#d6f0fc61',0,.9,384,.9);
    x.restore();
  }
  // Calls from sides() draw twice but register each luminous pair only once.
  function pair(a,b,r){
    emit(a,b,r,tail);emit(384-a,b,r,tail);
  }
  function runningLights(a,b,r,whiteX,whiteY,whiteR){
    commuterLamp(a,b,r,tail,true);
    commuterLamp(whiteX,whiteY,whiteR,!tail);
    if(!tail){
      shape('M'+(whiteX-whiteR*.6)+' '+whiteY+'q'+whiteR*.55+' '+whiteR*.55+' '+whiteR*1.2+' 0','#fffeee',1.6);
    }
  }
  function text(s,a,b,size,c,w){
    x.fillStyle=c;x.font='bold '+size+'px sans-serif';x.textAlign='center';x.textBaseline='middle';
    x.fillText(s,a,b,w);
  }
  function destination(a,b,w,h,c='#ff946b',s=display){
    signs?.push([a,b,w,h]);
    box('#bdcfdf66',a-1,b-1,w+2,h+2,3);
    box('#050b11',a,b,w,h,3);
    box('#112025',a+2,b+2,w-4,h-4,2);
    text(s,a+w/2,b+h*.545,Math.round(h*.78),c,w-7);
    for(let i=3;i<h-2;i+=2.5)box('#07101955',a+2,b+i,w-4,.8);
  }
  function blade(a,b,toX,toY,d){
    link?.(a,b,toX,toY);link?.(...d.slice(1).split(/[ L]/).map(Number),true);
    const arm='M'+a+' '+b+'L'+toX+' '+toY+'M'+(a+4)+' '+b+'L'+(toX+4)+' '+toY;
    shape(arm,'#0a1019',2.2);shape(arm,'#707b853f',.8);
    shape(d,'#070d13',3.4);shape(d,'#8896a37e',.8);
    box('#243340',a-6,b-4,16,8,2);box('#101821',a-5,b-4,14,6,2);
    circle(a+2,b-1,1.8,'#89929a');
  }
  function taipei(){
    const wing=key==='c381',flat=key==='c321',first=key==='c301';
    const band=wing?'#1b66bd':'#2262b7';
    box(gradient(0,384,'#e5ebee','#a7b0b8','#f6f6f3','#c6cdd3','#818890'),0,0,384,384);
    const frame=wing?'M20 34Q192 -32 364 34L373 178Q374 213 276 216H108Q10 213 11 178Z':
      'M16 43Q192 -9 368 43L379 '+(flat?211:222)+'Q379 '+(flat?217:228)+' 373 '+(flat?217:228)+'H11Q5 '+(flat?217:228)+' 5 '+(flat?211:222)+'Z';
    shape(frame,mask);
    shape(frame,'#2931399e',1.4);
    if(!wing)box(band,0,265,384,42);
    const left=wing?124:flat?120:126;
    const hatch='M'+left+' 326V58q0 -7 8 -7H'+(376-left)+'q8 0 8 7V326Z';
    shape(hatch,'#eff7fe55',3.7);
    shape(hatch,ink,1.7);
    if(wing){
      box('#0b111d',130,58,124,153,10);
      cityGlass('M148 69H236Q244 69 244 77V194Q244 204 234 204H150Q140 204 140 194V77Q140 69 148 69Z',69,204);
    }else{
      box(flat?'#212934':'#111a24',left+6,58,372-left*2,165,6);
      box('#e7f5fd12',left+8,61,368-left*2,158,6);
    }
    sides(right=>{
      if(wing){
        cityGlass('M32 62H97Q104 62 104 72V211Q20 209 20 176L24 77Q24 62 32 62Z',62,211);
        shape('M0 246H106Q163 245 192 298Q146 272 107 272H0Z',band);
        shape('M0 282H91L175 306L89 290H0Z',band);
        const cover='M21 248H79Q108 248 108 274V296Q108 302 101 301L46 289Q21 285 21 267Z';
        shape(cover,ink,2);
        shape(cover,gradient(248,300,'#16427cdb','#182941c7','#cedcf5b0','#879ca8a2'));
        shape('M26 280L102 298M27 264L95 257','#def8ff59',1);
        runningLights(46,267,11,84,271,12);
      }else{
        const px=flat?21:26;
        cityGlass('M32 91H99Q105 91 105 98V192Q105 205 95 205H'+(px+5)+'Q'+(px-4)+' 205 '+(px-4)+' 196L'+px+' 101Q'+px+' 91 32 91Z',91,205);
        box('#0d233e',25,270,69,32,14);
        box(gradient(270,300,'#455665','#161c27','#8e9da8'),26,271,67,30,14);
        runningLights(42,286,11,77,286,12.5);
      }
      box('#080f18',27,wing?90:91,74,8,1);
      if(right||wing||key==='c371')box(taipeiIndicator(metro),28,wing?92:93,72,3);
      const u=wing?65:flat?67:60;
      const v=wing?41:flat?39:41;
      commuterLamp(u,v,7,false);
      circle(u,v,4.8,tail?'#6e3c1b':'#ffb535');
      circle(u-1,v-1,2,tail?'#a16f42':'#fff5b9');
      box('#111b22',24,220,11,5,2);
      if(flat)blade(61,224,39,170,'M35 120L47 198');
      else if(first&&right)blade(46,220,26,159,'M24 119L26 194');
      else if(wing&&right)blade(46,220,18,159,'M16 119L18 194');
      else if(wing||first)blade(46,220,76,159,'M77 119L75 194');
      else if(right)blade(52,219,26,155,'M23 112L28 186');
      else blade(52,219,84,155,'M87 112L82 186');
    });
    if(wing)pair(...(tail?[46,267,11]:[84,271,12]));
    else pair(tail?42:77,286,tail?11:12.5);
    destination(24,wing?65:56,79,wing?23:29);
    box('#0a101785',30,185,42,15,1);
    text(wing?'157':first?'107':flat?'127':'102',51,193,12,'#ffe5a9',31);
    box('#090f16',179,23,26,23,3);
    box(gradient(26,42,'#4b0f20','#a2222c','#4a0d1c'),184,27,16,15,1);
    for(const a of [181,203])for(const b of [26,43])circle(a,b,.8,'#91a4ac');
    box('#252a31',left+10,314,364-left*2,6);
    box(silver,left+12,314,360-left*2,4);
    if(flat)for(const a of [151,218])box(ink,a,315,15,5);
    else box('#d1cec5',188,321,8,4,1);
    for(let i=0;i<4;i++){
      box('#586570',120,191+i*8,3,8);box('#d4d8d7',120,191+i*8,1,7);
    }
    buffer(328);box('#10151c',125,347,134,37);
    if(wing)sides(()=>{
      box('#58636e',57,349,1,35);
      for(let i=0;i<4;i++)for(let j=0;j<3;j++)circle(67+i*7+(j%2)*2,355+j*8,1.6,'#29323b');
    });
  }
  function wenhu(){
    box(gradient(0,384,'#d5dde2','#fafaf6','#dde3e6','#f7f9f8','#c2c8ce'),0,0,384,384);
    cityGlass('M84 53H300Q328 53 329 78L338 223Q339 253 306 253H78Q45 253 46 223L55 78Q56 53 84 53Z',53,253);
    box('#030b1a62',54,121,276,124,10);
    for(let b=132;b<230;b+=5)box('#d5e9f322',57,b,270,.8);
    text('174',273,90,35,'#ebf3fa',77);
    blade(192,261,254,175,'M256 118L253 228');
    sides(()=>{
      // In automatic operation the inner LED markers change colour. The
      // outer sealed-beam lamps are off even on the leading end.
      commuterLamp(112,281,15,false);
      commuterLamp(147,281,10,true,tail);
      shape('M0 303Q25 311 91 311V319Q34 319 0 311Z','#497c54');
      shape('M0 326Q29 334 86 334V384H0Z','#28589b');
    });
    pair(147,281,10);
    shape('M62 384L73 313Q73 310 80 310H304Q311 310 311 313L322 384Z',ink);
    shape('M67 342L76 312H308L317 342Z',gradient(312,342,'#4e555a','#acb4b6'));
    box('#343d46',153,311,78,31);
    box('#151c24',136,344,112,40);
    box('#a1abac',158,336,68,8,1);
  }
  function airport(){
    const express=key==='ap2000',accent=express?'#bc61a7':'#2261ba';
    box(gradient(0,384,'#f5f6f2','#ced5dd','#ebebe9','#a7b0b6','#787f86'),0,0,384,384);
    const enamel=gradient(0,240,express?'#c883bb':'#669de4',express?'#d891cf':'#6499e6',accent);
    shape('M0 0H384V186Q192 274 0 186Z',enamel);
    shape('M129 332V95Q129 87 137 87H247Q255 87 255 95V332Z','#f3f7f754',3.6);
    shape('M129 332V95Q129 87 137 87H247Q255 87 255 95V332Z','#3d4248',1.6);
    cityGlass('M178 117H206Q218 117 218 129V190Q218 201 206 201H178Q166 201 166 190V129Q166 117 178 117Z',117,201);
    sides(()=>{
      cityGlass('M20 191L32 88Q36 57 118 42V224Q70 216 20 191Z',42,224);
      blade(77,230,102,166,'M106 103L105 188');
      circle(46,214,5.2,'#828991');circle(46,213,4,'#17212a');
      const casing='M21 231Q22 265 47 277L115 301Q113 267 102 260Z';
      shape(casing,'#eff3f89d',4);shape(casing,ink,2);
      shape(casing,gradient(231,300,'#141d27','#414c57','#18212a'));
      runningLights(51,252,11,84,265,13);
      shape('M25 249Q32 264 55 273L109 295','#f4ffff73',1.6);
      shape('M22 238Q12 291 117 331L115 306Q27 280 22 238Z','#fafbf6');
      shape('M0 238Q25 291 103 328Q31 307 0 282Z',accent);
    });
    pair(...(tail?[51,252,11]:[84,265,13]));
    box('#414853',253,239,5,77,1);box('#e3e4dc',254,240,2.3,74,1);
    box('#151f2baf',264,183,45,17);
    text(express?'308':'501',286,192,13,'#ffda8f',33);
    destination(147,44,90,34,express?'#ffbf84':'#aff7bf',express?'直達車':'普通車');
    box('#656b70',137,325,110,4);box('#d6dce0',137,326,110,1.6);
    buffer(334);box(ink,74,353,236,31);box('#b4babe',79,357,33,27,1);
  }
  function kaohsiung(){
    const pearl=gradient(0,384,'#cee78c','#a2d149','#96c537','#648d29');
    box(gradient(0,384,'#fffef7','#e7edeb','#fbfffd','#aabbbb'),0,0,384,384);
    shape('M0 0H384V242Q333 340 192 336Q51 340 0 242Z',pearl);
    shape('M23 37Q192 22 361 37L350 198Q346 291 192 301Q38 291 34 198Z',mask);
    cityGlass('M32 83Q192 76 352 83L343 201Q192 233 41 201Z',83,223);
    destination(95,44,194,31,'#ffbf58');
    blade(195,222,273,162,'M273 192L274 101');
    sides(()=>{
      shape('M32 216Q50 259 123 282L90 249Q67 228 32 216Z','#080e16');
      shape('M29 227Q43 276 123 292','#e6f7ef',3);
      runningLights(93,261,6,67,244,11);
      shape('M0 289Q59 331 174 339L174 351Q48 335 0 306Z','#668b2c');
      box('#14212b',34,350,42,7,3);
    });
    pair(...(tail?[93,261,6]:[67,244,11]));
    text('01',192,263,21,'#f1f6f3',58);
    shape('M128 377L139 345Q192 340 245 345L256 377Z','#344549',1.5);
    box('#313f42',0,377,384,7);
  }
  function tram(){
    const blue=key==='danhai';
    box(gradient(0,384,...(blue?['#7ad7ee','#31bade','#30badd','#25a4c9']:['#eedfbb','#dbc8a3','#e4d3b1','#b39e79'])),0,0,384,384);
    const visor='M35 64Q192 53 349 64L327 235Q323 298 270 300Q192 308 114 300Q61 298 57 235Z';
    shape(visor,'#0b111b',3);shape(visor,mask);
    cityGlass('M43 104H341L320 239Q192 252 64 239Z',104,246);
    sides(()=>{
      shape('M0 241Q27 245 56 239Q65 304 132 303L135 314Q51 315 39 262L0 250Z','#f4ffff46');
      shape('M0 246L57 239M21 383Q27 336 62 302M43 245Q51 319 192 314','#334852',1.5);
      shape('M64 244Q68 290 146 294L139 266Q114 248 64 244Z','#080e13');
      commuterLamp(107,273,11,true,tail);
      // Follow the rising outer corner with separate small marker diodes.
      for(let i=0;i<8;i++){
        const a=76+8*i,b=286-(7-i)**2*.45;
        circle(a,b,3.2,'#36434b');circle(a,b,2.25,tail?'#ff483d':'#f6f7e0');
      }
      circle(99,336,6.5,'#495762');circle(99,336,5.2,blue?'#158eb2':'#ac936d');
      circle(99,368,6.5,'#41515f');circle(99,368,5.2,blue?'#237e9c':'#a57354');
    });
    pair(107,273,11);
    destination(100,68,184,29,'#ffbb62');
    blade(191,251,273,185,'M273 220L278 131');
    text(blue?'1101':'2115',82,40,17,ink,53);
  }
  function circular(){
    // The planned Keelung route retains a generic teal preview livery.
    const trim=metro==='sb'?'#46b7bf':'#f4d334';
    box(gradient(0,384,'#f8f8f6','#e9edef','#fbfaf7','#d4d8da'),0,0,384,384);
    shape('M0 0H384V211L333 243L319 265H65L51 243L0 211Z',trim);
    shape('M39 30Q192 22 345 30L315 214Q314 246 280 246H104Q70 246 69 214Z',mask);
    cityGlass('M48 60H336L312 198H72Z',60,198);
    box('#e0e8e5b2',82,186,220,8,1);
    blade(202,218,167,156,'M150 85L178 190');
    text('117',284,82,17,'#f2f6f6',44);
    sides(()=>{
      shape('M0 0H6L25 198L0 237Z',white);
      const socket='M9 226C14 200 42 196 56 211Q86 212 82 233Q77 252 54 248Q47 247 43 245Q14 253 9 226Z';
      shape(socket,'#eff5f6',6);shape(socket,ink,3);
      shape(socket,gradient(202,247,'#666e7a','#dce2e3','#8e969f'));
      runningLights(62,230,8,33,223,13);
      box('#55636b',15,293,71,80,5);box('#bbc2c5',17,295,67,76,4);
      for(let i=0;i<8;i++){
        box('#52575c',18,298+i*9,64,5);box('#e7ebeb',18,298+i*9,64,1.5);
      }
    });
    pair(...(tail?[62,230,8]:[33,223,13]));
    box('#758189',0,282,384,2);
    box('#7c858e',163,305,58,56,3);box('#d0d5d9',164,306,56,54,3);
    circle(192,330,3,ink);
    box('#858c93',0,378,384,6);
  }
  function sanying(){
    box(gradient(0,384,'#79c8ea','#469edf','#2e83c5'),0,0,384,384);
    shape('M1 0H383L334 241Q327 260 303 260H81Q57 260 50 241Z',mask);
    destination(124,48,136,25,'#84d6e5');
    cityGlass('M48 80H336L311 193Q192 205 73 193Z',80,198);
    blade(187,202,236,148,'M232 175L244 107');
    shape('M7 179Q192 214 377 179L346 221Q192 253 38 221Z',gradient(179,238,'#ecedef','#a2aeb6','#e6e8e8','#90969c'));
    shape('M8 182Q192 217 376 182','#f6f9fe',2);
    sides(()=>{
      for(let i=0;i<3;i++)commuterLamp(32+i*15,199+i*2,5.5,true,tail);
    });
    for(let i=0;i<3;i++)pair(32+i*15,199+i*2,5.5);
    box('#222936',179,208,26,21,5);circle(192,219,7,'#485361');circle(192,219,5,ink);
    shape('M0 272Q192 298 384 272V384H0Z',mask);
    shape('M0 272Q192 298 384 272','#c6d8df',2);
    sides(()=>{
      box('#66717a',25,296,68,77,5);box('#1f292f',27,298,64,73,4);
      for(let i=0;i<8;i++)box('#424e55',30,302+i*8.5,58,3);
      box('#161d25',100,301,72,74,4);box('#364047',102,303,68,70,4);
      for(const a of [106,166])for(const b of [308,366])circle(a,b,1.6,'#939ca2');
    });
    box('#0e1419',106,376,172,8);
  }
}

// The caller has already oriented the leading end to x = 0 on a 1024 × 160
// grid. Reverse only lettering and decals on a mirrored cab.
function paintMetroSide({x,key,display,cab,mirror,bags,rect,doors,metro,n=0,panes}){
  const city=['c301','c321','c371','c381'].includes(key),wing=key==='c381';
  const express=key==='ap2000',airport=express||key==='ap1000';
  const wenhu=key==='c370',medium=key==='medium',sanying=medium&&metro==='lb';
  const danhai=key==='danhai',urbos=key==='urbos',tram=danhai||urbos||key==='ankeng';
  if(!city&&!airport&&!wenhu&&!medium&&!tram)return false;
  const ink='#111923',blue=wing?'#1b66bd':'#2262b7',accent=express?'#b25aa4':'#3c6fc0';
  const trim=sanying?'#459dde':metro==='sb'?'#46b7bf':'#f4d334';
  const box=(c,a,b,w,h,r)=>rect(x,c,a,b,w,h,r);
  const band=(c,b,h)=>box(c,0,b,1024,h);
  const steel=gradient(0,0,0,160,'#909aa2','#e0e3e4','#b7bfc6','#f0f0ed','#bec2c3','#d3d4d2','#818c95');
  const frost=gradient(0,0,0,160,'#becbd3','#f4f7f6','#e1e5e7','#f1f2ef','#c9cdd1');
  const dark=gradient(0,20,0,100,'#333c45','#0c1520','#1b252e');
  const sky=new Path2D('M0 84V64H38V47H56V66H63V54H101V68H135V70H168V41H189V63H206V59H229V36H266V65H314V49H352V61H369V54H394V66H451V51H489V58H501V61H548V56H579V66H651V43H682V61H717V46H733V59H747V65H821V53H846V66H855V59H876V49H915V65H988V59H1024V103H0Z');
  x.save();
  if(tram)articulated();
  else regular();
  // The shoulder, sill and end seals are continuous across each complete car.
  band(gradient(0,0,0,18,'#18212d77','#effaff11','#eef9ff00'),0,18);
  band(gradient(0,118,0,159,'#13263800','#121c2625','#040e1865'),118,41);
  for(const a of [0,1020]){
    box('#1a212b78',a,3,4,154);
    box('#f1f4ea77',a+1,4,1.3,152);
  }
  band('#ffffff87',1,1.3);
  band('#2d373f',157,3);
  x.restore();
  return true;

  function gradient(a,b,u,v,...colors){
    const g=x.createLinearGradient(a,b,u,v);
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));
    return g;
  }
  function path(d,c,width=0){
    const p=new Path2D(d);
    if(width){x.strokeStyle=c;x.lineWidth=width;x.stroke(p);}
    else{x.fillStyle=c;x.fill(p);}
  }
  function label(a,b,s,size,w,c){
    x.save();x.translate(a,b);if(mirror)x.scale(-1,1);
    x.fillStyle=c;x.font='bold '+size+'px sans-serif';x.textBaseline='middle';x.textAlign='center';
    x.fillText(s,0,0,w);x.restore();
  }
  function sign(a,b,w,caption=display){
    box('#d0d6d773',a-w/2-1,b-1,w+2,16,2);
    box('#0c161d',a-w/2,b,w,14,2);
    label(a,b+7.6,caption,10,w-8,city?'#fba675':'#ffca8d');
    if(city)box(taipeiIndicator(metro),a-w/2+3,b+11.6,w-6,1.4);
  }
  function seam(a,b,w,h){
    box('#17253271',a,b,w,h);
    box('#ffffff9d',a+(w<h?w:0),b+(w<h?0:h),w,h);
  }
  function pane(a,b,w,h,r=4,saloon=false){
    if(w<=6)return;
    panes?.push([a,b,w,h,r,express&&saloon]);
    const radius=Math.max(1,Math.min(r,w/2-2,h/2-2));
    box('#e8eef287',a-1,b,w+2,h+1.2,radius+1);
    box('#0b1116',a,b,w,h,radius);
    x.save();x.beginPath();x.roundRect(a+2,b+2,w-4,h-4,radius-1);x.clip();
    box(gradient(a,b,a+7,b+h,'#091822','#2c465d','#7996a5','#39566a','#182b39'),a,b,w,h);
    if(saloon){
      box('#adccda49',a+5,b+9,w-12,h*.56,4);
      box('#101c2961',a+w*.73,b+3,3,h);
      box('#13232f63',a,b+h*.7,w,h*.3);
      if(express){
        for(let u=a+9;u<a+w;u+=39){
          box('#201837ad',u,b+h*.57,19,33,6);
          box('#dbc5da90',u+2,b+h*.57,15,6,2);
        }
      }else{
        const pole=tram?10:3;
        box('#c4dbdd60',a+w*.36,b+4,pole,h);
        box(wenhu?'#45639a88':'#527e9185',a+4,b+h*.84,w-8,h*.18,5);
      }
      box('#fff6c74f',a+7,b+7,w-15,1.1,1);
    }
    x.fillStyle='#11283968';x.fill(sky);
    for(let t=Math.ceil(a/46)*46;t<a+w;t+=46)box('#0f1d2e3f',t,35,1.5,54);
    const u=a+w*(.54+.37*Math.sin(a*.065)),span=tram?88:28;
    box(gradient(u-span,b,u+span,b+h*.4,'#46556808','#cdf2ff3c','#56657b0c'),a,b,w,h);
    box(gradient(0,b,0,b+10,'#101723bf','#13293b00'),a,b,w,10);
    box('#bddeef4f',a+3,b+h-4,w-6,1);
    x.restore();
  }
  function door(centre,width,freight=false){
    const a=centre-width/2,b=tram?27:wenhu?25:24,strut=tram?14:4;
    const tint=gradient(a,b,a+width,b,'#22314058','#e6f2ff44','#1a2b3b34','#ebf5ff44','#17212c39');
    box('#20293646',a-2,b-1,width+4,156-b,3);
    if(tram)box(ink,a,b,width,154-b,2);
    else box(tint,a,b,width,154-b,2);
    x.beginPath();x.roundRect(a,b,width,154-b,2);x.strokeStyle='#0c1621';x.lineWidth=2;x.stroke();
    box('#0c1820',centre-strut/2,b,strut,154-b);
    box('#d6e2ea6b',a+2,b+1,width-4,1);
    for(const k of [-1,1]){
      const edge=k===1?centre:a,margin=tram?13:wenhu?7:5;
      if(!freight){
        const l=edge+margin;
        pane(l,b+7,width/2-margin*2,tram?57:airport?55:wenhu?46:51,tram?2:5);
        if(tram)pane(l,92,width/2-margin*2,50,3);
      }else{
        seam(edge+6,b+4,1,117);
        box('#31373f',edge+width*.25-3,125,6,12,1);
        box('#bfc3c7',edge+width*.25-1,126,2,10,1);
      }
    }
    if(tram){
      for(const y of [83,96]){
        x.fillStyle='#fac837';x.beginPath();x.ellipse(centre,y,7,3.5,0,0,Math.PI*2);x.fill();
        box('#1a3434',centre-3,y-1,6,2,1);
      }
    }else if(city){
      for(const j of [-8,6]){box('#20292f',centre+j,136,3,8,1);box('#d1d8d7',centre+j,137,1,6);}
      box('#ecd04c',a+4,b-1,width*.44,6,1);
      for(let t=a+7;t<centre-6;t+=3)box('#79541c',t,b+.5,1,2.3);
    }
    box(gradient(0,151,0,157,'#27323d','#e3e6e4','#65707a'),a-5,151,width+10,6);
    if(!tram){
      box('#222932',a-6,b-6,4,10,1);box('#c83832',a-5,b-5,2,4,1);
      box('#d4dde2',a-5,b,2,3);
    }
  }
  function regular(){
    const freight=express&&bags;
    if(city||airport){
      band(steel,0,160);
      if(airport){
        band('#a678ab',7,8);
        band(accent,98,18);
        if(cab)box(accent,0,0,14,84);
      }else{
        band(blue,wing?101:109,wing?12:17);
        if(wing)band(blue,117,3.8);
        seam(0,93,1024,.65);seam(0,145,1024,.7);
      }
      // The narrow crew door is separate from the passenger doors.
      if(cab){
        box('#2c3a434c',14,17,41,137,2);box(steel,16,19,37,133,2);
        pane(19,30,31,57,4);
        box('#253544',42,89,5,12,1);box('#dce0dc',42,91,3,7);
        box(airport?accent:blue,16,airport?98:wing?101:109,37,airport?18:wing?12:17);
        if(wing)box(blue,16,117,37,3.8);
        for(const b of [31,90,137])box('#75818b',13,b,4,7,1);
      }
    }else if(wenhu){
      band(frost,0,160);
      band('#50845b',125,3);band('#2e5d9f',134,26);
      band('#646c74',19,5);
      band('#39495b',25,58);
      label(97,138,'174',12,41,'#f0f5f9');
    }else{
      band(frost,0,160);band(trim,0,102);
      band(dark,21,65);
      if(sanying){
        // Blue sweep over the shoulder and below the three door pairs.
        path('M23 0H1024V21Q606 -4 259 8Q80 15 23 0Z','#f8fafe');
        path('M60 0Q474 27 1024 18','#e7f3f9',4);
        if(cab){
          path('M0 90Q136 90 243 118L319 136Q422 153 591 153H0Z',trim);
          path('M0 114Q53 133 107 153H0Z','#343e46');
        }
      }else{
        band(trim,20,3);
        if(cab)path('M0 0H111L131 85H0Z',trim);
      }
      if(cab){
        const end=sanying?'M11 85L31 33Q33 26 43 26H65Q70 26 70 30V83Z':'M15 78L45 29Q49 23 54 23H79V78Z';
        path(end,'#121d27',4);path(end,gradient(0,25,0,81,'#17293b','#526b80','#102238'));
        if(sanying)box('#af2525',91,103,7,13,1);
      }
    }
    const count=doors||(city?4:wenhu?2:3);
    const width=city?68:airport?78:wenhu?117:91;
    const lead=wenhu?240:medium?cab?183:159:airport?158:128;
    const gap=(1024-2*lead)/(count-1);
    for(let i=0;i<count;i++){
      const c=lead+i*gap;
      door(c,width,freight);
      if(freight||i===count-1)continue;
      const panes=wenhu?4:airport?3:2;
      const space=gap-width-20;
      for(let j=0;j<panes;j++){
        const a=c+width/2+12+j*space/panes,w=space/panes-4;
        pane(a,wenhu?26:32,w,wenhu?55:51,medium?3:5,true);
        if((city||sanying)&&j!==1){
          box('#354049',a+1,45,w-2,2.7);box('#96a6b2',a+2,45,w-4,1);
        }
        if(wenhu||airport)seam(a+w+1,24,.8,119);
      }
      if(city||airport){
        const u=c+gap/2;
        if(i===0)sign(u,12,75);
        if(airport){
          label(u,108,express?'直達車   EXPRESS':'普通車   COMMUTER',10,112,'#f2eafa');
        }
      }
    }
    if(wenhu){
      for(const u of [20,1024-lead+width/2+13])pane(u,26,lead-width/2-34,56,3,true);
      if(cab)label(65,36,'174',10,37,'#f3f6f6');
    }else if(city||airport){
      const w=lead-width/2-29;
      if(!cab)pane(13,32,w,51,4,true);
      if(!freight)pane(1024-w-13,32,w,51,4,true);
    }
    if(freight){
      for(let i=0;i<2;i++){
        const u=lead+width/2+i*gap;
        for(let j=1;j<5;j++)seam(u+(gap-width)*j/5,21,.8,132);
        label(u+(gap-width)/2,108,'直達車   EXPRESS',10,105,'#f3eaf7');
      }
    }
  }
  function articulated(){
    const gold=gradient(0,0,0,159,'#cdb784','#e1d2b3','#e4d6b7','#bda376');
    band(danhai||urbos?frost:gold,0,160);
    if(urbos){
      band('#a6cf46',0,12);
      band('#82b139',12,4);
      band('#94c53f',94,7);
      band('#7cad39',152,7);
    }
    if(danhai){
      // The Danhai wrap is a changing pattern of reflected blue ripples.
      for(let j=0;j<8;j++){
        for(let i=0;i<12;i++){
          const a=i*98+(j%2)*47,b=j<2?j*10+3:101+(j-2)*10;
          const t=Math.sin((a+n*85)*.013+j*.66);
          x.fillStyle=t>.12?'#34b5db':t>-.6?'#a2dae2':'#8acdbf';
          x.beginPath();x.ellipse(a,b,38+t*7,4.6,-.013,0,Math.PI*2);x.fill();
        }
      }
    }
    band(dark,18,76);
    if(cab){
      box(urbos?'#a1ce45':danhai?'#26b7db':gold,0,0,288,160);
      if(urbos){
        path('M0 110Q112 153 288 98V160H0Z',frost);
        path('M0 109Q130 153 288 98','#739b30',4);
      }
      const glass='M0 93L159 25Q168 18 205 18H289V94Z';
      path(glass,ink);
      path('M27 89L172 29Q186 24 202 24H275V90Z',gradient(0,24,0,92,'#142334','#3f5d70','#233946','#17212d'));
      path('M122 69Q157 61 168 74H200V92H75Z','#416274');
      box('#67371c',154,106,35,5,2);box('#ffb952',162,107,21,3,1);
      pane(546,29,89,60,5,true);pane(646,29,353,60,5,true);
      door(409,233);
      sign(409,17,182);
    }else if(doors){
      pane(20,29,349,60,6,true);pane(655,29,349,60,6,true);
      door(512,240);
      if(!danhai)sign(512,16,189);
    }else{
      for(const a of [22,352,682])pane(a,29,320,60,6,true);
    }
    const start=cab?571:18;
    if(cab||!doors)seam(start,121,1001-start,1);
    else{seam(18,121,362,1);seam(645,121,356,1);}
    for(let a=start;a<962;a+=223)if(cab||!doors||Math.abs(a-512)>125)seam(a,123,1.5,31);
  }
}
