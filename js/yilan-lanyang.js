'use strict';
// TRA, 鐵路橋梁 §9.3 (photos 9-5 to 9-8) and bridge inventory, rows 66–68.
// https://www.railway.gov.tw/tra-tip-web/tip/file/b805e746-9353-412c-8551-234566fc4a83#page=110
// https://tip.railway.gov.tw/tra-tip-web/tip/file/1a29a443-f64f-476b-8bd4-f488afd063e9#page=61
// The inventory gives K75+972 and 785.61 m for the crossing. The approach
// starts at K72+161. The river channels and pier spacing are illustrative.
const YILAN_LANYANG=[3970,5360];

function lanyangViaduct(api,start,end){
  const {T,ribbon,box}=api,centre=LOOP_LAT/2;
  const beam=new T.MeshLambertMaterial({color:0x99988f});
  for(const d of [-1,1]){
    const x=centre+d*3.68;
    ribbon(start,end,10,[[x-1.23,-.39],[x+1.23,-.39],[x+.42,-.85],[x+.42,-1.58],
      [x+.84,-1.69],[x+.84,-1.95],[x-.84,-1.95],[x-.84,-1.69],[x-.42,-1.58],[x-.42,-.85]],beam,{closed:true,caps:true});
  }
  // Keep the larger openings over the cross streets and irrigation cuts.
  const gaps=[1290,1840,2330,3050,3780];
  box(start,centre,-1.64,12.9,3.22,1.36,0x928f85);
  for(let i=1;i<=152;i++){
    const s=start+(end-start)*i/153;
    if(gaps.some(at=>Math.abs(s-at)<11.3))continue;
    const depth=2.5+4.5*smooth(start,1300,s);
    box(s,centre,-(depth+2.85)/2,4.28,Math.max(.4,depth-2.14),1.9,0x9f9b90);
    box(s,centre,-2.72,8.48,.67,2.29,0x928e83);
    box(s,centre,-2.25,10.63,.62,2.44,0xbab5a8);
    box(s,centre,-1.12,8.32,1.58,.76,0x77776d);
  }
}

function yilanLanyang(api){
  const {T,scene,tex,ribbon,box,lamp,tree,shrub,batch,facade}=api;
  const [start,end]=YILAN_LANYANG,mid=75972-71300,half=785.61/2;
  const north=mid-half,south=mid+half,street=76387.18-71300,to=street+10.3;
  const waterY=fr(mid).y-11.62,centre=LOOP_LAT/2;
  const {lot,flush}=touristLots(api),pools=[];
  const mat=color=>new T.MeshLambertMaterial({color});
  const slab=mat(0xb4b2a9),girder=mat(0x8d8d84),steel=mat(0x6b9681);
  const finish=tex(128,512,(c,w,h)=>{
    c.fillStyle='#eeeae4';c.fillRect(0,0,w,h);
    for(let i=0;i<480;i++){
      c.fillStyle=i%2?'#444f4919':'#7d644518';
      c.fillRect(0,rnd(i)*h,w*rnd(i+48),.64+2.4*rnd(i+9));
    }
    for(let i=0;i<4;i++){
      c.fillStyle='#202c314f';c.fillRect(0,i*h/4,w,h*.004);
      c.fillStyle='#ffffff9f';c.fillRect(0,i*h/4+h*.004,w,h*.005);
    }
  },true);
  slab.map=girder.map=finish;
  lanyangViaduct(api,865,north);

  function railroad(){
    // One uninterrupted double-track deck. Both outer cable troughs pass
    // below the mast bases. An alpha-cut grille saves thousands of pickets.
    const wall=tex(128,256,(c,w,h)=>{
      c.fillStyle='#517c6e';c.fillRect(0,0,w,h*.047);
      c.fillStyle='#99bca4';c.fillRect(0,h*.027,w,h*.012);
      for(let i=0;i<8;i++){
        c.fillStyle='#7ca98d';c.fillRect(w*.04,h*i/8,w*.96,h*.014);
      }
      for(const x of [.025,.55,.95]){
        c.fillStyle='#638576';c.fillRect(w*x,0,w*.064,h);
        c.fillStyle='#a3c4b3';c.fillRect(w*x,0,w*.024,h);
      }
    },true);
    const grille=new T.MeshLambertMaterial({map:wall,alphaTest:.42});
    const a=865,L=-4.04,R=LOOP_LAT+4.04;
    ribbon(a,to,6,[[L,-.025],[R,-.025],[R,-.42],[L,-.42]],slab,{closed:true,cast:true,u:.33,v:.124});
    for(const d of [-1,1]){
      const x=d<0?L:R,b=x-.21*d;
      ribbon(a,to,6,[[x,-.39],[x,.39],[b,.44],[b,.12],[b-1.04*d,.12],[b-1.04*d,-.02]],slab,{u:.64,v:.124});
      ribbon(a,to,6,[[b,.44],[b,1.35]],grille,{u:1/.91,v:1/2.48});
      ribbon(a,to,6,[[b,1.32],[b,1.406],[b-.09*d,1.406]],steel);
      ribbon(a,to,6,[[b-.89*d,.126],[b-.96*d,.126]],girder);
      for(let s=a+9;s<to;s+=24.8){
        box(s,b-d*.053,.89,.108,1.07,.12,0x689881);
        box(s,b-d*.053,.455,.19,.16,.19,0x8c8c7e);
      }
    }
    // Long prestressed box spans over the active bed. Lower slab spans
    // and a short steel end span bring the deck over the Wujie levee.
    const boxEnd=north+555,steelStart=south-24;
    ribbon(north,boxEnd,12,[[-3.81,-.39],[8.01,-.39],[6.12,-.99],[5.41,-2.91],[-1.21,-2.91],[-1.92,-.99]],girder,{closed:true,caps:true,u:.44,v:.071});
    ribbon(boxEnd,steelStart,10,[[-3.71,-.39],[7.91,-.39],[6.24,-1.68],[-2.04,-1.68]],girder,{closed:true,caps:true,u:.44,v:.071});
    for(const x of [-1.34,1.32,2.88,5.54]){
      ribbon(steelStart,south,6,[[x,-.37],[x,-1.68],[x+.3,-1.68],[x+.3,-1.8],[x-.3,-1.8],[x-.3,-1.68],[x,-1.68]],steel);
    }
    for(let i=0;i<22;i++){
      const s=i<12?north+i*555/12:boxEnd+(steelStart-boxEnd)*(i-12)/9;
      const z=i<=12?-2.9:-1.68,b=lot(s,centre),foot=waterY-fr(s).y;
      b(0,0,(z+foot-2)/2,2.74,6.27,z-foot+2,0xa6a193,'round');
      b(0,0,z-.81,3.12,6.85,1.27,0x8f8d81);
      b(0,0,z-.16,3.43,7.47,.44,0xb0ac9f);
      b(0,0,foot+.25,2.93,6.49,1.16,0x656758,'round');
      if(i%3===0||i===21)b(0,0,-.24,.19,12.34,.43,0x64655e);
    }
    // K76+387 spans the street south of the levee.
    ribbon(south,to,5,[[-3.7,-.37],[7.9,-.37],[7.5,-1.22],[-3.3,-1.22]],girder,{closed:true,caps:true});
    for(const s of [south,street-10.3,to])box(s,centre,-3.4,11.93,6.27,1.47,0x938f81);
    for(const s of [north+5,south-5]){
      const b=lot(s,-3.72);
      b(0,0,1.08,2.51,.082,.74,0x404e55);
      b.board(0,-.046,1.08,2.42,.69,'蘭陽溪橋','#314d62');
    }
  }
  railroad();

  // Bare shingle, agriculture and the riparian green belts in the six
  // site photos, THB 台9線蘭陽大橋改建工程 生態檢核自評表 p.2.
  // https://ws.thb.gov.tw/Download.ashx?n=6ZmE6YyE5LqMX%2BeUn%2BaFi%2BaqouaguOWft%2BihjOeiuuiqjeihqC5wZGY%3D&u=LzAwMS9VcGxvYWQvNDM2L3JlbGZpbGUvMTM1MTUvMjc2MDg4L2IwZjBmNDE0LTNmNzYtNDlkZC1hZGUyLTNmYjQ3OThkMTMzMy5wZGY%3D#page=2
  const road=41,old=19;
  const bend=x=>44*Math.tanh(x/183)+9*Math.sin(x*.018);
  const sandbar=x=>mid-6+bend(x)+19*Math.sin(x*.032);
  const edge=(x,d)=>mid+bend(x)+d*(139+20*Math.sin(x*.028+d)+5*Math.sin(x*.145));
  const levee=x=>35*Math.tanh(x/185);
  function floodplain(){
    const grain=tex(256,256,(c,w,h)=>{
      c.fillStyle='#f5f4ec';c.fillRect(0,0,w,h);
      for(let i=0;i<5400;i++){
        c.fillStyle=['#423e3746','#69604638','#576d5d33','#ffffffad'][i%4];
        c.fillRect(w*rnd(i),h*rnd(i+24),.7+4*rnd(i+47),.6+2.6*rnd(i+7));
      }
    },true);
    const bed=new T.MeshLambertMaterial({map:grain,vertexColors:true,side:T.DoubleSide});
    const pos=[],uv=[],col=[],faces=[],tint=new T.Color();
    const xs=[-600,-500,-420,-334,-275,-220,-200,-175,-155,-145,-135,-120,-110,-94];
    for(let x=-90;x<=90;x+=5)xs.push(x);
    xs.push(95,110,120,135,145,155,175,200,220,275,334,420,500,600);
    // Sample the two embankment shoulders exactly at the merge with
    // the approach to Erjie. Ground falls under the K76+387 underpass.
    xs.push(-76,-19,-8,8,19,28,52,54,77,82);xs.sort((a,b)=>a-b);
    // At the joins, interpolate the same projected vertices as the
    // adjacent field strips so the curve cannot open cracks in the banks.
    function seam(x,southBank){
      if(Math.abs(x)>334||Math.abs(x)<76)return x*smooth(95,325,Math.abs(x));
      const a=x<0?(southBank?94:76):(southBank?82:77);
      const v=Math.abs(x),lo=v<120?a:v<220?120:220,hi=v<120?120:v<220?220:334;
      const u=(v-lo)/(hi-lo);
      return Math.sign(x)*((1-u)*lo*smooth(95,325,lo)+u*hi*smooth(95,325,hi));
    }
    for(const x of xs){
      const l=edge(x,-1),r=edge(x,1),s=sandbar(x);
      const a=north+levee(x),b=south+levee(x),cross=street+levee(x);
      const wood=1.65+.19*Math.sin(x*.28),rise=Math.max(0,Math.min(1,(Math.abs(x)-8)/11));
      const island=.78+.92*Math.sin(.016*x+1.25)+.19*Math.cos(x*.24);
      const width=28+13*Math.sin(x*.026);
      const shade=1-.57*(1-smooth(5,10,Math.abs(x-centre)))-.34*(1-smooth(4,8,Math.abs(x-old)))
        -.49*(1-smooth(11,16,Math.abs(x-road)));
      // Intersections with the level water sheet produce a branching
      // stream. Different amplitude on each bank keeps the bars asymmetric.
      const rows=[
        [start,-7,0x90ae46],[a-86,-7,0xa6b452],[a-38,-7,0x809044],
        [a-31,-7,0x717677],[a-17,-7,0x606362],[a-15,-7,0x829942],
        [a-3,-4.6,0x96a25b],[a+7,-4.48,0xb5aa75],[a+22,-8.55,0x788b3b],
        [a+35,-9,0x80a143],[l-58,-9.12,0x9aaa50],[l-33,-10.14,0x738738],
        [l-23,-10.43,0x9b9a63],[l-12,-10.83,0xc0b58f],[l-4,-11.33,0xafa482],
        [l,-11.61,0x837865],[l+6,-12.14,0x535544],[s-width-10,-12.82,0x535a4d],
        [s-width,-11.86,0x797058],[s-width*.58,-11.62+island*.54,0xb4a588],
        [s,-11.62+island,island>1.12?0x909151:0xd1c2a3],[s+width*.68,-11.62+island*.53,0xbfb095],
        [s+width,-11.82,0x706c5b],[r-9,-12.55,0x615e50],[r,-11.64,0x87785d],
        [r+5,-11.26,0xb0a180],[r+18,-10.84,0xc4b99a],[r+41,-10.58,0xb9b082],
        [r+62,-11.89+.39*Math.sin(.032*x),0x82754f],[r+74,-10.69,0xa5976c],
        [r+80,-10.5,0x798237],[b-95,-11.62+wood,0x91a447],[b-40,-9.16,0x9fba5e],
        [b-23,-9.18,0x7d9039],[b-9,-4.79,0x95a155],[b-8,-4.68,0x9d9881],
        [b-4,-4.68,0x948a73],[b,-4.76,0x939652],[cross-7,-6.1,0xa29d87],
        [cross-6,-6.12,0x5e6466],[cross+6,-6.12,0x62615f],[cross+7,-6,0x9b9a84],
        [cross+10.3,-.1-5.9*rise,0x76833c],[cross+50,-.1-5.37*rise,0x779f47],
        [end,-.03-2.97*rise,0x8b9c50]
      ];
      for(const [j,[at,h,c]] of rows.entries()){
        const f=fr(at),k=pos.length/3,n=rows.length;
        const offset=j===0||j===n-1?seam(x,j===n-1):x*smooth(95,325,Math.abs(x));
        const y=(j>=8&&j<=41?waterY+11.62:f.y)+h;
        pos.push(f.x+x*f.rx+(1-f.rx)*offset,y,f.z+(x-offset)*f.rz);
        uv.push(x*.115,at*.115);
        tint.setHex(c).multiplyScalar((.84+.29*rnd(k+15))*(j<=41?shade:1));
        col.push(tint.r,tint.g,tint.b);
        if(k>=n&&j)faces.push(k-n-1,k-1,k-n,k-n,k-1,k);
      }
    }
    const g=new T.BufferGeometry();
    for(const [key,arr,size] of [['position',pos,3],['uv',uv,2],['color',col,3]])g.setAttribute(key,new T.Float32BufferAttribute(arr,size));
    g.setIndex(faces);g.computeVertexNormals();
    const field=new T.Mesh(g,bed);
    field.receiveShadow=true;scene.add(field);R3x.yilanTiles.push([field,start,end]);
    const water=yilanRiverMaterial(T,tex),env=R3x.valleyArt?.islandRidge?.uniforms;
    water.side=T.DoubleSide;
    if(env){
      const prepare=water.onBeforeCompile;
      water.onBeforeCompile=shader=>{
        prepare(shader);
        shader.uniforms.afterDark=env.night;
        shader.uniforms.riverSky=api.M.ground.uniforms.panorama;
        shader.fragmentShader='uniform sampler2D riverSky; uniform float afterDark;\n'+shader.fragmentShader.replace('#include <output_fragment>',`
          vec3 eye=inverseTransformDirection(-vViewPosition,viewMatrix);
          float u=.49+atan(eye.x,-eye.z)*.63662+flowTime*.00022;
          float ripple=(sheetA.g-sheetB.g)*.16+.009*sin(vUv.x*8.+flowTime);
          vec3 sky=texture2D(riverSky,vec2(u,clamp(.05-1.38*eye.y+ripple,.05,.59))).rgb;
          float sheen=(1.-smoothstep(.01,.56,-eye.y+ripple))*(1.-afterDark)*(.31-.22*wet);
          outgoingLight=mix(outgoingLight,sky*mix(vec3(.56,.76,.83),vec3(.82,.49,.29),skyWarm),sheen);
          float glitter=smoothstep(.33,.64,sheetA.g+sheetB.g+sin(vUv.y*45.+flowTime)*.13);
          float post=pow(max(0.,cos((vUv.y/.042-3985.)*.174533+sheetB.g*2.)),5.);
          float beam=exp(-.035*abs(vUv.x/.042-640.));
          outgoingLight+=afterDark*beam*post*(.17+.63*glitter)*vec3(.49,.24,.057);
          #include <output_fragment>
        `);
      };
    }
    yilanStrip(api,mid-245,mid+310,14,(_,y)=>[-600,-325,-225,-145,-95,0,95,145,225,325,600].map(x=>[x,waterY-y]),water,.042);
    // Inside the outside shoulders, keep fill level beneath both tracks.
    ribbon(to,end,6,[[-5,-.049],[7.66,-.049]],mat(0x787260));
    for(let x=-140;x<205;x+=7){
      for(const s of [north-24+levee(x),street+levee(x)]){
        const h=s<mid?-6.95:waterY+5.56-fr(s).y;
        box(s,x,h,3.77,.032,.126,0xf0c85e);
      }
    }
  }
  floodplain();

  // From the train looking upstream: bare old railway pier seats, the
  // disused road half of the shared bridge and the active highway beyond.
  // https://www.thb.gov.tw/News_Content_Table.aspx?n=7839&s=278632
  // https://news.pts.org.tw/article/839078
  function highway(){
    const a=mid-391,b=mid+391,iron=mat(0x734332),post=mat(0xa49f8b);
    ribbon(a,b,12,[[old-4.5,-3.81],[old+4.5,-3.81],[old+4.5,-4.17],[old-4.5,-4.17]],girder,{closed:true,cast:true,u:.21,v:.09});
    for(const d of [-1,1]){
      const x=old+4.3*d;
      for(const y of [-3.52,-2.89])ribbon(a,b,12,[[x,y],[x,y+.14],[x+.19,y+.14],[x+.19,y]],post,{closed:true});
      for(let s=a;s<=b;s+=3.91)box(s,x+.09,-3.31,.21,1.17,.28,0x9e9682);
      const t=old+2.96*d;
      ribbon(a,b,12,[[t,-4.15],[t,-5.4],[t+.28,-5.4]],iron);
    }
    for(let i=0;i<=34;i++){
      const s=a+(b-a)*i/34,f=lot(s,old);
      f(0,-3.2,-5.73,1.91,16.21,.73,0x817a68);
      f(0,-8.15,-5.1,1.76,3.14,.55,0x776e5a);
      for(const x of [-8.15,0]){
        f(0,x,-9.55,2.12,4.92,7.72,0x837e6d,'round');
        f(0,x,-11.17,2.18,5.13,1.22,0x5d594b,'round');
      }
    }
    for(const s of [a,b]){
      box(s,old,-5.52,10.25,3.42,1.66,0x9a9381);
      for(let j=-12;j<=12;j++)box(s,old+j*.36,-2.83,.065,2,.067,0x59605f);
      box(s,old,-1.83,9.1,.11,.1,0x59605f);
    }
    // The highway climbs off the plain at Nanjin Road. Its six lanes
    // are painted together so the broken markings track the same ramp.
    const surface=s=>-6.9+4.82*smooth(start,north-24,s)-.84*smooth(south+30,end,s);
    const skin=tex(512,512,(c,w,h)=>{
      c.fillStyle='#555b5f';c.fillRect(0,0,w,h);
      for(let i=0;i<3500;i++){
        c.fillStyle=i%2?'#2427272d':'#d6d6d320';
        c.fillRect(w*rnd(i),h*rnd(i+3),1.6,2.5);
      }
      for(const d of [-1,1]){
        c.fillStyle='#f5c36a';c.fillRect(w*(.5+d*.026),0,w*.007,h);
        c.fillStyle='#edeade';
        c.fillRect(w*(.5+d*.47),0,w*.008,h);
        for(const m of [.168,.323])c.fillRect(w*(.5+d*m),0,w*.007,h*.44);
      }
    },true);
    // Keep the texture keyed to the actual 22 m width and 11 m repeat.
    skin.repeat.set(1/22,1/11);
    function strip(profile,m){
      m.side=T.DoubleSide;
      yilanStrip(api,start,end,8,s=>profile.map(([x,h])=>[road+x,surface(s)+h]),m,1);
    }
    strip([[-11,0],[11,0]],new T.MeshLambertMaterial({map:skin}));
    strip([[-12,0],[-12,-.41],[-10,-.92],[-9.4,-1.64],[9.4,-1.64],[10,-.92],[12,-.41],[12,0]],mat(0x86857c));
    strip([[-.36,0],[-.23,.73],[.23,.73],[.36,0]],mat(0xb8af99));
    for(const d of [-1,1]){
      strip([[d*11,0],[d*11.24,.74],[d*11.96,.74],[d*12,-.1]],mat(0xabaaa3));
      strip([[d*11.47,.74],[d*11.47,1.08],[d*11.69,1.08],[d*11.69,.74]],mat(0x994337));
    }
    for(let s=start+70;s<end-38;s+=34){
      const h=surface(s),f=lot(s,road,h);
      f(0,0,-2.08,2.53,21.9,.92,0x938f81);
      for(const x of [-6.28,6.28])f(0,x,-7.05,2.42,2.42,9.66,0x999688,'round');
    }
    for(let s=start+15;s<end;s+=36){
      const h=surface(s),f=lot(s,road,h);
      f(0,0,5.47,.207,.207,9.7,0x5a6667,'taper');
      for(const d of [-1,1]){
        f.bar([0,0,9.99],[0,d*.69,10.97],.13,0x68797c);
        f.bar([0,d*.69,10.97],[0,d*2.87,11.27],.13,0x68797c);
        f(0,d*3.07,11.27,.47,1.26,.22,0x626b6b);
        lamp(s,road+d*3.07,h+11.12,.43,.13,1.08,0xffebbe);
        pools.push([s,road+d*4.27,30,14,h+.13,0xffcc7f]);
      }
    }
    for(let i=0;i<43;i++){
      const s=start+15+i*32+14*rnd(i),d=i%2?1:-1,x=road+d*(i%3?2.37:5.95);
      const h=surface(s),f=lot(s,x,h),van=i%7===3;
      const paint=[0xeceae3,0xb6b6b4,0xc2c7c4,0x435461,0xa64035,0xeccd4c,0x36393b][i%7];
      f(0,0,.76,4.44,1.86,.77,paint);
      f(-.27*d,0,1.35,2.78,1.79,.57,0x34434e);
      f(-.28*d,0,1.67,2.53,1.82,.12,paint);
      if(van)f(-d*1.96,0,1.74,4.02,2.13,2.64,0xd8d6d0);
      for(const j of [-1,1]){
        for(const pos of [-1.51,1.51])f(pos,j*.81,.36,.68,.31,.64,0x262b2d);
        lamp(s+2.23*d,x+j*.59,h+.86,.51,.2,.09,0xffe4af);
        lamp(s-d*(van?4:2.23),x+j*.62,h+.81,.39,.23,.07,0xe73c26);
      }
    }
  }
  highway();

  function banks(){
    // A few long stands of pale seed heads punctuate the grass. Crossed
    // alpha cards let a passing window look down into the clumps.
    const leaves=tex(256,128,(c,w,h)=>{
      c.lineCap='round';
      for(let i=0;i<207;i++){
        const x=41+rnd(i+12)*163,y=12+rnd(i+45)*64,t=x+(x-110)*.28+31*(rnd(i)-.43);
        const g=c.createLinearGradient(x,h,t,y);
        g.addColorStop(0,'#374c24');g.addColorStop(.66,i%2?'#91a648':'#7c8c34');g.addColorStop(1,'#d4c57c');
        c.strokeStyle=g;c.lineWidth=3.3;
        c.beginPath();c.moveTo(x,h);c.quadraticCurveTo(x,y-9,t,y);c.stroke();
        if(i%9)continue;
        c.strokeStyle=i%4?'#ede1b5':'#f6f2dc';c.lineWidth=3;
        c.beginPath();c.moveTo(t,y);c.lineTo(t+10,y-9);c.lineTo(t+15,y-10);c.stroke();
      }
    });
    const clumps=[],rocks=[];
    for(let i=0;i<196;i++){
      const x=-334+i*3.36,blocked=x>-8&&x<55;
      for(const d of [-1,1]){
        const k=i*33+d*7,shore=edge(x,d),p=rnd(k+12);
        if(Math.abs(x)<170){
          const s=shore+d*(4+14*rnd(k+5)),size=.37+1.52*rnd(k+22);
          rocks.push({s,lat:x,h:waterY+.44-fr(s).y,sx:size,sy:size*.53,sz:size*.68,c:[0x817969,0x807c70,0xbfb59d][i%3],ry:rnd(k)*5});
        }
        if(blocked)continue;
        const wet=d<0?shore-32:shore+83;
        const s=wet+d*(7*p+4*Math.sin(.11*x));
        const h=waterY-fr(s).y+1.1;
        if(p>.26){
          const sy=2.1+rnd(k+14)*1.37,sx=6.7+rnd(k+3)*6.2;
          for(const ry of [.21,1.58])clumps.push({s,lat:x,h:h+sy*.5,sx,sy,ry:ry+.65*rnd(k)});
        }
        if(p>.53)shrub(s+7*d,x,h,3.68+rnd(k)*5,1.87+2.1*rnd(k+9),k);
        if(i%3===1){
          const place=d<0?north+levee(x)+37:south+levee(x)-45;
          const y=waterY+2.11-fr(place).y;
          shrub(place,x,y,4.1+4*p,2.09+2.41*p,k+37);
          if(rnd(k+8)<.42)tree(place+1,x+1,y,3+5*p,k+19);
        }
      }
    }
    batch(new T.PlaneGeometry(),new T.MeshLambertMaterial({map:leaves,side:T.DoubleSide,alphaTest:.43}),clumps,525);
    batch(new T.IcosahedronGeometry(.62),new T.MeshLambertMaterial(),rocks,270);
    // Rice and vegetable plots on the high northern terrace. Their low
    // paths and the irrigation margins remain below the rail sightline.
    const gardens=plainRice(api.M);
    for(const [x1,x2] of [[-348,-9],[61,365]]){
      yilanStrip(api,start,north-84,9,()=>[x1,...[-334,-220,-120,120,220,334].filter(x=>x>x1&&x<x2),x2].map(x=>[x,-6.934]),gardens);
    }
    // Short ridges of crops and windbreaks on the south floodplain,
    // behind the band of silvergrass and clear of the second channel.
    for(let i=-10;i<=10;i++){
      const x=i*22,k=21*i;
      if(x>-18&&x<68)continue;
      const s=south+levee(x)-65,y=waterY+2.05-fr(s).y;
      if(rnd(k+2)>.33){
        const b=lot(s,x,y),tint=[0x728f39,0x92a845,0xa7b052][Math.abs(i)%3];
        b(0,0,.01,29,19,.66,0x9c8052);
        for(let n=-6;n<=6;n++)b(0,n*1.39,.37,28,1.13,.49,tint);
      }
      for(let j=0;j<3;j++){
        const at=s+13+6*rnd(k+j);
        if(rnd(k+j+5)>.49)tree(at,x+j*4,y,4.1+4*rnd(k+4*j),at);
        shrub(at,x+j*4,y,3.9+2*rnd(k+2),2+2*rnd(k+3*j),k);
      }
    }
    // Layered windbreaks follow the levee and break up the view of the
    // terrace. Keep the wide riverbed clear on the inside of the bund.
    for(const d of [-1,1]){
      for(let i=-37;i<=37;i++){
        const k=i+310*d,x=10*i+4*rnd(k);
        if(x>-13&&x<63)continue;
        const at=d>0?south+levee(x)-33:north+levee(x)-62;
        const s=at+4*rnd(k+41),base=d>0?waterY+2.24-fr(s).y:-7.16;
        tree(s,x,base,7+10*rnd(k+7),k);
        shrub(s+6,x,base,4+4*rnd(k+15),3+2*rnd(k+98),k+27);
        if(rnd(k+17)<.48)tree(s+6,x+4,base,7+4*rnd(k+25),k+58);
      }
    }
    const homes=new Map();
    for(const d of [-1,1]){
      for(let i=0;i<56;i++){
        const k=31*i+d,x=d*(24+7*i);
        if(x>0&&x<62)continue;
        const upstream=i%4===1;
        const s=upstream?start+36+78*rnd(k):end-37-108*rnd(k);
        const base=upstream?-7:-3-(end-s)*.012;
        const color=[0xb6b8ae,0xb8a78a,0xd3c2ac,0xd0ccc0,0xbba794][i%5];
        const n=upstream?2:i%3?3:5,h=3.17*n;
        if(!homes.has(n))homes.set(n,[]);
        if(i%3!==1){
          homes.get(n).push({s,lat:x,h:base+h*.5-.28,sx:11,sy:h+.43,sz:14,c:color});
          box(s,x,base+h,11.5,.36,14.7,0xb7b2a1);
          box(s-2,x+2,base+h+.89,5,1.67,6,0x8e8b7d);
          box(s-2,x+2,base+h+1.77,5.7,.25,6.9,i%2?0x3a6a75:0xa86549);
        }
        if(!upstream&&i%3===1)for(let j=0;j<3;j++){
          const at=street+59+17*rnd(k+j);
          tree(at,x+j*6,-5.87,6+6*rnd(k-j+21),k-j);
          shrub(at-3,x+j*6,-5.81,4+3*rnd(k+j),3.5,k+9);
        }
        tree(s-11,x+3,base-.23,7+9*rnd(k+6),k+9);
        if(i%2)tree(s+8,x-3,base-.2,5+6*rnd(k+18),k+32);
      }
      for(let s=to+15;s<end;s+=7.41){
        const k=Math.floor(s)+d,x=d*(12.5+rnd(k)*6);
        const y=-.1-(5.9-3*(s-to)/(end-to))*smooth(8,19,Math.abs(x))-.32;
        shrub(s,x,y,3+rnd(k+9)*3,2.1+rnd(k)*2,k+34);
        if(rnd(k+5)>.4)tree(s,x,y,6+rnd(k+8)*6,k+6);
      }
      for(let s=start+6;s<north-68;s+=11){
        const x=d<0?-9-rnd(s+41)*9:15+rnd(s)*6;
        if(rnd(s+9)>.36)tree(s,x,-7.15,6+rnd(s+15)*8,s);
        shrub(s+5,x+2,-7.18,5,2.26+rnd(s),s+45);
      }
    }
    for(let i=0;i<11;i++)tree(end-7+rnd(i)*6,road-16+i*3,-3.28,7+6*rnd(i+2),i+332);
    for(const [n,list] of homes)batch(new T.BoxGeometry(),facade(n),list,760,true);
  }
  banks();
  yilanPools(api,pools);flush();
}
