'use strict';
// Southbound from Hualien. Station silhouettes, walks and roof sections from
// the architects' account and the photo logs below. No photographs are shipped.
// https://tip.railway.gov.tw/tra-tip-web/tip/file/f176c019-cca2-484d-856d-c631bf00c076#page=10
// https://www.twarchitect.org.tw/special/吉安車站與志學車站設計概述/
// https://jp-shitman.blogspot.com/2013/07/blog-post_17.html
// https://jp-shitman.blogspot.com/2013/07/blog-post_16.html
// https://vocus.cc/article/61cc05b3fd89780001f7d59b
// https://jp-shitman.blogspot.com/2013/07/blog-post_15.html
// https://jp-shitman.blogspot.com/2013/07/blog-post_9.html
// https://jp-shitman.blogspot.com/2013/07/blog-post_7.html
// Widths fit the playable tracks. Stop marks and usable platform lengths
// are game dimensions. The Hualien concourse is shared with the North-Link.
// One set per scene, shared down the valley. U runs down the platform face,
// V along the rails. Keep the lip, cable chase and staining in the same draw.
function valleyFinishes({T,tex}){
  function grains(c,w,h,n){
    for(let i=0;i<n;i++){
      c.fillStyle=i%3?'#46342629':'#fffce55a';
      c.fillRect(rnd(i+71)*w,rnd(i+129)*h,1+rnd(i)*2,1.3);
    }
  }
  const base=tex(128,1024,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,w,0);
    for(const [x,t] of [[0,'#ece8d9'],[.03,'#d8d2c5'],[.13,'#a49b90'],[.14,'#63615b'],
      [.25,'#373c3e'],[.31,'#626363'],[.5,'#93918b'],[.71,'#777973'],[.81,'#55594e'],[1,'#413f37']])g.addColorStop(x,t);
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<95;i++){
      c.fillStyle=i%3?'#34221815':'#ffedc417';
      c.fillRect(i%4?34:2,rnd(i+18)*h,12+rnd(i+98)*78,2+rnd(i+88)*12);
    }
    for(let i=0;i<8;i++){
      c.fillStyle='#33251f70';c.fillRect(0,i*128,19,1);
      if(i%2)continue;
      c.fillRect(32,i*128,95,2);
      c.fillStyle='#aeaba3';c.fillRect(32,i*128+2,84,1);
      c.fillStyle='#3d403f';c.beginPath();c.arc(81,i*128+89,4,0,2*Math.PI);c.fill();
    }
    // Service conduit below the slab, held by galvanised clips.
    for(const u of [38,44]){
      c.fillStyle='#353c41';c.fillRect(u,0,4,h);
      c.fillStyle='#919694';c.fillRect(u,0,1,h);
    }
    for(let i=0;i<8;i+=2){
      c.fillStyle='#505451';c.fillRect(35,i*128+73,17,6);
      c.fillStyle='#b8bab5';c.fillRect(36,i*128+73,14,4);
    }
    grains(c,w,h,4800);
  },true);
  const paving=tex(256,512,(c,w,h)=>{
    c.fillStyle='#9e9c93';c.fillRect(0,0,w,h);
    for(let i=0;i<4;i++)for(let j=0;j<8;j++){
      c.fillStyle=['#d4d1c8','#d0cec4','#d6d3ca','#cecec8'][Math.floor(rnd(4*j+i)*4)];
      c.fillRect(i*64+.5,j*64+.5,63,63);
    }
    for(let i=0;i<260;i++){
      c.fillStyle=i%3?'#31272109':'#fffde928';
      c.fillRect(rnd(i+17)*w,rnd(i+633)*h,1+rnd(i+3)*2,16+rnd(i+34)*24);
    }
    grains(c,w,h,5700);
  },true);
  const ceiling=tex(256,256,(c,w,h)=>{
    // Ribbed roof sheet, weathered battens and deep falloff behind each beam.
    for(let i=0;i<12;i++){
      const u=i*w/12;
      c.fillStyle=i%2?'#e1e0db':'#edece5';c.fillRect(u,0,23,h);
      c.fillStyle='#838784';c.fillRect(u,0,2.7,h);
      c.fillStyle='#575e5e';c.fillRect(u+2,0,2,h);
      c.fillStyle='#fffef0';c.fillRect(u+4,0,1.4,h);
    }
    for(let j=0;j<4;j++){
      const g=c.createLinearGradient(0,j*64,0,j*64+64);
      for(const [v,t] of [[0,'#182126b3'],[.09,'#18212660'],[.3,'#18212600'],[.7,'#18212600'],[1,'#182126b3']])g.addColorStop(v,t);
      c.fillStyle=g;c.fillRect(0,j*64,w,64);
      c.fillStyle='#383f41';c.fillRect(0,j*64,w,3);
      c.fillStyle='#bdc0bd';c.fillRect(0,j*64+3,w,1);
    }
    grains(c,w,h,630);
  },true);
  const shadow=tex(64,64,(c,w,h)=>{
    const g=c.createRadialGradient(32,32,1,32,32,32);
    g.addColorStop(0,'#0c1117b3');g.addColorStop(.36,'#11161a72');
    g.addColorStop(.69,'#181d2323');g.addColorStop(1,'#181d2300');
    c.fillStyle=g;c.fillRect(0,0,w,h);
  });
  // The lift and stair glass borrows the colours of the opposite platform.
  // Recessed mullions, a strip of reflected sky and one warm interior lamp
  // are baked once, so no second view of the scene has to be rendered.
  const windowMap=tex(256,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,16,h);
    for(const [t,v] of [[0,'#161f26'],[.09,'#293c47'],[.39,'#577887'],[.52,'#a1b7bb'],
        [.65,'#52696c'],[.75,'#394a4a'],[1,'#1f2f39']])g.addColorStop(t,v);
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let j=0;j<36;j++){
      const y=128+rnd(j)*23;
      c.fillStyle=j%3?'#263f3b4a':'#243e377a';
      c.fillRect(j*8,y,13,174-y);
    }
    for(const x of [11,46,193,233]){
      c.fillStyle='#17242c8e';c.fillRect(x,0,9,h);
      c.fillStyle='#bcc5c593';c.fillRect(x,0,2,h);
    }
    for(const y of [22,160,206,239]){
      c.fillStyle='#111c2682';c.fillRect(0,y,w,9);
      c.fillStyle='#dfdfd984';c.fillRect(0,y,w,2);
    }
    c.fillStyle='#fff1cfc4';c.fillRect(78,30,101,4);
    c.fillStyle='#e7faf523';c.beginPath();c.moveTo(97,0);c.lineTo(181,0);
    c.lineTo(76,h);c.lineTo(-12,h);c.closePath();c.fill();
    c.strokeStyle='#646e6e';c.lineWidth=11;c.strokeRect(0,0,w,h);
    c.strokeStyle='#b5b6b0';c.lineWidth=3;c.strokeRect(0,0,w,h);
  });
  const glass=new T.MeshLambertMaterial({map:windowMap,emissiveMap:windowMap});
  glass.onBeforeRender=()=>glass.emissive.setHex(ENV.night?0x82715a:0x3c464d);
  return {
    glass,wall:new T.MeshLambertMaterial({map:base,side:T.DoubleSide}),
    slab:new T.MeshLambertMaterial({map:paving,vertexColors:true,side:T.DoubleSide}),
    ceiling,shadow:new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false})
  };
}

function valleyStation(api,{lot,st,a,b,board,platform,benches,pillars,underpass,pools,panel,lamp,floor}){
  const {T,ribbon,shrub,tree}=api,sides=[-1,1],mid=(a+b)/2;
  const jian=st.name==='吉安',zhi=st.name==='志學',ping=st.name==='平和',shou=st.name==='壽豐';
  const lobby=jian?a+42:mid+(zhi?7:2);
  const white=0xf1eee1,cement=0xc9c5b9,ash=0x9c9c94,silver=0x8c9695,steel=0x4f5d62,iron=0x383335;
  const wood=0x915d46,bark=0x67514a,glass=0x3f5b63,ink=0x23323d,bulb=0xffefcc;
  const paint=color=>new T.MeshLambertMaterial({color,side:T.DoubleSide});

  const finish=STYLE==='block'?null:(api.valleyFinishes??=valleyFinishes(api));

  // Fold the fascia and recessed concrete plinth into one cross-section.
  // There are no separate meshes per bay, joint or drainage hole.
  function deck(left,right,lo,hi,wall,start,end){
    if(!finish){
      platform(Math.sign(left+right),{left,right,start,end,side:!!wall,wall});
      return;
    }
    const lip=(x,d)=>[[x,PT],[x,PT-.223],[x+d*.19,PT-.223],[x+d*.19,-.1]];
    const section=[...lip(left,1),...lip(right,-1).reverse()];
    const base=ribbon(start,end,4,section,finish.wall,{v:1/12,caps:true});
    // Mirror the UV across the underside so that streaks run down on both faces.
    const edges=[0,.14,.25,1,1,.25,.14,0],uv=base.geometry.attributes.uv;
    const count=(uv.count-2*section.length)/(section.length-1);
    for(let j=0;j<edges.length-1;j++)for(let k=0;k<count;k++)uv.setX(j*count+k,edges[j+k%2]);
    const mid=(left+right)/2,xs=[left,left+.92,mid,right-.92,right];
    const slab=ribbon(start,end,4,xs.map(t=>[t,PT]),finish.slab,{u:1/5,v:1/10});
    const coords=slab.geometry.attributes.uv,colors=[];
    for(let k=0;k<coords.count;k++){
      const q=coords.getY(k)*10,u=(coords.getX(k)*5+left-mid)/(right-mid);
      const shade=Math.max(0,Math.min(1,(q-lo+3)/6,(hi-q+3)/6))*(1-u*u);
      colors.push(.71-.35*shade,.70-.31*shade,.65-.23*shade);
    }
    slab.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    for(const d of sides){
      if(d===wall)continue;
      const edge=d<0?left:right;
      ribbon(start,end,3,[[edge,PT+.008],[edge-.17*d,PT+.008]],api.M.white);
      ribbon(start,end,3,[[edge-.41*d,PT+.012],[edge-.71*d,PT+.012]],api.M.tact,{u:4,v:5});
      for(let q=start+.7;q<end;q+=5.7)api.box(q,edge-d*.84,PT+.018,.17,.023,.111,0xb74437);
    }
  }
  const contacts=[],panes=[],stairs=[];
  function pane(s,x,h,w,t,d){
    if(finish)panes.push({s,lat:x,h,sx:w,sy:t,ry:d*Math.PI/2});
  }
  function footprint(q,x,width,length){
    if(finish)contacts.push({s:q,lat:x,h:PT+.018,sx:width,sz:length});
  }

  function roofing(tint){
    const metal=paint(tint);
    metal.map=api.tex(128,128,(c,w,h)=>{
      const g=c.createLinearGradient(0,0,0,h);
      for(const [t,v] of [[0,'#9097a1'],[.07,'#d1d6df'],[.26,'#fff'],[.93,'#f3f5f6'],[1,'#aab2bb']])g.addColorStop(t,v);
      c.fillStyle=g;c.fillRect(0,0,w,h);
      c.fillStyle='#bbc0bd';c.fillRect(57,8,2,6);
    },true);
    return metal;
  }
  function name(q,x,h,w,r,d,style){
    panel(q,x,h,w,r,d,(c,W,H)=>{
      const louvres=style==='screen',dark=style==='slate',letters=style==='letters';
      if(dark){c.fillStyle='#353c42';c.fillRect(0,0,W,H);}
      c.fillStyle=dark?'#f4efe2':'#1b4088';
      c.shadowColor='#21273080';c.shadowOffsetY=6;c.shadowBlur=4;
      c.textAlign='center';c.textBaseline='middle';
      if(letters){
        c.fillStyle='#f7f2e6';c.font='bold 164px sans-serif';
        Array.from(st.name+'火車站').forEach((z,i)=>c.fillText(z,W*(i+.5)/5,H*.54,156));
        return;
      }
      // Enamel rail emblem and an external clock on Fengtian's louvres.
      const end=louvres?871:W,center=(end+201)/2;
      c.save();c.translate(108,126);c.scale(1,w/r/4);
      c.strokeStyle=c.fillStyle;c.lineWidth=11;
      c.beginPath();c.arc(0,0,82,0,Math.PI*2);c.stroke();
      c.fillRect(-68,-42,136,13);c.fillRect(-6,-32,12,96);
      c.fillRect(-79,-7,158,13);c.fillRect(-62,47,124,11);
      c.restore();
      c.font='bold 135px sans-serif';c.fillText(st.name.split('').concat(['車','站']).join(' '),center,90,end-229);
      c.font='bold 68px sans-serif';c.fillText(st.en+' Station',center,204,end-238);
      if(louvres){
        c.translate(944,128);c.scale(1,w/r/4);c.fillStyle='#fffbec';c.beginPath();c.arc(0,0,62,0,Math.PI*2);c.fill();
        c.strokeStyle='#313f4c';c.lineWidth=6;c.beginPath();c.moveTo(-26,-23);c.lineTo(0,0);c.lineTo(33,-34);c.stroke();
      }
    });
  }
  function hanging(q,x,d,no,h){
    const f=lot(q,0);
    f(0,x,h,1.74,.13,.73,ink);
    for(const k of sides)f(k*.58,x,h+.6,.05,.05,.51,steel);
    panel(q,x+d*.08,h,1.71,.7,d,(c,W,H)=>{
      c.fillStyle='#1f2b38';c.fillRect(0,0,W,H);
      c.fillStyle='#f7f5eb';c.textBaseline='middle';c.textAlign='center';
      c.font='bold 188px sans-serif';c.fillText(no,W*.3,137,471);
      c.font='bold 94px sans-serif';c.fillText('月台',W*.74,89,412);
      c.font='64px sans-serif';c.fillText('Platform',W*.74,189,419);
    });
  }
  function railing(start,end,x,h=PT){
    if(start>=end)return;
    const f=lot((start+end)/2,0,h),count=Math.ceil((end-start)/1.74);
    for(const y of [.2,1.1])f(0,x,y,end-start,.064,.075,silver);
    for(let i=0;i<=count;i++){
      const z=(end-start)*(i/count-.5);
      f(z,x,.54,.078,.075,1.1,silver);
      if(i<count&&ping)for(let j=1;j<=6;j++)f(z+j*(end-start)/count/7,x,.65,.032,.046,.86,ash);
    }
  }
  // Small signs face along the platform, unlike the boards parallel to it.
  // Reuse one texture for every copy on a given station.
  const exits=[],notices=[],ends=[];
  function placards(){
    function print(rows,w,h,draw){
      if(!rows.length)return;
      const map=api.tex(512,256,draw);
      const lit=new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x363636});
      lit.onBeforeRender=()=>lit.emissive.setHex(ENV.night?0xaeae9a:0x484848);
      api.batch(new T.PlaneGeometry(w,h),lit,rows,224);
    }
    print(exits,2.1,.34,(c,w,h)=>{
      c.fillStyle='#ffca40';c.fillRect(0,0,w,h);
      c.font='900 180px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#1b252a';
      c.fillText('↓  出 口   Exit',w/2,h*.56,w-35);
    });
    print(notices,2.13,1.15,(c,w,h)=>{
      c.fillStyle='#fff8ed';c.fillRect(0,0,w,h);
      c.fillStyle='#274460';c.fillRect(0,0,w,58);
      c.fillStyle='#faf9ed';c.font='700 33px sans-serif';
      c.textBaseline='middle';c.fillText('花東線    Hualien – Taitung',22,31,464);
      const stations=['花蓮','吉安','志學','平和','壽豐','豐田'];
      c.fillStyle='#338168';c.fillRect(37,112,438,9);
      for(let i=0;i<6;i++){
        const u=40+i*86,here=stations[i]===st.name;
        c.fillStyle=here?'#ba3e32':'#325d55';
        c.beginPath();c.arc(u,116,here?16:10,0,Math.PI*2);c.fill();
        c.font='700 29px sans-serif';c.textAlign='center';
        c.fillText(stations[i],u,174,71);
      }
      c.fillStyle='#c8c8bd';c.fillRect(22,h-37,w-44,4);
    });
    print(stairs,2.38,1.99,(c,w,h)=>{
      const g=c.createLinearGradient(0,0,0,h);
      g.addColorStop(0,'#827a65');g.addColorStop(.12,'#26323a');g.addColorStop(1,'#111a21');
      c.fillStyle=g;c.fillRect(0,0,w,h);
      c.fillStyle='#fff1cd';c.fillRect(128,14,256,5);
      for(const d of sides){
        c.save();
        if(d===1){c.translate(w,0);c.scale(-1,1);}
        c.fillStyle='#a7a496';c.beginPath();c.moveTo(0,0);c.lineTo(94,65);
        c.lineTo(94,h);c.lineTo(0,h);c.fill();
        for(let i=0;i<6;i++){
          c.fillStyle='#353d418a';c.fillRect(i*19,0,1,h);
        }
        c.strokeStyle='#334046';c.lineWidth=11;
        c.beginPath();c.moveTo(2,130);c.lineTo(115,h);c.stroke();
        c.strokeStyle='#e8e4d8';c.lineWidth=4;c.stroke();c.restore();
      }
      c.fillStyle='#fff3c5';c.fillRect(191,76,130,5);
    });
    print(ends,1.46,.36,(c,w,h)=>{
      c.fillStyle='#223966';c.fillRect(0,0,w,h);
      c.fillStyle='#fffceb';c.font='bold 176px sans-serif';c.textBaseline='middle';
      c.textAlign='center';c.fillText(st.name.split('').join('　　 '),w*.5,h*.53,455);
    });
  }
  function subway(q,x){
    underpass(q,x);
    footprint(q+1.7,x,4.4,12.2);
    if(finish)stairs.push({s:q-1.49,lat:x,h:PT+1.16});
    const f=lot(q,0,PT);
    exits.push({s:q-1.68,lat:x,h:PT+2.34});
    f(5.29,x,1.54,.16,2.34,1.35,steel);
    notices.push({s:q+5.4,lat:x,h:PT+1.54,ry:Math.PI});
    for(const k of sides){
      for(const z of [.74,3.36])pane(q+z,x+k*1.47,PT+1.27,z<1?2.27:2.35,1.82,k);
      f(5.31,x+k*1.19,1.28,.145,.127,2.42,ash);
      f(.85,x+k*1.47,1.32,2.35,.055,.067,silver);
      f(3.31,x+k*1.47,1.32,2.36,.055,.067,silver);
    }
  }
  function lift(q,x){
    const f=lot(q,0,PT);
    footprint(q,x,3.75,4.6);
    f(0,x,1.67,2.6,2.35,3.34,glass);
    for(const d of sides){
      pane(q,x+1.182*d,PT+1.67,2.54,3.29,d);
      for(const k of sides)f(d*1.3,x+k*1.18,1.74,.12,.13,3.47,silver);
      f(0,x+1.19*d,2.29,2.64,.07,.1,cement);
      f(0,x+1.19*d,.88,2.64,.06,.14,silver);
      f(1.325,x+1.04*d,1.74,.12,.093,3.46,silver);
      f(1.34,x,1.62+.85*d,.089,2.11,.11,silver);
      f(1.32,x+.68*d,1.63,.051,.041,3.12,ash);
      f(0,x+1.18*d,1.67,.12,.095,3.22,silver);
      f(-1.33,x+.38*d,1.23,.08,.73,2.34,ash);
    }
    if(finish)panes.push({s:q+1.31,lat:x,h:PT+1.67,sx:2.29,sy:3.25,ry:Math.PI});
    f(1.37,x,.18,.133,2.19,.36,steel);
    f(1.37,x,3.06,.133,2.19,.33,steel);
    f(-1.4,x+.94,1.39,.07,.21,.44,ink);
    f(-1.441,x+.94,1.48,.05,.073,.073,bulb,'arch');
    f(0,x,3.35,2.88,2.55,.17,steel);
    f(-1.35,x,2.75,.06,.96,.19,bulb,'arch');
  }

  // Keep lights, drains, sloping soffits and column feet in the same local
  // frame. A roof bay follows the rail grade independently of its neighbours.
  function stop(left,right,lo,hi,no,wall=0,start=a,end=b){
    const x=(left+right)/2,half=(right-left)/2-.11;
    const old=jian&&no===2,compact=zhi&&no===2;
    deck(left,right,lo,hi,wall,start,end);
    const gap=ping?5.9:0;
    if(wall){
      const u=wall<0?left+.15:right-.15;
      if(ping){railing(start,mid-gap,u);railing(mid+gap,end,u);}
      else if(!jian)railing(start,end,u);
      else {railing(start,lobby-18,u);railing(lobby+18,end,u);}
    }
    for(const d of sides){
      const tip=d<0?start:end;
      board(tip-6*d,x);
      for(const k of sides)footprint(tip-6*d+k*1.31,x,.78,.85);
      const q=d<0?lo:hi;
      for(let s=q+d*11;(tip-s)*d>12;s+=27*d){
        lamp(s,x,PT);footprint(s,x,.97,1.17);
        if(finish)lot(s,0,PT)(0,x,.19,.25,.25,.38,ash,'round');
      }
    }
    if(old){
      // The long, uncovered south end of Ji'an island has clipped hedges
      // in raised beds between its lamps.
      for(let q=hi+22;q<end-11;q+=27){
        const f=lot(q,0,PT);
        f(0,x,.25,3.14,1.49,.48,0x926c5b);
        f(0,x,.48,3.21,1.54,.095,0xb4856c);
        for(const d of [-1,0,1]){
          shrub(q+d,x,PT+.49,1.07,.82,q+d);
          for(let j=0;j<6;j++){
            const i=q+6*d+j;
            f(d+.62*rnd(i)-.31,x+rnd(i+434)-.5,1.15+.15*rnd(i+12),.19,.2,.18,j%2?0xde6a46:0xb93628,'crown');
          }
        }
      }
    }
    if(shou)return;
    const deep=jian&&!old,post=old?(finish?0x87766a:bark):ping?0xab8e78:deep?steel:silver;
    const lip=old||ping?0x877969:deep?0x414b52:zhi?0x909da0:0x728695;
    const y=PT+(ping?3.61:deep?4.53:4.23),rise=ping?.23:old?.21:deep?.045:zhi?.27:.47;
    const shear=deep?-.063:0,px=deep?x+1.63:x;
    const h=k=>y+Math.abs(k)*rise/half+k*shear;
    const section=[-half,0,half].map(k=>[x+k,h(k)]);
    const profile=section.concat(section.slice().reverse().map(([u,v])=>[u,v+.22]));
    const canopy=paint(deep?wood:ping||old?0xded2b7:0xaeb5b3);
    const n=Math.round((hi-lo)/(ping?6.4:8)),span=(hi-lo)/n;
    if(finish){
      canopy.map=canopy.emissiveMap=finish.ceiling;
      canopy.color.setHex(deep?0xb0734f:old?0xc6bfb1:0xbac7c9);
    }
    // Warm reflected light off the tiled platform offsets the green light
    // from the surrounding fields on the underside of the eaves.
    const nightTint=finish?0x49443b:0x302b27,dayTint=deep?0x573228:finish?0x686762:0x594a54;
    canopy.onBeforeRender=()=>canopy.emissive.setHex(ENV.night?nightTint:dayTint);
    const skin=ribbon(lo,hi,4,profile,canopy,{closed:true,caps:true,cast:true,v:1/span,u:1/half});
    if(finish){
      const uv=skin.geometry.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)-lo/span);
    }
    if(ping||compact){
      for(const k of sides){
        const q=k<0?lo:hi;
        lot(q,0)(0,x,y+.11,.123,half*2+.12,.46,lip);
        ends.push({s:q+k*.083,lat:x,h:y+.11,ry:k<0?0:Math.PI});
      }
    }
    if(!ping&&!old){
      const cap=section.map(([u,v])=>[u,v+.23]);
      ribbon(lo,hi,4,cap,roofing(deep?0x738088:0x9aa7a9),{v:1.12});
    }
    const access=compact||ping?[]:[lobby-8,lobby+10];
    if(access.length){subway(access[0],x);lift(access[1],x);}
    for(let i=0;i<=n;i++){
      const q=lo+span*i,f=lot(q,0);
      const free=!access.some((s,k)=>Math.abs(s-q)<(k?1.85:5.83));
      if(free){
        const col=ping?.34:old?.49:.37;
        footprint(q,px,1.83,2.43);
        f(0,px,(y+PT)/2,.41,col,y-PT,post,ping?'round':'box');
        f(0,px,PT+.28,.46,col+.065,.55,old&&!finish?wood:ash);
        if(finish&&!ping){
          // Galvanised mounting plate, cast pedestal and flanged post head.
          f(0,px,PT+.56,.48,col+.09,.045,steel);
          f(0,px,PT+.066,.56,col+.16,.132,0x797973);
          f(0,px,y-.32,.53,col+.17,.13,lip);
          for(const t of sides){
            f(0,px+t*(col/2+.006),(y+PT+.25)/2,.46,.036,y-PT-.87,old?0x827469:lip);
            f.bar([0,px,y-.95],[0,px+t*.96,h(px-x+t*.96)-.15],.098,post,'box',.12);
          }
        }
        if(deep)f.bar([0,px,PT+1.3],[0,px-1.65,y-.21],.21,post);
        if(i%3===1||ping&&i===0){
          const face=x<0?1:-1;
          pillars.push({s:q,lat:px+face*(col/2+.039),h:PT+1.89,ry:face*Math.PI/2});
        }
      }
      for(const d of sides){
        const k=d*half;
        f.bar([0,x,y-.09],[0,x+k,h(k)-.09],.165,ping?cement:old?bark:steel,'box',.205);
        if(i===n)continue;
        f(span/2,x+k,h(k)+.02,span+.025,.14,.42,lip);
        f(span/2,x+k*.23,h(k*.23)-.17,span+.025,.174,.24,old?cement:lip);
        if(ping&&d>0)continue;
        f(span/2,x+k*.61,h(k*.61)-.19,2.37,.23,.092,steel);
        f(span/2,x+k*.61,h(k*.61)-.25,2.23,.17,.054,bulb,'arch');
      }
      if(i===n)continue;
      if(deep)for(let j=-4;j<=4;j++){
        const t=j*half/5;
        f(span/2,x+t,h(t)-.044,span,.14,.087,j%3?0xaf714b:0xa46b42);
      }
      const seat=q+span/2;
      pools.push([seat,x,9.3,half*2.16,PT+.05,0xffe0b4]);
      if(ping||compact||access.some(s=>Math.abs(s-seat)<8))continue;
      if(i%7===1){
        board(seat,x);
        for(const k of sides)footprint(seat+k*1.31,x,.78,.85);
      }
      else if(i%4===2){benches(seat,x);footprint(seat,x,2.6,5.3);}
    }
    if(!ping&&!compact){
      const d=wall?-wall:x<0?1:-1;
      hanging(lo+2.3,x+d*(half-.8),d,no+(wall?'':'A'),h(d*(half-.8))-.93);
    }
  }

  // Recessed entrance and two rows of windows behind deep concrete eaves.
  // The older Ji'an platform faces the warm timber lining on the new one.
  // At Zhixue the pedestrian bridge has been replaced by a subway.
  function hall(){
    const q=lobby,f=lot(q,0);
    const d=zhi?-1:1,x=jian?20.5:zhi?-18.8:15.75,half=jian?5.55:zhi?6.8:5.4;
    const edge=x+d*half,back=x-d*half,stone=zhi?0xbdb29c:jian?0xbac0bc:0xbdbeb6;
    const outside=jian?11:zhi?9:8,y=jian?6.61:zhi?6.1:5.68;
    const bay=jian?6.4:zhi?4.2:2.98,tile=zhi?0xa1876e:cement;
    const exitWidth=zhi?2.63:2.88;
    const rise=zhi?1.46:jian?.29:.76;
    f(0,x,rise/2,outside*2+20.71,half*2+.8,rise,ash);
    f(0,x,y+.18,outside*2+3,half*2+3.45,.45,stone);
    f(0,x,y-.09,outside*2+3.05,half*2+3.58,.12,white);
    f(0,x,4.87,outside*2,half*2-2,1.53,glass);
    f(0,x,4.02,outside*2,half*2,.42,stone);
    for(const k of sides){
      // Side rooms, ticket windows and recessed doors.
      const l=outside-exitWidth;
      f(k*(exitWidth+l/2),x,(rise+4)/2,l,half*2-2.1,4-rise,stone);
      f(k*(outside-.62),x,(y+rise)/2,1.24,half*2-.66,y-rise,stone);
      const annex=k*(outside+5.14);
      f(annex,x,2.3,10.32,half*2-2.28,4.34,stone);
      if(zhi)f(annex,x,4.46,11.24,half*2+1.23,.32,0xaa945c);
      if(jian&&k<0)f(annex,x,4.78,10.25,half*2-.72,3.85,stone);
      f(annex,x,4.52,10.48,half*2-.94,.29,cement);
      for(const side of sides){
        const u=x+side*half;
        f(k*(exitWidth+.35+bay/2),u-side*1.01,2.63,bay,.16,zhi?1.47:2.17,glass);
        for(let j=0;j<3;j++){
          pane(q+k*(outside+2+j*2.6),u-side*1.026,2.91,1.85,1.01,side);
          pane(q+k*(exitWidth+.35+bay*(j+.5)/3),u-side*.901,2.63,bay/3-.03,zhi?1.46:2.15,side);
        }
        if(finish){
          f(k*(exitWidth+.35+bay/2),u-side*.84,zhi?3.41:3.77,bay+.16,.42,.083,steel);
          f(k*(outside+4.6),u-side*.92,3.5,7.41,.58,.12,0x757870);
          f(k*(outside+4.6),u-side*.97,2.37,7.38,.48,.1,ash);
        }
        for(let j=0;j<4;j++){
          const s=k*(exitWidth+.66+bay*(j+.19)/4);
          f(s,u-side*1.17,4.95,bay*.238,.51,1.28,j===0?0x5d777b:glass);
          f(s-.97*k,u-side*.98,2.55,.074,.22,1.98,white);
          f(s,u-side*.84,zhi?1.9:1.54,bay*.253,.41,.115,silver);
        }
        for(let j=0;j<3;j++)f(k*(outside+2+j*2.6),u-side*1.12,2.91,1.86,.16,1.02,glass);
        for(const i of [0,1,2]){
          const z=k*(exitWidth+i*(outside-exitWidth)/2);
          f(z,u-side*.34,(y+rise)/2,.55,.59,y-rise,stone);
          if(zhi)f(z,u-side*.31,2.39,.77,.75,1.97,0x81715e);
          if(jian)f(z,u-side*.21,3.8,.78,1.48,6.22,stone);
          if(!i)f(z,u-side*.019,2.66,.31,.09,1.58,bark);
        }
        f(k*5.67,u,y-.23,3.44,.29,.11,bulb,'arch');
      }
    }
    if(finish)for(const side of sides){
      const u=x+side*half;
      for(const k of sides){
        f(k*(exitWidth-.23),u-side*1.22,rise+1.17,.27,.38,2.36,steel);
        f(k*(exitWidth-.23),u-side*1.08,rise+1.19,.32,.28,.16,0xce9946);
      }
      f(0,u-side*1.2,3.88,exitWidth*2,.41,.24,ink);
      f(0,u-side*1.14,3.73,exitWidth*1.4,.16,.04,bulb,'arch');
    }
    f(0,x,(4.96+y)/2,outside*2,half*2-.92,y-4.96,stone);
    f(0,x,4.47,exitWidth*1.98,half*2-.32,.55,glass);
    for(const k of sides){
      f(k*1.94,x,3.93,2.48,.3,.117,bulb,'arch');
      f(0,x+k*(half-1.34),3.88,exitWidth*2,.12,.23,ink);
      f(0,x+k*(half-1.32),rise+.055,exitWidth*2,.82,.055,0xb7a17d);
      f(k*(exitWidth-.5),x,2.3,.18,2.84,2.74,glass);
      for(const m of sides){
        f(k*(exitWidth-.47),x+m*1.41,2.32,.31,.093,2.94,steel);
        f(k*(exitWidth-.8),x+m*2.14,1.22,.42,.92,1.06,silver);
        f(k*(exitWidth-.8),x+m*2.14,1.78,.42,.92,.09,ink);
      }
    }
    for(const i of sides){
      f(i*(outside+5.77),x,4.72,9.3,.38,.31,ash);
      for(let j=0;j<5;j++){
        f(i*(outside+1.8+1.83*j),x,4.84,.13,half*2-.99,.17,cement);
      }
    }
    // Stairs and paved square.
    for(let j=0;j<6;j++){
      const h=(6-j)*rise/6;
      f(0,edge+d*(.64+.38*j),h/2,zhi?9.2:jian?18:10,.42,h,tile);
    }
    const w=zhi?15.8:jian?26:18;
    let square=floor;
    if(!jian&&!zhi){
      square=paint(0xc6bfb6);
      square.map=api.tex(256,256,c=>{
        c.fillStyle='#8e887d';c.fillRect(0,0,256,256);
        for(let i=0;i<4;i++)for(let j=0;j<4;j++){
          c.fillStyle=i%2&&j%2?'#ffefcb':i%2===j%2?'#cba18d':'#b8c2c6';
          c.fillRect(64*i,64*j,63,63);
        }
      },true);
    }
    ribbon(q-30,q+30,4,[[edge,.067],[edge+w*d,.067]],square,{u:.29,v:.29});
    for(const k of sides){
      lamp(q+16*k,edge+d*6,.06,true);
      for(let j=0;j<=6;j++)f(k*(8.82+2.23*j),edge+1.84*d,.48,.099,.106,.85,silver,'round');
      f(19*k,edge+7*d,.36,7.93,2.97,.58,ash);
      shrub(q+19*k,edge+7*d,.59,3.13,1.18,k+38);
      tree(q+19*k,edge+7*d,.57,6.7,k+18);
      pools.push([q+4.1*k,edge,12,9,.09,0xffda96]);
    }
    // A tiled rear sign faces the stopping train.
    name(q,back-d*.08,4.88,6.7,1.5,-d);
    f(0,back,4.88,6.87,.11,1.56,white);
    if(jian){
      f(0,x,5.73,2*outside,2*half-.48,.11,steel);
      f(4.95,edge-.5,y+1.35,9.77,.39,2.08,iron);
      name(q+4.95,edge-.28,y+1.35,9.59,2.03,1,'slate');
      // Link between the platform exit and the low station hall.
      f(0,back-.35,PT,34,2.12,.14,ash);
      f(-24,edge+3.41,5.66,.12,.12,11.3,silver,'taper');
    }else if(zhi){
      for(let j=-2;j<=2;j++){
        f(2.34*j,edge+.72,y+1.1,.084,.105,1.9,silver);
        f(2.34*j,edge+.68,y+1.65,2.14,.086,1.92,0x274175);
      }
      f(0,edge+.72,y+.63,11.04,.186,.137,steel);
      name(q,edge+.59,y+1.64,11.5,2.17,-1,'letters');
      f(0,x,y,2*outside+3.12,half*2+3.63,.36,0xb69964);
      for(const k of sides){
        f(k*8.91,edge-1.51,.74,8.32,2.37,1.48,ash);
        f(k*8.91,edge-1.51,1.49,8.38,2.41,.16,tile);
        for(let j=0;j<=3;j++)shrub(q+k*(5.7+2.1*j),edge-1.49,1.49,1.36,1.05,j+k+15);
        f.bar([k*4.59,edge-2.68,.99],[k*4.59,edge-.36,2.46],.072,silver);
        f(k*4.59,edge-2.68,.52,.092,.094,1.04,silver);
      }
      // Covered parking either side of the forecourt.
      for(const k of sides){
        f(k*31,edge-1,2.92,13.36,17.4,.19,steel,'box',.052);
        for(const l of sides)for(let j=-2;j<=2;j++){
          f(k*31+5*l,edge-1+j*3.9,1.41,.116,.125,2.79+.19*j,silver);
        }
      }
      for(let j=-2;j<=2;j++)shrub(q+j*8.56,back+4.12,.02,2.39,1.48,j+81);
    }else{
      for(let j=0;j<10;j++)f(0,edge+.4,3.81+j*.2,11.62,.24,.094,silver);
      for(const k of sides)f(5.68*k,edge+.32,4.72,.13,.27,2.01,steel);
      name(q,edge+.57,4.76,11.42,1.93,1,'screen');
      f(0,back-.73,PT-.07,28,2.84,.14,ash);
      // Ramp returns along the front beside the shallow entrance steps.
      f(10.85,edge+1.63,.35,11.65,2.33,.16,cement,'box',0,-.062);
      for(const k of sides){
        const u=edge+1.62+k*1.06;
        f.bar([5.03,u,1.72],[16.66,u,1.01],.073,silver);
        for(let j=0;j<=7;j++)f(5.03+1.65*j,u,1.28-j*.1,.071,.071,.95,silver);
      }
    }
  }

  function pinghe(){
    stop(1.72,4.63,mid-13,mid+13,1,1);
    const f=lot(mid,0),x=26.3,lip=x+3.4;
    // A narrow, open hall. The passage frames the trees across the line.
    f(0,x,4.81,9.47,7.24,.32,white);
    f(0,x,3.9,9.45,6.92,1.76,0xdad0b9);
    for(const d of sides){
      f(d*1.89,x,1.6,.31,6.8,3.2,cement);
      f(d*4.58,x,1.69,.29,6.89,3.38,cement);
      f(d*3.25,lip,1.02,2.48,.14,2.04,0xdad0b9);
      f(d*3.25,lip,3.02,2.47,.139,.24,0xdad0b9);
      f(d*4.29,lip,2.28,.71,.143,2.42,0xdad0b9);
      f(d*2.47,lip,2.28,.89,.143,2.42,0xdad0b9);
      f(d*3.25,lip-6.7,1.61,2.48,.21,3.21,cement);
      f(d*1.62,lip,1.71,.15,.18,2.91,steel);
      f(0,x+d*1.71,3.06,1.66,.22,.09,bulb,'arch');
      pools.push([mid,x+d*3,7,7,.14,0xffe4b9]);
    }
    f(0,lip,3.09,3.44,.16,.19,steel);
    f(-5.52,x,1.73,6.15,6.89,3.46,white);
    f(-4.21,lip+1.08,3.27,11.9,2.45,.23,0xc5bb85);
    f(-5.62,lip+.36,2.04,6.33,.53,1.91,white);
    f(-5.62,lip+.43,1.08,6.81,.94,.173,0xb1a86b);
    f(-2.38,lip+.35,1.94,.143,.85,2.51,0xb1a86b);
    f(0,x,2.78,.41,.67,.11,bulb,'arch');
    f(-5.57,lip+.53,.59,7.07,1.02,.31,ash);
    f(0,x,.11,16.65,8.98,.22,cement);
    f(0,31.34,.045,18.59,2.03,.092,ash);
    f(0,lip+.04,3.98,9.71,.19,1.94,0xe4dac5);
    name(mid,lip+.15,4.08,5.68,1.38,1);
    // The station is set well back from the single line, across a garden.
    const span=18.36;
    const pitch=Math.atan((PT-.18)/span);
    f(0,4.48+span/2,(PT+.18)/2-.12,3.48,span+.09,.29,cement,'box',-pitch);
    for(const k of sides){
      f.bar([1.57*k,4.5,PT+.91],[1.57*k,22.91,1.13],.07,silver);
      for(let j=0;j<=9;j++)f(1.57*k,4.5+j*2.04,PT+.48-j*.166,.079,.079,1.01,silver);
      for(let j=0;j<7;j++){
        const q=mid+k*(7.8+j*5.71),u=8+rnd(q)*10;
        shrub(q,u,.04,2.7,1.58,j+19);
        if(j%3===1)tree(q,u+3.45,0,7.3+rnd(q)*3,q);
      }
    }
    // A small clump of fan palms against the station's blank wall.
    for(const i of [-1,0,1]){
      const q=-6.22+i*1.48,h=6.9+i*.84;
      f(q,20,h/2,.25,.25,h,bark,'taper');
      for(let j=0;j<9;j++){
        const theta=j*Math.PI*2/9+i;
        f.bar([q,20,h],[q+2.12*Math.sin(theta),20+2.12*Math.cos(theta),h+(j%3-1)*1.08],.51,j%2?0x557733:0x6f893d,'crown',.29);
      }
    }
    f(17.1,32.7,4.92,.24,.24,10.31,ash,'taper');
    f(17.1,32.7,9.18,2.14,.14,.13,steel);
  }

  // Shoufeng. A continuous roof spans both islands and all four roads.
  // The two runs of roof lights leave a shaft of sun above the inner rails.
  // The bridge and pier caps are part of the line's elevated approach.
  function shoufeng(){
    const f=lot(mid,0),x=2.1,half=18.42,ridge=11.48;
    const truss=u=>ridge-.122*u;
    const glazing=new T.MeshLambertMaterial({color:0xdaebed,transparent:true,opacity:.31,depthWrite:false,side:T.DoubleSide});
    const brown=0x5d4843,skin=roofing(0x665c59);
    const soffit=paint(0x625957);
    soffit.onBeforeRender=()=>soffit.emissive.setHex(ENV.night?0x1a191a:0x302735);
    for(const d of sides){
      const center=x+d*7.7,edges=[center-3.88,center+3.88],side=d<0?2:1;
      stop(...edges,mid-56,mid+56,side);
      for(const k of sides){
        // Steel landing and lipped concrete stair opening.
        const stair=mid+20*k;
        subway(stair,center);
        for(const q of [-1,1]){
          const z=center+q*1.43;
          f(20*k,z,PT+.26,10.91,.22,.51,cement);
          f(20*k,z,PT+1.09,10.81,.08,.094,silver);
          for(let j=-3;j<=3;j++)f(20*k+1.71*j,z,PT+.78,.09,.08,.67,silver);
        }
        const q=mid+38*k;
        hanging(q,center-k*2.22,-k,side+(k===1?'A':'B'),PT+3.45);
        const z=center-k*2.22;
        for(const j of sides)f(38*k+.58*j,z,7.1,.065,.067,3.25,silver);
        benches(mid+33*k,center);footprint(mid+33*k,center,2.6,5.3);
        board(mid+44*k,center);
      }
      lift(mid+3,center);
      // Independent beams either side of the long skylight.
      const pitch=Math.atan(.122);
      const p=(u,y=0)=>[x+d*u,truss(u)+y];
      for(const [u,v] of [[0,4.18],[4.18,half]]){
        const gap=u===0;
        const prof=[p(u),p(v),p(v,.24),p(u,.24)];
        ribbon(mid-56,mid+56,5,prof,gap?glazing:soffit,{cast:!gap,closed:true,caps:true});
      }
      ribbon(mid-56,mid+56,5,[p(4.18,.26),p(half,.26)],skin,{v:1.43});
      for(const i of [0,4.18,7.7,11,14.45,half]){
        if(!i&&d<0)continue;
        f(0,x+d*i,truss(i)-.19,112.2,.19,.51,brown);
        if(i===half)f(0,x+d*i,truss(i)+.05,112.6,.22,.55,iron);
      }
      for(let j=-14;j<=14;j++){
        const a=j*4;
        f(a,x+d*2.09,truss(2.09)+.151,.121,4.25,.124,steel,'box',-d*pitch);
        if(j%2)continue;
        // A tapered truss overhang, with the lower chord clear of wires.
        f(a,x+d*half/2,truss(half/2)-.28,.31,half+.08,.49,iron,'box',-d*pitch);
        f(a,x+d*half/2,8.83,.24,half,.26,iron);
        for(let i=0;i<7;i++){
          const u=2.35*i;
          f.bar([a,x+d*u,i%2?truss(u)-.22:8.85],[a,x+d*(u+2.35),i%2?8.85:truss(u+2.35)-.22],.139,brown);
        }
        // Split the support at each stair so the flight stays clear.
        if(Math.abs(a)===16||Math.abs(a)===24){
          for(const k of sides)f(a,center+k*1.64,(PT+8.85)/2,.31,.29,8.85-PT,brown);
        }else{
          footprint(mid+a,center,2.16,2.53);
          f(a,center,(PT+8.85)/2,.51,.56,8.85-PT,brown);
          f(a,center,PT+.31,.69,.73,.61,0x958a7f);
          for(const k of sides){
            f(a+k*.264,center,5.36,.09,.69,6.96,iron);
            f.bar([a,center,7.03],[a+2.09*k,center,8.89],.18,brown);
          }
          if(j%4)pillars.push({s:mid+a,lat:center-d*.297,h:PT+1.73,ry:-d*Math.PI/2});
        }
        if(j===14)continue;
        for(const k of sides){
          f(a+4,center+k*2.65,8.56,5.62,.43,.2,steel);
          f(a+4,center+k*2.65,8.42,5.28,.33,.13,bulb,'arch');
        }
        pools.push([mid+a+4,center,13.87,9.45,PT+.082,0xffdfab]);
      }
    }
    // Concourse below the running deck. Keep the plaza level with the
    // recessed terrain and leave the transverse walkway open.
    const ground=-.11-valleyLift(mid);
    f(0,8,ground+.035,83,51,.13,ash);
    for(const d of sides){
      f(d*23,7.2,-4.58,19.74,22,5.24,0x80736c);
      f(d*23,18.31,-4.98,17.8,.26,3.77,glass);
      f(d*19.25,18.57,-4.04,11.21,.22,.69,ink);
      f(d*20,18.76,-4.43,10.82,.24,.089,bulb,'arch');
      for(let j=0;j<7;j++)f(d*(13.72+j*2.82),18.49,-4.91,.11,.31,4.14,ash);
      f(d*10.36,18.64,-4.37,1.77,2,5.79,cement);
      f(d*6.7,14,-2.59,.46,11.29,.18,bulb,'arch');
      f(d*6.7,14,-2.31,.56,11.35,.32,steel);
      pools.push([mid+d*6.7,15,12,18,ground+.15,0xffd493]);
      // Dark tile columns supporting the platform stair cores.
      for(const k of sides)f(d*20,x+k*7.7,-4.47,10.87,4,5.64,0x736663);
      for(let j=0;j<4;j++){
        const u=d*(4.87+.97*j);
        f(u,9.3,-6.81,.38,1.71,.94,silver);
        f(u,9.3,-6.29,.41,1.72,.08,ink);
        f(u,10.04,-6.18,.19,.17,.16,bulb,'arch');
      }
    }
    f(0,18.9,-1.08,70.5,1.68,2.12,cement);
    f(0,19.8,-.024,70.5,.28,.28,ash);
    f(0,19.8,-2.03,70.5,.19,.28,ash);
    name(mid,19.79,-1.04,10.12,1.76,1);
    // Ticket gates below the platform and sheltered zebra crossing.
    for(let j=-5;j<=5;j++)f(j*.96,25.77,ground+.114,.42,8.55,.015,0xdad9cc);
    for(const d of sides){
      lamp(mid+d*31.57,27.88,ground+.13,true);
      for(let i=0;i<=6;i++)f(d*(12.68+i*2.66),23.67,ground+.51,.15,.15,.78,silver,'round');
    }
  }
  if(jian){
    stop(-9.48,-1.72,a+17,a+172,2);
    stop(7.92,14.91,a+18,a+104,1,1,a+11,a+181);
    hall();
  }else if(zhi){
    stop(1.72,9.08,mid-56,mid+56,1);
    stop(12.52,15.88,mid+4,mid+31,2,0,mid-31,mid+76);
    hall();
  }else if(ping)pinghe();
  else if(shou)shoufeng();
  else{
    stop(-6.68,-1.72,mid-48,mid+48,2,-1);
    stop(5.92,10.42,mid-52,mid+52,1,1);
    hall();
  }
  if(panes.length)api.batch(new T.PlaneGeometry(1,1),finish.glass,panes,210);
  if(contacts.length)api.batch(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),finish.shadow,contacts,156);
  placards();
}
