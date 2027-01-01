// One scene render and three screen-space passes. The carriage is normally
// still, so there is no reliance on a history buffer or frame jitter.
export function deckGrade(renderer){
  const direct=(scene,camera)=>renderer.render(scene,camera);
  if(!renderer.capabilities?.isWebGL2||window.railFX?.level===0)return {render:direct,dispose(){}};
  const T=THREE,gl=renderer.getContext();
  const constrained=navigator.deviceMemory<=4||navigator.hardwareConcurrency<=4||window.railFX?.level===1;
  const hdr=!constrained&&renderer.extensions.has('EXT_color_buffer_float');
  // The implementation limit is not necessarily available to RGBA16F.
  const samples=constrained?0:gl.getInternalformatParameter(gl.RENDERBUFFER,
    hdr?gl.RGBA16F:gl.RGBA8,gl.SAMPLES)?.find(n=>n<=4)||0;
  const size=new T.Vector2(),pixel=new T.Vector2(),clip=new T.Vector3();
  const frame=new T.WebGLRenderTarget(1,1,{
    type:hdr?T.HalfFloatType:T.UnsignedByteType,stencilBuffer:false,
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)
  });
  const fields=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
  const halo=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
  const uniforms={
    picture:{value:frame.texture},rangeMap:{value:frame.depthTexture},
    effects:{value:fields.texture},glowMap:{value:halo.texture},
    pixel:{value:pixel},clip:{value:clip},soften:{value:0}
  };
  const quad=new T.PlaneGeometry(2,2);
  const lens=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const stage=new T.Scene();
  const pass=fragmentShader=>new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,toneMapped:false,blending:T.NoBlending,
    vertexShader:`varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 st;
      uniform vec2 pixel;
      float brightness(vec3 x){return dot(x,vec3(.2126,.7152,.0722));}
    `+fragmentShader
  });
  const gather=pass(`
    uniform sampler2D picture,rangeMap;
    uniform vec3 clip;
    float distanceAt(vec2 u){
      float d=texture2D(rangeMap,u).r;
      return clip.x*clip.y/mix(clip.y,clip.x,d);
    }
    // Opposing slopes cancel on a flat tilted surface. Only a concave
    // break in that slope should darken a joint. Reject distant geometry
    // behind handrails and through the open door.
    float slope(float dz,float span){
      return dz*inversesqrt(span*span+dz*dz)*(1.-smoothstep(.055,.24,abs(dz)));
    }
    float pairAt(vec2 uv,vec2 axis,float px,float z){
      vec2 shift=round(px*axis)*pixel;
      float span=length(shift/pixel)*z/clip.z;
      float a=slope(z-distanceAt(uv-shift),span);
      float b=slope(z-distanceAt(uv+shift),span);
      return max(0.,a+b-.065);
    }
    void main(){
      vec2 uv=(floor(st/pixel)+.5)*pixel;
      float z=distanceAt(uv);
      float span=clamp(.065*clip.z/z,3.,22.);
      float occ=pairAt(uv,vec2(1.,0.),span,z)+pairAt(uv,vec2(0.,1.),span,z);
      occ+=pairAt(uv,vec2(.707,.707),span*.54,z)+pairAt(uv,vec2(.707,-.707),span*.54,z);
      ${constrained?'':`
      occ+=pairAt(uv,vec2(.38,.92),span*1.62,z)+pairAt(uv,vec2(-.92,.38),span*1.62,z);
      occ+=pairAt(uv,vec2(1.,0.),span*.24,z)+pairAt(uv,vec2(0.,1.),span*.24,z);`}
      vec3 c=texture2D(picture,st).rgb;
      vec3 emission=min(c,vec3(1.))*smoothstep(.65,1.04,brightness(c));
      gl_FragColor=vec4(emission,min(.59,occ*${constrained?'.20':'.116'}));
    }
  `);
  const diffuse=pass(`
    uniform sampler2D effects;
    void main(){
      vec2 d=pixel*3.;
      vec3 value=texture2D(effects,st).rgb*4.;
      for(int k=0;k<4;k++){
        vec2 v=vec2(k==0||k==2?1.:-1.,k<2?1.:-1.);
        value+=texture2D(effects,st+v*d).rgb*2.;
        value+=texture2D(effects,st+v*vec2(3.,1.)*d).rgb;
        value+=texture2D(effects,st+v*vec2(1.,3.)*d).rgb;
      }
      gl_FragColor=vec4(value/20.,1.);
    }
  `);
  const finish=pass(`
    uniform sampler2D picture,effects,glowMap;
    uniform float soften;
    void main(){
      vec2 x=vec2(pixel.x,0.),y=vec2(0.,pixel.y);
      vec3 base=texture2D(picture,st).rgb;
      vec3 east=texture2D(picture,st+x).rgb,west=texture2D(picture,st-x).rgb;
      vec3 north=texture2D(picture,st+y).rgb,south=texture2D(picture,st-y).rgb;
      vec3 around=(east+west+north+south)*.25;
      vec3 detail=base-around;
      float contrast=abs(brightness(detail));
      // Keep the sign strokes crisp. Smooth only high-contrast outliers
      // when using a non-multisampled buffer on a small GPU.
      vec3 c=base+clamp(.13*detail,-.013,.013)-soften*detail*smoothstep(.1,.4,contrast);
      if(soften>0.){
        vec2 tangent=vec2(brightness(south-north),brightness(east-west));
        float strength=length(tangent);
        vec2 delta=.78*pixel*tangent/max(strength,.001);
        vec3 side=(texture2D(picture,st+delta).rgb+texture2D(picture,st-delta).rgb)*.5;
        c=mix(c,side,.54*smoothstep(.07,.35,strength));
      }
      float contact=texture2D(effects,st).a*.32;
      vec3 glow=texture2D(glowMap,st).rgb*.36;
      for(int k=0;k<4;k++){
        vec2 v=vec2(k==0||k==2?1.:-1.,k<2?1.:-1.)*pixel;
        contact+=texture2D(effects,st+v*1.55).a*.17;
        glow+=texture2D(glowMap,st+v*7.).rgb*.16;
      }
      c*=1.-contact;
      float l=brightness(c);
      c=mix(vec3(l),c,1.065);
      c*=mix(vec3(.775,.84,.91),vec3(1.035,1.004,.961),smoothstep(.018,.6,l));
      c+=glow*vec3(.108,.089,.062);
      // Soft roll-off, applied to the peak channel so saturated labels
      // retain their hue and the tube lights still have a white core.
      float hi=max(c.r,max(c.g,c.b));
      float peak=.63+.405*(1.-exp(-max(hi-.63,0.)*3.75));
      c*=min(1.,peak/max(.001,hi));
      vec2 edge=st*2.-1.;
      c*=1.-.092*smoothstep(.36,1.85,dot(edge,edge));
      gl_FragColor=vec4(max(c,vec3(0.)),1.);
      #include <encodings_fragment>
    }
  `);
  const screen=new T.Mesh(quad,gather);
  screen.frustumCulled=false;stage.add(screen);
  let released=false;
  function dispose(){
    if(released)return;
    released=true;
    for(const obj of [frame,fields,halo,quad,gather,diffuse,finish])obj.dispose();
  }
  function draw(material,target){
    screen.material=material;renderer.setRenderTarget(target);renderer.render(stage,lens);
  }
  function render(scene,camera){
    if(window.railFX?.level===0){dispose();return direct(scene,camera);}
    if(released||!camera.isPerspectiveCamera||renderer.getRenderTarget())return direct(scene,camera);
    renderer.getDrawingBufferSize(size);
    const {x:w,y:h}=size;
    // Never allocate a stack of full-resolution targets on a giant monitor.
    if(!w||!h||w*h>(constrained?1400000:3300000))return direct(scene,camera);
    const resize=frame.width!==w||frame.height!==h;
    try{
      if(resize){
        frame.setSize(w,h);
        frame.samples=w*h<1350000?samples:0;
        fields.setSize(Math.ceil(w/2),Math.ceil(h/2));
        halo.setSize(Math.ceil(w/6),Math.ceil(h/6));
        pixel.set(1/w,1/h);
        uniforms.soften.value=frame.samples?0:.19;
      }
      clip.set(camera.near,camera.far,.5*h*camera.projectionMatrix.elements[5]);
      renderer.setRenderTarget(frame);
      if(resize&&gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)
        throw new Error('Carriage framebuffer unavailable');
      renderer.render(scene,camera);
      draw(gather,fields);draw(diffuse,halo);draw(finish,null);
    }catch(error){
      renderer.setRenderTarget(null);
      dispose();
      console.warn('Carriage lighting unavailable',error);
      direct(scene,camera);
    }
  }
  return {render,dispose};
}
