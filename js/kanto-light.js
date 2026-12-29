// Project a soft, moving sun patch through the actual window pattern. The mask
// is generated once per saloon. No off-screen renderer or extra draw calls.
export function lightSaloon(T,group,layout){
  const bullet=TRAIN.key==='n700s',kq=TRAIN.key==='kk2100';
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=128;
  const ctx=canvas.getContext('2d');
  const panes=layout.panes||[];
  if(!panes.length){
    for(let j=bullet?-7:-3;j<=(bullet?7:3);j++){
      panes.push(bullet?[1.04*j,.51,1.009,1.563]:[1.78*j,1.54,.791,1.581]);
    }
  }
  ctx.fillStyle='#fff';ctx.filter='blur(2px)';
  for(const [z,w,sill,top] of panes){
    ctx.beginPath();ctx.roundRect((.5+(z-w/2)/19.2)*1024,sill*50,w*1024/19.2,(top-sill)*50,5);ctx.fill();
  }
  const windows=new T.CanvasTexture(canvas);windows.flipY=false;
  const sun=new T.Vector3(),direct=new T.Vector3(),inv=new T.Quaternion();
  const power={value:0};
  const uniforms={windowLight:{value:windows},beamSlope:{value:sun},beamColor:{value:direct},
    daylight:power,coachWidth:{value:bullet?1.58:1.33},bench:{value:bullet||kq?0:1}};
  const setup=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader=`
      varying vec3 coachCoord;
      #ifdef SALOON_AISLE
        varying vec3 coachEye;
      #endif
    `+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      #ifdef SALOON_AISLE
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
      #ifdef SALOON_AISLE
        varying vec3 coachEye;
      #endif
      uniform sampler2D windowLight;
      uniform vec3 beamSlope, beamColor;
      uniform float daylight,coachWidth,bench;
    `+shader.fragmentShader.replace('#include <output_fragment>',`
      // Each material has baked overhead lighting. Direct light only reaches
      // interior surfaces whose path to the sky clears a window reveal.
      float gap=max(0.,abs(beamSlope.x)-coachCoord.x*sign(beamSlope.x));
      vec2 hit=coachCoord.zy+beamSlope.zy*gap;
      vec2 uvWin=vec2(.5+hit.x/19.2,hit.y/2.56);
      float sky=texture2D(windowLight,uvWin).r*smoothstep(.0,.25,gap);
      float x=abs(coachCoord.x),y=coachCoord.y;
      float edge=smoothstep(coachWidth-.48,coachWidth,x);
      float ambient=1.-.23*(1.-daylight)*(1.-smoothstep(.7,2.3,y));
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
      outgoingLight+=seat*vec3(.011,.021,.032)*daylight;
      // A softly lit cove and the rack's darker underside give each wall
      // a vertical falloff, including when the train enters a tunnel.
      if(y>1.81){
        float cove=smoothstep(2.1,2.39,y);
        float strip=1.-smoothstep(.04,.58,abs(x-.78));
        outgoingLight*=1.-.31*luggage*edge-.19*cove*(1.-strip);
        outgoingLight+=cove*strip*vec3(.38,.33,.26);
      }
      #ifdef SALOON_AISLE
        // Mirror the same window stencil around the floor. The view vector
        // is in car space so the reflections stay fixed while looking around.
        vec3 eye=coachEye-coachCoord;
        float ratio=(coachWidth+coachCoord.x*sign(eye.x))/max(.065,abs(eye.x));
        vec2 mirror=vec2(.5+(coachCoord.z-ratio*eye.z)/19.2,ratio*eye.y/2.56);
        float glint=texture2D(windowLight,mirror).r*daylight;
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
        #endif
      #endif
      #include <output_fragment>
    `);
  };
  for(const obj of group.children){
    if(!obj.isMesh||obj.material.transparent||!obj.material.isMeshBasicMaterial)continue;
    if(obj.name==='lit-coach-floor'){
      // Bake the floor transform into positions for the same coordinate frame.
      obj.updateMatrix();obj.geometry.applyMatrix4(obj.matrix);obj.position.setScalar(0);obj.rotation.set(0,0,0);
      obj.material.defines={SALOON_AISLE:1,...(bullet?{SHINKANSEN_AISLE:1}:{})};
      obj.material.addEventListener('dispose',()=>windows.dispose());
    }else if(!obj.material.vertexColors||obj.position.lengthSq()>0)continue;
    obj.material.onBeforeCompile=setup;
  }
  const x=TRAIN.key==='n700s'?1.58:1.33;
  const previous=layout.updateInterior;
  layout.updateInterior=dt=>{
    previous?.(dt);
    sun.copy(R3.SUNDIR).applyQuaternion(inv.copy(group.quaternion).invert());
    const across=Math.max(.065,Math.abs(sun.x));
    const station=STATIONS[S.next],last=STATIONS[S.next-1];
    const covered=HANEDA&&airportTunnel(S.pos);
    const platform=Math.min(Math.abs((station?.pos??Infinity)-S.pos),Math.abs((last?.pos??-Infinity)-S.pos));
    const directSun=covered?0:clamp((R3.sun.intensity-.3)*.84,0,1);
    const level=directSun*clamp((across-.06)*1.85,0,1)*(.29+.71*smooth(36,135,platform));
    power.value=directSun;
    direct.set(R3.sun.color.r,R3.sun.color.g,R3.sun.color.b).multiplyScalar(level*.79);
    sun.set(sun.x<0?-x:x,Math.max(0,sun.y)/across,sun.z/across);
  };
}
