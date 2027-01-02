/* 無人駕駛路線的手動訓練台。三幅為遊戲重新編排的面板，並非原廠儀表。
   文湖線 370 型以兩組雙車編成，前窗下的備用台平時有蓋。
   https://2427junction.com/taiwantaipeicarbt.html
   環狀線由左至右為通訊、螢幕、指令及訊號、推進拉桿。MDM 是 ATP 保護下的手動模式。
   https://www.dorts.ntpc.gov.tw/documentary/articleInfo/XlR278oDdV8v?page=329
   https://ebook.dorts.gov.taipei/ebook/no23/files/basic-html/page142.html
   三鶯線雙車 CBTC、備援操作台。規劃中的基隆捷運只示意 ATO / ATP 與行車資訊。
   https://www.ntmetro.com.tw/basic/?node=10012
   https://www.ceci.org.tw/Resources/e-book/n132/files/basic-html/page45.html
   https://www.motc.gov.tw/ch/app/data/view?id=14&module=news&serno=202210210001 */
'use strict';
function paintAutomatedPanel(c,i,state){
  const {line,key,speed,limit,notch,doors,alert,ato,bc,clock,next,cars,font}=state;
  const br=key==='c370',ring=line==='y',sanying=line==='lb',plan=line==='sb';
  const white='#f3f8ff',mint='#72f5ca',gold='#ffcc58',alarm='#ff5c4e',ink='#081017';
  const accent=br?'#ffb34f':ring?'#ffe14a':sanying?'#72c6ff':'#64e0db';
  const mode=ato?(ring?'AM':'ATO'):ring?'MDM':L('手動','MAN','手動');
  const warning=alert||speed>limit;
  const dist=Number.isFinite(state.dist)?Math.round(state.dist)+' m':'—';
  const open=doors?L('開門','OPEN','開扉'):L('關妥','CLOSED','閉扉');
  function grad(y,h,...cols){
    const g=c.createLinearGradient(0,y,0,y+h);
    cols.forEach((col,j)=>g.addColorStop(j/(cols.length-1),col));
    return g;
  }
  function box(x,y,w,h,color,r=0){
    c.fillStyle=color;
    if(!r)c.fillRect(x,y,w,h);
    else{c.beginPath();c.roundRect(x,y,w,h,r);c.fill();}
  }
  function text(str,x,y,size,color,max,align='center'){
    c.textAlign=align;c.fillStyle=color;c.font='700 '+size+'px '+font;
    c.fillText(String(str),x,y,max);
  }
  // Split long Romanized names near their middle instead of shrinking
  // an entire station name to a few pixels on the handheld layout.
  function station(x,y,size,max){
    const name=next||'—';
    c.font='700 '+size+'px '+font;
    if(c.measureText(name).width>max*1.3&&name.includes(' ')){
      const cut=name.lastIndexOf(' ',Math.ceil(name.length*.65));
      if(cut>0){
        text(name.slice(0,cut),x,y-13,26,white,max);
        text(name.slice(cut+1),x,y+13,26,white,max);
        return;
      }
    }
    text(name,x,y,size,white,max);
  }
  function dot(x,y,r,color){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  function screw(x,y){
    dot(x,y,6,'#10151a');dot(x,y-1,4,'#94a0a4');box(x-3,y-2,6,2,'#353d42');
  }
  function well(x,y,w,h){
    box(x,y,w,h,'#58636b',7);box(x,y,w,h-2,'#090c0e',7);
    box(x+4,y+4,w-8,h-10,'#101e27',3);
  }
  function pilot(x,y,r,color){
    dot(x,y+3,r+6,'#060a0d');dot(x,y,r+5,grad(y-r,r*2,'#e1ebec','#62717c','#b6c6cb'));
    dot(x,y,r+2,ink);dot(x,y,r,grad(y-r,r*2,color+'99',color,color+'bd'));
    dot(x-r*.31,y-r*.42,r*.21,'#ffffff9a');
  }
  // The two Wenhu pairs are coupled at the centre. Show only the common
  // door state supplied by the game, without inventing per-car faults.
  function consist(y){
    const gap=br?22:0,w=(338-gap)/cars;
    box(29,y+28,326,6,'#90a6b0');
    for(let j=0;j<cars;j++){
      const x=23+j*w+(br&&j>=2?gap:0);
      box(x,y,w-5,46,white,7);
      box(x+4,y+5,w-13,24,'#244154',4);
      box(x,y+33,w-5,7,accent);
      for(let d=0;d<(br?2:3);d++){
        const a=x+w*(d+.5)/(br?2:3)-10;
        box(a,y+5,16,37,ink);
        if(doors)box(a+4,y+7,8,35,gold);
        else box(a+2,y+9,12,14,mint);
      }
    }
  }
  function route(){
    const badge=line.toUpperCase();
    const title=br?'BR 370':plan?'SB  '+L('規劃','PLAN','計画'):badge+'  CBTC';
    box(13,12,358,43,accent,4);
    text(title,24,34,30,ink,161,'left');
    text(clock,358,34,30,ink,170,'right');
    consist(66);
    text(doors?L('本站','STOP','停車駅'):L('下站','NEXT','次駅'),22,142,23,'#b4c9d1',90,'left');
    text(dist,360,142,32,accent,240,'right');
    station(191,186,43,342);
  }
  // The Circular Line's left-hand communications unit has a group of
  // amber keys, a red column and a handset recess, next to the TOD.
  function comms(){
    well(13,14,158,193);
    for(let row=0;row<3;row++)for(let col=0;col<4;col++){
      const x=22+col*36,y=25+row*37;
      const red=col===3;
      box(x-2,y,34,32,'#070b0f',5);
      box(x,y,30,27,red?grad(y,27,'#ff8980','#b52c2b'):grad(y,27,'#ffec91','#f1a43b'),4);
      text(red?['–','•','+'][row]:1+row*3+col,x+15,y+14,20,red?white:'#462811',24);
    }
    box(20,141,106,53,'#020507',4);
    box(43,155,62,22,'#283640',9);
    for(const x of [26,88])box(x,147,31,37,grad(147,37,'#57606a','#212931','#151b21'),8);
    dot(147,167,16,'#13171b');dot(147,167,13,'#58626b');box(145,153,4,11,white);
    box(182,19,184,39,gold,3);text('Y',204,39,29,ink,28);
    for(let n=0;n<cars;n++){
      const x=222+n*134/cars;
      box(x,28,134/cars-3,22,ink,3);
      box(x+5,32,134/cars-13,8,doors?gold:mint,2);
    }
    text(doors?L('本站','STOP','停車駅'):L('下一站','NEXT','次は'),273,79,21,'#cddbe1',167);
    station(273,124,38,177);
    box(183,157,180,44,ink,5);text(dist,273,179,33,gold,166);
  }
  // A segmented repeater for the Wenhu training console.
  function digits(value){
    const lengths=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
    const n=String(Math.min(999,Math.max(0,value)));
    c.save();c.translate(131,106);
    if(n.length>2)c.scale(.73,.86);
    const lit=warning?alarm:'#ffbb58';
    for(let j=0;j<n.length;j++){
      const x=(j-n.length/2)*92+9;
      for(let index=0;index<7;index++){
        const col=lengths[n[j]].includes('abcdefg'[index])?lit:'#352b23';
        if(index===0||index===3||index===6)box(x+10,index===0?-66:index===3?51:-7,56,15,col,5);
        else box(x+(index<3?60:0),index===1||index===5?-54:5,16,49,col,5);
      }
    }
    c.restore();
  }
  function speedometer(){
    well(10,9,364,207);
    if(br)box(16,15,352,195,'#141210',3);
    if(plan)for(let y=28;y<198;y+=20)box(19,y,346,1,'#16414a');
    box(245,22,2,153,br?'#725e42':'#4a6674');
    if(br)digits(speed);
    else{
      text(speed,129,105,128,warning?alarm:white,201);
      // Permission and current speed share the same 0–100 scale.
      const px=v=>Math.max(0,Math.min(v,100))*1.97;
      for(let n=0;n<100;n+=5)box(30+px(n),21,2,n%20?6:12,'#b5cfdd');
      box(30,36,197,8,'#345361');
      box(30,36,px(speed),8,warning?alarm:accent);
      box(28+px(limit),21,5,27,gold);
    }
    const h=br?189:167;
    text('km/h',130,h,24,'#e2e8eb',121);
    text('ATP',306,42,26,warning?alarm:gold,96);
    text(limit,306,96,61,warning?alarm:gold,103);
    box(255,135,101,39,warning?alarm:accent,3);
    text(mode,306,155,27,ink,92);
    if(!br){
      box(19,186,346,20,'#1f4357');
      text(ring?'TOD':'CBTC',31,197,18,white,100,'left');
      text(doors?open:clock,350,197,18,doors?gold:white,184,'right');
    }else text('ATC',306,193,20,'#d3cbb1',98);
  }
  function commands(){
    const brake=notch==='EB'||bc>0;
    const labels=[L('車門','DOORS','扉'),L('煞車','BRAKE','制動'),L('警示','ALERT','警報')];
    if(ring){
      pilot(45,46,25,notch==='EB'?'#ff4238':'#bc3939');
      box(85,16,281,57,ink,4);
      for(let j=0;j<3;j++){
        const x=131+j*92;
        box(x-39,24,78,13,[doors?gold:mint,brake?gold:'#28434b',warning?alarm:'#28434b'][j],2);
        text(labels[j],x,55,19,white,78);
      }
    }else{
      for(let j=0;j<3;j++){
        const x=18+j*119;
        box(x,14,111,60,ink,5);
        pilot(x+23,43,12,[doors?gold:mint,brake?gold:'#485459',warning?alarm:'#485459'][j]);
        text(labels[j],x+74,44,22,white,63);
      }
    }
    well(15,84,155,123);
    text(ato?'ATO':notch,93,125,50,alert?alarm:accent,135);
    text(open,93,177,28,doors?gold:mint,133);
    if(ring){
      // Paired rows of the command plate, retaining the game's brake readout.
      for(let j=0;j<4;j++)pilot(202+46*j,111,15,['#338974','#e2e7e7','#61a4b2','#b84750'][j]);
      well(179,145,191,62);
      text(bc+' kPa',274,176,30,white,169);
    }else{
      text(L('煞車','BRAKE','制動'),193,106,21,'#ccdae0',159,'left');
      text(bc+' kPa',193,151,34,white,171,'left');
      for(let j=0;j<12;j++)box(193+j*14,180,10,17,j*40<bc?gold:'#4a5960',2);
    }
  }
  c.save();
  c.textBaseline='middle';
  box(0,0,384,224,grad(0,224,br?'#42484c':ring?'#343c43':'#233849',ink));
  if(i===0){if(ring)comms();else route();}
  if(i===1)speedometer();
  if(i===2)commands();
  for(const x of [9,375])for(const y of [8,216])screw(x,y);
  c.restore();
}
