/* 三貂嶺 → 菁桐。地形、河道、橋梁與隧道取自 js/rail-map/pingxi.js，
   街屋、吊橋和天燈依實景比例簡化。寫實與方塊風格共用同一套地面。 */
export async function prepare(){
  let paint=null;
  if(STYLE==='smooth'){
    const art=import('./hualien.js?v=2026122301').then(m=>m.prepare())
      .catch(err=>console.warn('Pingxi foliage unavailable',err));
    paint=await Promise.race([art,new Promise(resolve=>setTimeout(resolve,6000))]);
  }
  return options=>build(options,paint?.(options));
}

const STREET=[5838,6283];
const FALLS=366;
const mix=(a,b,k)=>a+(b-a)*k;

function build({T,scene,M,tex,inst,ribbon},nature){
  const kit=nature?.kit, BLOCK=STYLE==='block';
  const {bridges,tunnels,terrain:grid}=corridor;
  const rows=grid.rows, cols=rows[0].length, CELL=grid.step;

  // 十分瀑布把河道分成上下兩段，其餘水面沿用高程資料。
  const water=corridor.river.map(([x,z,y],i)=>[x,z,i<=FALLS&&i>345?Math.max(y,36.4):i>FALLS&&i<400?Math.min(y,21):y]);
  const course=[];
  {
    const curve=new T.CatmullRomCurve3(water.map(([x,z])=>new T.Vector3(x,0,z)));
    for(let i=0;i<water.length-1;i++)for(let k=0;k<3;k++){
      const drop=i===FALLS&&k?1:k/3;
      const u=(i+k/3)/(water.length-1),p=curve.getPoint(u);
      course.push({x:p.x,z:p.z,y:mix(water[i][2],water[i+1][2],drop),w:mix(9.5+2.6*Math.sin(i*.21)+1.7*Math.sin(i*.57),22,1-smooth(1,5.5,Math.abs(i+k/3-FALLS-.4))),i:i+k/3});
    }
  }

  const lip=(()=>{
    const k=course.findIndex(p=>p.i===FALLS),a=course[k],b=course[k+1],l=Math.hypot(b.x-a.x,b.z-a.z);
    return {x:a.x,z:a.z,dx:(b.x-a.x)/l,dz:(b.z-a.z)/l,top:a.y+.25,low:b.y};
  })();

  /* ---------- 地面高度 ---------- */
  function hash(items,size){
    const cells=new Map();
    for(const item of items){
      const key=Math.floor(item.x/size)*4096+Math.floor(item.z/size);
      if(!cells.has(key))cells.set(key,[]);
      cells.get(key).push(item);
    }
    return (x,z,reach)=>{
      const u=Math.floor(x/size),v=Math.floor(z/size),n=Math.ceil(reach/size);
      let best=null,near=reach*reach;
      for(let i=u-n;i<=u+n;i++)for(let j=v-n;j<=v+n;j++){
        const cell=cells.get(i*4096+j);
        if(cell)for(const o of cell){
          const d=(o.x-x)**2+(o.z-z)**2;
          if(d<near){near=d;best=o;}
        }
      }
      return best;
    };
  }
  const line=[];
  for(let s=-660;s<END+960;s+=6){const f=fr(s);line.push({s,x:f.x,z:f.z,y:f.y,dx:f.dx,dz:f.dz,rx:f.rx,rz:f.rz});}
  const nearLine=hash(line,40),nearWater=hash(course,40);
  const within=(list,s,pad=0)=>list.find(([a,b])=>s>a-pad&&s<b+pad);
  const inside=s=>!!within(tunnels,s);
  const portal=5;
  function dem(x,z){
    const u=(x-grid.x)/CELL,v=(z-grid.z)/CELL,i=Math.floor(u),j=Math.floor(v);
    if(i<0||j<0||i>=cols-1||j>=rows.length-1)return null;
    const a=rows[j][i],b=rows[j][i+1],c=rows[j+1][i],d=rows[j+1][i+1];
    if(a==null||b==null||c==null||d==null)return null;
    return mix(mix(a,b,u-i),mix(c,d,u-i),v-j);
  }
  // 月台、老街和平交道需要較寬的平地。
  const yards=[...STATIONS.map((st,i)=>[st.pos-PL+12,st.pos+36,26,i===2?13:9]),[...STREET,22,22],
    ...CROSSINGS.map(c=>[c-9,c+9,34,34])];
  function level(s,lat){
    let w=7;
    for(const [a,b,left,right] of yards)w=Math.max(w,7+((lat<0?left:right)-7)*smooth(a-24,a,s)*(1-smooth(b,b+24,s)));
    return w;
  }
  function gap(s){
    const b=within(bridges,s);
    if(!b)return 0;
    const span=b[1]-b[0];
    return clamp(span*.19,2.4,9)*Math.min(1,Math.min(s-b[0],b[1]-s)/3.2);
  }
  const at={h:0,raised:false,d:1e9,s:0,lat:0};
  function sample(x,z){
    const base=dem(x,z);
    if(base===null)return null;
    let h=base,flat=7,y=0,open=false;
    at.raised=false;at.d=1e9;
    const n=nearLine(x,z,72);
    if(n){
      const px=x-n.x,pz=z-n.z,along=px*n.dx+pz*n.dz;
      const s=n.s+along,lat=px*n.rx+pz*n.rz,d=Math.abs(lat);
      at.s=s;at.lat=lat;at.d=d;y=elevAt(s);
      const bore=within(tunnels,s,-portal);
      if(bore){
        h=Math.max(base,y+7.7-Math.max(0,d-9)*.7);
        at.raised=d<18;
      }else if(s>END+72)h=d<9?Math.max(base,y+.7):base;
      else{
        flat=level(s,lat);
        const slope=Math.max(0,d-flat);
        const drop=gap(s);
        let cut=clamp(base,y-.35-slope*.72,y-.35+slope*.85);
        if(drop)cut=Math.min(cut,y-drop+Math.max(0,d-17)*.5);
        h=mix(cut,base,smooth(flat<14?34:44,62,d));
        // 十分瀑布前保留從右側車窗望下去的視線。
        if(lat>7){
          const open=smooth(4570,4610,s)*(1-smooth(4722,4760,s));
          if(open)h=mix(h,Math.min(h,y-.5-(d-7)*.4),open);
        }
        open=true;
      }
    }
    const r=nearWater(x,z,44);
    if(r){
      const d=Math.hypot(r.x-x,r.z-z),bed=r.y-1.2+Math.max(0,d-r.w)*.62;
      let low=Math.min(h,bed);
      if(open&&at.d<46&&!gap(at.s))low=Math.max(low,y-.35-Math.max(0,at.d-flat)*1.25);
      low=Math.max(low,r.y-1.2);
      if(!at.raised)h=mix(h,low,1-smooth(r.w+8,r.w+21,d));
    }
    // 瀑布唇線下游直接落到潭底，避免岩壁斜面穿出水幕。
    {
      const px=x-lip.x,pz=z-lip.z,down=px*lip.dx+pz*lip.dz,off=Math.abs(pz*lip.dx-px*lip.dz);
      if(down>.6&&down<22&&off<23)h=Math.min(h,lip.low-1.2);
    }
    return at.h=h;
  }
  function world(s,lat){const f=fr(s);return [f.x+f.rx*lat,f.z+f.rz*lat,f.y];}
  function groundAt(s,lat){
    const [x,z,y]=world(s,lat),h=sample(x,z);
    return h===null?null:h-y;
  }

  /* ---------- 山坡網格：軌道與河邊加密，其他地方維持 60 公尺 ---------- */
  const steps=W<700?10:12,fine=CELL/steps;
  function hills(){
    const pos=[],flags=[],where=[],index=new Map(),tiles=new Map(),tint=[];
    const wide=cols*steps+1;
    function vertex(a,b){
      const key=b*wide+a;
      let k=index.get(key);
      if(k!==undefined)return k;
      const x=grid.x+a*fine,z=grid.z+b*fine;
      const h=sample(x,z)??rows[Math.round(b/steps)]?.[Math.round(a/steps)]??0;
      k=pos.length/3;index.set(key,k);
      pos.push(x,h,z);
      flags.push(at.raised?1:0);where.push(at.d);
      if(!kit){
        const c=new T.Color([0x416b3c,0x4d7a43,0x5b8449,0x3b6240][Math.floor(rnd(k+7)*4)]);
        if(at.d<12)c.lerp(new T.Color(0x8b9a5c),.45);
        tint.push(c.r,c.g,c.b);
      }
      return k;
    }
    function tri(list,a,b,c){
      const f=flags[a]+flags[b]+flags[c];
      // 隧道口前後的三角形由洞門遮住。
      if(f>0&&f<3&&Math.min(where[a],where[b],where[c])<4)return;
      list.push(a,b,c);
    }
    for(let j=0;j<rows.length-1;j++)for(let i=0;i<cols-1;i++){
      if([rows[j][i],rows[j][i+1],rows[j+1][i],rows[j+1][i+1]].some(v=>v==null))continue;
      const x=grid.x+(i+.5)*CELL,z=grid.z+(j+.5)*CELL;
      const key=Math.floor(i/4)*1000+Math.floor(j/4);
      if(!tiles.has(key))tiles.set(key,[]);
      const list=tiles.get(key);
      const n=(nearLine(x,z,106)||nearWater(x,z,76))?steps:1,k=steps/n;
      for(let v=0;v<n;v++)for(let u=0;u<n;u++){
        const a=i*steps+u*k,b=j*steps+v*k;
        const p=vertex(a,b),q=vertex(a+k,b),r=vertex(a,b+k),t=vertex(a+k,b+k);
        if((u+v)&1){tri(list,p,r,q);tri(list,q,r,t);}
        else{tri(list,p,r,t);tri(list,p,t,q);}
      }
    }
    const whole=new T.BufferGeometry(),all=[];
    for(const list of tiles.values())for(const i of list)all.push(i);
    const position=new T.Float32BufferAttribute(pos,3);
    whole.setAttribute('position',position);whole.setIndex(all);whole.computeVertexNormals();
    const material=kit?new T.ShaderMaterial({
      side:T.DoubleSide,toneMapped:false,
      uniforms:{...kit.weather,forest:{value:kit.forest},rice:{value:kit.rice},gravel:{value:kit.gravel}},
      vertexShader:`varying vec3 p,n;void main(){
        p=position;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
      fragmentShader:kit.hillside+`
        uniform sampler2D rice, gravel;
        void main(){
          float d=length(cameraPosition-p);
          vec3 c=hillColor();
          float close=1.-smoothstep(34.,170.,d);
          if(close>.0){
            vec3 up=normalize(n);
            vec3 blade=texture2D(rice,p.xz*.13).rgb;
            vec3 litter=texture2D(forest,p.xz*.027).rgb;
            float patchy=valueNoise(p.xz*.11), damp=valueNoise(p.xz*.023+4.);
            vec3 soil=mix(vec3(.13,.25,.11),vec3(.36,.47,.19),patchy)*(.48+.96*blade.g);
            soil=mix(soil,soil*vec3(.67,.82,.6)+litter*.15,damp);
            vec3 stone=texture2D(gravel,vec2(p.x+p.z,p.y*1.7)*.055).rgb;
            float strata=valueNoise(vec2(p.y*1.3,(p.x+p.z)*.05));
            vec3 rock=mix(vec3(.27,.30,.27),vec3(.58,.55,.46),strata*.6+stone.g*.4)*(.6+.55*stone.r);
            rock=mix(rock,vec3(.18,.30,.14),.55*smoothstep(.35,.8,patchy));
            soil=mix(soil,rock,smoothstep(.17,.42,1.-up.y));
            soil*=.66+.5*max(dot(up,sunDir),0.);
            c=mix(c,mix(lightAt(soil),air,smoothstep(20.,mix(mix(1250.,550.,rain),280.,veil),d)),close);
          }
          gl_FragColor=outputColor(c);
          #include <encodings_fragment>
        }`
    }):new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide});
    const color=kit?null:new T.Float32BufferAttribute(tint,3);
    const group=new T.Group(),v=new T.Vector3();
    group.name='pingxi-hills';
    for(const list of tiles.values()){
      if(!list.length)continue;
      const g=new T.BufferGeometry(),box=new T.Box3();
      g.setAttribute('position',position);g.setAttribute('normal',whole.attributes.normal);
      if(color)g.setAttribute('color',color);
      g.setIndex(list);
      for(const i of list)box.expandByPoint(v.fromBufferAttribute(position,i));
      g.boundingSphere=box.getBoundingSphere(new T.Sphere());
      const mesh=new T.Mesh(g,material);
      mesh.receiveShadow=!kit;
      group.add(mesh);
    }
    scene.add(group);
  }

  /* ---------- 依里程分批繪製 ---------- */
  const batches=[],boxes=[],glows=[];
  const cube=new T.BoxGeometry();
  const box=(s,lat,h,sx,sy,sz,c,az=0,ax=0,ry=0)=>boxes.push({s,lat,h,sx,sy,sz,c,az,ax,ry});
  function batch(geometry,material,items,range=640,cast=false){
    const chunks=new Map();
    for(const item of items){
      const from=Math.floor(item.s/240)*240;
      if(!chunks.has(from))chunks.set(from,[]);
      chunks.get(from).push(item);
    }
    for(const [from,list] of chunks){
      const mesh=inst(geometry,material,list,{cast,receive:true,managed:true});
      batches.push({mesh,lo:from-range,hi:from+240+range});
    }
  }

  /* ---------- 基隆河 ---------- */
  const flow=kit?kit.surface(`
    uniform sampler2D gravel;
    vec3 surfaceColor(float d){
      float across=abs(road.x);
      float ledge=valueNoise(p.xz*.11), fine=valueNoise(p.xz*.55);
      // 河床的砂岩平台和壺穴在水邊露出。
      float shore=smoothstep(.56,.93,across+.42*(ledge-.5));
      float ripple=valueNoise(vec2(road.x*7.+p.x*.05,road.y*.55-time*1.3));
      float slow=valueNoise(vec2(road.x*3.,road.y*.13-time*.32));
      vec3 deep=mix(vec3(.06,.23,.19),vec3(.22,.47,.38),slow*.7+ledge*.3);
      deep=mix(deep,vec3(.55,.71,.74),.34*smoothstep(30.,260.,d)+.12*ripple);
      deep+=.24*smoothstep(.72,.95,ripple*.7+slow*.35)*(1.-smoothstep(60.,240.,d));
      vec3 stone=texture2D(gravel,p.xz*.07).rgb*vec3(.66,.63,.55)+.1*fine;
      stone*=.62+.4*smoothstep(.2,.55,valueNoise(p.xz*.8+9.));
      vec3 c=mix(deep,stone,shore);
      return c+.30*(1.-smoothstep(.0,.12,abs(shore-.18)))*ripple;
    }`,{gravel:{value:kit.gravel}})
    :new T.MeshLambertMaterial({color:0x4b8a86,side:T.DoubleSide});
  function river(){
    let pos=[],uv=[],index=[],run=0;
    const flush=()=>{
      if(!pos.length)return;
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setIndex(index);g.computeVertexNormals();
      scene.add(new T.Mesh(g,flow));
      pos=[];uv=[];index=[];
    };
    course.forEach((p,i)=>{
      const a=course[Math.max(0,i-1)],b=course[Math.min(course.length-1,i+1)];
      const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;
      if(i)run+=Math.hypot(p.x-course[i-1].x,p.z-course[i-1].z);
      const w=p.w+2.4;
      for(const side of [-1,1]){pos.push(p.x-dz/l*w*side,p.y,p.z+dx/l*w*side);uv.push(side,run);}
      const k=pos.length/3;
      if(k>2)index.push(k-4,k-2,k-3,k-3,k-2,k-1);
      if(pos.length>360){flush();for(const side of [-1,1]){pos.push(p.x-dz/l*w*side,p.y,p.z+dx/l*w*side);uv.push(side,run);}}
      // 瀑布上下緣各自收尾。
      if(p.i===FALLS)flush();
    });
    flush();
  }
  // 簾幕式瀑布：河水整面越過岩層，底下是水霧。
  const mist=[];
  function falls(){
    const a=lip,{dx,dz,top}=lip,low=lip.low-.4,half=21;
    const pos=[],uv=[],index=[],n=28;
    for(let i=0;i<=n;i++)for(let j=0;j<=6;j++){
      // 馬蹄形：兩側較前，中央內凹，水流離開岩壁落入潭面。
      const t=i/n*2-1,v=j/6;
      const out=5.8*Math.min(1,v*5)+3.4*t*t+1.6*v+.4*Math.sin(i*2.1);
      pos.push(a.x+dx*out-dz*t*half,mix(top,low,v),a.z+dz*out+dx*t*half);
      uv.push(t*half,v*(top-low));
      if(i&&j){const q=i*7+j;index.push(q-8,q-1,q-7,q-7,q-1,q);}
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(index);g.computeVertexNormals();
    const material=kit?kit.surface(`
      vec3 surfaceColor(float d){
        float fall=valueNoise(vec2(road.x*1.4,road.y*.34-time*2.6));
        float strand=valueNoise(vec2(road.x*4.6,road.y*.12-time*3.4));
        float sheet=valueNoise(vec2(road.x*.42,3.7));
        vec3 rock=mix(vec3(.20,.22,.19),vec3(.44,.42,.34),valueNoise(vec2(road.x*.7,road.y*1.1)));
        vec3 foam=mix(vec3(.62,.75,.76),vec3(.97,.99,.98),fall*.55+strand*.5);
        return mix(rock,foam,smoothstep(.16,.40,sheet*.7+fall*.34+.012*road.y));
      }`):new T.MeshLambertMaterial({color:0xe6f3f4,side:T.DoubleSide});
    const curtain=new T.Mesh(g,material);
    curtain.name='shifen-falls';
    scene.add(curtain);
    const soft=tex(64,64,c=>{
      const r=c.createRadialGradient(32,32,2,32,32,32);
      r.addColorStop(0,'#ffffffb0');r.addColorStop(1,'#ffffff00');c.fillStyle=r;c.fillRect(0,0,64,64);
    });
    for(let i=0;i<9;i++){
      const t=i/8*2-1,sprite=new T.Sprite(new T.SpriteMaterial({map:soft,transparent:true,opacity:.34,depthWrite:false}));
      sprite.position.set(a.x+dx*14-dz*t*18,low+2.6,a.z+dz*14+dx*t*18);
      sprite.scale.set(13,8,1);sprite.userData={y:low+2.4,k:i};
      scene.add(sprite);mist.push(sprite);
    }
  }

  /* ---------- 路基、橋梁與隧道 ---------- */
  const stoneTex=tex(256,256,(c,w,h)=>{
    c.fillStyle='#6d6c62';c.fillRect(0,0,w,h);
    for(let j=0;j<8;j++)for(let i=0;i<5;i++){
      const k=j*9+i,x=(i-(j&1)*.5)*w/4.5;
      c.fillStyle=['#8c8a7b','#7f8073','#989482','#717666'][Math.floor(rnd(k+31)*4)];
      c.fillRect(x+2,j*h/8+2,w/4.5-4,h/8-4);
      c.fillStyle='#ffffee18';c.fillRect(x+3,j*h/8+3,w/4.5-7,3);
    }
    for(let i=0;i<520;i++){
      c.fillStyle=rnd(i)>.45?'#4b61362e':'#2b2f2630';
      c.fillRect(rnd(i+5)*w,rnd(i+77)*h,3+rnd(i+9)*18,2+rnd(i+3)*12);
    }
  },true);
  const stone=new T.MeshLambertMaterial({map:stoneTex,side:T.DoubleSide});
  const lining=new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{map:{value:stoneTex},mouth:{value:new T.Vector2()}},
    vertexShader:'varying vec2 vUV;varying vec3 p;void main(){vUV=uv;p=position;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader:`uniform sampler2D map;uniform vec2 mouth;varying vec2 vUV;varying vec3 p;
      void main(){
        float s=vUV.y, day=exp(-min(s-mouth.x,mouth.y-s)*.12), lamp=exp(-length(cameraPosition-p)*.055);
        vec3 c=texture2D(map,vUV*vec2(.31,.22)).rgb;
        c=pow(c,vec3(2.2))*(.018+.55*day+.21*lamp)*vec3(1.,.95,.86);
        gl_FragColor=vec4(c,1.);
        #include <encodings_fragment>
      }`
  });
  function tunnel([a,b],n){
    const arch=[[-2.75,-.2],[-2.75,3.1]];
    for(let i=1;i<8;i++){const t=Math.PI*(1-i/8);arch.push([2.75*Math.cos(t),3.1+2.65*Math.sin(t)]);}
    arch.push([2.75,3.1],[2.75,-.2]);
    const mat=lining.clone();
    mat.uniforms.map.value=stoneTex;mat.uniforms.mouth.value.set(a,b);
    ribbon(a,b,3,arch,mat,{receive:false});
    // 洞內的道碴與軌道壓暗，避免被室外陽光照亮。
    ribbon(a+4,b-4,3,[[-2.74,.56],[2.74,.56]],new T.MeshBasicMaterial({color:0x050504,transparent:true,opacity:.66,depthWrite:false}),{receive:false});
    const face=new T.Shape();
    face.moveTo(-10.8,-7);face.lineTo(-10.8,6.1);face.lineTo(-7.8,7.4);face.lineTo(-4.4,8.5);
    face.lineTo(4.4,8.5);face.lineTo(7.8,7.4);face.lineTo(10.8,6.1);face.lineTo(10.8,-7);face.closePath();
    const hole=new T.Path();
    hole.moveTo(-2.7,-1);hole.lineTo(-2.7,3.1);hole.absellipse(0,3.1,2.7,2.6,Math.PI,0,true);hole.lineTo(2.7,-1);hole.closePath();
    face.holes.push(hole);
    const wall=new T.ExtrudeGeometry(face,{depth:.9,bevelEnabled:false,curveSegments:14});
    const uv=wall.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.21,uv.getY(i)*.21);
    const reach=Math.min(portal*2+1.5,(b-a)/2);
    for(const [s,dir] of [[a,1],[b,-1]]){
      const g=new T.Group(),m=new T.Mesh(wall,stone);
      m.position.z=-.9;m.receiveShadow=true;g.add(m);
      for(const [y,h,w] of [[8.55,.32,9.4],[6.05,.2,6.6]]){
        const cap=new T.Mesh(cube,M.concrete);cap.scale.set(w,h,1.3);cap.position.set(0,y,-.42);g.add(cap);
      }
      place(g,s,0,0,dir>0?0:Math.PI);scene.add(g);
      ribbon(dir>0?a+.5:b-reach,dir>0?a+reach:b-.5,2.5,
        [[-2.9,-1],[-7.4,-1],[-7.4,7.2],[-4.3,8.3],[4.3,8.3],[7.4,7.2],[7.4,-1],[2.9,-1]],stone,{u:.21,v:.21});
      for(let k=0;k<9;k++){
        const x=(k-4)*1.7,q=n*97+k+(dir>0?0:40);
        bush(s+dir*(1.6+rnd(q)*3),x,8.1-Math.abs(x)*.12,2.2+rnd(q+1),1.5+rnd(q+3),q);
      }
    }
  }
  function bridge([a,b],n){
    const span=b-a,steel=[0x47594f,0x5d4a40,0x3f4f57][n%3];
    const paint=new T.MeshLambertMaterial({color:steel,side:T.DoubleSide});
    const deep=clamp(span*.05,.8,1.7);
    // 上承式鋼鈑梁、步道與欄杆。
    ribbon(a,b,4,[[-2.82,.04],[-2.82,-.24],[2.82,-.24],[2.82,.04]],M.concrete);
    for(const x of [-1.35,1.35])ribbon(a,b,4,[[x-.2,-.24],[x-.05,-.3],[x-.05,-deep],[x-.24,-deep-.06],[x+.24,-deep-.06],[x+.05,-deep],[x+.05,-.3],[x+.2,-.24]],paint,{cast:true});
    for(const side of [-1,1]){
      for(const h of [.55,.95,1.32])ribbon(a,b,4,[[side*2.72,h],[side*2.72,h+.07]],paint);
      for(let s=a;s<=b;s+=2)box(s,side*2.72,.66,.09,1.4,.09,steel);
    }
    for(let s=a+1.5;s<b;s+=3)box(s,0,-deep*.62,2.7,.12,.12,steel);
    for(const s of [a-.4,b+.4]){
      const g=groundAt(s<a?a+4:b-4,0)??-5;
      box(s,0,g*.5-.4,6.4,Math.abs(g)+1.4,2.2,0x7d7a6d);
    }
    const count=Math.max(0,Math.round(span/21)-1);
    for(let i=1;i<=count;i++){
      const s=a+span*i/(count+1),g=(groundAt(s,0)??-6)-1,h=-deep-g;
      box(s,0,g+h/2,3.7,h,1.7,0x85806f);
      box(s,0,-deep-.2,4.6,.5,2.1,0x96907e);
      box(s,0,g+.8,4.8,1.6,2.7,0x757265);
    }
  }
  function roadbed(){
    // 路肩、排水溝。跨過橋梁與隧道時中斷。
    const breaks=[...bridges,...tunnels].sort((a,b)=>a[0]-b[0]);
    let from=-655;
    const shoulder=[];
    for(const [a,b] of breaks){if(a>from+1)shoulder.push([from,a]);from=Math.max(from,b);}
    shoulder.push([from,END+70]);
    for(const [a,b] of shoulder)for(const side of [-1,1]){
      const cuts=[[a,b]];
      if(side>0){// 十分站的側線由道碴鋪滿。
        const L=ROUTE.loops[0];
        cuts.splice(0,1,...(b>L.s&&a<L.e?[[a,L.s],[L.e,b]]:[[a,b]]).filter(([p,q])=>q>p+1));
      }
      for(const [p,q] of cuts)
        ribbon(p,q,4,[[side*2.65,.05],[side*4.3,-.03],[side*7.6,-.7]],M.grass,{u:.25,v:.25});
    }
    const L=ROUTE.loops[0];
    ribbon(L.s,L.e,3,[[2.6,.02],[7.2,.02],[9.5,-.1],[13.8,-.75]],M.ballast,{u:.5,v:.5});
    // 山側陡坡砌石護坡。
    let wall=null;
    for(let s=-300;s<=END+60;s+=6)for(const side of [-1]){
      const free=!inside(s)&&!inside(s+6)&&!gap(s)&&!yards.some(([a,b])=>s>a-22&&s<b+22);
      const rise=free?groundAt(s,side*12):0;
      const steep=free&&rise>3.1;
      if(steep&&wall===null)wall=s;
      if((!steep||s>END)&&wall!==null){
        if(s-wall>11){
          ribbon(wall,s-6,3,[[side*4.7,-.4],[side*5.3,2.25],[side*5.95,2.25],[side*6,1]],stone,{u:.24,v:.24});
          ribbon(wall,s-6,3,[[side*5.1,2.25],[side*6,2.36]],M.concrete);
        }
        wall=null;
      }
    }
    for(let s=-200;s<=END+60;s+=6)drainPost(s);
  }
  function drainPost(s){
    if(s%48||inside(s)||yards.some(([a,b])=>s>a-20&&s<b+20))return;
    box(s,-3.7,.75,.14,1.5,.14,0xd8d7cb);
    box(s,-3.7,1.36,.16,.16,.16,0xc34a36);
  }

  /* ---------- 森林 ---------- */
  const trunks=[],crowns=[],low=[];
  function tree(s,lat,y,h,k){
    if(kit){
      const w=h*(.7+.36*rnd(k+3));
      kit.broadleaf.push({s,lat,h:y-.25,sy:h,sx:w,ry:k%6,
        c:[0xe2f2c4,0xb4d6b4,0xd2e6bc,0xb9d59a,0xa9d2bd,0xd3dba4][Math.floor(rnd(k+63)*6)]});
      return;
    }
    trunks.push({s,lat,h:y-.4,sy:h*.5+.4});
    crowns.push({s,lat,h:y+h*.66,sx:h*.29,sy:h*.33,sz:h*.29,ry:k%6,c:[0x3f7340,0x4a8540,0x356238,0x5b9550][Math.floor(rnd(k+63)*4)]});
  }
  function bush(s,lat,y,r,h,k){
    if(kit){
      kit.hedges.push({s,lat,h:y-.2,sy:h*1.2,sx:r*2.2,sz:r*1.8,ry:rnd(k)*3.14,
        c:[0x8bbf95,0xa9d98f,0xd3dd98,0x82b385][Math.floor(rnd(k+2)*4)]});
      return;
    }
    low.push({s,lat,h:y+h*.35,sx:r*.8,sy:h*.55,sz:r*.8,ry:k,c:[0x4f7f3a,0x5c8a44,0x3f6b34][Math.floor(rnd(k+2)*3)]});
  }
  const homes=hash(corridor.lots.map(([s,lat,,size])=>{const [x,z]=world(s,lat);return {x,z,r:size*.75+4,s};}),40);
  // 立木都在車門與號誌的淨空外，並避開河道、房屋和觀景缺口。
  function clear(s,lat,room){
    const [x,z]=world(s,lat),h=sample(x,z);
    if(h===null)return null;
    const d=Math.abs(lat),near=at.d,own=Math.abs(at.s-s)<40;
    if(near<(own?room:Math.max(room,9))&&!at.raised)return null;
    if(d<300&&!own&&near<d*.5)return null;
    if(yards.some(([a,b,l,r])=>s>a-6&&s<b+8&&lat>-l-3&&lat<r+3))return null;
    if(s>4570&&s<4775&&lat>7&&lat<84)return null;
    if(s>END-62&&s<END&&lat>8&&lat<27)return null;
    if(s>6284&&s<6302&&lat<-14&&lat>-116)return null;
    const r=nearWater(x,z,17);
    if(r&&Math.hypot(r.x-x,r.z-z)<r.w+3.5)return null;
    const lot=homes(x,z,24);
    if(lot&&Math.hypot(lot.x-x,lot.z-z)<lot.r)return null;
    return h-fr(s).y;
  }
  function forest(){
    const layers=[[8.5,6,.86,5.5],[14.5,9,.9,7],[23.5,15,.92,8.5],[39,27,.9,9.5],[66,42,.84,11],[108,64,.74,12]];
    const pitch=W<700?7:5.4;
    for(let i=0,s=-420;s<END+260;i++,s=-420+i*pitch)for(const side of [-1,1]){
      const land=corridor[side<0?'left':'right'][clamp(Math.round(s/10),0,corridor.left.length-1)];
      layers.forEach(([lat,wide,chance,height],n)=>{
        const k=i*37+n*5+(side>0?2:0);
        if(rnd(k)>chance*(land==='B'&&n<3?.5:land==='h'&&n<2?.6:1))return;
        const q=s+rnd(k+1)*pitch,x=side*(lat+rnd(k+2)*wide),y=clear(q,x,7.6);
        if(y!==null)tree(q,x,y,height*(.72+.62*rnd(k+4)),k);
      });
      // 路旁低矮灌叢與蕨類。
      for(let n=0;n<2;n++){
        const k=i*53+n*7+(side>0?3:0),q=s+rnd(k)*pitch,x=side*(5.4+rnd(k+1)*4.6);
        if(rnd(k+2)<.26||inside(q)||gap(q))continue;
        const y=clear(q,x,5);
        if(y!==null)bush(q,x,y,1.1+rnd(k+4)*1.3,.7+rnd(k+5)*1.3,k);
      }
    }
    if(kit)for(let i=0;i*1.9<END+120;i++){
      const s=i*1.9-60;
      if(inside(s)||gap(s)||yards.some(([a,b])=>s>a-3&&s<b+6))continue;
      for(const side of [-1,1]){
        const k=i*43+side;
        if(rnd(k)<.2)continue;
        kit.grass(kit.verge,s,side*(3.5+rnd(k+81)*1.6),.05,1.7+rnd(k+37)*1.5,.34+rnd(k+55)*.55,k);
      }
    }
  }

  /* ---------- 十分老街 ---------- */
  const shopWords=['天燈','雞翅包飯','花生捲冰淇淋','竹筒許願','手工豆花','平溪明信片','礦工便當','古早味香腸'];
  const facades=[];
  function lettering(c,text,x,y,size,max){
    c.font='900 '+size+'px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
    c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y,max);
  }
  function shopfront(n,lit){
    return tex(512,768,(c,w,h)=>{
      const fill=(color,x,y,sx,sy)=>{c.fillStyle=color;c.fillRect(x,y,sx,sy);};
      const wall=['#d8d0bf','#c3bfb3','#e2d9c4','#b9b3a4','#cfc3ad','#d6d6cd','#bfae98','#d9c9b2'][n];
      if(lit)fill('#000',0,0,w,h);
      else{
        fill(wall,0,0,w,h);
        for(let i=0;i<900;i++)fill(i%3?'#5f5a4c14':'#ffffff18',rnd(i+n)*w,rnd(i+n+40)*h*.72,2+rnd(i)*5,3+rnd(i+8)*34);
        if(n%2)for(let y=8;y<500;y+=17)fill('#6d665638',0,y,w,2);
        fill('#8a8374',0,0,w,14);fill('#7c7668',0,250,w,12);
      }
      for(const top of [54,300])for(let i=0;i<3;i++){
        const x=34+i*158;
        if(top===300&&n%3===0&&i===1)continue;
        if(!lit){fill('#565c58',x-6,top-6,134,150);fill('#aeb3aa',x-9,top+140,140,9);}
        for(const [u,sx] of [[0,58],[63,59]]){
          const glow=rnd(n*31+i*7+top+u)>.42;
          fill(lit?(glow?'#d9a765':'#0c0a08'):rnd(n+i+u)>.5?'#33474e':'#4b6166',x+u,top,sx,136);
          if(!lit)fill('#c9dadc3a',x+u+6,top+6,11,104);
        }
        if(!lit){// 鐵窗
          c.strokeStyle='#7d8a83';c.lineWidth=3;
          for(let u=0;u<=122;u+=15){c.beginPath();c.moveTo(x+u,top+62);c.lineTo(x+u,top+142);c.stroke();}
        }
      }
      // 招牌與一樓店面
      const band=['#b3271e','#1f5a8c','#e0a11e','#2d6b46','#8c2f5a','#d9651f','#5b3a86','#a8402a'][n];
      fill(band,8,478,w-16,78);
      c.fillStyle=lit?'#ffe9b0':'#fff7e0';lettering(c,shopWords[n],w/2,518,58,w-50);
      if(!lit)fill('#241f1a',12,562,w-24,h-562);
      else fill('#e39a4c',22,570,w-44,150);
      for(let i=0;i<26;i++){
        const x=24+(i%13)*36,y=i<13?590:640;
        fill(['#e2574c','#f2b632','#f0e3c4','#62a15a','#e58cab','#5c9fc9'][Math.floor(rnd(i+n*17)*6)]+(lit?'cc':''),x,y,29,40);
      }
      if(!lit){fill('#8f6a45',12,694,w-24,74);fill('#b98c5c',12,690,w-24,9);}
    });
  }
  function banner(text,back,ink){
    const map=tex(128,416,(c,w,h)=>{
      c.fillStyle=back;c.fillRect(0,0,w,h);c.strokeStyle=ink;c.lineWidth=7;c.strokeRect(8,8,w-16,h-16);
      c.fillStyle=ink;
      [...text].forEach((ch,i)=>lettering(c,ch,w/2,h*(i+.5)/text.length*.9+h*.05,Math.min(94,h*.8/text.length)));
    });
    const mat=new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x333333});
    facades.push(mat);
    return mat;
  }
  const lanterns=[];
  function street(){
    const [a,b]=STREET;
    // 店家之間的水泥地鋪到軌道兩側。
    for(const side of [-1,1]){
      ribbon(a,b,3,[[side*1.16,.3],[side*1.2,.47],[side*4.1,.47],[side*4.1,.1]],M.concrete,{u:.5,v:.5});
      ribbon(a-6,b+4,4,[[side*4,.12],[side*22,.0]],M.asphalt,{u:.2,v:.2});
    }
    const groups=shopWords.map(()=>[]),plainWall=new T.MeshLambertMaterial({map:tex(256,256,(c,w,h)=>{
      c.fillStyle='#b8b09f';c.fillRect(0,0,w,h);
      for(let i=0;i<420;i++){c.fillStyle=i%4?'#5e594a18':'#f4f0e018';c.fillRect(rnd(i+61)*w,rnd(i+7)*h,2+rnd(i)*9,5+rnd(i+8)*46);}
      for(let y=0;y<h;y+=64){c.fillStyle='#8d867455';c.fillRect(0,y,w,4);}
      for(const [x,y] of [[34,40],[150,40],[150,112]]){
        c.fillStyle='#6a7069';c.fillRect(x-4,y-4,62,44);c.fillStyle='#34464c';c.fillRect(x,y,54,36);c.fillStyle='#a9b8b833';c.fillRect(x+5,y+3,10,30);}
      c.fillStyle='#7d8683';c.fillRect(118,0,7,h);c.fillStyle='#6e5a48';c.fillRect(0,h-26,w,26);
    })});
    const signs=[['天燈','#c42a1c','#ffe9a8'],['臭豆腐','#1d5c9c','#ffd83e'],['冰品','#f4f1e4','#1f7a8c'],['雜貨','#e9b21e','#5a2a14'],['伴手禮','#2f7a4c','#fff6d8'],['民宿','#f5efe0','#a3302a']]
      .map(v=>({mat:banner(...v),items:[]}));
    let count=0;
    for(const side of [-1,1])for(let s=a+3;s<b-3;){
      const k=Math.round(s*11)+(side>0?5:0),wide=4.8+rnd(k)*1.9,deep=9+rnd(k+1)*2.5;
      const tall=[6.7,9.7,9.9,12.4][Math.floor(rnd(k+2)*4)],front=4.25+rnd(k+3)*.25,n=count++%shopWords.length;
      if(rnd(k+6)<.055){s+=2.6;continue;}// 巷口
      groups[n].push({s:s+wide/2,lat:side*(front+deep/2),h:tall/2-.3,sx:deep,sy:tall+.6,sz:wide-.06,c:0xffffff});
      const q=s+wide/2,tone=[0xb23a2b,0x2f6e8f,0x3f7d4e,0xd99a2b,0x8f8f86,0x6f4a8a][Math.floor(rnd(k+4)*6)];
      box(q,side*(front-.62),3.32,1.5,.09,wide-.3,tone,side*.17);
      box(q,side*(front-1.32),3.12,.05,.26,wide-.3,tone);
      box(q,side*(front+.3),1.02,.9,.95,wide*.72,0x9a7046);
      for(let i=0;i<4;i++)box(q+(i-1.5)*wide*.17,side*(front+.1),1.62,.5,.3,wide*.13,[0xd9473a,0xf0b93a,0xf2eee2,0x4f9c62,0xe58fb0][Math.floor(rnd(k+i+9)*5)]);
      box(q,side*(front+deep/2),tall+.35,deep+.2,.8,wide*.94,0x8b8778);
      if(rnd(k+12)>.35)box(q+1,side*(front+3),tall+1.4,1.5,1.5,1.5,0xa9b1b2);
      if(rnd(k+13)>.4){const v=signs[Math.floor(rnd(k+14)*signs.length)];
        v.items.push({s:s+.5,lat:side*(front-.62),h:5.1+rnd(k+15)*1.2,sx:.82,sy:2.5,sz:.12,c:0xffffff});
        box(s+.5,side*(front-.3),6.2,.7,.06,.06,0x55585a);}
      for(let i=0;i<3;i++)lanterns.push({s:q+(i-1)*wide*.3,lat:side*(front-1.2),h:2.82,sx:.19,sy:.23,sz:.19,c:i%2?0xe23a28:0xd9241c});
      s+=wide;
    }
    groups.forEach((items,n)=>{
      if(!items.length)return;
      const mat=new T.MeshLambertMaterial({map:shopfront(n,false),emissiveMap:shopfront(n,true),emissive:0x000000});
      facades.push(mat);
      const roof=new T.MeshLambertMaterial({color:0x8d897c});
      batch(cube,[mat,mat,roof,roof,plainWall,plainWall],items,820,true);
    });
    for(const v of signs)batch(cube,v.mat,v.items,360);
    // 橫越老街的燈串，掛在列車淨空上方。
    for(let s=a+16;s<b-10;s+=38){
      box(s,0,6.7,8.6,.035,.035,0x2d2d2b);
      for(let i=-4;i<=4;i++)lanterns.push({s,lat:i*.92,h:6.38-.08*Math.cos(i*.7),sx:.17,sy:.22,sz:.17,c:[0xe23a28,0xf0a22b][Math.abs(i)%2]});
    }
    const crowd=[];
    for(let i=0;i<128;i++){
      const side=i%2?1:-1,s=a+8+rnd(i+801)*(b-a-16);
      crowd.push({s,lat:side*(2.55+rnd(i+823)*1.05),k:i});
    }
    for(const st of STATIONS)for(let i=0;i<(st.name==='十分'?16:7);i++)
      crowd.push({s:st.pos-8-rnd(i+st.pos)*72,lat:-3.9-rnd(i*3+st.pos)*3.4,k:i+st.pos,base:PT});
    people(crowd);
  }
  function people(list){
    const body=[],head=[],legs=[];
    for(const {s,lat,k,base=.47} of list){
      const h=.9+.16*rnd(k+3),c=[0xc8443a,0x3d6fb6,0xf0c040,0x3f7d55,0xe9e5da,0x6a4f8c,0x2f3640,0xe08aa4][Math.floor(rnd(k+5)*8)];
      legs.push({s,lat,h:base+.4*h,sx:.3,sy:.8*h,sz:.24,ry:rnd(k)*6,c:[0x2b3440,0x4c4a46,0x6d6253][Math.floor(rnd(k+7)*3)]});
      body.push({s,lat,h:base+1.09*h,sx:.42,sy:.62*h,sz:.27,ry:rnd(k)*6,c});
      head.push({s,lat,h:base+1.55*h,sx:.13,sy:.15,sz:.13,c:[0xe5bd99,0xd9ac84,0xf0cdaa][Math.floor(rnd(k+8)*3)]});
    }
    const cloth=new T.MeshLambertMaterial();
    batch(cube,cloth,legs,240);batch(cube,cloth,body,300,true);
    batch(BLOCK?new T.BoxGeometry(1.7,1.7,1.7):new T.SphereGeometry(1,8,6),cloth,head,240);
  }

  /* ---------- 吊橋、車站設施與礦業遺跡 ---------- */
  function suspension(s,near,far,color){
    const g=new T.Group(),L=Math.abs(far-near),mat=new T.MeshLambertMaterial({color}),dark=new T.MeshLambertMaterial({color:0x4b4f4c});
    const add=(sx,sy,sz,x,y,z,m)=>{const o=new T.Mesh(cube,m);o.scale.set(sx,sy,sz);o.position.set(x,y,z);o.castShadow=true;g.add(o);return o;};
    add(L,.16,1.9,0,0,0,new T.MeshLambertMaterial({color:0x8f7b5e}));
    const cable=x=>1.25+7.2*(2*x/L)**2;
    for(const z of [-.95,.95]){
      const pts=[];
      for(let i=0;i<=40;i++){const x=(i/40-.5)*L;pts.push(new T.Vector3(x,cable(x),z));}
      g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),60,.07,5),dark));
      for(let x=-L/2+2;x<L/2;x+=2.2)add(.05,cable(x),.05,x,cable(x)/2,z,dark);
      add(L,.06,.06,0,1.05,z,mat);
      for(const x of [-L/2,L/2])add(.9,11.5,.7,x,3,z*1.35,mat);
    }
    for(const x of [-L/2,L/2])add(.9,.8,3.6,x,8.6,0,mat);
    const f=fr(s),mid=(near+far)/2;
    // 橋面高度取兩岸較高的一側。
    const deck=Math.max(groundAt(s,near)??-4,groundAt(s,far)??-4)+.9;
    place(g,s,mid,deck,0);g.name='footbridge-'+s;
    scene.add(g);
    return f;
  }
  function furniture(){
    for(const [i,st] of STATIONS.entries()){
      for(let s=st.pos-78;s<st.pos+22;s+=16){
        box(s,-8.55,PT+1.5,.09,3,.09,0xf1efe6);box(s,-8.55,PT+.12,.26,.24,.26,0xf1efe6);
        glows.push({s,lat:-8.55,h:PT+3.14,sx:.24,sy:.28,sz:.24,c:0xffe7bd});
      }
      for(let s=st.pos-83;s<st.pos+24;s+=1.05)box(s,-8.93,PT+.52,.06,1.04,.09,i%2?0x3f7f55:0x4c8f60);
      for(const h of [.34,.86])box(st.pos-29.5,-8.93,PT+h,.09,.07,107,0x2f6846);
    }
    // 菁桐站旁的石底選煤場與大斜坑坑口。
    const end=STATIONS.at(-1).pos-22;
    for(let k=0;k<6;k++){
      const s=end-34+k*7,y=(groundAt(s,14)??3)-1.2;
      box(s,14,y+4,1.1,9,1.1,0x8b857a);box(s,22,y+4.6,1.1,10,1.1,0x7f7a70);
      box(s,18,y+8.7,9.4,.8,1.2,0x938d81);
      if(k<5&&k!==2)box(s+3.5,14.2,y+7.2,.5,3,6,0xa2694f);
      if(k<5)box(s+3.5,18,y+9.3,9,.3,6.6,0x867f73);
    }
    // 掛滿許願竹筒的木架。
    const tubes=[];
    for(let r=0;r<3;r++)for(let k=0;k<34;k++)
      tubes.push({s:end-26+k*.42,lat:-8.62,h:PT+.42+r*.42,sx:.07,sy:.32,sz:.07,ax:.12*(rnd(k+r*40)-.5),c:[0xc9b26a,0xb99c52,0xd8c486,0x9fae5c][Math.floor(rnd(k+r*9)*4)]});
    batch(new T.CylinderGeometry(1,1,1,6),new T.MeshLambertMaterial(),tubes,160);
  }

  /* ---------- 天燈 ---------- */
  const sky=[],LAMPS=W<700?64:120,matrix=new T.Object3D();
  let skyMesh,skyGlow;
  function skyLanterns(){
    const profile=[[.02,1.25],[.34,1.18],[.5,.92],[.52,.55],[.44,.2],[.36,0]].map(([x,y])=>new T.Vector2(x,y));
    const shape=BLOCK?new T.BoxGeometry(.9,1.2,.9).translate(0,.6,0):new T.LatheGeometry(profile,12);
    const paper=tex(128,128,(c,w,h)=>{
      const g=c.createLinearGradient(0,h,0,0);
      g.addColorStop(0,'#fffbe2');g.addColorStop(.35,'#ffd9a0');g.addColorStop(1,'#c98a72');
      c.fillStyle=g;c.fillRect(0,0,w,h);
      c.strokeStyle='#5b2b1c66';c.lineWidth=4;
      for(let i=0;i<4;i++)for(let j=0;j<3;j++){c.beginPath();c.moveTo(14+i*32,36+j*28);c.lineTo(28+i*32,(rnd(i+j*5)-.5)*18+46+j*28);c.stroke();}
    });
    skyMesh=new T.InstancedMesh(shape,new T.MeshBasicMaterial({map:paper,side:T.DoubleSide,transparent:true}),LAMPS);
    const soft=tex(64,64,c=>{
      const r=c.createRadialGradient(32,32,1,32,32,32);
      r.addColorStop(0,'#ffc36bcc');r.addColorStop(.35,'#ff8a3a50');r.addColorStop(1,'#ff6a2000');c.fillStyle=r;c.fillRect(0,0,64,64);
    });
    skyGlow=new T.InstancedMesh(new T.PlaneGeometry(5,5),new T.MeshBasicMaterial({map:soft,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}),LAMPS);
    const c=new T.Color();
    const spots=[[5900,6275,.5],[6450,6640,.2],[11260,11440,.15],[12870,12960,.15]];
    for(let i=0;i<LAMPS;i++){
      let u=rnd(i+400),n=0;
      while(n<3&&u>spots[n][2]){u-=spots[n][2];n++;}
      const [a,b]=spots[n],s=a+rnd(i+430)*(b-a),side=i%2?1:-1;
      const [x,z,y]=world(s,side*(3.6+rnd(i+460)**2*26));
      sky.push({x,y,z,s,rate:1.1+rnd(i+490)*.8,phase:rnd(i+520)*150,drift:.16+rnd(i+550)*.3,turn:rnd(i+580)*6});
      skyMesh.setColorAt(i,c.setHex([0xff6a4a,0xffb347,0xffe08a,0xff8fa8,0xffffff,0x9fd6ff][Math.floor(rnd(i+610)*6)]));
    }
    skyMesh.frustumCulled=skyGlow.frustumCulled=false;
    skyMesh.name='sky-lanterns';
    scene.add(skyMesh,skyGlow);
  }
  let release=true;
  function floatLanterns(s,t){
    const near=release&&sky.some(p=>Math.abs(p.s-s)<1300);
    skyMesh.visible=skyGlow.visible=near;
    if(!near)return;
    const cam=R3?.cam,eye=fr(s);
    sky.forEach((p,i)=>{
      const age=(t*p.rate+p.phase)%150,rise=Math.min(age*.7+age*age*.006,205);
      const shrink=smooth(0,3,age)*(1-smooth(138,150,age));
      matrix.position.set(p.x+age*p.drift+Math.sin(age*.13+p.turn)*2.6,p.y+3+rise,p.z-age*p.drift*.5+Math.cos(age*.11+p.turn)*2.2);
      matrix.scale.setScalar(Math.max(.001,shrink*(1.3+Math.hypot(p.x-eye.x,p.z-eye.z)/210)));
      matrix.rotation.set(.05*Math.sin(age*.7),p.turn+age*.07,.05*Math.cos(age*.6));
      matrix.updateMatrix();skyMesh.setMatrixAt(i,matrix.matrix);
      if(cam){matrix.position.y+=.5;matrix.quaternion.copy(cam.quaternion);matrix.updateMatrix();skyGlow.setMatrixAt(i,matrix.matrix);}
    });
    skyMesh.instanceMatrix.needsUpdate=skyGlow.instanceMatrix.needsUpdate=true;
  }

  hills();river();falls();
  let paper;
  function finish(){
    tunnels.forEach(tunnel);
    bridges.forEach(bridge);
    roadbed();
    street();
    suspension(6293,-40,-112,0xb5442f);   // 靜安吊橋
    suspension(5236,-26,-84,0x7f8f96);    // 四廣潭吊橋
    furniture();
    forest();
    skyLanterns();
    if(kit)kit.grow();
    else{
      const round=BLOCK?new T.BoxGeometry(1.6,1.6,1.6):new T.IcosahedronGeometry(1,1);
      const leaves=new T.MeshLambertMaterial({flatShading:true});
      batch(new T.CylinderGeometry(.13,.22,1,5).translate(0,.5,0),M.trunk,trunks,420);
      batch(round,leaves,crowns,900,true);batch(round,leaves,low,260);
    }
    paper=new T.MeshLambertMaterial({emissive:0x000000});
    batch(BLOCK?cube:new T.SphereGeometry(1,14,10),paper,lanterns,330);
    const globe=new T.MeshLambertMaterial({emissive:0x000000});
    facades.push(globe);
    batch(BLOCK?cube:new T.SphereGeometry(1,8,6),globe,glows,460);
    batch(cube,new T.MeshLambertMaterial(),boxes,620,true);
  }
  function lighting(key,L){
    nature?.lighting(key,L);
    const on=L.lamps>.35;
    for(const mat of facades)mat.emissive.setHex(on?0xfff0d4:mat.map&&!mat.emissiveMap?0:mat.emissiveMap===mat.map?0x222222:0);
    paper?.emissive.setHex(on?0x8c1c0c:0x1c0502);
    release=!L.rain;
    if(skyMesh){
      const dark=key==='night'||key==='first'||key==='dawn';
      skyGlow.material.opacity=dark?.95:on?.6:.16;
      skyMesh.material.color.setHex(dark?0xffd9b0:0xffffff);
    }
    for(const p of mist)p.material.color.setHex(dark(key)?0x40506a:L.fog[0]);
  }
  const dark=key=>key==='night'||key==='first';
  let last=-Infinity;
  function tick(s,t){
    nature?.tick(s,t);
    if(skyMesh)floatLanterns(s,t);
    for(const p of mist){
      p.visible=Math.abs(s-4650)<900;
      p.position.y=p.userData.y+Math.sin(t*.9+p.userData.k)*.7;
      p.scale.x=13+2*Math.sin(t*.7+p.userData.k*2);
    }
    if(Math.abs(s-last)<8)return;
    last=s;
    for(const {mesh,lo,hi} of batches)mesh.visible=s>lo&&s<hi;
  }
  // 供共用的車站、街屋程式放置物件。
  return {tree:(s,lat,y,h,k)=>tree(s,lat,groundAt(s,lat)??y,h,k),
    shrub:(s,lat,y,r,h,k)=>bush(s,lat,y,r*.8,h,k),
    roof(){},groundAt,inside,blocked:(s,lat)=>s>STREET[0]-14&&s<STREET[1]+20&&Math.abs(lat)<27||
      yards.some(([a,b,l,r])=>s>a-4&&s<b+4&&lat>-l&&lat<r)||s>4530&&s<4830&&lat>0&&lat<130||clearWater(s,lat),
    finish,lighting,tick};
  function clearWater(s,lat){
    const [x,z]=world(s,lat),r=nearWater(x,z,24);
    if(r&&Math.hypot(r.x-x,r.z-z)<r.w+7)return true;
    const h=sample(x,z);
    return h===null||at.d<Math.min(10,Math.abs(lat))-1||at.raised;
  }
}
