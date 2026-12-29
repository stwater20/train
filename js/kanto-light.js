// Project a soft, moving sun patch through the actual window pattern. The mask
// is generated once per saloon. No off-screen renderer or extra draw calls.
export function lightSaloon(T,group,layout){
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=128;
  const ctx=canvas.getContext('2d');
  const panes=layout.panes||[];
  if(!panes.length){
    const bullet=TRAIN.key==='n700s';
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
  const uniforms={windowLight:{value:windows},beamSlope:{value:sun},beamColor:{value:direct},daylight:power};
  const setup=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader='varying vec3 coachCoord;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      #ifdef USE_INSTANCING
        coachCoord=(instanceMatrix*vec4(transformed,1.)).xyz;
      #else
        coachCoord=transformed;
      #endif
    `);
    shader.fragmentShader=`
      varying vec3 coachCoord;
      uniform sampler2D windowLight;
      uniform vec3 beamSlope, beamColor;
      uniform float daylight;
    `+shader.fragmentShader.replace('#include <output_fragment>',`
      // Each material has baked overhead lighting. Direct light only reaches
      // interior surfaces whose path to the sky clears a window reveal.
      float gap=max(0.,abs(beamSlope.x)-coachCoord.x*sign(beamSlope.x));
      vec2 hit=coachCoord.zy+beamSlope.zy*gap;
      vec2 uvWin=vec2(.5+hit.x/19.2,hit.y/2.56);
      float sky=texture2D(windowLight,uvWin).r*smoothstep(.0,.25,gap);
      float ambient=1.-.22*(1.-daylight)*(1.-smoothstep(.7,2.3,coachCoord.y));
      outgoingLight*=ambient+beamColor*sky;
      #include <output_fragment>
    `);
  };
  for(const obj of group.children){
    if(!obj.isMesh||obj.material.transparent||!obj.material.isMeshBasicMaterial)continue;
    if(obj.name==='lit-coach-floor'){
      // Bake the floor transform into positions for the same coordinate frame.
      obj.updateMatrix();obj.geometry.applyMatrix4(obj.matrix);obj.position.setScalar(0);obj.rotation.set(0,0,0);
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
