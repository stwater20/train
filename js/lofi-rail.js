import {makeGrove} from './lofi-grove.js?v=2026123006';

// Distances are measured along the centre line. A common radius keeps
// repeating bridge spans, both bogies and the trackside lamps in register.
export function place(node, s, radius, z=0){
  const a=s/radius;
  node.rotation.y=a;
  node.position.set((radius+z)*Math.sin(a),0,(radius+z)*Math.cos(a)-radius);
}
export function viaduct(T,scene,radius){
  const snow=scene==='snow',bay=scene==='bay',summer=scene==='valley';
  const group=makeGrove(T,scene);
  const cube=new T.BoxGeometry(), P=cube.attributes.position;
  const vertex=[],color=[],index=[],lit=[],brass=new T.Color();
  let seed=712120;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  function box(x,y,z,w,h,d,paint,tilt=0,glow=false){
    const offset=vertex.length/3,c=Math.cos(tilt),s=Math.sin(tilt);
    brass.set(paint);
    for(let i=0;i<P.count;i++){
      const u=P.getX(i)*w,v=P.getY(i)*h;
      vertex.push(x+c*u-s*v,y+c*v+s*u,z+P.getZ(i)*d);
      color.push(brass.r,brass.g,brass.b);
    }
    for(const i of cube.index.array)(glow?lit:index).push(offset+i);
  }
  function beam(x,y,X,Y,z,d,col){
    box((x+X)/2,(y+Y)/2,z,Math.hypot(X-x,Y-y),d,d,col,Math.atan2(Y-y,X-x));
  }
  const ink=bay?0x283150:0x41455b,iron=bay?0x80443f:0x444963;
  for(let i=-27.5;i<27.5;i+=2.5){
    const x=i+1.25;
    box(x,-.46,0,2.51,.45,4.6,summer?0x816951:0x5a5867);
    for(const f of [-1,1]){
      box(x,-.114,f*.58,2.52,.16,.094,0x583d37);
      box(x,-.022,f*.58,2.52,.052,.12,0xb7bfce);
      if(bay){
        box(x,-.28,2.34*f,2.52,.22,.38,0xaf7757);
        box(x,-1.29,1.98*f,2.52,1.34,.22,iron);
        box(x,-1.99,1.98*f,2.52,.18,.52,ink);
        box(x,-1.02,2.12*f,.18,1.69,.16,0xb86448);
        beam(i,-1.89,i+2.5,-.45,2.13*f,.13,0x994133);
        box(i,.18,2.32*f,.058,.85,.058,ink);
        for(const y of [.2,.59])box(x,y,2.32*f,2.52,.055,.058,0xb89171);
      }else{
        box(x,-.42,1.78*f,2.52,.51,1.35,snow?0xbcd5f4:0x746e54);
        for(let j=0;j<19;j++){
          const z=2.24+random()*.8;
          box(i+random()*2.5,-.34-(z-2.24)*1.42+random()*.22,z*f,.74,.38,.58,
              snow?[0xb9ddff,0x95b5e0,0xe5f1ff][j%3]:[0x486934,0x82a133,0x9faf41][j%3],random()*.34-.17);
        }
        for(let j=0;j<6;j++)box(i+j*.42,-.12+(random()-.5)*.16,1.98*f,.7,.26,.84,snow?0xedfaff:0x93ab3e);
      }
    }
    if(!bay){
      for(let j=0;j<15;j++){
        const z=3.14+random()*1.65;
        box(i+random()*2.5,-1.78-random()*.45,z,.74,.47,.82,snow?[0x9fbcea,0xf0f3ff,0xccddff][j%3]:[0x586f29,0x88a937,0x436b25][j%3],random()*.3-.15);
      }
      box(x,-1.29,0,2.55,1.35,6,snow?0xaabfd8:0x567f2e);
      box(x,-2.9,0,2.56,2.1,10,snow?0xa6c1df:0x305532);
      box(x,-4,0,2.65,2.7,17,snow?0x8296bf:0x384f22);
      box(x,-2.09,0,2.62,.39,10,snow?0xccddf4:0x729834);
    }
    for(let k=0;k<4;k++){
      box(i+k*.625,-.207,0,.24,.12,2.04,k%2?0x62443b:0x50382c);
      for(const f of [-1,1])box(i+k*.625,-.135,.58*f,.19,.03,.25,0x48435a);
    }
  }
  for(let k=0;k<4;k++){
    const x=k*13.75-20.625;
    if(bay){
      box(x,-2.42,0,2.1,.69,4.88,0x53485e);
      box(x,-6,0,1.45,6.7,3.68,0x363952);
      box(x,-4.9,0,2.12,.42,4.23,0x695263);
    }
    if(k%2===0){
      const z=-2.65;
      if(summer){
        box(x,2.6,z,.18,7.5,.18,0x684a38);
        for(const y of [5.38,6.05]){
          box(x,y,z,.15,.14,1.91,0x644637);
          for(const f of [-1,1]){
            box(x,y+.14,z+.73*f,.1,.22,.1,0xced7c5);
            for(let j=0;j<10;j++){
              const u=x+2.75*j,drop=q=>y+.24-.7*Math.sin(q*Math.PI/10);
              // Continue the last span across the repeat seam.
              beam(u,drop(j),u+2.75,drop(j+1),z+.73*f,.034,0x252938);
            }
          }
        }
      }else{
        box(x,2.45,z,.12,6.05,.12,ink);
        box(x,5.46,z+.32,.14,.09,.8,ink);
        box(x,5.37,z+.72,.58,.15,.44,0x625054);
        box(x,5.24,z+.72,.48,.16,.39,0xffeca8,0,true);
        box(x,.21,z,.37,1.5,.37,ink);
        if(snow)box(x,5.51,z+.72,.66,.13,.51,0xe8edff);
      }
    }
  }
  // Wrap cable ends around the same centre as the next copy of the span.
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertex,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
  geo.setIndex(index.concat(lit));geo.addGroup(0,index.length,0);geo.addGroup(index.length,lit.length,1);
  const surface=new T.Mesh(geo,[new T.MeshPhongMaterial({vertexColors:true,shininess:14,specular:0x181d29}),new T.MeshBasicMaterial({vertexColors:true})]);
  surface.receiveShadow=true;surface.castShadow=true;
  group.add(surface);
  for(const obj of group.children){
    const geo=obj.geometry,p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const a=p.getX(i)/radius,r=radius+p.getZ(i);
      p.setXYZ(i,r*Math.sin(a),p.getY(i),r*Math.cos(a)-radius);
    }
    if(obj===surface)geo.computeVertexNormals();
  }
  cube.dispose();
  return group;
}
