// node tools/test_live_shell.cjs <base URL> [load|sheet|ads|road|phones|desktops] [--offline]
// 版面、手機面板與載入失敗的處理。即時資料全部用假回應，不使用 API 配額。
'use strict';
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const schedule = require('../live/timetable.json');
const {base,offline,setupOffline} = require('./live_test_fixtures.cjs');
const {expand,playTool} = require('./live_test_controls.cjs');
const only = process.argv.slice(2).filter(x=>x!=='--offline')[1];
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
    if (offline) await setupOffline(context);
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
    // 外部廣告出現的時機不固定，一律擋掉；廣告的情境在 ads 那組用假廣告測
    await context.route(/googletagmanager|googlesyndication|doubleclick/, r => r.abort());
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

  const settleSheet = page => page.locator('#side').evaluate(async el => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    await Promise.allSettled(el.getAnimations().map(a => a.finished));
  });
  const drag = async (page, to) => {
    const b = await page.locator('#fold').boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
    await page.mouse.move(x,y); await page.mouse.down();
    for (let i = 1; i <= 8; i++) { await page.mouse.move(x, y + (to - y) * i / 8); await page.waitForTimeout(30); }
    await page.waitForTimeout(120); await page.mouse.up(); await settleSheet(page);
  };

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
    const settle = () => settleSheet(page);
    assert.ok((await side()).folded, '手機一開始先看地圖');
    const closed = (await side()).top;
    assert.ok(closed > 844 - 110);
    await el('.tabs [data-tab="info"]').tap(); await settle();
    const half = await side();
    assert.ok(!half.folded && half.top < 500 && half.top > 200);
    assert.equal(await el('#fold').getAttribute('aria-expanded'), 'true');
    await el('.tabs [data-tab="info"]').tap(); await settle();
    assert.ok((await side()).folded, '再點一次同一個分頁就收起');
    await drag(page, 90);
    const tall = await side();
    assert.ok(tall.tall && !tall.folded);
    assert.ok(tall.top >= (await el('.bar').evaluate(n => n.getBoundingClientRect().bottom)), '拉到最高也看得到搜尋列');
    await drag(page, 420); assert.ok(!(await side()).tall && !(await side()).folded);
    await drag(page, 835); assert.ok((await side()).folded);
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
    await el('#tClock').tap();
    assert.ok(await el('#tDayPanel input').isVisible());
    assert.equal(await el('#tMore').getAttribute('aria-expanded'),'true');
    assert.deepEqual(await reachable(page, ['#tDayPanel input','#tSlider','#tMore','.speed [data-x="60"]']), []);
    await el('#tMore').tap();
    assert.ok(await el('#tDayPanel').isHidden());
    assert.ok(await el('#tSlider').isHidden());
    // 設定收進工具選單
    await el('#toolsBtn').tap();
    assert.deepEqual(await reachable(page, ['#quick #theme','#quick select','#playTools summary']), []);
    assert.ok(await el('#musicBtn').isHidden());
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
      assert.deepEqual(await reachable(page, ['#q','#toolsBtn','.tabs [data-tab="trip"]','#locate','#layerBtn','#zin','#zfit','#ztpe',width > 560 ? '#tSlider' : '#tMore']), [], name + ' 按鈕被蓋住');
      const small = await page.evaluate(() => [...document.querySelectorAll('.bar button,.tabs button,.timebar button,.sys input')].filter(n => {
        const r = n.getBoundingClientRect(); return r.width && getComputedStyle(n).visibility !== 'hidden' && Math.min(r.width,r.height) < 24;
      }).map(n => n.id || n.className || n.textContent));
      assert.deepEqual(small, [], name + ' 按鈕太小');
      await page.locator('#toolsBtn').click();
      assert.ok(!await page.locator('#playTools').evaluate(n=>n.open));
      await expand(page,'playTools');
      for (const selector of ['#filmStart','#replayOpening','#musicBtn','#startLapse','#liveAdventure'])
        await page.locator('#playTools '+selector).click({trial:true});
      assert.ok(await page.locator('#toolsPanel').evaluate(n=>n.scrollWidth<=n.clientWidth+1),name+' 工具選單溢出');
      assert.deepEqual(errors, [], name);
      await context.close();
    }
  });
  const phones = layouts([[320,640],[360,780],[390,844],[844,390],[667,375]]), desktops = layouts([[768,1024],[1024,768],[1280,720],[1440,900],[1920,1080]]);

  // 正式站的錨定廣告由外部程式插入，這裡用同樣屬性的假廣告
  const ads = [[390,844,250],[360,740,100],[1280,800,245],[1440,900,154]].map(([width,height,size]) => async () => {
    const {page, context, errors, el} = await open({width,height});
    await running(page);
    const mainHeight = () => el('main').evaluate(n => n.getBoundingClientRect().height);
    assert.equal(await mainHeight(), height);
    await page.evaluate(size => {
      const ad = document.createElement('ins');
      ad.id = 'fakeAd'; ad.className = 'adsbygoogle'; ad.dataset.anchorStatus = 'displayed';
      ad.style.cssText = `display:block;position:fixed;left:0;right:0;bottom:0;height:${size}px;background:#888;z-index:2147483647;transition:bottom .3s`;
      document.documentElement.append(ad);
    }, size);
    const name = `${width}x${height} 廣告 ${size}`;
    await page.waitForFunction(limit => document.querySelector('main').getBoundingClientRect().height <= limit, height - size, {timeout:4000});
    await page.waitForTimeout(1600);
    const buttons = ['#q','#toolsBtn','.tabs [data-tab="trip"]','#locate','#layerBtn','#zin','#zfit','#ztpe',width > 760 ? '#tSlider' : '#tMore'];
    assert.deepEqual(await reachable(page, buttons), [], name);
    if (width <= 760) {
      const side = () => el('#side').evaluate(n => [n.classList.contains('folded'), n.classList.contains('tall')]);
      await drag(page, 80); assert.deepEqual(await side(), [false,true], name + ' 往上拉');
      assert.deepEqual(await reachable(page, ['#q','.tabs [data-tab="trip"]']), [], name + ' 全開');
      await drag(page, height - 5); assert.deepEqual(await side(), [true,false], name + ' 往下拉到廣告上');
    }
    await page.evaluate(() => { location.hash = '#st-tra-1000'; });
    await el('#bList [data-no]').first().waitFor();
    assert.deepEqual(await reachable(page, ['#bClose','#bShare','#bList [data-no]']), [], name + ' 車站看板');
    await el('#bClose').click();
    await playTool(page,'#filmStart');
    await page.waitForFunction(() => window.liveFilm?.target);
    assert.deepEqual(await reachable(page, ['#filmExit','#filmAngle','#filmNext']), [], name + ' 電影視角');
    await el('#filmExit').click();
    // 收起廣告後恢復原高度，只留收合鈕的空間
    await page.evaluate(() => { const ad = document.querySelector('#fakeAd'); ad.dataset.anchorStatus = 'dismissed'; ad.style.bottom = -ad.offsetHeight + 'px'; });
    await page.waitForFunction(h => document.querySelector('main').getBoundingClientRect().height >= h - 26, height, {timeout:12000});
    await page.evaluate(() => { document.querySelector('#fakeAd').style.display = 'none'; });
    await page.waitForFunction(h => document.querySelector('main').getBoundingClientRect().height === h, height, {timeout:12000});
    assert.deepEqual(errors, []);
    await context.close();
  });

  // 國道路況抓不到新資料：沿用上一份並標出時間，太舊就隱藏
  const sections = Object.keys(require('../live/freeways.json')).slice(0,60);
  const road = [['/live/',/^暫用上次資料 · 60 路段 · 09:5\d/],['/en/live/',/^Last update · 60 .*09:5\d/],['/ja/live/',/^前回の情報 · 60/]].map(([path,text]) => async () => {
    let age = 60000, stale = false, broken = false;
    const {page, context, errors, el} = await open({width:1280,height:800,path,routes:c => c.route('https://rail-api.sectools.tw/layers/freeway', r => {
      if (broken) return r.fulfill({status:503,headers:{'Retry-After':'30'},json:{error:'upstream',status:502}});
      const updated = now - age;
      return r.fulfill({json:{source:'NFB',updated,items:sections.map(id => ({id,speed:20,level:5,seconds:60,at:updated})),...(stale && {stale})}});
    })});
    await running(page);
    const reload = async () => { // 關掉再打開圖層；快取在分頁記憶體內，所以重新整理
      await page.reload({waitUntil:'domcontentloaded'}); await running(page);
      await el('#layerBtn').click(); await el('#t-road').click();
      await page.waitForFunction(() => /\d/.test(document.querySelector('#roadStatus').textContent));
      return el('#roadStatus').innerText();
    };
    if (path === '/live/') {
      assert.match(await reload(), /^60 路段 · 10:04/);
      age = 6 * 60000; assert.match(await reload(), /^資料過期/, '沒標 stale 的舊資料照舊隱藏');
    }
    age = 10 * 60000; stale = true; assert.match(await reload(), text);
    assert.ok(await page.evaluate(() => document.querySelector('#t-road').getBoundingClientRect().right <= document.querySelector('#layerPanel').getBoundingClientRect().right - 10), '開關被文字推出面板');
    if (path === '/live/') {
      assert.ok(await page.evaluate(() => document.querySelectorAll('#roadList button').length) > 0);
      age = 16 * 60000; assert.match(await reload(), /資料過期，已隱藏/);
      broken = true; assert.match(await reload(), /^更新失敗，2 分鐘內重試/);
    }
    assert.deepEqual(errors, []);
    await context.close();
  });

  try {
    const jobs = Object.entries({load,sheet,ads,road,phones,desktops}).filter(([k]) => !only || k === only).flatMap(([,v]) => v), failed = [];
    // 每次最多三頁，軟體繪圖才不會太慢
    await Promise.all([0,1,2].map(async () => { for (let job; job = jobs.shift();) await job().catch(e => failed.push(e)); }));
    if (failed.length) { for (const e of failed) console.error(e.stack.split('\n').slice(0,12).join('\n')); throw new Error(failed.length + ' failed'); }
    console.log('Load fallbacks, phone sheet, trip comparison and layouts OK', only || '');
  } finally { await browser.close(); }
})().catch(e => { console.error(e.message); process.exitCode = 1; });
