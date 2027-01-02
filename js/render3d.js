/* render3d.js — three.js 3D 場景：軌道、景物、車站、號誌、平交道與駕駛室視角 */
'use strict';

/* ---------- 3D cab view (three.js) ---------- */
const cv=document.getElementById('view'), fx=document.getElementById('fx'), fctx=fx.getContext('2d');
// 高雄輕軌 35 公分低月台，駕駛、月台和車廂視角同步下降。
const RT=0.52, PT=RT+(ROUTE.metro==='c'?.35:1.15), CAMX=-0.55, CAMH=ROUTE.metro==='c'?2.1:2.9;
let W=0,H=0, R3=null;

/* track centreline integrated from curvature: s → (x,z,heading) */
const PMIN=-700, PMAX=END+1000, PN=PMAX-PMIN+1;
const PXa=new Float64Array(PN), PZa=new Float64Array(PN), PTa=new Float64Array(PN), PYa=new Float64Array(PN);
const R3x={};
const VALLEY=ROUTE.key==='hualien', PINGXI=ROUTE.key==='pingxi'&&!ROUTE.journey;
const JR_CITY=!!ROUTE.tokyoJR;
const HANEDA=ROUTE.key==='haneda', BULLET=ROUTE.key==='shinkansen';
const airportTunnel=s=>HANEDA&&((s>=1730&&s<2140)||s>=2760);
const AL = ROUTE.key==='alishan', JP = !!ROUTE.japan, TS = ROUTE.key==='tamsui', KY = ROUTE.key==='keiyo', KK = ROUTE.key==='keikyu'||HANEDA||BULLET||JR_CITY, AP = ROUTE.key==='airport', PL = ROUTE.platLen||215;
// Both Zhushan services pass through Zhaoping. Only the short game compresses the approach.
const ZHAOPING_PASS=AL?(!ROUTE.journey?730:ROUTE.journey.id==='sunrise'?1300:null):null;
// 平溪線的隧道區間來自 OpenStreetMap。
const traNetwork=!!ROUTE.journey?.network;
const isNorth=ROUTE.journey?.chain==='north';
const isYilan=ROUTE.journey?.chain==='yilan'||isNorth, isLuodong=ROUTE.journey?.id==='yilanLuodong';
const isSuao=ROUTE.journey?.id==='yilanSuao';
const routeTubes=ROUTE.journey?ROUTE.tunnels:PINGXI?corridor.tunnels:null;
const railTunnel=s=>!!routeTubes?.some(([a,b])=>s>=a&&s<=b);
const signName = st => (JP||ROUTE.jpSign) ? st.ja : st.name;
// Stop marks are 25 m short of the far end. The approach boards count to the near end.
const platformEnd = st => st.pos+(JP?4:SHENAO&&st===STATIONS[1]?12:25);
const platformEntry = st => platformEnd(st)-(st.platformLength??(JP?(st.platformCars===3?42:59):PL));
const traBoardPosition = (st,n) => platformEntry(st)-100*n;
// Permanent signs mark the track itself. Train length only offsets the
// additional Keikyu car-count markers, never the start or end of a section.
function jpSpeedChanges(){
  const changes=[];
  let speed=ROUTE.lineMax;
  const boundaries=[...new Set(ROUTE.limits.flatMap(z=>[z.s,z.e]))].sort((a,b)=>a-b);
  for(const s of boundaries){
    let next=ROUTE.lineMax;
    for(const z of ROUTE.limits)if(z.s<=s && s<z.e)next=Math.min(next,z.v);
    if(next===speed)continue;
    if(changes.length)changes.at(-1).end=s;
    changes.push({s,speed:next,end:END});
    speed=next;
  }
  return changes;
}
// One physical board per change, independent of the selected train and
// signal aspect. A work zone may end on a curve or span its entire approach.
function traSpeedSigns(temporary=[]){
  const signs=new THREE.Group();
  const normal=ROUTE.limits.concat(temporary);
  const tilt=tiltLimits?.concat(temporary);
  const boundaries=[...new Set(normal.flatMap(z=>[z.s,z.e]))].sort((a,b)=>a-b);
  let previous=0;
  for(const at of boundaries){
    if(at<=0 || at>=END)continue;
    const before=sectionLimit(previous,normal,ROUTE.lineMax);
    const lower=sectionLimit(at,normal,ROUTE.lineMax);
    const upper=tilt && sectionLimit(at,tilt,TRA_TILT_MAX);
    if(lower===before && (!tilt || upper===sectionLimit(previous,tilt,TRA_TILT_MAX)))continue;
    const work=temporary.some(z=>z.s===at && z.v===lower);
    // Show a reduction up to 160 m early. On short sections keep the board
    // after the preceding boundary. A rise is posted right where it applies.
    let s=lower<before && !work ? at-Math.min(160,(at-previous)/2) : at;
    // The station's 5–1 countdown boards share this side of the track.
    if(s<at)for(const st of STATIONS.slice(1)){
      for(let n=5;n>=1;n--){
        const mark=traBoardPosition(st,n);
        if(Math.abs(s-mark)<12)s=Math.min(at,mark+20);
      }
    }
    const post=traSpeedPost(s,work?'slow':'limit',lower,upper!==lower?upper:null);
    post.userData.boundary=at;
    signs.add(post);
    previous=at;
  }
  return signs;
}
// TRA conventional speed board and temporary slow-order discs. White triangle
// on the entry post denotes a slow order applying to the whole consist.
function traSpeedPost(s,kind,limit,tiltLimit){
  const T=THREE, g=new T.Group(), entry=kind==='slow';
  const y=entry?2.88:2.48, radius=kind==='limit' ? .4 : .43;
  // Keep the playable limit above the console on short landscape displays.
  const top=tiltLimit?y+2*radius+.11:y;
  const backing=new T.MeshStandardMaterial({color:0x727c7e,roughness:.74});
  const pole=tiltLimit?new T.BoxGeometry(.135,top,.075):new T.CylinderGeometry(.039,.045,top,10);
  const post=new T.Mesh(pole,new T.MeshStandardMaterial({color:0xe0e0d7}));
  post.position.set(0,top/2,-.063);
  g.add(post);
  function disc(height,speed,tilting=false){
    const rim=new T.Mesh(new T.CylinderGeometry(radius+.009,radius+.009,.046,48),backing);
    rim.rotation.x=Math.PI/2;rim.position.y=height;
    const c=document.createElement('canvas');c.width=c.height=256;
    const x=c.getContext('2d');
    x.fillStyle=tilting?'#e54a13':'#fffef6';x.fillRect(0,0,256,256);
    if(tilting||entry){
      x.fillStyle=tilting?'#fffef6':'#ffab12';
      x.beginPath();x.arc(128,128,tilting?101:110,0,Math.PI*2);x.fill();
    }
    x.fillStyle='#11191c';x.textAlign='center';x.textBaseline='middle';
    x.font=tilting?'bold 139px Arial, sans-serif':'bold 154px Arial, sans-serif';
    x.fillText(String(speed),128,137,tilting?166:174);
    for(const v of tiltLimit?[45,211]:[23,233]){
      x.fillStyle='#515b5d';x.beginPath();x.arc(128,v,3.5,0,Math.PI*2);x.fill();
      x.fillStyle='#ccd0ca';x.fillRect(126,v-2,4,2);
    }
    const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;
    const face=new T.Mesh(new T.CircleGeometry(radius,48),new T.MeshStandardMaterial({
      map:tex,roughness:.69,emissiveMap:tex,emissive:0x888888
    }));
    face.name=(tilting?'tilting-':'standard-')+speed;
    face.position.set(0,height,.025);g.add(rim,face);
  }
  disc(y,limit);
  if(tiltLimit)disc(top,tiltLimit,true);
  if(entry){
    const triangle=new T.Mesh(new T.CircleGeometry(.34,3,Math.PI/2),new T.MeshStandardMaterial({
      color:0xfffef6,emissive:0x888888,side:T.DoubleSide
    }));
    triangle.position.set(0,y-.84,.06);g.add(triangle);
  }
  g.name='tra-'+kind+'-'+s;
  place(g,s,-2.26,0);
  return g;
}
/* 會車用的側線：在右側 4.2 m，兩端 45 m 漸漸併回主線 */
const LOOP_LAT=4.2;
const ISL_W=9.2, ISLANDS=STATIONS.filter(x=>x.plat==='I');
/* 島式月台站：對向軌道在月台前後 100 m 內往外拉開 ISL_W */
function islSpread(s){ let v=0; for(const st of ISLANDS){ const a=st.pos-(PL-25), b=st.pos+25; v=Math.max(v, smooth(a-130,a-25,s)*(1-smooth(b+25,b+130,s))); } return v; }
/* 京急鮫洲：普通車停島式月台，快特走月台外側（左邊）的通過線 */
const PASS_ST=STATIONS.find(x=>x.overtake && x.plat==='I'), PASS_LAT=-4.4;
function passLat(s){ if(!PASS_ST) return LOOP_LAT; const a=PASS_ST.pos-(PL-25), b=PASS_ST.pos+25; return PASS_LAT*smooth(a-170,a-40,s)*(1-smooth(b+40,b+170,s)); }
function loopLat(s){
  if(ROUTE.metro)return metroReturnTrack(s);
  if(VALLEY)return valleySecond(s);
  if(isNorth)return LOOP_LAT+northPassing(s)+northBoreOffset(s);
  // The second road enters the 20 m turntable one spoke over.
  if(isSuao&&s>13587)return LOOP_LAT+(10*Math.sin(.22)-LOOP_LAT)*smooth(13587,13605.24,s);
  if(isLuodong){
    for(const st of ISLANDS){
      const a=platformEntry(st)-15,b=platformEnd(st)+10;
      if(s>=a-152&&s<=b+138)
        return LOOP_LAT+(st.trackSpacing-LOOP_LAT)*smooth(a-152,a,s)*(1-smooth(b,b+138,s));
    }
    return LOOP_LAT;
  }
  for(const L of (ROUTE.loops||[])){ if(s>L.s && s<L.e){const taper=L.taper||45; return (L.spacing||LOOP_LAT)*smooth(L.s,L.s+taper,s)*(1-smooth(L.e-taper,L.e,s));} } return ROUTE.double?LOOP_LAT+ISL_W*islSpread(s):0; }
const inLoop=(s,pad)=> VALLEY?valleySecond(s)>0:ROUTE.double || (ROUTE.loops||[]).some(L=>s>L.s-(pad||0) && s<L.e+(pad||0));
// Bake the wheels, roof pillars and lamps once for all the crossing queues.
// A local -Z nose points at the closed gate after render3d places the car.
function makeCrossingCars(T){
  const models=[];
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.19});
  const box=new T.BoxGeometry().toNonIndexed();
  const wheel=new T.CylinderGeometry(.5,.5,1,12).rotateZ(Math.PI/2).toNonIndexed();
  const swatch=[0xeeebe1,0x434e58,0xb33c28,0x6b96aa,0x98978f];
  function body(id){
    const points=[],normals=[],colors=[],v=new T.Vector3(),tint=new T.Color();
    const paint=swatch[id],tall=id%2;
    function part(x,y,z,w,h,d,c,pitch=0,geom=box){
      tint.setHex(c);
      const rot=new T.Matrix4().makeRotationX(pitch);
      for(let i=0;i<geom.attributes.position.count;i++){
        v.fromBufferAttribute(geom.attributes.position,i);
        v.set(v.x*w,v.y*h,v.z*d).applyMatrix4(rot);
        points.push(v.x+x,v.y+y,v.z+z);
        v.fromBufferAttribute(geom.attributes.normal,i).applyMatrix4(rot);
        normals.push(v.x,v.y,v.z);
        colors.push(tint.r,tint.g,tint.b);
      }
    }
    const trim=0x293139,lid=1.41+.15*tall;
    part(0,.33,0,1.72,.21,4.08,trim);
    part(0,.64,0,1.79,.61,4.26,paint);
    part(0,.92,-1.67,1.74,.11,.91,paint,-.08);
    part(0,.95,1.84,1.72,.09,.53,paint,.12);
    part(0,.355,2.162,1.76,.18,.12,trim);
    part(0,.655,2.141,.46,.16,.04,0xe4e4d5);
    part(0,lid+.078,1.508+.302*tall,1.57,.063,.21,paint);
    part(0,1.05,1.608+.302*tall,1.58,.075,.052,trim);
    part(0,(lid+.9)/2,.4,1.65,lid-.86,2.38+.61*tall,0x253a47);
    part(0,lid,.38,1.72,.1,2.38+.64*tall,paint);
    part(0,1.16,-.96-tall*.29,1.62,.075,.75,0x466171,-.76);
    part(0,.58,-2.15,.89,.21,.05,trim);
    for(const d of [-1,1]){
      part(d*.64,.77,-2.15,.43,.16,.06,0xfff2bd);
      part(d*.68,.78,2.14,.39,.2,.06,0x8f1017);
      part(d*.68,.815,2.176,.27,.048,.026,0xf4b065);
      part(d*.85,1.16,1.515+tall*.285,.07,.53,.156,paint);
      part(d*.904,.73,1.024,.034,.04,.185,trim);
      part(d*.904,.73,-.034,.034,.04,.185,trim);
      for(const z of [-1.38,1.38]){
        part(d*.835,.328,z,.22,.65,.65,0x222326,0,wheel);
        part(d*.952,.328,z,.02,.36,.36,0xa6acaa,0,wheel);
      }
      part(d*.842,1.18,.23,.07,.59,.13,trim);
      part(d*.833,1.16,-.96-tall*.29,.072,.088,.78,paint,-.76);
      part(d*.94,1.04,-.91,.19,.13,.19,paint);
    }
    const g=new T.BufferGeometry();
    for(const [attr,a] of [['position',points],['normal',normals],['color',colors]])g.setAttribute(attr,new T.Float32BufferAttribute(a,3));
    return g;
  }
  return (group,index)=>{
    const type=index%swatch.length;
    const car=new T.Mesh(models[type]??=body(type),mat);
    car.castShadow=car.receiveShadow=true;
    group.add(car);
  };
}

/* 阿里山線地形：左側是往上的山壁，右側是往下的山谷；車站一帶整平 */
function terrainH(s,lat){
  if(ROUTE.journey&&!ROUTE.mountain)return 0;
  let d=ZHAOPING_PASS===null?Infinity:Math.max(0,Math.abs(s-ZHAOPING_PASS)-100); for(const st of STATIONS){ const a=st.pos-260, b=st.pos+90; d=Math.min(d, s<a?a-s : s>b?s-b : 0); }
  let fl=3.2+21*(1-smooth(0,90,d));
  // Cut back the uphill shoulder at forest roads so the approach and its
  // waiting vehicle sit on the same grade. The downhill side has a wall.
  if(AL&&lat<-fl)for(const c of CROSSINGS){
    const gap=Math.abs(s-c);
    if(gap<25)fl=Math.max(fl,28*(1-smooth(9,25,gap)));
  }
  if(lat<-fl){ const x=-lat-fl, n=Math.min(1,x/40); return Math.min(220, x*0.4 + n*(Math.sin(s*0.021)*3+Math.sin(lat*0.09+s*0.007)*5)); }
  const r0=inLoop(s,60)?8.5:3.6;
  if(lat>r0){ const x=lat-r0, n=Math.min(1,x/40); return -Math.min(190, x*0.78) + n*Math.sin(s*0.017+lat*0.05)*4; }
  return 0;
}
(function(){
  const i0=-PMIN;
  for(let i=i0+1;i<PN;i++){ const s=i+PMIN; PTa[i]=PTa[i-1]+kAt(s-0.5); const m=(PTa[i]+PTa[i-1])/2; PXa[i]=PXa[i-1]+Math.sin(m); PZa[i]=PZa[i-1]-Math.cos(m); }
  for(let i=i0-1;i>=0;i--){ PTa[i]=PTa[i+1]; PXa[i]=PXa[i+1]-Math.sin(PTa[i]); PZa[i]=PZa[i+1]+Math.cos(PTa[i]); }
  for(let i=0;i<PN;i++) PYa[i]=visElev(i+PMIN);
})();
const FR={x:0,y:0,z:0,th:0,dx:0,dz:-1,rx:1,rz:0};
function fr(s){ const u=clamp(s-PMIN,0,PN-1.0001), i=Math.floor(u), t=u-i;
  FR.x=PXa[i]+(PXa[i+1]-PXa[i])*t; FR.y=PYa[i]+(PYa[i+1]-PYa[i])*t; FR.z=PZa[i]+(PZa[i+1]-PZa[i])*t; FR.th=PTa[i]+(PTa[i+1]-PTa[i])*t;
  FR.dx=Math.sin(FR.th); FR.dz=-Math.cos(FR.th); FR.rx=Math.cos(FR.th); FR.rz=Math.sin(FR.th); return FR; }

function place(obj,s,lat,h,ry){ const f=fr(s); obj.position.set(f.x+f.rx*lat,h+f.y+(AL?terrainH(s,lat):0),f.z+f.rz*lat); obj.rotation.set(0,-f.th+(ry||0),0); return obj; }
const MODES=['mosaic','chunky','hq'], MODE_LAB={mosaic:'馬賽克',chunky:'大馬賽克',hq:'高畫質'};
let MODE='hq'; try{ localStorage.removeItem('cabMode'); }catch(e){}
function pxSize(){ if(MODE==='hq') return 1; const b=Math.max(2,Math.round(W/300)); return MODE==='chunky'?b*2:b; }
function setMode(m){ MODE=m; try{ localStorage.setItem('cabMode',m); }catch(e){} document.getElementById('modeLab').textContent=MODE_LAB[m]; resize(); }
function resize(){
  // Media-query events can follow a manual resize. Measure the new layout.
  if(typeof applyLayout==='function')applyLayout();
  W=cv.clientWidth; H=cv.clientHeight; if(!W||!H) return;
  // 沉浸式的畫布是整個視窗，總像素壓在約 450 萬以內避免掉格；原版不受影響
  const cap=typeof immOn==='function'&&immOn()?Math.max(1,Math.sqrt(4.5e6/(W*H))):2;
  // Reduce supersampling only after the frame sampler reports sustained
  // pressure. Keep a native CSS pixel floor, and never rescale the HUD.
  const economy=window.railFX?.level===0;
  const budget=economy?Math.max(1,Math.min(1.25,Math.sqrt(1.9e6/(W*H)))):2;
  const dpr=Math.min(window.devicePixelRatio||1, W<700?1.5:2, cap,budget), px=pxSize(), pix=MODE!=='hq';
  cv.classList.toggle('pix',pix); fx.classList.toggle('pix',pix);
  const ratio=pix?1:dpr,fw=Math.max(1,Math.round(pix?W/px:W*dpr)),fh=Math.max(1,Math.round(pix?H/px:H*dpr));
  if(fx.width!==fw)fx.width=fw;
  if(fx.height!==fh)fx.height=fh;
  fctx.setTransform(fx.width/W,0,0,fx.height/H,0,0); fctx.imageSmoothingEnabled=!pix; drawFrame();
  if(R3){
    if(R3.drawW!==W||R3.drawH!==H||R3.ratio!==ratio){
      R3.renderer.setDrawingBufferSize(W,H,ratio);
      R3.drawW=W;R3.drawH=H;R3.ratio=ratio;
    }
    const rw=Math.max(1,Math.round(W/px)), rh=Math.max(1,Math.round(H/px));
    if(R3.rt.width!==rw||R3.rt.height!==rh){ R3.rt.dispose(); if(R3.rt.depthTexture) R3.rt.depthTexture.dispose(); R3.rt=R3.makeRT(rw,rh); R3.blitMat.uniforms.tDiffuse.value=R3.rt.texture; }
    R3.blitMat.uniforms.res.value.set(rw,rh); const asp=W/H; R3.cam.aspect=asp;
    R3.cam.fov=Math.max(40, 2*Math.atan(Math.tan(36*Math.PI/180)/asp)*180/Math.PI); R3.cam.updateProjectionMatrix(); }
}
new ResizeObserver(resize).observe(cv);
window.addEventListener('railfxchange',()=>{
  // Resize synchronously with the next draw, never clear a frozen frame.
  if(R3)R3.pendingQuality=true;
});

function drawFrame(){
  fctx.clearRect(0,0,W,H);
  if(S?.film)return;
  // Recessed windscreen, seal, brushed pillars and retaining screws.
  const x=Math.min(W*.046,H*.135),top=Math.max(6,H*.03);
  const shell=(inset,c)=>{
    fctx.fillStyle=c;
    fctx.beginPath();fctx.rect(0,0,W,H);
    const t=top+inset,l=x+inset,b=H-top*.78-inset;
    const arch=isN700ST()?Math.min(W*.15,H*.25):14,rise=isN700ST()?arch*.86:14;
    fctx.moveTo(l+arch,t);fctx.lineTo(W-l-arch,t);
    fctx.quadraticCurveTo(W-l,t,W-l,t+rise);fctx.lineTo(W-l*.56,b-10);
    fctx.quadraticCurveTo(W-l*.56,b,W-l*.56-12,b);fctx.lineTo(l*.56+12,b);
    fctx.quadraticCurveTo(l*.56,b,l*.56,b-10);fctx.lineTo(l,t+rise);
    fctx.quadraticCurveTo(l,t,l+arch,t);fctx.fill('evenodd');
  };
  shell(5,'#0b1217');shell(2,'#53616a');shell(1,'#12191d');
  const edge=fctx.createLinearGradient(0,0,W,0);
  for(const [t,c] of [[0,'#11171b'],[.026,TRAIN.frame],[.048,'#414b50'],[.06,'#151b20'],[.93,'#171d22'],[.953,'#4a535b'],[.976,TRAIN.frame],[1,'#101418']])edge.addColorStop(t,c||'#252e35');
  shell(-2,edge);
  for(const d of [-1,1]){
    fctx.save(); if(d===1){fctx.translate(W,0);fctx.scale(-1,1);}
    for(const y of [.13,.79]){
      const u=x*(.58-.21*y),v=y*H,rad=Math.min(3,x*.08);
      fctx.fillStyle='#080f13';fctx.beginPath();fctx.arc(u,v,rad+1,0,7);fctx.fill();
      fctx.fillStyle='#657079';fctx.beginPath();fctx.arc(u,v,rad,0,7);fctx.fill();
      fctx.fillStyle='#161c21';fctx.fillRect(u-rad,v,2*rad,1);
    }
    fctx.restore();
  }
  if(JP&&!S.passenger&&!S.tour&&!S.film)window.drawEnodenFrame?.(fctx,W,H,TRAIN.key);
  const gl=fctx.createLinearGradient(0,0,W,H*0.9); gl.addColorStop(0,'rgba(255,255,255,0.06)'); gl.addColorStop(0.35,'rgba(255,255,255,0)'); gl.addColorStop(1,'rgba(255,255,255,0.025)');
  fctx.fillStyle=gl; fctx.fillRect(0,0,W,H*0.915);
  const vg=fctx.createRadialGradient(W/2,H*0.45,Math.min(W,H)*0.45,W/2,H*0.45,Math.max(W,H)*0.8); vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,'rgba(0,0,0,0.28)');
  fctx.fillStyle=vg; fctx.fillRect(0,0,W,H);
}

// Close range details for the shared ballasted concrete track. A small
// window follows the lens (including stationary fly-bys), never the whole
// line. Beyond it the cast-in shoulders remain in the sleeper artwork.
function trackHardware(T,scene,gauge,start,end){
  const positions=[],normals=[],colors=[],indices=[],tint=new T.Color();
  const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<700;
  function add(g,c){
    tint.setHex(c);
    const base=positions.length/3;
    positions.push(...g.attributes.position.array);
    normals.push(...g.attributes.normal.array);
    for(let i=0;i<g.attributes.position.count;i++)colors.push(tint.r,tint.g,tint.b);
    for(const i of g.index.array)indices.push(i+base);
    g.dispose();
  }
  function plate(x,y,w,h,d,c){ add(new T.BoxGeometry(w,h,d).translate(x,y,0),c); }
  // Two seats per sleeper. The formed spring clips bear on the rail foot,
  // with the anchor bosses outside the running surface.
  plate(0,.411,.31,.012,.18,0x382e29);
  plate(0,.423,.141,.012,.179,0x75503c);
  for(const side of [-1,1]){
    const x=.111*side;
    plate(x,.432,.047,.034,.072,0x604634);
    add(new T.CylinderGeometry(.019,.021,.018,6).translate(x,.453,0),0xa3917a);
    const points=[[.108,.452,-.021],[.139,.44,-.047],[.12,.438,-.068],
      [.081,.445,-.055],[.057,.447,0],[.081,.445,.055],[.12,.438,.068],
      [.139,.44,.047],[.108,.452,.021]].map(([u,v,w])=>new T.Vector3(u*side,v,w));
    add(new T.TubeGeometry(new T.CatmullRomCurve3(points),mobile?7:10,.008,4,false),0x85654e);
  }
  const geo=new T.BufferGeometry();
  for(const [name,values] of [['position',positions],['normal',normals],['color',colors]])
    geo.setAttribute(name,new T.Float32BufferAttribute(values,3));
  geo.setIndex(indices);
  const count=mobile?14:25; // each direction, 60 cm spacing
  const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.22,roughness:.61});
  const seats=new T.InstancedMesh(geo,metal,(2*count+1)*2);
  seats.name='Rail fastenings';
  const per=mobile?16:34;
  // Fractured stones follow the ballast shoulder. Their variation is keyed to
  // the sleeper index so turning back or seeking always shows the same stones.
  const rock=new T.OctahedronGeometry(1);
  const corners=rock.attributes.position;
  for(let i=0;i<corners.count;i++){
    const x=corners.getX(i),y=corners.getY(i),z=corners.getZ(i);
    corners.setXYZ(i,x+.29*y+.24*z, y*.81+.27*x-.16*z, z-.16*y);
  }
  rock.computeVertexNormals();
  const palette=[0x736862,0x686362,0x918275,0x857f77,0x5e5958];
  const stone=new T.MeshLambertMaterial({color:0xffffff});
  const chips=new T.InstancedMesh(rock,stone,(2*count+1)*per);
  chips.name='Ballast chips';
  for(const m of [seats,chips]){
    m.frustumCulled=false;m.receiveShadow=true;m.count=0;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m);
  }
  const matrix=new T.Matrix4(),up=new T.Vector3(0,1,0),rotation=new T.Quaternion();
  const axis=new T.Vector3(),scale=new T.Vector3();
  let last;
  return (camera,pos,movingFast,wet)=>{
    const f=fr(pos);
    const near=pos+(camera.x-f.x)*f.dx+(camera.z-f.z)*f.dz;
    const center=Math.round(near/1.2)*2;
    const eye=fr(near);
    const close=!movingFast&&MODE==='hq'&&camera.y-eye.y<10&&
      Math.abs((camera.x-eye.x)*eye.rx+(camera.z-eye.z)*eye.rz)<10;
    seats.visible=chips.visible=close;
    if(!close)return;
    metal.roughness=.61-.3*wet;
    stone.color.setScalar(.81-.53*wet);
    if(center===last)return;
    last=center;
    seats.count=chips.count=0;
    // Use a fixed pool even when the camera jumps to another station.
    // The outer bands sink into the bed, leaving the painted LOD in place.
    for(let k=center-count;k<=center+count;k++){
      const s=k*.6;
      if(s<start||s>=end||CROSSINGS.some(x=>Math.abs(x-s)<4.3))continue;
      const f=fr(s);
      const relief=1-smooth(count*.63,count,Math.abs(center-k));
      for(const side of [-1,1]){
        const x=side*gauge*.5;
        matrix.makeRotationY(-f.th);
        matrix.setPosition(f.x+f.rx*x,f.y-.061*(1-relief),f.z+f.rz*x);
        seats.setMatrixAt(seats.count++,matrix);
      }
      for(let i=0;i<per;i++){
        const seed=k*257+i*11;
        const x=(i%2?1:-1)*(i%3?1+rnd(seed)*1.4:rnd(seed)*.97);
        const z=(rnd(seed+1)-.5)*.58;
        if(Math.abs(x)<1.04&&Math.abs(z)<.14)continue;
        const r=.022+.035*rnd(seed+2);
        const y=.3-Math.max(0,Math.abs(x)-1.9)/3;
        axis.set(f.x+f.rx*x+f.dx*z,f.y+y-.005-.06*(1-relief),f.z+f.rz*x+f.dz*z);
        rotation.setFromAxisAngle(up,6.28*rnd(seed+3));
        scale.set(r,.57*r,r*(.55+.63*rnd(seed+4)));
        matrix.compose(axis,rotation,scale);
        chips.setMatrixAt(chips.count,matrix);
        tint.setHex(palette[Math.floor(palette.length*rnd(seed+5))]);
        chips.setColorAt(chips.count++,tint);
      }
    }
    seats.instanceMatrix.needsUpdate=chips.instanceMatrix.needsUpdate=true;
    if(chips.instanceColor)chips.instanceColor.needsUpdate=true;
  };
}

async function init3D(buildArt,fleet,way,kanto,stopArt,paint,tra){
  const BLOCK = STYLE==='block';
  if(!window.THREE){ toast(L('3D 引擎載入失敗，請重新整理頁面','3D engine failed to load, please reload','3Dエンジンを読み込めません。再読み込みしてください'),'bad'); return; }
  const T=THREE;
  if(T.ColorManagement) T.ColorManagement.legacyMode=false;
  let renderer;
  try{ renderer=new T.WebGLRenderer({canvas:cv, antialias:true, powerPreference:'high-performance'}); }
  catch(e){ toast(L('這個瀏覽器無法啟用 3D 畫面','This browser cannot show 3D','このブラウザでは3D表示ができません'),'bad'); return; }
  renderer.outputEncoding=T.sRGBEncoding;
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=1.12;
  const ANISO=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const scene=new T.Scene();
  const HAZE=0xd9e5e6;
  scene.fog=new T.Fog(HAZE,140,2300);
  const cam=new T.PerspectiveCamera(45,1,0.6,14000);

  /* lights: morning sun from the east (left of the train, heading south) */
  const SUNDIR=new T.Vector3(-0.72,0.55,-0.25).normalize();
  const hemi=new T.HemisphereLight(0xdce9f4,0x56653a,0.78); scene.add(hemi);
  const sun=new T.DirectionalLight(0xfff0d8,1.35);
  sun.castShadow=true; const ss=W<700?1024:2048; sun.shadow.mapSize.set(ss,ss);
  Object.assign(sun.shadow.camera,{left:-55,right:55,top:55,bottom:-55,near:5,far:420});
  sun.shadow.bias=-0.0006; sun.shadow.normalBias=0.03;
  scene.add(sun); scene.add(sun.target);

  /* textures */
  const tex=(w,h,draw,rep)=>{ const c=document.createElement('canvas'); const px=(BLOCK&&rep===true)?Math.max(1,Math.round(w/16)):1; c.width=w/px; c.height=h/px; draw(c.getContext('2d'),w/px,h/px);
    const t=new T.CanvasTexture(c); t.encoding=T.sRGBEncoding; t.anisotropy=ANISO; if(BLOCK&&rep===true){ t.magFilter=T.NearestFilter; t.minFilter=T.NearestMipmapNearestFilter; } if(rep){ t.wrapS=t.wrapT=T.RepeatWrapping; } return t; };
  const speck=(x,w,h,n,cols,smin,smax)=>{ for(let i=0;i<n;i++){ x.fillStyle=cols[(Math.random()*cols.length)|0]; const s=smin+Math.random()*(smax-smin); x.fillRect(Math.random()*w,Math.random()*h,s,s); } };
  const groundTex=tex(1024,1024,(x,w,h)=>{
    const n=8, cs=w/n, pal=['#659547','#88a244','#608a4a','#9fac51','#547f4e','#74a354','#86aba0','#9eac4f'];
    for(let i=0;i<n;i++) for(let j=0;j<n;j++){
      const c=pal[(Math.random()*pal.length)|0]; x.fillStyle=c; x.fillRect(i*cs,j*cs,cs,cs);
      x.strokeStyle='rgba(30,60,25,0.16)'; x.lineWidth=BLOCK?0.4:1.2; const hor=Math.random()<0.5;
      for(let k=BLOCK?1:5;k<cs;k+=BLOCK?2:6){ x.beginPath(); if(hor){ x.moveTo(i*cs+3,j*cs+k); x.lineTo(i*cs+cs-3,j*cs+k);} else { x.moveTo(i*cs+k,j*cs+3); x.lineTo(i*cs+k,j*cs+cs-3);} x.stroke(); }
      if(c==='#86aba0'){ const gg=x.createLinearGradient(0,j*cs,0,j*cs+cs); gg.addColorStop(0,'rgba(220,236,245,0.35)'); gg.addColorStop(1,'rgba(220,236,245,0.05)'); x.fillStyle=gg; x.fillRect(i*cs+2,j*cs+2,cs-4,cs-4); }
    }
    speck(x,w,h,BLOCK?50:7000,['rgba(40,70,25,.12)','rgba(255,255,210,.08)'],1,BLOCK?1:3);
    x.strokeStyle='#a99d72'; x.lineWidth=BLOCK?0.5:4;
    for(let i=0;i<=n;i++){ x.beginPath(); x.moveTo(i*cs,0); x.lineTo(i*cs,h); x.stroke(); x.beginPath(); x.moveTo(0,i*cs); x.lineTo(w,i*cs); x.stroke(); }
  },true);
  const GS=18000; groundTex.repeat.set(GS/160,GS/160);
  const ballastTex=tex(512,512,(x,w,h)=>{
    x.fillStyle='#595652';x.fillRect(0,0,w,h);
    const stones=['#89817a','#b4ad9f','#796f65','#958c7e','#4a4744','#7a7d7c','#989b9b'];
    for(let i=0;i<(BLOCK?400:7900);i++){
      const u=rnd(i+343)*w,v=rnd(i+51)*h,r=1+rnd(i+138)*w*.0117;
      const t=r*(.59+rnd(i+90)*.6),d=r*(rnd(i+89)-.53);
      x.fillStyle=stones[Math.floor(rnd(i+45)*stones.length)];
      x.beginPath();x.moveTo(u-r,v);x.lineTo(u+d,v-t);x.lineTo(u+r,v-t*.45);
      x.lineTo(u+r*.73,v+t);x.lineTo(u-r*.48,v+t*.74);x.fill();
      if(BLOCK)continue;
      // Two planes on each angular stone. The lower facet also shades the
      // crevice. No normal map or extra texture fetch on long approaches.
      x.fillStyle='#211d1a74';x.beginPath();x.moveTo(u-r,v);
      x.lineTo(u+r*.18,v+t*.28);x.lineTo(u+r,v-t*.45);x.lineTo(u+r*.73,v+t);
      x.lineTo(u-r*.48,v+t*.74);x.fill();
      x.fillStyle='#fff9e34a';x.beginPath();x.moveTo(u-r,v);x.lineTo(u+d,v-t);
      x.lineTo(u+r,v-t*.45);x.lineTo(u+d,v-t*.64);x.fill();
    }
  },true);
  const grassTex=tex(256,256,(x,w,h)=>{
    x.fillStyle='#789151';x.fillRect(0,0,w,h);
    speck(x,w,h,BLOCK?90:5100,['#5c773e','#859857','#465e36','#b3ac68'],1,BLOCK?2:4);
  },true);
  const tileTex=tex(256,256,(x,w,h)=>{
    x.fillStyle='#8c887e';x.fillRect(0,0,w,h);
    for(let i=0;i<16;i++){
      const a=(i%4)*64,b=Math.floor(i/4)*64;
      x.fillStyle='#deddd3';x.fillRect(a+1,b+1,62.5,62.5);
      x.fillStyle=['#c9c4b8','#c1beb1','#cac8bd','#c8c4b8'][Math.floor(rnd(i+179)*4)];
      x.fillRect(a+2.4,b+2.6,61.1,60.9);
      x.fillStyle='#80796880';x.fillRect(a+1,b+62,62.5,1.3);
    }
    speck(x,w,h,3100,['#807b653d','#faf5ed55','#aa9f9647'],.6,2);
  },2);
  const tactTex=tex(128,128,(x,w,h)=>{
    x.fillStyle='#ac7f1f';x.fillRect(0,0,w,h);
    x.fillStyle='#ecc034';x.fillRect(1,1,w-2,h-2);
    speck(x,w,h,440,['#956f2035','#fdf0c55f'],1,2);
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      const a=16+i*32,b=16+j*32;
      for(const [dy,r,c] of [[2.5,9,'#86540e6e'],[1,8.5,'#ad760d'],[-1,8.1,'#ffea80'],[0,6.8,'#f3c849']]){
        x.fillStyle=c;x.beginPath();x.arc(a,b+dy,r,0,7);x.fill();
      }
    }
  },2);
  const roadTex=tex(256,256,(x,w,h)=>{ x.fillStyle='#55595c'; x.fillRect(0,0,w,h); speck(x,w,h,3000,['#4a4e51','#63676a','#5c6063'],1,3);
    x.fillStyle='#ecebe4'; x.fillRect(w*0.04,0,4,h); x.fillRect(w*0.96-4,0,4,h); if(JP){x.fillStyle='#df8d36';x.fillRect(w*.5-2,0,4,h);}
    else {x.fillStyle='#e8c22e'; x.fillRect(w*0.485-5,0,4,h); x.fillRect(w*0.515+1,0,4,h);} },2);
  const wallTex=tex(256,128,(x,w,h)=>{ x.fillStyle='#ffffff'; x.fillRect(0,0,w,h); speck(x,w,h,800,['#eeeeee','#f6f6f6','#e4e4e4'],2,6);
    x.fillStyle='#2f3a40'; for(let i=0;i<3;i++){ x.fillRect(20+i*80,40,44,36); } x.fillStyle='#6a5240'; x.fillRect(w-46,62,30,66);
    x.fillStyle='rgba(0,0,0,.12)'; x.fillRect(0,h-10,w,10); });
  const wallGlow=tex(256,128,(x,w,h)=>{ x.fillStyle='#000'; x.fillRect(0,0,w,h); x.fillStyle='#ffcf7a'; for(let i=0;i<3;i++){ if(i!==1) x.fillRect(20+i*80,40,44,36); } });
  const glowTex=tex(128,128,(x,w,h)=>{ const g=x.createRadialGradient(64,64,0,64,64,64); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(0.2,'rgba(255,255,255,.55)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,w,h); });
  const cloudTex=tex(768,256,x=>{
    for(let i=0;i<135;i++){
      const u=95+rnd(i+254)*565,k=Math.sin((u-95)/565*Math.PI);
      const v=168-k*(32+61*rnd(i+533))+rnd(i+317)*21,r=18+rnd(i+288)*57;
      x.save();x.translate(u,v);x.scale(1,.35+.45*k);
      const ramp=x.createRadialGradient(0,0,0,0,0,r);
      ramp.addColorStop(0,'#fffdf6c9');ramp.addColorStop(.54,'#f8f9fd93');ramp.addColorStop(1,'#e5efff00');
      x.fillStyle=ramp;x.fillRect(-r,-r,2*r,2*r);x.restore();
    }
    x.globalCompositeOperation='source-atop';
    const shade=x.createLinearGradient(0,107,0,195);
    shade.addColorStop(0,'#869ab900');shade.addColorStop(1,'#718cbbae');
    x.fillStyle=shade;x.fillRect(0,0,768,256);
  });
  const FONT='"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
  const signTex=(w,h,draw)=>tex(w,h,draw);

  await paint(1,.34);
  /* materials */
  const std=(o)=>new T.MeshStandardMaterial(Object.assign({roughness:0.9,metalness:0},o));
  const M={
    ground:std({map:groundTex}), grass:std({map:grassTex}), ballast:std({map:ballastTex}),
    rust:std({color:0x6e4b3b,roughness:0.85}), steel:std({color:0xe3e8ec,roughness:0.28,metalness:0.35}),
    sleeper:std({color:0xb5b3ac}), concrete:std({color:0xa29b90}), tile:std({map:tileTex}), tact:std({map:tactTex}),
    white:std({color:0xf2f1ea}), gray:std({color:0x8f8d87}), roof:std({color:0x56656c,roughness:0.55,metalness:0.3}),
    post:std({color:0x6f777c,roughness:0.6,metalness:0.3}), mast:std({color:0x8a9095,roughness:0.6,metalness:0.4}),
    road:std({map:roadTex}), asphalt:std({color:0x55595c}), water:std({color:0x7d9fa3,roughness:0.15,metalness:0.1}),
    trunk:std({color:0x8b7b64}), leaf:std({color:0xffffff,side:T.DoubleSide,roughness:0.8}), crown:std({color:0xffffff,flatShading:true}),
    wall:std({map:wallTex,emissiveMap:wallGlow,emissive:0x000000}), win:std({color:0x151a1c,roughness:0.3,emissive:0x000000}), lampStrip:std({color:0xdddddd,emissive:0x000000}), metalRoof:std({color:0xffffff,roughness:0.55,metalness:0.25}), dark:std({color:0x151a1c,roughness:0.5}),
    yellow:std({color:0xf0c21a}), black:std({color:0x161616}), building:std({color:0xece4d4}), tileRoof:std({color:0x7a3d2f,roughness:0.7}),
    wire:new T.LineBasicMaterial({color:0x2a3034}), pole:std({color:0x8c8a84}),
  };
  // Ground cover has two spatial scales. The broad layer stays in world
  // space so repeated strips don't restart a checkerboard at every curve.
  if(!BLOCK)M.grass.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 vVerge;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvVerge=(modelMatrix*vec4(position,1.)).xz;');
    shader.fragmentShader='varying vec2 vVerge;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 p=vVerge;
      vec2 folds=vec2(sin(dot(p,vec2(.091,.067))),sin(dot(p,vec2(.038,-.153))));
      float sunPatch=.50+.23*folds.x+.17*folds.y+.10*sin(dot(p,vec2(.371,.247)));
      vec2 detail=mat2(.8,.6,-.6,.8)*p*.21+.037*folds;
      vec3 blades=texture2D(map,detail).rgb;
      vec3 mass=texture2D(map,p*.023+folds*.031).rgb;
      vec3 cover=mix(mass,blades,.61);
      vec3 straw=mix(vec3(.72,.86,.95),vec3(1.21,1.12,.79),sunPatch);
      diffuseColor.rgb*=straw*cover;
    `);
  };
  // Three intersecting leaf sprays per tree. All routes share one cutout atlas.
  if(!BLOCK){
    const foliage=tex(512,512,x=>{
      const disk=(a,b,r,c)=>{x.fillStyle=c;x.beginPath();x.ellipse(a,b,r,r*.8,0,0,Math.PI*2);x.fill();};
      for(let i=0;i<90;i++){
        const t=i*2.4,r=Math.sqrt(rnd(824+i))*184;
        const u=256+r*Math.cos(t),v=254+r*Math.sin(t),w=28+31*rnd(20+i);
        disk(u,v,w,'#7c9286');
        for(let j=0;j<81;j++){
          const k=i*81+j,ang=j*2.4,dist=w*Math.sqrt(rnd(5220+k))*1.36;
          const a=u+dist*Math.cos(ang),b=v+dist*.82*Math.sin(ang);
          const light=clamp(Math.floor((v-b)/w*2+1.5+rnd(91+k)*2),0,5);
          disk(a,b,3+10*rnd(k+234),['#5a7666','#839c81','#9eb28e','#c5cc9f','#e6e8b0','#ffffda'][light]);
        }
      }
    });
    const coords=[],uv=[],normals=[];
    for(let i=0;i<6;i++){
      const t=i*Math.PI/3;
      for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
        const a=2.37*(u-.5);
        coords.push(a*Math.cos(t),2.31*(v-.5),a*Math.sin(t));uv.push(i>=3?1-u:u,v);
        normals.push(a*.38*Math.cos(t),.85,a*.38*Math.sin(t));
      }
    }
    M.canopy=new T.BufferGeometry();
    for(const [key,arr,n] of [['position',coords,3],['normal',normals,3],['uv',uv,2]])M.canopy.setAttribute(key,new T.Float32BufferAttribute(arr,n));
    M.leaves=new T.MeshLambertMaterial({map:foliage,alphaTest:.43,color:0xffffff,emissive:0x192719});
  }
  M.ground.map.repeat.set(GS/160,GS/160);
  if(TS||AP){ M.roof.color.setHex(0xe9ecef); M.building.color.setHex(0xdfe3e6); M.tileRoof.color.setHex(0x8a9298); }
  if(AL){ M.trunk.color.setHex(0x463225); M.building.color.setHex(0x8a5f3c); M.tileRoof.color.setHex(0x3e4a44); M.roof.color.setHex(0x4a3a2c); M.concrete.color.setHex(0x8f8a80); }

  /* geometry helpers */
  // Track and platform geometry still loads if the optional city art times out.
  const localChunks=[],chunked=THSR||VALLEY||!!buildArt||!!kanto;
  if(isYilan||traNetwork||VALLEY)R3x.yilanTiles=localChunks;
  function ribbon(s0,s1,step,prof,mat,o){
    if((ROUTE.metro||chunked||JR_CITY) && s1-s0>1100 && !(HANEDA&&o?.continuous)){
      for(let s=s0;s<s1;s+=450) ribbon(s,Math.min(s1,s+450),step,prof,mat,o);
      return;
    }
    o=o||{}; const ns=Math.max(2,Math.ceil((s1-s0)/step)+1), np=prof.length, segs=o.closed?np:np-1;
    const pos=[],uv=[],idx=[]; let vi=0; const L=[0];
    for(let j=1;j<=segs;j++){ const a=prof[j-1], b=prof[j%np]; L.push(L[j-1]+Math.hypot(b[0]-a[0],b[1]-a[1])); }
    for(let j=0;j<segs;j++){
      const a=prof[j], b=prof[(j+1)%np], base=vi;
      for(let i=0;i<ns;i++){ const s=s0+(s1-s0)*i/(ns-1), f=fr(s);
        // Fitted profiles can widen independently on the two sides of a
        // station approach. UVs remain on the original material section.
        const left=o.project?o.project(s,a[0]):a[0],right=o.project?o.project(s,b[0]):b[0];
        const elevation=f.y+(o.rise?o.rise(s):0);
        pos.push(f.x+f.rx*left,a[1]+elevation,f.z+f.rz*left, f.x+f.rx*right,b[1]+elevation,f.z+f.rz*right);
        if(o.fields)uv.push(a[0],s,b[0],s);
        else uv.push(L[j]*(o.u||1),s*(o.v||1),L[j+1]*(o.u||1),s*(o.v||1));
        vi+=2; }
      for(let i=0;i<ns-1;i++){ const k=base+i*2; idx.push(k,k+2,k+1,k+1,k+2,k+3); }
    }
    if(o.caps){ for(const s of [s0,s1]){ const f=fr(s), base=vi; for(const p of prof){ const x=o.project?o.project(s,p[0]):p[0];pos.push(f.x+f.rx*x,p[1]+f.y,f.z+f.rz*x); uv.push(0,0); vi++; } for(let j=1;j<np-1;j++) idx.push(base,base+j,base+j+1); } }
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals();
    if(!mat.side || mat.side===T.FrontSide){ mat.side=T.DoubleSide; }
    const m=new T.Mesh(g,mat); m.receiveShadow=o.receive!==false; m.castShadow=!!o.cast; scene.add(m); if(chunked&&!o.managed)localChunks.push([m,s0,s1]); return m;
  }
  const dummy=new T.Object3D(), tmpC=new T.Color();
  function inst(geo,mat,list,o){
    o=o||{}; if(!list.length) return null;
    if((ROUTE.metro||chunked&&list.length>70&&!o.managed) && !o.interval){
      const buckets=new Map();
      for(const item of list){
        const from=Math.floor(item.s/360)*360;
        if(!buckets.has(from)) buckets.set(from,[]);
        buckets.get(from).push(item);
      }
      for(const [from,items] of buckets) inst(geo,mat,items,{...o,interval:[from,from+360]});
      return;
    }
    const m=new T.InstancedMesh(geo,mat,list.length);
    if(o.interval){ m.userData.interval=o.interval; if(chunked)localChunks.push([m,...o.interval]); }
    list.forEach((it,i)=>{ const f=fr(it.s); dummy.position.set(f.x+f.rx*it.lat,(it.h||0)+f.y+(AL&&it.terr?terrainH(it.s,it.lat):0),f.z+f.rz*it.lat); dummy.rotation.set(it.ax||0,-f.th+(it.ry||0),it.az||0,ROUTE.metro?'YXZ':'XYZ');
      dummy.scale.set(it.sx||1,it.sy||1,it.sz||1); dummy.updateMatrix(); m.setMatrixAt(i,dummy.matrix); if(it.c!==undefined){ tmpC.set(it.c); m.setColorAt(i,tmpC); } });
    m.instanceMatrix.needsUpdate=true; if(m.instanceColor) m.instanceColor.needsUpdate=true;
    m.frustumCulled=false; m.castShadow=!!o.cast; m.receiveShadow=!!o.receive; scene.add(m); return m;
  }
  function mergeGeos(list){ let n=0; const parts=list.map(g=>{ const ng=g.index?g.toNonIndexed():g; n+=ng.attributes.position.count; return ng; });
    const pos=new Float32Array(n*3); let o=0; parts.forEach(g=>{ pos.set(g.attributes.position.array,o); o+=g.attributes.position.array.length; });
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(pos,3)); g.computeVertexNormals(); return g; }
  function line(points){ const g=new T.BufferGeometry().setFromPoints(points); const l=new T.Line(g,M.wire); scene.add(l); return l; }
  function board(w,h,d,map,frame){ const side=frame||M.white; return new T.Mesh(new T.BoxGeometry(w,h,d),[side,side,side,side,new T.MeshStandardMaterial({map,roughness:0.6}),side]); }
  function postMesh(h,r,mat){ const m=new T.Mesh(new T.CylinderGeometry(r,r,h,8),mat||M.post); m.position.y=h/2; m.castShadow=true; return m; }

  /* ---------- 江之電沿線：相模灣、海灘、134 號國道、日式民宅、電線桿、路面併用軌道、富士山與江之島 ---------- */
  function buildJapan(){
    const S0=PMIN+30, S1=PMAX-30, mid={...fr(END/2)}, st=ROUTE.street;
    // 海：一大片海面，陸地蓋在上面
    const waveTex=tex(256,256,(x,w,h)=>{ x.fillStyle='#3f7fa6'; x.fillRect(0,0,w,h); speck(x,w,h,2600,['#5592b8','#3a7398','#6aa3c4','#2f6a8f'],2,6); x.strokeStyle='rgba(255,255,255,.18)'; x.lineWidth=2; for(let i=0;i<14;i++){ const y=Math.random()*h; x.beginPath(); x.moveTo(0,y); x.bezierCurveTo(w*0.3,y-6,w*0.6,y+6,w,y); x.stroke(); } },true);
    waveTex.repeat.set(160,160); const seaM=std({map:waveTex,roughness:0.25,metalness:0.15}); M.sea=seaM;
    // Avoid clipping a single 26 km triangle across the tracks on narrow views.
    const seaMesh=new T.Mesh(new T.PlaneGeometry(26000,26000,48,48),coastArt?.sea||seaM); seaMesh.rotation.x=-Math.PI/2; seaMesh.position.set(mid.x,-0.35,mid.z); seaMesh.receiveShadow=true; scene.add(seaMesh);
    // 陸地：右側（北）一路延伸，遠處是鎌倉的丘陵
    const landTex=tex(256,256,(x,w,h)=>{ x.fillStyle='#7d9a62'; x.fillRect(0,0,w,h); speck(x,w,h,4000,['#6f8d55','#8aa66c','#9a9a86','#7a8a68'],1,4); },true);
    const landM=std({map:landTex,color:coastArt?0x999f84:0xffffff}); landM.side=T.DoubleSide;
    const hill=(lat)=>coastArt?0:lat>260 ? Math.min(140,(lat-260)*0.22) : 0;
    const mesh=(lats,hfn,mat,uvk)=>{ const step=4, ns=Math.ceil((S1-S0)/step)+1, nl=lats.length, pos=[], uv=[], idx=[];
      for(let i=0;i<ns;i++){ const sv=S0+i*step; let km=0; for(let q=-200;q<=200;q+=10) km=Math.max(km,Math.abs(kAt(sv+q)));
        const lim=km>0.0005?0.8/km:1e9, kin=kAt(sv)+kAt(sv-60)+kAt(sv+60), f=fr(sv);
        for(let j=0;j<nl;j++){ let Lt=lats[j]; if((kin>0&&Lt>0)||(kin<0&&Lt<0)) Lt=Math.sign(Lt)*Math.min(Math.abs(Lt),lim); pos.push(f.x+f.rx*Lt, f.y+hfn(Lt), f.z+f.rz*Lt); uv.push(Lt*(uvk||0.08), sv*(uvk||0.08)); } }
      for(let i=0;i<ns-1;i++) for(let j=0;j<nl-1;j++){ const k=i*nl+j; idx.push(k,k+nl,k+1, k+1,k+nl,k+nl+1); }
      const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals();
      const m=new T.Mesh(g,mat); m.receiveShadow=true; scene.add(m); return m; };
    mesh([-13,-6,-2.6,2.6,6,12,20,40,80,160,260,400,700,1100],L=>hill(L)+0.01,landM);
    // 134 號國道、海堤、沙灘
    const R0=-6.2, R1=R0-8.8; // 國道兩側邊線
    const rdSegs = [[480,900],[1430,2630]];
    rdSegs.forEach(([a,b])=>{ if(b-a<10) return;
      ribbon(a,b,4,[[R1,0.03],[R0,0.03]],M.road,{u:1/8.8,v:1/12});
      // 軌道與國道之間的白色護欄
      const c=ROUTE.seasideCrossing;
      for(const [from,to] of a<c&&b>c?[[a,c-4.2],[c+4.2,b]]:[[a,b]])
        ribbon(from,to,4,[[R0+0.3,0.55],[R0+0.3,0.85]],M.white,{});
      const gp=[]; for(let s=Math.ceil(a/4)*4; s<b; s+=4){ if(CROSSINGS.some(c=>Math.abs(c-s)<7)) continue; gp.push({s,lat:R0+0.3,h:0,sy:0.85}); }
      const pg2=new T.BoxGeometry(0.09,1,0.09); pg2.translate(0,0.5,0); inst(pg2,M.white,gp,{cast:true});
      // 海堤：國道外側的矮牆
      ribbon(a,b,4,[[R1-2,0.9],[R1,0.9],[R1,-.2]],M.concrete,{}); ribbon(a,b,4,[[R1-2,-0.2],[R1-2,0.9]],M.concrete,{}); });
    const sandTex=tex(256,256,(x,w,h)=>{ x.fillStyle='#d9c7a0'; x.fillRect(0,0,w,h); speck(x,w,h,3000,['#cdb98f','#e6d6b2','#bfa97d'],1,3); },true);
    for(const [a,b] of rdSegs)ribbon(a,b,4,[[-56,-0.6],[R1-2,-0.15]],std({map:sandTex}),{u:0.1,v:0.1});
    // 浪花
    if(coastArt)coastArt.surf(rdSegs);
    else for(const [a,b] of rdSegs)ribbon(a,b,4,[[-47,-0.32],[-44,-0.32]],new T.MeshBasicMaterial({color:0xf4f8fa,transparent:true,opacity:0.7}),{});
    // 電線桿與電線（右側）
    const jp=[], ja=[]; for(let s=Math.ceil(S0/32)*32; s<S1; s+=32){ if(inLoop(s,8)||(s>st.s-14&&s<st.e+14)||airportTunnel(s)||CROSSINGS.some(c=>Math.abs(c-s)<8)) continue; jp.push({s,lat:7.5,h:4.5}); ja.push({s,lat:7.5,h:8.4}); }
    inst(new T.CylinderGeometry(0.13,0.17,9,7),M.pole,jp,{cast:true}); inst(new T.BoxGeometry(1.4,0.1,0.1),M.pole,ja,{cast:true});
    for(const lat of [6.9,8.1]){ const pts=[]; for(let s=S0;s<=S1;s+=4){ const f=fr(s), u=((s%32)+32)%32/32, sag=0.45*4*u*(1-u); pts.push(new T.Vector3(f.x+f.rx*lat,8.45-sag+f.y,f.z+f.rz*lat)); } line(pts); }
    // 日式民宅：右側一排排，屋頂是深灰瓦
    const hs=[], rf=[], pines=[], ptops=[];
    const inStreet=p=>st && p>st.s-20 && p<st.e+20;
    // 沿海公路只在七里濱兩側靠近軌道，兩端的住宅區延伸至軌道左側。
    for(const [a,b] of [[S0,480],[900,1430],[2630,S1]]){
      if(coastArt)coastArt.shore(a,b,landM);
      else ribbon(a,b,4,[[-175,.015],[-11,.015]],landM,{u:.08,v:.08});
    }
    // 路面併用軌道：兩側緊貼的商店、柏油路面
    if(st){
      if(!coastArt)ribbon(st.s,st.e,2,[[-7.5,RT-0.015],[7.5,RT-0.015]],M.asphalt,{});
      for(const e of [-7.2,7.2]) ribbon(st.s,st.e,2,[[e-0.08,RT-0.01],[e+0.08,RT-0.01]],M.white,{});
      for(const g of [-ROUTE.gauge/2,ROUTE.gauge/2]) ribbon(st.s,st.e,2,[[g-0.07,RT-0.012],[g+0.07,RT-0.012]],M.dark,{});
      for(let s=st.s+6; s<st.e-6; s+=9) for(const sd of [-1,1]){
        const key=Math.round(s)*3+(sd>0?1:0),lot=coastArt?.shopLot?.(s,sd);
        if(lot===false)continue; // bridge, junctions and the temple precinct
        const lat=sd*(lot?.offset??(10.5+rnd(key)*1.5)),sy=lot?.height??(5.4+rnd(key+1)*2);
        hs.push({s,lat,h:0,sx:7,sy,sz:8.4,c:[0xf3efe6,0xe2dccf,0xd8cfbf,0xece4d0][(rnd(key+2)*4)|0]});
        if(!lot?.flat)rf.push({s,lat,h:sy,sx:7.6,sy:1.0,sz:8.8,c:0x3e454b});
      }
    }
    // 海岸邊的黑松
    for(let s=Math.ceil(S0/18)*18; s<S1; s+=18){ const key=s|0; if(rnd(key)<0.68 || inStreet(s) || !rdSegs.some(([a,b])=>s>a&&s<b)) continue; const h=7+rnd(key+1)*5, lat=-24-rnd(key+2)*3;
      pines.push({s,lat,h:0,sy:h}); ptops.push({s,lat,h:h-0.6,sx:2.4+rnd(key+3),sy:1.6,sz:2.2,ry:rnd(key+4)*6,c:[0x2f4a32,0x34503a,0x2a4430][(rnd(key+5)*3)|0]}); }
    classic.homes(hs);
    const hg=new T.BoxGeometry(1,1,1); hg.translate(0,0.5,0); inst(hg,coastArt?.facades[0]||M.wall,hs,{cast:true,receive:true});
    const rm=M.metalRoof.clone(); rm.side=T.DoubleSide; rm.roughness=0.75; inst(roofG2(),rm,rf,{cast:true});
    if(coastArt)coastArt.pines(ptops);
    else {
      const tg=GEO.trunk(0.16,0.26,6); inst(tg,M.trunk,pines,{cast:true});
      classic.pines(ptops);
      const pg=GEO.blob(); inst(pg,M.crown,ptops,{cast:true});
    }
    // 遠山（右側）
    const segs=360, pos=[], col=[], idx=[], hz=new T.Color(HAZE);
    for(let i=0;i<=segs;i++){ const a=i/segs*Math.PI*2, dx=Math.cos(a), dz=Math.sin(a); const side=dx*mid.rx+dz*mid.rz; const k=smooth(0.05,0.5,side);
      const r=2600, h=k*(120+90*Math.abs(Math.sin(a*9+1.3))+60*Math.abs(Math.sin(a*23))), x=mid.x+dx*r, z=mid.z+dz*r;
      pos.push(x,-5,z, x,h,z); const c=new T.Color(0x7d9a86).lerp(hz,0.5); col.push(hz.r,hz.g,hz.b,c.r,c.g,c.b);
      if(i<segs){ const q=i*2; idx.push(q,q+2,q+1,q+1,q+2,q+3); } }
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('color',new T.Float32BufferAttribute(col,3)); g.setIndex(idx);
    const hm=new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide}); jpMounts.push(hm); scene.add(new T.Mesh(g,hm));
    if(coastArt){coastArt.headland(jpMounts,glowTex);return;}
    // 富士山：前方偏右的遠方
    const end={...fr(END)}; const fd={x:Math.sin(.12),z:-Math.cos(.12)}, fr2={x:-fd.z,z:fd.x};
    const FH=1300, FR2=3600; const fuG=new T.ConeGeometry(FR2,FH,40,6); const fp=fuG.attributes.position, fc=[]; const blue=new T.Color(0x6f86a8), snow=new T.Color(0xf4f7fa);
    for(let i=0;i<fp.count;i++){ const y=(fp.getY(i)+FH/2)/FH; let rr=Math.hypot(fp.getX(i),fp.getZ(i)); const shape=Math.pow(1-y,1.6)*FR2+ (y>0.97?60:0); const k2=rr>0?shape/rr:0; fp.setX(i,fp.getX(i)*k2); fp.setZ(i,fp.getZ(i)*k2);
      const c=blue.clone().lerp(hz,0.45*(1-y)); if(y>0.62) c.lerp(snow,Math.min(1,(y-0.62)*4+0.3*Math.sin(i*2.7)+0.2)); fc.push(c.r,c.g,c.b); }
    fuG.setAttribute('color',new T.Float32BufferAttribute(fc,3));
    const fm=new T.MeshBasicMaterial({vertexColors:true,fog:false}); jpMounts.push(fm);
    if(BLOCK) blockPeak(end.x+fd.x*9500, end.z+fd.z*9500, -40, FR2, FH, 0x5f78a0, 0x6f86a8, true, 10, jpMounts);
    else { const fuji=new T.Mesh(fuG,fm); fuji.position.set(end.x+fd.x*9500, FH/2-40, end.z+fd.z*9500); scene.add(fuji); }
    // 江之島：前方偏左的小島，島頂有展望燈塔
    const ex=end.x+fd.x*330-fr2.x*1480, ez=end.z+fd.z*330-fr2.z*1480;
    const isl=new T.Mesh(new T.SphereGeometry(420,28,12,0,Math.PI*2,0,Math.PI/2),std({color:0x5f8576,fog:false})); isl.scale.set(1.3,0.15,1); jpFar.push(isl.material); isl.position.set(ex,-2,ez); isl.castShadow=true; scene.add(isl);
    const cliff=new T.Mesh(new T.CylinderGeometry(540,560,8,28),std({color:0xa59d8c,fog:false})); cliff.position.set(ex,-3,ez); jpFar.push(cliff.material); cliff.scale.set(1.0,1,0.78); scene.add(cliff);
    const tower=new T.Mesh(new T.CylinderGeometry(3.2,4.5,46,10),std({color:0xe9ecef,roughness:0.5,fog:false})); tower.position.set(ex,58+23,ez); jpFar.push(tower.material); tower.castShadow=true; scene.add(tower);
    const deck=new T.Mesh(new T.CylinderGeometry(9,6,5,12),std({color:0xd8dde2,fog:false})); deck.position.set(ex,58+46,ez); jpFar.push(deck.material); scene.add(deck);
    const lamp=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:0xfff2c0,blending:T.AdditiveBlending,depthWrite:false,transparent:true})); lamp.position.set(ex,58+49,ez); lamp.scale.set(40,40,1); lamp.visible=false; scene.add(lamp); jpLamp=lamp;
    // 江之島弁天橋
    const br=new T.Mesh(new T.BoxGeometry(8,1,1),std({color:0xbdb6a8})); const bx=(end.x+ex)/2, bz=(end.z+ez)/2; br.position.set(bx,0.6,bz); br.lookAt(ex,0.6,ez); br.scale.set(1,1,Math.hypot(ex-end.x,ez-end.z)*0.55); scene.add(br);
  }
  const jpMounts=[], jpFar=[]; let jpLamp=null;

  /* ---------- 京急：品川的高樓、八ツ山橋、北品川的地面區間（品川宿老房子、電線桿）、目黑川、品川神社、濱川砲台遺址 ---------- */
  function buildKeikyu(){
    const S0=PMIN+30, S1=PMAX-30, mid={...fr(END/2)}, GY=-8;
    if(coastArt)coastArt.ground(mid,GY,GS);
    else { const g=new T.PlaneGeometry(GS,GS); g.rotateX(-Math.PI/2); const m=new T.Mesh(g,std({map:grassTex,color:0x9c9e92})); m.material.map.repeat.set(GS/30,GS/30); m.position.set(mid.x,GY,mid.z); m.receiveShadow=true; scene.add(m); }
    // 街道路面（沿線兩側的小路）
    ribbon(530,850,4,[[LOOP_LAT+3.5,0.02],[LOOP_LAT+9,0.02]],M.asphalt,{}); ribbon(530,850,4,[[-9,0.02],[-3.5,0.02]],M.asphalt,{});  // 路旁小路只在地面區間
    const ground=s=>elevAt(s)<-6;
    // 高架橋：護牆與橋墩（只在高架段）
    const nearSt=p=>STATIONS.some(x=>p>x.pos-PL-8 && p<x.pos+30);
    for(const wl of [-3.4, LOOP_LAT+3.4]){ let a=null; for(let sv=S0; sv<=S1; sv+=8){ const ok=!nearSt(sv) && !ground(sv) && !(kanto&&kanto.extraWidth(sv)>.02) && !(wl<0 && passLat(sv)<-0.3) && !(wl>0 && islSpread(sv)>0.01); if(ok && a==null) a=sv; if((!ok||sv+8>S1) && a!=null){ ribbon(a,sv,2,[[wl,-0.2],[wl,1.05],[wl+Math.sign(wl)*0.25,1.05],[wl+Math.sign(wl)*0.25,-0.2]],M.jpParapet||M.concrete,{closed:true}); a=null; } } }
    const piers=[]; for(let sv=Math.ceil(S0/24)*24; sv<S1; sv+=24){ const e=elevAt(sv); if(e>-6) piers.push({s:sv,lat:LOOP_LAT/2,h:GY-e,sy:-GY+e-0.4}); }
    const pg=new T.BoxGeometry(2.4,1,2); pg.translate(0,0.5,0); inst(pg,M.concrete,piers,{cast:true});
    if(coastArt)for(const [a,b] of [[S0,517],[864,S1]]){
      ribbon(a,b,3,[[-3.64,-.16],[LOOP_LAT+3.64,-.16],[LOOP_LAT+3.64,-1.22],[-3.64,-1.22]],M.concrete,{closed:true});
    }
    // 八ツ山橋：鋼樑側板，底下是 JR 的一大片軌道
    const steel=std({color:0x5d7a73,roughness:0.5,metalness:0.4});
    if(!coastArt)for(const wl of [-3.2, LOOP_LAT+3.2]) ribbon(230,400,2,[[wl,-0.3],[wl,1.9],[wl+Math.sign(wl)*0.35,1.9],[wl+Math.sign(wl)*0.35,-0.3]],steel,{closed:true});
    if(!coastArt){ const f=fr(315); const bed=new T.Mesh(new T.PlaneGeometry(70,300),std({map:ballastTex,color:0xc8c2b6})); bed.geometry.rotateX(-Math.PI/2); bed.position.set(f.x,GY+0.05,f.z); bed.rotation.y=-f.th+0.5; bed.receiveShadow=true; scene.add(bed);
      for(let i=-6;i<=6;i++){ for(const g of [-0.53,0.53]){ const r=new T.Mesh(new T.BoxGeometry(0.08,0.12,300),M.steel); const lx=i*5+g; r.position.set(f.x+Math.cos(-f.th+0.5)*lx, GY+0.15, f.z-Math.sin(-f.th+0.5)*lx); r.rotation.y=-f.th+0.5; scene.add(r); } } }
    // 目黑川（新馬場旁）、立會川
    [[1440,26],[3545,12]].forEach(([sc,w])=>{ const f=fr(sc); const g=new T.PlaneGeometry(4000,w,40); g.rotateX(-Math.PI/2); const m=new T.Mesh(g,coastArt?.sea||std({color:0x4f7a86,roughness:0.25,metalness:0.1})); m.position.set(f.x,GY+0.06,f.z); m.rotation.y=-f.th; scene.add(m);
      [-1,1].forEach(sd=>{ const bank=new T.Mesh(new T.BoxGeometry(4000,0.9,0.6),M.concrete); bank.position.set(f.x+f.dx*sd*w/2,GY+0.45,f.z+f.dz*sd*w/2); bank.rotation.y=-f.th+Math.PI/2; scene.add(bank); }); });
    // 建築：品川一帶是高樓，北品川是品川宿的低矮木造房子，其他是中低層住商
    const olds=[], oldRoofs=[], poles=[], parms=[];
    for(let sv=Math.ceil(S0/14)*14; sv<S1; sv+=14){ const k=Math.round(sv);
      if([[1440,40],[3545,26]].some(([c,w])=>Math.abs(sv-c)<w/2)) continue;
      for(const sd of [-1,1]) for(let row=0;row<2;row++){ const kk=k*9+row*2+(sd>0?1:0); if(rnd(kk)<0.22) continue;
        if(ground(sv)&&(!nearSt(sv)||coastArt)&&!CROSSINGS.some(c=>Math.abs(sv-c)<9)){ const lt=sd*(sd>0?LOOP_LAT:0)+sd*((coastArt&&nearSt(sv)?17:13)+row*9); olds.push({s:sv,lat:lt,h:GY-elevAt(sv),sx:7,sy:5.5,sz:8,c:[0x6b4f3a,0x7a5c44,0x5e4634,0xd9cfbd][(rnd(kk+3)*4)|0]}); oldRoofs.push({s:sv,lat:lt,h:GY-elevAt(sv)+5.5,sx:8,sy:1.8,sz:9,c:[0x3b4248,0x4a5058,0x2f353a][(rnd(kk+4)*3)|0]}); continue; }
      }
      if(ground(sv) && Math.round(sv)%28<14) for(const lt of [-6.5,LOOP_LAT+6.5]){ poles.push({s:sv,lat:lt,h:0,sy:9}); parms.push({s:sv,lat:lt,h:8.4}); } }
    const bg=new T.BoxGeometry(1,1,1); bg.translate(0,0.5,0);
    classic.homes(olds); inst(bg,coastArt?.facades[0]||M.wall,olds,{cast:true,receive:true}); inst(roofG2(),std({color:0xffffff,roughness:0.7}),oldRoofs,{cast:true});
    const pgeo=GEO.trunk(0.13,0.17,7); inst(pgeo,M.pole,poles,{cast:true}); inst(new T.BoxGeometry(1.4,0.1,0.1),M.pole,parms,{});
    // 品川神社的石鳥居（新馬場旁）與社殿
    if(!coastArt){ const g=new T.Group(); const stone=std({color:0x9a9a92,roughness:0.9}); [-2.6,2.6].forEach(x=>{ const p=new T.Mesh(BLOCK?new T.BoxGeometry(0.7,7,0.7):new T.CylinderGeometry(0.34,0.38,7,12),stone); p.position.set(x,3.5,0); g.add(p); });
      const kasagi=new T.Mesh(new T.BoxGeometry(8,0.6,0.8),stone); kasagi.position.y=7; g.add(kasagi); const nuki=new T.Mesh(new T.BoxGeometry(6.4,0.4,0.5),stone); nuki.position.y=5.8; g.add(nuki);
      for(let i=0;i<6;i++){ const st=new T.Mesh(new T.BoxGeometry(6,0.5,1.4),stone); st.position.set(0,0.25+i*0.5,-1-i*1.4); g.add(st); }
      const hall=new T.Mesh(new T.BoxGeometry(9,4,7),std({color:0x8a3a2e})); hall.position.set(0,3+2,-14); g.add(hall); const hr=new T.Mesh(roofG2(),std({color:0x3e4a44})); hr.scale.set(11,3,9); hr.position.set(0,7,-14); g.add(hr);
      g.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; } }); place(g,1170,40,GY-elevAt(1170),-Math.PI/2); scene.add(g); }
    // 濱川砲台遺址（立會川附近）：大砲複製品
    { const g=new T.Group(); const iron=std({color:0x2b2d30,roughness:0.5,metalness:0.6}); const barrel=new T.Mesh(new T.CylinderGeometry(0.35,0.5,3.2,14),iron); barrel.rotation.z=Math.PI/2-0.15; barrel.position.set(0,1.3,0); g.add(barrel);
      const carr=new T.Mesh(new T.BoxGeometry(2.4,0.8,1.2),std({color:0x5a3f28})); carr.position.y=0.5; g.add(carr); const base=new T.Mesh(new T.BoxGeometry(6,0.3,4),M.concrete); base.position.y=0.15; g.add(base);
      g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); place(g,3680,LOOP_LAT+30,GY-elevAt(3680),0.6); scene.add(g); }
  }


  /* ---------- 桃園機場捷運：林口台地的高樓與長庚醫院、中山高、下坡森林、桃園平原的埤塘、機場跑道、地下的第一航廈 ---------- */
  function buildAirport(){
    const S0=PMIN+30, S1=PMAX-30, E=s=>elevAt(s), TUN0=4580, TR0=4420, PY=elevAt(END)-12, TOP=-9;
    const G=s=>E(s)-9;                                  // 軌道正下方的地面（絕對高度）
    const gAt=(s,L)=>{ let g=G(s); if(L<0) return g+(PY-g)*smooth(s<1750?185:30,460,-L);   // 左邊：台地邊緣往下到平原
      const k=smooth(40,260,L)*(s<4200?1:1-smooth(4200,5000,s)); return g+(Math.max(g,TOP)-g)*k; };  // 右邊：台地本體
    const band=(lats,hfn,mat,s0,s1,uvk)=>{ const step=6, ns=Math.max(2,Math.ceil((s1-s0)/step)+1), nl=lats.length, pos=[], uv=[], idx=[];
      for(let i=0;i<ns;i++){ const sv=Math.min(s1,s0+i*step); let km=0; for(let q=-250;q<=250;q+=10) km=Math.max(km,Math.abs(kAt(sv+q)));
        const lim=km>0.0005?0.8/km:1e9, kin=kAt(sv)+kAt(sv-80)+kAt(sv+80), f=fr(sv);
        for(let j=0;j<nl;j++){ let Lt=lats[j]; if((kin>0&&Lt>0)||(kin<0&&Lt<0)) Lt=Math.sign(Lt)*Math.min(Math.abs(Lt),lim); pos.push(f.x+f.rx*Lt, f.y+hfn(Lt,sv), f.z+f.rz*Lt); uv.push(Lt*(uvk||0.05), sv*(uvk||0.05)); } }
      for(let i=0;i<ns-1;i++) for(let j=0;j<nl-1;j++){ const k=i*nl+j; idx.push(k,k+nl,k+1, k+1,k+nl,k+nl+1); }
      const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals();
      const m=new T.Mesh(g,mat); m.receiveShadow=true; scene.add(m); return m; };
    // 平原：一大片田地（和花東線一樣的田地材質），上面散著埤塘
    { const mid=fr(END*0.7); const g=new T.PlaneGeometry(GS,GS); g.rotateX(-Math.PI/2); const m=new T.Mesh(g,M.ground); m.position.set(mid.x,PY,mid.z); m.receiveShadow=true; scene.add(m); }
    const metro=R3x.metroArt;
    const landM=metro?.plateau||std({map:grassTex,color:0xa3b27f}); landM.side=T.DoubleSide;
    const RL=LOOP_LAT;
    const fullL=[-400,-300,-200,-130,-80,-45,-25,-12,-6.5,0,RL/2,RL,RL+6.5,RL+12,25,45,80,130,200,300,450,700,1100,1700];
    const hf=(L,sv)=>gAt(sv,L)-E(sv);
    classic.groundAt=hf;
    band(fullL,hf,landM,S0,TR0);
    ribbon(TUN0,S1,4,[[-6.2,.02],[RL+6.2,.02]],M.asphalt);
    // 進隧道前的路塹：中間低下去，兩邊是擋土牆
    const cut=(L,sv)=>{
      const ground=hf(L,sv);
      return ground+(6.4-ground)*smooth(TR0,TUN0,sv)*(1-smooth(24,85,Math.abs(L-RL/2)));
    };
    band([-400,-300,-200,-130,-80,-45,-25,-12,-6.5],cut,landM,TR0,TUN0);
    band([RL+6.5,RL+12,25,45,80,130,200,300,450,700,1100,1700],cut,landM,TR0,TUN0);
    const wallM=std({color:0x8f8b83,roughness:0.9}); wallM.side=T.DoubleSide;
    band([-6.5,-6.2],(L,sv)=>L<-6.3?cut(L,sv):-0.4,wallM,TR0,TUN0);
    band([RL+6.2,RL+6.5],(L,sv)=>L>RL+6.3?cut(L,sv):-0.4,wallM,TR0,TUN0);
    band([-6.3,RL+6.3],()=>-0.39,wallM,TR0-21,TUN0);
    // 隧道：牆、天花板、照明燈帶、洞口
    const profile=[[-6.2,-.4],[-6.2,6.4],[RL+6.2,6.4],[RL+6.2,-.4]];
    const tube=metro?.tunnel(profile,TUN0,9);
    const tunM=tube?.material||std({color:0xa8a49a,roughness:0.9,emissive:0x121416});
    ribbon(TUN0,S1,4,profile,tunM,tube?.uv);
    const tl=new T.MeshBasicMaterial({color:0xfff3d6});
    ribbon(TUN0+10,S1,4,[[-6.15,4.6],[-6.15,4.85]],tl,{}); ribbon(TUN0+10,S1,4,[[RL+6.15,4.85],[RL+6.15,4.6]],tl,{});
    { const f=fr(TUN0); const hw=new T.Mesh(new T.BoxGeometry(RL+30,4,1.6),std({color:0xc8c3b8})); hw.position.set(f.x+f.rx*(RL/2),f.y+8.2,f.z+f.rz*(RL/2)); hw.rotation.y=-f.th; hw.castShadow=true; scene.add(hw);
      const lip=new T.Mesh(new T.BoxGeometry(RL+13,1.4,1.8),std({color:0x8246af})); lip.position.set(f.x+f.rx*(RL/2),f.y+7.0,f.z+f.rz*(RL/2)); lip.rotation.y=-f.th; scene.add(lip); }
    // 洞口兩側的混凝土翼牆。上方覆土延伸到路塹，避免看穿端牆。
    for(const side of [-1,1]){
      const x=RL/2+side*(RL/2+6.2);
      ribbon(TUN0,TUN0+125,4,[[x,6.4],[x+side*18,6.4],[x+side*46,-12]],landM);
      const portal=new T.Mesh(new T.BoxGeometry(18,17,2),wallM);
      place(portal,TUN0,x+side*9,-2.3);scene.add(portal);
    }
    // 地下車站：天花板燈、牆上廣告
    const ug=STATIONS[STATIONS.length-1];
    for(let s=ug.pos-PL; s<=ug.pos+20; s+=6){ const l=new T.Mesh(new T.BoxGeometry(0.5,0.08,4.2),tl); place(l,s,-5,6.3,0); scene.add(l); const l2=l.clone(); place(l2,s,RL+5,6.3,0); scene.add(l2); }
    [ -1, 1 ].forEach(k=>{ const pl=new T.PointLight(0xfff2dc,1.3,90,1.4); place(pl,ug.pos-PL*0.5+k*30,-3,5.6); scene.add(pl); });
    const adT=[ ['#8246af','TAOYUAN AIRPORT'], ['#0d6e6e','WELCOME TO TAIWAN'], ['#c8473a','SecTools.tw'], ['#2a62b8','A12 機場第一航廈'] ];
    adT.forEach(([c,t],i)=>{ const tx=signTex(512,256,(x,w,h)=>{ x.fillStyle=c; x.fillRect(0,0,w,h); x.fillStyle='rgba(255,255,255,.12)'; x.fillRect(0,h*0.62,w,h*0.38); x.fillStyle='#fff'; x.font='800 '+(t.length>14?44:56)+'px '+FONT; x.textAlign='center'; x.textBaseline='middle'; x.fillText(t,w/2,h*0.42); });
      const b=new T.Mesh(new T.PlaneGeometry(6,3),new T.MeshBasicMaterial({map:tx})); place(b,ug.pos-PL+16+i*24,-6.1,2.6,Math.PI/2); scene.add(b); });
    // 月台門：高架站是半高，地下站是全高
    const glassM=new T.MeshStandardMaterial({color:0xbfe2f2,transparent:true,opacity:0.32,roughness:0.05,metalness:0.2,depthWrite:false});
    const frameM=std({color:0x2b2f38,roughness:0.5});
    STATIONS.forEach((st,i)=>{ const full=i===STATIONS.length-1, H=full?2.5:1.5, panes=[], posts=[];
      for(let s=st.pos-PL+3; s<st.pos-2; s+=5.4){ panes.push({s:s+1.6,lat:-1.95,h:PT,sy:H}); posts.push({s,lat:-1.95,h:PT,sy:H+0.12}); }
      const pg=new T.BoxGeometry(0.05,1,3.0); pg.translate(0,0.5,0); inst(pg,glassM,panes,{});
      const fg=new T.BoxGeometry(0.14,1,0.16); fg.translate(0,0.5,0); inst(fg,frameM,posts,{cast:true});
      ribbon(st.pos-PL+3,st.pos-2,2,[[-1.95,PT+H],[-1.95,PT+H+0.14]],frameM,{});
      if(ROUTE.double){ const o=RL+3.9; const p2=panes.map(p=>({...p,lat:o})), q2=posts.map(p=>({...p,lat:o})); inst(pg,glassM,p2,{}); inst(fg,frameM,q2,{cast:true}); ribbon(st.pos-PL+3,st.pos-2,2,[[o,PT+H],[o,PT+H+0.14]],frameM,{}); }
    });
    // 高架橋：橋墩、箱型樑、護牆
    const piers=[]; for(let sv=Math.ceil(S0/26)*26; sv<TR0-30; sv+=26){ const dh=E(sv)-G(sv); if(dh>2) piers.push({s:sv,lat:RL/2,h:G(sv)-E(sv),sy:dh-1.6}); }
    const pgg=new T.BoxGeometry(3,1,2.2); pgg.translate(0,0.5,0); inst(pgg,M.concrete,piers,{cast:true,receive:true});
    ribbon(S0,TR0-20,4,[[-3.4,-1.9],[-3.4,-0.15],[RL+3.4,-0.15],[RL+3.4,-1.9]],M.concrete,{closed:true,cast:true});
    const nearSt=p=>STATIONS.some(x=>p>x.pos-PL-8 && p<x.pos+30);
    for(const wl of [-3.4, RL+3.4]){ let a=null; for(let sv=S0; sv<=TR0; sv+=8){ const ok=!nearSt(sv); if(ok && a==null) a=sv; if((!ok||sv+8>TR0) && a!=null){ ribbon(a,sv,2,[[wl,-0.2],[wl,1.05],[wl+Math.sign(wl)*0.25,1.05],[wl+Math.sign(wl)*0.25,-0.2]],metro?.parapet||M.concrete,{closed:true,u:.8,v:1/6}); a=null; } } }
    const bg=new T.BoxGeometry(1,1,1); bg.translate(0,0.5,0);
    // 長庚紀念醫院（A8 往林口，左側）
    const hospM=classic.office;
    [[ -40,120,70,46,40],[ 40,150,60,34,50],[ 110,110,50,58,34],[ 30,205,90,24,44]].forEach(([s,lat,w,h,d])=>{ const b=new T.Mesh(new T.BoxGeometry(d,h,w),hospM); place(b,s+150,-lat,TOP-E(s+150)+h/2,0); b.castShadow=b.receiveShadow=true; scene.add(b);
      const band2=new T.Mesh(new T.BoxGeometry(d+0.3,1.2,w+0.3),std({color:0x2f7d6b})); place(band2,s+150,-lat,TOP-E(s+150)+h-2,0); scene.add(band2); });
    { const t=signTex(640,140,(x,w,h)=>{ x.fillStyle='#ffffff'; x.fillRect(0,0,w,h); x.fillStyle='#c8202a'; x.fillRect(18,30,80,80); x.fillStyle='#fff'; x.fillRect(48,40,20,60); x.fillRect(28,60,60,20); x.fillStyle='#1f5f50'; x.font='800 74px '+FONT; x.textAlign='left'; x.textBaseline='middle'; x.fillText('長庚紀念醫院',118,74); });
      const b=new T.Mesh(new T.PlaneGeometry(36,8),new T.MeshBasicMaterial({map:t})); place(b,260,-92,TOP-E(260)+52,Math.PI/2); scene.add(b); }
    // 三井 OUTLET PARK 林口（A9 右側）
    { const ob=new T.Mesh(new T.BoxGeometry(110,16,250),std({color:0xdcd2c2,roughness:0.7})); place(ob,1170,245,TOP-E(1170)+8,0); ob.castShadow=ob.receiveShadow=true; scene.add(ob);
      const t=signTex(720,120,(x,w,h)=>{ x.fillStyle='#1d2b4a'; x.fillRect(0,0,w,h); x.fillStyle='#fff'; x.font='800 64px '+FONT; x.textAlign='center'; x.textBaseline='middle'; x.fillText('MITSUI OUTLET PARK',w/2,h/2+2); });
      const b=new T.Mesh(new T.PlaneGeometry(60,10),new T.MeshBasicMaterial({map:t})); place(b,1170,189.6,TOP-E(1170)+11,-Math.PI/2); scene.add(b); }

    // 下坡段的森林（兩側坡面）
    const trunks=[], crowns=[];
    if(!metro)for(let sv=1700; sv<4400; sv+=11){ for(let q=0;q<(sv>3500?10:7);q++){ const kk=Math.round(sv)*11+q; const sd=rnd(kk)<0.62?1:-1; const lat=sd>0? RL+16+rnd(kk+1)*300 : -(14+rnd(kk+1)*120);
      if(sv>2700&&classic.cover(sv,sd)!=="T"&&q>1)continue;
      const gy=gAt(sv,lat); const h=gy-E(sv); const th=6+rnd(kk+2)*7; trunks.push({s:sv,lat,h,sy:th*0.5}); crowns.push({s:sv,lat,h:h+th*0.45,sx:4+rnd(kk+3)*3,sy:th*0.7,sz:4+rnd(kk+4)*3,ry:rnd(kk+5)*3,c:[0x2f5a33,0x3b6a3a,0x2a4f2e,0x46753f][(rnd(kk+6)*4)|0]}); } }
    inst(GEO.trunk(0.25,0.4,6),M.trunk,trunks,{cast:true}); inst(M.canopy||GEO.blob(),M.leaves||M.crown,crowns,{cast:true});
    // 平原：工廠、農舍、埤塘
    const facts=[], roofs=[];
    for(let i=0;i<70;i++){ const s=2600+rnd(1600+i)*4600, lat=-(420+rnd(1610+i)*1800); const w=30+rnd(1620+i)*60, d=40+rnd(1630+i)*70;
      facts.push({s,lat,h:PY-E(s),sx:d,sy:8+rnd(1640+i)*8,sz:w,ry:rnd(1650+i)*0.4,c:[0xd8d6cf,0xc9cfd2,0xe2ddd2][(rnd(1660+i)*3)|0]}); roofs.push({s,lat,h:PY-E(s)+(8+rnd(1640+i)*8),sx:d+1,sy:1.2,sz:w+1,ry:rnd(1650+i)*0.4,c:[0x3f6f8f,0x7a8a96,0x5a7d5a][(rnd(1670+i)*3)|0]}); }
    inst(bg,M.wall,facts,{cast:true,receive:true}); inst(bg,std({color:0xffffff,roughness:0.5,metalness:0.3}),roofs,{});
    const pondM=std({color:0x5f8fa0,roughness:0.12,metalness:0.15});
    for(let i=0;i<90;i++){ const s=2600+rnd(1700+i)*5000, lat=-((s>3900?60:380)+rnd(1710+i)*1600), r=26+rnd(1720+i)*60; const f=fr(s);
      const p=new T.Mesh(BLOCK?new T.BoxGeometry(r*1.8,0.3,r*1.4):new T.CircleGeometry(r,20),pondM); if(!BLOCK) p.rotation.x=-Math.PI/2; p.position.set(f.x+f.rx*lat,PY+0.12,f.z+f.rz*lat); if(BLOCK) p.rotation.y=-f.th+rnd(1730+i); p.receiveShadow=true; scene.add(p); }
    // 機場：兩條跑道、第一航廈、塔台、停機坪上的飛機
    const F={...fr(5600)}, P=(lat,fw)=>({x:F.x+F.rx*lat+F.dx*fw, z:F.z+F.rz*lat+F.dz*fw});
    const rwT=tex(64,1024,(x,w,h)=>{ x.fillStyle='#4d5154'; x.fillRect(0,0,w,h); speck(x,w,h,600,['#45494c','#565a5d'],1,2); x.fillStyle='#f2f2ee'; for(let y=0;y<h;y+=64) x.fillRect(w/2-1.5,y,3,30); x.fillRect(2,0,2,h); x.fillRect(w-4,0,2,h); });
    const rwM=std({map:rwT,roughness:0.8});
    [[-520,300],[-1000,600]].forEach(([lat,fw])=>{ const p=P(lat,fw); const g=new T.PlaneGeometry(60,3660); g.rotateX(-Math.PI/2); const m=new T.Mesh(g,rwM); m.position.set(p.x,PY+0.1,p.z); m.rotation.y=-F.th; m.receiveShadow=true; scene.add(m); });
    { const p=P(-330,150); const tw=new T.Mesh(new T.PlaneGeometry(20,2800),std({color:0x5a5e61})); tw.geometry.rotateX(-Math.PI/2); tw.position.set(p.x,PY+0.09,p.z); tw.rotation.y=-F.th; scene.add(tw); }
    const termM=std({color:0xd9dde0,roughness:0.35,metalness:0.4}), glass2=std({color:0x5f8fae,roughness:0.15,metalness:0.5});
    { const p=P(-130,10); const tb=new T.Mesh(new T.BoxGeometry(80,22,320),termM); tb.position.set(p.x,PY+11,p.z); tb.rotation.y=-F.th; tb.castShadow=true; scene.add(tb);
      const gl=new T.Mesh(new T.BoxGeometry(81,8,300),glass2); gl.position.set(p.x,PY+12,p.z); gl.rotation.y=-F.th; scene.add(gl);
      const rf=new T.Mesh(new T.BoxGeometry(92,2.4,340),std({color:0xe8ebed})); rf.position.set(p.x,PY+23,p.z); rf.rotation.y=-F.th; rf.castShadow=true; scene.add(rf);
      const t=signTex(900,140,(x,w,h)=>{ x.fillStyle='#16324f'; x.fillRect(0,0,w,h); x.fillStyle='#fff'; x.font='800 66px '+FONT; x.textAlign='center'; x.textBaseline='middle'; x.fillText('桃園國際機場 第一航廈',w/2,h/2+2); });
      const sg=new T.Mesh(new T.PlaneGeometry(90,14),new T.MeshBasicMaterial({map:t})); const q=P(-89.4,10); sg.position.set(q.x,PY+30,q.z); sg.rotation.y=-F.th+Math.PI/2; scene.add(sg); }
    { const p=P(-380,380); const twr=new T.Mesh(new T.CylinderGeometry(4,6,70,12),termM); twr.position.set(p.x,PY+35,p.z); twr.castShadow=true; scene.add(twr);
      const cab2=new T.Mesh(new T.CylinderGeometry(11,8,9,12),glass2); cab2.position.set(p.x,PY+74,p.z); scene.add(cab2); const cap=new T.Mesh(new T.CylinderGeometry(9,11.5,2.5,12),termM); cap.position.set(p.x,PY+79.6,p.z); scene.add(cap); }
    const planeG=()=>{ const g=new T.Group(), w=std({color:0xf4f5f6,roughness:0.35,metalness:0.2}), tc=[0x8246af,0x1d5fa8,0xc8202a,0x0d6e6e][(Math.random()*4)|0];
      const fu=new T.Mesh(BLOCK?new T.BoxGeometry(4.2,4.4,44):new T.CylinderGeometry(2.2,2.2,44,14),w); if(!BLOCK) fu.rotation.x=Math.PI/2; fu.position.y=4.6; g.add(fu);
      const nose=new T.Mesh(BLOCK?new T.BoxGeometry(3.2,3.2,4):new T.SphereGeometry(2.2,14,10,0,Math.PI*2,0,Math.PI/2),w); if(!BLOCK) nose.rotation.x=-Math.PI/2; nose.position.set(0,4.6,-22); g.add(nose);
      const wing=new T.Mesh(new T.BoxGeometry(38,0.5,7),w); wing.position.set(0,3.6,1); g.add(wing);
      const fin=new T.Mesh(new T.BoxGeometry(0.5,8,6),std({color:tc})); fin.position.set(0,9.5,19); g.add(fin);
      const st=new T.Mesh(new T.BoxGeometry(13,0.4,3.4),w); st.position.set(0,5.6,19.5); g.add(st);
      [-7,7].forEach(x=>{ const en=new T.Mesh(BLOCK?new T.BoxGeometry(2.2,2.2,4.6):new T.CylinderGeometry(1.1,1.1,4.6,10),std({color:0xc9cdd1,metalness:0.4})); if(!BLOCK) en.rotation.x=Math.PI/2; en.position.set(x,2.6,-1.5); g.add(en); });
      const stripe=new T.Mesh(BLOCK?new T.BoxGeometry(4.3,0.6,40):new T.CylinderGeometry(2.24,2.24,40,14,1,true,Math.PI*0.35,Math.PI*0.3),std({color:tc})); if(!BLOCK) stripe.rotation.x=Math.PI/2; stripe.position.y=4.6; g.add(stripe);
      g.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); return g; };
    for(let i=0;i<5;i++){ const pl=planeG(); const p=P(-225,-110+i*62); pl.position.set(p.x,PY,p.z); pl.rotation.y=-F.th+Math.PI/2; scene.add(pl); }
    // 進場降落中的飛機（每 75 秒一架）
    const lander=planeG(); scene.add(lander); R3x.lander={g:lander, F:{...F}, lat:-520, fw0:3600, fw1:-900, PY};
    const nav=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:0xfff6dc,blending:T.AdditiveBlending,depthWrite:false,transparent:true,fog:false})); nav.scale.set(26,26,1); nav.position.set(0,4,-24); lander.add(nav); R3x.lander.light=nav;
  }

  /* ---------- 京葉線：高架橋、東京灣、荒川與舊江戶川、摩天輪、度假飯店、新浦安高樓、幕張天際線 ---------- */
  function buildKeiyo(){
    const S0=PMIN+30, S1=PMAX-30, mid={...fr(END/2)}, GY=-12;
    const bandK=(lats,y,mat)=>{ const step=6, ns=Math.ceil((S1-S0)/step)+1, nl=lats.length, pos=[], uv=[], idx=[];
      for(let i=0;i<ns;i++){ const sv=S0+i*step; let km=0; for(let q=-300;q<=300;q+=10) km=Math.max(km,Math.abs(kAt(sv+q)));
        const lim=km>0.0005?0.8/km:1e9, kin=kAt(sv)+kAt(sv-80)+kAt(sv+80), f=fr(sv);
        for(let j=0;j<nl;j++){ let Lt=lats[j]; if((kin>0&&Lt>0)||(kin<0&&Lt<0)) Lt=Math.sign(Lt)*Math.min(Math.abs(Lt),lim); pos.push(f.x+f.rx*Lt, y, f.z+f.rz*Lt); uv.push(Lt*0.03, sv*0.03); } }
      for(let i=0;i<ns-1;i++) for(let j=0;j<nl-1;j++){ const k=i*nl+j; idx.push(k,k+nl,k+1, k+1,k+nl,k+nl+1); }
      const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals();
      const m=new T.Mesh(g,mat); m.receiveShadow=true; scene.add(m); return m; };
    // 地面（高架下 12 m）
    if(coastArt)coastArt.ground(mid,GY,GS);
    else { const g=new T.PlaneGeometry(GS,GS); g.rotateX(-Math.PI/2); const m=new T.Mesh(g,std({map:grassTex,color:0xa4ae98})); m.material.map.repeat.set(GS/30,GS/30); m.position.set(mid.x,GY,mid.z); m.receiveShadow=true; scene.add(m); }
    // 東京灣（右側）
    const bayTex=tex(256,256,(x,w,h)=>{ x.fillStyle='#4a7f9e'; x.fillRect(0,0,w,h); speck(x,w,h,2400,['#5a8fae','#41738f','#6a9fbc'],2,6); },true);
    const bayM=std({map:bayTex,roughness:0.22,metalness:0.12}); bayM.side=T.DoubleSide; M.sea=bayM;
    bandK([420,700,1200,2200,4200],GY+0.25,coastArt?.sea||bayM);
    // 荒川、舊江戶川：和軌道垂直的河面
    [[965,430],[2440,240],[3255,14],[3940,21],[4535,14]].forEach(([sc,w])=>{ const f=fr(sc); const g=new T.PlaneGeometry(9000,w,90,Math.ceil(w/58)); g.rotateX(-Math.PI/2); const m=new T.Mesh(g,coastArt?.sea||bayM); m.position.set(f.x,GY+0.3,f.z); m.rotation.y=-f.th; scene.add(m); });
    // 高架橋：兩側護牆與橋墩
    const nearSt=p=>STATIONS.some(x=>p>x.pos-PL-8 && p<x.pos+30);
    for(const wl of [-3.4, LOOP_LAT+3.4]){ let a=null; for(let sv=S0; sv<=S1; sv+=10){ const ns=nearSt(sv) || (wl>0 && islSpread(sv)>0.01) || (kanto&&kanto.extraWidth(sv)>.02); if(!ns && a==null) a=sv; if((ns||sv+10>S1) && a!=null){ ribbon(a,sv,2,[[wl,-0.2],[wl,1.1],[wl+Math.sign(wl)*0.25,1.1],[wl+Math.sign(wl)*0.25,-0.2]],M.jpParapet||M.concrete,{closed:true}); a=null; } } }
    ribbon(S0,S1,4,[[-3.65,-0.25],[LOOP_LAT+3.65,-0.25]],M.concrete,{});
    const piers=[]; for(let sv=Math.ceil(S0/32)*32; sv<S1; sv+=32){ const inRiver=[[965,430],[2440,240],[3255,14],[3940,21],[4535,14]].some(([c,w])=>Math.abs(sv-c)<w/2-10); if(inRiver && (Math.round(sv/32)%2||coastArt&&sv===960)) continue; piers.push({s:sv,lat:LOOP_LAT/2,h:GY,sy:11.7}); }
    const pg=new T.BoxGeometry(2.6,1,2.2); pg.translate(0,0.5,0); inst(pg,M.concrete,piers,{cast:true});
    // 遠方的幕張新都心天際線
    { const e={...fr(END)}; for(let i=0;i<14;i++){ const fw=2600+rnd(9900+i)*900, side=(rnd(9910+i)-0.3)*1400; const x=e.x+e.dx*fw+e.rx*side, z=e.z+e.dz*fw+e.rz*side, h=60+rnd(9920+i)*110;
      const m=new T.Mesh(new T.BoxGeometry(30+rnd(9930+i)*20,h,30),classic.office); m.position.set(x,GY+h/2,z); m.rotation.y=-e.th; scene.add(m); } }
    // 葛西臨海公園：綠地、樹、摩天輪
    if(coastArt){
      coastArt.park(GY);
      return;
    }
    { const park=new T.Mesh(new T.PlaneGeometry(900,700,9,7),std({map:grassTex,color:0x8fb36a})); park.geometry.rotateX(-Math.PI/2); const f=fr(1900); park.position.set(f.x+f.rx*380,GY+0.05,f.z+f.rz*380); park.rotation.y=-f.th; park.receiveShadow=true; scene.add(park);
      const trees=[], tt=[]; for(let i=0;i<140;i++){ const sv=1450+rnd(9600+i)*900, lat=60+rnd(9700+i)*640; tt.push({s:sv,lat,h:GY,sy:3}); trees.push({s:sv,lat,h:GY+3.6,sx:2.6,sy:2.2,sz:2.6,ry:rnd(9800+i)*6,c:[0x4f8a42,0x5b9550,0x467c3c][i%3]}); }
      inst(GEO.trunk(0.2,0.3,6),M.trunk,tt,{cast:true}); inst(M.canopy||GEO.crown(),M.leaves||M.crown,trees,{cast:true});
      const wheel=new T.Group(), R=55, wm=std({color:0xe9eef2,roughness:0.4,metalness:0.4,emissive:0x000000}); M.wheel=wm;
      const ring=new T.Mesh(new T.TorusGeometry(R,1.3,8,64),wm); wheel.add(ring); const ring2=new T.Mesh(new T.TorusGeometry(R*0.92,0.6,6,64),wm); wheel.add(ring2);
      for(let i=0;i<16;i++){ const a=i/16*Math.PI*2; const sp=new T.Mesh(new T.BoxGeometry(0.4,R,0.4),wm); sp.position.set(Math.cos(a)*R/2,Math.sin(a)*R/2,0); sp.rotation.z=a-Math.PI/2; wheel.add(sp); }
      const gcol=[0xe94b3c,0xf2c14e,0x3f8fd6,0x5bb35b,0xe07aa0,0xffffff];
      for(let i=0;i<32;i++){ const a=i/32*Math.PI*2; const gd=new T.Mesh(new T.BoxGeometry(3,3.2,3),std({color:gcol[i%gcol.length]})); gd.position.set(Math.cos(a)*(R+2.2),Math.sin(a)*(R+2.2),0); wheel.add(gd); }
      [-1,1].forEach(sd=>{ const leg=new T.Mesh(new T.BoxGeometry(2,R*1.25,2),wm); leg.position.set(sd*R*0.32,-R*0.55,sd*4); leg.rotation.z=-sd*0.28; wheel.add(leg); });
      const f2=fr(1600); wheel.position.set(f2.x+f2.rx*200, GY+R+12, f2.z+f2.rz*200); wheel.rotation.y=-f2.th+Math.PI/2; wheel.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); scene.add(wheel); }
  }

  /* ---------- 淡水線：淡水河、紅樹林、觀音山、大屯山、關渡大橋、公寓、圍籬、第三軌 ---------- */
  function buildTamsui(){
    const S0=PMIN+30, S1=PMAX-30, mid={...fr(END/2)}, hz=new T.Color(HAZE);
    const band=(lats,hfn,mat,uvk,s0,s1)=>{ s0=s0??S0; s1=s1??S1; const step=4, ns=Math.ceil((s1-s0)/step)+1, nl=lats.length, pos=[], uv=[], idx=[];
      for(let i=0;i<ns;i++){ const sv=s0+i*step; let km=0; for(let q=-250;q<=250;q+=10) km=Math.max(km,Math.abs(kAt(sv+q)));
        const lim=km>0.0005?0.8/km:1e9, kin=kAt(sv)+kAt(sv-80)+kAt(sv+80), f=fr(sv);
        for(let j=0;j<nl;j++){ let Lt=lats[j]; if((kin>0&&Lt>0)||(kin<0&&Lt<0)) Lt=Math.sign(Lt)*Math.min(Math.abs(Lt),lim); pos.push(f.x+f.rx*Lt, f.y+hfn(Lt,sv), f.z+f.rz*Lt); uv.push(Lt*(uvk||0.08), sv*(uvk||0.08)); } }
      for(let i=0;i<ns-1;i++) for(let j=0;j<nl-1;j++){ const k=i*nl+j; idx.push(k,k+nl,k+1, k+1,k+nl,k+nl+1); }
      const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals();
      const m=new T.Mesh(g,mat); m.receiveShadow=true; scene.add(m); return m; };
    // 大片綠地（對岸）＋河面
    // 將遠方地面細分、下移，避免橫跨 18 公里的三角形因深度精度不足蓋住河面與單車道。
    { const g=new T.PlaneGeometry(GS,GS,24,24); g.rotateX(-Math.PI/2); const m=new T.Mesh(g,std({map:grassTex,color:0x9ab07a})); m.material.map.repeat.set(GS/30,GS/30); m.position.set(mid.x,-12,mid.z); m.receiveShadow=true; scene.add(m); }
    const riverTex=tex(256,256,(x,w,h)=>{ x.fillStyle='#5f8a92'; x.fillRect(0,0,w,h); speck(x,w,h,2200,['#6f9aa2','#557f88','#7aa4aa'],2,6); x.strokeStyle='rgba(255,255,255,.12)'; for(let i=0;i<12;i++){ const y=Math.random()*h; x.beginPath(); x.moveTo(0,y); x.bezierCurveTo(w*0.3,y-5,w*0.6,y+5,w,y); x.stroke(); } },true);
    const riverM=std({map:riverTex,roughness:0.22,metalness:0.12}); M.sea=riverM; riverM.side=T.DoubleSide;
    const metro=R3x.metroArt;
    band([metro?-19:-75,-160,-320,-560,-820,-1100],()=>-0.25,metro?.water||riverM,0.03,2700,S1);
    // 河岸這一側的陸地（右側有公寓與道路）
    const landTex=tex(256,256,(x,w,h)=>{ x.fillStyle='#86a067'; x.fillRect(0,0,w,h); speck(x,w,h,4000,['#7a955c','#93ad72','#9b9d86','#6f8a55'],1,4); },true);
    const landM=std({map:landTex}); landM.side=T.DoubleSide;
    const bank=(L,s)=>L<-62?-.5:metro&&L<-20 ? .01-.51*smooth(3050,3200,s) : .01;
    band([-75,-62,-40,-25,-20,-8,-3,3,LOOP_LAT+3,14,30,60,120,240,420,700],bank,metro?.plateau||landM);
    // 關渡一帶的濕地草澤（黃綠色）
    const reedTex=tex(256,256,(x,w,h)=>{ x.fillStyle='#a8ad62'; x.fillRect(0,0,w,h); speck(x,w,h,5000,['#b8b86e','#93984f','#c4bf7a','#7f8a48'],1,4); },true);
    band([-70,-40,-12],()=>0.03,std({map:reedTex}),0.1,1800,3100);
    // 右側道路
    ribbon(2710,S1,4,[[16,0.03],[23,0.03]],M.road,{u:1/7,v:1/12});
    // 軌道兩側的圍籬
    const fenceTex=tex(64,64,(x,w,h)=>{ x.clearRect(0,0,w,h); x.strokeStyle='#3e5a49'; x.lineWidth=3; for(let i=0;i<=4;i++){ x.beginPath(); x.moveTo(i*16,0); x.lineTo(i*16,h); x.stroke(); x.beginPath(); x.moveTo(0,i*16); x.lineTo(w,i*16); x.stroke(); } },2);
    const fenceM=new T.MeshStandardMaterial({map:fenceTex,transparent:true,alphaTest:0.4,side:T.DoubleSide,roughness:0.8});
    const nearSt=p=>(p>=2620&&p<2710)||STATIONS.some(x=>p>x.pos-PL-8 && p<x.pos+30);
    for(const fl of [-3.3, LOOP_LAT+3.3]){ let a=null; for(let sv=S0; sv<=S1; sv+=10){ const ns=nearSt(sv); if(!ns && a==null) a=sv; if((ns||sv+10>S1) && a!=null){ ribbon(a,sv,2,[[fl,0],[fl,1.7]],fenceM,{u:0.6,v:0.6,receive:false}); a=null; } } }
    // 第三軌（在兩條軌道外側）
    for(const l3 of [-1.3, LOOP_LAT+1.3]) ribbon(S0,S1,1,[[l3-0.06,0.42],[l3+0.06,0.42],[l3+0.06,0.52],[l3-0.06,0.52]],std({color:0x8c8f86,roughness:0.6}),{closed:true});
    const trees=[], ttr=[];
    // 行道樹
    for(let sv=Math.ceil(S0/14)*14; sv<S1; sv+=14){
      const key=Math.round(sv)*3;
      if(rnd(key)<0.3||metro&&sv>2700)continue;
      for(const lat of [14.5,24.5]){
        if(metro){metro.tree(sv,lat,0,4.5+rnd(key+lat)*3.7,key+lat);continue;}
        ttr.push({s:sv,lat,h:0,sy:2.6}); trees.push({s:sv,lat,h:3.6,sx:2.1,sy:1.8,sz:2.1,ry:rnd(key+lat)*6,c:[0x4f8a42,0x5b9550,0x467c3c][(rnd(key+lat+1)*3)|0]});
      }
    }
    // 紅樹林（水筆仔）：竹圍到淡水之間的河岸
    const mang=[]; for(let sv=3300; sv<5300; sv+=4){ const key=Math.round(sv*3); for(let q=0;q<3;q++){ if(rnd(key+q)<0.25) continue; mang.push({s:sv+rnd(key+q+5)*4,lat:-46-rnd(key+q+9)*30,h:-0.3,sx:2.2+rnd(key+q)*1.4,sy:1.3+rnd(key+q+2),sz:2.2,ry:rnd(key+q+4)*6,c:[0x3c6a3a,0x335f33,0x46753f][(rnd(key+q+6)*3)|0]}); } }
    const tg=new T.CylinderGeometry(0.16,0.24,1,6); tg.translate(0,0.5,0); inst(tg,M.trunk,ttr,{cast:true});
    const cg=M.canopy||GEO.crown(); inst(cg,M.leaves||M.crown,trees,{cast:true}); inst(cg,M.leaves||M.crown,mang,{receive:true});
    if(R3x.metroArt){R3x.metroArt.ridges();return;}
    // 關渡大橋：紅色雙拱橋，橫跨淡水河
    { const bs=3150, f0={...fr(bs)}; const P=(lat,h)=>new T.Vector3(f0.x+f0.rx*lat, h, f0.z+f0.rz*lat);
      const deck=new T.Mesh(new T.BoxGeometry(1,1.4,18),std({color:0xbfb8aa})); const a=P(-300,12), b=P(-980,12); deck.position.copy(a.clone().add(b).multiplyScalar(0.5)); deck.lookAt(b); deck.rotateY(Math.PI/2); deck.scale.set(a.distanceTo(b),1,1); deck.castShadow=true; scene.add(deck);
      const red=std({color:0xc8322b,roughness:0.5});
      for(const off of [-7,7]){ const pts=[]; for(let i=0;i<=24;i++){ const u=i/24; const lat=-430+(-420)*u; pts.push(new T.Vector3(f0.x+f0.rx*lat+f0.dx*off, 12+58*Math.sin(Math.PI*u), f0.z+f0.rz*lat+f0.dz*off)); }
        const tube=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),48,2.0,8,false),red); tube.castShadow=true; scene.add(tube);
        for(let i=2;i<24;i+=2){ const u=i/24, lat=-430-420*u, top=12+58*Math.sin(Math.PI*u); const h=new T.Mesh(new T.CylinderGeometry(0.18,0.18,top-12,5),red); h.position.set(f0.x+f0.rx*lat+f0.dx*off,12+(top-12)/2,f0.z+f0.rz*lat+f0.dz*off); scene.add(h); } }
      for(let i=0;i<=8;i++){ const lat=-330-80*i; const pr=new T.Mesh(new T.CylinderGeometry(2.2,2.6,13,10),std({color:0xa8a296})); pr.position.copy(P(lat,5.5)); scene.add(pr); } }
    // 觀音山（河對岸）與大屯山（右側遠方）
    const mountain=(cx,cz,r,h,base,top,seed,hk)=>{ if(BLOCK){ blockPeak(cx,cz,-30,r,h,base,top,false,8,jpMounts,hk); return; } const g=new T.ConeGeometry(r,h,48,8); const pp=g.attributes.position, cc=[]; const b=new T.Color(base), t=new T.Color(top);
      for(let i=0;i<pp.count;i++){ const y=(pp.getY(i)+h/2)/h, ang=Math.atan2(pp.getZ(i),pp.getX(i)); const k=1+0.16*Math.sin(ang*3+seed)+0.08*Math.sin(ang*7+seed*2); pp.setX(i,pp.getX(i)*k); pp.setZ(i,pp.getZ(i)*k); pp.setY(i,pp.getY(i)*(0.92+0.1*Math.sin(ang*5+seed)));
        const c=b.clone().lerp(t,y).lerp(hz,0.35*(1-y)+0.15); cc.push(c.r,c.g,c.b); }
      g.setAttribute('color',new T.Float32BufferAttribute(cc,3)); const m=new T.MeshBasicMaterial({vertexColors:true,fog:false}); jpMounts.push(m); const mesh=new T.Mesh(g,m); mesh.position.set(cx,h/2-30,cz); scene.add(mesh); };
    { const f={...fr(3520)}, P2=(l,d)=>[f.x-f.rx*l+f.dx*d, f.z-f.rz*l+f.dz*d];
      // 觀音山：主峰（硬漢嶺）加上兩側較低的山稜，遠看像側躺的觀音
      const [ax,az]=P2(3450,300), [bx,bz]=P2(3260,-1300), [cx,cz]=P2(3460,1500);
      mountain(ax,az,1700,640,0x2e5240,0x46685e,1.3,0.45); mountain(bx,bz,1400,430,0x33573f,0x4b6c5c,2.4,0.5); mountain(cx,cz,1200,330,0x33573f,0x4b6c5c,0.6,0.5); }
    { const f=fr(2400); mountain(f.x+f.rx*5200, f.z+f.rz*5200, 2600, 1050, 0x5a7d62, 0x7b97a8, 2.1); }
    { const f=fr(4800); mountain(f.x+f.rx*5600-f.dx*600, f.z+f.rz*5600-f.dz*600, 2200, 820, 0x5a7d62, 0x7b97a8, 3.7); }
  }
  const roofG2=()=>{ const g=new T.BufferGeometry(); const v=[-0.5,0,-0.5, 0.5,0,-0.5, 0,1,-0.5, -0.5,0,0.5, 0.5,0,0.5, 0,1,0.5];
    const ix=[0,2,1, 3,4,5, 0,3,5, 0,5,2, 1,2,5, 1,5,4]; g.setAttribute('position',new T.Float32BufferAttribute(v,3)); g.setIndex(ix); const ng=g.toNonIndexed(); ng.computeVertexNormals(); return ng; };

  /* 方塊風格的幾何：樹冠、樹幹都是方塊 */
  const GEO={
    crown:()=> BLOCK ? (()=>{ const parts=[new T.BoxGeometry(1.7,1.1,1.7), new T.BoxGeometry(1.1,0.7,1.1)]; parts[0].translate(0,-0.1,0); parts[1].translate(0,0.75,0); return mergeGeos(parts); })() : null,
    trunk:(r0,r1,seg)=>{ const g= BLOCK ? new T.BoxGeometry(Math.max(r0,r1)*1.6,1,Math.max(r0,r1)*1.6) : new T.CylinderGeometry(r0,r1,1,seg||7); g.translate(0,0.5,0); return g; },
    blob:()=> BLOCK ? new T.BoxGeometry(1.6,1.6,1.6) : new T.IcosahedronGeometry(1,0),
  };
  if(BLOCK){ renderer.toneMappingExposure=1.22; }
  /* 方塊山：一層層往上縮的方塊，頂端可以有雪 */
  function blockPeak(x,z,y0,r,h,base,top,snow,layers,mats,hk){ hk=hk??1;
    const hzc=new T.Color(HAZE), b=new T.Color(base), t=new T.Color(top);
    for(let i=0;i<layers;i++){ const u=i/layers, w=r*2*(1-u*0.92), hh=h/layers; const g=new T.BoxGeometry(w,hh,w*(0.85+0.15*Math.sin(i*1.7)));
      const c=b.clone().lerp(t,u).lerp(hzc,(0.3*(1-u)+0.12)*hk); if(snow && u>0.62) c.lerp(new T.Color(0xf4f7fa),0.75);
      const cc=[]; for(let k=0;k<g.attributes.position.count;k++) cc.push(c.r,c.g,c.b); g.setAttribute('color',new T.Float32BufferAttribute(cc,3));
      const m=new T.MeshBasicMaterial({vertexColors:true,fog:false}); mats.push(m); const mesh=new T.Mesh(g,m); mesh.position.set(x+Math.sin(i*2.3)*w*0.04, y0+hh*(i+0.5), z+Math.cos(i*1.9)*w*0.04); mesh.rotation.y=i*0.12; scene.add(mesh); }
  }

  /* sky dome with sun */
  const hex3=h=>new T.Vector3(((h>>16)&255)/255,((h>>8)&255)/255,(h&255)/255);
  const skyMat=new T.ShaderMaterial({ side:T.BackSide, depthWrite:false, fog:false,
    uniforms:{top:{value:hex3(0x4f8fcf)},mid:{value:hex3(0xa9cbe2)},hor:{value:hex3(HAZE)},sunDir:{value:SUNDIR},sunK:{value:new T.Vector3(1,0.93,0.78)}},
    vertexShader:'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz-cameraPosition; gl_Position=projectionMatrix*viewMatrix*w; gl_Position.z=gl_Position.w; }',
    fragmentShader:'uniform vec3 top; uniform vec3 mid; uniform vec3 hor; uniform vec3 sunDir; uniform vec3 sunK; varying vec3 vW; void main(){ vec3 d=normalize(vW); float h=max(d.y,0.0); vec3 c=mix(hor,mid,smoothstep(0.0,0.18,h)); c=mix(c,top,smoothstep(0.12,0.75,h)); float s=max(dot(d,sunDir),0.0); c+=sunK*(pow(s,900.0)*1.6+pow(s,24.0)*0.18+pow(s,4.0)*0.06); gl_FragColor=vec4(pow(c,vec3(2.2)),1.0);\n#include <encodings_fragment>\n}'
  });
  const sky=new T.Mesh(new T.SphereGeometry(11000,32,16),skyMat); sky.renderOrder=-10; scene.add(sky);
  await paint(1,.62);
  const artwork=await buildArt?.({T,scene,M,tex,inst,ribbon,skyMat,ANISO,terrainProgress:n=>paint(1,.62+.34*n)});
  if(!BLOCK)railAtmosphere.skylight(T,skyMat);
  const valleyArt=VALLEY||PINGXI||ROUTE.journey&&!AL?artwork:null, tokyoArt=HANEDA||BULLET||JR_CITY?artwork:null;
  const coastArt=JP||KY||ROUTE.key==='keikyu'?artwork:null;
  R3x.coastArt=coastArt;
  R3x.metroArt=TS||AP||ROUTE.metro?artwork:null;
  R3x.plainsArt=THSR||AL?artwork:null;
  R3x.tokyoArt=tokyoArt;
  R3x.valleyArt=valleyArt;

  /* clouds */
  const clouds=[];
  const cloudMat=()=> BLOCK ? new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.9,fog:false,depthWrite:false}) : new T.SpriteMaterial({map:cloudTex,fog:false,depthWrite:false,transparent:true,opacity:0.85});
  // 方塊雲：幾塊大小不同的方塊疊在一起，比較像蓬鬆的雲
  const cloudGeos=[0,1,2].map(v=>{ const parts=[]; const n=3+v; for(let i=0;i<n;i++){ const w=0.42+((i*37+v*11)%7)/14, d=0.3+((i*23+v*5)%5)/12, h=0.07+((i*13+v)%4)*0.025; const b=new T.BoxGeometry(w,h,d); b.translate((i-(n-1)/2)*0.24+((i*7)%3-1)*0.05, h/2+(i%2)*0.035, ((i*5+v)%3-1)*0.1); parts.push(b); }
    const base=new T.BoxGeometry(1,0.06,0.5); base.translate(0,0.03,0); parts.push(base); return mergeGeos(parts); });
  let cloudN=0;
  const cloudObj=()=> BLOCK ? new T.Mesh(cloudGeos[(cloudN++)%3],cloudMat()) : new T.Sprite(cloudMat());
  if(!artwork)for(let i=0;i<16;i++){ const sp=cloudObj();
    const a=rnd(500+i)*Math.PI*2, d=3500+rnd(510+i)*4500, mid=fr(END/2);
    sp.position.set(mid.x+Math.cos(a)*(BLOCK?d*0.6:d), BLOCK?1700+rnd(520+i)*900:700+rnd(520+i)*1300, mid.z+Math.sin(a)*(BLOCK?d*0.6:d)); const sc=1200+rnd(530+i)*1500; sp.scale.set(sc,BLOCK?sc:sc*0.45,BLOCK?sc:1); scene.add(sp); clouds.push(sp); }

  /* mountains: Central Range to the west (+X, right of the train), Coastal Range to the east (−X) */
  const mountMats=[];
  if(VALLEY){
    // Elevation grid, projected onto the same initial bearing as the railway.
    const grid=corridor.ridge, verts=[], indices=[], tint=[], haze=new T.Color(HAZE);
    const cols=grid[0].length, angle=.422, co=Math.cos(angle), si=Math.sin(angle);
    grid.forEach((row,j)=>row.forEach((sample,i)=>{
      const west=i*200-10000,south=j*200-600,h=sample*5;
      const x=west*co-south*si,z=-west*si-south*co;
      // Sink the valley floor below the higher-resolution embankment.
      const y=h-14-92*(1-smooth(90,300,h));
      verts.push(x,BLOCK?Math.floor(y/32)*32:y,z);
      const slope=(sample-(row[i-1]??sample))*.012;
      const c=new T.Color(0x325e52).lerp(new T.Color(0x46708c),smooth(120,1050,h));
      c.multiplyScalar(clamp(.94+slope,.52,1.42)).lerp(haze,.09+.45*(1-smooth(45,230,h)));
      tint.push(c.r,c.g,c.b);
      if(i&&j){const k=j*cols+i;indices.push(k-cols-1,k-cols,k,k-cols-1,k,k-1)}
    }));
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    g.setAttribute('color',new T.Float32BufferAttribute(tint,3));g.setIndex(indices);
    if(valleyArt)valleyArt.mountains(g,cols);
    else{
      const mat=new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide});
      mountMats.push(mat);scene.add(new T.Mesh(g,mat));
    }
  }
  if(chunked){
    let last=-Infinity;
    R3x.localNearby=s=>{
      if(Math.abs(s-last)<12)return;
      last=s;
      for(const [mesh,a,b] of localChunks)mesh.visible=s>a-1200&&s<b+1200;
    };
  }
  R3x.alpine=AL&&(!ROUTE.journey||ROUTE.mountain)?alishanRidges(T,scene,artwork,BLOCK):null;

  await paint(2);
  /* ground */
  const sceneryStart=scene.children.length;
  const S0=PMIN+30, S1=PMAX-30;
  if(KY||ROUTE.key==='keikyu')M.jpParapet=kanto?.parapet?.(T,tex,BLOCK)||M.concrete;
  const stops=stopArt?.makeStops(T,tex);
  const prints=makePlatformPrints(T,tex,FONT,stops);
  R3x.extraWidth=kanto?.extraWidth;
  const classic=ROUTE.metro?null:classicScenery({T,scene,tex,M,inst,ribbon,prints,stops,BLOCK,valleyArt,tokyoArt,coastArt});
  if(classic) R3x.classic=classic;
  if(ROUTE.journey&&!ROUTE.mountain)islandGround({T,scene,M,ribbon,S0,S1,tex});
  else if(THSR) R3x.highSpeed=buildHighSpeed({T,M,scene,tex,ribbon,inst,nature:artwork});
  else if(ROUTE.metro){ buildMetroScene({T,scene,ribbon,inst,M,tex,prints,S0,S1,BLOCK,FONT}); }
  else if(JP){ buildJapan(); }
  else if(TS){ buildTamsui(); }
  else if(KY){ buildKeiyo(); }
  else if(HANEDA||BULLET||JR_CITY){ classic.tokyo(S0,S1); }
  else if(KK){ buildKeikyu(); }
  else if(AP){ buildAirport(); }
  else if(PINGXI){
    // 場景模組載入失敗時仍有可行駛的草地。
    if(!artwork)ribbon(S0,S1,8,[[-420,-.05],[-40,-.05],[40,-.05],[420,-.05]],M.grass,{u:.2,v:.2});
  }
  else if(VALLEY){
    valleyGround({T,scene,M,ribbon,S0,S1,tex});
  } else {
    // 近景沿軌道法線取樣，遠景沿整條路線的中間朝向延伸。
    // 急彎內側若繼續使用法線，超過曲線半徑後山坡會反摺，從駕駛室看見破洞。
    let lo=Infinity,hi=-Infinity;
    for(let s=S0;s<=S1;s+=4){const a=fr(s).th;lo=Math.min(lo,a);hi=Math.max(hi,a);}
    const rx=Math.cos((hi+lo)/2),rz=Math.sin((hi+lo)/2);
    const forestTex=tex(512,512,(x,w,h)=>{
      x.fillStyle='#4d6b3a';x.fillRect(0,0,w,h);
      if(artwork?.forest){
        x.globalAlpha=.52;x.drawImage(artwork.forest.image,0,0,w,h);x.globalAlpha=1;
      }
      speck(x,w,h,BLOCK?160:15200,['#45563794','#6a743962','#ab854389','#6d523a8e','#9e9e5065'],1,4);
    },true);
    const forestM=new T.MeshLambertMaterial({map:forestTex,vertexColors:true,side:T.DoubleSide});
    R3x.alpine?.ground?.(forestM);
    const terr=(lats)=>{ const step=4, ns=Math.ceil((S1-S0)/step)+1, nl=lats.length, pos=[], uv=[], idx=[], tint=[];
      for(let i=0;i<ns;i++){
        const sv=S0+i*step,f=fr(sv);
        for(const L of lats){
          const near=clamp(L,-75,75),far=L-near,d=Math.abs(L);
          const th=terrainH(sv,L)+smooth(75,330,d)*(Math.sin(.019*sv+.013*L)*18+Math.cos(.037*sv-.022*L)*8);
          const x=f.x+f.rx*near+rx*far,z=f.z+f.rz*near+rz*far;
          const relief=R3x.alpine?.slope?.(th,d)??th;
          pos.push(x, f.y+(BLOCK&&d>6?Math.round(relief/2)*2:relief)-.02,z);
          uv.push(x*.079,z*.079);
          const glade=.5+.22*Math.sin(.144*sv-.23*L)+.12*Math.sin(.043*sv)+.16*rnd(i*17+L);
          const light=.27+.57*glade+.14*smooth(20,145,d),bank=1-smooth(2,7,d);
          tint.push(light+.29*bank,light*.94-.07*bank,light*.82+.14*smooth(15,150,d));
        }
      }
      for(let i=0;i<ns-1;i++) for(let j=0;j<nl-1;j++){ const k=i*nl+j; idx.push(k,k+nl,k+1, k+1,k+nl,k+nl+1); }
      const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals();
      g.setAttribute('color',new T.Float32BufferAttribute(tint,3));
      const m=new T.Mesh(g,forestM); m.receiveShadow=true; scene.add(m); };
    terr([-700,-420,-260,-170,-110,-75,-52,-38,-28,-21,-15,-10,-6,-3.2,-2.0]);
    terr([2.0,3.6,5,7,10,14,20,30,45,70,110,170,260,420,700]);
  }

  await paint(2,.22);
  /* track */
  const roofG=new T.BufferGeometry(); { const v=[-0.5,0,-0.5, 0.5,0,-0.5, 0,1,-0.5, -0.5,0,0.5, 0.5,0,0.5, 0,1,0.5];
    const ix=[0,2,1, 3,4,5, 0,3,5, 0,5,2, 1,2,5, 1,5,4]; roofG.setAttribute('position',new T.Float32BufferAttribute(v,3)); roofG.setIndex(ix); const ng=roofG.toNonIndexed(); ng.computeVertexNormals(); roofG.copy(ng); }
  let nearTrack;
  const enoden=way?.railway({T,M,scene,tex,ribbon,classic,coastArt,localChunks,block:BLOCK});
  const tokyoWay=kanto?.buildWay({T,M,tex,scene,classic,inst,ribbon,localChunks,block:BLOCK,tread:enoden?.tread});
  R3x.tokyoWay=tokyoWay;
  if(enoden)enoden.line(S0,S1);
  else if(tokyoWay)await tokyoWay.line(S0,S1,n=>paint(2,.22+.2*n));
  else if(!THSR&&ROUTE.metro!=='br'&&ROUTE.metro!=='c'){
  const runningEnd=isSuao?13605:S1;
  const BW=AL?.72:1,sleeperWidth=AL?1.45:2;
  if(!BLOCK&&!AL&&!ROUTE.metro)nearTrack=trackHardware(T,scene,ROUTE.gauge,S0,runningEnd);
  // This profile has a sloped shoulder. Convert its unwrapped U back to
  // metres across the line before shading the seat of each sleeper and rail.
  const trackBed=M.ballast.clone();
  trackBed.color=M.ballast.color;
  const centre=Math.hypot(.9*BW,.3)+1.9*BW;
  trackBed.onBeforeCompile=shader=>{
    // Map repeat on the painted valley ballast changes vUv. Anchor contact
    // and oil staining to the original track coordinates in metres instead.
    shader.vertexShader='varying vec2 bedMetres;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n bedMetres=uv/.6;');
    shader.fragmentShader='varying vec2 bedMetres;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float across=abs(bedMetres.x-${centre.toFixed(5)});
      float path=abs(fract(bedMetres.y/.6+.5)-.5)*.6;
      float wear=1.-smoothstep(.03,.29,abs(across-${(ROUTE.gauge/2).toFixed(5)}));
      float bed=1.-smoothstep(-.02,.13,across-${(sleeperWidth/2).toFixed(4)});
      float contact=1.-smoothstep(.11,.229,path);
      contact*=1.-smoothstep(13.,38.,vViewPosition.z);
      float nearby=1.-smoothstep(12.,38.,vViewPosition.z);
      float oil=1.-smoothstep(.018,.32,across);
      float bedPatch=.5+.22*sin(bedMetres.y*.7)+.28*sin(bedMetres.y*.261+bedMetres.x*3.);
      diffuseColor.rgb*=1.-wear*.23-bed*(.067+.38*contact)-oil*bedPatch*.32;
      // Cross-sample a narrow strip of loose aggregate. Avoid repeating
      // the two painted track lines in this much smaller detail layer.
      vec3 grit=texture2D(map,vec2(.765+.054*sin(bedMetres.x*33.),bedMetres.y*.89)).rgb;
      diffuseColor.rgb*=1.+nearby*clamp((grit-vec3(.19))*.94,vec3(-.17),vec3(.34));
    `);
  };
  ribbon(S0,runningEnd,1,[[-2.8*BW,0],[-1.9*BW,.3],[1.9*BW,.3],[2.8*BW,0]],trackBed,{u:.6,v:.6});
  const sl=[]; for(let k=Math.ceil(S0/0.6); k*0.6<runningEnd; k++){ const s=k*0.6; if(CROSSINGS.some(c=>Math.abs(c-s)<4.3)) continue; sl.push({s,lat:0,h:0.34,c:(rnd(k)>0.5?0xb8b6af:0xaba9a2)}); }
  if(AL) sl.forEach((it,k)=>it.c=[0x5a4636,0x4e3d2f,0x63503d][k%3]);
  const sleeperTex=tex(512,64,(x,w,h)=>{
    x.fillStyle='#deddd8';x.fillRect(0,0,w,h);
    speck(x,w,h,1200,['#7b756b52','#bcb8aa','#f2efe4'],1,2);
    if(AL){
      for(let i=0;i<42;i++){
        const y=rnd(i+7)*h;
        x.strokeStyle=i%2?'#fff3d739':'#36292244';
        x.beginPath();x.moveTo(0,y);x.quadraticCurveTo(rnd(i)*w,y+6*rnd(i+48),w,y-2);x.stroke();
      }
    }
    const rim=x.createLinearGradient(0,0,0,h);
    for(const [v,c] of [[0,'#473e36bc'],[.06,'#fff7da9b'],[.17,'#fff0'],[.82,'#fff0'],[1,'#3027209b']])rim.addColorStop(v,c);
    x.fillStyle=rim;x.fillRect(0,0,w,h);
    for(const side of [-1,1]){
      const at=w*(.5+side*ROUTE.gauge/(sleeperWidth*2));
      const stain=x.createLinearGradient(at-82,0,at+82,0);
      stain.addColorStop(0,'#62361a00');stain.addColorStop(.5,'#361e0eee');stain.addColorStop(1,'#62361a00');
      x.fillStyle=stain;x.fillRect(at-82,0,164,h);
      for(const [offset,c] of [[0,'#352c27'],[2,'#8d7961'],[5,'#544841']]){
        x.fillStyle=c;x.fillRect(at-44+offset,4+offset,88-offset*2,h-8-offset*2);
      }
      for(const d of [-1,1]){
        x.save();x.translate(at+29*d,32);x.scale(d,1);
        for(const [dy,c] of [[3,'#211c1a'],[0,'#bb8b57'],[-2,'#e5b983']]){
          x.strokeStyle=c;x.lineWidth=dy<0?1.4:5;x.beginPath();
          x.moveTo(-15,dy-10);x.bezierCurveTo(15,dy-26,15,dy+26,-15,dy+10);x.stroke();
        }
        x.fillStyle='#312922';x.fillRect(-6,-6,11,13);
        x.fillStyle='#ada397';x.fillRect(-5,-6,9,9);
        x.fillStyle='#745741';x.fillRect(-4,-4,8,8);x.restore();
      }
    }
  });
  const sleeperGeo=new T.BoxGeometry(sleeperWidth,.13,.24),sleeperMat=std({map:sleeperTex});
  if(isNorth||VALLEY)Object.assign(M,{trackBed,sleeperMat});
  // Cast concrete sleepers taper above the ballast. Widen only the buried
  // base, keeping the pad anchors and running gauge fixed on the upper face.
  if(!AL&&!BLOCK){
    const corners=sleeperGeo.attributes.position;
    for(let i=0;i<corners.count;i++)if(corners.getY(i)>0){
      corners.setZ(i,corners.getZ(i)*.88);
      corners.setX(i,corners.getX(i)*.983);
    }
    sleeperGeo.computeVertexNormals();
  }
  const tieUV=sleeperGeo.attributes.uv;
  // BoxGeometry orders +Y third. Do not wrap the tie plates over the sides.
  for(let i=0;i<tieUV.count;i++)if(i<8||i>=12)tieUV.setY(i,.96+tieUV.getY(i)*.04);
  function rolledMetal(stops){
    return tex(128,128,(x,w,h)=>{
      const tone=x.createLinearGradient(0,0,w,0);
      for(const [k,c] of stops)tone.addColorStop(k,c);
      x.fillStyle=tone;x.fillRect(0,0,w,h);
      for(let i=0;i<44;i++){
        x.fillStyle=i%2?'#271b1017':'#fff7e820';x.fillRect(w*rnd(i+344),0,1,h);
      }
    },2);
  }
  M.steel.map=rolledMetal([[0,'#777671'],[.083,'#ded8d1'],[.27,'#fcfdff'],[.72,'#dce3e7'],[.92,'#b9ada1'],[1,'#625955']]);
  const web=std({map:rolledMetal([[0,'#624632'],[.19,'#90644a'],[.2,'#7a5642'],[.24,'#4a342c'],
    [.441,'#9d7051'],[.49,'#563e30'],[.69,'#563e30'],[.75,'#a17756'],[.95,'#453027'],[1,'#74503b']])});
  await paint(2,.42);
  inst(sleeperGeo,sleeperMat,sl,{receive:true});
  for(const g of [-ROUTE.gauge/2,ROUTE.gauge/2]){
    ribbon(S0,runningEnd,1,[[g-0.04,RT-0.012],[g+0.04,RT-0.012],[g+0.04,0.38],[g-0.04,0.38]],web,{closed:true,u:1/.416});
    ribbon(S0,runningEnd,1,[[g-.034,RT],[g+.034,RT]],M.steel,{u:1/.068});
  }
  await paint(2,.55);
  /* 會車側線（或雙線）的軌道 */
  if(!VALLEY&&(ROUTE.loops || ROUTE.double)){
    // An airport passing track or the fourth road at Beitou has its own
    // easing curve. Cut the same short visibility tiles as the running line.
    const segs = ROUTE.metro?R3x.metroWay.lines.flatMap(line=>
      Array.from({length:Math.ceil((line.e-line.s)/450)},(_,i)=>({
        ...line,s:line.s+i*450,e:Math.min(line.e,line.s+(i+1)*450)
      })))
      : tokyoArt||(coastArt||ROUTE.journey)&&ROUTE.double
      ? Array.from({length:Math.ceil((runningEnd-S0)/450)},(_,i)=>({s:S0+i*450,e:Math.min(runningEnd,S0+(i+1)*450)}))
      : ROUTE.double ? [{s:S0,e:S1}] : traNetwork?ROUTE.loops.flatMap(l=>
          Array.from({length:Math.ceil((l.e-l.s)/450)},(_,i)=>({s:l.s+i*450,e:Math.min(l.e,l.s+(i+1)*450)}))
        ):ROUTE.loops;
    const ribbonL=(section,prof,mat,o)=>{ o=o||{};
      const {s:s0,e:s1}=section,lat=ROUTE.metro?section.lat:loopLat;
      const step=1, ns=Math.max(2,Math.ceil((s1-s0)/step)+1), pos=[], uv=[], idx=[]; let vi=0;
      // Recess turnout ballast below the parent track. Coincident rail
      // heads at the switch toes must not fight for the same depth.
      if(ROUTE.metro&&section.reserved)prof=prof.map(([x,h])=>[x,h-(mat===trackBed?.007:.002)]);
      let u=0;
      for(let j=0;j<prof.length-1;j++){ const a=prof[j], b=prof[j+1], base=vi;
        const end=u+(o.u?o.u*Math.hypot(b[0]-a[0],b[1]-a[1]):1);
        for(let i=0;i<ns;i++){ const sv=s0+(s1-s0)*i/(ns-1), f=fr(sv), L=lat(sv); pos.push(f.x+f.rx*(a[0]+L),a[1]+f.y,f.z+f.rz*(a[0]+L), f.x+f.rx*(b[0]+L),b[1]+f.y,f.z+f.rz*(b[0]+L)); uv.push(u,sv*(o.v||0.6),end,sv*(o.v||0.6)); vi+=2; }
        u=end;
        for(let i=0;i<ns-1;i++){ const k=base+i*2; idx.push(k,k+2,k+1,k+1,k+2,k+3); } }
      const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals();
      const m=new T.Mesh(g,mat); m.receiveShadow=true; scene.add(m); if(tokyoArt||coastArt||ROUTE.journey)localChunks.push([m,s0,s1]); };
    const sl2=[],followReturn=isLuodong||isSuao||isNorth||traNetwork||ROUTE.metro;
    for(const [i,L] of segs.entries()){
      await paint(2,.55+.26*i/segs.length);
      if(followReturn){
        ribbonL(L,[[-2.8,0],[-1.9,.3],[1.9,.3],[2.8,0]],trackBed,{u:.6});
      }else if(ROUTE.journey&&ROUTE.double){
        // Both directions use the same ballast UVs and sleeper-contact shading.
        const x=LOOP_LAT;
        ribbon(L.s,L.e,1,[[x-2.8*BW,0],[x-1.9*BW,.3],[x+1.9*BW,.3],[x+2.8*BW,0]],trackBed,{u:.6,v:.6});
      }else ribbonL(L,[[-1.9*BW,0.0],[-1.6*BW,0.29],[1.6*BW,0.29],[2.4*BW,0.0]],M.ballast);
      for(const g of [-ROUTE.gauge/2,ROUTE.gauge/2]){
        ribbonL(L,[[g-0.04,RT-.012],[g+0.04,RT-.012],[g+0.04,.38],[g-0.04,.38],[g-0.04,RT-.012]],web,{u:1/.416});
        ribbonL(L,[[g-0.034,RT],[g+0.034,RT]],M.steel,{u:1/.068});
      }
      const lat=ROUTE.metro?L.lat:loopLat;
      for(let sv=Math.ceil(L.s/0.6)*0.6;sv<L.e;sv+=.6){
        if(CROSSINGS.some(c=>Math.abs(c-sv)<4.3))continue;
        const lt=lat(sv);
        if(ROUTE.metro?L.reserved&&L.reserved(sv)<1.95:lt<2.2)continue;
        const ry=followReturn?-Math.atan2(lat(sv+1)-lat(sv-1),2):0;
        sl2.push({s:sv,lat:lt,h:.34,ry,c:AL?0x55432f:rnd(Math.round(sv/.6))>.5?0xb8b6af:0xaba9a2});
      }
    }
    inst(sleeperGeo,sleeperMat,sl2,{receive:true});
    // 通過線（京急鮫洲）：從我們這條軌道分岔到左邊外側
    if(PASS_ST){ const p0=PASS_ST.pos-(PL-25)-175, p1=PASS_ST.pos+25+175;
      const ribbonP=(s0,s1,prof,mat)=>{ const ns=Math.max(2,Math.ceil(s1-s0)+1), pos=[], uv=[], idx=[]; let vi=0;
        for(let j=0;j<prof.length-1;j++){ const a=prof[j], b=prof[j+1], base=vi;
          for(let i=0;i<ns;i++){ const sv=s0+(s1-s0)*i/(ns-1), f=fr(sv), Lp=passLat(sv); pos.push(f.x+f.rx*(a[0]+Lp),a[1]+f.y,f.z+f.rz*(a[0]+Lp), f.x+f.rx*(b[0]+Lp),b[1]+f.y,f.z+f.rz*(b[0]+Lp)); uv.push(j,sv*0.6,j+1,sv*0.6); vi+=2; }
          for(let i=0;i<ns-1;i++){ const k=base+i*2; idx.push(k,k+2,k+1,k+1,k+2,k+3); } }
        const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals();
        const m=new T.Mesh(g,mat); m.receiveShadow=true; scene.add(m); };
      ribbonP(p0,p1,[[-1.9,0.0],[-1.6,0.29],[1.6,0.29],[1.9,0.0]],M.ballast);
      for(const g of [-ROUTE.gauge/2,ROUTE.gauge/2]){ ribbonP(p0,p1,[[g-0.04,0.38],[g-0.04,RT-0.012],[g+0.04,RT-0.012],[g+0.04,0.38]],M.rust); ribbonP(p0,p1,[[g-0.034,RT],[g+0.034,RT]],M.steel); }
      const sl3=[]; for(let sv=Math.ceil(p0/0.6)*0.6; sv<p1; sv+=0.6){ const lt=passLat(sv); if(lt>-2.2) continue; sl3.push({s:sv,lat:lt,h:0.34,c:0xb0aea7}); }
      inst(sleeperGeo,sleeperMat,sl3,{receive:true});
      ribbon(p0,p1,4,[[PASS_LAT-3.65,-0.25],[-3.0,-0.25]],M.concrete,{}); ribbon(p0+60,p1-60,2,[[PASS_LAT-3.4,-0.2],[PASS_LAT-3.4,1.05],[PASS_LAT-3.65,1.05],[PASS_LAT-3.65,-0.2]],M.concrete,{closed:true}); }
    // 島式月台站：對向軌道拉開的地方把橋面加寬、外側補護牆
    if(KY||KK) ISLANDS.forEach(st=>{ const a=st.pos-(PL-25)-130, b=st.pos+25+130;
      ribbon(a,b,4,[[LOOP_LAT+2,-0.25],[LOOP_LAT+ISL_W+3.65,-0.25]],M.concrete,{});
      ribbon(a+70,b-70,2,[[LOOP_LAT+ISL_W+3.4,-0.2],[LOOP_LAT+ISL_W+3.4,1.05],[LOOP_LAT+ISL_W+3.65,1.05],[LOOP_LAT+ISL_W+3.65,-0.2]],M.concrete,{closed:true}); });
  }

  } // end of the shared track mesh

  if(!THSR){
  await paint(2,.82);
  /* catenary */
  if(ROUTE.metro && ROUTE.electric && !ROUTE.thirdRail){
    buildLightRailWires({T,M,fr,line,inst,S0,S1,RT,LOOP_LAT},ROUTE.wireGaps,ROUTE,R3x.metroWay.lines.filter(b=>b.reserved));
  }else if(ROUTE.electric && !ROUTE.thirdRail){
  const masts=[], arms=[], feet=[];
  for(let s=Math.ceil(S0/50)*50; s<S1; s+=50){ if(VALLEY||isNorth||isLuodong||isSuao||((isYilan||traNetwork)&&railTunnel(s))||tokyoArt||coastArt||CROSSINGS.some(c=>Math.abs(c-s)<8)||
    (SOUTH_LINK&&STATIONS.some(st=>s>=st.pos-249&&s<=st.pos+59))) continue;
    const ml=traNetwork&&STATIONS.some(st=>s>=platformEntry(st)&&s<=platformEnd(st))?loopLat(s)+5.6:JP&&inLoop(s,10)?loopLat(s)+3.2:inLoop(s,10)?7.4:VALLEY&&classic.river(s)?2.56:3.05, aw=ml/3.05;
    masts.push({s,lat:ml,h:3.9}); arms.push({s,lat:ml/2-0.1,h:RT+6.25,sx:aw}); arms.push({s,lat:ml/2,h:RT+6.95,az:0.18/aw,sx:0.95*aw}); feet.push({s,lat:ml,h:0.2}); }
  inst(new T.BoxGeometry(0.3,7.8,0.3),M.mast,masts,{cast:true});
  inst(new T.BoxGeometry(3.4,0.08,0.08),M.mast,arms,{cast:true});
  inst(new T.BoxGeometry(0.8,0.4,0.8),M.concrete,feet,{receive:true});
  valleyArt?.overhead(masts);
  const wl=(lat,h,step)=>{ const pts=[]; for(let s=S0;s<=(isSuao?13494:S1);s+=step){ const f=fr(s),x=typeof lat==='function'?lat(s):lat; pts.push(new T.Vector3(f.x+f.rx*x,h+f.y,f.z+f.rz*x)); } line(pts); };
  if(enoden)enoden.catenary();
  else if(tokyoWay)tokyoWay.catenary();
  else{
    wl(0,RT+5.45,4); wl(0,RT+6.3,4);
    if(tokyoArt||traNetwork||(coastArt||isYilan)&&ROUTE.double){wl(loopLat,RT+5.45,4);wl(loopLat,RT+6.3,4);}
    else if(!VALLEY)wl(3.3,RT+7.7,4);
  }
  }

  await paint(2,.91);
  /* scenery */
  const nearStn=p=>STATIONS.some(st=>p>st.pos-230 && p<st.pos+60);
  const palms=[], palmTops=[], trunks=[], crowns=[], houses=[], roofs=[];
  const conifers=[], ctrunks=[];
  if(AL&&(!ROUTE.journey||ROUTE.mountain)){
    const nearSt=(p,w)=>STATIONS.some(st=>p>st.pos-260-w && p<st.pos+90+w);
    const stride=BLOCK?7:4.6;
    for(let c=Math.floor(S0/stride); c*stride<S1; c++) for(const sd of [-1,1]) for(const layer of [0,1,2]){
      const key=c*8+(sd>0?1:0)+layer*2+7; if(rnd(key)<(layer===0?0.25:0.15)) continue;
      const s=(c+rnd(key*7+3))*stride, r1=rnd(key*31+7);
      const lat=sd*(layer===0? 5.5+rnd(key*13+5)*14 : layer===1? 20+rnd(key*13+5)*25 : 45+rnd(key*13+5)*28);
      if(CROSSINGS.some(x=>Math.abs(x-s)<10) && Math.abs(lat)<30) continue;
      if(inLoop(s,40) && lat>0 && lat<11) continue;
      if(ROUTE.journey?.kind==='tea'&&lat<0&&lat>-21&&s%200<134)continue;
      if(ZHAOPING_PASS!==null&&Math.abs(s-ZHAOPING_PASS)<101&&lat<0&&lat>-23)continue;
      // Leave a sightline between the coach and the valley. Outside the
      // clearings, stagger stands of cedars rather than lining up a wall.
      const view=alishanView(s);
      if(lat>0 && (lat<11 || rnd(key+583)<view*(layer===0?.87:layer===1?.76:.38)))continue;
      if(nearSt(s,0) && lat>-26 && lat<9){
        // 車站旁種櫻花
        if(lat<-22 || lat>5&&!['阿里山','沼平','祝山','對高岳'].includes(STATIONS.find(st=>s>st.pos-260&&s<st.pos+90)?.name)){ const sc=1.6+r1*1.2; trunks.push({s,lat,h:0,sy:1.8+r1,terr:true}); crowns.push({s,lat,h:1.8+r1+sc*0.7,ry:r1*9,sx:sc*1.2,sy:sc*0.85,sz:sc*1.15,c:[0xf4b6c8,0xf7c6d3,0xec9db5,0xfad4de][(r1*4)|0],terr:true}); }
        continue;
      }
      const H=(11+r1*17+(layer?6:0))*(lat<0?1:1-.39*view);
      const R=H*(0.105+rnd(key+9)*0.056);
      const bark=H*(.24+rnd(key+16)*.2);
      const colors=BLOCK?[0x2f4a2c,0x35532f,0x2a4228,0x3d5a34]:[0xacc3bb,0xeedba4,0xa0afa0,0xc2ccab];
      conifers.push({s,lat,h:bark,sx:R,sy:H-bark,sz:R,ry:r1*6,c:colors[Math.floor(rnd(key+21)*4)],terr:true});
      ctrunks.push({s,lat,h:-.48,sx:R*.065,sy:bark+H*.24+.48,sz:R*.065,terr:true});
    }
  }
  const trunkG=GEO.trunk(0.13,0.2,7);
  inst(trunkG,M.trunk,palms,{cast:true});
  const fronds=[]; for(let k=0;k<10;k++){ const g=new T.PlaneGeometry(1.0,3.8,2,7); const p=g.attributes.position; const droop=0.13+rnd(k+40)*0.06;
    for(let i=0;i<p.count;i++){ let x=p.getX(i); const t=p.getY(i)+1.9; x*=1-t/3.8*0.85; p.setXYZ(i,x,0.6*t-droop*t*t+Math.abs(x)*0.45,t); }
    g.rotateY(k/10*Math.PI*2+rnd(k+60)*0.3); fronds.push(g); }
  if(BLOCK){ const pt=new T.BoxGeometry(2.6,0.55,2.6); const pt2=new T.BoxGeometry(1.4,0.5,1.4); pt2.translate(0,0.5,0); inst(mergeGeos([pt,pt2]),M.leaf,palmTops,{cast:true}); } else inst(mergeGeos(fronds),M.leaf,palmTops,{cast:true});
  const tTrunk=GEO.trunk(0.16,0.24,6);
  inst(tTrunk,M.trunk,trunks,{cast:true});
  inst(M.canopy||GEO.crown(),M.leaves||M.crown,crowns,{cast:true});
  const houseG=new T.BoxGeometry(1,1,1); houseG.translate(0,0.5,0);
  if(houses.length) classic.homes(houses);
  inst(houseG,M.wall,houses,{cast:true,receive:true});
  const roofMat=M.metalRoof.clone(); roofMat.side=T.DoubleSide;
  if(valleyArt)valleyArt.roof(roofG,roofMat);
  inst(roofG,roofMat,roofs,{cast:true});
  if(AL&&(!ROUTE.journey||ROUTE.mountain)){
    const cone=(r,y0,y1)=>{ const g= BLOCK ? new T.BoxGeometry(r*1.5,(y1-y0)*0.55,r*1.5) : new T.ConeGeometry(r,y1-y0,8); g.translate(0,BLOCK?y0+(y1-y0)*0.3:(y0+y1)/2,0); return g; };
    if(BLOCK){
      inst(mergeGeos([cone(1,0,0.55),cone(0.78,0.28,0.8),cone(0.52,0.55,1.0)]),M.crown,conifers,{cast:true});
      inst(GEO.trunk(1,1.3,6),M.trunk,ctrunks,{});
    }else classic.cedars(conifers,ctrunks);
  }

  /* 軌道旁的花草：江之電是紫陽花，花東線是野花，阿里山是蕨類 */
  if(!valleyArt&&!VALLEY){
    const nearStnX=p=>STATIONS.some(st=>p>st.pos-PL-5 && p<st.pos+35);
    const loopAt=p=>(ROUTE.loops||[]).some(L=>p>L.s-20 && p<L.e+20) || !!ROUTE.double;
    const bush=[], bloom=[];
    const FLW = JP ? [0x6f7fd6,0x8a6fd0,0x5f9fe0,0xc58ad8,0xe7a1c4] : AL ? null : [0xf3d34a,0xffffff,0xf29bb8,0xe8664f,0xb59be6];
    for(let s=Math.ceil(S0/3.2)*3.2; s<S1; s+=3.2){ const k=Math.round(s*7);
      for(const sd of [-1,1]){ const key=k*2+(sd>0?1:0); if(rnd(key)<0.45) continue;
        if(coastArt||KY||KK||AP||ROUTE.metro||classic.river(s)||ZHAOPING_PASS!==null&&Math.abs(s-ZHAOPING_PASS)<96) continue;
        if(nearStnX(s) && sd<0) continue; if(CROSSINGS.some(c=>Math.abs(c-s)<9)) continue; if(ROUTE.street && s>ROUTE.street.s-10 && s<ROUTE.street.e+10) continue;
        if(sd>0 && loopAt(s)) continue;
        const lat=sd*(3.3+rnd(key+3)*2.6), sc=0.35+rnd(key+5)*0.45;
        bush.push({s,lat,h:0.15,sx:sc*1.3,sy:sc*(AL?1.3:0.9),sz:sc*1.2,ry:rnd(key+7)*6,c:AL?[0x3f6b34,0x4c7a3a,0x58873f][key%3]:[0x4f7f3a,0x5c8a44,0x6a9548][key%3],terr:true});
        if(FLW && rnd(key+9)<(JP?0.8:0.55)) for(let q=0;q<(JP?3:2);q++) bloom.push({s:s+(rnd(key+11+q)-0.5)*0.9,lat:lat+(rnd(key+13+q)-0.5)*0.9,h:0.15+sc*(JP?0.75:0.6),sx:JP?0.32:0.12,sy:JP?0.28:0.12,sz:JP?0.32:0.12,c:FLW[(rnd(key+17+q)*FLW.length)|0],terr:true});
      } }
    inst(M.canopy||GEO.blob(),M.leaves||M.crown,bush,{cast:false,receive:true});
    if(bloom.length) inst(M.canopy||new T.BoxGeometry(1.2,1.2,1.2),M.leaves||M.crown,bloom,{});
  }

  } // THSR builds track with its streamed scenery
  await paint(3);
  /* signs */
  const numTex=(txt,bg,fg,border)=>signTex(256,200,(x,w,h)=>{ x.fillStyle=border||bg; x.fillRect(0,0,w,h); x.fillStyle=bg; x.fillRect(14,14,w-28,h-28); x.fillStyle=fg; x.font='700 128px '+FONT; x.textAlign='center'; x.textBaseline='middle'; x.fillText(txt,w/2,h/2+8); });
  function signAt(s,lat,hBoard,w,h,map,reflective=false,pole){
    const g=new T.Group();
    g.add(postMesh(hBoard,0.045,pole));
    const b=board(w,h,0.05,map);
    // Hold contrast when the board leaves the narrow headlight beam at close range.
    if(reflective){
      const face=b.material[4];
      face.emissiveMap=map;
      face.emissive.setScalar(.16);
    }
    b.position.y=hBoard+h/2;b.castShadow=true;g.add(b);
    place(g,s,lat,0);scene.add(g);
    if(chunked)localChunks.push([g,s,s]);
    return g;
  }
  const speedSigns=TRA_LINE?traSpeedSigns():null;
  if(speedSigns){
    scene.add(speedSigns);
    for(const post of speedSigns.children){
      const at=post.userData.boundary;
      localChunks.push([post,at,at]);
    }
  }else if(JP_WAYSIDE){
    const endTexture=signTex(240,200,(x,w,h)=>{
      x.fillStyle='#f8f7ee';x.fillRect(0,0,w,h);
      // Opposing black triangles above/below, white wedges left/right.
      x.fillStyle='#1d2023';x.beginPath();
      x.moveTo(0,0);x.lineTo(w,0);x.lineTo(w/2,h/2);x.closePath();
      x.moveTo(0,h);x.lineTo(w,h);x.lineTo(w/2,h/2);x.closePath();x.fill();
      for(const y of [12,h-12]){
        x.fillStyle='#777d7a';x.beginPath();x.arc(w/2,y,3,0,Math.PI*2);x.fill();
      }
    });
    const jr=KY||ROUTE.key==='chuo';
    const changes=jpSpeedChanges();
    const lengths=new Map(TRAINS.keikyu.map(t=>[t.cars,t.length]));
    const markers=new Map();
    for(const [i,{s,speed,end}] of changes.entries()){
      if(s<=0||s>=END)continue;
      if(speed<ROUTE.lineMax){
        const distance=end-s;
        const map=jr?signTex(256,288,(x,w,h)=>{
          x.fillStyle='#fffef5';x.fillRect(0,0,w,h);
          x.fillStyle='#171d20';x.textAlign='center';x.textBaseline='middle';
          x.font='bold 166px Arial, sans-serif';x.fillText(speed,w/2,101,w-22);
          x.fillRect(12,190,w-24,5);
          x.font='bold 76px Arial, sans-serif';x.fillText(distance,w/2,243,w-26);
        }):numTex(String(speed),'#fbfbf6','#151515','#151515');
        const post=signAt(s,-2.5,jr?2.12:2.4,.8,jr?.9:.62,map,true);
        post.name='jp-limit-'+s;
        Object.assign(post.userData,{boundary:s,speed,distance});
        continue;
      }
      const onCurve=ROUTE.key==='keikyu' && ROUTE.curves.some(c=>c.s<s && c.e>changes[i-1].s);
      if(!onCurve){
        const post=signAt(s,-2.19,1.45,.78,.65,endTexture,true,M.white);
        post.name='jp-release-'+s;
        post.userData.boundary=s;
        continue;
      }
      for(const [cars,length] of lengths){
        const at=s+length;
        if(at>=END)continue;
        if(!markers.has(cars))markers.set(cars,numTex(String(cars),'#111619','#fffef5'));
        // At 564 m the 8-car marker lies just beyond the 560 m speed
        // board. Keep the small marker lower and nearer the track.
        const post=signAt(at,-1.98,1.48,.48,.42,markers.get(cars),true,M.white);
        post.name='jp-clear-'+s+'-'+cars;
        Object.assign(post.userData,{boundary:at,cars});
      }
    }
  }else if(!CAB_SIGNAL){
    const endTexture=signTex(240,200,(x,w,h)=>{
      x.fillStyle='#f8f7ee';x.fillRect(0,0,w,h);
      x.strokeStyle='#151515';x.lineWidth=30;x.beginPath();x.moveTo(0,h);x.lineTo(w,0);x.stroke();
      x.lineWidth=12;x.strokeRect(6,6,w-12,h-12);
    });
    for(const z of LIMITS){
      if(z.s>0)signAt(z.s,-2.5,2.4,.8,.62,numTex(String(z.v),'#fbfbf6','#151515','#151515'));
      signAt(z.e,-2.5,2.4,.62,.62,endTexture);
    }
  }
  const whistle=signTex(128,128,(x,w,h)=>{ x.fillStyle='#fbfbf6'; x.fillRect(0,0,w,h); x.strokeStyle='#151515'; x.lineWidth=8; x.strokeRect(4,4,w-8,h-8); x.fillStyle='#151515'; x.font='700 88px '+FONT; x.textAlign='center'; x.textBaseline='middle'; x.fillText((JP||ROUTE.jpSign)?'笛':'鳴',w/2,h/2+6); });
  // 鳴笛標放在平交道前 300 m；如果剛好落在月台上，就往前移到月台開始之前
  WHISTLES.forEach(ws=>signAt(ws,-2.5,2.1,0.6,0.6,whistle));
  if(!THSR)for(let s=100; s<END+700; s+=100){ const t=signTex(128,88,(x,w,h)=>{ x.fillStyle='#f6f6f0'; x.fillRect(0,0,w,h); x.fillStyle='#151515'; x.font='700 60px '+FONT; x.textAlign='center'; x.textBaseline='middle'; x.fillText((s/1000).toFixed(1),w/2,h/2+4); });
    signAt(s,2.3,0.55,0.42,0.29,t); }
  /* 坡度標：坡度改變處，右側，寫千分比與坡向 */
  GRADES.forEach((G,k)=>{ if(k===0 || G.s<0 || G.s>END+300 || GRADES[k-1].g===G.g) return;
    const t=signTex(160,120,(x,w,h)=>{ x.fillStyle='#f6f6f0'; x.fillRect(0,0,w,h); x.strokeStyle='#151515'; x.lineWidth=6; x.strokeRect(3,3,w-6,h-6);
      x.lineWidth=7; x.beginPath(); const y0=G.g>0?h*0.62:G.g<0?h*0.32:h*0.47, y1=G.g>0?h*0.32:G.g<0?h*0.62:h*0.47; x.moveTo(14,y0); x.lineTo(w-14,y1); x.stroke();
      x.fillStyle='#151515'; x.font='700 38px '+FONT; x.textAlign='center'; x.textBaseline='middle'; x.fillText(G.g===0?'L':Math.abs(G.g)+'‰',w/2,G.g>0?h*0.8:h*0.18+4); });
    signAt(G.s,2.6,1.2,0.6,0.45,t); });

  // 台鐵月台尾預告牌。各語言皆保留現地繁體字，數字以百公尺為單位。
  if(TRA_LINE) for(const st of STATIONS.slice(1)){
    const letters=[...signName(st)];
    for(let n=5;n>=1;n--){
      const h=176+128*letters.length;
      const marker=signTex(128,h,(x,w,h)=>{
        x.fillStyle='#a5adb0';x.fillRect(0,0,w,h);
        x.fillStyle='#fffef8';x.fillRect(2,2,w-4,h-4);
        for(const y of [10,h-10]){
          x.fillStyle='#869097';x.beginPath();x.arc(w/2,y,3,0,2*Math.PI);x.fill();
          x.fillStyle='#dce0dd';x.fillRect(w/2-2,y-2,4,2);
        }
        x.fillStyle='#203c92';x.textAlign='center';x.textBaseline='middle';
        x.font='bold 176px Arial, sans-serif';
        x.fillText(String(n),w/2,94,w-14);
        x.font='900 112px '+FONT;
        letters.forEach((ch,i)=>x.fillText(ch,w/2,218+i*128,w-12));
      });
      // Inboard of the signal at Ji'an and the viaduct parapet at Shoufeng.
      const sign=signAt(traBoardPosition(st,n),-2.22,2.36,.5,h/256,marker,true);
      sign.name='tra-approach-'+st.name+'-'+n;
    }
  }

  // Each head protects one block. Culling matches the other trackside furniture.
  const wayside=tra?.traWayside({T,scene,tex,ribbon,place,glowTex,gauge:ROUTE.gauge,railTop:RT});
  const signals=BLOCKS.map(({pos,number})=>{
    const sig={lamps:{},glows:{}};
    const g=new T.Group();
    const plateMap=numTex(String(number),'#f4f4ee','#151515','#151515');
    if(wayside)wayside.signal(g,sig,plateMap);
    else{
      g.add(postMesh(4.3,0.09,M.mast));
      const head=new T.Mesh(new T.BoxGeometry(0.52,1.45,0.34),M.dark); head.position.y=4.45; head.castShadow=true; g.add(head);
      const plate=board(0.38,0.38,0.04,plateMap); plate.position.set(0,3.45,.105); g.add(plate);
      [['G',4.9,0x4dff9a],['Y',4.45,0xffd23a],['R',4.0,0xff3b2f]].forEach(([k,y,col])=>{
        const l=new T.Mesh(new T.SphereGeometry(0.13,16,10),new T.MeshBasicMaterial({color:0x2b2f30})); l.position.set(0,y,0.15); g.add(l);
        const hood=new T.Mesh(new T.CylinderGeometry(0.17,0.17,0.22,16,1,true,0,Math.PI),M.dark); hood.rotation.x=Math.PI/2; hood.rotation.y=Math.PI; hood.position.set(0,y+0.02,0.25); g.add(hood);
        const gl=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:col,blending:T.AdditiveBlending,depthWrite:false,transparent:true,fog:false})); gl.position.set(0,y,0.3); gl.scale.set(2.4,2.4,1); g.add(gl);
        sig.lamps[k]={m:l,col}; sig.glows[k]=gl; });
    }
    const left=ROUTE.journey?.id==='northHualien'?huabeiLeftRail(pos):0;
    place(g,pos,left<0?-2.24:-2.6,0);
    scene.add(g);
    localChunks.push([g,pos,pos]);
    return sig;
  });

  /* level crossings */
  const xings=[];
  const waitingCar=CROSSINGS.length&&!coastArt?makeCrossingCars(T):null;
  const buckTex=tex(256,256,(x,w,h)=>{ x.translate(w/2,h/2); for(const a of [0.62,-0.62]){ x.save(); x.rotate(a); x.fillStyle='#151515'; x.fillRect(-120,-20,240,40); x.fillStyle='#f2c418'; x.fillRect(-114,-14,228,28); x.restore(); } });
  const armTex=tex(256,16,(x,w,h)=>{ for(let i=0;i<8;i++){ x.fillStyle=i%2?'#151515':'#f2c418'; x.fillRect(i*32,0,32,h); } });
  const armMat=new T.MeshStandardMaterial({map:armTex,roughness:0.6});
  CROSSINGS.forEach(c=>{
    const crossStart=scene.children.length;
    // The seaside crossing meets Route 134. On the Keikyu Main Line the
    // right-hand barrier and pavement must clear both tracks.
    const XW=AL||PINGXI||SHENAO||isYilan||traNetwork||VALLEY?22:KK||JP?40:160;
    const scenicCrossing=JP&&c===ROUTE.seasideCrossing;
    const nuannuan=ROUTE.journey?.id==='yilanWest'&&c===1396;
    const leftRoad=nuannuan?-10:scenicCrossing?-6.2:-XW;
    // The port line also crosses Jialin Village road. Its road stop line,
    // approach ramp, waiting car and gate must all clear the outer rail.
    const first=VALLEY?valleyLeftRail(c):ROUTE.journey?.id==='northHualien'?huabeiLeftRail(c):0;
    const second=TRA_LINE||ROUTE.key==='keikyu'||isYilan||traNetwork?loopLat(c):0;
    // Meet the deck flush. Ramps finish before the painted stop lines.
    const deck=RT-.015;
    if(!scenicCrossing)ribbon(c-4,c+4,.5,[[leftRoad,.06],[first-7,.06]],M.asphalt);
    const edge=scenicCrossing?leftRoad:first-7;
    if(!wayside)ribbon(c-4,c+4,.5,[[edge,.06],[first-2.8,deck],[first-2.8,.02],[edge,.02]],M.asphalt,{caps:true,closed:true});
    if(scenicCrossing)enoden.slope(c);
    else {
      if(!wayside)ribbon(c-4,c+4,.5,[[second+2.8,deck],[second+7,.06],[second+7,.02],[second+2.8,.02]],M.asphalt,{caps:true,closed:true});
      ribbon(c-4,c+4,.5,[[second+7,.06],[XW,.06]],M.asphalt);
      ribbon(c-0.12,c+0.12,0.24,[[leftRoad,0.07],[first-7,0.07]],M.yellow,{}); ribbon(c-0.12,c+0.12,0.24,[[second+7,0.07],[XW,0.07]],M.yellow,{});
      ribbon(c-4,c,0.5,[[first-7.4,0.07],[first-7,0.07]],M.white,{}); ribbon(c,c+4,0.5,[[second+7,0.07],[second+7.4,0.07]],M.white,{});
    }
    if(wayside)wayside.deck(c,first,second);
    else ribbon(c-4,c+4,0.5,[[first-2.8,0.06],[first-2.8,deck],[second+2.8,deck],[second+2.8,0.06]],M.gray,{closed:true,caps:true});
    const X={c,gates:[],lamps:[],ang:1.45,car:null};
    [[c-4.6,first-3.5,1],[c+4.6,second+3.5,-1]].forEach(([s,lat,dir])=>{
      if(wayside)return wayside.gate(X,lat,dir);
      const g=new T.Group(); g.add(postMesh(3.5,0.07,M.white));
      const bk=new T.Mesh(new T.PlaneGeometry(1.3,1.3),new T.MeshStandardMaterial({map:buckTex,transparent:true,alphaTest:0.5,side:T.DoubleSide})); bk.position.y=3.15; if(!JP)g.add(bk);
      const lb=new T.Mesh(new T.BoxGeometry(0.9,0.12,0.12),M.black); lb.position.y=2.35; g.add(lb);
      [-0.32,0.32].forEach(dx=>{ const l=new T.Mesh(new T.SphereGeometry(0.13,14,10),new T.MeshBasicMaterial({color:0x4a1c18})); l.position.set(dx,2.35,0.1); g.add(l);
        const gl=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:0xff3a2a,blending:T.AdditiveBlending,depthWrite:false,transparent:true,fog:false})); gl.position.set(dx,2.35,0.2); gl.scale.set(1.6,1.6,1); g.add(gl); X.lamps.push({m:l,gl}); });
      // The warning lights face approaching road traffic, not the cab.
      if(JP)enoden.gate(s,lat,dir);
      place(g,s,lat,JP?.42:AL?-terrainH(s,lat):0,(JP||TRA_LINE)?-dir*Math.PI/2:0); scene.add(g);
      const piv=new T.Group(); const arm=new T.Mesh(new T.BoxGeometry(8.6,0.13,0.13),armMat); arm.position.x=4.3; arm.castShadow=true; piv.add(arm);
      const f=fr(s); piv.position.set(f.x+f.rx*lat,(JP?1.47:1.05)+f.y,f.z+f.rz*lat);
      const outer=new T.Group(); outer.position.copy(piv.position); piv.position.set(0,0,0); outer.add(piv);
      outer.rotation.y = dir>0 ? Math.PI/2-f.th : -Math.PI/2-f.th; scene.add(outer); X.gates.push(piv);
    });
    const car=new T.Group();
    if(waitingCar)waitingCar(car,xings.length);
    else if(scenicCrossing&&coastArt?.streetCar)coastArt.streetCar(T,car,0xebe9df,true);
    else coastArt.vehicle(car,0x917557,false);
    // Vehicles in Japan queue on the left. At the T junction they wait inland.
    if(JP||ROUTE.key==='keikyu'||nuannuan)place(car,c-2,second+11,scenicCrossing?1.29:0,Math.PI/2);
    // The road deck follows the track datum, not the hillside beneath it.
    else place(car,c-2,first-11,.06-(AL?terrainH(c-2,first-11):0),-Math.PI/2);
    if(scenicCrossing)car.rotateX(-.0947);
    car.visible=false; scene.add(car); X.car=car;
    if(waitingCar||VALLEY||coastArt)for(const obj of scene.children.slice(crossStart))if(obj.isGroup&&obj!==car)localChunks.push([obj,c,c]);
    xings.push(X);
  });

  await paint(3,.15);
  /* stations */
  const exterior=railAtmosphere.exterior(T,scene,M,sun,SUNDIR,tokyoWay?.wheelPaths);
  const stLights=exterior.lamps, dispatchLamps=[], stopBoards=[];
  let boardCount=CARS();
  const stopTexture=()=>numTex(boardCount,'#1f5fbf','#ffffff','#ffffff');
  let stopMap=stopTexture();
  function updateStopBoards(){
    if(CARS()===boardCount) return;
    boardCount=CARS();
    const old=stopMap;
    stopMap=stopTexture();
    for(const b of stopBoards) b.material[4].map=stopMap;
    old.dispose();
  }
  for(const [i,st] of STATIONS.entries()){
    await paint(3,.15+.25*i/STATIONS.length);
    const stationStart=scene.children.length;
    const specific=AL||SHENAO||SOUTH_LINK||(PINGXI&&valleyArt&&i>=STATIONS.length-2);
    const a=platformEntry(st), b=platformEnd(st), IS=st.plat==='I', right=platformRight(st), m=v=>right?-v:v, rr=right?Math.PI:0;
    // 停車位置牌：數字是這班車的輛數
    const sm=new T.Group(); sm.add(postMesh(1.3,0.035,M.white)); const smb=board(0.55,0.55,0.04,stopMap); stopBoards.push(smb); smb.position.y=1.3+0.275; sm.add(smb);
    if(right&&(VALLEY||JP||ROUTE.jpSign||SHENAO||isLuodong||ROUTE.metro||AP||TS))smb.material[5]=smb.material[4];
    place(sm,st.pos,m(-2.05),PT,rr); scene.add(sm);
    if(st.dispatchLamp){
      // Hooded platform lamp, separate from the three-aspect line signals.
      const g=new T.Group();
      g.add(postMesh(2.65,.06,M.mast));
      const slab=(w,h,d,y,z,mat)=>{
        const part=new T.Mesh(new T.BoxGeometry(w,h,d),mat);
        part.position.set(0,y,z); g.add(part);
      };
      slab(.59,.71,.32,2.5,0,M.mast);
      slab(.55,.68,.05,2.5,.17,M.dark);
      slab(.65,.045,.58,2.87,.12,M.dark);
      const plate=board(.64,.34,.06,numTex('開車','#152132','#fffbee','#d6d2bd'),M.dark);
      plate.position.set(0,1.9,.11);g.add(plate);
      const lamp=new T.Mesh(new T.CircleGeometry(.201,32),new T.MeshBasicMaterial({color:0x263536}));
      lamp.position.set(0,2.5,.203);g.add(lamp);
      const glow=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:0xc1ffbd,blending:T.AdditiveBlending,depthWrite:false,transparent:true}));
      glow.position.set(0,2.5,.23);glow.scale.set(1.72,1.72,1);g.add(glow);
      place(g,st.pos+17,m(-2.66),PT,0); scene.add(g);
      dispatchLamps.push({lamp,glow,i});
    }
    // 捷運採用自己的月台建築與導視，保留共用的停車位置牌。
    if(ROUTE.metro||isYilan||VALLEY) continue;
    if(enoden){enoden.station(st,i);continue;}
    const indoor=HANEDA&&tokyoArt&&st.pos>=4600||traNetwork&&railTunnel(st.pos);
    const urban=traNetwork&&ROUTE.journey.zones.some(([s,e,k])=>
      st.pos>=s&&st.pos<=e&&['city','viaduct','underground','industrial','port'].includes(k));
    tokyoWay?.platform(st,i);
    // High-speed stations have their own wayfinding and platform furniture.
    if(!THSR){
      if(!specific||AL)classicLightbox(T,scene,st,i,prints,M);
      if(!traNetwork||!indoor)classic.platform(st,i);
    }
    if(IS){ // 島式月台：從我們這條軌道（右邊 1.75 m）到拉開後的對向軌道
      const W=LOOP_LAT+ISL_W;
      ribbon(a,b,2,[[1.75,0],[1.75,PT],[W-1.75,PT],[W-1.75,0]],M.concrete,{closed:true,caps:true,cast:true});
      ribbon(a,b,2,[[2.45,PT+0.004],[W-2.45,PT+0.004]],M.tile,{u:0.5,v:0.5});
      for(const [e0,e1,t0,t1] of [[1.75,1.88,2.25,2.45],[W-1.88,W-1.75,W-2.45,W-2.25]]){ ribbon(a,b,2,[[e0,PT+0.006],[e1,PT+0.006]],M.white,{}); ribbon(a,b,2,[[t0,PT+0.005],[t1,PT+0.005]],M.tact,{u:5,v:5}); }
      if(!indoor){
      // 雨棚：整片蓋住島式月台，柱子在中間一排
      ribbon(st.pos-(PL-45),st.pos-10,2,[[2.2,PT+3.55],[W/2,PT+3.85],[W-2.2,PT+3.55],[W-2.2,PT+3.75],[W/2,PT+4.05],[2.2,PT+3.75]],M.roof,{closed:true,caps:true,cast:true});
      const cpi=[]; for(let s=st.pos-(PL-49); s<=st.pos-14; s+=10) cpi.push({s,lat:W/2,h:PT+1.85}); inst(new T.CylinderGeometry(0.14,0.14,3.7,8),M.post,cpi,{cast:true});
      ribbon(st.pos-(PL-49),st.pos-14,4,[[3.6,PT+3.6],[3.9,PT+3.62]],M.lampStrip,{receive:false}); ribbon(st.pos-(PL-49),st.pos-14,4,[[W-3.9,PT+3.62],[W-3.6,PT+3.6]],M.lampStrip,{receive:false});
      // 樓梯／電扶梯口（往下到高架下的車站大廳）
      const sw=new T.Group(); const glassS=new T.MeshStandardMaterial({color:0xcfe6ee,transparent:true,opacity:0.35,roughness:0.1,depthWrite:false});
      const wallS=new T.Mesh(new T.BoxGeometry(3.2,1.25,18),std({color:0xd9dcd8})); wallS.position.y=0.62; sw.add(wallS); const gl=new T.Mesh(new T.BoxGeometry(3.25,0.9,18.05),glassS); gl.position.y=1.7; sw.add(gl);
      const ex=signTex(256,96,(x,w,h)=>{ x.fillStyle='#ffd23a'; x.fillRect(0,0,w,h); x.fillStyle='#111'; x.font='800 54px '+FONT; x.textAlign='center'; x.textBaseline='middle'; x.fillText(LANG==='en'?'EXIT':'出口',w/2,h/2+3); });
      const exs=new T.Mesh(new T.PlaneGeometry(1.4,0.52),new T.MeshBasicMaterial({map:ex,side:T.DoubleSide})); exs.position.set(0,2.75,-9.2); sw.add(exs);
      sw.traverse(o=>{ if(o.isMesh) o.castShadow=true; }); place(sw,st.pos-PL*0.52,W/2,PT,0); scene.add(sw);
      }
    } else {
    const deck=(profile,mat,opt)=>ribbon(a,b,2,profile.map(([x,y])=>[m(x),y]),mat,opt);
    deck([[-1.75,0],[-1.75,PT],[-9,PT],[-9,0]],M.concrete,{closed:true,caps:true,cast:true});
    deck([[-9,PT+0.004],[-2.45,PT+0.004]],M.tile,{u:0.5,v:0.5});
    deck([[-2.45,PT+0.005],[-2.25,PT+0.005]],M.tact,{u:5,v:5});
    deck([[-2.25,PT+0.004],[-1.88,PT+0.004]],M.gray,{});
    deck([[-1.88,PT+0.006],[-1.75,PT+0.006]],M.white,{});
    }
    if((ROUTE.double||traNetwork&&loopLat(st.pos)>3) && !st.overtake && !IS){ const o=LOOP_LAT;
      ribbon(a,b,2,[[o+1.75,0],[o+1.75,PT],[o+9,PT],[o+9,0]],M.concrete,{closed:true,caps:true,cast:true});
      ribbon(a,b,2,[[o+2.45,PT+0.004],[o+9,PT+0.004]],M.tile,{u:0.5,v:0.5});
      ribbon(a,b,2,[[o+2.25,PT+0.005],[o+2.45,PT+0.005]],M.tact,{u:5,v:5});
      ribbon(a,b,2,[[o+1.75,PT+0.006],[o+1.88,PT+0.006]],M.white,{});
      if(traNetwork&&!indoor){
        const posts=[];
        for(let s=st.pos-(PL-49);s<=st.pos-14;s+=12)posts.push({s,lat:o+5.6,h:PT+1.7});
        inst(new T.CylinderGeometry(.11,.11,3.4,8),M.post,posts,{cast:true});
        ribbon(st.pos-(PL-49),st.pos-14,4,[[o+3.9,PT+3.3],[o+4.2,PT+3.28]],M.lampStrip,{receive:false});
      }
      if(!indoor)ribbon(st.pos-(PL-45),st.pos-10,2,[[o+2.3,PT+3.5],[o+8.7,PT+3.3],[o+8.7,PT+3.5],[o+2.3,PT+3.68]],M.roof,{closed:true,caps:true,cast:true}); }
    if(!IS&&!specific&&!indoor){ ribbon(st.pos-(PL-45),st.pos-10,2,[[-8.7,PT+3.3],[-2.3,PT+3.5],[-2.3,PT+3.68],[-8.7,PT+3.5]],M.roof,{closed:true,caps:true,cast:true});
    const cp=[]; for(let s=st.pos-(PL-49); s<=st.pos-14; s+=12) cp.push({s,lat:-5.6,h:PT+1.7});
    inst(new T.CylinderGeometry(0.11,0.11,3.4,8),M.post,cp,{cast:true});
    ribbon(st.pos-(PL-49),st.pos-14,4,[[-4.2,PT+3.28],[-3.9,PT+3.3]],M.lampStrip,{receive:false}); }
    // station building
    if(!specific&&!urban&&!indoor){
    const bld=new T.Group();
    const bx=new T.Mesh(new T.BoxGeometry(9,5,24),M.building); bx.position.y=2.5; bx.castShadow=bx.receiveShadow=true; bld.add(bx);
    const rf=new T.Mesh(roofG,M.tileRoof); rf.scale.set(10.4,2.6,25.5); rf.position.y=5; rf.castShadow=true; bld.add(rf);
    for(let k=-2;k<=2;k++){ const wdw=new T.Mesh(new T.PlaneGeometry(1.6,1.6),M.win); wdw.rotation.y=Math.PI/2; wdw.position.set(4.52,2.6,k*4.4); bld.add(wdw); }
    const bsign=board(0.1,1.0,4.6,null); bsign.material[0]=new T.MeshStandardMaterial({map:signTex(512,112,(x,w,h)=>{ x.fillStyle=JR_CITY?ROUTE.color:AL?'#5a3a22':JP?'#2f6b45':TS?'#d71f26':KY?'#a0233a':BULLET?'#155595':KK?'#c8222c':AP?'#8246af':'#1d3f6e'; x.fillRect(0,0,w,h); x.fillStyle='#fff'; x.font='700 76px '+FONT; x.textAlign='center'; x.textBaseline='middle'; x.fillText(signName(st)+((JP||ROUTE.jpSign)?'駅':TS?'站':'車站'),w/2,h/2+4); }),roughness:0.6});
    bsign.material[0].map.center.set(0.5,0.5); bsign.position.set(4.56,4.1,0); bld.add(bsign);
    if(JP&&st.pos===2000||KY||KK||AP||TS||VALLEY&&[0,3,4].includes(i)) bld.visible=false;
    if(PINGXI){
      // 菁桐保留木造站房，其餘小站的站房較矮。
      bld.scale.set(.62,.72,.5);
      if(i===STATIONS.length-1){bx.material=std({color:0x6b4a33});rf.material=std({color:0x3f4440});}
    }
    place(bld,st.pos-PL*0.44,JP?-12:-17,0); if(JP) bld.scale.set(0.6,0.75,0.45); scene.add(bld);
    }
    // name board
    const prev=STATIONS[i-1], nxt=STATIONS[i+1];
    const nb=stops?.nameplate(st)||signTex(760,230,(x,w,h)=>{ x.fillStyle=AL?'#f3e6cf':'#f5f4ef'; x.fillRect(0,0,w,h); x.fillStyle=JR_CITY?ROUTE.color:AL?'#5a3a22':JP?'#2f6b45':TS?'#d71f26':KY?'#a0233a':KK?'#c8222c':AP?'#8246af':'#1d3f6e'; x.fillRect(0,h-62,w,62);
      if(st.no){ x.fillStyle=JR_CITY?ROUTE.color:KK?'#c8222c':'#333'; x.beginPath(); x.roundRect? x.roundRect(18,18,118,62,12) : x.rect(18,18,118,62); x.fill(); x.fillStyle='#fff'; x.font='700 34px '+FONT; x.textAlign='center'; x.textBaseline='middle'; x.fillText(st.no,77,50); }
      x.fillStyle='#141414'; x.textAlign='center'; x.textBaseline='middle'; x.font=(signName(st).length>4?'700 76px ':'700 104px ')+FONT; x.fillText(signName(st),st.no?450:w/2,70,st.no?584:710); x.font='500 30px '+FONT; x.fillStyle='#3a3a3a'; x.fillText(st.en,w/2,138);
      x.fillStyle='#fff'; x.font='500 32px '+FONT; if(prev){ x.textAlign='left'; x.fillText('◀ '+signName(prev),22,h-31,346); } if(nxt){ x.textAlign='right'; x.fillText(signName(nxt)+' ▶',w-22,h-31,346); } });
    const ng=new T.Group(); [-1.5,1.5].forEach(dx=>{ const p=postMesh(1.0,0.05); p.position.x=dx; ng.add(p); }); const nbm=board(3.8,1.15,0.06,nb); nbm.position.y=1.0+0.575; nbm.castShadow=true; ng.add(nbm);
    if(stops){
      // The trackside face is readable through the passenger window.
      nbm.material[4].emissiveMap=nb;nbm.material[4].emissive.setHex(0x929292);
    }else if(AL||SHENAO||right&&ROUTE.jpSign)nbm.material[5]=nbm.material[4];
    place(ng,st.pos-PL*0.37,m(-4.6),PT,stops?m(Math.PI/2):rr); scene.add(ng);
    // 觀光景點指示牌（咖啡底白字）
    (SIGHTS[st.name]||[]).forEach((txt,k)=>{ const t=signTex(420,110,(x,w,h)=>{ x.fillStyle='#6b3f22'; x.fillRect(0,0,w,h); x.strokeStyle='#fff'; x.lineWidth=5; x.strokeRect(7,7,w-14,h-14); x.fillStyle='#fff'; x.font='700 52px '+FONT; x.textAlign='center'; x.textBaseline='middle'; x.fillText(txt,w/2,h/2+3); });
      const g=new T.Group(); [-0.8,0.8].forEach(dx=>{ const p=postMesh(2.0,0.05); p.position.x=dx; g.add(p); }); const b=board(2.3,0.6,0.05,t); if(JP||ROUTE.jpSign)b.material[5]=b.material[4]; b.position.y=2.0+0.3+k*0.7; b.castShadow=true; g.add(b);
      place(g,st.pos+42+k*14,IS?LOOP_LAT+ISL_W+6:-5.5,0,rr); scene.add(g); });
    ribbon(st.pos-0.07,st.pos+0.07,0.14,right?[[1.75,PT+0.008],[2.25,PT+0.008]]:[[-2.25,PT+0.008],[-1.75,PT+0.008]],M.white,{});
    // 月台設施
    if(i>=0&&(!specific||AL)){
      const benchM=std({color:AL?0x7a5233:JP?0x3f6f8f:0x5f7f9a}), legM=M.post;
      if(!AL)for(let k=0;k<3;k++){ const bs=st.pos-PL*0.25-k*PL*0.18; const b=new T.Group();
        const seat=new T.Mesh(new T.BoxGeometry(0.5,0.08,1.8),benchM); seat.position.y=0.45; const back=new T.Mesh(new T.BoxGeometry(0.06,0.45,1.8),benchM); back.position.set(-0.24,0.7,0);
        [-0.75,0.75].forEach(z=>{ const l=new T.Mesh(new T.BoxGeometry(0.4,0.45,0.06),legM); l.position.set(0,0.22,z); b.add(l); }); b.add(seat,back); b.children.forEach(m=>m.castShadow=true);
        place(b,bs,m(-6.6),PT,rr); scene.add(b); }
      // LED 列車資訊看板（掛在雨棚下）
      const nextSt=STATIONS[Math.min(i+1,STATIONS.length-1)], dest=STATIONS[STATIONS.length-1];
      const ledT=signTex(512,96,(x,w,h)=>{ x.fillStyle='#0b0b0b'; x.fillRect(0,0,w,h); x.fillStyle='#ffa31a'; x.font='700 40px '+FONT; x.textBaseline='middle';
        x.textAlign='left'; x.fillText((JR_CITY?(ROUTE.key==='chuo'?'快速 ':'内回り '):BULLET?'のぞみ ':KK?'普通 ':(JP||ROUTE.jpSign)?'各停 ':TS?'往 ':AP?'普通車 往 ':THSR?'高鐵 ':'區間 ')+(ROUTE.dest?((JP||ROUTE.jpSign)?ROUTE.dest.ja:ROUTE.dest.name):signName(dest))+((JP||ROUTE.jpSign)?' 行':''),14,h/2+2); x.textAlign='right'; x.fillStyle='#7dff7a'; x.font='700 30px '+FONT; x.fillText((JP||ROUTE.jpSign)?'まもなく':TS?'即將進站':L('即將進站','Arriving','まもなく'),w-14,h/2+2); });
      const led=board(0.08,0.42,2.3,null,M.dark); led.material[0]=new T.MeshBasicMaterial({map:ledT}); led.material[1]=led.material[0];
      const lg=new T.Group(); led.position.y=PT+2.65; lg.add(led); [-0.9,0.9].forEach(z=>{ const r=new T.Mesh(new T.BoxGeometry(0.03,0.55,0.03),M.post); r.position.set(0,PT+3.1,z); lg.add(r); });
      place(lg,st.pos-PL*0.55,m(-4.1),0,rr); scene.add(lg);
      // 時鐘
      const clkT=signTex(128,128,(x,w,h)=>{ x.fillStyle='#fbfbf6'; x.beginPath(); x.arc(64,64,60,0,7); x.fill(); x.strokeStyle='#222'; x.lineWidth=6; x.stroke(); x.lineCap='round';
        for(let q=0;q<12;q++){ const a=q/12*Math.PI*2; x.lineWidth=q%3?3:6; x.beginPath(); x.moveTo(64+Math.sin(a)*46,64-Math.cos(a)*46); x.lineTo(64+Math.sin(a)*54,64-Math.cos(a)*54); x.stroke(); }
        const t=(BASE_CLOCK/3600)%12, mm=(BASE_CLOCK/60)%60; x.lineWidth=7; x.beginPath(); x.moveTo(64,64); x.lineTo(64+Math.sin(t/12*Math.PI*2)*28,64-Math.cos(t/12*Math.PI*2)*28); x.stroke();
        x.lineWidth=4; x.beginPath(); x.moveTo(64,64); x.lineTo(64+Math.sin(mm/60*Math.PI*2)*42,64-Math.cos(mm/60*Math.PI*2)*42); x.stroke(); });
      const clk=new T.Mesh(new T.CylinderGeometry(0.32,0.32,0.06,24),[M.dark,new T.MeshStandardMaterial({map:clkT}),M.dark]); clk.rotation.z=-Math.PI/2;
      const cg=new T.Group(); clk.position.y=PT+2.75; cg.add(clk); place(cg,st.pos-PL*0.75,m(-4.1),0,rr); scene.add(cg);
      // 江之電月台的自動販賣機
      if(JP) for(let k=0;k<2;k++){ const vm=new T.Group(); const vt=signTex(128,256,(x,w,h)=>{ x.fillStyle=['#d8262e','#1f6fc4'][k]; x.fillRect(0,0,w,h); x.fillStyle='#f4f4f0'; x.fillRect(10,20,w-20,h*0.55);
          for(let r=0;r<3;r++) for(let c2=0;c2<4;c2++){ x.fillStyle=['#e94b3c','#2f8f4e','#f2c14e','#3f7fd6','#ffffff'][(r*4+c2)%5]; x.fillRect(16+c2*26,30+r*44,18,34); } x.fillStyle='#222'; x.fillRect(20,h*0.72,w-40,22); });
        const body=new T.Mesh(new T.BoxGeometry(0.75,1.8,1.0),[std({color:0xdddddd}),new T.MeshStandardMaterial({map:vt,emissive:0x222222,emissiveMap:vt}),std({color:0xdddddd}),std({color:0xdddddd}),std({color:0xdddddd}),std({color:0xdddddd})]);
        body.position.y=PT+0.9; body.castShadow=true; vm.add(body); place(vm,st.pos-PL*0.62+k*1.1,m(-8.3),0,rr); scene.add(vm); }
    }
    if(chunked)for(const obj of scene.children.slice(stationStart))if(obj.isGroup&&obj.visible)localChunks.push([obj,st.pos-PL,st.pos+30]);
  }

  await paint(3,.4);
  if(classic&&!THSR)await classic.finish(part=>paint(3,.4+.3*part));
  await paint(3,.7);
  if(valleyArt){
    const river=traNetwork?traStructure:s=>railTunnel(s)||classic.river(s)||yilanClearance(s);
    await valleyArt.finish(isYilan||traNetwork?{...classic,river}:classic,part=>paint(3,.7+.28*part));
  }
  if(ROUTE.metro) R3x.showNearby=metroVisibility(T,scene.children.slice(sceneryStart));

  /* traffic on the highway */
  const cars=[]; const carCols=[0xf2f2f2,0x2c3e50,0xb33a2f,0x8a9aa6,0xe0b03a,0x355f4a];
  for(let i=0;i<(AL||KK||PINGXI||SHENAO||isYilan||traNetwork||VALLEY||ROUTE.metro?0:KY||AP?28:JP?14:10);i++){ const g=new T.Group(); const col=carCols[i%carCols.length];
    const big=i%(JP?8:4)===0;
    if(JP&&!big&&coastArt)coastArt.streetCar(T,g,col,i%3===0);
    else if(coastArt)coastArt.vehicle(g,col,big);
    else { const body=new T.Mesh(new T.BoxGeometry(1.8,big?2.2:0.8,big?7.5:4.3),std({color:col,roughness:0.35,metalness:0.3})); body.position.y=big?1.5:0.62; body.castShadow=true; g.add(body);
    if(!big){ const cb=new T.Mesh(new T.BoxGeometry(1.6,0.6,2.2),std({color:0x1f272b,roughness:0.15})); cb.position.set(0,1.3,0.1); g.add(cb); } }
    scene.add(g);
    const dir=i%2?1:-1, max=AP?1780:KY?3040:END;
    cars.push({g,s:rnd(700+i)*max,max,v:(JP?9:14)+rnd(710+i)*8,dir,
      lat:AP?dir*6:KY?-dir*6:JP?(dir>0?-12.8:-8.4):TS?(dir>0?17.5:21.5):(dir>0?-77:-83)});
  }

  /* ---------- 在地地標（位置為示意，但都是沿線真的有的東西） ---------- */
  {
    const mat=c=>std({color:c,roughness:0.7});
    const box=(g,w,h,d,c,x,y,z,ry)=>{ const m=new T.Mesh(new T.BoxGeometry(w,h,d),typeof c==='number'?mat(c):c); m.position.set(x||0,(y||0)+h/2,z||0); if(ry) m.rotation.y=ry; m.castShadow=true; m.receiveShadow=true; g.add(m); return m; };
    const put=(g,sv,lat,ry)=>{ place(g,sv,lat,0,ry||0); scene.add(g); return g; };
    /* 台灣廟宇：紅牆、橘黃屋頂、燕尾翹脊 */
    const temple=(sv,lat,sc,ry)=>{ const g=new T.Group(); box(g,9,4.2,7,0xb8322a); box(g,10.4,0.5,8.4,0xd9a23a,0,4.2);
      const roof=new T.Mesh(roofG2(),mat(0xe0a83c)); roof.scale.set(9.6,2.2,8); roof.position.y=4.7; roof.castShadow=true; g.add(roof);
      [-1,1].forEach(sd=>{ const tip=box(g,1.8,0.35,0.4,0xe0a83c,sd*5.2,6.6,0); tip.rotation.z=-sd*0.5; });
      box(g,3,2.6,0.3,0x6b2018,0,0,3.6); box(g,0.5,3.2,0.5,0xd93a2e,-3.4,0,3.9); box(g,0.5,3.2,0.5,0xd93a2e,3.4,0,3.9);
      g.scale.setScalar(sc||1); return put(g,sv,lat,ry); };
    /* 土地公廟：路邊的小廟 */
    const shrine=(sv,lat)=>{ const g=new T.Group(); box(g,1.6,1.4,1.3,0xc23a2e); const r=new T.Mesh(roofG2(),mat(0xe0a83c)); r.scale.set(2.0,0.8,1.7); r.position.y=1.4; g.add(r); box(g,0.8,0.7,0.1,0x4a1610,0,0.15,0.66); return put(g,sv,lat,Math.PI/2); };
    /* 白鷺鷥 */
    const egrets=(s0,s1,lat0,lat1,n,seed)=>{ const list=[]; for(let i=0;i<n;i++){ const sv=s0+rnd(seed+i)*(s1-s0), lat=lat0+rnd(seed+i+50)*(lat1-lat0); list.push({s:sv,lat,h:0.05,ry:rnd(seed+i+90)*6}); }
      const body=new T.BoxGeometry(0.25,0.22,0.55); body.translate(0,0.55,0); const neck=new T.BoxGeometry(0.08,0.35,0.08); neck.translate(0,0.85,0.22); const legs=new T.BoxGeometry(0.06,0.45,0.06); legs.translate(0,0.22,0);
      inst(mergeGeos([body,neck,legs]),std({color:0xf7f7f2,roughness:0.6}),list,{cast:true}); };
    /* 鳥居 */
    const torii=(sv,lat,c,ry)=>{ const g=new T.Group(); [-2.4,2.4].forEach(x=>{ const p=new T.Mesh(BLOCK?new T.BoxGeometry(0.6,7,0.6):new T.CylinderGeometry(0.3,0.34,7,12),mat(c)); p.position.set(x,3.5,0); p.castShadow=true; g.add(p); });
      box(g,7.4,0.5,0.6,c,0,6.9); box(g,6,0.35,0.4,c,0,5.7); return put(g,sv,lat,ry); };
    /* 船 */
    const boat=(sv,lat,ry,c)=>{ const g=new T.Group(); box(g,2.6,1,7,c||0xf2f2ee,0,-0.4); box(g,1.8,1.2,2.4,0x3f5f86,0,0.6,-0.8); return put(g,sv,lat,ry); };
    /* 一般建築（學校、校園） */
    const building=(sv,lat,w,h,d,c,ry,roofC)=>{ const g=new T.Group(); box(g,w,h,d,M.wall); g.children[0].material=M.wall; if(roofC!=null){ const r=new T.Mesh(roofG2(),mat(roofC)); r.scale.set(w+0.8,2.2,d+0.6); r.position.y=h; g.add(r); } return put(g,sv,lat,ry); };

    if(ROUTE.key==='hualien'){
      egrets(6500,7540,18,100,12,7100); egrets(13250,14600,18,100,12,7200);
    }
    if(ROUTE.key==='alishan'&&(!ROUTE.journey||ROUTE.journey.id==='sunrise')){
      // 祝山觀日平台與等日出的人群
      const g=new T.Group(); box(g,26,0.6,14,0x6b4a2e); for(let i=-12;i<=12;i+=3){ box(g,0.2,1.1,0.2,0x5a3f28,i,0.6,6.8); } box(g,26,0.15,0.15,0x5a3f28,0,1.6,6.8);
      const pm=std({color:0x2b2d33}); for(let k=0;k<26;k++){ const p=new T.Mesh(new T.BoxGeometry(0.45,1.6,0.35),k%4?pm:std({color:[0xd24b3c,0x3d6fb6,0xf0c040][k%3]})); p.position.set(-11+rnd(9400+k)*22,1.4,-5+rnd(9500+k)*10); p.castShadow=true; g.add(p); }
      put(g,END+40,-28,0);
    }
    if(JP){
      // 鎌倉高校（坡上的白色校舍）、平交道旁拍照的遊客
      if(!coastArt)building(2010,46,40,12,14,0xffffff,0.05,null);
      if(!coastArt){ const g=new T.Group(); const pm=std({color:0x2b2d33}); for(let k=0;k<7;k++){ const p=new T.Mesh(new T.BoxGeometry(0.45,1.6,0.35),k%2?pm:std({color:[0xf0c040,0xd24b3c,0x5a8f4e,0xe07aa0][k%4]})); p.position.set((k-3)*0.9,0.8,0); p.castShadow=true; g.add(p); } put(g,2058,-6.3,0); }
      // 七里濱海上的衝浪客
      if(!coastArt){ const list=[], boards=[]; for(let i=0;i<14;i++){ const sv=1450+rnd(9600+i)*470, lat=-70-rnd(9700+i)*80; boards.push({s:sv,lat,h:-0.3,ry:rnd(9800+i)*6,c:[0xf2c14e,0x4fb3d9,0xe86a5c,0xf4f4f0][i%4]}); list.push({s:sv,lat,h:-0.1}); }
        inst(new T.BoxGeometry(0.5,0.08,2.1),std({color:0xffffff}),boards,{}); inst(new T.BoxGeometry(0.4,0.9,0.3),std({color:0x1d2228}),list,{}); }
      // 江之島入口的青銅鳥居（在弁天橋前）
      torii(END+35,-24,0x4f6b5e,0);
    }
    if(ROUTE.key==='tamsui'){
      // 關渡宮（河邊的廟）、濕地的白鷺鷥、河上的船

      egrets(1850,3050,-20,-68,26,7300);
      [[3600,-180,0.2,0xf2f2ee],[4100,-260,-0.4,0x3f86c4],[4700,-150,0.6,0xf2f2ee],[5200,-320,1.2,0xc8322b],[5350,-120,-0.2,0xf2f2ee]].forEach(([sv,lat,ry,c])=>boat(sv,lat,ry,c));
    }
  }

  await paint(4);
  /* 對向列車：每條路線不同塗裝 */
  const LIVERY=pictureTrainDimensions();
  const emuLights=[],consists=new Map(),windows=trainWindowLighting(tex,exterior.specular);
  const modelOptions={T,tex,scene,cam,rail:RT,emuLights,windows};
  if(TS&&R3x.metroArt?.stabling){
    // The depot has its own rail height and non-revenue destination.
    const cars=buildPictureTrain({...modelOptions,scene:null,rail:.347,windows:null},TRAINS.tamsui[0],LIVERY,'不載客');
    for(const car of cars)car.traverse(o=>{
      if(o.material?.emissiveMap)o.material.emissiveIntensity=0;
    });
    R3x.metroArt.stabling(cars);
  }
  const stModel=THSR?fleet.highSpeedTrain(modelOptions,'n700st'):null;
  const regularModel=fleet?.highSpeedTrain(modelOptions,THSR?'t700':'n700s');
  function makeTrain(model){
    if(regularModel)return (model==='n700st'?stModel:regularModel).consist();
    // 同車型、塗裝及方向共用幾何與材質。玩家換車時不改變對向車型或編組長度。
    const player=model===TRAIN.key;
    const sameDirection=player||model==='lead'||model==='overtake';
    const yellow=model==='yellow';
    let stock=player?TRAIN:TRAINS[ROUTE.key][0];
    if(model==='minegahara')stock=TRAINS.enoden.find(t=>t.key===(TRAIN.key==='e300'?'e500':'e300'));
    if(model==='passingTaroko')stock=TRAINS.hualien.find(t=>t.key==='taroko');
    if(model==='overtake')stock=TRAINS.keikyu.find(t=>t.key==='kk2100');
    if(yellow)stock={...stock,cars:8,length:144}; // 1057 編成
    const service=model==='overtake'?'快特':undefined;
    const dest=ROUTE.metro==='c'?(sameDirection===ROUTE.forward?'順行 Clockwise':'逆行 Counterclockwise'):
      service?'三崎口':sameDirection?signName(ROUTE.dest||STATIONS.at(-1)):ROUTE.oppDest||signName(STATIONS[0]);
    const id=[stock.key,yellow,dest,service].join(':');
    if(!consists.has(id)){
      const priorLights=emuLights.length;
      const template=buildPictureTrain({...modelOptions,scene:null,yellow,service},stock,LIVERY,dest);
      // A cinematic player can first materialise after dusk or in a
      // tunnel. Initialise the new cab only, using the current light state.
      if(R3?.scene===scene&&R3.lowBeams)for(let i=priorLights;i<emuLights.length;i++)emuLights[i](true);
      consists.set(id,template);
    }
    return consists.get(id).map(original=>{
      const car=original.clone();
      if(!player)car.userData.stock='traffic-'+(yellow?'yellow':stock.key);
      scene.add(car);
      return car;
    });
  }
  /* 單線會車：對向車先在側線等，我們到站後它出發、從右邊錯車而過 */
  const leadCars=VALLEY?makeTrain('lead'):[];
  const meets=(ROUTE.loops||[]).filter(l=>!l.through).map(L=>({L, cars:makeTrain(L.meet?'minegahara':null), front:L.meet??(STATIONS[L.st].pos-(VALLEY?Math.min(244,TRAIN_LEN-15):JP?46:15)), v:0, state:'wait', st:L.st, tooted:false, passed:false}));
  /* 雙線：對向列車一班接一班從對面開過來 */
  const streams = ROUTE.double ? [0,1].map(i=>({cars:makeTrain(THSR&&i===1?'n700st':null), front:1e9, v:0, wait:0})) : [];
  /* 京急鮫洲：停車等快特從左邊超車（同方向） */
  const otIdx=STATIONS.findIndex(x=>x.overtake), overtake = otIdx>0 ? {cars:makeTrain('overtake'), idx:otIdx, state:'wait', front:0, v:0, passed:false} : null;

  await paint(5);
  /* 鳥群：幾群 V 字形的鳥慢慢飛過 */
  const birds=[];
  for(let f=0;f<4;f++){ const g=new T.Group(); const n=5+((rnd(800+f)*5)|0);
    for(let b=0;b<n;b++){ const geo=new T.BufferGeometry().setFromPoints([new T.Vector3(-0.9,0.25,0),new T.Vector3(0,0,0),new T.Vector3(0.9,0.25,0)]); const l=new T.Line(geo,new T.LineBasicMaterial({color:0x2a2f33})); const side=b%2?1:-1, row=Math.ceil(b/2); l.position.set(side*row*2.2,0,row*2.6); g.add(l); }
    const mid=fr(END*(0.2+f*0.25)); g.position.set(mid.x+(rnd(810+f)-0.5)*500, 60+rnd(820+f)*70+mid.y, mid.z+(rnd(830+f)-0.5)*500); g.userData={vx:(rnd(840+f)-0.5)*14, vz:(rnd(850+f)-0.5)*14, ph:rnd(860+f)*6};
    scene.add(g); birds.push(g); }
  /* 低層雲：讓天空有層次 */
  if(!artwork)for(let i=0;i<14;i++){ const sp=cloudObj(); if(!BLOCK) sp.material.opacity=0.7;
    const a=rnd(900+i)*Math.PI*2, d=1300+rnd(910+i)*1800, mid=fr(END*rnd(920+i));
    sp.position.set(mid.x+Math.cos(a)*d, (BLOCK?960+rnd(930+i)*300:260+rnd(930+i)*300)+mid.y, mid.z+Math.sin(a)*d); const sc=500+rnd(940+i)*700; sp.scale.set(sc,BLOCK?sc:sc*0.38,BLOCK?sc:1); scene.add(sp); clouds.push(sp); }
  /* 太陽光暈 */
  const glare=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:0xfff1d6,blending:T.AdditiveBlending,depthWrite:false,depthTest:true,transparent:true,fog:false,opacity:0.31}));
  glare.scale.set(1400,1400,1); glare.renderOrder=5; scene.add(glare);
  /* 櫻花瓣（阿里山車站附近） */
  let petals=null;
  if(AL){ const PN2=260, pp=new Float32Array(PN2*3); for(let i=0;i<PN2;i++){ pp[i*3]=(Math.random()-0.5)*30; pp[i*3+1]=Math.random()*12-3; pp[i*3+2]=-Math.random()*30; }
    const pg=new T.BufferGeometry(); pg.setAttribute('position',new T.BufferAttribute(pp,3));
    petals=new T.Points(pg,new T.PointsMaterial({color:0xf7c6d3,size:0.12,transparent:true,opacity:0.9,depthWrite:false})); petals.frustumCulled=false; cam.add(petals); }

  /* 頭燈（夜間） */
  const head=new T.SpotLight(0xfff4e0,0,188,.24,.81,1.6); scene.add(head); scene.add(head.target);
  /* 星空 */
  // Fixed stellar magnitudes and a softer horizon. Keep the sky still
  // during a station stop, even when the simulation clock advances.
  const starG=new T.BufferGeometry(), sp=[],starColors=[];
  for(let i=0;i<900;i++){
    const a=rnd(9000+i)*Math.PI*2, e=Math.asin(0.08+rnd(9100+i)*0.92);
    sp.push(Math.cos(a)*Math.cos(e)*9000, Math.sin(e)*9000, Math.sin(a)*Math.cos(e)*9000);
    const flux=(.11+1.49*rnd(11240+i)**3)*(.22+.78*smooth(.08,.32,e));
    const temp=rnd(12330+i);
    starColors.push(flux*(.57+.55*temp),flux*.79,flux*(1.32-.67*temp));
  }
  starG.setAttribute('position',new T.Float32BufferAttribute(sp,3));
  starG.setAttribute('color',new T.Float32BufferAttribute(starColors,3));
  const starDot=tex(16,16,c=>{
    const core=c.createRadialGradient(8,8,0,8,8,8);
    core.addColorStop(0,'#fff');core.addColorStop(.27,'#ffffffcb');core.addColorStop(1,'#ffffff00');
    c.fillStyle=core;c.fillRect(0,0,16,16);
  });
  const stars=new T.Points(starG,new T.PointsMaterial({map:starDot,vertexColors:true,size:3.2,sizeAttenuation:false,
    fog:false,transparent:true,opacity:0.85,blending:T.AdditiveBlending,depthWrite:false}));
  stars.visible=false; stars.renderOrder=-9; scene.add(stars);
  /* 雨絲：跟著攝影機的線段 */
  const RN=1400, rainPos=new Float32Array(RN*6), rainSeed=new Float32Array(RN*3);
  for(let i=0;i<RN;i++){ rainSeed[i*3]=(Math.random()-0.5)*36; rainSeed[i*3+1]=Math.random()*22-8; rainSeed[i*3+2]=-2-Math.random()*48; }
  const rainG=new T.BufferGeometry(); rainG.setAttribute('position',new T.BufferAttribute(rainPos,3));
  const rain=new T.LineSegments(rainG,new T.LineBasicMaterial({color:0xc4ccd2,transparent:true,opacity:0.35,fog:false,depthWrite:false})); rain.frustumCulled=false; rain.visible=false;
  cam.add(rain); scene.add(cam);
  /* ---------- 駕駛台：主控制器手把、速度表、指示燈、時刻表卡 ---------- */
  await paint(5,.64);
  const cabUI=buildCabDesk({T,tex,cam,FONT});

  const makeRT=(w,h)=>{ const r=new T.WebGLRenderTarget(w,h,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:true}); r.depthTexture=new T.DepthTexture(w,h); r.depthTexture.type=T.UnsignedIntType; return r; };
  const rt=makeRT(4,4);
  const blitMat=new T.ShaderMaterial({depthTest:false,depthWrite:false,
    uniforms:{tDiffuse:{value:rt.texture},depthMap:{value:null},wave:{value:-1},res:{value:new T.Vector2(4,4)},levels:{value:7},
      shutter:{value:0},focus:{value:new T.Vector2(.5,.54)},crop:{value:1}},
    vertexShader:'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.4,1.0); }',
    fragmentShader:`uniform sampler2D tDiffuse; uniform vec2 res; uniform float levels; varying vec2 vUv;
      uniform float wave,shutter,crop;
      uniform vec2 focus;
      uniform sampler2D depthMap;
      // Integrate the passing scenery along its projected motion. The cab's
      // depth mask protects the desk; also keep the sample footprint above it.
      vec3 shutterView(vec2 uv){
        float x=abs(uv.x-.5);
        float rim=smoothstep(.155,.435,x)*smoothstep(.29,.42,uv.y);
        if(rim==0.)return texture2D(tDiffuse,vec2(uv.x,1.+(uv.y-1.)*crop)).rgb;
        vec2 p=uv-focus;
        float pulse=0.,bend=0.;
        if(wave>=0.){
          float front=x*1.86+.40*p.y*p.y-(.99*wave+.095);
          float rise=exp(-71.*front*front);
          float wake=exp(-114.*(front+.15)*(front+.15));
          float amp=smoothstep(0.,.16,wave)*(1.-smoothstep(.67,1.,wave))*rim;
          bend=amp*(.061*rise-.022*wake);
          pulse=amp*(rise+.38*wake);
        }
        float drive=shutter*rim*(1.-.94*smoothstep(.59,.86,uv.y));
        vec2 flow=vec2(p.x,p.y*.74);
        vec2 q=uv-flow*bend;
        q.y=1.+(q.y-1.)*crop;
        flow.y*=crop;
        vec3 still=texture2D(tDiffuse,q).rgb;
        float exposure=min(1.,drive+.72*pulse);
        if(exposure<.004)return still;
        // A fixed, stratified shutter keeps fine wires from repeating at
        // regular intervals. No time-varying noise when the game is paused.
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
        vec2 spread=flow*min(.135,.105*drive+.065*pulse);
        vec3 sum=vec3(0.),peak=vec3(0.);
        for(int i=0;i<7;i++){
          float tap=(float(i)-3.+grain*.8)/7.;
          vec3 s=texture2D(tDiffuse,q+spread*tap).rgb;
          // The HQ copy is already display encoded. Average in approximate
          // linear light so passing station lamps retain their colour.
          sum+=levels==0.?s*s:s;
          peak=max(peak,s);
        }
        vec3 streak=sum/7.;
        // Short bright highlights (lit windows, station lamps) persist in
        // the exposure. Broad patches of daylight get no extra brightness.
        float highlight=smoothstep(.55,.91,dot(peak,vec3(.25,.65,.10)));
        streak+=.055*highlight*max(peak*peak-streak,vec3(0.));
        if(levels==0.)streak=sqrt(streak);
        return mix(still,streak,.82*sqrt(exposure));
      }
      float b2(vec2 a){ a=floor(a); return fract(a.x/2.0+a.y*a.y*0.75); }
      float b4(vec2 a){ return b2(0.5*a)*0.25+b2(a); }
      vec3 toS(vec3 c){ return mix(c*12.92,1.055*pow(c,vec3(1.0/2.4))-0.055,step(0.0031308,c)); }
      void main(){
        if(levels==0.){
          if(abs(vUv.x-.5)<.155||vUv.y<.29)discard;
          gl_FragColor=vec4(shutterView(vUv),1.);return;
        }
        vec3 c=((wave>=0.||shutter>0.) && texture2D(depthMap,vUv).r>.70)
          ?shutterView(vUv):texture2D(tDiffuse,vUv).rgb;
        c=toS(clamp(c,0.0,1.0));
        float l=dot(c,vec3(0.299,0.587,0.114)); c=mix(vec3(l),c,1.18);
        float d=b4(floor(vUv*res))-0.5;
        c=floor(clamp(c,0.0,1.0)*levels+0.5+d*0.85)/levels;
        gl_FragColor=vec4(clamp(c,0.0,1.0),1.0); }`});
  const blitScene=new T.Scene(), blitCam=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const bq=new T.Mesh(new T.PlaneGeometry(2,2),blitMat); bq.frustumCulled=false; blitScene.add(bq);
  R3={nearTrack,exterior,speedSigns,makeTrain,stModel,emuLights,windows,renderer,scene,cam,sun,sky,SUNDIR,signals,dispatchLamps,updateStopBoards,leadCars,stopBoards,xings,updateBarrier:tra?.updateBarrier,cars,rt,blitMat,blitScene,blitCam,makeRT,
    hemi,skyMat,clouds,mountMats:mountMats.concat(jpMounts),M,head,stars,rain,rainSeed,stLights,jpLamp,jpFar,birds,glare,petals,meets,streams,overtake,LIVERY,cabUI};
  applyEnv(); resize();
}

/* ---------- 天氣與時段 ---------- */
const LOOKS={
  // Warm direct sun and cooler skylight separate shadowed details from the lit side.
  morning:{top:0x306eae,mid:0x80b7dd,hor:0xd9e5e6,sunK:[1,0.93,0.78],sunDir:[-0.72,0.55,-0.25],sunC:0xffebce,sunI:1.5,hs:0xcfe2f8,hg:0x666151,hI:0.72,fog:[0xd9e5e6,140,2300],mt:0xffffff,mtO:1,cl:0xffffff,clO:0.85,head:0,lamps:0,stars:false,rain:false},
  golden: {top:0x4a78b8,mid:0xf0c08a,hor:0xffd9a0,sunK:[1.45,1.0,0.6],sunDir:[0.8,0.26,-0.4],sunC:0xffc47d,sunI:1.51,hs:0xc8d3ea,hg:0x756154,hI:0.69,fog:[0xe8c9a2,300,3200],mt:0xc8b098,mtO:1,cl:0xffdcb0,clO:0.85,head:0.15,lamps:0.15,stars:false,rain:false,sea:0xffe6c8,seaO:0.95},
  dusk:   {top:0x3a5a8c,mid:0xc9a27a,hor:0xf1c48e,sunK:[1.3,0.75,0.4],sunDir:[0.86,0.12,-0.35],sunC:0xffb677,sunI:1.18,hs:0xafbfdf,hg:0x655363,hI:0.62,fog:[0xc4ab95,260,2800],mt:0xa89ca8,mtO:1,cl:0xffc9a0,clO:0.8,head:0.6,lamps:0.4,stars:false,rain:false},
  night:  {top:0x040914,mid:0x0b152a,hor:0x18243a,sunK:[0,0,0],sunDir:[0.31,0.225,-.93],sunC:0x9eb9ee,sunI:0.205,hs:0x6c84ac,hg:0x34374c,hI:0.3,fog:[0x14233d,50,980],mt:0x1a2335,mtO:1,cl:0x1d2638,clO:0.4,head:2.6,lamps:1.6,stars:true,rain:false},
  dawn0:  {top:0x0a1430,mid:0x1c2a52,hor:0x4a4a6a,sunK:[0.6,0.4,0.3],sunDir:[-0.62,-0.04,-0.78],sunC:0x8090c0,sunI:0.12,hs:0x3a4a70,hg:0x101418,hI:0.3,fog:[0x2a3350,120,1800],mt:0x3a4868,mtO:1,cl:0x404a70,clO:0.5,head:2.2,lamps:1.4,stars:true,rain:false,sea:0x6a7698,seaO:0.9},
  dawn1:  {top:0x3e6ab0,mid:0xe0a070,hor:0xffc890,sunK:[1.5,0.9,0.5],sunDir:[-0.62,0.1,-0.78],sunC:0xffbf82,sunI:1.25,hs:0xc2d0ed,hg:0x655462,hI:0.66,fog:[0xe9c2a0,300,3200],mt:0x9a8fb0,mtO:1,cl:0xffd0b0,clO:0.8,head:0.3,lamps:0.2,stars:false,rain:false,sea:0xfff0e0,seaO:0.95},
  clear:  {top:0x3d7fd0,mid:0x9cc4e8,hor:0xd6e6f0,sunK:[1,0.95,0.85],sunDir:[-0.5,0.7,-0.5],sunC:0xffefdc,sunI:1.44,hs:0xd0e2f7,hg:0x5c6352,hI:0.73,fog:[0xd6e3ea,250,3500],mt:0xffffff,mtO:1,cl:0xffffff,clO:0.9,head:0,lamps:0,stars:false,rain:false,sea:0xffffff,seaO:0.95},
  mist:   {top:0xb8c2c8,mid:0xc6ced2,hor:0xd2d8da,sunK:[0,0,0],sunDir:[-0.3,0.8,-0.3],sunC:0xeef2f4,sunI:0.35,hs:0xd8dee2,hg:0x50584a,hI:0.95,fog:[0xcfd5d8,15,260],mt:0xd0d6d8,mtO:0.1,cl:0xc8ced2,clO:1,head:0.8,lamps:0.3,stars:false,rain:false,sea:0xffffff,seaO:0.6},
  rain:   {top:0x6d7780,mid:0x8c959c,hor:0xa9b2b8,sunK:[0,0,0],sunDir:[-0.5,0.8,-0.2],sunC:0xdfe6ec,sunI:0.32,hs:0xc8d0d8,hg:0x4a5040,hI:0.9,fog:[0xa3acb2,30,650],mt:0x9aa4aa,mtO:0.25,cl:0x8d949a,clO:1,head:0.8,lamps:0.3,stars:false,rain:true},
};
function setEnv(key){
  ENV=ENVS[key]||ENVS[ROUTE.envs[0]]; buildSchedule(DIFF.timeK,TRAIN,ENV); BASE_CLOCK=ENV.clock; try{ localStorage.setItem('cabEnv_'+ROUTE.key,JSON.stringify(ENV.key)); }catch(e){}
  applyEnv(); drawFrame();
}
/* 兩組外觀之間插值（日出列車用：天色隨行車時間從藍調變成日出） */
const LCOLS=['top','mid','hor','sunC','hs','hg','mt','cl','sea'];
function lerpLook(a,b,k){
  const o={}, ca=new THREE.Color(), cb=new THREE.Color();
  for(const key in a){ const x=a[key], y=b[key]??x;
    if(LCOLS.includes(key)) o[key]=ca.setHex(x).lerp(cb.setHex(y),k).getHex();
    else if(key==='fog') o.fog=[ca.setHex(x[0]).lerp(cb.setHex(y[0]),k).getHex(), x[1]+(y[1]-x[1])*k, x[2]+(y[2]-x[2])*k];
    else if(Array.isArray(x)) o[key]=x.map((v,i)=>v+(y[i]-v)*k);
    else if(typeof x==='number') o[key]=x+(y-x)*k;
    else o[key]= k<0.5?x:y; }
  return o;
}
function dawnK(){
  const k=S.phase==='title'?0:S.phase==='end'?1:smooth(.05,.95,S.t/STATIONS.at(-1).arr);
  // The Zhushan trains reach the lookout before the sun clears the ridge,
  // including late arrivals. Keep the disc and lens flare for the lookout.
  return ZHAOPING_PASS!==null&&ENV.key==='dawn' ? .46*k : k;
}
function applyEnv(){
  if(!R3) return;
  const T=THREE, L= (ENV.key==='dawn'||ENV.key==='first') ? lerpLook(LOOKS.dawn0,LOOKS.dawn1,dawnK()) : ENV.key==='showers' ? lerpLook(AL?LOOKS.clear:LOOKS.morning,LOOKS.rain,cloudCover(S.t)) : LOOKS[ENV.key], u=R3.skyMat.uniforms, v3=h=>new T.Vector3(((h>>16)&255)/255,((h>>8)&255)/255,(h&255)/255);
  u.top.value=v3(L.top); u.mid.value=v3(L.mid); u.hor.value=v3(L.hor); u.sunK.value.set(...L.sunK);
  R3.SUNDIR.set(...L.sunDir); if(ROUTE.sunMap==='east') R3.SUNDIR.set(-R3.SUNDIR.z, R3.SUNDIR.y, R3.SUNDIR.x); if(ROUTE.sunFlip) R3.SUNDIR.set(-R3.SUNDIR.x, R3.SUNDIR.y, -R3.SUNDIR.z); if(JP) R3.SUNDIR.set(R3.SUNDIR.z, R3.SUNDIR.y, -R3.SUNDIR.x); R3.SUNDIR.normalize();
  R3.sun.color.setHex(L.sunC); R3.sun.intensity=L.sunI; R3.sun.castShadow=L.sunI>0.5;
  R3.hemi.color.setHex(L.hs); R3.hemi.groundColor.setHex(L.hg); R3.hemi.intensity=L.hI;
  R3.scene.fog.color.setHex(L.fog[0]); R3.scene.fog.near=L.fog[1]; R3.scene.fog.far=L.fog[2];
  if(ROUTE.metro){
    R3.hemi.intensity=Math.max(.62,L.hI);
    R3.scene.fog.near=120; R3.scene.fog.far=800;
    R3x.outdoor={sun:R3.sun.intensity,hemi:R3.hemi.intensity,color:R3.hemi.color.clone(),fog:R3.scene.fog.color.clone()};
  }
  R3.mountMats.forEach(m=>{ m.color.setHex(L.mt); m.transparent=L.mtO<1; m.opacity=L.mtO; m.needsUpdate=true; });
  R3.clouds.forEach(c=>{ c.material.color.setHex(L.cl); c.material.opacity=L.clO; });
  const wet=rainLevel();
  if(ENV.key==='showers')L.rain=ENV.rain;
  R3.head.intensity=L.head; R3.rain.visible=wet>0;
  R3.exteriorHead=L.head;
  R3.lowBeams=L.head>0||R3.atmosphere?.shade>.3;
  for(const light of R3.emuLights)light(R3.lowBeams);
  R3.windows.update(L.lamps,ROUTE.metro||KY||KK||AP||BULLET);
  R3.rain.geometry.setDrawRange(0,2*Math.round(R3.rainSeed.length/3*wet));
  if(wet===0)DROPS.length=0;
  if(ENV.key==='dawn'||ENV.key==='first'){ const k=dawnK(); R3.stars.visible=k<0.7; R3.stars.material.opacity=0.85*(1-k/0.7); } else { R3.stars.visible=L.stars; R3.stars.material.opacity=0.85; }
  R3x.alpine?.light(L);
  if(R3x.alpine&&ENV.key==='dawn'){
    const lookout=ZHAOPING_PASS!==null;
    R3.SUNDIR.set(.94,.024+(lookout ? .08 : .26)*dawnK(),-.39).normalize();
    if(lookout)u.sunK.value.multiplyScalar(.36);
    R3.hemi.intensity+=.22;
  }
  R3.exterior.weather(L,wet);
  if(R3.jpLamp) R3.jpLamp.visible=L.lamps>0.5;
  if(ROUTE.metro) for(const m of R3x.facades) m.emissive.setHex(L.lamps>.5?0xfff9f2:0);
  R3x.classic?.lighting(L.lamps>.5,L.lamps);
  R3x.valleyArt?.lighting(ENV.key,L);
  R3x.plainsArt?.lighting(ENV.key,L);
  if(R3.M.wheel) R3.M.wheel.emissive.setHex(L.lamps>0.5?0xff5fa8:0);
  if(R3.jpFar) R3.jpFar.forEach(m=>{ if(m.userData.base==null) m.userData.base=m.color.getHex(); m.color.setHex(m.userData.base).multiply(new T.Color(L.mt)); if(L.mtO<1) m.color.lerp(new T.Color(L.fog[0]),0.8); });
  if(R3.M.sea) R3.M.sea.color.setHex(ENV.key==='night'?0x223344:ENV.key==='dusk'?0xd8b8a0:ENV.key==='rain'?0x9aa4aa:0xffffff);
  const glow=L.lamps>0.5;
  R3.M.lampStrip.emissive.setHex(L.lamps>0?0xfff3d6:0); R3.M.lampStrip.emissiveIntensity=Math.min(1,L.lamps);
  R3.M.win.emissive.setHex(glow?0xffc873:0); R3.M.wall.emissive.setHex(glow?0xffffff:0);
  R3.M.steel.roughness=.28-.16*wet;
  R3.M.tile.roughness=.81-.45*wet;
  R3.M.tact.roughness=.76-.35*wet;
  R3.M.ballast.color.setHex(R3x.valleyArt?(L.rain?0x6f7e8a:0xbcb1a6):(L.rain?0x9a958c:0xffffff));
  R3x.tokyoArt?.lighting(ENV.key,L);
  R3x.coastArt?.lighting(ENV.key,L);
  R3x.tokyoWay?.lighting(L,wet);
  R3x.metroArt?.lighting(ENV.key,L);
  R3.exterior.lightChanged();
  document.body.dataset.env=ENV.key;
}
// 分享連結可指定本次發車的天色，但不改寫收件人的偏好，也不跳過解鎖條件。
{
  const allowed=k=>ROUTE.envs.includes(k)&&ENVS[k]&&(typeof envUnlocked!=='function'||envUnlocked(ENVS[k]));
  let k=new URLSearchParams(location.search).get('weather');
  if(!allowed(k)){
    try{ k=JSON.parse(localStorage.getItem('cabEnv_'+ROUTE.key)); }catch(e){}
  }
  if(allowed(k)){ ENV=ENVS[k]; buildSchedule(DIFF.timeK,TRAIN,ENV); BASE_CLOCK=ENV.clock; }
}

/* ---------- 擋風玻璃雨滴與雨刷 ---------- */
const DROPS=[]; const WIPE={ph:0, a:[Math.PI,Math.PI]};
function wiperAngle(ph){ const k=(1-Math.cos(ph))/2; return Math.PI-k*(Math.PI-0.25); }
function drawRain(dt){ railAtmosphere.rain(dt); }
const PUFFS=[]; let puffT=0;
function drawSteam(dt){
  const run=S.phase==='run' && !S.paused && !S.coachHold;
  if(run){ puffT-=dt; if(puffT<=0){ puffT= S.v>0.15 ? 1/(1.4+S.v*1.7)*2 : 0.9;
    const pow=Math.max(0,S.eff)/5; PUFFS.push({x:W*(0.5+(Math.random()-0.5)*0.03), y:H*0.3, r:H*(0.045+pow*0.03), a:0.55+pow*0.35, vx:(Math.random()-0.5)*W*0.05, vy:-H*(0.12+S.v*0.02)}); } }
  for(let i=PUFFS.length-1;i>=0;i--){ const p=PUFFS[i]; if(run){ p.x+=p.vx*dt; p.y+=p.vy*dt; p.r+=H*0.09*dt*(1+S.v*0.05); p.a-=dt*0.28; } if(p.a<=0 || p.y+p.r<0) PUFFS.splice(i,1); }
  fctx.save();
  for(const p of PUFFS){ const g=fctx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r); g.addColorStop(0,'rgba(235,235,232,'+p.a+')'); g.addColorStop(1,'rgba(220,220,215,0)'); fctx.fillStyle=g; fctx.fillRect(p.x-p.r,p.y-p.r,p.r*2,p.r*2); }
  fctx.restore();
}

// Three r149 compiles synchronously. Prime only materials in the selected
// camera's first frame, with the actual lights, fog and instancing flags.
// Compiling the whole scene also prepares every hidden station and train.
async function primeCabMaterials(paint){
  const {renderer,scene,cam}=R3,T=THREE;
  scene.updateMatrixWorld();
  const volume=new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  const batch=new T.Scene(),seen=new Set(),items=[],textures=new Set();
  batch.fog=scene.fog;
  batch.environment=scene.environment;
  scene.traverseVisible(obj=>{
    if(!obj.layers.test(cam.layers))return;
    if(obj.isLight){batch.children.push(obj);return;}
    if(!obj.material||!obj.geometry)return;
    if(obj.frustumCulled&&!(obj.isSprite?volume.intersectsSprite(obj):volume.intersectsObject(obj)))return;
    for(const mat of Array.isArray(obj.material)?obj.material:[obj.material]){
      if(!mat?.visible)continue;
      const key=mat.id+':'+!!obj.isInstancedMesh+':'+(obj.geometry.attributes.color?.itemSize||0);
      if(seen.has(key))continue;
      seen.add(key);
      // Borrow one mesh without reparenting it or traversing its descendants.
      const sample=Object.create(obj);
      sample.children=[];
      sample.material=mat;
      items.push(sample);
    }
  });
  const collect=t=>{
    if(t?.isTexture&&t.version&&t.image&&!t.isRenderTargetTexture)textures.add(t);
  };
  for(const [i,item] of items.entries()){
    const pause=paint(6,i/items.length);
    if(pause)await pause;
    batch.children.push(item);
    renderer.compile(batch,cam);
    batch.children.pop();
    const mat=item.material;
    for(const slot of ['map','normalMap','alphaMap','emissiveMap','roughnessMap','metalnessMap','bumpMap'])collect(mat[slot]);
    // Route shaders bind additional landscapes through onBeforeCompile.
    const uniforms=renderer.properties.get(mat).uniforms;
    if(uniforms)for(const u of Object.values(uniforms))collect(u?.value);
  }
  await paint(7);
  let i=0;
  for(const texture of textures){
    renderer.initTexture(texture);
    const pause=paint(7,++i/textures.size);
    if(pause)await pause;
  }
}

async function prepareFirstFrame(paint){
  // Set the camera and initialise passenger / film models once. No physics
  // step or duplicate render is needed while the loading panel is visible.
  positionView(0);
  try{
    await primeCabMaterials(paint);
  }catch(error){
    // A driver without texture preloading can still draw normally.
    console.warn('Using on-demand material loading',error);
    await paint(7);
  }
  await paint(8);
  drawView();
}

function render(dt){
  if(!R3||S.viewingSunrise)return;
  positionView(dt);
  drawView();
}
function positionView(dt){
  if(R3.pendingQuality){ R3.pendingQuality=false; resize(); }
  // Control handles follow input even while the simulation clock is frozen.
  const controlDt=dt;
  if(S.paused||S.coachHold)dt=0;
  const {cam,sky,signals,dispatchLamps,xings,cars}=R3;
  R3.exterior.beginFrame();
  R3x.highSpeed?.tick(S.pos);
  R3x.classic?.nearby(S.pos);
  R3x.localNearby?.(S.pos);
  R3x.valleyArt?.tick(S.pos,S.t);
  R3x.plainsArt?.tick(S.pos,S.t);
  const f=fr(S.pos), th=f.th, dx=f.dx, dz=f.dz, cx=f.x+f.rx*CAMX, cz=f.z+f.rz*CAMX;
  const viewSpeed=S.express?zeroTrain.sensorySpeed():S.v;
  const vibA=Math.min(1,S.v/18), bob=S.v>0.3?(Math.sin(S.t*31)*0.006+Math.sin(S.t*9.7)*0.012)*vibA:0;
  let jolt=0; for(const o of [0,2.1]){ const d=((S.pos-o)%25+25)%25; if(d<0.35) jolt+=(1-d/0.35)*0.012*vibA; }
  const cy=RT+CAMH+bob-jolt+f.y;
  cam.position.set(cx,cy,cz);
  R3x.yaw=(R3x.yaw||0)+((R3x.yawT||0)-(R3x.yaw||0))*Math.min(1,(dt||0.016)*3.5); const cyw=Math.cos(R3x.yaw), syw=Math.sin(R3x.yaw), lx=dx*cyw+f.rx*syw, lz=dz*cyw+f.rz*syw;
  cam.lookAt(cx+lx*20,cy-(S.tour?0.55:1.05)+(visElev(S.pos+20)-f.y)*cyw,cz+lz*20);
  cam.rotateZ((Math.sin(S.t*1.7)*0.002+Math.sin(S.t*0.6)*0.0015)*vibA + (TRAIN.tilt?bodyTilt(S.pos):-kAt(S.pos)*viewSpeed*viewSpeed*0.002));
  R3x.alpine?.move(f,S.t);
  sky.position.copy(cam.position); R3.stars.position.copy(cam.position);
  if(ENV.key==='dawn'||ENV.key==='first'||ENV.key==='showers'){ R3.envT=(R3.envT||0)+dt; if(R3.envT>0.3){ R3.envT=0; applyEnv(); } }
  R3x.tokyoArt?.tick(S.pos,S.t);
  R3x.coastArt?.tick(S.pos,S.t);
  R3x.tokyoWay?.tick(S.pos);
  R3x.metroArt?.tick(S.pos,S.t);
  const shade=typeof railAtmosphere!=='undefined'?railAtmosphere.exposure(dt):0;
  R3.windows.underground(shade);
  const dipped=R3.exteriorHead>0||shade>.3;
  if(dipped!==R3.lowBeams){
    R3.lowBeams=dipped;
    for(const light of R3.emuLights)light(dipped);
  }
  if(routeTubes)R3.head.intensity=R3.exteriorHead+(2.28-R3.exteriorHead)*shade;
  // fr() reuses a scratch frame. Moving scenery can overwrite it between camera and lights.
  if(R3.head.intensity>0){
    // A single cone represents the overlap of the paired lights. Aim at
    // the nearer rails on Tokyo's curves, with lamp height matched to the
    // fascia. The N700S projectors sit low on the shoulders of its nose.
    const tokyo=KY||KK,lower=TRAIN.key==='k209'||TRAIN.key==='k205';
    const height=!tokyo?1.4:BULLET?1.76:lower?1.45:KY||JR_CITY?3.39:3.21;
    // Give the two overlapping beams a broader apron in the exterior
    // shot; retain the long throw down the line from the driving seat.
    R3.head.angle=S.film?.61:R3x.tokyoWay?(JP?.254:.29):.24;
    R3.head.penumbra=S.film?.94:R3x.tokyoWay?(JP?.84:.79):.81;
    const f=fr(S.pos);
    // The paired projectors sit back from the tip of a long nose. Focus
    // their overlapping pool directly on the 3D bed, including on grades.
    const throwOffset=S.film?(THSR||BULLET?-3.8:-1.85):1.2;
    if(S.film)R3.head.intensity*=1.38;
    R3.head.position.set(f.x+dx*throwOffset,RT+height+f.y,f.z+dz*throwOffset);
    const g=fr(S.pos+(S.film?8:AL?24:tokyo?58:120));
    R3.head.target.position.set(g.x,g.y-.4,g.z);
    R3.head.target.updateMatrixWorld();
  }
  R3.leadCars.forEach((car,k)=>{
    const s=S.lead?S.lead.front-(k+.5)*R3.LIVERY.len:Infinity;
    car.visible=s>S.pos-150 && s<S.pos+1200 && s<END+150;
    if(car.visible) place(car,s,0,0);
  });
  // 對向列車
  const placeTrain=(cars,front)=>{ cars.forEach((g,k)=>{ const sc=front+(g.userData.center??(k+.5)*R3.LIVERY.len); g.visible=sc>S.pos-600 && sc<S.pos+1600; if(!g.visible)return;
    place(g,sc,loopLat(sc),0,Math.PI);
    if(VALLEY||isNorth||isLuodong||isSuao||ROUTE.metro){
      // Match the tangent of the diverging track at both bogies.
      g.rotation.order='YXZ';
      g.rotation.y-=Math.atan2(loopLat(sc+8)-loopLat(sc-8),16);
      g.rotation.x=-Math.atan2(visElev(sc+8)-visElev(sc-8),16);
    } }); };
  R3.meets.forEach(m=>{
    const st=STATIONS[m.st];
    // No boarding event at Minegahara. Wait until the rear clears the points.
    const initial=m.L.meet??(st.pos-(JP?46:15));
    if(JP&&S.pos<initial-110&&m.state!=='wait'){m.state='wait';m.front=initial;m.v=0;m.passed=false;}
    if(m.state==='wait'){
      const arrived=st&&S.boarded[m.st]!==undefined && S.t-S.boarded[m.st]>3;
      const passed=st ? S.pos>st.pos+25 || S.next>m.st+1 || S.phase==='end' : S.pos-TRAIN_LEN>m.L.s+45;
      if((arrived||passed) && S.phase!=='title'){ m.state='go'; if(typeof passToot==='function') passToot(); } }
    else if(m.state==='go'){ m.v=Math.min(13,m.v+0.75*dt); const prev=m.front; m.front-=m.v*dt;
      if(!m.passed && prev>S.pos-10 && m.front<=S.pos-10){ m.passed=true; }
      if(m.front<m.L.s-500) m.state='gone'; }
    if(S.phase==='title'){ m.state='wait'; m.front=initial; m.v=0; m.passed=false; }
    if(m.state==='gone'){ m.cars.forEach(g=>g.visible=false); return; }
    placeTrain(m.cars,m.front);
  });
  // 快特超車：車頭從後方 350 m 追上來，以約 100 km/h 從左邊開過去（我們停車 18 秒內通過）
  const OT=R3.overtake;
  if(OT){ const st=STATIONS[OT.idx];
    if(S.phase!=='run'){ OT.state='wait'; OT.cars.forEach(g=>g.visible=false); }
    else if(OT.state==='wait' && S.boarded[OT.idx]!==undefined && S.t-S.boarded[OT.idx]>4){ OT.state='go'; OT.front=st.pos-350; OT.v=28; OT.passed=false; }
    if(OT.state==='go'){ const prev=OT.front; OT.front+=OT.v*dt; if(!OT.passed && prev<S.pos && OT.front>=S.pos){ OT.passed=true; }
      OT.cars.forEach((g,k)=>{ const sc=OT.front-g.userData.center; g.visible=sc>S.pos-600 && sc<S.pos+1600; if(g.visible) place(g,sc,passLat(sc),0,0); });
      if(OT.front-OT.cars.at(-1).userData.center-OT.cars[0].userData.center>S.pos+1600) { OT.state='done'; OT.cars.forEach(g=>g.visible=false); } } }
  R3.streams.forEach((t,i)=>{
    if(OT && OT.state==='go'){ t.cars.forEach(g=>g.visible=false); t.front=1e9; t.wait=20; return; }
    if(S.phase!=='run'){ t.cars.forEach(g=>g.visible=false); t.front=1e9; t.wait=i*70+12; R3.lastSpawn=-999; return; }
    // 對向車一次只來一班，而且兩班之間至少隔 60 秒
    if(t.front>S.pos+5000 || t.front<S.pos-700){ t.wait-=dt; const other=R3.streams.some(o=>o!==t && o.front<S.pos+2200 && o.front>S.pos-700); const gapOK=S.t-(R3.lastSpawn??-999)>60;
      // Don't dispatch a train into a stacked station or another line's
      // platform. Reserve the full visible approach before the train spawns.
      const clear=!ROUTE.metro||!R3x.metroWay.closed.some(([a,b])=>a<S.pos+1900+TRAIN_LEN&&b>S.pos-320);
      if(t.wait<=0 && !other && gapOK && clear){ t.front=S.pos+1500+Math.random()*400; t.v=17; t.passed=false; R3.lastSpawn=S.t; } else { t.cars.forEach(g=>g.visible=false); return; } }
    if(ROUTE.metro&&R3x.metroWay.closed.some(([a,b])=>a<t.front+TRAIN_LEN&&b>t.front-2)){
      t.cars.forEach(g=>g.visible=false);t.front=1e9;t.wait=25;return;
    }
    // 接近對面月台時減速（看起來像要進站）
    let target=19; for(const st of STATIONS){ const d=t.front-(st.pos-PL+20); if(d>-40 && d<220) target=Math.min(target,Math.max(8,d*0.08+8)); }
    t.v+=(target-t.v)*Math.min(1,dt*0.6); const prev=t.front; t.front-=t.v*dt;
    if(!t.passed && prev>S.pos-10 && t.front<=S.pos-10){ t.passed=true; }
    if(t.front<S.pos-700){ t.wait=25+Math.random()*30; }
    placeTrain(t.cars,t.front);
  });
  // Keep the instruments at the base of the windscreen across aspect ratios.
  const viewFactor=Math.tan(cam.fov*Math.PI/360)/Math.tan(Math.PI/9);
  const showCab=!((typeof OG_MODE!=='undefined' && OG_MODE) || window.__snap || S.passenger || (S.tour&&!S.atoCab) || S.film);
  R3.cabUI.group.visible=showCab&&!isN700ST();
  R3.stModel?.cab(showCab&&isN700ST(),controlDt,viewFactor);
  if(R3.cabUI.group.visible)R3.cabUI.update(controlDt,viewFactor);
  if(showCab&&typeof liftCab==='function')liftCab(cam);
  // 鳥群飛行與拍翅
  R3.birds.forEach(g=>{ const u=g.userData; g.position.x+=u.vx*dt; g.position.z+=u.vz*dt; g.rotation.y=Math.atan2(u.vx,u.vz); u.ph+=dt*7; g.children.forEach((l,k)=>{ l.scale.y=0.4+Math.abs(Math.sin(u.ph+k*0.6)); }); });
  // 太陽光暈：只在太陽夠亮、在地平線上時出現
  { const sunUp=R3.SUNDIR.y>-0.02 && R3.sun.intensity>0.6; R3.glare.visible=sunUp; if(sunUp){ R3.glare.position.copy(cam.position).addScaledVector(R3.SUNDIR,5000); R3.glare.material.color.copy(R3.sun.color); } }
  // 櫻花瓣：只在阿里山車站附近飄
  if(R3.petals){ let near=false; for(const st of STATIONS){ if(Math.abs(S.pos-st.pos+PL*0.4)<PL*0.8+60) near=true; } R3.petals.visible=near && ENV.key!=='mist';
    if(R3.petals.visible){ const P=R3.petals.geometry.attributes.position.array; for(let i=0;i<P.length;i+=3){ P[i+1]-=dt*0.9; P[i]+=Math.sin(S.t*1.3+i)*dt*0.6; P[i+2]+=viewSpeed*dt*0.6; if(P[i+1]<-4||P[i+2]>-1){ P[i]=(Math.random()-0.5)*30; P[i+1]=8+Math.random()*4; P[i+2]=-2-Math.random()*30; } } R3.petals.geometry.attributes.position.needsUpdate=true; } }
  if(HANEDA||AP||THSR||routeTubes){
    const inside=THSR?R3x.highSpeed.inside(S.pos):routeTubes?railTunnel(S.pos):HANEDA?airportTunnel(S.pos):S.pos>=4580;
    // The open arches extend beyond the fabric. Shelter the cab and seats
    // only under the covered section, never the exterior film cameras.
    const sheltered=isSuao&&S.pos>4815&&S.pos<4965&&!S.film;
    R3.rain.visible=!!ENV.rain&&!inside&&!sheltered;
    if(inside||sheltered)R3.glare.visible=false;
  }
  if(ROUTE.metro){
    const inside=metroExposure(S.pos);
    R3x.showNearby(S.pos,fr(S.pos),inside);
    R3.rain.visible=!!ENV.rain&&!inside;
    if(inside) R3.glare.visible=false;
  }
  if(!R3.rain.visible&&DROPS.length)DROPS.length=0;
  if(R3.rain.visible){ const P=R3.rain.geometry.attributes.position.array, Sd=R3.rainSeed, fall=13*dt, rush=viewSpeed*dt;
    // Shorter rain exposure at express speed prevents centre-spanning streaks.
    const exposure=S.express?1-.78*smooth(10,43,viewSpeed):1;
    const drop=.55*exposure,trail=(.06+viewSpeed*.03)*exposure;
    R3.rain.material.opacity=.35*Math.sqrt(exposure);
    for(let i=0;i<Sd.length/3;i++){ let y=Sd[i*3+1]-fall, z=Sd[i*3+2]+rush; if(y<-8||z>-1.5){ y=14; z=-6-Math.random()*44; Sd[i*3]=(Math.random()-0.5)*36; } Sd[i*3+1]=y; Sd[i*3+2]=z;
      const x=Sd[i*3], k=i*6; P[k]=x; P[k+1]=y; P[k+2]=z; P[k+3]=x; P[k+4]=y+drop; P[k+5]=z-trail; }
    R3.rain.geometry.attributes.position.needsUpdate=true; }
  const steam=TRAIN.sound==='steam';
  if(!S.passenger && (R3.rain.visible || steam)){ drawFrame(); if(R3.rain.visible) drawRain(dt); if(steam) drawSteam(dt); R3.fxDirty=true; }
  else if(R3.fxDirty || DROPS.length){ DROPS.length=0; PUFFS.length=0; drawFrame(); R3.fxDirty=false; }
  if(S.express&&!S.passenger&&!S.film&&zeroTrain.fxLevel()>.015){
    if(!R3.fxDirty)drawFrame();
    zeroSky.draw(fctx,W,H,zeroTrain.fxLevel());
    R3.fxDirty=true;
  }
  R3.exterior.align(shade);

  signals.forEach((sig,i)=>{
    const aspect=blockAspect(i);
    if(sig.aspect===aspect) return;
    sig.aspect=aspect;
    for(const k of ['G','Y','R']){
      const on=aspect===k;
      sig.lamps[k].m.material.color.setHex(on?sig.lamps[k].col:0x2b2f30);
      sig.glows[k].visible=on;
    }
  });
  for(const {lamp,glow,i} of dispatchLamps){
    glow.visible=i===S.next-1 && dispatchLit();
    lamp.material.color.setHex(glow.visible?0xe0ffcc:0x263536);
  }

  const blink=Math.floor(S.t*2.6)%2;
  xings.forEach(X=>{
    const active=R3.updateBarrier?R3.updateBarrier(X,S.t,S.pos,TRAIN_LEN,S.lead,S.express)
      :S.express||S.pos>X.c-450&&S.pos<X.c+TRAIN_LEN+5;
    if(!R3.updateBarrier){
      if(S.express||(JP||TRA_LINE)&&active&&S.pos>X.c-120)X.ang=0;
      X.ang+=((active?0:1.45)-X.ang)*Math.min(1,dt*1.6);
    }
    X.gates.forEach(p=>{ p.rotation.z=X.ang; });
    X.lamps.forEach((L,k)=>{ const on=active && (k%2)===blink; L.m.material.color.setHex(on?0xff3a2a:0x4a1c18); L.gl.visible=on; });
    X.car.visible=active;
  });

  cars.forEach(c=>{
    c.s=(c.s+c.dir*c.v*dt+c.max)%c.max;
    const s=c.s, lateral=AP?R3x.classic.freeway(s):KY?-49:0;
    const turn=AP?-Math.atan((R3x.classic.freeway(s+2)-R3x.classic.freeway(s-2))/4):0;
    c.g.visible=JP?(s>480&&s<900)||(s>1430&&s<2630):TS?s>2710:AP||KY||s>8770&&s<15080;
    place(c.g,s,lateral+c.lat,AP?-8.76-elevAt(s):KY?-4.56:.06,turn+(c.dir>0?0:Math.PI));
  });

  if(AP){ const k=smooth(4570,4660,S.pos); if(k>0.5) R3.rain.visible=false;
    const Lx=R3x.lander; if(Lx){ const ph=((S.t||0)+20)%75/75, fw=Lx.fw0+(Lx.fw1-Lx.fw0)*ph, td=0.62; const alt=ph<td?Math.max(0,260*(1-ph/td)):0;
      const F=Lx.F; Lx.g.position.set(F.x+F.rx*Lx.lat+F.dx*fw, Lx.PY+alt, F.z+F.rz*Lx.lat+F.dz*fw); Lx.g.rotation.set(ph<td?-0.05:0, -F.th, 0); Lx.light.visible=ph<td+0.1; } }
  if(typeof driveRender==='function') driveRender(dt);
  if(!S.express && typeof eggTick==='function') eggTick(dt);
  passengerCamera(dt);
  window.metroBoarding?.frame();
  if(S.film)scenic.view(dt);
  R3.nearTrack?.(cam.position,S.pos,S.v>95,R3.atmosphere?.under?0:rainLevel());
  if(typeof railAtmosphere!=='undefined')railAtmosphere.tick();
}
function drawView(){
  const {renderer,scene,cam}=R3;
  const throughGlass=S.express&&!S.passenger&&!S.film;
  const wave=throughGlass?zeroTrain.wavePhase():-1;
  const level=throughGlass?zeroTrain.fxLevel?.()||0:0;
  const {blitMat,blitScene,blitCam,rt}=R3, uniforms=blitMat.uniforms;
  uniforms.wave.value=wave;
  // Ramp the shutter with acceleration. Log spacing keeps 10× useful while
  // reserving the longest exposures for 500× and 1000×.
  uniforms.shutter.value=level>.012?smooth(.012,.96,level)*(.49+.17*Math.log10(clamp(S.multiplier,10,1000))):0;
  const glass=wave>=0||uniforms.shutter.value>.003;
  if(glass){
    const projection=cam.projectionMatrix.elements;
    uniforms.focus.value.set(.5-clamp(.5*projection[0]*Math.tan(R3x.yaw||0),-.13,.13),
      .5+projection[5]*(S.tour?.55:1.05)/40);
  }
  if(MODE==='hq'){
    renderer.setRenderTarget(null);renderer.render(scene,cam);
    // Reuse a single display-encoded copy. Normal and reduced-motion runs
    // never allocate it or make an extra draw call.
    // At a .6 m near plane, NDC z=.4 puts the quad at 2 m, just behind
    // the cab and N700ST desk. Keep nearby tunnel walls in the exposure.
    if(glass){
      // Keep the lower cab out of the GPU copy, including on high-DPI phones.
      const {width,height:full}=renderer.domElement;
      const skip=Math.floor(full*.27),height=full-skip;
      uniforms.crop.value=full/height;
      if(R3.pressure?.image.width!==width || R3.pressure.image.height!==height){
        R3.pressure?.dispose();
        R3.pressure=new THREE.FramebufferTexture(width,height,THREE.RGBAFormat);
        R3.pressure.minFilter=R3.pressure.magFilter=THREE.LinearFilter;
      }
      R3.copyOrigin||=new THREE.Vector2();
      renderer.copyFramebufferToTexture(R3.copyOrigin.set(0,skip),R3.pressure);
      uniforms.tDiffuse.value=R3.pressure;
      uniforms.levels.value=0;
      blitMat.depthTest=true;
      renderer.autoClear=false;
      try{renderer.render(blitScene,blitCam);}
      finally{renderer.autoClear=true;blitMat.depthTest=false;}
    }
  }else{
    uniforms.crop.value=1;
    uniforms.levels.value=MODE==='chunky'?5:7;
    uniforms.tDiffuse.value=rt.texture;
    uniforms.depthMap.value=rt.depthTexture;
    renderer.setRenderTarget(rt);renderer.render(scene,cam);
    renderer.setRenderTarget(null);renderer.render(blitScene,blitCam);
  }
  if(R3.pressure && (!glass || MODE!=='hq')){
    R3.pressure.dispose();R3.pressure=null;uniforms.tDiffuse.value=rt.texture;
  }
  if(R3.onFirstFrame){R3.onFirstFrame();R3.onFirstFrame=null;}
}

