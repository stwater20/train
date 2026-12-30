/* 花蓮 → 壽豐。軌道座標、河川區間及地形來自同一條線，不另建行車模型。 */
export async function prepare(){
  const images={};
  const layers=AL?['sky','forest']:THSR?['sky','forest','trees','rice']:['sky','forest','trees','verge','hedge','rice'];
  await Promise.all(layers.map(async name=>{
    const image=new Image();
    image.src=new URL('../art/hualien/'+name+'.webp',import.meta.url);
    await image.decode();
    images[name]=image;
  }));
  return options=>build(images,options);
}

// 自繪材質以插畫的 sRGB 色票調色，在輸出前轉回線性空間供 Three.js 合成。
const weatherGLSL=`
  uniform float time, rain, night, sunset, veil;
  uniform vec3 sunDir, air;
  float hash(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
    q+=dot(q,q.yzx+19.19);
    return fract((q.x+q.y)*q.z);
  }
  float valueNoise(vec2 p){
    vec2 i=floor(p), a=fract(p);
    a=a*a*(3.-2.*a);
    return mix(mix(hash(i),hash(i+vec2(1,0)),a.x),
               mix(hash(i+vec2(0,1)),hash(i+vec2(1)),a.x),a.y);
  }
  vec3 lightAt(vec3 c){
    c=mix(c,c*vec3(1.12,.77,.65)+vec3(.055,.012,.06),sunset);
    c=mix(c,vec3(.10,.18,.21)+dot(c,vec3(.16,.43,.076)),rain*.81);
    return mix(c,c*vec3(.19,.24,.42)+vec3(.012,.028,.068),night);
  }
  vec4 outputColor(vec3 c){return vec4(pow(max(c,vec3(0.)),vec3(2.2)),1.);}
`;

const skyFragment=weatherGLSL+`
  varying vec3 vW;
  uniform sampler2D panorama;
  uniform vec3 hor, sunK;
  #ifdef HEPING_SKY
    uniform vec3 pacific;
  #endif
  float crest(float a){
    return .50*valueNoise(vec2(a,4.3))+.27*valueNoise(vec2(a*2.5,5.2))+
           .14*valueNoise(vec2(a*7.,8.5))+.065*valueNoise(vec2(a*18.,9.1))+
           .025*valueNoise(vec2(a*54.,8.7));
  }
  void main(){
    vec3 d=normalize(vW);
    float a=atan(d.x,-d.z), h=max(d.y,0.);
    // Keep each cloud bank facing the same way at the eastern valley seam.
    float u=.49+a*.63661977+time*.00022;
    vec3 paint=texture2D(panorama,vec2(u,.016+h*2.12)).rgb;
    #ifdef VALLEY_SKY
      float seam=smoothstep(.24,.46,abs(fract(u)-.5));
      vec3 bank=texture2D(panorama,vec2(u+.43,.02+h*2.03)).rgb;
      paint=mix(paint,bank,seam);
    #endif
    float cloud=smoothstep(.25,1.,paint.r);
    vec3 c=mix(paint,vec3(.09,.32,.72),smoothstep(.34,.51,h));
    c=mix(c,mix(vec3(.36,.33,.63),vec3(1.,.65,.37),cloud*.82+.18*(1.-h)),sunset*.88);
    c=mix(c,vec3(.22,.32,.41)+vec3(.37,.38,.36)*cloud+vec3(.2)*(1.-smoothstep(0.,.27,h)),rain);
    c=mix(c,mix(vec3(.04,.09,.21),vec3(.11,.18,.32),cloud),night);
    c=mix(c,hor,.78*(1.-smoothstep(.0,.107,h)));
    c=mix(c,air,veil*(1.-.35*smoothstep(.2,.9,h)));
    float sunny=max(dot(d,sunDir),0.);
    c+=sunK*(pow(sunny,630.)+pow(sunny,10.)*.13);
    // 高程網格以外的遠景。遠山只佔地平線附近的一窄帶。
    #ifdef HEPING_SKY
      // Fade the silhouettes into the coastal haze near the two headlands.
      float openSea=pacific.z*smoothstep(-.065,.08,dot(d.xz,pacific.xy));
      // The panorama ends at the horizon. Below it, soften the last
      // row into haze instead of stretching it into vertical streaks.
      c=mix(c,hor,openSea*(1.-smoothstep(0.,.038,h)));
    #else
      const float openSea=0.;
    #endif
    if(h<.12 && openSea<1.){
      float farRidge=.023+.083*crest(a*7.+20.);
      float nearRidge=.006+.069*crest(a*10.+61.);
      float shade=valueNoise(vec2(a*92.+h*92.,h*68.));
      if(a>2.75){
        float wrapped=a-6.2831853, fade=smoothstep(2.75,3.14159,a);
        farRidge=mix(farRidge,.023+.083*crest(wrapped*7.+20.),fade);
        nearRidge=mix(nearRidge,.006+.069*crest(wrapped*10.+61.),fade);
        shade=mix(shade,valueNoise(vec2(wrapped*92.+h*92.,h*68.)),fade);
      }
      #ifdef SHENAO_SKY
        float land=1.-smoothstep(.03,.53,d.x);
        farRidge*=land;
        nearRidge*=land;
      #endif
      #ifdef COASTAL_SKY
        float inland=smoothstep(-.75,.1,d.x);
        farRidge*=inland;
        nearRidge*=inland;
      #endif
      #ifdef HEPING_SKY
        farRidge*=1.-openSea;
        nearRidge*=1.-openSea;
      #endif
      vec3 blue=lightAt(vec3(.28,.52,.70)+shade*.068);
      c=mix(c,mix(blue,air,.55+.29*(1.-smoothstep(.00,.08,h))),1.-smoothstep(farRidge-.002,farRidge,h));
      c=mix(c,mix(blue,air,.26+.36*(1.-smoothstep(.0,.05,h))),1.-smoothstep(nearRidge-.001,nearRidge,h));
      c=mix(c,air,veil);
    }
    gl_FragColor=outputColor(c);
    #include <encodings_fragment>
  }
`;

// 平溪線的山坡也用這一段，再疊上近處的草地與岩壁。
const hillside=weatherGLSL+`
  uniform sampler2D forest;
  varying vec3 p, n;
  vec3 hillColor(){
    vec3 normal=normalize(n);
    float distanceToHill=length(cameraPosition-p);
    vec2 q=p.xz;
    float fault=valueNoise(q*.004);
    float folds=valueNoise(q*.013+fault*1.9);
    float shade=valueNoise(q*.00141);
    float strata=texture2D(forest,q*.0016).g;
    vec3 weights=normal*normal;
    vec3 foliage=texture2D(forest,q*.0036).rgb*weights.y+
                 texture2D(forest,p.zy*.0036).rgb*weights.x+
                 texture2D(forest,p.xy*.0036).rgb*weights.z;
    float exposure=dot(normal,sunDir);
    float sun=smoothstep(.21,.89,exposure+.56*(folds-.5)+.76*(fault-.53)+(strata-.5)*.6);
    float cloud=smoothstep(.25,.76,shade+.09*folds);
    float creases=.48*strata+.34*fault+.18*folds;
    vec3 shadow=vec3(.025,.155,.244)+foliage*vec3(.15,.32,.39);
    vec3 leaf=vec3(.064,.17,.10)+foliage*vec3(.68,.76,.63);
    vec3 forestTone=mix(shadow,leaf,sun*(.34+.66*cloud));
    forestTone+=vec3(.28,.28,.19)*smoothstep(.51,.94,creases)*sun;
    float cut=smoothstep(.86,1.12,length(normal.xz)+.22*folds+.07*strata);
    forestTone=mix(forestTone,mix(vec3(.25,.34,.43),vec3(.89,.82,.67),sun),cut*.52);
    float mist=(1.-smoothstep(10.,420.,p.y))*(.08+.13*shade);
    #ifdef VALLEY_SKY
      // 迎風坡的薄霧貼著實際山勢，讓前後山脊之間仍保有陰影。
      float valley=1.-smoothstep(45.,360.,p.y+110.*(folds-.5));
      float vapour=valueNoise(q*vec2(.0019,.00082)+vec2(.0032*time,0.));
      float belt=1.-smoothstep(26.,118.,abs(p.y-245.+155.*(vapour-.45)+27.*fault));
      mist+=smoothstep(470.,2000.,distanceToHill)*(.15*valley+.26*belt*cloud*vapour);
      forestTone*=mix(vec3(.77,.81,.91),vec3(1.13,1.09,.98),smoothstep(.18,.74,vapour));
    #endif
    float depth=1.-exp(-distanceToHill*(.000184+.0006*rain));
    vec3 blue=lightAt(mix(vec3(.28,.49,.76),vec3(.55,.70,.83),depth));
    vec3 c=mix(lightAt(forestTone),blue,.18+depth*.64);
    c=mix(c,air,clamp(mist+.28*depth*depth+rain*.36,.0,.88));
    return mix(c,air,veil*smoothstep(12.,290.,distanceToHill));
  }
`;
const ridgeFragment='#define VALLEY_SKY\n'+hillside+`
  void main(){
    gl_FragColor=outputColor(hillColor());
    #include <encodings_fragment>
  }
`;

function build(images,{T,scene,M,tex,inst,ribbon,skyMat,ANISO}){
  function map(image,repeat=false){
    const texture=new T.Texture(image);
    if(repeat)texture.wrapS=texture.wrapT=T.MirroredRepeatWrapping;
    texture.anisotropy=Math.min(ANISO,4);
    texture.needsUpdate=true;
    return texture;
  }
  const weather={
    time:{value:0},sunDir:skyMat.uniforms.sunDir,air:{value:new T.Vector3()},
    night:{value:0},rain:{value:0},sunset:{value:0},veil:{value:0}
  };
  Object.assign(skyMat.uniforms,weather,{panorama:{value:map(images.sky,true)}});
  // Avoid a full-sky mip on the panorama seam in side views.
  Object.assign(skyMat.uniforms.panorama.value,{wrapS:T.RepeatWrapping,
    minFilter:T.LinearFilter,generateMipmaps:false,anisotropy:1});
  // Use a fixed world-space sea bearing along the east coast. Curves, head turns
  // and the exterior camera must not rotate the horizon with the train.
  const chongde=ROUTE.journey?.id==='northChongde';
  const liwu=ROUTE.journey?.id==='northHualien';
  const heping=liwu||chongde||ROUTE.journey?.id==='northHeping';
  let pacific;
  if(heping){
    const {rx,rz}=fr(liwu?0:chongde?10999:16600);
    pacific=new T.Vector3(-rx,-rz,0);
    skyMat.uniforms.pacific={value:pacific};
  }
  const ocean=heping?'#define HEPING_SKY\n':ROUTE.journey?.coast===-1?'#define COASTAL_SKY\n':ROUTE.coast&&ROUTE.journey?'#define SHENAO_SKY\n':'';
  skyMat.fragmentShader=ocean+'#define VALLEY_SKY\n'+skyFragment;
  skyMat.toneMapped=false;
  function forestMaterial(forest){
    return new T.ShaderMaterial({
      side:T.DoubleSide,toneMapped:false,uniforms:{...weather,forest:{value:forest}},
      vertexShader:`varying vec3 p,n;void main(){
        p=position;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
      fragmentShader:ridgeFragment
    });
  }
  if(THSR||AL){
    const nature={lighting,tick(s,t){weather.time.value=t;}};
    for(const key of ['trees','rice','forest']){
      if(!images[key])continue;
      const m=map(images[key],key!=='trees');
      m.encoding=T.sRGBEncoding;
      nature[key]=m;
    }
    if(ROUTE.journey)nature.islandRidge=forestMaterial(nature.forest);
    return nature;
  }
  const forest=map(images.forest,true);
  function mountains(g,cols){
    // 在原本 200 m 方格之間加中點。原始樣本保持不動，山腳不加起伏。
    const grid=g.attributes.position, rows=grid.count/cols;
    const v=new T.Vector3(), p=new T.Vector3();
    const side=cols*2-1,coords=[],index=[];
    // 花蓮站往北只有三格資料，在資料範圍外將山稜收進遠霧。
    const north=24;
    const step=new T.Vector3().fromBufferAttribute(grid,cols).sub(v.fromBufferAttribute(grid,0));
    step.y=0;
    for(let j=-north;j<rows*2-1;j++)for(let i=0;i<side;i++){
      p.set(0,0,0);
      const row=Math.max(0,j);
      const base=(row>>1)*cols+(i>>1),count=(1+(i&1))*(1+(row&1));
      for(let a=0;a<=i%2;a++)for(let b=0;b<=row%2;b++){
        p.add(v.fromBufferAttribute(grid,base+b*cols+a));
      }
      p.multiplyScalar(1/count);
      const k=side*(j+north)+i;
      if(j<0){
        p.addScaledVector(step,j/2);
        p.y=(p.y+80)*smooth(-north,0,j)-80;
      }
      if(count>1||j<0)p.y+=smooth(100,350,p.y)*(rnd(j*side+i+851)-.5)*30;
      coords.push(p.x,p.y,p.z);
      if(i&&j>-north)index.push(k-side-1,k-side,k,k-side-1,k,k-1);
    }
    g.deleteAttribute('color');
    g.setAttribute('position',new T.Float32BufferAttribute(coords,3));g.setIndex(index);g.computeVertexNormals();
    const material=forestMaterial(forest);
    // 共用連續的法線，讓相機只畫看得見的山區，分塊邊界也不會有明暗接縫。
    const hills=new T.Group();
    hills.name='hualien-ridges';
    const cells=40, bottom=rows*2-2+north;
    for(let y=0;y<bottom;y+=cells)for(let x=0;x<side-1;x+=cells){
      const tile=new T.BufferGeometry(),triangles=[],bounds=new T.Box3();
      const right=Math.min(side-1,x+cells);
      for(let j=y;j<=Math.min(bottom,y+cells);j++){
        for(let i=x;i<=right;i++)bounds.expandByPoint(p.fromBufferAttribute(g.attributes.position,j*side+i));
        if(j===y)continue;
        const start=((j-1)*(side-1)+x)*6;
        triangles.push(...index.slice(start,start+(right-x)*6));
      }
      tile.setAttribute('position',g.attributes.position);
      tile.setAttribute('normal',g.attributes.normal);
      tile.setIndex(triangles);
      tile.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
      hills.add(new T.Mesh(tile,material));
    }
    scene.add(hills);
  }

  // 植物按里程成批送到 GPU。立木固定在世界座標；草穗有兩個相交的葉面，
  // 根部不動，靠近頂端才會受風。遠處收掉細葉，避免鐵道旁的碎點閃爍。
  const batches=[],broadleaf=[],verge=[],understory=[],hedges=[],shadows=[];
  function shrub(s,lat,y,r,h,k){
    if(lat>10&&lat<14)lat=Math.max(lat,11.1+r*1.16);
    hedges.push({s,lat,h:(ROUTE.journey?.double?y:Math.min(y,.025))-.14,sy:h*1.19,sx:r*2.37,sz:r*1.85,ry:rnd(k)*3.14,
      c:[0x91b7a4,0xbde9a7,0xf2edab,0x8bb990][Math.floor(rnd(k+2)*4)]});
    if(Math.abs(lat)<50&&!(ROUTE.journey?.double&&y>0))shadows.push({s,lat:lat+.21*r,h:Math.min(y,0)+.083,sx:r*3.1,sz:r*2.8});
  }
  function batch(geometry,material,items,range){
    const tiles=new Map();
    for(const item of items){
      const start=Math.floor(item.s/240)*240;
      if(!tiles.has(start))tiles.set(start,[]);
      tiles.get(start).push(item);
    }
    for(const [s,group] of tiles){
      const mesh=inst(geometry,material,group,{managed:true});
      batches.push({mesh,lo:s-range,hi:s+240+range});
    }
  }
  function tree(s,lat,y,height,k){
    const width=height*(.67+.36*rnd(k+3));
    broadleaf.push({s,lat,h:y-.12,sy:height,sx:width,ry:k%6,
      c:[0xfffac9,0xc0dac3,0xe7efd4,0xccdea9,0xc6efe8,0xede6b6][Math.floor(rnd(k+63)*6)]});
    if(Math.abs(lat)<130)shadows.push({s,lat:lat+width*.24,h:y+(Math.abs(lat)<48 ? .52 : .16),sx:width*1.66,sz:width*1.13});
  }
  const {grass,plants}=tracksidePlants(T,weather,batch);

  // 田區與河道用同一套世界座標。uv.x 是橫向距離，uv.y 是鐵道里程。
  const rice=map(images.rice,true);
  function surface(code,uniforms={}){
    return new T.ShaderMaterial({
      uniforms:{...weather,...uniforms},side:T.DoubleSide,toneMapped:false,
      vertexShader:`varying vec3 p;varying vec2 road;
        void main(){p=position;road=uv;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader:weatherGLSL+`
        varying vec3 p;
        varying vec2 road;
        `+code+`
        void main(){
          float d=length(cameraPosition-p);
          vec3 c=lightAt(surfaceColor(d));
          gl_FragColor=outputColor(mix(c,air,smoothstep(20.,mix(mix(1250.,550.,rain),280.,veil),d)));
          #include <encodings_fragment>
        }`
    });
  }
  // The Hualien approach runs through the city. Rural branch lines leave
  // their station apron sooner, each with its own mix of wet and dry plots.
  const district=ROUTE.journey?.id||'';
  const plotSeed=[...district].reduce((v,c)=>(v*31+c.charCodeAt(0))%4093,0);
  const field=surface(`
    uniform sampler2D rice, panorama;
    vec3 surfaceColor(float d){
      vec2 cell=vec2(road.x/26.,road.y/32.);
      vec2 plot=floor(cell);
      vec2 inPlot=fract(cell);
      float k=hash(plot+vec2(${plotSeed}.0,0.));
      if(road.y>16220.){
        k=hash(floor(cell*vec2(.43,.63)));
        if(abs(road.x-350.)<18.)return vec3(.29,.36,.31)+.08*valueNoise(p.xz*.14);
      }
      vec2 sampleAt=p.xz*.124;
      float wind=sin(p.x*.45+p.z*.2+time*1.7)*.45+sin(p.z*.72+time*2.35);
      vec3 crop=texture2D(rice,sampleAt+vec2(wind*.008,.0)).rgb;
      if(road.y<${district?"78.":"450."})return mix(vec3(.24,.32,.32),vec3(.55,.60,.45),crop.g);
      // 風走過成片稻浪，遠處的稻行淡出去，避免列車行駛時的摩爾紋。
      float light=valueNoise(p.xz*.019+time*.003);
      float ripeness=smoothstep(.05,.84,k+.19*(light-.5));
      vec3 gold=mix(vec3(.62,.70,.21),vec3(1.,.73,.27),ripeness);
      vec3 c=mix(vec3(.21,.50,.25),gold,ripeness);
      float gust=sin(p.x*.27+p.z*.37+light*5.+time*1.46);
      float detail=1.-smoothstep(12.,46.,d);
      float planting=abs(sin((k>.93?road.y:road.x)*6.2+.10*wind));
      c*=.32+.72*crop.g+.11*valueNoise(p.xz*.21)+.27*light;
      c+=vec3(.12,.104,.034)*smoothstep(.3,.99,gust)*(.4+.6*detail);
      c*=.94+.15*(smoothstep(.0,.65,planting)-.6)*detail;
      if(k>.88){
        // 插秧田從觀察方向取天空倒影；水紋只改反射角，不改地形。
        vec3 eye=normalize(p-cameraPosition);
        float u=.49+atan(eye.x,-eye.z)*.63661977+time*.00022;
        vec3 sky=texture2D(panorama,vec2(u,.05+clamp(-eye.y*1.75+.022*wind,.0,.53))).rgb;
        vec3 wet=mix(vec3(.17,.38,.36),sky,.59+.14*light);
        wet+=vec3(.15,.16,.14)*smoothstep(.79,.99,abs(gust))*detail;
        c=mix(wet,vec3(.34,.52,.19),(.12+.45*smoothstep(.36,.81,planting))*detail);
      }
      vec2 border=min(inPlot,1.-inPlot);
      float edge=min(border.x*26.,border.y*32.);
      float bund=smoothstep(.14,.44,edge+detail*.15*(crop.g-.6));
      vec3 bank=mix(vec3(.25,.30,.15),vec3(.70,.66,.31),crop.g);
      c=mix(bank,c,bund)*(.77+.23*smoothstep(.18,.84,edge));
      float sun=smoothstep(.28,.75,valueNoise(p.xz*.006+vec2(.0028*time,.0011*time)));
      return c*mix(vec3(.69,.78,.86),vec3(1.07,1.05,.99),sun);
    }
  `,{rice:{value:rice},panorama:skyMat.uniforms.panorama});
  if(SHENAO)M.bay=surface(shenaoWater);
  M.ground=field;
  const rug=map(images.rice,true);
  rug.encoding=T.sRGBEncoding;
  rug.repeat.set(.48,.48);
  M.grass.map=rug;M.grass.color.setHex(0x8d887b);
  M.steel.color.setHex(0xcbd9ea);
  if(VALLEY||SHENAO)paintBallast(M.ballast.map);
  // 墊高田面，向兩側收成斜坡。田邊的水圳仍在原來的位置。
  function paddy(s,side){
    const x=side>0?11.7:8.2;
    const end=side>0?47:41;
    const y=.28+.22*rnd(s+side);
    ribbon(s+.24,s+31.85,4,[[x*side,.03],[(x+.57)*side,y],[end*side,y],[(end+.62)*side,.03]],field);
    if(rnd(s+932+side)>.51)shrub(s+2,side*(end+1.73),0,3.8,1.8,s);
  }
  const gravel=tex(512,512,(c,w,h)=>{
    c.fillStyle='#89867a';c.fillRect(0,0,w,h);
    const tones=['#777871','#b4ad93','#dbceb0','#797a71','#c2bdb2','#838f96','#b6ada0'];
    for(let i=0;i<6800;i++){
      const x=rnd(i*13)*w,y=rnd(i+28)*h,r=1+6*rnd(i+9)**2;
      c.fillStyle='#474e54';c.beginPath();c.ellipse(x+1,y+1,r,r*.78,0,0,6.29);c.fill();
      c.fillStyle=tones[Math.floor(rnd(i+36)*tones.length)];
      c.beginPath();c.ellipse(x,y,r,r*.78,0,0,6.29);c.fill();
      c.fillStyle='#fff7d776';c.fillRect(x-r*.6,y-r*.64,r*.83,1);
    }
  },true);
  gravel.encoding=T.LinearEncoding;
  const stream=surface(`
    uniform sampler2D gravel;
    uniform vec2 bounds;
    vec3 surfaceColor(float d){
      float t=(road.y-bounds.x)/bounds.y;
      float x=road.x;
      // 三道分汊在礫石洲間時分時合。
      float a=.21+.075*sin(.022*x)+.045*sin(x*.052);
      float b=.55+.13*sin(.014*x+2.)+.033*cos(x*.035);
      float c=.77+.083*sin(.021*x+6.);
      float edge=min(abs(t-a)-.049,min(abs(t-b)-.137,abs(t-c)-.038))*bounds.y;
      float bar=valueNoise(p.xz*.07);
      float ripple=valueNoise(vec2(p.x*.81-time*.88,p.z*2.5));
      float current=valueNoise(vec2(p.x*.28-time*.41,p.z*.63));
      edge+=(bar-.5)*3.8+(current-.5)*.6;
      vec3 shingle=texture2D(gravel,p.xz*.10).rgb;
      vec3 bank=shingle*(.89+.21*bar)+.065*valueNoise(p.xz*.016);
      bank*=.66+.34*smoothstep(.0,4.,edge);
      vec3 pool=mix(vec3(.065,.40,.51),vec3(.42,.77,.73),.33*bar+.2*current+.35*smoothstep(-14.,0.,edge));
      pool=mix(pool,vec3(.55,.79,.91),.5*smoothstep(27.,340.,d));
      float glitter=smoothstep(.66,.91,ripple*.71+.29*current);
      pool+=(.32*glitter+.048*(ripple-.5))*(1.-smoothstep(33.,220.,d));
      pool+=.24*(1.-smoothstep(.0,.66,abs(edge)))*current;
      return mix(pool,bank,smoothstep(-.23,.12,edge));
    }
  `,{gravel:{value:gravel},bounds:{value:new T.Vector2()}});
  const levee=surface(`
    uniform sampler2D gravel;
    uniform sampler2D rice;
    vec3 surfaceColor(float d){
      float y=road.y;
      float scatter=valueNoise(p.xz*.45);
      vec3 stone=texture2D(gravel,p.xz*.09).rgb;
      vec3 cover=texture2D(rice,p.xz*.075).rgb;
      vec3 moss=vec3(.16,.24,.17)+cover*vec3(.32,.4,.27);
      return mix(stone*.91,moss,smoothstep(.0,.6,y+.72*(scatter-.53)));
    }
  `,{gravel:{value:gravel},rice:{value:rice}});
  function riverbed(a,b){
    const bed=new T.ShaderMaterial({
      vertexShader:stream.vertexShader,fragmentShader:stream.fragmentShader,
      side:T.DoubleSide,toneMapped:false,uniforms:{...stream.uniforms,bounds:{value:new T.Vector2(a,b-a)}}
    });
    const profile=[[-1100,-6.76],[-400,-6.76],[0,-6.76],[400,-6.76],[1100,-6.76]];
    ribbon(a,b,6,profile,bed,{receive:false});
    const stones=[];
    for(let i=0;i<(b-a)*3;i++){
      const j=i+Math.floor(a*3),s=a+2+rnd(j)*(b-a-4),x=(rnd(j*3+4)-.5)*330;
      const size=.17+1.47*rnd(j+56)**3;
      stones.push({s,lat:x,h:-6.77,sx:size*1.4,sy:size*.52,sz:size,ry:i,
        c:[0x8c8e8b,0x817b70,0xa3a59d,0x6e797f][Math.floor(rnd(j+91)*4)]});
    }
    batch(new T.IcosahedronGeometry(.75,0),new T.MeshLambertMaterial(),stones,310);
    for(const [edge,sign] of [[a,1],[b,-1]]){
      // 接回堤頂，不讓遠處的樹列懸在河面上。
      const start=sign>0?edge:edge-5;
      const section=Array.from({length:81},(_,i)=>[(i-40)*25,0]);
      const bank=ribbon(start,start+5,5,section,levee);
      const {position,uv}=bank.geometry.attributes;
      for(let i=0;i<position.count;i++){
        const toe=uv.getY(i)!==edge;
        const lat=uv.getX(i)-1000;
        const height=toe?0:1-smooth(350,980,Math.abs(lat));
        const f=fr(toe?edge+sign*(8+4*Math.sin(lat*.05)):edge);
        position.setXYZ(i,f.x+f.rx*lat,f.y-6.79*(1-height),f.z+f.rz*lat);
        uv.setY(i,height);
      }
      for(let i=-200;i<=200;i++){
        if(Math.abs(i)<4||Math.abs(i+40)<4)continue;
        const lat=2*i, j=i+a;
        grass(understory,edge+sign*(9+4*Math.sin(lat*.05)+rnd(j)*2),lat,-6.79,3+rnd(j+6)*4,1+rnd(j+7),j);
        if(i%4===0&&Math.abs(lat)<342){
          shrub(edge-sign*.9,lat,-.33,4.4,2.8+rnd(j)*2,j);
          if(rnd(j+9)>.42)tree(edge-sign*3,lat,.01,5+rnd(j+4)*6,j+29);
        }
      }
    }
  }

  // 縱谷低矮農舍。白天窗框與夜間燈光共用同一組座標。
  function facade(lit){
    return tex(512,256,(c,w,h)=>{
      const fill=(color,x,y,sx,sy)=>{c.fillStyle=color;c.fillRect(x,y,sx,sy);};
      if(lit)fill('#000',0,0,w,h);
      else{
        const wall=c.createLinearGradient(0,0,0,h);
        for(const [t,color] of [[0,'#787f80'],[.15,'#dedad0'],[.18,'#fffdef'],[.61,'#efece0'],[1,'#b0aba1']])
          wall.addColorStop(t,color);
        fill(wall,0,0,w,h);
        fill('#b2b7b5',0,193,w,8);
        fill('#77858a',0,200,w,50);
        fill('#475762',0,243,w,13);
        for(let i=0;i<460;i++)fill('#5c655c12',rnd(i)*w,rnd(i+6)*h,1+rnd(i+4)*4,3+rnd(i+7)*24);
        for(const x of [11,491]){
          fill('#55605e',x,0,10,248);
          fill('#acaea1',x,0,7,243);
          fill('#fcf5dc',x+1,0,2,243);
        }
        fill('#464c49',226,66,71,190);
        fill('#745142',231,75,61,178);
        for(let x=237;x<291;x+=9)fill('#4d3b32',x,79,2,169);
        fill('#ffc678',280,169,6,5);
        fill('#afaf9e',221,249,81,7);
      }
      const glass=c.createLinearGradient(0,85,0,169);
      glass.addColorStop(0,'#243846');glass.addColorStop(.44,'#6998a5');glass.addColorStop(1,'#2c505b');
      for(const x of [47,343]){
        if(!lit){
          fill('#59605f',x,82,123,94);
          fill('#c0cec8',x+2,85,118,88);
          fill('#626e72',x-5,176,133,6);
          fill('#244246',x-8,76,141,12);
          fill('#47757e',x-10,72,145,8);
          fill('#fffaeb',x-4,173,130,4);
        }
        for(let i=0;i<3;i++){
          const pane=x+6+i*38;
          const color=lit?(x>330?'#ffc786':'#715750'):glass;
          fill(color,pane,89,34,16);fill(color,pane,109,34,61);
          if(!lit)fill('#d7f7ff47',pane+3,110,5,55);
        }
      }
    });
  }
  M.wall.map=facade(false);
  M.wall.emissiveMap=facade(true);
  function roof(geometry,material){
    const {position,normal}=geometry.attributes,uv=[];
    for(let i=0;i<position.count;i++){
      const gable=Math.abs(normal.getZ(i))>.9;
      uv.push(.5+(gable?position.getX(i):position.getZ(i)),position.getY(i));
    }
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    material.map=tex(512,256,(c,w,h)=>{
      c.fillStyle='#f2f1ee';c.fillRect(0,0,w,h);
      for(let x=0;x<512;x+=16){
        c.fillStyle='#8d9595';c.fillRect(x,0,2,h);
        c.fillStyle='#fff';c.fillRect(x+2,0,3,h);
        c.fillStyle='#92989930';c.fillRect(x+6,0,4,rnd(x)*h);
      }
      c.fillStyle='#acbac2';c.fillRect(0,0,w,16);c.fillRect(0,h-10,w,10);
      c.fillStyle='#616c76';c.fillRect(0,h-5,w,5);
    });
  }


  // 花蓮站雨棚下的鄰線與月台只做站場布景，不加入行車／號誌邏輯。
  function station(box,lamp){
    const a=-174,b=25,x=4.65;
    ribbon(a,162,3,[[2.58,.08],[3.02,.29],[6.16,.29],[6.76,.08]],M.ballast,{u:.63,v:.58});
    const sleepers=[];
    for(let s=a;s<162;s+=.6)sleepers.push({s,lat:x,h:.34});
    batch(new T.BoxGeometry(2,.13,.24),M.concrete,sleepers,480);
    for(const dx of [-.5,.5]){
      const r=x+dx*ROUTE.gauge;
      ribbon(a,162,3,[[r-.04,.37],[r-.04,RT],[r+.04,RT],[r+.04,.37]],M.rust);
      ribbon(a,162,3,[[r-.037,RT+.008],[r+.037,RT+.008]],M.steel);
    }
    box(161,x,.88,2,.34,.25,0x613e32);
    for(const lat of [x-.58,x+.58])box(161,lat,.67,.19,.86,.52,0x352e28);
    ribbon(a,b,3,[[6.48,0],[6.48,PT],[13,PT],[13,0]],M.concrete,{caps:true,cast:true});
    ribbon(a,b,3,[[6.51,PT+.01],[12.9,PT+.01]],M.tile,{u:.5,v:.5});
    ribbon(a,b,3,[[6.5,PT+.02],[6.66,PT+.02]],M.white);
    ribbon(a,b,3,[[6.91,PT+.02],[7.12,PT+.02]],M.tact,{u:5,v:5});
    for(let s=a;s<b;s+=12){
      for(const side of [-1,1]){
        box(s,side*8,PT+.43,.6,.88,.71,0x68757c);
        box(s,side*8,PT+2.39,.45,1.17,.53,0x1f566f);
        box(s,side*8,PT+2.97,.46,.086,.54,0xefb45a);
        box(s,side*8,7.47,2.45,.22,.56,0x42606a);
        for(const dir of [-1,1])box(s,side*8+dir*.7,6.8,.15,1.95,.3,0x73868b,-dir*.76);
        lamp(s,side*8,7.33,2.23,.069,.17,0xfff3d3);
      }
      if(s+8>b)continue;
      box(s+6,9.7,PT+.48,1.18,.13,3.8,0x2c5165);
      box(s+6,9.7,PT+.76,.16,.64,3.8,0x407880);
      for(const z of [s+4.51,s+7.49])box(z,9.7,PT+.21,.81,.42,.14,0x53636b);
    }
    for(const x of [-8.85,12.91]){
      for(let s=a;s<=b;s+=3)box(s,x,PT+.55,.07,1.12,.07,0x465c65);
      for(const y of [.44,.81,1.11])ribbon(a,b,6,[[x,PT+y],[x,PT+y+.068]],M.post);
    }
    for(const side of [-1,1]){
      for(let s=-169;s<220;s+=10){
        const lat=side*(17+rnd(s)*2.2);
        tree(s,lat,0,6+rnd(s+8)*4,s);
        shrub(s+2,lat-side*1.6,0,4.4,2.8,s+4);
      }
    }
  }

  function viaduct(box,lamp){
    const station=STATIONS[4].pos,a=station-PL+25,b=station+56;
    // 高架站橋面、月台下的橫梁和站外格柵。橋下另留一條聯絡道。
    for(const side of [-1,1]){
      const x=side*8.79;
      ribbon(a,b,5,[[side*2.55,-.09],[side*10,-.09],[side*10,-1.14],[side*2.55,-1.14]],M.concrete,{caps:true});
      if(side===1)ribbon(a,b,5,[[2.8,.01],[9.8,.01]],M.tile,{u:.5,v:.5});
      for(let s=a+4;s<b;s+=12){
        box(s,side*6.1,-1.18,8.6,.93,1.1,0x647680);
        box(s,x,-4,.87,6.3,1.08,0xadb1ac);
        box(s,x,1.02,.39,2.3,12.03,0x627077);
        for(let j=0;j<6;j++)box(s+j*2-5,x,4.9,.32,6.7,.28,0xc5d2ca);
        box(s,x,7.98,.47,.22,12.01,0x586268);
        box(s,x,2.1,.5,.21,12.01,0xc9833f);
        lamp(s,side*7.8,7.85,.1,.09,8.4,0xfff3d6);
      }
      for(let s=16224;s<END+280;s+=10){
        const k=s*17+side;
        const lat=side*(16+rnd(k+4)*6);
        if(rnd(k)>.17)tree(s,lat,-7,7+rnd(k+9)*6,k);
        shrub(s+2,lat-side*4,-7,5.3,3.3,k+3);
        if(rnd(k+1)<.66)tree(s,side*(58+rnd(k+5)*85),-7,6+rnd(k+2)*9,k+93);
      }
    }
    ribbon(16220,END+200,6,[[-13.61,-6.92],[-6.23,-6.92]],M.road,{u:.13,v:.08});
    for(let s=16225;s<END-PL+25;s+=12){
      if(s>=a&&s<b)continue;
      for(const side of [-1,1]){
        box(s,side*2.7,1.21,.32,.11,12.04,0x445967);
        box(s,side*2.58,.8,.07,.15,12.06,0x8a9b9e);
      }
    }
  }

  // 電車線吊弦、支持臂斜撐和磁礙子。近距離才送進 GPU。
  function overhead(masts){
    const parts=[];
    if(VALLEY){
      M.mast.map=tex(32,256,(c,w,h)=>{
        const shade=c.createLinearGradient(0,0,w,0);
        for(const [x,t] of [[0,'#b8bfbc'],[.08,'#fbf8ee'],[.32,'#ebebe7'],[.9,'#d8dad6'],[1,'#a4afae']])shade.addColorStop(x,t);
        c.fillStyle=shade;c.fillRect(0,0,w,h);
        for(let j=0;j<225;j++){
          c.fillStyle=j%2?'#59605a1c':'#fffce939';
          c.fillRect(rnd(j)*w,rnd(j+37)*h,1+rnd(j+1)*3,rnd(j+3)*19);
        }
      });
    }
    for(const {s,lat} of masts){
      if(VALLEY){
        // 接地引線、束環和底座，跟支持臂共用同一批實例。
        parts.push({s:s-.05,lat:lat-.162,h:2.73,sx:.034,sy:4.68,sz:.035,c:0x545955});
        parts.push({s,lat,h:.56,sx:.375,sy:.32,sz:.375,c:0x6b6b61});
        for(const h of [.78,2.69,5.05,RT+6.25]){
          parts.push({s,lat,h,sx:.365,sy:.077,sz:.364,c:0x3c484a});
          parts.push({s:s-.198,lat:lat-.087,h,sx:.055,sy:.056,sz:.043,c:0x9a9484});
        }
      }
      parts.push({s,lat:lat-.47,h:RT+5.81,sx:1.31,sy:.074,sz:.07,az:-Math.PI/4,c:0x415065});
      parts.push({s,lat,h:RT+5.35,sx:.37,sy:.13,sz:.37,c:0x373d43});
      for(let k=0;k<4;k++){
        parts.push({s,lat:lat-.36-k*.108,h:RT+6.25,sx:.058,sy:.19,sz:.19,c:0x9ac3ad});
      }
      for(let i=0;i<5;i++)parts.push({s:s+10*i,lat:0,h:RT+5.875,sx:.027,sy:.85,sz:.031,c:0x363942});
    }
    batch(new T.BoxGeometry(),new T.MeshLambertMaterial(),parts,270);
  }


  // 聚落沿線的水泥地、緣石和排水溝。
  const paved=[],lawns=[];
  const lane=tex(512,256,(c,w,h)=>{
    c.fillStyle='#7b8487';c.fillRect(0,0,w,h);
    for(let i=0;i<5100;i++){
      c.fillStyle=i%2?'#20282a23':'#ffefd528';
      c.fillRect(rnd(i)*w,rnd(i+97)*h,1+rnd(i+9)*4,1.5);
    }
    c.fillStyle='#b3afa1';c.fillRect(0,0,w,7);c.fillRect(0,251,w,5);
    c.fillStyle='#555c62';c.fillRect(0,7,w,2);c.fillRect(0,249,w,2);
    c.fillStyle='#f6f1d8';c.fillRect(0,20,w,2);c.fillRect(0,234,w,2);
    c.fillStyle='#d5bf83';c.fillRect(12,126,200,3);c.fillRect(268,126,200,3);
  },true);
  lane.rotation=Math.PI/2;
  function street(s,side,near,outer,box){
    const far=near+9;
    paved.push({s:s+9,lat:side*(near+5.2),h:.087,sx:7.6,sz:18.05});
    lawns.push({s:s+9,lat:side*(far+outer)*.5,h:.048,sx:outer-far,sz:18.04});
    box(s+9,side*(near+.72),.09,1.44,.17,18.06,0xa7a697);
    box(s+9,side*(near+1.5),.09,.19,.21,18.1,0xced0c7);
    box(s+9,side*(far+.42),.08,.84,.15,18.1,0xc7c5b4);
    if(!CROSSINGS.some(c=>Math.abs(c-s-9)<13)){
      if(rnd(s+1)>.31)tree(s+5,side*(far+2.1),.04,5+rnd(s+52)*4,s+84);
      shrub(s+12,side*(far+2.15),.04,2.86,1.3+rnd(s+33)*.9,s+74);
      if(rnd(s+3)>.52)tree(s+11,side*(outer-6),.04,4+rnd(s+16)*5,s+43);
    }
  }


  // 在路肩上用一小張透明圖集畫黃波斯菊。每株的花頭、莖和葉都
  // 有自己的傾角，根部沿用草叢的定位和風向，不會跟著鏡頭旋轉。
  function wildflowers(){
    const paint=tex(384,192,(ctx,w,h)=>{
      const stroke=(color,weight,x,y,cx,cy,tx,ty)=>{
        ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.beginPath();
        ctx.moveTo(x,y);ctx.quadraticCurveTo(cx,cy,tx,ty);ctx.stroke();
      };
      ctx.lineCap='round';
      for(let i=0;i<92;i++){
        const k=i*11+1201, x=45+rnd(k)*(w-90);
        const tx=clamp(x+64*(rnd(k+1)-.37),11,w-11);
        const y=h*(.1+.54*rnd(k+2)+.15*Math.abs(x/w-.5));
        const green=['#58672d','#758434','#8d9c34','#637f3c'][i%4];
        stroke(green,2.2,x,h,x-12,y+28,tx,y);
        for(let j=0;j<5;j++){
          const t=.17+.145*j,f=1-t;
          const bx=t*t*x+2*t*f*(x-12)+f*f*tx,by=t*t*h+2*f*t*(y+28)+f*f*y;
          const dx=(j%2?-1:1)*(8+14*rnd(k+j));
          stroke(j%2?green:'#a1ac47',2.8,bx,by,bx+dx*.7,by-2,bx+dx,by-11);
        }
        if(rnd(k+3)<.29)continue;
        const r=3.3+5*rnd(k+4);
        ctx.save();ctx.translate(tx,y);ctx.rotate(rnd(k+6)*1.7-.85);ctx.scale(1,.48+.5*rnd(k+7));
        const ink=['#ee7929','#f8992c','#ffd365','#eca733','#ffe693'][i%5];
        for(let petal=0;petal<8;petal++){
          ctx.rotate(Math.PI/4);
          ctx.fillStyle=ink;ctx.beginPath();ctx.ellipse(0,-r*.59,r*.32,r*.54,0,0,Math.PI*2);ctx.fill();
        }
        ctx.fillStyle='#99511e';ctx.beginPath();ctx.arc(0,0,r*.42,0,Math.PI*2);ctx.fill();
        ctx.fillStyle='#ffe57b';ctx.fillRect(-r*.18,-r*.34,r*.36,r*.31);
        ctx.restore();
      }
    });
    // The vegetation shader does its own colour conversion, like the WebP atlas.
    paint.encoding=T.LinearEncoding;
    return paint;
  }
  function finish(classic){
    batch(new T.PlaneGeometry().rotateX(-Math.PI/2),new T.MeshLambertMaterial({map:lane}),paved,620);
    const lawn=new T.PlaneGeometry().rotateX(-Math.PI/2);
    const uv=lawn.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*7,uv.getY(i)*3);
    batch(lawn,new T.MeshLambertMaterial({map:rug,color:0x899390}),lawns,620);
    const blooms=[];
    const clear=s=>!(SHENAO&&(railTunnel(s)||s<900))&&!classic.river(s)&&!CROSSINGS.some(x=>Math.abs(x-s)<10)
      &&!STATIONS.some(st=>s>st.pos-PL-9&&s<st.pos+43);
    for(let i=0;i*1.48<END;i++){
      const s=i*1.48+rnd(370+i)*.72;
      if(!clear(s))continue;
      for(const side of [-1,1]){
        const k=i*43+side;
        if(side>0&&(s<166||inLoop(s,25)))continue;
        const country=classic.cover(s,side)!=='B';
        const clump=.5+.28*Math.sin(s*.072+side)+.21*Math.sin(s*.28);
        if(rnd(k)>.22||country){
          grass(verge,s,side*(3.45+rnd(k+81)*1.38),.016,1.9+rnd(k+37)*1.74,
            (.4+clump*.86)*(.64+rnd(k+55)*.6),k);
        }
        if(country){
          grass(understory,s,side*(5.55+rnd(k+109)*1.95),.01,3.4+rnd(k+120)*2,.52+clump*.7,k+71);
          if(i%5===0&&clump>.59)shrub(s,side*(7+rnd(k)*1.1),.01,2.55,clump*1.18,k);
          if(VALLEY&&s>3600&&s<15600&&Math.sin(s*.063+side*1.41)+.6*Math.sin(s*.21)>.48&&rnd(k+37)>.29){
            grass(blooms,s,side*(3.17+rnd(k+41)*.65),.09,2.05+rnd(k+59)*1.35,1.02+rnd(k+57)*.49,k+151);
          }
        }
      }
    }
    if(blooms.length)plants(blooms,wildflowers(),88);
    grow();
  }
  // 把排好的植物送上 GPU。
  function grow(){
    plants(broadleaf,map(images.trees),890,true);
    plants(hedges,map(images.hedge),500,false,SHENAO||ROUTE.journey?.double);
    const meadow=map(images.verge);
    plants(verge,meadow,105);
    plants(understory,meadow,150);
    const disk=tex(64,64,c=>{
      const g=c.createRadialGradient(32,32,2,32,32,32);
      g.addColorStop(0,'#11273585');g.addColorStop(.5,'#15273951');g.addColorStop(1,'#16232d00');
      c.fillStyle=g;c.fillRect(0,0,64,64);
    });
    batch(new T.PlaneGeometry().rotateX(-Math.PI/2),
      new T.MeshBasicMaterial({map:disk,transparent:true,depthWrite:false,fog:false}),shadows,220);
  }

  function lighting(key,L){
    const sunrise=key==='first'||key==='dawn';
    weather.night.value=key==='night'?1:sunrise?1-dawnK():0;
    weather.sunset.value=key==='dusk' ? 1 : key==='golden' ? .46 : sunrise ? .66 : 0;
    weather.rain.value=key==='showers'?cloudCover(S.t):key==='rain'?1:key==='mist'?.7:0;
    weather.veil.value=key==='mist'?1:0;
    const c=weather.air.value;
    c.set(((L.fog[0]>>16)&255)/255,((L.fog[0]>>8)&255)/255,(L.fog[0]&255)/255);
  }
  let last=-Infinity;
  function tick(s,t){
    weather.time.value=t;
    if(pacific)pacific.z=liwu?1-smooth(560,2420,s):chongde?1:smooth(15000,15400,s);
    if(Math.abs(s-last)<8)return;
    last=s;
    for(const {mesh,lo,hi} of batches)mesh.visible=s>lo&&s<hi;
  }
  return {islandRidge:ROUTE.journey?forestMaterial(forest):null,mountains,tree,shrub,paddy,riverbed,roof,station,viaduct,overhead,street,finish,lighting,tick,
    kit:{weather,weatherGLSL,hillside,forest,gravel,rice,map,images,surface,grass,grow,broadleaf,hedges,verge,understory}};
}
export {skyFragment,weatherGLSL,hillside};


// The atlas stays in sRGB. Colour, weather and wind are evaluated by the same shader on both lines.
export function tracksidePlants(T,weather,batch){
  function grass(list,s,lat,h,width,height,k){
    list.push({s,lat,h:h-.085,sx:width,sz:width*.74,sy:height*1.07,ry:Math.PI*rnd(k+133),
      c:[0x9bbc83,0xfffcd5,0xe6ea99,0xacc77f,0xf9e388][Math.floor(rnd(k+81)*5)]});
  }
  function plants(list,atlas,distance,isTree=false,isBank=false){
    const leaves=new T.ShaderMaterial({
      uniforms:{...weather,atlas:{value:atlas},range:{value:distance}},
      defines:isTree?{IS_TREE:1}:isBank?{BANK:1}:{},toneMapped:false,side:T.DoubleSide,
      vertexShader:`
        uniform float time;
        varying vec2 vUV;
        varying vec3 tint;
        varying float dist;
        void main(){
          vec3 root=instanceMatrix[3].xyz;
          float width=length(instanceMatrix[0].xyz);
          float height=length(instanceMatrix[1].xyz);
          float id=fract(root.x*.86+root.z*.29);
          vec3 world=root;
          vUV=uv;
          bool flipped=fract(17.*id)>.5;
          if(flipped)vUV.x=1.-uv.x;
          #ifdef IS_TREE
            vec2 right=normalize(vec2(cameraPosition.z-root.z,root.x-cameraPosition.x));
            bool fork=id>.47;
            // 樹幹錨點各自對齊根部，不以傾斜的樹冠作中心。
            world.xz+=right*width*(position.x+(flipped?-1.:1.)*(fork ? .035 : .21));
            world.y+=uv.y*height;
            vUV.x=fork?vUV.x*.525:.526+.473*vUV.x;
          #elif defined(BANK)
            // Face the elevated camera while keeping the roots on the slope.
            vec3 eye=normalize(cameraPosition-root);
            vec3 right=normalize(vec3(eye.z,0.,-eye.x)+vec3(.0001,0.,.0001));
            vec3 up=normalize(mix(vec3(0.,1.,0.),cross(eye,right),.74));
            world+=right*width*position.x+up*height*uv.y;
          #else
            vec3 stem=mat3(instanceMatrix)*vec3(position.x,uv.y,position.z);
            stem.x+=uv.y*uv.y*height*(.075*sin(root.z*.53+time*2.2)+.04*sin(root.x+time*3.1));
            world+=stem;
          #endif
          tint=instanceColor;
          dist=length(root-cameraPosition);
          gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        }
      `,
      fragmentShader:weatherGLSL+`
        uniform sampler2D atlas;
        uniform float range;
        varying vec2 vUV;
        varying vec3 tint;
        varying float dist;
        void main(){
          vec4 leaf=texture2D(atlas,vUV);
          if(leaf.a<.38+.63*smoothstep(range*.76,range,dist))discard;
          vec3 c=leaf.rgb*(.65+.35*tint);
          #ifndef IS_TREE
            c*=.49+.54*smoothstep(.0,.50,vUV.y);
          #endif
          float haze=smoothstep(0.,mix(mix(1100.,500.,rain),280.,veil),dist);
          #ifdef IS_TREE
            // A distant tree should retain its silhouette against a darker ridge.
            haze*=mix(.66,1.,max(veil,rain));
          #endif
          gl_FragColor=outputColor(mix(lightAt(c),air,haze));
          #include <encodings_fragment>
        }
      `
    });
    const plane=new T.PlaneGeometry(1,1);
    if(!isTree&&!isBank){
      const pos=[],uv=[];
      for(const angle of [0,Math.PI/2]){
        for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
          pos.push((u-.5)*Math.cos(angle),0,(u-.5)*Math.sin(angle));
          uv.push(angle?1-u:u,v);
        }
      }
      plane.setIndex(null);
      plane.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      plane.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      plane.deleteAttribute('normal');
    }
    batch(plane,leaves,list,distance);
  }
  return {grass,plants};
}

export function paintBallast(bed){
  // 把道碴的陰影、鐵鏽和邊坡的雜草烘進原有貼圖。里程方向每格
  // 包含 12 根枕木，使用原來的 mipmap，不用額外的覆蓋層或反光點。
  const c=bed.image.getContext('2d');
  const w=bed.image.width,h=bed.image.height,span=3.8+2*Math.hypot(.9,.3);
  bed.repeat.set(1/(span*.6),1/(12*.6*.6));
  const tracks=c.createLinearGradient(0,0,w,0);
  for(const side of [-1,1]){
    for(const [x,color] of [[0,'#18232844'],[.24,'#301e1738'],[ROUTE.gauge/2,'#74361972'],
        [.85,'#43373544'],[1.05,'#3227216b'],[1.32,'#c3beb257'],[1.76,'#989daa47'],
        [1.92,'#50535e40'],[2.55,'#393d3b5c'],[span/2,'#333922a8']]){
      tracks.addColorStop(.5+side*x/span,color);
    }
  }
  c.fillStyle=tracks;c.fillRect(0,0,w,h);
  for(let i=0;i<1150;i++){
    const x=rnd(i+471)*w,y=rnd(i+833)*h,r=2+rnd(i+283)*7;
    const outside=Math.abs(x/w-.5)>.393;
    c.fillStyle=outside?['#645b362b','#243f2266','#9d932a6a'][i%3]:['#2031482c','#e1ddcc22','#54484736'][i%3];
    c.fillRect(x,y,r,r*.65);
  }
  for(let i=0;i<=12;i++){
    const y=i*h/12;
    c.fillStyle='#29232269';c.fillRect(w*.312,y-13,w*.388,24);
    c.fillStyle='#38271b47';c.fillRect(w*.314,y-15,w*.384,4);
  }
}
