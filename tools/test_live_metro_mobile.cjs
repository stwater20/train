// node tools/test_live_metro_mobile.cjs [screenshots-dir]
// Exercise the real /live pages with local data, a synthetic MRT arrival and no network.
'use strict';
const assert = require('node:assert/strict');
const {join} = require('node:path');
const {chromium} = require('playwright');
const {followMore} = require('./live_test_controls.cjs');
const date = Date.parse(require('../live/timetable.json').date + 'T10:00:00+08:00');
const sizes = [[320,568], [375,667], [390,844], [520,320], [568,320], [667,375], [761,320], [812,320], [844,390]];

(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage({
      isMobile:true, hasTouch:true, reducedMotion:'reduce', locale:'zh-TW',
      colorScheme:'light', serviceWorkers:'block', viewport:{width:390,height:844}
    });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', e => { errors.push(e.message); console.error(e.stack); });
    await page.addInitScript(now => {
      Date.now = () => now;
      sessionStorage.setItem('live-opening-seen','1');
      window.maplibregl = {
        Map:class {
          on(event,fn) {
            if (event === 'load') fn();
            if (event === 'click') window.tapTrain = () => fn({point:{x:120,y:190}});
          }
          once(event,fn){if(event==="style.load")fn();}
          off(){} resize(){} setSky(){}
          getLayer(){} getSource(){} addSource(){} addLayer(){} fitBounds(){} easeTo(){} flyTo(){}
          setPadding(){} jumpTo(){} getBearing(){return 0} getPitch(){return 0} getZoom(){return 5}
          getCenter(){return {lng:121.6,lat:25.05,toArray:()=>[121.6,25.05]};}
          // The map hit test should match only the Donghu–Nangang Software Park segment.
          project([lon,lat]){
            return lon>121.60 && lon<121.62 && lat>25.058 && lat<25.075 ? {x:120,y:190} : {x:-100,y:-100};
          }
        },
        LngLatBounds:class {extend(){}}
      };
    },date);
    await page.route('**/*', route => {
      const {hostname,pathname} = new URL(route.request().url());
      if (hostname === 'rail-api.sectools.tw') {
        const UpdateTime = new Date(date).toISOString();
        if (pathname.endsWith('/LiveBoard/TRTC')) return route.fulfill({json:[{
          LineID:'BR',StationID:'BR23',StationName:{Zh_tw:'南港軟體園區'},
          DestinationStationID:'BR24',DestinationStationName:{Zh_tw:'南港展覽館'},UpdateTime,EstimateTime:1
        }]});
        if (pathname.endsWith('/TRA/TrainLiveBoard')) return route.fulfill({json:{
          UpdateTime,TrainLiveBoards:[{TrainNo:'176',DelayTime:5}]
        }});
        return route.fulfill({json:[]});
      }
      if (hostname === 'site.test' && (pathname.endsWith('/') || /^\/(art|css|icons|js|live)\//.test(pathname)))
        return route.fulfill({path:join(__dirname,'..',pathname,pathname.endsWith('/')?'index.html':'')});
      return route.abort();
    });
    async function check(selectors, view) {
      const issues = await page.evaluate(selectors => {
        const issues = [];
        if (selectors.includes('#zin')) {
          const layer = document.querySelector('#layerBtn').getBoundingClientRect();
          const zoom = document.querySelector('.zoom').getBoundingClientRect();
          if (zoom.left<layer.right && zoom.top<layer.bottom && zoom.bottom>layer.top)
            issues.push('layers and zoom overlap');
        }
        for (const selector of selectors) {
          const el = document.querySelector(selector);
          if (!el) { issues.push(selector+' missing'); continue; }
          const r = el.getBoundingClientRect();
          const target = document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
          if (!el.contains(target) || r.left<0 || r.right>innerWidth+1 || r.top<0 || r.bottom>innerHeight+1)
            issues.push(selector+' obscured by '+(target?.id || target?.className));
          if (el.scrollWidth>el.clientWidth+1) issues.push(selector+' horizontal overflow');
          if (selector==='#follow' && el.scrollHeight>el.clientHeight+1) issues.push('follow actions clipped');
        }
        return issues;
      },selectors);
      const {width} = page.viewportSize();
      const name = (new URL(page.url()).pathname.split('/')[1]+'-'+width+'-'+view);
      if (process.argv[2]) await page.screenshot({path:join(process.argv[2],name+'.png')});
      assert.deepEqual(issues,[],name);
    }
    async function fold(closed) {
      if ((await page.getAttribute('#fold','aria-expanded')==='true') === closed) await page.tap('#fold');
    }
    async function resize(width,height) {
      await page.setViewportSize({width,height});
      // The sheet resets its snap position in the matchMedia change event after rotation.
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    }
    for (const lang of ['','/en','/ja']) {
      await page.setViewportSize({width:320,height:568});
      await page.goto('https://site.test'+lang+'/live/#taipei');
      await page.waitForFunction(() => Number(document.querySelector('#sTrtc').textContent)>0);
      for (const [width,height] of sizes) {
        await resize(width,height);
        await fold(false);
        await page.locator('#t-trtc').scrollIntoViewIfNeeded();
        await check(['#fold','#t-trtc','.sys.trtc'],'overview');
        await fold(true);
        await check(['#fold','#layerBtn','#zin','#zout','#zfit'],'map');
        await page.tap('#layerBtn');
        await page.locator('[data-rail=trtc]').scrollIntoViewIfNeeded();
        await check(['#layerPanel','#layerClose','.layerRail','[data-rail=trtc]'],'layers');
        await page.tap('#layerClose');
      }
      await page.evaluate(() => window.tapTrain());
      await page.waitForSelector('#mapSimModes a[href*="/metro/drive/"]',{state:'attached'});
      await page.waitForFunction(() => document.querySelector('#fPhoto').naturalWidth>0);
      for (const [width,height] of sizes) {
        await resize(width,height);
        if(width<=760&&height>500){
          await check(['#follow','#fClose','#fBriefStation','#fBriefTime','#fCam','#fDetails'],'preview');
          await page.tap('#fDetails');
        }
        const controls = ['#follow','#fClose','#fTitle','#fNext','#photoButton','#fCam','#followMore > summary'];
        if (width>760) controls.push('.timebar');
        await check(controls,'follow');
        assert.ok(await page.isHidden('#fMovie'));
        await followMore(page);
        for (const selector of ['#fPlay','#adOpen','#adPlay','#fMovie','#fShare'])
          await page.locator('#followMore '+selector).tap({trial:true});
        assert.ok(await page.locator('#follow').evaluate(n=>n.scrollWidth<=n.clientWidth+1));
        await page.tap('#followMore > summary');
        if(width<=760&&height>500)await page.tap('#fDetails');
      }
      await page.tap('#fClose');
    }
    assert.deepEqual(errors,[]);
    console.log('Mobile MRT panels passed for three languages at '+sizes.length+' viewport sizes.');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
