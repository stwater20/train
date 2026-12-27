// Normalized 384 × 384 cab ends. The lamp housings stay on both ends,
// but only the leading end shows white and the trailing end shows red.
function paintTaiwanCab({x,W,H,key,metro,tail,rect,pane,led,display}){
  const paint={
    emu500:local500, emu900:local900, emu3000:intercity,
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
  function local500(){
    box(gradient(0,312,'#2356b6','#0f3384','#144598'),0,0,384,384);
    sides(()=>{
      shape('M0 178H85Q121 178 121 210V287H104V215Q104 201 86 201H0Z',white);
      box(white,0,206,92,6);
      pane(x,14,62,93,111,12);
      wiper(68,54,90,97,'M94 80L80 161');
      box(ink,37,225,75,40,17);
      lens(58,245,15,rear);lens(98,245,13,main);
      box('#feb337',104,37,9,20,2);
    });
    // Rubber gangway surround, single plug door and twin roof lamps.
    box(ink,111,32,162,287,8);box(silver,116,36,152,280,8);
    box('#212931',130,52,124,250,6);
    box('#143994',137,59,110,232,4);
    pane(x,163,83,58,91,15);box(white,144,180,96,46,2);
    box('#102f67',166,186,52,15,6);box(white,170,191,44,2);
    box('#242c31',150,1,84,39,12);sides(()=>lens(173,20,15,main));
    // The EMU500 has a small service panel, not a full-width destination board.
    led(x,282,39,81,21);
    box('#181e20',0,314,384,70);
    sides(()=>{
      shape('M0 314H24L53 343H95L136 384H100L62 348H22L0 326ZM0 339L44 384H10L0 373ZM122 343H158L192 377V384H164Z','#f8b82b');
      box('#24292b',48,306,48,42,3);
    });
  }
  function local900(){
    box(silver,0,0,384,384);
    sides(()=>shape('M0 230C42 230 39 198 66 183L94 216Q54 268 0 268Z','#83d92f'));
    shape('M192 8Q344 8 344 90Q344 137 321 181L345 205Q319 295 271 298Q192 308 113 298Q65 295 39 205L63 181Q40 137 40 90Q40 8 192 8Z',mask);
    shape('M65 81Q192 72 319 81Q319 125 305 163Q192 173 79 163Q65 125 65 81Z',glass);
    shape('M115 80L173 78L120 165H98Z','#acd5ee1b');
    shape('M62 183Q192 191 322 183L262 259Q192 269 122 259Z','#273543');
    sides(()=>{
      lens(99,49,16,main);
      lens(71,229,12,null);lens(90,258,12,null);
    });
    box('#0e1619',127,28,130,39,3);
    x.fillStyle='#95f4c5';x.font='bold 25px sans-serif';x.textAlign='center';x.textBaseline='middle';
    x.fillText(display,192,49,122);
    for(const a of [195,279])wiper(a,187,a-49,166,'M'+(a-84)+' 164q45 0 83 19');
    // White daylight strip doubles as the red tail marker on the EMU900.
    shape('M119 275Q192 280 265 275L271 290Q192 299 113 290Z',main||rear);
    shape('M83 384L91 332Q93 310 113 310H271Q291 310 293 332L301 384Z',ink);
    box('#33404b',117,329,150,11,3);
  }
  function intercity(){
    box(gradient(0,384,'#d9e1e7','#fbfbf7','#ebeae5','#abaeac'),0,0,384,384);
    shape('M192 0Q402 0 368 105Q341 190 286 255Q192 318 98 255Q43 190 16 105Q-18 0 192 0Z',gradient(0,269,'#697582','#374253','#222d3c'));
    shape('M69 74Q192 55 315 74L272 174Q192 186 112 174Z',ink);
    shape('M74 77Q192 59 310 77L269 171Q192 183 115 171Z',glass);
    shape('M115 73L165 70L119 171L115 171L99 131Z','#f4fbff22');
    // Twin lights in a single upper housing. No destination panel on the nose.
    box(ink,142,17,100,43,4);
    sides(()=>{
      box('#4d5a66',145,20,45,37,3);lens(168,38,15,main);
      shape('M57 185L96 181L135 235L91 228Z','#596474');
      lens(88,202,13,null);lens(110,222,8,rear);
    });
    wiper(191,185,253,147,'M250 169L270 96');
    shape('M82 254Q88 231 192 231Q296 231 302 254V309Q286 381 192 381Q98 381 82 309Z','#303b49',2);
    box(ink,181,364,22,9,2);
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
