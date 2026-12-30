'use strict';
// North-Link station throats. The opposing main clears one extra road at
// Yongle and the central island at Hanben. Trains, wire and ties share it.
function northPassing(s){
  if(ROUTE.journey.id==='northHeping')
    return (11.2-LOOP_LAT)*smooth(16072,16270,s)*(1-smooth(16672,16872,s));
  return 4.2*smooth(4515,4630,s)*(1-smooth(5300,5378,s));
}

// Layout references, north to south. Turnout lengths are fitted to the
// game's stop marks and to the clear spans of the six river bridges.
// https://tip.railway.gov.tw/tra-tip-web/tip/file/e90150be-2093-4a89-ae93-afa34da7d7ed#page=21
// https://blair-kate.blogspot.com/2013/05/blog-post.html
// https://itaiwan.moe.gov.tw/doc/local_info.php?doc=92&id=938
// https://www.ttsb.gov.tw/1243/22450/37357/post
function northTrack(api){
  const {T,M,scene,batch}=api;
  const {lot,flush}=touristLots(api);
  const gray=0x969f9e,steel=0x52636a,iron=0x353b3c,oxide=0x784e36;
  const half=ROUTE.gauge/2,paths=[],beds=new Map(),ties=[];
  const heping=ROUTE.journey.id==='northHeping';
  const player=()=>0,other=loopLat;
  const ballast=M.trackBed||M.ballast;
  const uvCentre=Math.hypot(.9,.3)+1.9;

  // Combine all the extra rail faces by material and sector instead of
  // submitting a new ribbon for every face of every track in the yard.
  function bundle(s,mat){
    const start=Math.floor(s/400)*400,key=start+'-'+mat.id;
    let g=beds.get(key);
    if(!g){g={start,mat,p:[],uv:[],ix:[]};beds.set(key,g)}
    return g;
  }
  function complete(){
    for(const {start,mat,p,uv,ix} of beds.values()){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setIndex(ix);
      if(mat!==M.wire)g.computeVertexNormals();
      const m=mat===M.wire?new T.LineSegments(g,mat):new T.Mesh(g,mat);
      m.receiveShadow=mat!==M.wire;
      scene.add(m);R3x.yilanTiles.push([m,start,start+400]);
    }
    const sleeper=new T.BoxGeometry(),uv=sleeper.attributes.uv;
    // As on the running roads, only the top face carries both tie plates.
    for(let k=0;k<uv.count;k++)if(k<8||k>=12)uv.setY(k,.96+.04*uv.getY(k));
    // The buried underside is never visible, even at the outer shoulder.
    sleeper.setIndex([...sleeper.index.array].filter((v,i)=>i<18||i>=24));
    batch(sleeper,M.sleeperMat||new T.MeshLambertMaterial(),ties,365);
    flush();
  }
  function point(s,axis){
    const f=fr(s),x=axis(s),t=f.th+Math.atan2(axis(s+.5)-axis(s-.5),1-kAt(s)*x);
    return [f.x+x*f.rx,f.y,f.z+x*f.rz,Math.cos(t),Math.sin(t),f.th-t];
  }
  function route(a,b,axis,base,wired=true){
    paths.push({a,b,axis,wired});
    const profiles=[[ballast,[[-2.16,-.026],[-1.43,.29],[1.43,.29],[2.16,-.026]]]];
    for(const x of [-half,half]){
      profiles.push([M.rust,[[x-.036,.38],[x-.036,RT-.01],[x+.036,RT-.01],[x+.036,.38]]],
        [M.steel,[[x-.033,RT+.001],[x+.033,RT+.001]]]);
    }
    for(let start=a;start<b;){
      const end=Math.min(b,(Math.floor(start/400)+1)*400),count=Math.ceil((end-start)/1.65);
      // Left and right rails share their material buffer. Each strip
      // must connect to its own previous section across that interleave.
      const faces=profiles.map(([mat,row])=>({g:bundle(start,mat),row,prev:0}));
      for(let j=0;j<=count;j++){
        const s=start+(end-start)*j/count,[x,y,z,dx,dz]=point(s,axis);
        for(const face of faces){
          const {g,row,prev}=face,here=g.p.length/3;
          for(let i=0;i<row.length;i++){
            const [v,h]=row[i],k=g.p.length/3;
            g.p.push(x+dx*v,y+h,z+dz*v);
            g.uv.push(g.mat===ballast?(v+uvCentre)*.6:i,s*.6);
            if(j&&i)g.ix.push(prev+i-1,k-1,prev+i,k-1,k,prev+i);
          }
          face.prev=here;
        }
        if(wired){
          const g=bundle(start,M.wire),k=g.p.length/3;
          for(const h of [RT+5.45,RT+6.3])g.p.push(x,y+h,z);
          g.uv.push(0,0,1,1);
          if(j)g.ix.push(k-2,k,k-1,k+1);
        }
      }
      start=end;
    }
    for(let i=Math.ceil(a/.6);i*.6<b;i++){
      const s=i*.6,x=axis(s),delta=x-base(s),gap=Math.abs(delta);
      if(gap<.55)continue;
      // An extended timber meets the stock rail on a switch. Keep its
      // edge clear of the existing through sleepers to avoid flicker.
      const w=Math.min(2,gap);
      ties.push({s,lat:x+Math.sign(delta)*(2-w)/2,h:.336,sx:w,sy:.103,
        sz:.211,ry:point(s,axis)[5],c:wired?(i%3?0xb0afa2:0x979a92):0x775949});
    }
  }

  // Locate each crossing nose by solving for one gauge of divergence.
  // Rails curve through the turnout; only the short point motor is rigid.
  function turnout(q,d,len,axis,base){
    let lo=0,hi=len;
    for(let i=0;i<12;i++){
      const n=(lo+hi)*.5,s=q+n*d;
      if(Math.abs(axis(s)-base(s))<2*half)lo=n;else hi=n;
    }
    const s=q+hi*d,e=Math.sign(axis(s)-base(s)),f=lot(s,0);
    function check(path,side){
      for(const [a,b] of [[-2.43,-1.83],[-1.83,1.83],[1.83,2.43]]){
        const tip=t=>[t,path(s+t)+side*(half-(Math.abs(t)>2?.185:.098)),RT-.042];
        f.bar(tip(a),tip(b),.067,iron,'box',.08);
      }
    }
    check(base,-e);check(axis,e);
    const motor=lot(q+4*d,0),x=base(q+4*d);
    motor(0,x+1.37*e,.448,.86,.56,.24,iron);
    motor(0,x+1.37*e,.584,.87,.57,.054,gray);
    motor(0,x+.72*e,.407,.098,1.48,.051,iron);
    motor(d*.78,x+1.55*e,.563,.31,.31,.36,steel);
    motor(d*.78,x+1.55*e,.785,.31,.31,.084,0xe5dba2);
  }
  function loop(a,b,x,rise,fall,base,wired=true,path=null){
    const axis=path||(s=>base(s)+x*smooth(a,a+rise,s)*(1-smooth(b-fall,b,s)));
    route(a,b,axis,base,wired);
    turnout(a,1,rise,axis,base);
    if(fall)turnout(b,-1,fall,axis,base);
    return axis;
  }
  function ladder(base,n,side,a,b,step=44,wired=0){
    for(let i=0;i<n;i++)base=loop(a+i*step,b-i*step,side*4.48,step,step,base,i<wired);
  }
  // Same maintenance sidings and clearances on both visits to Nan'ao.
  function nanao(s){
    // Clear the road crossing 382 m past the southbound stop mark.
    loop(s-335,s+339,-11.2,112,149,player);
    const west=loop(s-335,s+339,11.2,112,149,other);
    ladder(west,2,1,s-223,s+163,54);
  }
  // The pointwork is fitted to the playable distance between each set of
  // portals, platforms and bridges. Siding groups follow the station views
  // and OpenStreetMap contributors' track layout. The industrial leads and
  // the outlying cement works yard at Heping are condensed.
  // https://blair-kate.blogspot.com/2011/09/blog-post_06.html
  // https://jp-shitman.blogspot.com/2013/07/blog-post_25.html
  // https://jp-shitman.blogspot.com/2013/07/blog-post_24.html
  // https://www.openstreetmap.org/#map=16/24.2999/121.7544
  function southernYards(){
    nanao(0);
    // Wuta's two refuge roads begin just clear of the double-track portal.
    loop(3243,4034,-11.2,148,161,player);
    loop(3250,3978,11.2,151,154,other);

    // Hanben. Leave a working apron on the Pacific side, with three
    // storage roads beyond the eastern reception track. The mountain-side
    // fan follows the curvature of the opposing road around the island.
    const coast=loop(15618,17334,-7.8,184,177,player);
    const loading=loop(15867,17216,-5.4,94,104,coast,false);
    ladder(loading,2,-1,16120,17078,60);
    ladder(other,3,1,15891,17320,72,1);

    // Paired crossovers on the north approach to Heping. Split the
    // sleepers between the two parent tracks as each crossover joins.
    for(const [a,from,to] of [[20262,player,other],[20348,other,player]]){
      const len=69,b=a+len,path=s=>from(s)+(to(s)-from(s))*smooth(a,b,s);
      route(a,b,path,s=>s<a+len/2?from(s):to(s));
      turnout(a,1,len,path,from);
      turnout(b,-1,len,path,to);
    }
    const east=loop(20463,21285,-11.2,126,137,player);
    ladder(east,2,-1,20590,21148,49,1);
    // The outer receiving line opens before the island loops. Its
    // western ladder carries the long rows of cement wagons.
    const west=loop(20447,21391,11.2,144,141,other);
    const receiving=loop(20261,21532,4.48,100,99,west,true);
    ladder(receiving,6,1,20371,21424,50,1);
  }

  // The Yilan pair leaves on the driver's left. The station itself uses
  // the same track centres and fan spacing as the inbound Luodong trip.
  const branchEnd=1088,lastArm=1016; // continue both rails behind the wooded slope
  const exit=s=>-.000173*Math.max(0,s-294)**2;
  const outer=s=>exit(s)-11*smooth(-560,-336,s)+6.5*smooth(114,294,s);
  if(heping)southernYards();
  else{
    const east=loop(-560,branchEnd,-11,224,0,player,true,outer);
    const west=loop(-580,325,11,224,196,other);
    ladder(east,3,-1,-364,117,72);
    ladder(west,6,1,-350,315,47);
    loop(294,branchEnd,-1,110,0,player,true,exit);

    // Yongle. On the east side a stopping train uses the side platform.
    // The island in the west separates the northbound road from the yard.
    const thru=()=>LOOP_LAT;
    loop(4515,5378,-4.2,115,78,other,true,thru);
    const westY=loop(4641,5297,11.2,170,70,other);
    // The west industrial lead has a third deck over Baimi Creek.
    const limestone=s=>s<4641?other(s):westY(s);
    const rock=loop(3960,5226,5.2,118,58,limestone,false,s=>limestone(s)+
      (5.2-.72*smooth(4641,4811,s))*smooth(3960,4078,s)*(1-smooth(5168,5226,s)));
    ladder(rock,3,1,4784,5202,46);
    // Dong'ao is bracketed by the short tunnel and the south river deck.
    loop(10546,11135,-11.2,95,164,player);
    const westD=loop(10546,11135,11.2,95,164,other);
    // The separate bridge at Dong’ao South Creek carries the factory road.
    const cement=s=>s>11135?other(s):westD(s);
    const powder=loop(10622,11606,4.48,54,118,cement,false,s=>cement(s)+
      (4.48+.72*smooth(10971,11135,s))*smooth(10622,10676,s)*(1-smooth(11488,11606,s)));
    ladder(powder,2,1,10676,11005,49);
    nanao(18900);
  }

  // Rows of industrial wagons. Compare the open, tapered P35BH
  // bodies and the much taller, ribbed P35CH covered powder hoppers.
  // https://www.travel-taiwan-rail.idv.tw/Taiwan_trains/page/Freight.htm
  // https://art.archives.gov.tw/tw/art/382-10996.html
  // Contact shade in the yards also reaches wagons outside the near
  // shadow camera. Fade out over the shoulders of the ballast bed.
  const shade=new T.MeshBasicMaterial({transparent:true,depthWrite:false,
    map:api.tex(128,8,(ctx,w,h)=>{
      const g=ctx.createLinearGradient(0,0,w,0);
      for(const [u,a] of [[0,0],[.22,.29],[.5,.46],[.78,.29],[1,0]])
        g.addColorStop(u,'rgba(18,21,26,'+a+')');
      ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    })});
  function rake(start,x,n,covered){
    const deep=0x31383b,cream=0xe2e0d0,dark=0x242a2d,frame=0x54575a;
    const spacing=covered?12.12:10.98,w=spacing-1.34;
    api.ribbon(start-spacing*.44,start+spacing*(n-.56),8,[[x-1.94,RT+.01],[x+1.94,RT+.01]],
      shade,{u:1/3.88,v:0,receive:false});
    for(let i=0;i<n;i++){
      const s=start+spacing*i,f=lot(s,x),panel=covered?0xc9cdca:i%3?0x9b9d95:0x858884;
      // Axle positions are fixed in each bogie; the running diameter
      // includes the flange below rail level. The end ladders stand clear.
      f(0,0,1.583,spacing-.86,2.42,.24,deep);
      f(0,0,1.375,spacing,1.04,.211,dark);
      for(const d of [-1,1]){
        const a=d*(w*.5-1.26);
        f(a,0,1.24,2.73,1.26,.43,dark);
        for(const t of [-1,1]){
          const axis=a+t*.85;
          for(const side of [-1,1]){
            f(axis,side*.541,RT+.389,.817,.817,.135,dark,'round',Math.PI/2);
            f(axis,side*.743,RT+.389,.26,.26,.35,frame,'round',Math.PI/2);
          }
          f(a,t*.82,RT+.484,2.21,.16,.284,deep);
          f(a,t*.858,RT+.562,.58,.19,.319,frame);
          f(d*(w*.5-.5),t*1.27,1.455,.9,.05,.104,0xd2b665);
        }
        f(d*(w*.5+.16),0,1.33,.22,2.49,.42,iron);
      }
      for(const d of [-1,1]){
        f(0,d*.97,1.847,w,1.12,.14,panel,'box',d*.91);
        for(let j=-1;j<=1;j++){
          f(j*2.55,d*1.142,1.655,1.6,.137,.23,gray);
          f(j*2.55,d*1.212,1.655,.82,.053,.132,deep);
        }
      }
      const h=covered?2.18:.976,roof=2.214+h;
      f(0,0,2.22+h/2,w,2.539,h,panel);
      f(0,0,roof,w+.06,2.627,.074,frame);
      for(const d of [-1,1]){
        f(0,d*1.276,2.234,w,.131,.112,frame);
        const ribs=covered?13:5;
        for(let j=0;j<=ribs;j++){
          const off=w*(j/ribs-.5);
          f(off,d*1.293,2.225+h*.5,.078,.096,h,covered?cream:gray);
        }
        f(-w*.31,d*1.329,2.59,1.48,.039,.34,deep);
        for(const u of [-1,1])f(-w*.31,d*1.36,2.59+u*.076,.92,.038,.04,cream);
        f(w*.42,d*1.33,2.73,.14,.05,.29,0xe2b33c);
      }
      if(covered){
        for(const d of [-1,1]){
          f(0,d*.658,roof+.125,w,1.37,.087,cream,'box',-d*.186);
          f(-w*.5-.185,d*.37,roof-.99,.085,.083,2.72,tin);
        }
        for(const j of [-1,0,1])f(j*3.46,0,roof+.32,1.81,.65,.15,gray);
        for(let j=0;j<8;j++)f(-w*.5-.189,0,1.996+j*.341,.069,.78,.058,frame);
      }else{
        f(0,0,roof+.075,w-.17,2.4,.084,deep);
        for(let j=-2;j<=2;j++)f(j*1.68,0,roof+.058,2.43,2.38,.52,0x555953,'rock');
        for(const d of [-1,1])f(0,d*1.365,2.78,1.73,.053,.13,0x82493b);
      }
    }
  }
  function serviceWalk(a,b,x){
    // Cable trough and inspection walk between the receiving roads.
    const stone=0xaaa898;
    for(let s=a;s<b;s+=3){
      const f=lot(s,x);
      f(0,0,.128,2.97,.93,.285,stone);
      f(0,.53,.11,2.98,.21,.243,0x86847b);
      if((s-a)%78)continue;
      f(0,0,.34,.68,.58,.17,iron);
      f(0,0,5.29,.146,.146,9.84,steel);
      f(0,0,10.1,.18,2.39,.12,gray);
      for(const d of [-1,1]){
        f.bar([0,0,9.41],[0,d*.91,10.1],.069,steel);
        f(0,d*.94,10.33,.82,.56,.25,steel,'box',d*.52);
        f(0,d*1.01,10.2,.72,.45,.056,0xffe9bc,'arch',d*.52);
      }
    }
  }
  const tin=0x717e7e;
  if(heping){
    serviceWalk(16170,16855,-3.9);
    serviceWalk(20720,21160,35.56);
    rake(16280,-17.68,9,false);
    rake(20635,28.84,16,true);
    rake(20846,42.28,14,false);
  }else{
    rake(4863,28.56,12,false);
    rake(10743,24.36,12,true);
  }

  // Cantilevers turn with the Yilan pair. In station yards the same
  // contact wires are slung from steel lattice portals on concrete poles.
  function mast(f,a,x){
    f(a,x,3.91,.283,.283,7.93,gray,'round');
    f(a,x,.31,.53,.53,.71,0xb4b1a8);
    f(a,x,5.32,.314,.314,.112,steel,'round');
    f(a,x,7.39,.318,.318,.159,steel,'round');
  }
  function arm(f,m,d,tilt=0){
    const p=(u,h)=>[-d*u*Math.sin(tilt),m+d*u*Math.cos(tilt),h];
    const [a,x]=p(3,0);
    mast(f,a,x);
    f.bar(p(3,6.82),p(-.39,6.82),.069,tin);
    f.bar(p(3,7.39),p(.22,6.82),.056,steel);
    f.bar(p(3,5.32),p(.65,6.82),.076,steel);
    f.bar(p(1.17,6.49),p(.65,5.99),.058,steel);
    f.bar(p(.65,5.99),p(-.15,5.99),.058,iron);
    for(let i=0;i<4;i++){
      const u=2.68-.091*i;
      f.bar(p(u-.024,6.82),p(u+.024,6.82),.176,oxide);
    }
  }
  function portal(f,wires,roads){
    const bounds=[Math.min(...wires),Math.max(...wires)].map((x,i)=>{
      const d=i?1:-1;
      // If a siding is peeling off at this section, shift the support
      // to the first clear bay rather than placing it in the turnout.
      // Keep the eastern masts off Yongle's tactile paving.
      let m=x+d*(i===0&&x===0?3:2.24);
      while(roads.some(r=>Math.abs(r-m)<2))m+=.25*d;
      mast(f,0,m);
      return m;
    });
    const [left,right]=bounds,w=right-left,n=Math.ceil(w/1.07);
    for(const h of [7.34,7.99])f(0,left+w/2,h,.23,w+.31,.11,steel);
    for(let i=0;i<n;i++){
      f.bar([0,left+w*i/n,i%2?7.34:7.99],[0,left+w*(i+1)/n,i%2?7.99:7.34],.064,tin);
    }
    for(const x of wires){
      f(0,x,6.69,.081,.081,1.45,steel);
      f(0,x,5.99,.067,.96,.065,tin);
      for(let k=0;k<4;k++)f(0,x,7.2-k*.073,.19,.19,.045,oxide);
    }
  }
  function yilanArms(f,s){
    for(const axis of [outer,exit]){
      const m=axis(s),t=Math.atan2(axis(s+.5)-axis(s-.5),1-kAt(s)*m);
      arm(f,m,axis===outer?-1:1,t);
    }
  }
  function support(s){
    const f=lot(s,0),wires=[0,other(s)],roads=wires.slice();
    const split=!heping&&s>530&&s<branchEnd;
    if(split&&s<lastArm-16)yilanArms(f,s);
    for(const p of paths){
      if(s<=p.a||s>=p.b||split&&(p.axis===outer||p.axis===exit))continue;
      const x=p.axis(s);
      roads.push(x);
      if(p.wired&&wires.every(v=>Math.abs(x-v)>.62))wires.push(x);
    }
    if(wires.length>2||roads.some(x=>Math.abs(x-other(s)-3)<2)){
      portal(f,wires,roads);
    }else{
      arm(f,0,-1);
      arm(f,other(s),1);
    }
  }
  function daylight(a,b){
    const n=Math.max(1,Math.round((b-a)/42));
    for(let i=0;i<=n;i++){
      const s=a+(b-a)*i/n;
      // Clear the pedestrian spans without doubling the support spacing.
      if(heping)support(Math.abs(s-3583)<9?3573:Math.abs(s-382)<8?370:s);
      else if((s<-159||s>-119)&&(s<5080||s>5096))support(s);
    }
    // The same wire material draws the vertical droppers. They follow
    // each diverging road, not a straight line between two supports.
    for(let s=a+6;s<b;s+=8){
      const g=bundle(s,M.wire),f=fr(s),wires=[0,other(s)];
      for(const p of paths)if(p.wired&&s>p.a&&s<p.b)wires.push(p.axis(s));
      for(const x of wires){
        const k=g.p.length/3;
        for(const h of [RT+5.45,RT+6.3])g.p.push(f.x+f.rx*x,f.y+h,f.z+f.rz*x);
        g.uv.push(0,0,1,1);g.ix.push(k,k+1);
      }
    }
  }
  let first=PMIN+36;
  for(const [a,b] of ROUTE.tunnels){
    daylight(first,a-5);
    first=b+5;
  }
  daylight(first,PMAX-36);
  if(!heping)yilanArms(lot(lastArm,0),lastArm);
  complete();
}
