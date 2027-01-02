/* data.js — 路線資料（車站、速限、曲線、平交道、號誌）與共用小工具 */
'use strict';

/* 與各語言獨立網址的標題、靜態內文保持一致，兼容舊版語言分享連結。 */
const LANGS={zh:'中文',en:'English',ja:'日本語'};
const LANG=window.FORCE_LANG||'zh';
// A dedicated trip page owns its itinerary, even if a stale ?trip= is appended.
const requestedTrip=window.FORCE_TRIP||new URLSearchParams(location.search).get('trip');
// Old shared URLs used ?lang=en on the Chinese path. Keep the selected
// language and other game options on that edition's canonical path.
if(typeof METRO==='undefined' && location.protocol!=='file:'){
  const legacyURL=new URL(location.href);
  const choice=legacyURL.searchParams.get('lang');
  if(Object.hasOwn(LANGS,choice)){
    const trip=requestedTrip&&typeof ISLAND_DATA!=='undefined'&&ISLAND_DATA.find(t=>t.base===window.FORCE_ROUTE&&t.id===requestedTrip);
    legacyURL.pathname=pagePath(window.FORCE_LANG||choice,window.FORCE_ROUTE,trip?.id);
    if(trip)legacyURL.searchParams.delete('trip');
    legacyURL.searchParams.delete('lang');
    location.replace(legacyURL.href);
  }
}
document.documentElement.lang = LANG==='zh'?'zh-Hant':LANG;
/* 依語言挑字串：L('中文','English','日本語') */
const L=(zh,en,ja)=> LANG==='en'?en : LANG==='ja'?(ja??en) : zh;
/* 每個語言有自己的網址：/、/en/、/ja/（方便搜尋引擎收錄） */
const LANG_PATH={zh:'/',en:'/en/',ja:'/ja/'};
function editionURL(l){
  const url=new URL(lobbyURL(l,window.FORCE_ROUTE,ROUTE.journey?.id),location.href);
  const challenge=new URLSearchParams(location.search).get('vs');
  if(challenge) url.searchParams.set('vs',challenge);
  if(THSR||hasIntercity) url.searchParams.set('train',trainSlug(TRAIN));
  if(ROUTE.extended)url.searchParams.set('extended','1');
  return url.href;
}
function setLang(l){
  try{ localStorage.setItem('cabLang',l); }catch(e){}
  location.href=editionURL(l);
}
const stName = st => L(st.name, st.en, st.ja||st.name);
/* 停車位置牌上的數字＝這班車的輛數 */
const CARS = () => String(ROUTE.cars||4);

/* ---------- route data ---------- */
/* 切換路線時前往該路線的專屬網址。 */
const ROUTES = {
  hualien:{
    key:'hualien', cars:8, continues:true, dest:{ja:'玉里',name:'玉里',en:'Yuli'}, name:L('花東線','Hualien–Taitung Line','花東線'), title:L('花東線駕駛室','Hualien Line Cab','花東線運転台'), train:L('區間車 8 輛編成','8-car local EMU','区間車 8両編成'), desc:L('花蓮至壽豐 · 17.2 km','Hualien to Shoufeng · 17.2 km','花蓮〜寿豊 · 17.2 km'),
    trainLen:164.3, platLen:280, lineMax:110, gauge:1.067, electric:true, visElevate:true, elev0:14, elevScale:1, railLen:25,
    power:0.95, ebDecel:1.45, brakeStep:0.13,
    envs:['morning','dusk','night','rain'],
    stations:[
      {name:'花蓮', en:'Hualien', ja:'花蓮', pos:0, platformLength:330, dispatchLamp:true},
      {name:'吉安', en:"Ji'an", ja:'吉安', pos:3400, platformLength:316, leg:300},
      {name:'志學', en:'Zhixue', ja:'志学', pos:12400, plat:'I', leg:480},
      {name:'平和', en:'Pinghe', ja:'平和', pos:15300, plat:'R', platformLength:120, leg:210},
      {name:'壽豐', en:'Shoufeng', ja:'寿豊', pos:17200, leg:165},
    ],
    // 花東雙軌可行性研究圖 4.2-4。兩處降速範圍按圖資彎道展開，起站保留教學用慢行。
    limits:[{s:0,e:300,v:45},{s:2090,e:2560,v:90},{s:8380,e:8910,v:80}],
    curves:[], // 10 m bearings from the mapped railway, via kAt.
    // The Zhongshan Rd crossing (TRA K3+063) is shifted north in the
    // simulator to clear the station throat and all five countdown boards.
    crossings:[992,2248,2836,4269,5063,5870,6352,11306,15164],
    loops:[{s:2952,e:3860,st:1},{s:11953,e:12802,st:2}],
    // Gameplay blocks, not surveyed signal locations or identifiers.
    blocks:[1190,2640,3910,5360,6760,8110,9620,11040,12830,13840,14900,15570,16630],
    lead:{stop:3, releaseAfter:12830, dwell:125},
    // Estimate from the longitudinal profile and filtered terrain heights. Level platforms.
    grades:[
      {s:-800,e:200,g:0},{s:200,e:1150,g:3},{s:1150,e:2200,g:4},{s:2200,e:3200,g:6},
      {s:3200,e:3520,g:0},{s:3520,e:4650,g:12},{s:4650,e:6080,g:9},{s:6080,e:7650,g:13},
      {s:7650,e:8660,g:8},{s:8660,e:10020,g:0},{s:10020,e:11100,g:-14},
      {s:11100,e:12200,g:-11},{s:12500,e:13680,g:-10},{s:13680,e:14400,g:3},
      {s:14400,e:15060,g:5},{s:15060,e:15500,g:0},{s:15500,e:16620,g:6.4},{s:16620,e:99999,g:0}
    ],
  },
  alishan:{
    key:'alishan', cars:4, name:L('阿里山祝山線','Alishan Zhushan Line','阿里山祝山線'), title:L('阿里山小火車','Alishan Forest Railway','阿里山森林鉄道'), train:L('柴油機車 + 3 節客車','diesel loco + 3 coaches','ディーゼル機関車＋客車3両'), desc:L('3.6 km 縮短版・軌距 762 mm','3.6 km short course · 762 mm gauge','3.6 km 短縮版・軌間 762 mm'),
    trainLen:52, lineMax:30, gauge:0.762, electric:false, elev0:2216, elevScale:1.475, railLen:12,
    power:0.9, ebDecel:1.25, brakeStep:0.13,
    envs:['dawn','clear','mist'],
    stations:[
      {name:'阿里山', en:'Alishan', ja:'阿里山', pos:0},
      {name:'對高岳', en:'Duigaoyue', ja:'対高岳', pos:2500, leg:450},
      {name:'祝山', en:'Zhushan', ja:'祝山', pos:3600, leg:225},
    ],
    limits:[ {s:0,e:220,v:15}, {s:520,e:760,v:20}, {s:1180,e:1420,v:18}, {s:1900,e:2120,v:20}, {s:2380,e:2560,v:20}, {s:2860,e:3080,v:18}, {s:3420,e:3700,v:15} ],
    curves:[ {s:300,e:420,k:0.004}, {s:520,e:760,k:-0.0065}, {s:900,e:1050,k:0.004}, {s:1180,e:1420,k:0.0055}, {s:1560,e:1700,k:-0.004}, {s:1900,e:2120,k:-0.0065},
             {s:2700,e:2800,k:0.004}, {s:2860,e:3080,k:0.0065}, {s:3200,e:3330,k:-0.005} ],
    crossings:[1640],
    loops:[{s:2318, e:2670, st:1}],
    signal:null,
    grades:[ {s:-800,e:150,g:0}, {s:150,e:900,g:45}, {s:900,e:1500,g:60}, {s:1500,e:2300,g:50}, {s:2300,e:2600,g:0}, {s:2600,e:3400,g:62}, {s:3400,e:99999,g:0} ],
  },
  pingxi:{
    key:'pingxi', cars:4, name:L('平溪線','Pingxi Line','平渓線'), title:L('平溪線駕駛室','Pingxi Line Cab','平渓線運転台'), train:L('DR1000 型柴油客車 4 輛','4-car DR1000 diesel railcar','DR1000形気動車 4両'), desc:L('三貂嶺至菁桐 · 12.9 km','Sandiaoling to Jingtong · 12.9 km','三貂嶺〜菁桐 · 12.9 km'),
    trainLen:79.1, platLen:110, lineMax:50, gauge:1.067, electric:false, visElevate:true, elev0:125, elevScale:1, railLen:12,
    power:0.5, ebDecel:0.95, brakeStep:0.085,
    envs:['morning','dusk','night','rain','mist'],
    // 營業里程。站間秒數為遊戲時刻。
    stations:[
      {name:'三貂嶺', en:'Sandiaoling', ja:'三貂嶺', pos:0},
      {name:'大華', en:'Dahua', ja:'大華', pos:3500, leg:368},
      {name:'十分', en:'Shifen', ja:'十分', pos:6400, leg:351},
      {name:'望古', en:'Wanggu', ja:'望古', pos:8200, leg:190},
      {name:'嶺腳', en:'Lingjiao', ja:'嶺脚', pos:10200, leg:227},
      {name:'平溪', en:'Pingxi', ja:'平渓', pos:11200, leg:139},
      {name:'菁桐', en:'Jingtong', ja:'菁桐', pos:12900, leg:189},
    ],
    // 速限依圖資彎道半徑估算，不是臺鐵公告值。十分老街一段為遊戲設定。
    limits:[{s:0,e:180,v:35},{s:930,e:2380,v:40},{s:2380,e:2540,v:30},{s:3880,e:5600,v:40},{s:5840,e:6330,v:25},
      {s:6450,e:7950,v:45},{s:7950,e:10160,v:40},{s:10160,e:11080,v:35},{s:11730,e:12900,v:40}],
    curves:[], // 10 m bearings, via kAt.
    crossings:[5560],
    loops:[{s:6290, e:6580, st:2}],
    signal:null,
    // 由 tools/build_pingxi_map.py 依數值高程估算，地形方格用同一組坡度。
    grades:[
      {s:-800,e:0,g:0},{s:0,e:500,g:2},{s:500,e:1050,g:11},{s:1050,e:1600,g:27},{s:1600,e:2150,g:2},{s:2150,e:2700,g:0},
      {s:2700,e:3250,g:4},{s:3250,e:3390,g:7},{s:3390,e:3540,g:0},{s:3540,e:3800,g:16},{s:3800,e:4350,g:19},{s:4350,e:4900,g:15},
      {s:4900,e:5450,g:4},{s:5450,e:6000,g:5},{s:6000,e:6290,g:1},{s:6290,e:7650,g:0},{s:7650,e:8090,g:4},{s:8090,e:8200,g:0},
      {s:8200,e:9300,g:9},{s:9300,e:9850,g:11},{s:9850,e:10090,g:17},{s:10090,e:10240,g:0},{s:10240,e:10400,g:16},{s:10400,e:10950,g:11},
      {s:10950,e:11090,g:1},{s:11090,e:11240,g:0},{s:11240,e:11500,g:8},{s:11500,e:12050,g:21},{s:12050,e:12600,g:15},{s:12600,e:12790,g:15},{s:12790,e:99999,g:0}
    ],
  },
  enoden:{
    key:'enoden', cars:4, continues:true, dest:{ja:'藤沢',name:'藤澤',en:'Fujisawa'}, oppDest:'鎌倉', name:L('江之電','Enoden','江ノ電'), title:L('江之電駕駛室','Enoden Cab','江ノ電運転台'), train:L('江之電 4 輛編成','4-car Enoden EMU','江ノ電 4両編成'), desc:L('沿海單線・路面併用軌道','coastal single track with street running','海沿いの単線・併用軌道'),
    trainLen:50.8, lineMax:45, gauge:1.067, electric:true, elev0:5, elevScale:1, railLen:25,
    power:0.9, ebDecel:1.4, brakeStep:0.13, platLen:95, japan:true,
    envs:['morning','dusk','night','rain'],
    stations:[
      {name:'稻村崎',   en:'Inamuragasaki',    ja:'稲村ヶ崎',   no:'EN10', plat:'I', pos:0},
      {name:'七里濱',   en:'Shichirigahama',   ja:'七里ヶ浜',   no:'EN09', pos:1100, leg:146},
      {name:'鎌倉高校前', en:'Kamakura-Kōkōmae', ja:'鎌倉高校前', no:'EN08', plat:'R', pos:2000, leg:108},
      {name:'腰越',     en:'Koshigoe',         ja:'腰越',       no:'EN07', plat:'R', platformCars:3, pos:3000, leg:119},
      {name:'江之島',   en:'Enoshima',         ja:'江ノ島',     no:'EN06', pos:3750, leg:156},
    ],
    limits:[ {s:0,e:160,v:25}, {s:560,e:800,v:35}, {s:1880,e:2080,v:30}, {s:2880,e:3080,v:30}, {s:3012,e:3600,v:25}, {s:3600,e:3780,v:15} ],
    curves:[ {s:560,e:800,k:-0.0035}, {s:1450,e:1650,k:0.0025}, {s:2350,e:2550,k:-0.003}, {s:3600,e:3700,k:0.008} ],
    // 藤沢方面。峰ヶ原是信號場，不增加旅客停車站。距離沿用遊戲里程。
    crossings:[450,1380,1880,2640],
    seasideCrossing:1880,
    loops:[{s:-145,e:82,st:0,spacing:7.8,taper:66},
      {s:1510,e:1690,meet:1594},{s:3640,e:3890,st:4}],
    street:{s:3012, e:3600},
    signal:null,
    grades:[ {s:-800,e:250,g:0}, {s:250,e:850,g:-6}, {s:850,e:1250,g:0}, {s:1250,e:1800,g:5}, {s:1800,e:2200,g:0}, {s:2200,e:2800,g:-4}, {s:2800,e:99999,g:0} ],
  },
  tamsui:{
    key:'tamsui', cars:6, mrt:true, name:L('捷運淡水信義線','Taipei Metro Tamsui Line','台北MRT淡水信義線'), title:L('台北捷運駕駛室','Taipei Metro Cab','台北MRT運転台'), train:L('捷運 6 節編成','6-car metro train','MRT 6両編成'), desc:L('雙線・第三軌供電','double track, third rail','複線・第三軌条'),
    trainLen:141, lineMax:80, gauge:1.435, electric:true, thirdRail:true, double:true, elev0:10, elevScale:1, railLen:120,
    power:1.1, ebDecel:1.4, brakeStep:0.14, platLen:170, sunFlip:true,
    envs:['morning','dusk','night','rain'],
    stations:[
      {name:'北投',   en:'Beitou',     ja:'北投',   pos:0},
      {name:'復興崗', en:'Fuxinggang', ja:'復興崗', pos:900,  leg:95},
      {name:'忠義',   en:'Zhongyi',    ja:'忠義',   pos:1700, leg:75},
      {name:'關渡',   en:'Guandu',     ja:'関渡',   pos:2500, leg:73},
      {name:'竹圍',   en:'Zhuwei',     ja:'竹囲',   pos:3500, leg:86},
      {name:'紅樹林', en:'Hongshulin', ja:'紅樹林', pos:4400, leg:78},
      {name:'淡水',   en:'Tamsui',     ja:'淡水',   pos:5400, leg:91},
    ],
    limits:[ {s:0,e:200,v:45}, {s:2300,e:2620,v:60}, {s:5200,e:5450,v:35} ],
    curves:[ {s:1150,e:1400,k:-0.002}, {s:2300,e:2620,k:0.0028}, {s:3800,e:4100,k:-0.0022}, {s:4850,e:5150,k:0.0018} ],
    crossings:[],
    signal:null,
    grades:[ {s:-800,e:950,g:0}, {s:950,e:1450,g:10}, {s:1450,e:1750,g:0}, {s:1750,e:2250,g:-12}, {s:2250,e:2550,g:0}, {s:2550,e:3250,g:6}, {s:3250,e:3550,g:0}, {s:3550,e:4150,g:-5}, {s:4150,e:4450,g:0}, {s:4450,e:5150,g:4}, {s:5150,e:99999,g:0} ],
  },
  airport:{
    key:'airport', cars:4, mrt:true, name:L('桃園機場捷運','Taoyuan Airport MRT','桃園空港MRT'), title:L('機場捷運駕駛室','Airport MRT Cab','空港MRT運転台'), train:L('機場捷運普通車 4 節','4-car Airport MRT commuter','空港MRT 普通車 4両'), desc:L('林口台地下坡・高架雙線・第三軌','down the Linkou plateau, elevated double track, third rail','林口台地の下り勾配・高架複線・第三軌条'),
    trainLen:82, lineMax:100, gauge:1.435, electric:true, thirdRail:true, double:true, elevated:true, visElevate:true, elev0:240, elevScale:2.8, railLen:120, platLen:130,
    continues:true, dest:{ja:'老街渓',name:'老街溪',en:'Laojie River'}, oppDest:'台北車站', sunFlip:true,
    power:1.12, ebDecel:1.45, brakeStep:0.14,
    envs:['morning','dusk','night','rain'],
    stations:[
      {name:'長庚醫院',     en:'Chang Gung Memorial Hospital', ja:'長庚医院', no:'A8',  pos:0},
      {name:'林口',         en:'Linkou',      ja:'林口',   no:'A9',  pos:1500, leg:110},
      {name:'山鼻',         en:'Shanbi',      ja:'山鼻',   no:'A10', pos:2900, leg:96},
      {name:'坑口',         en:'Kengkou',     ja:'坑口',   no:'A11', pos:4200, leg:82},
      {name:'機場第一航廈', en:'Airport Terminal 1', ja:'空港第一ターミナル', no:'A12', pos:5600, leg:96},
    ],
    limits:[ {s:0,e:220,v:45}, {s:1950,e:2450,v:70}, {s:5050,e:5650,v:60} ],
    curves:[ {s:1950,e:2450,k:0.0024}, {s:3300,e:3620,k:-0.0018}, {s:4700,e:5000,k:0.0016} ],
    crossings:[],
    signal:null,
    grades:[ {s:-800,e:1800,g:0}, {s:1800,e:2700,g:-40}, {s:2700,e:3000,g:0}, {s:3000,e:3900,g:-28}, {s:3900,e:4700,g:0}, {s:4700,e:5250,g:-30}, {s:5250,e:99999,g:0} ],
  },
  keiyo:{
    key:'keiyo', cars:10, name:L('JR 京葉線','JR Keiyō Line','JR京葉線'), title:L('京葉線駕駛室','Keiyō Line Cab','京葉線運転台'), train:L('E233 系 10 輛','10-car E233','E233系 10両'), desc:L('高架雙線・沿東京灣','elevated double track along Tokyo Bay','高架複線・東京湾沿い'),
    trainLen:200, lineMax:100, gauge:1.067, electric:true, double:true, elevated:true, jpSign:true, continues:true, dest:{ja:'蘇我',name:'蘇我',en:'Soga'}, oppDest:'東京', elev0:12, elevScale:1, railLen:100,
    power:1.05, ebDecel:1.45, brakeStep:0.14, platLen:230, sunMap:'east',
    envs:['morning','dusk','night','rain'],
    stations:[
      {name:'新木場', no:'JE05', plat:'I',     en:'Shin-Kiba',         ja:'新木場',     pos:0},
      {name:'葛西臨海公園', no:'JE06', plat:'I', bypass:true, en:'Kasai-Rinkai-Kōen', ja:'葛西臨海公園', pos:1800, leg:131},
      {name:'舞濱', no:'JE07', plat:'I',       en:'Maihama',           ja:'舞浜',       pos:2900, leg:88},
      {name:'新浦安', no:'JE08', paired:true,     en:'Shin-Urayasu',      ja:'新浦安',     pos:4100, leg:92},
      {name:'市川鹽濱', no:'JE09',   en:'Ichikawashiohama',  ja:'市川塩浜',   pos:5200, leg:89},
    ],
    limits:[ {s:0,e:260,v:55}, {s:2650,e:3060,v:75}, {s:5000,e:5240,v:70} ],
    curves:[ {s:450,e:800,k:0.0014}, {s:2650,e:3000,k:-0.0024}, {s:4350,e:4700,k:0.0014} ],
    crossings:[],
    signal:null,
    grades:[ {s:-800,e:300,g:0}, {s:300,e:650,g:6}, {s:650,e:1050,g:0}, {s:1050,e:1450,g:-6}, {s:1450,e:2050,g:0}, {s:2050,e:2350,g:5}, {s:2350,e:2650,g:-5}, {s:2650,e:99999,g:0} ],
  },
  thsr:{
    key:'thsr',cars:12,cabSignal:true,name:L('台灣高鐵','Taiwan High Speed Rail','台湾高鉄'),
    title:L('台灣高鐵駕駛室','THSR cab','台湾高鉄の運転台'),
    train:L('700T 型 12 輛','12-car 700T','700T型 12両'),
    desc:L('南港至左營・各站停靠','Nangang to Zuoying · All stops','南港から左営・各駅停車'),
    trainLen:304,lineMax:300,gauge:1.435,electric:true,double:true,elevated:true,visElevate:true,
    elev0:0,elevScale:1,platLen:345,railLen:50,sunMap:'south',oppDest:'南港',
    power:.56,ebDecel:1,brakeStep:.098,envs:['morning','dusk','night','rain'],
    stations:THSR_STOPS,curves:[],crossings:[],signal:null,
    // Simplified cab codes, neutral station sections and representative grades for the game.
    limits:[[0,1600,70],[1600,6900,120],[6900,11600,80],[11600,14900,110],[14900,18300,80],
      [18300,21600,160],[21600,28900,230],[339000,344000,230],[344000,346800,160],[346800,349000,80],
      ...THSR_STOPS.slice(3,-1).flatMap(s=>[[s.pos-4700,s.pos-1700,220],[s.pos-1700,s.pos+1300,125]])]
      .sort((a,b)=>a[0]-b[0]).map(([s,e,v])=>({s,e,v})),
    grades:[[18000,20900,10],[21600,27100,13],[30900,37900,-7],[49300,55000,6],[66500,71000,-10],
      [84500,90800,10],[93800,99200,-11],[113000,120000,9],[131000,138000,-8],[144000,152000,8],
      [154000,162000,-8],[171000,180000,-6],[187000,192000,6],[201000,206000,-6],[260000,264000,3],
      [272000,276000,-3],[326000,332000,4],[336000,342000,-4]].map(([s,e,g])=>({s,e,g}))
  },
  haneda:{
    key:'haneda', cars:6, name:L('京急空港線','Keikyū Airport Line','京急空港線'), title:L('羽田機場線駕駛室','Haneda Airport Cab','京急空港線運転台'),
    train:L('京急新 1000 形 6 輛','6-car Keikyū New 1000','京急新1000形 6両'), desc:L('京急蒲田出發・羽田機場各航廈','Keikyū Kamata to Haneda Airport','京急蒲田発・羽田空港へ'),
    trainLen:108, lineMax:90, gauge:1.435, electric:true, double:true, elevated:true, visElevate:true, jpSign:true, oppDest:'京急蒲田',
    elev0:12,elevScale:1,railLen:25,platLen:155,sunMap:'south',envs:['morning','dusk','night','rain'],
    stations:[
      {name:'京急蒲田',en:'Keikyū Kamata',ja:'京急蒲田',no:'KK11',pos:0},
      {name:'糀谷',en:'Kōjiya',ja:'糀谷',no:'KK12',pos:900,leg:95},
      {name:'大鳥居',en:'Ōtorii',ja:'大鳥居',no:'KK13',pos:1900,leg:91},
      {name:'穴守稻荷',en:'Anamori-inari',ja:'穴守稲荷',no:'KK14',pos:2600,leg:77},
      {name:'天空橋',en:'Tenkūbashi',ja:'天空橋',no:'KK15',pos:3400,leg:82},
      {name:'羽田機場第3航廈',en:'Haneda Terminal 3',ja:'羽田空港第3ターミナル',no:'KK16',pos:4600,leg:99},
      {name:'羽田機場第1・第2航廈',en:'Haneda Terminals 1 & 2',ja:'羽田空港第1・第2ターミナル',no:'KK17',pos:6500,leg:129,plat:'I'},
    ],
    limits:[{s:0,e:310,v:35},{s:925,e:1270,v:55},{s:2320,e:2800,v:55},{s:6150,e:6600,v:45}],
    curves:[], crossings:[], signal:null,
    grades:[{s:975,e:1720,g:-27},{s:2030,e:2430,g:20},{s:2640,e:3070,g:-25}],
  },
  shinkansen:{
    key:'shinkansen',cabSignal:true,cars:16,name:L('東海道新幹線','Tokaido Shinkansen','東海道新幹線'),title:L('新幹線駕駛室','Shinkansen Cab','新幹線運転台'),
    train:L('N700S 16 輛','16-car N700S','N700S 16両'),desc:L('東京出發・品川停車','Tokyo to Shinagawa','東京発・品川停車'),
    // N700S dimensions from JR Central, two 27.35 m end cars and fourteen 25 m intermediate cars.
    trainLen:404.7,lineMax:110,gauge:1.435,electric:true,double:true,elevated:true,jpSign:true,oppDest:'東京',continues:true,dest:{name:'新大阪',en:'Shin-Osaka',ja:'新大阪'},
    elev0:10,elevScale:1,railLen:100,platLen:435,sunMap:'south',envs:['morning','dusk','night','rain'],
    stations:[{name:'東京',ja:'東京',en:'Tokyo',pos:0,plat:'I'},{name:'品川',ja:'品川',en:'Shinagawa',pos:6800,leg:337,plat:'I'}],
    limits:[{s:0,e:470,v:45},{s:470,e:1320,v:70},{s:3020,e:3850,v:80},{s:5840,e:6280,v:75},{s:6280,e:6900,v:45}],
    curves:[],crossings:[],signal:null,grades:[],
  },
  keikyu:{
    key:'keikyu', cars:6, name:L('京急本線','Keikyū Main Line','京急本線'), title:L('京急線駕駛室','Keikyū Line Cab','京急線運転台'), train:L('京急新 1000 形 6 輛','6-car Keikyū New 1000','京急新1000形 6両'), desc:L('品川出發・高架與平交道','from Shinagawa, viaducts and level crossings','品川発・高架と踏切'),
    trainLen:108, lineMax:90, gauge:1.435, electric:true, double:true, elevated:true, visElevate:true, jpSign:true, continues:true, dest:{ja:'浦賀',name:'浦賀',en:'Uraga'}, oppDest:'品川',
    elev0:8, elevScale:1, railLen:25, platLen:170, sunMap:'south',
    power:1.05, ebDecel:1.45, brakeStep:0.14,
    envs:['morning','dusk','night','rain'],
    stations:[
      {name:'品川',   en:'Shinagawa',      ja:'品川',   no:'KK01', pos:0},
      {name:'北品川', en:'Kita-shinagawa', ja:'北品川', no:'KK02', pos:700,  leg:87},
      {name:'新馬場', en:'Shimbamba',      ja:'新馬場', no:'KK03', pos:1400, leg:73},
      {name:'青物橫丁', en:'Aomono-yokochō', ja:'青物横丁', no:'KK04', pos:2200, leg:75},
      {name:'鮫洲',   en:'Samezu',         ja:'鮫洲',   no:'KK05', pos:2800, leg:63, overtake:true, bypass:true, plat:'I'},
      {name:'立會川', en:'Tachiaigawa',    ja:'立会川', no:'KK06', pos:3600, leg:85},
    ],
    limits:[ {s:0,e:420,v:45}, {s:560,e:880,v:55}, {s:1640,e:1880,v:70}, {s:3080,e:3320,v:70} ],
    curves:[ {s:120,e:380,k:0.0048}, {s:1640,e:1880,k:-0.0022}, {s:3080,e:3320,k:0.0022} ],
    crossings:[545, 755],   // 北品川站前後的平交道（不可以穿過月台）
    signal:null,
    grades:[ {s:-800,e:150,g:0}, {s:150,e:520,g:-21.6}, {s:520,e:860,g:0}, {s:860,e:1260,g:20}, {s:1260,e:99999,g:0} ],
  },
};
// The two Tokyo runs use the same station records and centre lines as /japan/.
// Timings, grades, speed boards and rolling-stock performance are gameplay estimates.
for(const key of ['yamanote','chuo']){
  const loop=key==='yamanote',cars=loop?11:12;
  const legs=loop?[0,104,77,87,68,95,93]:[0,104,117,233,214];
  ROUTES[key]={
    key,cars,cabSignal:loop,tokyoJR:true,jpSign:true,continues:true,double:true,electric:true,elevated:true,visElevate:true,
    color:loop?'#76ac29':'#e35c19',
    name:loop?L('JR 山手線','JR Yamanote Line','JR山手線'):L('JR 中央線快速','JR Chuo Rapid','JR中央線快速'),
    title:loop?L('山手線駕駛室','Yamanote Line Cab','山手線運転台'):L('中央線快速駕駛室','Chuo Rapid Cab','中央線快速運転台'),
    desc:loop?L('內環・上野方向','Inner loop via Ueno','内回り・上野方面'):L('御茶之水・四谷停車','Via Ochanomizu and Yotsuya','御茶ノ水・四ツ谷停車'),
    train:loop?L('E235 系 11 輛','11-car E235','E235系 11両'):L('E233 系 12 輛','12-car E233','E233系 12両'),
    dest:loop?{name:'上野・池袋方向',ja:'上野・池袋方面',en:'Ueno and Ikebukuro'}:{name:'高尾',ja:'高尾',en:'Takao'},
    oppDest:loop?'東京・品川方面':'東京',
    // Leave 25 m ahead of the stop mark and 5 m behind the last coach.
    trainLen:20*cars,platLen:20*cars+30,gauge:1.067,lineMax:loop?80:95,railLen:100,
    sunMap:'east',elev0:11,elevScale:1,envs:['morning','dusk','night','rain'],
    stations:TOKYO_TRACK[key].rows.map(([name,en,ja,no,pos],i)=>({name,en,ja,no,pos,leg:legs[i],plat:loop?'L':'I'})),
    limits:(loop?[[0,350,45],[1380,1780,65],[3080,3710,55],[4090,4570,60],[5400,5900,55]]:
      [[0,350,45],[1300,2230,50],[2640,3290,75],[3960,4820,60],[5960,7180,65],[8920,9740,55],[9740,10500,65]])
      .map(([s,e,v])=>({s,e,v})),
    grades:(loop?[[280,820,-5],[2110,2530,6],[3760,4230,-8],[4880,5300,7]]:
      [[100,880,-9],[1540,2150,8],[2720,3700,-6],[4350,5510,8],[6940,7660,9],[8060,8990,-7],[9200,9830,6]])
      .map(([s,e,g])=>({s,e,g})),
    crossings:[],curves:[],signal:null
  };
}
// Match the rail map and hero loaded by build_pages.py. Each language starts
// on the Hualien line unless the URL points to a specific route.
let ROUTE = Object.hasOwn(ROUTES,window.FORCE_ROUTE) ? ROUTES[window.FORCE_ROUTE] : ROUTES.hualien;
// A custom interval is not one of the permanent routes in the achievement book.
if(typeof metroRoute==='function') ROUTE=metroRoute(ROUTES.tamsui,location.search);
if(typeof islandRoute==='function'&&!ROUTE.metro)ROUTE=islandRoute(ROUTE,requestedTrip);
// The sunrise service resumed direct runs in 2023. Both game courses keep
// the extra stop for practice. https://afrch.forest.gov.tw/AllNews/0072615
if(ROUTE.key==='alishan'&&(!ROUTE.journey||ROUTE.journey.id==='sunrise'))
  ROUTE.desc+=L(' · 遊戲加停對高岳',' · Extra game stop at Duigaoyue','・ゲームでは対高岳に臨時停車');
// Through services use the same trains, scenery and game progression. Only
// the selected route is extended. The standard timetable stays available.
if(!ROUTE.metro&&new URLSearchParams(location.search).get('extended')==='1'){
  if(ROUTE.key==='yamanote'){
    ROUTE.extended=true;
    const legs=[73,91,133];
    for(const [i,row] of TOKYO_TRACK.komagome.rows.slice(7).entries()){
      const [name,en,ja,no,pos]=row;
      ROUTE.stations.push({name,en,ja,no,pos,leg:legs[i],plat:ja==='駒込'?'I':'L'});
    }
    ROUTE.limits.push({s:6950,e:7790,v:55});
    ROUTE.grades.push({s:6020,e:6180,g:3},{s:6520,e:6900,g:6},{s:7370,e:8110,g:10});
  }
  if(ROUTE.key==='hualien'){
    ROUTE.extended=true;
    ROUTE.stations.push({name:'豐田',ja:'豊田',en:'Fengtian',pos:19900,leg:195});
    ROUTE.blocks.push(17760,19000);
    ROUTE.grades.at(-1).e=17440;
    ROUTE.grades.push({s:17440,e:18200,g:-9.5},{s:18200,e:19600,g:2});
    // Southbound centreline, mrad relative to Hualien. Fit the nearly
    // straight valley alignment rather than continuing the station curve.
    // © OpenStreetMap contributors, ways 871807321 / 549750563 / 312194836.
    // Smooth the changes of tangent across the bogies, sampling every 10 m.
    const m=RAIL_MAP.hualien;
    const ease=(i,start,end)=>(1-Math.cos(Math.PI*Math.max(0,Math.min(1,(i-start)/(end-start)))))/2;
    for(let i=1;i<=270;i++){
      m.bearing.push(Math.round(158-5*ease(i,47,68)+18*ease(i,154,179)-11*ease(i,223,242)));
      m.left+=i<62||i>227?'B':'f';
      m.right+=i<80||i>210?'B':'f';
    }
  }
}
function pagePath(lang,route,tripId){
  const root=lang==='zh'?'/':'/'+lang+'/';
  if(tripId)return root+'taiwan/'+tripId.toLowerCase()+'/';
  return root+(route?route+'/':'');
}
const siteRoot=new URL('../',document.currentScript.src);
function lobbyURL(lang,route,tripId){
  const path=pagePath(lang,route,tripId);
  return location.protocol==='file:'?new URL(path.slice(1)+'index.html',siteRoot).href:path;
}

// The extended Hualien service is a main game rather than an island
// journey. Its terminal is also the origin of the next valley stage.
function onwardJourney(){
  if(ROUTE.journey)return tripContinuation();
  if(ROUTE.key!=='hualien'||!ROUTE.extended)return '';
  return `<p class="trip-next"><a href="${lobbyURL(LANG,'pingxi','linrong')}">${L('接著開往鳳林','Continue to Fenglin','次の区間へ　鳳林')}</a></p>`;
}
let TRAIN_LEN = ROUTE.trainLen;
const STATIONS = ROUTE.stations;
/* 時刻表：依難度模式放寬或收緊 */
// Per-leg running seconds measured in the simulator. Include the departure signal,
// braking and route-specific speed changes. Dwell is budgeted separately.
const timedRuns={
  pingxi:[[368,351,190,227,139,189],[372,353,192,230,142,192]],
  yamanote:[[119,72,86,69,100,95],[125,79,93,74,106,102]],
  chuo:[[120,127,256,243],[126,131,264,250]],
  keiyo:[[130,92,96,92],[137,101,104,100]],
  haneda:[[104,92,71,78,91,131],[109,98,76,84,98,137]],
  keikyu:[[81,73,76,64,75],[86,79,81,71,82]],
  enoden:[[149,111,124,172],[155,116,129,175]],
  shinkansen:[[392],[398]],
  thsr:[[420,355,654,641,556,956,554,507,612,971,631],[431,366,681,668,583,982,582,535,639,998,644]]
};
if(ROUTE.extended&&ROUTE.key==='yamanote'){
  timedRuns.yamanote[0].push(64,76,122);
  timedRuns.yamanote[1].push(69,81,128);
}
const timedRoute=!ROUTE.journey&&timedRuns[ROUTE.key];
function buildSchedule(k,train,weather,mode){
  let t=0;
  STATIONS[0].dep=0;
  const wet=!!(weather?.rain||weather?.key==='showers');
  const older=ROUTE.key==='keiyo'&&train&&train.key!=='e233';
  for(let i=1;i<STATIONS.length;i++){
    const st=STATIONS[i];
    let run=st.leg*k;
    // Allow the sightseeing train time for the delayed local to leave
    // Pinghe, clear the block and release the following train from rest.
    if(mode==='tour'&&i===ROUTE.lead?.stop)run=265+(train?.key==='chu'?wet?32:13:0);
    // Allow the loco-hauled sets time to get clear of each station throat.
    if(ROUTE.journey&&hasIntercity){
      const extra=train?.key==='chu'?(wet?36:21):train?.key==='ppush'?(wet?21:11):wet?10:2;
      run+=ROUTE.journey.id==='south'?Math.max(0,extra-14):extra;
    }
    // Short runs and wet starts leave the slower intercity sets little
    // room to recover. Match the in-game traction and braking envelopes.
    if(ROUTE.journey?.network){
      const metres=st.pos-STATIONS[i-1].pos;
      const rise=ROUTE.journey.stations[i][3]-ROUTE.journey.stations[i-1][3];
      const climb=Math.max(0,1000*rise/metres);
      const short=Math.max(0,1-metres/5000);
      if(train.key==='chu')run+=Math.ceil((wet?19:13)*short+climb*(wet?1.65:.85));
      else if(train.key==='dr1000')run+=wet?10:2;
      else if(train.key!=='emu800')run+=Math.ceil((wet?11:8)*short+climb*.28);
    }
    if(timedRoute){
      const measured=timedRoute[+wet][i-1]+(older?(wet?6:5):0);
      const margin=THSR?12:Math.min(12,Math.max(6,Math.ceil(measured*.055)));
      const extra=mode==='works'? (THSR?30:12) : mode==='peak'? (THSR?18:5) : 0;
      run=measured+margin+extra+(k>1?Math.min(THSR?55:32,measured*(k-1)):0);
    }
    t+=Math.round(run);
    st.arr=t;
    t+=st.overtake?21:mode==='peak'?21:15;
    st.dep=t;
  }
}
const END = STATIONS[STATIONS.length-1].pos;
// Keep the two trackside plates fixed even when the driver changes trains.
const TRA_TILT_MAX=120;
const upperPlates={2090:115,8380:105};
const tiltLimits=ROUTE.key==='hualien'?ROUTE.limits.map(z=>({...z,v:upperPlates[z.s]??z.v})):null;
let LINE_MAX=ROUTE.lineMax, LIMITS=ROUTE.limits;
const CURVES = ROUTE.curves;
const CROSSINGS = ROUTE.crossings;
const THSR=ROUTE.key==='thsr', CAB_SIGNAL=!!(ROUTE.mrt||ROUTE.cabSignal);
const platformRight=st=>st?.plat==='I'||st?.plat==='R';
const SHENAO=ROUTE.journey?.id==='shenao';
const SOUTH_LINK=ROUTE.journey?.id==='south';
const TRA_LINE=ROUTE.key==='hualien'||ROUTE.key==='pingxi';
const ATC=!!ROUTE.cabSignal;
// Route terminology for the simulated protection system. The game uses its
// own difficulty thresholds, not the operator's actual braking curves.
const JP_WAYSIDE=!!(ROUTE.japan||ROUTE.jpSign)&&!CAB_SIGNAL;
const PROTECTION=({
  keikyu:'C-ATS',haneda:'C-ATS',keiyo:'ATS-P',chuo:'ATS-P',
  yamanote:'D-ATC',enoden:'ATS'
})[ROUTE.key] || (ATC?'ATC':'ATP');
const BLOCKS=(ROUTE.blocks||[]).map((pos,i)=>({pos,number:12+i*2,end:ROUTE.blocks[i+1]??END+300}));
/* 鳴笛標：平交道前 300 m；如果落在月台上，就移到月台開始之前 */
const WHISTLES = CROSSINGS.map(c=>{ const PLx=ROUTE.platLen||215; let ws=c-300; const st=STATIONS.find(x=>ws>x.pos-PLx-10 && ws<x.pos+35); if(st) ws=st.pos-PLx-12; return ws; });
/* 坡度（‰，正值為上坡）。車站一帶保持水平 */
const GRADES = ROUTE.grades;
function gradeAt(p){ for(const G of GRADES) if(p>=G.s && p<G.e) return G.g; return 0; }
/* 列車平均坡度：取車頭到車尾幾個點平均 */
function trainGrade(p){ let t=0; for(let k=0;k<5;k++) t+=gradeAt(p-k*TRAIN_LEN/4); return t/5; }
/* 軌道高程（公尺，相對起點）；有 visElevate 的路線同步更新軌道高度 */
const EL_STEP=2, EL_MIN=-800, EL_N=Math.ceil((END+2000-EL_MIN)/EL_STEP)+2, ELEV=new Float32Array(EL_N);
(function(){ const i0=-EL_MIN/EL_STEP; for(let i=i0+1;i<EL_N;i++) ELEV[i]=ELEV[i-1]+gradeAt(EL_MIN+(i-0.5)*EL_STEP)/1000*EL_STEP; for(let i=i0-1;i>=0;i--) ELEV[i]=ELEV[i+1]-gradeAt(EL_MIN+(i+0.5)*EL_STEP)/1000*EL_STEP; })();
function elevAt(p){ const x=clamp((p-EL_MIN)/EL_STEP,0,EL_N-1.001), i=Math.floor(x); return ELEV[i]+(ELEV[i+1]-ELEV[i])*(x-i); }
const visElev = p => (ROUTE.key==='alishan'||ROUTE.visElevate) ? elevAt(p) : 0;
/* 顯示用海拔（遊戲距離有壓縮，阿里山線依比例換算成真實高差 2216 → 2451 m） */
const altitude = p => Math.round(ROUTE.elev0 + elevAt(p)*ROUTE.elevScale);

/* 天氣與時段 */
// Weather follows the simulation clock. Pausing freezes the fronts and a replay
// has the same wet sections at the same times, even without a network connection.
function cloudCover(t){
  const phase=t%180;
  return smooth(12,56,phase)*(1-smooth(83,145,phase));
}
function rainLevel(){
  return ENV.key==='showers'?smooth(.46,.95,cloudCover(S.t)):ENV.rain?1:0;
}
const ENVS = {
  morning:{key:'morning', name:L('晴天早晨','Sunny morning','晴れの朝'), icon:'☀️', clock:8*3600+12*60,  word:L('今天早上','this morning','今朝')},
  dusk:   {key:'dusk',    name:L('黃昏','Dusk','夕暮れ'), icon:'🌇', clock:17*3600+32*60, word:L('傍晚','this evening','夕方')},
  night:  {key:'night',   name:L('夜間','Night','夜'), icon:'🌙', clock:20*3600+12*60, word:L('今晚','tonight','今夜'), night:true},
  rain:   {key:'rain',    name:L('雨天','Rain','雨'), icon:'🌧️', clock:8*3600+12*60,  word:L('下雨的早上','on a rainy morning','雨の朝'), rain:true},
  dawn:   {key:'dawn',    name:L('日出列車','Sunrise train','ご来光列車'), icon:'🌄', clock:4*3600+50*60,  word:L('清晨','before dawn','早朝'), night:true},
  clear:  {key:'clear',   name:L('晴朗','Clear','快晴'), icon:'🌲', clock:9*3600+30*60,  word:L('早上','this morning','朝')},
  showers:{key:'showers', name:L('晴時陣雨','Passing showers','晴れ時々雨'), icon:'🌦️', clock:8*3600+12*60,
    word:L('晴時有雨的早上','on a morning with passing showers','晴れ間と雨が交互に訪れる朝'),
    get rain(){return cloudCover(S.t)>.46;}},
  golden: {key:'golden',  name:L('黃金時刻','Golden hour','ゴールデンアワー'), icon:'🌅', clock:17*3600+5*60, word:L('夕陽斜照的傍晚','in the golden evening light','夕日の差す夕方'), req:'rank4', reqText:L('司機員等級達到「主任司機員」','Reach the Chief driver rank','ランク「主任運転士」で解除')},
  first:  {key:'first',   name:L('首班車','First train','始発'), icon:'🌄', clock:5*3600+5*60, word:L('天剛亮的清晨','at first light','夜明けの早朝'), night:true, req:'night', reqText:L('解鎖成就「夜班司機」','Unlock “Night shift”','実績「夜勤」で解除')},
  mist:   {key:'mist',    name:L('雲霧','Mist','霧'), icon:'🌫️', clock:14*3600+10*60, word:L('起霧的午後','on a misty afternoon','霧の午後')},
};
Object.values(ROUTES).forEach(r=>{ r.envs.push('showers','golden'); if(!r.envs.includes('dawn')) r.envs.push('first'); });
if(ROUTE.metro) ROUTE.envs.push('showers','golden','first');
let ENV = ENVS[ROUTE.envs[0]];

/* ---------- 畫面風格：方塊或寫實（預設） ---------- */
let STYLE='smooth';
try{ const k=JSON.parse(localStorage.getItem('cabStyle')); if(k==='block'||k==='smooth') STYLE=k; }catch(e){}
function setStyle(k){
  STYLE=k;
  try{ localStorage.setItem('cabStyle',JSON.stringify(k)); }catch(e){}
  if(R3) location.reload(); // 已建立的世界需重建
}

/* ---------- 難度模式 ---------- */
const DIFFS = {
  easy:{key:'easy', icon:'🔰', name:L('新手','Beginner','初心者'), desc:L('時刻表寬鬆、扣分減半、提示煞車點與預計停車位置，不會空轉','Relaxed timetable, half penalties, braking cues and predicted stop point, no wheel slip','ゆとりダイヤ・減点半分・ブレーキ開始の合図と停止予測あり・空転なし'),
        timeK:1.15, penK:0.5, atp:5, guide:true, gauge:80, slip:false},
  pro: {key:'pro', icon:'🎯', name:L('專業','Pro','上級'), desc:L('模擬時刻表、扣分加重，超出限速逾 3 km/h 時自動煞車，最後 20 m 顯示停車誤差尺','Simulated timetable, heavier penalties, automatic braking more than 3 km/h over the limit, stop gauge in the last 20 m','模擬ダイヤ・減点増。制限速度を 3 km/h より多く超えると自動制動。停止誤差ゲージは最後の 20 m で表示'),
        timeK:1.0, penK:1.5, atp:3, guide:false, gauge:20, slip:true},
};
let DIFF = DIFFS.easy;
try{ const k=JSON.parse(localStorage.getItem('cabDiff')); if(Object.hasOwn(DIFFS,k)) DIFF=DIFFS[k]; }catch(e){}
function setDiff(k){ DIFF=Object.hasOwn(DIFFS,k)?DIFFS[k]:DIFFS.easy; try{ localStorage.setItem('cabDiff',JSON.stringify(DIFF.key)); }catch(e){} buildSchedule(DIFF.timeK,TRAIN,ENV); }

/* ---------- 車種與遊戲編組 ---------- */
// Consist lengths (m), 中華技術 152「多車種、車型」表 1, coupler to coupler.
const TRA_SERVICE={
  emu3000:['自強號 3000','Tze-Chiang 3000','自強号 3000'],
  chu:['莒光號','Chu-Kuang Express','莒光号'],
  ppush:['推拉式自強號','Push-pull Tze-Chiang','プッシュプル自強号'],
  puyuma:['普悠瑪號','Puyuma Express','普悠瑪号'],
  taroko:['太魯閣號','Taroko Express','太魯閣号']
};
const TRAINS = {
  hualien:[
    {key:'emu800', cars:8, length:164.3, name:L('EMU800 型區間車','EMU800 local train','EMU800形 区間車'), power:0.95, brakeStep:0.13, ebDecel:1.45, sound:'vvvf', pitch:1.0, frame:'#0d1215'},
    {key:'emu900', cars:10, length:205.5, name:L('EMU900 型區間車','EMU900 local train','EMU900形 区間車'), power:1.12, brakeStep:0.145, ebDecel:1.55, sound:'vvvf', pitch:1.25, frame:'#10161c',
     req:'gradeA_hualien', reqText:L('花東線拿到 A 以上評價','Get an A or better on the Hualien line','花東線で A 以上の評価')},
    {key:'emu3000', cars:12, length:245.7, name:L(...TRA_SERVICE.emu3000), sound:'vvvf', pitch:1.4, frame:'#0f1418'},
    // Hauled trains count power cars too. The simulator uses one representative consist.
    {key:'chu', cars:9, length:177.05, loco:17.049, coaches:8, name:L(...TRA_SERVICE.chu), sound:'dc', pitch:.74, frame:'#3d4744'},
    {key:'ppush', cars:14, length:276.6, loco:17.211, coaches:12, name:L(...TRA_SERVICE.ppush), sound:'vvvf', pitch:.89, frame:'#303638'},
    {key:'puyuma', cars:8, length:168.39, tilt:2, name:L(...TRA_SERVICE.puyuma), sound:'vvvf', pitch:1.21, frame:'#393d43'},
    {key:'taroko', cars:8, length:163.49, tilt:5, name:L(...TRA_SERVICE.taroko), sound:'vvvf', pitch:1.09, frame:'#243439'},
    {key:'emu500', cars:4, length:81.3, name:L('EMU500 型區間車','EMU500 local train','EMU500形 区間車'), power:0.86, brakeStep:0.125, ebDecel:1.4, sound:'vvvf', pitch:0.82, frame:'#141a1f',
     req:'rank2', reqText:L('司機員等級達到「司機員」','Reach driver rank “Driver”','運転士ランク「運転士」に到達')},
  ],
  alishan:[
    // The game models a locomotive and three passenger coaches. Actual
    // charters vary by route and stock. https://afrch.forest.gov.tw/0000060
    {key:'dl', cars:4, coaches:3, length:52, name:L('柴油機車','Diesel locomotive','ディーゼル機関車'), power:0.9, brakeStep:0.13, ebDecel:1.25, sound:'diesel', frame:'#0d1215'},
    {key:'sl31', cars:4, coaches:3, length:52, name:L('蒸汽機車 SL-31（Shay 型）','Steam loco SL-31 (Shay)','蒸気機関車 SL-31（シェイ式）'), power:0.82, brakeStep:0.12, ebDecel:1.15, sound:'steam', frame:'#1a1410',
     req:'sunrise', reqText:L('解鎖成就「祝山看日出」','Unlock “Sunrise at Zhushan”','実績「祝山のご来光」を解除')},
    {key:'hinoki', cars:4, coaches:3, length:52, name:L('柴油機車＋檜木客車','Diesel locomotive with cypress coaches','ディーゼル機関車＋ヒノキ客車'), power:0.95, brakeStep:0.13, ebDecel:1.25, sound:'diesel', frame:'#2a1c12',
     req:'rank4', reqText:L('司機員等級達到「主任司機員」','Reach driver rank “Chief driver”','運転士ランク「主任運転士」に到達')},
  ],
  pingxi:[
    {key:'dr1000', cars:4, length:79.1, name:L('DR1000 型柴油客車','DR1000 diesel railcar','DR1000形 気動車'), power:0.5, brakeStep:0.085, ebDecel:0.95, sound:'diesel', frame:'#171a18'},
  ],
  tamsui:[
    {key:'c381', name:L('C381 型電聯車','Type C381 train','C381形 電車'), power:1.1, brakeStep:0.14, ebDecel:1.4, sound:'vvvf', pitch:1.2, frame:'#0d1215'},
    {key:'c301', name:L('C301 型電聯車（第一代）','Type C301 train (first generation)','C301形 電車（初代）'), power:0.95, brakeStep:0.13, ebDecel:1.35, sound:'resistor', pitch:0.8, frame:'#141a20',
     req:'gradeA_tamsui', reqText:L('淡水線拿到 A 以上評價','Get an A or better on the Tamsui Line','淡水線で A 以上の評価')},
    {key:'c321', name:L('C321 型電聯車','Type C321 train','C321形 電車'), power:1.0, brakeStep:0.135, ebDecel:1.4, sound:'vvvf', pitch:0.9, frame:'#12171c',
     req:'rank4', reqText:L('司機員等級達到「主任司機員」','Reach driver rank “Chief driver”','運転士ランク「主任運転士」に到達')},
    {key:'c371', name:L('C371 型電聯車','Type C371 train','C371形 電車'), power:1.02, brakeStep:0.135, ebDecel:1.4, sound:'vvvf', pitch:1.0, frame:'#10161b',
     req:'rank2', reqText:L('司機員等級達到「司機員」','Reach driver rank “Driver”','運転士ランク「運転士」に到達')},
  ],
  airport:[
    {key:'ap1000', cars:4, length:82, name:L('機場捷運 1000 型（普通車）','Airport MRT 1000 series (commuter)','空港MRT 1000形（普通車）'), power:1.12, brakeStep:0.14, ebDecel:1.45, sound:'vvvf', pitch:1.15, frame:'#0d1215'},
    {key:'ap2000', cars:5, length:102, name:L('機場捷運 2000 型（直達車車型）','Airport MRT 2000 series (express stock)','空港MRT 2000形（直達車の車両）'), power:1.2, brakeStep:0.145, ebDecel:1.5, sound:'vvvf', pitch:1.32, frame:'#140f1c',
     req:'gradeA_airport', reqText:L('機場捷運拿到 A 以上評價','Get an A or better on the Airport MRT','空港MRTで A 以上の評価')},
  ],
  keiyo:[
    {key:'e233', name:L('E233 系 5000 番台','E233-5000 series','E233系5000番台'), power:1.05, brakeStep:0.14, ebDecel:1.45, sound:'vvvf', pitch:1.1, frame:'#0d1215'},
    {key:'k209', name:L('209 系 500 番台','209-500 series','209系500番台'), power:0.95, brakeStep:0.135, ebDecel:1.4, sound:'vvvf', pitch:0.92, frame:'#11161a',
     req:'gradeA_keiyo', reqText:L('京葉線拿到 A 以上評價','Get an A or better on the Keiyō Line','京葉線で A 以上の評価')},
    {key:'k201', name:L('201 系（京葉線舊型車）','201 series (former Keiyō stock)','201系（京葉線の旧型）'), power:0.85, brakeStep:0.13, ebDecel:1.35, sound:'resistor', pitch:0.75, frame:'#161a1c',
     req:'rank4', reqText:L('司機員等級達到「主任司機員」','Reach driver rank “Chief driver”','運転士ランク「主任運転士」に到達')},
    {key:'k205', name:L('205 系（京葉線舊型車）','205 series (former Keiyō stock)','205系（京葉線の旧型）'), power:0.88, brakeStep:0.13, ebDecel:1.35, sound:'resistor', pitch:0.85, frame:'#151a1d',
     req:'rank3', reqText:L('司機員等級達到「資深司機員」','Reach driver rank “Senior driver”','運転士ランク「ベテラン運転士」に到達')},
  ],
  keikyu:[
    {key:'kk1000', cars:6, length:108, name:L('京急新 1000 形','Keikyū New 1000','京急新1000形'), power:1.05, brakeStep:0.14, ebDecel:1.45, sound:'vvvf', pitch:1.05, frame:'#0d1215'},
    {key:'kk2100', cars:8, length:144, name:L('京急 2100 形（早期音階聲）','Keikyū 2100 (original inverter sound)','京急2100形（登場時の音階）'), power:1.1, brakeStep:0.14, ebDecel:1.45, sound:'doremi', pitch:1.0, frame:'#1a1012',
     req:'gradeA_keikyu', reqText:L('京急線拿到 A 以上評價','Get an A or better on the Keikyū line','京急線で A 以上の評価')},
    {key:'kk600', cars:8, length:144, name:L('京急 600 形','Keikyū 600 series','京急600形'), power:1.02, brakeStep:0.14, ebDecel:1.45, sound:'vvvf', pitch:0.95, frame:'#1c1012',
     req:'rank4', reqText:L('司機員等級達到「主任司機員」','Reach driver rank “Chief driver”','運転士ランク「主任運転士」に到達')},
    {key:'kk800', cars:6, length:108, name:L('京急 800 形（2019 年退役）','Keikyū 800 (retired 2019)','京急800形（2019年引退）'), power:1.0, brakeStep:0.14, ebDecel:1.45, sound:'resistor', pitch:0.95, frame:'#1c1012',
     req:'rank3', reqText:L('司機員等級達到「資深司機員」','Reach driver rank “Senior driver”','運転士ランク「ベテラン運転士」に到達')},
  ],
  enoden:[
    // Enoden museum dimensions per articulated pair. Couple a 25.4 m pair behind each lead set.
    {key:'e1000', cars:4, length:50.8, name:L('江之電 1000 形','Enoden Type 1000','江ノ電 1000形'), power:0.9, brakeStep:0.13, ebDecel:1.4, sound:'resistor', pitch:0.9, frame:'#0d1215'},
    {key:'e300', cars:4, length:49.5, name:L('江之電 300 形（305 編成領頭）','Enoden Type 300 (set 305 leading)','江ノ電 300形（先頭は305編成）'), power:0.78, brakeStep:0.12, ebDecel:1.3, sound:'resistor', pitch:0.7, frame:'#16201a',
     req:'pro_enoden', reqText:L('用專業模式把江之電開到江之島','Finish the Enoden in Pro mode','上級モードで江ノ電を完走')},
    {key:'e10', cars:4, length:50.8, name:L('江之電 10 形（復古車領頭）','Enoden Type 10 (retro set leading)','江ノ電 10形（レトロ車両が先頭）'), power:0.88, brakeStep:0.125, ebDecel:1.35, sound:'resistor', pitch:0.8, frame:'#1c1a12',
     req:'rank4', reqText:L('司機員等級達到「主任司機員」','Reach driver rank “Chief driver”','運転士ランク「主任運転士」に到達')},
    {key:'e500', cars:4, length:50.8, name:L('江之電 500 形（第二代）','Enoden Type 500 (2nd generation)','江ノ電 500形（2代目）'), power:0.92, brakeStep:0.13, ebDecel:1.4, sound:'vvvf', pitch:1.0, frame:'#0f1a14',
     req:'rank2', reqText:L('司機員等級達到「司機員」','Reach driver rank “Driver”','運転士ランク「運転士」に到達')},
  ],
};
/* [起動加速度, 定扭矩區上限 m/s（模擬）, 常用最大減速度, 緊急減速度, 估算標記]
   鐵道局表 2-6 的 km/h/s 換成 m/s²。日系車保留原模擬值，待逐車查核。 */
const railReport='https://www.rb.gov.tw/public/upimgs/A00/112/7-鐵道車輛整車設計自主提升計畫先期研析與規劃全期成果報告.pdf#page=30';
const rates=(acc,vb,svc,eb)=>[acc/3.6,vb,svc/3.6,eb/3.6,0];
const SPECS={
  t700:[.56,32,.78,1,1],
  n700s:[.72,24,.84,1.05,1],
  emu800:rates(2.52,13.9,4.32,4.68), emu900:rates(2.52,13.9,4.32,4.68),
  emu500:rates(2.88,11,2.84,3.12), emu3000:rates(2.52,8.3,3.6,4.32),
  // Gameplay curves, not measured or certified braking distances.
  chu:[.38,12,.68,.93,1], ppush:[.52,12.5,.83,1.06,1],
  puyuma:[.68,12,.98,1.18,1], taroko:[.64,12.7,.95,1.15,1],
  // 常用減速度 2.448 km/h/s。起動加速度由 385 馬力與自重估算。
  dr1000:[.5,9.5,2.448/3.6,.95,1],
  c381:rates(3.6,10,3.6,4.68), c301:rates(3.6,10,3.6,4.68),
  c321:rates(3.6,10,3.6,4.68), c371:rates(3.6,10,3.6,4.68),
  ap1000:rates(3.96,12,3.6,4.68), ap2000:rates(3.96,12,3.6,4.68),
  urbos:[1.1,10,1.2,2.8,1], // Estimated traction and braking for the low-floor tram.
  danhai:rates(4.104,10,4.32,10.08), ankeng:rates(4.104,10,4.32,10.08),
  c370:rates(3.6,10,3.6,8.46),
  medium:[1,10,1,1.3,1],
  e233:[2.5/3.6,11,4.2/3.6,4.5/3.6,1], k209:[2.5/3.6,10,3.6/3.6,4.7/3.6,1], k205:[2.4/3.6,9,3.5/3.6,4.5/3.6,1], k201:[2.5/3.6,9,3.5/3.6,5.0/3.6,1],
  kk1000:[3.5/3.6,11,4.0/3.6,4.5/3.6,1], kk2100:[3.5/3.6,11,4.0/3.6,4.5/3.6,1], kk800:[3.5/3.6,10,4.0/3.6,4.5/3.6,1], kk600:[3.5/3.6,11,4.0/3.6,4.5/3.6,1],
  e1000:[2.0/3.6,8,3.5/3.6,4.0/3.6,1], e10:[2.0/3.6,8,3.5/3.6,4.0/3.6,1], e300:[2.0/3.6,8,3.5/3.6,4.0/3.6,1], e500:[2.0/3.6,8,3.5/3.6,4.0/3.6,1],
};
TRAINS.yamanote=[{key:'e235',name:L('E235 系 0 番台','E235-0 series','E235系0番台'),power:.83,brakeStep:.145,ebDecel:1.4,sound:'vvvf',pitch:1.14,frame:'#14231f'}];
TRAINS.chuo=[{key:'e233chuo',name:L('E233 系 0 番台','E233-0 series','E233系0番台'),power:.83,brakeStep:.139,ebDecel:1.35,sound:'vvvf',pitch:1.02,frame:'#20222a'}];
TRAINS.haneda=[{...TRAINS.keikyu[0]}];
// The published ST figures cover formation and line speed. Keep the estimated
// THSR performance curve and platform length until specific values are available.
SPECS.n700st=SPECS.t700;
TRAINS.thsr=[
  {key:'t700',name:'700T',cars:12,length:304,sound:'vvvf',pitch:.76,frame:'#2a3034'},
  {key:'n700st',name:'N700ST',cars:12,length:304,sound:'vvvf',pitch:.82,frame:'#39424b',
    note:L('台灣高鐵預計於 2027 年啟用 N700ST。遊戲試駕版參考 N700S 與高鐵模擬機，儀表配置與加減速為推估。','THSR plans to introduce the N700ST in 2027. This preview draws on the N700S and THSR simulator. Cab layout, acceleration and braking are approximate.','台湾高鉄は2027年にN700STの営業運転を開始する予定です。ゲームではN700Sと台湾高鉄のシミュレーターを参考に、計器配置と加減速性能を推定しています。')}
];
TRAINS.shinkansen=[{key:'n700s',name:'N700S',power:.72,brakeStep:.105,ebDecel:1.05,sound:'vvvf',pitch:.82,frame:'#102637'}];
if(ROUTE.metro){
  const fleet={
    c:['urbos','CAF Urbos 3'],
    a:['ap1000','機捷 1000 型普通車'],v:['danhai','淡海輕軌 行武者號'],k:['ankeng','安坑輕軌'],
    br:['c370','文湖線 370 型'],y:['medium','環狀線中運量電聯車'],lb:['medium','中運量電聯車'],sb:['medium','中運量電聯車'],
    r:['c381','C381 型'],g:['c381','C381 型'],o:['c371','C371 型'],bl:['c321','C321 型'],
    r22a:['c371','C371 型'],g03a:['c371','C371 型']
  };
  const [key,name]=fleet[ROUTE.metro]||['medium',ROUTE.train];
  const model=[...TRAINS.airport,...TRAINS.tamsui].find(t=>t.key===key);
  const localized=model?.name||({urbos:name,ap1000:ROUTE.train,danhai:ROUTE.name,ankeng:ROUTE.name,c370:L(name,'Wenhu 370','文湖線370形'),medium:L(name,'Medium-capacity EMU','中量電車')})[key]||key.toUpperCase();
  const tram={cars:ROUTE.cars,length:ROUTE.trainLen,sound:'vvvf',pitch:1.08,frame:'#132624'};
  TRAINS[ROUTE.key]=[{...(key==='urbos'?tram:model||TRAINS.tamsui[0]),key,name:LANG==='zh'?name:localized}];
}
// Keep branch-line consists separate from long-distance main-line scenarios.
const lineFleets={...TRAINS};
const intercityTrips=['coast','south','chishang','yilanWest'];
if(typeof ISLAND_DATA!=='undefined')for(const t of ISLAND_DATA)if(t.intercity)intercityTrips.push(t.id);
const hasIntercity=ROUTE.key==='hualien'||intercityTrips.includes(ROUTE.journey?.id);
const intercityFleet=TRAINS.hualien.filter(t=>t.key==='emu800'||TRA_SERVICE[t.key]);
if(ROUTE.journey&&ROUTE.electric){
  TRAINS[ROUTE.key]=hasIntercity?intercityFleet:[TRAINS.hualien[0]];
  ROUTE.train=TRAINS[ROUTE.key][0].name;
}
Object.values(TRAINS).flat().forEach(t=>{ const sp=SPECS[t.key];
  if(ROUTE.mrt && typeof metroControls!=='undefined')t.master=metroControls.profile(t.key);
  if(sp){ [t.acc,t.vb,t.svc,t.eb]=sp; t.est=!!sp[4]; t.power=t.acc; t.brakeStep=t.svc/(t.master?.brake||8); t.ebDecel=t.eb; }
  else { t.acc=t.power; t.vb=9; t.svc=t.brakeStep*8; t.eb=t.ebDecel; t.est=true; } });
const specText=t=>{ const J=ROUTES[Object.keys(TRAINS).find(k=>TRAINS[k].includes(t))]; const kmh=J&&(J.japan||J.jpSign);
  const f=v=>kmh?(v*3.6).toFixed(1):v.toFixed(2), u=kmh?' km/h/s':' m/s²';
  return (t.cars?formationText(t)+' · ':'')+L(`起動 ${f(t.acc)}・常用 ${f(t.svc)}・緊急 ${f(t.eb)}${u}${t.est?'（估計）':''}`,`Start ${f(t.acc)} · service ${f(t.svc)} · emergency ${f(t.eb)}${u}${t.est?' (est.)':''}`,`起動 ${f(t.acc)}・常用 ${f(t.svc)}・非常 ${f(t.eb)}${u}${t.est?'（推定）':''}`); };
// Public catalogue slugs distinguish the E1000 locomotive from Enoden 1000.
const trainSlug=t=>t.key==='chu'?'chukuang':t.key==='ppush'?'e1000':t.key;
const selectedStock=()=>{
  const id=new URLSearchParams(location.search).get('train')?.toLowerCase();
  return id&&TRAINS[ROUTE.key].find(t=>t.key===id||trainSlug(t)===id||
    (t.key==='puyuma'&&id==='temu2000')||(t.key==='taroko'&&id==='temu1000'));
};
const trainPreference='cabTrain_'+(hasIntercity&&ROUTE.journey?'trip-'+ROUTE.journey.id:ROUTE.key);
let TRAIN = TRAINS[ROUTE.key][0];
try{ const k=JSON.parse(localStorage.getItem(trainPreference)); const t=TRAINS[ROUTE.key].find(x=>x.key===k); if(t) TRAIN=t; }catch(e){}
if(hasIntercity) TRAIN=selectedStock()||TRAIN;
if(THSR){
  const key=new URLSearchParams(location.search).get('train')?.toLowerCase();
  TRAIN=TRAINS.thsr.find(t=>t.key===key||t.name.toLowerCase()===key)||TRAIN;
}
const isN700ST=()=>THSR&&TRAIN.key==='n700st';
function formationText(t){
  if(t.key==='n700st')return L('12 輛 · 約 300 m','12 cars · ~300 m','12両 · 約300 m');
  return L(t.cars+' 輛',t.cars+' cars',t.cars+'両')+' · '+t.length+' m';
}
function configureTrain(t){
  TRAIN=t;
  // 120 is the simulated Hualien ceiling for tilting stock. Temporary
  // restrictions and signals can still override both plates.
  const upper=!!(tiltLimits&&t.tilt);
  LINE_MAX=upper?TRA_TILT_MAX:ROUTE.lineMax;
  LIMITS=upper?tiltLimits:ROUTE.limits;
  buildSchedule(DIFF.timeK,t,ENV);
  Object.assign(ROUTE,{power:t.power, brakeStep:t.brakeStep, ebDecel:t.ebDecel});
  if(t.cars&&t.length){
    TRAIN_LEN=t.length;
    Object.assign(ROUTE,{cars:t.cars,trainLen:t.length,train:t.name+' · '+formationText(t)});
  }
}
configureTrain(TRAIN);
/* 車站附近的觀光景點指示牌 */
const SIGHTS = {
  '林口':['三井 OUTLET →'], '長庚醫院':['長庚醫院 ←'], '機場第一航廈':['出境大廳 →'],
  '吉安':['慶修院 →'], '志學':['東華大學 ←'], '壽豐':['鯉魚潭 →','雲山水 →'],'豐田':['豐田移民村'],
  '西日暮里':['諏方神社'],'田端':['田端文士村'],'駒込':['六義園'],
  '三貂嶺':['瀑布群步道'], '十分':['十分瀑布','十分老街'], '望古':['望古瀑布'], '嶺腳':['嶺腳瀑布'], '平溪':['平溪老街'], '菁桐':['菁桐老街','石底大斜坑'],
  '阿里山':['神木群 →'], '祝山':['觀日平台 →'],
  '北投':['北投溫泉 →'], '關渡':['關渡宮 →','關渡自然公園 →'], '紅樹林':['紅樹林保護區 →'], '淡水':['淡水老街 →','漁人碼頭 →'],
  '北品川':['旧東海道 品川宿 →'],
  '七里濱':['七里ヶ浜海岸 →'], '鎌倉高校前':['踏切 撮影はマナーを守って'], '腰越':['腰越漁港 →'], '江之島':['江の島 →','江島神社 →'],
};
let BASE_CLOCK = ENV.clock;

// Every route retains its own stop chainages. The survey is already resampled to them.
// Zoning for the game. The centreline is based on N02, the plots are illustrative.
function tokyoCorridor(track){
  const {bearing}=track,loop=ROUTE.key==='yamanote',lots=[];
  const rnd=n=>{const v=Math.sin(n*71.41)*589.23;return v-Math.floor(v);};
  const left=bearing.map((_,i)=>(loop?i>336&&i<525:i>762&&i<889)?'T':'B').join('');
  const right=bearing.map((_,i)=>!loop&&(i>191&&i<364||i>428&&i<648)?'~':'B').join('');
  for(let s=0;s<END-6;s+=19){
    const office=s<880||!loop&&s>9350;
    const index=Math.floor(s/10);
    for(const side of [-1,1]){
      const open=(side>0?right:left)[index]!=='B';
      for(let j=0;j<3;j++){
        const k=s+side*107+j*49;
        if(open&&j<2||rnd(k)<.16)continue;
        const x=side*([side>0||!loop?42:29,84,151][j]+rnd(k+23)*14);
        if(x*(bearing[index+1]-bearing[index])>5300)continue;
        lots.push([s+rnd(k+32)*6,x,office?38+rnd(k+9)*98:13+rnd(k+49)*(j===2?61:24),13+9*rnd(k+11)]);
      }
    }
  }
  return {bearing,left,right,lots};
}
function highSpeedCorridor(){
  const n=1+END/10, bearing=new Float64Array(n);
  let cover='';
  for(let i=0;i<n;i++){
    const k=Math.floor(i/10), t=(i%10)/10;
    bearing[i]=(THSR_HEAD[k]-THSR_HEAD[0]+((THSR_HEAD[k+1]??THSR_HEAD[k])-THSR_HEAD[k])*t)/10;
    const s=i*10;
    cover+=s<23000||s>341000||STATIONS.some(st=>Math.abs(st.pos-s)<1700)?'U':
      s>85000&&s<162000?'T':'F';
  }
  return {bearing,left:cover,right:cover,lots:[]};
}
const corridor=ROUTE.journey?{left:'T',right:'T',lots:[]}:THSR?highSpeedCorridor():ROUTE.metro?null:ROUTE.tokyoJR?tokyoCorridor(TOKYO_TRACK[ROUTE.extended?'komagome':ROUTE.key]):RAIL_MAP[ROUTE.key];
function kAt(p){
  if(corridor?.bearing){
    const i=Math.floor(p/10), angles=corridor.bearing;
    return i<0||i+1>=angles.length?0:(angles[i+1]-angles[i])/10000;
  }
  let k=0; for(const c of CURVES){ if(p>c.s && p<c.e){ const ease=c.ease??40; k+=c.k*Math.min(1,(p-c.s)/ease,(c.e-p)/ease); } } return k; }
const HSTEP=5, HN=Math.ceil((END+800)/HSTEP)+2, HEAD=new Float32Array(HN);
for(let i=1;i<HN;i++) HEAD[i]=HEAD[i-1]+kAt((i-0.5)*HSTEP)*HSTEP;
function headAt(p){ const x=Math.max(0,Math.min(HN-1.001,p/HSTEP)); const i=Math.floor(x); return HEAD[i]+(HEAD[i+1]-HEAD[i])*(x-i); }
// Heading averaged across the car and both bogies, so short map segments
// never jolt the horizon. The cab, passenger view and film use one roll model.
function bodyTilt(p){
  if(!TRAIN.tilt||S.express||S.v<3||reduceMotion.matches)return 0;
  const bend=(headAt(p+36)-headAt(p-36))/72;
  const max=TRAIN.tilt*Math.PI/180;
  return -max*Math.tanh(bend*S.v*S.v/1.2);
}
function rnd(i){ let x=Math.imul((i|0)^0x9e3779b9,0x85ebca6b); x^=x>>>13; x=Math.imul(x,0xc2b2ae35); x^=x>>>16; return (x>>>0)/4294967296; }
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{ const t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); };
const nLabel=n=> TRAIN.master&&!S.express?metroControls.label(n):n>0?'P'+n : n===0?'N' : n===-9?'EB' : 'B'+(-n);
const pad=n=>String(n).padStart(2,'0');
function fmtClock(sec){ const s=((Math.floor(sec)%86400)+86400)%86400; return pad(Math.floor(s/3600))+':'+pad(Math.floor(s/60)%60)+':'+pad(s%60); }
function fmtDur(sec){ const s=Math.round(Math.abs(sec)); return pad(Math.floor(s/60))+':'+pad(s%60); }
function fmtErr(e){ return (e>=0?'+':'−')+Math.abs(e).toFixed(1)+' m'; }

