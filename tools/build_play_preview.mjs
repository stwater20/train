// Run with esbuild and three@0.160.0 installed locally or on NODE_PATH.
// node tools/build_play_preview.mjs
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { buildSync } = require('esbuild');
const threeDir = require.resolve('three').replace(/build[/\\]three\.cjs$/, '');
const threeLicense = readFileSync(threeDir + 'LICENSE','utf8');
const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root));
const text = path => read(path).toString('utf8');
const embed = value => JSON.stringify(value).replaceAll('<', '\\u003c');
const image = (path, type) => 'data:image/' + type + ';base64,' + read(path).toString('base64');
const icon = image('icons/icon.svg', 'svg+xml');
const assets = {};
for (const path of ['art/hualien.webp', 'art/thsr.webp', 'art/tamsui.webp', 'live/relief.webp',
  ...['sky','rice','trees','hedge','verge','forest'].map(key=>'art/hualien/'+key+'.webp')]) {
  assets['/' + path] = image(path, 'webp');
}

for (const track of ['valley','wheels','platform']){
  const path='live/play/audio/'+track+'.mp3';
  assets['/'+path]='data:audio/mpeg;base64,'+read(path).toString('base64');
}
function bundle(options) {
  return buildSync({
    absWorkingDir: fileURLToPath(new URL('live/play/', root)),
    alias: {three: threeDir+'build/three.module.js'},
    bundle: true, write: false, format: 'esm', charset: 'utf8', minify: true,
    ...options,
  }).outputFiles[0].text;
}

// Each frame gets the production UI and its own JS state. Only the transport
// is local. No HTTP server, external image requests or WebSocket are needed.
const client = bundle({ entryPoints: ['app.mjs'] });
let child = text('live/play/index.html')
  .replace(/<!--PUBLIC-->[\s\S]*?<!--\/PUBLIC-->/, '<meta name="robots" content="noindex">')
  .replace(/<a class="site-credit" [^>]*>SecTools.tw<\/a>/, 'SecTools.tw')
  .replace(/<script type="importmap">.*?<\/script>/,'')
  .replace('<a class="brand" href="/">', '<a class="brand">')
  .replace('<a class="real" href="/live/">', '<a class="real" hidden>')
  .replace(/<link rel="stylesheet" href="\.\/([\w-]+\.css)(?:\?v=\d+)?">/g, (_,file) => '<style>' + text('live/play/'+file) + '</style>')
  .replace(/src="\.\/express\.svg(?:\?v=\d+)?"/, () => 'src="' + image('live/play/express.svg','svg+xml') + '"')
  .replace('href="/" id="homeRail"', 'hidden id="homeRail"')
  .replace(/<script type="module" src="\.\/app\.mjs(?:\?v=\d+)?"><\/script>/, () =>
    '<script>window.railPreview=parent.localPlayer(window.frameElement)</script>' +
    '<script type="module">' + client + '</script>')
  .replaceAll('/icons/icon.svg', icon);
if (!child.includes('parent.localPlayer') || child.includes('href="./style.css')) {
  throw new Error('Preview could not inline the current play page. Check CSS and module tags.');
}
for (const [path, uri] of Object.entries(assets)) {
  child = child.replaceAll('src="' + path + '"', 'src="' + uri + '"');
}

function preview(world, net, assets, child) {
  const stage = document.getElementById('stage');
  const toggle = document.getElementById('toggle');
  const quick = document.getElementById('quick');
  const help = document.getElementById('help');
  const tabs = [...document.querySelectorAll('#tabs button')];
  const players = new Map();
  const controls = new Map();
  let together = false;

  function routeKey(e){
    if(!together || e.metaKey || e.ctrlKey || e.altKey || e.isComposing)return;
    const key=e.key.toLowerCase();
    const second={arrowup:'w',arrowdown:'s',arrowleft:'arrowleft',arrowright:'arrowright',
      '/':'f','m':'x','n':'c','.':'e',enter:' ', ',':'g', "'":'k'};
    const p2=Object.hasOwn(second,key);
    if(!p2&&!['w','a','s','d','shift','q','e','r','g','k','f','x','z','p','l','c','b','j',' '].includes(key))return;
    const p=controls.get(stage.children[p2?1:0]);
    if(!p?.active()&&e.type==='keydown')return;
    e.preventDefault();e.stopImmediatePropagation();
    if(!e.repeat)p?.key(p2?second[key]:key,e.type==='keydown');
  }
  function listen(target){
    for(const event of ['keydown','keyup'])target.addEventListener(event,routeKey,true);
    target.addEventListener('blur',()=>{if(together)for(const c of controls.values())c.stop();});
  }
  listen(window);

  function release(frame) {
    const id = players.get(frame);
    if (id) {
      players.delete(frame);
      controls.delete(frame);
      world.leave(id);
    }
  }
  window.localPlayer = frame => ({
    net, assets,
    connect(receive, input) {
      release(frame);
      controls.set(frame,input);
      listen(frame.contentWindow);
      const id = world.join(msg => {
        const copy = structuredClone(msg);
        queueMicrotask(() => {
          if (players.get(frame) === id) receive(copy);
        });
      });
      players.set(frame, id);
      if(together && players.size===2){
        const first=stage.children[0], driver=players.get(first);
        const player=world.players.get(driver);
        if(!player.train)world.send(driver,{type:'drive',...controls.get(first).plan()});
        if(player.train&&!player.train.arrived){
          world.send(driver,{type:'place',mode:'walk'});
          world.send(id,{type:'board',id:player.train.id});
        }
      }
      frame.contentWindow.addEventListener('pagehide', () => {
        if (players.get(frame) === id) release(frame);
      }, { once: true });
      return msg => world.send(id, structuredClone(msg));
    },
  });
  let step=0;
  setInterval(() => {
    if(!world.moving)return;
    if(++step%5)world.animate();
    else world.tick();
  },100);

  function addPlayer() {
    const frame = document.createElement('iframe');
    frame.title = '玩家 ' + (stage.childElementCount + 1);
    frame.srcdoc = child;
    stage.append(frame);
  }
  function select(index) {
    for (const [i, frame] of [...stage.children].entries()) {
      frame.classList.toggle('selected', i === index);
      tabs[i].setAttribute('aria-pressed', String(i === index));
    }
  }
  for (const [i, tab] of tabs.entries()) tab.onclick = () => select(i);
  function splitScreen(playTogether){
    const split = stage.childElementCount === 1;
    together=split&&playTogether;
    quick.hidden=split;
    help.hidden=!together;
    if (split) addPlayer();
    else {
      release(stage.lastElementChild);
      stage.lastElementChild.remove();
    }
    document.body.classList.toggle('split', split);
    toggle.textContent = split ? '移除第二位玩家' : '＋ 加入第二位玩家';
    select(split ? 1 : 0);
  }
  toggle.onclick=()=>splitScreen(false);
  quick.onclick=()=>splitScreen(true);
  addPlayer();
  select(0);
}

const simulation = bundle({
  stdin: {
    resolveDir: fileURLToPath(new URL('live/play/', root)),
    contents: `import { World } from './world.mjs';
      import { createNetwork } from './network.mjs';
      window.startPreview = (net, assets, child) =>
        (${preview})(new World(createNetwork(net)), net, assets, child);`,
  },
});
const html = `<!doctype html>
<html lang="zh-Hant">
<!-- Three.js
${threeLicense}-->
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="connect-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; media-src data:">
<title>列車大亂鬥｜第一人稱雙人試玩</title>
<link rel="icon" href="${icon}">
<style>
*{box-sizing:border-box}
body{margin:0;height:100vh;height:100dvh;display:flex;flex-direction:column;background:#0c1016;color:#eef1f5;font:14px system-ui,sans-serif}
header{display:flex;align-items:center;gap:10px;padding:calc(6px + env(safe-area-inset-top)) 12px 6px}
strong{font-size:13px;letter-spacing:.08em;white-space:nowrap}
button{cursor:pointer;color:inherit;font:inherit;font-weight:600;background:transparent;border:1px solid #3c414a;border-radius:8px;padding:5px 10px}
button:hover{background:#31353e}
#toggle{margin-left:auto;color:#ffb23e}
#quick{background:#ffb23e;color:#1d1405;border:none}
#help{font-size:12px;color:#a3adbc}
#tabs{display:none}
#stage{flex:1;display:flex;min-height:0;gap:2px}
iframe{border:0;flex:1;min-width:0;height:100%;background:#131820}
@media(max-width:850px){
  #help{display:none}
  header{gap:6px;padding-inline:8px}
  button{font-size:12px;padding:6px}
  .split #tabs{display:flex;gap:3px}
  [aria-pressed="true"]{background:#ffb23e;color:#131820}
  #stage{position:relative}
  iframe{position:absolute;inset:0;width:100%}
  iframe:not(.selected){visibility:hidden}
}
@media(max-width:340px){.split strong{display:none}}
</style>
</head>
<body>
<header>
<strong>本機試玩</strong>
<button id="quick">雙人直接玩</button>
<span id="help" hidden>玩家 1　WASD 移動 · X 送餐 · F 丟　　玩家 2　↑↓ 移動 · ←→ 轉向 · M 送餐 · / 丟</span>
<div id="tabs"><button>玩家 1</button><button>玩家 2</button></div>
<button id="toggle">＋ 加入第二位玩家</button>
</header>
<main id="stage"></main>
<script type="module">
${simulation}
window.startPreview(${embed(JSON.parse(text('live/net.json')))},${embed(assets)},${embed(child)});
</script>
</body>
</html>`;
const out = new URL('tools/.cache/train-play.html', root);
mkdirSync(new URL('.', out), { recursive: true });
writeFileSync(out, html);
console.log(fileURLToPath(out));
