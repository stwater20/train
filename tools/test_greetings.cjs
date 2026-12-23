// node tools/test_greetings.cjs [base URL] [optional screenshot directory/]
// 節慶賀圖頁：三語、三張卡片切換與分享連結、直式插畫、暫停、減少動態、無 WebGL 備援；首頁不放賀圖。
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=(process.argv[2]||'http://127.0.0.1:8128').replace(/\/$/,'');
const shots=process.argv[3];
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const open=async(path,{width=1440,now='2026-12-24T04:00:00Z',noGL=false,...options}={})=>{
    const context=await browser.newContext({viewport:{width,height:900},locale:'zh-TW',serviceWorkers:'block',permissions:['clipboard-read','clipboard-write'],...options});
    const page=await context.newPage();
    page.errors=[];page.files=[];
    page.on('pageerror',e=>page.errors.push(e.message));
    page.on('response',r=>{if(/greetings/.test(r.url()))page.files.push(r.url());if(r.url().startsWith(base)&&r.status()>=400)page.errors.push(r.status()+' '+r.url());});
    await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
    await page.addInitScript(({now,noGL})=>{
      const Real=Date,shift=Real.parse(now)-Real.now();
      window.Date=class extends Real{constructor(...a){super(...(a.length?a:[Real.now()+shift]));}static now(){return Real.now()+shift;}};
      Object.defineProperty(navigator,'share',{value:undefined,configurable:true});
      if(noGL){const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){return /webgl/.test(k)?null:get.call(this,k,...a);};}
    },{now,noGL});
    await page.goto(base+path,{waitUntil:'load'});
    return page;
  };
  const done=async page=>{assert.deepEqual(page.errors,[]);await page.context().close();};
  const ready=async(page,label)=>{
    await page.waitForFunction(()=>document.querySelector('#stage canvas.shown')&&!document.querySelector('#stage[aria-busy]')&&document.querySelectorAll('#stage canvas').length===1,null,{timeout:20000});
    const seen=await page.evaluate(()=>{
      const c=document.querySelector('#stage canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,colors=new Set();
      for(let i=0;i<d.length;i+=997*4)colors.add((d[i]>>4)+','+(d[i+1]>>4)+','+(d[i+2]>>4));
      const share=document.querySelector('#share').getBoundingClientRect();
      return {label:document.querySelector('#stage').getAttribute('aria-label'),current:document.querySelector('.cards [aria-current]').dataset.card,colors:colors.size,tall:c.height>c.width,overflow:document.documentElement.scrollWidth>innerWidth,share:share.bottom<=innerHeight};
    });
    assert.match(seen.label,label);assert(seen.colors>40,'blank card');assert.equal(seen.overflow,false);assert.equal(seen.share,true,'share button below the fold');
    return seen;
  };
  const moving=page=>page.evaluate(async()=>{
    const c=document.querySelector('#stage canvas'),a=c.toDataURL('image/jpeg',.4);
    await new Promise(r=>setTimeout(r,700));
    return a!==c.toDataURL('image/jpeg',.4);
  });
  const shot=(page,name)=>shots?page.screenshot({path:shots+name+'.png'}):null;
  const jobs=[
    async()=>{ // 切換、分享、暫停
      const page=await open('/greetings/');
      assert.equal((await ready(page,/^聖誕快樂/)).current,'xmas');
      assert.equal(await moving(page),true,'card does not move');
      await shot(page,'xmas-1440');
      await page.locator('[data-card=lunar]').click();
      await page.waitForFunction(()=>/羊年/.test(document.querySelector('#stage').getAttribute('aria-label')));
      assert.equal((await ready(page,/^羊年大吉/)).current,'lunar');
      assert.match(page.url(),/\/greetings\/\?card=lunar$/);
      await page.locator('#share').click();
      await page.waitForFunction(()=>document.querySelector('#shared').textContent);
      assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),page.url());
      await page.locator('#pause').click();
      assert.equal(await moving(page),false,'pause does not hold');
      assert.equal(await page.locator('#pause').textContent(),'播放動畫');
      await page.setViewportSize({width:390,height:900});
      await page.waitForFunction(()=>{const c=document.querySelector('#stage canvas.shown');return c&&c.height>c.width;},null,{timeout:8000});
      await done(page);
    },
    async()=>{ // 日期以台灣時間計算
      const page=await open('/greetings/?card=nope',{now:'2026-12-28T04:00:00Z'});
      await ready(page,/^2027 新年快樂/);
      const days=await page.evaluate(()=>Object.fromEntries(['2026-12-26T15:59:59Z','2026-12-26T16:00:00Z','2027-01-05T15:59:59Z','2027-01-05T16:00:00Z','2027-02-20T15:59:59Z','2027-02-20T16:00:00Z','2027-12-28T00:00:00Z','2028-02-06T00:00:00Z'].map(t=>{const s=greetings.season(new Date(t));return [t,s.name+s.newYear];})));
      assert.deepEqual(days,{'2026-12-26T15:59:59Z':'xmas2027','2026-12-26T16:00:00Z':'newyear2027','2027-01-05T15:59:59Z':'newyear2027','2027-01-05T16:00:00Z':'lunar2027','2027-02-20T15:59:59Z':'lunar2027','2027-02-20T16:00:00Z':'xmas2027','2027-12-28T00:00:00Z':'newyear2028','2028-02-06T00:00:00Z':'xmas2028'});
      await done(page);
    },
    async()=>{ // 首頁不放賀圖，也不下載賀圖檔案，只留頁尾連結
      const page=await open('/');
      assert.equal(await page.locator('#holidayCard,#stage').count(),0);
      assert.deepEqual(page.files,[]);
      assert.equal(await page.locator('#ovCard footer a[href="/greetings/"]').count(),1);
      await done(page);
    },
    ...[['/en/greetings/?card=newyear',/^Happy New Year 2027/,390],['/ja/greetings/',/^メリークリスマス/,390],['/greetings/?card=lunar',/^羊年大吉/,390],['/en/greetings/?card=lunar',/^Year of the Goat/,1440],['/ja/greetings/?card=newyear',/^謹賀新年 2027/,320],['/ja/greetings/?card=lunar',/^春節おめでとう/,768]].map(([path,label,width])=>async()=>{
      const page=await open(path,{width});
      const seen=await ready(page,label);
      assert.equal(seen.tall,width<=700);
      assert.equal(page.files.some(f=>/-tall\.webp/.test(f)),width<=700,'phones use the portrait artwork');
      await shot(page,path.replace(/\W+/g,'-')+width);
      await done(page);
    }),
    async()=>{const page=await open('/greetings/?card=newyear',{reducedMotion:'reduce'});await ready(page,/新年/);assert.equal(await moving(page),false,'reduced motion');await done(page);},
    async()=>{const page=await open('/greetings/?card=lunar',{noGL:true});await ready(page,/羊年/);await done(page);},
  ];
  try{for(let i=0;i<jobs.length;i+=3)await Promise.all(jobs.slice(i,i+3).map(job=>job()));console.log('greeting cards OK');}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
