/* 月台旅行海報。圖版只載入一次，站名、文案與站碼由遊戲排字。 */
'use strict';
const classicPrints={
  // 畫格、海報短標。經典路線沿用當地站名。
  hualien:[[0,'花東縱谷'],[0,'吉安慶修院'],[0,'東華大學'],[0,'平和稻浪'],[0,'鯉魚潭'],[0,'豐田田園散步']],
  pingxi:[[1,'三貂嶺瀑布步道'],[0,'基隆河谷'],[2,'十分老街'],[1,'望古瀑布'],[1,'嶺腳瀑布'],[2,'平溪老街'],[5,'菁桐礦業小鎮']],
  alishan:[[1,'阿里山森林鐵路'],[1,'漫步柳杉林'],[2,'祝山雲海日出']],
  enoden:[[3,'相模湾と富士山'],[3,'七里ヶ浜の波'],[4,'海の見える踏切'],[4,'腰越の路面電車'],[5,'江の島の夕景']],
  yamanote:[[7,'丸の内の赤れんが'],[7,'神田の高架下'],[7,'秋葉原電気街'],[7,'アメ横を歩く'],[7,'上野公園の木陰'],[7,'寛永寺の杜'],[7,'日暮里の鉄道風景'],[7,'西日暮里の坂道'],[7,'田端の鉄道風景'],[7,'駒込の桜']],
  chuo:[[7,'東京駅の赤れんが'],[7,'神田の街角'],[7,'聖橋と神田川'],[7,'外濠の桜並木'],[7,'新宿の高層ビル']],
  keiyo:[[8,'東京湾の水辺'],[6,'大観覧車'],[8,'舞浜の夕暮れ'],[8,'海辺の散歩道'],[8,'東京湾の夜景']],
  haneda:[[7,'蒲田の街角'],[7,'糀谷商店街'],[7,'大鳥居'],[7,'穴守稲荷神社'],[8,'海老取川'],[8,'世界への玄関口'],[8,'東京の空へ']],
  thsr:[[0,'南港 · 南港山'],[1,'台北 · 城中街景'],[2,'板橋 · 新板特區'],[4,'桃園 · 青埔'],[5,'新竹 · 六家'],[7,'苗栗 · 後龍'],[8,'台中 · 烏日'],[6,'彰化 · 田中'],[4,'雲林 · 虎尾'],[5,'嘉義 · 太保'],[6,'台南 · 沙崙'],[3,'左營 · 蓮池潭']],
  shinkansen:[[7,'東京駅丸の内駅舎'],[8,'品川から東京湾へ']],
  keikyu:[[7,'都心の赤い電車'],[7,'旧東海道・品川宿'],[7,'品川神社'],[7,'旧東海道を歩く'],[7,'快特を待つ駅'],[7,'立会川の街並み']],
  tamsui:[[1,'北投溫泉'],[5,'北投機廠'],[1,'忠義山步道'],[0,'關渡河岸'],[0,'河畔單車道'],[1,'河口水筆仔'],[7,'淡水河口夕照']],
  airport:[[6,'林口台地'],[6,'文化三路商圈'],[1,'山鼻田園'],[3,'坑口彩繪村'],[4,'桃園國際機場']]
};

const landmarkTiles={
  '動物園':0,'大湖公園':1,'台北車站':2,'中正紀念堂':3,'龍山寺':4,'行天宮':4,
  '先嗇宮':4,'廣慈/奉天宮':4,'新北投':5,'劍南路':6,'劍潭':7,'景美':7,'松山':7,
  '淡水漁人碼頭':8
};
function stationDesign(st,index){
  // 同一站無論從哪個起點或方向駛入，都保留相同的設計。
  if(ROUTE.metro)st={...st,name:metroSceneName(st)};
  let seed=7;
  for(const ch of st.name) seed=(Math.imul(seed,31)+ch.charCodeAt(0))>>>0;
  const theme=st.spot?.art||'rail';
  let tile={river:0,park:1,market:2,heritage:3,flight:4,rail:5,city:6}[theme], title=st.spot?.title;
  if(ROUTE.journey){
    tile=ROUTE.coast?8:ROUTE.mountain?1:ROUTE.electric?0:5;
    title=ROUTE.name;
  }else if(!ROUTE.metro) [tile,title]=classicPrints[ROUTE.key][index];
  if(ROUTE.metro){
    if(['淡水','淡水漁人碼頭','沙崙','竹圍'].includes(st.name)) tile=7;
    if(['台北101/世貿','象山','市政府','信義安和','永春'].includes(st.name)) tile=8;
  }
  let sheet=!ROUTE.metro&&!['tamsui','airport'].includes(ROUTE.key)?'rail':'metro';
  if(ROUTE.metro&&Object.hasOwn(landmarkTiles,st.name)){
    sheet='landmark';
    tile=landmarkTiles[st.name];
  }
  if(ROUTE.journey)sheet='taiwan/'+ROUTE.journey.id;
  return {seed,theme,sheet,tile,title};
}

// 每條路線只下載實際用到的圖版。內邊界留白避免取樣到相鄰畫格。
const printSheets=new Map();
const printRoot=new URL('../art/',document.currentScript.src);
function withTravelArt(design,draw){
  const {sheet,tile}=design;
  let image=printSheets.get(sheet);
  if(!image){
    image=new Image();
    printSheets.set(sheet,image);
    image.src=new URL(sheet+(sheet.startsWith('taiwan/')?'.webp':'-prints.webp'),printRoot).href;
  }
  const paint=()=>{
    if(sheet.startsWith('taiwan/')){
      const size=Math.min(image.naturalWidth,image.naturalHeight)*.93;
      draw(image,(image.naturalWidth-size)/2,(image.naturalHeight-size)/2,size,size);
      return;
    }
    const w=image.naturalWidth/3,h=image.naturalHeight/3;
    draw(image,(tile%3)*w+7,Math.floor(tile/3)*h+7,w-14,h-14);
  };
  if(image.complete&&image.naturalWidth) paint();
  else image.addEventListener('load',paint,{once:true});
}

function makePlatformPrints(T,tex,font,stops){
  const cache=new Map();
  const inks=['#155761','#285850','#a73527','#8d3926','#544473','#215073','#2e5161','#a6422b','#543063'];
  function print(st,index){
    if(cache.has(st)) return cache.get(st);
    const design=stationDesign(st,index);
    const {title,tile,theme}=design;
    if(!title) return null;
    const ink=inks[tile], paper=({river:'#e2f1e8',park:'#eef1d4',flight:'#eceaf7',market:'#ffedcd',city:'#e8eeef'})[theme]||'#fcf4dc';
    // 一張海報可用於兩側月台和多座燈箱，車輛通過前才上傳紋理。
    const map=tex(864,360,(ctx,w,h)=>{
      ctx.fillStyle=paper; ctx.fillRect(0,0,w,h);
      ctx.fillStyle=ink; ctx.fillRect(0,0,h,h);
      ctx.textBaseline='middle';
      ctx.fillStyle='#fff6df';ctx.textAlign='center';
      ctx.font='800 66px '+font; ctx.fillText(st.code||st.no||ROUTE.name,h/2,h/2,h-44);
      ctx.textAlign='left';ctx.fillStyle=ink;
      const name=signName(st);
      ctx.font='700 26px '+font;
      ctx.fillText((st.code||st.no||'')+'   '+(ROUTE.metro?ROUTE.name:st.en),397,48,427);
      ctx.fillRect(398,78,424,3);
      ctx.font='900 '+Math.min(111,Math.floor(430/name.length))+'px "Songti TC","Noto Serif TC",'+font;
      ctx.fillText(name,390,158,440);
      ctx.font='700 41px '+font; ctx.fillText(title,397,248,431);
      ctx.fillStyle=ink;ctx.fillRect(399,312,62,8);
      ctx.font='bold 25px Arial';ctx.textAlign='right';ctx.fillText('SecTools.tw',824,318);
    });
    if(stops)stops.illustrate(map.image.getContext('2d'),st,index);
    else withTravelArt(design,(image,x,y,w,h)=>{
      map.image.getContext('2d').drawImage(image,x,y,w,h,0,0,360,360);
      map.needsUpdate=true;
    });
    const material=new T.MeshBasicMaterial({map,toneMapped:false});
    material.name='travel-'+(st.code||st.name);
    cache.set(st,material);
    return material;
  }
  return print;
}

// 經典路線的獨立燈箱，島式月台與側式月台朝向相反。
function classicLightbox(T,scene,st,i,prints,M){
  if(SHENAO)return;
  const side=platformRight(st)?1:-1;
  const group=new T.Group(), h=1.78, center=st.pos-18.55;
  const frame=new T.Mesh(new T.BoxGeometry(4.92,2.12,.16),M.dark);
  frame.position.y=h; group.add(frame);
  const poster=new T.Mesh(new T.PlaneGeometry(4.8,2),prints(st,i));
  poster.position.set(0,h,.085); group.add(poster);
  for(const x of [-1.83,1.83]){
    const post=new T.Mesh(new T.BoxGeometry(.09,.78,.11),M.post);
    post.position.set(x,.39,0); group.add(post);
  }
  // 舊月台雨棚柱距 12 m，燈箱放在柱前。
  place(group,center,side*5.08,PT,-side*Math.PI/2);
  scene.add(group);
}
