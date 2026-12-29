// Streets below the viaduct. Work in metres with the nose facing local -Z.
// Three instanced silhouettes share one material. The lamps, wheels and
// glazing are vertices of each vehicle, not separate scene nodes.
function vehicle(T,kind){
  const points=[],colours=[],types=[],ix=[],c=new T.Color();
  const taxi=kind===1,mini=kind===0;
  const hw=mini?.74:taxi?.85:.95,len=mini?1.68:taxi?2.2:2.86;
  const high=mini?1.76:taxi?1.74:2.13,waist=mini?.93:taxi?1.02:1.18;
  const cabFront=mini?-1.22:taxi?-1.33:-2.82,cabBack=mini?1.56:taxi?1.97:-1.15;
  // 0 paint, 1 dark trim, 2 glass, 3 a self-lit lens.
  function quad(a,b,d,e,colour,type=colour===undefined?0:1){
    const i=points.length/3;
    c.setHex(colour??0xffffff);
    for(const v of [a,b,d,e]){points.push(...v);colours.push(c.r,c.g,c.b);types.push(type);}
    ix.push(i,i+1,i+2,i,i+2,i+3);
  }
  function ring(y,r,front,rear,bevel){
    const w=r-bevel,f=front+bevel,b=rear-bevel;
    return [[-w,y,front],[w,y,front],[r,y,f],[r,y,b],[w,y,rear],[-w,y,rear],[-r,y,b],[-r,y,f]];
  }
  function band(bottom,top,colour,type){
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      quad(bottom[i],top[i],top[j],bottom[j],colour,type);
    }
  }
  function lid(r,colour){
    for(const [i,j,k,l] of [[0,7,2,1],[7,6,3,2],[6,5,4,3]])quad(r[i],r[j],r[k],r[l],colour);
  }
  function box(x,y,z,w,h,l,colour,type){
    const x0=x-w/2,x1=x+w/2,z0=z-l/2,z1=z+l/2;
    const row=k=>[[x0,k,z0],[x1,k,z0],[x1,k,z1],[x0,k,z1]];
    const a=row(y-h/2),b=row(y+h/2);
    for(let i=0;i<4;i++){const j=(i+1)%4;quad(a[i],b[i],b[j],a[j],colour,type);}
    quad(b[0],b[3],b[2],b[1],colour,type);
  }
  const sill=ring(.2,hw-.045,-len+.06,len-.06,.15);
  const bumper=ring(.42,hw,-len,len,.16);
  const belt=ring(waist-.11,hw,-len+.025,len-.016,.14);
  const hood=ring(waist,hw-.058,-len+.08,len-.058,.19);
  band(sill,bumper,0x3a4247);band(bumper,belt);band(belt,hood);lid(hood);
  const panes=ring(waist,hw-.055,cabFront,cabBack,.105);
  const top=ring(high-.09,hw-.136,cabFront+(taxi?.53:.29),cabBack-(taxi?.24:.12),.12);
  const roof=ring(high,hw-.16,top[0][2]+.054,top[4][2]-.035,.13);
  band(panes,top,0x374e61,2);band(top,roof);lid(roof);
  for(const d of [-1,1]){
    for(const [a,b] of d>0?[[1,2],[3,4]]:[[5,6],[7,0]])quad(panes[a],top[a],top[b],panes[b]);
    if(kind!==2)for(const t of [.4,.75]){
      const bar=(p,w)=>{
        const a=p[2],b=p[3];
        return [(a[0]+.009)*d,a[1],a[2]+(b[2]-a[2])*t+w];
      };
      quad(bar(panes,-.056),bar(top,-.056),bar(top,.056),bar(panes,.056),0x1e272d);
    }
    box(d*(hw+.047),waist+.075,cabFront+.34,.22,.14,.19,0x354049);
    box(d*(hw-.295),.68,-len-.005,.33,.132,.074,0xfff1cc,3);
    box(d*(hw-.21),.675,len-.009,.19,.25,.069,0xff3016,3);
    for(const z of [-len+.63,len-.63]){
      // A tyre and a recessed wheel disc, visible at crossing height.
      const x=hw+.012,r=mini?.27:taxi?.31:.34;
      const rim=(angle,q,offset)=>[d*(x-offset),r+q*Math.cos(angle),z+q*Math.sin(angle)];
      for(let j=0;j<8;j++){
        const a=j*Math.PI/4,b=a+Math.PI/4;
        quad(rim(a,r,0),rim(a,r,.17),rim(b,r,.17),rim(b,r,0),0x171e26);
        quad(rim(a,r,0),rim(b,r,0),rim(b,r*.57,0),rim(a,r*.57,0),0x202126);
      }
      quad(rim(0,r*.57,0),rim(1.571,r*.57,0),rim(3.142,r*.57,0),rim(4.713,r*.57,0),0x9ba6ad);
    }
  }
  box(0,.575,-len-.01,hw*1.05,.25,.038,0x16202a);
  for(const d of [-1,1])box(0,.46,d*(len+.033),.33,.164,.021,taxi?0x224638:mini?0xfabe44:0xedefda);
  if(taxi)box(0,high+.1,-.07,.54,.205,.27,0xffe1aa,3);
  if(kind===2){
    box(0,1.91,.885,1.96,1.84,3.89,0xdce0de);
    for(const y of [1.07,2.73])box(0,y,.89,1.99,.12,3.9,0x8f999e);
    for(const d of [-1,1])box(d*.34,1.9,2.853,.055,1.63,.043,0x67727d);
  }
  const g=new T.BufferGeometry();
  for(const [key,data,size] of [['position',points,3],['color',colours,3],['finish',types,1]])
    g.setAttribute(key,new T.Float32BufferAttribute(data,size));
  g.setIndex(ix);g.computeVertexNormals();
  return {g,len,hw};
}

export function motorPool(T,scene,uniforms){
  const limit=128,night={value:0};
  const metal=new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,shininess:37,specular:0x33393f});
  // Leave the glazing and chrome untinted by the body paint. Only head/tail
  // lamps and the taxi roof light stay bright when the street goes dark.
  metal.onBeforeCompile=shader=>{
    shader.uniforms.streetNight=night;
    shader.vertexShader='attribute float finish, running;varying vec2 lens;\n'+shader.vertexShader.replace(
      '#include <color_vertex>',`
        vColor=color;
        if(finish<.5)vColor*=instanceColor;
        lens=vec2(step(2.5,finish)*running,1.-step(.25,abs(finish-2.)));
      `);
    shader.fragmentShader='uniform float streetNight;varying vec2 lens;\n'+shader.fragmentShader.replace(
      '#include <output_fragment>',`
        float graze=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
        outgoingLight+=vColor*lens.x*(.27+.93*streetNight);
        outgoingLight+=vec3(.089,.145,.19)*lens.y*(.32+graze)*(1.-.87*streetNight);
        #include <output_fragment>`);
  };
  metal.customProgramCacheKey=()=> 'tokyo-motor-pool';
  function mesh(geometry,material,name){
    const running=new T.InstancedBufferAttribute(new Float32Array(limit),1);
    geometry.setAttribute('running',running.setUsage(T.DynamicDrawUsage));
    const m=new T.InstancedMesh(geometry,material,limit);
    if(material===metal)m.setColorAt(0,new T.Color());
    m.name=name;m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(m);return m;
  }
  const fleet=['compact','taxi','delivery'].map((key,i)=>{
    const model=vehicle(T,i);
    return {...model,mesh:mesh(model.g,metal,'street-'+key)};
  });
  // A single translucent receiver under all cars. The shadow, dipped beam
  // and reflected red lights are evaluated in vehicle space without extra lights.
  const shade=mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{streetNight:night,clouds:uniforms.clouds},
    vertexShader:`varying vec2 p;attribute float running;varying float activeLamp;
      void main(){
        p=position.xz;
        activeLamp=running;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 p;varying float activeLamp;
      uniform float streetNight,clouds;
      void main(){
        vec2 q=p*vec2(3.7,6.)+vec2(0.,-1.22);
        float dark=1.-smoothstep(.75,1.24,length(pow(abs(q),vec2(2.))));
        float z=-q.y-1.,head=(1.-smoothstep(.1,2.8,z))*smoothstep(-.2,.24,z);
        float tail=1.-smoothstep(.0,.94,abs(q.y-1.18));
        float beams=1.-smoothstep(.01,.39+max(z,0.)*.39,abs(abs(q.x)-.45));
        float wet=streetNight+.19*clouds;
        vec3 glow=mix(vec3(.96,.045,.008),vec3(.97,.81,.56),step(0.,z));
        float light=(.47*head+.24*tail)*beams*wet*activeLamp;
        gl_FragColor=vec4(glow*step(.01,light),max(.63*dark,light));
        #include <encodings_fragment>
      }`
  }),'street-contact');
  const paints=[0xeceae2,0xd8e1e8,0x6a8193,0x233043,0xa03931,0xbfc6c0,0x192e40,0xe7e5de].map(n=>new T.Color(n));
  const mat=new T.Matrix4(),foot=new T.Matrix4(),all=[...fleet.map(v=>v.mesh),shade];
  return {
    begin(){
      for(const m of all)m.count=0;
      night.value=Math.max(uniforms.dark.value,.76*uniforms.evening.value);
    },
    draw(matrix,seed,parked=false){
      if(shade.count>=limit)return;
      const pick=rnd(seed+537);
      const type=pick<.17&&!parked?2:pick<.37?1:0;
      const {mesh,len,hw}=fleet[type];
      mesh.geometry.attributes.running.setX(mesh.count,parked?0:1);
      shade.geometry.attributes.running.setX(shade.count,parked?0:1);
      mesh.setMatrixAt(mesh.count,matrix);
      mesh.setColorAt(mesh.count++,paints[type===0?Math.floor(rnd(seed+35)*6):type+5]);
      foot.makeScale(3.7*hw,1,6*len);foot.setPosition(0,.03,-1.22*len);
      shade.setMatrixAt(shade.count++,mat.multiplyMatrices(matrix,foot));
    },
    end(){
      for(const m of all)if(m.count){
        m.instanceMatrix.needsUpdate=true;
        m.geometry.attributes.running.needsUpdate=true;
        if(m.instanceColor)m.instanceColor.needsUpdate=true;
      }
    }
  };
}
