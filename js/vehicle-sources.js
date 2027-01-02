/* Link to the publisher's page. No third-party photos are embedded or prefetched. */
'use strict';

const vehicleSource=(()=>{
  const commons='Wikimedia Commons';
  const photo=file=>'https://commons.wikimedia.org/wiki/File:'+file;
  const gallery=category=>'https://commons.wikimedia.org/wiki/Category:'+category;
  const source=(title,url,note,interior)=>interior?{title,url,note,interior}:{title,url,note};
  const thsr=L('台灣高鐵','Taiwan High Speed Rail','台湾高鉄');
  const nt=L('新北捷運','New Taipei Metro','新北メトロ');
  const lrt='https://www.ntmetro.com.tw/basic/?mode=detail&node=19';
  const zhushan='https://blair-train.blogspot.com/2014/03/blog-post.html';
  const enodenViews='https://tetsudou-tabi.com/outlook-train-enoshima-electric-railway/';
  const tra=series=>source(commons,gallery('TRA_'+series),
    L(series+' 實車與車內照片，車廂配置隨批次和改裝而異。',series+' photos. Interiors vary by batch and refit.',series+'の実車写真。製造時期や改造により車内の仕様が異なります。'),
    gallery('Train_interiors_of_TRA_'+series));
  const taipei=(model,note)=>source('2427 Junction','https://2427junction.com/taiwantaipei'+model+'.html',note,gallery(model.toUpperCase()+'_interiors'));
  const airport=(series,note)=>source('2427 Junction','https://2427junction.com/taiwantaoyuancar'+series+'.html',note,gallery('Taoyuan_Metro_'+series+'_series_interiors'));
  const enoden=(series,note,interior)=>source(L('江之電博物館','Enoden Museum','江ノ電博物館'),'https://www.enoden.co.jp/fan/museum/vehicle/'+series+'/',note,interior);
  const keikyu=(series,interior)=>source(L('京急電鐵','Keikyu','京急電鉄'),'https://www.keikyu.co.jp/ride/train/',
    L('在京急車輛介紹選「'+series+'形」。不同批次的座椅可能不同。','Select '+series+'形 in the Keikyu guide. Seats vary by batch.','京急の車両紹介で「'+series+'形」を選択。製造時期により座席が異なります。'),
    photo(interior));
  const keiyo=(group,series)=>source(commons,gallery(group+'_(Keiy%C5%8D_Line)'),
    L('外觀為京葉線'+series+' 系，車內相簿也收錄其他路線的同系列列車。','Keiyō Line '+series+' series exterior. The interior gallery includes the same series on other lines.','京葉線の'+series+'系。車内写真には他路線の同系列も含まれます。'),
    gallery('Train_interiors_of_'+(series==='209'?'JR_East_209':'JNR_'+series+'_(JR_East)')));
  const fleet={
    emu500:tra('EMU500'),emu800:tra('EMU800'),emu900:tra('EMU900'),emu3000:tra('EMU3000'),
    chu:source(commons,photo('TRA_E229_with_Chu-kuang_Express_at_Xizhi_Station_20140602.jpg'),
      L('E200 牽引八節莒光號客車。儀表參考同為 GE 製的 E400 駕駛台（圖 1.5-7）。','An E200 hauls eight coaches. Gauges are based on a related GE model, the E400 (Fig. 1.5-7).','E200形が客車8両を牽引。計器は同じGE製のE400形運転台（図1.5-7）を参考にしています。'),
      photo('TRA_35FPK10500_interior_at_Chaozhou_Station_20160528.jpg')),
    ppush:source(commons,photo('TRA_E1000_Push-pull_Express_train_on_the_Western_Line.jpg'),
      L('兩端各一輛 E1000，中間十二節客車。駕駛台參考 E1033，螢幕內容為遊戲模擬。','Two E1000s flank twelve coaches. The desk is based on E1033, with simulated displays.','客車12両の前後にE1000形を連結。運転台はE1033を参考にし、画面にはゲーム内の情報を表示します。'),
      photo('20220714_TRA_PPT1168_Train_interior_04.jpg')),
    puyuma:source(commons,photo('台鐵普悠瑪.jpg'),
      L('紅白塗裝的 TEMU2000 型。','TEMU2000 in red and white.','赤と白のTEMU2000形。'),'https://2427junction.com/taiwantratemu2000int.html'),
    taroko:source(commons,photo('豐村平交道_(32736588913).jpg'),
      L('橘色腰帶的 TEMU1000 型。','TEMU1000 with an orange stripe.','オレンジ帯のTEMU1000形。'),'https://www.travel-taiwan-rail.idv.tw/Taiwan_trains/page/Taroko.htm'),
    dr1000:source(commons,gallery('TRA_DR1000'),
      L('DR1000 型柴油客車，也行駛集集線與內灣線。遊戲的駕駛台為示意。','DR1000 diesel railcars also run on the Jiji and Neiwan lines. The simulated cab is approximate.','DR1000形気動車。集集線と内湾線でも運行。ゲームの運転台はイメージです。'),
      gallery('Train_interiors_of_TRA_DR1000')),
    t700:source(commons,photo('THSR_700T_TR17_20130907.jpg'),
      L('700T 的車頭與標準車廂座椅。部分列車已更換椅布。','700T nose and standard seats. Some sets have new upholstery.','700Tの先頭部と普通車の座席。座席の表地を更新した編成もあります。'),
      photo('THSR_700T_seat_2nd.jpg')),
    n700st:source(thsr,'https://www.thsrc.com.tw/event/thsr20/n700st/index.html',
      L('高鐵公布的 N700ST 外觀與標準車廂。遊戲中的駕駛台為推估。','THSR’s N700ST exterior and standard cabin. The simulated cab is approximate.','台湾高鉄が公開したN700STの外観と普通車。ゲームの運転台は推定です。'),
      'https://www.thsrc.com.tw/event/thsr20/n700st/img/photo/p3.jpg'),
    dl:source(L('林鐵及文資處','Alishan Forest Railway','阿里山森林鉄路'),'https://afrch.forest.gov.tw/0000106',
      L('林鐵歷代柴油機車，客車以祝山線型為例。','Alishan diesel classes with a Zhushan Line coach example.','歴代のディーゼル機関車と祝山線用客車の例。'),zhushan),
    sl31:source(commons,gallery('Alishan_Railway_31'),
      L('31 號蒸汽機車。遊戲搭配檜木客車，實際編組依活動而異。','Steam locomotive No. 31. The game pairs it with cypress coaches. Actual consists vary by event.','31号蒸気機関車。ゲームではヒノキ客車を連結。実際の編成はイベントにより異なります。'),photo('AFR_TC_Interior.jpg')),
    hinoki:source(L('台灣車輛','Taiwan Rolling Stock','台湾車輌'),'https://www.trsc.com.tw/train/tran-58ab997330474',
      L('對照林鐵檜木客車的木造車身與座艙。','Compare the wooden body and interior of the Alishan cypress coach.','阿里山のヒノキ客車の木造車体と車内を比較できます。'),
      photo('AFR_TC_Interior.jpg')),
    c301:taipei('c301',L('首代 301 型，可比較更新前後的座位和吊環。','First-generation C301 seating and straps before and after refurbishment.','初代301型。更新前後の座席とつり革を比較できます。')),
    c321:taipei('c321',L('321 型的車頭、吊環和縱橫混合座椅。','C321 front, straps and mixed seating layout.','321型の前面、つり革、ロングシートとクロスシートの配置。')),
    c371:taipei('c371',L('371 型有不同編組，先頭車與中間車的座位配置有別。','C371 formations vary. End and intermediate cars have different layouts.','371型は編成により先頭車と中間車で座席配置が異なります。')),
    c381:taipei('c381',L('381 型的雙藍線外觀、弧形扶手與座椅。','C381 twin blue stripes, curved handrails and seats.','381型の青い二本帯、曲線の手すりと座席。')),
    c370:source('2427 Junction','https://2427junction.com/taiwantaipeicarbt.html',
      L('文湖線 370 型的車身和縱向座椅。實車採自動駕駛。','Wenhu Line 370 body and bench seats. The real trains run automatically.','文湖線370型の外観とロングシート。実車は自動運転です。')),
    ap1000:airport(1000,L('藍色普通車，座椅沿側牆排列。','Blue commuter train with seats along the side walls.','青色の普通車。座席はロングシートです。')),
    ap2000:airport(2000,L('紫色直達車，採固定方向的橫排座椅。遊戲沿用普通車停站。','Purple express with fixed transverse seats. The game uses commuter stops.','紫色の直達車は固定式クロスシート。ゲームでは普通車の停車駅で走ります。')),
    danhai:source(nt,lrt,L('淡海輕軌的水藍色車身與低地板車廂。','Blue Danhai light rail tram and low-floor interior.','淡海ライトレールの水色の車体と低床車内。'),photo('Inside_of_Danhai_LRT_Tram_20190219.jpg')),
    urbos:source(L('高雄市捷運局','Kaohsiung Mass Rapid Transit Bureau','高雄市捷運局'),
      'https://mtbu.kcg.gov.tw/FAQs/C004600?PageType=1&id=197ec037-d14b-460e-9c86-f1b677a76d93',
      L('白色與珍珠綠的五節低地板列車，全長 34.16 公尺。','A white and pearl-green low-floor tram with five sections, 34.16 m long.','白とパールグリーンの5車体連接低床車。全長34.16 m。')),
    ankeng:source(nt,lrt,L('頁面中的金色列車是安坑輕軌，水藍色為淡海輕軌。','The gold tram serves Ankeng. The blue tram serves Danhai.','金色が安坑、水色が淡海の車両です。')),
    e1000:enoden(1000,L('1000 形有多種塗裝，車內以長椅為主。','Type 1000 liveries vary. The saloon has longitudinal seats.','1000形は複数の塗装があり、車内はロングシートです。'),enodenViews),
    e300:enoden(300,L('300 形，車內照片為 305、355 號車組。','Type 300 with interior photos of set 305–355.','300形。車内写真は305–355編成です。'),'https://www.uraken.net/rail/chiho/enoden/300.html'),
    e10:enoden(10,L('10 形的復古塗裝、木紋車廂與車端橫排椅。','Retro Type 10 livery, wood grain and transverse seats at the ends.','10形のレトロな外観、木目調の車内と車端のクロスシート。'),'https://www.uraken.net/rail/chiho/enoden/10.html'),
    e500:enoden(500,L('第二代 500 形，兩端駕駛室後方的座位不同。','Second-generation Type 500. The seats behind each cab differ.','2代目500形。両端の運転台後ろで座席配置が異なります。'),enodenViews),
    kk1000:keikyu(1000,'Keikyu_Series1000-1096_Inside.jpg'),
    kk2100:keikyu(2100,'Inside-keikyu2100-1.jpg'),
    kk600:keikyu(600,'Keikyu_600gata_interior.JPG'),
    kk800:source(commons,gallery('Keikyu_800_series'),L('已退役的京急 800 形，照片為過去的營運紀錄。','Archive photos of the retired Keikyu 800 series.','引退した京急800形の記録写真です。'),'https://ishikari210.blog.fc2.com/blog-entry-58.html'),
    e233:source(commons,gallery('JR_East_E233-5000'),
      L('外觀為京葉線 5000 番台，車內相簿涵蓋多款 E233 系。','Keiyō Line 5000 subseries. The interior gallery covers several E233 variants.','京葉線の5000番台。車内写真には他のE233系も含まれます。'),gallery('Train_interiors_of_JR_East_E233')),
    k209:keiyo('JR_East_209-500','209'),k201:keiyo('JNR_201','201'),k205:keiyo('JNR_205','205'),
    e235:source(commons,gallery('JR_East_E235-0'),L('山手線 E235 系 0 番台。','Yamanote Line E235-0 series.','山手線のE235系0番台。'),gallery('Train_interiors_of_JR_East_E235-0')),
    e233chuo:source(commons,gallery('JR_East_E233-0'),L('中央線 E233 系 0 番台，車內照片為普通車。','Chūō Line E233-0 series with an ordinary car interior.','中央線のE233系0番台。車内写真は普通車です。'),photo('Series-E233-0_Inside.jpg')),
    n700s:source(commons,gallery('Shinkansen_N700S-0'),
      L('JR 東海 N700S。座位指南另含其他東海道新幹線車型。','JR Central N700S. The seat guide covers multiple Tokaido Shinkansen models.','JR東海のN700S。座席ガイドは東海道新幹線の他形式も含みます。'),'https://travel.jr-central.co.jp/plan/tokushu/shinkansen/seat/'),
    lb:source(nt,'https://www.ntmetro.com.tw/basic/?node=10012',
      L('三鶯線的兩節式電聯車。實車採自動駕駛。','Two-car Sanying Line trains operate automatically.','三鶯線の2両編成。実車は自動運転です。'),'https://www.dorts.ntpc.gov.tw/documentary/articleInfo/DJPZE3Ao2Kx3'),
  };
  const circular=photo('TRTC_Circular_Line_EMU_train_by_ntpcdorts.jpg');
  const cabin=gallery('Taipei_Metro_C610_Interiors');
  fleet.y=source(commons,circular,L('環狀線中運量列車的外觀與車廂。','Circular Line medium-capacity train exterior and interior.','環状線の中量電車の外観と車内。'),cabin);
  fleet.medium=source(commons,circular,L('規劃路線以環狀線列車作同級參考，實際車型以營運單位公告為準。','The planned line uses the Circular Line train as a comparison. Final rolling stock may differ.','計画路線の参考例として環状線の車両を掲載。実際の車種は異なる場合があります。'),cabin);
  // References for the desk only. Different batches and heritage vehicles
  // have different equipment. No source image is downloaded by the simulator.
  const forest='https://www.iot.gov.tw/uploads/asset/data/66197f2a367376304acd4ea3/鐵路危害防制實務作業之研析與精進策略.pdf#page=107';
  const cabs={
    chu:'https://www.ttsb.gov.tw/media/5798/1201臺鐵第611次車鳳林隧道重大鐵道事故調查報告.pdf#page=48',
    ppush:photo('TRA_E1033_driving_cab_at_Hualien_Station_20141017.jpg'),
    puyuma:'https://www.ey.gov.tw/File/D3299606CDAAF732?A=C#page=61',
    taroko:'https://blair-train.blogspot.com/2010/02/temu1000.html',
    emu3000:'https://tip.railway.gov.tw/tra-tip-web/tip/file/a98d26ac-a185-4ff4-a63d-99a9c0eb813b#page=72',
    emu800:photo('TRA_EMU800_Chauffeur_Room_20150101.jpg'),
    emu900:photo("TR_ED9482_driver's_cab_20240825.jpg"),
    dr1000:photo('TRA_DRC1013_driving_cab_20201208.jpg'),
    t700:'https://tlife.thsrc.com.tw/tw/article/1274',
    n700s:'https://toyokeizai.net/articles/slideshow-fullscreen/311142',
    e235:photo('E235系運転席.jpg'),
    e233:photo("Driver's_cabs_of_JR_East_E233_series_EMU-KuHa_E232-506-P1000720.JPG"),
    e300:'https://odapedia.org/archives/2051075.html',
    e1000:'https://jhsdf.livedoor.blog/archives/1568060.html',
    e10:'https://miurahantou.jp/enoden-gokurakuji-kenshaku/',
    e500:'https://railmechanos.net/?p=21603',
    kk1000:photo('KeikyuN1000untendai.jpg'),
    kk2100:photo('Keikyu_Series2100-2109_Cab.jpg'),
    kk800:photo('Drivers_cab_Keikyu_800.JPG'),
    dl:forest,hinoki:forest,
    danhai:photo("Driver's_cab_of_Danhai_LRT_tram_01.jpg"),
    ap1000:photo('桃園捷運駕駛室.jpg')
  };
  for(const [key,cab] of Object.entries(cabs))fleet[key].cab=cab;
  return (train=TRAIN)=>{
    const key=train.key==='medium'&&['y','lb'].includes(ROUTE.metro)?ROUTE.metro:train.key;
    return Object.hasOwn(fleet,key)?fleet[key]:null;
  };
})();
