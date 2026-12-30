import { positionAt } from './line.mjs';
// Pixel coordinates of live/relief.webp, baked from zoom-9 Web Mercator tiles
// (tools/live_relief.cjs). Draw all edges from /live, even off the chosen route.
export const project = ([lon, lat]) => [
  ((lon + 180) / 360 * 512 - 426) * 256,
  ((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) * 256 - 218) * 256
];
const colors = {tra:'#4f8fe6', thsr:'#f08a2e', trtc:'#17967f'};
// Match /live's station labels and rail casings. Keep the selected trip amber.
const palettes = {
  dark: {
    relief:'#11191766', waterText:'#7790a3', halo:'#0c1016', city:'#f1f3f6', town:'#c2c9d3',
    tra:'#7d8898', station:'#10141b', ring:'#d7dde6', route:'#ffb23e', end:'#ffc46b',
    accentInk:'#1d1405', scale:'#a3adbc'
  },
  light: {
    relief:'#fffde2cf', waterText:'#56778a', halo:'#fbf9f4', city:'#1a1f26', town:'#39414b',
    tra:'#3a414c', station:'#ffffff', ring:'#3a414c', route:'#ee9b20', end:'#9a4f00',
    accentInk:'#1d1405', scale:'#535b66'
  }
};
const hubs = ['1000','7000','3300','4400','6000','1210','7190','4080','4220','0900','1080','3160','3360','5000','6110','5120','7360','7160','1250','4340'];
const east = new Set(['7000','6000','7190','0900','6110','7360','7160','5000']);
const clamp = (a,b,v) => Math.max(a,Math.min(b,v));
const distance = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
const font = 'system-ui,"PingFang TC","Noto Sans TC",sans-serif';

export function trackLines(net, Path=Path2D) {
  const layers = [];
  for (const sys of ['tra','thsr','trtc']) {
    const {V,E,C} = net.sys[sys], nodes = V.map(project), paths = new Map();
    for (let i=0;i<E.length;i+=2) {
      const line = C?.[i/2];
      if (!paths.has(line)) paths.set(line, new Path());
      const path = paths.get(line);
      path.moveTo(...nodes[E[i]]);
      path.lineTo(...nodes[E[i+1]]);
    }
    for (const [line,path] of paths) layers.push({sys,path,color:net.metro.colors[line] || colors[sys]});
  }
  return layers;
}

function circle(ctx,x,y,r,fill,stroke,width=1.5) {
  ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);
  ctx.fillStyle=fill;ctx.fill();
  if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke();}
}

export function makeMap(canvas,net,graph,relief,onPick,onPan) {
  const ctx=canvas.getContext('2d'), layers=trackLines(net);
  const palette=()=>document.documentElement?.dataset?.theme==='light'?palettes.light:palettes.dark;
  let theme=palette();
  const base=document.createElement('canvas'), bg=base.getContext('2d');
  const stops=Object.keys(colors).flatMap(sys=>graph.stations(sys).map(st=>({
    ...st,sys,point:project([st.lon,st.lat]),rank:sys==='tra'?hubs.indexOf(st.id):-1
  })));
  let w=0,h=0,dpr=1,cx=520,cy=875,scale=1,fit=1;
  let shown=true,selected,route,dirty=true,frame=0,follow=false,markerHits=[],hits=[],trainList=[];
  const point=([x,y])=>[(x-cx)*scale+w/2,(y-cy)*scale+h/2];
  const anchor=([x,y])=>[cx+(x-w/2)/scale,cy+(y-h/2)/scale];
  const place=(p,pixel,s)=>{
    scale=clamp(fit*.82,Math.max(fit*150,30),s);
    cx=clamp(90,950,p[0]-(pixel[0]-w/2)/scale);
    cy=clamp(150,1650,p[1]-(pixel[1]-h/2)/scale);
    dirty=true;wake();
  };
  function fitAll() {
    stopFollow();
    place([520,875],[w/2,h/2+4],fit);
  }
  function fitPath(path) {
    if(!path)return;
    stopFollow();
    const points=path.points.map(project),xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
    const x=Math.min(...xs),y=Math.min(...ys),rx=Math.max(...xs)-x,ry=Math.max(...ys)-y;
    place([x+rx/2,y+ry/2],[w/2,h/2+8],Math.min((w-130)/Math.max(1,rx),(h-130)/Math.max(1,ry),18));
  }
  function resize(){
    const oldFit=fit;
    w=canvas.clientWidth;h=canvas.clientHeight;dpr=Math.min(2,window.devicePixelRatio||1);
    if(!w||!h)return;
    base.width=canvas.width=Math.round(w*dpr);
    base.height=canvas.height=Math.round(h*dpr);
    fit=Math.max(.045,Math.min((w-50)/860,(h-54)/1440));
    if(!follow&&scale===oldFit)fitAll();
    else place([cx,cy],[w/2,h/2],scale*fit/oldFit);
  }
  function background(){
    dirty=false;
    bg.setTransform(dpr,0,0,dpr,0,0);
    bg.clearRect(0,0,w,h);
    const [ox,oy]=point([0,0]);
    if(relief.naturalWidth){
      bg.save();
      bg.globalAlpha=clamp(.065,.95,1.4/scale**1.3);
      bg.drawImage(relief,ox,oy,1024*scale,1792*scale);bg.globalAlpha=1;
      // Tint only the relief, leaving the sea transparent for the CSS background.
      bg.globalCompositeOperation='source-atop';
      bg.fillStyle=theme.relief;bg.fillRect(0,0,w,h);
      bg.restore();
    }
    const zoom=scale/fit;
    if(zoom<1.65 && w>550){
      bg.font='600 12px '+font;bg.fillStyle=theme.waterText;bg.textAlign='center';
      for(const [lon,lat,text] of [[119.98,24.04,'臺 灣 海 峽'],[121.88,23.16,'太 平 洋']]){
        const [x,y]=point(project([lon,lat]));
        if(x>48&&x<w-48)bg.fillText(text,x,y);
      }
    }
    bg.save();
    bg.translate(ox,oy);bg.scale(scale,scale);
    bg.lineCap=bg.lineJoin='round';
    for(const {sys,path,color} of layers){
      const width=(sys==='trtc'&&scale<1 ? .95 : sys==='thsr'?2.4:1.9)+Math.min(2,scale*.25);
      bg.strokeStyle=theme.halo;bg.lineWidth=(width+1.6)/scale;bg.stroke(path);
      bg.strokeStyle=sys==='tra'?theme.tra:color;bg.lineWidth=width/scale;bg.stroke(path);
    }
    if(route){
      bg.lineWidth=6/scale;bg.strokeStyle=theme.halo;bg.stroke(route);
      bg.strokeStyle=theme.route;bg.lineWidth=3.4/scale;bg.stroke(route);
    }
    bg.restore();
    hits=[];
    const boxes=[];
    const priority=st=>{
      if(st.sys===selected?.sys){
        if(st.id===selected.from)return -3;
        if(st.id===selected.to)return -2;
      }
      return st.rank>=0?st.rank:st.sys===selected?.sys?50:60;
    };
    const visible=stops.filter(st=>{
      const [x,y]=point(st.point);
      return x>=-9&&y>=-9&&x<w+9&&y<h+9;
    }).sort((a,b)=>priority(a)-priority(b));
    const marks=[];
    for(const st of visible){
      const rank=priority(st),end=rank<0,main=rank<(zoom<1.4?9:20);
      const [x,y]=point(st.point);
      const detail=scale>=1.6||zoom>5;
      if(!main&&!detail&&st.sys!=='thsr')continue;
      const color=end?theme.route:st.sys==='tra'?theme.ring:
        st.sys==='trtc'?net.metro.colors[st.id.match(/^[A-Z]+/)[0]]:colors[st.sys];
      marks.push({x,y,main,end,color,small:st.sys==='trtc'&&scale<4&&selected?.sys!=='trtc'});
      hits.push({point:[x,y],st});
      if(!main&&!detail)continue;
      if(!main && st.sys==='trtc' && scale<4 && selected?.sys!=='trtc')continue;
      const label=st.name.replace('臺','台');
      // Transfer stations share a name and often have separate vertices.
      if(boxes.some(b=>b.label===label&&Math.hypot(b.x-x,b.y-y)<46))continue;
      const size=main?(h<530?12:14):(h<530?11:12);
      bg.font=(main?'600 ':'500 ')+size+'px '+font;
      const sizeX=bg.measureText(label).width;
      const offset=end?13:9;
      const right=st.sys==='tra'?east.has(st.id):st.lon>121.4;
      const prefer=st.id==='1000'&&st.sys==='tra'?'top':right?'right':'left';
      const positions={left:[x-offset-sizeX,y],right:[x+offset,y],top:[x-sizeX/2,y-offset-10],bottom:[x-sizeX/2,y+offset+10]};
      for(const side of [prefer,'right','left','top','bottom']){
        const [l,m]=positions[side],r=l+sizeX;
        if(l<4||r>w-4||m<11||m>h-19||(l<(w<550?165:215)&&m<55)||(r>w-66&&m>h-210))continue;
        if(boxes.some(b=>l<b.r+9&&r>b.l-9&&Math.abs(m-b.m)<size+6))continue;
        boxes.push({x,y,l,r,m,st,label,size,end,main});
        break;
      }
    }
    for(const {x,y,main,end,color,small} of marks.reverse()){
      if(small){circle(bg,x,y,1.2,color);continue;}
      if(end)circle(bg,x,y,10,theme.halo);
      circle(bg,x,y,end?5:main?3.5:scale<1?2:2.7,theme.station,color,end?2.7:1.5);
    }
    bg.textBaseline='middle';bg.textAlign='left';bg.lineJoin='round';
    for(const {l,r,m,st,label,size,end,main} of boxes){
      bg.font=(main?'600 ':'500 ')+size+'px '+font;
      bg.lineWidth=4;bg.strokeStyle=theme.halo;bg.strokeText(label,l,m);
      bg.fillStyle=end?theme.end:main?theme.city:theme.town;bg.fillText(label,l,m);
      hits.push({point:[(l+r)/2,m],st,box:[l-3,m-9,r+3,m+9]});
    }
    // Scale bar at the centre latitude of the island.
    if(w>460&&h>360){
      const kmPx=scale*3.58;
      const km=[.1,.2,.5,1,2,5,10,20,50,100,200].filter(k=>k*kmPx<95).pop()||.1;
      const y=h-30;
      bg.strokeStyle=theme.scale;bg.lineWidth=1;bg.beginPath();bg.moveTo(18,y-4);bg.lineTo(18,y);bg.lineTo(18+km*kmPx,y);bg.lineTo(18+km*kmPx,y-4);bg.stroke();
      bg.fillStyle=theme.scale;bg.font='11px '+font;bg.fillText(km+' km',18,y-13);
    }
  }
  function paint(now){
    frame=0;
    const markers=trainList.map(t=>{
      // Interpolate between server snapshots. Never run an independent train.
      return {t,coord:project(t.path.at(positionAt(t,now)))};
    });
    const current=markers.find(m=>m.t.id===follow);
    if(current&&distance(current.coord,[cx,cy])*scale>.75){
      [cx,cy]=current.coord;dirty=true;
    }
    if(dirty)background();
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(base,0,0);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    markerHits=[];
    for(const {t,coord} of markers.sort((a,b)=>Number(a.t.id===selected?.id)-Number(b.t.id===selected?.id))){
      const [x,y]=point(coord);
      if(x<-100||x>w+100||y<-20||y>h+70)continue;
      const active=t.id===selected?.id;
      const color=active?theme.route:colors[t.sys];
      const label=t.name+' · '+(1+t.riders.length)+' 人';
      ctx.font='600 12px '+font;
      const width=ctx.measureText(label).width+22;
      const l=clamp(4,w-width-4,x-width/2);
      let top=y<50?y+12:y-40;
      for(let i=0;i<3&&markerHits.some(m=>m.box[0]<l+width&&l<m.box[2]&&Math.abs(m.box[1]-top)<28);i++)top+=top>80?-30:30;
      ctx.strokeStyle=color;ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(l+width/2,top+13);ctx.stroke();
      circle(ctx,x,y,9,theme.station,color,2.5);
      ctx.save();ctx.translate(x,y);
      ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(-4.7,-5.5,9.4,10,2);ctx.fill();
      ctx.fillStyle=theme.station;ctx.fillRect(-3,-4,6,4);
      for(const dx of [-2.5,2.5])circle(ctx,dx,2,.95,theme.station);
      ctx.restore();
      ctx.fillStyle=active?theme.route:theme.halo;ctx.beginPath();ctx.roundRect(l,top,width,26,9);ctx.fill();ctx.stroke();
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=active?theme.accentInk:theme.city;ctx.fillText(label,l+width/2,top+13);
      markerHits.unshift({point:[x,y],box:[l,top,l+width,top+26],train:t});
    }
    if(trainList.some(t=>now<t.received+520&&t.start!==t.pos))wake();
  }
  function wake(){if(shown&&!frame)frame=requestAnimationFrame(paint);}
  function hit(p){
    const inside=({box:b})=>b&&p[0]>=b[0]&&p[1]>=b[1]&&p[0]<=b[2]&&p[1]<=b[3];
    return markerHits.find(m=>inside(m)||distance(m.point,p)<16)||hits.find(inside)||
      hits.filter(m=>!m.box&&distance(m.point,p)<13).sort((a,b)=>distance(a.point,p)-distance(b.point,p))[0];
  }
  function stopFollow(){follow=false;onPan();}
  function zoom(mult,at=[w/2,h/2]){
    if(follow)at=[w/2,h/2];
    place(anchor(at),at,scale*mult);
  }
  const pointers=new Map();
  let down=null,gesture=null;
  const pixel=e=>{const box=canvas.getBoundingClientRect();return [e.clientX-box.left,e.clientY-box.top];};
  function startGesture(){
    if(!pointers.size){gesture=null;return;}
    const [a,b=a]=pointers.values();
    gesture={world:anchor([(a[0]+b[0])/2,(a[1]+b[1])/2]),span:Math.max(1,distance(a,b)),scale};
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,pixel(e));
    down=pointers.size===1?pixel(e):null;startGesture();
  });
  canvas.addEventListener('pointermove',e=>{
    const p=pixel(e);
    if(!pointers.has(e.pointerId)){canvas.style.cursor=hit(p)?'pointer':'grab';return;}
    if(down&&distance(down,p)<5)return;
    down=null;stopFollow();pointers.set(e.pointerId,p);
    const [a,b=a]=pointers.values();
    place(gesture.world,[(a[0]+b[0])/2,(a[1]+b[1])/2],gesture.scale*Math.max(1,distance(a,b))/gesture.span);
  });
  function release(e){
    if(!pointers.delete(e.pointerId))return;
    if(down&&e.type==='pointerup')onPick(hit(pixel(e)));
    down=null;startGesture();
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,release);
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();zoom(Math.exp(-clamp(-.55,.55,e.deltaY*.002)),pixel(e));
  },{passive:false});
  canvas.ondblclick=e=>zoom(2,pixel(e));
  canvas.onkeydown=e=>{
    const arrow={ArrowUp:[0,60],ArrowDown:[0,-60],ArrowLeft:[60,0],ArrowRight:[-60,0]}[e.key];
    if(arrow){stopFollow();place([cx,cy],[w/2+arrow[0],h/2+arrow[1]],scale);}
    else if(e.key==='Home')fitAll();
    else if(['+','=','-'].includes(e.key))zoom(e.key==='-'?1/1.6:1.6);
    else return;
    e.preventDefault();
  };
  relief.onload=()=>{dirty=true;wake();};
  window.addEventListener?.('rail-theme',()=>{theme=palette();dirty=true;wake();});
  new ResizeObserver(resize).observe(canvas);
  resize();
  return {
    fitAll,fitPath,zoom,
    visible(on){shown=on;if(on)wake();},
    show(trip){
      selected=trip;
      route=null;
      if(trip?.path){
        route=new Path2D();
        trip.path.points.forEach((p,i)=>route[i?'lineTo':'moveTo'](...project(p)));
      }
      dirty=true;wake();
    },
    trains(list){trainList=list;wake();},
    follow(id){
      if(!id){stopFollow();return;}
      follow=id;
      const t=trainList.find(v=>v.id===id);
      if(t)place(project(t.path.at(t.pos)),[w/2,h/2],Math.max(scale,Math.min(8,fit*(t.sys==='trtc'?22:5))));
    }
  };
}
