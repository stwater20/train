'use strict';
// Southbound from Yilan. Heights are relative to the running rails.
function southLevel(s){
  if(s<490||s>=5500)return -.1;
  if(s>=5360)return -3+2.9*smooth(5360,5500,s);
  return s<865?-.1-2.4*smooth(490,865,s):-2.5-4.5*smooth(865,1300,s);
}
function yilanSouthGround(api){
  const {T,M,S0,S1,ribbon}=api;
  const grit=api.tex(384,384,(c,w,h)=>{
    c.fillStyle='#b2ac98';c.fillRect(0,0,w,h);
    for(let j=0;j<7200;j++){
      c.fillStyle=['#584b403b','#f1e9d453','#4e4f4930','#70715339'][j%4];
      c.fillRect(rnd(j+43)*w,rnd(j+712)*h,1+4*rnd(j+202),1+2*rnd(j+3));
    }
  },true);
  const meadow=plainRice(M),soil=new T.MeshLambertMaterial({map:grit,color:0xc4c5b9,side:T.DoubleSide});
  const [a,b]=YILAN_LANYANG;
  for(const [lo,hi,west,east] of [[S0,1430,142,126],[1430,2110,88,24],[2110,a,57,10],[b,6550,82,94],[6594,7250,85,93],[7250,S1,226,130]]){
    for(const [l,r,m] of [[-600,-east,meadow],[-east,west,soil],[west,600,meadow]])
      yilanStrip(api,lo,hi,9,s=>[l,...[-334,-220,-120,-76,-10,10,77,120,220,334].filter(x=>l<x&&x<r),r].map(x=>[x,southLevel(s)]),m);
  }
  // Fence lines and verges alternate with the packed gravel of the yards.
  for(const [l,r,x,z] of [[5828,5884,-34,-7],[5902,6549,12,72],[6595,7168,10,72],[5910,6549,-16,-4],
      [6595,6926,-16,-7],[6601,7171,-92,-23.8],[5540,5885,-92,-43],[5710,5885,40,92],
      [7490,8315,-116,-53],[7550,8300,179,226]]){
    ribbon(l,r,6,[[x,-.035],[z,-.035]],M.grass,{u:.18,v:.18});
  }
  for(const [lo,hi] of [[490,865],[b,5500]])yilanStrip(api,lo,hi,4,s=>[[-19,southLevel(s)],[-8,-.03],[8,-.03],[19,southLevel(s)]],M.grass);
  for(const [lo,hi] of [[S0,865],[b,6550],[6594,S1]])ribbon(lo,hi,4,[[-2.6,-.02],[6.8,-.02]],M.grass,{u:.15,v:.15});
}
function yilanSouthLandscape(api){
  yilanStations(api);
  yilanCity(api);
  yilanLanyang(api);
  yilanErjie(api);
  yilanLuodong(api);
  southTrackwork(api);
  southValley(api);
}

// https://jp-shitman.blogspot.com/2013/08/blog-post_8.html (Erjie)
// https://jp-shitman.blogspot.com/2013/08/blog-post_7.html (Zhongli)
// Island edges, signs and stair landings are defined off the two track axes.
function southIsland(api,st,sign,pools){
  const {T,M,ribbon,box,lamp,batch,shrub}=api;
  const {lot,flush}=touristLots(api);
  const a=platformEntry(st),b=platformEnd(st),mid=st.trackSpacing/2;
  const big=st.name==='二結',side=big?1:-1,walk=big?5750:6990;
  const far=big?21.5:-9,roofEnd=walk-17,top=7.76;
  const steel=0x667676,mint=big?0x89b7aa:0x81b79b,white=0xdbdad2;
  const paint=color=>new T.MeshLambertMaterial({color,side:T.DoubleSide});
  const worn=paint(0x978f84),cover=paint(0x627477),edge=mid-1.69;
  ribbon(a,b,4,[[mid-edge,0],[mid-edge,PT-.16],[mid+edge,PT-.16],[mid+edge,0]],worn,{caps:true});
  ribbon(a,b,4,[[mid-edge,PT-.16],[mid-edge,PT],[mid+edge,PT],[mid+edge,PT-.16]],paint(0xc6c3b9),{caps:true});
  const signs=[];
  for(const d of [-1,1]){
    const x=m=>mid+d*m;
    ribbon(a,b,3,[[x(edge-.21),PT+.006],[x(edge),PT+.006]],M.white);
    ribbon(a,b,3,[[x(edge-.69),PT+.01],[x(edge-.35),PT+.01]],M.tact,{u:4,v:5});
    for(let q=a+4;q<b-2;q+=6)box(q,x(edge-.95),PT+.012,.22,.01,.08,0xc45d44);
    for(const q of (big?[5643,5690,5789]:[6842,6898,6958])){
      signs.push({s:q,lat:x(.086),h:PT+1.97,ry:d*Math.PI/2});
    }
  }
  for(let j=0;j<signs.length/2;j++){
    const q=signs[j].s;
    box(q,mid,PT+1.97,.155,1.36,3.19,steel);
    for(const off of [-1.32,1.32])box(q+off,mid,PT+.65,.094,1.35,.094,steel);
  }
  batch(new T.PlaneGeometry(3.1,1.29),sign,signs,460);
  const spans=big?[[5684,roofEnd],[walk+17,5812]]:[[6868,roofEnd]];
  for(const [start,end] of spans){
    const w=edge-.05;
    ribbon(start,end,4,[[mid-w,PT+3.58],[mid,PT+3.2],[mid+w,PT+3.58],
      [mid+w,PT+3.72],[mid,PT+3.34],[mid-w,PT+3.72]],cover,{caps:true,closed:true,cast:true});
    for(const d of [-1,1]){
      const x=mid+d*w;
      ribbon(start,end,4,[[x,PT+3.53],[x,PT+3.75]],paint(mint));
    }
    for(let q=start+2;q<end;q+=9){
      if(signs.some(e=>Math.abs(q-e.s)<2.3))continue;
      const f=lot(q,mid);
      f(0,0,PT+1.59,.34,.36,3.18,0xbfbdb5);
      for(const d of [-1,1]){
        f.bar([0,0,PT+2.16],[0,d*w*.83,PT+3.46],.21,mint,'box',.26);
        f.bar([0,0,PT+3.1],[0,d*w,PT+3.48],.21,steel);
        lamp(q,mid+d*w*.57,PT+3.14,.19,.07,2.72,0xfff4cd);
      }
      pools.push([q,mid,13,edge*1.8,PT+.045,0xc8ddd9]);
      if(!signs.some(e=>Math.abs(q+2.3-e.s)<4)&&q+5<end){
        for(let j=0;j<4;j++){
          f(1.4+j*.55,0,PT+.48,.52,.88,.12,0x548488);
          f(1.4+j*.55,0,PT+.72,.52,.12,.52,0x82aeaf);
        }
        for(const z of [1.4,3])f(z,0,PT+.24,.1,.68,.48,steel);
      }
    }
  }
  if(big)for(let z=5652;z<=5676;z+=12){
    box(z,mid,PT+.16,1.76,.32,9,0xae8371);
    for(let j=-3;j<=3;j++)shrub(z+j,mid,PT+.27,.85,.83+rnd(z+j)*.43,z+j);
  }

  // Steel ribs, pale green barrel roof and mesh flanks. Both staircases
  // land on the axis of their walkway, even when the track is curved.
  const f=lot(walk,0),span=Math.abs(far-mid),cx=(far+mid)/2;
  f(0,cx,top-.25,3.08,span+3,.5,0xbcbdb4);
  for(const d of [-1,1]){
    f(d*1.48,cx,top-.27,.17,span+3,.6,steel);
    f(d*1.39,cx,top+.55,.12,span+3,1.14,big?0xbfc5bf:mint);
    for(const h of [1.14,1.92,2.18])f(d*1.4,cx,top+h,.07,span+3,.073,steel);
    for(let i=0;i<=span+2;i+=1.4)f(d*1.39,mid+side*(i-1),top+1.19,.073,.07,2.41,steel);
    f(.77*d,cx,top+2.53,1.7,span+3.4,.115,mint,'box',0,-d*.29);
    f(1.49*d,cx,top+2.29,.12,span+3.31,.16,steel);
  }
  for(const x of [mid,far]){
    const dir=x===mid?-1:1,y=x===mid?PT:0,run=x===mid?11.6:14.7;
    const n=Math.ceil((top-y)/.175);
    f(0,x,(top+y)*.5,2,1.69,top-y,mint);
    f.bar([dir*1.4,x,top-.34],[dir*(1.4+run),x,y-.28],2.25,0xa9aca5,'box',.28);
    for(let j=0;j<n;j++)f(dir*(1.5+run*(j+.5)/n),x,top-(top-y)*(j+.5)/n,run/n+.03,2.11,.185,0xc2c4b6);
    for(const d of [-1,1]){
      for(const dy of [-.13,.94,2.4])f.bar([dir*1.46,x+d*1.06,top+dy],[dir*(1.46+run),x+d*1.06,y+dy],dy<0?.21:.075,dy<0?mint:steel);
      for(let j=0;j<=10;j++)f(dir*(1.46+j*run/10),x+d*1.05,top-(top-y)*j/10+1.17,.08,.07,2.46,steel);
    }
    f.bar([dir*1.45,x,top+2.47],[dir*(run+1.45),x,y+2.47],2.55,mint,'box',.13);
    if(big){
      const lift=-dir*3;
      f(lift,x,(top+y)*.5+1.52,3,2.75,top-y+3.04,0xb9b9b4);
      for(const d of [-1,1])f(lift,x+1.39*d,(top+y)*.5+1.79,1.52,.06,top-y+1.28,0x668285);
      f(lift,x,top+3.08,3.25,3.08,.17,0x576966);
      f(lift-dir*1.51,x,y+1.12,.08,1.48,2.24,steel);
    }
    lamp(walk,x,top+2.19,1.9,.08,.46,0xfff2cc);
  }
  flush();
}

// The side tracks are scenery. Use the same gauge, running surface and
// sleeper pitch as render3d. Branches inherit the main line's curvature.
function southTrackwork(api){
  const {T,M,box,batch}=api;
  const {lot,flush}=touristLots(api);
  const iron=0x455051,bright=0xa5afaf,steel=0x778485;
  const sleepers=[];
  const sidings=[];
  function siding(start,end,lead,offset,entry,exit){
    const axis=s=>lead(s)+offset*smooth(start,start+entry,s)*(1-smooth(end-exit,end,s));
    sidings.push([start,end,axis]);
    const ballast=M.ballast.clone();ballast.color=M.ballast.color;
    // Raise the base from inside the common ballast shoulder. Avoid
    // superimposed top faces, particularly in a shallow cab view.
    yilanStrip(api,start,end,2,s=>{
      const x=axis(s);
      return [[x-2.24,0],[x-1.58,.292],[x+1.58,.292],[x+2.24,0]];
    },ballast,.62);
    for(const d of [-1,1]){
      const x=s=>axis(s)+d*ROUTE.gauge/2;
      yilanStrip(api,start,end,1,s=>[[x(s)-.04,.38],[x(s)-.04,.51],[x(s)+.04,.51],[x(s)+.04,.38]],M.rust);
      yilanStrip(api,start,end,1,s=>[[x(s)-.034,RT+.001],[x(s)+.034,RT+.001]],M.steel);
    }
    for(let s=Math.ceil(start/.6)*.6;s<end;s+=.6){
      const x=axis(s),sep=Math.abs(x-lead(s));
      if(sep<.55)continue;
      sleepers.push({s,lat:x,h:.337,sx:Math.min(2,sep+.32),sy:.093,sz:.226,
        ry:-Math.atan2(axis(s+1)-axis(s-1),2),c:0x908d81});
    }
    // Dark check rails behind each frog, and the switch machine.
    for(const [at,dir,ramp] of [[start,1,entry],[end,-1,exit]]){
      const d=Math.sign(offset),frog=at+dir*ramp*Math.asin(Math.sqrt(ROUTE.gauge/Math.abs(offset)))*.7;
      const p=lot(frog,0),base=lead(frog);
      p(0,base-d*(ROUTE.gauge/2-.13),.493,5.4,.082,.071,iron);
      p(0,base+d*(ROUTE.gauge/2-.09),.472,3.4,.073,.08,0x76573a);
      box(at+3*dir,lead(at)+d*1.28,.45,.53,.31,.86,iron);
      box(at+3*dir,lead(at)+d*1.28,.613,.52,.04,.84,0xb7ad78);
    }
  }
  const main=()=>0;
  siding(-384,276,main,-9.8,161,177);
  siding(5410,5880,main,-4.6,104,75);
  siding(5410,5880,loopLat,4.6,104,75);
  siding(5506,5632,s=>loopLat(s)+4.6,4.6,57,61);
  siding(8395,9104,main,-9.8,166,174);
  const sm=new T.MeshLambertMaterial();
  batch(new T.BoxGeometry(),sm,sleepers,465);
  // Catenary over the sidings branches away with the rails.
  for(const [start,end,axis] of sidings){
    for(const h of [RT+5.45,RT+6.3]){
      const pts=[];
      for(let q=start;q<=end;q+=2){
        const f=fr(q),x=axis(q);pts.push(new T.Vector3(f.x+x*f.rx,f.y+h,f.z+x*f.rz));
      }
      const wire=new T.Line(new T.BufferGeometry().setFromPoints(pts),M.wire);
      api.scene.add(wire);R3x.yilanTiles.push([wire,start,end]);
    }
  }
  // Lattice portals over the station throats, twin single-track poles
  // on the viaduct. The supports stand outside the running envelope.
  for(let s=-610;s<PMAX-46;s+=45){
    if(CROSSINGS.some(c=>Math.abs(c-s)<10)||[5750,6990,7360].some(t=>Math.abs(t-s)<10)||Math.abs(s-8705)<41)continue;
    const f=lot(s,0),viaduct=s>=865&&s<=5360;
    const lines=[0,loopLat(s)];
    for(const [a,b,axis] of sidings)if(a<s&&s<b&&!lines.some(x=>Math.abs(x-axis(s))<.9))lines.push(axis(s));
    const mast=(x,w)=>{
      f(0,x,3.98,.245,w,7.98,iron);
      f(0,x,.36,.64,.64,.7,0x9d9d93);
      f(0,x,.71,.36,.37,.08,steel);
      for(const h of [2.3,5.8,7.72])f(0,x,h,.29,w+.06,.086,bright);
    };
    const island=s>=5380&&s<=6040||s>=6630&&s<7160;
    if(!viaduct&&(island||s<340||s>8360&&s<9150)){
      const left=s<340||s>8360?-12.45:Math.min(...lines)-2.85;
      const right=s<340||s>8360?12.18:Math.max(...lines)+2.83;
      const cx=(left+right)/2,w=right-left;
      for(const x of [left,right])mast(x,.26);
      for(const h of [7.28,7.93])f(0,cx,h,.26,w+.28,.12,steel);
      const n=Math.ceil(w/.84);
      for(let i=0;i<n;i++)f.bar([0,left+i*w/n,i%2?7.28:7.93],[0,left+(i+1)*w/n,i%2?7.93:7.28],.072,iron);
      for(const x of lines){
        f(0,x,6.91,.076,.09,.86,iron);
        f(0,x,6.19,.08,.07,.64,steel);
        f(0,x,6.01,.075,.98,.06,steel);
        for(let i=0;i<4;i++)f(0,x,6.92+i*.085,.18,.17,.04,0x654b3a);
      }
    }else for(const d of [-1,1]){
      const axis=d<0?0:loopLat(s),x=axis+d*(viaduct?2.95:3.13);
      mast(x,.2);
      f.bar([0,x,6.72],[0,axis-d*.48,6.82],.087,steel);
      f.bar([0,x,7.61],[0,axis,6.81],.065,steel);
      f.bar([0,x,5.59],[0,axis+d*.52,6.77],.062,iron);
      f.bar([0,axis+d*1.97,6.14],[0,axis,5.97],.063,steel);
      for(let i=1;i<=4;i++)f(0,x-d*(.25+i*.093),6.75,.19,.053,.19,0x6e4c37);
      f(0,axis+d*1.93,6.46,.055,.052,.64,iron);
    }
    for(const x of lines.slice(0,2)){
      for(const step of [0,9,18,27,36]){
        const q=s+step;
        box(q,x===0?0:loopLat(q),RT+5.875,.026,.85,.027,steel);
      }
    }
  }
  flush();
}

// The west side of the long north viaduct faces the city and the county
// precinct. The east side opens out over flooded paddies and low farms.
function southValley(api){
  const {T,M,box,shrub,tree,tex,batch,facade}=api;
  const {lot,flush}=touristLots(api),pools=[],blocks=new Map();
  const paint=color=>new T.MeshLambertMaterial({color,side:T.DoubleSide});
  const white=0xf2ebd6,coal=0x414c53,brick=0xa2573a,gray=0xbcb6a4;
  const homes=[0xe5d6ba,0xd9c7ae,0xb89a8d,0xd0cbbe,0xad7457,0xb4a898,0x9da4a4,0xd8d0b4];
  const caps=[0x796451,0x5b7c82,0x677572,0x9c482e,0x878583,0x686c6e];
  const shade=paint(0x655e53),concrete=paint(gray),grass=M.grass;
  const asphalt=paint(0x5e6260),cream=paint(0xe2d4ab),canal=yilanRiverMaterial(T,tex);
  const lanes=[1290,1840,2330,3050,3780];
  const wall=(s,x)=>lanes.some(a=>Math.abs(s-a)<14)||Math.abs(s-455)<17||x>0&&s>=7490&&s<8350&&x<214;
  const from=(arr,k)=>arr[Math.floor(rnd(k)*arr.length)];
  const patch=(start,end,x1,x2,h,mat,step=8)=>yilanStrip(api,start,end,step,s=>[
    [x1,southLevel(s)+h],[x2,southLevel(s)+h]],mat);
  // Recessed balconies, roof parapets and water tanks break up the
  // otherwise flat town silhouettes as seen from the higher railway.
  function home(s,x,levels,w,depth,k,tile=false){
    if(wall(s,x)||s>7500&&s<8250&&x>0&&x<220)return;
    const base=southLevel(s),h=levels*3.16,f=lot(s,x,base),cap=from(caps,k+17);
    if(!blocks.has(levels))blocks.set(levels,[]);
    const out=Math.abs(x)>118;
    blocks.get(levels).push({s,lat:x,h:base+h/2-.37,sx:depth,sy:h+.8,sz:w,c:from(homes,k+1)});
    if(tile){
      for(const d of [-1,1]){
        f(0,d*depth*.25,h+depth*.072,w+.96,depth*.55+.42,.22,cap,'box',-d*.28);
        f(0,d*(depth*.5+.15),h,w+1,.14,.31,0xaca48c);
      }
      f(0,0,h+.142*depth,w+1,.31,.24,0x664d43);
      if(out)return;
      f(0,-depth/2-1.4,3.02,w+1,3.3,.16,0x766955,'box',.095);
      for(let q=-w/2;q<=w/2;q+=3.6)f(q,-depth/2-2.66,1.42,.15,.13,2.85,brick);
      return;
    }
    f(0,0,h+.11,w+.54,depth+.5,.27,cap);
    f(-.1*w,.12*depth,h+1.14,w*.66,depth*.57,2.13,cap);
    if(out)return;
    f(-.1*w,.13*depth,h+2.24,w*.7,depth*.62,.18,gray);
    const tx=w*.32;
    f(tx,-depth*.29,h+1.28,1.55,1.55,2.26,0xa9b5b7,'round');
    for(const off of [.27,1.28,2.3])f(tx,-depth*.29,h+off,1.6,1.6,.08,steelBlue,'round');
    for(let l=1;l<levels;l++){
      const z=l*3.16;
      f(0,-depth/2-.55,z,w,1.25,.22,gray);
      f(0,-depth/2-1.08,z+.47,w,.18,.9,white);
      f(0,-depth/2-1.12,z+.99,w,.12,.13,coal);
      if(l%2)f(0,-depth/2-.56,z+.67,1.23,.65,1.08,0x557749,'crown');
    }
    if(Math.abs(x)<66){
      f(0,-depth/2-1.05,3.46,w+1,2.38,.17,cap,'box',.136);
      for(const d of [-1,1])f(d*(w/2-.3),-depth/2-1.75,1.61,.33,.37,3.24,gray);
      f(-w*.38,-depth/2-1.22,5.51,1.09,1.63,3.56,from([0xaa3b23,0x3f7068,0x385574],s));
      for(let j=0;j<4;j++)f(-w*.38,-depth/2-2.08,4.44+j*.69,.6,.09,.23,0xffd086,'arch');
    }
  }
  const steelBlue=0x536268;
  // More wooded foothills beyond the rice terraces on the west,
  // diminishing to low windbreaks on the seaward horizon.
  yilanStrip(api,PMIN+30,PMAX-30,15,s=>{
    const x=431+45*Math.sin(s*.0038),h=.72+.071*Math.sin(s*.009)+.05*Math.cos(s*.022)+.023*Math.cos(s*.075);
    return [[x,-28],[x+80,22*h],[x+161,52*h],[x+243,42*h],[x+345,91*h],[x+437,104*h],
      [x+575,78*h],[x+750,164*h],[x+930,229*h],[x+1240,305*h]];
  },R3x.valleyArt.islandRidge);
  // Cross streets and their worn edge markings are below the railway.
  for(const s of lanes){
    const w=s===1840||s===2330?8.8:4.1;
    for(const d of [-1,1]){
      patch(s-w,s+w,0,d*298,.14,asphalt,2);
      patch(s-.108,s+.108,0,d*298,.165,cream,1);
      for(const sign of [-1,1]){
        const mark=s+sign*(w-.64);
        patch(mark-.084,mark+.084,0,d*275,.176,M.white);
      }
      for(let j=0;j<4;j++)box(s+(j-1.5)*1.23,d*22,southLevel(s)+.2,2.86,.025,.55,white);
    }
  }
  for(const d of [-1,1]){
    const x=d<0?-48:54;
    patch(290,1120,x-5,x+5,.17,asphalt);
    patch(290,1120,x-.1,x+.1,.21,cream);
    patch(451,459,d*22,d*157,.162,asphalt,2);
    patch(454.87,455.13,d*22,d*157,.19,cream);
    const gate=lot(455,0);
    // The truss runs along the road approach with warning heads facing traffic.
    for(const t of [-1,1]){
      const x0=d*8.72;
      gate(t*4.58,x0,2.9,.18,.18,5.94,coal);
      for(let k=0;k<6;k++)gate(t*4.58,x0,.19+k*.35,.27,.26,.34,k%2?coal:0xe7ac3c);
      gate(0,x0,5.86+t*.35,9.45,.13,.11,steelBlue);
      gate(t*1.93,x0,5.88,.93,.44,.53,0x242726);
      for(const j of [-1,1])gate(t*1.93+.21*j,x0+d*.22,5.89,.29,.04,.29,0xa73922);
    }
    for(let j=0;j<13;j++)gate.bar([-4.55+j*.7,d*8.72,j%2?5.54:6.17],[-3.85+j*.7,d*8.72,j%2?6.17:5.54],.067,coal);
    for(let q=294;q<1270;q+=14){
      const k=d*q;
      home(q,d*(26+6*rnd(k)),2+Math.floor(rnd(k+48)*3),12,13,k,rnd(q)<.17);
      home(q,d*(72+rnd(k+23)*7),3+Math.floor(rnd(k+14)*3),12,14,k+11);
      if(Math.abs(q-455)>13){
        tree(q+5,d*(13+4*rnd(k)),southLevel(q+5),5.4+6*rnd(k+8),k);
        shrub(q,d*11,southLevel(q),2.71,1.95,k+1);
      }
    }
    for(let s=303;s<857;s+=5.2){
      if(Math.abs(s-455)<10)continue;
      const x=d<0?-4.55:8.65;
      box(s,x,.72,.23,1.58,5.29,0x827d72);
      box(s,x,1.54,.38,.16,5.33,0xb0a99b);
      box(s,x,.98,.37,2.02,.34,gray);
      if(rnd(s)>.28)shrub(s,d<0?-6:10,southLevel(s),2.46,2.3+2*rnd(s-90),s);
    }
  }
  // Farm irrigation and service track below the viaduct. The carriage
  // window looks down on different water, soil, and planting textures.
  for(const [lo,hi] of [[1300,1829],[1851,2319],[2342,3039],[3061,3769],[3790,3970]]){
    patch(lo,hi,-16,-12,.126,canal);
    for(const x of [-16,-12])patch(lo,hi,x-.21,x+.21,.24,concrete);
    patch(lo,hi,-11.4,-7,.13,shade);
    patch(lo,hi,-6.8,23,.06,grass);
    for(let s=lo+5;s<hi;s+=10){
      const k=s*4;
      if(rnd(k)<.65)tree(s,12+rnd(k+6)*9,-7.11,4+8*rnd(k+2),k);
      if(rnd(k+15)<.65)shrub(s,-17.67,-7.03,1.27+rnd(k)*1.37,1.4+rnd(k+5)*1.22,k);
      if(rnd(k+19)>.4)tree(s,-71-rnd(k+5)*150,-7,6.7+7*rnd(k+9),k+1);
    }
    for(let q=lo+46;q<hi-10;q+=111){
      const x=-41-92*rnd(q);
      home(q,x,1+Math.floor(2.4*rnd(q-9)),18,11,q,true);
      patch(q-11,q+11,x-10,x+10,.1,shade);
      patch(q+10,q+13,-223,-16,.12,shade);
      tree(q-9,x+9,-6.93,10,q+89);
    }
  }
  // The wide highway meets the road bridge west of the railway.
  patch(1110,3970,29,53,.105,asphalt);
  for(const x of [29.6,33.26,48.74,52.43])patch(1110,3970,x-.09,x+.09,.158,M.white);
  patch(1110,3970,40.31,41.69,.132,grass);
  for(let q=1120;q<3960;q+=7.2){
    if(lanes.some(s=>Math.abs(s-q)<13))continue;
    const y=southLevel(q),k=Math.floor((q-1120)/7.2+.1);
    if(k%5===0){
      const pole=lot(q,41,y);
      pole(0,0,4.73,.146,.16,9.46,steelBlue);
      for(const d of [-1,1]){
        pole.bar([0,0,8.02],[0,d*2.24,9.57],.092,steelBlue);
        pole(0,d*2.51,9.51,.44,1.34,.14,0xffdd9e,'arch');
      }
      pools.push([q,41,20,21,y+.19]);
    }
    for(const d of [-1,1])box(q,41+d*4.29,y+.158,.162,.025,3.48,white);
    if(rnd(q+63)>.77){
      const d=rnd(q+32)>.5?1:-1;
      const car=lot(q,41+d*(rnd(q-15)>.5?2.47:6.12),y+.1);
      car(0,0,.67,4.24,1.84,.79,from([0xa2ada9,0xe8e5da,0x27424a,0x892c17],q+2));
      car(.08,0,1.22,2.51,1.61,.61,0x304658);
      car(.08,0,1.56,2.43,1.69,.13,0xc4ccc0);
      for(const k of [-1,1]){
        car(2.12*d,k*.59,.77,.06,.44,.19,0xffebb3,'arch');
        for(const e of [-1,1])car(1.34*e,k*.85,.35,.71,.76,.24,0x272f30,'round',Math.PI/2);
      }
    }
  }
  for(let s=1316;s<2099;s+=24){
    home(s,75,2+Math.floor(rnd(s+5)*5),20,16,s);
    if(s<1600)home(s,-42,3,18,14,s-1);
  }
  for(let s=1320;s<3960;s+=19){
    if(!wall(s,56))tree(s,55.4,southLevel(s),8+6*rnd(s),s);
    if(s>2620&&rnd(s)>.71)home(s,88+rnd(s+6)*69,2,12,9,s,true);
  }
  // Warm brick walls, pitched roofs, open galleries and a planted dome
  // around the county park. Distant landmarks are compressed in depth.
  for(const q of [2190,2254,2401,2460]){
    const h=lot(q,134,-7);
    h(0,0,6.21,49,22,12.74,brick);
    for(const d of [-1,1]){
      h(0,d*5.61,14.2,52,12.7,.46,0x874736,'box',-d*.31);
      h(0,d*11,10.79,50,.68,.57,0xe2c5a0);
      for(let j=-5;j<=5;j++){
        h(4.33*j,d*11.2,7,2.94,.77,6.2,0x466166);
        h(4.33*j,d*12,6,.48,.92,12,0xdfb88d);
      }
    }
    h(0,0,16,52,.85,.58,0x68372d);
    for(let i=0;i<10;i++)tree(q-26+5*i,84+21*rnd(q+i),-7,9+5*rnd(q+i*4),q*i);
  }
  const dome=lot(2506,173,-7);
  for(let j=0;j<11;j++)dome(0,0,j+.4,48-j*2.2,48-j*2.2,1.25,0x77934c,'round');
  for(const [a,b] of [[292,3960],[5360,6550],[6594,9720]]){
    for(const d of [-1,1]){
      for(let q=a+36;q<b-27;q+=26){
        const k=d*q,city=q<1550||q>7130;
        const x=d*(city?(q>8340?99:121):166);
        if(!city&&rnd(k)<.6)continue;
        if(!wall(q,x)){
          if(city||q<2100||q>2600)home(q,x+(rnd(k-6)-.5)*19,city?3+Math.floor(5*rnd(k)):2,19,17,k);
          tree(q+9,x-d*13,southLevel(q+9),9+8*rnd(k-4),k+2);
        }
      }
      for(let q=a+34;q<b-39;q+=34){
        const k=q+7*d,x=d*(239+50*rnd(k+2));
        if(rnd(k+1)>.29)tree(q,x,southLevel(q),9+10*rnd(k+3),k+7);
        if(q>7090||q<1780)home(q,x+d*18,4+Math.floor(rnd(k)*6),22,18,k);
      }
    }
  }
  // Small groups of trees and workshops behind the service road, rather
  // than a continuous row that would hide the station buildings.
  for(const [fromS,toS,x] of [[5470,5870,-67],[5623,5875,72],[5924,6530,69],[5933,6542,-72],[6621,7150,-64]]){
    for(let q=fromS;q<toS;q+=18){
      const k=q*5;
      if(rnd(k+91)>.35)home(q,x,1+Math.floor(rnd(k+19)*3),15,11,k,true);
      for(let i=0;i<3;i++){
        const t=q+5*i,off=x-Math.sign(x)*(8+11*rnd(t));
        tree(t,off,0,6+7*rnd(t+1),k+i);
        shrub(t,off-3,.02,2+rnd(t+9),2.26+rnd(t+4),t-21);
      }
    }
  }
  for(let s=6818;s<7146;s+=4.4){
    if(s>6926&&s<7009)continue;
    shrub(s,-10.6,.01,2.4,1.5+2*rnd(s),s);
    if(rnd(s+1)>.69)tree(s,-13,.01,5.3+4*rnd(s+2),s+11);
  }
  const cube=new T.BoxGeometry();
  for(const [n,list] of blocks)batch(cube,facade(n),list,790,true);
  flush();yilanPools(api,pools);
}
