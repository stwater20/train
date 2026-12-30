'use strict';
// Su'aoxin to Nan'ao. Smoothly separate the running tracks before each
// pair of single-track bores. The short Dong’ao tunnel takes both lines.
// In the Su’ao group the offset is held across the short daylight gaps.
function northBoreOffset(s){
  if(ROUTE.journey.id==='northChongde')
    return 5.4*smooth(8325,8445,s)*(1-smooth(17220,17360,s));
  if(ROUTE.journey.id!=='northNanao'||s<2230||s>17129)return 0;
  const zone=(a,b)=>smooth(a-102,a,s)*(1-smooth(b,b+110,s));
  return 5.4*(zone(2338,3719)+zone(5480,9501)+zone(11733,17019));
}

function northViews(){
  const points=[
    [316,-16,4,L('分道往花蓮','Junction for Hualien','花蓮方面への分岐'),
      L('往蘇澳的宜蘭線在左邊。我們沿北迴線往山腳走。','The Yilan Line heads left for Su’ao. Our train takes the foothill route.','左は蘇澳へ続く宜蘭線。列車は北廻線で山裾へ向かいます。'),[79,-22,13,-26,-3,2,29]],
    [2041,24,-2,L('聖湖溪','Shenghu Stream','聖湖渓'),
      L('小橋一過，眼前的山壁就近了。','The hills close in just beyond this short bridge.','短い橋を渡ると、山が迫ってきます。'),[23,31,6,-6,0,1,43]],
    [2302,0,4,L('蘇澳隧道群','Su’ao tunnels','蘇澳のトンネル群'),
      L('兩條正線分開，各自進入山壁。留意四段隧道之間短短的天光。','The tracks split into separate bores. Look for the brief gaps of daylight between four tunnels.','上下線が別々の坑口へ。四つのトンネルの間に短い明かり区間があります。'),[-25,5.5,6,38,4,3.5,29]],
    [4413,-72,5,L('白米溪橋','Baimi River bridge','白米渓橋'),
      L('白米溪兩岸，公路和鐵路各有自己的橋。','Road and rail cross the Baimi River on separate bridges.','白米渓の両岸を道路橋と鉄道橋が結びます。'),[41,59,16,-57,-56,11,42]],
    [4910,25,4,L('永樂貨場','Yongle freight yard','永楽の貨物ヤード'),
      L('月台旁的側線停著運送水泥和石料的貨車。','Cement and stone wagons wait on the sidings beside the platforms.','ホーム脇の側線にセメントと石材を運ぶ貨車が並びます。'),[28,15,10,-42,9,1,41]],
    [5110,-27,5,L('永樂車站','Yongle station','永楽駅'),
      L('站在階梯下，望向山壁前的弧形薄棚。','A curved canopy shelters the steps against a backdrop of green hills.','緑の斜面を背に、曲面の屋根が駅前の階段を覆います。'),[-43,-51,6,-22,-16,6,46]],
    [5425,0,5,L('永春隧道北口','Yongchun north portal','永春トンネル北口'),
      L('隧道長約四公里。穿過山腹，下一處開闊的河谷就是東澳。','About four kilometres of tunnel separate this portal from the Dong’ao valley.','約4キロのトンネルを抜けると、東澳の谷が開けます。'),[1,2,3.5,56,4,4,49]],
    [10250,-50,1,L('東澳北溪','Dong’ao North River','東澳北渓'),
      L('從永春隧道出來，鐵路從蘇花改高架橋下穿過，再跨越東澳北溪。','Beyond Yongchun Tunnel the train passes under the highway viaduct and crosses the river.','永春トンネルを出て蘇花改の高架をくぐり、東澳北渓を渡ります。'),[27,94,18,-93,0,1,43]],
    [10780,-39,6,L('東澳站前','Dong’ao station plaza','東澳駅前'),
      L('魚雕守在站前。順著山谷往東走，能到粉鳥林漁港。','A fish sculpture marks the station square. The valley leads east towards Fenniaolin fishing port.','駅前の魚の像が目印。谷を東へ進むと粉鳥林漁港です。'),[-39,-65,7,-7,-22,4.1,46]],
    [11254,36,2,L('東澳南溪','Dong’ao South River','東澳南渓'),
      L('過溪之後，列車再度轉進山裡。','Across the stream the line turns back into the mountains.','川を渡ると線路は再び山へ向かいます。'),[46,44,9,-14,0,-1,39]],
    [17074,0,4,L('南澳隧道南口','Nan’ao south portal','南澳トンネル南口'),
      L('五公里多的隧道在身後，前方的長彎把列車帶進南澳平原。','Over five kilometres of tunnel give way to a long bend onto the Nan’ao plain.','5キロ余りのトンネルを出ると、長いカーブで南澳の平野へ。'),[23,-11,5,-42,2,3.5,36]],
    [17861,-24,3,L('南澳平原','Nan’ao plain','南澳の平野'),
      L('鐵路沿著山腳轉向西邊。山下慢慢出現農田和聚落。','The line turns west along the hills as fields and houses come into view.','山裾を西に回り込むと田畑と集落が見えてきます。'),[44,-25,5.7,-18,1,2.9,27]],
    [18796,38,5,L('南澳車站','Nan’ao station','南澳駅'),
      L('白色廊柱後方就是月台。這一趟列車在南澳停靠，旅程到此結束。','The platforms are just behind the white arcade. Our ride ends here at Nan’ao.','白い列柱の奥がホームです。今回の旅は南澳駅で終わります。'),[-32,73,6,-12,38,5.4,44]]
  ];
  return points.map(([at,x,h,title,copy,lens])=>[at,x<0?'L':x>0?'R':'F',title,copy,{at,x,h,lens}]);
}
function northGround(api){
  const {T,S0,S1,M,ribbon}=api;
  const gravel=M.ballast.clone();
  gravel.color=new T.Color(0x938f82);
  if(ROUTE.journey.id==='northHualien')return huabeiGround(api,gravel);
  if(ROUTE.journey.id==='northChongde')return chongdeGround(api,gravel);
  const clear=ROUTE.journey.id==='northHeping'?
    [[S0,-19,29,288],[3270,-16,20,4030],[15600,-25,28,17350],[20250,-25,52,S1]]:
    [[S0,-26,46,145],[145,-10,34,240],[240,-8,20,320],
    [4509,-11,47,5380],[10542,-15,33,11060],[11060,-11,19,11142],[18562,-19,29,19345]];
  if(ROUTE.journey.id==='northHeping')hepingGround(api);
  else {
    let start=S0;
    for(const [a,b] of [...northRivers,[S1,S1]]){
      yilanStrip(api,start,a,6,s=>[-226,-153,-87,-25,0,14,42,98,151,226].map(x=>[x,-.1,0]),M.grass,.23);
      start=b;
    }
  }
  for(const [s,l,r,e] of clear)ribbon(s,e,4,[[l,-.024],[r,-.024]],gravel,{u:.4,v:.4});
}
function northLandscape(api){
  yilanStations(api);
  northTrack(api);
  // Keep the base terrain available if the optional painted assets time out.
  api.cliff=R3x.valleyArt?.islandRidge||new api.T.MeshLambertMaterial({color:0x476751,side:api.T.DoubleSide});
  if(ROUTE.journey.id==='northChongde'&&R3x.valleyArt?.kit)api.cliff=chongdeRock();
  northRiver(api);
  if(ROUTE.journey.id!=='northHualien')northTunnels(api);
  if(ROUTE.journey.id==='northHualien')huabeiLandscape(api);
  else if(ROUTE.journey.id==='northChongde')chongdeLandscape(api);
  else if(ROUTE.journey.id==='northHeping')hepingLandscape(api);
  else northRelief(api);
  northTowns(api);
}

// Double portals set into the hillside. The old and new tracks use a
// common chainage in the simulator. The portal contours are independent.
// https://blair-kate.blogspot.com/2013/05/blog-post.html
// https://www.railway.gov.tw/tra-tip-web/tip/file/f941ae3d-d26b-4085-92dc-9c78e8be37ee#page=130
function northTunnels(api){
  const {T,M,scene,tex,ribbon,tree,shrub}=api;
  const {lot,flush}=touristLots(api),pools=[];
  const heping=ROUTE.journey.id==='northHeping';
  const chongde=ROUTE.journey.id==='northChongde';
  const labels=chongde?['新和平','和仁','清水','崇德']:heping?['新武塔','新觀音']:['蘇澳一號','蘇澳二號','蘇澳三號','蘇澳四號','永春','東澳','南澳'];
  const rock=api.cliff;
  const metal=0x4a5152,old=0x847d70,coping=0xb3aea1,iron=0x323838;
  const paint=color=>new T.MeshLambertMaterial({color,side:T.DoubleSide});
  const sill=paint(0x5c605e),edge=paint(0xaba492),wire=paint(0x222426);
  // Four concrete pours, water seepage under the crown, dark toe and
  // service duct. The lamp pools repeat at exactly the luminaire spacing.
  const lining=tex(512,512,(c,w,h)=>{
    const grad=c.createLinearGradient(0,0,w,0);
    for(const [t,col] of [[0,'#282726'],[.12,'#80786c'],[.23,'#665f55'],[.42,'#4d4c4b'],[.63,'#514d46'],[.86,'#817f76'],[1,'#252626']])grad.addColorStop(t,col);
    c.fillStyle=grad;c.fillRect(0,0,w,h);
    for(let k=0;k<4300;k++){
      c.fillStyle=k%3?'#15171628':'#cebea328';
      c.fillRect(w*rnd(k),h*rnd(k+11),1+rnd(k+5)*6,.7+2*rnd(k+7));
    }
    for(let i=0;i<4;i++){
      c.fillStyle='#171f218c';c.fillRect(0,i*128,512,3);
      c.fillStyle='#b9b8a345';c.fillRect(0,i*128+3,512,2);
      for(let k=0;k<16;k++){
        c.fillStyle='#100e103d';c.beginPath();c.arc(16+k*32,i*128+9,1.36,0,7);c.fill();
      }
    }
    for(let k=0;k<120;k++){
      c.fillStyle='#1025221a';c.fillRect(k%2?0:w,h*rnd(k+67),(k%2?1:-1)*(24+110*rnd(k)),.6+5*rnd(k-3));
    }
    for(const [x,y] of (heping?[[65,384],[447,128]]:[[76,128],[436,384]])){
      const g=c.createRadialGradient(x,y,2,x,y,142);
      if(heping){
        g.addColorStop(0,'#ffffefdf');g.addColorStop(.25,'#e6f4ff69');g.addColorStop(1,'#9cb7e400');
      }else{g.addColorStop(0,'#fff7d5d9');g.addColorStop(.39,'#f3d69553');g.addColorStop(1,'#d5914a00');}
      c.fillStyle=g;c.fillRect(0,0,w,h);
    }
  },true);
  const mat=new T.MeshLambertMaterial({map:lining,emissiveMap:lining,emissive:0x585754,side:T.DoubleSide});
  const nameplates=new Map();
  function plaque(f,x,h,title,dir){
    if(!nameplates.has(title))nameplates.set(title,new T.MeshLambertMaterial({map:tex(512,112,(c,w,h)=>{
      c.fillStyle='#273434';c.fillRect(0,0,w,h);
      c.strokeStyle='#e4c681';c.lineWidth=4;c.strokeRect(5,5,w-10,h-10);
      c.font='bold 70px serif';c.fillStyle='#ffe29a';c.textAlign='center';c.textBaseline='middle';
      c.fillText(title,w/2,57,w-36);
    }),emissive:0x181512}));
    const plate=new T.Mesh(new T.PlaneGeometry(3.88,.82),nameplates.get(title));
    plate.position.copy(f.point(-dir*.29,x,h));plate.lookAt(f.point(-dir*2,x,h));
    scene.add(plate);R3x.yilanTiles.push([plate,f.at,f.at]);
  }
  // Reference views of the weathered shoulders, inset name and equipment
  // at either end. Only the north face carries the five safety panels.
  // https://commons.wikimedia.org/wiki/File:Xinguanyin-tunnel.jpg
  // https://commons.wikimedia.org/wiki/File:新觀音隧道南口.jpg
  function section(start,end,pos,uv,index,material,cast=false){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);
    if(!material.isMeshBasicMaterial)g.computeVertexNormals();
    const mesh=new T.Mesh(g,material);
    mesh.receiveShadow=true;mesh.castShadow=cast;
    scene.add(mesh);R3x.yilanTiles.push([mesh,start,end]);
  }
  function portalCrest(number,dir,x){
    return (number&&dir===1?12.67:11.43)-.48*Math.max(0,Math.abs(x)-3.84);
  }
  function doublePortal(f,c,r,profile,dir,number){
    const high=number===1&&dir===1;
    const margin=9.14,top=portalCrest(number,dir,0);
    const skin=tex(768,512,(g,w,h)=>{
      const tone=g.createLinearGradient(0,0,0,h);
      for(const [p,v] of [[0,'#696f69'],[.25,'#aaa9a1'],[.56,'#bcbbb1'],[1,'#84877b']])tone.addColorStop(p,v);
      g.fillStyle=tone;g.fillRect(0,0,w,h);
      for(let i=0;i<4400;i++){
        const x=rnd(3*i)*w,y=rnd(i-8)*h;
        g.fillStyle=i%3?'#2f383616':'#f7f7e71c';
        g.fillRect(x,y,rnd(i+77)*9+1,2+rnd(i+51)**5*58);
      }
      g.fillStyle='#282d2b36';
      for(let i=0;i<8;i++)g.fillRect(0,55+i*64,w,2);
      // Mineral streaks below the crest, strongest at the wet shoulders.
      for(let i=0;i<740;i++){
        const x=w*rnd(i-18),u=x/w*2-1;
        const y=(1-portalCrest(number,dir,u*margin)/top)*h;
        g.fillStyle=i%4?'#262d2642':'#eeeacf44';
        g.fillRect(x,y,1+5*rnd(i+121),rnd(i*8)**4*(68+230*Math.abs(u)));
      }
      for(let i=0;i<14;i++)g.fillRect(15+i*57,0,1,h);
      g.fillStyle='#454d52';g.fillRect(241,high?94:46,286,38);
      g.fillStyle='#efd491';g.textAlign='center';g.textBaseline='middle';g.font='bold 21px serif';
      [...labels[number]+'隧道'].forEach((ch,i)=>g.fillText(ch,276+i*54,high?114:66));
      if(!high)return;
      g.font='bold 45px sans-serif';
      [...'安全✚第一'].forEach((ch,i)=>{
        const x=w*.5+(i-2)*53;
        g.fillStyle='#303732';g.fillRect(x-25,24,51,51);
        g.fillStyle='#faf7e7';g.fillRect(x-24,22,49,49);
        g.fillStyle=i===2?'#2f684b':'#843e31';g.fillText(ch,x,49);
      });
    });
    const pos=[],uv=[],ix=[];
    function strip(x,lo,hi,connect){
      const n=pos.length/3;
      for(const y of [lo,hi]){
        pos.push(...f.point(-dir*.22,c+x,y).toArray());
        uv.push(.5+dir*x/(2*margin),y/top);
      }
      if(connect)ix.push(n-2,n-1,n,n,n-1,n+1);
    }
    const crest=x=>portalCrest(number,dir,x);
    strip(-margin,-.17,crest(-margin));
    strip(-r,-.17,crest(-r),true);
    for(let i=1;i<profile.length-1;i++){
      const [x,y]=profile[i];
      strip(x-c,y,crest(x-c),i>1);
      const [u,v]=profile[i-1];
      f.bar([-.23*dir,x,y+.15],[-.23*dir,u,v+.15],.37,0xbebeb6,'box',.43);
    }
    strip(r,-.17,crest(r));
    strip(margin,-.17,crest(margin),true);
    for(const d of [-1,1]){
      const k=pos.length/3;
      for(const [q,w,h] of [[-.18,margin-.1,-.17],[-.18,margin-.1,crest(margin)],
        [-6.44,margin+2.08,-.17],[-6.44,margin+2.08,.31]]){
        pos.push(...f.point(dir*q,c+d*w,h).toArray());
        uv.push(.5+dir*d*(w-3)/(2*margin),Math.max(0,h/top));
      }
      ix.push(k,k+1,k+2,k+2,k+1,k+3);
    }
    section(f.at,f.at,pos,uv,ix,new T.MeshLambertMaterial({map:skin,side:T.DoubleSide}));
    for(const d of [-1,1]){
      const x=c+d*r;
      f(.4*dir,x+d*1.81,3.92,1.14,3.63,8.06,old);
      f(-.23*dir,x+d*.12,2.08,.4,.28,4.27,0xbebeb6);
      f(-2.18*dir,x+d*.84,.88,1.92,1.01,1.82,0xb8bbb0);
      f(-2.18*dir,x+d*.84,1.83,2.03,1.13,.14,metal);
      for(const a of [-.58,0,.58])f((-2.18+a)*dir,x+d*.31,1.17,.21,.034,.52,iron);
      f.bar([-.38*dir,c+d*3.94,7.32],[-.45*dir,x+d*.12,7.97],.06,metal);
      for(let i=0;i<4;i++)f(-.45*dir,x+d*.12,7.83+.08*i,.14,.15,.054,metal);
      if(high)f(-.41*dir,c+d*2.58,12.44,.36,.29,.29,metal);
      f.bar([-.18*dir,c+d*(margin-.09),crest(margin)],[-6.44*dir,c+d*(margin+2.08),.31],.42,old,'box',.36);
      for(let j=0;j<5;j++){
        shrub(f.at-dir*j*.84,x+d*(5.4+j*.39),0,2.46,8.12-j*.76,14*j+f.at);
        shrub(f.at+dir*(1+j*.51),x+d*(3.97+j),2,3.1,10.64,44*j+f.at);
        shrub(f.at-dir*(4.9+j*.64),x+d*(3.02+j*.33),0,1.32,1.65+1.36*rnd(j+f.at),j+f.at);
        const shoulder=4.45+j*1.21;
        shrub(f.at-dir*.21,c+d*shoulder,crest(shoulder)-1.33*rnd(j+f.at),1.46,2.21,37*j+f.at);
      }
      // Short drainage apron. The Wuta north lip meets the river bridge.
      if(number||dir<0){
        f(-5.1*dir,x+d*.81,.027,10.2,3.97,.12,0x8f9084);
        for(let j=0;j<11;j++){
          f(-dir*(j+.5),x-d*.47,.32,.981,.78,.49,0xb4b3a9);
          f(-dir*(j+.5),x-d*.01,.27,.991,.089,.39,metal);
        }
      }
    }
  }
  // The two ventilation adits distinguish Xin Guanyin from the shorter
  // Wuta bore. Their chainages, the lamp pitch and the service bays are
  // scenic approximations. Distance markers use TRA line mileage.
  // https://www.rb.gov.tw/public/files/artsinfo/1526565319-0.pdf#page=15
  function gallery(a,b,c,r,profile,length,long,period){
    const recesses=[];
    for(let q=Math.ceil((a+24)/period)*period;q<b-24;q+=period*(long?6:5)){
      const vent=long&&(recesses.length===12||recesses.length===26);
      const d=vent||recesses.length%2===0?-1:1;
      const x=c+d*r,f=lot(q,0),reach=vent?4.8:1.32,back=x+d*(reach-.12);
      recesses.push({q,d,reach,w:vent?3.7:1.48});
      // Recesses open behind the raised cable trough. Keep the grille
      // and the relay cabinet entirely beyond the clear bore.
      if(vent){
        f(0,back,2.3,6.72,.12,2.85,0x10191c);
        for(let i=-7;i<=7;i++)f(0,back-d*.13,2.37+i*.17,6.61,.25,.077,metal,'box',d*.42);
        for(let k=-2;k<=2;k++)f(k*1.64,back-d*.21,2.35,.13,.19,2.91,old);
        for(const j of [-1,1]){
          f(j*3.51,x+d*.22,2.3,.17,.28,2.91,coping);
          for(let m=0;m<5;m++)f(j*3.51,x+d*.07,1.11+m*.36,.15,.04,.16,0xdba437);
        }
      }else{
        f(0,back-d*.24,1.67,1.21,.55,1.69,0x979c93);
        for(const j of [-1,1]){
          f(j*.292,back-d*.54,1.69,.54,.063,1.59,0xb4b8ac);
          f(j*.097,back-d*.58,1.65,.056,.066,.22,iron);
        }
        f(.91,x+d*.43,1.92,.46,.28,.87,0x903e32);
      }
      for(const k of [-1,1])f(k*.38,x+d*.36,3.65,.044,.047,.48,iron);
      f(0,x+d*.36,3.48,1.22,.24,.11,metal);
      f(0,x+d*.36,3.38,1.11,.16,.14,0xfff3cb,'light');
    }
    // Continuous lining and real returns at the recesses. Each section
    // shares one mesh and preserves the lamp phase across culling seams.
    for(let start=a;start<b;start+=448){
      const end=Math.min(b,start+448),pos=[],uv=[],idx=[],chain=[start,end];
      const bays=recesses.filter(t=>t.q+t.w>=start&&t.q-t.w<=end);
      for(let s=start+4;s<end;s+=4)chain.push(s);
      for(const {q,w} of bays)for(const k of [w,w-.18])for(const s of [q-k,q+k])
        if(s>start&&s<end)chain.push(s);
      chain.sort((u,v)=>u-v);
      for(const s of chain){
        const f=fr(s),n=pos.length/3,bay=bays.find(t=>Math.abs(t.q-s)<t.w);
        const wall=d=>{
          const x=c+r*d,offset=bay?.d===d?bay.reach*Math.min(1,(bay.w-Math.abs(s-bay.q))/.18):0;
          return [[x,-.18],[x,.84],[x+d*offset,.84],[x+d*offset,3.85],[x,3.85]];
        };
        const row=[...wall(-1),...profile.slice(1,-1),...wall(1).reverse()];
        const width=row.length,foot=(profile[1][1]-profile[0][1])/length;
        for(let i=0;i<width;i++){
          const [x,y]=row[i],k=n+i;
          pos.push(f.x+x*f.rx,f.y+y,f.z+x*f.rz);
          const u=i<5?(y+.18)/length:i>=width-5?1-(y+.18)/length:
            foot+(i-5)*(1-2*foot)/(profile.length-3);
          uv.push(u,s/period);
          if(n&&i)idx.push(k-width-1,k-1,k-width,k-1,k,k-width);
        }
      }
      section(start,end,pos,uv,idx,mat,true);
    }
  }
  // One shared atlas for the reflective route markers. The icon is a
  // general walkway cue, without inventing distances to an exit.
  let markerMaterial;
  const kmFirst=chongde?44:21;
  function markers(a,b,c,r){
    if(!markerMaterial)markerMaterial=new T.MeshBasicMaterial({toneMapped:false,map:tex(512,512,g=>{
      for(let k=0;k<14;k++){
        const u=(k%4)*128,v=Math.floor(k/4)*128;
        g.fillStyle='#eee8d5';g.fillRect(u,v,128,128);
        g.fillStyle='#25333d';g.textAlign='center';g.textBaseline='middle';
        g.font='bold 92px sans-serif';g.fillText(kmFirst+k,u+64,v+53);
        g.font='bold 27px sans-serif';g.fillText('km',u+64,v+109);
      }
      g.fillStyle='#15785f';g.fillRect(256,384,128,128);
      g.strokeStyle='#e3ffe9';g.lineWidth=7;g.strokeRect(267,395,30,104);
      g.fillStyle='#e3ffe9';g.beginPath();g.arc(336,409,11,0,7);g.fill();
      g.lineCap='round';g.lineJoin='round';g.lineWidth=12;
      for(const path of [[[314,432],[336,428],[348,454],[366,458]],
        [[326,433],[310,450]],[[304,469],[327,450],[339,470],[356,485]]]){
        g.beginPath();for(const p of path)g.lineTo(...p);g.stroke();
      }
    })});
    for(let start=a;start<b;start+=448){
      const end=Math.min(b,start+448),p=[],uv=[],idx=[];
      function board(q,k,d){
        const f=lot(q,0),n=p.length/3,km=k!==14,x=c+d*(r-.27),y=km?2.3:1.97;
        for(const u of [-1,1])for(const v of [-1,1]){
          p.push(...f.point(-d*u*(km?.14:.225),x+u*(km?.19:.04),y+(km?.24:.177)*v).toArray());
          uv.push((k%4+.5+.46*u)/4,1-(Math.floor(k/4)+.5-.46*v)/4);
        }
        idx.push(n,n+2,n+1,n+1,n+2,n+3);
      }
      for(let s=Math.ceil(start/100)*100;s<end;s+=100){
        if(s-a<8||b-s<8)continue;
        const km=(s+ROUTE.journey.stations[0][2])/1000;
        if(Number.isInteger(km))board(s,km-kmFirst,-1);
        else board(s,14,(s/100)%2?-1:1);
      }
      if(p.length)section(start,end,p,uv,idx,markerMaterial);
    }
  }
  function bore(a,b,c,wide,number){
    const r=wide?5.43:c?3.19:2.98,ry=wide?4.58:c?3.66:3.49;
    const spring=4.29,profile=[[c-r,-.18]];
    for(let k=0;k<=18;k++)profile.push([c-r*Math.cos(k*Math.PI/18),spring+ry*Math.sin(k*Math.PI/18)]);
    profile.push([c+r,-.18]);
    const length=profile.slice(1).reduce((v,[x,h],i)=>v+Math.hypot(x-profile[i][0],h-profile[i][1]),0);
    const period=heping&&number?40:32;
    if(heping||chongde){
      gallery(a,b,c,r,profile,length,heping&&number===1,period);
      markers(a,b,c,r);
    }else ribbon(a,b,4,profile,mat,{u:1/length,v:1/32,cast:true});
    for(const d of [-1,1]){
      const x=c+d*(r-.14);
      ribbon(a,b,4,[[x,.84],[x-d*.66,.84],[x-d*.66,-.03]],sill);
      if(heping){
        ribbon(a,b,4,[[x,1.39],[x,1.47],[x+d*.066,1.5],[x+d*.066,1.54],[x,1.57],[x,1.64],[x+d*.13,1.64]],wire);
        ribbon(a,b,4,[[x-d*.54,.85],[x-d*.61,.85]],edge);
      }else{
        ribbon(a,b,4,[[x,1.43],[x,1.58],[x+d*.16,1.58]],wire);
        ribbon(a,b,4,[[x,1.03],[x,1.13]],wire);
      }
      const phase=period*(d<0?.25:.75);
      for(let s=Math.ceil((a+1-(heping?phase:0))/period)*period+phase;s<b;s+=period){
        const f=lot(s,0),color=heping?(number?0xdbe7ef:0xffedc8):d>0?0xc0dfd9:0xffdfad;
        if(heping){
          f(0,x,2.98,1.49,.18,.21,metal);
          f(0,x-d*.105,2.98,1.32,.083,.119,color,'light');
          f(0,x+d*.091,2.21,.038,.052,1.48,iron);
        }else{
          f(0,x,2.94,1.76,.19,.37,iron);
          f(0,x-d*.114,2.98,1.42,.076,.171,color,'light');
        }
        f(0,x-d*.12,1.31,.096,.19,.82,metal);
        if(!c||wide)pools.push([s,x-d*.45,13,4.56,.852,color]);
      }
    }
    for(let s=a+7;s<b;s+=38){
      const f=lot(s,0);
      for(const x of wide?[0,LOOP_LAT]:[c]){
        const top=wide?8.38:spring+ry;
        f(0,x,(top+6.65)/2,.101,.13,top-6.53,metal);
        f(0,x,6.79,.13,1.08,.12,iron);
        for(let k=0;k<4;k++)f(0,x,6.97+k*.108,.24,.26,.061,0x6f574a);
        for(const offset of [0,9,18,27])if(s+offset<b)api.box(s+offset,x,6.395,.024,.86,.024,metal);
      }
      if(heping||chongde)continue;
      const x=c-r+.21;
      f(0,x,1.91,.44,.061,.38,0x4e8275);
      f(0,x+.05,1.96,.32,.033,.081,0xceffcd,'light');
    }
    for(const [s,dir] of [[a,1],[b,-1]]){
      const f=lot(s,0);f.at=s;
      if(heping||chongde&&wide){doublePortal(f,c,r,profile,dir,number);continue}
      const top=spring+ry+1.73,margin=wide?8.2:4.81;
      const brick=c?coping:old;
      for(const d of [-1,1]){
        const u=c+d*(r+margin)/2;
        f(.49*dir,u,top/2,1.31,margin-r,top+.3,brick);
        f(-.15*dir,c+d*(r+.24),spring/2,.51,.45,spring+.16,0xc4bdae);
        f(.1*dir,c+d*(margin-.32),4.13,1.29,.58,8.46,old);
      }
      // Fill the spandrels all the way up to the coping. A real void
      // remains between the jambs; interior views never see a flat decal.
      const p=[],idx=[];
      for(let j=1;j<profile.length-1;j++){
        const [x,y]=profile[j],k=p.length/3;
        for(const h of [y,top])p.push(...f.point(-.17*dir,x,h).toArray());
        if(j>1){
          const [v,w]=profile[j-1];
          f.bar([-.2*dir,x,y+.08],[-.2*dir,v,w+.08],.38,0xbcb7ac,'box',.46);
          idx.push(k-2,k-1,k,k,k-1,k+1);
        }
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();
      const face=new T.Mesh(g,edge);face.receiveShadow=true;scene.add(face);R3x.yilanTiles.push([face,s,s]);
      f(.25*dir,c,top,.93,2*margin,.4,0x81847b);
      if(c&&!wide&&!chongde)for(const side of [-1,1])f.bar([0,c+side*1.1,top+.09],[0,c+side*4.59,top+1.14],.42,coping);
      plaque(f,c,top-.85,(c&&!wide?'新':'')+labels[number]+'隧道',dir);
      for(const side of [-1,1])if(wide||(!c&&side<0)||(c&&side>0)){
        for(let j=0;j<6;j++){
          const x=c+side*(margin+.56+j*.61),h=9.45-j*1.26;
          f(-dir*(j*1.68),x,h/2-.14,2.7,1.68,h,0x877e70);
          f(-dir*(j*1.68),x,h-.03,2.72,1.82,.21,coping);
        }
      }
    }
  }
  ROUTE.tunnels.forEach(([a,b],i)=>{
    const wide=heping||i===5||(chongde&&i===0);
    if(wide)bore(a,b,2.1,true,i);
    else {
      bore(a,b,0,false,i);
      const [start,end]=ROUTE.journey.parallelBores?.[i]||[a,b];
      bore(start,end,9.6,false,i);
      if(chongde){
        chongdePortals(api,{lot,a,b,start,end,rock:api.cliff});
        return;
      }
    }
    const right=wide?10:14.4;
    yilanStrip(api,a,b,5,s=>{
      const t=Math.min(s-a,b-s),lift=(i===5?18:41)*smooth(0,56,t);
      return [[-58,-2],[-23,9+.57*lift],[-9,11+lift],[-4.73,9.66+lift],
        [4.8,10.36+lift*1.09],[right,10.3+lift],[right+5,12+lift],[right+27,.5*lift+6],[right+51,-2]];
    },rock);
    for(const [s,dir] of [[a,1],[b,-1]]){
      for(const d of [-1,1]){
        const x0=d<0?-9:right+4;
        for(let k=0;k<24;k++){
          const seed=s+d*62+k,x=x0+d*rnd(seed)*16;
          const q=s+dir*(rnd(seed+7)*8-4);
          shrub(q,x,0,2.24+1.63*rnd(seed+4),4+rnd(seed-2)*6,seed);
          if(k%4===0)tree(q,x+d*4,0,8+rnd(seed-5)*10,seed+7);
        }
        for(let j=0;j<10;j++){
          const x=x0+d*(j+1)*2;
          tree(s+dir*rnd(s+j)*4,x,6,6+10*rnd(s+34+j),s+j*d);
        }
      }
      for(let j=0;j<16;j++){
        const x=-5.5+(right+5.5)*j/15,h=rnd(s+j)*5;
        if(heping){
          const foot=portalCrest(i,dir,x-2.1);
          shrub(s+dir*3.33,x,foot-1.08,2.54,3.2+h,j*s+22);
          shrub(s+dir*.93,x,foot-.39-rnd(j)*.29,1.33,1.8+h*.34,j*s-27);
        }else shrub(s+dir*2,x,9.71,2.53,2.9+h,j*s+22);
        if(j%4===0)tree(s+dir*5,x,9.87,5.51+h,j+s+71);
      }
    }
  });
  flush();yilanPools(api,pools);
}

// Half widths of the four valleys. The gorge pinches around the short
// bores, opens towards the Dong'ao bridges, then turns inland at Nan'ao.
// Keep every offset within the local radius, including the final W bend.
function northFoot(s,d){
  const controls=[[-700,148,153],[400,132,86],[910,114,75],[1300,61,35],[1880,27,32],
    [2050,68,80],[2310,16,23],[3700,21,24],[3910,114,47],[4270,137,67],
    [4510,155,91],[4860,109,108],[5110,84,97],[5390,46,47],[5480,16,22],
    [9500,31,29],[9690,150,73],[10055,135,154],[10254,155,193],[10461,51,64],
    [10675,96,69],[10952,143,72],[11244,171,133],[11496,72,65],[11731,17,24],
    [17020,22,29],[17290,82,43],[17602,139,70],[17741,168,123],[18104,188,57],
    [18543,196,115],[18900,187,138],[19460,153,112],[19900,74,89]];
  const k=d<0?1:2;
  const i=controls.findIndex(([m])=>m>=s);
  if(i<1)return controls[i<0?controls.length-1:0][k];
  const l=controls[i-1],r=controls[i];
  return l[k]+(r[k]-l[k])*smooth(l[0],r[0],s);
}
function northRelief(api){
  const {M,tree,shrub}=api,bank=api.cliff;
  const open=(s,w=8)=>!northRivers.some(([a,b])=>s>a-w&&s<b+w);
  const height=(s,x,d)=>{
    const k=s+d*x*.53;
    return .81+.17*Math.sin(.009*k)+.104*Math.cos(k*.019+3*d)+.046*Math.sin(k*.057+x*.34)+.019*Math.cos(k*.146+x*.51);
  };
  for(const d of [-1,1]){
    yilanStrip(api,PMIN+32,PMAX-32,7,s=>{
      const foot=northFoot(s,d),factor=1-.58*smooth(17150,18110,s)*(d<0?1:.45);
      const peak=height(s,foot,d)*factor;
      return [[0,-17],[foot-2,-10],[foot,-.72],[foot+9,6*peak],[foot+21,11*peak],[foot+36,26*peak],
        [foot+50,24*peak],[foot+69,43*peak],[foot+89,62*peak],[foot+107,61*peak],[foot+134,96*peak],
        [foot+154,114*peak],[foot+178,124*peak],[foot+202,95*peak],[foot+211,-18]].map(([x,y])=>[x*d,y,0]);
    },bank);
    for(let q=-620;q<19810;q+=9){
      if(q>5520&&q<9440||q>11772&&q<16951)continue;
      const s=q+5*rnd(d*q+36),k=q*d,x=northFoot(s,d),rise=height(s,x,d);
      if(open(s)&&x>(d>0?27:18))tree(s,d*(x-3),-.37,7+11*rnd(k+91),k);
      if(open(s,18)&&rnd(k+38)>.35){
        tree(s,d*(x+5),.92*rise,6+9*rnd(k+15),k+5);
        shrub(s+2,d*(x-1),-.36,4+rnd(k+91),4+4*rnd(k+1),k+51);
      }
      if(x<45&&rnd(k+70)<.65)shrub(s,x*d,-.15,2.2+rnd(k+3),2+2*rnd(k-1),k+5);
    }
  }
  // Cuttings, drainage ledges, patchy shoulders and the low gorge wall.
  const face=M.concrete.clone(),hedge=M.grass;
  for(const [a,b,d,x,h] of [[1110,1935,1,11,1.38],[1380,1830,-1,6.5,2.15],
      [2082,2304,-1,6.6,2.72],[2728,3091,-1,5.6,2.14],[2728,3101,1,16,1.76],
      [3761,4166,-1,6.4,1.21],[9527,9940,1,16,1.51],[11407,11680,-1,7,2.16],
      [17068,17583,1,16,2.9],[17152,17562,-1,6.2,.86],[17791,18378,1,12,1.67]]){
    const u=x*d;
    yilanStrip(api,a,b,5,s=>[[u,-.16],[u+.24*d,h],[u+d*.8,h],[u+d,0]],face,.29);
    yilanStrip(api,a,b,5,s=>[[u+d*.8,h-.09],[u+d*5,-.11]],hedge,.35);
    for(let q=a+1;q<b;q+=4.4){
      api.box(q,u+d*.09,h*.48,.51,h+.14,.25,0x8a897d);
      if(rnd(q)<.67)shrub(q,u+d*2,.58*h,1.36+rnd(q+17),1.3+2*rnd(q),q);
    }
  }
}

function northTowns(api){
  const {T,M,tree,shrub,facade,batch,tex}=api;
  const {lot,flush}=touristLots(api),rows=new Map(),pools=[];
  const dark=0x39454a,tin=0x687a7b,ivory=0xe6dfd1,base=0xb6b09d;
  const paint=c=>new T.MeshLambertMaterial({color:c,side:T.DoubleSide});
  const asphalt=paint(0x626460),lime=paint(0xdfc783),concrete=paint(0xa29d94);
  const colors=[0xada79a,0xded2b7,0xe0ddcd,0xcea889,0x9c8077,0xb59e86,0xaab6ad];
  const caps=[0x677d86,0x966047,0x72524a,0x527675,0x797c7a,0x905041];
  const pick=(a,s)=>a[Math.floor(rnd(s)*a.length)];
  const pad=(a,b,l,r,y,m)=>yilanStrip(api,a,b,6,s=>[[l,y,0],[r,y,0]],m,.23);
  function road(a,b,x,w){
    pad(a,b,x-w,x+w,.012,asphalt);
    pad(a,b,x-.09,x+.09,.042,lime);
    for(const i of [-1,1])pad(a,b,x+i*(w-.36),x+i*(w-.21),.046,M.white);
    for(let s=a+13;s<b;s+=39){
      const f=lot(s,x);
      f(0,w,3.57,.17,.17,7.28,tin,'round');
      f.bar([0,w,6.86],[0,w-1.92,7.71],.09,tin);
      f(0,w-1.95,7.64,.38,1.19,.17,0xffdc8d,'arch');
      pools.push([s,x,15,w*2,.069]);
      if(rnd(s)<.66){
        const v=lot(s+6,x+Math.sign(x)*w*.5);
        v(0,0,.76,4.28,1.91,.92,pick([ivory,dark,0xbd583b,0x648694],s));
        v(.14,0,1.42,2.61,1.71,.68,0x425456);
        v(.14,0,1.81,2.7,1.8,.12,ivory);
        for(const d of [-1,1])for(const t of [-1,1])v(t*1.4,.89*d,.42,.78,.26,.77,0x27272a,'round',Math.PI/2);
      }
    }
  }
  function home(s,x,level,w,tile=false){
    const y=VALLEY?-valleyLift(s):0;
    const k=x+s*2,f=lot(s,x,y),h=3.3*level,c=pick(caps,k-8),z=10+4*rnd(k+41),l=-z/2;
    if(!rows.has(level))rows.set(level,[]);
    rows.get(level).push({s,lat:x,h:y+h/2-.3,sx:z,sy:h+.66,sz:w,c:pick(colors,k)});
    if(tile){
      for(const d of [-1,1])f(0,d*z*.25,h+.061*z,w+.81,z*.56+.41,.29,c,'box',-d*.25);
      f(0,0,h+.128*z,w+1.31,.41,.28,dark);
    }else{
      f(0,0,h+.16,w+.34,z+.43,.34,base);
      f(-.1*w,1,h+1.22,.58*w,z*.66,2.28,c);
      f(-.1*w,1,h+2.43,.61*w,z*.71,.26,ivory);
      f(w*.34,-.21*z,h+1.42,1.57,1.57,2.22,0xbbc3bd,'round');
      for(const y of [.43,1.44,2.54])f(w*.34,-.21*z,h+y,1.64,1.64,.09,tin,'round');
      for(let j=1;j<level&&Math.abs(x)<88;j++){
        f(0,l-.51,j*3.3,w,1.25,.29,base);
        f(0,l-1.16,j*3.3+.55,w,.16,.84,ivory);
        f(0,l-1.16,j*3.3+1.08,w,.11,.13,dark);
      }
    }
    if(Math.abs(x)>99)return;
    f(0,l-.83,3.2,w+.56,2.25,.21,c,'box',.118);
    for(const d of [-1,1])f(d*(w*.5-.28),l-1.6,1.51,.27,.27,3.13,base);
    if(!tile&&level>=2&&rnd(s)>.33){
      f(-w*.35,l-1.64,4.74,1.12,1.49,3.6,pick([0xae4432,0x325870,0x49715a],s+12));
      for(let i=0;i<4;i++)f(-w*.35,l-2.41,3.72+.68*i,.61,.089,.33,0xffe2a9,'arch');
    }
  }
  // A conveyor climbs from the loading platform into a covered gallery.
  // Cement silos, hoppers and ribbed warehouses define the freight side.
  function works(s,x,scale){
    const f=lot(s,x),h=scale*21;
    pad(s-66,s+67,x-11,x+27,-.035,concrete);
    for(let j=-1;j<=1;j++){
      const a=j*10.3;
      f(a,8,h*.5,9.42,9.42,h,0xa9aea7,'round');
      for(const r of [.1,.31,.78,.96])f(a,8,h*r,9.63,9.63,.21,tin,'round');
      f(a,8,h+.89,6.7,7.8,1.84,base);
      f(a,8,h+2,7.24,8.43,.3,0x516a70);
      f(a,1,h*.5,.49,.52,h,dark);
      for(let i=0;i<6;i++)f.bar([a,1,i*h/6],[a,4.3,i*h/6+.82],.14,tin);
    }
    f(0,1,h+.54,32,2.51,1.56,0x94a7a8);
    f.bar([0,1,h],[52,-2,8],3.14,0x79837f,'box',3.1);
    for(let j=0;j<9;j++)f(17+j*4.1,-.46,2+(h-4)*(.5-j*.033),.33,.38,5+(h-4)*(1-j*.066),tin);
    for(const sign of [-1,1]){
      const a=44*sign;
      f(a,12,4.47,42,22,9.3,0x9ba49e);
      for(const d of [-1,1])f(a,12+d*5.64,10.16,44,11.67,.32,0x66818b,'box',-d*.18);
      for(let j=-5;j<=5;j++){
        f(a+j*3.5,.87,6.51,3.22,.24,1.82,dark);
        f(a+j*3.5,.82,4.44,.16,.46,8.96,0x819092);
      }
    }
  }
  if(VALLEY){
    valleyTowns(api,{lot,pad,road,home,works,asphalt,concrete,pools});
    finish();
    return;
  }
  if(ROUTE.journey.id==='northHualien'){
    huabeiTowns(api,{lot,pad,road,home,works,concrete});
    finish();
    return;
  }
  if(ROUTE.journey.id==='northChongde'){
    chongdeTowns(api,{lot,pad,road,home,asphalt});
    finish();
    return;
  }
  if(ROUTE.journey.id==='northHeping'){
    hepingTowns(api,{lot,pad,road,home,pools,asphalt,concrete});
    finish();
    return;
  }
  // The freight fan gives way to a fenced maintenance lane. Taper the
  // fence with the switches, leaving both routes out of Su’aoxin clear.
  const verge=s=>46-35*smooth(65,362,s);
  for(let s=54;s<507;s+=4){
    const x=verge(s),f=lot(s,x);
    f(0,0,.73,.13,.13,1.64,0x86877c);
    for(const h of [.38,1.21])f.bar([0,0,h],[4,verge(s+4)-x,h],.064,tin);
    if(rnd(s+103)>.28)shrub(s,x+1.62,0,1.4+1.8*rnd(s),.9+1.04*rnd(s+81),s);
  }
  for(const s of [138,253,377,446]){
    const x=verge(s)+5.3, f=lot(s,x);
    f(0,0,1.37,4.43,2.83,2.89,0xc7c2ac);
    f(0,0,2.87,4.96,3.22,.22,0x446272);
    f(0,-1.48,1.08,1.09,.15,2.18,0x656860);
    for(const d of [-1,1]){
      f(1.31*d,-1.47,1.68,.91,.17,.79,0x324b58);
      f(1.31*d,-1.58,2.17,1.17,.45,.11,tin);
    }
    tree(s-5,x,-.03,5+5*rnd(s+8),s);
  }
  for(let s=145;s<467;s+=5.1){
    const x=-17-.000173*Math.max(0,s-294)**2;
    if(rnd(s)>.18)shrub(s,x,0,1.91+rnd(s+7),1.2+rnd(s-7),s);
    if(s<338&&rnd(s)>.72)tree(s,x-4,-.15,5.8+rnd(s+61)*3,s);
  }
  road(292,962,27,5);
  road(996,1785,-23,4);
  for(let q=320;q<980;q+=17){
    home(q,43,2+Math.floor(rnd(q)*3),15);
    if(q<740)home(q,-92,3,14,true);
    if(rnd(q)>.35)tree(q,16,-.1,7+5*rnd(q-5),q);
  }
  // Coarse aggregate, the white road bridge and a small hillside hamlet.
  road(3872,4317,-26,4);
  road(4509,4956,-27,4);
  for(let q=3896;q<4294;q+=22)home(q,-43,1+Math.floor(rnd(q)*2),16,true);
  for(let q=4552;q<4947;q+=28)home(q,-49,2,18,true);
  works(4800,55,1.21);
  works(10827,40,.92);
  road(10594,11125,-94,4.7);
  for(let q=10879;q<11119;q+=15)home(q,-42,rnd(q)>.34?3:2,13);
  for(let q=10635;q<11114;q+=25)home(q,-109,2,18,true);
  // Trees along the approach roads leave clear sightlines to the entrance
  // halls, bridges, and the second (non-electrified) loading roads.
  for(const [a,b,x] of [[-573,-422,53],[507,1830,12],[1102,1982,-13],[2067,2290,15],[2769,3020,18],
     [3762,4291,-15],[4541,5013,-18],[4517,4810,48],[5158,5331,-16],[9529,10152,-19],
     [9558,10134,22],[10566,10686,-22],[10921,11121,37],[11420,11686,18],[11440,11640,-13],
     [17060,17665,-21],[17096,17635,24],[17801,18465,19],[18601,18895,-32],[18952,19413,28]]){
    const d=Math.sign(x);
    for(let q=a;q<b;q+=7.3){
      if(q>9800&&q<9970||q>3910&&q<4030&&d<0)continue;
      if(rnd(q)<.6)tree(q,x+d*7*rnd(q-8),-.08,5+7*rnd(q-11),q);
      shrub(q,x,-.03,2+rnd(q+92),1.46+rnd(q+8)*1.63,q);
    }
  }
  // Scrub at the boundary of the two rights of way and in the lowland
  // between the irrigation canal and the Nan’ao curve.
  for(const [a,b,x] of [[322,485,10],[546,840,-6],[17804,18437,-6],[17809,18463,-28]]){
    for(let s=a;s<b;s+=2.8){
      if(rnd(s)<.36)continue;
      const offset=x+Math.sign(x)*1.6*rnd(s+14);
      shrub(s,offset,-.15,1.16+1.36*rnd(s+11),.62+rnd(s+33)*1.18,s);
      if(x===-28&&rnd(s+3)<.07)tree(s,x,-.24,4+rnd(s+92)*4,s);
    }
  }
  // Cultivated plots in the alluvial plain at Nan'ao, crossed by ditches.
  const field=plainRice(M),water=yilanRiverMaterial(T,tex);
  for(const [a,b] of [[17300,17687],[17753,18507],[18563,19274]]){
    pad(a,b,-179,-42,.014,field);
    pad(a,b,-41,-37,.044,water);
    pad(a,b,-36,-30,.038,concrete);
    for(const x of [-41,-37])pad(a,b,x-.22,x+.22,.18,concrete);
    for(let s=a+47;s<b-20;s+=92){
      if(s>18896||rnd(s)>.22){
        pad(s-12,s+16,-89,-54,.083,M.grass);
        home(s,-72,1+rnd(s+8)*2|0,18,true);
        tree(s+13,-57,.11,7+rnd(s)*7,s*2);
      }
      pad(s+17,s+19,-159,-42,.09,concrete);
    }
  }
  road(18563,19520,86,5.2);
  for(let s=18581;s<19420;s+=15){
    if(s<18697||s>18878)home(s,47,2+Math.floor(rnd(s)*2),13);
    home(s,101,2+Math.floor(rnd(s+173)*3),14);
    if(s<18680||s>18965)tree(s,35,-.1,6+6*rnd(s+21),s);
  }
  finish();
  function finish(){
    for(const [n,items] of rows)batch(new T.BoxGeometry(),facade(n),items,590,true);
    flush();
    yilanPools(api,pools);
  }
}
