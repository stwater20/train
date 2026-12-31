// node tools/test_announcements.cjs http://127.0.0.1:8128
'use strict';
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = new URL(process.argv[2] || 'http://127.0.0.1:8128');
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(base.hostname), 'Local server only');

// Replace both Web Speech globals before any page script runs. No system voices
// or audio device needed. Only the test advances the currently spoken sentence.
function mockSpeech(supported) {
  const voices = ['en-US', 'zh-TW', 'ja-JP'].map(lang => ({lang, name:lang, voiceURI:lang, localService:true}));
  const mock = window.mockSpeech = {
    current:null, calls:0, overlaps:0,
    end() {
      const u = this.current;
      this.current = null;
      u.onend();
    }
  };
  const synth = {
    getVoices:() => voices,
    speak(u) {
      if (mock.current) mock.overlaps++;
      mock.current = u;
      mock.calls++;
    },
    cancel() {
      const u = mock.current;
      mock.current = null;
      u?.onerror?.({error:'interrupted'});
    }
  };
  class Utterance { constructor(text) { this.text = text; } }
  Object.defineProperties(window, {
    speechSynthesis:{configurable:true, value:supported ? synth : undefined},
    SpeechSynthesisUtterance:{configurable:true, value:supported ? Utterance : undefined}
  });
}

async function checkLayout(page, width) {
  const overflow = await page.evaluate(async () => {
    await document.fonts.ready;
    const edges = [...document.querySelectorAll('#line,#play,#rate,#drive,#lines li button')].filter(el => {
      const r = el.getBoundingClientRect();
      return r.left < -1 || r.right > innerWidth + 1;
    });
    return [innerWidth, Math.max(0, document.documentElement.scrollWidth-innerWidth), ...edges.map(el => el.outerHTML.slice(0,100))];
  });
  assert.deepEqual(overflow, [width,0], page.url()+' at '+width+'px');
}

async function checkPage(browser, locale, mobile, supported = true) {
  const width = mobile ? 320 : 1366;
  const page = await browser.newPage({viewport:{width,height:800}, isMobile:mobile, hasTouch:mobile,
    reducedMotion:'reduce', serviceWorkers:'block'});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status()+' '+r.url()); });
  page.setDefaultTimeout(6000);
  await page.route('**/*', r => new URL(r.request().url()).origin === base.origin ? r.continue() : r.abort());
  await page.addInitScript(mockSpeech, supported);
  const prefix = locale === 'zh' ? '' : '/'+locale;
  const url = base.origin+prefix+'/announcements/';
  const el = selector => page.locator(selector);
  const press = target => mobile ? target.tap() : target.click();
  const play = () => press(el('#play'));
  const line = el('#line'), rows = el('#lines li'), rate = el('#rate');
  const drive = async route => assert.equal(await el('#drive').evaluate(a => a.pathname), prefix+'/'+route+'/');
  const silent = async () => assert.equal(await page.evaluate(() => mockSpeech.current === null), true);
  async function spoken(index, text, lang, speed) {
    await page.waitForFunction(() => !!mockSpeech.current);
    const actual = await page.evaluate(() => {
      const u = mockSpeech.current;
      return [u.text, u.lang, u.voice?.lang, u.rate];
    });
    assert.deepEqual(actual, [text,lang,lang,speed], page.url());
    assert.equal(await el('#lines li[aria-current="true"]').count(), 1);
    assert.equal(await rows.nth(index).getAttribute('aria-current'), 'true');
  }
  try {
    await page.goto(url);
    await rows.first().waitFor();
    assert.equal(await el('html').evaluate(e => e.lang.split('-')[0]), locale);
    assert.equal(await el('#line option').count(), 13);
    assert.equal(await line.inputValue(), 'hualien');
    assert.equal(await rows.count(), 3);
    assert.match(await rows.first().innerText(), /歡迎搭乘臺鐵區間車/);
    await drive('hualien');
    await silent();
    await checkLayout(page,width);
    const status = el('#message[role="status"]');
    if (!supported) {
      assert.ok(await el('#play').isDisabled());
      await status.waitFor();
      assert.ok((await status.innerText()).trim(), 'No explanation for unavailable speech');
      return;
    }

    await rate.selectOption('1');
    await play();
    const welcome = '各位旅客您好，歡迎搭乘臺鐵區間車。';
    await spoken(0,welcome,'zh-TW',1);
    await play();
    await silent();
    await play();
    await spoken(0,welcome,'zh-TW',1);
    await rate.selectOption('0.75');
    await spoken(0,welcome,'zh-TW',0.75);
    await page.evaluate(() => mockSpeech.end());
    await spoken(1,'本列車開往玉里，下一站吉安。','zh-TW',0.75);
    await line.selectOption('keikyu');
    await silent();
    await drive('keikyu');
    await press(el('#lessons button[data-kind="pass"]'));
    assert.equal(await rows.count(), 2);
    await rate.selectOption('1.25');
    await play();
    await spoken(0,'さめずです。','ja-JP',1.25);
    await press(el('#lessons button[data-kind="departure"]'));
    await silent();
    assert.equal(await rows.count(), 1);
    assert.equal(await page.evaluate(() => mockSpeech.overlaps), 0);

    if (mobile) await page.setViewportSize({width:390,height:844});
    await page.goto(url+'?line=enoden&lesson=arrival');
    await rows.first().waitFor();
    assert.equal(await line.inputValue(), 'enoden');
    assert.equal(await rows.count(), 3);
    await drive('enoden');
    await silent();
    const reading = el('#reading');
    for (const visible of [false,true]) {
      if (await reading.isChecked() !== visible) await reading.evaluate(input => input.click());
      assert.equal((await rows.first().innerText()).includes('こしごえです。'), visible);
    }
    await checkLayout(page,mobile ? 390 : width);
    await rate.selectOption('1');
    await press(rows.nth(1).locator('button').first());
    await spoken(1,'みぎがわのドアがひらきます。','ja-JP',1);
    // The normal player auto-advances after 240 ms. A single sentence must stop.
    const calls = await page.evaluate(() => { mockSpeech.end(); return mockSpeech.calls; });
    await page.waitForTimeout(350);
    await silent();
    assert.equal(await page.evaluate(() => mockSpeech.calls), calls);
    const previous = await status.textContent();
    await play();
    await page.evaluate(() => mockSpeech.current.onerror({error:'not-allowed'}));
    await silent();
    await status.waitFor();
    assert.ok((await status.innerText()).trim());
    assert.notEqual(await status.textContent(), previous);
    assert.equal(await page.evaluate(() => mockSpeech.overlaps), 0);
  } finally {
    await page.close();
    assert.deepEqual(errors, [], url);
  }
}

(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    for (const lang of ['zh','en','ja']) {
      await checkPage(browser,lang,true);
      await checkPage(browser,lang,false);
      await checkPage(browser,lang,true,false);
    }
    console.log('Announcements OK: zh/en/ja, 320/390/1366 px, deep links, playback, kana and speech errors.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode=1; });
