// Local metres. The rail head is y=0, the passenger looks out toward side * X.
import * as T from 'three';

function paint(w,h,draw) {
  const canvas = globalThis.document?.createElement('canvas') ??
    (globalThis.OffscreenCanvas && new OffscreenCanvas(w,h));
  if (!canvas) return null;
  canvas.width=w;
  canvas.height=h;
  const c=canvas.getContext('2d');
  if (!c) return null;
  draw(c);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  return texture;
}

// One seamless 14.5 m bay, with warning studs, queue lines and a clear exit lane.
function paving() {
  const texture=paint(512,1024,c=>{
    c.fillStyle='#878d8c';
    c.fillRect(0,0,512,1024);
    const tile=['#c9c7bf','#c3c4be','#c6c5be','#c7c8c1','#c5c6bf'];
    for(let i=0;i<16;i++) for(let j=0;j<32;j++) {
      c.fillStyle=tile[(i*17+j*7+i*j)%tile.length];
      c.fillRect(i*32,j*32,31,31);
    }
    c.fillStyle='#f9f6e4';
    c.fillRect(0,0,8,1024);
    c.fillStyle='#555e5d';
    c.fillRect(10,0,2,1024);
    c.fillStyle='#ffc51b';
    c.fillRect(39,0,24,1024);
    for(let y=0;y<1024;y+=8) for(let x=43;x<63;x+=8) {
      c.fillStyle='#c08a21';c.fillRect(x-2,y+3,5,5);
      c.fillStyle='#ffdf54';c.fillRect(x-2,y+2,4,4);
    }
    for(const center of [256,768]) {
      for(const sign of [-1,1]) {
        c.fillStyle='#337897';
        c.fillRect(70,center+sign*51,118,4);
        c.fillRect(70,center+sign*89,118,4);
        c.fillStyle='#fcfbeb';
        for(const x of [88,125]) {
          const y=center+sign*70;
          c.beginPath();c.moveTo(x,y);c.lineTo(x+14,y-11);c.lineTo(x+14,y+11);c.fill();
        }
      }
      c.fillRect(80,center-3,38,6);
      c.beginPath();c.moveTo(134,center);c.lineTo(114,center+12);c.lineTo(114,center-12);c.fill();
    }
    const shadow=c.createLinearGradient(0,0,512,0);
    shadow.addColorStop(0,'#15233100');
    shadow.addColorStop(.22,'#15233130');
    shadow.addColorStop(.55,'#15233150');
    shadow.addColorStop(1,'#1523311a');
    c.fillStyle=shadow;c.fillRect(0,0,512,1024);
  });
  if (texture) {
    texture.wrapT=T.RepeatWrapping;
    texture.repeat.y=8;
  }
  return texture;
}

function board(label,name,english,accent) {
  return paint(1024,256,c=>{
    c.fillStyle='#fffef4';c.fillRect(0,0,1024,256);
    c.fillStyle=accent;c.fillRect(0,0,1024,20);
    c.fillStyle='#162936';c.fillRect(0,20,191,236);
    c.textAlign='center';c.textBaseline='middle';
    c.fillStyle='#ffffff';c.font='bold 56px sans-serif';c.fillText(label,95,97,154);
    c.font='bold 44px sans-serif';c.fillText('1',95,175);
    c.strokeStyle='#ffffff';c.lineWidth=4;
    c.beginPath();c.arc(95,174,37,0,Math.PI*2);c.stroke();
    c.fillStyle='#172a37';c.font='bold 115px sans-serif';c.fillText(name,605,107,776);
    c.font='600 46px sans-serif';c.fillText(english||'',605,205,776);
  });
}

export function createPlatform(sys,name,english,side=1,lineColor) {
  const group=new T.Group();
  group.name='platform-'+name;
  const hsr=sys==='thsr', metro=sys==='trtc';
  const accent=lineColor||(hsr?'#f27c24':metro?'#057b92':'#196ca4');
  const label=hsr?'高鐵':metro?'捷運':'臺鐵';
  let seed=0;
  for(const ch of name) seed=(seed*31+ch.codePointAt(0))>>>0;
  const steel=0x415764, silver=0x9dafaf, white=0xe1e6e1, dark=0x233645;
  const timber=[0xb27447,0x558583,0xc28c5f,0x527286][seed%4];
  const solid=[],lit=[],signs=[];
  const box=(x,y,z,w,h,d,color,angle=0)=>solid.push([side*x,y,z,w,h,d,color,angle*side]);
  const lamp=(x,y,z,w,h,d,color)=>lit.push([side*x,y,z,w,h,d,color]);
  const deck=new T.Mesh(new T.PlaneGeometry(7.2,116),new T.MeshLambertMaterial({map:paving()}));
  deck.rotation.set(-Math.PI/2,side===1?0:Math.PI,0,'YXZ');
  deck.position.set(side*5.4,1.1,0);
  group.add(deck);
  box(5.53,.41,0,6.94,1.02,116,0x737b7d);
  box(5.4,.99,0,7.2,.19,116,0xc4c4ba);
  box(1.823,1.065,0,.045,.045,116,0xf4edd5);
  for(let z=-56;z<=56;z+=4) {
    box(2.055,.46,z,.07,.91,.05,steel);
    lamp(1.815,.975,z,.03,.06,.5,0xffcc45);
  }
  // V-shaped or gabled sheet roof, with a continuous illuminated soffit.
  const roof=hsr?5.65:metro?5.1:5.28;
  const pitch=hsr ? .105 : metro ? .035 : [-.092,.056,.10][seed%3];
  const height=x=>roof+Math.abs(x-5.4)*Math.tan(pitch);
  for(const dir of [-1,1]) {
    const x=5.4+dir*1.72;
    box(x,height(x),0,3.46/Math.cos(pitch),.15,108,0xbcc9c9,dir*pitch);
    const edge=5.4+dir*3.44;
    box(edge,height(edge)-.045,0,.12,.29,108,white);
    box(edge+dir*.064,height(edge)-.085,0,.02,.105,108,accent);
    for(let k=1;k<=5;k++) {
      const p=5.4+dir*k*.59;
      box(p,height(p)-.103,0,.045,.065,108,k===3?steel:silver);
    }
  }
  box(5.4,roof-.24,0,.36,.32,108,steel);
  for(let z=-48;z<=48;z+=12) {
    box(5.4,(roof+1.1)/2,z,.34,roof-1.1,.38,white);
    box(5.4,1.36,z,.51,.51,.55,steel);
    box(5.4,1.67,z,.38,.11,.42,accent);
    box(5.4,3.65,z,.36,.26,.4,accent);
    box(5.22,2.66,z,.022,1.48,.12,timber);
    for(const dir of [-1,1]) {
      const x=5.4+dir*1.68;
      box(x,height(x)-.24,z,3.42/Math.cos(pitch),.22,.2,steel,dir*pitch);
      box(x,height(x)-.35,z,3.42/Math.cos(pitch),.044,.28,silver,dir*pitch);
      const rise=.79+2*Math.tan(pitch);
      box(5.4+dir,roof-1.13+rise/2,z,Math.hypot(2,rise),.12,.14,steel,dir*Math.atan(rise/2));
      const ledX=5.4+dir*2.46;
      for(const shift of [-2.95,2.95]) {
        box(ledX,height(ledX)-.2,z+shift,.27,.13,4.9,steel);
        lamp(ledX,height(ledX)-.275,z+shift,.185,.04,4.76,0xfff8d8);
      }
    }
  }
  // Open back rail, louvred windbreaks and small planted boxes between bays.
  for(const y of [1.33,1.69,2.15]) box(8.79,y,0,.09,.07,116,steel);
  for(let z=-54;z<=54;z+=4) box(8.79,1.65,z,.092,1.1,.093,steel);
  for(let z=-48;z<=48;z+=24) {
    for(let i=0;i<9;i++) box(8.71,2.3+(.13*i),z,.09,.077,8,timber);
    for(const dz of [-3.94,0,3.94]) box(8.8,2.28,z+dz,.11,2.35,.11,steel);
    box(7.86,1.38,z,.94,.55,3.12,white);
    box(7.86,1.67,z,1.01,.08,3.18,steel);
    for(let j=-3;j<=3;j++) {
      const k=(seed+j+z+60)%3;
      box(7.87,1.85+k*.078,z+j*.395,.74,.43+k*.15,.475,[0x468169,0x627e47,0x7aa060][k],.04*(j%3));
    }
  }
  for(const z of [-42,-18,-6,20,30,42]) {
    // Centre the sign opposite the window seat, 20 m behind the cab.
    for(const dz of [-1.6,1.6]) box(5.87,2.26,z+dz,.11,2.34,.11,steel);
    box(5.81,2.91,z,.15,1.13,4.32,dark);
    signs.push([side*5.723,2.91,z,4.2,1.05,1,0xffffff,0,-side*Math.PI/2]);
    box(5.25,1.34,z,.41,.44,.13,steel);
    box(5.25,1.52,z,.14,.12,2.96,steel);
    for(let i=-2;i<=2;i++) {
      const color=i===2?0xeca64e:accent;
      box(5.21,1.595,z+i*.579,.48,.095,.535,color);
      box(5.47,1.925,z+i*.579,.1,.57,.535,color,-.115);
    }
    for(const dz of [-1.49,1.49]) {
      box(5.27,1.5,z+dz,.13,.78,.09,silver);
      box(5.24,1.9,z+dz,.48,.065,.09,silver);
    }
  }
  // Suspended transverse signs face the cab on approach.
  for(const z of [-47,-23,1,25,49]) {
    for(const x of [2.78,4.42]) box(x,roof-.39,z,.055,.85,.055,steel);
    box(3.6,roof-1.08,z,2.77,.74,.14,dark);
    signs.push([side*3.6,roof-1.08,z+.077,2.64,.66,1,0xffffff]);
  }
  for(const dz of [-57.9,57.9]) {
    for(const y of [1.5,2.14]) box(5.5,y,dz,6.85,.065,.065,silver);
    for(const x of [2.12,4.3,6.6,8.84]) box(x,1.63,dz,.08,1.08,.08,steel);
  }
  // Four draws for the full station, regardless of the number of fittings.
  function batch(items,geometry,material) {
    const mesh=new T.InstancedMesh(geometry,material,items.length);
    const pose=new T.Object3D(),color=new T.Color();
    items.forEach(([x,y,z,w,h,d,c,roll=0,yaw=0],i)=>{
      pose.position.set(x,y,z);
      pose.scale.set(w,h,d);
      pose.rotation.set(0,yaw,roll);
      pose.updateMatrix();
      mesh.setMatrixAt(i,pose.matrix);
      mesh.setColorAt(i,color.set(c));
    });
    group.add(mesh);
  }
  batch(solid,new T.BoxGeometry(),new T.MeshLambertMaterial());
  batch(lit,new T.BoxGeometry(),new T.MeshBasicMaterial({toneMapped:false}));
  batch(signs,new T.PlaneGeometry(),new T.MeshBasicMaterial({map:board(label,name,english,accent),toneMapped:false}));
  return group;
}
