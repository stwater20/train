// Keiyō viaducts. Coordinates of each channel match the planes in buildKeiyo.
import {weatherGLSL} from './hualien.js?v=2026122903';

const riverSurface=weatherGLSL+`
  varying vec3 point;
  uniform vec4 arakawa,edo;
  vec2 station(vec4 bank,vec2 pointXZ){
    vec2 v=pointXZ-bank.xy;
    return vec2(dot(v,bank.zw),dot(v,vec2(bank.w,-bank.z)));
  }
  void main(){
    vec3 eye=point-cameraPosition;
    float dist=length(eye);
    vec3 ray=eye/max(dist,.1);
    vec2 p=point.xz;
    vec2 a=station(arakawa,p);
    vec2 e=station(edo,p);
    bool mainRiver=abs(a.y)<225.;
    vec2 bank=mainRiver?a:e;
    float edge=(mainRiver?215.:120.)-abs(bank.y);
    float onRiver=smoothstep(-1.,0.,edge);
    float timeSec=mod(time,2048.);
    // Two short crossing wave trains, anchored in metres. The small ripples
    // disappear first instead of expanding into long streaks at the horizon.
    vec2 wind=mat2(.79,.613,-.613,.79)*p;
    float swell=valueNoise(wind*vec2(.14,.12)+vec2(.03,.102)*timeSec);
    float fine=valueNoise(p*.55+vec2(-.13,.36)*timeSec+1.3*swell);
    float crossWave=valueNoise(wind*vec2(1.38,.81)+vec2(.73,.51)*timeSec+fine);
    float nearWeight=1.-smoothstep(30.,138.,dist);
    float crest=mix(fine,crossWave,nearWeight*.73);
    float flicker=smoothstep(.695,.93,crest)*nearWeight;
    float fresnel=pow(1.-clamp(abs(ray.y),0.,1.),3.);
    float shine=pow(max(0.,dot(normalize(sunDir.xz+.001),normalize(ray.xz+.001))),28.);
    vec3 deep=mix(vec3(.055,.285,.335),vec3(.127,.443,.49),swell*.71+.25*crest);
    vec3 sky=mix(vec3(.31,.59,.78),vec3(.82,.61,.48),sunset);
    vec3 water=mix(deep,sky,.19+fresnel*.68);
    water+=vec3(.069,.115,.13)*(crest-.52);
    water=lightAt(water);
    // Reflections occupy more of a low-angle view than a view straight down.
    water=mix(water,vec3(.12,.20,.32),sunset*(.33-.18*fresnel));
    water+=vec3(.78,.72,.62)*smoothstep(.8,.919,fine)*smoothstep(.58,.85,crossWave)*
      (1.-night)*(1.-rain*.93)*.39*(1.-smoothstep(98.,212.,dist));
    water+=vec3(.72,.84,.87)*(1.-rain)*(.19*flicker+shine*(.14+.62*flicker))*(1.-night*.94);

    if(onRiver>.001){
      float lat=bank.x;
      // Cross-sections of the rail and road decks, including the much wider
      // highway on the inland side. Keep soft occlusion below the spans at night.
      float penumbra=(swell-.5)*.75;
      float beam=lat+penumbra;
      float rail=1.-smoothstep(5.3,9.1,abs(beam-2.1));
      float road=1.-smoothstep(11.4,15.,abs(beam+49.));
      float under=max(rail,road);
      float pier=1.-smoothstep(1.2,3.2,abs(lat-2.1));
      float chainage=bank.y+(mainRiver?965.:2440.);
      float footing=1.-smoothstep(2.3,6.75,abs(mod(chainage+32.,64.)-32.));
      if(mainRiver){
        float axis=abs(chainage-960.);
        footing*=smoothstep(14.,43.,axis);
        // The arch's shadow shifts across the river and lengthens at dusk.
        float rise=max(0.,1.-axis*axis/4096.);
        float shadowOffset=abs(abs(beam-2.1+sunDir.x*rise*21.)-5.37);
        water*=1.-.24*rise*(1.-smoothstep(.46,2.7,shadowOffset))*(1.-night)*(1.-rain);
      }
      float wall=1.-smoothstep(0.,5.8,edge+penumbra);
      water*=1.-.43*under-.29*wall-.18*footing*pier;
      water+=lightAt(vec3(.29,.43,.4))*smoothstep(.67,.92,crossWave)*footing*pier;
      // Warm reflections under the two promenade rows. Radiance falls off
      // on both axes so a lamp never paints a solid line across the river.
      float glow=1.-smoothstep(.15,3.,abs(abs(beam-2.1)-6.));
      water+=vec3(.8,.49,.19)*glow*footing*crest*night*.54;
      float along=abs(mod(lat+16.+(crest-.5)*(1.+edge*.19),32.)-16.);
      float lamp=1.-smoothstep(.31,2.36,along);
      water+=vec3(.85,.49,.21)*lamp*(1.-smoothstep(1.,22.,edge))*crest*(night+.22*sunset);
    }
    water=mix(water,air,smoothstep(170.,1820.,dist)*.9);
    gl_FragColor=outputColor(water);
    #include <encodings_fragment>
  }
`;

export function bayBanks({T,scene,box,lamp,batch,city,sea}){
  // The same material is assigned to the bay, the wide rivers and the small
  // channels. Reuse the original time, weather, sky and sun uniforms.
  const frame=s=>{
    const f=fr(s);
    return {value:new T.Vector4(f.x,f.z,f.rx,f.rz)};
  };
  sea.uniforms.arakawa=frame(965);
  sea.uniforms.edo=frame(2440);
  sea.fragmentShader=riverSurface;
  sea.needsUpdate=true;

  const steel=[],bank=[],leaves=[],lights=[];
  const marker=new T.Object3D();
  const middle=LOOP_LAT*.5;
  for(const [s0,s1] of [[734,1196],[2304,2576]]){
    // Continuous longitudinal webs, I-beam flanges, crossframes and stiffeners.
    for(let s=s0+3;s<s1;s+=6){
      for(const d of [-1,1]){
        const x=middle+d*5.33;
        box(s,x,-1.35,.24,2.24,6.11,0x46637b);
        box(s,x,-.34,.71,.29,6.14,0x7492a2);
        box(s,x,-2.39,.59,.27,6.12,0x334b60);
        for(const q of [-1.5,1.5])steel.push({s:s+q,lat:x+d*.16,h:-1.35,sx:.25,sy:1.91,sz:.095,c:0x77909e});
        // Rotate the braces in their local frame before applying the track
        // bearing. Otherwise a diagonal detaches from its flange on bends.
        const f=fr(s),offset=x+d*.19;
        marker.position.set(f.x+offset*f.rx,-1.34,f.z+offset*f.rz);
        marker.rotation.set(d*1.27,-f.th,0,'YXZ');
        marker.scale.set(.11,6.21,.17);marker.updateMatrix();
        bank.push([marker.matrix.clone(),new T.Color(0x829bad)]);
      }
      if((s-s0)%12===3)box(s,middle,-1.44,10.58,1.43,.31,0x3a536a);
    }
    for(let s=Math.ceil(s0/32)*32;s<s1;s+=32){
      if(s===960)continue;
      if(s>s0+26&&s<s1-26&&s%64!==0)continue;
      box(s,middle,-10.96,4.43,1.53,4.53,0x525d62);
      box(s,middle,-10.14,4.51,.21,4.62,0x848c8c);
      box(s,middle,-6.55,2.94,7.3,2.88,0x909493);
      box(s,middle,-3.22,11.95,1.01,3.74,0x7c8c90);
      for(const d of [-1,1]){
        box(s,middle+d*2.88,-4.19,1,4.61,2.28,0x77848b,-d*1.06);
        box(s,middle+d*5.24,-2.6,.97,.34,1.55,0x344552);
        lamp(s,middle+d*5.93,-3.17,.15,.28,1.07,0xffcc77);
      }
    }
  }
  batch(new T.BoxGeometry(1,1,1),new T.MeshLambertMaterial(),steel,370);

  // The banks follow the straight edge of each water plane. Near the curves
  // this differs slightly from an offset of the spline at the end of a span.

  for(const [cross,width] of [[965,430],[2440,240]]){
    const f={...fr(cross)};
    for(const side of [-1,1]){
      const stop=cross+side*width*.5;
      function local(list,x,u,y,w,h,l,c,pitch=0){
        const along=side*(width*.5+u);
        marker.position.set(f.x+along*f.dx+x*f.rx,y,f.z+along*f.dz+x*f.rz);
        marker.rotation.set(pitch*side,-f.th,0,'YXZ');
        marker.scale.set(w,h,l);marker.updateMatrix();
        list.push([marker.matrix.clone(),new T.Color(c)]);
      }
      for(let x=-304;x<365;x+=16){
        local(bank,x,1.32,-11.25,16.11,1.55,3.05,0x676f70);
        local(bank,x,2.37,-10.42,16.14,.2,5.61,0xc8c4aa);
        local(bank,x,7.25,-11.03,16.13,.31,5.95,0x799353,-.23);
        local(bank,x,.13,-9.42,16.08,.098,.11,0x526670);
        for(let j=-6;j<8;j+=4)local(bank,x+j,.13,-9.93,.115,1.05,.12,0x455560);
        if(x%32===0&&Math.abs(x+49)>14&&Math.abs(x)>8){
          local(bank,x,1.22,-8.15,.162,4.35,.16,0x495563);
          local(bank,x,.85,-5.89,.32,.17,1.42,0x546169);
          local(lights,x,.47,-6.04,.36,.18,.78,0xffe7b9);
        }
      }
      for(let x=-300;x<356;x+=4){
        if(Math.abs(x+49)<16||Math.abs(x-2)<11)continue;
        const k=stop+x*3,h=1.48+rnd(k)*1.39;
        local(leaves,x,6.56,-10.94,2.9,h,2.62,[0x52723e,0x768642,0x7c9055,0x3f6140][Math.floor(rnd(k+9)*4)]);
        if(rnd(k+42)<.31)continue;
        const s=stop+side*(12+rnd(k+1)*4);
        city.tree(s,x,-12,6.8+rnd(k+3)*7.23,k);
      }
    }
  }
  // A small harbour workboat and a pair of floating mooring buoys on each
  // broad channel. Space them clear of the span and the navigable centre.
  function launch(s,x,heading,scale){
    const f=fr(s);
    const root=new T.Object3D();
    root.position.set(f.x+f.rx*x,-11.7,f.z+f.rz*x);
    root.rotation.y=-f.th+heading;
    root.scale.setScalar(scale);root.updateMatrix();
    function piece(u,v,z,w,h,l,c,glow=false){
      marker.position.set(u,v,z);
      marker.rotation.set(0,0,0);
      marker.scale.set(w,h,l);marker.updateMatrix();
      (glow?lights:bank).push([marker.matrix.clone().premultiply(root.matrix),new T.Color(c)]);
    }
    // Taper the bow, raise the stem and follow the sheer line with the rail.
    for(let j=0;j<11;j++){
      const u=j*1.54-7.7,bow=Math.max(0,(j-6)/4),w=5.17-3.86*bow*bow;
      piece(u,.34,0,1.56,1.36,w,0x20415a);
      piece(u,1.04+bow*.125,0,1.56,.36+bow*.25,w,0xb55636);
      piece(u,1.24+bow*.25,0,1.55,.13,w+.05,0xe8dbc4);
      for(const d of [-1,1]){
        piece(u,1.67+bow*.25,d*w*.48,.07,.76,.07,0xe1e3d7);
        piece(u,2.03+bow*.25,d*w*.48,1.58,.066,.073,0xe1e3d7);
      }
    }
    piece(-1.5,2.42,0,8.45,2.46,3.84,0xeee9df);
    piece(-1.5,3.04,0,8.55,.91,3.91,0x39546a);
    piece(-1.5,3.79,0,8.94,.28,4.38,0xf8faf2);
    piece(.38,4.61,0,3.22,1.45,3.2,0xf0ecda);
    piece(.38,4.87,0,3.28,.84,3.27,0x2f5167);
    piece(.38,5.44,0,3.61,.26,3.64,0xf7f5ef);
    piece(-1,6.23,0,.14,5.2,.14,0x606970);
    piece(-1,7.6,0,.17,.19,2.5,0xffefe7);
    piece(-1,8.84,0,.31,.27,.31,0xff6245,true);
    for(let j=-4;j<=2;j+=2)piece(j,3.04,0,.17,1.08,3.94,0xeee9de);
    for(const d of [-1,1]){
      piece(d*17,.28,1,1.12,.81,1.12,0xc24a37);
      piece(d*17,1.36,1,.21,1.94,.21,0xe47939);
      piece(d*17,2.37,1,.36,.4,.36,0xf6db81,true);
    }
  }
  launch(1032,146,1.09,.97);
  launch(2377,173,-1.19,.83);

  function fixed(geo,items,material){
    const mesh=new T.InstancedMesh(geo,material,items.length);
    items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);});
    // The source geometry is centred at zero, far from most instances.
    mesh.frustumCulled=false;
    scene.add(mesh);
  }
  const cube=new T.BoxGeometry(1,1,1),stone=new T.MeshLambertMaterial();
  fixed(cube,bank,stone);
  fixed(new T.IcosahedronGeometry(1,0),leaves,stone);
  fixed(cube,lights,new T.MeshBasicMaterial({toneMapped:false}));
}

// 32-storey residential pair southeast of Shin-Urayasu station. The shadow
// under each balcony is painted, but the pale railings and accent piers are
// separate from the glazing so they occlude one another at grazing angles.
export function irifune({T,tex,box,lamp,city}){
  const floors=32,pitch=3.56,span=33.6;
  const group=new T.Group();
  group.name='irifune-twins';
  city.anchored(group,4135,0,-12,1440);
  const face=(seed,night)=>tex(384,1024,c=>{
    c.fillStyle=night?'black':'#242b31';c.fillRect(0,0,384,1024);
    for(let row=0;row<floors;row++)for(let col=0;col<8;col++){
      const k=seed+row*201+col,x=col*48,y=row*32;
      if(night&&rnd(k+611)<.63)continue;
      const curtain=rnd(k+480);
      c.fillStyle=night?['#d6cbb2','#f8cd8d','#a5bdca'][Math.floor(rnd(k+19)*3)]:
        ['#476077','#364759','#69767d','#44566a'][Math.floor(rnd(k+111)*4)];
      c.fillRect(x+4,y+4,40,20);
      c.fillStyle=night?'rgba(84,54,35,.34)':'rgba(234,220,186,.29)';
      c.fillRect(x+5,y+4,curtain*36,20);
      c.fillStyle=night?'black':'#293640';
      for(const dx of [16,31])c.fillRect(x+dx,y+4,1.2,20);
      c.fillStyle='rgba(0,0,0,.3)';c.fillRect(x,y,48,8);
    }
  });
  const glass=[];
  for(const [s,x] of [[4101,122],[4171,98]]){
    const seed=s*31;
    const mat=new T.MeshLambertMaterial({map:face(seed,false),emissive:0xfff4ed,
      emissiveMap:face(seed,true),emissiveIntensity:0});
    glass.push(mat);
    const stack=new T.Mesh(new T.BoxGeometry(span-2,pitch*floors,span-2),mat);
    stack.position.set(x,pitch*floors*.5,4135-s);
    stack.receiveShadow=true;group.add(stack);
    const slab=(u,v,y,w,h,d,c)=>box(s+v,x+u,y-12,w,h,d,c);
    const stone=0xe4e1d6,brick=0xad7660,blue=0x649cca,peach=0xe3ae97;
    for(let j=0;j<=floors;j++){
      const y=j*pitch;
      slab(0,0,y-.13,span,.32,span,j<5?brick:0xb0b4b0);
      slab(0,0,y+.4,span-.15,.86,span-.15,j<5?0xc3b7a6:stone);
    }
    for(const d of [-1,1]){
      const edge=d*span*.5;
      for(let j=-4;j<=4;j++){
        const u=j*span/8;
        function pier(a,b,c){
          const y=(a+b)*pitch/2,h=(b-a)*pitch;
          slab(u,edge,y,.78,h,.82,c);
          if(Math.abs(j)<4)slab(edge,u,y,.82,h,.78,c);
        }
        pier(0,5,brick);
        if(Math.abs(j)>2) pier(5,32,stone);
        else{
          pier(5,10,blue);pier(10,22,peach);
          pier(22,26,Math.abs(j)<2?blue:peach);
          pier(26,30,peach);pier(30,32,stone);
        }
      }
      slab(0,edge,pitch*10,.91+span,.42,.91,0x7ca9c8);
      slab(edge,0,pitch*10,.91,.42,span,0x7ca9c8);
      lamp(s+edge,x+edge,103,.29,.42,.29,0xff5c3c);
    }
    slab(0,0,114.92,span+1,.29,span+1,stone);
    slab(0,0,116,13,2.3,17,0x898f93);
    slab(0,0,.56,48,1.15,46,0x9c948b);
    slab(0,-18,4,44,1.1,5,0xc4b9a6);
  }
  // Raised walkway and landscaped street between the station and residences.
  box(4127,56,-7,6,.64,146,0x949c9e);
  box(4100,38,-7,30,.64,6,0x949c9e);
  for(const side of [-1,1]){
    box(4127,56+side*2.78,-6.29,.21,.94,146,0xb2c5c9);
    box(4127,56+side*2.78,-5.75,.18,.11,146,0x5b717b);
  }
  box(4115,37,-11.69,22,.33,312,0x535a60);
  for(let s=3975;s<4260;s+=12){
    for(const x of [32,42])box(s,x,-11.5,.16,.03,5,0xe0d9ca);
    if(s>=4056&&s<=4198){
      box(s,56,-9.42,1.55,4.82,1.56,0x888f93);
      box(s,56,-3.75,.15,6.3,.15,0x506173);
      lamp(s,56,-.58,.39,.5,.4,0xffe5ab);
    }
    city.tree(s,49,-12,8+rnd(s)*5,s+6);
    city.tree(s,65,-12,11+rnd(s)*8,s+22);
  }
  return lamps=>{for(const mat of glass)mat.emissiveIntensity=.93*lamps;};
}
