// Small static model builder. Group repeated parts by primitive, not by
// object or paint colour. Label faces share a single atlas per station.
import * as T from 'three';

export const pi=Math.PI;
export const ink=0x193747,teal=0x137675,brass=0xe9aa4e,cream=0xfff4d6,
  amber=0xff9028,red=0xb64031,steel=0x576b70,wood=0x98532f,sandal=0xc17a43;

export function seeded(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
export function texture(w,h,draw){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;draw(canvas.getContext('2d'));
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}
export function text(c,words,x,y,size,color='#fff',max=1000){
  c.fillStyle=color;
  c.textAlign='center';c.textBaseline='middle';
  c.font='900 '+size+'px "PingFang TC","Microsoft JhengHei",sans-serif';
  c.fillText(words,x,y,max);
}

export function createKit(art){
  const unlit=new T.MeshBasicMaterial({toneMapped:false});
  const paint=new T.MeshLambertMaterial();
  const boxGeo=new T.BoxGeometry(),tubeGeo=new T.CylinderGeometry(1,1,1,6);
  const rockGeo=new T.IcosahedronGeometry(1,0),coneGeo=new T.CylinderGeometry(.12,1,1,8);
  const discGeo=new T.CylinderGeometry(1,1,1,20),potGeo=new T.CylinderGeometry(1,1,1,10);
  const feather=texture(128,128,c=>{
    for(let i=0;i<18;i++){
      const p=2+i*2;
      c.fillStyle='rgba(255,255,255,.085)';
      c.beginPath();c.roundRect(p,p,128-p*2,128-p*2,9);c.fill();
    }
  });
  const shadeMat=new T.MeshBasicMaterial({map:feather,color:0x151727,transparent:true,depthWrite:false,opacity:.5});
  const shadowGeo=new T.PlaneGeometry(1,1);
  const atlas=texture(2048,2048,()=>{}),ctx=atlas.image.getContext('2d');
  const signs=new T.MeshBasicMaterial({map:atlas,alphaTest:.35,toneMapped:false});
  const icons=new Map();
  let left=3,top=3,row=0;
  function label(key,paint,w=504,h=120){
    if(icons.has(key))return icons.get(key);
    if(left+w>2046){top+=row+6;left=3;row=0;}
    if(top+h>2046)throw new RangeError('Station label atlas is full');
    ctx.save();ctx.translate(left,top);ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
    if(typeof paint==='string'){
      ctx.fillStyle='#163446';ctx.fillRect(0,0,w,h);
      text(ctx,paint,w/2,h*.54,h*.69,'#fffde6',w*.91);
    }else paint(ctx,w,h);
    ctx.restore();
    const id=[left/2048,1-(top+h)/2048,(left+w)/2048,1-top/2048];
    icons.set(key,id);left+=w+6;row=Math.max(row,h);
    atlas.needsUpdate=true;
    return id;
  }
  const m=new T.Matrix4(),p=new T.Vector3(),size=new T.Vector3(),q=new T.Quaternion(),
    e=new T.Euler(),angle=new T.Vector3(),up=new T.Vector3(0,1,0);
  function batch(parent,painted=paint){
    const instances=new Map(),points=[],uv=[];
    function part(geometry,mat,color,x,y,z,w,h,d,rx=0,ry=0,rz=0,orient){
      if(!instances.has(geometry))instances.set(geometry,new Map());
      const byMat=instances.get(geometry);
      if(!byMat.has(mat))byMat.set(mat,[]);
      const rot=orient||q.setFromEuler(e.set(rx,ry,rz,'YXZ'));
      m.compose(p.set(x,y,z),rot,size.set(w,h,d));
      byMat.get(mat).push([m.clone(),color]);
    }
    const box=(color,...v)=>part(boxGeo,painted,color,...v);
    const glazing=(...v)=>part(boxGeo,art.glass,0xffffff,...v);
    const lamp=(color,...v)=>part(boxGeo,unlit,color,...v);
    const oval=(color,...v)=>part(rockGeo,painted,color,...v);
    const cone=(color,...v)=>part(coneGeo,painted,color,...v);
    const tube=(color,x,y,z,r,h,rx,rz,lit=false)=>part(painted===paint?potGeo:discGeo,lit?unlit:painted,color,x,y,z,r,h,r,rx,0,rz);
    const shadow=(x,y,z,w,d,yaw=0)=>part(shadowGeo,shadeMat,0xffffff,x,y,z,w*1.65,d*1.65,1,-pi/2,yaw);
    function rod(color,x1,y1,z1,x2,y2,z2,r=.035,lit=false){
      angle.set(x2-x1,y2-y1,z2-z1);
      const length=angle.length();
      if(length<.00001)return;
      part(tubeGeo,lit?unlit:painted,color,(x1+x2)/2,(y1+y2)/2,(z1+z2)/2,r,length,r,0,0,0,
        q.setFromUnitVectors(up,angle.normalize()));
    }
    // Yaw zero faces world +Z. Text stays upright from both platforms.
    function sign(id,x,y,z,w,h,yaw=0,tilt=0){
      const [a,b,c,d]=id;
      q.setFromEuler(e.set(tilt,yaw,0,'YXZ'));
      for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
        p.set(i*w/2,j*h/2,0).applyQuaternion(q);
        points.push(p.x+x,p.y+y,p.z+z);uv.push(i<0?a:c,j<0?b:d);
      }
    }
    function finish(){
      for(const [geo,byMat] of instances)for(const [mat,parts] of byMat){
        const mesh=new T.InstancedMesh(geo,mat,parts.length),paint=new T.Color();
        parts.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,paint.set(c));});
        parent.add(mesh);
      }
      if(points.length){
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(points,3));
        g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
        parent.add(new T.Mesh(g,signs));
      }
    }
    return {box,glazing,lamp,tube,rod,oval,cone,shadow,label,sign,finish};
  }
  return {batch,signs};
}
