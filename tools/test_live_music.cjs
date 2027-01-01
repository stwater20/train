// Check the expanded player beside the stats, including the YouTube iframe.
const {chromium}=require('playwright');
const {playTool,randomTrain,mockVideoPlayer}=require('./live_test_controls.cjs');
const {base,screenshots,offline,setupOffline}=require('./live_test_fixtures.cjs');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--disable-audio-output','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const page=await browser.newPage({viewport:{width:1200,height:748},colorScheme:'light',locale:'zh-TW'});
  const errors=[]; page.on('pageerror',e=>errors.push(e.message));
  const el=s=>page.locator(s);
  const shot=async name=>{if(screenshots) await page.screenshot({path:screenshots+name+'.jpg',quality:94});};
  const wait=ms=>page.waitForTimeout(ms);
  try {
    if(offline) {
      await setupOffline(page);
      await page.addInitScript(mockVideoPlayer);
    }
    await page.goto(base+'/live/?t=10:00',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>+document.getElementById('sTra').textContent>0);
    await playTool(page,'#musicBtn');
    await page.click('#sourceVideo');
    await page.click('#mDemo');
    await el('#mVideo iframe').waitFor({timeout:15000});
    assert.match(await el('#mVideo iframe').getAttribute('src'),/cg827JeX9ws/);
    await wait(2000);
    for (const [width,height] of [[1200,748],[1366,660],[820,620],[390,844],[320,640],[844,390],[390,844],[820,620]]) {
      await page.setViewportSize({width,height});
      await wait(380);
      const side=await el('.side').boundingBox(), player=await el('#music').boundingBox();
      assert.equal(await page.evaluate(()=>window.scrollY),0,'地圖應維持在頁首 '+width+'×'+height);
      assert.ok(await el('.score').isHidden());
      // 播放器高度改變後，側欄在下一個畫格才讓位
      await page.waitForFunction(()=>{
        const side=document.querySelector('.side'), a=side.getBoundingClientRect(), b=document.querySelector('#music').getBoundingClientRect();
        return getComputedStyle(side).visibility==='hidden' || !a.width || a.bottom<b.top || a.right<b.left;
      },null,{timeout:2000}).catch(()=>assert.fail('側欄與播放器重疊 '+JSON.stringify({width,height,side,player})));
      assert.ok(player.y>=0 && player.y+player.height<=height && player.width<=width,JSON.stringify({width,height,player}));
      assert.ok(await el('#music').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
      if (width===1200 || width===390) await shot('yt-'+width);
    }
    console.log('YouTube',await el('#mState').innerText(), 'Active beat', await page.evaluate(()=>liveBeat.on));
    await page.setViewportSize({width:1200,height:740});
    // Offline tests use the local player clock.
    if (await page.evaluate(()=>liveBeat.on && liveBeat.track==='cg827JeX9ws')) {
      await playTool(page,'#filmStart');
      await page.waitForFunction(()=>window.liveFilm?.target);
      await page.click('#filmDJ');
      await page.waitForFunction(()=>document.getElementById('filmAngle').title.includes(' · '),null,{timeout:19000});
      console.log('Midnight Drift',await el('#filmAngle').getAttribute('title'), await page.evaluate(()=>liveBeat.tempo),'BPM');
      await shot('midnight');
      await page.click('#filmDJ');
      await page.click('#filmExit');
    }
    await page.click('#sourceScore');
    await page.click('[data-track="1"]');
    await page.waitForFunction(()=>liveBeat.on);
    await playTool(page,'#musicBtn');
    await playTool(page,'#filmStart');
    await page.waitForFunction(()=>window.liveFilm?.target);
    await wait(4800);
    await shot('daylight');
    // 只量攝影機本身的跳切，正常跟車時的緩慢轉向不算。
    await page.evaluate(()=>{
      const jump = maplibregl.Map.prototype.jumpTo;
      window.cuts = [];
      maplibregl.Map.prototype.jumpTo=function(opts,...args) {
        const angle=Math.abs((((opts.bearing-this.getBearing())%360)+540)%360-180);
        if (angle>20 || Math.abs(opts.pitch-this.getPitch())>16) {
          cuts.push({beat:liveBeat.beats,at:performance.now(),pitch:opts.pitch,track:liveBeat.track});
        }
        return jump.call(this,opts,...args);
      };
    });
    await page.click('#filmDJ');
    await page.waitForFunction(()=>liveBeat.dj && liveBeat.pulse>.6);
    // 鏡位名稱在下一個畫格更新
    await page.waitForFunction(()=>/節拍運鏡/.test(document.querySelector('#filmAngle').innerText),null,{timeout:1500});
    await page.waitForFunction(()=>cuts.length>=2,null,{timeout:18000});
    const cuts=await page.evaluate(()=>window.cuts.slice(0,2));
    console.log('DJ cuts',cuts);
    assert.ok(cuts.every(c=>c.track==='city' && c.beat%4<.6));
    assert.ok(cuts[1].at-cuts[0].at>1700);
    assert.deepEqual(cuts.map(c=>c.pitch),[58,24]);
    await shot('daylight-dj');
    await page.click('#filmAngle');
    assert.match(await el('#filmAngle').innerText(),/跟車/);
    const fixed=await page.evaluate(()=>window.cuts.length);
    await wait(5400);
    assert.equal(await page.evaluate(()=>window.cuts.length),fixed,'manual lens stays locked');
    await page.click('#filmDJ');
    await page.click('#filmExit');
    assert.ok(await el('#q').isVisible());
    await randomTrain(page);
    await page.click('#fCam');
    await playTool(page,'#musicBtn');
    await page.click('#scoreDJ');
    await playTool(page,'#musicBtn');
    await page.evaluate(()=>{window.cuts.length=0;});
    await page.waitForFunction(()=>cuts.some(c=>c.pitch===58),null,{timeout:15000});
    await shot('chase-dj');
    await page.click('#fCam');
    await page.click('#fClose');
    assert.deepEqual(errors,[]);
    console.log('Viewport and DJ controls OK');
  } catch(e) {await shot('music-failed'); throw e;}
  finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
