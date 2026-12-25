// node tools/test_live.cjs http://127.0.0.1:8128
// Use daytime playback so the same interactions work outside service hours.
'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');

async function main() {
  const base = process.argv[2] || 'http://127.0.0.1:8000';
  const browser = await chromium.launch({channel:'chrome', args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try {
    const page = await browser.newPage({viewport:{width:390,height:844}, hasTouch:true, locale:'zh-TW'});
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on('pageerror', err => { errors.push(err.message); console.error(err.message); });
    const el = s => page.locator(s);
    const snap = async name => {
      if (process.argv[3]) await page.screenshot({path:process.argv[3] + name + '.jpg',quality:90});
    };
    await page.goto(base + '/live/?t=10:00', {waitUntil:'domcontentloaded'});
    await page.waitForFunction(() => Number(document.querySelector('#sTra').textContent) > 0);
    assert.equal(await el('#fold').getAttribute('aria-expanded'),'false');
    await el('#fold').tap();
    assert.ok(await el('.stats').isVisible());
    await el('#q').fill('台北');
    assert.ok(await el('#matches .tra').first().isVisible());
    await el('#matches .thsr').first().tap();
    await el('#bList [data-no]').first().waitFor();
    assert.match(await el('#bTitle').innerText(),/高鐵/);
    assert.ok(!await el('#side').isVisible());
    assert.match(await el('.station-pin').innerText(),/高鐵/);
    await el('#bSwap').tap();
    assert.match(await el('#bTitle').innerText(),/臺鐵/);
    assert.match(await el('#q').inputValue(),/臺鐵/);
    await el('[data-g="dir"] [data-v="0"]').tap();
    const row = el('#bList [data-no]').nth(8);
    await row.scrollIntoViewIfNeeded();
    const y = await el('#bList').evaluate(n => n.scrollTop);
    await row.tap();
    await el('#backBoard').waitFor();
    await snap('follow');
    await el('#backBoard').tap();
    assert.ok(await el('[data-g="dir"] [data-v="0"].on').isVisible());
    assert.ok(Math.abs(await el('#bList').evaluate(n => n.scrollTop) - y) < 3);
    assert.match(page.url(),/#st-tra-/);
    await el('#bClose').tap();
    await el('#toolsBtn').tap();
    await el('#quick #theme').tap();
    await page.keyboard.press('Escape');
    await el('#fold').tap();
    for (const [width,height] of [[320,640],[768,900],[1366,840]]) {
      await page.setViewportSize({width,height});
      await page.waitForTimeout(500);
      assert.ok(await el('.bar').evaluate(n => n.scrollWidth <= n.clientWidth + 1 && n.scrollHeight <= n.clientHeight + 1), 'header overflow at ' + width);
      await snap(width);
    }
    await el('#q').fill('臺北站');
    await el('#q').press('ArrowDown');
    await el('#q').press('ArrowDown');
    await el('#q').press('Enter');
    assert.match(await el('#bTitle').innerText(),/高鐵/);
    const no = await el('#bList [data-no]').first().getAttribute('data-no');
    await el('#q').fill('高鐵' + no);
    await el('#q').press('Enter');
    await el('#fTitle').waitFor();
    assert.ok((await el('#fTitle').innerText()).includes(no));
    await el('#photoButton').click();
    assert.match(await el('#photoTitle').innerText(), /700T/);
    assert.match(await el('#photoBy').getAttribute('href'), /commons.wikimedia.org/);
    assert.ok(await el('#fullPhoto').evaluate(async img => { await img.decode(); return img.naturalWidth > 0; }));
    await page.keyboard.press('Escape');
    await el('#fClose').click();
    await el('#tLive').click();
    await el('#q').fill('台北');
    await el('#q').press('Enter');
    await page.waitForTimeout(900);
    await snap('board');
    assert.ok(!page.url().includes('t=10'));
    assert.ok(!(await el('#bSource').innerText()).includes('回放'));
    await el('#bClose').click();
    await el('[data-tab="trip"]').click();
    await el('#tFrom').fill('台北');
    await el('#tTo').fill('高雄');
    await el('#tWhen').fill('10:00');
    await el('#trip .when button').click();
    for (const sys of ['tra','thsr']) {
      await el('[data-op="'+sys+'"]').click();
      await el('#sortTrip').selectOption('fast');
      await el('.triplist button[data-sys="'+sys+'"]').first().click();
      await el('#backBoard').click();
      assert.equal(await el('#sortTrip').inputValue(),'fast');
    }
    assert.deepEqual(errors,[]);
    console.log('Search, operator switch, timetable, tracking, board restore, mobile/desktop and live mode OK');
  } finally {
    await browser.close();
  }
}
main().catch(err => { console.error(err); process.exitCode=1; });
