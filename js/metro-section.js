// A removable-roof view for the platform tour. Every slab is made from the
// same track/edge records as the ride. Longitudinal distances are compressed
// and the decks separated so the lower platforms can be inspected on a phone.
'use strict';
function metroSectionView(T,st){
  const level=d=>d.level?.startsWith('B')?-parseInt(d.level.slice(1)):parseInt(d.level)||0;
  const data=(st.decks.length?st.decks:[st.deck]).slice().sort((a,b)=>level(b)-level(a));
  const attached=data.filter(d=>!d.detached);
  const home=st.deck.detached?[st.deck]:attached;
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,600);
  scene.background=new T.Color(0x142c40);
  const geom=new T.BoxGeometry(1,1,1);
  const shade=[];
  for(let i=0;i<geom.attributes.position.count;i++){
    const n=geom.attributes.normal;
    const k=.62+.38*n.getY(i)-.15*n.getX(i)+.07*n.getZ(i);
    shade.push(k,k,k);
  }
  geom.setAttribute('color',new T.Float32BufferAttribute(shade,3));
  const paint=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const dummy=new T.Object3D(),tint=new T.Color();
  const cross=new Set(['BL12','R10','R11','G14','R13','O11','O08','G15','BL14','O07',
    'BR09','R05','BR10','BL15','BR11','G16','Y08','K09','Y20','A3','G04','Y07']);
  const dark=0x1a3040,glass=0x295261,steel=0xb5c5ca,ivory=0xf2f0e4;
  function model(deck,idx){
    const {edges,rails,bounds}=metroSection(deck);
    const center=(bounds[0]+bounds[1])/2,span=bounds[1]-bounds[0],items=[];
    const box=(x,y,z,w,h,d,c,az=0)=>items.push([x,y,z-center,w,h,d,c,az]);
    const dir=deck===st.deck?st.banks.find(b=>b.boarding).index:-1;
    const current=edges[dir];
    const mezz=deck.level?.includes('F');
    // Concrete section, recessed ballast channels, rail seats and conductor.
    box(0,-1.05,center,92,1.42,span,0x6b8290);
    box(0,-1.81,center,89,.34,span-.8,0x394e60);
    for(const z of rails){
      box(0,-.25,z,92,.25,3.78,0x40505d);
      for(let i=-45;i<=45;i+=.95)box(i,.008,z,.33,.23,2.76,0x889293);
      for(const s of [-1,1]){
        box(0,.18,z+s*.76,92,.22,.14,0xe4e8e4);
        box(0,.01,z+s*1.52,92,.25,.13,0x212e32);
      }
    }
    // Platforms are shared, with independent paint, doors and signs on
    // each face. A through track without a platform receives no furniture.
    for(const bank of edges){
      const {x:z,side,island}=bank;
      const badge=METRO.lines[bank.key]?.color||'#708292';
      const u=n=>z+side*n;
      const half=['v','k','c'].includes(bank.key)?7.35:8.85;
      const width=half-1.74;
      box(0,.49,u(1.74+width/2),84,1.62,width,0xb1bdc1);
      box(0,1.38,u(1.74+width/2),84,.18,width,0xe3e2d6);
      box(0,1.5,u(2.44),84,.075,.34,0xffcb54);
      box(0,1.51,u(2.86),84,.05,.11,0xfdfaed);
      box(0,.56,u(1.73),83,.49,.07,badge);
      for(let j=-39;j<=39;j+=6){
        if(half>8){
          box(j,2.15,u(2.02),5.87,1.38,.1,0x9cbec6);
          box(j,2.89,u(2.02),5.94,.14,.18,badge);
          for(const v of [-1,1])box(j+v*1.16,2.2,u(2),.21,1.59,.17,steel);
        }
        for(const v of [-1,1])box(j+v*1.12,1.52,u(3.58),.15,.045,1.4,ivory);
      }
      for(let j=-36;j<=36;j+=12){
        const x=u(4.94);
        box(j,1.51,x,1.25,.06,1.19,0xb4b7ad);
        box(j,3.69,x,.57,4.46,.62,mezz?steel:ivory);
        box(j,3.82,x,.6,.53,.65,badge);
        box(j,5.92,x,.92,.17,1.8,steel);
        box(j-2.6,5.23,x,4.7,.97,.19,dark);
        box(j-2.6,5.59,x+.11,4.6,.19,.05,badge);
        box(j-2.6,5.18,x+.11,3.12,.12,.05,ivory);
        if(j<36){
          for(let t=0;t<3;t++)box(j+5,2.04,u(half-1.5+t*.22),3.6,.17,.19,0xb4794c);
          for(const k of [4,6])box(j+k,1.74,u(half-1.26),.3,.5,.6,dark);
        }
      }
      // Paired escalators, stainless landing rails and glass lift shafts.
      if(island&&side<0)continue;
      const x=u(island?half:half-1.73);
      for(const j of [-23,13]){
        box(j+3.7,1.5,x,8.18,.08,3.28,dark);
        for(let t=0;t<17;t++)box(j+t*.45,1.55+t*.11,x,.46,.26+t*.22,2.8,0x82919a);
        for(const d of [-1.42,0,1.42]){
          box(j+3.55,3.64,x+d,8.43,.9,.16,steel,.449);
          box(j+3.55,4.16,x+d,8.46,.16,.2,dark,.449);
        }
      }
      box(-3,3.99,x,3.38,5,2.8,glass);
      for(const h of [2,4.7,6.4])box(-3,h,x,3.52,.21,3,steel);
      for(const k of [-1,1])box(-3+1.56*k,4,x,.17,5,2.93,steel);
    }
    // Only the selected service has a consist. Passing tracks stay open.
    if(current){
      const z=current.x,band=ROUTE.color;
      const cars=Math.min(5,ROUTE.cars),len=Math.min(17,73/cars);
      for(let j=0;j<cars;j++){
        const x=(j-(cars-1)*.5)*len;
        box(x,.74,z,len-.7,.83,2.52,dark);
        box(x,2.41,z,len-.32,2.87,3.01,ivory);
        box(x,3.83,z,len-.49,.42,2.81,0xc5d3d7);
        box(x,4.15,z,len*.54,.24,1.93,0x95abb5);
        for(const k of [-1,1]){
          const a=z+k*1.518;
          box(x,1.77,a,len-.31,.42,.08,band);
          box(x,2.81,a,len-.35,1.16,.06,glass);
          for(let i=-2;i<=2;i++)box(x+i*len/5,2.79,a+k*.047,.24,1.25,.06,steel);
          for(const d of [-1,1]){
            const t=x+d*len*.29;
            box(t,2.37,a+k*.1,1.51,2.35,.09,0xb1bec5);
            box(t,2.76,a+k*.16,1.26,1.02,.06,glass);
            box(t,2.33,a+k*.2,.083,2.26,.08,dark);
          }
        }
      }
      for(const k of [-1,1]){
        const x=k*(len*cars/2-.1);
        box(x,2.7,z,.26,1.94,2.85,dark);
        box(x+k*.045,1.43,z,.22,.6,2.89,band);
        for(const d of [-1,1])box(x+k*.15,2,z+d,.16,.2,.56,k===1?0xfff3b0:0xf45432);
      }
    }
    const mesh=new T.InstancedMesh(geom,paint,items.length);
    items.forEach(([x,y,z,w,h,d,c,rz],i)=>{
      dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,0,rz);dummy.updateMatrix();
      mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,tint.set(c));
    });
    mesh.frustumCulled=false;
    scene.add(mesh);
    const rightAngle=cross.has(st.code)&&attached.indexOf(deck)>0;
    return {deck,mesh,span,rightAngle,edges};
  }
  const parts=data.map(model);
  function draw(renderer,img,w,h,turn,pitch,focus){
    const aspect=w/h,portrait=aspect<1;
    const show=parts.filter(({mesh,deck})=>{
      mesh.visible=focus?deck===focus:home.includes(deck);
      return mesh.visible;
    });
    const top=data.length>1?42:6, bottom=42;
    const screen=img.canvas.clientHeight;
    const usable=Math.max(.48,(screen-top-bottom)/screen);
    const angle=(portrait?.91:.44)+turn,el=clamp(.55+pitch,.15,1.48);
    cam.position.set(182*Math.sin(angle)*Math.cos(el),182*Math.sin(el),182*Math.cos(angle)*Math.cos(el));
    cam.lookAt(0,0,0);cam.updateMatrixWorld();
    const b=new T.Box3(),point=new T.Vector3();
    for(const [i,part] of show.entries()){
      const {mesh,span}=part;
      mesh.rotation.y=part.rightAngle&&show.length>1?Math.PI/2:0;
      mesh.position.set(0,((show.length-1)/2-i)*(portrait?47:37),0);
      mesh.updateMatrixWorld();
      for(const x of [-46,46])for(const z of [-span/2,span/2])for(const y of [-2,6.7]){
        b.expandByPoint(point.set(x,y,z).applyMatrix4(mesh.matrixWorld).applyMatrix4(cam.matrixWorldInverse));
      }
    }
    const height=Math.max((b.max.x-b.min.x)/aspect*1.11,(b.max.y-b.min.y)*1.07/usable);
    const x=(b.min.x+b.max.x)/2,y=(b.min.y+b.max.y)/2+height*(top-bottom)/(2*screen);
    cam.left=x-height*aspect/2;cam.right=x+height*aspect/2;cam.top=y+height/2;cam.bottom=y-height/2;
    cam.updateProjectionMatrix();
    renderer.setRenderTarget(null);renderer.render(scene,cam);
    img.drawImage(renderer.domElement,0,0,w,h);
    const unit=w/img.canvas.clientWidth;
    img.save();img.scale(unit,unit);
    const H=h/unit;
    for(const {mesh,deck,edges} of show){
      const p=point.set(0,0,0).applyMatrix4(mesh.matrixWorld).project(cam);
      const sy=Math.max(18,Math.min(H-18,(1-p.y)*H/2));
      const current=deck===st.deck;
      const text=deck.level||METRO.lines[edges.find(e=>e.key).key].badge;
      img.font='bold 15px system-ui';img.textBaseline='middle';img.textAlign='center';
      const width=Math.max(44,img.measureText(text).width+16);
      img.fillStyle=current?'#ffd15a':'#ecf4f6';img.beginPath();
      if(img.roundRect)img.roundRect(10,sy-14,width,28,6);else img.rect(10,sy-14,width,28);
      img.fill();
      img.fillStyle='#122736';img.fillText(text,10+width/2,sy);
    }
    img.restore();
  }
  function dispose(){
    for(const {mesh} of parts)mesh.dispose();
    paint.dispose();geom.dispose();
  }
  return {draw,dispose,data,home};
}
