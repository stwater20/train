/* 以車站中心線為基準。月台面上所有尺寸以公尺計，s 隨行車方向增加。 */
'use strict';
const platformPalettes={
  // 牆磚、主色、鋼構、木材
  river:   [0xc8e2df,0x237d89,0x30505b,0xb17043],
  park:    [0xe1e3cd,0x547c58,0x344d46,0x975933],
  market:  [0xf1dbc1,0xb84c32,0x503c3a,0xb57242],
  heritage:[0xf0d7b8,0x964331,0x523936,0x884b2d],
  flight:  [0xc9daec,0x5558a0,0x2d405c,0xba8b60],
  rail:    [0xd4e0e4,0x267398,0x314151,0x98613c],
  city:    [0xd7d8d6,0x586e80,0x2b3d48,0xa56940]
};
// The Japanese guide shortens 車站 to 駅. Use the canonical local name
// for architecture, colours and print selection in all three editions.
function metroSceneName(st){
  return metroPlaces[st.slug][0];
}
// Circular line station finishes by design section. Public descriptions:
// https://www.dorts.gov.taipei/cp.aspx?n=980C85299DA2890A&s=3293A4AF14D279A8
// https://www.cna.com.tw/news/firstnews/202001160221.aspx
const metroRingColours={Y07:0x69aa55,Y08:0x80a444,Y09:0x91b65d,Y10:0x449bc4,
  Y11:0xed8434,Y12:0x80b54c,Y13:0xa06543,Y14:0x448dcc,Y15:0xe8893f,
  Y16:0xae579d,Y17:0x8fc569,Y18:0x80bfdf,Y19:0xab80cb,Y20:0x687683};
function metroArchitecture(st,i){
  const style=stationDesign(st,i), {theme,seed}=style;
  const light=['k','v'].includes(ROUTE.metro);
  // 主題呈現在建材和結構上，線色留給導視。
  const design={
    '七張':'timber','小碧潭':'wing','台北車站':'vault','板橋':'vault',
    '東門':'timber','龍山寺':'timber','中山':'gallery','淡水':'gable',
    '大安森林公園':'garden','動物園':'garden','劍南路':'wing','大湖公園':'wing',
    '新北投':'gable','松山機場':'vault','機場第一航廈':'vault','機場第二航廈':'gallery',
    '淡水漁人碼頭':'sail','陽光運動公園':'sail','劍潭':'sail',
    '台北101/世貿':'arcade','大直':'vault','中正紀念堂':'arcade',
    '西門':'gallery','北門':'timber','圓山':'gable','行天宮':'timber',
    '三峽':'gable','陶瓷老街':'gable','松山':'vault','南港展覽館':'gallery'
  }[metroSceneName(st)];
  const options=st.underground?['vault','timber','gallery','arcade']:light?['sail','garden','wing']:['gable','garden','wing','gallery'];
  const ring=metroRingColours[st.code];
  const form=ring?'gallery':design||options[seed%options.length];
  const palette=platformPalettes[theme].slice();
  const [key]=metroMuralScenes[st.slug];
  const inks=metroMuralInks[key];
  palette[1]=inks[5];
  palette[2]=inks[6];
  const main=st.code==='BL12'||st.code==='R10';
  if(main)palette.splice(0,3,0xf1f1ec,0xbabcba,0x596068);
  if(st.code==='BR20')palette.splice(0,3,0xf5f5ef,0x2378b2,0xe2e8e9);
  if(st.deck.accent)palette[1]=st.deck.accent;
  if(ring)palette.splice(0,3,0xe9ece6,ring,0x66717a);
  if(['R13','O11','BL11','G12'].includes(st.code))palette.splice(0,3,0xeeeae2,0xc9cdcb,0x48545b);
  if(st.code==='R15')palette.splice(0,3,0xeee9dc,0x995041,0x5b514e);
  return {...style,form,light,palette,bay:main?12:[11.4,12,12.8,13.4][(seed>>4)&3],
    height:main?3.44:(st.underground?3.85:light?3.05:3.55)+((seed>>7)%4)*.12};
}

function metroPlatforms(kit){
  const {T,scene,ribbon,inst,tex,prints,FONT}=kit;
  const metal=[],lit=[],leaves=[],lanterns=[],round=[],shadows=[],pools=[],risers=[];
  const ink=0x243440, steel=0xaab8ba;
  const palette=new Map();
  function color(c){
    if(!palette.has(c)) palette.set(c,new T.Color(c));
    return palette.get(c);
  }
  function boxTo(list,s,lat,h,sx,sy,sz,c,az=0,ry=0,ax=0){
    list.push({s,lat,h,sx,sy,sz,c:color(c),az,ry,ax});
  }
  const box=(...args)=>boxTo(metal,...args), led=(...args)=>boxTo(lit,...args);
  const gates=metroGates(kit,box,led);
  const material=map=>new T.MeshBasicMaterial({map,toneMapped:false});
  // 合併同材質的零件，烘進環境遮蔽。夜間不依賴日光照亮地下車站。
  const solid=new T.BoxGeometry(1,1,1);
  const vertex=[];
  for(let i=0;i<solid.attributes.position.count;i++){
    const n=solid.attributes.normal, y=solid.attributes.position.getY(i);
    const light=.77+n.getY(i)*.22+n.getZ(i)*.11+n.getX(i)*.05+y*.27;
    vertex.push(light,light,light);
  }
  solid.setAttribute('color',new T.Float32BufferAttribute(vertex,3));
  const shaded=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const bright=new T.MeshBasicMaterial({toneMapped:false});
  const shade=tex(64,64,x=>{
    const g=x.createRadialGradient(32,32,1,32,32,32);
    g.addColorStop(0,'#111f2a9c');g.addColorStop(.6,'#17202c4f');g.addColorStop(1,'#19202d00');
    x.fillStyle=g;x.fillRect(0,0,64,64);
  });
  function shadow(s,x,w,d){
    shadows.push({s,lat:x,h:PT+.018,sx:w,sy:1,sz:d});
  }
  // r149 caches USE_INSTANCING_COLOR per material. Commuters carry all
  // colours on their vertices, unlike the tinted columns and ceiling.
  const crowd=metroCommuters(kit,shaded.clone(),shadow,gates.bays);
  // A single shared sprite handles diffuse spill and strip-light sheen
  // on the floor. No live lights or reflective render pass on phones.
  const spill=tex(128,128,ctx=>{
    const g=ctx.createRadialGradient(64,64,1,64,64,64);
    for(const [t,c] of [[0,'#ffffff47'],[.4,'#ffffff2d'],[.73,'#ffffff0d'],[1,'#ffffff00']])g.addColorStop(t,c);
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  });
  function wash(s,x,w,d,c){
    pools.push({s,lat:x,h:PT+.022,sx:w,sy:1,sz:d,c:color(c)});
  }
  const deck=material(tex(512,1024,(ctx,w,h)=>{
    const tile=32;
    ctx.fillStyle='#767771'; ctx.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=tile) for(let x=0;x<w;x+=tile){
      const v=159+Math.floor(rnd(y*71+x)*13);
      ctx.fillStyle='rgb('+v+','+v+','+(v-4)+')';
      ctx.fillRect(x+.7,y+.7,tile-1.3,tile-1.3);
      ctx.fillStyle='#ffffff26';ctx.fillRect(x+1,y+1,tile-2,.86);
      for(let i=0;i<27;i++){
        const seed=x*127+y*97+i;
        ctx.fillStyle=i%2?'#f8f7e93c':'#43515d35';
        ctx.fillRect(x+rnd(seed)*tile,y+rnd(seed+19)*tile,1.3,.93);
      }
    }
    // Polished stone collects long strip-light highlights cut by grout.
    ctx.fillStyle='#80644939';ctx.fillRect(64,0,64,h);
    ctx.fillStyle='#3c4b5733';ctx.fillRect(224,0,33,h);
    const g=ctx.createLinearGradient(0,0,w,0);
    for(const [u,c] of [[0,'#14273596'],[.07,'#2436490d'],[.15,'#fffbe333'],[.32,'#37455728'],[.43,'#31405066'],[.57,'#fffadc24'],[.83,'#41546544'],[1,'#132735ba']]) g.addColorStop(u,c);
    ctx.fillStyle=g; ctx.fillRect(0,0,w,h);
    const l=ctx.createLinearGradient(0,0,0,h);
    for(let i=0;i<=8;i++) l.addColorStop(i/8,i%2?'#fff8df24':'#3c495532');
    ctx.fillStyle=l; ctx.fillRect(0,0,w,h);
    for(const x of [96,148,286,419]){
      const shine=ctx.createLinearGradient(x-21,0,x+21,0);
      for(const [u,c] of [[0,'#fffef600'],[.41,'#fffef621'],[.5,'#fffef678'],[.59,'#fffef62a'],[1,'#fffef600']])shine.addColorStop(u,c);
      ctx.fillStyle=shine;
      for(let y=0;y<h;y+=tile)ctx.fillRect(x-21,y+1,42,tile-3);
    }
  },"tile"));
  const tactile=material(tex(48,96,ctx=>{
    const rail=ROUTE.thirdRail;
    ctx.fillStyle=rail?'#aaaaa1':'#f0bd49'; ctx.fillRect(0,0,48,96);
    for(let x=6;x<48;x+=12) for(let y=6;y<96;y+=12){
      for(const [dy,c] of [[1,rail?'#5b605e':'#a2742a'],[-1,rail?'#e7e8e1':'#ffdd73']]){
        ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y+dy,3.8,0,Math.PI*2);ctx.fill();
      }
    }
  },"tile"));
  const walls=new Map();
  function tileWall(theme){
    if(walls.has(theme)) return walls.get(theme);
    const [base,accent]=platformPalettes[theme];
    const css=n=>'#'+n.toString(16).padStart(6,'0');
    const tile=material(tex(384,768,(ctx,w,h)=>{
      ctx.fillStyle=css(base);ctx.fillRect(0,0,w,h);
      const step=theme==='heritage'?12:theme==='flight'?48:24;
      for(let x=0;x<w;x+=step) for(let y=-step;y<h;y+=step*2){
        const yy=y+((x/step)%2&&theme==='heritage'?step:0);
        ctx.fillStyle='rgba(13,44,59,'+rnd(x*217+y)*.09+')';ctx.fillRect(x,yy,step,step*2);
        ctx.strokeStyle='#30333b30';ctx.lineWidth=.9;ctx.strokeRect(x,yy,step,step*2);
      }
      ctx.fillStyle=css(accent);ctx.fillRect(0,0,34,h);ctx.fillRect(265,0,6,h);
      ctx.fillStyle='#263e48';ctx.fillRect(0,0,12,h);
      const vertical=ctx.createLinearGradient(0,0,w,0);
      for(const [u,c] of [[0,'#11263177'],[.45,'#2031400e'],[.74,'#35476442'],[1,'#16232ae6']]) vertical.addColorStop(u,c);
      ctx.fillStyle=vertical;ctx.fillRect(0,0,w,h);
      const g=ctx.createLinearGradient(0,0,0,h);
      for(let i=0;i<=4;i++) g.addColorStop(i*.25,i%2?'#fff0bb30':'#26344060');
      ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
      // Concealed coves cast light down from above the sign rail.
      const cove=ctx.createLinearGradient(181,0,272,0);
      cove.addColorStop(0,'#ffedc700');cove.addColorStop(.8,'#fff8da73');
      cove.addColorStop(1,'#fff5d3ba');
      ctx.fillStyle=cove;ctx.fillRect(181,0,91,h);
      ctx.fillStyle='#10202a58';ctx.fillRect(272,0,14,h);
    },"tile"));
    walls.set(theme,tile);
    return tile;
  }
  const exitSign=material(tex(432,96,(ctx,w,h)=>{
    ctx.fillStyle='#142231';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#ffbf45';ctx.font='800 65px '+FONT;
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('出口   EXIT',216,51,390);
  }));
  // Recessed aluminium panels on the approach side of lift and stair
  // cores. The same texture is used on both sides of each platform.
  const cladding=material(tex(192,256,(ctx,w,h)=>{
    const skin=ctx.createLinearGradient(0,0,w,0);
    for(const [t,c] of [[0,'#293744'],[.12,'#5f757f'],[.53,'#889ea5'],[1,'#465a61']])skin.addColorStop(t,c);
    ctx.fillStyle=skin;ctx.fillRect(0,0,w,h);
    for(let i=0;i<=w;i+=48){
      ctx.fillStyle='#112633';ctx.fillRect(i,0,2,h);
      ctx.fillStyle='#91a0a4';ctx.fillRect(i+2,0,1,h);
    }
    ctx.fillStyle='#263642';ctx.fillRect(0,0,w,57);ctx.fillRect(0,h-18,w,18);
    for(let i=0;i<7;i++){
      ctx.fillStyle='#637580';ctx.fillRect(9,6+6*i,w-18,3);
    }
    ctx.fillStyle=ROUTE.color;ctx.fillRect(0,63,w,8);
    const g=ctx.createLinearGradient(0,70,0,h);
    g.addColorStop(0,'#dae2db55');g.addColorStop(.25,'#dae2db00');g.addColorStop(1,'#04172188');
    ctx.fillStyle=g;ctx.fillRect(0,70,w,h-70);
  }));
  const panelGeo=new T.PlaneGeometry(1,1);
  // The stop marker in render3d.js faces the driver. Passengers approaching
  // the platform end from the other side see a small enamel warning.
  const markerBack=material(tex(160,160,(ctx,w,h)=>{
    ctx.fillStyle='#182b39';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#fcfaf2';ctx.fillRect(4,4,w-8,h-8);
    ctx.fillStyle='#c1352c';ctx.beginPath();ctx.arc(80,55,42,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#fcfaf2';ctx.fillRect(50,47,60,16);
    ctx.fillStyle='#182b39';ctx.textAlign='center';ctx.font='bold 28px '+FONT;
    ctx.fillText('禁止進入',80,126);ctx.font='bold 18px Arial';ctx.fillText('NO ENTRY',80,147);
  }));
  function face(s,x,y,w,h,yaw,mat){
    const panel=new T.Mesh(panelGeo,mat);
    panel.scale.set(w,h,1);place(panel,s,x,y,yaw);scene.add(panel);
  }
  // Physical signs use the line's actual termini even on a two-stop
  // practice trip. The electronic boards still show the simulated service.
  function fascia(st,bank,service){
    const {code,key,num,terminus}=service;
    const dest=METRO.stops[terminus];
    const [zh,en]=metroPlaces[st.slug],[toward,latin]=metroPlaces[dest[1]];
    const line=key==='bl'?'#0644a9':service.line.color;
    const main=st.code==='BL12'||st.code==='R10';
    // Looking across the platform edge, the direction of travel depends
    // on which face of the island the passenger is standing on.
    const left=bank.ahead?bank.side<0:bank.side>0;
    return material(tex(1536,128,(c,w,h)=>{
      const g=c.createLinearGradient(0,0,0,h);
      g.addColorStop(0,'#171d27aa');g.addColorStop(.2,'#00000006');
      g.addColorStop(.72,'#ffffff11');g.addColorStop(1,'#080c2090');
      c.fillStyle=line;c.fillRect(0,0,w,h);
      c.fillStyle='#0b14232c';c.fillRect(445,0,642,h);
      c.fillStyle=g;c.fillRect(0,0,w,h);
      for(const x of [2,444,1087,1532]){
        c.fillStyle='#101925';c.fillRect(x,0,5,h);
        c.fillStyle='#d3d1c7';c.fillRect(x+1,0,2,h);
      }
      const white=service.line.dark?'#0f2130':'#fffef9';
      c.fillStyle=c.strokeStyle=white;c.textBaseline='middle';
      const label=(text,x,y,size,max,weight=700)=>{
        c.font=weight+' '+size+'px '+FONT;c.fillText(text,x,y,max);
      };
      const parts=code.match(/^([A-Z]+)(.*)$/);
      c.beginPath();c.lineWidth=4;
      if(c.roundRect)c.roundRect(470,14,84,100,15);else c.rect(470,14,84,100);
      c.stroke();c.textAlign='center';
      label(parts[1],512,41,42,76);label(parts[2],512,90,43,76);
      c.textAlign='left';
      label(zh,575,main?39:45,main?58:64,num?348:475);
      label(en.toUpperCase(),576,main?82:95,main?26:31,num?349:470);
      if(main)label('台北駅　 타이베이 역',576,108,20,330,600);
      if(num){
        label(num,938,89,61,50);label('月台',984,74,30,92);label('Platform',982,105,22,89,600);
      }
      if(st.level){
        c.textAlign='center';
        label(st.level,left?1311:225,service.express?36:65,service.express?41:54,158);
        if(service.express)label('直達車 Express',left?1311:225,88,29,311);
      }
      if(!bank.key){
        c.textAlign='center';label('非載客月台',left?234:1307,46,50,378);
        label('Not in service',left?234:1307,94,30,365);
      }else if(dest[1]===st.slug){
        c.textAlign='center';label('終點站',left?234:1307,46,52,378);
        label('Terminal',left?234:1307,94,30,365);
      }else{
        c.textAlign='center';label(left?'←':'→',left?65:1468,60,87,100);
        label(toward,left?271:1258,45,47,310);label(latin,left?271:1258,92,27,310);
      }
    }));
  }
  // Warm enamel panels opposite the island. The station name is printed
  // directly on the wall between illuminated posters.
  const trackTile=material(tex(384,768,(c,w,h)=>{
    c.fillStyle='#403637';c.fillRect(0,0,w,h);
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      const v=160+Math.round(10*rnd(i+j*8));
      c.fillStyle='rgb('+v+','+(v-26)+','+(v-44)+')';
      c.fillRect(i*48+1,j*96+1,46.5,94.5);
      c.fillStyle='#ffffff49';c.fillRect(i*48+1,j*96+1,1.6,94);
    }
    const g=c.createLinearGradient(0,0,w,0);
    for(const [t,v] of [[0,.91],[.32,.56],[.55,.04],[.67,0],[.86,.43],[1,.93]])g.addColorStop(t,'rgba(16,14,20,'+v+')');
    c.fillStyle=g;c.fillRect(0,0,w,h);
  },'tile'));
  function wallName(st){
    const [zh,en]=metroPlaces[st.slug];
    const sign=material(tex(512,160,(c,w,h)=>{
      c.fillStyle='#201d1b';c.textAlign='center';
      c.font='bold 85px "Songti TC","Noto Serif TC",serif';c.fillText(zh,w/2,91,484);
      c.font='bold 34px Arial';c.fillText(en.toUpperCase(),w/2,141,481);
    }));
    sign.alphaTest=.22;return sign;
  }
  // Taipei Main Station has two different platform levels, both islands.
  // https://web.metro.taipei/img/ALL/INFOPDF/051.pdf (B3 and B4)
  const interchange=st=>material(tex(768,144,(c,w,h)=>{
    const red=st.code==='BL12';
    c.fillStyle='#11161d';c.fillRect(0,0,w,h);
    c.fillStyle='#ffdc25';c.font='bold 91px Arial';c.fillText('↑',15,99);
    c.font='bold 48px '+FONT;c.fillText('出口',87,69);
    c.font='bold 29px Arial';c.fillText('Exit',90,110);
    c.fillStyle='#fff';c.font='bold 58px Arial';c.fillText(red?'B3':'B4',208,94);
    c.fillStyle=red?'#d32846':'#1459b9';c.fillRect(325,20,92,102);
    c.fillStyle='#fff';c.textAlign='center';c.fillText(red?'R':'BL',371,90,84);
    c.textAlign='left';c.font='bold 49px '+FONT;c.fillText(red?'淡水信義線':'板南線',441,69);
    c.font='bold 25px Arial';c.fillText(red?'Tamsui-Xinyi Line':'Bannan Line',444,109,308);
  }));
  const utility=material(tex(768,248,(c,w,h)=>{
    c.fillStyle='#8c8b87';c.fillRect(0,0,w,h);
    c.fillStyle='#42484a';c.fillRect(300,44,168,204);
    for(const x of [304,386]){
      c.fillStyle='#767974';c.fillRect(x,49,78,198);
      c.fillStyle='#242a2d';c.fillRect(x+21,68,36,49);
      c.fillStyle='#cee2e0';c.fillRect(x+25,71,29,41);
      c.fillStyle='#292f33';c.fillRect(x+12,150,56,7);
    }
    c.fillStyle='#aa3228';c.fillRect(317,13,134,25);
    c.textAlign='center';c.fillStyle='#fff';c.font='bold 17px '+FONT;c.fillText('非工作人員禁止進入',384,32,122);
    for(const x of [21,498]){
      c.fillStyle='#303438';c.fillRect(x,35,249,121);
      for(let i=0;i<14;i++){
        c.fillStyle='#737771';c.fillRect(x+4,40+8*i,241,3);
      }
      c.fillStyle='#ffc631';c.fillRect(x,219,249,25);
      c.fillStyle='#1c2122';for(let i=0;i<8;i++){
        const p=x+i*30;
        c.beginPath();c.moveTo(p,244);c.lineTo(p+14,219);c.lineTo(p+29,219);c.lineTo(p+15,244);c.fill();
      }
    }
  }));
  // Jiantan's suspension roof has no line of supporting columns through
  // the waiting area. Two portal frames carry the cables and short hangers.
  function jiantan(a,b,center,roof){
    const mid=(a+b)/2,half=(b-a)/2-3;
    function member(s1,y1,s2,y2,x,w,colour){
      if(s1>s2)return member(s2,y2,s1,y1,x,w,colour);
      boxTo(metal,(s1+s2)/2,x,(y1+y2)/2,w,w,Math.hypot(s2-s1,y2-y1)+.03,
        colour,0,0,Math.atan2(y2-y1,s2-s1));
    }
    for(const dir of [-1,1]){
      const s=mid+dir*half;
      box(s,center,roof+10.8,15.8,.63,.76,0xe3dfcd);
      box(s,center,roof+9.48,14,.44,.56,0xbfc9bf);
      for(const side of [-1,1]){
        const x=center+side*6.45;
        box(s,x,(roof+11.83)/2,.75,roof+11.83,1.13,0xf2eddf);
        led(s,x,roof+11.91,.29,.21,.34,0xff6439);
        member(s-dir*20,roof+.12,s,roof+10.78,x,.145,0x424e53);
        member(s-dir*11,roof+.12,s,roof+10.78,x,.145,0x424e53);
      }
    }
    for(let i=0;i<36;i++){
      const p=i/18-1,q=(i+1)/18-1;
      const s=mid+p*half,t=mid+q*half;
      const y=roof+.79+p*p*10,z=roof+.79+q*q*10;
      box(s,center,roof-.11,13.96,.32,.28,0xe2ded0);
      for(const side of [-1,1]){
        const x=center+side*6.45;
        member(s,y,t,z,x,.174,0x445357);
        box(s,x,(y+roof)/2,.079,y-roof,.079,0x576063);
      }
    }
  }
  // White enamel nameplate, inset coloured badge and a transit strip.
  // A physical plate keeps both local and romanised names even after the
  // guide changes language. The electronic destination follows the UI.
  function stationName(st,key=ROUTE.metro){
    const [local,en]=metroPlaces[st.slug];
    const transfers=Object.values(METRO.lines).filter(line=>!line.planned&&line!==METRO.lines[key]&&
      line.services.some(codes=>codes.some(code=>METRO.stops[code][1]===st.slug)));
    return material(tex(768,192,(ctx,w,h)=>{
      ctx.fillStyle='#f5f3e9';ctx.fillRect(0,0,w,h);
      ctx.fillStyle=METRO.lines[key].color;ctx.fillRect(0,0,w,13);
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.beginPath();
      if(ctx.roundRect)ctx.roundRect(20,37,146,123,20);else ctx.rect(20,37,146,123);
      ctx.fill();
      ctx.fillStyle=METRO.lines[key].dark?'#122536':'#fff';ctx.font='800 59px Arial';
      ctx.fillText(st.code,93,101,136);
      ctx.fillStyle='#15242d';ctx.font='800 79px '+FONT;
      ctx.fillText(local,467,76,534);
      ctx.font='600 38px Arial';ctx.fillText(en,467,143,536);
      ctx.fillStyle='#1e3645';ctx.fillRect(0,178,w,14);
      for(const [i,line] of transfers.entries()){
        ctx.fillStyle=line.color;ctx.fillRect(w-78*(i+1),178,78,14);
      }
    }));
  }
  function wayfinding(st){
    const route=st.transfer||ROUTE.name;
    return material(tex(768,164,(ctx,w,h)=>{
      ctx.fillStyle='#101923';ctx.fillRect(0,0,w,h);
      ctx.fillStyle=ROUTE.color;ctx.fillRect(0,0,132,h);
      ctx.textBaseline='middle';ctx.textAlign='center';
      ctx.fillStyle=METRO.lines[ROUTE.metro].dark?'#122536':'white';
      ctx.font='800 49px Arial';ctx.fillText(ROUTE.badge,66,85,114);
      ctx.textAlign='left';ctx.font='bold 56px '+FONT;ctx.fillStyle='#f8f8ed';
      ctx.fillText(st===STATIONS.at(-1)?L('終點站　','Terminus · ','終点　')+st.name:L('往 ','For ','')+STATIONS.at(-1).name+L('','',' 行き'),158,49,584);
      ctx.fillStyle='#829098';ctx.fillRect(155,87,584,2);
      ctx.font='600 38px '+FONT;ctx.fillStyle='#ffcb66';
      ctx.fillText(ROUTE.planned?L('規劃路段','Planned section','計画区間'):(st.transfer?L('轉乘　','Transfer · ','乗換　'):'')+route,159,123,579);
    }));
  }
  const diffuser=material(tex(128,512,(ctx,w,h)=>{
    const g=ctx.createLinearGradient(0,0,w,0);
    for(const [t,c] of [[0,'#5c686e'],[.07,'#afb5b9'],[.12,'#f6faf3'],[.5,'#ffffff'],[.9,'#fffef2'],[1,'#565d64']])g.addColorStop(t,c);
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=128){
      ctx.fillStyle='#c2c8c7';ctx.fillRect(0,y,w,2);
    }
    ctx.fillStyle='#727d80';ctx.fillRect(0,0,w,6);
  },'tile'));
  const grille=material(tex(96,256,(ctx,w,h)=>{
    ctx.fillStyle='#232b31';ctx.fillRect(0,0,w,h);
    for(let x=2;x<w;x+=8){
      ctx.fillStyle='#647075';ctx.fillRect(x,0,4,h);
      ctx.fillStyle='#8b9598';ctx.fillRect(x,0,2,h);
    }
    ctx.fillStyle='#344048';ctx.fillRect(0,0,w,6);
  },'tile'));
  // At Zhonghe, Qiaohe and Zhongyuan the two trains run on separate
  // floors. Carry both decks through the visible approach. Only the level
  // being driven needs working doors and the detailed passenger fittings.
  function ringStack(a,b,st,side,trim,roof){
    const mid=(a+b)/2,len=b-a,upper=st.level==='5F';
    const offset=upper?-8.15:8.15;
    const z=side*2.61,steel=0xb8c3c6;
    const band=(x,y,w,h,c)=>box(mid,x*side,y,w,h,len,c);
    for(const base of [0,offset]){
      band(2.61,base-.68,12.98,1.27,0xa9b5b8);
      band(2.61,base+roof+.33,13.32,.51,0xe0e2dc);
      band(8.75,base+1.15,.19,2.35,trim);
      band(-3.58,base+1.54,.26,3.11,0xced9d7);
      band(-3.58,base+2.65,.31,.57,0xf6bd26);
      band(-3.58,base+roof-.36,.38,.93,steel);
      band(8.67,base+roof-.47,.36,1.09,trim);
      for(let s=a+.42;s<b;s+=6.8){
        for(const x of [-3.48,8.6]){
          box(s,side*x,base+roof/2,.32,roof,.49,0xe6e9e4);
          boxTo(metal,s+3.22,side*x,base+roof/2,.39,.26,Math.hypot(roof,6.45),trim,0,0,
            Math.atan2(roof,6.45)*(Math.floor((s-a)/6.8)%2?-1:1));
        }
        box(s,z,base+roof-.09,12.61,.37,.41,0xb4bcbf);
      }
    }
    band(5.27,offset+PT/2,7.03,PT,0xbcc8c5);
    band(5.18,offset+PT+.016,6.88,.034,0xe3dfcb);
    band(2.21,offset+PT+.07,.28,.09,0xffd959);
    band(2.04,offset+PT+1.15,.15,2.3,0x5c737b);
    band(2.04,offset+PT+2.28,.22,.32,0xfcd247);
    for(let s=a+1.8;s<b;s+=3.5)
      box(s,side*2.04,offset+PT+1.18,.24,2.4,.24,steel);
    for(let s=a+.87;s<b;s+=9.72){
      for(const x of [-3.4,8.53])box(s,x*side,offset/2,.51,Math.abs(offset),.58,0xdadee2);
    }
  }
  // 主視窗在停車點後方約 18.6 m。中間一跨留給站牌與燈箱，柱列分在兩旁。
  function platform(a,b,st,index){
    const design=metroArchitecture(st,index);
    const {seed,theme,form,palette,bay,height:H,light}=design;
    const [tile,trim,frame,wood]=palette;
    const roof=PT+H, length=b-a, mid=(a+b)/2, anchor=st.pos-18.56;
    const {underground,tracks,banks,bounds}=st;
    const main=st.code==='BL12'||st.code==='R10', boardingSide=platformRight(st)?1:-1;
    const lake=st.code==='BR20',suspended=st.code==='R15';
    const center=(bounds[0]+bounds[1])/2;
    const warm=['timber','gable','garden'].includes(form);
    const lightColor=warm?0xffe8b9:0xe5f9ff;
    const signs=new Map(), info=wayfinding(st), ad=prints(st,index);
    const transfer=main?interchange(st):null;
    const mural=material(tex(768,224,(ctx,w,h)=>metroMural(ctx,w,h,st,design)));
    mural.name='mural-'+st.code;
    const span=light?7.35:8.85;
    const dark=0x25333d;
    face(st.pos+.025,boardingSide*2.05,PT+1.575,.55,.55,Math.PI,markerBack);
    if(suspended)jiantan(a,b,center,roof);
    const ring=metroRingColours[st.code];
    if(['Y12','Y13','Y14'].includes(st.code))ringStack(a,b,st,boardingSide,trim,roof);
    // 穹頂或格柵。地下月台的天花板橫跨兩股軌道。
    if(underground){
      const vault=!main&&(form==='vault'||form==='arcade');
      const half=(bounds[1]-bounds[0])/2+.08;
      const arch=[];
      for(let k=-10;k<=10;k++){
        const t=k/10;
        arch.push([center+t*half,roof+.74+(vault?1.74*(1-t*t):0)]);
      }
      ribbon(a,b,10,arch,new T.MeshBasicMaterial({color:color(frame),toneMapped:false}));
      for(let k=1;k<arch.length;k++){
        const [x,h]=arch[k], [px,ph]=arch[k-1];
        const width=Math.hypot(x-px,h-ph), angle=Math.atan2(h-ph,x-px);
        box(mid,(x+px)/2,(h+ph)/2-.07,width-.052,.1,length,main?0x413d3c:warm?wood:0x89949b,angle);
        if(vault&&k%4===0) led(mid,x,h-.17,.07,.07,length,lightColor);
      }
      for(let s=anchor-Math.floor((anchor-a)/bay)*bay;s<b;s+=bay){
        if(vault){
          for(let k=1;k<arch.length;k+=2){
            const [x,h]=arch[k+1],[px,ph]=arch[k-1];
            box(s,(x+px)/2,(h+ph)/2-.24,Math.hypot(x-px,h-ph)+.04,.24,.33,tile,Math.atan2(h-ph,x-px));
          }
        }else box(s,center,roof+.36,2*half,.38,.32,frame);
      }
      for(const rail of tracks){
        const x=rail+(banks.find(e=>e.x===rail)?.side||1)*1.32;
        box(mid,x,roof+.29,.49,.16,length,dark);
        led(mid,x,roof+.192,.325,.048,length,lightColor);
        for(let s=a+1;s<b;s+=5.4){
          box(s,x,roof+.148,.4,.05,.11,steel);
          box(s,x,roof+.48,.058,.38,.07,steel);
        }
      }
      {
        const title=wallName(st);
        for(const side of [-1,1]){
          const x=side<0?bounds[1]:bounds[0];
          if(Math.abs(x-(side<0?tracks.at(-1):tracks[0]))>4)continue;
          ribbon(a,b,4,[[x,0],[x,roof+.83]],trackTile,{u:1/(roof+.83),v:1/9.6});
          box(mid,x+side*.05,PT+.02,.18,.36,length,0x282522);
          box(mid,x+side*.13,roof-.36,.26,.39,length,0x5a534b);
          led(mid,x+side*.29,roof-.5,.055,.06,length,0xfff3d9);
          for(let s=anchor-Math.floor((anchor-a)/bay)*bay;s<b-3;s+=bay){
            const yaw=side*Math.PI/2;
            if(s>a+1.3)face(s,x+side*.04,PT+2.10,2.54,.79,yaw,title);
            if(s+bay*.5>b-2.5)continue;
            const t=s+bay*.5;
            box(t,x+side*.13,PT+1.58,.23,1.89,4.39,0x262322);
            led(t,x+side*.25,PT+1.58,.019,1.75,4.24,0xfff5dd);
            face(t,x+side*.27,PT+1.58,4.17,ad?1.7:1.23,yaw,ad||mural);
          }
        }
        // Each island has its own service core. Keep all running rails clear.
        for(const bank of banks)if(bank.island&&bank.side===1)for(const s of [a+.15,b-.15]){
          const core=bank.x+span;
          box(s,core,(roof+.68)/2,11.2,roof+.68,.3,0x47484a);
          box(s,core,(PT+roof)/2,9.1,H,.34,0xc8c7be);
          for(const dir of [-1,1])face(s+dir*.19,core,PT+1.4,8.7,2.8,dir===1?Math.PI:0,utility);
        }
      }
    }
    for(const bank of banks){
      const {side,boarding,island,x:edge}=bank, X=x=>edge+side*x;
      const service=metroFaceService(st,bank),line=service.line.color;
      if(!signs.has(service.key))signs.set(service.key,stationName({...st,code:service.code},service.key));
      const sign=signs.get(service.key);
      const strip=(x,h,w,d,c)=>box(mid,X(x),h,w,d,length,c);
      const bulb=(x,h,w,d,c)=>led(mid,X(x),h,w,d,length,c);
      // 浮築月台、緣石、導盲磚與月台側的連續燈帶。
      strip((span+1.76)/2,PT/2-.08,span-1.76,PT-.16,0x44515b);
      strip((span+1.72)/2,PT-.09,span-1.72,.17,0x909b9c);
      strip(1.75,PT-.105,.09,.18,0xd9dbd4);
      strip(1.77,PT-.36,.08,.23,dark);
      strip(1.78,PT-.68,.1,.085,steel);
      strip(1.727,PT-.27,.067,.045,0xb8bec1);
      for(let s=a+1.5;s<b-1.4;s+=5.7){
        box(s,X(1.713),PT-.44,.08,.21,.58,ink);
        led(s,X(1.669),PT-.44,.023,.11,.41,0xffe6a8);
      }
      ribbon(a,b,6,[[X(1.73),PT],[X(span),PT]],deck,{u:1/(span-1.73),v:1/14.4});
      ribbon(a,b,6,[[X(2.18),PT+.012],[X(2.48),PT+.012]],tactile,{u:1/.3,v:1/.6});
      strip(1.87,PT+.008,.17,.014,0xfff9e2);
      strip(2.51,PT+.006,.042,.014,light?0xffb335:0x6e7779);
      if(bank.key){
        gates.build(st,index,side,X,bank,service);
        crowd.wait(st,side,X,seed);
      }else{
        for(const y of [.52,.91,1.3])strip(2.01,PT+y,.09,.09,steel);
        for(let s=a+.1;s<b;s+=2.1)box(s,X(2.01),PT+.66,.09,1.32,.09,steel);
      }
      if(island){
        if(!underground)strip(span-1.2,-.4,span+2,.8,frame);
      }else if(underground){
        ribbon(a,b,8,[[X(span),PT],[X(span),roof+1]],tileWall(theme),{u:1/(H+1),v:1/bay});
        strip(span-.08,roof-.25,.18,.21,trim);
        strip(span-.14,roof-.46,.24,.13,dark);
        bulb(span-.26,roof-.52,.08,.05,lightColor);
        strip(span-.088,PT+.34,.156,.07,steel);
        strip(span-.122,PT+.22,.201,.16,frame);
        strip(span-.088,PT+.091,.17,.05,ink);
      }else{
        strip(span-.13,PT+.21,.25,.42,frame);
        for(const y of [.5,.76,1.02,1.28]) strip(span-.1,PT+y,.08,.06,steel);
        for(let s=a+.12;s<b;s+=2.8) box(s,X(span-.1),PT+.84,.085,.94,.085,frame);
      }
      const pitch=suspended?0:form==='wing'?.18:form==='gable'?-.27:form==='sail'?.29:0;
      const postX=light?4.42:main?5.84:4.82;
      // 上蓋有斜翼、雙坡、平頂和開放式花架。輕軌雨棚較短。
      const start=light?Math.max(a,anchor-1.6*bay):a,end=light?Math.min(b,anchor+1.6*bay):b;
      const z=(end+start)/2,len=end-start, inner=light?2.47:1.96;
      const Y=x=>lake?roof+.61-.065*(x-5.24)**2:roof+pitch*Math.abs(x-postX);
      function beam(x1,x2,thick,c,dy=0){
        const rise=Y(x2)-Y(x1);
        box(z,X((x1+x2)/2),(Y(x1)+Y(x2))/2+dy,Math.hypot(x2-x1,rise),thick,len,c,side*Math.atan2(rise,x2-x1));
      }
      if(!underground){
        if(lake){
          for(let k=0;k<14;k++){
            const step=(span-inner)/14;
            beam(inner+k*step,inner+(k+1)*step,.23,0x216a9a);
          }
        }else{beam(inner,postX,.22,frame);beam(postX,span,.22,frame);}
        for(const x of [inner,span]){
          box(z,X(x),Y(x),.14,.38,len,lake?0x175d90:tile);
          box(z,X(x),Y(x)-.16,.16,.09,len,trim);
        }
      }else beam(inner,span,.25,frame);
      const count=main?12:warm?22:10;
      for(let k=0;k<count;k++){
        const step=(span-inner)/count,x=inner+k*step;
        beam(x,x+step*(main?.985:.84),.08,lake?0x7eadcc:main?k%2?0xe0dfdb:0xe6e5df:warm?k%3?wood:0xc39462:k%2?tile:steel,-.145);
      }
      for(const x of [inner+.52,postX+.84,span-1.1]){
        box(z,X(x),Y(x)-.22,.43,.15,len,ink);
        led(z,X(x),Y(x)-.298,.38,.024,len,lightColor);
        ribbon(start,end,10,[[X(x-.18),Y(x)-.313],[X(x+.18),Y(x)-.313]],diffuser,{u:1/.36,v:1/5.4});
      }
      if(!light){
        const guide=fascia(st,bank,service), y=roof-.56;
        const x=X(2.015);
        box(mid,x,y,.174,.55,length,0x393d43);
        box(mid,x,y+.267,.212,.033,length,steel);
        box(mid,x,y-.274,.218,.048,length,steel);
        led(mid,x,y-.304,.146,.025,length,0xfafaff);
        const runs=Math.floor(length/6.55), width=length/runs,panels=[];
        for(let n=0;n<runs;n++){
          const t=a+(n+.5)*width;
          panels.push({s:t,lat:x+side*.091,h:y,sx:width-.035,sy:.508,ry:side*Math.PI/2});
          if(!underground)box(t,x,(Y(inner)+y+.25)*.5,.077,Y(inner)-y-.25,.067,steel);
        }
        inst(panelGeo,guide,panels,{interval:[a,b]});
        // The track-facing back has no reversed arrows.
        strip(2.015-.091,y,.016,.509,main?line:frame);
      }
      if(underground){
        ribbon(a,b,9,[[X(3.64),roof-.202],[X(4.14),roof-.202]],grille,{u:2,v:1/2.4});
        strip(1.942,roof-.09,.14,.31,frame);
        for(let s=start+3;s<end-2;s+=6){
          wash(s,X(3.21),3.74,8.21,warm?0xd3aa77:0x9db4c0);
          wash(s,X(3.21),.27,6.67,warm?0xf2dbb3:0xd8e7e7);
          wash(s,X(6.12),1.78,7.41,warm?0xf1c392:0xaeccdf);
          const px=inner+.52;
          box(s,X(px),Y(px)-.335,.42,.038,.08,frame);
        }
      }
      function facingPoster(s,x,w,angle){
        const h=w/2.4, z=Math.cos(angle), dx=Math.sin(angle);
        box(s,x,PT+1.44,w+.16,h+.16,.16,ink,0,-side*angle);
        face(s-.09*z,x-side*.09*dx,PT+1.44,w,h,-side*angle,ad);
        for(const t of [-1,1]) box(s-side*t*dx,x+t*z,PT+.47,.11,.94,.11,steel);
        shadow(s,x,w*1.2,2.65);
      }
      // 月台出入口。錯開兩側的站務設施，保留站前觀景窗及停車牌淨空。
      function entrance(s){
        const x=X(island?span:span-1.48);
        const lift=main?Math.abs(s-mid)<12:theme==='flight'||(seed+side+1)%5<2;
        if(lift){
          box(s,x,PT+H/2,2.33,H,2.62,frame);
          const jamb=island?span-1.2:span-2.68;
          box(s-.05,X(jamb),PT+1.19,.1,2.38,1.89,ink);
          for(const t of [-1,1]){
            box(s+t*.42-.05,X(jamb-.07),PT+1.12,.06,2.24,.81,steel);
            box(s+t*.42-.05,X(jamb-.12),PT+1.56,.05,.64,.35,0x405a68);
          }
          box(s,X(jamb),PT+2.62,.11,.38,2.42,trim);
          led(s,X(jamb-.07),PT+2.41,.07,.044,1.96,lightColor);
          for(let k=0;k<3;k++) box(s-1.32,x,PT+.69+k*.93,2.18,.82,.04,0x6d9198);
        }else{
          const run=5.8,steps=18;
          for(let k=0;k<steps;k++){
            const h=H*(k+1)/steps;
            box(s-run/2+(k+.5)*run/steps,x,PT+h/2,2.18,h,run/steps+.01,0x859194);
          }
          for(const dx of [-1.13,1.13]){
            const slope=Math.atan2(H,run);
            boxTo(metal,s,x+dx,PT+H/2+.38,.12,.72,Math.hypot(H,run),steel,0,0,slope);
            boxTo(metal,s,x+dx,PT+H/2+.82,.14,.09,Math.hypot(H,run),ink,0,0,slope);
          }
        }
        risers.push({s:s+(lift?1.324:2.91),lat:x,h:PT+H*.5,sx:lift?2.32:2.16,sy:H,ry:Math.PI});
        shadow(s,x,3.4,6.6);
        for(const dx of [-.97,.97]){
          box(s-3.18,x+dx,PT+(2.98+H)/2,.055,H-2.98,.055,steel);
        }
        box(s-3.18,x,PT+2.79,2.5,.62,.14,ink);
        face(s-3.256,x,PT+2.79,2.37,.52,0,exitSign);
      }
      // The stop mark sits in front of a glazed end panel, pitched towards
      // the cab. The right platform keeps a clear view down the tracks.
      if(boarding&&!main){
        const x=X(light?4.51:4.76), s=st.pos+8.77, angle=-side*.48, w=light?4.11:4.75;
        const dx=Math.sin(angle), dz=Math.cos(angle), h=w*224/768;
        const part=(y,width,height,d,c,offset=0)=>box(s-dz*offset,x+dx*offset,PT+y,width,height,d,c,0,angle);
        part(1.64,w+.21,h+.24,.21,frame);
        part(1.64,w+.08,h+.09,.03,0xd9d9cd,.115);
        face(s-dz*.133,x+dx*.133,PT+1.64,w,h,angle,mural);
        part(1.64+h/2+.155,w+.27,.075,.32,steel);
        part(1.64-h/2-.16,w+.21,.19,.24,trim);
        for(const t of [-1,1]){
          box(s+t*dx*w*.41,x+t*dz*w*.41,PT+.58,.127,1.16,.157,frame,0,angle);
        }
        shadow(s,x,w*1.24,3.1);
      }
      for(let j=-Math.ceil((anchor-a)/bay);j*bay+anchor<b;j++){
        const s=anchor+j*bay;
        const post=s+bay/2;
        if(post>start&&post<end&&!suspended){
          const col=X(postX), width=form==='timber'?.52:.38;
          if(ring){
            const band=st.code==='Y16'?[0xd64848,0xf0a33b,0x80bb55,0x3994ba,0x9a67ac][Math.abs(j)%5]:trim;
            const roundPost=Number(st.code.slice(1))>=16;
            boxTo(roundPost?round:metal,post,col,PT+H/2,.46,H,.46,0xe5ebe8);
            boxTo(roundPost?round:metal,post,col,PT+1.36,.48,2.16,.48,band);
            box(post,col,roof-.41,1.42,.23,.53,band);
            if(!roundPost&&st.code!=='Y08'&&st.code!=='Y07')for(const sign of [-1,1])
              box(post,col+.72*sign,roof-.82,1.91,.15,.29,band,sign*.61);
            box(post,X(8.4),roof-.51,.37,.95,.57,band);
          }else if(form==='vault'||form==='gallery'){
            boxTo(round,post,col,PT+H/2,.36,H,.36,tile);
            for(const y of [.14,1.76,H-.45]) boxTo(round,post,col,PT+y,.367,.13,.367,y===1.76?line:frame);
          }else{
            box(post,col,PT+H/2,width,H,.46,frame);
            box(post,col,PT+.19,width+.14,.38,.56,steel);
            box(post,X(postX-width/2),PT+H*.53,.025,H-.65,.31,warm?wood:tile);
            box(post,col,PT+1.86,width+.04,.19,.49,line);
            for(const slope of [-1,1]) box(post,X(postX+slope*.67),roof-.57,1.59,.16,.23,warm?wood:steel,side*slope*.55);
          }
          shadow(post,col,2.15,1.8);
          box(post,col,roof-.23,.87,.27,.8,trim);
          box(post,col,roof-.405,.76,.071,.76,steel);
          if(!light){
            const panelX=X(postX-.41);
            box(post,col,PT+1.63,.83,.094,.118,steel);
            box(post,panelX,PT+1.78,.11,.56,1.57,ink);
            face(post,panelX-side*.059,PT+1.78,1.51,.377,-side*Math.PI/2,sign);
          }
          if(lake){
            box(post,col,roof+.98,.207,2.84,.207,0xfaf8ee);
            for(const x of [inner,span]){
              const rise=roof+2.38-Y(x);
              box(post,X((postX+x)/2),Y(x)+rise*.5,Math.hypot(x-postX,rise),.075,.075,
                0xfbf8eb,-side*Math.atan(rise/(x-postX)));
            }
          }else if(form==='wing'||form==='sail'){
            for(const target of [inner,span]){
              const rise=Y(target)-roof;
              box(post,X((postX+target)*.5),roof+rise/2-.31,Math.hypot(postX-target,rise),.19,.25,tile,side*Math.atan(rise/(target-postX)));
            }
          }
          if(underground&&!island) box(post,X(span-.19),PT+H/2,.36,H,.38,frame);
        }
        if(s<a+5.4||s>b-5.4) continue;
        if(main&&[-1,-4,-7].includes(j)){
          const x=X(4.1),h=PT+2.49;
          box(s,x,h,3.33,.64,.147,ink);
          face(s-.08,x,h,3.26,.605,0,transfer);
          face(s+.08,x,h,3.26,.605,Math.PI,transfer);
          for(const d of [-1.16,1.16])box(s,x+d,(roof+h+.31)/2,.046,roof-h-.31,.046,steel);
        }
        if(!light && (island?[-1,-3,-4,-7,-9].includes(j):(j===(boarding?-1:-3)||j===-7))){
          if(!island||side===1)entrance(s);
          continue;
        }
        const rear=X(span-(island?.1:underground?.12:.58)), yaw=-side*Math.PI/2;
        function lightbox(at,y,w,h,graphic){
          box(at,rear,y,.18,h+.14,w+.14,ink);
          face(at,rear-side*.095,y,w,h,yaw,graphic);
          if(underground){
            box(at,rear,y-h*.5-.104,.23,.045,w+.21,frame);
            if(graphic===ad)wash(at,X(span-1),2.68,w+.6,0xd2b592);
          }
          box(at,rear,y+h/2+.09,.21,.045,w+.17,steel);
          if(!underground||island){
            for(const dz of [-w*.38,w*.38]) box(at+dz,rear,PT+.6,.115,1.2,.115,frame);
            shadow(at,rear,1,w*1.18);
          }
        }
        if(j%2===0){
          const orient=seed%3===1?1:-1;
          lightbox(s+orient*(light?2.85:3.35),PT+1.78,light?3.04:3.72,light?.76:.93,sign);
          const art=ad&&(j===0?!boarding:j%4!==0)?ad:mural;
          const w=light?4.65:5.78;
          lightbox(s-orient*(light?1.37:1.64),PT+1.72,w,art===ad?w/2.4:w*224/768,art);
          // 長凳靠站名牌，畫面中央保留視線。
          const seat=s+orient*3.26;
          for(const dz of [-1.08,1.08]){
            box(seat+dz,X(span-1.55),PT+.25,.56,.5,.09,frame);
            box(seat+dz,X(span-1.81),PT+.56,.072,.38,.083,steel);
          }
          for(let k=0;k<5;k++) box(seat,X(span-1.36-.104*k),PT+.47,.092,.065,2.72,wood);
          for(let k=0;k<3;k++) box(seat,X(span-1.3+k*.018),PT+.58+.117*k,.07,.1,2.72,wood);
          shadow(seat,X(span-1.55),1.86,3.85);
        }else{
          // 側面燈箱以外，進站時另有朝向駕駛的站名牌和旅行海報。
          const under=s>start+2&&s<end-2;
          const panelX=X(postX-.12);
          const angled=ad&&j===-3&&boarding;
          if(under&&!angled&&!(j===3&&boarding)){
            const h=PT+Math.min(H-.75,2.63);
            // 對向月台只掛站名，避免誤標本班車的終點。
            const direction=boarding;
            box(s,panelX,h,3.75,1,.16,ink);
            face(s-.085,panelX,h,3.6,direction?.77:.9,0,direction?info:sign);
            face(s+.085,panelX,h,3.6,.9,Math.PI,sign);
            for(const dx of [-1.1,1.1]) box(s,panelX+dx,(roof+h+.45)*.5,.065,roof-h-.45,.065,steel);
          }
          if(angled){
            facingPoster(s+1.1,X(span-2.11),light?3.24:4.22,.53);
          }else if(!under&&j!==3) lightbox(s,PT+1.8,4.64,1.16,sign);
        }
        if(!underground&&!ring&&(theme==='market'||theme==='heritage')&&j!==2){
          for(let k=-2;k<=2;k++){
            const t=s+k*1.95;
            if(t<start||t>end) continue;
            box(t,X(6.64),roof-.46,.024,.74,.024,frame);
            boxTo(lanterns,t,X(6.64),roof-.81,.21,.265,.21,k%2?0xffca92:0xff8b63);
            for(const y of [.559,1.061])box(t,X(6.64),roof-y,.179,.059,.179,ink);
            led(t,X(6.64),roof-1.146,.044,.125,.044,0xeaa354);
          }
        }else if(!underground&&!ring&&j!==2 && (theme==='park'||theme==='river'||form==='garden')){
          const plant=s+(j%2===0&&seed%3===1?4.96:-4.96), px=X(span-1.49);
          box(plant,px,PT+.28,.84,.56,1.16,tile);
          box(plant,px,PT+.55,.93,.12,1.26,frame);
          for(let k=0;k<4;k++){
            const n=seed+j*31+k;
            boxTo(leaves,plant+(k-1.5)*.263,px+.36*(rnd(n+5)-.5),PT+.59,.46,.48+rnd(n+22)*.43,.51,
              [0x549366,0x91b667,0x327456][k%3],0,rnd(n+15)*6.28);
          }
          shadow(plant,px,1.72,2.12);
        }
      }
    }
  }
  function finish(){
    gates.finish();
    crowd.finish();
    inst(solid,shaded,metal);
    inst(panelGeo,cladding,risers);
    inst(new T.BoxGeometry(1,1,1),bright,lit);
    const column=new T.CylinderGeometry(1,1,1,16);
    const tones=[];
    for(let i=0;i<column.attributes.position.count;i++){
      const nx=column.attributes.normal.getX(i),nz=column.attributes.normal.getZ(i);
      const v=.46+.19*nz+.071*nx+.24*column.attributes.position.getY(i)+.26*Math.pow(Math.abs(nx*.72+nz*.69),8);
      tones.push(v,v,v);
    }
    column.setAttribute('color',new T.Float32BufferAttribute(tones,3));
    inst(column,shaded,round);
    if(lanterns.length){
      const paper=material(tex(128,128,(c,w,h)=>{
        const glow=c.createLinearGradient(0,0,0,h);
        for(const [t,v] of [[0,'#761e12'],[.27,'#ff9f71'],[.52,'#fff7d6'],[.8,'#f69c7b'],[1,'#861f14']])glow.addColorStop(t,v);
        c.fillStyle=glow;c.fillRect(0,0,w,h);
        c.fillStyle='#872e2a6b';for(let y=4;y<h;y+=8)c.fillRect(0,y,w,2);
        for(let x=0;x<w;x+=16)c.fillRect(x,0,2,h);
      }));
      inst(new T.SphereGeometry(1,12,8),paper,lanterns);
    }
    if(leaves.length){
      // Fold each frond around its central vein. All planters share this fan.
      const points=[],tones=[];
      for(let i=0;i<15;i++){
        const a=i*2.4,r=.26+.67*rnd(i+90),h=1.14-r*.57;
        const leaf=(d,y,w,v)=>{
          points.push(d*Math.cos(a)-w*Math.sin(a),y,d*Math.sin(a)+w*Math.cos(a));
          tones.push(v,v,v);
        };
        for(const side of [-1,1]){
          const v=side<0?.91:.58;
          leaf(0,0,0,.18);leaf(.48*r,h*.87,side*.13,v);leaf(.48*r,h,0,1.06);
          leaf(.48*r,h,0,1.06);leaf(.48*r,h*.87,side*.13,v);leaf(r,h*.86,0,.83);
        }
      }
      const fan=new T.BufferGeometry();
      fan.setAttribute('position',new T.Float32BufferAttribute(points,3));
      fan.setAttribute('color',new T.Float32BufferAttribute(tones,3));
      inst(fan,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}),leaves);
    }
    const flat=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
    inst(flat,new T.MeshBasicMaterial({map:spill,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}),pools);
    inst(flat,new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false,toneMapped:false}),shadows);
  }
  return {platform,finish};
}

// Small groups gather to either side of a door, leaving its centreline
// clear. Each outfit is one indexed mesh, reused across the whole route.
function metroCommuters({T,inst},shaded,shadow,bays){
  const coats=[0x286877,0xb4714e,0xe6dfce,0x46516f,0x814555,0x74866d,0xd3a345,0x516882];
  const groups=coats.map(()=>[]);
  function model(index){
    const pos=[],rgb=[],faces=[];
    // Horizontal elliptical sections [height, half width, half depth,
    // forward offset, lateral shift]. Bake soft overhead light into rings.
    function sweep(colour,x,rings,n=7){
      const base=new T.Color(colour);
      const first=pos.length/3;
      for(const [j,[y,w,d,z=0,shift=0]] of rings.entries()){
        for(let k=0;k<n;k++){
          const theta=(k+.25)*Math.PI*2/n,cs=Math.cos(theta),sn=Math.sin(theta);
          const lit=(.78+.14*sn+.19*cs)*(j===0?.64:j===rings.length-1?1.24:1);
          pos.push(x+shift+w*cs,y,z+d*sn);
          rgb.push(base.r*lit,base.g*lit,base.b*lit);
          if(j){
            const a=first+(j-1)*n+k,b=first+(j-1)*n+(k+1)%n;
            faces.push(a,a+n,b,b,a+n,b+n);
          }
        }
      }
      const end=first+(rings.length-1)*n;
      for(let k=2;k<n;k++)faces.push(first,first+k-1,first+k,end,end+k,end+k-1);
    }
    const long=index%3===1,phone=index%3!==0,backpack=index%2===0;
    const shirt=coats[index],trousers=[0x353842,0x39455c,0x75685b][index%3];
    const skin=[0xe4b292,0xc88c6f,0xf1c6a4][index%3],hair=index%3?0x322929:0x1e2128;
    for(const d of [-1,1]){
      const x=d*.096,z=.047*d;
      sweep(0x313a44,x,[[.008,.064,.127,z+.036],[.04,.069,.14,z+.036],[.112,.058,.086,z]],7);
      sweep(trousers,x,[[.09,.062,.075,z],[.46,.072,.099,.022],[.79,.092,.123],[.92,.09,.113]],7);
      sweep(shirt,d*.194,[[1.06,.057,.068,.014,d*.022],[1.29,.067,.077],[1.383,.052,.074,0,-d*.033]]);
      if(phone){
        sweep(shirt,d*.214,[[1.038,.053,.073,.025],[1.092,.064,.074,.086],[1.207,.054,.079,.245,-d*.129]],6);
        sweep(skin,d*.074,[[1.16,.047,.049,.242],[1.222,.043,.062,.264],[1.265,.025,.045,.278]],6);
      }else{
        sweep(shirt,d*.213,[[.845,.046,.062,.064],[1.094,.058,.068,.017]],6);
        sweep(skin,d*.217,[[.72,.028,.04,.086],[.786,.044,.05,.075],[.88,.034,.038,.061]],6);
      }
    }
    sweep(shirt,0,[[long?.63:.84,long?.231:.192,.149],[1.07,.164,.124],[1.31,.194,.14],[1.37,.204,.115],[1.424,.075,.084]],9);
    if(backpack){
      sweep(0x233947,0,[[.92,.134,.059,-.171],[.98,.179,.108,-.175],[1.27,.164,.101,-.176],[1.369,.109,.084,-.153]],8);
      sweep(0x425362,0,[[.985,.134,.036,-.254],[1.117,.127,.038,-.254]],7);
      for(const d of [-1,1])sweep(0x273944,d*.12,[[1.06,.014,.02,.081],[1.31,.027,.024,.113],[1.423,.022,.056,.02]],6);
    }
    if(phone)sweep(0x1f262d,0,[[1.17,.058,.026,.296],[1.329,.058,.021,.326]],5);
    if(index===1||index===7){
      // Upright carry-on with a telescoping handle.
      for(const d of [-1,1])sweep(0xa3adb4,.374+d*.064,[[.52,.012,.012],[.85,.012,.012]],5);
      sweep(0x313745,.374,[[.83,.091,.019],[.861,.091,.019]],6);
      sweep(index===1?0x49748b:0xb27840,.374,[[.031,.12,.184],[.077,.135,.2],[.514,.135,.2],[.55,.121,.174]],8);
    }
    sweep(skin,0,[[1.372,.064,.068],[1.525,.062,.068,.01]],7);
    const tilt=phone?.045:0;
    sweep(skin,0,[[1.447,.05,.059,.057+tilt],[1.507,.1,.103,.02+tilt],[1.617,.107,.117,tilt],[1.681,.078,.091,tilt]],10);
    sweep(hair,0,[[1.516,.101,.092,tilt-.04],[1.604,.121,.134,tilt-.014],[1.661,.113,.121,tilt],[1.709,.074,.082,tilt],[1.72,.025,.043,tilt]],10);
    if(long)sweep(hair,0,[[1.322,.097,.063,-.095],[1.51,.12,.095,-.053],[1.623,.113,.076,-.044]],8);
    for(const d of [-1,1])sweep(hair,d*.04,[[1.553,.011,.011,.119+tilt],[1.572,.011,.011,.119+tilt]],5);
    sweep(index%2?0xb4cfd5:0xe6e7e2,0,[[1.448,.052,.05,.071+tilt],[1.52,.095,.064,.083+tilt],[1.542,.089,.044,.084+tilt]],8);
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    geometry.setIndex(faces);
    return geometry;
  }
  function wait(st,side,X,seed){
    if(ROUTE.planned)return;
    const busy=st.transfer||st.spot?.art==='flight';
    for(const [i,{d}] of bays.entries()){
      const k=seed+23*i+side*37;
      if(i!==0&&i!==1&&rnd(k)>(busy?.67:.36))continue;
      const sign=rnd(k+1)>.5?1:-1;
      const s=st.pos-d+sign*1.34;
      if(side===(platformRight(st)?1:-1)&&(Math.abs(st.pos-s-18.56)<2.22||Math.abs(st.pos-s-23)<1.2))continue;
      const count=busy&&rnd(k+2)<.49?2:1;
      for(let j=0;j<count;j++){
        const key=k+j*11,lat=X(2.91+.74*j+.18*rnd(key+4));
        const size=.9+rnd(key+7)*.16;
        const version=Math.floor(rnd(key+9)*groups.length);
        const at=s+sign*(j*.22+rnd(key+3)*.13);
        groups[version].push({s:at,lat,h:PT+.013,sx:size,sy:size,sz:size,
          ry:-side*Math.PI/2+(rnd(key+6)-.5)*1.04});
        shadow(at,lat,1.22,1.08);
      }
    }
  }
  return {wait,finish(){
    groups.forEach((list,i)=>{if(list.length)inst(model(i),shaded,list);});
  }};
}
