'use strict';

// Short views from the southbound train. Fulong Street and the two cycle
// entrances are reconstructed landmarks, not surveyed building footprints.
// https://yingtingshih.com/new-taipei-gongliao-fulong-station/
// https://www.tonyhuang39.com/tony0730/tony0730.html
// https://tcmb.culture.tw/zh-tw/detail?id=512779&indexCode=Culture_Place
function yilanVillages(api){
  if(ROUTE.journey?.id!=='yilanCoast')return;
  const bore=ROUTE.tunnels?.find(([start,end])=>start>1500&&end-start>2000);
  if(!bore)return;
  const {scene,T,tex,lamp,ribbon,tree,shrub}=api;
  const {lot,flush}=touristLots(api), sectors=new Map(),pools=[];
  const ink=0x273332, iron=0x4c5552, zinc=0x96a09b, bone=0xe4dbc5, wood=0x754b31;
  const brick=0x9e5037, clay=0xa1422c, gold=0xe7a63d, sky=0x287e88;
  const colors=[0xe1d0ae,0xc3bba8,0xd6b9a1,0xacb4a0,0xbfab8f,0xccccbd];

  // One hand-painted atlas shared by the village, station street and portals.
  // The old tunnel inscriptions read from right to left.
  const areas={};
  const atlas=tex(1024,1024,c=>{
    const rect=(x,y,w,h,t)=>{c.fillStyle=t;c.fillRect(x,y,w,h);};
    const label=(x,y,s,w,px,t,font='sans-serif')=>{
      c.fillStyle=t;c.font='900 '+px+'px '+font;c.textBaseline='middle';c.textAlign='center';c.fillText(s,x,y,w);
    };
    function patch(key,x,y,w,h,paint){
      areas[key]=[x,y,w,h];c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();paint();
      for(let i=0;i<w*h/82;i++)rect(rnd(i+1)*w,rnd(i+927)*h,1+3*rnd(i*2),1.5,i%2?'#140f091c':'#f8f1ce15');
      c.restore();
    }
    const bricks=(warm)=>{
      rect(0,0,512,256,warm?'#bc9480':'#655f51');
      const hues=warm?['#884434','#9d553d','#804634','#b36a4c']:['#5a5145','#4e483d','#38392f','#504437'];
      for(let y=0;y<23;y++)for(let x=-1;x<21;x++){
        const tone=hues[Math.floor(4*rnd(y*331+x+887))];
        rect(x*26+(y%2)*13,y*12,25.4,11.3,tone);
      }
    };
    for(const home of [false,true])patch(home?'house':'town',home?512:0,0,512,256,()=>{
      if(home)bricks(true);
      else{
        rect(0,0,512,256,'#c1b7a0');
        for(let i=0;i<32;i++)rect(i*16,0,1,256,'#615e523e');
        for(let j=0;j<20;j++)rect(0,j*16,512,1,'#72685342');
        for(let i=0;i<86;i++)rect(rnd(i+4)*512,0,1+rnd(i+6)*11,15+123*rnd(i+9),'#3529160d');
      }
      for(const x of home?[57,325]:[43,305]){
        const w=home?122:164;
        rect(x-8,56,w+16,134,home?'#c5986d':'#d6d0bf');
        rect(x-2,61,w+4,125,'#243134');
        const g=c.createLinearGradient(0,60,0,175);
        ['#192327','#507779','#304244','#181e22'].forEach((t,j)=>g.addColorStop(j/3,t));
        rect(x+5,67,w-10,111,g);
        for(let j=0;j<4;j++){
          const y=149-31*rnd(j+x);
          rect(x+6+j*(w-12)/4,y,(w-12)/4,178-y,'#1219185a');
        }
        for(let j=1;j<(home?8:12);j++)rect(x+j*w/(home?8:12)-1,63,2,122,home?'#37554f':'#969d9a');
        rect(x,99,w,4,'#273c3d');rect(x,100,w,1,'#bdbdab');
        rect(x-11,187,w+22,7,'#a7a08d');rect(x-7,194,w+14,12,'#201d1545');
      }
      const shade=c.createLinearGradient(0,0,0,98);
      shade.addColorStop(0,'#15110d99');shade.addColorStop(1,'#15110d00');rect(0,0,512,98,shade);
    });
    for(const cycle of [false,true])patch(cycle?'hire':'bento',0,cycle?384:256,512,128,()=>{
      const ground=cycle?'#f6f3db':'#f8dd50',fg=cycle?'#17595d':'#bf3524';
      rect(0,0,512,128,fg);rect(4,4,504,120,ground);
      label(256,25,cycle?'福 隆 ・ F U L O N G':'福 隆 車 站 ・ 鐵 路 便 當',451,21,'#253e55');
      label(256,80,cycle?'單 車 出 租':'福 隆 便 當',455,76,fg);
      for(const x of [19,493])for(const y of [16,112])rect(x,y,4,4,'#a39067');
    });
    patch('tiles',512,256,512,256,()=>{
      rect(0,0,512,256,'#73321e');
      for(let i=0;i<48;i++){
        const x=i*11;
        rect(x,0,8,256,i%3?'#b55536':'#c36543');
        rect(x,0,2,256,'#ec9360');rect(x+6,0,3,256,'#943c22');
        for(let j=1;j<=12;j++){
          const y=j*21+rnd(i+j);
          rect(x,y-2,9,2,'#e28a57');rect(x,y,9,3,'#5a2c25ab');
        }
      }
    });
    patch('masonry',0,512,512,256,()=>{
      bricks(false);
      for(let i=0;i<132;i++)rect(rnd(i*5)*512,0,1+rnd(i+20)*17,12+181*rnd(i*4),'#16280e28');
    });
    patch('zinc',512,512,512,256,()=>{
      rect(0,0,512,256,'#8e9796');
      for(let i=0;i<35;i++){
        rect(i*15,0,2,256,'#d9dcd6');rect(i*15+2,0,3,256,'#586465');
        for(let j=0;j<4;j++)rect(i*15+2,19+j*74,3,3,'#4d4438');
        rect(i*15+3,0,rnd(i+14)*8,59*rnd(i*5),'#65432751');
      }
    });
    patch('counter',0,768,512,194,()=>{
      rect(0,0,512,256,'#44372b');
      for(const x of [31,273]){
        rect(x,17,187,89,'#292927');
        for(let j=0;j<7;j++)rect(x+7+25*j,33,18,57,j%4?'#a48351':'#933522');
        rect(x,106,184,12,'#856443');rect(x,0,185,9,'#ffebab');
      }
      for(let j=0;j<3;j++)rect(50+j*92,133,85,48,'#bcc0ae');
      rect(342,69,124,116,'#b9c5be');rect(353,78,101,100,'#425156');
      for(let j=0;j<3;j++)for(let k=0;k<8;k++)rect(356+k*12,86+j*31,8,23,k%2?'#e69757':'#91b7ad');
      rect(0,177,512,79,'#817e6c');rect(0,170,512,10,'#d6cfb3');
      for(let j=0;j<15;j++)rect(j*36,181,2,75,'#43463f');
    });
    patch('rail',0,962,512,62,()=>{
      rect(0,0,512,62,'#a69679');rect(5,4,502,54,'#eae5cd');
      label(256,33,'福 隆　鐵 路 便 當',442,54,'#be392b');
    });
    for(const south of [false,true])patch(south?'south':'north',512,south?896:768,512,128,()=>{
      rect(0,0,512,128,'#332f26');rect(6,6,500,116,'#8c8873');rect(10,10,492,108,'#736e5b');
      label(256,70,south?'處 飛 雲 白':'險 天 制',460,102,'#b3ad96','serif');
      label(254,67,south?'處 飛 雲 白':'險 天 制',460,102,'#1d211c','serif');
    });
  });
  // Batch each sector by material. Lamps and signs have their own exposure.
  const lights=tex(256,256,c=>{
    c.fillStyle='#000';c.fillRect(0,0,256,256);
    for(const [x,w] of [[12,39],[82,27],[143,29]]){
      const g=c.createLinearGradient(x,16,x,46);g.addColorStop(0,'#deac67');g.addColorStop(1,'#c67641');
      c.fillStyle=g;c.fillRect(x,17,w,27);
      c.fillStyle='#211c14';c.fillRect(x,24,w,2);
      for(let k=1;k<6;k++)c.fillRect(x+w*k/6,17,1,27);
    }
    c.fillStyle='#624d30';c.fillRect(128,192,128,64);
  });
  const skin=new T.MeshLambertMaterial({map:atlas,side:T.DoubleSide,emissiveMap:lights});
  const lit=new T.MeshLambertMaterial({map:atlas,emissiveMap:atlas,emissive:0x898278,side:T.DoubleSide});
  function panel(s,b,k,corners,glow=false){
    const id=Math.floor(s/660)+':'+Number(glow);
    if(!sectors.has(id))sectors.set(id,{pos:[],uv:[],faces:[],mat:glow?lit:skin});
    const {pos,uv,faces}=sectors.get(id),i=pos.length/3;
    const [x,y,w,h]=areas[k],l=(x+2)/1024,r=(x+w-2)/1024,t=1-(y+2)/1024,u=1-(y+h-2)/1024;
    for(const p of corners)pos.push(...b.point(...p).toArray());
    if(k==='masonry'){
      // Hold brick size and mortar courses across every arch segment.
      for(const [,x,h] of corners)uv.push(l+(r-l)*(.5+x/12.7),u+(t-u)*h/8.1);
    }else uv.push(l,u,r,u,r,t,l,t);
    faces.push(i,i+1,i+2,i+2,i+3,i);
  }
  // The near facade follows the track, the return wall faces Fulong.
  function wall(s,b,k,a,x,y,w,h,end=false,glow=false){
    const v=width=>end?[a,x-width]:[a+width,x];
    panel(s,b,k,[[...v(-w/2),y],[...v(w/2),y],[...v(w/2),y+h],[...v(-w/2),y+h]],glow);
  }
  function gable(s,b,w,d,h,metal){
    const slope=metal?.19:.38,rise=slope*d/2;
    const high=h+rise,far=d/2+.53,span=w/2+.39;
    const tone=metal?iron:clay;
    for(const side of [-1,1]){
      b(0,side*d*.25,h+rise/2-.118,2*span,d/2*Math.hypot(1,slope),.199,tone,'box',-side*Math.atan(slope));
      panel(s,b,metal?'zinc':'tiles',[[-span,side*far,h-slope*.53],[span,side*far,h-slope*.53],[span,0,high],[-span,0,high]]);
      b(0,side*far,h-slope*.53-.055,2*span,.116,.157,tone);
      for(const a of [-span,span])b.bar([a,0,high],[a,side*far,h-slope*.53],.112,tone);
    }
    b.bar([-span-.16,0,high+.044],[span+.16,0,high+.044],metal?.11:.233,metal?zinc:0xae5535,'round');
    for(let j=0;j<7;j++)b(0,0,h+(j+.38)*rise/7,w-.02,d*(1-(j+.57)/7),rise/7+.018,metal?0x747d78:brick);
  }
  function house(s,x,i,tall=false){
    const b=lot(s,x),w=8+2*(i%3),d=6.6,h=tall?6.38:3.24+(.35*rnd(i+6));
    b(0,0,h*.5-.155,w,d,h+.31,colors[i%colors.length]);
    b(0,0,.105,w+.45,d+.42,.39,0x84776a);
    const plaster=tall||i%4===2;
    wall(s,b,plaster?'town':'house',0,-3.311,.24,w-.07,2.93);
    if(tall)wall(s,b,'town',0,-3.311,3.21,w-.07,3.12);
    wall(s,b,plaster?'town':'house',-w*.5-.015,0,.24,d-.04,2.93,true);
    if(tall)wall(s,b,'town',-w*.5-.015,0,3.21,d-.04,3.12,true);
    b(-.27,-3.355,1.28,1.35,.121,2.1,i%2?0x356158:wood);
    for(let n=0;n<5;n++)b(-.8+n*.269,-3.421,1.31,.028,.034,1.96,ink);
    b(-.29,-3.8,2.62,i%2?2.48:w-1,1.58,.12,[0x568786,0x6e6c6a,0x995035][i%3],'box',.21);
    b(0,-4.08,.085,w+.7,1.85,.15,0xb1a999);
    for(const a of [-w/2+.61,w/2-.98])if(i%3){
      b(a,-4.032,.363,.5,.5,.42,0x9a5433,'taper');
      shrub(s+a,x-Math.sign(x)*4.03,.504,.49,.505+rnd(a+i)*.402,s+i);
    }
    if(!tall&&i%2===0){
      b(1.72,1.29,h+1.08,.294,.294,1.87,iron,'round');
      b(1.72,1.29,h+1.99,.473,.473,.113,zinc,'round');
      b(1.72,1.29,h+2.064,.438,.438,.165,iron,'taper');
    }
    for(const a of [-w/2+.08,w/2-.08])b(a,-3.375,h/2,.098,.108,h,0xb1afa0,'round');
    if(tall){
      b(w*.28,-3.61,3.58,.96,.51,.693,0xc4c9bc);
      b(w*.28,-3.894,3.58,.49,.56,.028,iron,'round',Math.PI/2);
    }
    gable(s,b,w,d,h,i%4===0);
  }

  // Narrow 700C tyres, step-through frame, rear rack and a wire basket.
  function bicycle(b,a,x,color){
    const y=.472;
    for(const c of [a-.53,a+.53]){
      for(let j=0;j<14;j++){
        const point=t=>[c+.318*Math.cos(t),x,y+.318*Math.sin(t)];
        b.bar(point(j*Math.PI/7),point((j+1)*Math.PI/7),.038,ink);
      }
      b.bar([c,x-.053,y],[c,x+.053,y],.071,zinc,'round');
    }
    const A=[a-.53,x,y],B=[a-.106,x,y-.047],C=[a-.166,x,y+.407],D=[a+.405,x,y+.375];
    for(const [p,q] of [[A,B],[A,C],[B,C],[B,D],[D,[a+.53,x,y]]])b.bar(p,q,.047,color);
    b.bar(D,[a+.365,x,y+.646],.037,zinc);
    b.bar([a+.365,x-.246,y+.646],[a+.365,x+.246,y+.646],.039,ink);
    b(a-.168,x,y+.465,.236,.119,.056,ink);
    b(a+.568,x,y+.515,.244,.292,.18,iron);
    b(a+.568,x,y+.615,.262,.302,.031,zinc);
    b(a-.508,x,.846,.41,.127,.03,zinc);
  }
  function shutter(b,a,x,y,w){
    b(a,x,y,w,.094,2.62,0x89918b);
    for(let j=0;j<17;j++)b(a,x-.063,y-1.21+j*.154,w,.035,.026,iron);
  }
  function shop(s,x,i){
    const b=lot(s,x),w=9,d=8,tall=i!==0,top=tall?6.87:3.54;
    const cloth=[0x92392b,0x156876,0x766951][i];
    b(0,0,top/2-.14,w,d,top+.28,colors[i]);
    if(tall){
      wall(s,b,'town',0,-4.018,3.44,w,3.39);
      wall(s,b,'town',-4.514,0,3.44,d,3.39,true);
      for(let j=-6;j<=6;j++)b(j*.624,-4.578,4.058,.051,.056,1.01,iron);
      for(const h of [3.5,4.58])b(0,-4.567,h,8.43,.062,.08,zinc);
      b(0,-4.23,3.421,9.02,.716,.131,0xc5b6a0);
      b(1.71,1.12,top+.95,1.72,1.72,1.83,zinc,'round');
      for(const y of [.17,.86,1.57,1.84])b(1.71,1.12,top+y,1.78,1.78,.083,iron,'round');
    }else gable(s,b,w,d,top,true);
    wall(s,b,'counter',0,-4.022,.13,8.92,2.82,false,true);
    if(i===2)shutter(b,1.106,-4.136,1.41,5.3);
    for(const end of [-4.4,4.4]){
      b(end,-5.542,1.59,.139,.154,3.1,iron);
      b.bar([end,-5.54,2.135],[end,-4.57,3.06],.074,iron);
    }
    b(0,-5.05,3.026,9.15,2.317,.139,cloth,'box',.108);
    b(0,-6.19,2.788,9.23,.108,.318,cloth);
    b(0,-6.251,2.695,9.24,.042,.045,bone);
    b(0,-4.98,.044,9.6,3.58,.185,0xb9aa94);
    if(i!==2){
      b(0,-5.891,3.665,8.48,.198,1.389,iron);
      wall(s,b,i?'hire':'rail',0,-6.005,3.024,8.39,1.298,false,true);
    }
    if(!i){
      b(-5.457,-.688,3.792,.183,6.65,1.635,iron);
      wall(s,b,'bento',-5.56,-.688,3.021,6.59,1.537,true,true);
      wall(s,b,'counter',-4.52,0,.135,7.95,2.87,true,true);
      for(const p of [-3.69,2.34])b.bar([-4.51,p,2.2],[-5.398,p,3.23],.121,zinc);
      b(-4.989,-.69,2.97,1.015,6.648,.116,iron);
      for(const a of [-2.5,.3]){
        b(a,-4.85,.627,2.04,.883,1.12,0x9a9482);
        b(a,-4.85,1.195,2.1,.89,.063,zinc);
        for(let k=0;k<5;k++)b(a,-4.73,1.27+k*.079,1.14,.344,.068,bone);
      }
    }else if(i===1){
      for(let j=0;j<4;j++)bicycle(b,j*1.961-2.93,-5.031,j%2?gold:sky);
    }
    lamp(s,x+5.07,2.728,.142,.084,3.01,0xffedbe);
    if(i<2)pools.push([s,x+6.8,10,7]);
  }

  // Station garden. The short display track stops at both ends of the lawn.
  function garden(){
    const b=lot(17,-16.8);
    b(0,0,-.073,22,5.7,.276,0x719044);
    b(0,0,.081,14.7,2.93,.17,0x635853);
    for(let i=-11;i<=11;i++)b(i*.604,0,.174,.22,1.99,.107,wood);
    for(const side of [-1,1]){
      b(0,side*.534,.292,14.676,.079,.158,iron);
      b(0,side*2.319,.152,22,.39,.295,0x8c8c6e);
      for(let i=-10;i<=10;i+=2)shrub(17+i,-16.8-side*2.31,.193,1.01,.49+.24*rnd(i+13),i);
      for(const a of [-1.95,1.95]){
        b(a,side*.535,.679,.679,.151,.679,ink,'round',Math.PI/2);
        b(a,side*.64,.679,.356,.082,.356,iron,'round',Math.PI/2);
      }
    }
    b(0,0,1.031,6.933,2.154,.322,ink);
    b(-1.56,0,1.849,3.145,1.478,1.457,gold);
    b(1.12,0,2.237,2.52,2.196,2.368,gold);
    b(1.12,0,3.446,2.805,2.376,.126,0xeeb04b);
    b(1.12,0,2.871,2.421,2.215,.704,0x405260);
    b(-.155,0,2.871,.041,2.012,.683,0x405260);
    for(const side of [-1,1]){
      b(-.182,side*.344,2.871,.035,.066,.699,gold);
      for(let j=0;j<12;j++)b(-2.703+j*.159,side*.751,1.991,.072,.041,.745,0x776038);
      for(const a of [0,1.04,2.241])b(a,side*1.12,2.892,.092,.068,.872,gold);
      b.bar([-3.29,side*1.005,2.037],[-.24,side*1.005,2.037],.065,zinc);
      for(const a of [-3.29,-.24])b(a,side*1.005,1.615,.051,.051,.887,zinc);
      b(side*3.466,0,.897,.129,2.267,.598,ink);
      for(let j=-2;j<=2;j++)b(side*3.542,j*.427,.897,.033,.162,.64,gold,'box',-.63);
    }
    b(-1.063,0,2.954,.136,.136,.886,iron,'round');
    b(-1.063,0,3.4,.176,.176,.095,zinc,'round');
    b(-3.16,0,1.99,.067,1.13,1.002,iron);
    for(let j=-4;j<=4;j++)b(-3.209,0,1.99+j*.104,.042,1.109,.03,zinc);
    for(const side of [-1,1]){
      b(-1.54,side*.743,1.503,3,.026,.061,bone);
      b(1.29,side*1.102,1.86,1.81,.036,1.16,0xd19936);
      b(1.08,side*1.134,2.331,.268,.052,.047,iron);
      b(1.1,side*1.134,1.068,1.321,.243,.109,zinc);
      b(.481,side*1.147,.813,.092,.061,.502,iron);
      b(1.72,side*1.147,.813,.092,.061,.502,iron);
      b(1.1,side*1.147,.595,1.316,.251,.059,iron);
    }
  }
  function path(start,finish,x,width=4){
    const asphalt=new T.MeshLambertMaterial({color:0xb1a795});
    ribbon(start,finish,5,[[x-width/2,.085],[x+width/2,.085]],asphalt);
    for(let s=start+1;s<finish-1;s+=5){
      const f=lot(s,x);
      for(const d of [-1,1]){
        f(0,d*.534,.106,5.12,.074,.025,iron);
        f(0,d*(width/2-.09),.119,5.091,.114,.057,0xededda);
      }
      for(let j=-1;j<=2;j++)f(j*1.25-.51,0,.1,.141,1.747,.029,0x8b7d71);
    }
  }
  function fence(start,end,x,pale){
    const color=pale?0xafcecb:wood;
    // Each segment follows the track grade; railings on either end share a post.
    for(let s=start;s<end;s+=3){
      const b=lot(s,x);
      b(0,0,.647,.138,.139,1.231,color);
      for(const y of [.386,1.134])b(1.501,0,y,3.093,.124,.116,color);
      if(pale)for(let j=1;j<=5;j++)b(j*.5,0,.712,.138,.088,1.15,color);
    }
  }
  function post(s,x){
    const b=lot(s,x);
    b(0,0,1.644,.101,.101,3.24,ink,'round');
    b(0,0,.41,.221,.221,.812,iron,'round');
    b(0,0,3.3,.441,.441,.164,ink,'round');
    b(0,0,3.59,.269,.269,.414,bone,'round');
    b(0,0,3.82,.596,.596,.13,iron,'round');
    b(0,0,3.985,.351,.351,.257,ink,'taper');
    lamp(s,x,3.59,.318,.398,.318,0xffd89a);
    pools.push([s,x,7.1,6.4]);
  }

  // The cycle tunnel is shorter and recessed from the working rail portals.
  // Place each plaque on its own end face, never above the running tracks.
  function portal(s,sign){
    const b=lot(s,-23.4),w=2.25,Y=2.406;
    const p=(x,y,z=0)=>[z*sign,x,y];
    function face(key,left,bottom,right,top,z){
      const a=sign>0?right:left,d=sign>0?left:right;
      panel(s,b,key,[p(a,bottom,z),p(d,bottom,z),p(d,top,z),p(a,top,z)]);
    }
    for(const side of [-1,1]){
      b(2*sign,side*4.25,3.99,4,4.1,8.21,iron);
      face('masonry',side*4.25-2.01,0,side*4.25+2.01,8.08,-.014);
      b(sign*3,side*2.121,Y/2,5.98,.338,Y,ink);
      for(let j=0;j<7;j++)b(-sign*.02,side*2.194,j*.356+.168,.41,.36,.337,j%2?0x766f62:0x716958);
      b(-sign*4.631,side*2.319,.329,9.258,.439,.683,0x807d66);
      b(-sign*4.631,side*2.319,.675,9.263,.46,.092,0xbeb494);
      b(-sign*18.63,side*3.579,.536,18.69,.31,1.246,0x746e60);
      b(-sign*18.63,side*3.579,1.201,18.75,.38,.096,0xa6977e);
    }
    const arch=(t,r,z)=>p(Math.cos(t)*r,Y+Math.sin(t)*r,z);
    for(let j=0;j<21;j++){
      const a=j*Math.PI/21,d=(j+1)*Math.PI/21;
      const lt=arch(a,w-.05,-.014),rt=arch(d,w-.05,-.014);
      b.bar(lt,rt,.315,j%3?0x756a5a:0x625a4d,'box',.428);
      panel(s,b,'masonry',[lt,rt,p(rt[1],8.09,-.013),p(lt[1],8.09,-.013)]);
      b.bar(arch(a,w-.183,2.621),arch(d,w-.183,2.621),.459,0x272821,'box',5.119);
    }
    b(5.156*sign,0,Y,.251,w*2,2*Y,0x100f0e);
    b(2.51*sign,0,.051,5.095,4,.11,0x353532);
    for(let j=0;j<4;j++)b((.49+j*1.318)*sign,0,4.103,.203,.205,.141,0xffe9b3,'light');
    b(0,0,8.058,.738,12.933,.288,0x56584a);
    b(-.071*sign,0,6.402,.441,3.661,1.173,iron);
    face(sign>0?'north':'south',-1.75,5.89,1.75,6.914,-.312);
    for(let j=0;j<21;j++){
      const a=rnd(j*3+18),x=(j-10)*.64;
      b(.743,x,8.887,3.9,2.6,1.19+1.3*a,j%2?0x46662f:0x39532e,'foliage');
      if(Math.abs(x)>2.7)b(-.338*sign,x,8-a*.94,1.69,.97,1.7+a*2,0x425d29,'foliage');
    }
    for(const d of [-1,1])for(let i=0;i<6;i++){
      const x=-23.4+d*(6.61+i*.816);
      shrub(s-sign*3.99+5*rnd(i+12),x,0,3.2,6+5*rnd(i+21),s+i);
      tree(s+sign*1.54,x,0,9+3*rnd(i),s+i*12);
    }
    for(let j=0;j<3;j++){
      const a=-sign*(11+2*j);
      bicycle(b,a,2.75,[0xa74b33,sky,0x646e6f][j]);
    }
  }
  const north=bore[0]+57,south=north+2167;
  // Leave the working railway clear, including its catenary and service walk.
  path(1667,north,-23.4);
  path(south,4492,-23.4);
  portal(north,1);portal(south,-1);
  fence(1774,bore[0]-8,-10.3,false);
  fence(bore[1]+4,4362,-10.6,true);
  fence(4363,4483,-10.6,false);
  for(const s of [1720,1833,1915,bore[1]+18,4358,4435])post(s,-20.08);
  for(let s=1670;s<north;s+=9){
    tree(s+3,-31-rnd(s)*4,0,9+9*rnd(s+5),s);
    shrub(s,-29.8,0,4,2.1+rnd(s)*2,s+13);
    if(s<1911&&rnd(s+32)>.44)tree(s,-15-rnd(s)*2,0,6+rnd(s+16)*5,s+16);
  }
  for(const [s,side] of [[bore[0],1],[bore[1],-1]])for(let i=-2;i<13;i++){
    shrub(s+i*side*4.1,-17.48,0,2.25,2.8+2.2*rnd(i+38),s+i);
    if(i%2)tree(s+i*side*4,-16.188,0,8.01+3*rnd(i+71),s+i);
  }
  // A stopover by the sea, with the small former guard post at the exit.
  {
    const s=bore[1]+31,b=lot(s,-15.52);
    b(0,0,.01,26.5,9.22,.22,0xb1aa92);
    b(1.23,0,.149,6.58,5.77,.217,0x746958);
    for(let i=0;i<15;i++)b(1.23,(i-7)*.376,.277,6.47,.36,.047,i%2?0x936d4b:0x9f7952);
    for(const side of [-1,1]){
      for(const a of [-1.29,3.743]){
        b(a,side*2.255,1.745,.194,.194,3.015,wood);
        b.bar([a,side*2.254,2.434],[a,side*1.523,3.066],.135,wood);
      }
      b(1.23,side*1.399,3.463,6.492,3.018,.218,0x4f544a,'box',-side*.272);
      b(1.23,side*1.881,.718,4.75,.472,.109,wood);
      for(const a of [-.516,2.991])b(a,side*1.881,.495,.152,.341,.463,iron);
    }
    b(1.23,0,3.882,6.73,.199,.184,iron);
    for(let j=0;j<4;j++)bicycle(b,-9.78+j*1.86,2.752,j%2?gold:sky);
  }
  // Follow the coast beside the track; this part has no imitation rails.
  const concrete=new T.MeshLambertMaterial({color:0xbfb6a6});
  for(let s=4492;s<4573;s+=3){
    const x=-23.4+8.96*smooth(4492,4573,s+1.5);
    lot(s+1.5,x)(0,0,.013,3.06,4.22,.137,0xbfb6a6);
  }
  ribbon(4573,4927,5,[[-16.58,.083],[-12.3,.083]],concrete);
  fence(4575,4923,-16.348,false);
  for(const s of [4593,4734,4875])post(s,-12.64);
  for(const [s,x] of [[4581,-15.84],[4583,-15.84],[4738,-15.86],[4740,-15.85]])bicycle(lot(s,x),0,0,sky);

  const tarmac=new T.MeshLambertMaterial({color:0x74756f});
  ribbon(-115,28,5,[[-26.7,.036],[-19.59,.036]],tarmac);
  ribbon(28,84,4,[[-17.4,.036],[-11.3,.036]],tarmac);
  ribbon(84,196,5,[[-19.9,.035],[-13.8,.035]],tarmac);
  lot(32,-18)(0,0,.01,8.02,14,.061,0x74756f);
  garden();
  shop(42,-22.4,0);shop(52.67,-22.9,1);shop(62.71,-23.26,2);
  for(const [i,s] of [-127,-109,-75,-58,-36,-22,4,21,86,99,115,141,159].entries())house(s,s<28?-31.77:-24.64,i,i%3!==0);
  for(const [i,s] of [378,393,412,489,505,519,582,607].entries())house(s,-21-rnd(i)*8,i,i%5===4);
  for(const [i,s] of [1095,1110,1173,1189,1206,1267,1283].entries())house(s,23+rnd(i)*7,i+3,i===3);
  for(const a of [-14,78,128])post(a,-18.79);
  for(const a of [35,72,75,126,131,171])shrub(a,-10.1,0,1.51,1.27,a);
  for(const [from,to,d] of [[-145,199,-1],[355,616,-1],[1087,1312,1]]){
    for(let s=from;s<to;s+=8.3){
      const n=Math.floor(s*5.91);
      tree(s,d*(36+rnd(n)*4),0,10+rnd(n+35)*11,n);
      if(rnd(n+6)>.29)shrub(s+2,d*32.26,0,5.51,3.11+2*rnd(n+67),s);
      if(s<250)continue;
      if(rnd(n+2)>.456)shrub(s,d*17.32,0,1.37,1.1+1.11*rnd(n+6),n+1);
      if(rnd(n+7)>.732)tree(s+1,d*10.21,0,6.17+6*rnd(n+9),n+67);
    }
    if(to<250)continue;
    ribbon(from,to,5,[[d*12.22,.043],[d*15.8,.043]],tarmac);
    for(let s=from;s<to-19;s+=41){
      const b=lot(s,d*11.9);
      b(0,0,3.96,.171,.171,8.02,0x888476,'round');
      b(0,0,7.63,.141,1.52,.127,0x625e4e);
      for(const offset of [-.56,.56]){
        b(0,offset,7.82,.138,.138,.274,bone,'round');
        if(s+41>to-19)continue;
        for(let j=0;j<4;j++){
          const wire=t=>[t*10.25,offset,7.95-1.023*Math.sin(t*Math.PI/4)];
          b.bar(wire(j),wire(j+1),.026,iron);
        }
      }
    }
  }
  for(let s=4328;s<4483;s+=9){
    if(rnd(s+9)>.32)shrub(s,-29.7,0,3.521,1.103+rnd(s+87)*1.86,s);
    if(rnd(s+8)>.678)tree(s,-34.108,0,5.04+2.91*rnd(s),s);
  }
  for(const [id,{pos,faces,uv,mat}] of sectors){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(faces);g.computeVertexNormals();
    const mesh=new T.Mesh(g,mat);mesh.name='yilan-village-'+id;
    mesh.receiveShadow=true;
    if(mat===skin)mesh.onBeforeRender=()=>skin.emissive.setHex(ENV.key==='night'?0xc6a675:ENV.key==='dusk'?0xa58965:0x000000);
    scene.add(mesh);
  }
  yilanPools(api,pools);
  flush();
}

// Several scales of settlement. Only the former mining village climbs the
// slope in terraces. The outer rows around Toucheng have taller flat roofs.
function yilanStreets(api){
  const {T,box,tree,shrub,batch,ribbon,M,facade}=api;
  const id=ROUTE.journey.id;
  const west=id==='yilanWest',coast=id==='yilanCoast';
  const cubes=new T.BoxGeometry(),tanks=[],homes=new Map();
  const roofs=[0x5e5b52,0x696765,0x875140,0x485e5d,0x844f3d,0x63706c];
  const walls=[0xeccf9e,0xb9b6a7,0xc89277,0xd6c29f,0xbbc9ba,0xd4d5c8];
  const house=(s,x,h,n,depth,w,tiles)=>{
    const d=Math.sign(x),k=s*13+x,top=h+2.98*n,near=x-d*depth*.5;
    if(!homes.has(n))homes.set(n,[]);
    homes.get(n).push({s,lat:x,h:(top+h-.35)/2,sx:depth,sy:top-h+.35,sz:w,c:walls[Math.floor(rnd(k)*walls.length)]});
    const tint=roofs[Math.floor(rnd(k+93)*roofs.length)];
    // Recessed fascia, rain hood, deep shadow beneath the eaves.
    box(s,near-d*.24,top-.21,.66,.36,w+.21,0x493d37);
    if(tiles){
      for(const side of [-1,1]){
        box(s,x+side*depth*.25,top+.62,depth*.58+.4,.2,w+.68,tint,-side*.285);
        box(s,x+side*(depth*.5+.49),top-.12,.13,.19,w+.71,0x493b34);
      }
      box(s,x,top+1.24,.36,.39,w+.83,0x433e39);
      box(s,x,top+.35,depth*.65,.81,w-.05,0x675146);
    }else{
      box(s,x,top,depth+.62,.33,w+.54,tint);
      box(s+1,x,top+.65,depth*.46,1.27,w*.53,0x968d7a);
      if(rnd(k+317)>.21){
        for(const [dy,r,a] of [[2.08,1.39,1.52],[2.77,1.46,.09],[1.5,1.46,.08],[2.87,.6,.17]])
          tanks.push({s:s+.7,lat:x,h:top+dy,sx:r,sz:r,sy:a,c:a<.1?0x6d726f:0xbcbdb2});
      }
    }
    const hood=rnd(k+33)<.61?0x486c6c:0x87543e;
    box(s,near-d*.64,h+2.85,1.6,.13,w*.86,hood,d*.19);
    if(n>1){
      box(s,near-d*.34,h+3.11,.88,.22,w,0xa59a82);
      box(s,near-d*.74,h+3.93,.065,.09,w,0x4c5250);
      for(const off of [-.48,0,.48])box(s+w*off,near-d*.74,h+3.51,.072,.85,.08,0x514941);
    }
  };
  // Stagger the houses in small groups. Keep a break for every road,
  // platform entrance, tunnel mouth, and special station model.
  const districts=west?[[-150,436,-1],[44,566,1],[3140,3660,-1],[3420,3900,1],[8400,9210,-1],[8620,9120,1]]:
    coast?[[5120,5570,1],[7540,7780,1],[12500,13030,1],[16900,17580,1],
      [20090,20560,1],[21560,21970,1],[22050,22750,-1],[23120,24910,-1],[23810,24920,1]]:
      [[-192,371,1],[-160,841,-1],[989,1310,1],[11035,11450,1],[13290,13484,-1],
       [13530,14130,-1],[16110,16242,1],[19080,19425,1],[19150,19430,-1],[22200,22640,-1]];
  for(const [a,b,d] of districts){
    const city=coast?a>23000:west?a>8000:a<1300;
    for(let s=a+9;s<b;s+=city?15:18){
      if(secondReserve(id,s,d)||railTunnel(s)||railTunnel(s+15)||railTunnel(s-15)||CROSSINGS.some(c=>Math.abs(c-s)<19))continue;
      const k=s*d+91,x=d*(23.4+rnd(k)*4);
      if(rnd(k+22)<(city?.81:.58)){
        house(s,x,0,city&&rnd(k+4)>.51?4:2,9.2,9+3.5*rnd(k+7),!city&&rnd(k+3)>.46);
        if(city&&d<0&&rnd(k+8)>.45)house(s+4,-44,0,4,13,13.5,false);
      }else tree(s,x,0,8+rnd(k+82)*9,k);
      if(rnd(k-6)>.45)shrub(s+5,x-d*6.8,.02,3,1.4+rnd(k+8),k);
    }
  }
  if(!west&&!coast){
    // Houtong, west side. Two runs of miners' housing rise behind the cat
    // bridge. The footpath bends with the rails, leaving room for the stairs.
    const stone=new T.MeshLambertMaterial({color:0x716c5d});
    const bank=R3x.valleyArt?.islandRidge||M.grass;
    const profile=[[12.6,-.36],[14.8,1.35],[17,1.46],[18.6,4.65],[28,6.4],[30.5,7.42],
      [45,7.53],[48,14.1],[61,14.18],[66,20.5],[80,24],[96,30],[128,20],[137,-.8]];
    const rise=s=>smooth(4275,4345,s)*(1-smooth(4640,4810,s));
    yilanStrip(api,4275,4810,5,s=>profile.map(([x,y])=>[x,(y+.7)*rise(s)-.7]),bank);
    for(const [x,y,len] of [[29.6,7.4,350],[47.45,14.05,340]]){
      yilanStrip(api,4310,4310+len,5,s=>[[x-2,(y-7)*rise(s)-1],[x,y*rise(s)],[x+2.6,y*rise(s)]],stone);
      for(let q=4343;q<4640;q+=7)box(q,x-.15,y-.32,.9,.68,.31,0x7e796e);
    }
    for(let s=4340;s<4660;s+=13){
      for(const [x,y] of [[37,7.55],[55,14.2]]){
        const k=s+x;
        if((Math.abs(s-4527)<12&&x<40)||rnd(k)<.27){
          shrub(s,x,y,3,3,k);
          if(Math.abs(s-4527)>12)tree(s,x,y,8+rnd(k+839)*7,k);
          continue;
        }
        house(s,x,y,rnd(k+129)>.58?2:1,8.1,8.3+rnd(k+7)*2.3,true);
      }
    }
    // A zigzag stair to the ridge, handrails and a weathered tin shelter.
    const {lot,flush}=touristLots(api);
    const path=lot(4527,26);
    for(let j=0;j<2;j++){
      const dir=1-j*2,x=4.5+j*1.6;
      for(let i=0;i<19;i++)path(-j*5.68-dir*i*.316,x,7.5+3.28*j+.173*i,.36,1.54,.21,0xaaa28c);
      for(const edge of [-.67,.67])path.bar([-j*5.68,x+edge,8.4+3.28*j],[-j*5.68-dir*5.8,x+edge,11.67+3.28*j],.078,0x414944);
    }
    path(-6.1,5.3,10.71,1.25,3.21,.31,0x999486);
    path(0,2.42,7.54,3.1,3.59,.28,0xa89e80);
    flush();
    for(let s=4292;s<4790;s+=5){
      const k=s*11;
      tree(s,74+rnd(k)*19,18*rise(s),13+18*rnd(k+12),s);
      if(Math.abs(s-4527)<5)continue;
      const x=13.66+2.7*rnd(k);
      shrub(s,x,rise(s)*.54,3.87,2+rnd(k+11)*2,k);
      if(rnd(k+8)>.73)tree(s,x+6,3.1*rise(s),6+rnd(k+3)*7,k);
      if(rnd(k+6)>.45)shrub(s,46,8.14*rise(s),3,4,rnd(k));
    }
    // East side, station forecourt. Break the broad grass plane with a path,
    // a stone edge, low planting, and the lane alongside the railway park.
    ribbon(4292,4700,4,[[-18.55,.01],[-13.9,.01]],M.asphalt,{u:.07,v:.09});
    ribbon(4292,4700,4,[[-21,.02],[-18.65,.02]],M.concrete,{u:.26,v:.26});
    for(const x of [-18.59,-13.95])ribbon(4292,4700,4,[[x,.01],[x,.17],[x+.17,.17],[x+.17,.01]],stone);
    for(let s=4294;s<4700;s+=5){
      if(Math.abs(s-4527)<8)continue;
      if(s<4500||s>4564)box(s,-16.2,.024,.076,.013,2.43,0xcdba82);
      shrub(s,-10.32,.03,3.4,1.24+rnd(s)*.85,s);
      if(s>4385&&Math.abs(s-4527)>24){
        if(rnd(s+59)>.55)tree(s,-21.2,0,6+9*rnd(s+3),s);
        if(s%25===19)house(s,-34,0,2,9,12,rnd(s+7)>.37);
      }
      if(s>4393){
        tree(s,-57-6*rnd(s+622),0,14+16*rnd(s+241),s);
        shrub(s,-45,.01,7,6,s+7);
      }
    }
    for(let s=4310;s<4690;s+=21){
      if(Math.abs(s-4527)<12)continue;
      box(s,-18.87,2.11,.113,4.33,.11,0x574c43);
      box(s,-18.87,4.22,.74,.14,.71,0x423a30);
      api.lamp(s,-18.87,3.98,.43,.4,.45,0xffdda3);
    }
  }
  for(const [n,list] of homes)batch(cubes,facade(n),list,790,true);
  batch(new T.CylinderGeometry(.5,.5,1,12),new T.MeshStandardMaterial({color:0xffffff,metalness:.32,roughness:.51}),tanks,420);
}
