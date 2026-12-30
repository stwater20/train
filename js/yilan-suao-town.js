'use strict';
// Looking towards Su'ao, the cement yard is on the left and the highway
// on the right. The two islands serve separate pairs of through tracks.
// Photos and track counts
// https://www.railway.gov.tw/tra-tip-web/tip/file/e90150be-2093-4a89-ae93-afa34da7d7ed#page=21
// https://bronto0809.pixnet.net/blog/posts/13210363082
// https://jp-shitman.blogspot.com/2013/08/blog-post.html
// The short bay is cut into the north end of the longer platform.
// https://www.iot.gov.tw/uploads/column_entry_file/file/681acdbb0857774bec0e1276/114-038-1474p.pdf#page=96
// https://blair-kate.blogspot.com/2011/09/blog-post_04.html
function suaoTownStation(api,st,sign,pools){
  const {T,M,batch,box,ribbon,tex,tree,shrub,facade}=api;
  const {lot,flush}=touristLots(api),pi=Math.PI;
  const a=platformEntry(st),b=platformEnd(st),terminus=st.name==='蘇澳';
  const center=st.pos-139,bay=13257,hall=13312;
  const bone=0xeee9d9,cement=0xb9b5a9,stone=0x908f87,steel=0x526268,iron=0x333e44;
  const blue=0x316a80,glass=0x476570,teal=0x428485,ink=0x212d32,signal=0xb34031;
  const gold=0xeab34d,cream=0xf8dd99,pink=0xce4972,rose=0xe18491;
  const paint=color=>new T.MeshLambertMaterial({color,side:T.DoubleSide});
  const concrete=paint(stone),coping=paint(0xd6d3c7),awning=paint(terminus?0x90a8a2:0xc8c4af);
  const signs=[],columns=[],rows=new Map();
  // Concrete pours with staggered slab joints, pale aggregate and a
  // narrow grime line where the blocks meet the edging stones.
  coping.map=tex(256,256,(c,w,h)=>{
    c.fillStyle='#b2aea6';c.fillRect(0,0,w,h);
    for(let j=0;j<4;j++)for(let k=-1;k<4;k++){
      c.fillStyle=['#eeeae0','#edebdf','#e5e2da','#efece4'][(j+k+4)%4];
      c.fillRect(w/4*(k+(j%2)/2)+1,h/4*j+1,w/4-1,h/4-1);
    }
    for(let j=0;j<1400;j++){
      c.fillStyle=j%2?'#85765842':'#fff9ea94';
      c.fillRect(w*rnd(j+12),h*rnd(j+56),1+rnd(j+2),1);
    }
  },true);
  // Names on the columns share a texture and a draw call. Direction
  // boards are separate, as their lettering faces the arriving driver.
  function panel(s,x,y,w,h,map,ry=0){
    const mat=new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x434340,alphaTest:.35});
    batch(new T.PlaneGeometry(w,h),mat,[{s,lat:x,h:y,ry}],380);
  }
  function letters(s,x,y,w,h,zh,en,fg,side){
    panel(s,x,y,w,h,tex(768,192,(c,W)=>{
      c.textAlign='center';c.fillStyle=fg;c.shadowBlur=3;c.shadowColor='#21313b88';c.shadowOffsetY=5;
      c.font='900 118px sans-serif';c.fillText(zh,W/2,113,746);
      c.font='bold 54px sans-serif';c.fillText(en,W/2,177,747);
    }),side*pi/2);
  }
  function stripe(start,end,x,dir){
    const u=d=>x+dir*d;
    ribbon(start,end,4,[[x,PT+.007],[u(.18),PT+.007]],M.white);
    ribbon(start,end,4,[[u(.35),PT+.012],[u(.68),PT+.012]],M.tact,{u:4,v:5});
    for(let q=start+2;q<end;q+=5.4)box(q,u(.88),PT+.012,.195,.015,.089,signal);
  }
  function paving(start,end,l,r){
    ribbon(start,end,4,[[l+.1,-.1],[l+.1,PT-.2],[r-.1,PT-.2],[r-.1,-.1]],concrete,{caps:true});
    ribbon(start,end,4,[[l,PT-.21],[l,PT],[r,PT],[r,PT-.21]],coping,{caps:true,u:.34,v:.34});
    for(let q=start+1.5;q<end;q+=4.8){
      box(q,r-.08,PT/2,.15,PT-.23,.23,0x998c77);
      box(q,r-.04,PT-.31,.081,.15,.17,ink);
    }
  }
  function fence(start,end,x,h){
    const n=Math.ceil((end-start)/2.5),gap=(end-start)/n;
    for(const y of [.47,1.07])ribbon(start,end,5,[[x-.04,h+y],[x-.04,h+y+.075],[x+.04,h+y+.075],[x+.04,h+y]],M.post,{closed:true});
    for(let j=0;j<=n;j++)box(start+j*gap,x,h+.57,.083,1.14,.093,steel);
  }
  function nameplate(s,x){
    box(s,x,PT+1.91,.14,1.35,3.16,steel);
    for(const d of [-1,1]){
      box(s+1.32*d,x,PT+.645,.091,1.29,.091,iron);
      signs.push({s,lat:x+.081*d,h:PT+1.91,ry:d*pi/2});
    }
  }
  function shed(start,end,x){
    const w=3.71,top=PT+3.54,drop=.42;
    ribbon(start,end,4,[[x-w,top],[x,top-drop],[x+w,top],[x+w,top+.16],[x,top-drop+.16],[x-w,top+.16]],awning,{closed:true,caps:true,cast:true});
    for(const d of [-1,1]){
      const u=x+d*w;
      ribbon(start,end,4,[[u,top-.095],[u,top+.21],[u+d*.092,top+.21],[u+d*.092,top-.095]],terminus?M.roof:awning,{closed:true});
    }
    for(let s=start+2,j=0;s<end-1;s+=8.6,j++){
      const f=lot(s,0),tint=terminus?teal:0x68645b;
      f(0,x,PT+1.56,.34,.39,3.13,terminus?cement:0x90a99c);
      f(0,x,PT+.32,.45,.54,.64,terminus?teal:0x71867c);
      f(0,x,PT+3.01,.44,.63,.27,steel);
      for(const d of [-1,1]){
        f.bar([0,x,PT+2.05],[0,x+d*2.72,top-.24],.17,tint,'box',.22);
        f.bar([0,x,top-drop-.08],[0,x+d*w,top-.066],.15,tint,'box',.23);
        f(0,x+d*1.98,top-.36,2.96,.22,.112,0xfff2ce,'arch');
        f(0,x+d*.202,PT+1.65,.24,.053,.94,blue);
        columns.push({s,lat:x+d*.239,h:PT+1.65,ry:d*pi/2});
      }
      pools.push([s,x,14,8,PT+.046,terminus?0xc6e6df:0xffdfaa]);
      if(s+6.28>=end)continue;
      if(j%5===1){nameplate(s+4.3,x);continue;}
      if(j%3!==1){
        for(const k of [-1,1])f(4.23+k*.93,x,PT+.22,.106,1.06,.44,steel);
        for(let k=-2;k<=2;k++){
          const z=4.23+k*.57;
          f(z,x,PT+.47,.55,1.04,.109,terminus?0x438598:0x52747f);
          f(z,x,PT+.76,.55,.16,.55,terminus?0x579bac:0x7598a4);
        }
      }
    }
  }
  function platform(x){
    paving(a,terminus?bay:b,x-3.76,x+3.76);
    stripe(a,b,x+3.76,-1);
    stripe(a,terminus?bay:b,x-3.76,1);
    if(terminus){
      paving(bay,b,x-7.06,x+3.76);
      fence(bay,hall-21,x-6.87,PT);
      fence(hall+22,b,x-6.87,PT);
      shed(13194,13394,x);
      nameplate(a+13,x);nameplate(b-16,x);
      for(const s of [13182,13404,13419])lamp(s,x,PT);
    }else{
      for(const d of [-1,1]){
        const start=d<0?center-106:center+22;
        shed(start,start+84,x);
        nameplate(center+d*120,x);
        lamp(center+d*134,x,PT);
      }
    }
  }
  function lamp(s,x,h=.1){
    const f=lot(s,0,h);
    f(0,x,2.89,.134,.134,5.78,steel,'round');
    for(const d of [-1,1]){
      f.bar([0,x,5.19],[0,x+d*.97,5.86],.105,steel);
      f(0,x+d*1.17,5.86,.29,.82,.14,0xffe1b4,'arch');
    }
    pools.push([s,x,17,12,h+.055,0xffdea6]);
  }
  function vehicle(s,x,h,c,bus=false){
    const f=lot(s,0,h),len=bus?10.7:4.23,w=bus?2.49:1.81,top=bus?3.21:1.52;
    f(0,x,.62,len,w,.71,c);
    f(0,x,top*.5+.31,len*(bus?.98:.68),w-.1,top-1,glass);
    f(0,x,top-.07,len*(bus?1:.64),w-.15,.16,c);
    if(bus){
      f(0,x,1.42,len,w,.93,bone);
      for(let j=-3;j<=3;j++)f(j*1.36,x,2.54,.095,w-.05,1.19,steel);
    }
    for(const d of [-1,1]){
      f(d*len*.29,x,bus?.47:.35,bus?.94:.64,bus?.94:.64,w+.05,ink,'round',pi/2);
      for(const e of [-1,1])f(d*len*.5,x+e*w*.35,.69,.06,.33,.18,d>0?bone:signal);
    }
  }
  function street(l,r,x,w){
    ribbon(l,r,6,[[x-w,.062],[x+w,.062]],M.asphalt);
    for(const d of [-1,1]){
      const u=x+d*(w-.25);
      ribbon(l,r,6,[[u-.067,.077],[u+.067,.077]],M.white);
    }
    for(let s=l+3;s<r-2;s+=7)box(s,x,.083,.13,.021,3.15,gold);
    for(let s=l+11;s<r;s+=37)lamp(s,x+w+.92);
  }
  // Shared facade materials leave the balconies, roller doors, awnings,
  // rooftop tank and stair headroom modelled separately.
  function shop(s,x,n,width=12){
    if(!rows.has(n))rows.set(n,[]);
    const f=lot(s,0),d=Math.sign(x),h=n*3.25;
    const wall=[0xb5a08c,0xe4ddca,0xbdb5a1,0xa8bbb3,0xc5ada5][s%5];
    rows.get(n).push({s,lat:x,h:h/2-.04,sx:12,sy:h+.08,sz:width,c:wall});
    f(0,x,h,width+.37,12.44,.28,cement);
    f(-width*.2,x+d*1.6,h+1.14,4.05,4.76,2.23,wall);
    f(-width*.2,x+d*1.6,h+2.28,4.26,4.99,.21,steel);
    f(2,x+d*3,h+1.18,1.81,1.81,2.13,0xbcc5bf,'round');
    for(const y of [.27,1.86])f(2,x+d*3,h+y,1.9,1.9,.081,steel,'round');
    f(0,x-d*6.05,1.57,width-.34,.14,3.15,ink);
    for(const k of [-1,1])f(k*(width/2-.5),x-d*7.55,1.5,.27,.32,3.06,wall);
    f(0,x-d*7.08,3.11,width+.09,2.2,.19,s%2?teal:signal,'box',d*.16);
    for(let j=2;j<n;j++)f(0,x-d*6.41,3.25*j,width,1.14,.29,cement);
  }
  function stairs(f,x,d,base){
    const top=8.59,run=base===PT?13:16,rise=top-base,start=8.96,end=start+run;
    const steps=Math.ceil(rise/.18);
    for(let j=0;j<steps;j++){
      const height=top-j*rise/steps;
      f(d*(start+(j+.5)*run/steps),x,height-.1,run/steps+.014,2.63,.2,cement);
    }
    f.bar([start*d,x,top-.31],[end*d,x,base-.31],2.65,stone,'box',.34);
    f.bar([start*d,x,top+3.01],[end*d,x,base+3.52],3.28,cream,'box',.16);
    for(const z of [-1,1]){
      const u=x+z*1.38;
      f.bar([start*d,u,top+.94],[end*d,u,base+.94],.097,iron);
      f.bar([start*d,u,top+.31],[end*d,u,base+.31],.19,steel,'box',.71);
      f.bar([start*d,u,top+3],[end*d,u,base+3.51],.19,gold);
      for(let j=0;j<=10;j++){
        const s=(start+j*run/10)*d,y=top-rise*j/10;
        f(s,u,y+.44,.092,.097,1.02,iron);
        if(j%2===0)f(s,u+z*.057,y+1.5+j*.026,.12,.13,3+j*.052,cement);
      }
    }
    pools.push([center+d*end,x,13,6,base+.047]);
  }
  function junction(){
    const f=lot(center,0);
    // Four rows of supports sit behind the platform edges, or entirely
    // outside the yards. Leave the span open below 7.53 m.
    for(const x of [-31,-5.5,9.7,50]){
      const island=x>-10&&x<20;
      for(const d of [-1,1]){
        f(d*7.34,x,3.93,1.05,1.8,7.91,cement);
        f(d*7.34,x,7.39,2.58,3.72,.78,stone);
        if(island||d<0)stairs(f,x,d,island?PT:.1);
      }
      f(0,x,4.15,4.3,2.63,8.4,stone);
      for(const z of [-1,1]){
        const u=x+1.34*z;
        f(0,u,3.02,2.3,.13,2.75,iron);
        for(const d of [-1,1])f(.49*d,u+.11*z,3.02,.94,.12,2.42,cement);
        f(0,u+.15*z,4.67,.59,.18,.24,ink);
        f(0,u+.25*z,4.67,.22,.02,.12,0xff9649,'arch');
      }
      if(island){
        const s=center-21.9;
        box(s,x,4.33,2.86,.72,.16,ink);
        const map=tex(512,128,(c,w,h)=>{
          c.fillStyle='#203642';c.fillRect(0,0,w,h);c.fillStyle='#f7c946';c.fillRect(0,0,102,h);
          c.textAlign='center';c.fillStyle='#1e302d';c.font='bold 85px sans-serif';c.fillText(x<0?'2':'1',51,93);
          c.fillStyle='#fff4db';c.font='bold 66px sans-serif';c.fillText('↑ 出口  Exit',300,87,367);
        });
        panel(s-.089,x,4.33,2.84,.71,map);
      }
    }
    // Cross-track hall. Thin metal cover strips pick out the glazed
    // gallery from a distance even in the low resolution cab modes.
    f(0,13,8.07,18.3,94,1.05,stone);
    f(0,13,10.87,18.08,94,4.63,bone);
    f(0,13,13.28,19.86,95.8,.41,steel);
    for(const d of [-1,1]){
      const z=9.08*d;
      for(let j=0;j<39;j++){
        const x=-32.65+2.37*j;
        f(z,x,10.93,.17,2.25,2.45,j%3?glass:blue,j%4?'box':'arch');
        f(z+d*.11,x,10.96,.08,.094,2.43,cement);
        f(z+d*.11,x,11.46,.08,2.28,.086,cement);
        if(j%4===0)f(z+d*.23,x+1.185,10.87,.44,.42,4.87,stone);
      }
      for(const y of [8.44,9.52,12.26,12.94])f(z+d*.19,13,y,.34,94,.21,y<9?steel:cement);
      f(d*4.93,13,13.99,10.04,96,.18,0x799693,'box',0,-d*.107);
      f(d*9.9,13,13.39,.17,96,.32,teal);
    }
    // Front hall, raised vehicular forecourt and the twin approach ramps.
    f(0,54,4,28,14,8.15,cement);
    f(0,54,10.83,28,14,5.73,bone);
    f(0,54,13.83,29.56,15,.48,steel);
    f(0,62,12.63,29,6.18,.27,cement);
    f(0,68,7.98,58,16,1.08,stone);
    f(0,68,8.55,58,16,.1,steel);
    for(let j=-6;j<=6;j++){
      const q=2.07*j;
      f(q,61.09,10.6,1.92,.19,3.96,glass,'arch');
      f(q,61.2,11.54,2.01,.09,.09,bone);
      if(j%3===0){
        f(q,64.33,10.61,.31,.31,4.05,cement,'round');
        f(q,62,3.71,.89,.89,7.57,cement);
      }
    }
    for(const d of [-1,1]){
      f(d*14.07,54,10.83,.2,12,3.76,glass);
      for(let j=-3;j<=3;j++)f(d*14.2,54+1.59*j,10.83,.18,.11,3.84,bone);
      for(const z of [17,27])for(const x of [62.15,74.8])f(d*z,x,3.8,1.13,1.27,7.71,cement);
      const angle=Math.atan2(8.5,86),length=Math.hypot(8.5,86);
      f(d*72,69,3.91,length,11,.77,cement,'box',0,-d*angle);
      f(d*72,69,4.32,length,10.53,.081,steel,'box',0,-d*angle);
      for(const z of [-1,1]){
        f(d*72,69+z*5.36,4.82,length,.37,1.08,cement,'box',0,-d*angle);
        f(d*72,69+z*4.86,4.38,length,.17,.021,bone,'box',0,-d*angle);
        for(const p of [42,57,72,87,102]){
          const h=7.8-(p-29)*8.5/86;
          f(d*p,69+z*3.81,h/2,1.32,1.06,h,stone);
        }
      }
      f(d*119,76,.054,10,25,.085,steel);
      vehicle(center+d*19,66,8.61,d>0?gold:bone);
      for(let k=0;k<8;k++){
        const s=center+d*(24+6.86*k);
        box(s,82,.099,2.67,.025,.1,bone);
        if(k%3!==0)vehicle(s+2.9*d,82,.087,[iron,signal,bone][k%3]);
      }
    }
    for(let i=-7;i<=7;i++){
      f(i*3.66,74.77,8.617,1.71,.16,.025,bone);
      f(i*3.66,62.4,8.61,.67,1.38,.034,bone);
    }
    for(const d of [-1,1]){
      f(d*19,75.86,11.58,.13,.11,5.36,steel);
      f.bar([d*19,75.86,13.64],[d*19,74.32,14.53],.11,steel);
      f(d*19,73.96,14.51,.36,.86,.18,0xffe7ba,'arch');
      pools.push([center+d*19,72.58,18,10,8.657]);
    }
    f(0,75.8,8.98,58,.47,1.1,cement);
    f(0,75.78,3.92,19,.79,7.87,bone);
    letters(center,76.22,4.75,14.86,3.77,'蘇 澳 新 站','Su’aoxin Station','#243954',1);
    letters(center,61.32,11.88,7.1,1.62,'蘇 澳 新 站','Su’aoxin Station','#fff5cf',1);
    vehicle(center-4,71,8.61,teal,true);
    ribbon(center-141,center+153,7,[[46,.046],[86,.046]],M.concrete);
    street(center-211,center+239,94,7);
    street(center-211,center+239,-42,3.5);
    for(let s=center-198;s<center+236;s+=12){
      if(Math.abs(center-s)>29)tree(s,49,.012,5+rnd(s)*5,s);
      if(Math.abs(center-s)>16)tree(s,-35,.03,6+rnd(s+87)*8,s+2);
      if(s%5===0)vehicle(s,91,.09,s%3?bone:steel,s%2===0);
      shrub(s,-47,0,4.79,1.75+rnd(s+1),s-11);
    }
    ribbon(center-38,center+16,4,[[-38.65,.067],[-27,.067]],M.concrete);
    // Rear stair exit, four-post shelter and the limestone works.
    f(-25,-31,4.13,7.28,5.22,.28,teal);
    for(const z of [-1,1])for(const d of [-1,1])f(-25+d*3,-31+z*2,2.02,.31,.3,4.11,stone);
    for(const s of [center-165,center-73,center+115,center+183]){
      const g=lot(s,0);
      g(0,-67,4.45,54,29,9.32,0x9c9384);
      for(const d of [-1,1])g(0,-67+d*7.53,10.48,56,15.37,.26,steel,'box',-d*.19);
      for(let i=-5;i<=5;i++){
        g(i*4.78,-52.43,4.4,.23,.21,8.9,cement);
        g(i*4.78+1,-52.34,7.35,3.84,.17,1.53,iron);
      }
    }
    const mill=lot(center-108,0);
    for(let j=0;j<4;j++){
      const u=(j-1.5)*12.4;
      mill(u,-74,18.6,12.16,12.16,37.45,cement,'round');
      for(const y of [4.12,32,36.2])mill(u,-74,y,12.41,12.41,.53,stone,'round');
      mill(u,-74,38.72,9.59,8.32,3.23,stone);
    }
    mill(0,-74,41,52,10,.62,steel);
    mill.bar([19,-69,39],[66,-58,7],2.79,stone,'box',2.71);
    mill(0,-67.89,27.98,43,.59,7.69,bone);
    letters(center-108,-67.55,27.92,38,6.89,'信 大 水 泥','Hsing Ta Cement','#474c43',1);
    for(const s of [center-142,center-54,center+71,center+150])shop(s,110,2,17);
  }
  // Su'ao's 1962 curved frontage, the hatched roundabout and the little
  // pool below the platform mural are visible from different cameras.
  // https://www.lym.gov.tw/ch/collection/epaper/epaper-detail/Page1761114228497/
  // https://bronto0809.pixnet.net/blog/posts/13203772667
  // https://www.thinkingtaiwan.net/node/6666
  function waterfrontHall(){
    const f=lot(hall,0);
    f(0,-16.49,3.18,42,9.11,6.69,bone);
    f(0,-16.49,.81,42.27,9.23,1.74,stone);
    f(0,-16.49,6.59,42.61,9.23,.41,pink);
    f(0,-10.32,5.01,46,4.54,.29,cement);
    f(0,-8.12,5.09,46,.16,.31,rose);
    // Stand the glazing and sun-breakers on individual tangents. The
    // upper fascia, lip, transom and porch follow concentric arcs.
    for(let i=-10;i<=10;i++){
      const t=i*.05,c=Math.cos(t),sn=Math.sin(t);
      function arc(r,y,len,w,h,color,shape){
        f(r*sn,14-r*c,y,len,w,h,color,shape,0,0,-t);
      }
      const x=14-41*c;
      f(sn*41,(x-20)/2,3.23,2.13,-x-20,6.49,bone);
      arc(41,2.54,2.1,.31,4.74,i%4?glass:blue,'arch');
      arc(41.18,2.54,.13,.21,4.71,bone);
      arc(41.25,3.85,2.11,.18,.13,cement);
      arc(41.23,5.87,2.13,.66,2.22,pink);
      arc(41.52,7.06,2.16,.83,.18,rose);
      arc(41.61,4.82,2.16,.9,.18,bone);
      arc(42.51,4.39,2.28,3.06,.25,cement);
      arc(44.03,4.49,2.25,.21,.43,pink);
      if(i%2===0&&i!==0)arc(43.48,2.12,.29,.29,4.27,rose,'round');
    }
    letters(hall,-27.61,5.99,10.2,1.86,'蘇 澳 車 站','Su’ao Station','#fff7cd',-1);
    for(let i=-7;i<=7;i++){
      const u=i*2.73;
      f(u,-11.88,3.28,2.52,.16,2.59,i%2?glass:blue,'arch');
      f(u,-11.73,3.33,.106,.12,2.61,cement);
      f(u,-11.73,3.71,2.58,.12,.093,bone);
      f(u,-8.91,4.83,1.94,.26,.1,0xfff0d5,'arch');
      if(i%2){
        f(u,-8.54,3.29,.3,.38,3.29,cement);
        f(u,-8.54,PT+.32,.44,.47,.66,teal);
        pools.push([hall+u,-9.88,9,6,PT+.042]);
      }
    }
    f(0,-11.6,3.02,6.86,.36,2.69,ink);
    for(let i=-2;i<=2;i++){
      const u=1.23*i;
      f(u,-10.68,PT+.52,.24,1.46,1.06,steel);
      f(u,-10.68,PT+1.09,.27,1.5,.14,0xb5c4c2);
      f(u,-9.95,PT+1.18,.21,.24,.067,gold);
    }
    f(0,-11.35,4.41,6.38,.19,.86,blue);
    letters(hall,-11.22,4.42,5.78,.76,'蘇 澳　　出口','Su’ao   •   Exit','#fffdeb',1);
    // A small glazed-tile mural, painted here from the motifs of the bay.
    const map=tex(768,256,(c,w,h)=>{
      c.fillStyle='#c7e3d6';c.fillRect(0,0,w,h);
      c.fillStyle='#f0ac49';c.beginPath();c.arc(665,82,37,0,2*pi);c.fill();
      c.fillStyle='#499a95';c.fillRect(0,147,w,109);
      for(let i=0;i<94;i++){
        c.fillStyle='#e2f4d5a1';c.fillRect(w*rnd(i+8),153+98*rnd(i+121),12+rnd(i+1)*57,2);
      }
      for(const [x,r] of [[-36,194],[97,91],[730,138],[571,53]]){
        c.fillStyle=x>500?'#50766b':'#396451';
        c.beginPath();c.ellipse(x,147,r,r*.41,0,pi,2*pi);c.fill();
      }
      c.fillStyle='#164754';c.font='bold 42px sans-serif';c.fillText('歡迎光臨 蘇澳冷泉・漁港',49,51);
      c.strokeStyle='#faf4d8';c.lineWidth=7;
      c.beginPath();c.moveTo(103,177);c.lineTo(649,177);c.stroke();
      c.beginPath();c.ellipse(373,178,174,103,0,pi,2*pi);c.stroke();
      c.lineWidth=2.7;
      for(let j=-6;j<=6;j++){
        const x=373+j*25;
        c.beginPath();c.moveTo(x,178);c.lineTo(x,178-103*Math.sqrt(1-(j*25/174)**2));c.stroke();
      }
      c.fillStyle='#35455322';
      for(let j=0;j<w;j+=19)c.fillRect(j,0,1,h);
      for(let j=0;j<h;j+=19)c.fillRect(0,j,w,1);
    });
    f(-14,-11.55,3.55,8.62,.54,2.87,bone);
    panel(hall-14,-11.26,3.54,8.19,2.74,map,pi/2);
    f(-14,-10.38,1.9,8.51,1.82,.47,0x807565);
    f(-14,-10.38,2.15,8.14,1.55,.07,0x497f7f);
    for(let j=0;j<10;j++){
      const u=-17+5.6*rnd(j+12);
      f(u,-10.87,2.24,.56+rnd(j),.66,.57+.93*rnd(j+23),j%2?stone:steel,'rock');
    }
    for(let s=13341;s<13423;s+=5){
      box(s,-10.34,PT+.26,1.42,.53,3.67,0xac7058);
      for(let j=-1;j<=1;j++)shrub(s+j,-10.36,PT+.44,1.28,1+rnd(j+s)*.43,j+s);
    }
    // Station plaza and the shops on Taiping Road.
    ribbon(13103,13545,6,[[-61,.043],[-14,.043]],M.concrete);
    street(13103,13545,-55,5.3);
    f(0,-40,.073,56,20,.046,steel);
    for(let k=0;k<48;k++){
      const t=pi*k/24;
      f(7.13*Math.sin(t),-40+7.13*Math.cos(t),.112,.965,.16,.024,gold,'box',0,0,t);
    }
    for(let j=-5;j<=5;j++)for(const d of [-1,1])
      f(j*.84,-40+j*.84*d,.117,2*Math.sqrt(49-2*(j*.84)**2),.13,.021,gold,'box',0,0,d*pi/4);
    vehicle(hall-19,-32,.11,gold);
    vehicle(hall-15,-46,.11,bone);
    vehicle(hall+18,-46,.11,teal,true);
    for(let s=13110;s<13542;s+=13){
      if(Math.abs(s-hall)>8)shop(s,-69,2+Math.floor(4*rnd(s+54)));
      if(Math.abs(s-hall)>34){
        if(s%4!==0)shop(s,-38,2+s%3);
        tree(s+2,-23,0,6+rnd(s)*6,s);
        if(s%2)vehicle(s,-52,.094,s%3?bone:blue);
      }
      if(s>13123&&s<13498&&s%3!==0)tree(s,33,.02,6+5*rnd(s+23),s+25);
      if(s%3===0)shop(s,51,2,24);
    }
    // Low gabled goods depot beside the short bay.
    const g=lot(13217,0);
    g(0,-21,3.16,57,11.4,6.58,0xae9480);
    for(const d of [-1,1])g(0,-21+d*3.2,7.16,58,6.67,.24,steel,'box',-d*.25);
    for(let j=-5;j<=5;j++){
      g(5*j,-15.26,2.45,3.7,.22,4.83,j%3?0x736862:ink);
      g(j*5+2.5,-15.04,3.08,.27,.36,6.39,stone);
    }
    g(0,-14.74,5.18,56,1.74,.25,iron);
  }
  // Preserved locomotive table beyond Zhongzheng Rd. The apron is
  // shortened here to retain the fan in the view from the last stop.
  // https://www.e-land.gov.tw/News_Content.aspx?n=2719&s=396077
  // https://spectralcodex.com/suao-railway-turntable/
  // https://www.youtube.com/watch?v=7vY8dwsLb6Q
  function locomotiveYard(){
    const road=lot(13550,0);
    road(0,0,.013,9.4,186,.15,steel);
    road(0,8,.24,9.44,28,.37,stone);
    for(const d of [-1,1]){
      const x=d<0?-6.7:23.4,z=d*4.91;
      for(let j=0;j<=8;j++)road(z,x,.72+j*.26,.19,.19,.27,j%2?ink:gold,'round');
      road(z,x,.41,.61,.46,.83,gold);
      road(z,x,2.09,1.13,.25,.44,ink);
      for(const e of [-1,1]){
        road(z+.34*e,x+.13*d,2.11,.31,.31,.1,0x7c2821,'round',pi/2);
        road(z,x,3.14,1.27,.17,.21,bone,'box',0,e*.69);
      }
      for(let j=0;j<13;j++)road(z-d*.056*j,x,.93+.56*j,.126,.12,.58,j%2?ink:gold,'box',0,d*.1);
      road(0,x+1.93*d,.099,8.45,.31,.02,bone);
      for(let j=0;j<9;j++){
        road(0,x+d*(5.85+7*j),.098,.14,3.46,.018,gold);
        for(const e of [-1,1])road(e*4.39,x+d*(5.85+7*j),.11,.14,7,.026,bone);
      }
      lamp(13544,x+1.43*d);
    }
    const f=lot(13615,0),powder=0x85adbc;
    // Circular pit coping and ring rail. Keep the running surface flush
    // with the five radial tracks at the lip, including the centre pair.
    batch(new T.CylinderGeometry(10,10,.18,64),paint(iron),[{s:13615,lat:0,h:.048}],420);
    for(let j=0;j<64;j++){
      const t=pi*j/32;
      for(const [r,y,h,w,color] of [[10,.216,.31,.36,cement],[9.6,.17,.19,.087,stone],[8.85,.172,.19,.053,iron]])
        f(r*Math.sin(t),r*Math.cos(t),y,r*.1,w,h,color,'box',0,0,t);
    }
    f(0,0,.296,19.85,2.89,.27,powder);
    for(let i=-13;i<=13;i++)f(i*.706,0,.428,.25,2.57,.06,0x765d46);
    for(const d of [-1,1]){
      f(0,d*ROUTE.gauge/2,.481,19.98,.08,.078,cement);
      f(0,d*1.63,.51,19.34,.62,.18,powder);
      for(const h of [.96,1.54])f(0,d*1.93,h,19.46,.087,.09,powder);
      for(let j=-8;j<=8;j++)f(j*1.21,d*1.93,1.02,.079,.091,1.1,powder);
    }
    f(7.34,-1.84,1.43,2.21,1.59,1.91,powder);
    f(7.34,-1.84,1.96,2.23,1.62,.81,glass);
    f(7.34,-1.84,2.43,2.61,1.95,.16,powder);
    f(0,-25,3.76,24,12,7.71,0xb45842);
    for(const y of [3.85,7.67]){
      f(0,-25,y,24.65,12.78,.32,bone);
      for(let j=-3;j<=3;j++){
        f(j*3.2,-18.92,y-1.49,2.15,.19,1.97,glass,'arch');
        f(j*3.2,-18.75,y-1.49,.12,.13,2.04,bone);
      }
      for(let j=-1;j<=1;j++)f(-12.07,-25+j*3.23,y-1.49,.22,2.29,1.88,glass);
    }
    f(0,-25,8.12,24,11.9,.66,0xba6654);
    fence(13558,13648,-16,.05);
    fence(13558,13643,27,.05);
    for(let s=13567;s<13660;s+=14){
      shop(s,-53,2+s%3);
      tree(s,-13,.1,5+4*rnd(s),s);
      tree(s,31,0,7+6*rnd(s+2),s+7);
    }
    vehicle(13577,-19,.08,bone);
  }
  function headland(){
    // A low notch to the left of the former harbour line leaves just
    // the tips of the wharf cranes visible from the train.
    const ridge=R3x.valleyArt?.islandRidge||paint(0x47684b);
    function height(s,x){
      const shoulder=smooth(-190,-76,x+25*Math.cos(s*.02));
      const rise=smooth(13659,13810,s+Math.min(59,Math.max(0,x-36)));
      const crest=82+27*Math.cos(x*.024+s*.016)+8*Math.cos(x*.114+s*.035)+4*Math.sin(x*.28+s*.16);
      return shoulder*rise*crest*(1-.87*smooth(13834,13963,s))+.78*smooth(13861,14173,s)*(185+42*Math.cos(.024*x)+25*Math.cos(.079*x))-1;
    }
    // Keep all rows on the true final tangent. For this eastbound
    // section a north/south projection would flatten the entire ridge.
    yilanStrip(api,13578,14392,8,s=>Array.from({length:111},(_,j)=>{
      const x=8*(j-55);
      return [x,height(s,x),0];
    }),ridge);
    for(let j=0;j<283;j++){
      const k=j*157,s=13656+rnd(k+3)*144,x=-151+345*rnd(k+77);
      const y=height(s,x);
      if(y>0||s<13685)tree(s,x,y-.82,7+rnd(k+4)*13,k);
    }
    for(let s=13114;s<13542;s+=7){
      const x=68+8*rnd(s);
      tree(s,x,-.03,10+11*rnd(s+54),s+88);
      if(s%2===0)shrub(s,34,.06,5.41,1+3*rnd(s+31),s-2);
    }
    for(const [s,x] of [[13876,-218],[13931,-191]]){
      const f=lot(s,0);
      for(const d of [-1,1]){
        f.bar([0,x+d*7,0],[0,x+d*3,27],1.94,signal);
        f.bar([0,x+d*3,28],[0,x,43],.91,signal);
        f.bar([0,x,43],[0,x+d*23,34],.21,iron);
      }
      f(0,x,28,7.37,11.46,4.85,signal);
      f(0,x+4,31,3.15,63,1.44,signal,'box',.13);
      f(0,x+23,24,.19,.19,19,iron);
    }
  }
  if(terminus){
    platform(-5.5);
    waterfrontHall();locomotiveYard();headland();
  }else{
    platform(-5.5);platform(9.7);junction();
  }
  // Preserve the line's bilingual station design. At the junction the
  // other island points towards Yongle. At Su'ao only the return train
  // has a neighbouring station. Readable type on both sides of each sign.
  const column=tex(96,384,(c,w,h)=>{
    c.fillStyle='#255672';c.fillRect(0,0,w,h);
    c.fillStyle='#fffbe6';c.font='800 81px system-ui';c.textAlign='center';c.textBaseline='middle';
    const chars=st.name.split('');
    chars.forEach((ch,j)=>c.fillText(ch,w/2,182+(j-(chars.length-1)/2)*99));
    c.fillStyle='#f9c343';c.fillRect(5,h-24,w-10,14);
  });
  batch(new T.PlaneGeometry(.24,.94),new T.MeshLambertMaterial({map:column,emissiveMap:column,emissive:0x353535}),columns,350);
  const face=new T.PlaneGeometry(3.1,1.29);
  for(const side of [-1,1])for(const yongle of (terminus?[false]:[false,true])){
    const group=signs.filter(p=>Math.sign(p.ry)===side&&(isNorth?p.lat<0:p.lat>0)===yongle);
    let material=sign;
    if(isNorth||terminus||yongle||side<0){
      const map=tex(768,320,c=>{
        c.drawImage(sign.map.image,0,0);
        c.fillStyle='#f6f4ec';c.fillRect(0,240,768,80);
        c.fillStyle='#16704d';c.fillRect(0,205,768,35);
        const arrow=(terminus?-1:1)*side;
        c.fillStyle='#fffbe9';c.beginPath();c.moveTo(384+287*arrow,208);
        c.lineTo(384+357*arrow,222);c.lineTo(384+287*arrow,237);c.fill();
        c.fillStyle='#1e3634';c.font='bold 43px system-ui';c.textBaseline='middle';c.textAlign='center';
        c.fillText(terminus?'蘇澳新':'冬山',384-side*246,279);
        if(!terminus)c.fillText(yongle?'永樂':'蘇澳',384+side*246,279);
      });
      material=new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x404040});
    }
    batch(face,material,group,380);
  }
  for(const [n,blocks] of rows)batch(new T.BoxGeometry(),facade(n),blocks,380,true);
  flush();
}
