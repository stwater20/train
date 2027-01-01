/* Tokyo, Kanagawa approach and Haneda. Scenery is anchored to the driving
   spline, so the cab and the side windows see the same objects in perspective. */
export async function prepare({skyURL}={}){
  const images={};
  const tasks=['skyline','homes','offices','trees'].map(async name=>{
    const image=new Image();
    image.src=name==='skyline'&&skyURL?skyURL:new URL('../art/tokyo/'+name+'.webp',import.meta.url);
    await image.decode();
    images[name]=image;
  });
  if(JR_CITY||BULLET||HANEDA)tasks.push(import('./tokyo-traffic.js?v=2026122923').then(m=>images.motorPool=m.motorPool));
  if(JR_CITY||KY)tasks.push(import('./east-tokyo.js?v=2026122922').then(m=>images.east=m.eastTokyo));
  if(JR_CITY)tasks.push(import('./tokyo-centre.js?v=2026122923').then(m=>images.centre=m));
  if(HANEDA||BULLET)tasks.push(import('./south-tokyo.js?v=2026122922').then(m=>images.south=m));
  await Promise.all(tasks);
  return options=>build(images,options);
}

const palette=`
  uniform vec3 air;
  uniform float evening, dark, clouds, clockSec;
  float hash(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
    q+=dot(q,q.yzx+19.19);
    return fract((q.x+q.y)*q.z);
  }
  vec3 lightFor(vec3 c) {
    c=mix(c,c*vec3(1.06,.75,.68)+vec3(.13,.025,.03),evening);
    c=mix(c,vec3(dot(c,vec3(.22,.62,.16)))*vec3(.70,.79,.89)+.055,clouds*.76);
    return mix(c,c*vec3(.16,.22,.34)+vec3(.014,.027,.062),dark);
  }
  vec3 haze(vec3 c,float z){
    float k=smoothstep(5.,mix(1280.,470.,clouds),z);
    return mix(c,air,min(1.,sqrt(k)*1.2));
  }
  vec4 paint(vec3 c){return vec4(pow(max(c,vec3(0.)),vec3(2.2)),1.);}
`;

// Each plot samples just one quadrant. Choose a whole number of floors and
// window bays, leaving a small gutter so the neighbouring facade never bleeds.
const cityVertex=`
  varying vec2 tile, st, corner, metres;
  varying vec3 tint, n, view;
  varying float depth, seed;
  uniform float office;
  void main(){
    vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);
    vec4 v=viewMatrix*w;
    st=uv;
    n=normalize(mat3(modelMatrix*instanceMatrix)*normal);
    view=cameraPosition-w.xyz;
    tint=instanceColor;
    depth=-v.z;
    seed=fract(dot((modelMatrix*instanceMatrix[3]).xz,vec2(.08371,.07389))+abs(normal.x)*.36);
    float variant=floor(seed*4.);
    corner=vec2(mod(variant,2.),floor(variant*.5));
    float width=abs(normal.x)>.5 ? length(instanceMatrix[2].xyz):length(instanceMatrix[0].xyz);
    float height=length(instanceMatrix[1].xyz);
    metres=uv*vec2(width,height);
    vec2 repeatCount=max(vec2(1.),floor(vec2(width/mix(13.,17.,office),height/mix(12.,19.,office))+.5));
    tile=uv*repeatCount;
    gl_Position=projectionMatrix*v;
  }
`;
const cityFragment=palette+`
  varying vec2 tile, st, corner, metres;
  varying vec3 tint, n, view;
  varying float depth, seed;
  uniform sampler2D walls;
  uniform vec3 sunDir;
  uniform float office;
  void main(){
    vec2 uv=(corner+.01+.98*fract(tile))*.5;
    // Keep the mip level continuous across the repeated floors.
    #if __VERSION__ >= 300
      vec3 albedo=textureGrad(walls,uv,dFdx(tile)*.49,dFdy(tile)*.49).rgb;
    #else
      vec3 albedo=texture2D(walls,uv).rgb;
    #endif
    float glass=smoothstep(.05,.27,albedo.b-albedo.r);
    vec3 eye=normalize(view);
    float facing=max(0.,dot(eye,n));
    float edge=1.-smoothstep(.008,.027,min(st.x,1.-st.x));
    // The reflected sky slides across the glass as the train passes a tower.
    // Warm concrete, green-grey curtain walls and darker steel share the atlas.
    float material=fract(seed*19.);
    vec3 tintGlass=mix(vec3(.52,.72,.83),vec3(.67,.68,.61),material);
    float glint=pow(max(0.,dot(reflect(-eye,n),sunDir)),37.);
    float reflection=glass*(.14+.25*office+.3*(1.-facing));
    vec3 col=mix(albedo,vec3(dot(albedo,vec3(.24,.63,.13))),material*.38);
    col=mix(col,tintGlass*(.26+.74*smoothstep(-.24,.4,-eye.y)),reflection);
    float sideLight=dot(n,sunDir);
    col*=mix(vec3(1.),tint,.32);
    col*=mix(vec3(.65,.76,.87),vec3(1.1,1.04,.98),smoothstep(-.32,.48,sideLight));
    col*=.5+.5*smoothstep(.0,.72,st.y);
    col*=.89+.19*fract(seed*21.)-.13*edge;
    col+=glass*vec3(.66,.53,.31)*glint*(1.-clouds);
    col=mix(col,vec3(.46,.51,.54),abs(n.y));
    // At dusk keep the shaded side of a building cool. At night a little sky
    // reflected in the upper windows preserves the silhouette of each floor.
    vec3 shade=col*vec3(.58,.64,.84)+vec3(.043,.04,.072);
    col=mix(lightFor(col),shade,evening*(1.-dark)*.86*(1.-smoothstep(-.55,.6,sideLight)));
    col+=glass*dark*vec3(.028,.069,.096)*(.3+.7*st.y);

    // Match each quadrant of the atlas. Glass towers have six bays per
    // floor while masonry offices have four. Occupancy is fixed in building
    // space, with groups of colleagues on a floor and individual homes.
    vec2 bays=mix(vec2(4.),vec2(6.-2.*corner.x,5.+.5*max(1.-corner.x,corner.y)),office);
    vec2 grid=fract(tile)*bays+office*vec2(0.,.05);
    vec2 cell=fract(grid);
    vec2 room=floor(grid)+floor(tile)*8.+floor(seed*173.);
    float lit=hash(room);
    float floorOn=hash(vec2(seed*31.,room.y));
    float occupied=smoothstep(.38,.65,mix(lit,.71*floorOn+.29*lit,office));
    float cool=smoothstep(.52,.91,fract(floorOn*.34+lit*.22+material*.34+.22*office));
    // Soften the frames as they approach pixel size and blend to a dim
    // average across the block. This avoids glitter on long sightlines.
    vec2 footprint=vec2(.0019*max(depth,0.));
    #if defined(GL_OES_standard_derivatives) || __VERSION__ >= 300
      footprint=fwidth(tile)*bays;
    #endif
    float resolve=1.-smoothstep(.16,.68,max(footprint.x,footprint.y));
    vec2 frame=abs(cell-.5);
    vec2 aa=clamp(footprint*.62,.013,.17);
    vec2 mask=1.-smoothstep(.433-aa,.433+aa,frame);
    // Daytime clouds in the office atlas also reflect white. Keep those
    // areas illuminated along with the blue glass, preserving the mullions.
    float glazing=smoothstep(.035,.184,albedo.b-albedo.r);
    float pane=mask.x*mask.y*mix(glazing,.89,office*(.91-.43*corner.x));
    float curtain=.76+.24*smoothstep(.16,.79,cell.y)+.11*(albedo.g-.45);
    float rail=1.-smoothstep(.018,.044+aa.x,frame.x);
    curtain*=1.-.42*rail*resolve;
    float lamp=max(dark,.69*evening)*(1.-abs(n.y));
    vec3 bulb=mix(vec3(1.,.72,.39),vec3(.66,.86,.99),cool);
    float windowLight=pane*curtain*(.12+.68*occupied)*(.75+.25*lit);
    col=mix(col,bulb,lamp*mix(glass*.125,windowLight,resolve));
    // Warm bounce below the windows, down to the awnings at street level.
    float floorWash=(1.-smoothstep(.1,.52,frame.y))*(.33+.67*pane);
    float spill=(1.-smoothstep(2.,12.,metres.y))*(.38+.62*abs(sin(metres.x*.41+seed*4.)));
    col+=lamp*(.12*bulb*floorWash*occupied*resolve+vec3(.19,.087,.029)*spill);
    gl_FragColor=paint(haze(col,depth));
    #include <encodings_fragment>
  }
`;
const skyFragment=palette+`
  uniform sampler2D horizon;
  uniform vec3 sunDir, sunK, top, mid, hor;
  varying vec3 vW;
  void main(){
    vec3 d=normalize(vW);
    float h=max(d.y,0.);
    // Keep the skyline fixed. Dissolve the panorama seam over an overlap
    // instead of mirroring distinctive cloud formations on the same horizon.
    float drift=.026*sin(.006*clockSec)*smoothstep(.045,.21,h);
    float u=.41+atan(d.x,-d.z)*.572957795+drift;
    vec2 uv=vec2(mod(u,.9),clamp(.068+d.y*1.68,.005,.999));
    vec3 cloudsAndCity=texture2D(horizon,uv).rgb;
    if(uv.x<.1)cloudsAndCity=mix(texture2D(horizon,uv+vec2(.9,0.)).rgb,cloudsAndCity,smoothstep(0.,.1,uv.x));
    vec3 base=mix(hor,mid,smoothstep(0.,.26,h));
    base=mix(base,top,smoothstep(.2,.69,h));
    vec3 sunlit=lightFor(cloudsAndCity);
    float strength=(1.-smoothstep(.36,.57,h))*smoothstep(-.04,.012,d.y);
    vec3 c=mix(base,sunlit,strength*(.97-.39*clouds-.49*dark));
    c+=evening*vec3(.26,.097,.032)*(1.-smoothstep(0.,.24,h));
    c+=dark*vec3(.115,.085,.081)*(1.-smoothstep(0.,.22,h));
    float s=max(dot(d,sunDir),0.);
    c+=sunK*(pow(s,860.)*1.18+pow(s,18.)*.22);
    gl_FragColor=paint(c);
    #include <encodings_fragment>
  }
`;
const riverFragment=palette+`
  varying vec2 st;
  varying float depth;
  float wavelets(vec2 p,float t){
    // Narrow ripples across the view. Distort their crests along the
    // bank, and fade the short wavelengths in the distance.
    float phase=1.7*sin(p.y*3.1-t*.6)+sin(5.4*p.y+.3*p.x+t);
    float fine=sin(17.*p.x+phase+t*1.7)*sin(9.3*p.x+3.7*p.y-t);
    return .32*sin(5.3*p.x+phase+t)+.41*sin(2.1*p.x+1.1*p.y-t*.85)
      +.4*fine*(1.-smoothstep(30.,102.,depth));
  }
  // The Nihonbashi River crosses the line beneath the expressway. Small
  // ripples break up reflections of the deck, sky and footbridge lights.
  vec3 canalColour(vec2 p,float t){
    float ripple=wavelets(p,t);
    float bank=abs(p.y+ripple);
    float shade=1.-smoothstep(8.,14.,bank);
    float foot=abs(p.x+28.+ripple);
    float piers=smoothstep(.37,.58,cos((abs(p.x)-44.+ripple)*.146));
    vec3 water=mix(vec3(.13,.32,.33),vec3(.38,.58,.63),.5+ripple*.45);
    water=mix(water,vec3(.25,.39,.34),smoothstep(16.,26.,bank));
    water*=.94-.44*shade-.16*piers-.17*(1.-smoothstep(3.,5.,foot));
    // Soft edge under the railway arch and a narrow line of scattered
    // light in the current along the lip of the stonework.
    float span=abs(p.x-2.4+ripple*.67);
    water*=.42+.58*smoothstep(5.,9.,span);
    water+=vec3(.08,.062,.033)*(1.-smoothstep(0.,.9,abs(span-7.)))*(.6+.4*ripple);
    water*=1.-.57*smoothstep(75.,116.,abs(p.x));
    float handrail=1.-smoothstep(.04,.57,abs(foot-3.75));
    float promenade=(1.-smoothstep(0.,3.,abs(bank-24.)))*smoothstep(.05,.67,sin(p.x*1.1+ripple*2.));
    float railGlow=(1.-smoothstep(.0,6.,abs(span-11.)))*(.55+.45*sin(bank*2.5+ripple*4.));
    return mix(lightFor(water),water*vec3(.81,.74,.8),evening*.57)+vec3(.93,.64,.33)*max(dark,.6*evening)*
      (.33*handrail+.27*promenade+.16*railGlow+.043*ripple)*(1.+ripple);
  }
  void main(){
    float t=clockSec;
    if(st.y<0.){
      gl_FragColor=paint(haze(canalColour(st+vec2(0.,27.),t),depth));
      #include <encodings_fragment>
      return;
    }
    vec2 p=vec2(st.x*(st.y>4300.?63.:37.),st.y*.64);
    float waves=wavelets(p,t);
    float run=p.y+waves*.33;
    float edge=st.x+.019*waves;
    float farBank=smoothstep(.55+.034*sin(run),1.,edge);
    float ripple=hash(floor(p*vec2(7.5,5.)))*.035;
    vec3 water=mix(vec3(.11,.27,.26),vec3(.54,.69,.74),.37+waves*.19);
    vec3 reflected=mix(vec3(.13,.36,.32),vec3(.81,.57,.6),
      step(4300.,st.y)*smoothstep(-.48,.48,sin(run*.47)+.47*sin(run*1.63)));
    water=mix(water,reflected,farBank);
    water+=ripple+.21*smoothstep(.84,1.12,waves);
    // Shade below the fishing platforms with a soft penumbra. This is
    // anchored to the spacing of the jetties rather than the camera.
    if(st.y>5474.&&st.y<5550.){
      float jetty=abs(mod(st.y-5479.+6.6+waves*.38,13.2)-6.6);
      water*=1.-.4*(1.-smoothstep(.7,2.6,jetty))*smoothstep(9.,13.,p.x)*(1.-smoothstep(54.,58.,p.x));
    }
    water*=.7+.3*smoothstep(.0,.23,edge)-.35*smoothstep(.86,.99,edge);
    // Short broken reflections below the promenade lamps. Anchor their
    // spacing to the bank rather than letting highlights move with the cab.
    float dist=abs(mod(st.y+15.+waves*.64,30.)-15.);
    float reflection=(1.-smoothstep(.28,2.7,dist))*smoothstep(.36,.93,edge);
    vec3 colour=lightFor(water);
    colour+=max(dark,evening*.62)*vec3(.83,.49,.24)*reflection*(.41+.15*waves);
    // In river coordinates the arch follows a diagonal. The lower subway
    // deck, east of Hijiribashi, sits directly over the water. Keep shadows
    // stable across the chunks of the river mesh and vary only the glints.
    float arch=st.y-2144.-(st.x*37.-30.)*1.235;
    float lower=st.y-2262.;
    float shade=max(1.-smoothstep(3.,10.,abs(arch)),1.-smoothstep(4.,6.,abs(lower)));
    shade=max(shade,1.-smoothstep(4.,11.,abs(st.y-2350.)));
    colour*=1.-shade*(.39-.15*clouds);
    float streak=1.-smoothstep(0.,4.6,abs(abs(arch+waves*1.16)-6.));
    colour+=max(dark,evening*.65)*vec3(.095,.42,.33)*streak*(.48+.17*waves);
    gl_FragColor=paint(haze(colour,depth));
    #include <encodings_fragment>
  }
`;

function build(images,{T,scene,M,tex,ribbon,skyMat,ANISO}){
  const loop=ROUTE.key==='yamanote',chuo=ROUTE.key==='chuo';
  const color=hex=>new T.MeshLambertMaterial({color:hex});
  const texture=(name,srgb=false)=>{
    const t=new T.Texture(images[name]);
    t.anisotropy=Math.min(ANISO,4);
    if(srgb)t.encoding=T.sRGBEncoding;
    t.needsUpdate=true;
    return t;
  };
  const uniforms={air:{value:new T.Vector3()},clouds:{value:0},evening:{value:0},
    dark:{value:0},clockSec:{value:0},sunDir:skyMat.uniforms.sunDir};
  const sky=texture('skyline');
  sky.wrapS=T.ClampToEdgeWrapping;
  // The panorama wraps in the shader. A mip level inferred across that seam
  // would sample the whole skyline in a thin dotted line.
  sky.generateMipmaps=false; sky.minFilter=T.LinearFilter; sky.anisotropy=1;
  Object.assign(skyMat.uniforms,uniforms,{horizon:{value:sky}});
  skyMat.fragmentShader=skyFragment;
  const facades=['homes','offices'].map((name,index)=>new T.ShaderMaterial({
    uniforms:{...uniforms,office:{value:index},walls:{value:texture(name)}},
    extensions:{derivatives:true},
    vertexShader:cityVertex,fragmentShader:cityFragment
  }));
  const water=new T.ShaderMaterial({uniforms,fragmentShader:riverFragment,
    vertexShader:`varying vec2 st; varying float depth;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        st=uv; depth=-v.z; gl_Position=projectionMatrix*v;
      }`});
  const treeMat=new T.MeshBasicMaterial({map:texture('trees',true),alphaTest:.48,
    toneMapped:false,side:T.DoubleSide});
  const flowers=chuo?treeMat.clone():null;
  const lights=[];
  function lightAtNight(mat,hex){
    mat.emissive.setHex(hex);mat.emissiveIntensity=0;
    lights.push(mat);
    return mat;
  }
  const groves=[[],[]];
  // Reserve the swept width of the *whole crown*, including the length
  // projecting along the spline on either side of a turnout. There is no
  // room for street trees between an elevated line and its passing tracks.
  function crownRoom(s,x,r){
    const d=Math.abs(x);
    let room=Infinity;
    for(const p of [s-r,s,s+r]){
      const branch=R3x.extraWidth?.(p)||0;
      const outer=(x>0?loopLat(p):0)+branch;
      room=Math.min(room,d-outer-3.55);
      if(loop&&branch>0)room=Math.min(room,d-(x>0?18.4:14.2));
    }
    // Keep the independent local/JR viaduct clear too. A tree on the
    // inside can have a narrower crown than one on the far side.
    if((x>0&&(loop||chuo&&s-r<1530))||(x<0&&chuo&&s+r>2180))
      room=Math.min(room,Math.max(18.3-d,d-29.7));
    if(BULLET&&x>0)room=Math.min(room,Math.max(16.85-d,d-37.1));
    return room;
  }
  function tree(s,x,y,h,k,pink=false){
    let w=h*(.77+.21*rnd(k-2));
    if(!JP&&Math.abs(x)<52&&y+h>-2){
      const room=crownRoom(s,x,w*.5);
      if(room<1.1||room<w*.31)return;
      w=Math.min(w,room*2);
    }
    // Three intersecting crowns keep their volume in the side view.
    const tones=pink?[0xffd9e9,0xfff1eb,0xf3e6ff,0xfff8f5]:
      chuo||BULLET||HANEDA||loop?[0x71b4be,0x9ad2c8,0xc3d3a6,0xeae1ae]:[0xfff6e4,0xdce8fb,0xf3e3d8,0xffffff];
    for(let i=0;i<3;i++)groves[pink?0:1].push({
      s,lat:x,h:y+h*.48,sx:w,sy:h,ry:rnd(k)*3+i*Math.PI/3,
      c:tones[Math.floor(rnd(k+54)*4)]
    });
  }
  const panels=[],bankLights=[];
  let east;
  function finish(batch,blocked){
    backstreets(batch,blocked);
    if(images.east)east=images.east({T,anchored,tex,uniforms});
    if(HANEDA)kamata(batch);
    groundShade(batch);
    if(shopWindows.length)shopLighting(batch);
    if(details.length)batch(new T.BoxGeometry(1,1,1),color(0xffffff),details,325);
    traffic(batch);
    if(bankLights.length)batch(new T.BoxGeometry(1,1,1),lightAtNight(color(0xd8dacf),0xffdda2),bankLights,550);
    groves.forEach((list,n)=>{
      const g=new T.PlaneGeometry(1,1),uv=g.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setX(i,n*.5+.002+uv.getX(i)*.496);
      batch(g,n===0&&flowers?flowers:treeMat,list,660);
    });
    batch(new T.BoxGeometry(1,1,1),new T.MeshPhongMaterial({color:0x9dc7d1,
      transparent:true,opacity:.26,depthWrite:false,shininess:55}),panels,420);
  }
  let airliner,passing,south;
  const fixed=[];
  const anchored=(group,s,x,h,range)=>{
    place(group,s,x,h);
    scene.add(group);
    fixed.push({group,s,range});
  };
  function member(group,geo,mat,x,y,z,rz=0){
    const mesh=new T.Mesh(geo,mat);
    mesh.position.set(x,y,z);
    mesh.rotation.z=rz;
    group.add(mesh);
    return mesh;
  }

  // Trusses are assembled in the landmark's frame. This keeps all braces on
  // one physical structure even where the underlying railway is curved.
  function framework(group){
    const parts=[],unit=new T.Vector3(0,1,0);
    function beam(a,b,width,c,depth=width){
      const u=new T.Vector3(...a),v=new T.Vector3(...b),dir=v.clone().sub(u);
      const q=new T.Quaternion().setFromUnitVectors(unit,dir.clone().normalize());
      const m=new T.Matrix4().compose(u.lerp(v,.5),q,new T.Vector3(width,dir.length(),depth));
      parts.push({m,c});
    }
    function finish(){
      const mesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),color(0xffffff),parts.length);
      parts.forEach(({m,c},i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c));});
      group.add(mesh);
      return mesh.material;
    }
    return {beam,finish};
  }

  function tower(red){
    const g=new T.Group(),frame=framework(g);
    const paint=red?0xd23f1d:0xa3b8ca,ivory=0xfff4db;
    const rings=red?[[0,28],[14,22],[29,16],[43,12],[55,9],[75,6],[90,5],[110,3.3],[123,2.5]]:
      [[0,13],[24,11],[51,9],[78,7],[105,6],[134,6],[159,5],[178,5]];
    const n=red?4:8;
    const pt=(i,j)=>{
      const [y,r]=rings[i],a=(j+.5)*Math.PI*2/n;
      return [Math.sin(a)*r,y,Math.cos(a)*r];
    };
    for(let i=1;i<rings.length;i++)for(let j=0;j<n;j++){
      const c=red&&[6,8].includes(i)?0xe3cfc0:paint;
      frame.beam(pt(i-1,j),pt(i,j),red?1.85:1.08,c);
      frame.beam(pt(i,j),pt(i,j+1),.8,c);
      frame.beam(pt(i-1,j),pt(i,j+1),.79,c);
      frame.beam(pt(i-1,j+1),pt(i,j),.57,c);
    }
    lightAtNight(frame.finish(),red?0xe66b24:0x4885b6);
    const disc=(y,r,r2,h,c)=>{
      const glow=c===0x344f65?0xffe6ae:c===ivory?0x948d80:red?0x9e3718:0x234764;
      member(g,new T.CylinderGeometry(r,r2,h,red?8:16),lightAtNight(color(c),glow),0,y,0);
    };
    if(!red)disc(92,3.8,6.3,188,0xbacee2);
    else disc(59,1.85,3.1,118,0x9c3826);
    for(const [y,r] of red?[[72,13],[118,6.1]]:[[130,13],[168,8.9]]){
      disc(y-3,r,r*.69,4,ivory);
      disc(y,r,r,3,0x344f65);
      disc(y+2,r*.98,r+.7,1.6,ivory);
      disc(y+3,r*.77,r*.82,.8,paint);
    }
    const top=red?123:178;
    for(let i=0;i<6;i++)disc(top+3.5+i*7,1.7-i*.24,2-i*.24,7,i%2?paint:ivory);
    member(g,new T.SphereGeometry(.72,6,4),new T.MeshBasicMaterial({color:0xff4825}),0,top+42,0);
    anchored(g,red?3780:2820,red?254:392,-9,2080);
  }

  function aircraft(){
    const g=new T.Group(),pearl=color(0xfffdf3),tail=color(0x1f537e),navy=color(0x1c3048);
    const body=(x,y,z,w,h,d,mat)=>{
      const m=member(g,new T.SphereGeometry(1,16,9),mat,x,y,z);
      m.scale.set(w,h,d);
      return m;
    };
    body(0,0,0,21,2.48,2.56,pearl);
    body(18.05,.6,0,1.54,.55,1.36,navy);
    const fin=new T.Shape();
    fin.moveTo(-20,0);fin.lineTo(-22,7.7);fin.lineTo(-19.3,7.7);fin.lineTo(-12,0);
    member(g,new T.ExtrudeGeometry(fin,{depth:.3,bevelEnabled:false}),tail,0,0,-.15);
    for(const side of [-1,1]){
      const wing=member(g,new T.BoxGeometry(5.1,.37,21),pearl,-2,.18,side*10);
      wing.rotation.y=-side*.39;wing.rotation.x=-side*.09;
      member(g,new T.BoxGeometry(3,.27,8),pearl,-17,1,side*4).rotation.y=-side*.52;
      body(2,-1.6,side*6.9,2.7,1.29,1.29,tail);
      body(4.05,-1.6,side*6.9,.43,1.06,1.06,navy);
      body(0,.29,side*2.5,14,.22,.14,tail);
      member(g,new T.BoxGeometry(.4,.4,.4),new T.MeshBasicMaterial({color:side<0?0xf54c44:0x7effcb}),-6,1.23,side*19.5);
    }
    scene.add(g);
    return g;
  }

  // Background local service, independent of the player's timetable. A single
  // texture atlas covers the flanks, cab ends and roof of all ten cars.
  function localService(){
    const stripe=loop||BULLET?'#2295d1':'#edbe26';
    const windows=[];
    const map=tex(1024,256,(ctx,w,h)=>{
      function panel(x,y,width,height,fill){
        ctx.fillStyle=fill;ctx.fillRect(x,y,width,height);
      }
      panel(0,0,w,h,'#727e85');
      const steel=ctx.createLinearGradient(0,92,0,h);
      ['#a7b3ba','#f0f3ee','#a1acb4','#dae0df','#6d777d']
        .forEach((t,i)=>steel.addColorStop(i/4,t));
      panel(0,92,w,164,steel);
      panel(0,111,w,7,stripe);panel(0,198,w,20,stripe);
      function window(x,y,width,height){
        if(y>92)windows.push([x,y,width,height]);
        panel(x,y,width,height,'#162935');
        panel(x+3,y+3,width-6,height*.43,'#3f6072');
        panel(x+3,y+height*.55,width-6,2,'#6c818b');
      }
      for(let i=0;i<4;i++){
        const x=94+256*i;
        panel(x,123,68,123,'#48535b');
        for(const shift of [2,35]){
          panel(x+shift,125,31,119,steel);window(x+shift+3,133,25,57);
        }
        if(i<3){
          window(x+186,126,67,66);window(x+103,126,67,66);
        }
      }
      window(21,126,59,66);window(944,126,59,66);
      panel(0,0,92,92,'#e2e2d7');window(3,4,86,60);
      panel(4,64,84,12,stripe);panel(42,7,3,55,'#243640');
      panel(26,7,40,9,'#293139');panel(30,9,27,4,'#eeab58');
      for(const x of [5,73])panel(x,loop||BULLET?10:56,14,5,'#fffede');
    });
    const body=new T.BoxGeometry(2.93,2.92,19.56,1,6,1);
    const {position,uv,normal}=body.attributes;
    for(let i=0;i<position.count;i++){
      const u=uv.getX(i),v=uv.getY(i);
      if(Math.abs(position.getY(i))>1.42)position.setX(i,position.getX(i)*.89);
      if(Math.abs(normal.getX(i))>.9)uv.setXY(i,u*.996+.002,v*.634);
      else if(Math.abs(normal.getZ(i))>.9)uv.setXY(i,.003+u*.084,.647+v*.35);
      else uv.setXY(i,.62,.86);
    }
    body.computeVertexNormals();
    const emissiveMap=tex(512,128,ctx=>{
      ctx.scale(.5,.5);
      // A cool, faint bounce on the steel keeps the livery readable even
      // outside the player's headlight cone.
      ctx.drawImage(map.image,0,0);
      ctx.fillStyle='#030a14bd';ctx.fillRect(0,0,1024,256);
      const cabin=ctx.createLinearGradient(0,128,0,192);
      cabin.addColorStop(0,'#ffe6bc');cabin.addColorStop(.46,'#bfc7bf');cabin.addColorStop(1,'#63778c');
      for(const [x,y,w,h] of windows){
        ctx.fillStyle=cabin;ctx.fillRect(x+4,y+3,w-8,h-7);
        ctx.fillStyle='#485767';ctx.fillRect(x+3,y+h*.55,w-6,3);
        if(w>40)ctx.fillRect(x+w*.52,y+4,3,h-8);
      }
      ctx.fillStyle='#fff6db';
      for(const x of [5,73])ctx.fillRect(x,loop||BULLET?10:56,14,5);
    });
    const cars=new T.InstancedMesh(body,lightAtNight(new T.MeshLambertMaterial({map,emissiveMap}),0xd5e7f0),10);
    const equipment=new T.InstancedMesh(new T.BoxGeometry(1,1,1),color(0xffffff),40);
    for(let i=0;i<40;i++)equipment.setColorAt(i,new T.Color(i%4===3?0x9aa2a3:0x2d3843));
    cars.frustumCulled=equipment.frustumCulled=false;
    scene.add(cars,equipment);
    const pose=new T.Object3D(),lat=BULLET?34.6:loop?26.3:-22,start=loop||BULLET?0:2180;
    // The outer pair of local tracks beside Takanawa runs a level lower.
    const bedOffset=BULLET?-1.18:0;
    const front=new T.Vector3(),rear=new T.Vector3(),mid=new T.Vector3(),axis=new T.Vector3();
    function railPoint(point,p){
      const f=fr(p);
      return point.set(f.x+lat*f.rx,f.y,f.z+lat*f.rz);
    }
    const fittings=[[0,0,-.52,2.53,.56,18.6],[1,-6.9,-.65,2.77,.7,2.6],
      [2,6.9,-.65,2.77,.7,2.6],[3,0,2.86,1.89,.4,6.18]];
    return (s,t)=>{
      // Wrap only beyond the visible range. Each car follows the curve at
      // its own chainage and is culled beyond the neighbouring viaduct.
      const interval=2650;
      const center=830-17*t+interval*Math.round((s-830+17*t)/interval);
      cars.visible=equipment.visible=Math.abs(center-s)<790&&center>start-95&&center<END+95;
      if(!cars.visible)return;
      let n=0;
      for(let i=0;i<10;i++){
        const p=center+(i-4.5)*20;
        if(p<start+10||p>END-10)continue;
        // The outside rail is longer on bends. Align both couplers to the
        // offset spline instead of leaving metre-wide gaps between cars.
        railPoint(front,p-10);railPoint(rear,p+10);
        mid.lerpVectors(front,rear,.5);
        axis.subVectors(front,rear);
        const length=(axis.length()-.38)/19.56;
        pose.rotation.set(-Math.atan2(axis.y,Math.hypot(axis.x,axis.z)),Math.atan2(axis.x,axis.z),0,'YXZ');
        pose.position.copy(mid);pose.position.y+=1.23+bedOffset;
        pose.scale.set(1,1,length);pose.updateMatrix();cars.setMatrixAt(n,pose.matrix);
        for(const [j,z,y,w,h,l] of fittings){
          pose.position.copy(mid);pose.position.y+=y+bedOffset;pose.translateZ(z*length);
          pose.scale.set(w,h,l*length);pose.updateMatrix();equipment.setMatrixAt(n*4+j,pose.matrix);
        }
        n++;
      }
      cars.count=n;equipment.count=n*4;
      cars.instanceMatrix.needsUpdate=equipment.instanceMatrix.needsUpdate=true;
    };
  }

  function bridge(s){
    const g=new T.Group(),{beam,finish}=framework(g);
    for(const z of [-5.9,5.9]){
      const arch=u=>[11+41*u,8.66-10.2*(u*2-1)**2,z];
      for(let i=0;i<24;i++){
        beam(arch(i/24),arch((i+1)/24),1.28,0xb8b19f,1.14);
        if(i%2===0)beam(arch(i/24),[11+41*i/24,9.5,z],.64,0x938e81);
      }
      for(const x of [-13,11,52]){
        beam([x,-6.7,z],[x,10.1,z],2.5,0xb6b1a4,2.6);
        beam([x,10.1,z],[x,12.8,z],.36,0x4a5353);
      }
    }
    finish();
    anchored(g,s,0,0,830);
  }

  // Japanese shop signs are drawn once, with actual type instead of painted glyphs.
  const signs=new Map();
  const signWash=[],shopWindows=[];
  let wash;
  function shopLighting(batch){
    // Decals sit against the actual walls behind the projecting signs, so a
    // passing pole or window frame naturally occludes their spill.
    const falloff=tex(128,128,(ctx,w,h)=>{
      const light=ctx.createRadialGradient(64,64,0,64,64,64);
      light.addColorStop(0,'#fff3d8');light.addColorStop(.37,'#ffd09a77');light.addColorStop(1,'#efc37500');
      ctx.fillStyle=light;ctx.fillRect(0,0,w,h);
    });
    wash=new T.MeshBasicMaterial({map:falloff,blending:T.AdditiveBlending,depthWrite:false,
      transparent:true,opacity:0,toneMapped:false});
    batch(new T.PlaneGeometry(1,1),wash,signWash,290);

    // One display-window strip per storefront, with recessed shelves and
    // individual fluorescent tubes rather than uniformly bright rectangles.
    const display=tex(1024,256,(ctx,w,h)=>{
      const light=ctx.createLinearGradient(0,0,0,h);
      light.addColorStop(0,'#fff6de');light.addColorStop(.3,'#d9bb8d');light.addColorStop(1,'#594c46');
      ctx.fillStyle=light;ctx.fillRect(0,0,w,h);
      for(let i=0;i<5;i++){
        const x=i*w/5;
        ctx.fillStyle='#28343c';ctx.fillRect(x,0,8,h);
        ctx.fillStyle='#fffaed';ctx.fillRect(x+24,17,168,11);
        ctx.fillStyle='#443831';ctx.fillRect(x,87,202,6);
        for(let j=0;j<8;j++){
          const u=x+15+j*22;
          const size=18+rnd(i*8+j)*26;
          ctx.fillStyle=['#826551','#ac7260','#5a6a6b','#98754d'][(i+j)%4];
          ctx.fillRect(u,83-size,20,size);ctx.fillRect(u,192-size,20,size);
        }
        ctx.fillStyle='#313c48';ctx.fillRect(x,193,202,12);
        ctx.fillStyle='#565b5e';ctx.fillRect(x+98,0,5,h);
        ctx.fillStyle='#4a515b63';ctx.fillRect(x+8,0,90,h);
      }
    });
    const glazing=lightAtNight(new T.MeshLambertMaterial({map:display,emissiveMap:display}),0xfbeed9);
    batch(new T.PlaneGeometry(1,1),glazing,shopWindows,385);
  }
  function sign(s,x,y,width,height,words,bg,ry){
    const square=words==='P',vertical=height>width,key=words+bg;
    if(!signs.has(key)){
      const map=tex(square?128:vertical?128:768,square?128:vertical?640:156,(ctx,w,h)=>{
        ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
        ctx.fillStyle='#fff7e1';ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.font='900 92px "Noto Sans JP","Noto Sans TC",sans-serif';
        if(vertical)[...words].forEach((char,j)=>ctx.fillText(char,w/2,35+(j+.5)*(h-70)/words.length));
        else ctx.fillText(words,w/2,h/2+2,w-44);
        ctx.strokeStyle='#fff9eaa6';ctx.lineWidth=4;ctx.strokeRect(6,6,w-12,h-12);
      });
      signs.set(key,new T.MeshBasicMaterial({map,toneMapped:false}));
    }
    const face=new T.Mesh(new T.PlaneGeometry(width,height),signs.get(key));
    anchored(face,s,x,y,300);
    face.rotation.y+=ry;
  }
  function shop(j,s,x,h,box,lamp){
    const words=['電気街','カメラ','音響機器','レコード','ラジオ','ゲーム','模型店'];
    const bg=['#c93935','#2361a5','#186557','#cf5321'][j%4];
    const top=h-6;
    signWash.push({s,lat:x+4.07,h:(top-4)/2,sx:11.7,sy:top+4,ry:Math.PI/2,c:0xffb87a});
    signWash.push({s:s-6.07,lat:x+1.25,h:2.3,sx:5.47,sy:10.8,c:0xffbc94});
    box(s,x+4.48,5,.9,11,2.26,0x354152);
    sign(s,x+4.96,5,2.13,10.92,words[j%words.length],bg,Math.PI/2);
    sign(s-1.15,x+4.48,5,.87,10.87,words[j%words.length],bg,0);
    box(s,x,top+1.36,9.6,2.55,.45,0x374651);
    sign(s-.24,x,top+1.36,9.53,2.45,['秋葉原','電気商会','ホビー館','秋葉電器'][j%4],bg,0);
    lamp(s,x+4.13,.85,.27,.2,11.7,0xffdfa3);
    box(s,x+4.44,.62,1.14,.23,11.95,j%2?0xa73730:0x245989);
    for(const dz of [-4.95,4.95])box(s+dz,x+4.54,-3.59,.13,8,.13,0x344653);
  }

  // In the gaps between tall signboards, lower shopfronts give Electric Town
  // a continuous street edge. Keep a cross street under the Sobu Line.
  function arcades(box,lamp,batch){
    const stores=[];
    for(let j=0;j<14;j++){
      const s=1589+j*38;
      if(Math.abs(s-1930)<22)continue;
      const x=-22.35-rnd(s)*2,h=11+rnd(s+2)*8;
      const paint=[0xba3c36,0x2d547d,0xe29d32,0x437778][j%4];
      stores.push({s,lat:x,h:h/2-7.85,sx:13,sy:h,sz:18,c:0xffecd1});
      const top=h-7.85;
      box(s,x,top,13.5,.4,18.23,0x595e66);
      box(s,x+6.6,-3,.19,5.5,18,0x364856);
      box(s,x+7,-.46,1.8,.44,18.2,paint);
      lamp(s,x+7.83,-.67,.12,.1,17.8,0xffebaa);
      for(const u of [-7,-3.5,0,3.5,7])box(s+u,x+7.6,-4,.18,7.58,.2,0x4e5961);
      shopWindows.push({s,lat:x+6.74,h:-2.75,sx:17.5,sy:3.43,ry:Math.PI/2});
      signWash.push({s,lat:x+6.55,h:2.75,sx:17.71,sy:Math.min(7,2*(top-2.75)),ry:Math.PI/2,
        c:j%2?0xbedafd:0xffbd77});
      box(s,x+6.62,1,.33,2.16,17,paint);
      sign(s,x+6.82,1,16.97,2.13,['音楽と映像','電子部品','レトロゲーム','ホビーショップ'][j%4],
        ['#973a32','#184a73','#bf7123','#285354'][j%4],Math.PI/2);
      if(j%3===0&&top>5.3){
        box(s-6,x+6.83,top*.5+2,.6,top-1,2.45,0x3b4148);
        sign(s-6,x+7.17,top*.5+2,2.37,top-1,['模型','無線','電器'][j/3%3],'#be3026',Math.PI/2);
      }
    }
    batch(new T.BoxGeometry(1,1,1),facades[0],stores,580);
  }

  // Keep the view from the elevated lines open toward Shiba and Sumida.
  function heightAt(s,x,h){
    // A closer wall through Kanda should read as narrow low and mid-rise
    // buildings. Keep the large skyline one or two blocks further away.
    if((loop||chuo)&&s>920&&s<1560&&Math.abs(x)<70)
      return Math.min(h,11+Math.floor(6*rnd(s+x))*3.55);
    if(x>0&&(BULLET&&s>2490&&s<3990||loop&&s>1390&&s<3010)){
      const terrace=8+x*.082+3.5*rnd(s+x);
      return Math.min(h,terrace);
    }
    if(chuo&&x>0&&s>1990&&s<6280)return Math.min(h,11+.105*x+rnd(s)*11);
    return h;
  }

  function bank(start,end,w,box){
    const stones=tex(256,512,(ctx,u,v)=>{
      ctx.fillStyle='#38464a';ctx.fillRect(0,0,u,v);
      for(let i=0;i<12;i++)for(let j=-1;j<12;j++){
        const r=rnd(i*123+j+44),x=i*u/12,y=(j+.5*(i%2))*v/12;
        ctx.fillStyle=['#817c67','#737768','#66695c','#76735e'][Math.floor(r*4)];
        ctx.fillRect(x+1,y+1,u/12-1.4,v/12-2);
        ctx.fillStyle='#e7dbb956';ctx.fillRect(x+1,y+1,2,v/12-2);
      }
      for(let i=0;i<3700;i++){
        ctx.fillStyle=i%2?'#29363145':'#b0b68a66';
        ctx.fillRect(rnd(i)*u,rnd(i+25)*v,2,3);
      }
    },true);
    const wall=new T.MeshLambertMaterial({map:stones});
    ribbon(start,end,5,[[8.8,-.32],[10,-7],[w,-7],[w+1.5,-2.55]],wall,{u:.18,v:.09});
    ribbon(start,end,5,[[w+1.5,-2.55],[w+4,-.93],[w+20,-.93],[w+21,-7.4]],color(0x667c41));
    for(let s=start;s<end;s+=5){
      box(s,w+1.55,-2.4,.45,.21,5.16,0xaea691);
      box(s,w+2.74,-1.22,.11,1.22,.1,0x2b4545);
      box(s,w+2.74,-.62,.1,.12,5.1,0x405955);
      tree(s,w+2.4,-3,2.65+2.13*rnd(s),s-11,s>4300&&rnd(s+2)>.62);
      if(s>4300&&rnd(s+17)>.34)tree(s+2,w+11,-1,9+rnd(s+37)*8,s-31,true);
    }
    for(let s=Math.ceil(start/30)*30;s<end;s+=30){
      box(s,w+2.15,-.08,.14,4.2,.14,0x314552);
      box(s,w+2.15,2.35,.92,.16,.92,0x394456);
      bankLights.push({s,lat:w+2.15,h:2.01,sx:.66,sy:.58,sz:.66});
    }
  }

  // Carry the neighbouring pairs of running rails on a continuous deck.
  // Width, ballast height and gantry positions follow rail-art's track groups.
  let localSleepers,localWire;
  function viaduct(a,b,side,box){
    const near=BULLET?17:18.45,far=BULLET?36.95:29.58,y=BULLET?-1.4:-1.12;
    const y2=BULLET?-2.3:y;
    const step=BULLET?28.72:26.85;
    const profile=[[near+.85,y-1.68],[near,y-1.23],[near,y+.49],
      [near+.29,y+.49],[near+.29,y-.06],[step,y-.06],[step+.25,y2-.06],
      [far-.3,y2-.06],[far-.3,y2+.42],[far,y2+.42],[far,y2-1.45]];
    ribbon(a,b,5,profile.map(([x,h])=>[side*x,h]),color(0x848988));
    if(JR_CITY||BULLET){
      // Use a repeating deck strip for the distant local lines. The ballast
      // remains visible through the spaces between the concrete sleepers.
      if(!localSleepers){
        const map=tex(256,64,(c,w,h)=>{
          c.fillStyle='#51433b';c.fillRect(0,h*.31,w,h*.43);
          c.fillStyle='#ada494';c.fillRect(1,h*.32,w-2,h*.33);
          c.fillStyle='#c8bfaf';c.fillRect(1,h*.32,w-2,h*.05);
          for(const d of [-1,1]){
            c.fillStyle='#534b44';c.fillRect(w*(.5+d*.55/2.25)-15,h*.29,30,h*.41);
          }
        },true);
        localSleepers=new T.MeshLambertMaterial({map,alphaTest:.42});
        localWire=color(0x39434c);
      }
      for(const x of BULLET?[22.9,26.8,30.7,34.6]:[side*22,side*26.3]){
        const base=BULLET&&x>step?y2:y;
        ribbon(a,b,4,[[x-1.125,base+.056],[x+1.125,base+.056]],localSleepers,{u:1/2.25,v:1/.625});
        for(const h of [base+4.81,base+5.93]){
          ribbon(a,b,4,[[x-.034,h-.015],[x+.034,h+.018]],localWire);
        }
      }
    }
    for(let s=a+5;s<b;s+=10){
      box(s,side*near,y-.77,.21,.44,10.2,0x465362);
      box(s,side*near,y+.98,.065,.074,10.22,0x495657);
      for(const offset of [-3.33,0,3.33])box(s+offset,side*near,y+.72,.1,.59,.12,0x56606b);
    }
    for(let s=a+8;s<b;s+=22){
      if(images.centre&&Math.abs(s-images.centre.canal)<28)continue;
      const mid=side*(near+far)/2;
      box(s,mid,y2-1.7,far-near-.8,1.3,2.75,0x6e7777);
      for(const d of [-1,1])box(s,mid+d*(far-near)*.31,y2-4.64,1.66,6.14,2.4,0x706f66);
    }
    if(BULLET){
      // Existing outside cantilevers leave the middle two tracks uncovered.
      for(let s=a;s<b;s+=32){
        box(s,28.75,5.11,15.85,.25,.16,0x465363);
        for(const x of [26.8,30.7])box(s,x,4.19,.07,1.72,.08,0x536072);
      }
    }
  }

  // Draw actual streets in track coordinates. The old checkerboard continued
  // under apartment footprints and across the river, irrespective of the bends.
  const avenues=[],yards=[],roads=[],parked=[];
  const details=[],blocks=[],shadePlots=[];
  // Rooftops matter in the aerial camera, especially over the low houses
  // around Kamata. Vary the access core and keep the condenser on the slab.
  function roof(s,x,top,w,d,seed){
    if(Math.abs(x)>108||top>24)return false;
    const unit=(ds,dx,y,sx,sy,sz,c)=>details.push({s:s+ds,lat:x+dx,h:top+y,sx,sy,sz,c});
    const gravel=[0x858783,0x9c9e9c,0x807d73,0x77828a][Math.floor(rnd(seed+93)*4)];
    unit(0,0,.105,w+.36,.23,d+.36,gravel);
    const side=rnd(seed+18)>.5?-1:1,core=side*w*.25;
    unit(d*.21,core,1.33,w*.31,2.32,d*.27,0x818787);
    unit(d*.21,core,2.54,w*.32,.13,d*.29,0xb3b3a8);
    for(const dir of [-1,1]){
      unit(0,dir*w*.5,.32,.15,.33,d+.1,0xa39f97);
      unit(dir*d*.5,0,.32,w,.33,.14,0xa39f97);
    }
    if(rnd(seed+42)>.19){
      unit(-1,-core,.47,1.25,.52,2.33,0xd2d1c6);
      for(const z of [-1.52,-.47])unit(z,-core,.74,.77,.036,.72,0x465159);
      unit(-2.36,0,.28,w*.51,.096,.17,0xd2d3c6);
    }
    return true;
  }
  function groundShade(batch){
    if(!shadePlots.length)return;
    const shade=tex(128,128,(c,w,h)=>{
      // A series of nested penumbras with longer falloff on the dark side.
      for(let i=0;i<30;i++){
        c.fillStyle='#0a18270a';c.fillRect(i*.94,i*.8,w-i*1.56,h-i*1.64);
      }
    });
    const m=new T.MeshBasicMaterial({map:shade,depthWrite:false,transparent:true,opacity:.85});
    batch(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),m,shadePlots,310);
  }
  // Small lots fill the spaces between the larger residential blocks. Reject
  // plots touching an existing foundation, a service street or a parking bay.
  function kamata(batch){
    const homes=[],roofs=[];
    for(const x of [-151,-134,-104,-87,-70,-38,-25,29,44,73,90,107]){
      for(let s=17;s<955;s+=17){
        const k=s*11+x;
        if(rnd(k)<.21)continue;
        const lat=x+rnd(k+1)*2-1,d=9+rnd(k+3)*4,w=8+rnd(k-20)*3;
        if(reserved(s,lat,w,d)||blocks.some(o=>Math.abs(o.s-s)<(d+o.depth)*.5+2&&Math.abs(o.x-lat)<(w+o.width)*.5+2))continue;
        const height=5.4+Math.floor(3*rnd(k+8))*2.8;
        homes.push({s,lat,h:-12+height/2,sx:w,sy:height,sz:d,c:rnd(k+91)<.5?0xf2e3cb:0xd9dfde});
        if(height<=10||!roof(s,lat,height-12,w,d,k)){
          roofs.push({s,lat,h:height-12,sx:w+.83,sy:1.66,sz:d+.82,
            c:[0x324459,0x7d473e,0x394b52,0x4b5351][Math.floor(rnd(k-4)*4)]});
        }
      }
    }
    const pitched=new T.ConeGeometry(.7071,1,4).rotateY(Math.PI/4).translate(0,.5,0);
    batch(pitched,color(0xffffff),roofs,630);
    batch(new T.BoxGeometry(1,1,1),facades[0],homes,630);
  }
  function parcel(s,x,y,width,depth,k){
    const side=Math.sign(x),near=x-side*width*.5;
    if(Math.abs(near)>170)return;
    if(Math.abs(x)<91)shadePlots.push({s,lat:x,h:y+.064,sx:width+7,sz:depth+7});
    if(HANEDA&&s<978)blocks.push({s,x,width,depth});
    // Keep planting beds on the shoulder of the individual parcel.
    if(rnd(k+17)>.19){
      const q=s+depth*.31,lat=near-side*.72;
      tree(q,lat,y+.2,(HANEDA?4.8:6)+5.1*rnd(k+12),k+91);
      if(Math.abs(x)<80)details.push({s:q,lat,h:y+.34,sx:1.24,sy:.55,sz:3.03,c:0x48623c});
    }
    if(Math.abs(x)<57&&rnd(k+37)>.18){
      const z=s-depth*.18,size=Math.min(9.1,depth*.55);
      shopWindows.push({s:z,lat:near-side*.056,h:y+1.61,sx:size,sy:2.8,ry:-side*Math.PI/2});
      details.push({s:z,lat:near-side*.61,h:y+3.17,sx:1.39,sy:.44,sz:size+.13,
        c:[0x2f5753,0x954937,0xe3d39b,0x374854][Math.floor(rnd(k+29)*4)]});
      for(const sign of [-1,1]){
        details.push({s:z+sign*size*.49,lat:near-side*.89,h:y+1.54,sx:.095,sy:3.02,sz:.103,c:0x41464a});
      }
    }
  }

  // Corner parking lots next to the wider service roads. The space between
  // the last two bays forms a driveway to the adjacent traffic lane.
  function parking(s,x,y){
    yards.push({s,x});
    const detail=(ds,dx,h,sx,sy,sz,c)=>details.push({s:s+ds,lat:x+dx,h:y+h,sx,sy,sz,c});
    detail(0,0,.063,8,.15,15.2,0x515658);
    for(let i=0;i<6;i++){
      const z=i*2.81-6.96;
      detail(z,-.65,.15,5.8,.035,.087,0xdedaca);
      if(i===5||rnd(s+i)<.36)continue;
      parked.push({s:s+z+1.4,x:x-.8,y:y+.15,seed:Math.floor(s*19)+i});
    }
    detail(0,-3.9,.43,.21,.74,15.1,0x928d81);
    detail(3.25,3.23,1.75,.14,3.44,.14,0x555c62);
    detail(3.25,3.23,3.53,.15,1.5,1.45,0x195073);
    sign(s+3.25,x+3.328,y+3.53,1.44,1.49,'P','#195073',Math.PI/2);
  }

  // Fill only the gaps behind the surveyed frontage. Dense commuter
  // suburbs stay low, and the named landmarks keep an open sightline.
  // Neighbourhood massing, not surveyed buildings.
  function backstreets(batch,blocked){
    const lots=[[],[]],occupied=new Map(),skyline=[],vents=[];
    const reserve=(s,x,w,d)=>{
      for(let j=Math.floor((s-d/2-2)/24);j<=Math.floor((s+d/2+2)/24);j++){
        if(!occupied.has(j))occupied.set(j,[]);
        occupied.get(j).push({s,x,w,d});
      }
    };
    for(const [s,x,,w] of corridor.lots)reserve(s,x,Math.min(45,w*1.32),Math.min(30,w+3));
    const compact=matchMedia('(pointer:coarse), (max-width:760px)').matches;
    const coast=KY||JP||ROUTE.key==='keikyu';
    const edge=JP?2:compact?4:5;
    for(let side of [-1,1])for(let row=0;row<edge;row++){
      if(side<0&&JP||KY&&side>0&&row>1)continue;
      const interval=JP?19:[24,31,42,47,52][row];
      for(let s=7+row*11;s<END-11;s+=interval){
        const seed=31*s+side*74+row;
        if(rnd(seed)<(JP?.33:.18))continue;
        const x=side*((JP?[46,71]:[52,84,126,186,258])[row]+9*rnd(seed+1));
        if(Math.abs(kAt(s)*x)>.38||
           HANEDA&&(s<955||s>2612||airportTunnel(s))||
           chuo&&x>0&&s>1800&&s<6500||
           loop&&x>0&&s>2700&&s<5070||
           loop&&x<0&&s>3350&&s<4840||
           BULLET&&x>0&&s>2100&&s<4380||
           KY&&(s>669&&s<1260||s>2220&&s<2630||x>0&&s>1180&&s<3300)||
           JP&&s>2870&&s<3550||blocked?.(s,x))continue;
        const w=JP?8+rnd(seed+2)*4:Math.min(31,12+row*2.8+rnd(seed+2)*5);
        const d=interval*(.45+.23*rnd(seed+5));
        if(!coast&&reserved(s,x,w,d))continue;
        let hit=false;
        for(let j=Math.floor((s-d/2)/24);j<=Math.floor((s+d/2)/24);j++){
          if(occupied.get(j)?.some(b=>Math.abs(x-b.x)<(b.w+w)*.5+3&&Math.abs(s-b.s)<(b.d+d)*.5+3))hit=true;
        }
        if(hit)continue;
        const y=HANEDA?-12-elevAt(s):JP?0:KY?-12:coast?-8-elevAt(s):-8;
        const low=JP||HANEDA||row===0&&!(loop||chuo);
        const office=!low&&row>0&&rnd(seed+7)>.48;
        const h=low?5.63+3.1*Math.floor(3*rnd(seed+13)):office?
          21+Math.floor(rnd(seed+13)*(5+row*2))*3.5:9+Math.floor(rnd(seed+3)*6)*3.32;
        const body={s,lat:x,h:y+h*.5-.41,sx:w,sy:h+.82,sz:d,
          c:office?0xdde7eb:[0xc8beb1,0xebeadb,0xc2cfd2,0xd6b29a][Math.floor(4*rnd(seed+6))]};
        if(row>2)skyline.push(body);else lots[Number(office)].push(body);
        if(row>1)continue;
        const color=low?[0x50575c,0x665343,0x384656][Math.floor(3*rnd(seed+1))]:0x99948b;
        vents.push({s,lat:x,h:y+h+.15,sx:w+.64,sy:.39,sz:d+.57,c:color});
        vents.push({s:s+d*.21,lat:x+w*.13,h:y+h+.74,sx:w*.31,sy:1.48,sz:d*.26,c:0xa1a297});
        if(row===0&&rnd(seed+8)>.37)tree(s+d*.44,x-side*(w*.5+1.85),y,5+4*rnd(seed+21),seed);
      }
    }
    const cube=new T.BoxGeometry();
    for(const [i,items] of lots.entries())batch(cube,facades[i],items,740);
    batch(cube,facades[1],skyline,990);
    batch(cube,color(0xffffff),vents,520);
  }

  function paving(){
    return tex(512,512,(ctx,w,h)=>{
      const fill=(c,x,y,u,v)=>{ctx.fillStyle=c;ctx.fillRect(x,y,u,v);};
      fill('#555b60',0,0,w,h);
      for(let i=0;i<4;i++)for(let j=0;j<4;j++){
        const x=i*128,y=j*128,k=i*81+j;
        fill('#a4a29b',x+10,y+10,118,118);
        fill(['#7d7b73','#8a8983','#777f7a','#888780'][Math.floor(rnd(k)*4)],x+14,y+15,109,108);
        fill('#e0d9c2',x+5,y+19,1,101);
        fill('#d9d8cf',x+20,y+5,95,1);
        for(let q=0;q<6;q++)fill('#d9d8cf',x+q*1.5,y+12,1,4);
        if(rnd(k+3)<.26){
          fill('#66765a',x+17,y+16,102,104);
          fill('#858778',x+17,y+44,102,7);
        }else{
          fill('#555956',x+17,y+18,34,98);
          for(let q=0;q<11;q++)fill('#d2cbba',x+19,y+21+9*q,17,.82);
          fill('#69745c',x+53,y+17,4,102);
          fill('#515452',x+57,y+70,62,3);
        }
      }
      for(let i=0;i<11500;i++){
        ctx.fillStyle=i%2?'#5955532f':'#cfc9c541';
        ctx.fillRect(rnd(i)*w,rnd(i-371)*h,1,1);
      }
    },true);
  }
  const cross=loop?[1930,3920,4920]:chuo?[2350,2810,4360,5570,7020,9820]:[];
  function reserved(s,x,width,depth){
    if(images.centre&&s<938&&(Math.abs(x)<133||Math.abs(s-images.centre.canal)<40))return true;
    if(chuo&&x>0&&s>9030&&s<9699&&x<130)return true;
    if(loop&&Math.abs(s-1930)<19&&Math.abs(x)<58)return true;
    const near=Math.abs(x)-width*.5-1.3;
    if((BULLET||HANEDA)&&images.south.reserved(s,x,near,depth))return true;
    if(near<55&&cross.some(c=>Math.abs(s-c)<depth*.5+8))return true;
    // Separate JR track pairs and the raised walkways on their outer edge.
    if(chuo&&x>0&&s<1540&&near<30||BULLET&&x>0&&near<38)return true;
    if(loop&&x<0&&s>2830&&s<3500&&near<(s>3070&&s<3360?31:19))return true;
    if(yards.some(p=>Math.abs(s-p.s)<depth*.5+9&&Math.abs(x-p.x)<width*.5+5.3))return true;
    return avenues.some(lane=>s+depth*.5>lane.a&&s-depth*.5<lane.b&&
      Math.abs(x-lane.x)<(width+lane.width)*.5+2.1);
  }
  let asphalt;
  function roadPaint(){
    if(asphalt)return asphalt;
    const map=tex(256,1024,(ctx,w,h)=>{
      const fill=(c,x,y,a,b)=>{ctx.fillStyle=c;ctx.fillRect(x,y,a,b);};
      fill('#484e55',0,0,w,h);
      for(let i=0;i<19000;i++)fill(i%2?'#92969924':'#141e2920',rnd(i)*w,rnd(i+259)*h,2,2);
      for(const x of [42,91,163,212])fill('#19252a22',x-7,0,14,h);
      for(let i=0;i<13;i++){
        const x=i%2?0:w-10,y=i*81;
        fill('#1c262d',x,y,10,14);
        for(let j=1;j<13;j+=3)fill('#667173',x,y+j,10,1);
      }
      const gutter=ctx.createLinearGradient(0,0,w,0);
      for(const [at,c] of [[0,'#111e2a9c'],[.16,'#11243818'],[.46,'#15223400'],[.82,'#1c304212'],[1,'#111e2aa3']])gutter.addColorStop(at,c);
      fill(gutter,0,0,w,h);
      for(const x of [5,248])fill('#ebeee3',x,0,3,h);
      for(let y=28;y<h;y+=128)fill('#e0ddd1',126,y,4,59);
      for(let i=0;i<6;i++){
        const x=i%2?19:237,y=rnd(i+31)*h;
        ctx.beginPath();ctx.arc(x,y,6,0,Math.PI*2);ctx.fillStyle='#393c42';ctx.fill();
      }
      // Left-hand traffic. Opposing forward arrows, inset from each kerb.
      for(let i=0;i<2;i++){
        ctx.save();ctx.translate(65+i*126,i?300:744);ctx.rotate(i*Math.PI);
        fill('#e3dfd5',-2,-16,4,34);
        ctx.beginPath();ctx.moveTo(0,-25);ctx.lineTo(9,-6);ctx.lineTo(0,-13);
        ctx.lineTo(-9,-6);ctx.closePath();ctx.fill();ctx.restore();
      }
    },true);
    return asphalt=new T.MeshLambertMaterial({map});
  }
  const pavement=new T.MeshLambertMaterial({map:tex(64,256,(c,w,h)=>{
    c.fillStyle='#696d6d';c.fillRect(0,0,w,h);
    for(let i=0;i<4;i++)for(let j=0;j<16;j++){
      c.fillStyle=['#aaa9a0','#a6a59b','#9da29f','#a8aaa3'][Math.floor(4*rnd(i+j*4))];
      c.fillRect(i*16,j*16,15,15);
    }
  },true)}),pools=[];
  // Approach roads link up under the viaduct on each bank. Vehicles use
  // the same arc as the blacktop so there are no despawns beside the river.
  function riverside(a,westEnd,eastEnd,box,lamp){
    const west=loop?-11.6:-12.2,east=12.9,mid=(west+east)/2,radius=east-mid,width=7.6;
    for(const dir of [1,-1]){
      const end=images.centre.canal-dir*50;
      const start=dir===1?a:westEnd,finish=dir===1?a:eastEnd;
      const first=Math.abs(end-start),arc=Math.PI*radius;
      const len=first+arc+Math.abs(end-finish);
      street(Math.min(start,end),Math.max(start,end),west,width,box,lamp,false);
      street(Math.min(finish,end),Math.max(finish,end),east,width,box,lamp,false);
      const pos=[],uv=[],ix=[];
      for(let i=0;i<=36;i++){
        const angle=Math.PI*i/36;
        for(const side of [-1,1]){
          const r=radius+side*width*.5,lat=mid-r*Math.cos(angle);
          const f=fr(end+dir*r*Math.sin(angle));
          pos.push(f.x+lat*f.rx,f.y-7.88,f.z+lat*f.rz);
          uv.push(.5-dir*side*.5,(end*dir+angle*radius)/47);
        }
        const j=i*2;
        if(i)ix.push(j-2,j,j-1,j-1,j,j+1);
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
      const mesh=new T.Mesh(g,roadPaint());
      mesh.name='riverside-bend';mesh.receiveShadow=true;
      // Positions are already in world space. Cull both bends with the river.
      scene.add(mesh);fixed.push({group:mesh,s:end,range:620});
      for(const i of [-1,1]){
        lamp(end+dir*radius,mid+i*3.6,-2.46,1.4,.14,.23,0xffecc7);
        pools.push({s:end+dir*radius,lat:mid+i*3.6,h:-7.84,sx:10,sz:9});
      }
      roads.push({a:Math.min(start,finish,end)-radius,b:Math.max(start,finish,end)+radius,len,width,
        sample(t,offset,point){
          const shift=dir*offset;
          if(t<first){
            point.s=start+t*dir;point.x=west+shift;point.yaw=dir>0?0:Math.PI;
          }else if(t<first+arc){
            const angle=(t-first)/radius,r=radius-shift;
            point.s=end+dir*r*Math.sin(angle);
            point.x=mid-r*Math.cos(angle);
            point.yaw=dir>0?angle:Math.PI-angle;
          }else{
            point.s=end-dir*(t-first-arc);point.x=east-shift;point.yaw=dir<0?0:Math.PI;
          }
        }});
    }
  }

  function street(a,b,x,width,box,lamp,straight=true){
    const y=HANEDA?-12:-8,half=width*.5;
    const street={a,b,x,width,y};
    avenues.push(street);
    if(straight)roads.push({...street,len:b-a-8});
    ribbon(a,b,4,[[x-half,y+.12],[x+half,y+.12]],roadPaint(),{u:1/width,v:1/47});
    for(const side of [-1,1]){
      const curb=x+side*half;
      ribbon(a,b,4,[[curb,y+.05],[curb,y+.29],[curb+side*1.51,y+.29],[curb+side*1.51,y-.11]],pavement,{u:1/1.65,v:1/6.6});
      for(let s=a+4;s<b-1;s+=8){
        box(s,curb+side*.09,y+.31,.19,.056,7.92,0xd2cbbb);
        if((s-a-4)%24!==0)continue;
        const post=curb+side*.52;
        if(side>0){
          box(s,post,y+3.56,.14,6.6,.14,0x58646d);
          box(s,post-.78,y+6.78,1.62,.11,.16,0x63747b);
          lamp(s,post-1.52,y+6.66,.79,.13,.29,0xffecc7);
          pools.push({s,lat:post-2.7,h:y+.16,sx:7.9,sz:13});
        }
        if(side<0&&x<0){
          const size=HANEDA?9:6.8,at=curb-.86;
          box(s,at,y+.51,1.44,.46,4.77,0x807e73);
          box(s,at,y+.77,1.29,.28,4.54,0x486746);
          tree(s,at,y+.8,size+rnd(s+27)*4.7,s+74);
        }
      }
    }
  }

  // Derive traffic directly from the tour clock, including after a seek.
  let moveTraffic,washRoad;
  function traffic(batch){
    if(!avenues.length)return;
    const glow=tex(64,64,ctx=>{
      const g=ctx.createRadialGradient(32,32,0,32,32,32);
      g.addColorStop(0,'#ffe4b1');g.addColorStop(.5,'rgba(243,180,91,.34)');g.addColorStop(1,'rgba(255,188,97,0)');
      ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
    });
    washRoad=new T.MeshBasicMaterial({map:glow,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending});
    batch(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),washRoad,pools,290);
    const fleet=images.motorPool(T,scene,uniforms),dummy=new T.Object3D(),point={};
    moveTraffic=(pos,t)=>{
      fleet.begin();
      for(const bay of parked){
        if(Math.abs(bay.s-pos)>265)continue;
        place(dummy,bay.s,bay.x,bay.y,rnd(bay.seed)>.44?Math.PI*.5:-Math.PI*.5);
        dummy.updateMatrix();fleet.draw(dummy.matrix,bay.seed,true);
      }
      if(images.centre&&Math.abs(pos-images.centre.canal)<405){
        const f=fr(images.centre.canal);
        for(const d of [-1,1])for(let lane=0;lane<2;lane++){
          const forward=d*(3.1+lane*4.17);
          for(let i=0;i<6;i++){
            const seed=73*d+i*39+lane*5;
            const x=d*((60*i+40*rnd(seed)+(18-lane*3)*t)%360-180);
            dummy.position.set(f.x+f.rx*x+f.dx*forward,f.y+12.91,f.z+f.rz*x+f.dz*forward);
            dummy.rotation.set(0,-f.th-d*Math.PI/2,0);
            dummy.updateMatrix();fleet.draw(dummy.matrix,seed);
          }
        }
      }
      for(const {a,b,x,width,y=-8,sample,len} of roads){
        if(pos<a-325||pos>b+325)continue;
        const amount=Math.max(1,Math.floor(len/54));
        for(const d of [-1,1]){
          const progress=((t*(d>0?10:8.8))%len+len)%len;
          for(let i=0;i<amount;i++){
            const k=i*173+d*9+a+Math.round((x||0)*219),offset=((i+.19+rnd(k)*.58)*len/amount+progress)%len;
            const along=d>0?offset:len-offset,side=-d*width*.24;
            if(sample)sample(along,side,point);
            const s=sample?point.s:a+4+along;
            if(Math.abs(s-pos)>325)continue;
            const f=fr(s),lat=sample?point.x:x+side;
            dummy.position.set(f.x+lat*f.rx,y+.13+f.y,f.z+lat*f.rz);
            dummy.rotation.set(0,-f.th-(sample?point.yaw:0)+(d>0?0:Math.PI),0);
            dummy.updateMatrix();fleet.draw(dummy.matrix,k);
          }
        }
      }
      fleet.end();
    };
  }
  function cityscape(a,b,box,lamp,atStation,batch){
    const canal=images.centre?.canal;
    if(images.centre)images.centre.marunouchi({T,anchored,facades,tree,lightAtNight,water,tex});
    // Left side of each viaduct. End the Kamata road before the grade
    // changes and keep Ueno Park and the riverside cut free of traffic.
    if(loop){
      for(const s of [222,612,1038,1180,1431,2335,2688])parking(s,-21.75,-8);
      riverside(a,1545,b,box,lamp);
      street(2130,2848,-11.6,7.6,box,lamp);
      street(5210,b,-11.6,7.6,box,lamp);
    }else if(HANEDA){
      street(a,966,-12.2,8,box,lamp);
      for(const x of [-51,-121,59])street(a,966,x,8.2,box,lamp);
      for(let s=91;s<930;s+=127){
        parking(s,-22.56,-12);
        parking(s+33,-61.4,-12);
      }
    }else if(BULLET)street(a,b,-10.55,7.3,box,lamp);
    else if(chuo){
      riverside(a,2130,1530,box,lamp);
      for(const [lo,hi] of [[3640,4300],[6310,b]])street(lo,hi,15.3,8.1,box,lamp);
    }
    // Continuous bridge beams, coping and recessed panels along the line.
    const hi=HANEDA?1320:b;
    for(const d of [-1,1]){
      const x=d<0?-4:9;
      ribbon(a,hi,4,[[x-d*.68,-1.47],[x-d*.68,-.72],[x,-.72],[x,-.17],[x-d*.25,-.17]],
        color(0x777e7f));
      ribbon(a,hi,4,[[x-d*.60,-1.46],[x-d*.63,-1.17]],color(0x415463));
    }
    for(let s=a+9;s<hi;s+=19){
      if(images.centre&&Math.abs(s-canal)<46)continue;
      const y=HANEDA?-12-elevAt(s):-8;
      if(y>-1.7)continue;
      box(s,2.5,-1.61,12.38,.91,2.76,0x697373);
      for(const x of [-1.56,6.52])box(s,x,(y-1.7)/2,1.68,-y-1.7,2.24,0x747a77);
    }
    if(HANEDA){
      // The ground stays at street level while the railway dives between the
      // houses. The parapets themselves should follow the grade of the rails.
      for(const [from,to] of [[14,1650],[2220,2690]]){
        for(let s=from;s<to;s+=13){
          if(atStation(s))continue;
          const y=-12-elevAt(s);
          if(y<-14||y>-.65)continue;
          tree(s,-5.92,y,4.37+3.7*rnd(s+2),s+27);
          if(s<1120)continue;
          box(s,-5.05,y+3.45,.19,6.91,.19,0x555d60);
          box(s,-5.92,y+6.83,1.79,.13,.17,0x626e74);
          lamp(s,-6.64,y+6.72,.64,.13,.28,0xffebc2);
        }
      }
      for(const [lo,hi,up] of [[1310,1730,false],[2140,2380,true],[2640,2760,false]]){
        for(let s=lo+2;s<hi;s+=4){
          const height=p=>.45+6.8*(up?1-smooth(lo,hi,p):smooth(lo,hi,p));
          const h=height(s),pitch=Math.atan((height(s+2)-height(s-2))*.25);
          for(const d of [-1,1]){
            const x=d<0?-4.28:8.48;
            box(s,x,h+.06,.65,.16,4.2,0x555e66,0,pitch);
            box(s,x,h+.49,.07,.81,.07,0x4d5960);
            box(s,x,h+.88,.08,.08,4.15,0x65737f,0,pitch);
            if(h>1.7)box(s,x-d*.28,h*.45,.12,h*.85,.14,0x72787c);
          }
        }
      }
    }
    if(loop||BULLET||chuo){
      const end=chuo?1530:b;
      viaduct(a,end,1,box);
      if(BULLET)street(a,end,12.9,7.54,box,lamp);
      for(let s=10;s<end;s+=13){
        if(images.centre&&Math.abs(s-canal)<29)continue;
        if(atStation(s)||islSpread(s)>.02||rnd(s+4)>.69)continue;
        tree(s,BULLET?16.42:17.35,-7.83,7.45+5.3*rnd(s),s+8);
      }
    }
    if(chuo){
      viaduct(2180,b,-1,box);
      // Green cut between the rapid and local pairs. The low branches frame
      // the water without hiding the far shore or the overpasses.
      ribbon(2180,b,5,[[-18.5,-2.4],[-15,-1.67],[-11,-2.9],[-5,-1.66],[-3.9,-2.64]],
        M.grass,{u:.12,v:.11});
      for(let s=2186;s<b;s+=6){
        if(atStation(s))continue;
        const blossom=s>4350&&s<6280&&rnd(s)>.64;
        tree(s,-12.6-rnd(s+17)*2,-2.69,3.91+rnd(s+4)*5,s+11,blossom);
        tree(s+1,-6.6-rnd(s+71)*2,-2.3,1.61+rnd(s+26)*2.33,s+29);
      }
    }
    if(loop){
      street(1545,2130,-7.47,6.4,box,lamp);
      arcades(box,lamp,batch);
      ribbon(3480,5210,5,[[-25,.12],[-20,-.47],[-16,-5.63],[-14,-7.9]],M.grass,{u:.18,v:.09});
      for(let s=3480;s<5210;s+=7){
        if(s>3555&&s<3690)continue;
        tree(s,-20,-.82,4+rnd(s+17)*6,s+37);
        tree(s+1,-17.5,-3.38,2+rnd(s+17)*2,s+18);
      }
    }
    if(BULLET){
      // Layer separate canopies, a raised verge and a recessed garden beyond
      // the outer road. Leave long sightlines towards the tower on the right.
      ribbon(2050,3540,5,[[-42,-7.38],[-27,-6.71],[-18,-6.23],[-15,-7.87]],
        M.grass,{u:.13,v:.12});
      for(let s=2055;s<3536;s+=9){
        tree(s,-27-rnd(s)*8,-7.11,11+rnd(s+4)*9,s+41);
        tree(s+3,-17-rnd(s+8)*5,-6.7,6+rnd(s+58)*5,s+78);
      }
    }
  }

  function alongLine(a,b,box,lamp,atStation,batch){
    cityscape(a,b,box,lamp,atStation,batch);
    if(images.south)south=images.south.buildSouth({T,anchored,framework,tex,tree,box,lamp,batch,lightAtNight,facades});
    const posts=[],braces=[];
    // Alternate overhead anchor points and support the contact wires over both lines.
    for(let s=Math.ceil(a/42)*42;s<b;s+=42){
      if(airportTunnel(s)||atStation(s))continue;
      const wing=R3x.extraWidth?.(s)||0;
      const offset=loopLat(s),span=offset+6.62+2*wing;
      for(const d of [-1,1]){
        const x=d<0?-3.31-wing:offset+3.31+wing;
        posts.push({s,lat:x,h:3.95});
        box(s,x,.45,.5,.93,.53,0x6f7775);
        box(s,x,7.14,.48,.43,.44,0x374b56);
        if(BULLET){
          box(s,x-d*.75,6.63,.13,2.08,.17,0xaab8b7,d*.84);
          box(s,x+d*.37,7.99,.95,.125,.18,0x959e9e);
          box(s,x+d*.67,7.68,.073,.67,.084,0x545b5b);
          for(let i=0;i<4;i++)box(s,x+d*.67,7.87-i*.122,.232,.072,.23,0xa6c6bb);
          // Slender post brackets and occasional trackside junction boxes.
          box(s,x,5.91,.36,.21,.32,0x555d5c);
          if((s/42+d)%4===0&&wing===0){
            const p=x-d*.56;
            box(s+1.35,p,.71,.56,1.34,1.11,0x9da5a4);
            box(s+1.35,p,1.42,.608,.093,1.185,0xd9d9cf);
            box(s+1.35,p,.246,.613,.27,1.186,0x606460);
            for(let j=0;j<4;j++)box(s+.79,p,1.11-j*.067,.39,.034,.027,0x454b4a);
          }
        }else box(s,x-d*.75,6.85,.13,2.08,.17,0x566875,-d*.84);
      }
      if(HANEDA){
        // White tubular portals on the open airport branch, with conductor hangers.
        box(s,offset/2,7.87,span+.2,.18,.2,0xc5cbcb);
        for(const x of [0,offset]){
          box(s,x,6.93,.08,1.92,.08,0x526269);
          box(s,x+.52,7.49,.062,1.16,.062,0x76888a,-.94);
          box(s,x,8.46,.065,1.18,.072,0x818e8e);
          for(let i=0;i<4;i++)box(s,x,6.36-i*.082,.175,.051,.18,0xe6e4d7);
        }
        continue;
      }
      for(const y of [7.31,7.97])box(s,offset/2,y,span+.5,.115,.18,BULLET?0xc3ccc9:0x415565);
      const count=Math.ceil(span/.85);
      for(let i=0;i<count;i++)braces.push({s,lat:-3.31-wing+(i+.5)*span/count,h:7.64,
        sx:.073,sy:1.08,sz:.092,az:(i%2?1:-1)*.9});
      for(const x of [0,offset]){
        box(s,x,6.64,.064,1.29,.07,0x344658);
        for(let i=0;i<3;i++)box(s,x,7.16-i*.117,.24,.072,.23,BULLET?0x97c9bf:0xc7d7cd);
        if(!R3x.extraWidth)for(let i=1;i<4;i++)box(s+i*10.5,x,RT+5.875,.026,.87,.026,0x354452);
      }
    }
    batch(new T.CylinderGeometry(.119,.16,8.2,8),color(HANEDA||BULLET?0xb2babd:0x617385),posts,690,true);
    batch(new T.BoxGeometry(1,1,1),color(BULLET?0xa8b2b1:0x4c5f6c),braces,480);
    if(BULLET||loop)tower(BULLET);
    if(loop||chuo||BULLET)passing=localService();
    if(HANEDA){
      airliner=aircraft();
      const tiles=tex(256,256,(ctx,w,h)=>{
        ctx.fillStyle='#b9c3d2';ctx.fillRect(0,0,w,h);
        for(let y=0;y<h;y+=12){
          ctx.fillStyle='#66717f';ctx.fillRect(0,y,w,3);
          ctx.fillStyle='#edf3fb';ctx.fillRect(0,y+3,w,1);
          for(let x=4;x<w;x+=16){ctx.fillStyle='#8693a6';ctx.fillRect(x,y,1,11);}
        }
      },true);
      M.metalRoof.map=tiles;
    }
    if(chuo)bridge(2350);

    // Trees break up the foreground without obstructing the adjacent tracks.
    for(let s=10;s<END;s+=10){
      if(images.centre&&Math.abs(s-images.centre.canal)<29)continue;
      if(atStation(s)||airportTunnel(s))continue;
      if(HANEDA){
        if(s<1450||s>2200&&s<2690)tree(s,11+rnd(s)*8,-12-elevAt(s),8+rnd(s+14)*6,s);
      }else if(BULLET){
        const garden=s>2010&&s<3550;
        // Keep the full crown outside the parapet and clear of the trains.
        if(garden||rnd(s)>.68)tree(s,garden?-15.4-rnd(s)*2:-16.3,-7.89,(garden?10:8)+rnd(s+15)*5,s);
      }else if(chuo&&((s>1990&&s<3610)||(s>4350&&s<6280))){
        if((s<2230||s>2310)&&(s<5390||s>5570)&&rnd(s)>.4)tree(s,9.8,-2,3.6+rnd(s+3)*2.9,s,s>4350&&rnd(s+15)>.2);
      }else if(loop&&s>1540&&s<2140){
        if(rnd(s)>.55)tree(s,-11.36,-7.8,8+rnd(s+7)*3,s);
      }else if(loop&&s>3490&&s<5120){
        if(s<3555||s>3690)tree(s,-19-rnd(s)*7,-1,7+rnd(s+14)*7,s);
      }else if(rnd(s)>.74){
        tree(s,loop?-6.18:9.36,-8,9+rnd(s+1)*7,s,chuo&&s>7300);
      }
    }
  }

  // Recessed service walkways, panel joints and translucent wind shields.
  function edge(s,x,d,box){
    if(HANEDA&&Math.abs(s-2632)<=6)return;
    if(images.centre&&d<0&&Math.abs(s-images.centre.canal)<26){
      box(s,x-.47,.025,.87,.17,4.1,0xa79f91);
      for(const y of [.27,.63,1.03])box(s,x-.68,y,.062,.072,4.12,0x696059);
      for(const z of [-1,1])box(s+z,x-.68,.53,.094,1.07,.095,0x514a43);
      return;
    }
    const shield=BULLET;
    if(HANEDA&&s>30&&s<1170){
      box(s,x,.49,.26,1.4,4.14,0xe5e5dc);
      for(let j=-2;j<=2;j++)box(s+j*.8,x-d*.145,.56,.065,1.2,.074,0xbfc4c4);
      box(s,x,1.2,.3,.074,4.15,0xa5b1b3);
      box(s,x-d*.22,.21,.25,.19,4.16,0x788287);
      return;
    }
    // Sound screens alongside the office blocks. Keep the open sections
    // past the International Forum, Hamarikyu and Takanawa transparent.
    const opaque=shield&&(s>895&&s<1700||s>4120&&s<5010);
    const tall=shield?1.18:.89;
    box(s,x,tall/2-.12,.26,tall+.24,4.13,rnd(s)>.5?0x899294:0x899498);
    box(s,x,tall,.3,.085,4.16,0x42515a);
    box(s,x-d*.15,.38,.12,.26,4.12,0x54585b);
    box(s,x-d*.17,.55,.18,.07,4.14,0xc4b994);
    box(s,x-d*.17,tall*.54,.086,tall,.075,0x626c71);
    box(s,x,tall+.33,.087,shield?1.03:.68,.11,0x41515f);
    box(s,x,tall+(shield?.84:.58),.08,.067,4.11,0x4c6270);
    if(opaque){
      box(s,x,tall+.43,.076,.82,4.04,0xafb6b5);
      for(const y of [.28,.56])box(s,x-d*.047,tall+y,.028,.038,4.05,0x748184);
    }else if(shield)panels.push({s,lat:x,h:tall+.41,sx:.038,sy:.84,sz:4.04});
    else box(s,x,tall+.24,.07,.045,4.13,0x5f6e75);
  }

  // Bake the falloff of each fluorescent tube into a 15 m run of lining.
  // No extra lights or post-processing are needed on phones.
  function tunnelPanels(cool){
    const map=tex(512,1024,(ctx,w,h)=>{
      ctx.fillStyle='#161c23';ctx.fillRect(0,0,w,h);
      for(let i=0;i<7;i++)for(let j=0;j<12;j++){
        const x=i*w/7,y=j*h/12;
        ctx.fillStyle=['#3c4950','#354450','#404c55','#3d4a51'][(j*3+i)%4];
        ctx.fillRect(x+1,y+1,w/7-2,h/12-2);
        ctx.fillStyle='#95a59e59';ctx.fillRect(x+1,y+1,2,h/12-2);
        for(const dy of [5,h/12-9]){
          ctx.fillStyle='#111a26';ctx.fillRect(x+7,y+dy,5,3);
          ctx.fillStyle='#81909a';ctx.fillRect(x+7,y+dy-1,5,1);
        }
      }
      for(let i=0;i<11000;i++){
        ctx.fillStyle=i%2?'#21283164':'#c1ba9444';
        ctx.fillRect(rnd(i+72)*w,rnd(i+177)*h,1+rnd(i)*4,1.25);
      }
      const shade=ctx.createLinearGradient(0,0,w,0);
      shade.addColorStop(0,'#0b1720db');shade.addColorStop(.55,'#27323930');shade.addColorStop(1,'#070f1adb');
      ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
      const glow=ctx.createRadialGradient(w*.61,h*.5,13,w*.61,h*.5,h*.48);
      glow.addColorStop(0,cool?'#eef9fadd':'#ffeacae8');
      glow.addColorStop(.27,cool?'#acdde48a':'#ffd4958a');
      glow.addColorStop(.74,cool?'#96cefc15':'#ffdea51c');
      glow.addColorStop(1,'#91c3cb00');
      ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
    },true);
    return new T.MeshBasicMaterial({map,toneMapped:false});
  }
  const lining=HANEDA?[tunnelPanels(false),tunnelPanels(true)]:null;

  // At island platforms the opposing track fans out by over nine metres.
  // Share those exact offsets with every right-hand panel and cable trough.
  function runWall(a,b,d,profile,material,uv){
    const step=3;
    for(let start=a;start<b;start+=450){
      const end=Math.min(start+450,b),n=Math.max(2,Math.ceil((end-start)/step)+1);
      const wall=ribbon(start,end,step,profile.map(([u,v])=>[d*(u-4.26),v]),material,uv);
      if(d>0)continue;
      const p=wall.geometry.attributes.position;
      for(let i=0;i<n;i++){
        const s=start+(end-start)*i/(n-1),offset=loopLat(s),f=fr(s);
        for(let k=i*2;k<p.count;k+=n*2)for(const j of [k,k+1]){
          p.setXYZ(j,p.getX(j)+f.rx*offset,p.getY(j),p.getZ(j)+f.rz*offset);
        }
      }
      wall.geometry.computeVertexNormals();
    }
  }
  function bore(start,end,stops,box,lamp){
    // Leave openings in the inner lining over the full length of each platform.
    let cursor=start;
    const runs=[];
    for(const st of stops){
      if(cursor<st.pos-154)runs.push([cursor,st.pos-154]);
      cursor=st.pos+58;
    }
    if(cursor<end)runs.push([cursor,end]);
    for(const [a,b] of runs){
      const cool=a>=2760&&a<4658;
      for(const d of [1,-1]){
        const side=s=>d===1?-4.26:loopLat(s)+4.26;
        runWall(a,b,d,[[.22,-.1],[.22,4.08],[.65,4.25],[.65,5.24],[.81,5.98],[1.42,6.64],[2.02,6.76]],
          lining[cool?1:0],{u:.125,v:1/15});
        runWall(a,b,d,[[.03,.94],[.74,.94],[.74,.12]],M.mast);
        for(const y of [1.65,2.07,2.28,3.18]){
          runWall(a,b,d,[[.31,y],[.39,y+.064],[.31,y+.135]],y===3.18?M.mast:M.dark);
        }
        for(let s=Math.ceil((a-5.5)/15)*15+7.5;s<b-2;s+=15){
          const x=side(s);
          box(s,x+d*.21,2.56,.22,3.39,.18,0x536477);
          box(s,x+d*.71,4.73,.29,.43,3.45,0x202f38);
          lamp(s,x+d*.88,4.68,.1,.19,3.11,cool?0xe4f9ff:0xffeed4);
          if(s+6<b)lamp(s+4.98,side(s+4.98)+d*.76,.86,.043,.046,1.57,0x96afaf);
        }
        for(let s=a+16;s<b-5;s+=80){
          const x=side(s);
          box(s,x+d*.48,2.2,.44,2.47,1.17,0xb54137);
          lamp(s,x+d*.75,2.66,.11,.43,.92,0xffedde);
          lamp(s,x+d*.75,3.67,.09,.42,1.56,0x2abf84);
        }
      }
    }
    for(const stop of stops){
      const label=stop.ja;
      const stripe=stop.pos===1900?0x962540:0x28687a;
      if(stop.pos>=4600){south.terminal(stop);continue;}
      for(let s=stop.pos-135;s<stop.pos+26;s+=30){
        sign(s,-9.36,4.4,10.1,1.94,label,'#174574',Math.PI/2);
        for(const x of [-8,stop.plat==='I'?16.8:12.3]){
          box(s,x,3.52,.79,6.98,.82,0xb8c7ce);
          box(s,x,4.24,.81,.47,.84,stripe);
          box(s,x,6.34,2.44,.78,.86,0x718596);
          box(s,x,6.48,.76,.49,30.13,0x3e586c);
          lamp(s,x,6.21,.37,.12,29.17,0xfff8e0);
        }
      }
    }
  }

  let look,groundFloor;
  function shadeFloor(material){groundFloor=material;}
  const fogColor=new T.Color(),lampColor=new T.Color(0x273342),tunnelAmbient=new T.Color(0xd3e3ff);
  function lighting(key,L){
    look=L;
    const skyColor=uniforms.air.value;
    skyColor.set((L.fog[0]>>16)/255,((L.fog[0]>>8)&255)/255,(L.fog[0]&255)/255);
    uniforms.evening.value=key==='golden'?.54:key==='dusk'?1:key==='first'?.72:0;
    uniforms.dark.value=key==='night'?1:key==='first'?1-dawnK():0;
    uniforms.clouds.value=key==='showers'?cloudCover(S.t):key==='rain'?1:0;
    const strength=Math.max(uniforms.dark.value,uniforms.evening.value*.49);
    for(const mat of lights)mat.emissiveIntensity=strength;
    if(wash)wash.opacity=.33*strength;
    if(washRoad){
      washRoad.visible=strength>.02;
      washRoad.opacity=.57*strength;
    }
    groundFloor?.color.setHex(0xbcc7cf).lerp(new T.Color(0xf5bc9f),uniforms.evening.value)
      .lerp(new T.Color(0x304157),uniforms.dark.value);
    treeMat.color.setHex(0xffffff).lerp(new T.Color(0xffab72),uniforms.evening.value*.57)
      .lerp(new T.Color(0x869cac),uniforms.clouds.value*.67)
      .lerp(new T.Color(0x212f4d),uniforms.dark.value);
    if(flowers)flowers.color.copy(treeMat.color).lerp(new T.Color(0xa27ba6),uniforms.dark.value*.66);
    if(loop||chuo||BULLET||HANEDA)M.ballast.color.setHex(0xb9afa2).lerp(new T.Color(0x687987),rainLevel());
    fogColor.setHex(L.fog[0]);
  }
  let last=-Infinity;
  function tick(s,t){
    uniforms.clockSec.value=t;
    east?.(s,t);
    if(passing)passing(s,t);
    if(moveTraffic)moveTraffic(s,t);
    if(Math.abs(s-last)>6){
      for(const obj of fixed)obj.group.visible=Math.abs(s-obj.s)<obj.range;
      last=s;
    }
    if(BULLET)south?.tick(s,t);
    if(!HANEDA)return;
    const inside=smooth(1690,1740,s)*(1-smooth(2120,2160,s))+smooth(2730,2770,s);
    const platform=south.light(s,tunnelAmbient,lampColor);
    R3.sun.intensity=look.sunI*(1-inside);
    R3.hemi.color.setHex(look.hs).lerp(tunnelAmbient,inside);
    R3.hemi.groundColor.setHex(look.hg).lerp(south.bounce,inside);
    R3.hemi.intensity=look.hI+(.59+.92*platform-look.hI)*inside;
    R3.head.intensity=look.head+(2.35-.9*platform-look.head)*inside;
    scene.fog.color.copy(fogColor).lerp(lampColor,inside);
    scene.fog.near=look.fog[1]*(1-inside)+(12+21*platform)*inside;
    scene.fog.far=look.fog[2]*(1-inside)+(196+72*platform)*inside;
    // A climbing departure crosses the approach while the line is above ground.
    const progress=((t+16)%112)/112;
    airliner.visible=s<1570&&progress<.92;
    if(airliner.visible){
      place(airliner,1380+300*progress,-602+1500*progress,46+126*progress,.23);
      airliner.rotation.z=.11;
    }
  }
  return {facades,tree,finish,reserved,paving,parcel,roof,water,bank,heightAt,alongLine,edge,bore,shop,shadeFloor,lighting,tick,anchored,framework};
}
