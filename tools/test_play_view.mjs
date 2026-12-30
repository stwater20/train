// node --test tools/test_play_view.mjs
// Optional 3D checks use Node >=22.15, three and @napi-rs/canvas from NODE_PATH.
// They exercise the real scene without launching a browser or a WebGL context.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as module from 'node:module';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { alignment, positionAt } from '../live/play/line.mjs';
import { createNetwork } from '../live/play/network.mjs';
import { spawnAt } from '../live/play/walk.mjs';

const net = JSON.parse(readFileSync(new URL('../live/net.json', import.meta.url), 'utf8'));
const graph = createNetwork(net);
const routes = [
  ['tra', '1000', '7000', 215], // Taipei – Hualien
  ['thsr', '0990', '1070', 825], // Nangang – Zuoying
  ['trtc', 'BL01', 'BL23', 148], // Dingpu – Taipei Nangang Exhibition Center
];
const near = (a, b, epsilon = 1e-7) => assert.ok(Math.abs(a - b) < epsilon, a + ' ≈ ' + b);

test('map and camera interpolate the same 500 ms snapshot without extrapolation', () => {
  const train = { start: 118, pos: 142, received: 1000 };
  for (const [time, expected] of [[0,118], [1000,118], [1125,124], [1250,130], [1500,142], [9000,142]]) {
    assert.equal(positionAt(train, time), expected);
  }
  assert.equal(positionAt({ ...train, start: 142 }, 1250), 142);
});

test('oncoming traffic matches shared, reversed edges and rejects the other branch', () => {
  const route = graph.route('trtc', 'BL06', 'BL12');
  const inbound = graph.route('trtc', 'BL10', 'BL05');
  const sameDirection = graph.route('trtc', 'BL05', 'BL12');
  const overlap = route.stops.find(s => s.id === 'BL10').pos;
  for (const pos of [0, 12, 120, 1950, overlap - 1]) {
    near(route.oncoming(inbound, pos), overlap - pos);
  }
  assert.equal(route.oncoming(inbound, overlap + 3), null);
  assert.equal(route.oncoming(sameDirection, 2000), null);
  assert.equal(route.oncoming(graph.route('trtc', 'BL20', 'BL17'), 50), null);
});

for (const [sys, from, to, radius] of routes) {
  test(sys + ' alignment follows route metres, smooth turns and lateral offsets', () => {
    const path = graph.route(sys, from, to);
    const pose = alignment(path, sys);
    let previous = pose(0);
    near(previous.x, 0);
    near(previous.z, 0);
    let turns = 0;
    for (let s = 6; s <= path.length; s += 6) {
      const p = pose(s);
      const dx = p.x - previous.x, dz = p.z - previous.z;
      near(Math.hypot(dx, dz), 6);
      const turn = Math.abs(p.yaw - previous.yaw);
      assert.ok(turn <= 6 / radius + 1e-9);
      turns += turn;
      const heading = (p.yaw + previous.yaw) / 2;
      near(dx, -Math.sin(heading) * 6);
      near(dz, -Math.cos(heading) * 6);
      previous = p;
    }
    assert.ok(turns > .25, 'expected real bends on ' + sys);
    for (const s of [-360, ...path.stops.map(st => st.pos), path.length + 650]) {
      const p = pose(s), right = pose(s, 2);
      near(right.x - p.x, 2 * Math.cos(p.yaw));
      near(right.z - p.z, -2 * Math.sin(p.yaw));
      near(right.yaw, p.yaw);
    }
  });
}

// ESM ignores NODE_PATH. Resolve only Three.js through the CommonJS search
// path while loading the actual browser modules, then remove the hook.
const require = module.createRequire(import.meta.url);
let T, canvas, buildView, skip;
if (!module.registerHooks) skip = 'Node 22.15+ needed for the local Three.js import';
if (!skip) {
  try {
    T = require('three');
    canvas = require('@napi-rs/canvas');
  } catch (err) {
    if (err.code !== 'MODULE_NOT_FOUND') throw err;
    skip = 'Install three and @napi-rs/canvas for 3D checks';
  }
}
if (!skip) {
  const url = pathToFileURL(require.resolve('three')).href;
  const hook = module.registerHooks({
    resolve(id, ctx, next) { return id === 'three' ? { shortCircuit: true, url } : next(id, ctx); },
  });
  try { ({ buildView } = await import('../live/play/first-person.mjs')); }
  finally { hook.deregister(); }
}

function watchResources(scene) {
  const counts = new Map();
  function watch(obj) {
    if (!obj || counts.has(obj)) return;
    counts.set(obj, 0);
    obj.addEventListener('dispose', () => counts.set(obj, counts.get(obj) + 1));
  }
  return {
    record() {
      scene.traverse(obj => {
        if (obj.isInstancedMesh) watch(obj);
        watch(obj.geometry);
        for (const mat of [].concat(obj.material || [])) {
          watch(mat);
          if (mat.map) watch(mat.map);
        }
      });
    },
    check() {
      assert.ok([...counts.keys()].some(obj => obj.isTexture));
      for (const [obj, count] of counts) assert.equal(count, 1, 'release ' + obj.type + ' exactly once');
    },
  };
}

for (const [sys, from, to] of routes) {
  test(sys + ' cab and passenger views, streaming track, station changes and disposal', { skip }, t => {
    const scene = new T.Scene();
    const path = graph.route(sys, from, to);
    const train = { sys, from, to, path, pos: 0, speed: 0, level: 0, arrived: false };
    const pose = alignment(path, sys);
    const resources = watchResources(scene);
    const saved = { document: globalThis.document, Image: globalThis.Image };
    t.after(() => {
      for (const [key, value] of Object.entries(saved)) {
        if (value === undefined) delete globalThis[key];
        else globalThis[key] = value;
      }
    });
    globalThis.document = { createElement(tag) {
      assert.equal(tag, 'canvas');
      return canvas.createCanvas(1, 1);
    } };
    globalThis.Image = canvas.Image;
    const localAsset = file => readFileSync(new URL('..' + file, import.meta.url));
    const view = buildView(scene, net, train, localAsset, () => {});
    function place(d, mode, w = 1280, h = 720) {
      train.pos = d;
      train.arrived = d === path.length;
      train.level = d && !train.arrived ? 2 : 0;
      train.speed = train.level ? 55 : 0;
      const camera = view.place(train, d, mode, w, h);
      scene.updateMatrixWorld(true);
      assert.ok(camera.isPerspectiveCamera);
      near(camera.aspect, w / h);
      assert.ok(camera.matrixWorld.elements.every(Number.isFinite));
      assert.ok(camera.projectionMatrix.elements.every(Number.isFinite));
      const cab = mode === 'cab';
      const track = pose(cab ? d : d - 36, cab ? -.38 : 0);
      near(camera.parent.position.x, track.x);
      near(camera.parent.position.z, track.z);
      const axis = new T.Vector3(0, 1, 0);
      const direction = camera.getWorldDirection(new T.Vector3()).applyAxisAngle(axis, -track.yaw);
      if (mode === 'left') assert.ok(direction.x < -.9);
      else if (mode === 'right') assert.ok(direction.x > .9);
      else assert.ok(direction.z < -.9);
      return camera;
    }
    function clearSight(camera) {
      const opaque = [];
      camera.parent.traverseVisible(obj => {
        if (!obj.isMesh || obj.material.transparent) return;
        if (obj.renderOrder === -1) obj.onBeforeRender(null, scene, camera);
        opaque.push(obj);
      });
      assert.ok(opaque.length);
      const ray = new T.Raycaster();
      ray.setFromCamera({ x: 0, y: 0 }, camera);
      ray.far = 5;
      assert.equal(ray.intersectObjects(opaque, false).length, 0, 'centre of view is unobstructed');
    }
    try {
      const camera = place(0, 'cab');
      clearSight(camera);
      const screens = new Map();
      camera.parent.traverseVisible(obj => {
        if(obj.userData.action && obj.material?.map)screens.set(obj.userData.action, obj);
      });
      for(const key of ['horn','light','wiper','disco','brake','power']){
        const p=screens.get(key).getWorldPosition(new T.Vector3()).project(camera);
        assert.ok(Math.abs(p.x)<1 && Math.abs(p.y)<1);
        assert.equal(view.pick(p.x,p.y)?.action,key);
      }
      const origin = scene.getObjectByName('platform-' + path.stops[0].name);
      assert.ok(origin);
      const opposite = graph.route(sys, to, from);
      const inbound = { sys, id: 'other', path: opposite, received: 0,
        start: opposite.length - 90, pos: opposite.length - 40 };
      view.place(train, 0, 'cab', 1280, 720, 0, 0, [inbound], 250);
      const other = scene.getObjectByName('player-other');
      assert.equal(other.userData.cars.length, 3);
      for (const [i, car] of other.userData.cars.entries()) {
        const p = pose(65 + 10 + i * 20, -4.05);
        near(car.position.x, p.x);
        near(car.position.z, p.z);
        near(car.rotation.y, p.yaw + Math.PI);
      }
      resources.record();
      place(0, 'cab');
      assert.equal(other.parent, null);
      for (const mode of ['left', 'right', 'aisle']) {
        assert.equal(place(0, mode), camera);
        clearSight(camera);
      }
      train.props={light:true,shadeR:true,disco:true,tray:true};
      train.items=[{id:9,kind:'duck',born:0,x:0}];
      for(let i=1;i<16;i++)view.place(train,0,'right',1280,720,0,0,[],i*50);
      scene.updateMatrixWorld(true);
      assert.equal(view.pick(0,0)?.action,'shadeR');
      assert.ok(view.animating);
      view.place(train,0,'aisle',1280,720,0,0,[],900);
      scene.updateMatrixWorld(true);
      const duck=scene.getObjectByName('aisle-toys').children[0].children[0];
      const point=duck.getWorldPosition(new T.Vector3()).project(camera);
      assert.equal(view.pick(point.x,point.y)?.itemId,9);
      resources.record();
      train.props={light:true};
      train.items=[];
      for(let i=0;i<15;i++)view.place(train,0,'right',1280,720,0,0,[],1100+i*50);
      scene.updateMatrixWorld(true);
      assert.equal(view.pick(0,0)?.action,undefined);
      assert.equal(view.animating,false);
      for(const side of [-1,1]){
        train.self={...spawnAt(sys,0),mode:'walk',id:'local',yaw:side===1?Math.PI:0};
        const door=scene.getObjectByName('gangway-'+side+'-1');
        const x=train.self.x;
        for(const z of [0,9,10,11,20]){
          train.self.z=side*z;
          view.place(train,0,'walk',390,844,0,0,[],2100+z*100);
          scene.updateMatrixWorld(true);
          near(door.position.x-x,z===0||z===20?.28:.86);
          clearSight(camera);
        }
      }
      delete train.self;
      resources.record();
      const before = place(119.95, 'cab').getWorldPosition(new T.Vector3());
      const after = place(120.05, 'cab').getWorldPosition(new T.Vector3());
      near(before.distanceTo(after), .1, .002);
      const midpoint = path.stops[Math.floor(path.stops.length / 2)];
      place(midpoint.pos, 'right', 390, 844);
      assert.equal(origin.parent, null);
      assert.ok(scene.getObjectByName('platform-' + midpoint.name));
      resources.record();
      place(path.length, 'cab');
      clearSight(camera);
      assert.ok(scene.getObjectByName('platform-' + path.stops.at(-1).name));
      resources.record();
    } finally { view.dispose(); }
    resources.check();
  });
}
