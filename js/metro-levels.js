/* 面向各線 services 正序，按由左到右的順序列出月臺邊。local 是普通車
   或全程車使用的 faces 索引，空字串表示不供這條線載客的月臺邊。
   detached 是另棟車站，經天橋、地面或地下通道轉乘。 */
'use strict';
const metroOtherDecks={
  // Kaohsiung MRT, e.g. https://www.krtc.com.tw/KLRT/station_info?n=C22
  // C11 is elevated. Only C22 and C23 have island platforms.
  ...Object.fromEntries(METRO.lines.c.services[0].map(code=>[code,[{
    level:code==='C11'?'2F':'1F',plan:['C22','C23'].includes(code)?'TPT':'PTTP',faces:['c-','c+']
  }]])),
  // 機場線的建設資料含通過、進出機廠等非旅客股道。樓別與月臺號碼
  // 以桃捷現行「車站立體圖」為準（網址末碼可換站），如林口月臺在 3F。
  // https://www.rb.gov.tw/public/files/artsinfo/1500644721-0.pdf#page=2
  // https://www.tymetro.com.tw/tymetro-new/tw/_pages/travel-guide/A9
  // https://www.tymetro.com.tw/tymetro-new/upload/station/20230526042350_1.png
  A1:[{level:'B3',plan:'TPTTPT',faces:['a*4','a*3','a*2','a*1'],local:[0,1],detached:true}],
  A2:[{level:'4F',plan:'TPT',faces:['a-2','a+1'],detached:true}],
  // 新北產業園區的直達、普通車共用中間兩股。長庚醫院則在外側待避。
  // https://www.tymetro.com.tw/tymetro-new/upload/station/20211006021946_1.png
  // https://www.tymetro.com.tw/tymetro-new/upload/station/20260205041248_1.png
  A3:[{level:'2F',plan:'TPTTPT',faces:['','a-3','a+2',''],local:[1,2],detached:true}],
  A8:[{level:'3F',plan:'TPTTPT',faces:['a-4','a-3','a+2','a+1'],local:[0,3]}],
  A9:[{level:'3F',plan:'PTTTTP',faces:['a-2','a+1'],local:[0,1]}],
  // 坑口、領航外側分別銜接蘆竹、青埔機廠。
  // https://www.tymetro.com.tw/tymetro-new/upload/station/20230526042403_1.png
  // https://www.tymetro.com.tw/tymetro-new/upload/station/20211207114848_1.png
  A11:[{level:'3F',plan:'TPTTPT',faces:['','a-3','a+2',''],local:[1,2]}],
  A17:[{level:'2F',plan:'TPTTPT',faces:['','a-3','a+2',''],local:[1,2]}],

  // 新北捷運「環狀線車站」各站資訊圖。中和、橋和、中原 3F 均往
  // 新北產業園區，5F 往大坪林。中和月臺在軌道南側，橋和、中原在東側。
  // https://www.ntmetro.com.tw/basic/?node=10138
  // https://www.ntmetro.com.tw/archive/file/Y12中和.jpg
  // https://www.ntmetro.com.tw/archive/file/Y13橋和.jpg
  // https://www.ntmetro.com.tw/archive/file/Y14中原.jpg
  Y07:[{level:'B4',plan:'TPT',faces:['y*2','y*1']}],
  Y08:[{level:'3F',plan:'PTTP',faces:['y-2','y+1'],detached:true}],
  Y11:[{level:'5F',plan:'PTTP',faces:['y-2','y+1']}],
  Y12:[
    {level:'5F',plan:'PT',faces:['y-2']},
    {level:'3F',plan:'PT',faces:['y+1']}
  ],
  Y13:[
    {level:'5F',plan:'TP',faces:['y-2']},
    {level:'3F',plan:'TP',faces:['y+1']}
  ],
  Y14:[
    {level:'5F',plan:'TP',faces:['y-2']},
    {level:'3F',plan:'TP',faces:['y+1']}
  ],
  Y16:[{level:'3F',plan:'PTTP',faces:['y-2','y+1'],detached:true}],
  Y18:[{level:'3F',plan:'PTTP',faces:['y-2','y+1']}],
  Y20:[{level:'6F',plan:'PTTP',faces:['y*2','y*1'],detached:true}],

  // 三鶯線其餘站為同層雙軌。頂埔經連通道銜接板南線。
  // https://www.dorts.ntpc.gov.tw/cdn/file/20211117/0e6a4f7b-721f-48cc-a98f-adc56356441d.pdf#page=3
  // https://zh.wikipedia.org/wiki/頂埔站#車站樓層
  LB01:[{level:'3F',plan:'PTTP',faces:['lb-2','lb+1'],detached:true}],

  // 基隆捷運第一階段規劃。南港站在南港路下，另設通道至臺鐵車站。
  // 南港展覽館位於既有地下轉乘通道下方。尚未公布月臺編號。
  // https://www.dorts.ntpc.gov.tw/cdn/file/20251224/3116c43c-ffe8-403b-a152-e42c1d104501.pdf#page=21
  SB31:[{level:'B2',plan:'TPT',faces:['sb*','sb*'],detached:true}],
  SB32:[{level:'B3*',plan:'TPT',faces:['sb-','sb+'],detached:true}],
  // 樟樹灣共用出入口，汐東線 SB13 和基捷 SB34 分設月臺。只列可行駛
  // 的基捷站體。SB32、SB34 的樓層編號暫為示意。
  // https://www.dorts.ntpc.gov.tw/cdn/file/20250509/c7a3bdec-8157-40e6-a1ca-4bcd1fcdb7f6.pdf#page=15
  'SB13/SB34':[{level:'3F*',plan:'PTTP',faces:['sb-','sb+']}],

  // 淡海輕軌高架島式月臺只在紅樹林。平面站除台北海洋大學外為島式。
  // https://www.ntmetro.com.tw/basic/?node=10136
  // https://zh.wikipedia.org/wiki/紅樹林站#車站樓層
  // https://zh.wikipedia.org/wiki/濱海沙崙站#月台配置
  V01:[{level:'3F',plan:'TPT',faces:['v*2','v*1'],detached:true}],
  V08:[{level:'1F',plan:'TPT',faces:['v-2','v+1']}],
  V09:[{level:'1F',plan:'TPT',faces:['v-2','v+1']}],
  V10:[{level:'1F',plan:'TPT',faces:['v-2','v+1']}],
  V11:[{level:'1F',plan:'TPT',faces:['v*2','v*1']}],
  V26:[{level:'1F',plan:'TPT',faces:['v*2','v*1']}],
  V27:[{level:'1F',plan:'TPT',faces:['v-2','v+1']}],

  // 安康面向十四張，左側為往雙城的側式月臺，右側島式月臺分別供
  // 區間車（2 月臺）及全程車（3 月臺）停靠。十四張經天橋轉乘環狀線。
  // https://www.ntmetro.com.tw/basic/?node=10137
  // https://junejunestory.com/ankeng-lrt-ankang/
  // https://zh.wikipedia.org/wiki/安康站_(新北市)#月台配置
  K02:[{level:'2F',plan:'TPT',faces:['k-1','k+2']}],
  K06:[{level:'2F',plan:'PTTPT',faces:['k-1','k+2','k+3'],local:[0,2]}],
  K09:[{level:'2F',plan:'TPT',faces:['k*1','k*2'],detached:true}]
};
