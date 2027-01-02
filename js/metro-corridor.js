/* Route-relative scenery. Intervals run from one station centre to the next,
   in network order. +1 on the right, -1 on the left. Both side and chainage
   are reflected on return trips. Landmark offsets are compressed for the cab. */
'use strict';
// Widths below describe the waterway in the simulation, not bridge lengths.
// https://www.dorts.ntpc.gov.tw/documentary/articleInfo/pRG2leX9db5z
// https://data.taipei/api/frontstage/tpeod/dataset/resource.download?rid=876397b1-9b4e-4c4b-8720-00490b84f08c
const metroWaterways={
  'R14-R15':[.45,108,1],     // 基隆河、中山橋
  'BR01-BR02':[.645,57,0],   // 景美溪
  'BR22-BR23':[.54,155,-1],  // 基隆河
  'Y08-Y09':[.49,211,0],     // 新店溪
  'Y17-Y18':[.51,262,-1],    // 大漢溪
  'K08-K09':[.52,214,0],     // 安心橋
  'C10-C11':[.66,159,0],     // 光榮碼頭至真愛碼頭，愛河口
  // https://www.dorts.ntpc.gov.tw/cdn/file/20220817/42641b02-f5df-4832-86e4-382a31f1a743.pdf#page=103
  'LB03-LB04':[.64,34,0],    // 橫溪
  'LB04-LB05':[.43,105,0],   // 三峽河
  'LB07-LB08':[.51,208,0],   // 大漢溪
  'LB08-LB09':[.55,31,0],    // 鶯歌溪
  'LB09-LB10':[.46,29,0],
  'LB10-LB11':[.49,29,0]
};
function metroCorridor(a,b,st,station){
  // An underground transition can pass the *departure* station to outdoors().
  // Select by track position, never a translated name or the trip's stop index.
  const center=st=>st.pos-PL/2+25,dir=ROUTE.forward?1:-1;
  const i=station?-1:STATIONS.findIndex(t=>center(t)>(a+b)/2);
  const u=i>0?STATIONS[i-1]:st,v=i>0?STATIONS[i]:st;
  const from=dir>0?u:v,to=dir>0?v:u,key=from.code+'-'+to.code;
  const length=Math.abs(v.pos-u.pos),at=t=>center(from)+dir*t*length;
  const cuts=[a,b],parts=[];
  const cut=s=>{if(s>a+1&&s<b-1)cuts.push(s);};
  const crossing=metroWaterways[key];
  let first,last;
  if(crossing){
    const [t,w]=crossing,mid=at(t),r=Math.min(w*.5,mid-a-19,b-mid-19);
    first=mid-r;last=mid+r;
    if(r>0){cut(first);cut(last);}
  }else if(key==='BR20-BR21')cut(at(.58));
  else if(key==='R25-R26')cut(at(.35));
  else if(key==='BR19-BR20')cut(at(.74));
  else if(length)cut(at(.5));
  cuts.sort((a,b)=>a-b);
  for(let j=1;j<cuts.length;j++){
    const start=cuts[j-1],end=cuts[j],s=(start+end)/2;
    const t=length?(s-center(from))*dir/length:0;
    const stop=t<.5?from:to,c=stop.code;
    const wet=s>first&&s<last;
    // 岸邊的視野和跨河的視野分開。北段河線在山腳繞行，關渡站前是平原。
    let bank=0,ocean=false,park=0;
    if(['R26','R27','R28'].includes(c)||key==='R25-R26'&&t>.35){
      bank=-1;ocean=true;
    }
    if(c==='V01'||c==='V26'){bank=-1;ocean=true;}
    if(c==='G03A'||c==='K07')bank=-1;
    if(key==='BR20-BR21'&&t<.58||!length&&c==='BR20')bank=1;
    if(key==='BR19-BR20'&&t>.74||key==='BR15-BR16'&&t<.5||c==='BR15')park=1;
    if(key==='R14-R15'||key==='K08-K09'||key==='BR01-BR02')park=2;
    if(key==='R24-R25'||key==='R25-R26'&&t<.35)park=-1;
    if(c==='A11'||c==='A15')park=1;
    if(c==='C5'||c==='C32'||c==='C37')park=1;
    if(['C14','C15','C16','C17','C18','C19','C20','C21A','C21','C22'].includes(c))park=-1;
    if(c==='C24')bank=1;
    parts.push({a:start,b:end,stop,bank:bank*dir,ocean,park:park===2?2:park*dir,wet});
  }
  return {key,dir,at,parts,crossing};
}

// 臺北圓山大飯店，紅柱、白色連廊與兩層上翹的金瓦屋脊。
// https://www.grand-hotel.org/tw/official/main.aspx?gh=TP
function metroGrandHotel({T,inst,detail,glow,s,x,y}){
  const red=0xaa221b,brick=0x751915,stone=0xe1c092,balcony=0xffebc6;
  const box=(h,w,d,height,c)=>detail(s,x,y+h,w,height,d,c);
  box(-11,94,55,24,0x71634b);
  box(2.1,93,53,4.4,stone);
  box(5.4,86,44,6.5,brick);
  box(24.5,73,32,35,0x422d2b);
  for(let i=0;i<10;i++){
    const h=8.1+i*3.35;
    box(h,80,37,1.04,balcony);
    box(h+.74,79.7,36.8,.25,stone);
    box(h-.69,80.2,37.1,.27,brick);
    if(i%3===1)glow(s,x,y+h-.4,79.9,.18,37.3,0xffcf87);
  }
  for(let i=-8;i<=8;i++)for(const d of [-1,1]){
    detail(s+d*18.6,x+i*4.94,y+25,1.16,36,1.26,red);
    detail(s+d*21.8,x+i*5.24,y+5.6,1.14,5.5,1.05,red);
  }
  for(let i=-3;i<=3;i++)for(const d of [-1,1])
    detail(s+i*4.53,x+d*39.7,y+25,1.15,36,1.15,red);
  box(41.5,83,39,2.5,0x185557);
  box(43,86,41,1,red);
  box(49,59,19,5,brick);
  // Curved hip roofs, with a separate upturned eave at each corner.
  const vertices=[],colors=[];
  function hip(h,w,d,rise){
    function point(side,u,v){
      const corner=Math.pow(Math.abs(u),5)*(1-v);
      const a=w-(d+1)*v, b=d*(1-v)+.5;
      const up=h+rise*(.44*v+.56*v*v)+corner*corner*rise*.37;
      return side%2?[a*(side===1?1:-1),up,b*u]:[a*u,up,b*(side===2?1:-1)];
    }
    for(let side=0;side<4;side++)for(let j=0;j<6;j++)for(let i=-24;i<24;i++){
      const color=new T.Color(j===0?0xec9826:i%2?0xd9650c:0xeb8112);
      for(const [du,dv] of [[0,0],[1,0],[1,1],[1,1],[0,1],[0,0]]){
        vertices.push(...point(side,(i+du)/24,(j+dv)/6));
        colors.push(color.r,color.g,color.b);
      }
    }
    box(h+rise+.3,(w-d)*2+3,1.6,1.15,0xf69b29);
    for(const sign of [-1,1])detail(s,x+sign*(w-d+1),y+h+rise+1.2,3.2,.94,1.22,0xe69a41,.66*sign);
  }
  hip(7.1,48,26,4.4);hip(43,46,24,7);hip(50,35,15,7.5);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  inst(geo,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),[{s,lat:x,h:y}]);
}
