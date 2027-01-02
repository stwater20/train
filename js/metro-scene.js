/* The cab stays on x=0. The outer tracks size the civil works, independently
   of which of the intermediate tracks is used by a returning train. */
'use strict';
function metroTrackPlan(S0,S1){
  // Section drawings measure positive distances to the left. All routes,
  // including the light railways, now use the right-hand running track.
  const lines=[],closed=[],splits=[],rows=[],special=[],stacked=[];
  let left=-LOOP_LAT,right=LOOP_LAT;
  for(const st of STATIONS){
    const a=st.pos-PL+21,b=st.pos+29;
    const tracks=st.tracks?st.tracks.map(x=>-x):[0,Math.abs(metroReturnTrack(st.pos))];
    const near=Math.min(...tracks),far=Math.max(...tracks);
    // At a same-direction interchange the adjacent rails belong to a
    // different service. Keep the rails, but never send our train down them.
    const through=st.returnX==null?far:-st.returnX;
    const blend=s=>1-smooth(0,140,Math.max(a-s,s-b,0));
    rows.push({a,b,near,far,through,blend,stack:/^Y1[234]$/.test(st.code)?(st.level==='5F'?-8.15:8.15):0});
    if(st.returnX===null)closed.push([a-140,b+140]);
    left=Math.min(left,-far);
    right=Math.max(right,-near);
    for(const x of tracks){
      if(!x||x===through)continue;
      // Pick the nearer stem. Ordered targets stay ordered throughout
      // the fan, even when both islands sit on one side of the cab.
      const from=through&&x>through/2?LOOP_LAT:0;
      const branch=from?through:0;
      const lat=s=>-from-(x-from)*blend(s);
      const reserved=s=>Math.abs(x-branch)*blend(s);
      const side=Math.sign(branch-x);
      let clearance=0;
      while(clearance<140&&reserved(a-140+clearance)<3.32)clearance++;
      lines.push({s:a-140,e:b+140,lat,reserved,side,clearance});
      if(side===(from?-1:1)){
        special.push({s:a-140,e:a-140+clearance,from},{s:b+140-clearance,e:b+140,from});
      }
    }
  }
  // Where the two directions stack, the second bore peels away behind
  // a dividing wall. Never join it to our running rail or run it through
  // a platform. Keep only the active track between successive such stops.
  let start=S0;
  for(let i=0;i<rows.length;i++){
    if(rows[i].far)continue;
    const first=rows[i];
    while(i+1<rows.length&&!rows[i+1].far)i++;
    const last=rows[i];
    const run=first.stack?351:64;
    const from=first===rows[0]?S0:first.a-run;
    const to=i===rows.length-1?S1:last.b+run;
    if(first.stack){
      // First separate laterally, then gain vertical clearance before
      // turning back over the other running line in the stacked section.
      const edge=s=>Math.min(from===S0?Infinity:s-from,to===S1?Infinity:to-s);
      const lat=s=>-(LOOP_LAT+3.46*smooth(0,86,edge(s)))*(1-smooth(224,351,edge(s)));
      const rise=s=>first.stack*smooth(70,266,edge(s));
      stacked.push({from,to,lat,rise,edge});
      closed.push([from,to]);
    }
    if(from>S0){
      lines.push({s:start,e:from,lat:returnLat,side:-1});
      if(!first.stack)splits.push({s:from,d:1});
    }
    if(to<S1&&!first.stack)splits.push({s:to,d:-1});
    start=to;
  }
  if(start<S1)lines.push({s:start,e:S1,lat:returnLat,side:-1});
  // Ribbon vertices arrive in longitudinal order, then rewind for the next
  // face. Cache the row so the long lines need no full station scan per point.
  let index=0;
  function row(s){
    while(index&&s<rows[index].a-140)index--;
    while(index+1<rows.length&&s>=rows[index+1].a-140)index++;
    return rows[index];
  }
  function farEdge(s,through=false){
    const r=row(s);
    if(stacked.length){
      const bridge=stacked[0],d=bridge.edge(s);
      if(d>=0)return -bridge.lat(s)*(1-smooth(8,125,d));
      if(r.stack)return LOOP_LAT;
    }
    if(!r.far){
      const gap=Math.max(r.a-s,s-r.b);
      if(s<r.a? !rows[index-1]?.far : !rows[index+1]?.far)return 0;
      return (LOOP_LAT+5.2*(1-smooth(64,140,gap)))*smooth(0,64,gap);
    }
    return LOOP_LAT+((through?r.through:r.far)-LOOP_LAT)*r.blend(s);
  }
  function returnLat(s){return -farEdge(s,true);}
  function nearEdge(s){
    const r=row(s);
    return r.near*r.blend(s);
  }
  const project=(s,x)=>x<LOOP_LAT/2?-nearEdge(s)-x:LOOP_LAT-farEdge(s)-x;
  special.sort((a,b)=>a.s-b.s);
  if(splits.length)left=Math.min(left,-9.4);
  return {lines,closed,splits,special,stacked,left,right,project,nearEdge,farEdge};
}

function buildMetroScene(kit){
  const {T,inst,M,tex,S0,S1}=kit;
  const light=!ROUTE.thirdRail;
  const way=R3x.metroWay=metroTrackPlan(S0,S1);
  const {project}=way;
  const ribbon=(a,b,step,profile,material,options)=>
    kit.ribbon(a,b,step,profile,material,{project,...options});
  const platforms=metroPlatforms(kit);
  const boxes=[],lamps=[];
  const cityBoxes=[],cityLamps=[];
  const landscape=metroLandscape(kit,cityBoxes,cityLamps);
  const {outdoors}=landscape;
  // Skip the tunnel atlas entirely on surface-only trips.
  // A short double-track hillside tunnel breaks the surface run between
  // Guandu and Zhuwei. Its portals are measured from the Guandu station centre.
  const guandu=STATIONS.find(st=>st.code==='R25');
  const hillTunnel=guandu&&STATIONS.some(st=>st.code==='R26')
    ?guandu.pos-PL/2+25+(ROUTE.forward?1:-1)*407:null;
  const enclosed=hillTunnel!==null||STATIONS.some(st=>st.underground);
  const sheet=(w,h,draw)=>enclosed?new T.MeshBasicMaterial({toneMapped:false,map:tex(w,h,draw,'tile')}):null;
  const plinth=sheet(96,512,(ctx,w,h)=>{
    const glow=ctx.createLinearGradient(0,0,0,h);
    for(const [t,c] of [[0,'#4c626e'],[.33,'#182835'],[.5,'#121e29'],[.67,'#182835'],[1,'#4c626e']])glow.addColorStop(t,c);
    ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#07131dc4';ctx.fillRect(11,0,7,h);ctx.fillRect(w-21,0,21,h);
    for(let y=0;y<h;y+=64){
      ctx.fillStyle='#07121b';ctx.fillRect(0,y,w,2);
      ctx.fillStyle='#b2c4ca55';ctx.fillRect(0,y+2,w,1);
      for(const x of [26,62]){
        ctx.fillStyle='#091824';ctx.fillRect(x,y+8,5,3);
        ctx.fillStyle='#768997';ctx.fillRect(x,y+8,3,2);
      }
    }
  });
  const lining=new T.MeshBasicMaterial({color:0xbec9ce});
  const led=new T.MeshBasicMaterial({color:0xfff9dd,toneMapped:false});
  const solid=new T.BoxGeometry(1,1,1);
  const add=(list,s,lat,h,sx,sy,sz,c=0xffffff)=>list.push({s,lat,h,sx,sy,sz,c});
  const tubes=R3x.tubes=[];
  const portals=R3x.metroPortals=[];
  M.roof.color.setHex(0xb9c9d2);
  const slab=new T.MeshLambertMaterial({map:tex(128,384,(ctx,w,h)=>{
    ctx.fillStyle='#8f8c82';ctx.fillRect(0,0,w,h);
    for(let i=0;i<1370;i++){
      ctx.fillStyle=i%2?'#13171839':'#efe9d423';
      ctx.fillRect(w*rnd(i*7),h*rnd(i+31),.9+3*rnd(i+97),1+6*rnd(i+7));
    }
    ctx.fillStyle='#464b49';ctx.fillRect(0,0,w,3);
    ctx.fillStyle='#c1bdb1';ctx.fillRect(0,3,w,1);
    ctx.fillStyle='#5d5b55';ctx.fillRect(0,0,2,h);
  },true)});
  if(ROUTE.metro==='c')metroKaohsiungTrack(kit,way,cityBoxes,cityLamps);
  else{
    ribbon(S0,S1,4,[[-3.5,-1],[-3.5,0],[LOOP_LAT+3.5,0],[LOOP_LAT+3.5,-1]],slab,{closed:true,u:.68,v:1/6});
    metroGuideway(kit,cityBoxes,way);
  }
  // From the service path up to the crown. Reuse this cross section for
  // both the cast lining and steel collars, including their UV distance.
  const shell=[[0,.08],[0,4.2],[.115,4.78],[.394,5.29],[.84,5.74],[1.4,6.08],[2.08,6.3]];
  const arc=shell.slice(1).reduce((sum,[x,y],i)=>sum+Math.hypot(x-shell[i][0],y-shell[i][1]),0);
  // Each sheet covers 12 metres. Keep the light pools, ribs and cable
  // hangers in phase across curves, station approaches and route chunks.
  const tubeWall=sheet(448,768,(ctx,w,h)=>{
    const lamp=(4.08-shell[0][1])*w/arc;
    const tone=ctx.createLinearGradient(0,0,w,0);
    for(const [t,c] of [[0,'#070b10'],[.31,'#242729'],[.69,'#242c31'],[1,'#10151a']])tone.addColorStop(t,c);
    ctx.fillStyle=tone;ctx.fillRect(0,0,w,h);
    for(const y of [0,h]){
      ctx.save();ctx.translate(lamp,y);ctx.scale(.78,1.17);
      const g=ctx.createRadialGradient(0,0,12,0,0,304);
      for(const [t,c] of [[0,'#f2f5e6'],[.15,'#b9d5d6'],[.31,'#778e94'],[.62,'#475458ab'],[1,'#303c4100']])g.addColorStop(t,c);
      ctx.fillStyle=g;ctx.fillRect(-312,-312,624,624);ctx.restore();
    }
    // Stagger segment joints. Mineral runs thin out toward the plinth.
    for(let i=0;i<6;i++)for(let j=-1;j<4;j++){
      const x=(j+(i%2)*.5)*112,y=i*128;
      ctx.fillStyle=i%2?'#b1d4f007':'#081c2919';ctx.fillRect(x,y,112,128);
      ctx.strokeStyle='#08141ec2';ctx.lineWidth=2;ctx.strokeRect(x,y,112,128);
      ctx.strokeStyle='#dbe2de3b';ctx.lineWidth=1.4;ctx.strokeRect(x+2,y+2,108,124);
      for(const dx of [14,98])for(const dy of [8,120]){
        ctx.fillStyle='#142330';ctx.fillRect(x+dx-3,y+dy-2,7,4);
        ctx.fillStyle='#adc6cb88';ctx.fillRect(x+dx-1,y+dy-1,4,2);
      }
      for(let k=0;k<9;k++){
        const seed=i*113+j*17+k;
        ctx.fillStyle='#10253619';ctx.fillRect(x+111,y+rnd(seed)*121,-9-rnd(seed+37)*80,1+5*rnd(seed+17));
      }
    }
    // Moulded bolt pockets and water stains beside the ring joints.
    for(let j=0;j<6;j++)for(let i=0;i<4;i++){
      const x=52+112*i,y=128*j;
      ctx.fillStyle='#10141796';ctx.fillRect(x-12,y+6,24,10);
      ctx.fillStyle='#838d8b95';ctx.fillRect(x-11,y+15,22,2);
      ctx.fillStyle='#090d12';ctx.fillRect(x-4,y+6,8,7);
      ctx.fillStyle='#b6bbacb3';ctx.fillRect(x-3,y+7,6,2);
      if(rnd(9*j+i)>.53)continue;
      for(let k=0;k<11;k++){
        ctx.fillStyle=k%3?'#100d0a10':'#92664015';
        ctx.fillRect(x,y+17+rnd(k)*10,-14-rnd(j*11+i+k)*102,1+rnd(k+3)*4);
      }
    }
    for(let i=0;i<3400;i++){
      ctx.fillStyle=i%2?'#ffffff16':'#040a1924';
      ctx.fillRect(rnd(i*7)*w,rnd(i+11)*h,1+rnd(i+7)*6,1+rnd(i+51)*3);
    }
    for(const [at,size] of [[1.9,32],[3.07,26]]){
      const x=at*w/arc,shade=ctx.createLinearGradient(x-size,0,x+8,0);
      shade.addColorStop(0,'#0a0e1700');shade.addColorStop(1,'#0a0e17ce');
      ctx.fillStyle=shade;ctx.fillRect(x-size,0,size+8,h);
    }
  });
  const soffit=sheet(384,512,(ctx,w,h)=>{
    ctx.fillStyle='#16202a';ctx.fillRect(0,0,w,h);
    for(const x of [0,w])for(const y of [0,h]){
      const g=ctx.createRadialGradient(x,y,6,x,y,235);
      g.addColorStop(0,'#647f8d');g.addColorStop(.56,'#2d3f51');g.addColorStop(1,'#16202a00');
      ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    }
    for(let x=0;x<w;x+=64){
      ctx.fillStyle='#75899759';ctx.fillRect(x,0,1,h);
      ctx.fillStyle='#0a1019bf';ctx.fillRect(x+1,0,2,h);
    }
    for(let y=0;y<h;y+=h/6){
      ctx.fillStyle='#101924';ctx.fillRect(0,y,w,3);
      ctx.fillStyle='#7a909e34';ctx.fillRect(0,y+3,w,1);
    }
    for(const x of [28,37,44,166,216,336,343,352]){
      ctx.fillStyle='#08121b';ctx.fillRect(x,0,6,h);
      ctx.fillStyle='#4c6170';ctx.fillRect(x,0,2,h);
    }
  });
  // Stranded service cables in two shelves. Each rounded jacket and its
  // reflected light is baked into one strip, without individual tube meshes.
  const cable=sheet(128,256,(ctx,w,h)=>{
    ctx.fillStyle='#09121b';ctx.fillRect(0,0,w,h);
    for(const [x,c] of [[5,'#334354'],[41,'#d77e48'],[57,'#748997'],[73,'#53687b'],[89,'#acc8d4']]){
      const size=x===5?34:16,g=ctx.createLinearGradient(x,0,x+size,0);
      for(const [t,col] of [[0,'#071018'],[.42,'#212f39'],[.74,c],[.95,'#152330']])g.addColorStop(t,col);
      ctx.fillStyle=g;ctx.fillRect(x,0,size,h);
    }
    ctx.fillStyle='#7896a2';ctx.fillRect(118,0,2,h);
    const shade=ctx.createLinearGradient(0,0,0,h);
    shade.addColorStop(0,'#02111b00');shade.addColorStop(.5,'#02111b96');shade.addColorStop(1,'#02111b00');
    ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
  });
  // Service walkways, with the same 12 m fixture phase as the wall.
  const ledge=sheet(96,512,(ctx,w,h)=>{
    const wash=ctx.createLinearGradient(0,0,0,h);
    for(const [t,c] of [[0,'#748793'],[.27,'#354652'],[.5,'#1e2d37'],[.73,'#354652'],[1,'#748793']])wash.addColorStop(t,c);
    ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=64){
      ctx.fillStyle='#0b1521aa';ctx.fillRect(0,y,w,2);
      ctx.fillStyle='#ced9df55';ctx.fillRect(0,y+2,w,1);
      for(let i=0;i<4;i++){
        ctx.fillStyle='#09182b9c';ctx.fillRect(14,10+y+i*12,41,5);
      }
    }
    ctx.fillStyle='#142535b0';ctx.fillRect(0,0,9,h);
    ctx.fillStyle='#e6ce91';ctx.fillRect(w-13,0,7,h);
  });
  // A dry fire main with valve connections and supports on the service
  // walk. DORTS, 捷運隧道工程實務, p.225. The reflective bands and cast
  // shadow share a single tiled strip, including on curved approaches.
  // https://ebook.dorts.gov.taipei/ebook/no8/files/basic-html/page225.html
  const fire=sheet(64,384,(ctx,w,h)=>{
    const g=ctx.createLinearGradient(0,0,w,0);
    for(const [t,c] of [[0,'#1a0d0c'],[.2,'#541b12'],[.48,'#9a3d27'],
      [.68,'#c26041'],[.74,'#e99369'],[.87,'#983421'],[1,'#522214']])g.addColorStop(t,c);
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    for(const y of [0,192]){
      ctx.fillStyle='#120f0d';ctx.fillRect(0,y,w,12);
      ctx.fillStyle='#969594';ctx.fillRect(0,y+1,w,7);
      ctx.fillStyle='#dedbd3';ctx.fillRect(0,y+2,w,2);
    }
    const fade=ctx.createLinearGradient(0,0,0,h);
    for(const [t,c] of [[0,'#050e1900'],[.5,'#060a129f'],[1,'#050e1900']])fade.addColorStop(t,c);
    ctx.fillStyle=fade;ctx.fillRect(0,0,w,h);
  });
  const ribs=[],phones=[],lockFaces=[];
  // Shield lining between the widened station boxes. Keep a clear central
  // opening wherever a turnout, diverging bore or portal needs the space.
  // https://www.dorts.gov.taipei/News_Content.aspx?n=D0D887963C77098A&s=549BD64478FC93EC&sms=3ED76472E229C44B
  function shield(a,b){
    const start=a+144,end=b-144;
    if(end-start<30||ROUTE.metro==='br')return;
    if(!way.lines.some(l=>!l.reserved&&l.s<=start&&l.e>=end))return;
    // The in-game track spacing is compressed. Fit the partition between
    // the two vehicle envelopes and return the crown to the existing arch.
    const half=[[.135,.05],[.135,3.64],[.202,4.16],[.41,4.69],
      [.76,5.14],[1.22,5.49],[1.79,5.7],[2.49,5.81],[3.18,5.75],[3.99,5.57],
      [4.59,5.32],[5.05,4.92],[5.48,4.49],[5.84,4.1]];
    const length=half.slice(1).reduce((n,[x,y],i)=>n+Math.hypot(x-half[i][0],y-half[i][1]),0);
    for(const d of [-1,1]){
      const X=x=>-LOOP_LAT/2+d*x;
      kit.ribbon(start,end,3,half.map(([x,y])=>[X(x),y]),tubeWall,{u:1/length,v:1/12});
      kit.ribbon(start,end,3,[[X(.14),.71],[X(.23),.71],[X(.23),.47]],plinth,{u:2.7,v:1/12});
      for(let s=Math.ceil(start/12)*12;s<end;s+=12){
        add(cityBoxes,s,X(.151),2.1,.035,3,.092,0x394348);
        add(cityLamps,s,X(.201),1.16,.058,.093,.32,0xd9e5cd);
      }
      for(const [s,dir] of [[start,1],[end,-1]]){
        for(let j=2;j<half.length;j++){
          const [x,y]=half[j-1],[u,v]=half[j];
          const span=Math.hypot(u-x,v-y);
          ribs.push({s,lat:LOOP_LAT/2-d*(u+x)/2,h:(v+y)/2,
            sx:span+.05,sy:.18,sz:.54,az:Math.atan2(v-y,-d*(u-x)),c:0x64717a});
          add(ribs,s+dir*.09,LOOP_LAT/2-d*(u+x)/2,(6.3+(v+y)/2)/2,u-x+.03,6.3-(v+y)/2,.33,0x273039);
        }
      }
    }
    for(const s of [start,end]){
      add(ribs,s,LOOP_LAT/2,3.14,.34,6.29,.66,0x333b3f);
      for(let j=0;j<6;j++)add(lamps,s,LOOP_LAT/2,1.1+j*.39,.22,.17,.69,0xf1c159);
    }
  }
  function collar(s,x,side,lit){
    // Follow the changes in curvature up to the beam across the crown.
    for(let j=2;j<shell.length;j++){
      const [a,y]=shell[j-1],[b,z]=shell[j],d=Math.hypot(b-a,z-y);
      const az=Math.atan2(z-y,-side*(b-a));
      ribs.push({s,lat:x-side*((a+b)/2+.047),h:(y+z)/2-.048,
        sx:d+.08,sy:.16,sz:.17,az,c:lit?0x536877:0x202e3d});
    }
    add(ribs,s,x-side*.13,2.74,.23,3.16,.17,lit?0x4b6573:0x283845);
    add(ribs,s,x-side*.253,2.74,.026,3.16,.23,lit?0x78909a:0x384855);
    for(const h of [2.02,3.15])add(ribs,s,x-side*.31,h,.075,.53,.13,lit?0xa4b7bb:0x52616b);
  }
  // Build a cutting only where the elevated alignment meets a tunnel.
  // dir points into the bore, so the reverse trip gets the same wing walls.
  function cutting(s,dir,depth=98){
    portals.push(s);
    const mid=LOOP_LAT/2,art=R3x.metroArt,tile=.07;
    const bank=(profile,start=s)=>ribbon(Math.min(start,s+dir*depth),Math.max(start,s+dir*depth),3,profile,
      art?.plateau||M.grass,{u:tile,v:tile});
    add(boxes,s,mid,-5.3,23,10.6,1.02,0x676d68);
    add(boxes,s,mid,9.54,23.6,.44,1.4,0xd2d2c3);
    add(boxes,s,mid,8.22,23.16,2.35,.77,0xbcbdb7);
    add(boxes,s,mid,7.32,23.22,.44,.84,ROUTE.color);
    add(boxes,s,mid,7.04,23.2,.13,.93,0x535e64);
    add(boxes,s,mid,9.22,23.32,.12,.95,0x616868);
    for(let i=-4;i<=4;i++){
      add(boxes,s,mid+i*2.52,8.37,.041,1.61,.81,0x6a7576);
      for(const y of [7.89,8.9])add(boxes,s,mid+i*2.52-.16,y,.07,.07,.81,0x68726c);
    }
    bank([[mid-11.4,9.28],[mid+11.4,9.28]]);
    for(const side of [-1,1]){
      const X=d=>mid+side*d;
      // Fold the earth down toward the street as the retaining wall steps
      // down. Texture V measures distance along the same curved alignment.
      const slope=bank([[X(6.22),6.52],[X(9),6.7],[X(11.4),8.87],[X(13),9.28],[X(17),9.28],
        [X(47),-9.99],[X(220),-10]],s-dir*24);
      const {position,uv}=slope.geometry.attributes;
      const drop=d=>d*(.38+.023*d);
      for(let i=0;i<position.count;i++){
        const d=Math.max(0,dir*(s-uv.getY(i)/tile));
        position.setY(i,position.getY(i)-drop(d));
      }
      slope.geometry.computeVertexNormals();
      for(let i=0;i<8;i++){
        const at=s-dir*(i+.5)*3,height=6.9-.82*i;
        add(boxes,at,X(6.1),height/2-5,.77,height+10,3.14,0x9ba4a2);
        add(boxes,at,X(6.1),height,.96,.24,3.05,0xd1d1bf);
        add(boxes,at,X(5.7),height/2,.13,height,.21,0x586267);
        add(lamps,at,X(5.62),height-.34,.08,.12,.46,0xffe7ad);
      }
      for(let i=-16;i<Math.min(53,depth/1.6);i++){
        const k=37*i+side*41,d=12+rnd(k)*(i<0?26:51),offset=i<0?i:1+i*1.6;
        const h=9.28-19.27*clamp((d-17)/30,0,1)-drop(Math.max(0,-offset));
        const at=s+dir*offset,size=6+rnd(k+9)*(i<0?5:12);
        if(art)art.tree(at,project(at,X(d)),h-.7,size,k,false);
        else add(boxes,at,X(d),h+size*.28,size*.61,size*.72,size*.71,0x476c45);
      }
      for(let i=0;i<10&&7+i*7<depth;i++){
        const at=s+dir*(7+i*7);
        art?.tree(at,project(at,X(1+i)),8.86,3.8+rnd(i)*6,35*i+side,false);
      }
      for(let i=0;i<20;i++){
        const at=s-dir*i;
        art?.tree(at,project(at,X(7.7+rnd(i+side))),6.05-drop(i),1.3+2.2*rnd(i+51),i+47,false);
      }
    }
  }
  function tunnel(a,b,entry=0){
    tubes.push([a,b,true]);
    if(entry===2){cutting(a,1,(b-a)/2);cutting(b,-1,(b-a)/2);}
    else if(entry)cutting(entry>0?a:b,entry);
    else shield(a,b);
    ribbon(a,b,3,[[-1.63,6.3],[5.83,6.3]],soffit,{u:1/7.46,v:1/12});
    for(const side of [-1,1]){
      const x=side<0?-3.7:7.9;
      ribbon(a,b,3,shell.map(([dx,h])=>[x-side*dx,h]),tubeWall,{u:1/arc,v:1/12});
      const lip=x-side*.56;
      const pipe=x-side*.325;
      ribbon(a,b,3,[[pipe+side*.093,1.44],[pipe,1.48],[pipe-side*.026,1.559],
        [pipe,1.63],[pipe+side*.093,1.67]],fire,{u:2.77,v:1/12});
      // Dry riser outlets, elbows, handwheels and hose cabinets. Offset
      // their bays from the emergency telephones and crown supports.
      for(let s=Math.ceil((a-3.95)/30)*30+3.95;s<b-.52;s+=30){
        if(s<a+.55)continue;
        const p=x-side*.3;
        add(ribs,s,p,2.13,.31,1.12,.78,0x371c17);
        add(ribs,s,p-side*.17,2.16,.08,1.02,.69,0x943627);
        add(ribs,s,p-side*.22,2.21,.035,.54,.48,0x301e19);
        add(ribs,s,p-side*.246,2.08,.024,.18,.25,0xbb6750);
        add(lamps,s,p-side*.22,2.54,.03,.078,.39,0xffeaca);
        add(ribs,s-.43,p,1.73,.12,.41,.14,0x9a3925);
        add(ribs,s-.43,p,1.87,.31,.15,.15,0x813a28);
        add(ribs,s-.43,p-side*.17,1.87,.043,.21,.21,0xc19461);
        add(ribs,s,p-side*.1,2.77,.19,.13,.21,0x222931);
        add(lamps,s,p-side*.18,2.77,.11,.087,.13,0xff5038);
      }
      ribbon(a,b,4,[[x,1.25],[lip,1.25]],ledge,{u:1/.56,v:1/12});
      ribbon(a,b,4,[[lip,1.25],[lip,.18]],plinth,{u:1/1.07,v:1/12});
      ribbon(a,b,4,[[lip-side*.014,1.22],[lip-side*.014,1.15]],lining);
      for(const y of [1.82,2.95]){
        const k=x-side*.225;
        ribbon(a,b,3,[[k+side*.14,y],[k,y],[k,y+.4],[k+side*.09,y+.4]],cable,{u:1/.63,v:1/12});
      }
      for(let s=Math.ceil(a/6)*6;s<b;s+=6){
        const lit=s%12===0;
        collar(s,x,side,lit);
        if(lit&&s-1.8>a&&s+1.8<b){
          add(ribs,s,x-side*.29,4.09,.25,.36,3.45,0x152938);
          add(ribs,s,x-side*.419,4.09,.04,.246,3.33,0x6d8d97);
          const bulb=(s/12+side)%7===0?0xffe3af:0xe4faff;
          for(const h of [4.032,4.128])add(lamps,s,x-side*.45,h,.057,.057,3.22,bulb);
          for(const t of [s-1.64,s+1.64])add(ribs,t,x-side*.44,4.08,.13,.3,.09,0x384954);
        }
        // Stagger emergency telephones to keep one side of each bay clear.
        if(s%48===0&&s+3<b&&side===((s/48)%2===0?-1:1)){
          add(ribs,s+2,x-side*.23,2.14,.32,1.82,1.24,0x172130);
          add(ribs,s+2,x-side*.39,2.14,.07,1.75,1.16,0x536676);
          add(ribs,s+2,x-side*.44,2.61,.045,.17,1.13,ROUTE.color);
          add(ribs,s+1.71,x-side*.44,2.04,.064,.28,.05,0xa4bec8);
          add(lamps,s+2.4,x-side*.45,2.81,.036,.073,.16,0x7df6ab);
          add(ribs,s+2,x-side*.57,3.52,.96,.49,.095,0x142831);
          for(const d of [-1,1])phones.push({s:s+2+d*.052,lat:x-side*.57,h:3.52,ry:d===1?Math.PI:0});
        }
        add(lamps,s,lip,1.2,.09,.1,.34,0xffbb63);
      }
    }
    for(let s=Math.ceil(a/6)*6;s<b;s+=6){
      add(ribs,s,2.1,6.18,7.56,.18,.17,s%12?0x222f3d:0x384c5c);
      add(ribs,s,2.1,6.08,7.61,.035,.24,s%12?0x364653:0x68818b);
    }
    for(const s of [a,b]){
      // Reinforced header and cable hangers at the transition from bored
      // tunnel to a cut-and-cover station box. Light the underside locally.
      const dir=s===a?1:-1;
      for(const dist of [3,8,13,18]){
        const z=s+dir*dist;
        if(z<=a||z>=b)continue;
        add(ribs,z,2.1,5.9,10.69,.28,.48,0x333d43);
        add(ribs,z,2.1,5.76,10.18,.049,.55,0x65747a);
        for(const side of [-1,1]){
          const px=2.1+side*4.63;
          add(ribs,z,px,5.16,.14,1.28,.21,0x566471);
          add(ribs,z,px-side*.31,4.53,.78,.11,.26,0x6f848d);
          add(lamps,z,px-side*.31,4.456,.63,.052,.21,0xfff2ca);
        }
      }
      // 寬肩和拱上實牆完整遮住站體端面，不讓天光從側面穿進來。
      for(const side of [-1,1]){
        add(boxes,s,2.1+side*8.62,4.75,5.7,9.6,.42,0x434e59);
        add(ribs,s,2.1+side*5.78,3.02,.36,6,.51,0x263540);
        // Recessed portal, steel jambs and anti-slip edge at the refuge.
        const jamb=2.1+side*5.78;
        add(ribs,s,jamb+side*1.29,3.48,1.94,3.83,.52,0x364655);
        add(ribs,s,jamb+side*1.29,2.98,1.41,2.98,.55,0x182633);
        add(ribs,s,jamb+side*1.29,4.11,1.25,.32,.58,0x697c81);
        add(ribs,s,jamb+side*.65,3.02,.047,3.01,.59,0x7b8785);
        for(const h of [1.71,2.29,2.87])add(ribs,s,jamb+side*.52,h,1,.047,.72,0x84949b);
        // Chamfer the lintel above the refuge and set amber reflectors
        // against a dark backing. All trim stays outside the track gauge.
        ribs.push({s,lat:jamb-side*.42,h:5.79,sx:2.58,sy:1,sz:.45,az:-side*.79,c:0x233447});
        ribs.push({s,lat:jamb-side*.84,h:5.31,sx:2.64,sy:.52,sz:.61,az:-side*.79,c:0x36495a});
        ribs.push({s,lat:jamb-side*.91,h:5.22,sx:2.56,sy:.075,sz:.67,az:-side*.79,c:0x82989e});
        add(ribs,s,jamb-side*.21,2.58,.22,3.02,.63,0x152430);
        for(let i=0;i<5;i++)add(lamps,s,jamb-side*.21,1.46+i*.56,.15,.31,.66,0xffc66a);
      }
      add(boxes,s,2.1,7.7,12,3.4,.42,0x323d47);
      add(ribs,s,2.1,5.99,11.71,.32,.5,0x213241);
      add(ribs,s,2.1,6.26,11.71,.16,.6,0x506572);
      add(ribs,s,2.1,6.61,7.79,.54,.47,0x14212f);
      for(const y of [6.41,6.55,6.69,6.83])add(ribs,s,2.1,y,7.78,.049,.52,0x506575);
      for(const x of [0,LOOP_LAT]){
        add(ribs,s,x,5.88,2.97,.17,.54,0x0c1823);
        add(lamps,s,x,5.85,2.73,.075,.59,0xd5f9ff);
      }
    }
  }
  const screen=new T.MeshLambertMaterial({color:0x658973});
  function outsideTrack(a,b,st){
    if(hillTunnel!==null&&a<hillTunnel-60&&b>hillTunnel+60){
      outsideTrack(a,hillTunnel-60,st);
      tunnel(hillTunnel-60,hillTunnel+60,2);
      outsideTrack(hillTunnel+60,b,st);
      return;
    }
    outdoors(a,b,st);
    if(ROUTE.metro==='c')return;
    if(!light){
      ribbon(a,b,5,[[-2.7,-.94],[-1.8,-2.16],[6,-2.16],[6.9,-.94]],M.gray);
    }
    for(const x of [-3.25,LOOP_LAT+3.25]){
      const side=Math.sign(x);
      if(side>0&&way.stacked.length){
        const bridge=way.stacked[0];
        const wall=section=>ribbon(section[0],section[1],4,[[x,0],[x,1.1],[x+.15,1.1],[x+.15,0]],M.gray);
        for(const span of [[a,Math.min(b,bridge.from)],[Math.max(a,bridge.from+102),Math.min(b,bridge.to-102)],[Math.max(a,bridge.to),b]])
          if(span[1]>span[0])wall(span);
        continue;
      }
      ribbon(a,b,5,[[x,0],[x,1.1],[x+side*.15,1.1],[x+side*.15,0]],R3x.metroArt?.parapet||M.gray,{u:1/1.1,v:1/6});
      ribbon(a,b,5,[[x,1.1],[x,1.17]],lining);
      if(!light){
        ribbon(a,b,4,[[x,.39],[x-side*.68,.39],[x-side*.68,.12]],slab,{u:1.25,v:.54});
        ribbon(a,b,5,[[x-side*.65,.41],[x-side*.59,.41]],lining);
        if(ROUTE.metro==='br'&&Number(st.code.slice(2))>=13){
          ribbon(a,b,5,[[x,1.17],[x,1.68]],screen);
        }
      }
      for(let s=a+3;s<b;s+=6){
        add(boxes,s,x-side*.035,.57,.083,1.08,.088,0x858f8c);
        if(s+1<b&&Math.round((s-a-3)/6)%5===0)add(lamps,s+.54,x-side*.013,.78,.045,.087,.31,0xffdfa8);
      }
    }
  }
  let prev=S0, last=STATIONS[0];
  for(const [index,st] of STATIONS.entries()){
    const a=st.pos-PL+21,b=st.pos+29,mid=(prev+a)/2;
    // Lock indicators guard the turnout fans, not every platform. Place
    // on the straight, before the first diverging rail. The lamp and ID
    // are illustrative and independent of the game's movement authority.
    if(!light&&st.tracks?.length>2){
      for(const [s,dir] of [[a-150,1],[b+150,-1]]){
        if(s<S0+1||s>S1-1)continue;
        const x=2.39;
        add(cityBoxes,s,x,.24,.61,.47,.62,0x828788);
        add(cityBoxes,s,x,.77,.16,.76,.18,0x354044);
        add(cityBoxes,s,x,1.51,.51,1.29,.38,0x0b1013);
        for(const h of [1.63,2.04]){
          add(cityBoxes,s-dir*.26,x,h,.5,.054,.39,0x171e21);
        }
        lockFaces.push({s:s-dir*.2,lat:x,h:1.51,ry:dir===1?0:Math.PI});
      }
    }
    if(last.underground===st.underground){
      if(st.underground) tunnel(prev,a); else outsideTrack(prev,a,st);
    }else if(st.underground){
      outsideTrack(prev,mid,last); tunnel(mid,a,1);
    }else{
      tunnel(prev,mid,-1); outsideTrack(mid,a,st);
    }
    if(st.underground) tubes.push([a,b]);
    else outdoors(a,b,st,true);
    platforms.platform(a,b,st,index);
    prev=b;last=st;
  }
  if(last.underground) tunnel(prev,S1); else outsideTrack(prev,S1,last);
  R3x.tunnelTint=new T.Color(0x89afde);
  R3x.tunnelFog=new T.Color(0x070c12);
  // Project only guideway hardware. Station furniture and the city already
  // use their final coordinates. Mirror the sloping haunches with the shell.
  for(const list of [boxes,lamps,ribs,phones])for(const item of list){
    if(item.lat===LOOP_LAT/2){
      const near=way.nearEdge(item.s),far=way.farEdge(item.s);
      item.lat=-(near+far)/2;
      if(item.sx>LOOP_LAT)item.sx+=far-near-LOOP_LAT;
    }else item.lat=project(item.s,item.lat);
    if(item.az)item.az=-item.az;
  }
  // Y12–14 have a second continuous elevated guideway. Its sleepers,
  // steel rails, guard walls and piers all sample the same vertical curve.
  for(const {from,to,lat,rise,edge} of way.stacked){
    const strip=(shape,mat)=>kit.ribbon(from,to,2,shape,mat,{closed:true,project:(s,x)=>lat(s)+x,rise});
    strip([[-2.78,-.03],[-2.77,-.56],[-1.64,-1.37],[1.64,-1.37],[2.77,-.56],[2.78,-.03]],M.concrete);
    for(const side of [-1,1]){
      const x=side*.72,z=side*2.57;
      strip([[x-.07,.29],[x-.07,.53],[x+.07,.53],[x+.07,.29]],M.steel);
      strip([[z-.105,-.05],[z-.105,1.04],[z+.105,1.04],[z+.105,-.05]],M.gray);
      strip([[z-.14,.86],[z-.14,1.07],[z+.14,1.07],[z+.14,.86]],lining);
    }
    for(let s=from;s<to;s+=1.18){
      const x=lat(s),y=rise(s);
      add(cityBoxes,s,x,y+.15,2.36,.28,.38,0x7e898f);
    }
    for(let s=from+13;s<to;s+=27){
      const x=lat(s),y=rise(s);
      if(edge(s)<85||STATIONS.some(st=>s>=st.pos-PL+21&&s<=st.pos+29))continue;
      if(y>5.6&&x> -4.2){
        for(const z of [-3.56,3.56])add(cityBoxes,s,z,(y-1.38)/2,.48,y-1.38,.76,0xc3c9cc);
        add(cityBoxes,s,x/2,y-1.54,8.02-x,.41,1.17,0x87939a);
      }else if(x<= -4.2){
        add(cityBoxes,s,x,(y-11.38)/2,1.87,y+8.62,1.86,0x909e9f);
      }
    }
  }
  // Side-stacked stops: the adjacent bore leaves the visible level behind
  // this short covered approach. The dark reveal conceals the cut rail ends.
  for(const {s,d} of way.splits){
    const x=-9.4;
    add(cityBoxes,s,x,2.63,6.6,5.38,.34,0x080f15);
    for(const dir of [-1,1]){
      const edge=x+dir*3.1;
      add(cityBoxes,s-d*5.7,edge,2.55,.41,5.25,11.7,0x677580);
      add(cityBoxes,s-d*11.52,edge,2.5,.51,5.16,.24,0x344451);
      for(let h=1;h<3;h+=.54)add(cityLamps,s-d*11.67,edge,h,.18,.33,.08,0xffbb59);
    }
    add(cityBoxes,s-d*5.7,x,5.23,6.61,.49,11.7,0x6d7d85);
    add(cityLamps,s-d*11.51,x,4.93,2.46,.07,.15,0xdcf4ff);
  }
  inst(solid,new T.MeshBasicMaterial({toneMapped:false}),ribs);
  if(lockFaces.length){
    // TRTC normal-position lock lamp, 捷運技術 50, fig. 14.
    const map=tex(128,320,(ctx,w,h)=>{
      ctx.fillStyle='#0b0e10';ctx.fillRect(0,0,w,h);
      ctx.textAlign='center';
      for(const y of [57,161]){
        const on=y===161;
        const g=ctx.createRadialGradient(64,y,3,64,y,50);
        g.addColorStop(0,on?'#62eaa9':'#5f3327');g.addColorStop(.73,on?'#02654e':'#2f1e1c');
        g.addColorStop(.78,'#121518');g.addColorStop(.94,'#555a5c');g.addColorStop(1,'#0c1011');
        ctx.fillStyle=g;ctx.fillRect(12,y-50,104,100);
      }
      ctx.fillStyle='#caffdc';ctx.font='bold 67px sans-serif';ctx.fillText('N',64,184);
      ctx.fillStyle='#ffe5a4';ctx.font='bold 84px sans-serif';ctx.fillText('5A',64,300);
    });
    inst(new T.PlaneGeometry(.49,1.24),new T.MeshBasicMaterial({map,toneMapped:false}),lockFaces);
  }
  if(phones.length){
    const map=tex(256,128,(ctx,w,h)=>{
      ctx.fillStyle='#07775f';ctx.fillRect(0,0,w,h);
      ctx.strokeStyle='#eefdf2';ctx.lineWidth=4;ctx.strokeRect(4,4,w-8,h-8);
      ctx.fillStyle='#ecfff1';ctx.font='bold 78px sans-serif';ctx.textAlign='center';ctx.fillText('SOS',w/2,92);
    });
    inst(new T.PlaneGeometry(.884,.43),new T.MeshBasicMaterial({map,toneMapped:false}),phones);
  }
  platforms.finish();
  landscape.finish();
  inst(solid,M.white,boxes.concat(cityBoxes));
  inst(solid,led,lamps.concat(cityLamps));
}

// TRTC work rules §5.2.1 and Neihu CB410 engineering photo log, pp. 1–6.
// https://www-ws.gov.taipei/001/Upload/public/Attachment/721410382833.pdf#page=2
// https://www.kseco.com.tw/upload/13/2020022715320674743.pdf#page=6
// Wenhu runs on rubber tyres. Use the same running height as the wheels
// and platform models. The visible section dimensions are illustrative.
function metroGuideway({T,ribbon,tex,S0,S1},boxes,way){
  const br=ROUTE.metro==='br',mid=LOOP_LAT/2;
  // Recessed covers between the running tracks. A single strip follows the
  // gradient. The lighter shoulders are continuous, the grates removable.
  const channel=new T.MeshLambertMaterial({map:tex(128,512,(ctx,w,h)=>{
    const rim=ctx.createLinearGradient(0,0,w,0);
    for(const [p,c] of [[0,'#303538'],[.05,'#c5c6bd'],[.14,'#8c9393'],[.17,'#202629'],
      [.22,'#666e70'],[.8,'#797e7d'],[.84,'#292d31'],[.89,'#c1c3bc'],[1,'#42484b']])rim.addColorStop(p,c);
    ctx.fillStyle=rim;ctx.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=128){
      ctx.fillStyle='#222729';ctx.fillRect(0,y,w,4);
      ctx.fillStyle='#ced2c7';ctx.fillRect(1,y+4,w-2,2);
      if(ROUTE.thirdRail){
        for(let k=0;k<8;k++)for(const x of [30,69]){
          ctx.fillStyle='#171f24';ctx.fillRect(x,y+11+k*14,29,8);
          ctx.fillStyle='#b7b7a9';ctx.fillRect(x,y+19+k*14,29,2);
        }
      }
      for(const x of [11,113]){
        ctx.fillStyle='#252d30';ctx.fillRect(x,y+11,5,6);
        ctx.fillStyle='#d0cbbf';ctx.fillRect(x+1,y+11,3,3);
      }
    }
    ctx.fillStyle='#edb356';ctx.fillRect(7,41,9,42);ctx.fillRect(111,41,9,42);
  },'tile')});
  const top=br?.11:.342;
  // ribbon starts unwrapping on the vertical return, before the top face.
  channel.map.offset.x=-Math.hypot(.018,.164)/.732;
  for(const line of way.lines)if(!line.reserved)
    ribbon(line.s,line.e,3,[[mid-.384,top-.164],[mid-.366,top],[mid+.366,top],[mid+.384,top-.164]],
      channel,{u:1/.732,v:1/3,project:(s,x)=>line.lat(s)/2+mid-x});
  if(!ROUTE.thirdRail)return;
  const tracks=[{s:S0,e:S1,lat:()=>0,side:1},...way.lines];
  // TRTC high-capacity lines. Marker coils, alignment antenna and the
  // paired mounting rails are below the rail heads, between the wheels.
  // https://data.taipei/api/dataset/0032ad33-327b-40a9-968d-3af94f335b78/resource/12299444-f7c7-45d0-bcdd-b616fe452984/download#page=14
  if(['r','r22a','bl','o','g','g03a'].includes(ROUTE.metro)){
    const part=(s,lat,h,sx,sy,sz,c)=>boxes.push({s,lat,h:RT-h,sx,sy,sz,c});
    for(const st of STATIONS){
      const a=st.pos-PL+21,b=st.pos+29;
      for(const x of st.tracks||[0,metroReturnTrack(st.pos)])for(const s of [a+7.125,b-7.125]){
        for(const d of [-1,1]){
          part(s,x+d*.19,.055,.059,.065,1.54,0x182027);
          part(s+d*.74,x,.055,.38,.065,.067,0x182027);
          part(s+d*.43,x,.085,1.22,.041,.092,0xc3c2b6);
        }
      }
      for(const distance of [350,347,150,147,25,8]){
        const s=st.pos-7.125-distance;
        if(s<S0+1)continue;
        part(s,0,.065,.48,.075,.91,0x2c3538);
        part(s,0,.022,.42,.019,.86,0x938a72);
        for(const d of [-1,1]){
          part(s,d*.112,.009,.046,.01,.68,0x312b22);
          part(s+d*.3,0,.096,1.19,.043,.11,0xa5a9a6);
        }
      }
    }
  }
  // Bake occlusion from the Wenhu running beams and their supports into the deck.
  if(br){
    const deck=new T.MeshLambertMaterial({map:tex(384,384,(ctx,w,h)=>{
      const g=ctx.createLinearGradient(0,0,w,0);
      for(const x of [0,1])for(const [t,c] of [[0,'#86847a'],[.14,'#747369'],[.2,'#303433'],[.32,'#272d2c'],[.38,'#736f64'],[.43,'#908c80']])
        g.addColorStop(Math.abs(x-t),c);
      ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
      for(let i=0;i<3600;i++){
        ctx.fillStyle=i%2?'#e1d7c12a':'#201d1940';ctx.fillRect(w*rnd(i),h*rnd(i+23),2,1+4*rnd(i+37));
      }
      for(const x of [.22*w,.78*w])for(const y of [0,h]){
        const shadow=ctx.createRadialGradient(x,y,15,x,y,77);
        shadow.addColorStop(0,'#0b151bcc');shadow.addColorStop(1,'#16202200');
        ctx.fillStyle=shadow;ctx.fillRect(x-78,y-78,156,156);
      }
      ctx.fillStyle='#2a3335';ctx.fillRect(0,0,w,3);ctx.fillRect(w/2,0,3,h);
      ctx.fillStyle='#e5d9c6';ctx.fillRect(0,3,w,1);ctx.fillRect(w/2+3,0,1,h);
    },'tile')});
    for(const line of tracks)ribbon(line.s,line.e,4,[[-1.7,.021],[1.7,.021]],deck,
      {u:1/3.4,v:1/3,project:(s,x)=>line.lat(s)+x});
  }
  const material=new T.MeshLambertMaterial({color:0x777975,side:T.DoubleSide});
  // Longitudinal folded edges, insulated joints and retaining straps on
  // the side conductors (BR) or the protective third-rail covers.
  const coverWidth=br?.096:.214,profile=.322+coverWidth,pitch=br?3:6;
  const plate=new T.MeshLambertMaterial({map:tex(96,512,(ctx,w,h)=>{
    const g=ctx.createLinearGradient(0,0,w,0);
    for(const x of [0,1])for(const [at,c] of [[0,'#292d2f'],[.063,'#62615d'],
      [.103,br?'#813d2b':'#9f9d93'],[.153,br?'#f2b991':'#ece9df'],[.161,br?'#ad5e43':'#bebeb1']])
      g.addColorStop(Math.abs(x-at/profile),c);
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    for(const [y,size,c] of [[0,17,'#43494c'],[2,13,'#949ba0'],[6,5,'#232a2e'],[13,2,'#efecdf']]){
      ctx.fillStyle=c;ctx.fillRect(0,y,w,size);
    }
    for(const x of [8,82]){
      ctx.fillStyle='#282b2b';ctx.fillRect(x,4,5,6);
      ctx.fillStyle='#ecdfbd';ctx.fillRect(x+1,4,3,3);
    }
  },'tile'),side:T.DoubleSide});
  const sides=[-1,1];
  function runningFace(metal){
    const map=tex(128,512,(ctx,w,h)=>{
      const stripe=ctx.createLinearGradient(0,0,w,0);
      const inner=metal?'#242d36':'#373a34',outer=metal?'#9da5a7':'#b7b6ad';
      for(const [t,color] of [[0,'#38404a'],[.028,'#d4d5c8'],[.12,outer],
        [.31,inner],[.49,metal?'#38414a':'#464742'],[.65,inner],[.86,outer],[.965,outer],[1,'#494a4b']])
        stripe.addColorStop(t,color);
      ctx.fillStyle=stripe;ctx.fillRect(0,0,w,h);
      for(let j=0;j<1950;j++){
        ctx.fillStyle=j%2?'#f7ebce18':'#15161b1f';
        ctx.fillRect(w*rnd(j+33),h*rnd(j+18),.5+1.62*rnd(j),1+rnd(j+66)*(metal?32:8));
      }
      ctx.fillStyle='#363835';ctx.fillRect(0,0,w,3);
      ctx.fillStyle='#eee3c7';ctx.fillRect(0,3,w,1);
      if(metal)for(const x of [9,w-13])for(const y of [14,h-18]){
        ctx.fillStyle='#30363a';ctx.fillRect(x,y,6,4);
        ctx.fillStyle='#c9ced0';ctx.fillRect(x,y+1,4,2);
      }
    },true);
    return new T.MeshStandardMaterial({map,metalness:metal?.39:.03,roughness:metal?.73:.96,side:T.DoubleSide});
  }
  const split=STATIONS.find(st=>st.code==='BR12')?.pos;
  const north=Number(STATIONS[0].code.slice(2))>12;
  const runs=br?(split===undefined?[[S0,S1,north]]:
    [[S0,split,Number(STATIONS[0].code.slice(2))>12],[split,S1,Number(STATIONS.at(-1).code.slice(2))>12]]):[];
  if(br)for(const run of runs)run[2]=runningFace(run[2]);
  for(const line of tracks){
    const project=(s,x)=>line.lat(s)+x;
    for(const d of br?sides:[line.side]){
      const x=d*(br?1.31:1.396);
      if(br){
        const l=d*.604,r=d*1.137;
        for(const [a,b,mat] of runs){
          const start=Math.max(a,line.s),end=Math.min(b,line.e);
          if(start<end)ribbon(start,end,3,[[l,RT],[r,RT]],mat,{project,u:1/Math.abs(r-l),v:1/7.5});
        }
        ribbon(line.s,line.e,3,[[l,RT],[l,RT-.17],[r,RT-.17],[r,RT]],material,{project});
      }
      // Leave a dead section where the points cross the conductor.
      const h=RT+(br?.29:.18),w=coverWidth/2;
      function cover(start,end){
        if(end<=start)return;
        ribbon(start,end,3,[[x-w,h-.161],[x-w,h],[x+w,h],[x+w,h-.161]],plate,{project,u:1/profile,v:1/pitch});
        for(let s=Math.ceil(start/pitch)*pitch;s<end;s+=pitch){
          boxes.push({s,lat:project(s,br?d*.899:x),h:br?.178:.416,
            sx:br?.81:.26,sy:br?.36:.35,sz:br?.44:.25,c:br?0x8e918c:0x4c4e50});
          if(br)boxes.push({s,lat:project(s,x),h:.51,sx:.135,sy:.53,sz:.18,c:0xb0aba0});
        }
      }
      if(line.reserved)cover(line.s+line.clearance,line.e-line.clearance);
      else{
        let start=line.s;
        for(const gap of way.special)if(!!gap.from===(line!==tracks[0])&&gap.s<line.e&&gap.e>start){
          cover(start,gap.s);
          start=gap.e;
        }
        cover(start,line.e);
      }
    }
  }
}

// 不規則的山稜與山腳陰影。同一份幾何以不同寬高、方向沿線重用。
function metroRidge(T){
  const vertices=[],colors=[],indices=[];
  const segments=30,levels=7;
  for(let k=0;k<=levels;k++){
    const t=k/levels;
    for(let i=0;i<segments;i++){
      const a=i*2*Math.PI/segments;
      const r=Math.pow(1-t,.63)*(.88+.1*Math.cos(a*5)+.22*rnd(i*5+k));
      const y=t+(rnd(i*9+k)-.48)*.19*Math.sin(t*Math.PI);
      vertices.push(r*Math.cos(a)+t*.22,y-.06,r*Math.sin(a)-t*.21);
      const c=.36+.12*Math.sin(a*4)+t*.42+rnd(27*i+k)*.09;
      colors.push(c*.74,c,c+.16*t);
      if(k===levels) continue;
      const m=k*segments+i,n=k*segments+(i+1)%segments;
      indices.push(m,m+segments,n,n,m+segments,n+segments);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeVertexNormals();
  return g;
}

function metroLandscape({T,inst,ribbon,M,tex,BLOCK},boxes,lamps){
  const art=R3x.metroArt;
  const light=['k','v','c'].includes(ROUTE.metro);
  // Keep each street straight through the points where the rails fan out.
  const way=R3x.metroWay;
  let ground=light?-.24:-10;
  const glow=(...args)=>add(lamps,...args);
  const solid=new T.BoxGeometry(1,1,1);
  const crowns=[],trunks=[],hills=[],blocks=[[],[],[]],tanks=[],roofs=[],landmarks=[],signs=[];
  const plaster=[0xe5d1b8,0xf7efe4,0xb9c8c8,0xe6c1a9,0xd8dfe4,0xc7b2a3];
  const glass=[0xaac8df,0x80b3b4,0xccd5df,0xa2aeb8];
  const add=(list,s,lat,h,sx,sy,sz,c,az=0,ry=0,ax=0)=>list.push({s,lat,h,sx,sy,sz,c,az,ry,ax});
  const detail=(...args)=>add(landmarks,...args);
  // 河面細光，與岸線的方向一致。
  const water=art?.water||new T.MeshPhongMaterial({color:0x578da1,specular:0x567989,shininess:22,map:tex(256,256,ctx=>{
    ctx.fillStyle='#b1c9d4';ctx.fillRect(0,0,256,256);
    for(let i=0;i<470;i++){
      ctx.fillStyle=i%3?'#4e777e45':'#e5fafc8a';ctx.fillRect(rnd(i)*256,rnd(i+73)*256,1+rnd(i+228)*2,2+rnd(i+662)*36);
    }
  },true)});
  function tree(s,x,seed,scale=1){
    const r=(2.1+rnd(seed)*1.75)*scale,h=r*(light?1.26:2.02);
    if(art){art.tree(s,x,ground,h+r*(light?1.15:1.54),seed);return;}
    add(trunks,s,x,ground+h*.49,.37,h,.41,0x614333);
    const colors=[0x27554c,0x37664a,0x728c4a,0x507342,0x849b4e];
    const base=seed%2===0?0:1;
    for(let k=0;k<3;k++){
      add(crowns,s+(k-1)*r*.54,x+r*(rnd(seed+k)-.5),ground+h+(k===1?.68:.1)*r,
        r*.82,r*(k===1?1.06:.77),r*.92,colors[base+Math.floor(3*rnd(seed+9+k))+(k===1?1:0)],0,rnd(seed+k)*2);
    }
  }
  // Projecting shop signs share one atlas and one instanced draw per
  // visible section. Both end faces read top to bottom along the street.
  function shopSigns(){
    const boards=[['眼鏡','#186578'],['書局','#943626'],['咖啡','#674137'],['茶行','#286151'],
      ['藥局','#0a8276'],['麵館','#bf381e'],['花店','#af4e66'],['便當','#986026']];
    const map=tex(768,256,ctx=>{
      ctx.font='900 75px "PingFang TC","Microsoft JhengHei",sans-serif';
      ctx.textAlign='center';ctx.textBaseline='middle';
      boards.forEach(([name,c],i)=>{
        const x=i*96;
        ctx.fillStyle=c;ctx.fillRect(x,0,96,256);
        ctx.strokeStyle='#ffefc2';ctx.lineWidth=2;
        ctx.strokeRect(x+7,7,82,242);
        ctx.fillStyle='#fff7d9';
        for(let j=0;j<name.length;j++)ctx.fillText(name[j],x+48,81+j*95,76);
      });
    });
    const material=new T.MeshLambertMaterial({map,emissiveMap:map,emissiveIntensity:.85});
    material.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        float signNo=floor(fract(dot(instanceMatrix[3].xz,vec2(.241,.071)))*8.);
        vUv.x=(signNo+.016+.968*uv.x*abs(normal.z))*.125;
      `);
    };
    inst(solid,material,signs);
    return material;
  }
  function building(s,x,k,type,side,shops=false,base=ground){
    const h=[12,25,46][type]*(.88+rnd(k+3)*.4);
    const w=13+rnd(k+1)*6, d=15+rnd(k+2)*5;
    const y=base+h;
    const office=type===2||(type===1&&art?.frontages&&rnd(k+67)<.24);
    const palette=office?glass:plaster;
    const tone=palette[Math.floor(rnd(k+5)*palette.length)];
    add(blocks[office?2:type],s,x,base+h*.5,w,h,d,tone);
    art?.footprint?.(s,x,base,w,d);
    add(boxes,s,x,y+.1,w+.48,.3,d+.5,office?0x72838c:0xa7a49a);
    const lift=2.3+rnd(k+18)*.95;
    add(boxes,s+1,x+side*1.7,y+lift*.5,w*.42,lift,d*.38,office?0x607485:0x978f7c);
    if(shops){
      const facade=x-side*w*.5,shade=[0x347671,0x8b4a3b,0x965d31,0x365775][Math.floor(rnd(k+48)*4)];
      add(boxes,s,x+side*(1.62-w*.21),y+1.22,.2,2.01,1.24,0x4b6062);
      add(boxes,s,facade-side*1.08,base+3.52,2.48,.38,d-.4,shade);
      add(boxes,s,facade-side*1.92,base+1.78,.34,3.42,.43,0x9f9581);
      if(rnd(k+16)<.7){
        const at=s-d*.32,height=3.7+rnd(k+23)*1.77,sill=base+4.4+rnd(k+25)*Math.min(h-10,5);
        add(boxes,at,facade-side*1,sill+height*.5,2.2,height-.52,.22,0x27383e);
        add(signs,at,facade-side*1.34,sill+height*.5,1.72,height,.37);
      }
    }
    if(type===2){
      add(boxes,s-1,x,y+5,.16,9,.16,0x586876);
      add(lamps,s-1,x,y+9.55,.28,.28,.28,0xff6856);
    }else{
      if(rnd(k+11)>.46)add(roofs,s+1,x+side*1.7,y+lift+.46,w*.53,1.22,d*.55,rnd(k+10)>.5?0x477489:0x994c37);
      else add(boxes,s+1,x+side*1.7,y+lift,w*.46,.21,d*.44,0x6a7a80);
      add(tanks,s-4,x-side*3.6,y+1.42,.96,2.36,.96,0xb7c4ca);
    }
  }
  // The red arches of Guandu Bridge cross the river beside the railway.
  // Each arch is perpendicular to the alignment at the bridge approach.
  function guandu(s,side){
    const y=ground+6.6;
    const box=(z,x,h,w,b,d,c,angle=0)=>detail(s+z,x*side,h,w,b,d,c,angle*side);
    box(0,174,y,312,1.35,10,0x958986);
    for(const z of [-4.6,4.6]){
      box(z,174,y+.85,312,.54,.42,0xc24732);
      for(const mid of [72,175,278]){
        for(let i=-12;i<12;i++){
          const h=t=>y+1.1+27*(1-(t/12)**2);
          const dy=h(i+1)-h(i),x=mid+(i+.5)*4.2;
          box(z,x,(h(i)+h(i+1))/2,Math.hypot(4.2,dy)+.1,1.24,1.23,0xd4412f,Math.atan2(dy,4.2));
          if(i!==-12)box(z,x-2.1,(h(i)+y)*.5,.21,h(i)-y,.19,0xb33d2a);
          if(i%3===0)box(0,x-2.1,h(i)-.2,.57,.62,9.3,0xc44232);
        }
      }
    }
    for(const x of [20,123,226,329]){
      box(0,x,ground+2.92,3.7,6.9,8.4,0x848c86);
      box(0,x,y-.91,4.2,1.4,10,0xa8b2a7);
    }
  }
  // Change from streets to floodplain, levees, open water and back. Road
  // traffic, where present, runs parallel to the train on a separate deck.
  function crossRiver(a,b,roadSide,seed){
    const y=ground, bank=0x83978c;
    ribbon(a,b,5,[[-238,y+.12],[238,y+.12]],water,{u:.05,v:.03});
    for(const [end,d] of [[a,-1],[b,1]]){
      for(const [t,w,h,c] of [[.5,1.3,1.26,bank],[3,4,1.68,0xacb2a6],[7,4,1.75,0x975745],[10,2,1.37,bank]])
        detail(end+d*t,0,y+h/2,445,h,w+.02,c);
      for(let x=-190;x<190;x+=11){
        const n=seed+x;
        if(Math.abs(x)>13&&art){
          art.reeds(end,x,y+1.1,1.18+rnd(n),n);
          art.tree(end+d*(14+7*rnd(n+8)),x,y,4+5*rnd(n+9),n);
        }
        if(Math.abs(x)<14||x%3!==0)continue;
        detail(end+d*5,x,y+3.99,.16,4.9,.17,0x425562);
        glow(end+d*5,x,y+6.51,.72,.18,.61,0xffedbb);
      }
    }
    if(!roadSide)return;
    const x=roadSide*46,top=-1.25;
    // Ease the road deck back down to grade behind both flood walls.
    for(const [end,sign] of [[a-18,-1],[b+18,1]]){
      const far=end+sign*120,lo=Math.min(end,far),hi=Math.max(end,far);
      const rise=s=>(y+.1-top)*smooth(0,120,Math.abs(s-end));
      ribbon(lo,hi,4,[[x-6,top],[x+6,top]],M.road,{rise,u:.085,v:.08});
      for(const d of [-1,1]){
        const r=x+6*d;
        ribbon(lo,hi,4,[[r,top+.9],[r,top-1],[r-d*1.1,top-1],[r-d*1.1,top+.22]],M.concrete,{rise});
        for(let j=1;j<6;j++){
          const s=end+sign*j*19,h=top+rise(s)-y;
          detail(s,r-d*3,y+h*.5,1.68,h,2.51,0x838d8c);
        }
      }
    }
    ribbon(a-18,b+18,3,[[x-6,top-1],[x-6,top],[x+6,top],[x+6,top-1]],M.road,{u:.085,v:.08});
    art?.roadside?.(a-18,b+18,x,top);
    for(const sign of [-1,1]){
      const r=x+sign*6;
      ribbon(a-18,b+18,3,[[r,top-.82],[r,top+.89],[r+sign*.4,top+.89]],M.concrete);
      for(let s=a-12;s<b+18;s+=24){
        detail(s,r,top+3.45,.15,6.9,.18,0x465a60);
        detail(s,r-sign*1.1,top+6.9,2.3,.15,.17,0x465a60);
        glow(s,r-sign*2.07,top+6.76,.76,.19,.33,0xffe9ac);
        detail(s,r-sign*3.2,(y+top)/2,1.82,top-y,2.4,0x8d968e);
      }
    }
  }

  // Low riverside embankment, edge path and alternating groups of reed
  // beds break up the view from the side window without hiding the river.
  function embankment(a,b,seed,shore,side,edge){
    const y=ground,X=d=>edge+side*d;
    ribbon(a,b,6,[[X(23),y+.06],[X(19),y+1.26],[X(15.4),y+1.26],[X(12),y+.07]],M.concrete);
    ribbon(a,b,6,[[X(19),y+1.285],[X(15.4),y+1.285]],path);
    for(let s=a+2;s<b;s+=5){
      const k=seed+Math.round(s);
      add(boxes,s,X(18.82),y+1.72,.115,.91,.11,0x666f74);
      if(art&&rnd(k)>.28)art.reeds(s,X(22.31),y+.17,1.38+rnd(k+7)*.86,k);
      if(rnd(k+4)>.87){
        add(boxes,s,X(15.6),y+3.57,.11,4.63,.14,0x425056);
        add(lamps,s,X(15.92),y+5.92,.88,.18,.21,0xffe2a6);
      }
      if(!shore&&Math.round((s-a-2)/5)%5===0&&rnd(k+17)<.66){
        const r=rnd(k+6);
        if(art)art.reeds(s,side*(154+r*5),y+.15,2.4+1.2*r,k+51);
        if(r>.24)building(s,side*(185+r*27),k+30,r>.77?1:0,side);
      }
    }
    ribbon(a,b,5,[[X(18.88),y+2.17],[X(18.88),y+2.26],[X(18.75),y+2.26]],M.gray);
  }
  const sides=[-1,1],path=new T.MeshLambertMaterial({color:0x914d43});
  // One 25 m repeat aligns the gutters and the night pool with each
  // luminaire. The outer half is the paved forecourt of the arcade.
  let street,district;
  // The rear streets fall between the rows of buildings, at about
  // 48 m and 88 m from the track. Use one map for both directions.
  function districtMaterial(){
    return new T.MeshLambertMaterial({map:tex(384,384,(ctx,w,h)=>{
      const rect=(x,y,a,b,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,a,b);};
      rect(0,0,w,h,'#787774');
      rect(22,0,122,h,'#888e89');
      rect(148,0,41,h,'#5e7455');
      for(let x=196;x<w;x+=19)rect(x,0,1,h,'#525459');
      for(let y=0;y<h;y+=24){
        rect(25,y,110,1,'#534e48');
        rect(195,y,46,1,'#d1cdb6');
      }
      rect(42,0,77,h,'#494f56');
      for(const x of [45,114])rect(x,0,2,h,'#c1c1b2');
      for(let y=0;y<h;y+=48)rect(80,y,2,22,'#b69c54');
      rect(0,148,w,67,'#494f56');
      for(const y of [150,211]){
        rect(0,y,39,2,'#c0bfae');rect(122,y,w-122,2,'#c0bfae');
      }
      for(let x=49;x<113;x+=9){
        rect(x,127,5,20,'#c2c1b7');rect(x,216,5,20,'#c2c1b7');
      }
    },'tile')});
  }
  function streetMaterial(){
    const map=tex(512,512,(ctx,w,h)=>{
      const stripe=(x,width,c)=>{ctx.fillStyle=c;ctx.fillRect(x,0,width,h);};
      stripe(0,w,'#545960');
      for(const x of [9,177])stripe(x,2,'#efebe2');
      for(const x of [89,95])stripe(x,2,'#edbd4c');
      stripe(184,328,'#989590');
      stripe(184,4,'#d3cbbc');stripe(188,3,'#b94839');
      stripe(214,4,'#bb9758');
      const shade=ctx.createLinearGradient(0,0,w,0);
      for(const [p,c] of [[0,'#11172577'],[.18,'#1a243508'],[.41,'#12222b28'],[.72,'#121d2d79'],[1,'#142234aa']])shade.addColorStop(p,c);
      for(let y=0;y<h;y+=16){
        ctx.fillStyle='#46465142';ctx.fillRect(191,y,321,1);
        ctx.fillStyle='#262b32';ctx.fillRect(181,y,3,11);
      }
      for(let x=224;x<w;x+=16)stripe(x,1,'#46465142');
      for(let i=0;i<4500;i++){
        ctx.fillStyle=i%2?'#fcf5f524':'#090a181c';
        ctx.fillRect(rnd(i+567)*w,rnd(i)*h,1+rnd(i+31)*3,1+rnd(i+51)*5);
      }
      stripe(0,w,shade);
    },'tile');
    const emissiveMap=tex(128,128,(ctx,w,h)=>{
      const g=ctx.createRadialGradient(39,64,2,39,64,38);
      g.addColorStop(0,'#8f693b');g.addColorStop(.5,'#503728');g.addColorStop(1,'black');
      ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    },'tile');
    return new T.MeshLambertMaterial({map,emissiveMap});
  }
  function boulevard(a,b,side,edge,seed,country){
    // At grade the road passes behind the outer platform railings.
    const curb=edge+side*(light?8.2:5),x=curb+side*4.5,y=ground;
    if(country)ribbon(a,b,5,[[curb,y+.1],[curb+side*9,y+.1]],M.road,{u:1/9,v:1/13});
    else ribbon(a,b,5,[[curb,y+.1],[curb+side*25,y+.1]],street||=streetMaterial(),{u:1/25,v:1/25});
    art?.roadside?.(a,b,x,y+.11);
    for(let s=Math.ceil((a-12.5)/25)*25+12.5;s<b;s+=25){
      const key=seed+Math.round(s)+side*5;
      add(boxes,s,x+side*4.24,y+3.57,.137,7.04,.137,0x4f5f61);
      add(boxes,s,x+side*3.65,y+7.03,1.3,.14,.149,0x4f5f61);
      add(lamps,s,x+side*2.95,y+6.96,.76,.14,.29,0xffedbd);
      if(art?.roadside||rnd(key)>(country?.24:.63)||s<a+3||s>b-3)continue;
      const dir=rnd(key+6)>.5?1:-1,lane=x+dir*2.1;
      const c=[0x627888,0xd0d1ca,0x742e23,0xf1bb4c,0x394454][Math.floor(rnd(key+44)*5)];
      add(boxes,s,lane,y+.73,1.81,.92,4.49,c);
      add(boxes,s,lane,y+1.36,1.71,.57,2.91,0x243b48);
      add(boxes,s,lane,y+1.67,1.74,.1,2.68,c);
      for(const d of sides){
        add(boxes,s+1.32*d,lane,y+.42,1.85,.59,.61,0x313033);
        add(lamps,s+2.25*d,lane,y+.74,1.53,.17,.074,d===dir?0xfff3d6:0xec4326);
      }
    }
  }
  function ferrisWheel(s,side){
    const x=side*82,y=ground+60,r=31,half=Math.PI/36;
    detail(s,x,ground+11,45,22,108,0xbaab93);
    for(let i=0;i<5;i++)detail(s,x,ground+4.48*i+3,45.6,1.85,108.5,0x507987);
    detail(s,x,ground+22.45,46,1.67,110,0xf9e6cc);
    const face=x-side*23;
    for(let i=-10;i<=10;i++)detail(s+i*5.25,face,ground+11,.57,22,.47,0xc8bfad);
    for(const d of [-1,1]){
      for(let i=-4;i<=4;i++)detail(s+d*54.29,x+i*5.25,ground+11,.47,22,.64,0xe2d6ba);
      for(let i=0;i<5;i++)glow(s+d*54.54,x,ground+4.48*i+2.18,45,.1,.18,0xffcd83);
      detail(s+d*44,face-side*.8,ground+12.3,1.7,21,12.3,0x30564e);
      for(const h of [2.6,5,8])detail(s+d*44,face-side*2,ground+h,4.2,.45,14,0xe7dcc9);
    }
    for(const i of [-1,1])detail(s+i*9,x,ground+38,3.5,37,3,0x357970,0,0,-i*.42);
    for(const z of [-37,37])detail(s+z,x,ground+24,22,3,24,0xacb6ae);
    const radius=r*Math.cos(half), chord=2*r*Math.sin(half);
    for(let i=0;i<36;i++){
      const a=i*2*half, z=s+r*Math.cos(a),h=y+r*Math.sin(a);
      const mid=a+half, rz=s+radius*Math.cos(mid), rh=y+radius*Math.sin(mid);
      detail(rz,x,rh,1.2,.58,chord+.08,0xf0e2ce,0,0,mid+Math.PI/2);
      add(lamps,rz,x-side*.65,rh,.12,.18,chord,0xffedbc,0,0,mid+Math.PI/2);
      detail((s+z)*.5,x,(y+h)*.5,.19,.19,r,0xe6e0d5,0,0,a);
      detail(z,x,h-1.5,2.4,2.3,2.15,[0xe07535,0x1c776a,0x96395b,0xeac742][i%4]);
      add(lamps,z,x-side*1.25,h-1.22,.08,.61,1.65,0xffd689);
    }

    detail(s,x,y,3.2,5,5,0xe5a64d);
  }
  function lakeBridge(s,side){
    const stonework=(z,x,y,w,h,d,c,angle=0)=>detail(z,-x*side,y,w,h,d,c,-angle*side);
    // 大湖公園的拱橋沿著湖面從近岸延伸至對岸。
    const base=ground+1.3,stone=0xeeddbf;
    const deck=t=>base+17.2*Math.max(0,1-(t/34)**2);
    for(let i=-82;i<58;i+=2){
      const t=i+1,x=t-73,y=(deck(i)+deck(i+2))/2,dy=deck(i+2)-deck(i);
      const len=Math.hypot(2,dy)+.05,angle=Math.atan2(dy,2);
      stonework(s,x,y,len,.78,4,stone,angle);
      const arch=base+Math.sqrt(Math.max(0,16*16-t*t));
      if(Math.abs(t)<32) stonework(s,x,(arch+y)*.5,2.05,y-arch,3.7,0xc7bca6);
      if(Math.abs(t)>18&&Math.abs(t)%8===1) stonework(s,x,ground+.6,1.5,1.5,3.6,0x928b78);
      for(const side of [-1,1]){
        const z=s+side*1.85;
        stonework(z,x,y+1.04,.22,1.35,.22,stone);
        stonework(z,x,y+1.7,len,.23,.23,stone,angle);
      }
    }
    for(let i=-12;i<12;i++){
      const a=(i+.5)*Math.PI/24;
      stonework(s,-73+16*Math.sin(a),base+16*Math.cos(a),2.18,1.6,4,stone,-a);
    }
  }
  function tower(s,x){
    // 跨過市中心時的遠景剪影。
    detail(s,x,ground+21,24,42,24,0x41787e);
    for(let j=0;j<8;j++){
      const y=ground+j*10+42;
      detail(s,x,y+5,16,10,16,0x246277);
      detail(s,x,y+9,18,2,18,0x548b93);
      detail(s,x,y+9.9,18.2,.34,18.2,0xb7cdbe);
    }
    detail(s,x,ground+128,7,14,7,0x41636e);
    detail(s,x,ground+142,1,16,1,0xc3c6bc);
  }
  function airportTower(s,dir){
    const x=dir*60;
    detail(s,x,ground+20,6,40,6,0xbfc5c9);
    for(const [h,w,d,c] of [[38,12,5,0xc6c8b7],[41,14,2,0x3d5262],[44,12,4,0x244257],[46,15,.9,0xe7e8dc],[50,.4,8,0xc6cbd1]]) detail(s,x,ground+h,w,d,w,c);
    detail(s-25*dir,x+38*dir,ground+5,14,10,89,0x8b9ca2);
    detail(s-25*dir,x+38*dir,ground+10,17,1,92,0xdfe5e4);
    for(let k=-5;k<6;k++) add(lamps,s+k*9,x-23*dir,ground+.5,.36,.37,.42,0x448cff);
  }
  const kaohsiung=ROUTE.metro==='c'&&metroKaohsiung({T,inst,ribbon,M,tex,art,water,tree,detail,glow,building,ferrisWheel});
  function outdoors(a,b,st,station=false){
    const corridor=metroCorridor(a,b,st,station);
    const {key,dir,at,parts,crossing}=corridor;
    if(kaohsiung){
      ground=RT-.2;
      if(kaohsiung(a,b,st,station,corridor))return;
      for(const part of parts)roadside(part,station,dir);
      return;
    }
    const anxin=key==='K08-K09';
    ground=light&&!anxin?-.24:-10;
    for(const part of parts){
      const {a,b,stop,wet}=part;
      if(wet)crossRiver(a,b,crossing[2]*dir,stationDesign(stop,0).seed);
      else roadside(part,station,dir);
    }
    if(anxin)metroAnxin({a,b,dir,detail,glow});
    if(key==='R14-R15'){
      const s=at(.65),x=dir*126;
      add(hills,s,x+dir*28,ground-1,99,37,148,0x285644);
      for(const d of [-1,1])add(hills,s+d*23,x-dir*16,ground-1,66,31,93,0x365945);
      metroGrandHotel({T,inst,detail,glow,s,x,y:ground+23});
      for(let t=-96;t<100;t+=5)art?.tree(s+t,x-dir*(40+rnd(t)*18),ground,18+13*rnd(t+5),t+119);
      // The park opens out after Yuanshan, and the city returns around Shilin.
      for(const side of sides)for(let i=0;i<14;i++){
        const t=at(.8+i*.013);
        building(t,dir*side*(side>0?104:69),314+i,side>0?0:1,side*dir);
      }
    }
    if(key==='R25-R26'&&a<at(.46)&&at(.46)<b)guandu(at(.46),-dir);
    if(key==='BR20-BR21')lakeBridge(at(.145),dir);
    if(key==='BR15-BR16')ferrisWheel(at(.17),dir);
    if(station&&st.code==='BR09')tower(st.pos,dir*187);
    if(station&&['A11','A15'].includes(st.code))airportTower(st.pos-46,dir);
    if(!light)for(let s=a+6;s<b;s+=24){
      const near=way.nearEdge(s),far=way.farEdge(s);
      // A lower return guideway needs the full central opening.
      if(way.stacked.length&&way.stacked[0].rise(s)<-6.8){
        for(const x of [-3.38,3.38])add(boxes,s,x,-6.15,1.02,8.4,2.4,0x909fa5);
        continue;
      }
      const mid=-(near+far)/2,extra=far-near-LOOP_LAT;
      // A long cap over two islands needs intermediate columns.
      const columns=extra<=5?1:Math.ceil(extra/14)+1;
      for(let j=0;j<columns;j++){
        const dx=columns===1?0:extra*(j/(columns-1)-.5);
        add(boxes,s,mid+dx,-6.16,3,8.2,2.41,0x949a98);
      }
      add(boxes,s,mid,-2.43,8.85+extra,.88,2.91,0xa9aaa1);
      add(boxes,s,mid,-3.06,6.21+extra,.5,2.67,0x888c89);
      for(const d of sides)add(boxes,s,mid+d*(4.86+extra/2),-.57,.099,1.1,.12,0x6e7675);
    }
  }
  function roadside({a,b,stop:st,bank,ocean:isCoast,park},station,dir){
    const river=!!bank;
    const country=['lb','sb','k'].includes(ROUTE.metro)||['A10','A11','A15','A16','R23','R24','R25','BR01','BR03','R21'].includes(st.code);
    const seed=stationDesign(st,0).seed;
    if(country||river||park)ribbon(a,b,8,[[-250,ground],[250,ground]],art?.plateau||M.grass,{u:.07,v:.07});
    for(const side of [-1,1]){
      // The widest interchange on the route must not push streets away
      // from the cab for the whole trip. Allow for either end of a fan.
      const edge=side===1?Math.max(0,-way.nearEdge(a),-way.nearEdge(b)):Math.min(-LOOP_LAT,-way.farEdge(a),-way.farEdge(b));
      const shore=side===bank,garden=park===2||park===side;
      if(!country&&!river&&!park)ribbon(a,b,10,[[-LOOP_LAT/2,ground],[side*246,ground]],district||=districtMaterial(),{u:1/40,v:1/48});
      if(shore){
        embankment(a,b,seed,isCoast,side,edge);
        ribbon(a,b,8,[[side*(isCoast?265:160),ground+.12],[edge+side*16,ground+.12]],water,{u:.052,v:.03});
        ribbon(a,b,5,[[edge+side*16,ground+.18],[edge+side*12,ground+.18]],M.concrete);
        if(!isCoast){
          for(let at=a+4;at<b;at+=12){
            const n=seed+Math.round(at-st.pos);
            if(art)art.tree(at,side*163,ground,9+rnd(n)*13,n);
            else add(crowns,at,side*160,ground+1,7,4+rnd(n)*8,12,0x325943);
          }
        }
      }else if(garden){
        ribbon(a,b,7,[[edge+side*21,ground+.1],[edge+side*25,ground+.1]],path);
        for(let s=a+5;s<b;s+=12){
          const k=seed+Math.round(dir*(s-st.pos));
          tree(s,edge+side*(59+rnd(k)*25),k,1.07);
          tree(s,edge+side*(97+rnd(k+5)*25),k+22,1.18);
          if(art&&rnd(k+14)<.62)art.reeds(s,edge+side*26,ground,.93+rnd(k+31),k+19);
        }
      }else{
        boulevard(a,b,side,edge,seed,country);
        for(let s=a+13;s<b-7;s+=24){
          const i=seed+Math.round(s-st.pos)+side*17;
          for(let row=0;row<3;row++){
            const k=i+row*103;
            if(rnd(k)<(country?.71:light?.52:.19)){
              if(art&&!country)for(const dz of [-7,0,6]){
                art.tree(s+dz,edge+side*(27+row*38+rnd(k+dz)*7),ground,7+8*rnd(k+dz+6),k+dz);
              }
              continue;
            }
            const type=row>0&&!country&&rnd(k+9)>.52?2:country||light||rnd(k+8)<.55?0:1;
            const shops=row===0&&!country;
            const setback=shops?(light?31:28)+rnd(k+4)*3:30+row*38+rnd(k+4)*11;
            building(s,edge+side*setback,k,type,side,shops);
            if(art&&shops)art.tree(s+6,edge+side*54,ground,8+8*rnd(k+49),k+77);
          }
        }
      }
      if(art&&(light||shore))for(let s=a+1;s<b;s+=ROUTE.metro==='c'?5:2){
        const key=seed+Math.round(s*17)+side;
        if(!shore&&station)continue;
        art.reeds(s,edge+side*(shore?11.66:4.16),ground,.96+rnd(key)*.73,key);
      }
      for(let s=a+3;s<b;s+=8){
        const k=seed+Math.round(s-st.pos)+side;
        if(rnd(k)<(shore?.78:country?.08:.32)) continue;
        const x=edge+side*((shore?12:light?18:15)+rnd(k+5)*1.5);
        tree(s,x,k,country?1.47:shore?1:.68+.35*rnd(k+63));
        if(art&&!shore&&rnd(k+12)<.45)art.tree(s+2.1,x+side,ground,2.8+rnd(k+13)*2.5,k+114);
      }
      if(ROUTE.metro==='c'&&!(side===-dir&&['C14','C15','C16','C17','C18','C19','C20'].includes(st.code)))continue;
      for(let s=a+25;s<b;s+=96){
        const k=seed+Math.round(s-st.pos);
        const high=country||river||garden;
        const size=(high?54:25)+rnd(k)*42;
        const x=edge+side*(shore?(isCoast?348:255):high?237:272);
        add(hills,s,x,ground-4,high?96:125,size,159,rnd(k+2)>.54?0x30655f:0x385969,0,rnd(k+8)*.6);
        if(high) add(hills,s+41,x+side*90,ground-4,132,size*1.64,198,0x416788,0,.92*rnd(k+1));
      }
    }
  }
  function finish(){
    const facades=[];
    if(art?.frontages){
      inst(solid,art.frontages[0],blocks[0].concat(blocks[1]));
      inst(solid,art.frontages[1],blocks[2]);
    }else{
      for(const [i,list] of blocks.entries())if(list.length){
        const facade=railFacade(T,tex,[5,10,17][i],i===2);
        inst(solid,facade,list);
        facades.push(facade);
      }
    }
    if(signs.length)facades.push(shopSigns());
    if(street)facades.push(street);
    inst(solid,M.white,landmarks);
    if(tanks.length){
      const map=tex(32,128,ctx=>{
        ctx.fillStyle='#d8dddf';ctx.fillRect(0,0,32,128);
        for(const y of [4,13,38,91,116,123]){
          ctx.fillStyle='#687984';ctx.fillRect(0,y,32,3);
          ctx.fillStyle='#ffffff';ctx.fillRect(0,y-2,32,2);
        }
      });
      inst(new T.CylinderGeometry(1,1,1,9),new T.MeshPhongMaterial({map,specular:0xc6dce2,shininess:23}),tanks);
    }
    inst(new T.ConeGeometry(.78,1,4).rotateY(Math.PI/4),M.metalRoof,roofs);
    inst(solid,M.trunk,trunks);
    inst(M.canopy||solid,M.leaves||M.crown,crowns);
    inst(metroRidge(T),art?.hills||new T.MeshLambertMaterial({vertexColors:true}),hills);
    art?.finish();
    R3x.facades=facades;
  }
  return {outdoors,finish};
}

// 即時光只照顧玩家附近的軌道、列車與柱體。進隧道漸暗，進站前恢復月台亮度。
function metroExposure(s){
  R3x.gateMotion?.();
  const lerp=(a,b,t)=>a+(b-a)*t;
  const segments=R3x.tubes;
  const tube=segments.find(([a,b])=>s>=a&&s<=b);
  const morning=R3x.outdoor;
  // Both ends of an underground stop join a tunnel. Interpolate from
  // skylight only at a surface portal, never between tunnel and platform.
  const station=.6;
  let dim=0;
  if(tube){
    if(!tube[2])dim=station;
    else{
      const i=segments.indexOf(tube);
      const left=segments[i-1]?.[1]===tube[0]?station:0;
      const right=segments[i+1]?.[0]===tube[1]?station:0;
      dim=Math.min(lerp(left,1,smooth(0,34,s-tube[0])),lerp(right,1,smooth(0,34,tube[1]-s)));
    }
  }
  R3.sun.intensity=lerp(morning.sun,.065,dim);
  R3.hemi.intensity=lerp(morning.hemi,.23,dim);
  R3.hemi.color.copy(morning.color).lerp(R3x.tunnelTint,dim);
  // Culled tunnels must fade out before the last visible track section.
  // A portal behind the cab should not light the far end of the tunnel.
  // Passenger and exterior views can turn back towards the entrance.
  const cover=Math.min(1,dim/station);
  R3.scene.fog.color.copy(morning.fog).lerp(R3x.tunnelFog,cover);
  R3.scene.fog.near=lerp(120,23,dim);
  R3.scene.fog.far=lerp(800,lerp(306,215,dim),cover);
  const freeLook=S.passenger||S.onPlatform||S.film||S.phase==='title';
  R3.sky.visible=!tube||R3x.metroPortals.some(p=>Math.abs(p-s)<285&&(p>=s||freeLook));
  R3.stars.visible=R3.sky.visible&&LOOKS[ENV.key].stars;
  R3.scene.background=R3.sky.visible?null:R3.scene.fog.color;
  return !!tube;
}

// A long line can have thousands of static meshes. Keep a short window around the train.
// Bounding boxes are computed once; moving stock, signals and the camera are outside this set.
function metroVisibility(T,objects){
  const ranges=[];
  for(const object of objects){
    if(!object.visible) continue;
    if(object.isInstancedMesh){
      const interval=object.userData.interval;
      if(interval) ranges.push({object,interval});
    }else{
      const box=new T.Box3().setFromObject(object);
      if(!box.isEmpty()) ranges.push({object,box});
    }
  }
  const point=new T.Vector3();
  let previous=-Infinity, covered=false;
  return (position,f,inside)=>{
    if(inside===covered&&Math.abs(position-previous)<10) return;
    previous=position;covered=inside;
    const radius=inside?315:835;
    point.set(f.x,f.y,f.z);
    for(const {object,box,interval} of ranges){
      object.visible=box?box.distanceToPoint(point)<=radius
        :interval[0]<position+radius&&interval[1]>position-radius;
    }
  };
}
