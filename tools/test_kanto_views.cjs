// THREE_JS=$PWD/track/vendor/three.r149.min.js node tools/test_kanto_views.cjs [origin] [optional screenshot directory]
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {mkdirSync,writeFileSync}=require('node:fs');
const {join}=require('node:path');
const [base='http://127.0.0.1:8157',shots]=process.argv.slice(2);
if(shots)mkdirSync(shots,{recursive:true});

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio']});
  const page=await browser.newPage({locale:'zh-TW',serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
  page.on('console',m=>{if(m.type()==='error'&&/shader|THREE|WebGL|TypeError|ReferenceError/i.test(m.text())){
    console.error(m.text());errors.push(m.text());
  }});
  page.setDefaultTimeout(60000);
  await page.route('**/*',r=>{
    const url=r.request().url();
    if(url.startsWith(base+'/'))return r.continue();
    if(url.includes('/npm/three@'))return process.env.THREE_JS?r.fulfill({
      path:process.env.THREE_JS,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'}
    }):r.continue();
    return r.abort();
  });
  try{
    for(const [path,expected,mobile] of [
      ['yamanote',2,false],['chuo',2,false],['ja/haneda',1,true],
      ['keikyu',1,false],['en/shinkansen',1,true],['keiyo',1,false]
    ]){
      await page.setViewportSize(mobile?{width:390,height:844}:{width:1152,height:672});
      await page.goto(base+'/'+path+'/',{waitUntil:'domcontentloaded'});
      const views=await page.evaluate(async()=>{
        await engineReady;frame=()=>{};voiceOn=sfxOn=false;
        await startGame(false,{mode:'tour',film:true});
        if(!R3||!S.film)throw Error('Could not start film '+ROUTE.key);
        scenic.pause();resize();
        return TOUR_POI[ROUTE.key].filter(p=>p[4]).map(p=>({label:p[2],...p[4]}));
      });
      assert.equal(views.length,expected);
      const snap=async key=>{
        if(!shots)return;
        const data=await page.evaluate(()=>{render(.03);return cv.toDataURL('image/jpeg',.94);});
        writeFileSync(join(shots,path.replace('/','-')+'-'+key+'.jpg'),Buffer.from(data.split(',')[1],'base64'));
      };
      for(const {label,at,mode} of views){
        await page.locator('#filmSettings').click();
        await page.locator('#filmSite').selectOption({label});
        const state=await page.evaluate(()=>{
          render(.03);render(.03);
          return [S.pos,Number($('filmShot').value),S.paused&&S.film&&S.tour&&S.excerpt&&S.depOK,
            STATIONS[S.next-1].pos<=S.pos&&STATIONS[S.next].pos>S.pos,
            $('filmDirector').hidden,document.documentElement.scrollWidth<=innerWidth,R3.renderer.getContext().getError()];
        });
        assert.deepEqual(state,[at,mode,true,true,true,true,0],path+' '+label+' '+state);
        await snap(at);
      }
      if(path==='yamanote'||path==='chuo'){
        await page.evaluate(()=>{
          const block=R3.scene.getObjectByName('marunouchi');
          if(!block?.getObjectByName('nihonbashi-river'))throw Error('River missing');
          block.traverse(m=>{
            if(m.isInstancedMesh&&!m.instanceMatrix.array.every(Number.isFinite))throw Error('Invalid city geometry');
          });
          const rail=R3.scene.getObjectByName('tokyo-structure');
          const ray=new THREE.Raycaster();
          for(const s of [758,765,771])for(const lat of [0,loopLat(s),22,26.3]){
            const f=fr(s);
            ray.set(new THREE.Vector3(f.x+lat*f.rx,f.y+1,f.z+lat*f.rz),new THREE.Vector3(0,1,0));
            const hit=ray.intersectObject(rail,false)[0];
            if(!hit||hit.distance<7.65)throw Error('Expressway clearance at '+s+'/'+lat);
          }
        });
        await page.locator('#filmSettings').click();
        await page.locator('#filmShot').selectOption('7');
        await page.locator('#filmDone').click();
        const low=await page.evaluate(()=>{
          S.pos=760;S.next=1;render(.03);render(.03);
          return R3.cam.position.y-elevAt(760);
        });
        assert.ok(low>4.8&&low<8,'Aerial camera intersects expressway');
        await snap('crossing');
      }
      assert.deepEqual(errors,[]);
      console.log(path,views.map(v=>v.label).join(', '),'OK');
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
