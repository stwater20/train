'use strict';
// The zones are local chainages. Keep the route's published kilometre
// origin for scenery seeds, so starting further along a line doesn't
// transplant its skyline to the first station. All offsets are scenic.
function traStructure(s){
  if(ROUTE.journey.id==='kecheng'&&s>1110&&s<1350)return true;
  return railTunnel(s)||ROUTE.journey.zones.some(([a,b,k])=>s>=a-4&&s<=b+4&&
    (k==='underground'||k==='river'||k==='estuary'||k==='viaduct'));
}

// Overlay rock tunnels on top of landscape zones. A portal can cut
// a boundary between orchards and a hill, but must never split there.
function traSectors(){
  const {zones}=ROUTE.journey;
  const intervals=new Set(zones.flatMap(([s,e])=>[s,e]));
  for(const [s,e] of ROUTE.tunnels||[]){
    if(s>0&&s<END)intervals.add(s);
    if(e>0&&e<END)intervals.add(e);
  }
  const edges=[...intervals].sort((a,b)=>a-b),out=[];
  for(let i=1;i<edges.length;i++){
    const a=edges[i-1],b=edges[i],middle=(a+b)*.5;
    const kind=railTunnel(middle)?'underground':zones.find(([,e])=>e>middle)[2];
    if(out.length&&out.at(-1)[2]===kind)out.at(-1)[1]=b;
    else out.push([a,b,kind]);
  }
  return out;
}

function traShore(s,origin){
  return 36+4*Math.sin(.011*(s+origin))+2.7*Math.cos(.035*s);
}

function traRuralViaduct(){
  return ['south-link','hualien-taitung','pingtung'].includes(ROUTE.journey.line)||
    ROUTE.journey.id==='sanyi';
}

function traRockBore(s,e){
  return !ROUTE.journey.zones.some(([a,b,k])=>k==='underground'&&a<e&&b>s);
}

/* Chainage across the river, transverse distance downstream. Keep the
   channels in the same frame as the deck and use the exact same function
   to plant the floodplain. No vegetation is placed in open water. */
function traRiver(a,b,estuary){
  const length=b-a,trip=ROUTE.journey;
  const phase=6.28*rnd(a+trip.stations[0][2]+trip.line.length*529);
  const alpine=['mountain','hualien-taitung','south-link'].includes(trip.line);
  const open=estuary||length<165;
  const type=(Math.floor(phase*7)+trip.line.length)%3;
  const level=Math.min(fr(a).y,fr(b).y,fr((a+b)*.5).y)-8.95;
  const bed=(s,x)=>{
    const t=(s-a)/length;
    const edge=Math.min(t,1-t);
    const q=x*.007+phase;
    const ripples=.15*Math.sin(s*.21+Math.sin(q*8))+.12*Math.cos(x*.14+s*.19);
    const bar=.08*Math.sin(q*2)+.045*Math.sin(q*4.7)+.04*Math.sin(q*.61);
    const c=.46+.065*Math.cos(phase*2)+bar;
    const main=Math.abs(t-c);
    const branch=Math.abs(t-(.73+.065*Math.cos(q*2.7)-bar*.77));
    const cut=Math.abs(t-(.235+.088*Math.cos(q*.47)+.046*Math.sin(q*3.2)));
    const w=(open?.245:alpine?.043:.087)+.023*Math.sin(q*4.1);
    const delta=Math.min(main-w,open?.5:branch-.035,type===1||open?.5:cut-.028);
    const datum=level-fr(s).y;
    const levee=smooth(.001,Math.min(.15,31/length),edge);
    const bump=Math.cos(x*.032+s*.13)*.33+Math.sin(q*6.7+s*.027)*.39+ripples;
    const above=clamp(delta*27,-1.79,1.22)+bump;
    const y=(-.087+.31*Math.sin(q*3)*levee)*(1-levee)+(datum+above)*levee;
    return [y,y-datum,levee,bump];
  };
  return {bed,level,type,alpine};
}

function traRiverGround(api,a,b,estuary,terrain,flow,extent){
  const {T,ribbon,scene}=api,{bed,level,alpine}=traRiver(a,b,estuary);
  const pos=[],uv=[],colors=[],indices=[],tint=new T.Color();
  const wet=new T.Color(0x748078),sand=new T.Color(alpine?0xbfc1b9:0xb3a990);
  const leaf=new T.Color(alpine?0x648440:0x73933d),reed=new T.Color(0x9ca456);
  const nz=Math.max(26,Math.ceil((b-a)/6)),nx=62;
  for(let j=0;j<=nz;j++){
    const s=a+(b-a)*j/nz,f=fr(s);
    for(let i=0;i<=nx;i++){
      const x=extent*(2*i/nx-1),[y,dry,lev,bump]=bed(s,x);
      pos.push(f.x+f.rx*x,f.y+y,f.z+f.rz*x);
      uv.push(x*.091,s*.1);
      tint.copy(wet).lerp(sand,smooth(-.03,.63,dry));
      tint.lerp(reed,smooth(.91,1.55,dry+.21*bump));
      tint.lerp(leaf,smooth(1.33,1.93,dry+bump));
      tint.multiplyScalar(.94+.09*Math.sin(x*.13+s*.087)+.08*rnd(i+720*j));
      colors.push(tint.r,tint.g,tint.b);
      const k=pos.length/3-1;
      if(i&&j)indices.push(k-nx-2,k-nx-1,k,k-nx-2,k,k-1);
    }
  }
  const g=new T.BufferGeometry();
  for(const [name,v,stride] of [['position',pos,3],['color',colors,3],['uv',uv,2]])
    g.setAttribute(name,new T.Float32BufferAttribute(v,stride));
  g.setIndex(indices);g.computeVertexNormals();
  const mesh=new T.Mesh(g,terrain);
  mesh.receiveShadow=true;
  scene.add(mesh);R3x.yilanTiles?.push([mesh,a,b]);
  ribbon(a,b,6,[[-extent,0],[extent,0]],flow,{rise:z=>level-fr(z).y,u:.13,v:.17});
}

function traGround(api){
  const {T,M,ribbon,tex,S0,S1}=api;
  const trip=ROUTE.journey,origin=trip.stations[0][2];
  const mix=(a,b,t)=>a+(b-a)*t;
  const rock=M.ballast.clone();rock.color.setHex(0xb6b1a3);
  const sediment=tex(256,256,(ctx,w,h)=>{
    ctx.fillStyle='#f4f3e6';ctx.fillRect(0,0,w,h);
    for(let j=0;j<4100;j++){
      ctx.fillStyle=['#3e4b3432','#fffefd9d','#66655f38','#58604722'][j%4];
      ctx.fillRect(w*rnd(j+6),h*rnd(j+74),1.5+rnd(j)*6,.71+.96*rnd(j+2));
    }
  },true);
  const banks=new T.MeshLambertMaterial({map:sediment,vertexColors:true,side:T.DoubleSide});
  const channel=yilanRiverMaterial(T,tex);
  // Break up regular bands across broad reaches. Keep Lambert shading
  // and the route's existing river clock, fog and rain response.
  const materialFlow=channel.onBeforeCompile;
  channel.onBeforeCompile=(shader,renderer)=>{
    materialFlow.call(channel,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('vec2 uvA=vUv+',`
      vec2 bankUV=vUv+.27*vec2(sin(.37*vUv.y+.173*vUv.x),cos(.71*vUv.x-.31*vUv.y));
      vec2 uvA=bankUV+`).replace('vec2 uvB=vUv*','vec2 uvB=bankUV*')
      .replace('.78+.22*sin(vUv.y*1.9+sheetB.g)*sin(vUv.x*1.8)',
        '.84+.18*sin(bankUV.y*1.08+sheetB.g+sheetA.g)*sin(bankUV.x*.89+bankUV.y*.33)');
  };
  if(['mountain','hualien-taitung','south-link'].includes(trip.line))channel.color.setHex(0xb8defb);
  else if(trip.line==='north')channel.color.setHex(0xafd0c9);
  const liner=new T.MeshLambertMaterial({color:0x30383e,side:T.DoubleSide});
  const girder=new T.MeshLambertMaterial({color:0x7f8280,side:T.DoubleSide});
  const coastal=kind=>kind==='coast'||kind==='port';
  const sea=trip.zones.some(zone=>coastal(zone[2]))?R3x.valleyArt?.kit?.surface(shenaoWater)||channel:channel;
  const mountains=R3x.valleyArt?.islandRidge||
    new T.MeshLambertMaterial({color:0x487459,side:T.DoubleSide});
  const fields=!!M.ground.uniforms?.rice;
  const west=trip.line==='coast'||trip.line==='north';
  const eastCoast=trip.line==='south-link';
  const valley=trip.line==='hualien-taitung';
  const spur=trip.line==='jiji'||trip.line==='neiwan';
  const zones=traSectors();
  zones[0][0]=S0;zones.at(-1)[1]=S1;
  const side=trip.line==='north'&&origin<3000?-1:1;
  const extent=246;
  // Scallop only the open side of the coastline. Towers and tracks
  // stay put on the clifftop. Keep a shelf behind both platforms.
  function shore(s){
    return traShore(s,origin);
  }
  for(const [s,e,kind] of zones){
    if(kind==='river'||kind==='estuary'||kind==='viaduct'){
      // Reserve the full station envelope only where a high-level stop
      // sits on the viaduct. Inner beams run straight below the rails.
      const edge=(s,x)=>{
        const f=traApron(s),d=Math.sign(x);
        return (d>0?loopLat(s):0)+d*(Math.abs(x)+6.6*f);
      };
      ribbon(s,e,4,[[-4,-.034],[4,-.034],[4,-.51],[-4,-.51]],M.concrete,
        {project:edge,closed:true,cast:true});
      ribbon(s,e,4,[[-3.1,-.5],[3.1,-.5],[2.45,-1.9],[-2.45,-1.9]],girder,
        {project:(s,x)=>x+(x>0?loopLat(s):0),closed:true,caps:true,cast:true});
      for(const d of [-1,1]){
        const x=3.92*d;
        ribbon(s,e,4,[[x,-.1],[x,.38],[x-d*.21,.38],[x-d*.21,-.1]],M.concrete,{project:edge});
        for(const y of [.75,1.29])ribbon(s,e,4,[[x,y],[x,y+.074],[x-d*.084,y+.074]],girder,{project:edge});
      }
      if(kind==='viaduct'){
        const rural=traRuralViaduct();
        ribbon(s,e,7,[[-extent,-9.1],[extent,-9.1]],rural?M.ground:M.asphalt,
          {fields:rural&&fields,u:rural?1/160:.1,v:rural?1/160:.1});
        for(const a of [s,e])ribbon(a-.7,a+.7,2,[[-extent,-10.2],[-extent,-.09],[extent,-.09],[extent,-10.2]],girder,{closed:true,caps:true});
      }else traRiverGround(api,s,e,kind==='estuary',banks,channel,extent);
      continue;
    }
    if(kind==='underground'){
      ribbon(s,e,5,[[-extent,-.09],[extent,-.09]],rock,{u:.43,v:.43});
      // The roof covers both catenaries. It opens out gradually into a
      // station box, past the ends of the public platforms.
      const rockBore=traRockBore(s,e);
      const roof=rockBore?[[-5,-.1],[-5,5.63],[-4.7,6.93],[-4.01,7.89],[-2.73,8.52],
        [-1.6,8.76],[1.6,8.76],[2.73,8.52],[4.01,7.89],[4.7,6.93],[5,5.63],[5,-.1]]:
        [[-5,-.1],[-5,7.3],[-3.6,8.55],[3.6,8.55],[5,7.3],[5,-.1]];
      ribbon(s,e,4,roof,liner,{project:traBore,cast:true});
      if(rockBore){
        // Roll the wooded crest up and away from each exposed portal.
        // No crown vertices can drop below the concrete lining.
        const half=Math.min(175,(e-s)/2);
        const crest=z=>Math.min(47,half*.42)*smooth(0,half,Math.min(e-z,z-s));
        const rise=z=>crest(z)*(.81+.11*Math.sin(z*.039)+.085*Math.sin(z*.056));
        const project=(z,x)=>x*(1+crest(z)*.016)+.26*crest(z)*Math.sin(.026*z);
        for(const z of [s,e-half]){
          ribbon(z,z+half,4,[[-96,-52],[-67,-36],[-44,-9],[-33,-3.7],[-21,5],
            [-13,10.01],[-8,12.6],[-3,14.44],[5,13.8],[12,10.81],[18,8.6],
            [23,4.65],[37,-12],[61,-29],[88,-50]],mountains,{rise,project});
        }
      }
      for(const d of [-1,1]){
        const x=4.97*d;
        ribbon(s,e,4,[[x,1.15],[x-d*.37,1.15],[x-d*.37,.43],[x,.43]],girder,{project:traBore});
        ribbon(s,e,4,[[x,3.14],[x,3.39]],M.concrete,{project:traBore});
      }
      continue;
    }
    const open=coastal(kind),wet=kind==='field'||kind==='orchard';
    const apron=kind==='city'||kind==='industrial'||kind==='port';
    const ground=wet?M.ground:apron?M.asphalt:M.grass;
    const left=open&&side<0?-36:-extent,right=open&&side>0?36:extent;
    if(open&&eastCoast){
      ribbon(s,e,5,[[left,-.084],[9,-.084]],ground,{u:.13,v:.13});
      ribbon(s,e,4,[[9,-.084],[16,-4.8],[36,-4.8]],ground,
        {project:(z,x)=>x===36?shore(z):x,u:.16,v:.16});
    }else ribbon(s,e,6,[[left,-.084],[right,-.084]],ground,{fields:wet&&fields,
      project:(s,x)=>open&&x===36*side?side*shore(s):x,u:wet?1/160:.13,v:wet?1/160:.13});
    ribbon(s,e,5,[[-5.25,-.08],[-3.7,-.013],[3.7,-.013],[5.25,-.08]],rock,{
      project:(z,x)=>x+(x>0?loopLat(z):0),u:.56,v:.62
    });
    if(open){
      const dock=kind==='port',depth=dock?3.8:trip.line==='south-link'?13.6:5.8;
      const base=dock?0:depth*1.23;
      const project=(z,x)=>side*(shore(z)+x);
      ribbon(s,e,6,[[0,eastCoast?-4.8:-.084],[base,-depth-1.6]],dock?M.concrete:rock,{project,u:.24,v:.24});
      ribbon(s,e,6,[[27,-depth],[72,-depth],[extent*2,-depth]],sea,
        {project:(z,x)=>project(z,x-27+base*.78),fields:sea!==channel,u:.04,v:.065});
      for(const a of [s,e])ribbon(a-.56,a+.56,3,[[eastCoast?-24:0,-.09],[extent,-.09],[extent,-depth-1],[eastCoast?-24:0,-depth-1]],rock,
        {project,closed:true,caps:true});
    }
  }
  // Far slopes are ribbons in world X, not a perpendicular offset
  // around each bend. The latter folds back across the track at radii
  // smaller than the mountains' setback. Share just one ridge material.
  for(const d of [-1,1]){
    const heights=zones.map(([, ,k])=>{
      if(coastal(k)&&d===side)return -36;
      if(k==='hill'||k==='coast'||k==='underground'&&eastCoast)return eastCoast||valley?208:142;
      if(valley)return d>0?261:155;
      if(spur||trip.line==='mountain'||trip.line==='south-link')return 132;
      return d>0&&west?19:56;
    });
    const ridge=z=>{
      let i=0;
      while(i<zones.length-1&&z>zones[i][1])i++;
      let h=heights[i];
      const [a,b]=zones[i];
      const w=Math.min((b-a)*.5,300);
      if(i&&z-a<w)h=mix((heights[i-1]+h)/2,h,smooth(a,a+w,z));
      if(i+1<zones.length&&b-z<w)h=mix((heights[i+1]+h)/2,h,smooth(-b,w-b,-z));
      return h;
    };
    for(let a=S0;a<S1;a+=880){
      const b=Math.min(S1,a+880),n=Math.ceil((b-a)/20),p=[],idx=[];
      for(let i=0;i<=n;i++){
        const s=a+i*(b-a)/n,f=fr(s),m=origin+s;
        const h=ridge(s),near=clamp((h-66)/127,0,1);
        for(let j=0;j<6;j++){
          const l=m+546*j+d*171;
          const skirt=[145,214,281,407,595,820][j]-near*[88,87,75,54,36,11][j];
          const noise=.71+.20*Math.sin(l*.0038)+.083*Math.sin(l*.013)+.044*Math.cos(l*.027)+.013*Math.sin(l*.046);
          const y=j?h*noise*[0,.13,.35,.62,.51,1.16][j]-5:-21;
          p.push(f.x+d*(skirt+9*Math.sin(.012*l)),f.y+y,f.z);
          const k=p.length/3-1;
          if(i&&j){
            if(d<0)idx.push(k-7,k,k-6,k-7,k-1,k);
            else idx.push(k-7,k-6,k,k-7,k,k-1);
          }
        }
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));
      g.setIndex(idx);g.computeVertexNormals();
      api.scene.add(new T.Mesh(g,mountains));
    }
  }
}

function traApron(s){
  for(const st of STATIONS){
    const a=platformEntry(st),b=platformEnd(st);
    if(s>=a-58&&s<=b+58)return smooth(a-58,a-10,s)*(1-smooth(b+10,b+58,s));
  }
  return 0;
}
function traBore(s,x){
  return (x>0?loopLat(s):0)+x+Math.sign(x)*8.8*traApron(s);
}

function traLandscape(api){
  const {T,M,tree,shrub,box,lamp,batch,ribbon,facade}=api;
  const {line,stations}=ROUTE.journey,origin=stations[0][2];
  const {lot,flush}=touristLots(api),sides=[-1,1];
  const seed=[...line].reduce((n,c)=>(n*31+c.charCodeAt(0))%65437,origin);
  const south=line==='south-link';
  const branch=line==='jiji'||line==='neiwan',warm=line==='pingtung'||south;
  const steel=0x5d7076,cream=0xe5dfc9,brick=0xad6044,red=0xab4127,wood=0x754629;
  const glass=0x345363,dark=0x324247,reed=0xc2a977;
  const busy=(s,pad=0)=>CROSSINGS.some(z=>Math.abs(z-s)<pad+13)||
    STATIONS.some(st=>s>platformEntry(st)-pad-18&&s<platformEnd(st)+pad+26);
  const blocks=new Map(),cylinders=[],pillars=[];
  const cube=new T.BoxGeometry();
  // Separate actual windowed floors from plain ledges. Only five façade
  // textures are ever needed, with the shared night-light atlas.
  function block(s,x,base,h,n,k,close){
    if(!blocks.has(n))blocks.set(n,[]);
    const tints=[0xded3bd,0xcdc5bf,0xe8e4d2,0xdabca2,0x9daeb3,0xd2beac];
    const sign=Math.sign(x),w=close?10+rnd(k+111)*4:15+rnd(k+36)*4;
    const l=(close?12:17)+rnd(k+10)*4;
    const c=tints[Math.floor(rnd(k+11)*tints.length)];
    blocks.get(n).push({s,lat:x,h:base+h*.5-.38,sx:w,sy:h+.76,sz:l,c});
    if(!close)return;
    const street=x-sign*w*.5;
    box(s,x,base+h+.17,w+.48,.35,l+.42,cream);
    box(s-1,x,base+h+1.48,.53*w,2.6,.39*l,steel);
    if(n<8){
      const awning=[0x4a7375,0x5b837a,0x995443,0x53708a][Math.floor(rnd(k+39)*4)];
      box(s,street-sign*1.27,base+3.23,2.7,.19,l+.21,awning,sign*.117);
      for(const d of sides)box(s+d*(l*.5-.12),street-sign*2.3,base+1.47,.28,3.14,.25,c);
      box(s,street-sign*1.3,base+.09,3,.47,l,0xa0a39d);
      cylinders.push({s,lat:x+sign*w*.26,h:base+h+1.16,sx:1.45,sy:1.77,sz:1.45,c:0xadbbba});
    }else{
      for(const d of sides)box(s+d*l*.38,street-sign*.38,base+h*.5,.86,h,.58,steel);
      box(s,street-sign*.41,base+h*.75,.9,.8,l+.4,0x9cb6bc);
    }
  }
  // Raised or flooded right of way, in a continuous track frame. The
  // handrails follow the same widening as the tapered deck above.
  function bridge(a,b,kind){
    const count=Math.max(1,Math.round((b-a)/(kind==='viaduct'?30:37)));
    for(let j=0;j<=count;j++){
      const s=a+(b-a)*j/count,x=loopLat(s)*.5,w=2*x+5.4+11*traApron(s);
      box(s,x,-2.3,w,.87,2.18,0xb1afa4);
      box(s,x,-2.74,w*.77,.37,1.99,0x96978e);
      pillars.push({s,lat:x,h:-6.52,sx:w*.45,sy:7.58,sz:1.84,c:0xa9aba7});
      if(kind!=='viaduct')box(s,x,-8.36,w*.69,1.1,3.82,0x726e63);
    }
    for(let s=a+1;s<b;s+=3.6)for(const d of sides){
      const x=d*(3.88+6.6*traApron(s))+(d>0?loopLat(s):0);
      box(s,x,.81,.088,.99,.09,steel);
    }
    if(kind==='viaduct')return;
    const {bed,alpine}=traRiver(a,b,kind==='estuary');
    for(let x=-116;x<116;x+=6){
      if(Math.abs(x)<11)continue;
      for(const s of [a+4,b-4]){
        const k=Math.round(x+seed+s);
        const z=s+(s===a?1:-1)*rnd(k)*Math.min(24,(b-a)*.091);
        const [h]=bed(z,x);
        if(rnd(k+8)>.3)tree(z,x,h-1,6+rnd(k+40)*6,k);
        shrub(z,x+1,h-.71,3.5,2.01+rnd(k+19)*2.2,k+17);
      }
    }
    for(let s=a+22;s<b-15;s+=13)for(let x=-124;x<115;x+=14){
      if(Math.abs(x)<9)continue;
      const k=Math.round(x*223+seed+s);
      const [h,above]=bed(s,x);
      if(above>.97&&rnd(k)>.48){
        shrub(s,x,h-.51,2.1+rnd(k+27)*2.4,1.36+rnd(k+8)*1.64,k);
        if(above>1.54&&rnd(k+34)>.68)tree(s,x+2,h-.8,4.1+4.3*rnd(k+55),k);
      }else if(alpine&&above>-.19&&rnd(k+53)>.76){
        const draw=lot(s,x,h-.48);
        for(let j=0;j<3;j++)draw(1.92*j,j,0,2.4,3.9,2.33,j%2?0xaaa99e:0x838580,'rock',j*.4);
      }
    }
    if(line==='pingtung'&&a+origin>13500&&a+origin<18000)oldBridge(a,b);
  }

  // Kaoping: the present line is upstream of the old brick piers.
  // TRA Railway Bridges, §6.8.1, 63.5 m truss spans, 15.1 m high.
  // https://www.railway.gov.tw/tra-tip-web/tip/file/b805e746-9353-412c-8551-234566fc4a83#page=81
  function oldBridge(a,b){
    const span=63.5,t=0x485757;
    for(const d of sides){
      const n=Math.min(5,Math.floor((b-a)*.37/span));
      const draw=lot(d<0?a+span*n*.5:b-span*n*.5,37,-1.1);
      for(let j=0;j<=n;j++){
        const z=(j-n*.5)*span;
        draw(z,0,-6.2,3.8,9,6.4,0x736c60,'round');
        draw(z,0,-2.1,3.37,8.36,3.64,brick,'round');
        draw(z,0,-.48,3.68,8.7,.66,0xaaa194);
        if(j===n)continue;
        draw(z+span*.5,0,0,span,5.4,.46,0x6d6252);
        for(const u of [-2.71,2.71]){
          draw(z+span*.5,u,.35,span,.37,.62,t);
          for(let i=0;i<10;i++){
            const y=i=>Math.min(15.1,6.9+2.12*Math.min(i,10-i));
            const x=z+i*6.35;
            draw.bar([x,u,.37],[x,u,y(i)],.31,t);
            draw.bar([x,u,y(i)],[x+6.35,u,y(i+1)],.44,t);
            draw.bar([x,u,i<5?y(i):.4],[x+6.35,u,i<5?.4:y(i+1)],.24,t);
            if(u>0)draw(x,0,y(i),.24,5.44,.28,t);
          }
          draw(z+span,u,3.62,.32,.35,6.92,t);
        }
      }
    }
  }

  function bore(a,b){
    const rockBore=traRockBore(a,b);
    const trim=line==='north'?0x347786:line==='south'||line==='pingtung'?0xa57445:0x678168;
    for(let s=a+1.8;s<b;s+=6.4){
      const stop=traApron(s)>.98;
      for(const d of sides){
        const wall=traBore(s,4.78*d);
        box(s,wall,rockBore?2.77:3.63,.51,rockBore?5.63:7.46,.27,stop?0xc5cbc6:0x535860);
        if(stop){
          box(s,wall+d*.09,3.66,.14,7.41,6.46,0xc6c8c2);
          box(s,wall-d*.05,3.52,.2,.55,6.43,trim);
          box(s,wall-d*.21,3.72,.56,7.47,.71,0xf1eddf);
          lamp(s,wall-d*.75,6.3,.39,.18,5.77,0xfff5d7);
        }else if((s-a)%19.2<6.4){
          box(s,wall-d*.21,4.23,.57,.43,2.27,dark);
          lamp(s,wall-d*.51,4.19,.095,.17,2,0xffe5ba);
        }
      }
      if(ROUTE.electric&&(s-a)%32<6.4){
        // The line wires run continuously, including through tunnels.
        // Suspend both contact wires from the roof instead of using
        // the trackside poles that serve daylight sections.
        for(const x of loopLat(s)>2?[0,loopLat(s)]:[0]){
          box(s,x,7.67,.09,1.86,.13,steel);
          box(s,x,8.42,1.06,.21,.33,dark);
          box(s,x,6.79,.94,.08,.16,0x99a9ac);
          box(s,x,6.39,.039,.86,.042,steel);
          for(let n=0;n<4;n++)box(s,x,7+n*.099,.22,.046,.21,0xb0b9b4);
        }
      }
      if(stop){
        box(s,loopLat(s)*.5,8.08,25+loopLat(s),.46,.74,0x969e9d);
        for(const x of [-2.8,loopLat(s)+2.8])lamp(s,x,7.75,.21,.13,5.4,0xddf5ff);
      }
    }
    for(const s of [a,b]){
      const center=loopLat(s)*.5;
      const draw=lot(s,center);
      const half=5+center+8.8*traApron(s);
      draw(0,0,9.93,3.2,half*2+11,3.24,0xa1a39c);
      draw(0,0,11.68,3.59,half*2+12,.36,0x6c7271);
      if(rockBore){
        const front=s===a?-1.77:1.77;
        // A segmented precast collar frames the opening. Its centre
        // is set on the midpoint of both roads, not on the cab.
        for(let j=-10;j<=10;j++){
          const angle=j*Math.PI/20;
          const x=half*Math.sin(angle),height=5.36+3.44*Math.cos(angle);
          draw(front,x,height,.77,1.15,.81,0xb6b9af,'box',-Math.atan2(3.44*Math.sin(angle),half*Math.cos(angle)));
          if(height<8.43)draw(0,x+(x<0?-.39:.39),(height+8.46)*.5,3.05,1.42,8.56-height,0x979d98);
        }
      }
      for(const d of sides){
        draw(0,d*(half+3),4,3.5,6,8.85,0x999e96);
        draw(0,d*(half+7),3.33,4.5,3.5,7.5,0x8c918c);
        draw(0,d*(half+9),2.14,5.5,2.5,5.4,0x7a8274);
        if(rockBore){
          for(let j=0;j<12;j++)tree(s+(rnd(s+j)-.5)*7,d*(half+14+2*j),0,11+9*rnd(j+s+13),s+j);
          for(let j=0;j<8;j++)draw(1.47*(s===a?1:-1),d*(j*2.6),12.3+1.45*rnd(s+j),7.3,7.52,4.21,0x607a3e,'foliage');
        }
      }
    }
  }

  function mill(s,x,h,k){
    const draw=lot(s,x,h),wall=rnd(k)>.66?0x98aeb0:0xc0c8c5;
    const tiles=rnd(k+8)>.5?0x617f8a:0x765c55;
    draw(0,0,3.75,34,14,8.2,wall);
    for(const d of sides){
      draw(0,d*3.76,8.52,35.32,7.85,.28,tiles,'box',-d*.19);
      draw(0,d*7.36,7.7,35,.22,.39,steel);
      draw(0,d*7.03,5.56,33,.21,1.83,glass);
    }
    draw(0,0,9.23,35.6,.62,.23,steel);
    for(let i=-16;i<=16;i+=4)draw(i,-7.18,4,.23,.34,8.1,steel);
    draw(-7,-7.29,2.08,5.22,.36,4.31,dark);
    draw(-7,-8.14,4.33,6.04,2.31,.19,tiles,'box',.12);
    if(rnd(k+15)<.37)for(const z of [-10,-4,2,8]){
      draw(z,11,6.21,4.55,4.55,13,0xaaafab,'round');
      draw(z,11,12.91,4.66,4.66,.41,steel,'round');
    }
  }

  function crane(s,side){
    const b=lot(s,side*25);
    for(const z of [-5,5]){
      for(const u of [-3.3,3.3]){
        b(z,u,.71,2.5,1.3,1.44,dark);
        b.bar([z,u,1.4],[z*.72,u*.72,17],.81,red);
      }
      b.bar([z*.72,0,24],[z*.72,21,17],.14,steel);
      b.bar([z*.72,0,24],[z*.72,-10,17],.14,steel);
      b(z*.72,5,17,1.1,33,1.06,red);
      b(z*.72,0,20,.83,.85,8.3,red);
    }
    b(0,0,24,8,.86,.84,red);b(0,7,16.34,7.3,3.4,1.33,cream);
    for(const z of [-3,3])b(z,7,12.9,.086,.086,6,steel);
    b(0,7,9.9,7.4,1.69,.5,reed);
    for(let i=0;i<7;i++)for(let j=0;j<1+i%2;j++)b(11+i*3,1,1.27+2.57*j,2.97,9.5,2.51,[red,glass,steel][(i+j)%3]);
  }

  // Two independent tied arches stand out against the low paddy fields
  // south of Yuli. Use the same frame as the rails for every rib and
  // hanger, including on the bend. All overhead ties clear the wire.
  function kecheng(){
    const vermilion=new T.MeshLambertMaterial({color:0xe73422});
    for(const a of [1120,1232]){
      const b=a+108;
      const rise=z=>{
        const q=(z-a)/54-1;
        return Math.sqrt(94*94-54*54*q*q)-Math.sqrt(94*94-54*54);
      };
      for(const d of sides){
        const x=d*4.51;
        const profile=[[x-.45,.18],[x+.45,.18],[x+.45,1.29],[x-.45,1.29]];
        const project=(s,u)=>u+(d>0?loopLat(s):0);
        ribbon(a,b,2,profile,vermilion,{project,closed:true,cast:true});
        ribbon(a,b,2,profile,vermilion,{project,rise,closed:true,cast:true});
        for(let s=a+6;s<b;s+=6){
          const y=rise(s),u=project(s,x);
          box(s,u,.71+y*.5,.17,y,.23,0xcd3423);
          box(s,u,1.29,.38,.66,.47,red);
          box(s,u,y+.27,.38,.59,.48,red);
          if(d>0&&y>9.1&&(s-a)%12===0)box(s,loopLat(s)*.5,y+.63,loopLat(s)+9.21,.55,.68,0xdf3522);
        }
        for(const s of [a,b])box(s,project(s,x),.75,1.49,1.47,2.11,red);
      }
    }
  }

  // Duoliang's former platform is a viewpoint, never an extra stop.
  // The running line has moved seaward, leaving the red balustrade on
  // the hillside. Use short panels so the edge follows the curve.
  function duoliang(){
    const rail=0xd03a23;
    ribbon(17043,17195,3,[[-23,-.1],[-23,3.84],[-10,3.84],[-10,-.1]],M.concrete,{closed:true,caps:true});
    for(const z of [17043,17195])for(let n=0;n<13;n++){
      box(z+(z===17043?-1:1)*(n*.56+.28),-15,1.91-.15*n,5,3.85-.3*n,.64,0xa8a7a2);
    }
    for(let z=17044;z<17195;z+=2){
      box(z,-10.22,4.53,.11,1.37,.13,rail);
      for(const y of [4.02,4.49,5.18])box(z,-10.22,y,.11,.11,2.08,rail);
      if(z%10===0)box(z,-9.87,1.83,.4,3.92,.91,0x93938c);
    }
    const b=lot(17128,-12,3.84);
    for(const d of sides){
      b(1.74*d,0,1.96,.2,.2,3.94,dark);
      b(d*1.74,0,3.54,.29,1.22,.16,steel);
    }
    b(0,0,3.76,5.6,1.3,.16,red);
    b.board(0,-.21,2.5,4.5,1.17,'多　良','#493c32');
  }

  function blades(){
    const p=[],ix=[];
    for(let i=0;i<3;i++){
      const a=i*Math.PI*2/3,c=Math.cos(a),s=Math.sin(a),off=p.length/3;
      for(const [u,v] of [[-.45,0],[.56,0],[1.48,8],[.63,27],[-.16,32],[-1.47,8]])p.push(0,u*s+v*c,u*c-v*s);
      for(let j=1;j<5;j++)ix.push(off,off+j,off+j+1);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setIndex(ix);geo.computeVertexNormals();
    const rotor=new T.MeshLambertMaterial({side:T.DoubleSide,color:0xedeadf});
    const clock=R3x.valleyArt?.kit?.weather?.time;
    if(clock)rotor.onBeforeCompile=shader=>{
      shader.uniforms.railWind=clock;
      shader.vertexShader='uniform float railWind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float theta=railWind*.63;
        transformed.yz=mat2(cos(theta),sin(theta),-sin(theta),cos(theta))*transformed.yz;
      `);
    };
    return {geo,rotor};
  }
  const turbines=[];
  function turbine(s,x,y){
    const draw=lot(s,x,y);
    draw(0,0,25,4.1,4.1,50.8,0xd3d8d3,'taper');
    draw(0,0,50.6,3.26,7.4,3,0xe2e6dc);
    draw(0,-4,50.6,3.65,2.88,3.69,cream,'round',Math.PI*.5);
    turbines.push({s,lat:x-Math.sign(x)*5.61,h:y+50.6,ax:rnd(s)*2});
  }
  function works(s,x,h){
    const b=lot(s,x,h);
    b(0,0,7,38,15,14.3,brick);
    for(let j=-16;j<=16;j+=4){
      b(j,-7.57,8,2.95,.2,7,glass);
      b(j,-7.76,8,.21,.28,7,cream);
      b(j,-7.98,4.61,3.38,.83,.19,steel);
      b(j,0,15.21,5.26,15.66,.24,steel,'box',0,-.49);
    }
    b(0,11,18,4.61,4.61,36.7,0xad694d,'taper');
    for(const i of [29,32,35])b(0,11,i,3.46,3.46,1.11,cream,'round');
    for(const z of [-13,-6,7,14]){
      b(z,11,10,5.7,5.7,20.3,0xd3c6aa,'round');
      b(z,11,20.32,6,6,1.07,dark,'taper');
    }
  }
  function shed(s,x){
    const b=lot(s,x);
    b(0,0,2.17,20,7.9,4.6,wood);
    b(0,0,.45,21,10.81,1,0x89877e);
    for(const d of sides)b(0,d*2.38,5.37,22,5.1,.34,0x36484f,'box',-.35*d);
    b(0,0,6.26,22.5,.58,.29,dark);
    for(let j=-9;j<=9;j+=3){
      b(j,-3.99,2.67,2.62,.19,2.46,glass);
      b(j,-4.13,2.73,2.79,.13,.12,reed);
      for(const d of [-1,0,1])b(j+d*.62,-4.11,2.66,.1,.13,2.38,cream);
      b(j,-5.01,2.42,.24,.24,3.84,wood);
    }
    b(0,-4.54,4.16,22,1.61,.22,0x3f5057,'box',.13);
    for(const d of sides)for(let i=0;i<4;i++)for(let j=0;j<4-i;j++){
      b(d*(12.1+.67*j+i*.31),0,.33+.59*i,.66,7.9,.66,i%2?reed:wood,'round',Math.PI*.5);
    }
  }
  function orchard(a,b,d){
    const vines=line==='south'&&origin+a<22000;
    for(let s=a+6;s<b-5;s+=11){
      if(CROSSINGS.some(z=>Math.abs(z-s)<15))continue;
      const k=s+seed;
      for(let j=0;j<4;j++){
        const x=d*(20+j*7.2);
        if(vines){
          box(s,x,1.2,.14,2.54,.16,0x97836b);
          box(s,x,2.38,.12,.14,11.14,wood);
          shrub(s,x,1.93,3.37,1.25,k+j);shrub(s+5,x,2,3.38,1.07,k+j+2);
        }else{
          tree(s+(j%2)*3,x,0,4.7+2.8*rnd(k+11*j),k+23*j);
          shrub(s+4,x,0,2,2.1+rnd(k+j+123),k+21*j);
        }
      }
    }
  }
  function avenue(a,b,d,h){
    const middle=d*20.4;
    ribbon(a,b,4,[[middle-3.67,h-.03],[middle+3.67,h-.03]],M.asphalt);
    for(const u of [-3.63,3.63])ribbon(a,b,4,[[middle+u-.17,h],[middle+u+.17,h],[middle+u+.17,h+.15]],M.concrete);
    for(let s=a+4;s<b-3;s+=12){
      box(s,middle,h+.005,.1,.037,4.15,0xf4da87);
      if((s-a)%48>12)continue;
      const sign=rnd(s+seed+11)>.49?1:-1;
      const x=middle+sign*1.52,k=s+seed;
      const c=[cream,0xb5c1c3,0x354f63,0x9c3631,0xe0af63][Math.floor(rnd(k+1)*5)];
      const bus=rnd(k+61)>.91;
      box(s,x,h+.33,1.67,.61,bus?8.6:3.9,dark);
      box(s,x,h+.69,1.84,.59,bus?8.96:4.16,c);
      box(s,x,h+(bus?1.83:1.15),1.69,bus?1.43:.55,bus?8.83:2.39,glass);
      box(s,x,h+(bus?2.6:1.45),1.76,.15,bus?8.96:2.23,c);
      box(s+sign*(bus?4.51:2.1),x,h+.78,1.5,.12,.07,0xb72314);
      const u=middle-d*3.43;
      box(s,u,h+3.73,.136,7.56,.18,steel);
      box(s,u+d*.96,h+7.48,2.1,.15,.17,dark);
      lamp(s,u+d*1.79,h+7.36,.79,.1,.31,0xffedbf);
    }
  }

  function terraces(a,b,d,kind,h){
    const town=kind==='town',plants=kind==='industrial';
    const gap=plants?44:town?25:19;
    for(let s=a+gap*.5;s<b-gap*.42;s+=gap){
      const k=seed+s+d*193;
      const x=d*(35+3.4*rnd(k+10));
      if(plants){
        if(line==='south'&&Math.abs(origin+s-101900)<24)works(s,x,h);
        else if(rnd(k+41)>.15)mill(s,x,h,k);
        if(rnd(k)>.37)block(s,d*76,h,16,5,k,false);
      }else{
        if(rnd(k+65)>(town?.29:.12)){
          const f=town?2:rnd(k+97)<.33?3:5;
          block(s,x,h,f*3.39,f,k,true);
        }else tree(s,x,h,9+5*rnd(k+8),k);
        if(town&&rnd(k+23)<.56)continue;
        if(!town&&(s-a)%57<19){
          const n=rnd(k+95)>.59?14:8;
          block(s,d*(68+15*rnd(k)),h,n*3.25,n,k+31,false);
        }
        if(!town&&line==='mountain'&&origin+s>65300&&d>0&&origin+s<67400&&rnd(k+11)>.86){
          cylinders.push({s,lat:105,h:h+26,sx:17,sy:52.45,sz:17,c:0x668b9d});
          for(let j=1;j<15;j++)cylinders.push({s,lat:105,h:h+j*3.7,sx:17.6,sy:.38,sz:17.6,c:0xe6ddd2});
        }
      }
      if(!busy(s,4)&&rnd(k+8)>.18)tree(s,d*14.1,h,6.48+3.16*rnd(k+89),k+44);
      if(!busy(s,6)&&kind!=='viaduct'){
        box(s,d*11,.51,.22,1.22,gap+.18,steel);
        box(s,d*11,1.17,.37,.13,gap+.18,0xc4c5ba);
      }
    }
  }
  function country(a,b,d,k){
    const green=line==='jiji'&&origin+a<19900&&origin+b>15700&&d<0;
    const forest=k==='hill'||green;
    if(green)avenue(a,b,d,0);
    if(k==='orchard'&&!green)orchard(a,b,d);
    if(k==='field'&&b-a>60&&!green){
      const x=d*14.7;
      ribbon(a,b,5,[[x-1.15,-.076],[x-.78,.11],[x+.78,.11],[x+1.15,-.076]],M.grass,{u:.3,v:.3});
      ribbon(a,b,5,[[x-.52,.118],[x+.52,.118]],M.water);
    }
    const stride=forest?6.5:k==='orchard'?24:33;
    for(let s=a+stride*.5;s<b-stride*.4;s+=stride){
      if(CROSSINGS.some(z=>Math.abs(z-s)<12))continue;
      if(ROUTE.journey.id==='kecheng'&&s>1070&&s<1370)continue;
      if(ROUTE.journey.id==='duoliang'&&s>17026&&s<17213)continue;
      const i=s+seed+139*d;
      if(forest){
        const x=d*((busy(s,8)?25:12)+rnd(i+24)*3);
        const y=10+rnd(i)*6;
        if(!green||Math.abs(x)<16)tree(s,x,0,y,i);
        tree(s+rnd(i)*3,d*(green?27:30+rnd(i+5)*11),0,y+3,i+5);
        if(!busy(s,3))shrub(s,d*(d<0?8:11),0,2.1+1.07*rnd(i),1.17+rnd(i+79)*2.1,i);
        if((s-a)%36<7)tree(s,d*(52+rnd(i+5)*6),0,23+rnd(i+17)*7,i+911);
      }else{
        if(k==='field'&&rnd(i+6)>.79){
          const x=d*(51+28*rnd(i+44));
          block(s,x,0,6.1,2,i,false);
          box(s,x,6.19,19.77,.48,21.53,0x547c84);
          for(let q=0;q<4;q++)tree(s+q*5-7,x-d*13,0,8+4*rnd(i+q),i+73*q);
        }
        if(!busy(s,5)&&rnd(i+2)>.54){
          shrub(s,d*10.6,0,1.99,1.3+rnd(i+7),i);
          if(rnd(i+4)>.35)tree(s+3,d*11.8,0,4.6+2.4*rnd(i+19),i+2);
        }
        if(warm&&k==='field'&&(s-a)%170<36){
          const b=lot(s,37*d);
          for(let j=0;j<4;j++){
            const y=7+rnd(i+j)*3.1;
            b(j*3.71,0,y*.5,.28,.28,y+.3,0x938363,'taper');
            for(let q=0;q<5;q++){
              const angle=q*Math.PI*.4;
              b.bar([j*3.71,0,y],[j*3.71+2.34*Math.sin(angle),2.34*Math.cos(angle),y-.61],.39,0x6e933a,'foliage',1.63);
            }
          }
        }
      }
    }
  }
  const zones=traSectors();
  zones[0][0]=-362;zones.at(-1)[1]=END+425;
  const coastSide=line==='north'&&origin<3000?-1:1;
  for(const [a,b,kind] of zones){
    if(kind==='underground'){bore(a,b);continue;}
    if(kind==='river'||kind==='estuary'||kind==='viaduct'){
      bridge(a,b,kind);
      if(kind!=='viaduct')continue;
      if(traRuralViaduct()){
        for(let s=a+9;s<b-8;s+=22)for(const d of sides){
          const x=d*(23+12*rnd(s+d));
          tree(s,x,-9.05,7+8*rnd(s+11),s+d);
          if(rnd(s+d+654)>.68)block(s,x+d*23,-9.05,6.9,2,s+d,false);
          if(south)tree(s,x+d*15,-9.06,12+6*rnd(s+d*9),s*3+d);
        }
        continue;
      }
    }
    const y=kind==='viaduct'?-9.01:0;
    if(kind==='port'){
      for(let s=a+36;s<b-31;s+=142)crane(s,coastSide);
      terraces(a,b,-coastSide,'industrial',0);
      continue;
    }
    if(kind==='coast'){
      country(a,b,-coastSide,'hill');
      if(south)avenue(a,b,coastSide,-4.7);
      for(let s=a+5;s<b-5;s+=8){
        const k=s+seed;
        if(!busy(s,3)&&rnd(k)>.44)shrub(s,coastSide*((south?26:12)+rnd(k+7)),south?-4.76:0,1.69,1.04+rnd(k+16),k);
        if(!south&&(s-a)%310<8)turbine(s,24*coastSide,0);
        // Riprap follows the same narrowing shelf as the waterline.
        const x=traShore(s,origin);
        const q=lot(s,coastSide*x,south?-4.71:0);
        for(let j=0;j<4;j++){
          const u=rnd(k+j)*3;
          q(j*2-3,u,-.35-u*.86,2.8,2.7,2.6,[0x747663,0x918b7b,0x665e55][j%3],'rock',.3*j,.4*j);
        }
      }
      continue;
    }
    if(kind==='city'||kind==='town'||kind==='industrial'||kind==='viaduct'){
      for(const d of sides){
        avenue(a,b,d,y);
        terraces(a,b,d,kind,y);
      }
    }else for(const d of sides)country(a,b,d,kind);
  }
  if(ROUTE.journey.id==='kecheng')kecheng();
  if(ROUTE.journey.id==='duoliang')duoliang();
  // The old sawmill and the timber platforms sit clear of the stopping
  // boards. Use each station's name, not its index in a particular trip.
  if(branch)for(const st of STATIONS)if(['車埕','合興','內灣','集集'].includes(st.name)){
    shed(st.pos-37,st.name==='車埕'?-13.4:13.4);
  }
  if(turbines.length){
    const {geo,rotor}=blades();
    batch(geo,rotor,turbines,960);
  }
  if(cylinders.length)batch(new T.CylinderGeometry(.5,.5,1,12),new T.MeshLambertMaterial(),cylinders,550,true);
  if(pillars.length)batch(new T.CylinderGeometry(.45,.5,1,10),new T.MeshLambertMaterial(),pillars,710,true);
  for(const [levels,list] of blocks)batch(cube,facade(levels,levels>=8),list,790,true);
  flush();
}
