// Check the actual game lobby after JS runs, including an English-language
// browser visiting the Traditional Chinese URLs with an old preference.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.argv[2]||'http://127.0.0.1:8128';
async function run(){
  const browser=await chromium.launch({channel:'chrome'});
  try{
    for(const javaScriptEnabled of [true,false]){
      const page=await browser.newPage({locale:'en-US',javaScriptEnabled,viewport:{width:390,height:844},serviceWorkers:'block'});
      page.setDefaultTimeout(8000);
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
      if(javaScriptEnabled)await page.addInitScript(()=>localStorage.setItem('cabLang','en'));
      for(const [lang,prefix] of [['zh-Hant','/'],['en','/en/'],['ja','/ja/']]){
        for(const route of ['','hualien/','enoden/']){
          const path=prefix+route;
          await page.goto(base+path,{waitUntil:'load'});
          if(javaScriptEnabled)await page.locator('.lobby .line-intro p').waitFor();
          const info=await page.evaluate(js=>{
            const q=s=>document.querySelector(s);
            const scope=js?'.lobby':'.app';
            const intro=q(js?'.line-intro p':'.about p');
            const links=js?'.edition-links a':'.seolinks a[hreflang]';
            return {
              lang:document.documentElement.lang,
              canonical:new URL(q('[rel=canonical]').href).pathname,
              title:q('h1').innerText,
              intro:intro.innerText,
              cramped:q(scope).scrollWidth>innerWidth+1,
              headings:document.querySelectorAll('h1').length,
              variants:Array.from(document.querySelectorAll(links),a=>a.pathname),
              faq:document.querySelectorAll(js?'.lobby-faq summary':'.faq dt').length,
              covered:['#loading','#ov'].some(id=>!js&&q(id).getClientRects().length)
            };
          },javaScriptEnabled);
          assert.equal(info.lang,lang,path);
          assert.equal(info.canonical,path);
          assert.equal(info.headings,1,path);
          assert.ok(info.title&&info.intro.length>10&&!info.covered&&!info.cramped,JSON.stringify({path,javaScriptEnabled,info}));
          assert.deepEqual(info.variants,['/','/en/','/ja/'].map(p=>p+route),path);
          const book=page.locator((javaScriptEnabled?'.lobby':'.app')+' .ride-book');
          assert.equal(await book.count(),route?1:0,path);
          if(route){
            assert.equal(await book.locator('h3').count(),3);
            const img=book.locator('img');
            const key=route.slice(0,-1);
            assert.equal(await img.getAttribute('src'),'/art/rides/film-'+key+'.webp');
            assert.equal(await img.getAttribute('loading'),'lazy');
            if(javaScriptEnabled){
              const buttons=book.locator('button');
              for(const [i,shot] of [[1,'cab'],[0,'film']]){
                await buttons.nth(i).click();
                await book.locator('img[src$="/'+shot+'-'+key+'.webp"]').waitFor();
                assert.equal(await buttons.nth(i).getAttribute('aria-pressed'),'true');
                assert.ok(await img.evaluate(e=>e.naturalWidth>0));
                assert.ok(await book.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
              }
            }else assert.equal(await book.locator('a').last().getAttribute('href'),'/art/rides/cab-'+key+'.webp');
          }
          if(!route)assert.ok(info.faq>=4,path);
          if(lang==='zh-Hant')assert.match(info.title,route==='hualien/'?/花東線/:route?/江之電/:/列車駕駛模擬器/);
        }
      }
      if(javaScriptEnabled){
        await page.goto(base+'/hualien/?lang=ja&vs=123#depart',{waitUntil:'commit'});
        await page.waitForURL(base+'/ja/hualien/?vs=123#depart');
      }
      assert.deepEqual(errors,[]);
      await page.close();
    }
    console.log('Localized home and route headings, content, FAQ, legacy URL, language links and no-script layout OK');
  }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
