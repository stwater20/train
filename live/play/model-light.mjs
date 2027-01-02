// Light the miniature in world space. The workshop stays sharp for track
// placement. Only the two spectator lenses have a narrow plane of focus.
import * as T from 'three';

const looks=[
  // key, skylight, ground bounce, strength, fill, station lamps, sun vector, haze
  [0xffe9bd,0xfff8eb,0xb6b7b7,2.55,1.9,.08,[-6,10,5],0xcae1ec],
  [0xffbd72,0xffe4d9,0xad91b7,3.65,1.31,.53,[-9,5,-4],0xffcfab],
  [0xb8d4ff,0x99baff,0x8978b6,1.41,.71,1,[5,8,-7],0x464d79]
];
const vertex=`
varying vec2 v;
void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}
`;
const fragment=`
uniform sampler2D film;
uniform sampler2D zMap;
uniform vec2 px;
uniform float lens;
uniform float dusk;
uniform float focus;
uniform float perspective;
uniform float focalLength;
varying vec2 v;
float dist(vec2 uv){
  float z=texture2D(zMap,uv).x;
  return mix(0.01+z*89.99,0.72/(90.-z*89.992),perspective);
}
void main(){
  vec4 raw=texture2D(film,v);
  if(raw.a<.001){gl_FragColor=vec4(0.);return;}
  float d=dist(v);
  float coc=lens*smoothstep(.48,3.15,abs(d-focus));
  vec3 sum=raw.rgb*2.;
  vec3 halo=vec3(0.);
  float dark=0.;
  vec2 off=vec2(.982,.19);
  for(int i=0;i<10;i++){
    float t=float(i)*.1+.1;
    vec2 dir=off*px;
    vec3 light=texture2D(film,v+dir*(1.+t*14.)).rgb;
    halo+=max(vec3(0.),light-.56);
    float diff=d-dist(v+dir*(1.4+t*4.));
    dark+=smoothstep(.006,.05,diff)*(1.-smoothstep(.08,.30,diff));
    sum+=texture2D(film,v+dir*sqrt(t)*(.58+coc*focalLength)).rgb;
    off=mat2(-.7374,-.6755,.6755,-.7374)*off;
  }
  vec3 c=sum/12.*(1.-dark*.05);
  c+=halo*(.034+dusk*.155);
  c=mix(vec3(dot(c,vec3(.27,.65,.08))),c,1.10);
  c=max(vec3(0.),c);
  vec2 r=(v-.5)*1.6;
  c*=1.-dot(r,r)*(.10+lens*.16);
  c+=vec3(.009,.009,.018)*(1.-c);
  gl_FragColor=vec4(c,raw.a);
  #include <colorspace_fragment>
}`;

function lensPass(renderer){
  if(!renderer.capabilities.isWebGL2)return null;
  // Linear RGB through both passes. The depth texture is also the source for
  // edge occlusion. The cab instruments are drawn afterwards at native DPI.
  const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)});
  const uni={film:{value:target.texture},zMap:{value:target.depthTexture},px:{value:new T.Vector2()},
    lens:{value:0},dusk:{value:0},focus:{value:0},perspective:{value:0},focalLength:{value:6}};
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:uni,vertexShader:vertex,fragmentShader:fragment,depthTest:false,depthWrite:false
  }));
  mesh.frustumCulled=false;
  const eye=new T.OrthographicCamera(-1,1,1,-1,0,1);
  return {
    draw(scene,cam,focus,blur,dusk){
      const w=renderer.domElement.width,h=renderer.domElement.height;
      target.setSize(w,h);
      uni.px.value.set(1/w,1/h);
      uni.perspective.value=cam.isPerspectiveCamera?1:0;
      uni.lens.value=blur;
      uni.focalLength.value=Math.min(10,Math.max(4,Math.min(w,h)*.0095));
      uni.focus.value=focus;uni.dusk.value=dusk;
      renderer.setRenderTarget(target);renderer.clear();
      renderer.render(scene,cam);
      renderer.setRenderTarget(null);renderer.render(mesh,eye);
    },
    dispose(){target.dispose();mesh.geometry.dispose();mesh.material.dispose();}
  };
}

function specks(scene){
  const count=136,geo=new T.BufferGeometry(),pts=new Float32Array(3*count),phase=new Float32Array(count);
  for(let i=0;i<count;i++){
    pts[3*i]=((i*653)%127)/10.8;
    pts[3*i+1]=.14+((i*33)%101)*.009;
    pts[3*i+2]=((i*29)%131)/17;
    phase[i]=i*17.373;
  }
  geo.setAttribute('position',new T.BufferAttribute(pts,3));
  geo.setAttribute('phase',new T.BufferAttribute(phase,1));
  const uniforms={time:{value:0},size:{value:1},light:{value:1}};
  const dots=new T.Points(geo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms,
    vertexShader:`
      uniform float time,size;
      attribute float phase;
      varying float glow;
      void main(){
        float a=time+phase;
        vec3 p=position+vec3(.23*sin(a*.6),.16*sin(a*1.14),.27*cos(a*.65));
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        glow=pow(.5+.5*sin(a*1.6),3.);
        gl_PointSize=clamp(size*(.55+.52*glow)/gl_Position.w,1.,44.);
      }`,
    fragmentShader:`
      varying float glow;
      uniform float light;
      void main(){
        float d=length(gl_PointCoord-.5);
        float a=exp(-d*d*26.)*.32+exp(-d*d*370.);
        gl_FragColor=vec4(1.,.77,.19,glow*a*light);
      }`
  }));
  dots.frustumCulled=false;scene.add(dots);
  return {resize(rows){dots.scale.z=rows/8;},step(t,strength,scale){
    dots.visible=strength>.1;
    uniforms.time.value=t*.001;uniforms.size.value=scale;uniforms.light.value=strength;
  },dispose(){dots.removeFromParent();geo.dispose();dots.material.dispose();}};
}

export function createLighting(scene,renderer,world,fog){
  const sun=new T.DirectionalLight(),sky=new T.HemisphereLight();
  const beam=new T.SpotLight(0xffdb89,0,1.98,.48,.62,1.5);
  const lamps=[new T.PointLight(0xffb25a,0,1.85,1.5),new T.PointLight(0xffbe70,0,1.95,1.5)];
  lamps[0].position.set(4.91,.48,6.14);lamps[1].position.set(8.56,.46,.91);
  sun.target.position.set(5.5,0,3.5);
  sun.castShadow=true;
  sun.shadow.mapSize.setScalar(matchMedia('(pointer:coarse)').matches?1024:1536);
  Object.assign(sun.shadow.camera,{left:-7.6,right:7.6,bottom:-7.6,top:7.6,near:.25,far:27});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias=-.00023;sun.shadow.normalBias=.006;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  scene.add(sun,sun.target,sky,beam,beam.target,...lamps);
  const post=lensPass(renderer),dust=specks(scene);
  let dusk=0,changed=true,lastShadow=-Infinity,extent=7.6;
  const direction=new T.Vector3();
  function positionSun(){
    sun.position.copy(sun.target.position).addScaledVector(direction,extent/7.6);
    changed=true;
  }
  function resize(rows){
    sun.target.position.z=(rows-1)/2;
    extent=Math.hypot(6,rows/2)+.39;
    const cam=sun.shadow.camera;
    Object.assign(cam,{left:-extent,right:extent,bottom:-extent,top:extent,far:27*extent/7.6});
    cam.updateProjectionMatrix();positionSun();dust.resize(rows);
  }
  function look(index){
    const [key,fill,bounce,power,ambient,strength,dir,haze]=looks[index];
    sun.color.setHex(key);sun.intensity=power;
    direction.fromArray(dir);positionSun();
    sky.color.setHex(fill);sky.groundColor.setHex(bounce);sky.intensity=ambient;
    fog.color.setHex(haze);fog.density=.026+.02*strength;
    dusk=strength;
    for(const lamp of lamps)lamp.intensity=.92*dusk*dusk;
    world.setDusk(dusk);
    changed=true;
  }
  look(1);
  return {look,resize,update(){changed=true;},
    draw(cam,now,focus,blur,lead,reverse,headlight,rolling){
      if(changed||(rolling&&now-lastShadow>54)){
        renderer.shadowMap.needsUpdate=true;
        lastShadow=now;changed=false;
      }
      beam.intensity=lead&&headlight?1.83*dusk:0;
      if(lead){
        const a=lead.yaw+(reverse?Math.PI:0),dx=-Math.sin(a),dz=-Math.cos(a);
        beam.position.set(lead.x+.28*dx,.193+(lead.y||0),lead.z+.28*dz);
        beam.target.position.set(lead.x+dx,.02+(lead.y||0),lead.z+dz);
      }
      const h=renderer.domElement.height;
      dust.step(now,blur||cam.isPerspectiveCamera?dusk:0,cam.isPerspectiveCamera?h*.06:h*.026);
      if(post&&(blur||cam.isPerspectiveCamera))post.draw(scene,cam,focus,blur,dusk);
      else renderer.render(scene,cam);
    },
    dispose(){dust.dispose();post?.dispose();sun.shadow.dispose();}
  };
}
