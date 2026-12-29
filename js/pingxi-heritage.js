/* 平溪及菁桐。長度依遊戲的停車位置與月台縮放，建築朝向以列車駛往菁桐為準。
   站房參考臺鐵《鐵道・小鎮巡禮》 https://tip.railway.gov.tw/tra-tip-web/tip/file/80573869-d2d9-442a-a204-ee9afb76dbae
   菁桐站構造 https://catalog.digitalarchives.tw/item/00/32/6c/ee.html */
export function heritageStations({T,M,tex,box,batch,ribbon,facades,lanterns,glows,bush}){
  const p=STATIONS.at(-2).pos,j=STATIONS.at(-1).pos;
  const wood=0x5e3928,beam=0x412c22,teak=0x946142,stone=0x898578,slate=0x344045;
  const plane=new T.PlaneGeometry(),cube=new T.BoxGeometry();
  const glow=(s,lat,h,sx,sy,sz)=>glows.push({s,lat,h,sx,sy,sz,c:0xffe7b9});
  const lamp=(s,lat,h)=>lanterns.push({s,lat,h,sx:.165,sy:.23,sz:.165,c:0xdd4531});
  function lettering(c,text,x,y,px,max){
    c.font='bold '+px+'px "Noto Serif TC","Songti TC","PMingLiU",serif';
    c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y,max);
  }
  // A single illuminated front per station. The night map lights only the glass.
  function front(isWood,night){
    return tex(1536,320,(c,w,h)=>{
      const rect=(color,x,y,dx,dy)=>{c.fillStyle=color;c.fillRect(x,y,dx,dy);};
      rect(night?'black':isWood?'#ede7d6':'#f3ead2',0,0,w,h);
      if(!night){
        for(let k=0;k<h;k+=15){
          if(isWood)rect('#74635077',0,k,w,2);
          if(k>222)rect(isWood?'#a29d87':'#714c35',0,k,w,14);
        }
        for(let i=0;i<880;i++)rect('#65473410',rnd(i)*w,rnd(i+7)*h,2,6+rnd(i+5)*44);
      }
      for(let n=0;n<8;n++){
        const x=n*192+12,door=n===3||n===4,high=door?234:133;
        if(!night){
          rect('#59392b',x-6,83,180,high+10);
          rect('#c9af80',x-10,high+91,188,7);
          rect('#493831',x-10,high+98,188,5);
        }
        for(let i=0;i<5;i++)for(let k=0;k<(door?7:4);k++){
          const u=x+i*34,v=90+k*33;
          rect(night?(door?'#2a2015':n%3?'#e7b665':'#52341e'):door?'#2f2923':'#496165',u,v,30,29);
          if(!night)rect(door?'#574130':'#aec3b94d',u,v,30,7);
        }
      }
      if(!night){
        const g=c.createLinearGradient(0,0,0,145);g.addColorStop(0,'#2c211dd9');g.addColorStop(1,'#271f0d00');
        rect(g,0,0,w,146);
        rect('#845b32',534,9,468,77);rect('#211e19',540,14,456,67);
        c.fillStyle='#faf0ce';lettering(c,isWood?'菁 桐 車 站':'平 溪 車 站',768,40,45,426);
        lettering(c,isWood?'JINGTONG  STATION':'PINGXI  STATION',768,71,14,425);
      }
    });
  }
  function station(s,isWood){
    const depth=isWood?7.2:8.3,length=isWood?17:20,x=-8.86-depth/2;
    const roof=isWood?slate:0x934d38,wall=isWood?0xd9d3be:0xede4c9;
    const base=PT+3.55,half=depth/2,rise=isWood?1.53:2.12;
    box(s,x,.33,depth+.23,2.7,length+.13,stone);
    box(s,x,PT+1.77,depth,3.55,length,wall);
    const material=new T.MeshLambertMaterial({map:front(isWood,false),emissiveMap:front(isWood,true)});
    facades.push(material);
    batch(plane,material,[{s,lat:-8.826,h:PT+1.775,sx:length,sy:3.55,ry:Math.PI/2}],390);
    // Black ceramic gable, ridge caps and the separately framed platform eave.
    ribbon(s-length/2,s+length/2,1,[[x-half,base-.07],[x,base+rise],[x+half,base-.07]],
      new T.MeshLambertMaterial({color:wall}),{closed:true,caps:true,cast:true});
    const pitch=Math.atan2(rise,half),run=half+.74;
    for(const side of [-1,1]){
      const cx=x+side*run/2,cy=base+rise+.08-run/2*Math.tan(pitch);
      box(s,cx,cy,run/Math.cos(pitch),.17,length+1.18,roof,-side*pitch);
      for(let k=0;k<10;k++){
        const q=(k+.5)*run/10;
        box(s,x+side*q,base+rise+.17-q*Math.tan(pitch),.106,.052,length+1.22,isWood?0x465153:0xa9654f,-side*pitch);
      }
      for(const d of [-1,1])box(s+d*(length/2+.49),cx,cy-.112,run/Math.cos(pitch),.17,.13,wood,-side*pitch);
    }
    box(s,x,base+rise+.23,.3,.25,length+1.45,roof);
    // Short end walls are the first view from an approaching cab.
    for(const side of [-1,1]){
      const end=s+side*(length/2+.023);
      if(isWood)for(let k=0;k<23;k++)box(end,x,PT+.082+k*.152,depth,.024,.055,0xb4ac96);
      for(const d of [-1,1]){
        const a=x+d*half*.46;
        box(end,x+d*(half-.096),PT+1.775,.173,3.55,.179,wood);
        box(end,a,PT+1.69,1.84,1.61,.138,wood);
        for(let n=-2;n<=2;n++)box(end+side*.069,a+n*.336,PT+1.69,.29,1.39,.046,0x3f5657);
        box(end+side*.106,a,PT+1.76,1.79,.069,.066,wood);
        box(end+side*.122,a,PT+.846,2.02,.112,.33,teak);
        box(end+side*.204,a,PT+2.68,2.15,.105,.64,roof,0,-side*.24);
      }
      box(end,x,base-.03,depth,.16,.21,wood);
      box(end,x,base+rise*.47,.142,rise,.154,wood);
      for(let k=-2;k<=2;k++)box(end+side*.054,x,base+.61+k*.082,1.18,.05,.131,beam);
    }
    box(s,-7.28,PT+3.15,3.9,.148,length+.48,roof,-.117);
    box(s,-5.37,PT+2.85,.167,.21,length+.54,beam);
    for(let k=-2;k<=2;k++){
      if(!k)continue; // Keep the two doors and station plaque clear.
      const a=s+k*(length-.57)/4;
      box(a,-5.69,PT+1.41,.152,2.82,.152,wood);
      box(a,-5.69,PT+.15,.27,.3,.27,stone);
      box(a,-7.17,PT+2.895,3.7,.15,.15,wood,-.117);
      box(a,-6.035,PT+2.59,.96,.117,.123,wood,-.77);
      lamp(a+.32,-5.515,PT+2.525);
    }
    for(const side of [-1,1]){
      glow(s+side*4,-7.85,PT+3.104,.14,.1,1.7);
      for(const d of [13,22]){
        const a=s+side*d;
        for(let n=0;n<5;n++)box(a,-6.21+n*.113,PT+.433,.101,.078,2.62,n%2?wood:teak);
        for(const off of [-.94,.94])box(a+off,-5.98,PT+.204,.46,.41,.156,beam);
      }
    }
  }

  // Small timber-fronted businesses are set back from the platform, leaving a lane.
  const shops=['古早味茶舖','礦工便當','手作天燈','山城豆花','許願竹筒','鐵道小舖'];
  const shopTexture=tex(1536,256,(c,w,h)=>{
    for(let i=0;i<6;i++){
      const left=i*256;
      c.fillStyle='#302725';c.fillRect(left,0,256,h);
      for(let k=0;k<20;k++){
        c.fillStyle=k%2?'#795039':'#68472e';c.fillRect(left+k*13,0,11,h);
      }
      c.fillStyle='#24231e';c.fillRect(left+36,84,181,172);
      c.fillStyle=['#314c46','#823c2b','#635435'][i%3];c.fillRect(left+19,25,218,47);
      c.fillStyle='#ffedca';lettering(c,shops[i],left+128,48,29,199);
      for(let n=0;n<6;n++){
        c.fillStyle=n%2?'#cbb382':'#dbc29b';c.fillRect(left+36+n*30,84,28,46);
      }
      for(let n=0;n<12;n++){
        const y=161+rnd(n)*17;
        c.fillStyle=n%2?'#af8056':'#9c4329';c.fillRect(left+41+n*9,y,7,208-y);
      }
      c.fillStyle='#845139';c.fillRect(left+27,203,131,54);
    }
  });
  const shopMat=new T.MeshLambertMaterial({map:shopTexture,emissiveMap:shopTexture,emissive:0x161412});
  const stalls=[];
  function village(stop){
    const s=stop-28;
    station(s,stop===j);
    for(const a of [stop-80,stop-68,stop-55,stop-6,stop+8,stop+19]){
      box(a,-8.37,PT+1.52,.118,3.04,.118,beam);
      box(a,-8.37,PT+3.08,.42,.1,.42,slate);
      glow(a,-8.37,PT+2.904,.3,.285,.3);
    }
    for(const [a,z] of [[stop-84,s-11],[s+11,stop+24]]){
      const n=Math.ceil((z-a)/2.2),d=(z-a)/n;
      for(let k=0;k<=n;k++)box(a+k*d,-8.86,PT+.56,.11,1.12,.115,wood);
      for(const y of [.34,1.04])for(let k=0;k<n;k++)box(a+(k+.5)*d,-8.86,PT+y,.12,.094,d+.09,teak);
    }
    for(const [q,x] of [[stop-62,-14],[stop+.4,-15.3]]){
      const height=5.04;
      stalls.push({s:q,lat:x+.038,h:height/2,sx:30,sy:height,ry:Math.PI/2});
      for(let n=0;n<6;n++){
        const a=q-12.5+n*5,roof=n%3===0?0x804035:slate;
        box(a,x-3.23,1.89,6.46,6.22,5.027,n%2?0x965f44:0xc8bc9e);
        box(a,x-3.2,5.13,7.2,.28,5.09,roof);
        box(a,x+.68,3.45,1.63,.13,4.91,roof,-.185);
        box(a,x+1.42,3.24,.137,.151,4.96,beam);
        for(const side of [-1,1]){
          box(a+side*2.21,x+1.29,1.605,.146,3.21,.142,wood);
          lamp(a+side*1.72,x+1.28,2.91);
        }
      }
    }
  }
  village(p);village(j);
  batch(plane,shopMat,stalls,300);
  // The disused mountain-side platform faces the operating one across one track.
  // https://tcmb.culture.tw/zh-tw/detail?id=320143&indexCode=Culture_Place
  ribbon(p-82,p+20,2,[[1.81,-.6],[1.81,PT-.21],[5.35,PT-.21],[5.35,-.6]],M.concrete,{closed:true,caps:true});
  ribbon(p-82,p+20,2,[[1.82,PT-.199],[2.05,PT-.199]],M.white,{});
  for(let s=p-81;s<p+19;s+=4){
    box(s,5.08,PT+.355,.118,1.13,.117,0x366051);
    for(const y of [.24,.85])box(s+2,5.08,PT+y,.09,.065,4.14,0x416f5d);
    bush(s,6.53,-.35,1.92,1.55+rnd(s),s);
  }

  // 菁桐許願竹筒，掛繩與橫梁分開，竹節隨長度而變。
  const bamboo=[];
  for(let n=0;n<=5;n++)box(j-50+n*2,-7.68,PT+1.04,.145,2.08,.18,wood);
  for(let row=0;row<3;row++){
    const y=PT+1.94-row*.51;
    box(j-45,-7.68,y,.118,.096,10.34,teak);
    for(let n=0;n<40;n++){
      const s=j-49.85+n*.249,k=row*40+n,sy=.256+.122*rnd(k);
      box(s,-7.61,y-.076,.021,.167,.021,0x9b362b);
      bamboo.push({s,lat:-7.6,h:y-.132-sy/2,sx:.071,sy,sz:.071,ax:.27*(rnd(k+7)-.5),
        c:[0xb9a55e,0xd6ba76,0x98743d,0x99a05c][Math.floor(4*rnd(k+9))]});
    }
  }
  batch(new T.CylinderGeometry(1,1,1,7),new T.MeshLambertMaterial(),bamboo,172);

  // 石底煤礦：鐵路旁約百米的石砌卸煤櫃，上方三層紅磚選洗煤場。
  // https://tcmb.culture.tw/zh-tw/detail?id=218834&indexCode=Culture_Place
  // https://tcmb.culture.tw/zh-tw/detail?id=218828&indexCode=Culture_Place
  const masonry=tex(512,512,(c,w,h)=>{
    c.fillStyle='#514f44';c.fillRect(0,0,w,h);
    for(let y=0;y<20;y++)for(let x=-1;x<9;x++){
      const k=x+99*y;
      c.fillStyle=['#7c796a','#8a8576','#908c7d','#716c60'][Math.floor(rnd(k)*4)];
      c.fillRect(x*64+y%2*32,y*25.6,62,24);
    }
    for(let k=0;k<950;k++){
      c.fillStyle=k%2?'#413b3133':'#dbd1b722';
      c.fillRect(rnd(k)*w,rnd(k+55)*h,2+rnd(k+83)*12,2+rnd(k+71)*7);
    }
  });
  const supports=[];
  for(let k=0;k<20;k++){
    const s=j-92.5+5*k;
    supports.push({s,lat:12.72,h:3.38,sx:4.96,sy:9.12,sz:5.08});
    supports.push({s:s-2.5,lat:8.42,h:3.34,sx:1.44,sy:8.74,sz:1.04});
    supports.push({s,lat:8.48,h:7.25,sx:1.58,sy:1.58,sz:5.12});
    box(s,9.67,5.76,3.09,.37,3.18,0x59473a,.53);
    for(const side of [-1,1])box(s+side*1.61,8.45,6.11,1.34,.78,2.05,stone,0,side*.67);
    box(s,11.55,8.12,8.1,.29,5.17,0x645e52);
    if(k%3!==0)bush(s,8.62,7.89,1.65,1.2+rnd(k),k+330);
    if(k%2)bush(s,6.44,-.36,1.65,1.08+rnd(k),k+101);
    if(rnd(k+61)>.38){
      const d=1.07+rnd(k+56)*1.96;
      bush(s,7.37,7.87,1.5,1.04,k+29);
      for(let n=0;n<4;n++)bush(s+.23*Math.sin(n),7.45,7.96-d*n/4,1.24-n*.216,.86,k+n*40);
    }
  }
  supports.push({s:j+5,lat:8.42,h:3.34,sx:1.44,sy:8.74,sz:1.04});
  batch(cube,new T.MeshLambertMaterial({map:masonry}),supports,570,true);
  const mill=j-48;
  const brick=tex(1024,512,(c,w,h)=>{
    c.fillStyle='#854737';c.fillRect(0,0,w,h);
    for(let y=0;y<64;y++)for(let x=-1;x<64;x++){
      c.fillStyle=['#a15d46','#a9604a','#a6553b','#9b523c','#aa6449'][Math.floor(5*rnd(y*73+x))];
      c.fillRect(x*16+(y%2)*8,y*8,15,7);
    }
    const shade=c.createLinearGradient(0,0,0,h);
    for(const [v,color] of [[0,'#381e18aa'],[.13,'#381e1800'],[.8,'#433c2000'],[1,'#31331ec9']])shade.addColorStop(v,color);
    c.fillStyle=shade;c.fillRect(0,0,w,h);
    for(let n=0;n<130;n++){
      c.fillStyle='#3c291e1a';c.fillRect(w*rnd(n),0,3+rnd(n+13)*16,16+98*rnd(n+40));
    }
  });
  batch(cube,new T.MeshLambertMaterial({map:brick}),[{s:mill,lat:19,h:12.4,sx:11.96,sy:11.06,sz:24}],580,true);
  box(mill,19,18.05,12.77,.37,24.97,slate);
  for(let f=0;f<3;f++){
    const y=8.16+3.26*f;
    for(const side of [-1,1]){
      const end=mill+12.073*side;
      box(end,19,y,12.28,.213,.38,stone);
      for(let n=-1;n<=1;n++){
        const x=19+3.35*n;
        box(end,x,y+1.69,2.32,2.05,.14,beam);
        for(let k=-1;k<=1;k++)box(end+side*.102,x+k*.71,y+1.69,.645,1.88,.106,0x40535a);
        box(end+side*.156,x,y+2.04,2.34,.083,.148,beam);
        box(end+side*.174,x,y+.61,2.51,.145,.39,stone);
      }
    }
    box(mill,13,y,1.18,.236,24.35,stone);
    for(let n=-3;n<=3;n++){
      const s=mill+3.39*n;
      box(s,12.98,y+1.69,.14,2.05,2.32,beam);
      for(let k=-1;k<=1;k++)box(s+k*.71,12.88,y+1.69,.106,1.88,.645,0x40535a);
      box(s,12.8,y+2.04,.148,.083,2.34,beam);
      box(s,12.86,y+.61,.55,.145,2.51,stone);
      if(f===2&&n%2)glow(s,12.73,y+2.37,.134,.093,1.73);
    }
  }
}
