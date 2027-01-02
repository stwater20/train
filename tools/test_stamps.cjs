'use strict';
// node tools/test_stamps.cjs [http://127.0.0.1:8874]
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const {lines} = require('./live_lines.json');
const {tra} = require('./live_stations.json');
const base = new URL(process.argv[2] || 'http://127.0.0.1:8874').origin;

function checkRoute(stops) {
  assert.equal(stops.length,16);
  assert.equal(new Set(stops.map(s=>s.id)).size,16);
  // Split cross-line legs at Zhunan, Su'aoxin and Badu.
  const via = {1210:'1250',7000:'7130',7350:'0920'};
  const distances = Object.values(lines).map(line=>Object.fromEntries(line.st));
  function km(a,b) {
    const line = distances.find(d=>a in d && b in d);
    assert.ok(line,`No railway from ${a} to ${b}`);
    return Math.abs(line[a]-line[b]);
  }
  stops.forEach(({id,name,en,km:leg},i)=>{
    assert.deepEqual([name,en],[tra[id].name,tra[id].en]);
    const end = stops[(i+1)%stops.length].id, junction = via[id];
    const length = junction ? km(id,junction)+km(junction,end) : km(id,end);
    assert.equal(leg,Number(length.toFixed(1)),name);
  });
}

async function checkGuides(p, stops) {
  const guides = require('./data/stamp_guides.json');
  const clues = require('./data/stamp_photo_notes.json');
  for (const [lang, prefix] of ['', '/en', '/ja'].entries()) {
    await p.setViewportSize({width:[1280,320,390][lang], height:844});
    for (const {id} of stops) {
      const slug = tra[id].slug;
      await p.goto(base+prefix+'/stamps/'+slug+'/');
      assert.deepEqual(await p.locator('.history p').allTextContents(),
        [guides[id].history[lang],guides[id].detail[lang]]);
      assert.deepEqual(await p.locator('.walk h3').allTextContents(),guides[id].walk.map(w=>w.place[lang]));
      assert.equal(await p.locator('.snapshot').count(),2);
      for (const photo of await p.locator('.snapshot .zoom').all()) {
        await photo.click();
        assert.ok(await p.isVisible('#viewer[open]'));
        assert.equal(await p.getAttribute('#viewer img','src'),await photo.getAttribute('href'));
        await p.locator('#viewer img').evaluate(img=>img.decode());
        await p.keyboard.press('Escape');
        assert.ok(await p.isHidden('#viewer'));
      }
      assert.equal(await p.locator('#bento .meal-nav a').count(),2);
      await p.click('.photo-clue summary');
      assert.equal(await p.textContent('.photo-clue p'),clues[id].answer[lang]);
      assert.notEqual(await p.locator('.frame img').evaluate(img=>getComputedStyle(img).transform),'none');
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),prefix+'/'+slug);
      const hrefs = await p.locator('.rail-stop').evaluateAll(links=>links.map(a=>a.pathname));
      assert.equal(hrefs.length,3);
      assert.equal(hrefs[1], prefix+'/live/tra/'+slug+'/');
      const distances = await p.locator('.rail-diagram span').allTextContents();
      for (const [i,offset] of [-1,1].entries()) {
        const neighbour = hrefs[1+offset];
        assert.ok(Object.values(lines).some(({st})=>{
          const pos = st.findIndex(([code])=>code===id);
          const edge = id==="6000" ? -1 : offset;
          if (pos<0 || !st[pos+edge]) return false;
          const [code,km] = st[pos+edge];
          return neighbour===prefix+'/live/tra/'+tra[code].slug+'/' &&
            distances[i]===Math.abs(km-st[pos][1]).toFixed(1)+' km';
        }),slug+' to '+neighbour);
      }
    }
  }
}

async function atStation(p,s,lang=0) {
  await p.waitForFunction(story=>document.querySelector('#story').textContent===story,s.story[lang]);
  assert.equal(await p.textContent('.stop[aria-current="location"]'),lang===1?s.en:s.name);
  const url = ['', '/en', '/ja'][lang]+'/live/tra/'+tra[s.id].slug+'/';
  assert.equal(await p.getAttribute('#board','href'),url);
  assert.ok(fs.existsSync(path.join(__dirname,'..',url,'index.html')),url);
  assert.equal(await p.getAttribute('#more','href'),['','/en','/ja'][lang]+'/stamps/'+tra[s.id].slug+'/');
  assert.equal(await p.getAttribute('#food','href'),await p.getAttribute('#more','href')+'#bento');
  assert.match(s.source,/^https:\/\//);
  await p.locator('#postcard').evaluate(img=>img.decode());
  assert.equal(await p.getAttribute('#postcard','src'),'/stamps/photos/'+s.id+'.webp');
}

async function collect(p,s,lang=0,retry=false) {
  const lesson=await p.evaluate(id=>window.railLessons[id],s.id);
  await p.click('#challenge');
  assert.equal(await p.textContent('#dialogTitle'),s.question[lang]);
  const answer = n=>p.locator('.answers button').filter({hasText:s.choices[n][lang]});
  if (retry) {
    await answer(1).click();
    assert.ok(await answer(1).isDisabled());
    assert.ok((await p.textContent('#hint')).includes(lesson.hint[lang]));
    assert.equal(await p.locator('.stop.visited').count(),0);
  }
  await answer(0).click();
  assert.equal(await p.textContent('.explain'),lesson.why[lang]);
  await p.click('#press');
  await p.locator('.imprint svg').waitFor();
  assert.equal(await p.getAttribute('.imprint svg','aria-label'),s.name+'站 '+s.en.toUpperCase());
  assert.match(await p.textContent('.date'),/^\d{4}-\d{2}-\d{2}$/);
  assert.equal(await p.textContent('.observe p'),lesson.look[lang]);
  assert.equal(await p.getAttribute('.resourceLinks a:last-child','href'),'https://www.trc.com.tw/tra-tip-web/tip/tip00H/tipH41/viewStaInfo/'+s.id);
}

async function bonus(p,s,total,lang=0) {
  const lesson=await p.evaluate(id=>window.railLessons[id],s.id);
  const score=await p.textContent('#count');
  await p.click('#bonus');
  assert.equal(await p.textContent('#dialogTitle'),lesson.task[lang]);
  const answer=n=>p.locator('.answers button').filter({hasText:lesson.options[n][lang]});
  await answer(2).click();
  assert.ok((await p.textContent('#hint')).includes(lesson.tip[lang]));
  await answer(0).click();
  assert.ok((await p.textContent('.solved .explain')).endsWith(lesson.reason[lang]));
  assert.equal(await p.getAttribute('.reference','href'),lesson.source);
  assert.equal((await p.textContent('.award')).trim(),total+' / 16');
  assert.equal(await p.textContent('#count'),score);
  await p.click('#returnStamp');
  await p.locator('#bonus.earned').waitFor();
}

(async()=>{
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const errors = [];
    async function game(prefix='',phone=false) {
      const p = await browser.newPage({reducedMotion:'reduce',isMobile:phone,hasTouch:phone,
        viewport:phone?{width:390,height:844}:{width:1440,height:810}});
      p.setDefaultTimeout(8000);
      p.on('pageerror',e=>errors.push(e.message));
      p.on('response',r=>{if(r.status()>=400) errors.push(r.url());});
      await p.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
      await p.goto(base+prefix+'/stamps/');
      await p.click('#sound');
      // The station buttons are positioned in CSS pixels over a separate SVG track.
      const drift = await p.locator('#rail .guide').evaluateAll(paths=>paths.map((line,i)=>{
        const point = line.getPointAtLength(0).matrixTransform(line.getScreenCTM());
        const r = document.querySelectorAll('.dot')[i].getBoundingClientRect();
        return Math.hypot(point.x-r.x-r.width/2,point.y-r.y-r.height/2);
      }));
      assert.equal(drift.length,16);
      assert.ok(Math.max(...drift)<2,'Rail and station positions diverge by '+Math.max(...drift)+'px');
      return p;
    }
    const p = await game();
    const stops = await p.evaluate(()=>window.stampJourney);
    checkRoute(stops);
    await p.click('#album');
    assert.ok(await p.isDisabled('#save'));
    await p.click('#close');
    for (const [i,s] of stops.entries()) {
      await atStation(p,s);
      const meta=await p.evaluate(id=>window.railPhotos[id],s.id);
      assert.ok(meta.title && meta.author && meta.license);
      assert.equal(await p.locator('#credit a').first().getAttribute('href'),meta.source);
      await p.click('#enlarge');
      assert.equal(await p.getAttribute('.landscape img','src'),await p.getAttribute('#postcard','src'));
      assert.ok((await p.textContent('#fullCredit')).includes(meta.title));
      assert.equal(await p.locator('#fullCredit a').last().getAttribute('href'),meta.licenseUrl);
      await p.keyboard.press('Escape');
      await collect(p,s,0,i===0);
      await bonus(p,s,i+1);
      assert.equal(await p.textContent('#count'),`${i+1} / 16`);
      if (!i) {
        await p.click('details summary');
        assert.match(await p.textContent('details p'),/2022.*服務中心/);
        const [card] = await Promise.all([p.waitForEvent('download'),p.click('#post')]);
        assert.equal(card.suggestedFilename(),'taiwan-rail-1000.png');
        const data = fs.readFileSync(await card.path());
        assert.deepEqual([data.readUInt32BE(16),data.readUInt32BE(20)],[1500,1950]);
        await p.reload();
        assert.equal(await p.textContent('#count'),'1 / 16');
        await p.locator('#print svg').waitFor();
        await p.click('#next');
      } else {
        if (i===stops.length-1) assert.match(await p.textContent('#dialogTitle'),/完成/);
        await p.click('#continue');
      }
    }
    assert.equal(await p.locator('.cell svg[role=img]').count(),16);
    assert.equal(await p.locator('.cell svg.icon').count(),16);
    const [download] = await Promise.all([p.waitForEvent('download'),p.click('#save')]);
    const png = fs.readFileSync(await download.path());
    assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1500,1950]);

    const m = await game('/en',true);
    assert.ok(await m.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await m.locator('.stop').last().tap();
    await atStation(m,stops.at(-1),1);
    await collect(m,stops.at(-1),1);
    await bonus(m,stops.at(-1),1,1);
    await m.tap('#close');
    assert.ok(await m.locator('#help').evaluate(el=>el.getBoundingClientRect().right<=innerWidth));
    await m.tap('#help');
    assert.equal(await m.locator('.sources a').count(),2);
    assert.equal(await m.locator('.sources a').last().getAttribute('href'),'https://data.gov.tw/license');
    assert.match(await m.textContent('.sources'),/StationOfLine v3/);
    await Promise.all([m.waitForURL('**/ja/stamps/'),m.selectOption('#language','/ja/stamps/')]);
    await atStation(m,stops.at(-1),2);
    assert.equal(await m.textContent('#count'),'1 / 16');
    await collect(m,stops.at(-1),2);
    await bonus(m,stops.at(-1),1,2);
    assert.equal(await m.textContent('#count'),'1 / 16','Replay duplicated a stamp');
    await m.tap('#close');
    await m.tap('#album');
    await m.locator('.cell').first().tap();
    await atStation(m,stops[0],2);
    await collect(m,stops[0],2);
    assert.equal(await m.textContent('#count'),'2 / 16');
    await m.tap('#close');
    await m.goto(base+'/ja/stamps/houtong/');
    await m.tap('.play');
    await atStation(m,stops.at(-1),2);
    await m.tap('#album');
    await m.locator('.cell').first().tap();
    await bonus(m,stops[0],2,2);
    await m.tap('#back');
    assert.equal(await m.locator('.cell svg.icon').count(),2);
    await m.reload();
    await atStation(m,stops.at(-1),2);
    assert.equal(await m.textContent('#count'),'2 / 16');
    await checkGuides(m,stops);
    assert.deepEqual(errors,[]);
    console.log('Taiwan rail stamp route, quizzes, album, download and 48 station guides OK');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e); process.exitCode=1;});
