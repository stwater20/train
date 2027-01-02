/* 三貂嶺 → 菁桐。地形、河道、橋梁與隧道取自 js/rail-map/pingxi.js，
   街屋、吊橋和天燈依實景比例簡化。寫實與方塊風格共用同一套地面。 */
import {heritageStations} from './pingxi-heritage.js?v=2026122904';
export async function prepare(){
  let paint=null;
  if(STYLE==='smooth'){
    const art=import('./hualien.js?v=2026122903').then(m=>m.prepare())
      .catch(err=>console.warn('Pingxi foliage unavailable',err));
    paint=await Promise.race([art,new Promise(resolve=>setTimeout(resolve,6000))]);
  }
  return options=>build(options,paint?.(options));
}

const STREET=[5838,6283];
const FALLS=366;
const mix=(a,b,k)=>a+(b-a)*k;

async function build({T,scene,M,tex,inst,ribbon,terrainProgress},nature){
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
  async function hills(){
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
    for(let j=0;j<rows.length-1;j++){
      if(j%8===0)await terrainProgress(j/rows.length*.74);
      for(let i=0;i<cols-1;i++){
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
    }
    await terrainProgress(.76);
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
    return group;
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
      float ripple=valueNoise(vec2(road.x*14.+p.x*.05,road.y*1.22-time*1.3));
      float sun=valueNoise(p.xz*vec2(4.,1.2)+vec2(.5,-1.)*time+ripple);
      float slow=valueNoise(vec2(road.x*3.,road.y*.13-time*.32));
      vec3 deep=mix(vec3(.06,.23,.19),vec3(.22,.47,.38),slow*.7+ledge*.3);
      deep=mix(deep,vec3(.55,.71,.74),.34*smoothstep(30.,260.,d)+.12*ripple);
      deep+=.34*smoothstep(.74,.97,ripple*.48+slow*.18+sun*.45)*(1.-smoothstep(60.,240.,d));
      deep+=.06*(sun-.5);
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
    // Share an apron with the upstream pool and carry the foam out onto
    // the lower reach. A sharp crease here used to leave a visible gap.
    const pos=[],uv=[],index=[],n=64;
    const profile=[[-3.4,.22],[-1.2,.3],[0,.16],[1.1,-.14],[1.95,-.92],[2.7,-2.5],[3.6,-5],
      [4.4,-8],[5,-11],[5.65,-13.5],[6.4,low-top+.72],[9,low-top+.58],[15,low-top+.43],[21,low-top+.31]];
    for(let i=0;i<=n;i++){
      const t=i/n*2-1,lipDepth=1.9*t*t+.48*Math.sin(i*.29)+.17*Math.sin(i*1.12);
      for(let j=0;j<profile.length;j++){
        const [along,drop]=profile[j],out=along+lipDepth*smooth(-3,0,along);
        const arc=t*(half+2.2*smooth(0,3,j)+2*(1-smooth(0,2,j)));
        const y=top+drop+Math.sin(i*.47)*.09*smooth(0,4,j);
        pos.push(a.x+dx*out-dz*arc,y,a.z+dz*out+dx*arc);
        uv.push(arc,j<11?-drop+Math.min(0,along):top-low+along-7);
        if(i&&j){const q=i*profile.length+j,r=q-profile.length;index.push(r-1,q-1,r,r,q-1,q);}
      }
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
        float stream=valueNoise(vec2(road.x*1.53+fall*.33,road.y*.29-time*3.2));
        vec3 cascade=mix(rock,foam,smoothstep(.16,.45,sheet*.57+stream*.28+fall*.24+.011*road.y));
        cascade+=.16*(valueNoise(vec2(road.x*7.8+fall*.22,road.y*1.3-time*4.1))-.63);
        vec3 pool=mix(vec3(.11,.31,.25),vec3(.34,.55,.42),fall*.55+strand*.31);
        // Bedrock notches split the lip into narrow, differently paced streams.
        float notch=valueNoise(vec2(road.x*.56+fall*.09,1.31));
        float channel=smoothstep(.12,.49,notch+.15*strand+.008*road.y);
        vec3 ledge=mix(rock*.47,rock,.45+.42*sin(road.y*3.9+notch));
        cascade=mix(ledge,cascade,channel);
        float spray=valueNoise(vec2(road.x*.4,road.y*.73-time*1.5));
        float eddy=smoothstep(.48,.8,spray+fall*.25);
        float depth=1.-smoothstep(16.,27.,road.y-spray*3.);
        float crest=smoothstep(-3.,.7,road.y+spray*1.8);
        float froth=smoothstep(.46,.78,spray*.5+stream*.2+fall*.54);
        vec3 swirls=mix(pool,foam,.12*eddy+froth*.78);
        return mix(swirls,cascade,depth*crest);
      }`):new T.MeshLambertMaterial({color:0xe6f3f4,side:T.DoubleSide});
    const curtain=new T.Mesh(g,material);
    curtain.name='shifen-falls';
    scene.add(curtain);
    // Layer the sandstone ledges behind the water and along both shoulders.
    // Position these in the river frame, independently of the rail's curvature.
    const ledges=[],o=new T.Object3D();
    for(const side of [-1,1]){
      for(let i=0;i<50;i++){
        const k=i+side*79,u=-20+42*rnd(k),v=side*(22+6*rnd(k+91));
        const base=mix(top,low,smooth(-3,8,u));
        const r=1.4+2.6*rnd(k+9);
        ledges.push([u,v,base-.42+rnd(k+35)*1.6,r,1.1+rnd(k+2)*1.7,r*.8,0x655f50]);
        // Broad laminae run under the rounded boulders at the water line.
        if(i%2===0)for(let j=0;j<3;j++)
          ledges.push([u,v-side*(1.3-j*.45),base-.29+j*.43,r+1-j*.28,.42,r*.85,j===2?0x505535:0x484439]);
        if(kit&&rnd(k+7)>.46){
          const x=a.x+dx*u-dz*(v+side*1.3),z=a.z+dz*u+dx*(v+side*1.3);
          const nearest=nearLine(x,z,215);
          if(nearest){
            const offX=x-nearest.x,offZ=z-nearest.z;
            const s=nearest.s+offX*nearest.dx+offZ*nearest.dz;
            const lat=offX*nearest.rx+offZ*nearest.rz;
            bush(s,lat,base+.76-fr(s).y,r,2+rnd(k+4)*1.32,k);
          }
        }
      }
      for(let i=0;i<36;i++){
        const u=6+rnd(i+345)*20,v=side*(3+17*rnd(i+67));
        if(rnd(i+34)>.71)ledges.push([u,v,low+.34,1.72,.8,1.4,0x505349]);
      }
    }
    const bluff=new T.InstancedMesh(BLOCK?cube:new T.IcosahedronGeometry(1,1),
      new T.MeshLambertMaterial({map:BLOCK?null:kit?.gravel||stoneTex}),ledges.length);
    ledges.forEach(([u,v,y,w,h,l,c],i)=>{
      o.position.set(a.x+dx*u-dz*v,y,a.z+dz*u+dx*v);
      o.rotation.set(.09*rnd(i),i*1.36,.08);
      o.scale.set(w,h,l);o.updateMatrix();
      bluff.setMatrixAt(i,o.matrix);
      // The gravel atlas is linear. The old sRGB stone texture needs more gain.
      bluff.setColorAt(i,new T.Color(c).multiplyScalar((BLOCK?1:kit?1.12:3.4)*(.76+rnd(i+2)*.62)));
    });
    bluff.frustumCulled=false;scene.add(bluff);
    batches.push({mesh:bluff,lo:3800,hi:5400});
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
      const k=j*9+i,x=(i-(j&1)*.5)*h/4;
      c.fillStyle=['#8c8a7b','#7f8073','#989482','#717666'][Math.floor(rnd(k+31)*4)];
      c.fillRect(j*w/8+2,x+2,w/8-4,h/4-4);
      c.fillStyle='#ffffee26';c.fillRect((j+1)*w/8-5,x+3,3,h/4-7);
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
    for(let s=a+1.5;s<b;s+=3){
      box(s,0,-deep*.62,2.7,.12,.12,steel);
      for(const side of [-1,1]){
        box(s,side*1.44,-deep*.54,.18,deep-.19,.085,steel);
        box(s,side*2.12,-.48,.25,1.66,.11,steel,-side*1.05);
        box(s,side*2.72,.16,.16,.21,.14,0x72756c);
      }
    }
    for(const s of [a-.4,b+.4]){
      const g=groundAt(s<a?a+4:b-4,0)??-5;
      box(s,0,g*.5-.4,6.4,Math.abs(g)+1.4,2.2,0x7d7a6d);
    }
    const count=Math.max(0,Math.round(span/21)-1);
    for(let i=1;i<=count;i++){
      const s=a+span*i/(count+1),g=(groundAt(s,0)??-6)-1,h=-deep-g;
      if(h<=0)continue;
      box(s,0,g+h/2,3.7,h,1.7,0x65635a);
      if(!BLOCK&&span>=50){
        const stone=[0x908875,0x807966,0x757365,0x9c9178,0x746e61];
        for(let j=0;j<h-.65;j+=.57){
          const dark=j<1.4;
          for(const side of [-1,1])for(let k=0;k<2;k++)
            box(s+side*(k-.5)*.91,side*1.9,g+j+.26,.24,.53,.87,dark?0x525746:stone[Math.floor(rnd(s+j+k)*5)]);
          for(let k=-1;k<=1;k++)box(s,1.26*k,g+j+.26,1.21,.53,1.85,dark?0x565a4d:stone[Math.floor(rnd(s+j*41+k)*5)]);
        }
      }
      for(const side of [-1,1])box(s,side*1.35,-deep-.09,.58,.22,.83,0x393d3a);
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
          for(let q=wall+2;q<s-7;q+=3.3){
            if(rnd(q)>.47)bush(q,-5.74,2.26,.7+rnd(q+1),.42+rnd(q+2)*.65,q);
            if(kit)kit.grass(kit.verge,q,-5.26,2.28,2+rnd(q+8)*1.6,.29+rnd(q+3)*.4,q);
          }
        }
        wall=null;
      }
    }
    for(let s=-192;s<=END+60;s+=48)drainPost(s);
  }
  function drainPost(s){
    if(inside(s)||gap(s)||yards.some(([a,b])=>s>a-20&&s<b+20))return;
    box(s,-3.7,.75,.14,1.5,.14,0xd8d7cb);
    box(s,-3.7,1.36,.16,.16,.16,0xc34a36);
  }

  /* ---------- 森林 ---------- */
  const trunks=[],crowns=[],low=[];
  function tree(s,lat,y,h,k){
    if(kit){
      const w=h*(.7+.36*rnd(k+3));
      kit.broadleaf.push({s,lat,h:y-.6,sy:h+.34,sx:w,ry:k%6,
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
    if(coalYard(s,lat))return null;
    if(onWalkway(s,lat))return null;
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
    // Thicken the woodland along the far bank, leaving the near bank open
    // for the passenger's view of the falls and their plunge pool.
    for(let s=4548;s<4810;s+=3.8)for(let j=0;j<4;j++){
      const k=Math.round(s*13)+j*7,x=91+j*10+rnd(k)*14;
      const y=clear(s,x,10);
      if(y===null)continue;
      tree(s,x,y-(j===0?1.6:1),7+rnd(k+13)*10,k);
    }
    // Ferns on the river banks, below the passenger's line of sight.
    for(let i=0;i<56;i++){
      const s=4570+rnd(i+886)*215,x=11+8*rnd(i);
      const y=groundAt(s,x);
      if(y==null||y>-.9)continue;
      bush(s,x,y-.32,1.6+2*rnd(i+34),1.14,i+227);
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
  const shopWords=['手作天燈','雞翅包飯','花生捲冰淇淋','竹筒許願','','十分明信片','礦工便當',''];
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
        // Brickwork, mosaic tile and rain stains under the concrete lintels.
        if(n===7||n===3){
          for(let j=0;j<35;j++)for(let i=-1;i<15;i++){
            const t=rnd(41*j+i+n);
            fill(t<.3?'#915b47':t<.7?'#a7664a':'#ac7257',i*38+(j%2)*19,j*14,36,13);
          }
        }else if(n%2){
          for(let y=8;y<500;y+=13)fill('#6d665638',0,y,w,1);
          for(let x=0;x<w;x+=17)fill('#6d665638',x,0,1,480);
        }
        for(const y of [0,255]){
          const shade=c.createLinearGradient(0,y,0,y+64);
          shade.addColorStop(0,'#3628208c');shade.addColorStop(1,'#4d332200');
          fill(shade,0,y,w,64);
        }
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
        if(lit){
          for(let u=0;u<2;u++){
            const col=x+63*u;
            for(let j=0;j<7;j++)fill('#39241322',col+j*8,top,4,136);
            fill('#2b1e169b',col+3,top,8+rnd(n+i+u)*14,136);
            fill('#382618bd',col,top+85,58,6);
            fill('#3a281ad9',col,top+126,59,10);
            if(rnd(n*31+i*7+top+u)>.78){
              fill('#41291ec8',col+18,top+105,16,21);
              for(let l=0;l<5;l++){
                c.fillStyle='#33281ae0';c.beginPath();
                c.ellipse(col+25+(l-2)*4,top+94+rnd(l+n)*5,3,12,(l-2)*.4,0,Math.PI*2);c.fill();
              }
            }
          }
        }
        if(!lit){// 鐵窗
          c.strokeStyle='#7d8a83';c.lineWidth=3;
          for(let u=0;u<=122;u+=15){c.beginPath();c.moveTo(x+u,top+62);c.lineTo(x+u,top+142);c.stroke();}
        }
      }
      // 招牌縮回簷下。住屋有磁磚門框和鐵捲門，店鋪保留深色入口。
      const band=['#913927','#365569','#9e6939','#45594e','#816453','#744432','#433f38','#8f3d32'][n];
      const wood=lit?'#1e110b':'#49392e';
      for(let x=0;x<w;x+=13){
        fill(lit?'#050505':n%3?'#6e6558':'#704633',x,476,13,86);
        fill(lit?'#000':'#26171474',x,476,2,86);
      }
      if(shopWords[n]){
        fill('#21150f',100,462,312,55);
        fill(band,103,464,306,50);
        c.strokeStyle=lit?'#865636':'#d5b986';c.lineWidth=1.6;c.strokeRect(108,468,296,42);
        c.font='bold 32px "Songti TC",serif';
        c.fillStyle=lit?'#edc582':'#fff7d9';c.textAlign='center';c.textBaseline='middle';
        c.fillText(shopWords[n],256,489,272);
      }
      fill(lit?'#140d09':'#211e19',0,562,w,206);
      if(n===4||n===7){
        for(let j=0;j<34;j++){
          fill(lit?'#000':n===4?'#979387':'#697a75',11,564+j*6,w-22,5);
          fill(lit?'#000':'#e9e6c24a',12,564+j*6,w-24,1);
        }
        fill(wood,49,574,113,194);
        for(let j=0;j<8;j++){
          fill(lit?'#a57946':'#32454a',55+13*j,581,9,113);
          fill(lit?'#010101':'#8b8373',55+13*j,703,9,65);
        }
        fill('#bcad7c',144,680,3,21);
        fill(lit?'#211008':'#ac3f2d',35,583,10,152);
        fill(lit?'#211008':'#ac3f2d',165,583,10,152);
        return;
      }
      // Recessed lighting and deep shelves. Keep the interior darker than the
      // daylight outside; the second map only lights individual stalls at night.
      const glow=c.createLinearGradient(0,562,0,h);
      glow.addColorStop(0,lit?'#543725':'#3b2b23');
      glow.addColorStop(.44,lit?'#997343':'#866142');
      glow.addColorStop(1,lit?'#0e0b07':'#241a14');
      fill(glow,10,562,w-20,h-562);
      const paper=['#d94726','#e4a841','#dcdbb8','#639278','#eb9071','#5d819b'];
      if(n===0||n===3){
        // 天燈工坊的紙燈，與牆上垂掛的竹筒。
        for(let i=0;i<(n?52:10);i++){
          const x=22+i*(n?9:48),y=595+rnd(i+n)*30;
          fill('#524134',x,563,1,56);
          if(n){
            fill(i%3?'#b29454':'#907d3a',x,y,8,45);
            for(const dy of [3,21,37])fill('#47371a',x,y+dy,8,1);
            fill('#da3923',x+1,y-7,5,8);
          }else{
            c.fillStyle=paper[i%6];c.beginPath();c.moveTo(x,y);
            c.lineTo(x+39,y);c.lineTo(x+31,y+55);c.lineTo(x+7,y+55);c.fill();
            fill('#4b241745',x+10,y,2,55);fill('#fff1a92a',x+12,y,15,55);
          }
        }
      }else if(n===5){
        // 明信片牆上以基隆河的山形和紅色小天燈為主題。
        for(let i=0;i<36;i++){
          const x=25+i%12*39,y=587+Math.floor(i/12)*28;
          fill('#f3e5be',x,y,36,26);fill(paper[i%3?5:4],x+2,y+2,32,20);
          for(let j=0;j<32;j++){
            const z=4+Math.sin(j*.22+i)*3+3*Math.sin(j*.08);
            fill('#37564b',x+j+2,y+22-z,1,z);
          }
          fill('#db5327',x+23,y+5,4,5);
        }
      }else{
        for(let row=0;row<2;row++){
          const y=620+row*41;
          fill(wood,20,y,w-40,6);
          for(let i=0;i<15;i++){
            const k=i+n*33+row*123,x=25+i*31,dy=11+rnd(k+24)*22;
            fill(paper[Math.floor(rnd(k)*6)],x,y-dy,18+rnd(k+1)*9,dy);
            fill('#fff7da83',x,y-dy+3,15,3);
            fill('#33231768',x,y-dy,4,dy);
          }
        }
      }
      fill(wood,13,678,w-26,92);
      for(let x=18;x<500;x+=18)fill('#291b1976',x,678,4,90);
      const entry=n%2?50:321;
      fill('#221d17',entry,571,121,197);
      for(let i=0;i<5;i++){
        fill('#74665678',entry+20*i,616,1,152);
        fill(band,entry+24*i,571,22,36+rnd(i)*7);
      }
      for(const x of [14,486])fill('#3b2922',x,558,12,210);
      for(const x of [62,323])fill(lit?'#fff5be':'#f0d7a2',x,574,125,4);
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
  const lanterns=[],pools=[],market=[];
  let wash;
  function street(){
    const [a,b]=STREET;
    const pavement=new T.MeshLambertMaterial({map:tex(256,512,(c,w,h)=>{
      const g=c.createLinearGradient(0,0,w,0);
      for(const [f,t] of [[0,'#56524d'],[.12,'#a3a097'],[.42,'#bab5a5'],[.9,'#797669'],[1,'#43433d']])g.addColorStop(f,t);
      c.fillStyle=g;c.fillRect(0,0,w,h);
      for(let j=0;j<4;j++){
        c.fillStyle='#645c5180';c.fillRect(0,h*j/4,w,2);
        c.fillRect(w*.27,0,2,h);
      }
      c.fillStyle='#ecbe55';c.fillRect(w*.183,0,w*.019,h);
      c.fillStyle='#736b60';c.fillRect(w*.07,0,w*.057,h);
      for(let y=0;y<h;y+=5){
        c.fillStyle='#393b39';c.fillRect(w*.076,y,w*.043,2);
        c.fillStyle='#a59e8d';c.fillRect(w*.076,y+3,w*.043,1);
      }
      for(let i=0;i<9;i++){
        c.fillStyle='#69584738';c.fillRect(0,i*h/9,w,1.4);
        c.fillRect(w*(i%2?.46:.54),i*h/9,2,h/9);
      }
      for(let i=0;i<6400;i++){
        c.fillStyle=i%2?'#342a211d':'#fffbe916';c.fillRect(rnd(i)*w,rnd(i+455)*h,1+rnd(i+77)*4,2);
      }
    },true)});
    // 店家之間的水泥地鋪到軌道兩側。
    for(const side of [-1,1]){
      ribbon(a,b,3,[[side*1.16,.3],[side*1.2,.47],[side*6.4,.47],[side*6.4,.1]],pavement,{u:1/5.39,v:1/5});
      ribbon(a-6,b+4,4,[[side*4,.12],[side*22,.0]],M.asphalt,{u:.2,v:.2});
    }
    const shells=[],groups=shopWords.map(()=>[]),plainWall=new T.MeshLambertMaterial({map:tex(256,256,(c,w,h)=>{
      c.fillStyle='#b8b09f';c.fillRect(0,0,w,h);
      for(let i=0;i<420;i++){c.fillStyle=i%4?'#5e594a18':'#f4f0e018';c.fillRect(rnd(i+61)*w,rnd(i+7)*h,2+rnd(i)*9,5+rnd(i+8)*46);}
      for(let y=0;y<h;y+=64){c.fillStyle='#8d867455';c.fillRect(0,y,w,4);}
      for(const [x,y] of [[34,40],[150,40],[150,112]]){
        c.fillStyle='#6a7069';c.fillRect(x-4,y-4,62,44);c.fillStyle='#34464c';c.fillRect(x,y,54,36);c.fillStyle='#a9b8b833';c.fillRect(x+5,y+3,10,30);}
      c.fillStyle='#7d8683';c.fillRect(118,0,7,h);c.fillStyle='#6e5a48';c.fillRect(0,h-26,w,26);
    })});
    const signs=[['天燈','#a73822','#ffe9a8'],['雞翅包飯','#265b64','#ffdf8d'],['冰品','#eee7d7','#256579'],['許願','#e5c77c','#682f12'],['便當','#48634e','#ffefc9'],['明信片','#f5efe0','#8e3029']]
      .map(v=>({mat:banner(...v),items:[]}));
    const awnings=[];
    const cloth=new T.MeshLambertMaterial({map:tex(128,384,(x,w,h)=>{
      x.fillStyle='#dcd4c3';x.fillRect(0,0,w,h);
      for(let j=0;j<12;j++){
        x.fillStyle='#fefaf3';x.fillRect(0,j*h/12,w,7);
        x.fillStyle='#58443760';x.fillRect(0,j*h/12+7,w,2);
      }
    })});
    // 一列店屋不是連續的商場。外圍多老宅，天燈、工藝攤集中在近站一段。
    const canisters=[],stalls=[],lightBars=[],wishes=[],short=shopWords.map(()=>[]);
    const clay=[0xa5553c,0x966448,0x974130,0x665042];
    for(const side of [-1,1])for(let s=a+3;s<b-4;){
      const k=Math.round(s*11)+(side>0?5:0),wide=4.8+rnd(k)*2.18,deep=8+rnd(k+1)*4;
      const q=s+wide/2,low=rnd(k+3)<.62,front=4.54+rnd(k+12)*1.43;
      const storey=3.19+rnd(k+2)*.61,tall=storey*(low?2:3);
      const goods=s<a+85?[4,7,0,6,4,5,7]:[0,1,3,4,5,0,2,6,7,5,0];
      const n=goods[Math.floor(rnd(k+29)*goods.length)],home=n===4||n===7;
      if(rnd(k+6)<.068){s+=3.2;continue;}
      shells.push({s:q,lat:side*(front+deep/2),h:tall/2+.08,sx:deep,sy:tall,sz:wide-.08});
      (low?short:groups)[n].push({s:q,lat:side*(front-.03),h:tall/2+.08,sx:wide-.04,sy:tall,ry:-side*Math.PI/2});
      const warmth=home ? .11 : .48+.4*rnd(k+107);
      pools.push({s:q,lat:side*(front-1.45),h:.49,sx:4.83,sz:wide*1.31,c:new T.Color(warmth,warmth*(n%2?.87:.64),warmth*.57)});
      const tone=[0xb85944,0x437183,0x647961,0xb68645,0x958c7b,0x7c473d][Math.floor(rnd(k+4)*6)];
      const eave=storey*.799+.4,reach=home ? .47 : front-3.08-rnd(k+38)*.68;
      const lip=front-reach,z=eave-reach*.104;
      // Lowered edge with a stitched valance, braces and fluorescent tubes.
      awnings.push({s:q,lat:side*(front-reach/2),h:eave,sx:reach+.12,sy:.072,sz:wide-.12,c:tone,az:side*.205});
      box(q,side*lip,z-.127,.055,.29,wide-.12,tone);
      box(q,side*lip,z-.232,.062,.027,wide-.12,0xe5d1ad);
      if(!home){
        const length=wide*.55;
        box(q,side*(lip+.42),z-.04,.16,.14,length,0x655e52);
        lightBars.push({s:q,lat:side*(lip+.42),h:z-.129,sx:.112,sy:.05,sz:length-.13});
      }
      for(const dx of [-1,1]){
        const st=q+dx*(wide/2-.13);
        box(st,side*(front-.077),eave/2,.19,eave,.16,0x544335);
        box(st,side*(front-reach*.44),eave-.36,reach*.96,.05,.058,0x585045,-side*.31);
        if(!home)box(st,side*(lip+.28),z*.5+.21,.073,z-.42,.073,0x65645b);
      }
      // A tiled stoop and shutters at dwellings. Open stands have separate
      // counters, racks, glass cases and work surfaces a metre in front of the wall.
      box(q,side*(front-.37),.519,.74,.107,wide-.08,home?0xa59987:0x846650);
      const counter=front-.9,wood=clay[Math.floor(rnd(k+49)*4)];
      if(!home){
        const off=side*(n%2?-.146:.146)*wide,stall=q+off;
        const part=(u,x,y,sx,sy,sz,c)=>stalls.push({s:stall+u,lat:side*(counter+x),h:y,sx,sy,sz,c});
        part(0,0,.94,.7,.92,wide*.5,wood);
        part(0,0,1.415,.79,.09,wide*.54,0xd0a56d);
        part(0,-.369,.59,.05,.14,wide*.51,0x352b26);
        for(const dx of [-1,1])part(dx*wide*.223,-.37,.98,.06,.75,.075,0x513725);
        if(n===0||n===3){
          // Differently coloured rice-paper panels hanging from a timber rack.
          part(0,0,2.61,.073,.067,wide*.53,0x46352e);
          for(const dx of [-1,1])part(dx*wide*.247,0,2.02,.061,1.2,.085,0x574638);
          for(let j=0;j<3;j++){
            const s=stall+(j-1)*.82;
            wishes.push({s,lat:side*counter,h:2.4,sx:.88,sy:.85,sz:.88,ry:rnd(k+j)*1.4,c:[0xeb4636,0xffbc42,0xf09e79,0x7acbaf][(k+j)%4]});
            part(s-stall,0,2.52,.014,.189,.014,0x492d1b);
          }
        }else if(n===5){
          for(let j=0;j<3;j++){
            part(0,.07*j,1.55+j*.176,.087,.17,2.27,[0xb97046,0x637e7c,0xb3904a][j]);
            part(0,.07*j-.05,1.512+j*.176,.047,.08,2.36,0x372f2a);
          }
        }else{
          part(0,.11,1.79,.26,.66,wide*.426,0x38494a);
          for(let j=0;j<2;j++)part(0,-.03,1.62+j*.3,.077,.04,wide*.44,0xafbaba);
          for(let j=0;j<4;j++)part((j-1.5)*.57,-.065,1.72,.097,.16,.44,[0xc08139,0xffe8b0,0xba502b,0xd49b4f][j]);
          part(0,.05,2.16,.62,.09,wide*.46,0xbfb9aa);
        }
      }
      // Roof caps, water tanks, sunshades, iron balconies and window-box greens.
      box(s+.16,side*(front-.097),tall*.65,.095,tall*.68,.094,0x766e61);
      const sill=storey*1.24;
      if(n%3!==1){
        box(q,side*(front-.37),sill,.78,.17,wide-.21,0x897f72);
        box(q,side*(front-.72),sill+.82,.066,.059,wide-.26,0x4a514d);
        box(q,side*(front-.72),sill+.24,.09,.37,wide-.26,home?0x835540:0xaaa495);
        for(let j=0;j<9;j++)box(q+(j-4)*(wide-.38)/8,side*(front-.72),sill+.6,.038,.47,.041,0x454945);
        if(rnd(k+87)>.44)bush(q+1,side*(front-.45),sill+.15,.56,.88,k+43);
      }
      if(rnd(k+11)>.45){
        const y=storey*1.89;
        box(q+1,side*(front-.25),y,.51,.58,.96,0xcac7b8);
        for(let i=0;i<5;i++)box(q+1,side*(front-.51),y-.17+i*.083,.03,.034,.69,0x5e6565);
      }
      if(rnd(k+47)>.43){
        const x=front-1.19;
        box(s+.52,side*x,.7,.42,.46,.48,wood);
        bush(s+.52,side*x,.91,.49,.81+rnd(k+27)*.63,k);
      }
      box(q,side*(front+deep/2),tall+.17,deep+.48,.23,wide*.974,0x71695f);
      if(low&&rnd(k+25)<.67){
        for(const dx of [-1,1])
          awnings.push({s:q,lat:side*(front+deep*(.5+dx*.25)),h:tall+.74,sx:deep*.54,sy:.14,sz:wide-.04,c:wood,az:-side*dx*.184});
      }else if(rnd(k+32)>.45){
        for(const y of [.41,.85,1.37,1.78])
          canisters.push({s:q+1,lat:side*(front+2.35),h:tall+y,sx:1.36,sy:.06,sz:1.36,c:0x747879});
        canisters.push({s:q+1,lat:side*(front+2.35),h:tall+1.11,sx:1.31,sy:1.52,sz:1.31,c:0xc1c3bc});
      }
      if(!home&&rnd(k+13)>.83){
        const v=signs[n===6?4:n],mid=storey+1.59;
        v.items.push({s:s+.53,lat:side*(front-1.19),h:mid,sx:.64,sy:1.91,sz:.098,c:0xffffff});
        for(const d of [-1,1])box(s+.53,side*(front-.81),mid+.98*d,1.43,.06,.082,0x55585a);
      }
      if(!home&&rnd(k+5)>.46)for(const d of [-1,1]){
        lanterns.push({s:q+d*wide*.34,lat:side*(lip+.21),h:z-.48,sx:.174,sy:.224,sz:.174,c:n%3?0xe24c35:0xf6c276});
      }
      s+=wide;
    }
    // The edge of the counter catches the warm light from the awning.
    const stallMat=new T.MeshLambertMaterial();
    stallMat.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
        'totalEmissiveRadiance *= diffuseColor.rgb*(.34+.64*max(normal.y,0.));');
    };
    market.push(stallMat);
    batch(cube,stallMat,stalls,144);
    batch(BLOCK?cube:new T.CylinderGeometry(.5,.5,1,12),new T.MeshLambertMaterial(),canisters,296);
    const bar=new T.MeshLambertMaterial({color:0xf0dabb,emissive:0x000000});
    facades.push(bar);
    batch(cube,bar,lightBars,187);
    const wishGeo=BLOCK?new T.BoxGeometry(.61,.83,.61).translate(0,-.4,0):new T.LatheGeometry([[.21,-.89],[.22,-.86],[.419,-.09],[.386,.006],[.04,.04]].map(([x,y])=>new T.Vector2(x,y)),8);
    const tissue=tex(128,128,(g,w,h)=>{
      const grad=g.createLinearGradient(0,0,0,h);
      grad.addColorStop(0,'#d6aa86');grad.addColorStop(.45,'#fffed1');grad.addColorStop(1,'#84582f');
      g.fillStyle=grad;g.fillRect(0,0,w,h);
      g.fillStyle='#52260870';for(let j=0;j<8;j++)g.fillRect(j*16,0,1,h);
      g.fillStyle='#482a1d';g.font='bold 13px serif';g.textAlign='center';g.fillText('平',8,53);g.fillText('安',8,69);
    });
    const paperShade=new T.MeshLambertMaterial({map:tissue,flatShading:true,side:T.DoubleSide});
    paperShade.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= diffuseColor.rgb;');};
    market.push(paperShade);
    batch(wishGeo,paperShade,wishes,170);
    batch(cube,cloth,awnings,470,true);
    batch(cube,plainWall,shells,820,true);
    const radiance=tex(96,96,(c,w,h)=>{
      const g=c.createRadialGradient(48,48,0,48,48,48);
      g.addColorStop(0,'#ffcd84');g.addColorStop(.46,'#feb16cb0');g.addColorStop(1,'#f3784600');
      c.fillStyle=g;c.fillRect(0,0,w,h);
    });
    wash=new T.MeshBasicMaterial({map:radiance,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
    batch(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),wash,pools,180);
    groups.forEach((items,n)=>{
      if(!items.length&&!short[n].length)return;
      const mat=new T.MeshLambertMaterial({map:shopfront(n,false),emissiveMap:shopfront(n,true),emissive:0x000000});
      facades.push(mat);
      batch(new T.PlaneGeometry(1,1),mat,items,620);
      // Two-storey houses use the bottom two thirds, keeping doors at full height.
      const cropped=new T.PlaneGeometry(1,1);
      for(let j=0;j<4;j++)cropped.attributes.uv.setY(j,cropped.attributes.uv.getY(j)*2/3);
      batch(cropped,mat,short[n],620);
    });
    for(const v of signs)batch(cube,v.mat,v.items,360);
    // 橫越老街的燈串，掛在列車淨空上方。
    for(const s of [5909,6077,6198]){
      for(const d of [-1,1])box(s,d*5.35,6.98,1.87,.034,.034,0x2d2d2b,d*.28);
      for(let i=-4;i<=4;i++){
        const height=6.26+.029*i*i;
        box(s,i, height,1.04,.034,.034,0x2d2d2b,.058*i);
        lanterns.push({s,lat:i,h:height-.28,sx:.17,sy:.22,sz:.17,c:[0xe95439,0xffc377][Math.abs(i)%2]});
      }
    }
    // Sparse utility drops run along the hillside eaves rather than over the track.
    const wires=[],poles=[];
    for(let s=a+12;s<b-6;s+=27){
      poles.push({s,lat:-2.98,h:4.41,sy:7.94});
      box(s,-2.98,7.86,.96,.083,.085,0x656154);
      box(s,-2.98,5.73,.26,.49,.42,0x8c9088);
      for(let i=0;i<3;i++){
        const x=i===2?-2.98:-3.33+i*.32,y=i===2?6.35:8;
        box(s,x,y,.095,.19,.104,0x594e40);
        if(s<a+39)continue;
        for(let j=0;j<=8;j++){
          const v=j/8,[X,Z,H]=world(s-27+v*27,x);
          for(let k=0;k<(j===0||j===8?1:2);k++)wires.push(X,H+y-(1.6+i)*v*(1-v),Z);
        }
      }
    }
    batch(BLOCK?new T.BoxGeometry(.2,1,.2):new T.CylinderGeometry(.091,.124,1,8),new T.MeshLambertMaterial({color:0x8c8881}),poles,298);
    const lines=new T.BufferGeometry();
    lines.setAttribute('position',new T.Float32BufferAttribute(wires,3));
    const drops=new T.LineSegments(lines,new T.LineBasicMaterial({color:0x252422,transparent:true,opacity:.78}));
    scene.add(drops);batches.push({mesh:drops,lo:a-290,hi:b+290});
    const crowd=[];
    for(let i=0;i<128;i++){
      const side=i%2?1:-1,s=a+8+rnd(i+801)*(b-a-16);
      if((side<0&&poles.some(p=>Math.abs(p.s-s)<.63))||crowd.some(p=>p.lat*side>0&&Math.abs(p.s-s)<.67))continue;
      crowd.push({s,lat:side*(2.54+rnd(i+823)*.42),k:i});
    }
    for(const st of STATIONS)for(let i=0;i<(st.name==='十分'?16:7);i++)
      crowd.push({s:st.pos-8-rnd(i+st.pos)*72,lat:-3.9-rnd(i*3+st.pos)*3.4,k:i+st.pos,base:PT});
    people(crowd);
  }
  function people(list){
    const rounded=[],fabric=[],gear=[],shadows=[];
    for(const {s,lat,k,base=.47} of list){
      const scale=.9+.16*rnd(k+3),ry=-Math.sign(lat)*Math.PI/2+1.91*(rnd(k)-.5);
      const c=[0xa64436,0x3d6489,0xd2a74b,0x4a7257,0xe9e5da,0x77668a,0x2f3640,0xd98c81][Math.floor(rnd(k+5)*8)];
      const pants=[0x2b3440,0x414746,0x6d6253][Math.floor(rnd(k+7)*3)];
      const skin=[0xe5bd99,0xd9ac84,0xf0cdaa][Math.floor(rnd(k+8)*3)];
      const hair=rnd(k+23)<.64?0x281e1b:0x4a372a;
      const piece=(group,x,y,z,sx,sy,sz,color,ax=0)=>{
        group.push({s:s+Math.sin(ry)*x-Math.cos(ry)*z,lat:lat+Math.cos(ry)*x+Math.sin(ry)*z,
          h:base+y*scale,sx,sy:sy*scale,sz,ry,ax,c:color});
      };
      const camera=rnd(k+71)>.68;
      shadows.push({s,lat,h:base+.017,sx:.94,sy:.64,ax:-Math.PI/2});
      for(const d of [-1,1]){
        piece(fabric,d*.097,.46,d*.046,.085,.76,.089,pants,-d*.095);
        piece(rounded,d*.097,.065,d*.084+.037,.088,.066,.14,0x313134);
        piece(fabric,d*.203,1.19,.027,.069,.31,.076,c,-.14);
        piece(gear,d*.047,1.528,.13,.018,.022,.012,hair);
        if(camera){
          piece(fabric,d*.155,1.17,.161,.052,.35,.061,skin,.77);
        }else piece(fabric,d*.212,.93,.07,.05,.31,.056,skin,-.12);
      }
      if(camera)piece(gear,0,1.31,.3,.24,.16,.13,0x232629);
      if(rnd(k+66)>.52)piece(rounded,0,1.12,-.159,.168,.249,.122,0x414348);
      piece(fabric,0,1.087,0,.206,.59,.144,c);
      piece(rounded,0,1.353,0,.22,.097,.138,c);
      piece(rounded,0,1.527,.011,.116,.158,.131,skin);
      piece(rounded,0,1.594,-.019,.123,.123,.146,hair);
      if(rnd(k+39)>.65)piece(rounded,0,1.454,-.096,.117,.153,.078,hair);
      if(rnd(k+63)>.69){
        piece(rounded,0,1.631,.011,.146,.118,.147,0xdabc88);
        piece(rounded,0,1.6,.011,.214,.022,.216,0xbd9867);
      }
    }
    const cloth=new T.MeshLambertMaterial();
    cloth.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
        'totalEmissiveRadiance *= diffuseColor.rgb*(.48+.44*max(normal.y,0.)+.22*abs(normal.x));');
    };
    market.push(cloth);
    const shade=tex(64,64,(x,w,h)=>{
      const g=x.createRadialGradient(32,32,0,32,32,32);
      g.addColorStop(0,'#1a17188a');g.addColorStop(1,'#211e1d00');
      x.fillStyle=g;x.fillRect(0,0,w,h);
    });
    batch(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false,side:T.DoubleSide}),shadows,100);
    batch(BLOCK?new T.BoxGeometry(1.7,1.7,1.7):new T.SphereGeometry(1,6,4),cloth,rounded,180);
    batch(BLOCK?new T.BoxGeometry(2,1,2):new T.CylinderGeometry(1,.9,1,7),cloth,fabric,180,true);
    batch(cube,cloth,gear,180);
  }

  /* ---------- 吊橋、車站設施與礦業遺跡 ---------- */
  // 十分站外兩座橫越河道的橋，和月桃寮溪口沿鐵橋而行的觀瀑吊橋。
  function onWalkway(s,lat){
    return s>6283&&s<6303&&lat<-5&&lat>-169||
      s>5227&&s<5245&&lat<-5&&lat>-92||
      s>4867&&s<4987&&lat< -4&&lat> -21;
  }
  function suspension(s,near,far,color,along=false){
    const g=new T.Group(),L=Math.abs(far-near),steel=0x4b4f4c;
    const dark=new T.MeshLambertMaterial({color:steel});
    const mid=along?-11:(near+far)/2;
    // Probe the rendered triangles. Far-bank DEM cells are coarser than
    // sample(), and the suspension span stays straight around a rail curve.
    const f={...fr(s)},ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
    function bank(x,z){
      const lat=mid+(along?z:x),q=along?x:-z;
      ray.ray.origin.set(f.x+lat*f.rx+q*f.dx,f.y+160,f.z+lat*f.rz+q*f.dz);
      const hit=ray.intersectObjects(terrain.children,false)[0];
      return hit?hit.point.y-f.y:groundAt(s+q,lat)??-9;
    }
    const ends=[-L/2,L/2];
    const deck=Math.max(along?.22:-4,...ends.flatMap(x=>[-1.3,0,1.3].map(z=>bank(x,z)+.36)));
    const pieces=[];
    const add=(sx,sy,sz,x,y,z,c)=>pieces.push({sx,sy,sz,x,y,z,c});
    add(L,.16,1.9,0,0,0,0x584737);
    const planks=Math.round(L/.35);
    for(let i=0;i<planks;i++)add(L/planks-.02,.09,1.82,(i+.5)*L/planks-L/2,.09,0,i%3?0x90795b:0x81674c);
    const cable=x=>1.25+7.2*(2*x/L)**2;
    for(const z of [-.95,.95]){
      const pts=[];
      for(let i=0;i<=40;i++){const x=(i/40-.5)*L;pts.push(new T.Vector3(x,cable(x),z));}
      g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),60,.07,5),dark));
      for(let x=-L/2+2;x<L/2;x+=2.2)add(.05,cable(x),.05,x,cable(x)/2,z,steel);
      for(const h of [.48,.78,1.12])add(L,.06,.06,0,h,z,color);
      for(const x of [-L/2,L/2]){
        // Pylon footings continue to the bank below the walking deck.
        const foot=bank(x,z*1.35);
        const h=Math.max(3,deck-foot+1);
        add(.76,8.8,.62,x,4.4,z*1.35,color);
        add(1.28,h+.6,1.1,x,.3-h/2,z*1.35,0x77756b);
        for(const y of [.74,7.4,8.6])add(.85,.28,.71,x,y,z*1.35,0xe1e5db);
        add(.42,.49,.57,x,8.56,z,steel);
      }
      for(let j=0;j<L;j+=.36)add(.027,.98,.029,j-L/2,.58,z,0x898e87);
    }
    for(const x of [-L/2,L/2]){
      add(.92,.82,3.65,x,8.56,0,color);
      add(.98,.16,3.84,x,9,0,0xdddcd2);
      add(.76,.33,2.23,x,7.4,0,color);
      add(2,.28,3,x,-.06,0,0x9c9b92);
    }
    // Extend the station bank to the near tower. The bridge used to end
    // above the river, leaving an impassable gap between street and deck.
    if(!along){
      const run=-near-9,steps=Math.max(1,Math.ceil(run/.36));
      const rise=(deck-bank(L/2+run,0)+.14)/steps;
      for(let i=0;i<steps;i++){
        const x=L/2+(i+.5)*run/steps,h=.11-rise*(i+1);
        add(run/steps+.02,.22,2.2,x,h-.11,0,i%2?0x87735a:0x907c5f);
        for(const z of [-1,1]){
          if(i%5===0)add(.08,1.19,.08,x,h+.48,z,color);
          for(const y of [.5,1.06])add(run/steps+.01,.095,.08,x,h+y,z,color);
        }
        if(i%14===7){
          const depth=deck+h-bank(x,0)+.45;
          if(depth>.2)add(.46,depth,1.53,x,h-depth/2-.06,0,0x817e71);
        }
      }
    }
    // One instanced mesh per bridge instead of submitting every hanger separately.
    const bridge=new T.InstancedMesh(cube,new T.MeshLambertMaterial(),pieces.length);
    const transform=new T.Matrix4(),paint=new T.Color();
    pieces.forEach(({sx,sy,sz,x,y,z,c},i)=>{
      bridge.setMatrixAt(i,transform.makeScale(sx,sy,sz).setPosition(x,y,z));
      bridge.setColorAt(i,paint.setHex(c));
    });
    bridge.castShadow=true;bridge.frustumCulled=false;g.add(bridge);
    place(g,s,mid,deck,along?Math.PI/2:0);g.name='footbridge-'+s;
    if(along){
      // Keep visitors on the suspended deck, in its straight local frame.
      const f={...fr(s)},walkers=[];
      for(const x of [-33,-31,-15,-14,-7,7,8.5,19,31]){
        const q=s+x,b=fr(q);
        const lat=(f.x+f.dx*x-b.x)*b.rx+(f.z+f.dz*x-b.z)*b.rz+mid;
        walkers.push({s:q,lat:lat+.97*rnd(q)-.27,k:q,base:f.y-b.y+deck+.14});
      }
      people(walkers);
    }
    scene.add(g);
    batches.push({mesh:g,lo:s-1500,hi:s+1500});
  }
  const coalYard=(s,lat)=>s>END-106&&s<END+18&&lat>4&&lat<29;
  function furniture(){
    for(const [i,st] of STATIONS.entries()){
      if(i>=STATIONS.length-2)continue;
      for(let s=st.pos-78;s<st.pos+22;s+=16){
        box(s,-8.55,PT+1.5,.09,3,.09,0xf1efe6);box(s,-8.55,PT+.12,.26,.24,.26,0xf1efe6);
        glows.push({s,lat:-8.55,h:PT+3.14,sx:.24,sy:.28,sz:.24,c:0xffe7bd});
      }
      for(let s=st.pos-83;s<st.pos+24;s+=1.05)box(s,-8.93,PT+.52,.06,1.04,.09,i%2?0x3f7f55:0x4c8f60);
      for(const h of [.34,.86])box(st.pos-29.5,-8.93,PT+h,.09,.07,107,0x2f6846);
    }
    heritageStations({T,M,tex,box,batch,ribbon,facades,lanterns,glows,bush});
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

  const terrain=await hills();
  await terrainProgress(.94);
  river();falls();
  let paper;
  async function finish(classic,progress){
    tunnels.forEach(tunnel);
    bridges.forEach(bridge);
    roadbed();
    await progress(.23);
    street();
    suspension(6293,-32,-160,0x4579a4);   // 靜安吊橋
    suspension(5236,-26,-84,0x7f8f96);    // 四廣潭吊橋
    suspension(4927.5,-43,43,0x8c5140,true); // 觀瀑吊橋
    furniture();
    await progress(.55);
    forest();
    skyLanterns();
    await progress(.79);
    if(kit)kit.grow();
    else{
      const round=BLOCK?new T.BoxGeometry(1.6,1.6,1.6):new T.IcosahedronGeometry(1,1);
      const leaves=new T.MeshLambertMaterial({flatShading:true});
      batch(new T.CylinderGeometry(.13,.22,1,5).translate(0,.5,0),M.trunk,trunks,420);
      batch(round,leaves,crowns,900,true);batch(round,leaves,low,260);
    }
    const silk=tex(64,192,(x,w,h)=>{
      const shade=x.createLinearGradient(0,0,0,h);
      for(const [f,color] of [[0,'#4e211b'],[.09,'#ae7254'],[.41,'#fff8d5'],[.66,'#fff0c6'],[1,'#7e331a']])shade.addColorStop(f,color);
      x.fillStyle=shade;x.fillRect(0,0,w,h);
      x.fillStyle='#63251374';for(let y=0;y<h;y+=12)x.fillRect(0,y,w,3);
    });
    paper=new T.MeshLambertMaterial({map:silk,emissiveMap:silk,emissive:0x000000});
    batch(BLOCK?cube:new T.SphereGeometry(1,10,8),paper,lanterns,240);
    for(const {s,lat,h,sy} of lanterns){
      box(s,lat,h+sy,.12,.13,.12,0x493327);
      box(s,lat,h-sy,.11,.061,.11,0x5c3723);
      box(s,lat,h-sy-.103,.036,.162,.036,0xaa381e);
    }
    const globe=new T.MeshLambertMaterial({emissive:0x000000});
    facades.push(globe);
    batch(BLOCK?cube:new T.SphereGeometry(1,8,6),globe,glows,460);
    batch(cube,new T.MeshLambertMaterial(),boxes,620,true);
  }
  function lighting(key,L){
    nature?.lighting(key,L);
    const on=L.lamps>.35;
    for(const mat of facades)mat.emissive.setHex(on?0xfff0d4:mat.map&&!mat.emissiveMap?0:mat.emissiveMap===mat.map?0x222222:0);
    paper?.emissive.setHex(on?0xff7136:0x1c0502);
    if(wash){
      wash.visible=L.lamps>.02;
      wash.opacity=.33*L.lamps;
    }
    for(const mat of market)mat.emissive.setHex(0xb59066).multiplyScalar(L.lamps);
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
    roof(){},groundAt,inside,blocked:(s,lat)=>coalYard(s,lat)||onWalkway(s,lat)||s>STREET[0]-14&&s<STREET[1]+20&&Math.abs(lat)<27||
      yards.some(([a,b,l,r])=>s>a-4&&s<b+4&&lat>-l&&lat<r)||s>4530&&s<4830&&lat>0&&lat<130||clearWater(s,lat),
    finish,lighting,tick};
  function clearWater(s,lat){
    const [x,z]=world(s,lat),r=nearWater(x,z,24);
    if(r&&Math.hypot(r.x-x,r.z-z)<r.w+7)return true;
    const h=sample(x,z);
    return h===null||at.d<Math.min(10,Math.abs(lat))-1||at.raised;
  }
}
