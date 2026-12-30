// One pickable mesh per toy. Identical toys share their mesh data until the
// last player removes one. No textures, global caches or animation timers.
import * as T from 'three';
import { disposeTree } from './corridor.mjs';
import { lifetime, specs, toyPose } from './interactions.mjs';

const TAU = Math.PI * 2;
function model(kind) {
  const xyz=[], normals=[], colors=[], indices=[];
  const p=new T.Vector3(), tint=new T.Color();
  function part(shape,color,x=0,y=0,z=0,w=1,h=1,d=1) {
    const attrs=shape.attributes, offset=xyz.length/3;
    tint.set(color);
    for(let i=0;i<attrs.position.count;i++){
      p.fromBufferAttribute(attrs.position,i);
      xyz.push(x+p.x*w,y+p.y*h,z+p.z*d);
      p.fromBufferAttribute(attrs.normal,i);
      p.set(p.x/w,p.y/h,p.z/d).normalize();
      normals.push(p.x,p.y,p.z);
      colors.push(tint.r,tint.g,tint.b);
    }
    for(const j of shape.index.array)indices.push(offset+j);
    shape.dispose();
  }
  const oval=(color,x,y,z,w,h,d,n=10)=>part(new T.SphereGeometry(1,n,Math.ceil(n*.65)),color,x,y,z,w,h,d);
  const cube=(...args)=>part(new T.BoxGeometry(),...args);
  if(kind==='ball'){
    const panels=[0xff4943,0xfff9eb,0x009dde,0xffcc25,0xfff9eb,0x12ccb1,0xfb527e,0xfff9eb];
    panels.forEach((color,i)=>part(new T.SphereGeometry(.177,4,16,i*TAU/8,TAU/8),color));
    for(const sign of [-1,1])oval(0xfff9ea,0,sign*.17,0,.057,.011,.057,20);
  }else if(kind==='duck'){
    oval(0xffc014,0,-.035,-.01,.131,.085,.154,20);
    oval(0xffd636,0,.065,.049,.104,.096,.098,20);
    oval(0xffc623,0,-.006,-.138,.066,.049,.057);
    oval(0xf66a09,0,.035,.145,.065,.018,.046,16);
    oval(0xff8b17,0,.05,.146,.073,.018,.051,16);
    for(const sign of [-1,1]){
      oval(0xffda36,sign*.105,-.028,-.032,.047,.054,.086);
      oval(0x24212a,sign*.056,.087,.13,.015,.018,.014);
      oval(0xffffff,sign*.053,.094,.141,.005,.006,.005,6);
      oval(0xff9545,sign*.077,.057,.115,.018,.008,.01);
    }
  }else{
    // Open wooden railway bento, rice, sesame, pork cutlet, egg and greens.
    cube(0xc47837,0,-.015,0,.276,.078,.236);
    cube(0xbd3131,0,-.014,0,.28,.034,.24);
    cube(0xf3bb74,0,.018,0,.286,.019,.246);
    cube(0xfff8dc,0,.032,0,.259,.014,.216);
    for(let i=0;i<12;i++)oval(0x5a3723,.046+.062*Math.sin(83*i),.04,.06+.033*Math.cos(14*i),.004,.002,.002,6);
    for(let i=0;i<4;i++){
      oval(0x8d3815,-.067,.049,.074-i*.035,.053,.018,.023);
      oval(0xe9872b,-.067,.057,.074-i*.035,.05,.014,.021);
    }
    oval(0xfff9da,.074,.051,-.046,.05,.022,.042,16);
    oval(0xffa314,.073,.069,-.046,.027,.008,.024);
    for(let i=0;i<4;i++)oval(i%2?0x477b1a:0x7bb62d,-.095+i*.032,.056,-.077,.031,.026,.027);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  return new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true,fog:false}));
}

function shadow() {
  const disc=new T.CircleGeometry(1,20);
  const rgba=new Float32Array(disc.attributes.position.count*4);
  rgba[3]=.55;
  disc.setAttribute('color',new T.BufferAttribute(rgba,4));
  const mesh=new T.Mesh(disc,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,fog:false}));
  mesh.rotation.x=-Math.PI/2;
  mesh.position.y=.007;
  return mesh;
}

export function createToys(){
  const group=new T.Group(),live=new Map();
  group.name='aisle-toys';
  function spawn({id,kind}){
    const existing=group.children.find(g=>g.name===kind);
    const node=existing?.clone()??new T.Group().add(model(kind),shadow());
    node.name=kind;
    const [body,shade]=node.children;
    node.userData=body.userData={action:'kick',itemId:id};
    shade.raycast=()=>{};
    group.add(node);
    live.set(id,node);
    return node;
  }
  function update(items,now,sys){
    let moving=false;
    const ids=new Set();
    group.position.x=sys==='thsr'?-.256:0;
    for(const item of items||[]){
      const {id,kind,born}=item;
      if(!Object.hasOwn(specs,kind)||now-born>=lifetime)continue;
      ids.add(id);
      const node=live.get(id)||spawn(item),[body,shade]=node.children;
      const t=Math.max(0,(now-born)/1000);
      const {x,h,z,moving:active}=toyPose(item,now,sys);
      moving||=active;
      node.position.set(x,0,z);
      body.position.y=.005+specs[kind].clearance+h;
      const lift=Math.min(1,h*6.4);
      if(kind==='ball'){
        body.rotation.set(z/.177,.68*id+lift*.3,.65+x*4);
      }else if(kind==='duck'){
        body.rotation.set(-.25*lift*Math.sin(t*10),.42*Math.sin(id)+lift*.96*Math.sin(t*5),lift*.29*Math.sin(t*8));
      }else{
        body.rotation.set(lift*(.73+.28*Math.cos(t*8)),.2*Math.sin(id)+.58*lift*Math.sin(t*5),.23*lift*Math.cos(t*7));
      }
      const radius=.24/(1+h*1.5);
      shade.scale.set(radius,radius,1);
    }
    for(const [id,node] of live){
      if(ids.has(id))continue;
      live.delete(id);
      group.remove(node);
      if(!group.children.some(other=>other.name===node.name))disposeTree(node);
    }
    return moving;
  }
  return {group,update};
}
