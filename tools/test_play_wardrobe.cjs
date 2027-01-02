// node tools/test_play_wardrobe.cjs [output-directory]
// Chrome + Playwright, offline. Set WARDROBE_HEAD=1 to compare with committed art.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {chromium} = require('playwright');
const play = path.resolve(__dirname, '../live/play');
const output = path.resolve(process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'wardrobe-')));
const base = 'http://127.0.0.1/live/play/';

async function studio() {
  const T = await import('three');
  const {createAvatar} = await import('./avatars.mjs');
  const renderer = new T.WebGLRenderer({antialias:true, preserveDrawingBuffer:true});
  const scene = new T.Scene();
  scene.background = new T.Color(0xf6f0e3);
  const key = new T.DirectionalLight(0xfff6ec, 2.05);
  key.position.set(-3, 5, 4);
  scene.add(key, new T.HemisphereLight(0xfff9f1, 0xe4d5c3, 1.93));
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 10);
  // Stable IDs also exercise the corresponding seed-based legacy haircuts.
  const looks = [
    {id:'wardrobe-24', outfit:0, hat:3, bag:1, style:1},
    {id:'wardrobe-8',  outfit:1, hat:0, bag:3, style:2},
    {id:'wardrobe-2',  outfit:2, hat:0, bag:2, style:3},
    {id:'wardrobe-26', outfit:3, hat:1, bag:1, style:4},
    {id:'operator', driver:true, style:0}
  ];
  const people = looks.map(look => {
    const person = createAvatar({...look, name:look.driver?'司機':'旅客', incognito:true});
    scene.add(person.group);
    return person;
  });
  const stats = people.map(({group}, i) => {
    const materials = new Set(), maps = new Set();
    let vertices = 0, triangles = 0;
    group.traverseVisible(o => {
      if (!o.isMesh) return;
      const {index,attributes} = o.geometry;
      const count = attributes.position.count;
      if (!count || !attributes.position.array.every(Number.isFinite)) throw Error('Invalid geometry');
      vertices += count;
      triangles += (index?.count ?? count) / 3;
      for (const m of [o.material].flat()) {
        if (!m?.isMaterial || !m.visible) throw Error('Invalid material');
        materials.add(m);
        if (m.map) {
          if (!m.map.image?.width || !m.map.image.height) throw Error('Missing texture');
          maps.add(m.map);
        }
      }
    });
    return {id:looks[i].id, vertices, triangles, materials:materials.size, maps:maps.size,
      types:[...materials].map(m => m.type).join(', ')};
  });
  window.renderPortrait = ({angle, close, seated, wave}) => {
    const [width,height,span,center] = close ? [2000,500,3.35,1.45] : [1800,900,4.25,.94];
    renderer.setSize(width, height);
    const half = span / 2;
    // In profile the seated legs extend left of the hips.
    camera.position.set(seated ? -.15 : 0, seated ? .79 : center, 4);
    camera.left = -half;
    camera.right = half;
    camera.top = half * height / width;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    people.forEach((person,i) => {
      person.group.position.x = (i - 2) * span / people.length;
      person.group.rotation.y = Math.PI + angle * Math.PI / 180;
      const pose = {seated:!!seated, gesture:wave?'wave':null};
      person.update(pose, 0, 1000);
      person.update(pose, 1/60, 1330);
    });
    renderer.render(scene,camera);
    const gl = renderer.getContext();
    // Reject blank columns even when the driver reports successful draw calls.
    const pixels = new Uint8Array(width * height * 4);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw Error('WebGL rendering failed');
    const ink = people.map(() => 0);
    for (let y=0; y<height; y+=4) for (let x=0; x<width; x+=4) {
      const k = (y*width+x)*4;
      if (pixels[k]<208 || pixels[k+1]<208 || pixels[k+2]<194) ink[Math.floor(x*people.length/width)]++;
    }
    const {calls,triangles} = renderer.info.render;
    return {png:renderer.domElement.toDataURL('image/png').split(',')[1], calls, triangles, ink};
  };
  return stats;
}

async function main() {
  fs.mkdirSync(output,{recursive:true});
  const browser = await chromium.launch({channel:'chrome', args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({serviceWorkers:'block'});
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    page.on('console', msg => {if (msg.type()==='error') errors.push(msg.text());});
    const three = fs.readdirSync(path.join(play,'vendor')).find(f => /^three-.*\.module\.min\.js$/.test(f));
    assert.ok(three,'Vendored Three.js not found');
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      const file = url.pathname.slice('/live/play/'.length);
      if (!url.href.startsWith(base)) return route.abort();
      if (!file) return route.fulfill({contentType:'text/html', body:
        '<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,">'+
        '<script type="importmap">{"imports":{"three":"./vendor/'+three+'"}}</script>'});
      if (file!=='vendor/'+three && !/^[\w-]+\.mjs$/.test(file)) return route.abort();
      if (process.env.WARDROBE_HEAD==='1' && file.endsWith('.mjs')) {
        const body = execFileSync('git',['show','HEAD:live/play/'+file],{cwd:play});
        return route.fulfill({body,contentType:'text/javascript'});
      }
      if (!fs.existsSync(path.join(play,file))) return route.fulfill({status:404});
      return route.fulfill({path:path.join(play,file),contentType:'text/javascript'});
    });
    await page.goto(base);
    const stats = await page.evaluate(studio);
    console.table(stats);
    for (const {id,triangles,materials} of stats) {
      assert.ok(Number.isInteger(triangles) && triangles>0 && materials>0, id);
    }
    console.log(output);
    const captures = {
      standing:{angle:-32}, front:{angle:0}, faces:{angle:0,close:true},
      profile:{angle:-90,close:true}, back:{angle:180},
      seated:{angle:-58,seated:true}, wave:{angle:12,wave:true}
    };
    for (const [name,pose] of Object.entries(captures)) {
      const {png, ink, calls, triangles} = await page.evaluate(p => window.renderPortrait(p),pose);
      fs.writeFileSync(path.join(output,name+'.png'),Buffer.from(png,'base64'));
      assert.ok(ink.every(n => n>500),name+' blank column '+ink);
      assert.ok(calls>=stats.length && triangles>0,name+' missing draw calls');
      console.log(name+'.png',calls+' draws,',triangles+' triangles');
    }
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
}
main().catch(error => {console.error(error);process.exitCode=1;});
