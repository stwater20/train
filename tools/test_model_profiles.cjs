// node tools/test_model_profiles.cjs [local origin]
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const origin=new URL(process.argv[2]||'http://127.0.0.1:8161').origin;
assert(['127.0.0.1','localhost'].includes(new URL(origin).hostname));

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const errors=[],page=await browser.newPage({reducedMotion:'reduce',hasTouch:true,serviceWorkers:'block'});
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
    await page.route('**/*',r=>{
      if(r.request().url().startsWith(origin+'/'))return r.continue();
      errors.push('External request: '+r.request().url());
      return r.abort();
    });
    await page.addInitScript(()=>Object.defineProperty(navigator,'share',{value:async data=>{window.lastShare=data;}}));
    const el=id=>page.locator('#'+id);
    const click=id=>el(id).click();
    const ready=()=>page.locator('#scene.ready[aria-busy=false]').waitFor({timeout:60000});
    const press=async id=>assert.equal(await el(id).getAttribute('aria-pressed'),'true',id);
    const url=()=>new URL(page.url()).searchParams;
    for(const [lang,width] of [['en',320],['ja',375],['zh',1360]]){
      await page.setViewportSize({width,height:920});
      await page.goto(origin+(lang==='zh'?'':'/'+lang)+'/trains/models/?train=t700&view=battle');
      await press('battle');
      assert.equal(await el('scene').isVisible(),false);
      assert.equal(await page.evaluate(()=>typeof window.THREE),'undefined');
      assert.equal(await el('speed').textContent(),'300');
      assert.equal(await el('load').textContent(),'977');
      assert.equal(await el('speedGrade').textContent(),'EX');
      assert.equal(await el('loadGrade').textContent(),'EX');
      assert.equal(await el('play').locator('svg').count(),0);
      assert.equal(await el('heroTrain').evaluate(e=>e.src.includes('t700.webp')),true);
      const checks=await page.evaluate(async()=>{
        const byId=id=>document.getElementById(id);
        const rows=JSON.parse(byId('modelData').textContent);
        const titles=new Set(),skills=new Set(),problems=[];
        const grades=new Set();
        for(const row of rows){
          const p=row.profile;
          const link=document.querySelector('.model[data-key="'+row.key+'"]');
          const url=new URL(link.href);
          if(url.searchParams.get('view')!=='battle'||url.searchParams.get('train')!==row.key)problems.push(row.key+' link');
          link.click();
          const image=byId('heroTrain');
          await image.decode();
          if(!image.src.includes('/art/folio/'+row.key+'.webp')||image.naturalWidth!==1440||
             image.getBoundingClientRect().height<150)problems.push(row.key+' image');
          titles.add(p.title);skills.add(p.skill);
          const values={epithet:p.title,talent:p.skill,talentText:p.story,code:row.code,load:p.load.toLocaleString('en-US'),
            loadUnit:p.unit,loadLabel:p.loadLabel,speed:p.speed,speedLabel:p.speedLabel,trainLength:row.length+' m',
            detailLabel:p.detailLabel,detail:p.detail};
          for(const [id,value] of Object.entries(values)){
            const item=byId(id);
            if(!value||item.textContent!==String(value)||!item.getClientRects().length)problems.push(row.key+' '+id);
          }
          for(const field of ['speed','load','detail']){
            const cells=[...byId(field+'Cuts').cells];
            const cuts=cells.slice(1).map(c=>Number(c.textContent.replaceAll(',','')));
            if(cells[0].textContent!==p[field+'Label']||!(0<cuts[0]&&cuts[0]<cuts[1]&&cuts[1]<cuts[2]))
              problems.push(row.key+' '+field+' thresholds');
            const raw=byId(field).textContent.replaceAll(',','').match(/[0-9.]+/g).at(-1);
            const grade=['C','B','A','EX'][cuts.filter(cut=>Number(raw)>=cut).length];
            const letter=byId(field+'Grade');
            if(letter.textContent!==grade||!letter.getClientRects().length)problems.push(row.key+' '+field+' grade');
            grades.add(letter.textContent);
          }
          if(/[↗→]/.test(byId('viewer').textContent))problems.push(row.key+' arrow');
          const sources=[...byId('sourceLinks').children];
          if(!sources.length||sources.length!==p.sources.length||sources.some(a=>a.protocol!=='https:'||!a.rel.includes('noopener')))
            problems.push(row.key+' references');
          for(const s of ['#halls','#viewer','.top','.powers dd','.consist dd','#tabs','.gift-heading']){
            if([...document.querySelectorAll(s)].some(e=>e.scrollWidth>e.clientWidth+1))problems.push(row.key+' overflow '+s);
          }
          if(document.documentElement.scrollWidth>innerWidth)problems.push(row.key+' overflow');
        }
        return {count:rows.length,titles:titles.size,skills:skills.size,grades:[...grades].sort(),problems};
      });
      assert.deepEqual(checks,{count:40,titles:40,skills:40,grades:['A','B','C','EX'],problems:[]});
      if(width<600){
        const swipe=async(from,to)=>{
          for(const [event,x] of [['pointerdown',from],['pointerup',to]])
            await el('legend').dispatchEvent(event,{pointerType:'touch',isPrimary:true,clientX:x,clientY:200});
        };
        await swipe(200,100);
        assert.equal(url().get('train'),'emu800');
        await swipe(100,200);
        assert.equal(url().get('train'),'n700s');
      }
      console.log(lang,width,checks.count,'profiles OK');
    }
    await page.keyboard.press('ArrowRight');
    assert.equal(url().get('train'),'emu800');
    await click('prev');
    assert.equal(url().get('train'),'n700s');
    await el('search').fill('斬風長鋒');
    await el('search').press('Enter');
    assert.equal(url().get('train'),'t700');
    assert.equal(await el('save').getAttribute('aria-pressed'),'false');
    await el('search').press('ArrowRight');
    assert.equal(url().get('train'),'t700');
    await el('search').fill('');
    await click('save');
    await page.locator('[data-filter="saved"]').click();
    assert.equal(await page.locator('.model:visible').count(),1);
    assert(await el('next').isDisabled());
    await page.locator('[data-filter="all"]').click();
    await el('references').locator('summary').click();
    assert(await el('sourceLinks').isVisible());
    assert(await el('speedCuts').isVisible());
    await click('next');
    assert.equal(url().get('train'),'n700st');
    assert.equal(await el('load').textContent(),'975');
    assert.match(await el('speedLabel').textContent(),/試車/);
    await click('share');
    assert.equal(await page.evaluate(()=>window.lastShare.url),page.url());
    await page.locator('.rail-lang select').selectOption({index:1});
    await page.waitForURL(/\/en\/trains\/models\//);
    await press('battle');
    assert.equal(url().get('train'),'n700st');
    await click('studio');await ready();
    assert.equal(await el('references').isVisible(),false);
    await click('headlights');
    await click('battle');
    await click('prev');
    await click('hd');await ready();
    assert.equal(url().get('train'),'t700');await press('headlights');
    await click('moon');await ready();
    await click('battle');await click('hd');await ready();
    await press('moon');await press('interior');
    await click('studio');await ready();
    assert.equal(url().get('view'),null);
    assert.deepEqual(errors,[]);
    console.log('Search, filters, share, language, hall and lamp state OK');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
