/* 依路線及站碼判斷，同站轉乘可有不同月臺。 */
'use strict';

// 北捷車站資訊圖 https://web.metro.taipei/img/ALL/INFOPDF/051.pdf
// 三位數註記是圖號，替換網址中的 051 即可查閱。樓層只列軌道層。
// 面向主線 services 正序，T 軌道、P 月臺。每個相鄰的 TP / PT 依序對應
// 一個月臺邊，+ 正序、- 逆序、* 折返共用。東門紅線正序與橘線反向。
function metroTaipeiPair(level,line,plan='TPT',first=1){
  return {level,plan,faces:[line+'-'+(first+1),line+'+'+first]};
}
const metroTaipeiDecks={
  // 跨月臺轉乘，兩層保持同一觀察方向。
  BL11:[ // 086 西門
    {level:'B2',plan:'TPT',faces:['bl+1','g+2']},
    {level:'B3',plan:'TPT',faces:['bl-3','g-4']}
  ],
  R08:[ // 042 中正紀念堂
    {level:'B2',plan:'TPT',faces:['g+2','r+1']},
    {level:'B3',plan:'TPT',faces:['g-4','r-3']}
  ],
  G09:[ // 041 古亭
    {level:'B2',plan:'TPT',faces:['g+1','o+2']},
    {level:'B3',plan:'TPT',faces:['g-3','o-4']}
  ],
  O06:[ // 134 東門
    {level:'B2',plan:'TPT',faces:['o+1','r+2'],opposed:'r'},
    {level:'B4',plan:'TPT',faces:['o-3','r-4'],opposed:'r'}
  ],

  // 支線。北投第 3 月臺為往大安區間車，第 4 月臺往新北投。
  R22:[{level:'2F',plan:'PTTPTTP',faces:['r+1','r-2','r-3','r22a*4']}], // 064
  R22A:[{level:'2F',plan:'TPT',faces:['r22a*2','r22a*1']}], // 065
  G03:[metroTaipeiPair('B2','g','PTTP')], // 035 七張，往小碧潭共用第 2 月臺
  G03A:[{level:'4F',plan:'PT',faces:['g03a*1']}], // 032 小碧潭

  // 疊式側式車站。北捷只標上下層者，依各站「車站樓層」表補樓別，
  // 例如 https://zh.wikipedia.org/wiki/府中站_(臺灣) 。
  BL06:[ // 081 府中
    {level:'B3',plan:'PT',faces:['bl+1']},
    {level:'B5',plan:'PT',faces:['bl-2']}
  ],
  O02:[ // 047 景安
    {level:'B4',plan:'PT',faces:['o+1']},
    {level:'B6',plan:'PT',faces:['o-2']}
  ],
  O03:[ // 046 永安市場
    {level:'B2',plan:'TP',faces:['o+1']},
    {level:'B4',plan:'TP',faces:['o-2']}
  ],
  O13:[ // 127 台北橋
    {level:'B4',plan:'PT',faces:['o-2']},
    {level:'B6',plan:'PT',faces:['o+1']}
  ],

  // 各線分層設站。部分車站的月臺號碼是兩線合編。
  BL12:[metroTaipeiPair('B3','bl','TPT',3),metroTaipeiPair('B4','r')], // 051 台北車站
  // 055 民權西路，紅線半高門、橘線全高門。月臺實景可參考
  // https://commons.wikimedia.org/wiki/Category:Platforms_at_Minquan_West_Road_Station
  R13:[metroTaipeiPair('B1','r'),metroTaipeiPair('B3','o','TPT',3)],
  R11:[metroTaipeiPair('B2','r'),metroTaipeiPair('B4','g','TPT',3)], // 053 中山
  O08:[metroTaipeiPair('B2','g','PTTP',3),metroTaipeiPair('B4','o')], // 132 松江南京
  BL14:[metroTaipeiPair('B2','bl'),metroTaipeiPair('B3','o','TPT',3)], // 089 忠孝新生
  BR09:[metroTaipeiPair('3F','br','PTTP'),metroTaipeiPair('B2','r')], // 011 大安
  BR10:[metroTaipeiPair('3F','br','PTTP'),metroTaipeiPair('B4','bl')], // 010 忠孝復興
  BR11:[metroTaipeiPair('3F','br','PTTP'),metroTaipeiPair('B3','g')], // 009 南京復興
  BR24:[ // 031 南港展覽館，文湖線第 1 月臺下車、第 2 月臺往動物園
    metroTaipeiPair('3F','br'),
    {level:'B3',plan:'TPT',faces:['bl*2','bl*1']}
  ],

  // 與其他系統相接的北捷月臺。
  R27:[metroTaipeiPair('1F','r','PTTP')], // 070 紅樹林
  G04:[metroTaipeiPair('B2','g')], // 036 大坪林
  O15:[metroTaipeiPair('B4','o')], // 125 三重
  O17:[metroTaipeiPair('B2','o')], // 123 頭前庄
  BL01:[{level:'B4',plan:'TPT',faces:['bl*2','bl*1']}], // 076 頂埔
  BL07:[metroTaipeiPair('B3','bl')], // 082 板橋
  BL22:[metroTaipeiPair('B2','bl')], // 097 南港
  G13:[metroTaipeiPair('B4','g','PTTP')], // 105 北門，步行轉乘台北車站
  BL08:[metroTaipeiPair('B2','bl')], // 083 新埔，步行轉乘新埔民生
  BR01:[metroTaipeiPair('3F','br','PTTP')], // 019 動物園
  BR20:[metroTaipeiPair('3F','br','PTTP')], // 027 大湖公園
  R03:[metroTaipeiPair('B2','r')], // 100 台北101/世貿
  R15:[metroTaipeiPair('2F','r')], // 057 劍潭
  R28:[{level:'2F',plan:'TPT',faces:['r*2','r*1']}] // 071 淡水
};
for(const [other,main] of Object.entries({
  G12:'BL11',G10:'R08',O05:'G09',R07:'O06',R10:'BL12',O11:'R13',G14:'R11',
  G15:'O08',O07:'BL14',R05:'BR09',BL15:'BR10',G16:'BR11',BL23:'BR24'
}))metroTaipeiDecks[other]=metroTaipeiDecks[main];

// 簡化圖示與未另列樓層的車站，按該線一般月臺型式判斷。
function metroLayout(key,code,underground){
  let island=false;
  // 臺北市《交通志》捷運篇第二章各線車站表。辛亥、南港展覽館的文湖線月臺均在高架。
  // https://www-ws.gov.taipei/001/Upload/430/relfile/41653/7561488/b79aee24-a9b5-438d-989d-e4d6a76e3f3b.pdf#page=114
  switch(key){
    case 'br':
      underground=code==='BR13'||code==='BR14';
      island=underground||code==='BR16'||code==='BR24';
      break;
    case 'r': island=!['R23','R24','R25','R26','R27'].includes(code);break;
    case 'r22a': island=true;break;
    case 'g': island=!['G02','G03','G13','G15'].includes(code);break;
    case 'o': island=!['O02','O03','O13'].includes(code);break;
    case 'bl': island=code!=='BL06';break;
    case 'y': island=code==='Y07';break;
    // 鐵道局各站配置，體育大學的月臺位於地下二層。
    // https://www.rb.gov.tw/public/files/artsinfo/1500644721-0.pdf
    case 'a':
      island=['A1','A2','A3','A8','A11','A12','A14a','A17','A21','A22'].includes(code);
      if(code==='A7')underground=true;
      break;
    // 新北市捷運局三鶯線高架車站設計
    // https://www.dorts.ntpc.gov.tw/admin/Content/upload/file/20211117/0e6a4f7b-721f-48cc-a98f-adc56356441d.pdf#page=3
    case 'lb': island=['LB04','LB08','LB09','LB10'].includes(code);break;
    // 基隆捷運依三市與汐東線規劃，南陽大橋半地下段使用地下站照明。
    // https://www.dorts.ntpc.gov.tw/cdn/file/20251224/3116c43c-ffe8-403b-a152-e42c1d104501.pdf#page=21
    // https://www.dorts.ntpc.gov.tw/cdn/file/20250509/c7a3bdec-8157-40e6-a1ca-4bcd1fcdb7f6.pdf#page=9
    // https://www.dorts.ntpc.gov.tw/cdn/file/20230712/c8b7fbcb-3ad4-461e-adcd-853359ce7f9e.pdf#page=191
    // https://www.klcg.gov.tw/wSite/public/Attachment/01804/f1738808926588.pdf#page=8
    case 'sb':
      island=['SB31','SB32','SB33','SB15','SB18','SB22'].includes(code);
      if(code==='SB33')underground=true;
      break;
    // 小碧潭支線與輕軌保留側式配置。
  }
  return {island,underground};
}

// 端點站兩側均可發車時不指定。支線在轉乘站只標往支線的月臺。
function metroPlatformNumber(key,code,forward){
  if(key==='r22a'&&code==='R22')return forward?4:null;
  if(key==='g03a'&&code==='G03')return forward?2:null;
  const prefix=key+(forward?'+':'-');
  for(const deck of metroTaipeiDecks[code]||[]){
    const face=deck.faces.find(f=>f.startsWith(prefix));
    if(face)return Number(face.slice(prefix.length))||null;
  }
  return null;
}
