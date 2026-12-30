import * as T from 'three';
import { buildStandardCoach } from '../../js/standard-coach.js?v=2026123101';
import { buildCabinItems } from './cabin-items.mjs?v=2026123101';
import { cabinLayout, coachPitch } from './walk.mjs';

// The original coach paints its upholstery in sRGB and uses the r149 name
// for the texture property. Adapt that single texture locally for r160.
class UpholsteryTexture extends T.CanvasTexture {
  set encoding(value) {
    this.colorSpace = value === T.sRGBEncoding ? T.SRGBColorSpace : T.LinearSRGBColorSpace;
  }
}

// Fixed fittings share a vertex-lit mesh. This keeps the interior lights on
// through bends and avoids a material or draw call for each rail and seat.
export function fittings() {
  const cube = new T.BoxGeometry();
  const cylinder = new T.CylinderGeometry(1, 1, 1, 12);
  // Each bevel gets its own band. This is also used for the many small
  // rounded tray and armrest details in the instanced standard seats.
  const cushion = new T.BoxGeometry(1, 1, 1, 3, 3, 3);
  const p = new T.Vector3(), n = new T.Vector3(), color = new T.Color();
  const corners = cushion.attributes.position;
  const inset = v => Math.abs(v) < .4 ? Math.sign(v) * .35 : v;
  for (let i = 0; i < corners.count; i++) {
    p.fromBufferAttribute(corners, i);
    p.set(inset(p.x), inset(p.y), inset(p.z));
    n.copy(p).clampScalar(-.35, .35);
    p.sub(n).normalize();
    cushion.attributes.normal.setXYZ(i, p.x, p.y, p.z);
    p.multiplyScalar(.15).add(n);
    corners.setXYZ(i, p.x, p.y, p.z);
  }
  const dummy = new T.Object3D(), normal = new T.Matrix3();
  return function batch(parent) {
    const xyz = [], rgb = [], triangles = [];
    function shape(geometry, paint, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
      if (geometry.type === 'BoxGeometry' && geometry.parameters.widthSegments > 3) geometry = cushion;
      dummy.position.set(x, y, z);
      dummy.scale.set(w, h, d);
      dummy.rotation.set(rx, ry, rz);
      dummy.updateMatrix();
      normal.getNormalMatrix(dummy.matrix);
      color.set(paint);
      const offset = xyz.length / 3, attr = geometry.attributes;
      for (let i = 0; i < attr.position.count; i++) {
        p.fromBufferAttribute(attr.position, i).applyMatrix4(dummy.matrix);
        n.fromBufferAttribute(attr.normal, i).applyNormalMatrix(normal);
        const falloff = 1 - .27 * Math.exp(-Math.abs(p.y) * 4) - .055 * Math.abs(p.x);
        const bevel = .13 * Math.abs(n.y * n.x) + .09 * Math.abs(n.y * n.z);
        const light = (.87 + n.y * .17 + n.z * .085 + n.x * .048 + p.y * .047) * falloff + bevel;
        xyz.push(p.x, p.y, p.z);
        rgb.push(color.r * light, color.g * light, color.b * light);
      }
      const index = geometry.index;
      for (let i = 0; i < (index ? index.count : attr.position.count); i++) {
        triangles.push(offset + (index ? index.getX(i) : i));
      }
    }
    function finish(count = 0) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
      g.setIndex(triangles);
      const m = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false });
      const mesh = count ? new T.InstancedMesh(g, m, count) : new T.Mesh(g, m);
      parent.add(mesh);
      return mesh;
    }
    return {
      shape, finish,
      box: (...args) => shape(cube, ...args),
      pad: (...args) => shape(cushion, ...args),
      tube: (c, x, y, z, r, h, rx = 0, rz = 0) => shape(cylinder, c, x, y, z, r, h, r, rx, 0, rz),
    };
  };
}

export function texture(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'));
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function floor(group, width, sys, aisleX) {
  const map = texture(256, 1024, c => {
    const high = sys === 'thsr', metro = sys === 'trtc';
    const gradient = c.createLinearGradient(0, 0, 256, 0);
    const mid = .5 + aisleX / width;
    const center = high ? '#988a74' : metro ? '#9caeb2' : '#747f89';
    const spread = metro ? .31 : .18;
    for (const [t, color] of [[0,'#222c34'],[mid-spread,'#36424b'],[mid-spread*.54,center],
      [mid,high?'#b1a28a':metro?'#bbcbcc':'#8b939c'],[mid+spread*.54,center],[mid+spread,'#36424b'],[1,'#222c34']]) {
      gradient.addColorStop(t, color);
    }
    c.fillStyle = gradient;
    c.fillRect(0, 0, 256, 1024);
    // Fine, deterministic flecks in the nonslip floor and shafts of window light.
    let seed = 741;
    const rnd = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
    for (let i = 0; i < 12000; i++) {
      c.fillStyle = i % 2 ? '#ffffff25' : '#10171e25';
      c.fillRect(rnd() * 256, rnd() * 1024, 1, 1.6);
    }
    c.transform(1, .17, 0, 1, 0, -24);
    for (let y = 0; y < 1024; y += metro ? 128 : 54) {
      const shaft = c.createLinearGradient(0, y, 0, y + 42);
      shaft.addColorStop(0, '#dfffff00');
      shaft.addColorStop(.22, '#dfffff27');
      shaft.addColorStop(.85, '#fffadf1c');
      shaft.addColorStop(1, '#dfffff00');
      c.fillStyle = shaft;
      c.fillRect(24, y, 187, 42);
    }
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(width, 19.14),
    new T.MeshBasicMaterial({ map, toneMapped: false, fog: false }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = .003;
  group.add(mesh);
}

// The two sides have actual openings. A translucent film just outside the
// reveals catches the ceiling lights, leaving the passing world visible.
function glazing(group, panes, span, metro) {
  const map = texture(512, 256, c => {
    const sky = c.createLinearGradient(0, 0, 0, 256);
    sky.addColorStop(0, '#d2ebfcbc');
    sky.addColorStop(.55, '#cce7f809');
    sky.addColorStop(1, '#82a6ce65');
    c.fillStyle = sky;
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = '#fff8d9db';
    c.shadowColor = '#fff9e7';
    c.shadowBlur = 8;
    c.fillRect(0, 34, 512, 5);
    c.shadowBlur = 0;
    c.fillRect(0, 45, 512, 1);
    if (metro) {
      c.fillStyle = '#e8faff80';
      c.fillRect(0, 62, 512, 3);
      for (let x = 77; x < 512; x += 171) {
        c.fillRect(x - 2, 65, 4, 22);
        c.lineWidth = 4;
        c.strokeStyle = '#fffdeaad';
        c.beginPath(); c.arc(x, 98, 12, 0, 2 * Math.PI); c.stroke();
      }
    } else {
      for (const x of [40, 298]) {
        c.fillStyle = '#71889799';
        c.beginPath(); c.roundRect(x, 193, 184, 128, 32); c.fill();
        c.fillStyle = '#fff9eaa8';
        c.fillRect(x + 39, 194, 106, 21);
      }
    }
  });
  const film = new T.InstancedMesh(new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ map, transparent: true, opacity: .16, depthWrite: false,
      toneMapped: false, fog: false }), panes.length * 2);
  const mount = new T.Object3D();
  let index = 0;
  for (const side of [-1, 1]) {
    mount.rotation.y = -side * Math.PI / 2;
    for (const [z, w, sill, top] of panes) {
      mount.position.set(side * (span + .09), (sill + top) / 2, z);
      mount.scale.set(w + .05, top - sill + .04, 1);
      mount.updateMatrix();
      film.setMatrixAt(index++, mount.matrix);
    }
  }
  film.name = 'window-reflections';
  group.add(film);
}

// Longitudinal metro bays. The commuter simulation's global TRAIN, ROUTE
// and live timetable do not exist inside the independently loaded map.
function metroCar({ box, pad, tube, shape }, span) {
  const panes = [], steel = 0xbac9d0, rubber = 0x263846;
  function reveal(w, h, lip, r) {
    const x = w / 2, y = h / 2, a = x - lip, b = y - lip;
    const frame = new T.Shape();
    frame.moveTo(-x, -y); frame.lineTo(-x, y); frame.lineTo(x, y);
    frame.lineTo(x, -y); frame.closePath();
    const hole = new T.Path();
    hole.moveTo(-a + r, -b); hole.lineTo(a - r, -b); hole.quadraticCurveTo(a, -b, a, -b + r);
    hole.lineTo(a, b - r); hole.quadraticCurveTo(a, b, a - r, b);
    hole.lineTo(-a + r, b); hole.quadraticCurveTo(-a, b, -a, b - r);
    hole.lineTo(-a, -b + r); hole.quadraticCurveTo(-a, -b, -a + r, -b);
    frame.holes.push(hole);
    return new T.ShapeGeometry(frame, 5);
  }
  const rim = reveal(1.68, 1.1, .043, .105);
  const seal = reveal(1.68, 1.1, .069, .09);
  const leaf = reveal(.72, 1.13, .109, .078);
  const gasket = reveal(.72, 1.13, .134, .069);
  const handle = new T.TorusGeometry(.062, .012, 7, 20);
  for (const side of [-1, 1]) {
    const x = span * side, yaw = -side * Math.PI / 2;
    box(0xe1e9e9, x, 2.223, 0, .08, .36, 19.14);
    box(0x487a94, x - side * .046, 2.069, 0, .025, .053, 19.14);
    for (const end of [-1, 1]) box(0xe2e8e8, x, 1.03, end * 8.75, .08, 2.06, 1.66);
    for (const bay of [-4.8, 0, 4.8]) {
      box(0xe1e8e9, x, .44, bay, .08, .88, 3.36);
      box(0xdfe9ea, x, 2.01, bay, .08, .087, 3.36);
      box(0x586b77, side * 1.1, .218, bay, .47, .39, 3.08);
      box(0x2c4355, side * 1.08, .07, bay, .458, .14, 3.08);
      for (const d of [-1, 1]) {
        const z = bay + d * .84;
        shape(rim, steel, x, 1.421, z, 1, 1, 1, 0, yaw);
        shape(seal, rubber, x + side * .017, 1.421, z, 1, 1, 1, 0, yaw);
        pad(0xeff4ef, x - side * .06, .909, z, .108, .051, 1.65);
        if (side === 1) panes.push([z, 1.54, .94, 1.902]);
        const edge = bay + d * 1.557;
        pad(0xb7c8d1, side * 1.064, .672, edge, .535, .609, .04);
        pad(0xced9dc, side * 1.06, .674, edge, .494, .56, .05);
        tube(steel, side * .765, 1.115, edge, .021, 2.23);
        for (const y of [.08, .93, 2.107]) tube(0x7e969f, side * .765, y, edge, .028, .049);
      }
      for (let k = 0; k < 6; k++) {
        const z = bay + (k - 2.5) * .51;
        const priority = bay !== 0 && (bay < 0 ? k < 2 : k >= 4);
        const seat = priority ? 0x30598a : 0x73bebe;
        pad(seat, side * 1.014, .449, z, .533, .103, .504, 0, 0, -side * .058);
        pad(seat, side * 1.204, .664, z, .112, .506, .503, 0, 0, -side * .186);
        pad(priority ? 0x4274ae : 0x8dd0cd, side * 1.2, .858, z, .062, .085, .466, 0, 0, -side * .16);
        const railX = side * .72;
        box(0x3d525e, railX, 2.034, z, .025, .181, .042);
        tube(0x7e919d, railX, 2.117, z, .036, .054, Math.PI / 2);
        shape(handle, priority ? 0xffbf45 : 0xfff6dd, railX, 1.888, z, 1, 1, 1, 0, -side * .66);
      }
    }
    tube(steel, side * .72, 2.117, 0, .023, 18.65, Math.PI / 2);
    for (const z of [-7.2, -2.4, 2.4, 7.2]) {
      for (const d of [-1, 1]) {
        const at = z + d * .36;
        box(0xc4d0d6, x, .359, at, .07, .718, .72);
        box(0xc4d0d6, x, 1.937, at, .07, .216, .72);
        shape(leaf, 0xd3dbdd, x, 1.275, at, 1, 1, 1, 0, yaw);
        shape(gasket, rubber, x + side * .013, 1.275, at, 1, 1, 1, 0, yaw);
        box(0x275577, x - side * .038, .685, at, .008, .063, .706);
        box(0xffc355, x - side * .039, 1.928, at, .01, .041, .236);
        box(steel, x - side * .048, 1.02, z + d * .71, .04, 2.04, .046);
        if (side === 1) panes.push([at, .45, .844, 1.706]);
      }
      box(rubber, x - side * .042, 1.018, z, .017, 2.036, .043);
      box(0xf6b739, x - side * .11, .013, z, .169, .014, 1.43);
      for (let i = -5; i <= 5; i++) box(0x303a40, x - side * .112, .024, z + .122 * i, .12, .007, .046, 0, .45);
      tube(steel, side * .72, 2.25, z, .018, .29);
    }
  }
  return { aisleX: 0, panes };
}

// The ceiling, seats and side walls are reusable. End caps, signs and
// bellows stay fixed in train coordinates even when a saloon is culled.
function ceiling(parts, width, wall) {
  const {box}=parts;
  box(wall, 0, 2.444, 0, width, .124, 19.24);
  for (const side of [-1, 1]) {
    const edge = side * (width / 2 - .29);
    box(wall, edge, 2.323, 0, .663, .163, 19.12, 0, 0, -side * .276);
    box(0x82939a, side * .708, 2.343, 0, .223, .095, 19.09);
    for (let i = 0; i < 4; i++) box(0x7d8e98, side * (.38 + i * .038), 2.379, 0, .014, .013, 18.96);
    for (let i = -7; i <= 7; i++) {
      if (side === 1) box(0xb9c3c6, 0, 2.376, 1.24 * i, 1.17, .012, .012);
      box(0xb4bec0, side * .709, 2.276, 1.24 * i, .217, .019, .024);
    }
  }
}

const doorRange=3.45;
function passages(group, sys, batch) {
  const {aisleX:x}=cabinLayout(sys);
  const half=sys==='thsr'?1.64:1.405;
  const wall=sys==='thsr'?0xf1e7d4:0xe6ebe9;
  const accents=[0x315675,0x146b64,0xab502c];
  const parts=batch(group),{box,pad,tube}=parts;
  const doors=[];
  const plane=new T.PlaneGeometry(1,1);
  function panel(map,z,y,w,h,side){
    const screen=new T.Mesh(plane,new T.MeshBasicMaterial({map,toneMapped:false,fog:false}));
    screen.position.set(x,y,z);screen.rotation.y=side<0?0:Math.PI;
    screen.scale.set(w,h,1);group.add(screen);
  }
  for(const n of [1,2,3]){
    const offset=(n-2)*coachPitch,accent=accents[n-1];
    for(const side of [-1,1]){
      const dest=n+side,open=dest>=1&&dest<=3;
      const end=offset+side*9.56,face=end-side*.067;
      // Stepped portal, warm coves and flush handrails.
      for(const sign of [-1,1]){
        const jamb=x+sign*.59,edge=sign*half,w=Math.abs(edge-jamb);
        box(wall,(edge+jamb)/2,1.19,end,w,2.38,.12);
        box(accent,(edge+jamb)/2,.83,face,w,.092,.02);
        box(0x384e59,jamb,1.04,end,.09,2.08,.18);
        box(0xb5c6c7,jamb+sign*.04,1.04,face,.062,2.08,.09);
        box(0xffd997,jamb-sign*.025,1.05,face-side*.035,.014,2.04,.012);
        tube(0xd4aa62,jamb+sign*.14,1.12,face-side*.091,.021,1.18);
        for(const y of [.54,1.7])tube(0x758995,jamb+sign*.14,y,face-side*.048,.031,.105,Math.PI/2);
        box(accent,sign*.575,2.358,offset,.043,.022,18.95);
      }
      box(wall,x,2.236,end,1.22,.38,.12);
      pad(0x142834,x,2.214,face,1.53,.29,.135);
      const board=texture(768,128,c=>{
        c.fillStyle='#112433';c.fillRect(0,0,768,128);
        c.fillStyle='#ffc56a';c.font='bold 77px sans-serif';
        c.fillText(n+' 車',28,91);c.fillRect(228,22,3,84);
        c.fillStyle='#eefff6';c.font='bold 62px sans-serif';
        c.fillText(open?'往 '+dest+' 車':side<0?'駕駛室':'列車尾端',278,87);
        if(open){
          c.fillStyle='#82ebce';
          for(const x of [605,665]){
            c.beginPath();c.moveTo(x,27);c.lineTo(x+41,64);c.lineTo(x,101);
            c.lineTo(x+21,101);c.lineTo(x+62,64);c.lineTo(x+21,27);c.fill();
          }
        }
      });
      panel(board,face-side*.07,2.214,1.43,.239,side);
      if(!open){
        box(0x70858d,x,1.04,end,1.16,2.08,.073);
        pad(0xd9e0de,x,1.03,face,1.035,2.03,.06);
        pad(0x25384a,x,1.345,face-side*.042,.75,.89,.027);
        pad(0x3c5965,x,1.345,face-side*.061,.681,.827,.017);
        box(accent,x,.769,face-side*.034,1,.074,.015);
        const plaque=texture(384,384,c=>{
          c.fillStyle='#18313d';c.fillRect(0,0,384,384);
          c.fillStyle='#fff0c7';c.font='bold 174px sans-serif';c.textAlign='center';
          c.fillText('0'+n,192,212);c.font='bold 34px sans-serif';
          c.fillText(side<0?'駕駛室  ·  CAB':'尾車  ·  END',192,285);
        });
        panel(plaque,face-side*.074,1.345,.63,.63,side);
      }
    }
  }
  for(const side of [-1,1]){
    const z=side*coachPitch/2;
    box(0x65717b,x,.001,z,1.18,.012,1.02);
    box(0x4c6269,x,2.104,z,1.21,.122,.95);
    for(let j=-5;j<=5;j++){
      const at=z+j*.083;
      box(0x36454c,x,.008,at,1.11,.004,.012);
      box(0x304551,x,2.037,at,1.14,.045,.042);
      for(const s of [-1,1])box(0x2b4350,x+s*.556,1.01,at,.057,2.07,.045);
    }
    for(const s of [-1,1]){
      box(0x56666a,x+s*.592,1.02,z,.043,2.04,1);
      box(0xf9b345,x,.011,z+s*.518,1.12,.009,.048);
      const leaf=new T.Group(),p=batch(leaf);
      p.box(0x8a9fa3,0,1.03,0,.56,2.06,.035);
      p.pad(0xdddfd8,0,1.03,0,.52,2.02,.051);
      p.pad(0x213744,0,1.37,0,.394,.886,.073);
      p.pad(0x395562,0,1.37,0,.348,.837,.076);
      p.box(0xd79744,0,.795,0,.523,.065,.06);
      p.box(0x283f4e,-s*.269,1.03,0,.02,2.06,.061);
      p.finish();group.add(leaf);leaf.name='gangway-'+side+'-'+s;
      doors.push({leaf,s,z});
    }
  }
  parts.finish();
  // Leave the second saloon unloaded at spawn. Doors are fully open 1.7 m
  // before crossing, even if a delayed frame skips part of the approach.
  return eye=>{
    for(const {leaf,s,z} of doors){
      const fraction=T.MathUtils.smoothstep(doorRange-Math.abs(eye-z),0,doorRange-1.7);
      leaf.position.set(x+s*(.28+.58*fraction),0,z);
    }
  };
}

function saloon(sys) {
  const high = sys === 'thsr', metro = sys === 'trtc';
  const span = high ? 1.575 : 1.34, width = 2 * span + .115;
  const group = new T.Group();
  group.name = 'passenger-' + sys;
  const batch = fittings(), parts = batch(group);
  const layout = metro ? metroCar(parts, span) : buildStandardCoach({
    T: { ...T, CanvasTexture: UpholsteryTexture }, group, batch, ...parts,
    strip: (color, x, y, w, h) => parts.box(color, x, y, 0, w, h, 19.2),
    steel: 0xb5c1c4, doors: [], THSR: high,
    TRAIN: { key: high ? 't700' : 'emu3000' },
  });
  const { aisleX, panes } = layout;
  ceiling(parts,width,high?0xf2e7d5:0xe8edec);
  floor(group, width, sys, aisleX);
  glazing(group, panes, span, metro);
  const shell = parts.finish();
  if (layout.clipSeats) {
    // Run the existing coach's per-instance cull before the seat batches draw.
    const viewProjection = new T.Matrix4();
    shell.renderOrder = -1;
    shell.onBeforeRender = (_renderer, _scene, camera) => {
      layout.clipSeats(viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    };
  }
  group.traverse(obj => {
    if (!obj.isMesh) return;
    obj.material.fog = false;
    // Dark teal woven upholstery for the bento service. Keep the simulator's
    // original seat geometry and UVs, with a pair of gold selvedge stripes.
    const fabric=obj.material.map;
    if (fabric instanceof UpholsteryTexture && !fabric.userData.woven) {
      const c=fabric.image.getContext('2d');
      c.fillStyle=high?'#18456685':'#0e4b60bd';c.fillRect(0,0,256,512);
      for(let j=0;j<512;j+=22)for(let i=0;i<256;i+=26){
        const x=i+(j%44?12:0);
        c.fillStyle=high?'#e9cc813d':'#91dfd24a';c.fillRect(x,j,9,3);c.fillRect(x+4,j+3,8,3);
      }
      for(const at of [30,224]){
        c.fillStyle='#eabe73bf';c.fillRect(at,0,2,512);
        c.fillStyle='#faf1c68a';c.fillRect(at+4,0,1,512);
      }
      fabric.userData.woven=true;
    }
    // Establish bounds for the full row before clipSeats compacts instances.
    if (obj.isInstancedMesh) {
      obj.computeBoundingSphere();
      obj.frustumCulled=true;
    }
  });
  function pose(view) {
    if (view === 'aisle') return { x: aisleX, y: 1.57, z: 6.18, yaw: 0, pitch: -.128, fov: 70 };
    const side = view === 'left' ? -1 : 1;
    return {
      x: side * (metro ? .545 : span - (high ? .326 : .35)),
      y: metro ? 1.425 : 1.19,
      z: metro ? 5.69 : layout.seated.z,
      yaw: -side * (Math.PI / 2 - .078), pitch: metro ? -.055 : -.02, fov: metro ? 74 : 76,
    };
  }
  const update = buildCabinItems(group, { sys, span, aisleX, panes, batch, texture });
  return { group, pose, update };
}

// At most one connecting door can be open from this viewpoint. Reuse the
// same outer saloon behind the two closed doors instead of drawing 240 seats.
export function createCarriage(sys){
  const group=new T.Group(),middle=saloon(sys);
  const openDoors=passages(group,sys,fittings());
  group.add(middle.group);
  let outer;
  function update(props,dt,eyeZ=0){
    openDoors(eyeZ);
    const distance=Math.abs(eyeZ);
    middle.group.visible=distance<coachPitch/2+doorRange;
    if(!outer&&distance>coachPitch/2-doorRange){
      outer=saloon(sys);
      group.add(outer.group);
    }
    let active=middle.update(props,dt);
    if(outer){
      outer.group.position.z=eyeZ<0?-coachPitch:coachPitch;
      outer.group.visible=distance>coachPitch/2-doorRange;
      active=outer.update(props,dt)||active;
    }
    return active;
  }
  return {group,pose:middle.pose,update};
}
