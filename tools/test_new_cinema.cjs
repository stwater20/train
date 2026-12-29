// node tools/test_new_cinema.cjs [origin] | Browser controls, real track geometry and WebGL.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8128';
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const errors=[],page=await browser.newPage({serviceWorkers:'block',viewport:{width:1024,height:768}});
    page.on('pageerror',error=>{errors.push(error.message);console.log(error);});
    page.setDefaultTimeout(45000);
    await page.route('**/*',r=>{
      const url=r.request().url();
      return url.startsWith(base+'/')||url.includes('/npm/three@')?r.continue():r.abort();
    });
    const click=async id=>{
      // The player hides its controls after 3.4 s. Wake it like a viewer after
      // a long route load, before testing whether the real button is clickable.
      if(id.startsWith('film')&&await page.locator('.scenic.quiet').isVisible()){
        const {width,height}=page.viewportSize();
        await page.mouse.move(width/2,height/2);
      }
      await page.locator('#'+id).click();
    };
    const select=(id,key)=>page.locator('#'+id).selectOption(String(key));
    const pose=()=>page.evaluate(()=>{
      scenic.view(.02);
      const c=R3.cam;
      return [c.position.x,c.position.y,c.position.z,c.zoom];
    });
    // Disable the continuous render loop so tests can advance the camera one shot at a time.
    await page.addInitScript(()=>{
      document.addEventListener('DOMContentLoaded',()=>{
        frame=()=>{};sfxOn=false;voiceOn=false;
      });
    });
    await page.goto(base+'/hualien/',{waitUntil:'domcontentloaded'});
    await click('ovFilm');await page.waitForFunction(()=>S.film);
    await click('filmSettings');
    assert.equal(await page.locator('#filmShot option').count(),9);
    assert.ok(await page.locator('#filmPrev').isDisabled());
    await click('filmPause');
    await click('filmNextStop');
    assert.ok(await page.evaluate(()=>S.paused&&S.pos===STATIONS[1].pos&&S.next===2&&$('filmStation').value==='1'));
    await page.evaluate(()=>{S.pos+=125;});
    await click('filmRestart');
    assert.ok(await page.evaluate(()=>S.paused&&S.pos===STATIONS[1].pos));
    await click('filmPrev');
    assert.ok(await page.evaluate(()=>S.paused&&S.next===1&&$('filmPrev').disabled));
    await click('filmPause');
    await select('filmShot',5);
    const fixed=await pose();
    await page.evaluate(()=>{S.pos+=15;});
    assert.deepEqual((await pose()).slice(0,3),fixed.slice(0,3));
    await select('filmWeather','rain');
    assert.equal(await page.evaluate(()=>ENV.key),'rain');
    await select('filmSite',1);
    const location=await pose();
    assert.ok(await page.evaluate(()=>S.excerpt&&S.v>0&&S.next===1&&S.sig));
    await page.evaluate(()=>{S.pos+=55;});
    assert.deepEqual((await pose()).slice(0,3),location.slice(0,3));
    await click('filmSettings');await select('filmShot',7);
    assert.ok((await pose())[1]>23);
    await select('filmShot',8);
    await page.locator('#film-zoom').fill('145');
    assert.equal((await pose())[3],1.45);
    const before=await pose();
    await page.locator('#film-yaw').fill('90');
    assert.notDeepEqual((await pose()).slice(0,3),before.slice(0,3));
    await select('filmShot',0);
    await click('filmMusic');
    await page.evaluate(()=>{
      window.videoTime=0;
      window.YT={Player:class{
        constructor(el,{events}){setTimeout(()=>events.onReady({target:this}),0);}
        getPlayerState(){return 1;}
        getCurrentTime(){return window.videoTime;}
        playVideo(){}
        pauseVideo(){}
        destroy(){}
      }};
    });
    await click('filmMusicDemo');
    await page.waitForFunction(()=>document.querySelector('.film-music-state').textContent.includes('點影片'));
    await pose();
    await page.evaluate(()=>{window.videoTime=9.61;});
    const beat=await pose();
    assert.ok(beat[1]<6&&beat[1]>2);
    await page.evaluate(()=>{window.videoTime=10;});
    assert.deepEqual(await pose(),beat);
    await click('filmSettings');
    for(const [width,height] of [[390,844],[320,568],[568,320],[768,1024],[1366,850]]){
      await page.setViewportSize({width,height});
      const rects=await page.evaluate(()=>['#filmDirector','#filmMusicPlayer','.film-ctrl'].map(s=>document.querySelector(s).getBoundingClientRect().toJSON()));
      const [panel,video,controls]=rects;
      const clear=(a,b)=>a.right<=b.left||a.left>=b.right||a.top>=b.bottom||a.bottom<=b.top;
      assert.ok(panel.height>110&&clear(panel,video)&&clear(panel,controls),JSON.stringify(rects));
    }
    await click('filmMusicStop');
    await click('filmLoop');await select('filmNext','enoden');
    await page.evaluate(()=>tourEnd());
    await page.waitForURL('**/enoden/**');
    await page.waitForFunction(()=>S.film);
    assert.deepEqual(await page.evaluate(()=>[ROUTE.key,ENV.key!=='rain',document.getElementById('filmLoop').checked,location.search]),['enoden',true,true,'']);
    await click('filmSettings');
    await select('filmShot',4);
    assert.ok((await pose()).every(Number.isFinite));
    await page.evaluate(()=>{
      scenic.end();
      scenic.begin({replay:true,mode:4,onExit(){scenic.end();}});
    });
    await click('filmSettings');
    assert.ok(await page.locator('#filmTrip').isHidden());
    assert.ok(await page.locator('#filmStation').isHidden());
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    assert.ok(await page.evaluate(()=>!S.film&&R3.cam.zoom===1));
    await page.goto(base+'/thsr/?train=n700st',{waitUntil:'domcontentloaded'});
    await click('ovFilm');
    await page.waitForFunction(()=>S.film);
    await pose();
    assert.ok(await page.evaluate(()=>R3.scene.children.some(o=>o.visible&&o.name==='N700ST-1')));
    await click('filmAngle');
    assert.equal(await page.locator('#filmAngle').textContent(),'車外');
    await click('filmPause');
    await select('filmStation',10);
    assert.ok(await page.evaluate(()=>S.paused&&$('filmNextStop').disabled&&S.next===11));
    await page.evaluate(()=>tourEnd());
    assert.equal(await page.locator('#tourAgain').textContent(),'從頭重播');
    assert.ok(await page.evaluate(()=>$('ovCard').textContent.includes(stName(STATIONS[10])+' — '+stName(STATIONS[11]))&&!load('cabTours',{}).thsr));
    await click('tourAgain');
    assert.ok(await page.evaluate(()=>S.film&&S.tour&&!S.paused&&S.next===1));
    await click('filmAngle');
    await select('filmStation',9);
    await page.evaluate(()=>{Object.assign(S,{pos:272125,v:76,t:S.t+120});scenic.pause();});
    await page.setViewportSize({width:390,height:844});
    await page.waitForFunction(()=>R3.cam.aspect<1);
    assert.ok((await pose())[3]>1);
    await click('filmAngle');
    assert.equal((await pose())[3],1);
    assert.ok(await page.evaluate(()=>R3.scene.children.every(o=>!o.visible||!o.name.startsWith('N700ST-'))));
    await click('filmExit');
    await page.setViewportSize({width:1024,height:768});
    await page.locator('#cabPicks [data-dialog=train]').click();
    await page.locator('.lobby-choice[data-train=t700]').click();
    await click('ovFilm');
    await page.waitForFunction(()=>S.film);
    await page.keyboard.press('ArrowDown');
    await pose();
    assert.match(await page.locator('.film-info b').innerText(),/· 700T$/);
    assert.ok(await page.evaluate(()=>R3.scene.children.every(o=>!o.visible||!o.name.startsWith('N700ST-'))));
    await click('filmExit');
    await click('ovRide');
    await page.waitForFunction(()=>S.passenger);
    await page.evaluate(()=>{S.pos=TOUR_POI[ROUTE.key][0][0];tourTickPOI();});
    await page.keyboard.down('p');await page.keyboard.down('p');await page.keyboard.up('p');
    assert.ok(await page.evaluate(()=>S.paused&&$('ovGo').textContent==='繼續旅程'));
    assert.ok(await page.evaluate(()=>{tourTickPOI();return !tourCapEl.hidden;}));
    await click('ovGo');
    assert.ok(await page.evaluate(()=>{S.t+=10;tourTickPOI();return tourCapEl.hidden;}));
    await page.evaluate(()=>tourEnd());
    await click('tourAgain');
    assert.ok(await page.evaluate(()=>S.tour&&S.passenger&&!S.film));
    await click('tourExit');
    await page.evaluate(()=>startGame(false,{mode:'regular'}));
    await click('bRide');
    for(const [width,height] of [[320,568],[568,320],[844,390]]){
      await page.setViewportSize({width,height});
      const conflict=await page.evaluate(()=>{
        nextPref=true;nextTick();
        const ids=['#seatBar','.nx-go','.hud','.rail-source'];
        const boxes=ids.map(s=>document.querySelector(s).getBoundingClientRect());
        return ids.filter((_,i)=>{
          const a=boxes[i];
          return a.width===0||a.left<0||a.right>innerWidth||boxes.slice(0,i).some(b=>a.right>b.left&&a.left<b.right&&a.bottom>b.top&&a.top<b.bottom);
        });
      });
      assert.deepEqual(conflict,[],width+'px controls');
    }
    await page.evaluate(()=>{S.doors=true;selectSeat(seatSide());});
    const view=await page.locator('#view').boundingBox();
    const x=view.x+32,y=view.y+60;
    await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+2,y);
    assert.ok(await page.evaluate(()=>S.lookingAtDoor));
    await page.mouse.move(x+48,y);await page.mouse.up();
    assert.ok(await page.evaluate(()=>!S.lookingAtDoor&&!document.querySelector('#seatBar .on')));
    assert.deepEqual(errors,[]);
    console.log('Cinema, playlist, station seek, replay, N700ST, 700T, tour, passenger drag and mobile controls OK');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
