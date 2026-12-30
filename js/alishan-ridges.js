/* Alishan. A stylised relief around the simulated alignment. Keep the
   foreground fixed in world space. Distant layers move only a fraction of
   the camera travel so that no climb can run out of the background. */
'use strict';
function alishanView(s){
  const id=ROUTE.journey?.id||'sunrise';
  const band=(mid,span)=>1-smooth(span*.62,span,Math.abs(s-mid));
  const ridge=(Math.sin(.015*s+1.3)+.54*Math.cos(.029*s-1.2)+.5)*.58;
  const pass=ZHAOPING_PASS===null?0:band(ZHAOPING_PASS,164);
  const big=id==='sunrise'?Math.max(band(1550,340),band(END-530,470),band(END-60,210)):
    id==='mianyue'?band(3430,270):id==='shenmu'?band(END-320,220):
    id==='erwanping'?Math.max(band(3180,255),band(4520,215),band(END-40,330)):0;
  return Math.max(big,pass,smooth(.34,1.06,ridge));
}

function alishanRidges(T,scene,artwork,BLOCK){
  const ranges=[], TAU=Math.PI*2;
  // Periodic detail across the closing seam, with a different horizon
  // for each leg of the line. Only the train-side slopes use terrainH.
  const seed=(ROUTE.elev0||0)*.013;
  const relief=(a,layer)=>{
    const k=layer*1.82+seed;
    const fold=Math.sin(3*a+k)+.58*Math.sin(7*a-k)+.32*Math.cos(17*a+k*7);
    const gully=Math.abs(Math.sin(12*a+fold+layer))+.37*Math.abs(Math.cos(35*a+k));
    const pine=.006*Math.sin(107*a+k)+.002*Math.sin(216*a-k)+.005*(rnd(Math.round(a*169+layer*194)%1062)-.5);
    // A middle range screens the return leg of a switchback. Its saddles
    // must sit above the graded line on the opposite side of the ravine.
    if(layer===2)return .169+fold*.028-gully*.018+pine;
    return [.223,.18,.169,.092][layer]+fold*.047-gully*.034+pine;
  };

  const air={value:new T.Color()},dawn={value:0},sunrise={value:0};
  for(let layer=0;layer<4;layer++){
    const radius=[7200,4350,795,538][layer];
    const pos=[],tints=[],idx=[],uv=[];
    const segments=BLOCK?200:848,rows=BLOCK?3:5;
    const deep=new T.Color([0x5e96b8,0x396b89,0x19546c,0x164947][layer]);
    const haze=new T.Color(0xd5e4e9);
    const paint=new T.Color();
    for(let i=0;i<=segments;i++){
      const a=TAU*i/segments, dx=Math.sin(a),dz=-Math.cos(a);
      const summit=relief(a,layer);
      for(let j=0;j<=rows;j++){
        const t=j/rows;
        const side=a+.021*t*Math.sin(6*a+layer);
        const face=.51+.49*Math.cos(29*side+layer+.63*Math.sin(89*side));
        const r=radius*(1-.25*t+.038*Math.sin(8*a+layer)+.029*face);
        let y=summit-t*(.35+layer*.04)+.041*Math.sin(t*Math.PI)*(face-.32);
        if(BLOCK)y=Math.round(y*53)/53;
        pos.push(dx*r,y*radius,dz*r);
        uv.push((i/segments)*[28,24,21,18][layer],y*4.1);
        const valley=smooth(.008,.21,summit-y);
        paint.copy(deep).multiplyScalar(.67+.48*face+.19*rnd(i%segments+j*3));
        paint.lerp(haze,(.1-layer*.032)+valley*(.47-.09*layer));
        // The sun catches the east-facing shoulders above the cloud deck.
        const rim=Math.exp(-11*t)*(.22+.78*face);
        tints.push(paint.r+.036*rim,paint.g+.048*rim,paint.b+.039*rim);
        if(i&&j){
          const v=i*(rows+1)+j,prev=v-rows-1;
          idx.push(prev-1,v-1,v,prev-1,v,prev);
        }
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(tints,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
    const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false});
    if(!BLOCK){
      // Sample the cloud noise as valley-wide light and shadow. The old
      // forest texture repeated across the sky in regular horizontal rows.
      material.onBeforeCompile=shader=>{
        Object.assign(shader.uniforms,{mistTint:air,warm:sunrise,foldMap:{value:noise}});
        shader.vertexShader='varying vec3 ridge; varying vec2 ridgeUV;\n'+shader.vertexShader.replace(
          '#include <begin_vertex>','#include <begin_vertex>\nridge=position; ridgeUV=uv;');
        shader.fragmentShader='varying vec3 ridge; varying vec2 ridgeUV; uniform sampler2D foldMap; uniform vec3 mistTint; uniform float warm;\n'+
          shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          vec3 direction=normalize(ridge);
          vec2 uv=ridgeUV+direction.y*vec2(.49,1.7);
          vec2 fold=texture2D(foldMap,uv).rg;
          float treetops=texture2D(foldMap,uv*6.+vec2(.097*fold.r,direction.y*5.)).r;
          float east=pow(max(.0,dot(direction.xz,vec2(-.62,-.78))),5.);
          float ridgeFog=1.-smoothstep(.0,.091,abs(direction.y-.032+treetops*.045));
          float light=smoothstep(.19,.8,fold.r*.86+fold.g*.14);
          diffuseColor.rgb*=mix(vec3(.61,.74,.86),vec3(1.18,1.12,1.),light)*(.88+.24*treetops);
          diffuseColor.rgb=mix(diffuseColor.rgb,mistTint,.16*ridgeFog*(1.34-fold.g));
          diffuseColor.rgb+=vec3(.24,.082,.022)*east*warm*(.42+treetops+ridgeFog*.9);
        `);
      };
    }
    const mesh=new T.Mesh(g,material);
    mesh.name='Alishan ridge '+layer;
    scene.add(mesh);ranges.push(mesh);
  }

  // Corrugated banks of cloud over the valley. Their sunlit rims and
  // shaded troughs are a single low-resolution surface, not particle sprites.
  // Tileable value noise. Its two channels hold density and soft rim light.
  // It costs two texture reads at render time, even on long main-line legs.
  const size=256,samples=new Float32Array(size*size);
  for(let octave=0;octave<6;octave++){
    const grid=4<<octave;
    const values=Float32Array.from({length:grid*grid},(_,i)=>rnd(i*13+grid*273));
    const sample=(x,y)=>values[(y%grid)*grid+x%grid];
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const u=x*grid/size,v=y*grid/size,i=Math.floor(u),j=Math.floor(v);
      const wx=smooth(0,1,u-i),wy=smooth(0,1,v-j);
      const a=sample(i,j)*(1-wx)+sample(i+1,j)*wx;
      const b=sample(i,j+1)*(1-wx)+sample(i+1,j+1)*wx;
      samples[y*size+x]+=(a*(1-wy)+b*wy)*(.4*Math.pow(.61,octave));
    }
  }
  const pixels=new Uint8Array(samples.length*4);
  for(let i=0;i<samples.length;i++){
    pixels[4*i]=samples[i]*255;
    pixels[4*i+1]=clamp(.5+5*(samples[i]-samples[(i+size*2+1)%samples.length]),0,1)*255;
    pixels[4*i+3]=255;
  }
  const noise=new T.DataTexture(pixels,size,size,T.RGBAFormat);
  noise.wrapS=noise.wrapT=T.RepeatWrapping;
  noise.generateMipmaps=true;noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearMipmapLinearFilter;noise.needsUpdate=true;
  const cols=BLOCK?108:244, rows=BLOCK?10:27;
  const p=[],uv=[],tri=[];
  for(let i=0;i<=cols;i++){
    const a=i/cols*TAU,dx=Math.sin(a),dz=-Math.cos(a);
    for(let j=0;j<=rows;j++){
      const t=j/rows, r=105+3190*t*t, x=r*dx,z=r*dz;
      const roll=Math.sin(x*.008+seed)*Math.cos(z*.009)+.6*Math.sin(z*.019+x*.012);
      p.push(x,-75+roll*12+25*t,z);
      uv.push(x/375,z/375);
      if(i&&j){
        const k=i*(rows+1)+j,v=k-rows-1;
        tri.push(v-1,k-1,k,v-1,k,v);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(tri);
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,depthWrite:false,
    uniforms:{cloudMap:{value:noise},tint:{value:new T.Color()},mixLight:{value:0},drift:{value:0}},
    vertexShader:`varying vec2 coord;
      void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`uniform sampler2D cloudMap;
      uniform vec3 tint;
      uniform float drift,mixLight;
      varying vec2 coord;
      void main(){
        vec2 a=texture2D(cloudMap,coord*.53+vec2(drift,.04)).rg;
        vec2 b=texture2D(cloudMap,coord*1.44+vec2(drift*1.3,a.r*.12)).rg;
        vec2 c=texture2D(cloudMap,coord*3.8+vec2(drift*1.8,b.r*.21)).rg;
        float density=smoothstep(.26,.69,.57*a.r+.3*b.r+.13*c.r);
        float rim=.56*a.g+.29*b.g+.15*c.g;
        vec3 col=mix(vec3(.17,.32,.50),vec3(1.,.99,.99),.68*density+.32*rim);
        col*=tint;
        col+=mixLight*vec3(.45,.165,.052)*rim*density;
        float fade=smoothstep(.30,1.18,length(coord))*(1.-smoothstep(5.7,8.3,length(coord)));
        gl_FragColor=vec4(col,fade*(.27+.7*density));
        #include <encodings_fragment>
      }`
  });
  const cloud=new T.Mesh(g,material);
  cloud.name='Alishan cloud banks';scene.add(cloud);
  const high=(!ROUTE.journey||ROUTE.elev0>850);
  return {
    // Turn the uphill edge away behind the last row of cedars. A bank rising
    // all the way out to 700 m used to span the valley on sharp switchbacks.
    slope(th,d){
      const fall=smooth(76,210,d);
      return th*(1-fall)-fall*(31+d*.28);
    },
    // Ground follows the same mesh as the train, so roots, abutments and the
    // switchbacks stay put. Atmospheric perspective hides distant repetition.
    ground(mat){
      if(BLOCK)return;
      mat.onBeforeCompile=shader=>{
        Object.assign(shader.uniforms,{mistTint:air,shadeMap:{value:noise},warm:sunrise,blueHour:dawn});
        const coords='varying vec3 slope; varying float bankDistance;\n';
        shader.vertexShader=coords+shader.vertexShader.replace(
          '#include <project_vertex>','#include <project_vertex>\nslope=position; bankDistance=length(mvPosition.xyz);');
        shader.fragmentShader=coords+'uniform sampler2D shadeMap; uniform vec3 mistTint; uniform float warm,blueHour;\n'+
          shader.fragmentShader.replace('#include <output_fragment>',`
            float farBank=smoothstep(63.,525.,bankDistance);
            vec2 patchUV=slope.xz*.018+slope.y*vec2(.004,.007);
            vec2 fine=texture2D(shadeMap,patchUV).rg;
            vec2 grove=texture2D(shadeMap,patchUV*.148).rg;
            float sunlit=smoothstep(.32,.71,fine.x*.54+grove.x*.46);
            float pockets=smoothstep(.35,.59,grove.y*.72+fine.y*.28);
            outgoingLight*=mix(vec3(.53,.68,.82),vec3(1.34,1.14,.79),sunlit);
            outgoingLight+=diffuseColor.rgb*vec3(.12,.19,.39)*blueHour;
            outgoingLight+=diffuseColor.rgb*vec3(.69,.36,.10)*sunlit*warm;
            float haze=farBank*(.04+.08*pockets+.07*grove.x);
            vec3 reflected=mistTint*vec3(.42,.62,.89);
            outgoingLight=mix(outgoingLight,reflected,haze);
            #include <output_fragment>
          `).replace('#include <fog_fragment>',`
            #ifdef USE_FOG
              // Keep relief in the distant hillside during daybreak. In
              // actual mist, preserve the dense fog's shorter sightline.
              float fog=smoothstep(fogNear,fogFar,vFogDepth);
              float thickAir=1.-smoothstep(270.,520.,fogFar);
              float scatter=mix(.3+.18*pockets+.18*fine.y,1.,thickAir);
              gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fog*scatter);
            #endif
          `);
      };
    },
    light(L){
      const mist=ENV.key==='mist';
      const rising=ENV.key==='dawn',k=rising?dawnK():0;
      dawn.value=rising?1-k:0;
      sunrise.value=rising?smooth(.1,.8,k):0;
      air.value.setHex(L.fog[0]);
      if(rising){
        // Under the canopy, skylight arrives before the direct sun reaches
        // the track. Bring the shaded side of the timber out of solid black.
        R3.hemi.color.lerp(new T.Color(0x99b4e1),.57*(1-k));
        R3.hemi.groundColor.lerp(new T.Color(0x656077),.58*(1-k));
        R3.hemi.intensity+=.14*(1-k);
        R3.scene.fog.near=26+52*k;
        R3.scene.fog.far=790+880*k;
      }
      for(const [i,m] of ranges.entries()){
        m.visible=!mist;
        m.material.color.setHex(L.mt);
        if(rising){
          m.material.color.lerp(new T.Color(0xffc697),(.07+.33*k)*(1-i*.15));
          m.material.color.b+=.15;
        }
      }
      cloud.visible=high&&!mist;
      material.uniforms.mixLight.value=ENV.key==='dawn'?dawnK():0;
      material.uniforms.tint.value.setHex(L.sea??0xe9f3fe);
    },
    move(f,t){
      for(const [i,mesh] of ranges.entries()){
        const y=(i+1)*.16;
        mesh.position.set(f.x-28*Math.sin(f.z*.001+i),f.y*(1-y*.10),f.z+73*Math.sin(f.z*.00083+i));
      }
      material.uniforms.drift.value=t*.0008;
      cloud.position.set(f.x,f.y,f.z);
    }
  };
}
