// Project a soft, moving sun patch through the actual window pattern. The mask
// is generated once per saloon. No off-screen renderer or extra draw calls.
export function lightSaloon(T,group,layout){
  const bullet=TRAIN.key==='n700s',express=crossSeats();
  const half=layout.glassX??(bullet||THSR?1.58:1.33);
  const span=layout.cabinLength??(layout.glassX?layout.offset*2:19.2);
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=128;
  const ctx=canvas.getContext('2d');
  const panes=layout.panes||[];
  if(!panes.length){
    for(let j=bullet?-7:-3;j<=(bullet?7:3);j++){
      panes.push(bullet?[1.04*j,.51,1.009,1.563]:[2.08*j,1.67,.88,1.84]);
    }
  }
  ctx.fillStyle='#fff';ctx.filter='blur(2px)';
  for(const [z,w,sill,top] of panes){
    ctx.beginPath();ctx.roundRect((.5+(z-w/2)/span)*1024,sill*50,w*1024/span,(top-sill)*50,5);ctx.fill();
  }
  const windows=new T.CanvasTexture(canvas);windows.flipY=false;
  const sun=new T.Vector3(),direct=new T.Vector3(),inv=new T.Quaternion();
  const power={value:0};
  const uniforms={windowLight:{value:windows},beamSlope:{value:sun},beamColor:{value:direct},
    daylight:power,coachWidth:{value:half},bench:{value:express?0:1},coachLength:{value:span},
    passingLight:{value:new T.Vector3()},coachDetail:{value:1}};
  const setup=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader=`
      varying vec3 coachCoord;
      #if defined(SALOON_AISLE) || defined(EMU800_FITTINGS)
        varying vec3 coachEye;
      #endif
    `+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      #if defined(SALOON_AISLE) || defined(EMU800_FITTINGS)
        coachEye=(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix);
      #endif
      #ifdef USE_INSTANCING
        coachCoord=(instanceMatrix*vec4(transformed,1.)).xyz;
      #else
        coachCoord=transformed;
      #endif
    `);
    shader.fragmentShader=`
      varying vec3 coachCoord;
      #if defined(SALOON_AISLE) || defined(EMU800_FITTINGS)
        varying vec3 coachEye;
      #endif
      uniform sampler2D windowLight;
      uniform vec3 beamSlope, beamColor;
      uniform float daylight,coachWidth,bench,coachLength,coachDetail;
      uniform vec3 passingLight;
    `+shader.fragmentShader.replace('#include <output_fragment>',`
      // Each material has baked overhead lighting. Direct light only reaches
      // interior surfaces whose path to the sky clears a window reveal.
      float gap=max(0.,abs(beamSlope.x)-coachCoord.x*sign(beamSlope.x));
      vec2 hit=coachCoord.zy+beamSlope.zy*gap;
      vec2 uvWin=vec2(.5+hit.x/coachLength,hit.y/2.56);
      float sky=texture2D(windowLight,uvWin).r*smoothstep(.0,.25,gap);
      float x=abs(coachCoord.x),y=coachCoord.y;
      float edge=smoothstep(coachWidth-.48,coachWidth,x);
      float ambient=.79+.10*daylight-.27*(1.-daylight)*(1.-smoothstep(.68,2.37,y));
      // Occlusion along the wall plinths, under the overhead shelf and below
      // the sill. Cool diffuse fill comes from the uncovered parts of the sky.
      ambient*=1.-.23*edge*(1.-smoothstep(.03,.27,abs(y-.89)));
      float portal=1.-smoothstep(.64,1.22,abs(y-1.38));
      float passing=0.,canopy=1.;
      if(coachDetail>.5){
        passing=passingLight.x*(.5+.5*cos(coachCoord.z*.58+passingLight.y));
        canopy-=passingLight.z*(.5+.5*cos(1.36*coachCoord.z+passingLight.y));
      }
      ambient+=portal*.13*passing;
      sky*=canopy;
      float luggage=1.-smoothstep(.0,.31,abs(y-1.93));
      float floorContact=1.-smoothstep(.0,.27,y);
      ambient*=1.-edge*(.26*luggage+.26*floorContact);
      // Shadow where the cushion meets the backrest. Leave the leading
      // edge of the seat exposed to the cooler reflected window light.
      float seat=bench*(1.-smoothstep(.04,.135,abs(y-.46)))*smoothstep(.73,.84,x);
      seat*=1.-smoothstep(.13,.33,dot(outgoingLight,vec3(.3,.6,.1)));
      ambient*=1.-.50*seat*smoothstep(.83,1.12,x);
      float windowSide=1.-smoothstep(.04,.69,abs(y-1.42));
      vec3 reflected=vec3(.018,.033,.041)*daylight*windowSide*(1.-edge);
      outgoingLight=outgoingLight*(ambient+beamColor*sky)+reflected;
      outgoingLight*=mix(vec3(.98,.94,.895),vec3(.95,.992,1.04),daylight);
      #ifndef EMU800_CLOTH
      // Careful satin highlights on handrails, window reveals and seat edges.
      // Geometric derivatives work for both static batches and instances.
      vec3 n=cross(dFdx(coachCoord),dFdy(coachCoord));
      n*=inversesqrt(max(dot(n,n),1.e-20));
      #ifdef FOREST_TIMBER
        // Follow the planks around the car. Fade the grain before aliasing
        // creates a flicker in distant frames, especially on mobile screens.
        float grainAxis=mix(y,coachCoord.x,abs(n.y));
        float phase=grainAxis*292.+sin(3.1*coachCoord.z+grainAxis*23.)*1.8;
        float grain=sin(phase)+.33*sin(phase*2.17);
        float timber=smoothstep(.04,.20,outgoingLight.r-outgoingLight.b);
        outgoingLight*=1.+.1*grain*timber*(1.-smoothstep(.05,.44,fwidth(grainAxis)*52.));
      #endif
      float bevel=abs(n.x)*abs(n.y)+abs(n.x)*abs(n.z);
      float gloss=smoothstep(.04,.45,bevel);
      #ifdef EMU800_FITTINGS
        // A dark rubber handhold should not pick up the same strip of
        // reflected sky as the stainless rails directly above it.
        float bright=smoothstep(.04,.2,diffuseColor.g);
        gloss*=bright;
        if(coachDetail>.5 && bright>0.){
          vec3 reflectedRay=reflect(normalize(coachCoord-coachEye),n);
          float chrome=bright*smoothstep(.046,.085,diffuseColor.b-diffuseColor.r);
          float rim=1.-smoothstep(.035,.26,abs(abs(reflectedRay.x)-.75));
          float ceiling=smoothstep(.3,.85,reflectedRay.y);
          vec3 steelTone=outgoingLight*(.16+.87*ceiling)+vec3(.86,.84,.78)*rim;
          outgoingLight=mix(outgoingLight,steelTone,chrome);
        }
      #endif
      outgoingLight+=vec3(.131,.151,.17)*gloss*(.19+.81*smoothstep(.85,1.11,y))*(.57+.43*daylight);
      // Cool linear glints on stainless steel. Keep the saturated
      // upholstery and signage matt under the same window lighting.
      float steel=1.-smoothstep(.027,.095,abs(outgoingLight.r-outgoingLight.b));
      #ifdef EMU800_FITTINGS
        steel*=bright;
      #endif
      float streak=1.-smoothstep(.02,.215,abs(abs(n.x)-.84));
      outgoingLight+=vec3(.135,.168,.18)*streak*steel*(.4+.6*daylight);
      #endif
      outgoingLight+=vec3(.10,.14,.19)*passing*portal*edge;
      outgoingLight*=1.-.13*(1.-smoothstep(.0,.19,abs(y-.06)))*edge;
      outgoingLight+=seat*vec3(.011,.021,.032)*daylight;
      // A softly lit cove and the rack's darker underside give each wall
      // a vertical falloff, including when the train enters a tunnel.
      if(y>1.81){
        float cove=smoothstep(2.1,2.39,y);
        float strip=1.-smoothstep(.04,.58,abs(x-.78));
        outgoingLight*=1.-.31*luggage*edge-.19*cove*(1.-strip);
        outgoingLight+=cove*strip*vec3(.39,.36,.31);
        float lamp=1.-smoothstep(.04,.22,abs(x-.78));
        outgoingLight+=lamp*cove*vec3(.17,.15,.11);
      }
      #ifdef SALOON_AISLE
        // Mirror the same window stencil around the floor. The view vector
        // is in car space so the reflections stay fixed while looking around.
        vec3 eye=coachEye-coachCoord;
        float ratio=(coachWidth+coachCoord.x*sign(eye.x))/max(.065,abs(eye.x));
        vec2 mirror=vec2(.5+(coachCoord.z-ratio*eye.z)/coachLength,ratio*eye.y/2.56);
        float glint=0.;
        if(coachDetail>.5) glint=texture2D(windowLight,mirror).r*daylight;
        float wear=fract(outgoingLight.g*6.);
        float wash=1.-smoothstep(.025,.32,abs(abs(coachCoord.x-eye.x*2.38/max(.4,eye.y))-.74));
        float underSeat=smoothstep(.50,.91,x);
        #ifdef SHINKANSEN_AISLE
          float aisle=abs(coachCoord.x-.254);
          float shine=1.-smoothstep(.06,.42,aisle);
          outgoingLight*=vec3(.45,.33,.21)*(.41+.59*shine);
          outgoingLight+=vec3(.042,.026,.012)*shine;
        #else
          outgoingLight*=.78-.23*underSeat;
          outgoingLight+=(.046*wash*vec3(1.,.96,.9)+.088*vec3(.65,.92,1.)*glint)*(.79+.29*wear);
          // Glossy floor wax spreads the reflection across the edge of
          // the window reveal. Warm at sunset, silvery in open shade.
          if(coachDetail>1.5){
            vec2 spread=vec2(.105/coachLength,.016);
            float soft=(texture2D(windowLight,mirror+spread).r+texture2D(windowLight,mirror-spread).r)*.5;
            outgoingLight+=soft*canopy*(1.-underSeat)*(.042*beamColor+.017*vec3(.67,.81,.97)*daylight);
          }
        #endif
      #endif
      #include <output_fragment>
    `);
  };
  let attached=false;
  for(const obj of group.children){
    if(!obj.isMesh||obj.material.transparent||!obj.material.isMeshBasicMaterial)continue;
    if(['lit-coach-floor','enoden-timber','enoden-linoleum'].includes(obj.name)){
      // Bake the floor transform into positions for the same coordinate frame.
      obj.updateMatrix();obj.geometry.applyMatrix4(obj.matrix);obj.position.setScalar(0);obj.rotation.set(0,0,0);
      obj.material.defines={SALOON_AISLE:1,...(bullet?{SHINKANSEN_AISLE:1}:{})};
    }else if(!obj.material.vertexColors||obj.position.lengthSq()>0)continue;
    if(!attached){
      attached=true;
      obj.material.addEventListener('dispose',()=>windows.dispose());
    }
    obj.material.extensions={...obj.material.extensions,derivatives:true};
    if(AL&&TRAIN.key!=='dl')obj.material.defines={...obj.material.defines,FOREST_TIMBER:1};
    if(TRAIN.key==='emu800'){
      if(obj.name==='commuter-seat-shells')obj.material.defines={...obj.material.defines,EMU800_CLOTH:1};
      if(obj.name==='emu800-fixtures')obj.material.defines={...obj.material.defines,EMU800_FITTINGS:1};
    }
    obj.material.onBeforeCompile=setup;
  }
  const x=half;
  const previous=layout.updateInterior;
  layout.updateInterior=dt=>{
    previous?.(dt);
    sun.copy(R3.SUNDIR).applyQuaternion(inv.copy(group.quaternion).invert());
    const across=Math.max(.065,Math.abs(sun.x));
    const station=STATIONS[S.next],last=STATIONS[S.next-1];
    const pos=S.pos-(TRAIN.loco||0)-(layout.offset??R3x.tokyoWay?.coachOffset??14);
    const covered=railAtmosphere.inside(pos);
    const platform=Math.min(Math.abs((station?.pos??Infinity)-S.pos),Math.abs((last?.pos??-Infinity)-S.pos));
    const directSun=covered?0:clamp((R3.sun.intensity-.3)*.84,0,1);
    const canopy=1-smooth(36,135,platform);
    const level=directSun*clamp((across-.06)*1.85,0,1)*(1-.68*canopy);
    const motion=!reduceMotion.matches&&!S.express;
    uniforms.coachDetail.value=window.railFX?.level??1;
    uniforms.passingLight.value.set(motion&&covered?.42:0,motion?(pos*.58)%(Math.PI*2):0,motion?.28+.18*canopy:0);
    power.value=directSun;
    direct.set(R3.sun.color.r,R3.sun.color.g,R3.sun.color.b).multiplyScalar(level*1.23);
    sun.set(sun.x<0?-x:x,Math.max(0,sun.y)/across*group.scale.x/group.scale.y,sun.z/across*group.scale.x/group.scale.z);
  };
}
