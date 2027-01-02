/* Glass, light and air pressure share the simulation's position and clock.
   No extra render pass, network texture, audio file or physics input. */
'use strict';
const railAtmosphere=(()=>{
  function inside(s){
    if(THSR)return !!R3x.highSpeed?.inside(s);
    if(HANEDA)return airportTunnel(s);
    if(PINGXI||SHENAO||isYilan||traNetwork||AL&&ROUTE.journey)return railTunnel(s);
    if(AP)return s>=4580;
    return !!(ROUTE.metro&&R3x.tubes?.some(([a,b])=>s>=a&&s<=b));
  }
  // The car body creates a sustained rush. Pressure changes sign behind the nose
  // and again at the tail. A platform separating the tracks reduces both effects.
  const gust={level:0,pulse:0,pan:0,hz:400};
  function passing(){
    gust.level=gust.pulse=gust.pan=0;
    if(!R3||S.phase!=='run'||!R3.LIVERY)return gust;
    const pos=S.pos-(S.passenger?14:0);
    const car=R3.LIVERY.len;
    const measure=(train,overtaking=false)=>{
      const length=car*train.cars.length;
      const nose=(pos-train.front)*(overtaking?-1:1),tail=nose-length;
      if(nose< -80||tail>80)return;
      const speed=Math.abs(S.v+(overtaking?-train.v:train.v));
      const separation=overtaking?passLat(pos):loopLat(pos);
      if(Math.abs(separation)<2||speed<1)return;
      const side=Math.sign(separation), k=Math.min(1,speed/54)*Math.min(1,4.2/Math.abs(separation));
      const edgeDistance=Math.max(0,-nose,tail), phase=nose*Math.PI*2/car;
      const body=1/(1+(edgeDistance/13)**2);
      const level=body*k*(.84+.1*Math.cos(phase)+.06*Math.cos(phase*2));
      if(level<=gust.level)return;
      const front=Math.max(4.5,speed*.17);
      const impulse=d=>Math.abs(d)>4*front?0:Math.sin(1.9*d/front)/(1+(d/front)**2);
      gust.level=level;
      gust.pulse=(impulse(nose)-.74*impulse(tail))*side*k*k;
      gust.pan=side*.74*(S.passenger?Math.cos(S.lookNow):1);
      gust.hz=(390+Math.min(speed,200)*7)*(1+.27*Math.tanh((length*.5-nose)/Math.max(1,length*.35)));
    };
    for(const tr of R3.streams)measure(tr);
    for(const tr of R3.meets)if(tr.state!=='gone')measure(tr);
    if(R3.overtake?.state==='go')measure(R3.overtake,true);
    return gust;
  }

  // Paint lit panes on the same UVs as each building, keeping the walls dark.
  function pane(ctx,x,y,w,h,seed){
    const warmth=rnd(seed);
    if(warmth<.36)return;
    const shade=ctx.createLinearGradient(0,y,0,y+h);
    shade.addColorStop(0,warmth>.84?'#c5e5ff':'#ffedbe');
    shade.addColorStop(1,warmth>.84?'#52698c':'#bb733f');
    ctx.fillStyle=shade;ctx.fillRect(x,y,w,h);
    ctx.fillStyle='#100f1566';ctx.fillRect(x+w*.51,y,Math.max(1,w*.036),h);
    ctx.fillRect(x,y+h*.73,w,h*.27);
    if(warmth<.65)ctx.fillRect(x,y,w*.29,h);
  }
  function cityLights(M,city){
    const map=M.wall.emissiveMap,ctx=map.image.getContext('2d');
    ctx.fillStyle='#000';ctx.fillRect(0,0,256,128);
    for(let i=0;i<3;i++)pane(ctx,20+i*80,40,44,36,163+i);
    map.needsUpdate=true;
    if(city){
      const canvas=document.createElement('canvas');canvas.width=128;canvas.height=256;
      const c=canvas.getContext('2d');c.fillStyle='#000';c.fillRect(0,0,128,256);
      for(let i=0;i<8;i++)for(let j=0;j<4;j++)pane(c,j*32+5,i*32+6,23,15,42+i*4+j);
      city.emissiveMap=new THREE.CanvasTexture(canvas);
      city.emissiveMap.encoding=THREE.sRGBEncoding;
      city.needsUpdate=true;
    }
  }
  // Update the tunnel transition before positioning headlamps and building
  // the scenic consist. A paused seek may render just one frame.
  function exposure(dt){
    const {M,head}=R3,city=R3x.highSpeed?.city;
    const pos=S.pos-(S.passenger?14:0),under=inside(pos);
    const night=ENV.key==='night'?1:ENV.key==='dusk'?.46:ENV.key==='golden'?.15:ENV.night?1-dawnK():0;
    const light=R3.atmosphere??={shade:+under,eye:+under,pos,lights:false};
    if(!light.lights&&night>0){
      cityLights(M,city);
      light.lights=true;
    }
    if(light.lights){
      M.wall.emissive.setScalar(.68*night);
      M.win.emissive.setHex(0xffd298).multiplyScalar(night*.89);
      if(city)city.emissive.setScalar(night*.71);
    }
    // Time-dependent adaptation within the physical portal. Reset on a jump,
    // so a seek from daylight to the middle of a tunnel doesn't flash white.
    const jump=pos<light.pos-3||pos>light.pos+90||(!dt&&Math.abs(pos-light.pos)>1)
      ||S.express&&Math.abs(pos-light.pos)>60;
    light.pos=pos;light.under=under;light.night=night;
    light.shade+=(+under-light.shade)*(jump?1:1-Math.exp(-dt*(under?3.8:2.4)));
    const shade=light.shade;
    // The pupil opens gradually inside the bore and takes less time to
    // settle on leaving it. On a seek, both references reset together.
    light.eye+=(shade-light.eye)*(jump?1:1-Math.exp(-dt*(under?.84:1.66)));
    const tunnel=isYilan||traNetwork||AL&&routeTubes?.length;
    if(THSR||AP||ROUTE.metro||tunnel){
      const dawn=ENV.key==='first'||ENV.key==='dawn',showers=ENV.key==='showers';
      const sky=dawn?LOOKS.dawn0:showers?(AL?LOOKS.clear:LOOKS.morning):LOOKS[ENV.key];
      const end=dawn?LOOKS.dawn1:showers?LOOKS.rain:sky;
      const mix=dawn?dawnK():showers?cloudCover(S.t):0;
      const outside=sky.head+(end.head-sky.head)*mix;
      head.intensity=outside+(2.23-outside)*shade;
      if(THSR||AP||tunnel){
        const sun=sky.sunI+(end.sunI-sky.sunI)*mix;
        R3.sun.intensity=sun*(1-(tunnel?1:.91)*shade);
        if(THSR||tunnel){
          let platform=0;
          if(shade>.001)for(const st of STATIONS){
            const from=pos-st.pos;
            platform=Math.max(platform,smooth(-PL-53,-PL+3,from)*(1-smooth(28,84,from)));
          }
          const ambient=tunnel?.55+.87*platform:.48+.38*platform;
          const base=sky.hI+(end.hI-sky.hI)*mix;
          R3.hemi.intensity=base+(ambient-base)*shade;
        }
      }
    }
    return shade;
  }
  function tick(){
    const {cam,atmosphere:{under,night,shade}}=R3;
    if(under)R3.glare.visible=false;
    const car=R3.carriage;
    if(S.passenger&&car?.group.visible)car.glass?.(Math.max(night,shade),rainLevel()*(1-shade));
    if(S.film||reduceMotion.matches)return;
    const gust=passing();
    if(Math.abs(gust.pulse)>.0001){
      const shift=gust.pulse*(S.passenger?.72:1);
      cam.translateX(shift*.014);
      cam.rotateZ(shift*.0042);
    }
  }

  // Cache one shaded drop and stretch it for gravity and the airstream.
  let bead;
  function makeBead(){
    const c=document.createElement('canvas');c.width=c.height=32;
    const g=c.getContext('2d'),t=g.createRadialGradient(12,10,0,16,16,15);
    t.addColorStop(0,'#e4f1f95c');t.addColorStop(.54,'#95b6cc26');t.addColorStop(.85,'#10263273');t.addColorStop(1,'#061a2200');
    g.fillStyle=t;g.fillRect(0,0,32,32);
    g.beginPath();g.arc(11,9,3,0,7);g.fillStyle='#fff9';g.fill();
    g.beginPath();g.arc(16,15,10,.36,1.38);g.strokeStyle='#e8f9ffc2';g.lineWidth=2.2;g.stroke();
    return c;
  }
  function rain(dt){
    const wet=rainLevel();
    if(!wet||S.film||S.passenger||!W||!H||inside(S.pos))return;
    if(S.paused||S.coachHold)dt=0;
    if(!bead)bead=makeBead();
    const h=H*(S.tour?.935:.708),scale=Math.max(.85,Math.min(1.5,W/1000));
    const quiet=reduceMotion.matches, single=W/H<1.3;
    const pivots=single?[W*.5]:[W*.27,W*.72];
    const len=Math.min(W*(single?.46:.29),h*.89);
    const speed=S.express?zeroTrain.sensorySpeed():S.v;
    const eco=window.railFX?.level===0;
    const rate=wet*(35+speed*2.8)*dt*scale*(eco?.5:1);
    for(let i=rate+Math.random();i>=1;i--){
      const size=(1+Math.random()**2*3.5)*scale;
      DROPS.push({x:W*(.055+.89*Math.random()),y:h*(.052+.948*Math.random()),r:size,vy:0,life:1.4+6*Math.random()});
    }
    WIPE.ph+=dt*2*Math.PI/(4.65-1.85*wet-Math.min(.44,S.v*.008));
    const a=quiet?Math.PI-.095:wiperAngle(WIPE.ph)-.095+.04*(1-Math.cos(WIPE.ph));
    const lo=Math.min(WIPE.a[0],a),hi=Math.max(WIPE.a[0],a);
    let count=0;
    fctx.save();
    const inset=Math.min(W*.05,H*.145);
    fctx.beginPath();fctx.rect(inset,H*.045,W-2*inset,h-H*.044);fctx.clip();
    for(const d of DROPS){
      d.life-=dt;
      if(!quiet){
        if(d.r>2.8*scale)d.vy+=dt*24;
        d.y+=dt*d.vy;
        d.x+=dt*speed*.15*(d.x/W-.5);
      }
      if(d.y>h||d.life<=0||Math.abs(d.x-W*.5)>W*.47)continue;
      let wiped=false;
      for(const x of pivots){
        const dx=d.x-x,dy=h-d.y,dist=Math.hypot(dx,dy);
        if(dist>len||dist<len*.28)continue;
        const angle=Math.atan2(dy,dx);
        if(angle>lo-.012&&angle<hi+.012){wiped=true;break;}
      }
      if(wiped)continue;
      const r=d.r,ry=r*(1+Math.min(.9,d.vy*.017));
      fctx.drawImage(bead,d.x-r,d.y-ry,r*2,ry*2);
      DROPS[count++]=d;
    }
    DROPS.length=Math.min(count,eco?(W<700?120:250):(W<700?240:510));
    WIPE.a[0]=WIPE.a[1]=a;
    fctx.lineCap='round';
    for(const x of pivots){
      fctx.save();fctx.translate(x,h);fctx.rotate(-a);
      const line=(x0,y0,x1,y1,w,color)=>{
        fctx.beginPath();fctx.moveTo(x0*len,y0);fctx.lineTo(x1*len,y1);fctx.strokeStyle=color;fctx.lineWidth=w*scale;fctx.stroke();
      };
      line(0,0,.56,2,4.2,'#111c24');line(.28,0,1,0,5,'#151d23');
      line(.32,-1,.95,-1,1.05,'#72828b');
      line(.4,-1,.58,-5,2.2,'#18242a');line(.58,-5,.77,-1,2.2,'#18242a');
      fctx.restore();
    }
    fctx.restore();
  }
  // Work in the sky dome's linear colour, before the display transform.
  // The panorama, skyline, headlands and route-specific cloud layer stay
  // intact. A single world-space source lines up with the rail reflections.
  function skylight(T,sky){
    const marker='#include <encodings_fragment>';
    if(!sky.fragmentShader.includes(marker))return;
    sky.uniforms.skyLight={value:new T.Vector4()};
    sky.fragmentShader='uniform vec4 skyLight;\n'+sky.fragmentShader.replace(marker,`
      vec3 sight=normalize(vW);
      float lift=smoothstep(.04,.20,sight.y);
      float source=max(0.,dot(sight,sunDir));
      float front=source*source;
      front*=front;
      if(skyLight.x>.001){
        // Clear air above the horizon, warmer Mie scattering towards the
        // light. Bright cloud tops retain their texture on the way to white.
        vec3 hue=mix(vec3(1.,.91,.74),vec3(1.,.49,.18),skyLight.y);
        float body=dot(gl_FragColor.rgb,vec3(.27,.63,.10));
        float edge=4.*body*(1.-clamp(body,0.,1.));
        vec3 rays=hue*(.089+.052*edge+.086*skyLight.y)*front;
        float blue=lift*(1.-front)*max(0.,1.-body);
        gl_FragColor.rgb*=1.-skyLight.x*blue*vec3(.19,.117,.031);
        gl_FragColor.rgb+=rays*skyLight.x*smoothstep(.022,.112,sight.y);
      }
      if(skyLight.z>.001){
        // Soft horizon bounce below a cooler zenith. Light comes from
        // behind patchy clouds, never from a camera-facing flare sprite.
        float bank=smoothstep(.007,.062,gl_FragColor.b);
        float cover=1.-smoothstep(.006,.027,gl_FragColor.r);
        vec3 silver=vec3(.49,.69,1.);
        gl_FragColor.rgb+=vec3(.005,.008,.012)*(1.-lift)*skyLight.z*bank;
        float r=length(sight-sunDir);
        if(r<.36){
          float halo=.039/(1.+r*r*216.)+.13/(1.+r*r*2780.);
          halo*=1.-smoothstep(.19,.36,r);
          float disc=1.-smoothstep(.0091-skyLight.w,.0091+skyLight.w,r);
          gl_FragColor.rgb+=skyLight.z*(silver*halo*(.5+.5*cover)
            +vec3(.98,.97,.89)*disc*(.19+.81*cover));
        }
      }
      #include <encodings_fragment>
    `);
  }

  // The headlamp throw follows track direction, not the camera. Light
  // grazes the polished crowns in front of the nose. Echo a passing train's
  // beam on its own running line, including while looking through a window.
  function crownReflection(material,beam){
    const previous=material.onBeforeCompile;
    const key=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>key+'-rail-beam';
    material.onBeforeCompile=function(shader,renderer){
      previous.call(this,shader,renderer);
      Object.assign(shader.uniforms,beam);
      shader.fragmentShader=`
        uniform vec3 headAxis,headTone;
        uniform vec4 headOrigin,meetingOrigin;
        float reflectedBeam(vec3 delta,vec3 axis){
          float run=dot(delta,axis);
          if(run<=.8 || run>=121.) return 0.;
          vec3 offset=delta-axis*run;
          float crossTrack=length(offset);
          float reach=smoothstep(.8,7.,run)*(1.-smoothstep(24.,121.,run));
          float spot=1.-smoothstep(.53+run*.022,1.87+run*.051,crossTrack);
          return reach*spot;
        }
      `+shader.fragmentShader.replace('#include <output_fragment>',`
        if(headOrigin.w>0.){
          vec3 lamp=mix(headTone,vec3(.78,.89,1.),.11);
          vec3 lineDir=mat3(viewMatrix)*headAxis;
          vec3 toRail=-vViewPosition-(viewMatrix*vec4(headOrigin.xyz,1.)).xyz;
          float spill=reflectedBeam(toRail,lineDir);
          if(meetingOrigin.w>0.){
            vec3 toOther=-vViewPosition-(viewMatrix*vec4(meetingOrigin.xyz,1.)).xyz;
            spill+=reflectedBeam(toOther,-lineDir)*meetingOrigin.w;
          }
          float rake=clamp(1.-abs(dot(normalize(vViewPosition),normal)),0.,1.);
          outgoingLight+=lamp*spill*headOrigin.w*(.19+.81*rake*rake);
        }
        #include <output_fragment>
      `);
    };
  }

  // The same sky illuminates the rail heads, polished rolling stock and wet
  // ground. Uniform objects stay shared when a consist is built mid-journey.
  function exterior(T,scene,M,sun,dir,wheelPaths=[]){
    const axisX=new T.Vector3(),axisY=new T.Vector3();
    const surfaceDetail={value:1};
    const specular={
      lineSun:{value:dir},lineSky:{value:new T.Color()},lineBeam:{value:new T.Color()},
      lineWet:{value:0},lineOpen:{value:1}
    };
    // A thin film of water reflects most at grazing angles. Use the existing
    // roughness/colour data for the breakup, so the pattern doesn't swim.
    for(const material of [M.steel,M.road,M.asphalt,M.tile,M.tact]){
      const steel=material===M.steel;
      material.customProgramCacheKey=()=>steel?'wheel-path':'wet-paving';
      material.onBeforeCompile=shader=>{
        Object.assign(shader.uniforms,specular);
        shader.uniforms.surfaceDetail=surfaceDetail;
        shader.fragmentShader=`
          uniform vec3 lineSun,lineSky,lineBeam;
          uniform float lineWet,lineOpen,surfaceDetail;
        `+shader.fragmentShader.replace('#include <output_fragment>',`
          vec3 eyeLine=normalize(vViewPosition);
          float grazing=1.-abs(dot(eyeLine,normal));
          float gloss=grazing*grazing;
          vec3 ray=inverseTransformDirection(reflect(-eyeLine,normal),viewMatrix);
          float sheen=max(0.,dot(ray,lineSun));
          float bright=smoothstep(.02,.59,dot(outgoingLight,vec3(.24,.65,.11)));
          vec3 gleam=lineSky*(.32+.68*gloss)+lineBeam*(pow(sheen,18.)+.65*pow(sheen,60.));
          ${steel?`
            float wear=smoothstep(.24,.69,diffuseColor.b);
            vec3 reflection=gleam*(.19+.24*lineWet)*lineOpen;
            outgoingLight+=reflection*(.17+.83*bright)*(.15+.85*wear);
            outgoingLight+=vec3(.013,.021,.038)*gloss*wear;
          `:`
            float film=lineWet*lineOpen*smoothstep(.08,.5,ray.y+grazing*.37);
            float paving=smoothstep(.045,.57,diffuseColor.g);
            // An uneven film collects between dry patches. Work in world
            // coordinates so walking around a puddle changes only its glint.
            if(film>.001 && surfaceDetail>1.5 && vViewPosition.z<138.){
              vec2 p=cameraPosition.xz-(vViewPosition*mat3(viewMatrix)).xz;
              float bend=sin(p.x*1.66+p.y*.87)+.48*sin(p.y*2.5-p.x*3.1);
              float low=sin(p.x*2.16+p.y*.31+bend)+cos(.77*p.y-p.x*.41+bend*.76);
              float basin=smoothstep(-.41,.37,low);
              float nearSurface=1.-smoothstep(46.,138.,vViewPosition.z);
              film*=mix(1.,.31+basin,nearSurface);
              gleam*=1.+nearSurface*basin*.29;
            }
            outgoingLight*=1.-film*.29;
            outgoingLight+=gleam*film*gloss*(.28+.39*bright)*(.46+.54*paving);
          `}
          #include <output_fragment>
        `);
      };
    }

    const beam={
      headOrigin:{value:new T.Vector4()},headAxis:{value:new T.Vector3()},
      meetingOrigin:{value:new T.Vector4()},headTone:{value:new T.Color()}
    };
    for(const surface of [M.steel,...wheelPaths])crownReflection(surface,beam);
    function lightsOnTrack(quality){
      const {head}=R3;
      const own=beam.headOrigin.value,other=beam.meetingOrigin.value;
      own.w=other.w=0;
      if(head.intensity<=0)return;
      const f=fr(S.pos),lat=ROUTE.gauge*.5;
      const wet=specular.lineWet.value*specular.lineOpen.value;
      const power=Math.min(1,head.intensity*.45);
      // Project to rail height. A low, wide lens washes both wheel paths.
      own.set(f.x,f.y+RT,f.z,power*(.25+.17*wet)*(.85+lat*.24));
      beam.headTone.value.copy(head.color);
      const axis=beam.headAxis.value.set(-f.x,-f.y,-f.z);
      const g=fr(S.pos+(AL?13:JP?24:48));
      axis.x+=g.x;axis.y+=g.y;axis.z+=g.z;axis.normalize();
      if(quality===0)return;
      let best=160;
      for(let i=0;i<2;i++)for(const train of i?R3.streams:R3.meets){
        const distance=Math.abs(train.front-S.pos);
        if(distance>=best||!train.cars[0]?.visible)continue;
        const across=loopLat(train.front);
        if(Math.abs(across)<1.9)continue;
        const p=fr(train.front);
        other.set(p.x+across*p.rx,p.y+RT,p.z+across*p.rz,(1-smooth(95,160,distance))*1.32);
        best=distance;
      }
    }

    // Up to three statically positioned lamps are enough to light the near
    // platform. Avoid charging every fragment for all stops on long routes.
    const lamps=Array.from({length:3},()=>{
      const l=new T.PointLight(0xffe9c4,0,36,2);
      scene.add(l);return l;
    });
    const stops=STATIONS.map(st=>{
      const a=platformEntry(st),b=platformEnd(st),x=platformRight(st)?3.7:-3.7;
      return {a,b,points:lamps.map((_,i)=>{
        const f=fr(a+(b-a)*(.13+i*.37));
        return new T.Vector3(f.x+x*f.rx,f.y+PT+2.93,f.z+x*f.rz);
      })};
    });
    let current=null,exposureBase,clear=0,low=0,solar=1,beamPower=0;
    function lightChanged(){
      solar=sun.intensity;
      beamPower=R3.head.intensity;
      exposureBase??=R3.renderer.toneMappingExposure;
      sun.shadow.needsUpdate=true;
    }
    // Restore the weather baseline before each route grades its own lights.
    // Otherwise a local multiplier compounds if the route has no light tick.
    function beginFrame(){
      sun.intensity=solar;
      R3.head.intensity=beamPower;
    }
    function weather(L,wet){
      const elevation=smooth(.08,.46,dir.y);
      clear=smooth(.42,1.14,L.sunI);
      low=1-elevation;
      specular.lineSky.value.setHex(L.hor).multiplyScalar(.76);
      specular.lineBeam.value.setHex(L.sunC).multiplyScalar((1.14-.55*elevation)*smooth(.38,1.12,L.sunI));
      specular.lineWet.value=wet;
      // Skip the entire lighting loop in clear daylight. Keep it compiled
      // through changing showers and sunrise to avoid a shader hitch.
      for(const l of lamps){
        l.visible=L.lamps>0||ENV.key==='showers';
        l.intensity=L.lamps*(AL?.42:.65);
        l.color.setHex(ROUTE.metro||THSR?0xe2eeff:0xffe9c4);
      }
    }
    function align(shade){
      const quality=window.railFX?.level??1;
      surfaceDetail.value=quality;
      const still=reduceMotion.matches||window.railFX?.reduced;
      const {renderer,atmosphere,skyMat}=R3;
      specular.lineOpen.value=1-shade;
      const sky=skyMat.uniforms.skyLight;
      if(sky)sky.value.set(clear,low,ENV.key==='night'?1:0,clamp(1/Math.max(1,cv.height),.00045,.003));
      // A softly moving cloud bank cools the sunlit patches along the
      // right of way. Work in kilometre-scale space to avoid pulsing at
      // speed. Tunnel and station lighting take precedence on covered lines.
      const canMove=!still&&!S.express;
      const p=S.pos*.0037+(canMove?S.t*.015:0);
      const sunbreak=canMove?smooth(-.84,.96,Math.sin(p)+.48*Math.sin(p*2.57+.72)):.55;
      const daylight=clear*(1-shade);
      const lightFactor=1+daylight*(.24*sunbreak-.092);
      sun.intensity*=lightFactor;
      const transition=still?0:(atmosphere.eye-shade)*.32*(1-atmosphere.night);
      const terminal=AP?.38*smooth(4570,4660,S.pos):0;
      renderer.toneMappingExposure=exposureBase*(1-terminal)*(1+transition
        +.035*shade+.062*atmosphere.night*(1-shade));
      lightsOnTrack(quality);

      // Only the near, fixed track and scenery can use a cached shadow.
      // Exterior shots and moving consists need their shadow on every frame.
      sun.shadow.autoUpdate=quality>0||S.film||S.passenger||S.express||S.v>16;
      if(!sun.shadow.autoUpdate){
        const refresh=renderer.info.render.frame%2===0||Math.abs((lastShadow??Infinity)-S.pos)>.72;
        if(refresh||sun.shadow.needsUpdate){sun.shadow.needsUpdate=true;lastShadow=S.pos;}
      }
      if(lamps[0].visible){
        let nearest=null,distance=Infinity;
        for(const stop of stops){
          const d=Math.max(stop.a-S.pos,0,S.pos-stop.b);
          if(d<distance){distance=d;nearest=stop;}
        }
        if(nearest&&current!==nearest){
          current=nearest;
          for(let i=0;i<lamps.length;i++)lamps[i].position.copy(current.points[i]);
        }
      }
      // fr() is scratch storage. Re-sample altitude after positioning every
      // moving vehicle. Keep the shadow map over the coach in exterior shots.
      const f=fr(S.pos+(S.film?-11:S.passenger?-14:31));
      const target=sun.target.position.set(f.x,f.y,f.z);
      if(sun.castShadow){
        // Align the light's orthographic projection to its own texel grid.
        // Catenary and roof shadows then stay put during sub-pixel motion.
        axisX.set(dir.z,0,-dir.x).normalize();
        axisY.crossVectors(dir,axisX);
        const step=(sun.shadow.camera.right-sun.shadow.camera.left)/sun.shadow.mapSize.x;
        const x=target.dot(axisX),y=target.dot(axisY);
        target.addScaledVector(axisX,Math.round(x/step)*step-x);
        target.addScaledVector(axisY,Math.round(y/step)*step-y);
      }
      sun.position.copy(target).addScaledVector(dir,200);
      sun.target.updateMatrixWorld();
    }
    let lastShadow;
    return {specular,lamps,weather,align,lightChanged,beginFrame};
  }
  return {inside,passing,exposure,tick,rain,skylight,exterior};
})();
