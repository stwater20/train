'use strict';
// North-Link stations looking south. The operating roads and the
// equipment clearances are shared with north-track.js. Reference plates
// https://www.railway.gov.tw/tra-tip-web/tip/file/e90150be-2093-4a89-ae93-afa34da7d7ed#page=22
// https://jp-shitman.blogspot.com/2013/07/blog-post_30.html
// https://jp-shitman.blogspot.com/2013/07/blog-post_29.html
// https://sshrimptrips.com/article1639/
// Platform lengths, cross sections and the depth of the Dong'ao terrace
// are fitted to the route's local terrain and stopping marks.
function northStation(api,st,sign,pools){
  const {T,M,batch,tex,ribbon,tree,shrub,box}=api;
  const {lot,flush}=touristLots(api),pi=Math.PI;
  const yong=st.name==='永樂',dong=st.name==='東澳',last=st.name==='南澳';
  const heren=st.name==='和仁',chongde=st.name==='崇德';
  const huabei=VALLEY||(ROUTE.journey?.id==='northHualien'&&!chongde);
  const south=(ROUTE.journey?.id==='northHeping'&&!last)||st.name==='和平',hanben=st.name==='漢本',wuta=st.name==='武塔';
  const a=platformEntry(st),b=platformEnd(st),mid=yong?5088:dong?10776:st.pos-117;
  const ivory=0xeee8d9,milk=0xfbf7ed,ash=0xb8b4a9,gray=0x908b80,steel=0x536267;
  const ink=0x233339,glass=0x38565f,teal=0x507078,ruby=0xb74437,blue=0x254e7b;
  const gold=0xeaae3c,bulb=0xffefc8,sides=[-1,1];
  const paint=color=>new T.MeshLambertMaterial({color,side:T.DoubleSide});
  const cement=paint(0xaaa89f),roof=paint(yong?0xb9c0b4:dong?0xc9bf9e:hanben?0x8a9b93:south?0xb6b3a2:0xb6a497);
  const floor=paint(heren||chongde||huabei?0x9b9892:0xe4e1d7),letters=[],pillars=[];
  floor.map=tex(256,256,(c,w,h)=>{
    c.fillStyle='#b1a99c';c.fillRect(0,0,w,h);
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      c.fillStyle=['#ece9dd','#e7e2d8','#ebe5df','#ede8dc'][(3*i+7*j)%4];
      c.fillRect(i*32,j*32,31,31);
    }
    for(let i=0;i<1200;i++){
      c.fillStyle=i%2?'#615e551f':'#fff4e855';c.fillRect(rnd(i)*256,rnd(i+67)*256,1,2.5);
    }
  },true);
  function lit(map){
    const mat=new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x454545,alphaTest:.3});
    if(huabei)mat.onBeforeRender=()=>mat.emissive.setHex(ENV.night?0xd2cabd:0x454545);
    return mat;
  }
  function panel(s,x,y,w,h,d,draw){
    const map=tex(1024,256,draw);
    batch(new T.PlaneGeometry(w,h),lit(map),[{s,lat:x,h:y,ry:d*pi/2}],490);
  }
  function facadeName(s,x,y,w,h,d){
    panel(s,x,y,w,h,d,(c,W,H)=>{
      const title=st.name+'車站';
      c.textBaseline='middle';c.textAlign='center';
      if(dong){
        c.fillStyle='#f4eddf';c.shadowBlur=7;c.shadowColor='#263337';c.shadowOffsetY=5;
        c.font='900 147px sans-serif';c.fillText('東　澳　車　站',W/2,100,W-20);
        c.font='bold 69px sans-serif';c.fillText("Dong'ao Station",W/2,215,780);
      }else{
        const step=yong?177:186;
        for(let i=0;i<4;i++){
          const u=10+step*i;
          c.fillStyle='#eeeade';c.fillRect(u,20,step-(yong?25:9),216);
          c.fillStyle='#224583';c.font='900 155px sans-serif';
          c.fillText(title[i],u+step/2-(yong?12:5),133,step-30);
        }
        const start=13+4*step;
        c.fillStyle='#eeeade';c.fillRect(start,20,W-start-10,216);
        c.fillStyle='#224583';c.font='bold 81px sans-serif';
        c.fillText(st.en,(start+W)/2,90,W-start-24);
        c.font='bold 59px sans-serif';c.fillText('Station',(start+W)/2,177,W-start-24);
      }
    });
  }
  function lamp(s,x,y,large=false){
    const f=lot(s,0,y),h=large?7.41:5.17;
    f(0,x,h/2,.137,.137,h,steel,'round');
    for(const d of sides){
      f.bar([0,x,h-.63],[0,x+d*.97,h+.12],.093,steel);
      f(0,x+d*1.12,h+.08,.38,.88,.17,bulb,'arch');
    }
    pools.push([s,x,15,12,y+.05,0xffde99]);
  }
  function rail(s,t,x,h=PT){
    for(const y of [.38,.76,1.14])ribbon(s,t,6,[[x-.036,h+y],[x+.036,h+y],[x+.036,h+y+.073],[x-.036,h+y+.073]],M.post,{closed:true});
    for(let q=s;q<t;q+=2.55)box(q,x,h+.6,.095,1.2,.095,steel);
  }
  function board(q,x){
    const f=lot(q,0,PT);
    f(0,x,1.95,3.16,.15,1.35,steel);
    for(const d of sides){
      f(d*1.31,x,.66,.077,.081,1.33,steel);
      letters.push({s:q,lat:x+d*.083,h:PT+1.95,ry:d*pi/2});
    }
  }
  function benches(s,x){
    const f=lot(s,0,PT);
    for(const e of sides){
      f(e*.89,x,.22,.12,.93,.44,steel);
      for(let i=-2;i<=2;i++){
        const z=i*.579,tone=last?0x599ba8:dong?0x6c9786:0x417694;
        f(z,x+e*.29,.49,.54,.53,.109,tone);
        f(z,x+e*.07,.75,.54,.112,.55,tone,'box',e*.117);
      }
    }
  }
  // The stairwells at Dong'ao and Nan'ao are below rail level. A dark
  // opening, raised upstand and a flight inside hide the flat ground.
  function underpass(s,x){
    const f=lot(s,0,PT);
    f(0,x,.035,10.74,2.73,.068,ink);
    f(1.9,x,1.19,6.7,2.66,2.36,0x525852);
    f(1.9,x,2.48,7.2,2.91,.24,ash);
    for(const d of sides){
      f(1.9,x+d*1.32,1.3,6.87,.172,2.53,ivory);
      f(-3.41,x+d*1.27,.42,4.08,.23,.87,ash);
      f(-3.41,x+d*1.27,.96,4.19,.13,.13,steel);
      f(-1.45,x+d*1.28,1.44,.21,.21,2.8,ivory);
      f(.74,x+d*1.421,1.27,2.27,.08,1.82,teal);
      f(3.36,x+d*1.428,1.27,2.35,.08,1.82,teal);
    }
    f(-1.57,x,2.33,.171,2.57,.36,gold);
    f(-1.46,x,2.09,.13,2.1,.067,bulb,'arch');
    for(let i=0;i<7;i++)f(-4.88+i*.39,x,.096,.16,2.22,.058,0x88847a);
    pools.push([s-3.1,x,5,4.75,PT+.135,0xffdfa6]);
  }
  function platform(side,plan){
    const west=side===1,shore=yong&&!west;
    const start=plan?.start??a+(dong&&west?21:0),end=plan?.end??b+(dong&&west?21:0);
    const left=plan?.left??(hanben?1.72:west?(yong?10.12:5.92):shore?-8:heren?-12.28:-9.48);
    const right=plan?.right??(hanben?9.48:west?(yong?17.88:13.68):-1.72),x=(left+right)/2;
    ribbon(start,end,3,[[left+.19,-.1],[left+.19,PT-.22],[right-.19,PT-.22],[right-.19,-.1]],cement,{caps:true});
    ribbon(start,end,3,[[left,PT-.23],[left,PT],[right,PT],[right,PT-.23]],floor,{u:.25,v:.25,caps:true});
    for(const d of sides){
      if(plan?.side&&d===(plan.wall??-1))continue;
      if(d<0&&shore){
        rail(start,mid-25,left+.23);rail(mid+25,end,left+.23);continue;
      }
      const edge=d<0?left:right;
      ribbon(start,end,3,[[edge,PT+.008],[edge-.17*d,PT+.008]],M.white);
      ribbon(start,end,3,[[edge-.41*d,PT+.012],[edge-.71*d,PT+.012]],M.tact,{u:4,v:5});
      for(let q=start+.7;q<end;q+=5.7){
        box(q,edge-d*.84,PT+.018,.17,.023,.111,ruby);
        box(q,edge-d*.095,PT/2,.24,PT-.19,.26,0x9e968a);
      }
    }
    if(plan)return;
    // Heren's dispatch room occupies the wider seaward island. Chongde
    // has its own beam profile and its stairs at the north end.
    if(heren||chongde){
      cliffPlatform(api,{lot,st,start,end,mid,x,left,right,west,board,benches,pillars,underpass,pools,panel});
      return;
    }
    // Wuta's structures and lighting follow the covered footbridge.
    if(wuta){
      board(start+8,x);board(end-9,x);
      board(mid-28,x);board(mid+28,x);
      return;
    }
    const pole=shore?x-.94:x,half=(right-left)/2-.12,roofZ=PT+(last?3.37:3.65);
    const n=last?8:hanben?5:10,span=8.55;
    const lo=mid-n*span,hi=mid+n*span;
    function shelter(l,r){
      const peak=roofZ-.52;
      ribbon(l,r,4,[[x-half,roofZ],[x,peak],[x+half,roofZ],[x+half,roofZ+.19],
        [x,peak+.19],[x-half,roofZ+.19]],roof,{closed:true,caps:true,cast:true});
      for(const d of sides){
        const u=x+d*half;
        ribbon(l,r,4,[[u,roofZ-.14],[u,roofZ+.28],[u-d*.096,roofZ+.28],[u-d*.096,roofZ-.14]],roof,{closed:true,caps:true});
      }
    }
    // Yongle has scalloped shells supported at the valleys, rather
    // than a continuous ridgeline parallel to the running rail.
    if(yong){
      const f=lot(mid,0),step=span-.13,arc=t=>roofZ-.28+.68*Math.sin(pi*t);
      for(let k=-n;k<n;k++)if(k<-2||k>=2){
        for(let i=0;i<8;i++){
          const z=arc(i/8),h=arc((i+1)/8),pitch=Math.atan2(h-z,step/8);
          f((k+(i+.5)/8)*step,x,(z+h)/2,Math.hypot(step/8,h-z)+.022,2*half,.22,0xddd8c6,'box',0,pitch);
        }
        for(const d of sides)f((k+.5)*step,x+d*1.57,roofZ+.22,1.98,.19,.088,bulb,'arch');
      }
    }
    else shelter(lo,hi);
    for(let k=-n;k<=n;k++){
      const q=mid+(span-.13)*k;
      if(Math.abs(k)<(yong?3:1))continue;
      const f=lot(q,0,PT),z=roofZ-PT;
      const c=south?(hanben?0xacc4bb:0xcfc8b8):yong?0xd7cfb8:dong?0xc8b88a:0xaf9f90,shape=dong||hanben?'box':'round';
      f(0,pole,1.46,.39,.39,2.93,c,shape);
      f(0,pole,.43,.49,.48,.86,yong?steel:dong?0x806547:0x807167,shape);
      if(yong){
        f(0,pole,2.89,.72,.72,.89,c,'taper',pi);
        f(0,pole,3.23,1.1,half*1.39,.24,ivory);
      }else f(0,pole,2.89,.55,.67,.4,gray);
      for(const d of sides){
        pillars.push({s:q,lat:pole+d*.216,h:PT+1.67,ry:d*pi/2});
        if(yong)continue;
        f.bar([0,pole,2.37],[0,x+d*(half-.65),z-.24],.18,c,'box',.276);
        f.bar([0,pole,2.86],[0,x+d*half,z-.076],.21,c,'box',.255);
        f(0,x+d*1.97,z-.46,2.87,.196,.103,bulb,'arch');
      }
      pools.push([q,x,14,8,PT+.048,yong?0xfde6bd:0xffdaa0]);
      if(k<n&&k!==-1&&(!yong||k!==-3)){
        if(k%4===0)board(q+4.1,pole);
        else if(k%3)benches(q+4.1,pole);
      }
    }
    for(const d of sides){
      const s=d<0?start+9:end-10;
      board(s,pole);
      const gap=d<0?lo-s:s-hi;
      if(gap>13)lamp(s-d*gap*.5,pole,PT);
    }
    if(!yong)underpass(mid,x);
  }
  function signs(){
    const i=STATIONS.indexOf(st);
    const prev=STATIONS[i-1]?.name||(VALLEY?'北埔':st.name==='和平'?'漢本':chongde?'和仁':'東澳');
    const next=STATIONS[i+1]?.name||(VALLEY?(st.name==='豐田'?'林榮新光':'豐田'):last?'武塔':chongde?'新城':huabei?'吉安':'和仁');
    const small=tex(128,512,(c,w,h)=>{
      c.fillStyle='#244e78';c.fillRect(0,0,w,h);
      c.fillStyle='#f7efe2';c.textBaseline='middle';c.textAlign='center';c.font='900 97px system-ui';
      c.fillText(st.name[0],w/2,174,114);c.fillText(st.name[1],w/2,313,114);
      c.fillStyle='#efb642';c.fillRect(0,h-34,w,13);
    });
    if(pillars.length)batch(new T.PlaneGeometry(.29,1.19),lit(small),pillars,340);
    for(const d of sides){
      const map=tex(768,320,c=>{
        c.drawImage(sign.map.image,0,0);
        if(huabei&&st.name==='新城'){
          c.fillStyle='#f6f4ec';c.fillRect(0,0,768,205);
          c.textAlign='center';c.textBaseline='middle';c.fillStyle='#1c2b2e';
          c.font='800 96px system-ui';c.fillText('新城（太魯閣）',384,79,714);
          c.font='600 48px system-ui';c.fillText('Xincheng (Taroko)',384,168,700);
        }
        c.fillStyle='#f6f4ec';c.fillRect(0,240,768,80);
        c.fillStyle='#16704d';c.fillRect(0,205,768,35);
        c.fillStyle='#fffbe9';c.beginPath();c.moveTo(384+287*d,208);c.lineTo(384+357*d,222);c.lineTo(384+287*d,237);c.fill();
        c.fillStyle='#1e3634';c.font='bold 43px system-ui';c.textBaseline='middle';c.textAlign='center';
        c.fillText(prev,384-d*246,279,244);
        c.fillText(next,384+d*246,279,244);
      });
      batch(new T.PlaneGeometry(3.11,1.3),lit(map),letters.filter(e=>Math.sign(e.ry)===d),350);
    }
  }
  function yongle(){
    const f=lot(mid,0);
    // North and south flights descend from a glass-sided overbridge. All
    // supports stay inside the island bounds, clear above the three roads.
    f(0,3.24,8.36,4.46,24.52,.62,gray);
    f(0,3.24,11.68,4.74,24.91,.21,ivory);
    for(const d of sides){
      f(2*d,3.24,9.12,.25,24.55,1.04,ash);
      f(2*d,3.24,10.52,.15,24.27,1.63,0x709498);
      f(2*d,3.24,11.43,.31,24.61,.21,teal);
      for(let i=0;i<=15;i++)f(2.09*d,-8.73+i*1.6,10.53,.21,.121,1.84,ivory);
    }
    for(const x of [-5.42,14]){
      f(0,x,5.17,3.8,2.84,7.03,ash);
      for(const d of sides){
        const run=15;
        f.bar([2*d,x,8.41],[(2+run)*d,x,PT-.16],2.72,gray,'box',.37);
        for(let j=0;j<39;j++)f((2+(j+.5)*run/39)*d,x,8.55-(8.64-PT)*j/39,.41,2.59,.18,ash);
        f.bar([1.9*d,x,11.6],[18.7*d,x,4.94],3.22,ivory,'box',.25);
        for(const k of sides){
          const u=x+k*1.32;
          f.bar([2*d,u,9.15],[17*d,u,PT+.57],.144,ash,'box',1.04);
          f.bar([2*d,u,9.81],[17*d,u,PT+1.22],.088,steel);
          for(let i=0;i<=6;i++){
            const j=i/6;
            f((2+j*15)*d,u,10.07-6.82*j,.138,.15,2.97,teal);
          }
          f(d*2.26,x+k*.86,4.9,.57,.6,6.88,ash);
        }
      }
    }
    // Deep, thin entrance slab and separate blue-on-white name boards.
    // The vaulted eaves of the platform show beyond the colonnade.
    f(0,-14,PT*.5,48,13.03,PT,ash);
    f(0,-12.57,PT+2.72,39.8,8.93,5.47,0xcfc6b5);
    for(let j=-6;j<=6;j++){
      const q=j*3.01;
      for(const face of [-17.09,-8.05]){
        f(q,face,4.65,2.65,.16,2.74,glass);
        f(q,face+.13*Math.sign(face+13),4.68,.087,.16,2.78,ivory);
        f(q,face+.14*Math.sign(face+13),5.42,2.68,.15,.098,ash);
        f(q,face+.16*Math.sign(face+13),3.26,2.92,.38,.16,ivory);
      }
    }
    f(-5,-17.23,PT+1.77,5.8,.4,3.58,ink);
    for(const d of sides){
      f(-5+d*1.31,-17.53,PT+1.6,.109,.15,3.2,ash);
      f(-5+d*.1,-17.53,PT+1.6,.095,.15,3.2,ash);
    }
    for(const i of [-3,-2,-1,0,1,2,3]){
      f(i*6.77,-20.99,4.56,.94,.94,6.71,ash,'round');
      f(i*6.77,-20.99,7.52,1.61,1.61,.65,ivory,'taper',pi);
    }
    for(let j=0;j<10;j++){
      const y=PT*(1-j/10);
      f(-4.7,-20.52-j*.44,y*.5,16.4,.51,y,0xccc3b1);
      f(-4.7,-20.76-j*.44,y,16.4,.093,.056,ivory);
    }
    for(const q of [-12.9,-4.8,3.42]){
      f.bar([q,-20.22,PT+1.04],[q,-24.86,1.01],.082,steel);
      for(let i=0;i<5;i++)f(q,-20.22-i*1.13,PT+.51-PT*i/4,.093,.093,1.08,steel);
    }
    f(0,-15.38,7.92,41.97,16.88,.33,0xd0c5ae);
    f(0,-23.86,7.93,42.09,.27,.55,ash);
    f(0,-23.99,8.06,14,.15,.24,steel);
    for(const d of sides){
      f(d*20.92,-15.38,7.93,.21,16.92,.55,ash);
      f(d*13.79,-24.01,7.95,11.74,.18,.16,ivory);
      // Keep one flight unobstructed down the middle of the steps.
      f(d*13,-17.34,2.09,10.44,.51,1.92,gray);
    }
    for(let i=-2;i<=2;i++)f(i*5.74,-20.13,7.68,1.74,.21,.08,bulb,'arch');
    facadeName(mid,-24.09,8.36,14.1,2.04,-1);
    // Entry notice case, poster frames and a shaded waiting bench.
    for(const q of [-14.7,6.6,11.3]){
      f(q,-17.79,3.19,2.06,.186,2.75,steel);
      f(q,-17.92,3.19,1.87,.093,2.53,ivory);
      f(q,-17.98,4.11,1.74,.036,.53,q>10?teal:blue);
      for(let j=0;j<5;j++)f(q,-17.98,3.58-.26*j,1.47,.035,.052,gray);
    }
    f(14.7,-18.29,PT+.51,3.51,.69,.11,teal);
    f(14.7,-17.99,PT+.84,3.51,.13,.65,teal);
    for(const q of [13.4,16])f(q,-18.25,PT+.24,.24,.45,.48,steel);
    for(let q=-16;q<18;q+=6.7)pools.push([mid+q,-20.1,10,7,PT+.047]);
  }
  function dongao(){
    const f=lot(mid,0);
    // The trackside is a short parapet. A stepped entrance wing suggests
    // the higher platform and recessed ticket hall along the Suhua road.
    const rose=0xb58278,sand=0xc6aaa0,trim=0xd6cfc3;
    f(0,-17.18,.96,108,3.42,2.1,gray);
    f(0,-17.18,2.08,108,3.68,.22,ash);
    for(let k=-10;k<=10;k++)f(k*5.17,-18.91,1.1,.37,.42,2.21,0xb8b4a8);
    for(const d of sides){
      f(d*16,-22.48,3.62,16.92,11.64,7.44,sand);
      f(d*16,-22.48,7.38,17.32,12.1,.31,rose);
      for(let j=0;j<5;j++)for(const h of [2.32,5.62]){
        const q=d*(9.87+j*3.05);
        for(const u of [-28.31,-16.58]){
          f(q,u,h,2.31,.16,1.31,glass);
          f(q,u,h-.69,2.58,.54,.16,trim);
          f(q,u+.094*Math.sign(u+20),h,.09,.18,1.3,ivory);
        }
      }
    }
    f(0,-23.23,5.24,19.85,14.02,10.59,0xad9f93);
    f(0,-30.31,1.67,13.28,.31,3.23,ink);
    for(let k=-3;k<=3;k++){
      const q=k*2.52;
      for(const h of [4.89,7.39]){
        f(q,-30.29,h,1.59,.19,1.14,glass);
        f(q,-30.32,h-.59,1.72,.42,.14,trim);
        f(q,-16.14,h,1.59,.19,1.04,glass);
      }
      f(q,-30.54,1.6,.13,.29,3.18,steel);
    }
    for(const d of sides){
      for(let i=0;i<3;i++){
        const q=d*(9.11-1.78*i);
        f(q,-30.57,6.74,.47,.74,7.9,gray);
        f(q,-30.74,10.64,.59,1.15,.44,trim);
      }
      f(d*4.96,-23.27,10.68,10.18,14.84,.44,gray,'box',0,-d*.102);
      f(d*5.99,-32.22,1.54,.56,.56,3.2,trim,'round');
    }
    f(0,-31.21,3.24,18,5.1,.23,0xa44432);
    f(0,-31.33,8.22,6,.27,5.48,gray);
    f(0,-31.58,9.58,1.72,1.72,.29,0xe9c574,'round',pi/2);
    facadeName(mid,-31.65,7.16,7.37,1.93,-1);
    pools.push([mid,-32,19,7,.165]);
    // Pair of fish on the plinth outside Dong'ao. Make the tapered
    // bodies follow a curved spine, including pointed fins and tails.
    const q=-8,axis=-46.6;
    f(q,axis,.36,7.2,7.2,.61,0x957c68,'round');
    f(q,axis,.71,6.91,6.91,.18,trim,'round');
    f(q,axis,2.22,3.38,3.38,3.18,0x8b806e,'taper');
    f(q,axis,3.8,3.27,3.27,.32,ash,'round');
    const body=[],indices=[];
    for(const d of sides){
      const fishColor=0xa59e89;
      const curve=t=>[q+d*(.34+1.01*Math.sin(t*pi)-.24*t),axis-.17*d,3.55+5.11*t];
      const spine=t=>new T.Vector3(...curve(t));
      const side=new T.Vector3(0,1,0);
      // Sweep oval sections normal to the sculpture's spine. Tapering
      // the head lets the two snouts meet above the open central space.
      for(let i=0;i<=28;i++){
        const t=i/28,center=spine(t);
        const normal=spine(t+.001).sub(spine(t-.001)).cross(side).normalize();
        const radius=(.13+.76*Math.sin(pi*Math.pow(t,1.58)))*Math.min(1,(1-t)*19);
        for(let j=0;j<16;j++){
          const angle=j*pi/8,k=body.length/3,next=j===15?k-15:k+1;
          const p=center.clone().addScaledVector(side,.81*radius*Math.cos(angle)).addScaledVector(normal,radius*Math.sin(angle));
          const pos=f.point(p.x,p.y,p.z);
          body.push(pos.x,pos.y,pos.z);
          if(i>0)indices.push(k-16,next-16,k,k,next-16,next);
        }
      }
      const [z,x,h]=curve(.85);
      f(z,x-.51,h,.167,.15,.145,ink,'round',pi/2);
      f.bar(curve(.58),[q+d*2.74,axis-.42*d,5.09],.51,fishColor,'taper',.29);
      f.bar(curve(.73),[q+d*2.78,axis-.22*d,5.89],.64,fishColor,'taper',.24);
      for(const e of sides)f.bar(curve(.125),[q+d*.91+e*.77,axis-.24*d,3.65],.39,fishColor,'taper');
    }
    const sculpture=new T.BufferGeometry();
    sculpture.setAttribute('position',new T.Float32BufferAttribute(body,3));
    sculpture.setIndex(indices);sculpture.computeVertexNormals();
    const fish=new T.Mesh(sculpture,paint(0xa59e89));
    fish.receiveShadow=fish.castShadow=true;
    api.scene.add(fish);R3x.yilanTiles.push([fish,mid-5,mid+5]);
    const signBoard=lot(mid-17,-45.76);
    signBoard(0,0,1.53,5.38,.23,2.14,ivory);
    for(const d of sides){
      signBoard(d*2.61,.045,1.36,.16,.28,2.69,steel);
      for(let k=0;k<12;k++)signBoard(d*(k+.5)*.218,0,2.52+(12-k)*.051,.23,.22,(12-k)*.102,ivory);
      signBoard.bar([d*2.8,0,2.51],[0,0,3.91],.18,steel,'box',.16);
    }
    signBoard(0,.19,2.92,.82,.82,.094,0xb79345,'round',pi/2);
    signBoard(0,.23,2.94,.57,.57,.11,ivory,'round',pi/2);
    signBoard(0,.31,2.94,.75,.056,.12,0xb79345);
    for(let i=-7;i<=7;i++){
      const k=i*.072;
      shrub(mid+q+4.41*Math.cos(k*pi),axis+4.41*Math.sin(k*pi),.18,1.97,1.22,mid+i);
    }
    panel(mid-17,-45.92,1.51,5.26,1.78,-1,(c,w,h)=>{
      c.fillStyle='#623c24';c.textAlign='center';
      c.font='900 126px sans-serif';c.fillText('東　澳　車　站',w/2,145,w-23);
      c.font='bold 76px sans-serif';c.fillText("DONG'AO STATION",w/2,231,w-46);
    });
  }
  function nanao(){
    const f=lot(mid,0),clay=0x867365,pewter=0x5c635f;
    // A screen of slender paired white arches wraps the station hall.
    // The piers project in front of the windows on both sides.
    f(0,36,5.23,24,11.38,10.52,ivory);
    for(const d of sides){
      const u=36+d*5.78;
      f(0,u,2.3,23.65,.23,4.52,glass);
      f(0,u,7.45,23.68,.22,5.21,0x526769);
      for(let i=-6;i<=6;i++){
        f(i*1.84,u+.14*d,7.16,.094,.116,4.67,ash);
        f(i*1.84,u+.14*d,2.39,.087,.12,3.89,ash);
      }
      f(0,u+d*.14,8.02,23.84,.19,.145,steel);
      f(0,u+d*.18,4.59,24,.32,.42,ivory);
      const front=u+d*1.19;
      for(let j=-5;j<=5;j++){
        const q=j*2.36;
        const entry=d>0&&Math.abs(j)<2;
        f(q,front,7.44,.43,.51,6.14,milk);
        if(!entry)f(q,front,2.37,.48,.53,4.93,ivory);
        if(j===5)continue;
        for(const k of [4.37,9.84]){
          if(k<5&&(entry||d>0&&j===-2))continue;
          const arch=t=>[q+1.18-1.18*Math.cos(t),front,k-.69+.76*Math.sin(t)];
          for(let i=0;i<7;i++)f.bar(arch(i*pi/7),arch((i+1)*pi/7),.49,milk,'box',.38);
        }
      }
      f(0,front,10.24,24.13,.63,.57,ivory);
      f(0,36+d*4.02,11.01,27.3,8.5,.42,pewter,'box',-d*.125);
      f(0,36+d*8.21,10.53,27.74,.22,.44,0x43494d);
      for(let k=-7;k<=7;k++)f(k*1.89,36+d*7.5,10.13,.27,1.54,.46,clay);
    }
    f(0,36,11.69,27.68,.56,.31,0x4a4943);
    for(const d of sides){
      const z=23*d;
      f(z,35.94,2.46,21.9,12.4,5.12,0xb2aa9e);
      for(const x of [29.68,42.2]){
        f(z,x,2.54,20.7,.19,2.46,glass);
        for(let j=-4;j<=4;j++)f(z+j*2.4,x,2.63,.32,.37,4.97,ash);
      }
      f(z,36.68,5.21,22.6,16.1,.44,clay);
      f(z,44.78,5.17,22.4,.22,.26,0x784734);
      for(let k=-2;k<=2;k++)f(z+k*4.91,43.71,2.44,.42,.48,5,ivory);
    }
    f(0,43.72,4.74,13.71,.24,1.74,0xd5c7af);
    facadeName(mid,43.88,4.74,13.54,2,1);
    for(let j=0;j<5;j++)f(0,43.21+j*.46,.41-j*.076,12.56,.495,.14,ash);
    f(0,42.42,2.12,5.44,.21,3.59,ink);
    f(0,43.06,3.72,8.68,2.89,.29,clay);
    for(let i=-2;i<=2;i++)f(i*1.33,42.61,2.16,.13,.16,3.39,ivory);
    f(0,29.04,4.75,11.59,.27,1.6,steel);
    facadeName(mid,28.86,4.75,11.41,1.82,-1);
    // Low clipped hedge and a pair of street-side lanterns.
    for(const d of sides){
      f(d*13.1,46.9,.25,11,1.82,.52,gray);
      for(let j=-3;j<=3;j++)shrub(mid+d*13.1+j*1.57,46.9,.5,1.91,1.17,mid+j);
      f(d*14.5,49.76,2.38,.54,.54,4.74,steel,'round');
      f(d*14.5,49.76,4.6,1.61,1.61,.53,ash,'taper');
      f(d*14.5,49.76,5.23,.81,.81,.8,bulb,'arch');
      f(d*14.5,49.76,5.78,1.42,1.42,.39,pewter,'taper');
    }
    pools.push([mid,45.8,20,11,.166,0xffe6be]);
  }
  function plaza(){
    const dir=last?1:-1;
    const u=yong?-8:dong?-18:27.4,v=yong?-57:dong?-78:76,len=yong?57:dong?67:71;
    const f=lot(mid,0),x=v-dir*10;
    // Use ribbons for the long edges of the road, since a curve may
    // start just past a platform throat.
    ribbon(mid-len,mid+len,4,[[u,.076],[v,.076]],floor,{u:.22,v:.22});
    ribbon(mid-len,mid+len,4,[[x-4.7,.11],[x+4.7,.11]],M.asphalt);
    for(let j=-len;j<len;j+=7.4)f(j,x,.155,3.2,.14,.043,gold);
    for(const d of sides){
      for(let j=0;j<7;j++)f(d*19.7,x+(j-3)*1.26,.16,3.29,.48,.034,milk);
      const z=dir<0?x+7:x-7;
      lamp(mid+d*24,z,.12,true);
      lamp(mid+d*(len-8),z,.12,true);
      for(let i=0;i<4;i++){
        const q=d*(len-6-7.2*i),b=(yong?29:dong?39:52)*dir;
        f(q,b,.31,6.27,3.27,.46,gray);
        tree(mid+q,b,.39,5.54+rnd(mid+q)*4,mid+q);
        shrub(mid+q+2,b,.41,1.72,1.17,mid-q);
        shrub(mid+q-2,b,.41,1.88,1.17,mid+q);
      }
    }
    // Small drop-off bays and street frontage. The storefronts are
    // unbranded, and no photo or third-party lettering is embedded.
    for(let j=-2;j<=2;j++){
      const color=[ivory,0x75534a,0xd6a443,teal,0xb7c3c6][j+2];
      const q=7*j+(yong?0:10),z=x-dir*6.57;
      // Roofline, sloped windscreens and rims remain legible even
      // when the parked vehicles are in the foreground of a tour shot.
      const suv=j===-1||j===2,h=suv?1.63:1.42;
      f(q,z,.55,4.3,1.81,.55,color);
      f(q,z,.86,4.21,1.84,.21,color);
      f(q-.22,z,1.05,2.26,1.71,.27,glass);
      f(q-.22,z,h-.15,2.11,1.63,.27,glass);
      f(q-.23,z,h,2.16,1.69,.083,color);
      for(const d of sides){
        f.bar([q-.23+d*1.03,z,h-.03],[q-.22+d*(suv?1.38:1.65),z,.94],1.69,glass,'box',.15);
        f(q-.27,z+d*.852,(h+.94)/2,.093,.076,h-.91,ink);
        f(q+.9,z+d*.94,1.11,.26,.16,.13,color);
        f(q+d*1.33,z,.43,.67,.67,1.86,ink,'round',pi/2);
        f(q+d*1.33,z,.43,.38,.38,1.88,ash,'round',pi/2);
        f(q+d*2.17,z,.62,.08,.54,.16,ivory);
        f(q+d*2.16,z,.41,.12,1.76,.093,steel);
        for(const t of sides){
          f(q+d*2.14,z+t*.64,.81,.083,.39,.17,d>0?milk:ruby);
          f.bar([q-.23+d*1.06,z+t*.84,h],[q-.22+d*(suv?1.4:1.67),z+t*.87,.94],.079,color,'box',.13);
        }
      }
    }
    if(!yong){
      for(const e of sides){
        const q=(len-16)*e,z=dir*(dong?26:36),c=dong?0x9c5643:teal;
        f(q,z,3.41,18.4,10.8,6.91,0xc4ae8d);
        f(q,z,7.07,18.86,11.32,.24,gray);
        f(q,z+dir*5.45,1.59,16.91,.21,2.98,glass);
        f(q,z-dir*5.45,1.59,16.91,.21,2.98,glass);
        f(q,z+dir*6.58,3.2,19,3.25,.19,c,'box',-dir*.15);
        for(let j=-2;j<=2;j++){
          for(const t of sides)f(q+j*3.54,z+t*5.49,5.46,2.91,.15,1.56,glass);
          f(q+j*3.54,z+dir*7.7,1.54,.23,.27,2.95,ash);
        }
        const label=lot(mid+q,z);
        label.board(0,-5.66,3.99,8.32,1.25,e>0?'雜　貨　店':dong?'海　產':'小　吃　店',e>0?'#566b59':'#974937');
      }
    }
  }
  if(huabei){
    const build=VALLEY&&st.name!=='花蓮'?valleyStation:huabeiStation;
    build(api,{lot,st,a,b,board,platform,benches,pillars,underpass,pools,panel,lamp,floor});
    signs();
    const from=api.scene.children.length;
    flush();
    huabeiLights(api.scene.children.slice(from));
    return;
  }
  platform(-1);
  if(!hanben)platform(1);
  if(heren||chongde)cliffStation(api,{lot,mid,pools,panel,lamp,floor,st});
  else if(south)hepingStation(api,{lot,mid,a,b,pools,panel,lamp,benches,floor,st});
  else{
    if(yong)yongle();else if(dong)dongao();else nanao();
    plaza();
  }
  signs();
  flush();
}
