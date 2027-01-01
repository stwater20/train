import * as T from 'three';

const ease = x => x * x * (3 - 2 * x);
const mat = options => new T.MeshBasicMaterial({ fog: false, toneMapped: false, ...options });

function control(parent, action, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.userData.action = action;
  parent.add(mesh);
  return mesh;
}

function badge(texture, title, color) {
  const map = texture(384, 112, c => {
    c.fillStyle = '#132536';
    c.beginPath(); c.roundRect(0, 0, 384, 112, 26); c.fill();
    c.strokeStyle = color; c.lineWidth = 5;
    c.beginPath(); c.roundRect(5, 5, 374, 102, 21); c.stroke();
    c.fillStyle = '#fff'; c.font = 'bold 72px sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(title, 192, 58);
    c.lineWidth = 9; c.lineCap = 'round'; c.lineJoin = 'round';
    for (const x of [56,328]) {
      c.beginPath();
      c.moveTo(x-17,48); c.lineTo(x,32); c.lineTo(x+17,48);
      c.moveTo(x-17,65); c.lineTo(x,81); c.lineTo(x+17,65);
      c.stroke();
    }
  });
  return mat({ map, alphaTest: .5 });
}

// The moving fabric, metal rail and pull tab are individually pickable.
// One set of instances per side lets the two blinds move independently.
function windowShades(group, { sys, panes, span, texture }) {
  const metro = sys === 'trtc';
  const windows = panes.filter(([,w]) => w > .55); // never cover a door
  const fabric = texture(256, 256, c => {
    const weave = c.createLinearGradient(0, 0, 256, 0);
    weave.addColorStop(0, '#746f66');
    weave.addColorStop(.09, '#d4cfc0');
    weave.addColorStop(.43, '#eee9d9');
    weave.addColorStop(.91, '#d5d2c2');
    weave.addColorStop(1, '#88857e');
    c.fillStyle = weave;
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = '#564d3c29';
    for (let i = 0; i < 256; i += 3) c.fillRect(0, i, 256, 1);
    c.fillStyle = '#fffdf44a';
    for (let i = 0; i < 256; i += 2) c.fillRect(i, 0, 1, 256);
    c.fillStyle = '#36475182'; c.fillRect(0, 248, 256, 8);
  });
  const pull = badge(texture, '窗簾', '#76ead4');
  const unit = new T.BoxGeometry(), plate = new T.PlaneGeometry(1, 1);
  const cloth = mat({ map: fabric }), metal = mat({ color: 0x647985 });
  const mount = new T.Object3D();
  const sides = {};
  for (const sign of [-1, 1]) {
    const action = sign < 0 ? 'shadeL' : 'shadeR';
    const pieces = [[unit,cloth],[unit,metal],[unit,metal],[plate,pull]].map(([geometry,material]) => {
      const mesh = new T.InstancedMesh(geometry, material, windows.length);
      mesh.userData.action = action;
      group.add(mesh);
      return mesh;
    });
    sides[action] = fraction => {
      const [shade, rail, grip, tab] = pieces;
      mount.rotation.y = -sign * Math.PI / 2;
      const size = metro ? 1.7 : 1;
      windows.forEach(([z,w,sill,top], i) => {
        const y = T.MathUtils.lerp(top - .084 * size, sill + .014 * size, fraction);
        const place = (mesh, offset, height, width, h, depth) => {
          mount.position.set(sign * (span + offset), height, z);
          mount.scale.set(width, h, depth);
          mount.updateMatrix();
          mesh.setMatrixAt(i, mount.matrix);
        };
        place(shade, .032, (top + .042 + y) / 2, w + .082, top + .042 - y, .012);
        place(rail, .012, y, w + .032, .039 * size, .037);
        // The grip slides up the bar as the shade comes down so its label
        // stays in reach above the sill, even when the fabric covers the glass.
        const gripOffset = (.13 * fraction - .042) * size;
        place(grip, .001, y + gripOffset / 2, .202 * size, .066 * size + Math.abs(gripOffset), .027);
        place(tab, -.014, y + gripOffset, .194 * size, .057 * size, 1);
      });
      for (const mesh of pieces) {
        mesh.instanceMatrix.needsUpdate = true;
        mesh.computeBoundingSphere();
      }
    };
  }
  return sides;
}

function trayTables(group, { sys, aisleX, batch, texture }) {
  const metro = sys === 'trtc', high = sys === 'thsr';
  const label = badge(texture, '餐桌', '#ffc972');
  const pivots = [];
  const badgeGeo = new T.PlaneGeometry(.224, .066);
  const rim = new T.TorusGeometry(.047, .004, 6, 30);
  for (const side of [-1, 1]) {
    const pivot = new T.Group();
    pivot.position.set(aisleX + side * (metro ? .774 : .523), .726,
      metro ? 3.313 : 4.5 * (high ? 1.04 : .98) + .403);
    group.add(pivot);
    pivots.push(pivot);
    const { pad, box, tube, shape, finish } = batch(pivot);
    pad(0x344958, 0,.162,0, .384,.329,.041);
    pad(0xdce3df, 0,.163,.012, .367,.305,.027);
    pad(0xf2e1bf, 0,.163,-.012, .367,.307,.027);
    tube(0x7a8b91, 0,.003,0, .022,.396, 0,Math.PI/2);
    for (const s of [-1, 1]) box(0xc1cbc9, s*.129,.003,0, .061,.05,.051);
    shape(rim, 0x827969, side*.102,.225,-.028, 1,1,1);
    tube(0xb4a893, side*.102,.225,-.028, .044,.003, Math.PI/2);
    pad(0xed9a32, 0,.313,0, .138,.028,.052);
    finish().userData.action = 'tray';
    control(pivot, 'tray', badgeGeo, label, 0,.197,.027);
  }
  return fraction => {
    for (const pivot of pivots) pivot.rotation.x = T.MathUtils.lerp(.072, Math.PI / 2, fraction);
  };
}

function partyLamp(group, { aisleX, texture }) {
  const hanger = new T.Group();
  hanger.position.set(aisleX, 2.075, 3.69);
  group.add(hanger);
  const stem = mat({ color: 0x547084 });
  control(hanger, 'disco', new T.CylinderGeometry(.016,.016,.179,12), stem, 0,.218,0);
  control(hanger, 'disco', new T.CylinderGeometry(.076,.076,.036,16), stem, 0,.288,0);
  const facets = texture(512, 256, c => {
    c.fillStyle = '#465772'; c.fillRect(0,0,512,256);
    for (let y=0; y<16; y++) for (let x=0; x<32; x++) {
      const hue = 169 + (x * 13 + 7 * y) % 48;
      const light = 60 + ((x * 17 + y * 31) % 37);
      c.fillStyle = 'hsl(' + hue + ',42%,' + light + '%)';
      c.fillRect(16*x+1,16*y+1,14,14);
    }
  });
  const ball = control(hanger, 'disco', new T.SphereGeometry(.102,24,14), mat({ map: facets }));
  control(hanger, 'disco', new T.PlaneGeometry(.282,.083), badge(texture, '派對', '#ffd799'), 0,.194,.025);
  return ball;
}

export function buildCabinItems(group, options) {
  const adjust = { ...windowShades(group, options), tray: trayTables(group, options) };
  const ball = options.explore ? null : partyLamp(group, options);
  const lights = [-1,1].map(side => {
    const bulb = mat({ color: 0xfffcdf });
    control(group, 'light', new T.BoxGeometry(.202,.025,19.08), bulb, side*.708,2.283,0);
    return bulb;
  });
  // Tint this coach's materials only. Never dim the sun, landscape or the cab.
  const colors = new Map();
  group.traverse(o => {
    if (o.material?.color && !colors.has(o.material)) colors.set(o.material, o.material.color.clone());
  });
  const levels = { shadeL:0, shadeR:0, tray:0, light:1 };
  for (const move of Object.values(adjust)) move(0);
  const tint = new T.Color();
  let time = 0, wasParty = false;
  return function update(props = {}, dt = 0) {
    let pending = false, changed = false;
    const delta = Math.max(0, dt);
    for (const key of Object.keys(levels)) {
      const target = Number(key === 'light' ? props.light !== false : !!props[key]);
      const current = levels[key];
      if (current === target) continue;
      const step = delta / (key === 'light' ? .23 : .43);
      const fraction = current + T.MathUtils.clamp(target-current, -step, step);
      levels[key] = fraction;
      if (fraction !== target) pending = true;
      if (key === 'light') changed = true;
      else adjust[key](ease(fraction));
    }
    const party = !!ball && !!props.disco;
    if (party) {
      time += delta;
      ball.rotation.y = time * 1.5;
    }
    if (party || wasParty || changed) {
      const amount = ease(levels.light);
      let i = 0;
      for (const [material, original] of colors) {
        const lamp = lights.indexOf(material);
        if (party) {
          const hue = (time * .136 + (lamp < 0 ? i * .073 : lamp * .48)) % 1;
          tint.setHSL(hue, .83, lamp < 0 ? .62 : .77);
        } else tint.setRGB(1,1,1);
        const dark = lamp < 0 ? .153 : .043;
        material.color.copy(original).multiply(tint).multiplyScalar(dark + (1-dark) * amount);
        i++;
      }
      wasParty = party;
    }
    return pending || party;
  };
}
