// Check the expanded player beside the stats, including the YouTube iframe.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const base = process.argv[2] || 'http://127.0.0.1:8128';
  const page=await browser.newPage({viewport:{width:1200,height:748},colorScheme:'light',locale:'zh-TW'});
  const errors=[]; page.on('pageerror',e=>errors.push(e.message));
  const el=s=>page.locator(s);
  const shot=async name=>{if(process.argv[3]) await page.screenshot({path:process.argv[3]+name+'.jpg',quality:94});};
  const wait=ms=>page.waitForTimeout(ms);
  try {
    await page.goto(base+'/live/?t=10:00',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>+document.getElementById('sTra').textContent>0);
    await page.click('#musicBtn');
    await page.click('#sourceVideo');
    await page.click('#mDemo');
    await el('#mVideo iframe').waitFor({timeout:15000});
    assert.match(await el('#mVideo iframe').getAttribute('src'),/cg827JeX9ws/);
    await wait(2000);
    for (const [width,height] of [[1200,748],[1366,660],[820,620],[390,844],[320,640],[844,390]]) {
      await page.setViewportSize({width,height});
      await wait(380);
      const side=await el('.side').boundingBox(), player=await el('#music').boundingBox();
      assert.ok(await el('.score').isHidden());
      assert.ok(await el('.side').isHidden() || side.y+side.height < player.y || side.x+side.width<player.x,JSON.stringify({width,height,side,player}));
      assert.ok(player.y>=0 && player.y+player.height<=height && player.width<=width,JSON.stringify({width,height,player}));
      assert.ok(await el('#music').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
      if (width===1200 || width===390) await shot('yt-'+width);
    }
    console.log('YouTube',await el('#mState').innerText(), 'Active beat', await page.evaluate(()=>liveBeat.on));
    await page.setViewportSize({width:1200,height:740});
    await page.click('#sourceScore');
    await page.click('[data-track="1"]');
    await page.waitForFunction(()=>liveBeat.on);
    await page.click('#musicBtn');
    await page.click('#filmStart');
    await page.waitForFunction(()=>window.liveFilm?.target);
    await wait(4800);
    await shot('daylight');
    await page.click('#filmDJ');
    await page.waitForFunction(()=>liveBeat.dj && liveBeat.pulse>.6);
    await shot('daylight-dj');
    await page.click('#filmExit');
    assert.ok(await el('#q').isVisible());
    assert.deepEqual(errors,[]);
    console.log('Viewport and DJ controls OK');
  } catch(e) {await shot('music-failed'); throw e;}
  finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
