/* Hand-built scenery for the Keiyo Line and Enoden. World distances in metres. */

// The rim and all cabins share the same local origin. The cabins move in an
// orbit, keeping their own Y axis upright even when seeking or fast-forwarding.
// https://www.senyo.co.jp/kasai/giant_wheel.html
export function kasaiWheel(T,scene,tex,ground){
  const count=68,radius=55.5,period=17*60,turn=2*Math.PI,step=turn/count;
  const root=new T.Group(),rim=new T.Group(),hubHeight=117-radius;
  root.name='kasai-wheel';
  const center=fr(1600);
  root.position.set(center.x+center.rx*211,ground+hubHeight,center.z+center.rz*211);
  // The train approaches from the +Z side and passes on the -X side.
  root.rotation.y=-center.th-.89;
  root.add(rim);
  scene.add(root);
  const metal=new T.MeshLambertMaterial({color:0xeee9df});
  const spans=[],pillars=[];
  const v=(x,y,z)=>new T.Vector3(x,y,z);
  const unit=v(0,1,0),tmp=new T.Object3D(),rod=new T.CylinderGeometry(.5,.5,1,6);
  function beam(list,a,b,width,color=0xecefed){
    const delta=b.clone().sub(a);
    tmp.position.lerpVectors(a,b,.5);
    tmp.scale.set(width,delta.length(),width);
    tmp.quaternion.setFromUnitVectors(unit,delta.normalize());tmp.updateMatrix();
    list.push([tmp.matrix.clone(),color]);
  }
  function lattice(parent,list){
    const mesh=new T.InstancedMesh(rod,metal,list.length);
    list.forEach(([m,col],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(col));});
    parent.add(mesh);
  }
  function polar(i,r,z){return v(r*Math.cos(step*i),r*Math.sin(step*i),z);}
  for(const sign of [-1,1]){
    for(let i=0;i<count;i++){
      const a=polar(i,radius,sign*1.56),b=polar(i+.5,radius-3.7,sign*1.27);
      beam(spans,a,polar(i+1,radius,sign*1.56),.57);
      beam(spans,b,polar(i+1.5,radius-3.7,sign*1.27),.36);
      beam(spans,a,b,.26);
      beam(spans,b,polar(i+1,radius,sign*1.56),.26);
      if(i%2===0)beam(spans,polar(i+.5,3,sign*4.5),b,.26,0xc7cbd6);
    }
    for(const side of [-1,1]){
      const foot=v(side*22,-hubHeight,sign*13);
      beam(pillars,v(0,0,sign*5),foot,2.35);
      beam(pillars,foot,v(side*4,-16,sign*8),.89);
    }
    beam(pillars,v(-14,-38,sign*10),v(14,-38,sign*10),1.1);
  }
  for(let i=0;i<count;i++)beam(spans,polar(i,radius,-1.8),polar(i,radius,1.8),.3);
  beam(pillars,v(0,0,-7),v(0,0,7),7.8,0xdde7ec);
  lattice(root,pillars);lattice(rim,spans);
  const glazing=tex(128,128,(ctx,w,h)=>{
    ctx.fillStyle='#faf5e8';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#dedfdd';ctx.fillRect(0,8,w,4);
    ctx.fillStyle='#233f55';ctx.fillRect(6,19,w-12,69);
    ctx.fillStyle='#6391ac';ctx.fillRect(7,21,w-14,32);
    ctx.fillStyle='#e9ded5';ctx.fillRect(61,17,6,79);
    ctx.fillStyle='#ffffff';ctx.fillRect(0,94,w,5);
  });
  const cabinMat=new T.MeshLambertMaterial({map:glazing,emissiveMap:glazing});
  const cabins=new T.InstancedMesh(new T.BoxGeometry(2.55,2.96,2.64),cabinMat,count);
  cabins.name='kasai-gondolas';
  for(let i=0;i<count;i++)cabins.setColorAt(i,new T.Color(i%4?0xe5453a:0xf9af69));
  // Local bounding sphere of the small source box does not cover the orbit.
  cabins.frustumCulled=false;
  root.add(cabins);
  const station=new T.Mesh(new T.BoxGeometry(34,6.1,16),new T.MeshLambertMaterial({color:0x637b88}));
  station.position.y=-hubHeight+3.05;root.add(station);
  // A narrow two-sided layer follows the actual truss. Feather subpixel spokes
  // to avoid a flashing moire pattern when seen across the river.
  const light=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    uniforms:{dusk:{value:0},phase:{value:0}},
    vertexShader:`varying vec2 coord;
      void main(){coord=position.xy/55.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 coord;
      uniform float phase,dusk;
      void main(){
        float r=length(coord);
        if(r>1.06)discard;
        float a=atan(coord.y,coord.x);
        float rim=exp(-abs(r-1.)*72.)+.6*exp(-abs(r-.933)*83.);
        float rays=pow(max(cos((a-.0462)*34.),0.),9.)*smoothstep(.07,.22,r);
        float band=1.-smoothstep(.94,1.,r);
        float rose=.52+.3*cos(8.*a+phase);
        float glow=.52*exp(-abs(r-rose)*24.)+.36*exp(-r*13.);
        vec3 tint=mix(vec3(.26,.82,1.),vec3(1.,.38,.59),.5+.5*cos(4.*a+.9*phase));
        tint=mix(tint,vec3(1.,.89,.76),dusk);
        gl_FragColor=vec4(tint,min(.89,.87*rim+band*(.24*rays+glow*(.36+.64*rays))));
      }`
  });
  const leds=new T.Mesh(new T.PlaneGeometry(118,118),light);
  leds.position.z=2.06;leds.name='kasai-lights';rim.add(leds);
  function lighting(key){
    const dark=key==='night',evening=key==='dusk';
    leds.visible=dark||evening;
    light.uniforms.dusk.value=evening?1:0;
    metal.emissive.setHex(dark?0x383453:evening?0x55524b:0);
    cabinMat.emissive.setHex(dark?0xceaa96:evening?0x665948:0);
  }
  let last=-Infinity;
  function tick(s,t){
    root.visible=Math.abs(s-1600)<1800;
    if(!root.visible||last===t)return;
    last=t;
    const angle=turn*(t%period)/period;
    rim.rotation.z=angle;
    light.uniforms.phase.value=t*.076;
    for(let i=0;i<count;i++){
      const a=angle+step*i;
      tmp.matrix.makeTranslation(radius*Math.cos(a),radius*Math.sin(a)-1.57,0);
      cabins.setMatrixAt(i,tmp.matrix);
    }
    cabins.instanceMatrix.needsUpdate=true;
  }
  return {tick,lighting};
}

// A single draw per yacht. The sails curve away from the boom, so the
// silhouette and the light on the cloth change as the train passes.
export function regatta(T,scene){
  const cloth=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const fleet=[];
  function yacht(s,lat,size,heading,paint){
    const p=[],c=[];
    function face(a,b,d,color){
      const {r,g,b:blue}=new T.Color(color);
      p.push(...a,...b,...d);c.push(r,g,blue,r,g,blue,r,g,blue);
    }
    function quad(a,b,d,e,color){
      face(a,b,d,color);face(a,d,e,color);
    }
    // Curved waterline, deck and a contrasting boot stripe.
    for(let k=0;k<10;k++){
      const point=(i,level,side=1)=>{
        const u=i/10;
        return [(u-.5)*(11+level*1.7),level*(1+.31*u*u)-.18,
          side*(1.58+.22*level)*Math.sin(Math.PI*(.18+.82*u))];
      };
      for(const side of [-1,1]){
        for(const [a,b,color] of [[0,.38,paint],[.38,1,0xfff8e9]]){
          quad(point(k,a,side),point(k+1,a,side),point(k+1,b,side),point(k,b,side),color);
        }
      }
      quad(point(k,1),point(k,1,-1),point(k+1,1,-1),point(k+1,1),0xc0a986);
    }
    quad([-.12,1,0],[.03,1,0],[.03,16,0],[-.12,16,0],0x4a5462);
    for(const d of [-1,1]){
      const pt=(x,y)=>[d*(.15+x*(1-y)*5.53),1.68+y*(d<0?13.7:11.5)+x*.4,
        (1-y)*Math.sin(Math.PI*x)*.86];
      for(let i=0;i<5;i++)for(let j=0;j<8;j++){
        const a=i/5,b=(i+1)/5,y=j/8,z=(j+1)/8;
        quad(pt(a,y),pt(b,y),pt(b,z),pt(a,z),j===5&&d<0?paint:d>0?0xe1ecfa:0xfffbee);
      }
    }
    face([0,16,0],[-2.3,15.76,.36],[0,15.27,0],0xdb4230);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(c,3));
    geo.computeVertexNormals();
    const hull=new T.Mesh(geo,cloth);
    hull.name='sagami-yacht';
    place(hull,s,lat,-.35,heading);
    hull.scale.setScalar(size);
    scene.add(hull);
    fleet.push({s,hull,y:hull.position.y,yaw:hull.rotation.y});
  }
  yacht(664,-205,1.07,1.28,0x31588a);
  yacht(731,-340,.9,-1.72,0xb14d35);
  yacht(1648,-294,.93,1.15,0x935124);
  yacht(1742,-228,.81,1.92,0x1c5581);
  yacht(1805,-163,1.12,-1.43,0xb03e21);
  yacht(2215,-276,1.25,1.23,0x36706e);
  yacht(2294,-390,.86,1.77,0x964336);
  return (s,t)=>{
    for(const {s:at,hull,y,yaw} of fleet){
      hull.visible=Math.abs(s-at)<1080;
      if(!hull.visible)continue;
      const phase=t*.86+at*.09;
      hull.position.y=y+.085*Math.sin(phase);
      hull.rotation.set(.12+.051*Math.cos(phase),yaw+.082*Math.cos(phase*.33),.022*Math.sin(phase),'YXZ');
    }
  };
}

// The promenade links the station to the wheel. Paint paths and small
// planting beds into a single ground texture, matching the lamps below.
export function kasaiGarden(T,scene,tex,ground){
  const park=new T.Group(),f=fr(1690);
  park.position.set(f.x+f.rx*208,ground+.21,f.z+f.rz*208);
  park.rotation.y=-f.th;
  scene.add(park);
  const path=y=>174+38*Math.cos(y*.023)+21*Math.sin(y*.051);
  const lawn=tex(512,1024,(c,w,h)=>{
    c.fillStyle='#86a560';c.fillRect(0,0,w,h);
    c.scale(w/373,h/850);
    for(let i=0;i<1760;i++){
      c.fillStyle=['#cdce8020','#4f795323','#9baa5622'][i%3];
      c.beginPath();c.ellipse(rnd(i)*373,rnd(i+77)*850,6+rnd(i+2)*31,7+rnd(i+5)*12,rnd(i+6)*2,0,Math.PI*2);c.fill();
    }
    const curve=draw=>{
      c.beginPath();draw();
      for(const [width,color] of [[16,'#396453'],[13,'#e5d0ac'],[10,'#c19d78']]){
        c.strokeStyle=color;c.lineWidth=width;c.stroke();
      }
    };
    curve(()=>{for(let y=-10;y<866;y+=2)c.lineTo(path(y),y);});
    curve(()=>{c.moveTo(0,340);c.bezierCurveTo(142,348,69,534,198,506);c.lineTo(373,462);});
    curve(()=>c.arc(189.5,515,64,0,Math.PI*2));
    for(let i=0;i<6400;i++){
      c.fillStyle=i%2?'#42614424':'#e2d4842c';c.fillRect(rnd(i+34)*373,rnd(i+126)*850,1.2,1.5);
    }
  });
  const g=new T.PlaneGeometry(373,850,20,40).rotateX(-Math.PI/2);
  const floor=new T.Mesh(g,new T.MeshLambertMaterial({map:lawn}));
  floor.receiveShadow=true;
  park.add(floor);
  const marker=new T.Object3D(),n=44;
  const heads=new T.InstancedMesh(new T.SphereGeometry(.53,6,4),new T.MeshLambertMaterial({color:0xfbf0d7}),n);
  const poles=new T.InstancedMesh(new T.CylinderGeometry(.095,.14,4.8,6),new T.MeshLambertMaterial({color:0x465753}),n);
  park.add(heads,poles);
  for(let i=0;i<n;i++){
    const y=9+19.25*i;
    marker.position.set(path(y)-196,2.4,y-425); marker.updateMatrix();poles.setMatrixAt(i,marker.matrix);
    marker.position.y=4.9;marker.updateMatrix();heads.setMatrixAt(i,marker.matrix);
  }
  return lamps=>heads.material.emissive.setHex(0xffc67c).multiplyScalar(lamps);
}
