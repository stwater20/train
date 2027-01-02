// node tools/build_play_lan.mjs — build only. Needs esbuild, ws and
// three@0.160.0 installed locally or available via NODE_PATH.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire, isBuiltin } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const require = createRequire(import.meta.url);
const { buildSync } = require('esbuild');
const root = fileURLToPath(new URL('../', import.meta.url));
const read = path => readFileSync(join(root, path));
const three = dirname(dirname(require.resolve('three')));
const ws = dirname(require.resolve('ws'));
const esbuild = dirname(dirname(require.resolve('esbuild')));
assert.equal(JSON.parse(readFileSync(join(three, 'package.json'))).version, '0.160.0');
const licenses = [
  ['列車大亂鬥', join(root, 'LICENSE')],
  ['Three.js', join(three, 'LICENSE')],
  ['ws', join(ws, 'LICENSE')],
  ['esbuild', join(esbuild, 'LICENSE.md')],
].map(([name, file]) => name + '\n' + readFileSync(file, 'utf8')).join('\n\n');

// This function is bundled into the command. It has no access to the project
// directory and its HTTP handler serves only the supplied in-memory map.
function runtime({ World, allowMessage, createNetwork, createServer, WebSocketServer, networkInterfaces, isIPv4, spawn, gunzipSync }) {
  function privateIP(ip) {
    if (!isIPv4(ip)) return false;
    const [a, b] = ip.split('.').map(Number);
    return a === 10 || a === 172 && b >= 16 && b <= 31 || a === 192 && b === 168;
  }
  function adapter(interfaces) {
    // Prefer Wi-Fi on a Mac. Exclude tunnels, VPNs, virtual bridges, public
    // addresses and wildcard listeners even when the Mac is offline.
    return Object.keys(interfaces).filter(name => /^en\d+$/.test(name))
      .sort((a,b) => Number(a.slice(2)) - Number(b.slice(2)))
      .flatMap(name => interfaces[name] || [])
      .find(i => !i.internal && privateIP(i.address) && isIPv4(i.netmask));
  }
  function unpack(data) {
    const entries = JSON.parse(gunzipSync(Buffer.from(data, 'base64')).toString('utf8'));
    return new Map(entries.map(([path, mime, body]) => [path, { mime, body: Buffer.from(body,'base64') }]));
  }
  function room(files, iface, port) {
    const host = iface.address + ':' + port;
    const origin = 'http://' + host;
    const address = iface.address.split('.').map(Number);
    const mask = iface.netmask.split('.').map(Number);
    const world = new World(createNetwork(JSON.parse(files.get('/live/net.json').body)));
    function allowed(req) {
      const peer = req.socket.remoteAddress;
      if (req.headers.host !== host || !privateIP(peer)) return false;
      return peer.split('.').every((part,i) => (Number(part) & mask[i]) === (address[i] & mask[i]));
    }
    function page(req, res) {
      if (!allowed(req)) return res.writeHead(403).end();
      if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405).end();
      const path = req.url.split('?')[0];
      const file = files.get(path === '/' || path === '/live/play/' ? '/live/play/index.html' : path);
      if (!file) return res.writeHead(404).end();
      res.writeHead(200, {
        'Content-Type': file.mime, 'Content-Length': file.body.length,
        'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer', 'Cross-Origin-Resource-Policy': 'same-origin',
        'Content-Security-Policy': "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; " +
          "style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' ws://" + host,
      });
      res.end(req.method === 'HEAD' ? undefined : file.body);
    }
    function allowUpgrade(req) {
      return req.method === 'GET' && /^\/ws(\?seat=[\w-]*)?$/.test(req.url) && allowed(req) &&
        req.headers.origin === origin && world.players.size < 128;
    }
    const live = new Map();
    function connect(socket, seat) {
      const send = msg => {
        if (socket.readyState !== 1) return;
        if (socket.bufferedAmount > 1048576) return socket.terminate();
        socket.send(JSON.stringify(msg));
      };
      socket.on('error', () => socket.terminate());
      const id = world.join(send, seat), client = {};
      const old = live.get(id);
      live.set(id, socket);
      old?.close(4001);
      socket.once('close', () => {
        if (live.get(id) !== socket) return;
        live.delete(id);
        world.drop(id);
      });
      socket.on('message', (data, binary) => {
        if (binary || !allowMessage(client, Date.now())) return socket.close(1008);
        let msg;
        try { msg = JSON.parse(data.toString()); }
        catch { return send({ type:'error', message:'無法讀取操作。' }); }
        world.send(id, msg);
      });
    }
    let step=0;
    return { origin, page, allowUpgrade, connect, tick() {
      if(!world.moving){
        if(world.holding<=0)world.tick();
        return;
      }
      if(++step%5)world.animate();
      else world.tick();
    } };
  }

  function launch(data) {
    const iface = adapter(networkInterfaces());
    if (!iface) {
      console.error('找不到私人區網。請將 Mac 連上 Wi-Fi 或有線區網，再重新啟動。');
      process.exitCode = 1;
      return;
    }
    const files = unpack(data);
    const sockets = new WebSocketServer({ noServer:true, maxPayload:1024, perMessageDeflate:false });
    let game;
    const server = createServer((req,res) => game.page(req,res));
    server.on('error', err => {
      console.error('無法開啟區網遊戲。', err.message);
      process.exitCode = 1;
    });
    server.on('upgrade', (req, socket, head) => {
      if (!game.allowUpgrade(req)) return socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
      sockets.handleUpgrade(req, socket, head, ws => {
        ws.alive = true;
        ws.on('pong', () => { ws.alive = true; });
        game.connect(ws, new URL(req.url, game.origin).searchParams.get('seat'));
      });
    });
    server.listen(0, iface.address, () => {
      game = room(files, iface, server.address().port);
      const url = game.origin + '/';
      console.log('\n列車大亂鬥 · 區網多人遊戲\n');
      console.log('請讓玩家連上同一個 Wi-Fi，用瀏覽器開啟以下網址。\n\n  ' + url + '\n');
      console.log('同網段的人皆可加入，請只在信任的網路使用。\n保持這個視窗開啟，按 Control + C 結束遊戲。');
      if (process.platform === 'darwin') {
        const browser = spawn('/usr/bin/open', [url], { stdio:'ignore' });
        browser.on('error', () => console.log('請手動開啟上方網址。'));
        browser.unref();
      }
      const tick = setInterval(game.tick, 100);
      const pulse = setInterval(() => {
        for (const client of sockets.clients) {
          if (!client.alive) client.terminate();
          else { client.alive = false; client.ping(); }
        }
      }, 30000);
      function stop() {
        clearInterval(tick);
        clearInterval(pulse);
        for (const client of sockets.clients) client.terminate();
        server.close();
        server.closeAllConnections();
        sockets.close();
        console.log('\n區網遊戲已結束。');
      }
      process.once('SIGINT', stop);
      process.once('SIGTERM', stop);
    });
  }
  return { adapter, unpack, room, launch };
}

const common = { absWorkingDir:join(root, 'live/play'), bundle:true, write:false,
  minify:true, charset:'utf8', metafile:true };
const client = buildSync({
  ...common, entryPoints:['app.mjs'], format:'esm',
  alias:{ three:join(three, 'build/three.module.js') },
  define:{ 'window.railPreview':'undefined' },
});
assert.equal(Object.values(client.metafile.outputs)[0].imports.length, 0, 'Client must be self-contained');
const html = read('live/play/index.html').toString()
  .replace(/<!--PUBLIC-->[\s\S]*?<!--\/PUBLIC-->/, '<meta name="robots" content="noindex">')
  .replace(/<a class="site-credit" [^>]*>SecTools.tw<\/a>/, 'SecTools.tw')
  .replace(/<script type="importmap">[\s\S]*?<\/script>/, '')
  .replace('<a class="brand" href="/">', '<a class="brand">')
  .replace('<a class="real" href="/live/">', '<a class="real" hidden>')
  .replace(/href="\.\/([\w-]+\.css)(?:\?v=\d+)?"/g, 'href="/live/play/$1"')
  .replace(/src="\.\/express\.svg(?:\?v=\d+)?"/, 'src="/live/play/express.svg"')
  .replace(/<script type="module" src="\.\/app\.mjs(?:\?v=\d+)?"><\/script>/,
    '<script src="/live/play/lan.js"></script>\n<script type="module" src="/live/play/app.mjs"></script>');
assert.ok(html.includes('/live/play/lan.js') && !html.includes('https://'));
assert.ok(client.outputFiles[0].text.includes('railLAN'), 'The game must support the same-origin LAN socket');

const entries = [];
function add(path, mime, body = read(path)) {
  entries.push([path, mime, Buffer.from(body).toString('base64')]);
}
add('/live/play/index.html', 'text/html; charset=utf-8', html);
add('/live/play/style.css', 'text/css; charset=utf-8');
add('/live/play/party-hud.css', 'text/css; charset=utf-8');
for(const track of ['valley','wheels','platform'])add('/live/play/audio/'+track+'.mp3','audio/mpeg');
add('/live/play/travel.css', 'text/css; charset=utf-8');
add('/live/play/model-table.css', 'text/css; charset=utf-8');
add('/live/play/model-precision.css', 'text/css; charset=utf-8');
add('/live/play/model-yard.css', 'text/css; charset=utf-8');
add('/live/play/model-collection.css', 'text/css; charset=utf-8');
add('/live/play/model-dcc.css', 'text/css; charset=utf-8');
add('/live/play/model-expo.css', 'text/css; charset=utf-8');
add('/live/play/model-rooms.css', 'text/css; charset=utf-8');
add('/live/play/model-save.css', 'text/css; charset=utf-8');
add('/live/play/model-consist.css', 'text/css; charset=utf-8');
add('/live/play/journal.css', 'text/css; charset=utf-8');
add('/live/play/lobby.css', 'text/css; charset=utf-8');
add('/live/play/express.svg', 'image/svg+xml');
add('/live/play/lan.js', 'text/javascript; charset=utf-8', 'window.railLAN=true;');
add('/live/play/app.mjs', 'text/javascript; charset=utf-8', client.outputFiles[0].contents);
add('/live/net.json', 'application/json; charset=utf-8');
add('/icons/icon.svg', 'image/svg+xml');
add('/licenses.txt', 'text/plain; charset=utf-8', licenses);
for (const path of ['/art/hualien.webp','/art/thsr.webp','/art/tamsui.webp','/live/relief.webp',
  ...['sky','rice','trees','hedge','verge','forest'].map(name => '/art/hualien/' + name + '.webp')]) {
  add(path, 'image/webp');
}
const data = gzipSync(JSON.stringify(entries)).toString('base64');

const server = buildSync({
  ...common, platform:'node', target:'node22', format:'cjs',
  alias:{ ws:require.resolve('ws') },
  define:{ 'process.env.WS_NO_BUFFER_UTIL':'true', 'process.env.WS_NO_UTF_8_VALIDATE':'true' },
  stdin:{ resolveDir:common.absWorkingDir, contents:`
    import {World,allowMessage} from './world.mjs';
    import {createNetwork} from './network.mjs';
    import {createServer} from 'node:http';
    import {WebSocketServer} from 'ws';
    import {networkInterfaces} from 'node:os';
    import {isIPv4} from 'node:net';
    import {spawn} from 'node:child_process';
    import {gunzipSync} from 'node:zlib';
    export const game = (${runtime})({ World,allowMessage,createNetwork,createServer,WebSocketServer,networkInterfaces,isIPv4,spawn,gunzipSync });
  ` },
});
for (const dep of Object.values(server.metafile.outputs)[0].imports) {
  assert.ok(isBuiltin(dep.path), 'Launcher requires an external module: ' + dep.path);
}
const code = server.outputFiles[0].text;

// Build-time checks exercise the exact bundled handlers using in-memory
// requests and two event emitters. The launcher is never invoked here.
function verify() {
  const mod = { exports:{} };
  new Function('module','exports','require',code)(mod,mod.exports,require);
  const {adapter,unpack,room} = mod.exports.game;
  const iface = { address:'192.168.2.31', netmask:'255.255.255.0' };
  assert.equal(adapter({ en0:[iface] }), iface);
  assert.equal(adapter({ utun0:[iface], en1:[{...iface,address:'203.0.113.9'}] }), undefined);
  const files = unpack(data);
  const game = room(files, iface, 48321);
  const request = { method:'GET',url:'/ws',socket:{remoteAddress:'192.168.2.100'},
    headers:{host:'192.168.2.31:48321',origin:game.origin} };
  assert.ok(game.allowUpgrade(request));
  assert.ok(!game.allowUpgrade({...request,headers:{...request.headers,origin:'null'}}));
  assert.ok(!game.allowUpgrade({...request,socket:{remoteAddress:'192.168.3.10'}}));
  function response(url, host = request.headers.host) {
    const res = { writeHead(status) { this.status = status; return this; }, end(body) { this.body = body; } };
    game.page({...request,url,headers:{host}}, res);
    return res;
  }
  for (const [path,file] of files) assert.deepEqual(response(path).body, file.body);
  assert.equal(response('/').body.toString(), html);
  assert.equal(response('/', 'other.invalid').status, 403);
  assert.equal(response('/../README.md').status, 404);
  assert.equal(response('/__proto__').status, 404);
  assert.ok(game.allowUpgrade({...request,url:'/ws?seat=1b9d6bcd-bbfd'}));
  assert.ok(!game.allowUpgrade({...request,url:'/ws/../status?seat=1'}));
  function player(seat) {
    const socket = new EventEmitter();
    const messages = [];
    socket.readyState = 1;
    socket.send = s => messages.push(JSON.parse(s));
    socket.close = code => { socket.code = code; };
    game.connect(socket, seat);
    return { messages, socket, send:m => socket.emit('message', Buffer.from(JSON.stringify(m)),false),
      close:() => socket.emit('close') };
  }
  const a = player(), b = player();
  assert.equal(a.messages.at(-1).online, 2);
  assert.deepEqual(a.messages.at(-1).trains, []);
  a.send({type:'drive',sys:'tra',from:'7000',to:'6000'});
  b.send({type:'board',id:b.messages.at(-1).trains[0].id});
  game.tick();
  assert.equal(a.messages.at(-1).trains[0].riders.length, 1);
  b.send({type:'interact',action:'tray'});
  assert.equal(a.messages.at(-1).props.tray, true);
  const {id,key} = b.messages[0];
  b.close();
  assert.equal(a.messages.at(-1).online, 1);
  assert.equal(a.messages.at(-1).trains[0].riders[0].away, true);
  const back = player(key), other = player(key);
  assert.deepEqual([back.messages[0].id, other.messages[0].id], [id, id]);
  assert.equal(back.socket.code, 4001);
  back.close();
  assert.equal(a.messages.at(-1).online, 2);
  assert.equal(a.messages.at(-1).trains[0].riders[0].away, undefined);
  a.close();
}
verify();

const launcher = `#!/bin/zsh
for runtime in /opt/homebrew/bin/node "$(whence -p node)" /usr/local/bin/node; do
  if [[ -x "$runtime" ]] && "$runtime" -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 22 ? 0 : 1)'; then
    exec "$runtime" --input-type=commonjs - <<'RAIL_GAME_END'
${code}
module.exports.game.launch('${data}');
RAIL_GAME_END
  fi
done
echo '執行列車大亂鬥需要 Node.js 22 或更新版本。'
exit 1
`;
const out = join(root, 'tools/.cache/train-lan.command');
mkdirSync(dirname(out), { recursive:true });
if (process.platform === 'darwin') {
  const check = spawnSync('/bin/zsh', ['-n'], { input:launcher, encoding:'utf8' });
  assert.equal(check.status, 0, check.stderr);
}
writeFileSync(out, launcher);
chmodSync(out, 0o755);
console.log('Offline assets, request filters, two-player session and shell syntax verified.');
console.log(out);
