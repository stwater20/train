/* 桃捷《列車控制及監視系統》頁 6、7、11–13，對照實車的 CMS、SM/ATO、
   扇形儀表及客室／月台監視器。5 輛直達車有一輛行李車。
   https://www.ttsb.gov.tw/media/5062/008桃園捷運_列車監視系統介紹.pdf
   https://commons.wikimedia.org/wiki/File:桃園捷運駕駛室.jpg
   https://www.tymetro.com.tw/tymetro-new/tw/_pages/travel-guide/introduce.html

   淡海實車由外往內為電子後視鏡、客室攝影機、CMS、速度監控與司機員介面。
   安坑同為台車與 Voith 合作的五節鉸接車，借用淡海配置，以車身色區別。
   https://www.dorts.ntpc.gov.tw/documentary/articleInfo/xVR2eEjv2J36
   https://www.ntmetro.com.tw/basic/?mode=detail&node=19

   三組 384 × 224 儀表。為了在駕駛視角辨讀，放大數字、合併部分功能。
   監視畫面以透視圖示意車型和車門狀態，並未另開 3D 攝影機。 */
'use strict';
function paintAirportTramPanel(c,i,state){
  const {key,speed,limit,notch,bc,doors,alert,ato,next,dist,clock,font}=state;
  const express=key==='ap2000',airport=express||key==='ap1000',blue=key==='danhai',kaohsiung=key==='urbos';
  const cars=express?5:4;
  const paper='#edf6f6',black='#0b1118',cyan='#7df0ff',green='#79f39a',gold='#ffd562',red='#ff584c';
  const trim=airport?(express?'#753e93':'#145daa'):(kaohsiung?'#a6d871':blue?'#69d5e6':'#e3c584');
  const doorColor=doors?gold:green;
  const doorText=doors?'車門開啟':'車門關閉';
  const mode=ato?'ATO':airport?'SM':'MAN';
  const range=dist>=1000?(dist/1000).toFixed(2)+' km':Math.max(0,Math.round(dist))+' m';
  const digits='Arial, sans-serif';
  const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const circle=(x,y,r,color)=>{
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill();
  };
  function poly(color,...xy){
    c.fillStyle=color;c.beginPath();c.moveTo(xy[0],xy[1]);
    for(let j=2;j<xy.length;j+=2)c.lineTo(xy[j],xy[j+1]);
    c.closePath();c.fill();
  }
  function gradient(y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((col,j)=>g.addColorStop(j/(colors.length-1),col));
    return g;
  }
  function label(str,x,y,px,color,width,face=font,weight=700){
    c.font=weight+' '+px+'px '+face;c.fillStyle=color;c.fillText(str,x,y,width);
  }
  function lamp(x,y,on,color){
    circle(x,y,7,'#39454e');circle(x,y,5.6,'#00050a');
    circle(x,y,4.4,on?color:'#253138');circle(x-1,y-1,1.6,on?paper:'#49535a');
  }
  function door(x,y,size){
    c.save();c.translate(x,y);c.scale(size,size);
    const gap=doors?6:1;
    box(-16,-15,32,31,doorColor);box(-14,-13,28,27,black);
    for(const sign of [-1,1]){
      const left=sign<0?-12:gap;
      box(left,-11,12-gap,23,doorColor);
      box(left+1,-9,10-gap,8,'#13282a');
    }
    c.restore();
  }
  // The three views share a vanishing point. Switch to the platform edge
  // during a stop. Keep the baggage car out of the passenger views.
  function camera(x,y,w,h,view,reverse=false){
    const outside=view==='platform'||view==='mirror';
    c.save();c.translate(x,y);c.scale(w/180,h/108);
    c.beginPath();c.rect(0,0,180,108);c.clip();
    if(reverse){c.translate(180,0);c.scale(-1,1);}
    if(outside){
      const stripe=airport?(express?'#754894':'#2a76b7'):trim;
      box(0,0,180,108,'#b9c9cc');
      poly('#788b8a',82,33,185,41,185,108,0,108);
      poly('#c8ccd0',0,10,80,30,87,45,0,114);
      poly(stripe,0,75,85,39,86,43,0,92);
      for(let j=0;j<5;j++){
        const depth=Math.pow(.61,j),v=84-92*depth,b=35*depth;
        box(v,36-17*depth,b,45*depth,'#273645');
        box(v+2,36-14*depth,b*.55,24*depth,'#65808c');
      }
      if(doors)poly('#172932',22,19,45,24,45,74,22,92);
      if(doors||airport){
        poly('#f4d395',89,46,96,46,66,108,49,108);
        poly('#516269',90,29,180,20,180,65,90,40);
        for(const k of [101,119,153])box(k,14,(k-80)*.13,33+(k-87)*.24,'#cddbd4');
        poly('#f8fded',85,27,166,0,180,1,95,27);
      }else{
        poly('#53795c',82,44,110,21,149,24,180,3,180,75,120,50);
        poly('#dbe0df',92,48,98,48,155,108,146,108);
        poly('#354552',98,48,101,48,166,108,157,108);
      }
    }else{
      box(0,0,180,108,'#bdc9c7');
      poly('#52616b',80,42,109,42,164,108,18,108);
      box(75,21,36,31,'#798588');box(81,26,24,21,'#26364a');
      for(const s of [-1,1]){
        c.save();c.translate(94,0);c.scale(s,1);
        poly('#e3d9bf',15,22,90,-3,97,94,14,49);
        poly('#293e4d',17,28,96,10,96,55,17,42);
        poly('#e7f7f8',16,21,62,-2,76,-2,22,21);
        poly('#e0e0d0',18,49,97,74,97,109,13,54);
        if(!express){
          poly(kaohsiung?'#6b9c36':blue?'#148fa3':airport?'#535da2':'#816b57',14,47,99,60,99,100,63,88);
          poly('#a4baca',15,51,99,81,99,87,18,54);
        }
        for(const offset of [25,44,71]){
          box(offset,26-offset*.11,offset*.065,24+offset*.24,'#dfe7de');
          if(express){
            box(offset*.62,45+offset*.1,offset*.54,offset*.6,'#514579');
            box(offset*.62,45+offset*.1,offset*.54,offset*.14,'#d3bacf');
          }else{
            box(offset*.54,21-offset*.2,1.7,offset*.25,'#e8e7d7');
            circle(offset*.54,23+offset*.05,offset*.06,'#fff8d8');
            circle(offset*.54,23+offset*.05,offset*.035,'#364451');
          }
        }
        box(29,15,2.4,60,'#bebcb5');
        c.restore();
      }
    }
    for(let row=3;row<108;row+=5)box(0,row,180,1,'#08192927');
    box(0,0,180,108,'#12617c1c');
    c.restore();
  }
  function airportCameras(){
    // Selected camera enlarged next to two channel previews.
    const captions=doors?['月台 A','月台 B','客室']:['客室 01','客室 02','客室 03'];
    box(0,0,384,26,'#203443');
    circle(14,13,4,green);label('CCTV',56,14,17,paper,61,digits);
    label(doors?'月台監視':'車廂監視',190,14,18,paper,127);
    label(clock,327,14,18,cyan,103,digits);
    const views=[[3,29,248,190],[254,29,127,94],[254,126,127,93]];
    views.forEach(([x,y,w,h],j)=>{
      camera(x,y,w,h,doors&&j<2?'platform':'saloon',j===1);
      box(x,y+h-23,78,23,'#0a161cdc');
      label(captions[j],x+39,y+h-11,16,'#ffffff',71);
    });
  }
  function airportInfo(){
    const edge=gradient(0,29,'#e4edf2','#a3b3c8');
    box(0,0,384,32,edge);box(0,0,98,32,trim);
    label(express?'直達車':'普通車',49,17,21,paper,87);
    box(106,3,65,26,black);label(mode,138,17,21,green,60,digits);
    box(177,3,84,26,black);label(speed+' km/h',219,17,18,cyan,79,digits);
    label(clock,323,17,20,'#16304b',109,digits);
    // Overhead consist and door interlock strip, like the CMS overview.
    const cell=356/cars;
    box(23,79,338,12,'#778387');
    for(let j=0;j<cars;j++){
      const x=14+cell*j,b=x+cell-4,mid=(x+b)/2,bag=express&&j===4;
      const left=j===0?8:0,right=j===cars-1?8:0;
      poly(bag?'#d1c5dd':'#e0e6de',x+left,57,b-right,57,b,68,b,101,b-right,112,x+left,112,x,101,x,68);
      box(x+5,66,b-x-10,3,trim);
      if(bag){
        box(mid-14,81,28,18,'#56457c');box(mid-7,76,14,5,'#56457c');
        box(mid-4,78,8,3,'#cfbfde');box(mid-9,82,2,16,paper);box(mid+7,82,2,16,paper);
      }else{
        label('0'+(j+1),mid,89,26,'#20364d',43,digits);
        for(let k=0;k<(express?2:3);k++){
          const u=mid+(k-(express?.5:1))*cell*.28;
          for(const v of [57,111]){box(u-5,v-4,10,9,'#314547');box(u-3,v-2,6,5,doorColor);}
        }
      }
      for(const v of [48,121])circle(mid,v,3,bag?'#c2b4ce':doorColor);
    }
    door(27,145,.85);label(doorText,94,146,21,doorColor,97);
    label('BC '+bc+' kPa',272,146,23,paper,184,digits);
    const tab=gradient(167,25,'#5597c6','#0b4a7b');
    ['一般資訊','推進','煞車','車門','空調','輔電'].forEach((v,j)=>{
      box(4+j*63,166,60,26,j?tab:'#087a8b');label(v,34+j*63,180,15,paper,56);
    });
    box(0,195,384,29,edge);
    label(next,121,210,20,'#17354e',225);
    box(242,198,137,23,black);label(range,310,210,19,cyan,125,digits);
  }
  // Quarter-circle speed display on the airport stock, round instrument
  // on the tram. Both dials use the same actual-speed and limit inputs.
  function dial(){
    const cx=airport?182:112,cy=airport?177:112,r=airport?166:95;
    const start=airport?Math.PI:Math.PI*.8,span=Math.PI*(airport?.5:1.4),max=airport?120:80;
    const angle=v=>start+span*Math.max(0,Math.min(1,v/max));
    const ticks=airport?5:2;
    c.save();c.translate(cx,cy);
    if(airport){
      c.beginPath();c.moveTo(12,8);c.lineTo(-r,8);c.arc(0,0,r,start,start+span);
      c.lineTo(12,-r);c.closePath();c.fillStyle='#243f72';c.fill();
    }else{
      circle(0,0,108,gradient(-108,216,'#98a2a4','#354249','#050b10','#72828a'));
      circle(0,0,103,'#02060a');circle(0,0,98,gradient(-97,193,'#232e36','#0c1117'));
    }
    for(let v=0;v<=max;v+=ticks){
      const a=angle(v),major=v%(airport?20:10)===0,d=r-(airport?33:29);
      c.save();c.rotate(a);box(r-(major?16:8),major?-1.6:-.8,major?15:7,major?3.2:1.6,paper);c.restore();
      if(major){
        const x=d*Math.cos(a)-(airport&&v===max?8:0);
        const y=d*Math.sin(a)-(airport&&v===0?9:0);
        label(v,x,y,airport?17:16,paper,34,digits);
      }
    }
    c.save();c.rotate(angle(limit));poly(gold,r-20,0,r+3,-8,r+3,8);c.restore();
    c.save();c.rotate(angle(speed));
    poly('#0008',-10,-3,r-11,0,r-11,5,-10,8);
    poly(alert?red:airport?paper:'#f4573f',-15,-5,r-7,-1.5,r-7,1.5,-15,5);
    c.restore();
    circle(0,0,airport?20:13,'#c0ced1');circle(0,0,airport?14:9,'#344054');
    if(!airport)label('km/h',0,40,16,paper,58,digits);
    c.restore();
  }
  function instruments(){
    if(airport){
      box(0,0,384,224,'#becbdb');box(7,7,187,180,'#e6ecf3');
      box(8,188,190,31,'#344a67');label(mode,46,205,22,green,67,digits);
      label(notch,136,205,24,paper,98,digits);
    }else{
      box(0,0,384,224,gradient(0,224,'#37454c','#151d23'));
      box(222,5,157,211,'#081218');
      for(const x of [228,372])for(const y of [11,209])circle(x,y,2.5,'#66727a');
    }
    dial();
    const x=airport?203:231,w=airport?175:139,mid=x+w/2;
    box(x,airport?6:15,w,airport?140:113,airport?'#1b335a':'#122524');
    label(speed,mid,airport?62:57,airport?103:87,alert?red:airport?'#fff':green,w-9,digits);
    label('km/h',mid,airport?123:111,21,paper,w-8,digits);
    const y=airport?152:133;
    box(x,y,w,airport?66:40,alert?'#942d23':airport?'#344a67':'#26333c');
    label('限速',x+w*.23,y+(airport?34:21),airport?22:18,paper,w*.39);
    label(limit,x+w*.71,y+(airport?34:21),airport?44:35,gold,w*.50,digits);
    if(!airport){
      for(const [n,on,col] of [[0,doors,gold],[1,ato,cyan],[2,!doors,green],[3,alert,red]]){
        const u=x+16+n*35;
        box(u-13,181,26,19,on?col:'#37454c');
        label(['開','A','閉','!'][n],u,191,15,on?black:'#9ea7ac',22);
      }
    }
  }
  function tramMonitor(){
    const left=i===0;
    const x=left?106:0,mid=x+139;
    // The mirror feeds sit at the outside edges of the curved desk.
    const edge=left?2:282;
    camera(edge,3,99,216,'mirror',!left);
    box(edge,190,99,29,'#061116ca');
    label(left?'L':'R',edge+49,206,21,paper,62,digits);
    box(x,0,278,224,'#16242e');box(x,0,278,32,trim);
    label(left?'CMS':kaohsiung?'高雄輕軌':blue?'淡海輕軌':'安坑輕軌',x+69,17,21,black,128);
    label(clock,x+211,17,19,black,110,digits);
    if(left){
      camera(x+5,37,164,109,'saloon');
      box(x+174,37,99,109,'#0a1419');
      label('主控',x+222,60,18,'#acbec6',79);
      label(notch,x+222,100,32,cyan,91,digits);
      // Alternating long / short articulated modules.
      let u=x+8;
      for(const width of [57,45,49,45,57]){
        box(u,157,width,15,trim);box(u+6,160,width-12,6,'#294858');u+=width+2;
      }
      door(x+27,199,.91);
      label(doorText,x+102,200,22,doorColor,110);
      label(kaohsiung&&doors&&speed<1?'充電中':mode,x+221,200,23,paper,78,digits);
    }else{
      const rail=x+25;
      box(rail-2,39,4,127,trim);circle(rail,66,11,trim);circle(rail,66,5,'#152333');
      label(next,mid+15,68,29,paper,223);
      box(x+45,93,225,60,'#09171d');label(range,mid+15,124,38,cyan,214,digits);
      box(x+6,172,266,45,alert?'#9e302b':'#2f454e');
      label(alert?'注意速限':doors?'車門開啟':'車門關閉',mid,196,26,alert?paper:doorColor,243);
    }
  }
  c.save();
  c.beginPath();c.rect(0,0,384,224);c.clip();
  c.textAlign='center';c.textBaseline='middle';box(0,0,384,224,black);
  if(i===1)instruments();
  else if(!airport)tramMonitor();
  else if(i===0)airportInfo();
  else airportCameras();
  c.restore();
}
