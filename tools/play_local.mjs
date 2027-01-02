// node tools/play_local.mjs [--port 8787] · Node 22.19+、Wrangler 4
// 用同一個本機網址提供玩家地圖和 /ws。修改前端檔案後請重新啟動。
import { spawn } from 'node:child_process';
import { cpSync, existsSync, globSync, lstatSync, mkdtempSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, delimiter, join } from 'node:path';
import { parseArgs } from 'node:util';

const root = join(import.meta.dirname, '..');
const { values: { port } } = parseArgs({options: {port: {type: 'string', default: '8787'}}});
if (!/^\d{1,5}$/.test(port) || +port < 1 || +port > 65535) {
  console.error('請指定有效的連接埠，例如 --port 8787');
  process.exit(1);
}

// npm 可能已快取可執行檔，但在離線模式下找不到套件索引。
const cache = join(process.env.npm_config_cache || join(homedir(), '.npm'), '_npx');
const installed = [join(root, 'node_modules/.bin'), ...process.env.PATH.split(delimiter)]
  .map(dir => join(dir, 'wrangler')).find(existsSync);
const wrangler = installed || globSync('*/node_modules/.bin/wrangler', {cwd: cache})
  .map(file => join(cache, file)).sort((a,b) => lstatSync(b).mtimeMs - lstatSync(a).mtimeMs)[0];

// 僅複製遊戲所需的公開資源，避免把整個專案交給靜態檔案伺服器。
const scratch = mkdtempSync(join(tmpdir(), 'rail-play-'));
process.on('exit', () => rmSync(scratch, {recursive: true, force: true}));
const assets = join(scratch, 'public');
for (const file of ['live/play','art/lobby/n-gauge.jpg','art/n-gauge','n-gauge','en/n-gauge','ja/n-gauge','css/n-gauge.css','js/n-gauge.mjs','js/locale.js',
  ...(existsSync(join(root,'og/n-gauge.jpg'))?['og/n-gauge.jpg']:[]),'live/net.json', 'live/relief.webp', 'icons', 'art/hualien', 'js/standard-coach.js',
  ...(existsSync(join(root,'js/thsr-drinks.js'))?['js/thsr-drinks.js']:[]),
  'art/hualien.webp', 'art/thsr.webp', 'art/tamsui.webp']) {
  cpSync(join(root, file), join(assets, file), {
    recursive: true,
    filter(src) {
      const st = lstatSync(src);
      return !basename(src).startsWith('.') && (st.isDirectory() ||
        st.isFile() && /\.(?:html|css|m?js|json|svg|webp|png|ico|mp3|jpg)$/.test(src));
    }
  });
}
const args = ['dev', '--local', '--ip', '127.0.0.1', '--port', port,
  '--infer-origin-from-routes=false', '--assets', assets, '--persist-to', join(scratch, 'state')];
if (!wrangler) args.unshift('--offline', 'wrangler');
console.log(`待 Wrangler 就緒後，開啟 http://127.0.0.1:${port}/live/play/`);
const child = spawn(wrangler || 'npx', args, {
  cwd: join(root, 'workers/rail-play'),
  stdio: 'inherit', detached: true,
  env: {...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true',
    CLOUDFLARE_CF_FETCH_ENABLED: 'false', WRANGLER_LOG_PATH: join(scratch, 'wrangler.log')}
});
child.on('error', error => {
  console.error('無法啟動 Wrangler，請確認已安裝 Wrangler 4。', error.message);
  process.exitCode = 1;
});
child.on('exit', code => { process.exitCode = code ?? 0; });
// Wrangler 的啟動程式另有子行程，一起關閉以便立即重用連接埠。
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    if (child.pid && child.exitCode === null) process.kill(-child.pid, signal);
  });
}
