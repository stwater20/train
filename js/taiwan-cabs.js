// Normalized 384 × 384 cab ends. The lamp housings stay on both ends,
// but only the leading end shows white and the trailing end shows red.
function paintTaiwanCab({x,W,H,key,metro,tail,rect,pane,led,display}){
  const paint={
    emu500:local500, emu900:local900,
    c301:taipei, c321:taipei, c371:taipei, c381:taipei, c370:wenhu,
    ap1000:airport, ap2000:airport, danhai:tram, ankeng:tram,
    medium:metro==='lb'?sanying:circular
  }[key];
  if(!paint)return false;
  x.save();
  x.scale(W/384,H/384);
  const ink='#101821',joint='#45525f',white='#f3f6f6';
  const silver=gradient(0,384,'#fafbfa','#b5bfc8','#dfe6ea','#909eac');
  const mask=gradient(0,285,'#313d4e','#101a24','#1e2e3f','#10161e');
  const glass=gradient(63,219,'#182b42','#41627a','#2e475d','#122231');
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
    x.save();fn();x.translate(384,0);x.scale(-1,1);fn();x.restore();
  }
  function circle(a,b,r,c){
    x.fillStyle=c;x.beginPath();x.arc(a,b,r,0,Math.PI*2);x.fill();
  }
  function lens(a,b,r,on){
    circle(a,b,r+2,ink);
    circle(a,b,r,gradient(b-r,b+r,'#536075','#e1e6e6','#636e79'));
    circle(a,b,r*.82,on||'#24303c');
    if(on){
      const halo=x.createRadialGradient(a,b,r*.6,a,b,r*2.6);
      halo.addColorStop(0,on+'b0');halo.addColorStop(1,on+'00');
      circle(a,b,r*2.6,halo);
    }
    circle(a-r*.19,b-r*.28,r*.33,on?'#fff9':'#99adbc5e');
    circle(a+r*.26,b+r*.31,r*.16,'#effbff88');
  }
  function wiper(a,b,toX,toY,blade){
    const arm='M'+a+' '+b+'L'+toX+' '+toY;
    shape(arm,'#82909b',6);shape(arm,ink,4);
    shape(blade,ink,4);circle(a,b,5,ink);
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
      circle(a,190,5,'#11181f');
      shape('M'+a+' 190q-19 -10 -71 -18','#080d13',4.3);
      shape('M'+a+' 187q-19 -10 -71 -17','#536370',1.2);
      shape('M'+(a-100)+' 172q43 -5 76 7','#0a1015',3.7);
      circle(a,188,1.5,'#74818a');
    }
    // 900 型車鼻的銀色鐵道識別、折線鈑件與日行燈燈槽。
    const emblem='M168 210H214Q221 210 217 216L207 224H202L213 233H200L190 219H201L205 216H173ZM168 233L179 219H189L179 233Z';
    shape(emblem,'#131c2388',1.8);
    shape(emblem,gradient(210,233,'#eef2f4','#8d969b','#d5dbdc'));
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
  function taipei(){
    const wing=key==='c381',blue=wing?'#1b68bb':'#2358ac';
    box(silver,0,0,384,384);
    if(wing){
      shape('M20 42Q192 -33 364 42L377 184Q374 213 278 217H106Q10 213 7 184Z',mask);
      sides(()=>{
        box(glass,19,57,84,138,9);box('#8fe8cc',25,91,72,4);
        shape('M0 244H104Q157 244 192 298Q139 272 103 272H0Z',blue);
        shape('M0 280H100L175 307L83 288H0Z',blue);
        shape('M21 244H90Q105 244 105 261V299L42 289Q21 287 21 267Z',ink,3);
        lens(44,265,13,rear);lens(80,269,13,main);
      });
      box(ink,122,60,140,154,7);pane(x,135,70,114,137,8);
      shape('M161 240L180 226H203L183 245H167ZM181 250L200 231H221L201 250Z','#174280');
      led(x,22,64,79,22);
    }else{
      shape('M12 41Q192 -11 372 41L381 228Q381 236 371 236H13Q3 236 3 228Z',mask);
      box(blue,0,266,384,42);
      sides(()=>{
        pane(x,18,95,89,112,6);
        if(key==='c371')box('#9de5b4',23,97,79,5);
        box('#222d38',23,271,72,32,15);
        lens(41,287,13,rear);lens(77,287,13,main);
      });
      led(x,20,63,85,26);
    }
    box('#1d2731',177,25,30,22,3);box('#8f222c',182,29,20,14,2);
    sides(()=>{
      lens(65,43,8,'#ffc04d');
      if(key==='c321')wiper(50,239,37,160,'M34 120L40 207');
      else wiper(48,222,75,164,'M81 115L80 201');
    });
    box('#bac6d2',134,314,116,4);
    shape('M117 323V60Q117 53 125 53H259Q267 53 267 60V323Z',ink,2.5);
    buffer(326);box(ink,128,345,128,39);
    if(wing)sides(()=>{for(let i=0;i<4;i++)for(let j=0;j<3;j++)circle(62+i*8,354+j*8,2,joint);});
  }
  function wenhu(){
    box(white,0,0,384,384);
    pane(x,41,48,302,205,25);
    wiper(184,270,242,199,'M242 230L243 127');
    sides(()=>{
      lens(104,282,15,main);lens(146,282,11,rear);
      box('#376755',0,311,105,8);box('#215895',0,332,116,52);
    });
    shape('M87 384L103 307H281L297 384Z',ink);box(joint,119,323,146,26);
  }
  function airport(){
    const express=key==='ap2000',accent=express?'#bc64a5':'#1263c4';
    box(silver,0,0,384,384);
    shape('M0 0H384V184Q192 266 0 184Z',gradient(0,221,express?'#eba3cb':'#509de4',accent));
    sides(()=>{
      shape('M31 68Q34 44 112 33L117 223L23 194Z',ink);
      shape('M39 77Q39 59 106 48L103 198L32 181Z',glass);
      wiper(65,221,92,152,'M92 108V176');
      shape('M22 223L112 247V309L35 270Z',mask);
      lens(53,251,10,rear);lens(88,269,14,main);
      shape('M0 275L98 319L0 298Z',accent);
    });
    shape('M123 330V48Q123 32 134 32H250Q261 32 261 48V330Z',joint,3);
    led(x,144,43,96,30);pane(x,164,95,56,98,9);
    buffer(334);box(ink,96,353,192,31);
  }
  function tram(){
    const blue=key==='danhai',body=blue?'#53cfe9':'#d5bc8a';
    box(gradient(0,384,blue?'#9bedfa':'#f5ebcd',body,body),0,0,384,384);
    shape('M30 60H354L321 266Q313 307 192 307Q71 307 63 266Z',mask);
    shape('M39 98H345L319 248Q192 256 65 248Z',glass);
    sides(()=>{
      shape('M0 12L26 60L56 261L0 249Z',ink);
      lens(109,277,11,tail?rear:main);
      for(let i=0;i<4;i++)circle(89+i*9,286+i*2,3,tail?rear:main);
      circle(116,335,6,joint);circle(116,368,6,ink);
    });
    led(x,93,66,198,28);wiper(193,265,273,182,'M272 225L278 119');
    shape('M28 262Q29 318 192 318Q355 318 356 262',joint,2);
  }
  function circular(){
    // Keep the planned Keelung route schematic until its rolling stock is fixed.
    const trim=metro==='sb'?'#46b7bf':'#f6c439';
    box(white,0,0,384,384);
    shape('M12 0H372L313 244Q306 269 281 269H103Q78 269 71 244Z',trim);
    shape('M23 0H361L300 244Q298 254 276 254H108Q86 254 84 244Z',mask);
    shape('M60 69H324L291 213H93Z',glass);wiper(195,244,160,196,'M147 122L170 213');
    sides(()=>{
      shape('M9 229Q32 202 70 246Q85 278 39 267Q8 265 9 229Z',joint);
      lens(31,246,12,main);lens(58,256,8,rear);
      box('#868f9b',23,301,61,67,4);
      for(let i=0;i<6;i++)box(joint,28,309+i*10,51,4);
    });
    box('#79848d',166,315,52,50,4);box('#d0d6da',168,317,48,46,3);
    box('#abb4bb',0,288,384,3);
  }
  function sanying(){
    box('#31a4d9',0,0,384,384);
    shape('M0 0H384L328 238Q324 264 291 264H93Q60 264 56 238Z',mask);
    led(x,104,41,176,24);pane(x,68,70,248,130,13);
    shape('M11 189Q192 231 373 189L339 217Q192 256 45 217Z',silver);
    sides(()=>{
      for(let i=0;i<3;i++)lens(37+i*13,201+i*3,5,tail?rear:main);
    });
    buffer(286);box(joint,0,305,384,79);
    sides(()=>{for(let i=0;i<6;i++)box(ink,26,311+i*9,60,5);});
    box(ink,100,366,184,18);
  }
}
