/* 依路線及站碼判斷，同站轉乘可有不同月臺。遊戲只畫一層、兩股道，
   島疊、雙島及北投（一島兩側）取島式，側疊取側式。 */
'use strict';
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

// 按 METRO.lines[key].services 的正序、反序列出。只列能從北捷車站資訊圖核對的方向，
// 端點站若兩側均可發車則不指定。圖號對應 https://web.metro.taipei/img/ALL/INFOPDF/051.pdf 等。
const metroPlatformPairs={
  br:{BR10:[1,2],BR20:[1,2]}, // 010、027
  r:{R03:[1,2],R07:[2,4],R08:[1,3],R10:[1,2],R15:[1,2],R22:[1,2]}, // 100、134、042、051、057、064
  r22a:{R22:[4,null]}, // 064，僅標往新北投
  g:{G03:[1,2],G09:[1,3],G10:[2,4],G12:[2,4]}, // 035、041、042、086
  g03a:{G03:[2,null]}, // 035，僅標往小碧潭
  o:{O05:[2,4],O06:[1,3]}, // 041、134
  bl:{BL11:[1,3],BL12:[3,4],BL15:[1,2]} // 086、051、010
};
function metroPlatformNumber(key,code,forward){
  return metroPlatformPairs[key]?.[code]?.[forward?0:1]??null;
}
