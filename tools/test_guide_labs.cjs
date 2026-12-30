// node tools/test_guide_labs.cjs http://127.0.0.1:8128 [optional screenshot directory]
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8128';
const out=process.argv[3];

async function run(){
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage({serviceWorkers:'block',reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(6000);
    await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
    await page.addInitScript(()=>{localStorage.setItem('cabXP','1400')});
    for(const prefix of ['','/en','/ja']){
      for(const path of ['etiquette','careers','cab']){
        await page.goto(base+prefix+'/'+path+'/');
        const here=prefix+'/'+path;
        assert.ok(await page.evaluate(()=>Array.from(document.querySelectorAll('.guide-index a')).every(a=>document.querySelector(a.hash))));
        const examples=page.locator('#examples details');
        assert.equal(await examples.count(),3,here);
        assert.ok(await page.evaluate(()=>JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)['@graph'].some(node=>node['@type']==='BreadcrumbList')),here);
        for(const example of await examples.all()){
          await example.locator('summary').click();
          assert.ok(await example.locator('p').isVisible(),here);
          assert.ok(await example.locator('a').evaluate((a,prefix)=>{
            if(a.getAttribute('href').startsWith('#'))return !!document.querySelector(a.hash);
            return a.origin===location.origin?a.pathname.startsWith(prefix+'/'):a.protocol==='https:';
          },prefix),here);
        }
        for(const width of [320,390,436,670,761,1250]){
          const height=width===320?568:844;
          await page.setViewportSize({width,height});
          assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),here+' overflow '+width);
          if(path==='cab'){
            const span=await page.evaluate(()=>document.querySelector('[data-step="-1"]').getBoundingClientRect().bottom-document.querySelector('#trial-go').getBoundingClientRect().top);
            assert.ok(span<height,here+' approach and brake controls '+width+' '+span);
          }
          if(out&&[320,436,1250].includes(width)){
            const save=(selector,id)=>page.locator(selector).screenshot({path:out+'/'+(prefix.slice(1)||'zh')+'-'+id+'-'+width+'.png'});
            if(path==='etiquette')await save('#measure','bag');
            if(path==='careers'){await save('#role-round','jobs');await save('#ranks','ranks');}
            if(path==='cab')await save('.desk','desk');
          }
        }
        await page.setViewportSize({width:375,height:812});
        if(path==='etiquette'){
          const summary=()=>page.locator('.bag-results>div').evaluateAll(items=>items.map(el=>el.className));
          assert.deepEqual(await summary(),['within','within']);
          await page.click('[data-size="82,53,35,24"]');
          assert.deepEqual(await summary(),['within','reserve']);
          const fill=async(values,status)=>{
            await page.locator('.bag-values input').evaluateAll((fields,v)=>{
              fields.forEach((field,i)=>field.value=v[i]);
              fields[0].dispatchEvent(new Event('input',{bubbles:true}));
            },values);
            assert.deepEqual(await summary(),status,here+' '+values);
          };
          await fill([100.1,30.1,29.8,30],['within','within']);
          await fill([100.1,30.1,29.9,30],['within','reserve']);
          await fill([150,35,35,40],['within','exceeded']);
          await fill([150.1,25,25,20],['exceeded','reserve']);
          await fill([150,35,35.1,20],['exceeded','reserve']);
          await fill([150,35,35,40.1],['exceeded','exceeded']);
          await fill([200,25,25,30],['exceeded','reserve']);
          await fill([200.1,20,20,30],['exceeded','exceeded']);
          await fill([190,30,30.1,30],['exceeded','exceeded']);
          await fill([60,50,50,30.1],['within','exceeded']);
          await page.click('#bag-clear');
          assert.deepEqual(await summary(),['','']);
          for(const area of ['tw','jp','all']){
            await page.click('button[data-area='+area+']');
            assert.equal(await page.locator('.pair article:visible').count(),area==='all'?8:4);
            assert.equal(await page.locator('.bag-results>div:visible').count(),area==='all'?2:1);
          }
        }else if(path==='careers'){
          assert.match(await page.textContent('#driver-gap'),/100 XP/);
          await page.fill('#xp-score','100');
          await page.selectOption('#xp-mode','1.3');
          await page.selectOption('#xp-stars','2');
          assert.match(await page.textContent('#xp-result'),/^\+250 XP/);
          assert.equal(await page.evaluate(()=>localStorage.getItem('cabXP')),'1400');
          for(const [i,key] of [1,3,2,0].entries()){
            await page.locator('#role-answers button').nth(i?key:0).click();
            assert.equal(await page.locator('#role-answers button:disabled').count(),4);
            assert.ok(await page.locator('#role-answers button').nth(key).evaluate(b=>b.classList.contains('correct')));
            if(i===3)assert.match(await page.textContent('#role-feedback'),/3 \/ 4/);
            await page.click('#role-next');
          }
          assert.equal(await page.textContent('#round-no'),'1 / 4');
        }else{
          // Step the existing desk at 25 fps. Brake on the golden B2 marker.
          for(const method of ['target','early','late']){
            const rest=await page.evaluate(method=>{
              const $=id=>document.getElementById(id);
              const raf=window.requestAnimationFrame;
              let frame;
              window.requestAnimationFrame=cb=>{frame=cb;return 1;};
              try{
                $('trial-go').click();
                let now=performance.now();
                for(let i=0;i<500&&!$('trial-result').textContent;i++){
                  const d=parseFloat($('trial-distance').textContent);
                  const b=parseFloat($('brake-range').textContent.match(/(\d+\.\d+) m/)[1]);
                  if(method==='early'||method==='target'&&d<=b){
                    $('handle').value=-2;
                    $('handle').dispatchEvent(new Event('input'));
                  }
                  frame(now+=40);
                }
                const state={result:$('trial-result').textContent,dist:parseFloat($('trial-distance').textContent),speed:$('speed').textContent};
                $('restart').click();
                return state;
              }finally{window.requestAnimationFrame=raf;}
            },method);
            assert.ok(rest.result,here+' '+method);
            assert.equal(rest.speed,'0');
            if(method==='target')assert.ok(rest.dist<=1,rest.result);
            if(method==='early')assert.ok(rest.dist>55,rest.result);
            if(method==='late')assert.ok(rest.dist>=15,rest.result);
            assert.equal(await page.textContent('#trial-distance'),'100.0 m');
          }
        }
        console.log(here+' OK');
      }
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
