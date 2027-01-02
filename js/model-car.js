/* Standalone display vehicles. Keep simulator state out of the visitor's page. */
'use strict';
(() => {
  // Same seeded skyline as the game, without starting its simulation clock.
  function skyline(i){
    let x=Math.imul((i|0)^0x9e3779b9,0x85ebca6b);
    x^=x>>>13;x=Math.imul(x,0xc2b2ae35);x^=x>>>16;
    return (x>>>0)/4294967296;
  }

  // This is the normally hidden, coupled end. Keep it recessed inside the
  // bellows. A separate cab is already present on the double-ended E200.
  function gangway(T,tex,vehicle,key,bullet){
    const power=key==='ppush';
    const door=bullet?{y:1.99,z:vehicle.userData.center+.125,width:1.46,height:2.34}:
      power?{y:2.33,z:vehicle.userData.center-.26,width:1.19,height:2.27}:
      vehicle.userData.gangway;
    if(!door)return;
    const map=tex(144,240,x=>{
      function panel(color,a,b,w,h,r=0){
        x.fillStyle=color;x.beginPath();x.roundRect(a,b,w,h,r);x.fill();
      }
      const metal=x.createLinearGradient(0,0,144,0);
      ['#505d62','#b4bec1','#737f83','#a5acaa','#434e54'].forEach((c,i)=>metal.addColorStop(i/4,c));
      panel('#161f24',0,0,144,240);
      panel(metal,9,4,126,232,9);
      panel('#10191e',13,9,118,222,7);
      panel('#475359',19,13,106,213,5);
      panel(metal,25,18,94,207,4);
      panel('#273239',36,36,72,86,8);
      panel('#151f25',39,39,66,80,6);
      panel('#2a414c',42,41,60,46,3);
      panel('#6f8488',42,92,60,2);
      panel('#192126',95,128,16,25,3);
      panel('#d0d6d6',100,132,6,18,2);
      for(const a of [10,130])for(let b=24;b<220;b+=26)panel('#242c31',a,b,4,4,2);
      for(const a of [20,123])panel('#5b666a',a,13,1,210);
      for(let b=229;b<240;b+=3)panel('#929d9e',18,b,108,1);
    });
    const plate=new T.Mesh(new T.PlaneGeometry(door.width,door.height),
      new T.MeshStandardMaterial({map,metalness:.23,roughness:.51}));
    plate.name='gangway';
    plate.position.set(0,door.y,door.z+.005);
    vehicle.add(plate);
  }

  // Conform a shallow lens and a turned metal retaining ring to the actual
  // cab surface. Mapping each sample through the triangles also works on
  // the sloping 700T windscreen and on both N700 shoulder fairings.
  function lenses(T,mesh,lampPower){
    const {index,attributes:{uv,position,normal}}=mesh.geometry;
    const {lamps,width,height}=mesh.userData.optics;
    const pts=[],coords=[],tri=[];
    function sample(u,v,lift){
      if(mesh.geometry.type==='PlaneGeometry')return cabPoint(T,mesh.geometry,u,v,lift).toArray();
      for(let i=0;i<index.count;i+=3){
        const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
        const x=uv.getX(a),y=uv.getY(a),dx=uv.getX(b)-x,dy=uv.getY(b)-y;
        const ex=uv.getX(c)-x,ey=uv.getY(c)-y,det=dx*ey-dy*ex;
        if(Math.abs(det)<1e-9)continue;
        const f=((u-x)*ey-(v-y)*ex)/det,g=((v-y)*dx-(u-x)*dy)/det;
        if(f<-.0001||g<-.0001||f+g>1.0001)continue;
        const value=(p,k)=>(1-f-g)*p[k](a)+f*p[k](b)+g*p[k](c);
        return ['getX','getY','getZ'].map(k=>value(position,k)+lift*value(normal,k));
      }
    }
    for(const [x,y,r,red] of lamps){
      if(red)continue;
      const start=pts.length/3;
      // A free-standing lamp uses the whole disc for the lens. Its flare
      // radius is expressed in metres, unlike a printed cab's artwork UVs.
      const radiusUV=mesh.geometry.type==='CircleGeometry'?.48:r*.81;
      const segments=24;
      const cover=[];
      for(const [radius,lift] of [[0,.027],[.6,.019],[.84,.009],[.92,.016],[1,.004]]){
        for(let i=0;i<segments;i++){
          const u=Math.cos(i*Math.PI*2/segments)*radius,v=Math.sin(i*Math.PI*2/segments)*radius;
          const p=sample((x+u*radiusUV)/width,1-(y-v*radiusUV)/height,lift);
          if(p)cover.push([p,u,v]);
        }
      }
      if(cover.length!==segments*5)continue;
      for(const [p,u,v] of cover){pts.push(...p);coords.push(u,v);}
      for(let k=0;k<4;k++)for(let j=0;j<segments;j++){
        const a=start+k*segments+j,b=start+k*segments+(j+1)%segments;
        tri.push(a,a+segments,b+segments,a,b+segments,b);
      }
    }
    if(!pts.length)return;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
    g.setIndex(tri);
    const mat=new T.ShaderMaterial({
      uniforms:{power:lampPower},side:T.DoubleSide,
      vertexShader:`
        varying vec2 p;
        void main(){
          p=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        uniform float power;
        varying vec2 p;
        void main(){
          float r=length(p);
          float edge=smoothstep(.83,.89,r);
          float rim=.056+.14*abs(p.y)+.17*pow(abs(p.x),9.);
          vec3 steel=vec3(.85,.9,1.)*rim*(1.-smoothstep(.91,1.,r));
          vec3 glass=vec3(.011,.019,.026)+vec3(.047,.061,.078)*smoothstep(.36,.78,r);
          glass+=.19*exp(-190.*pow(abs(p.y-.38+.24*p.x),2.))*(1.-smoothstep(.2,.74,abs(p.x)));
          glass+=.081*exp(-1000.*(r-.57)*(r-.57));
          vec3 lamp=mix(vec3(.77,.39,.12),vec3(1.,.998,.94),1.-smoothstep(.24,.88,r));
          gl_FragColor=vec4(mix(mix(glass,lamp,power),steel,edge),1.);
          #include <encodings_fragment>
        }`
    });
    const lens=new T.Mesh(g,mat);lens.name='projector-glass';mesh.add(lens);
  }

  // Far seats, overhead strips and grab loops are registered to the pane
  // rectangles used by each livery. Keep them inside the rubber gaskets.
  function saloon(tex,material,panes,mirror=false,width=1024,height=160){
    if(!panes.length)return;
    const map=tex(2048,320,(c,w,h)=>{
      c.fillStyle='#000';c.fillRect(0,0,w,h);
      if(mirror){c.translate(w,0);c.scale(-1,1);}
      c.scale(w/width,h/height);
      for(const [x,y,a,b,r,seated] of panes){
        c.save();c.translate(x,y);c.scale(a,b);
        c.beginPath();c.roundRect(.057,.069,.886,.856,Math.min(.23,r/a));c.clip();
        const glass=c.createLinearGradient(0,0,0,1);
        glass.addColorStop(0,'#222633');glass.addColorStop(.18,seated?'#ffedbe':'#fff9e5');
        glass.addColorStop(.46,seated?'#dfae75':'#c4b295');glass.addColorStop(.94,'#674c47');
        c.fillStyle=glass;c.fillRect(0,0,1,1);
        c.fillStyle='#fff9dc';c.fillRect(.08,.12,.84,.065);
        c.fillStyle='#674937';c.fillRect(.03,.205,.94,.035);
        c.fillStyle='#433738';c.fillRect(.69,.27,.037,.62);
        if(seated){
          for(const u of [.02,.61]){
            c.fillStyle='#202537';c.beginPath();c.roundRect(u,.51,.42,.56,.07);c.fill();
            c.fillStyle='#c0a080';c.fillRect(u+.05,.54,.29,.08);
          }
        }else{
          c.fillStyle='#322f30';c.fillRect(0,.735,1,.26);
          c.lineWidth=.024;c.strokeStyle='#492e22';
          for(const u of [.25,.53]){
            c.fillRect(u-.012,.23,.024,.12);c.beginPath();c.ellipse(u,.403,.041,.058,0,0,7);c.stroke();
          }
        }
        c.restore();
      }
    });
    material.emissiveMap=map;material.emissive.setHex(0xffffff);
    material.userData.saloon=true;
  }

  function roofTrim(T,vehicle){
    // Flush inspection covers following the straight section of the
    // high-speed car. The tapered nose and the roof antenna remain clear.
    const half=vehicle.userData.center;
    const parts=[];
    for(const d of [-1,1]){
      for(let i=0;i<7;i++){
        const z=half-1.32-i*2.18;
        parts.push([.64*d,3.607,z,.068,.022,2.14,0xbac0c6]);
        parts.push([.64*d,3.621,z,.024,.012,2.08,0xe4e6e5]);
        parts.push([.34*d,3.608,z+1.055,.58,.012,.019,0x929ba7]);
        for(const end of [-1,1])parts.push([d*.518,3.613,z+end*.96,.046,.02,.038,0x71767d]);
      }
    }
    const fittings=new T.InstancedMesh(new T.BoxGeometry(),
      new T.MeshStandardMaterial({roughness:.43,metalness:.22}),parts.length);
    fittings.position.y=3.61;
    const mat=new T.Matrix4();
    for(const [i,[x,y,z,w,h,l,c]] of parts.entries()){
      fittings.setMatrixAt(i,mat.makeScale(w,h,l).setPosition(x,y-fittings.position.y,z));
      fittings.setColorAt(i,new T.Color(c));
    }
    vehicle.add(fittings);
  }

  // Keep the creases in pearl white fairings visible under the light tent.
  // Compress the brightest highlights after the simulator's glass coating.
  function enamel(material){
    const coating=material.onBeforeCompile,cache=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>cache+'-model-finish';
    material.onBeforeCompile=function(shader,renderer){
      coating.call(this,shader,renderer);
      shader.fragmentShader=shader.fragmentShader.replace('#include <output_fragment>',`
        float peak=max(max(outgoingLight.r,outgoingLight.g),outgoingLight.b);
        if(peak>.5){
          float film=.5+.5*(1.-exp(-1.52*(peak-.5)));
          outgoingLight*=film/peak;
        }
        #include <output_fragment>
      `);
    };
  }

  window.buildModelCar=async function(row,{illustration=false}={}){
    const T=window.THREE;
    const {key,line:route,cars,length,gauge,dest,accent}=row;
    const bullet=key==='t700'||key==='n700st'||key==='n700s';
    function tex(w,h,paint){
      const canvas=document.createElement('canvas');
      const scale=w===1536||w===1920||w===512&&h===80||w===144?2:1;
      canvas.width=w*scale;canvas.height=h*scale;
      const ctx=canvas.getContext('2d');
      ctx.scale(scale,scale);paint(ctx,w,h);
      const texture=new T.CanvasTexture(canvas);
      texture.encoding=T.sRGBEncoding;
      texture.anisotropy=8;
      return texture;
    }
    const windows=trainWindowLighting(tex),emuLights=[];
    const scatter=windows.flares;
    windows.add=(...args)=>saloon(tex,...args);
    windows.flares=(t,mesh,lamps,width=384,height=384,...rest)=>{
      mesh.userData.optics={lamps,width,height};
      scatter(t,mesh,lamps,width,height,...rest);
    };
    const options={T,tex,rail:0,windows,emuLights};
    let vehicles;
    if(bullet){
      const {highSpeedTrain}=await import('./n700st.js?v=2027010106');
      vehicles=highSpeedTrain({...options,firstOnly:!illustration},key).consist().slice(0,4);
      roofTrim(T,vehicles[0]);
    }else{
      const metro=route.startsWith('metro-')?route.split('-')[1]:undefined;
      const articulated=['danhai','ankeng','urbos'].includes(key);
      const line={
        key:route,cars,trainLen:length,gauge,color:accent,dest:{name:dest},
        tokyoJR:route==='yamanote'||route==='chuo',
        electric:key!=='dr1000'&&route!=='alishan',
        thirdRail:!articulated&&(!!metro||route==='tamsui'||route==='airport'),
        metro,
      };
      const stock={key,cars,length};
      const dimensions=pictureTrainDimensions(line,stock);
      // The wooden coach distinguishes Hinoki from the same DL-42 alone.
      // A single low-floor tram is made up of five connected modules.
      const displayCars=articulated?cars:illustration?Math.min(cars,4):key==='hinoki'?2:1;
      vehicles=buildPictureTrain({...options,line,displayCars,random:skyline,service:key==='kk2100'?'快特':undefined},
        stock,dimensions,dest);
    }
    if(!illustration)gangway(T,tex,vehicles.at(-1),key,bullet);
    const car=new T.Group(),lamps=new Set(),panes=new Set(),halos=[],covers=[],finish=new Set();
    const lampPower={value:0};
    car.name=key;
    for(const vehicle of vehicles){
      vehicle.visible=true;
      vehicle.position.z=vehicle.userData.center;
      car.add(vehicle);
    }
    car.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const m=mesh.material;
      if(mesh.name==='lens-scatter'){
        mesh.visible=false;
        if(mesh.parent.name!=='chu-coupled-end')halos.push(mesh);
        return;
      }
      if(mesh.userData.optics&&mesh.name!=='chu-coupled-end')covers.push(mesh);
      mesh.castShadow=mesh.receiveShadow=true;
      if(m.userData.saloon)panes.add(m);
      else if(m.emissiveMap)lamps.add(m);
      if(m.isMeshStandardMaterial){
        m.envMapIntensity=m.userData.glazing?.14:m.vertexColors?.29:.36;
        finish.add(m);
      }
    });
    for(const mat of finish)enamel(mat);
    for(const cab of covers)lenses(T,cab,lampPower);
    // The EMU800 swaps two light maps. The viewer disposes active maps on
    // vehicle change, so release the inactive map along with the material.
    if(emuLights.length){
      const face=car.getObjectByName('EMU800-front').material;
      const day=face.emissiveMap;
      emuLights[0](true);
      const night=face.emissiveMap;
      face.addEventListener('dispose',()=>(face.emissiveMap===day?night:day).dispose());
    }
    function lights(n,head=false,inside=false){
      n=T.MathUtils.clamp(n,0,1);
      windows.update(1.16*n,route.startsWith('metro-')||route==='keikyu'||route==='chuo'||route==='yamanote'||route==='keiyo');
      lampPower.value=+head;
      for(const toggle of emuLights)toggle(head);
      for(const halo of halos){
        halo.visible=head;
        // Optical scatter follows the lens circuit independently of the
        // ambient illumination used for the train's reflected skyline.
        halo.material.uniforms.cityNight={value:bullet?.23+.46*n:.34+.51*n};
      }
      for(const mat of lamps)mat.emissiveIntensity=head?(bullet?1.36:1.22)+.48*n:0;
      for(const mat of panes)mat.emissiveIntensity=inside?1.1+.32*n:0;
    }
    lights(0);
    // Include articulated bogies and projecting couplers in the turntable
    // envelope. The outer group's origin is the rotation pivot at rail level.
    const box=new T.Box3().setFromObject(car,true);
    for(const vehicle of vehicles){
      vehicle.position.x-=(box.min.x+box.max.x)/2;
      vehicle.position.z-=(box.min.z+box.max.z)/2;
    }
    car.updateMatrixWorld(true);
    return {car,lights};
  };
})();
