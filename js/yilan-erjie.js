'use strict';
// Southbound, west is +x. References for the view from the two platforms
// and from the footbridges, including the old freight sidings:
// https://jp-shitman.blogspot.com/2013/08/blog-post_8.html
// https://jp-shitman.blogspot.com/2013/08/blog-post_7.html
// https://journey.tw/y-zhongli-station/
function yilanErjie(api){
  const {T,M,tree,shrub,ribbon,box,scene,tex,batch,facade}=api;
  const {lot,flush}=touristLots(api),pools=[];
  const stone=0x918e82,cream=0xdcd8c6,iron=0x525857,dark=0x292c28,glass=0x485957;
  const tile=0x4b5256,wood=0x594635,brick=0x944b36,white=0xf1ebd6;
  // A gable, fascia and slightly proud ridge. Keep all the trim on the
  // building tangent, including at the beginning of the curve into Erjie.
  function roof(f,a,len,w,y,rise,color,wall,trim=iron){
    const slope=Math.atan2(rise,w/2),half=w/2+.5;
    for(let j=0;j<8;j++)f(a,0,y+rise*(j+.5)/8,len,w*(1-(j+.3)/8),rise/8+.015,wall);
    for(const d of [-1,1]){
      f(a,d*half/2,y+rise*(1-half/w),len+1,half/Math.cos(slope)+.05,.22,color,'box',-d*slope);
      f(a,d*half,y-rise/w,len+1,.17,.24,trim);
      for(const e of [-1,1])f.bar([a+e*(len/2+.42),d*half,y-rise/w],[a+e*(len/2+.42),0,y+rise],.26,trim);
    }
    f(a,0,y+rise+.11,len+1.36,.34,.23,trim);
  }
  function screen(s,x,h,w,t,paint,side=-Math.sign(x)){
    const map=w<t?tex(128,512,paint):tex(768,128,paint);
    const mesh=new T.Mesh(new T.PlaneGeometry(w,t),new T.MeshLambertMaterial({map,alphaTest:.35,emissiveMap:map,emissive:0x232321}));
    mesh.position.copy(lot(s,x).point(0,0,h));
    mesh.rotation.y=-fr(s).th+side*Math.PI/2;
    mesh.receiveShadow=true;scene.add(mesh);R3x.yilanTiles.push([mesh,s,s]);
  }
  function yard(){
    // Low aggregate piles on both sides of the approach. Keep the
    // loading apron clear of the outermost track and the switch ladder.
    for(const [d,x] of [[-1,14],[1,26]]){
      ribbon(5503,5694,7,[[d*x,.02],[d*(x+29),.02]],M.concrete);
      for(let j=0;j<12;j++){
        const s=5518+j*14,k=s*d;
        if(j===6||d===1&&j>9)continue;
        const f=lot(s,d*(x+13+rnd(k)*7)),gray=[0x877f70,0x777970,0xa39c8b][j%3];
        for(let i=-2;i<=2;i++)f(i*2.2,rnd(k+i)*4-2,.3,10+rnd(i+k)*6,12+rnd(i+k+20)*6,
          4+7*rnd(k+5)-Math.abs(i)*1.2,gray,'rock',.2*i,0,i*.45);
      }
      const f=lot(5598,d*(x+4));
      f(0,0,.63,8,2.48,.63,iron);
      f(-.95,0,1.67,5.96,2.55,1.51,0x586d6d);
      for(let j=-3;j<=3;j++)f(j*.84-1,0,1.65,.11,2.67,1.55,0x788483);
      f(3.06,0,1.59,1.92,2.55,1.86,0xe0af35);
      f(3.06,0,2.19,1.95,2.56,.77,glass);
      f(3.06,0,2.66,2.1,2.63,.18,0xe0af35);
      for(const z of [-1,1])for(const a of [-3.1,-1.91,3])f(a,z*1.13,.54,1.06,1.06,.31,dark,'round',Math.PI/2);
      for(let q=5409;q<5690;q+=15)tree(q,d*(x+35+rnd(q)*4),southLevel(q)-.14,7+rnd(q+d)*6,q*d);
    }
    // Louvered concrete storehouse, blue roller doors.
    const w=lot(5704,30.1);
    w(0,0,2.97,58,13,6.29,0x736f63);
    w(0,0,6.16,59,14,.23,iron);
    for(let k=-6;k<=6;k++){
      const a=k*4.46;
      w(a+2.22,-6.51,3,.17,.29,6.19,stone);
      if(Math.abs(k)===4){
        w(a,-6.62,1.75,3.4,.2,3.47,0x486879);
        for(let j=1;j<=11;j++)w(a,-6.76,j*.3,3.43,.08,.06,0x72919a);
        w(a,-7,3.66,4.2,1.45,.26,stone);
      }else{
        w(a,-6.52,4.65,2.87,.1,1.2,dark);
        for(const y of [4.26,4.58,4.9])w(a,-6.66,y,2.92,.29,.085,iron,'box',.31);
      }
    }
  }
  function station(){
    const f=lot(5772,31),red=0xba3734;
    ribbon(5738,5814,5,[[19.4,.041],[46,.041]],M.concrete);
    f(0,0,.15,28,14.8,.31,0xb3aea1);
    f(0,0,2.4,24,9.6,4.8,0x999993);
    // Fine red sheet-metal edging above the deep concrete arcade.
    for(const [y,l,w] of [[3.94,27.1,14.35],[5.33,24.7,10.27]]){
      f(0,0,y,l,w,.45,0xaeaaa1);
      f(0,0,y+.3,l+.06,w+.1,.23,red);
      f(0,0,y+.43,l+.18,w+.27,.09,0xda5141);
    }
    f(0,0,4.86,24.2,9.83,.76,0x898681);
    for(const d of [-1,1]){
      f(0,d*4.84,1.74,3.56,.15,3.21,dark);
      for(const a of [-10,-6.8,-3.6,3.6,6.8,10]){
        f(a,d*4.87,2.2,2.43,.21,2.06,cream);
        f(a,d*5,2.19,2.28,.12,1.87,glass,'arch');
        for(const j of [-1,0,1])f(a+j*.57,d*5.09,2.2,.064,.07,1.9,stone);
        f(a,d*5.09,2.72,2.37,.08,.084,cream);
      }
      for(let j=-3;j<=3;j++){
        const a=j*3.76;
        f(a+1.89,6.47*d,1.99,.43,.43,3.55,stone);
        f(a,6.11*d,3.66,1.79,.22,.08,0xffefc6,'arch');
      }
      f(-13.15,6.47*d,1.99,.43,.43,3.55,stone);
      pools.push([5772,31+d*6.45,24,9,.32]);
    }
    // The four enamel plates stand over the street entrance. The smaller
    // bilingual board under the canopy faces the train.
    for(let j=0;j<4;j++){
      const a=(j-1.5)*2.28;
      f(a,4.72,6.1,.1,.12,1.22,iron);
      f(a,4.72,6.68,1.16,.21,1.12,0x21457d);
    }
    screen(5772,35.84,6.68,8,1.12,ctx=>{
      ctx.fillStyle='#ffebb2';ctx.font='bold 112px sans-serif';ctx.textAlign='center';
      for(let j=0;j<4;j++)ctx.fillText('二結車站'[j],384+(j-1.5)*218.88,103,102);
    },1);
    f.board(0,-7.25,3.91,5.67,.86,'二結　Erjie','#274872','#fbebba');
    // Weather cover from ticket gate to the west stairs.
    f(-9.5,-8.66,3.57,20.9,2.9,.14,0x719f93);
    for(let j=0;j<6;j++)f(-.27-j*3.74,-7.49,1.79,.14,.14,3.57,iron);
    for(const a of [-19,19,30,52,78,91])tree(5772+a,37.68,0,5.2+3*rnd(a),a+138);
  }
  // Lanyang Museum, two rows of five bins, shared central monitor,
  // three-storey rice mill to the north and low office to the south.
  // https://www.lym.gov.tw/ch/collection/epaper/epaper-detail/Page1760000762244/
  function granary(){
    const f=lot(5771,-27),ochre=0x9b896d;
    ribbon(5726,5834,6,[[-39,.03],[-10,.03]],M.grass,{u:.11,v:.11});
    f(0,0,3.1,30,14,6.45,ochre);
    roof(f,0,30,14,6.32,3.06,0x7c8080,ochre,tile);
    f(0,0,9.48,29,2.37,1.47,dark);
    roof(f,0,29,2.4,10.14,.46,tile,wood);
    for(const d of [-1,1]){
      for(let j=-10;j<=10;j++)f(j*1.4,d*1.21,9.48,.18,.17,1.39,wood);
      for(let i=-2;i<=2;i++){
        const a=i*5.87;
        f(a,d*7.04,2.23,2.08,.18,3.39,wood);
        f(a,d*7.17,3.16,1.92,.1,1.14,dark);
        f(a,d*7.24,3.14,.08,.07,1.18,ochre);
        f(a,d*7.19,4.12,2.43,.49,.21,stone);
        f(a+2.77,d*7.15,3.1,.11,.14,6.15,0x686962);
        for(const h of [.49,5.77])f(a+1.86,d*7.05,h,.48,.14,.31,dark);
      }
      for(let i=-13;i<=13;i++)f(i*1.1,d*3.76,7.91,.064,8.22,.08,0x586065,'box',-d*.412);
    }
    f(-21,0,5.3,11.97,13.6,10.93,0x857663);
    roof(f,-21,12,13.6,10.76,2.55,0x767679,ochre,iron);
    // Mottled plaster, voussoirs and a damp course on the mill end.
    // The two walls share the same map and remain behind the timber sash.
    const render=tex(384,384,(c,w,h)=>{
      c.fillStyle='#94826a';c.fillRect(0,0,w,h);
      for(let i=0;i<2700;i++){
        const x=w*rnd(i+113),y=h*rnd(i+98);
        const size=1+21*rnd(i+381)**4;
        c.fillStyle=i%3?'#544b3c10':'#e5e0ca1e';
        c.fillRect(x,y,size,size*rnd(i+77));
        if(i<270)c.fillRect(x,0,size*.55,h*.35*rnd(i+33));
      }
      for(let i=0;i<36;i++){
        c.fillStyle='#2927220c';c.fillRect(0,h-i*1.82,w,i*1.82);
      }
    });
    const plaster=new T.MeshLambertMaterial({map:render});
    for(const [a,x,span,angle] of [[-27.01,0,13.61,0],[-21,-6.82,11.94,Math.PI/2]]){
      const panel=new T.Mesh(new T.PlaneGeometry(span,10.57),plaster);
      panel.position.copy(f.point(a,x,5.33));panel.rotation.y=angle-fr(5771).th;
      panel.receiveShadow=true;scene.add(panel);R3x.yilanTiles.push([panel,5743,5756]);
    }
    for(const d of [-1,1]){
      // Raised gable parapet and the arched upper window on the north end.
      f.bar([-27,d*7.08,10.82],[-27,0,13.65],.48,stone);
      f(-27,d*7,11,.46,.57,.87,iron);
      f(-27.07,d*3.61,4.87,.19,1.54,5.37,wood);
      for(const h of [2.6,6.26,9.14])for(const a of [-23.7,-18.3]){
        f(a,d*6.85,h,1.78,.16,1.72,wood);
        f(a,d*6.96,h,1.59,.09,1.53,glass);
        for(const m of [-.28,.28]){
          f(a+m,d*7.01,h,.062,.09,1.59,wood);
          f(a,d*7.01,h+m,1.64,.09,.059,wood);
        }
      }
    }
    for(let i=-7;i<=7;i++){
      const h=1.27+Math.sqrt(1-(i/7)**2)*1.52;
      f(-27.06,i*.235,9.4+h/2,.16,.24,h,i%3?dark:wood);
    }
    for(let j=0;j<15;j++){
      const t=(j+.5)*Math.PI/15;
      f(-27.17,1.73*Math.cos(t),10.71+1.68*Math.sin(t),.23,.369,.29,stone,'box',t+Math.PI/2);
    }
    f(-27.2,0,9.33,.34,3.83,.2,stone);
    f(-29,-12,2.98,1.12,.22,3.94,wood);
    for(const d of [-1,1])f(-29+.52*d,-12,2.43,.09,.26,4.91,wood);
    screen(5742,-14.86,2.98,.94,3.73,(c,w,h)=>{
      c.fillStyle='#f4ecd4';c.fillRect(0,0,w,h);
      c.fillStyle='#493a2d';c.textAlign='center';c.font='bold 109px serif';
      for(let j=0;j<4;j++)c.fillText('二結穀倉'[j],w/2,102+j*128);
    });
    f(21,0,2.73,11.96,13.3,5.75,cream);
    f(21,0,.58,12.14,13.52,1.33,stone);
    roof(f,21,12,13.3,5.61,1.6,tile,cream);
    for(const d of [-1,1]){
      f(21,d*6.69,3.14,2.22,.19,4.13,wood);
      f(21,d*7.23,5.13,3.62,1.61,.28,stone);
      for(let i=0;i<=3;i++)f(21,d*6.94,5.21+i*.35,3.91-i*.52,.47,.41,0xb9ab94);
      for(const a of [16.7,18.03,23.97,25.3])f(a,d*6.71,3.19,.94,.19,2.87,wood);
    }
    f.board(21,-7.26,5.68,3.9,.85,'二結穀倉','#4e4438','#ffefc3');
    // Pale blue carriage-shaped annex and weathered picket fence.
    f(16,-11,.41,13,3.11,.54,stone);
    f(16,-11,1.91,12.84,2.96,2.61,0x6c9eb9);
    for(let i=-4;i<=4;i++)f(16+i*1.27,-12.49,2.14,.91,.16,1.47,glass);
    for(let i=-2;i<=2;i++)f(16,-11+i*.61,3.5-i*i*.088,13.04,.73,.16,0x989c9e,'box',-i*.29);
    for(let i=-58;i<=58;i++)f(i*.58,-16.11,.96,.27,.16,1.92,0x988e7d);
    for(const h of [.5,1.33])f(0,-15.97,h,68,.16,.13,stone);
    for(const a of [-33,-24,-15,-9,-2,5,29]){
      tree(5771+a,-14.83,.07,4.4+rnd(a)*2.5,a+50);
      shrub(5771+a+2,-13.01,.06,3.8,1.46,a+246);
    }
    pools.push([5792,-18,15,8,.087]);
  }
  function zhongli(){
    // The old tile sign reads right to left. Closed shutters and barred
    // windows face the track. The present entrance is at the footbridge.
    const s=6940,f=lot(s,-10);
    f(0,0,1.89,19,7,4.02,0xbda888);
    f(0,0,3.68,20.09,8.45,.37,cream);
    f(0,0,3.99,20.12,8.49,.27,dark);
    f(0,0,4.39,20.3,8.76,.67,0xd1c3a2);
    screen(s,-5.596,4.39,6.6,.66,(ctx,w,h)=>{
      ctx.fillStyle='#d1c3a2';ctx.fillRect(0,0,w,h);
      ctx.fillStyle='#372f29';ctx.textAlign='center';ctx.font='900 117px sans-serif';
      ctx.fillText('站 車 里 中',w/2,105);
      ctx.fillStyle='#b09f83aa';
      for(let j=0;j<w;j+=8)ctx.fillRect(j,0,1,h);
      for(let j=0;j<h;j+=16)ctx.fillRect(0,j,w,2);
    });
    f(0,-3.52,1.34,18.94,.08,2.63,0xddd0b1);
    for(const j of [-2,5.55])f(j,-3.59,1.24,1.68,.19,2.62,wood);
    for(const a of [-6.94,-4.12,1.4,4]){
      f(a,-3.55,1.99,1.71,.18,2.17,0x7c6449);
      f(a,-3.7,1.99,1.53,.16,2,Math.abs(a)<2?dark:0xa09a86);
      for(let j=-3;j<=3;j++)f(a+j*.21,-3.82,1.99,.039,.06,2.05,wood);
    }
    f(7.27,-3.59,2.71,2.64,.1,.69,dark);
    for(let j=-3;j<=3;j++)for(const d of [-1,1])
      f(7.27+j*.36,-3.69,2.71,.073,.08,.77,cream,'box',0,d*.47);
    screen(s+7.92,-6.409,1.68,2.97,.62,(ctx,w,h)=>{
      ctx.fillStyle='#ddd0b1';ctx.fillRect(0,0,w,h);
      ctx.fillStyle='#993a28';ctx.textAlign='center';ctx.font='bold 100px sans-serif';
      ctx.fillText('嚴禁跨越軌道',w/2,98);
    });
    for(const [a,b] of [[6810,6930],[6950,6971],[7004,7165]]){
      ribbon(a,b,8,[[-7,.02],[-7,1.71],[-6.78,1.71],[-6.78,.02]],M.concrete,{caps:true});
      for(let q=a+2;q<b;q+=4.8){
        const p=lot(q,-6.91);
        p(0,0,1.73,4.82,.33,.16,brick);
        p(-2.39,0,.85,.31,.41,1.87,stone);
        for(const d of [-1,1])for(const e of [-1,1])
          p(d*.61,0,.91+.22*e,1.33,.27,.16,brick,'box',0,-d*e*.34);
      }
    }
    ribbon(6963,7004,5,[[-16.81,.068],[-5.33,.068]],M.concrete);
    for(let i=-1;i<=1;i++){
      f(37+1.52*i,3.7,.72,.23,.36,1.41,0x557482);
      f(37+1.52*i,3.7,1.28,.34,.52,.18,0xfbcd4c,'box',.28);
    }
    pools.push([6979,-12,17,11,.089]);
  }
  function mill(){
    // The abandoned siding terminates before Zhongxing Road. Long
    // stacks of spare rail and grass separate the stores from the main.
    for(const x of [16,20.3]){
      const a=x===16?6755:7005,b=7151;
      for(const edge of [-.5335,.5335]){
        const u=x+edge;
        ribbon(a,b,5,[[u-.07,.11],[u-.04,.25],[u+.04,.25],[u+.07,.11]],M.rust,{caps:true});
      }
      for(let q=a;q<b;q+=1.03)box(q,x,.055,2.16,.134,.21,0x665342);
      for(let q=a;q<b;q+=4.7)if(rnd(q)>.41)shrub(q,x+1.52,.01,1.2,.18+rnd(q+4)*.66,q+4);
    }
    for(const q of [6802,6841,7071]){
      const x=q>7000?25:21;
      for(let i=0;i<8;i++)box(q,x,.13+i*.174,3.05-.22*i,.16,31,0x824836);
    }
    for(const [s,h] of [[6907,10.73],[6961,5.27]]){
      const f=lot(s,32);
      f(0,0,h/2,53.87,17,h,0x655e53);
      f(0,0,2.3,53.94,17.18,4.79,0xdddcd3);
      f(0,-9.58,.22,54.03,2.69,.57,stone);
      f(0,-9.54,4.78,54.12,3.18,.25,iron);
      roof(f,0,54,17,h,1.62,iron,0x736c5f);
      if(h>8)f(0,-8.56,9.33,53,.19,1.26,0x373a37);
      for(let j=-5;j<=5;j++){
        const a=j*4.79;
        f(a,-8.61,h/2,.28,.36,h,stone);
        f.bar([a,-8.73,3.53],[a,-10.84,4.71],.103,iron);
        if(j%3===0)f(a+1.92,-8.69,2.34,3.34,.18,3.71,0x839494);
        if(h>8)for(let i=-3;i<=3;i++)f(a+i*.67,-8.73,9.31,.13,.12,1.35,stone);
      }
    }
    // Boiler house, flue, open concrete bays and a roofless industrial ruin.
    // https://www.mirrormedia.mg/story/20200805tour001
    const c=lot(6930,58);
    c(0,0,19,5.4,5.4,38,0xb9b7a8,'taper');
    for(let j=0;j<8;j++)c(0,0,3+j*4.86,5.46-.256*j,5.46-.256*j,.18,stone,'round');
    for(const d of [-1,1])c.bar([d*.37,-2.82,0],[d*.37,-1.81,38],.075,iron);
    for(let j=1;j<=84;j++)c(0,-2.82+j*.012,j*.45,.82,.09,.064,iron);
    c(0,0,36.6,4.98,4.98,.29,iron,'round');
    for(let j=0;j<12;j++){
      const t=j*Math.PI/6;
      c(Math.sin(t)*2.33,Math.cos(t)*2.33,37.1,.08,.08,1.14,iron);
      c(Math.sin(t)*2.33,Math.cos(t)*2.33,37.63,1.29,.08,.09,iron,'box',0,0,t);
    }
    c(24,0,8.54,34,18,17.35,0x878278);
    roof(c,24,34,18,17.2,3.17,iron,stone);
    for(let j=-7;j<=7;j++){
      const a=-44+j*4.18;
      for(const d of [-1,1])c(a,d*8,8,.64,.65,16,stone);
      c(a,0,15.94,.42,16.4,.57,stone);
      if(j%3===0)tree(6930+a,59,0,9+rnd(a+33)*6,a+75);
      if(j%2===0)for(const h of [4,9,14]){
        c(24+j*2.09,-9.06,h,3.12,.17,3.3,dark);
        c(24+j*2.09,-9.17,h,.13,.14,3.46,stone);
      }
    }
    for(const h of [4.3,8.3,12.3,16.06])for(const d of [-1,1])c(-44,d*8,h,59,.63,.73,stone);
    for(let q=6630;q<7142;q+=9){
      if(q>6852&&q<7008)continue;
      tree(q,31+rnd(q)*5,.02,7+7*rnd(q+82),q);
      shrub(q+1,28,.09,4.54,2.06,q+2);
    }
  }
  // TRA bridge inventory, row 69, 四結溪, prestressed concrete, 22.2 m.
  // https://www.railway.gov.tw/tra-tip-web/tip/file/b805e746-9353-412c-8551-234566fc4a83#page=141
  function sijie(){
    const mid=77872-71300,half=11.1,a=mid-half,b=mid+half;
    const waterY=fr(mid).y-3.75,water=yilanRiverMaterial(T,tex);
    water.side=T.DoubleSide;
    const bank=new T.MeshLambertMaterial({color:0x7e9058,side:T.DoubleSide});
    const section=[-600,-300,-180,-90,-50,-30,-12,0,12,30,50,90,180,300,600];
    // The two strips share an absolute waterline through the grade.
    yilanStrip(api,6550,6594,1,(s,h)=>section.map(x=>{
      const run=Math.abs(s-mid)-Math.sin(x*.049)*.61;
      const slope=smooth(6.4,11.1,run);
      return [x,(1-slope)*(waterY-h-.46)-.1*slope];
    }),bank);
    yilanStrip(api,a,b,2,(_,h)=>section.map(x=>[x,waterY-h]),water,.055);
    for(const d of [-1,1]){
      for(let k=-44;k<=44;k++){
        const x=k*3.1;
        if((x>-25&&x<-15)||(x>-6&&x<10))continue;
        const seed=633+k*d;
        shrub(mid+d*(12.57+rnd(seed)*3),x,-.13,1.76+rnd(k),.81+1.72*rnd(seed+1),seed);
        if(rnd(seed-77)>.56)tree(mid+d*17.55,x,-.23,5.5+rnd(seed+2)*5.6,seed+10);
        if(rnd(seed+7)>.42){
          const q=mid+d*(7.36+Math.sin(x*.049)*.61);
          box(q,x,waterY-fr(q).y-.16,2.45,.76,1.16,0x79755f,0,.21*d);
          shrub(q+.57*d,x-.78,waterY-fr(q).y-.09,.87,1.35,seed+78);
        }
      }
    }
    // Two independent decks, the road tucked to the east. Keep the
    // rail deck slightly below the renderer's continuous ballast bed.
    for(const [x,w,road] of [[2.1,5.94,false],[-20,3.96,true]]){
      const h=road?.036:-.039;
      ribbon(a,b,2,[[x-w,h],[x+w,h],[x+w,h-.42],[x-w,h-.42]],M.concrete,{closed:true,caps:true,cast:true});
      for(const d of [-1,1]){
        const edge=x+d*(w-.14);
        const beam=x+d*(road?2.57:2.1);
        ribbon(a,b,3,[[beam-1.32,h-.42],[beam+1.32,h-.42],[beam+.87,-1.48],[beam-.87,-1.48]],
          M.gray,{caps:true,closed:true,cast:true});
        box(mid+half*d,x,-2.11,2*w+.47,3.95,1.23,stone);
        box(mid,edge,.17,.29,.42,22.72,0xa5a494);
        const c=road?cream:0x648679;
        for(const y of [.68,1.11])box(mid,edge,y,.1,.085,22.4,c);
        for(let j=-10;j<=10;j++)box(mid+j*1.1,edge,.75,.093,.89,.101,c);
      }
    }
    ribbon(6550,6594,3,[[-23.53,.056],[-16.47,.056]],M.asphalt);
    for(const x of [-23.28,-16.72])ribbon(6550,6594,3,[[x-.06,.068],[x+.06,.068]],M.white);
    for(let i=-2;i<=2;i++)box(mid+i*8,-20,.068,.136,.022,3.57,0xf5cb6d);
  }
  function streets(){
    // Tie into the same eight-metre decks used by the operating barriers.
    for(const s of [5894,7176])for(const d of [-1,1]){
      ribbon(s-4,s+4,2,[[22*d,.06],[96*d,.06]],M.asphalt);
      for(let j=28;j<93;j+=7)box(s,j*d,.076,3,.017,.15,0xe8c770);
      for(const z of [-1,1])for(let k=0;k<4;k++){
        const x=d*(49+k*13);
        tree(s+z*6.53,x,0,5+4*rnd(x+z),x+z);
        box(s+z*3.67,x,.075,13,.013,.14,white);
      }
    }
    function road(a,b,x,w,lanes){
      ribbon(a,b,7,[[x-w,.056],[x+w,.056]],M.asphalt);
      for(const d of [-1,1]){
        const xx=x+d*(w-.25);
        ribbon(a,b,7,[[xx-.06,.068],[xx+.06,.068]],M.white);
      }
      if(lanes)for(let q=a+4;q<b-3;q+=8)box(q,x,.068,.136,.022,3.57,0xf5cb6d);
      for(let q=a+7;q<b-3;q+=36){
        const p=lot(q,x);
        p(0,w+.29,3.23,.16,.16,6.61,stone,'round');
        for(let i=0;i<5;i++)p(0,w+.29,.27+i*.33,.19,.19,.32,i%2?dark:0xe3b448,'round');
        p.bar([0,w+.29,5.89],[0,w-1.03,6.83],.114,stone);
        p(0,w-1.37,6.86,.37,.88,.16,0xffe3bb,'arch');
        pools.push([q,x,13,12,.094,0xffcd8b]);
        if(q>5900&&Math.abs(q-6980)>59)tree(q+2,x-w-1.96,0,5.8+rnd(q)*4,q+15);
      }
    }
    road(5741,5890,42,3,false);
    road(5720,5890,-39.3,3,false);
    // The Sijie span joins the road segments on either bank.
    road(5898,6550,-20,3.53,true);
    road(6594,7172,-20,3.53,true);
    road(7180,7250,-51,6,true);
    const groups=new Map();
    function house(s,x,w,depth,n){
      if(!groups.has(n))groups.set(n,[]);
      const f=lot(s,x),h=n*3.23;
      groups.get(n).push({s,lat:x,h:h/2-.14,sx:depth,sy:h+.28,sz:w,c:[0xc5b8a0,0xd3d5cf,0xbaa393,0xd7c9b5][s%4]});
      f(0,0,h,w+.39,depth+.52,.31,stone);
      if(n===2){
        roof(f,0,w,depth,h,1.47,s%3?0x718185:0x865a47,stone);
        f(0,-depth*.5,1.71,w*.37,.14,3.31,iron);
      }else{
        f(-2,1,h+.89,3.89,4.83,1.68,0xbaad97);
        f(-2,1,h+1.78,4.23,5.16,.23,iron);
        f(2,1,h+1.04,1.59,1.59,1.88,0xb1b9b5,'round');
      }
      f(0,-depth*.5-1.06,3.11,w+1,2.24,.14,s%3?0x466e71:0xa4543d,'box',.16);
      for(const z of [-1,1])f(z*w*.45,-depth*.5-1.97,1.46,.17,.17,2.91,stone);
    }
    for(const s of [5745,5762,5803,5821,5841,5876]){
      house(s,56,13.8,12,3);
      if(s>5790)house(s,-55,12.9,13,2);
    }
    for(let s=5913;s<7245;s+=23){
      if(Math.abs(s-6572)<35||Math.abs(s-7176)<18)continue;
      for(const d of [-1,1]){
        if(d>0&&s>6680&&s<7176)continue;
        const k=d*s;
        const x=d<0&&s>7176?-34:d*(39+13*rnd(k+42));
        if(s<5970||s>7160||rnd(k)>.56)house(s,x,16+3*rnd(k+71),16,rnd(k-35)>.25?2:3);
        if(s>7159&&s<7192)continue;
        tree(s-4,d*(27+2*rnd(k)),0,6+5*rnd(k+30),k+21);
        if(s<6780||s>7180){
          const edge=d<0?-10.5:16.3;
          if(rnd(k+31)>.33)tree(s+2,edge,-.1,5+rnd(k+9)*5,k);
          for(let j=-2;j<=2;j++)shrub(s+j*3.37,edge-.44*d,0,3.07,.53+1.61*rnd(k-j),k+j*5);
        }
      }
    }
    const g=new T.BoxGeometry();
    for(const [floor,rows] of groups)batch(g,facade(floor),rows,420,true);
  }
  yard();station();granary();streets();sijie();zhongli();mill();
  flush();yilanPools(api,pools);
}
