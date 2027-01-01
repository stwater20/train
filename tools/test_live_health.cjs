// MAPLIBRE_DIST=/path/to/dist node tools/test_live_health.cjs --offline [local-base [screenshots-dir]]
// Exercise generated pages, including their language bundles. No server or live quota needed.
'use strict';
const assert = require('node:assert/strict');
const {join} = require('node:path');
const {chromium} = require('playwright');
const {base,offline,setupOffline,screenshots} = require('./live_test_fixtures.cjs');
const {date} = require('../live/timetable.json');
const now = Date.parse(date+'T10:00:00+08:00');
const labels = {
  zh: {live:/即時/, estimate:/推估/, replay:/現在/, tra:/[臺台]鐵/, thsr:/高鐵/,
    stale:/延遲/, disabled:/未選/, unavailable:/中斷/, partial:/部分/, loading:/連線/, closed:/收班/},
  en: {live:/live/i, estimate:/estimat/i, replay:/now/i, tra:/TRA/, thsr:/THSR/,
    stale:/stale/i, disabled:/no layers/i, unavailable:/offline/i, partial:/partial/i, loading:/loading/i, closed:/closed/i},
  ja: {live:/リアルタイム|ライブ/, estimate:/推定/, replay:/現在|今に/, tra:/台鉄/, thsr:/高鉄/,
    stale:/遅れ/, disabled:/未選択/, unavailable:/停止/, partial:/一部/, loading:/接続/, closed:/運行終了/}
};

async function run(browser,lang) {
  const page = await browser.newPage({viewport:{width:390,height:844},colorScheme:'light',
    reducedMotion:'reduce',locale:lang,serviceWorkers:'block'});
  page.setDefaultTimeout(7000);
  const errors = [], requests = [];
  page.on('pageerror',e=>errors.push(e.message));
  await setupOffline(page);
  let mode = 'live', resumeMetro;
  const metro = new Promise(resolve=>resumeMetro=resolve);
  const root = new URL(base).origin;
  await page.route(root+'/**',r=>{
    const path = new URL(r.request().url()).pathname;
    if (path==='/live/timetable.json' && mode==='unavailable') return r.abort();
    return r.fulfill({path:join(__dirname,'..',path,path.endsWith('/')?'index.html':'')});
  });
  await page.route('https://rail-api.sectools.tw/**',async r=>{
    const path = new URL(r.request().url()).pathname;
    requests.push(path);
    if (mode==='unavailable') return r.fulfill({status:503,json:{status:502,reason:'upstream'}});
    if (path.endsWith('/LiveBoard/TRTC')) {
      await metro;
      return r.fulfill({json:mode==='estimate'?[{StationID:'BR23',ServiceStatus:3,UpdateTime:new Date(now).toISOString()}]:[]});
    }
    if (!path.endsWith('/TrainLiveBoard')) return r.fulfill({json:[]});
    return r.fulfill({json:{
      UpdateTime:new Date(now-(mode==='stale'?8*60000:30000)).toISOString(),
      TrainLiveBoards:mode==='estimate'?[]:[{TrainNo:'176',DelayTime:5}]
    }});
  });
  const el = selector=>page.locator(selector);
  const shot = async name=>{
    if (screenshots) await page.screenshot({path:join(screenshots,[lang,mode,page.viewportSize().width,name].join('-')+'.png')});
  };
  const load = async state=>{
    mode = state;
    await page.goto(root+(lang==='zh'?'':'/'+lang)+'/live/');
    if (mode!=='unavailable') await page.waitForFunction(()=>Number(document.getElementById('sTra').textContent)>0);
  };
  const status = async state=>{
    await page.waitForFunction(state=>['feed','tLive'].every(id=>document.getElementById(id).dataset.state===state),state);
    const key = [lang,state,page.viewportSize().width].join('/');
    const result = await page.evaluate(()=>{
      const byId = id=>document.getElementById(id);
      const feed = byId('feed'), timeline = byId('tLive');
      const issues = [];
      for (const node of [feed,timeline,byId('tDay'),byId('toolsBtn'),byId('q'),byId('layerBtn')]) {
        const {x,y,width,height,right,bottom} = node.getBoundingClientRect();
        const hit = document.elementFromPoint(x+width/2,y+height/2);
        if (width<24 || height<24 || x<0 || y<0 || right>innerWidth || bottom>innerHeight || !node.contains(hit))
          issues.push(node.id+' target '+[x,y,width,height]+' hit '+(hit?.id || hit?.className));
      }
      for (const node of [feed,feed.querySelector('span'),timeline,document.querySelector('.bar'),document.querySelector('.timebar')]) {
        if (node.scrollWidth>node.clientWidth+1) issues.push((node.id || node.className || node.tagName)+' overflow');
      }
      // Resolve CSS color-mix() in the browser before comparing WCAG contrast.
      const ctx = document.createElement('canvas').getContext('2d',{willReadFrequently:true});
      const luminance = color=>{
        ctx.fillStyle=color;
        ctx.fillRect(0,0,1,1);
        const [r,g,b] = Array.from(ctx.getImageData(0,0,1,1).data,v=>v/255)
          .map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
        return .2126*r+.7152*g+.0722*b;
      };
      const buttons = [feed,timeline].map(node=>{
        const {color,backgroundColor} = getComputedStyle(node);
        const fg = luminance(color), bg = luminance(backgroundColor);
        const contrast = (Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05);
        if (contrast<4.5) issues.push(node.id+' contrast '+contrast.toFixed(2));
        return {id:node.id,color,name:node.getAttribute('aria-label'),text:node.innerText,menu:node.getAttribute('aria-haspopup')};
      });
      return {issues,buttons,live:timeline.classList.contains('on')};
    });
    assert.deepEqual(result.issues,[],key+' '+result.issues);
    assert.equal(result.live,state==='live',key);
    const [feed,timeline] = result.buttons;
    assert.equal(feed.color,timeline.color,key);
    const [r,g,b] = feed.color.match(/\d+/g).map(Number);
    if (state==='live') assert.ok(g>r && g>b,key+' healthy reports must be green');
    if (state==='unavailable') assert.ok(r>g && r>b,key+' outage must be red');
    if (state==='estimate') assert.ok(b>g && g>r,key+' timetable estimates must be blue');
    if (state==='replay') assert.ok(b>g && r>g,key+' replay must be purple');
    if (state==='partial' || state==='stale') assert.ok(r>g && g>b,key+' warning must be amber');
    assert.match(timeline.text,labels[lang][state],key);
    for (const {id,name,text,menu} of result.buttons) {
      assert.ok(text.trim() && name?.includes(text.trim()),key+' #'+id+' needs a visible, accessible name');
      if (state!=='live') assert.doesNotMatch(text,labels[lang].live,key);
      if (lang==='en') assert.doesNotMatch(name,/[\u3400-\u9fff]/,key);
      assert.equal(menu,state==='replay' && id==='tLive'?null:'dialog',key);
    }
  };
  const dialog = async trigger=>{
    const count = requests.length;
    await el(trigger).press('Enter');
    const panel = el('#liveSources');
    await panel.waitFor();
    assert.ok(await panel.evaluate(n=>n.contains(document.activeElement)));
    const body = await panel.innerText();
    assert.match(body,labels[lang].tra);
    assert.match(body,labels[lang].thsr);
    if (mode==='stale') assert.match(await el('#sourceList [data-state=stale]').innerText(),/09:52/);
    if (mode==='live') {
      assert.match(await el('#sourceList [data-state=live]').innerText(),/09:59/,'show report time instead of current time');
      assert.match(await el('#sourceList [data-state=estimate]').innerText(),labels[lang].thsr);
    }
    assert.ok(await panel.evaluate(n=>{
      const {x,y,right,bottom}=n.getBoundingClientRect();
      return x>=0 && y>=0 && right<=innerWidth && bottom<=innerHeight && n.scrollWidth<=n.clientWidth+1;
    }),lang+' data sources should fit the viewport');
    await shot('sources');
    if (trigger==='#feed') await page.keyboard.press('Escape');
    else await el('#sourceClose').click();
    await panel.waitFor({state:'hidden'});
    assert.ok(await el(trigger).evaluate(n=>n===document.activeElement),'return keyboard focus');
    if (mode!=='unavailable') assert.equal(requests.length,count,'reading source detail should not poll again');
  };
  await load('live');
  for (const [width,height,theme] of [[320,568,'light'],[390,844,'dark'],[480,320,'dark'],
    [667,375,'light'],[768,900,'light'],[1280,800,'dark']]) {
    await page.setViewportSize({width,height});
    await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
    await status('live');
    await shot('status');
    await dialog(width<390?'#feed':'#tLive');
    if (!await el('#tSlider').isVisible()) await el('#tMore').click();
    await el('#tSlider').press('ArrowLeft');
    await el('#tPause').waitFor();
    await status('replay');
    await shot('replay');
    await el('#tLive').click();
    await el('#tPause').waitFor({state:'hidden'});
    await status('live');
    if (await el('.timebar.open #tMore').isVisible()) await el('#tMore').click();
  }
  const toggle = id=>el('#t-'+id).evaluate(n=>n.click());
  await page.context().setOffline(true);
  await status('stale');
  await page.context().setOffline(false);
  await status('live');
  await toggle('trtc');
  await status('loading');
  resumeMetro();
  await status('partial');
  await toggle('trtc');
  await status('live');
  await toggle('tra');
  await status('estimate');
  await toggle('thsr');
  await status('disabled');
  await page.setViewportSize({width:320,height:568});
  for (const state of ['estimate','stale','unavailable']) {
    await load(state);
    await status(state);
    await shot('status');
    await dialog('#feed');
    await page.setViewportSize({width:1280,height:800});
    await page.evaluate(()=>document.documentElement.dataset.theme='dark');
    await status(state);
    if (state==='estimate') {
      await toggle('tra');
      await toggle('thsr');
      await toggle('trtc');
      await status('closed');
    }
    await page.setViewportSize({width:320,height:568});
  }
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(lang+' Live status, replay, sources and recovery controls OK');
}

(async()=>{
  assert.ok(offline,'Pass --offline to use local MapLibre assets.');
  const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try {
    for (const lang of Object.keys(labels)) await run(browser,lang);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e); process.exitCode=1;});
