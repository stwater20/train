// node tools/test_live_shell.cjs <base URL> [load|sheet|phones|desktops]
// 版面、手機面板與載入失敗的處理。即時資料全部用假回應，不使用 API 配額。
'use strict';
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const schedule = require('../live/timetable.json');
const base = process.argv[2] || 'http://127.0.0.1:8128', only = process.argv[3];
const now = Date.parse(schedule.date + 'T10:05:00+08:00');
const seconds = s => s.split(':').reduce((sum,x,i) => sum + x * [3600,60][i], 0), at = 10 * 3600 + 300;
const stamp = new Date(now - 25000).toISOString();
const boards = schedule.tra.filter(r => {
  const stops = r.at(-1);
  return seconds(stops[0][2] || stops[0][1]) + 120 < at && at < seconds(stops.at(-1)[1] || stops.at(-1)[2]) - 120;
}).map((r,i) => ({TrainNo:r[0], DelayTime:[0,0,4,0,12][i % 5], StationID:r.at(-1)[0][0], StationName:{Zh_tw:''}, TrainStationStatus:2, UpdateTime:stamp}));

(async () => {
  const browser = await chromium.launch({channel:'chrome', args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const open = async ({width = 390, height = 844, path = '/live/', routes = async () => {}, clock = true} = {}) => {
    const context = await browser.newContext({viewport:{width,height}, hasTouch:width < 800, locale:'zh-TW'});
    const errors = [];
    if (clock) await context.addInitScript(start => {
      const Real = Date, zero = performance.now(), time = () => start + Math.floor(performance.now() - zero);
      window.Date = class extends Real {constructor(...a) {a.length ? super(...a) : super(time());} static now() {return time();}};
    }, now);
    await context.addInitScript(() => sessionStorage.setItem('live-opening-seen','1'));
    await context.route('https://rail-api.sectools.tw/**', r => {
      const url = r.request().url();
      if (url.includes('TrainLiveBoard')) return r.fulfill({json:{UpdateTime:stamp,TrainLiveBoards:boards}});
      if (/Timetable/.test(url)) return r.abort();
      return r.fulfill({json:url.includes('TRA') ? {Alerts:[]} : []});
    });
    await context.route('**/*googletagmanager*', r => r.abort());
    await routes(context);
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(base + path, {waitUntil:'domcontentloaded'});
    return {page, context, errors, el:s => page.locator(s)};
  };
  const running = page => page.waitForFunction(() => Number(document.querySelector('#sTra').textContent) > 0);
  // 點下去真的會點到它，沒有被別的東西蓋住
  const reachable = (page, list) => page.evaluate(list => list.flatMap(s => {
    const el = document.querySelector(s), r = el.getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    if (!r.width || r.left < 0 || r.right > innerWidth + .5 || r.bottom > innerHeight + .5) return [`${s} 在畫面外 ${[r.x,r.y,r.right,r.bottom].map(Math.round)}`];
    return el.contains(hit) || hit?.contains(el) ? [] : [`${s} 被 ${hit?.id || hit?.className} 蓋住`];
  }), list);

  const load = [
    async () => { // 地圖程式的來源壞掉：改用備援來源，使用者看不出差別
      const asked = [];
      const {page, context, errors} = await open({routes:c => c.route('https://unpkg.com/**', r => { asked.push(r.request().url()); return r.abort(); })});
      await running(page);
      await page.locator('#loading').waitFor({state:'hidden'});
      assert.ok(asked.some(u => u.endsWith('maplibre-gl.js')));
      assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.maplibregl-canvas')).position), 'absolute', '備援樣式也要載入');
      assert.deepEqual(errors, []);
      await context.close();
    },
    ...[['/live/','重新載入'],['/en/live/','Reload'],['/ja/live/','再読み込み']].map(([path,label]) => async () => { // 兩個來源都壞掉：說明原因並給重新載入鈕
      const {page, context} = await open({path, routes:async c => { await c.route('https://unpkg.com/**', r => r.abort()); await c.route('https://cdn.jsdelivr.net/**', r => r.abort()); }});
      await page.locator('#loading.trouble button').waitFor();
      assert.equal(await page.locator('#loading button').innerText(), label);
      assert.ok((await page.locator('#loading p').innerText()).length > 8);
      assert.deepEqual(await reachable(page, ['#loading button']), []);
      await Promise.all([page.waitForNavigation({waitUntil:'commit'}), page.click('#loading button')]);
      await context.close();
    }),
    async () => { // 路網第一次讀取失敗：自動再試
      let count = 0;
      const {page, context, errors} = await open({routes:c => c.route('**/live/net.json*', r => count++ ? r.continue() : r.fulfill({status:503,body:''}))});
      await running(page);
      assert.equal(count, 2);
      assert.deepEqual(errors, []);
      await context.close();
    },
    async () => { // 路網一直失敗：不能停在「正在鋪設」
      const {page, context} = await open({routes:c => c.route('**/live/net.json*', r => r.fulfill({status:503,body:''}))});
      await page.locator('#loading.trouble button').waitFor();
      await context.close();
    },
    async () => { // 底圖伺服器沒回應：路線和列車照常顯示
      const {page, context} = await open({routes:c => c.route('https://tiles.openfreemap.org/**', () => {})});
      await running(page);
      await page.locator('#loading').waitFor({state:'hidden'});
      await context.close();
    },
    async () => { // 時刻表還沒到就查路線：到了之後自動列出
      let release; const gate = new Promise(r => { release = r; });
      const {page, context, el} = await open({routes:c => c.route('**/live/timetable.json*', async r => { await gate; return r.continue(); })});
      await el('#loading').waitFor({state:'hidden'});
      await el('.tabs [data-tab="trip"]').tap();
      await el('#tFrom').fill('臺北'); await el('#tTo').fill('臺中');
      await page.evaluate(() => document.querySelector('#trip').requestSubmit());
      assert.match(await el('#tripOut').innerText(), /載入中/);
      release();
      await el('.triplist li').first().waitFor();
      await context.close();
    },
  ];

  const sheet = [async () => {
    const {page, context, errors, el} = await open();
    await running(page);
    const side = () => el('#side').evaluate(n => ({top:Math.round(n.getBoundingClientRect().top), folded:n.classList.contains('folded'), tall:n.classList.contains('tall')}));
    const settle = () => page.waitForTimeout(450);
    assert.ok((await side()).folded, '手機一開始先看地圖');
    const closed = (await side()).top;
    assert.ok(closed > 844 - 110);
    await el('.tabs [data-tab="info"]').tap(); await settle();
    const half = await side();
    assert.ok(!half.folded && half.top < 500 && half.top > 200);
    assert.equal(await el('#fold').getAttribute('aria-expanded'), 'true');
    await el('.tabs [data-tab="info"]').tap(); await settle();
    assert.ok((await side()).folded, '再點一次同一個分頁就收起');
    const drag = async to => {
      const b = await el('#fold').boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
      await page.mouse.move(x,y); await page.mouse.down();
      for (let i = 1; i <= 8; i++) { await page.mouse.move(x, y + (to - y) * i / 8); await page.waitForTimeout(30); }
      await page.waitForTimeout(120); await page.mouse.up(); await settle();
    };
    await drag(90);
    const tall = await side();
    assert.ok(tall.tall && !tall.folded);
    assert.ok(tall.top >= (await el('.bar').evaluate(n => n.getBoundingClientRect().bottom)), '拉到最高也看得到搜尋列');
    await drag(420); assert.ok(!(await side()).tall && !(await side()).folded);
    await drag(835); assert.ok((await side()).folded);
    // 圖層開關與統計在同一列，關掉後數字也跟著停
    await el('.tabs [data-tab="info"]').tap(); await settle();
    await el('.sys.tra').tap();
    assert.ok(!await el('#t-tra').isChecked());
    await el('.sys.tra').tap();
    assert.ok(await el('#t-tra').isChecked());
    await page.waitForFunction(() => /\d/.test(document.querySelector('#lateText').textContent));
    assert.ok(Number(await el('#sLate').innerText()) > 0);
    await el('#openLate').tap();
    assert.equal(await el('.tabs [data-tab="late"]').getAttribute('aria-selected'), 'true');
    // 查路線：兩家業者的最快時間與最低票價
    await el('.tabs [data-tab="trip"]').tap();
    await el('#tripPicks button').first().tap();
    await el('.triplist li').first().waitFor();
    assert.equal(await el('.compare button').count(), 3);
    await page.waitForFunction(() => /最快.*分[\s\S]*NT\$/.test(document.querySelector('.compare').innerText));
    await el('.compare button').nth(2).tap();
    assert.equal(await el('.triplist [data-sys="tra"]').count(), 0);
    // 時間軸先收成一顆，點開才有拉桿
    await el('.tabs [data-tab="trip"]').tap(); await settle();
    await el('#tMore').tap();
    assert.ok(await el('.speed [data-x="10"]').isVisible());
    assert.ok((await el('#tFlow path').first().getAttribute('d')).length > 200);
    // 設定收進工具選單
    await el('#toolsBtn').tap();
    assert.deepEqual(await reachable(page, ['#quick #theme','#quick select','#quick #musicBtn']), []);
    await el('#quick #theme').tap();
    assert.deepEqual(errors, []);
    await context.close();
  }];

  const layouts = list => list.map(([width,height]) => async () => {
    for (const path of width === 320 || width === 1024 ? ['/live/','/en/live/','/ja/live/'] : ['/live/']) {
      const {page, context, errors} = await open({width,height,path});
      await running(page);
      await page.waitForTimeout(700);
      const name = path + ' ' + width + 'x' + height;
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ' 橫向溢出');
      assert.deepEqual(await reachable(page, ['#q','#toolsBtn','.tabs [data-tab="trip"]','#locate','#layerBtn','#filmStart','#zin','#zfit','#ztpe',width > 560 ? '#tSlider' : '#tMore']), [], name + ' 按鈕被蓋住');
      const small = await page.evaluate(() => [...document.querySelectorAll('.bar button,.tabs button,.timebar button,.sys input')].filter(n => {
        const r = n.getBoundingClientRect(); return r.width && getComputedStyle(n).visibility !== 'hidden' && Math.min(r.width,r.height) < 24;
      }).map(n => n.id || n.className || n.textContent));
      assert.deepEqual(small, [], name + ' 按鈕太小');
      assert.deepEqual(errors, [], name);
      await context.close();
    }
  });
  const phones = layouts([[320,640],[360,780],[390,844],[844,390],[667,375]]), desktops = layouts([[768,1024],[1024,768],[1280,720],[1440,900],[1920,1080]]);

  try {
    const jobs = Object.entries({load,sheet,phones,desktops}).filter(([k]) => !only || k === only).flatMap(([,v]) => v), failed = [];
    // 每次最多三頁，軟體繪圖才不會太慢
    await Promise.all([0,1,2].map(async () => { for (let job; job = jobs.shift();) await job().catch(e => failed.push(e)); }));
    if (failed.length) { for (const e of failed) console.error(e.stack.split('\n').slice(0,12).join('\n')); throw new Error(failed.length + ' failed'); }
    console.log('Load fallbacks, phone sheet, trip comparison and layouts OK', only || '');
  } finally { await browser.close(); }
})().catch(e => { console.error(e.message); process.exitCode = 1; });
