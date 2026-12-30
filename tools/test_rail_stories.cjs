// node tools/test_rail_stories.cjs [http://127.0.0.1:8191] [screenshots]
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=new URL(process.argv[2]||'http://127.0.0.1:8191').origin;
assert(['127.0.0.1','localhost'].includes(new URL(base).hostname));
const out=process.argv[3];
if(out)require('node:fs').mkdirSync(out,{recursive:true});

const languages=[
  {lang:'zh-Hant',root:'',bento:'鐵路便當',zero:'零號列車',secret:'前往零號月台',search:'台 北'},
  {lang:'en',root:'/en',bento:'Railway bento',zero:'Train Zero',secret:'Find platform zero',search:'ＴＡＩＰＥＩ'},
  {lang:'ja',root:'/ja',bento:'駅弁の旅',zero:'零号列車',secret:'0番線へ',search:'台北'},
];
const pairings={
  'taipei-pork-chop':'/pingxi/', 'hualien-chilli-chicken':'/hualien/',
  'taichung-kabayaki':'/pingxi/?trip=chengzhui', 'hualien-vegan':'/pingxi/?trip=chishang',
  'tainan-feast':'/pingxi/?trip=shalun', 'fengshan-two-eels':'/thsr/',
  'taitung-kue-a-bah':'/pingxi/?trip=south', 'yokohama-shiumai':'/keikyu/',
  'tokyo-chicken':'/shinkansen/', 'kamakura-aji':'/enoden/',
  'tokyo-fukagawa':'/keiyo/', 'yokokawa-kamameshi':'/chuo/'
};

async function checkLayout(p,lang,key){
  for(const width of [1366,961,768,390,320]){
    await p.setViewportSize({width,height:width===320?568:844});
    const overflow=await p.evaluate(()=>{
      const result=[];
      if(document.documentElement.scrollWidth>innerWidth+1)result.push('document '+document.documentElement.scrollWidth);
      const selector='article, header, button, .buy, .filters, #search, #tag, figure, .pair, .plate, .welcome, .choices, footer';
      for(const el of document.querySelectorAll(selector)){
        const box=el.getBoundingClientRect();
        if(box.width&&(box.left< -1||box.right>innerWidth+1)){
          result.push([el.id||el.className||el.tagName,box.left,box.right]);
        }
      }
      return result;
    });
    assert.deepEqual(overflow,[],lang+'/'+key+' at '+width+'px');
    if(out&&(width===320||width===1366))await p.screenshot({path:out+'/'+lang+'-'+key+'-'+width+'.jpg',quality:90});
  }
}

async function checkPage(p,locale,key){
  const path=locale.root+'/'+key+'/';
  assert.equal(p.url(),base+path);
  assert.equal(await p.locator('h1').textContent(),locale[key]);
  assert.equal(await p.evaluate(()=>window.railLocale?.lang),locale.lang);
  assert.equal(await p.locator('.rail-lang select').inputValue(),path);
  const options=await p.locator('.rail-lang option').evaluateAll(o=>o.map(e=>e.value));
  assert.deepEqual(options,languages.map(l=>l.root+'/'+key+'/'));
  assert.equal(await p.locator('img.cover').getAttribute('src'),'/art/guide/'+key+'.webp');
  assert(await p.locator('img.cover').getAttribute('alt'));
  const broken=await p.evaluate(async()=>{
    const failures=[];
    await Promise.all([...document.images].map(async img=>{
      img.loading='eager';
      try{await img.decode()}catch{failures.push(img.src)}
      if(!img.naturalWidth||!img.naturalHeight)failures.push(img.src);
    }));
    return failures;
  });
  assert.deepEqual(broken,[]);
  await checkLayout(p,locale.lang,key);
}

async function bento(p,locale){
  await checkPage(p,locale,'bento');
  const cards=await p.locator('article').evaluateAll(list=>list.map(el=>({
    id:el.id,url:el.querySelector('.pair a').getAttribute('href'),
    image:el.querySelector('.pair img').getAttribute('src'),source:el.querySelector('.source').href
  })));
  assert.deepEqual(cards.map(c=>c.id).sort(),Object.keys(pairings).sort());
  for(const {id,url,image,source} of cards){
    assert.equal(url,locale.root+pairings[id],id);
    const trip=new URL(url,base).searchParams.get('trip');
    const art=trip?'taiwan/'+trip:'thumbs/'+pairings[id].split('/')[1];
    assert.equal(image,'/art/'+art+'.webp');
    assert.equal(new URL(source).protocol,'https:');
  }
  const count=async(n,selector='article')=>{
    assert.equal(await p.locator('#count').textContent(),String(n));
    assert.equal(await p.locator('article:visible').count(),n);
    assert.equal(await p.locator(selector+':visible').count(),n);
    assert.equal(await p.locator('#pick').isDisabled(),!n);
    assert.equal(await p.locator('#empty').isVisible(),!n);
  };
  await count(12);
  await p.tap('[data-place=tw]');await count(7,'article[data-region=tw]');
  await p.tap('[data-place=jp]');await count(5,'article[data-region=jp]');
  await p.selectOption('#tag','fish');await count(2,'article[data-region=jp][data-tag=fish]');
  const pick=async()=>{
    await p.tap('#pick');
    const chosen=p.locator('article.chosen:visible');
    assert.equal(await chosen.count(),1);
    assert((await p.locator('#chat').textContent()).includes(await chosen.locator('h2').textContent()));
    return chosen.getAttribute('id');
  };
  assert.notEqual(await pick(),await pick(),'two consecutive draws should differ when possible');
  await p.selectOption('#tag','veg');await count(0);
  assert.equal(await p.locator('.chosen').count(),0);
  await p.tap('#reset');await count(12);
  for(const [tag,n] of Object.entries({pork:1,chicken:3,fish:4,mix:3,veg:1})){
    await p.selectOption('#tag',tag);await count(n,'article[data-tag='+tag+']');
  }
  assert.equal(await pick(),'hualien-vegan');
  await p.tap('#reset');
  await p.fill('#search',locale.search);await count(1,'#taipei-pork-chop');
  await p.fill('#search','__no_such_station__');await count(0);
  await p.tap('#reset');await count(12);
  assert.equal(await p.inputValue('#search'),'');
  const chat=new Set();
  for(let i=1;i<=3;i++){
    await p.tap('#chef');
    chat.add(await p.locator('#chat').textContent());
    assert.equal(await p.locator('#chat a').count(),Number(i===3));
  }
  assert.equal(chat.size,3);
  assert.equal(await p.locator('#chat a').textContent(),locale.secret);
  await Promise.all([p.waitForURL(base+locale.root+'/zero/'),p.tap('#chat a')]);
  return cards;
}

async function zero(p,locale){
  await checkPage(p,locale,'zero');
  const ticket=p.locator('#stamp'),label=await ticket.textContent();
  await ticket.tap();
  assert.equal(await ticket.getAttribute('aria-pressed'),'true');
  assert.notEqual(await ticket.textContent(),label);
  await ticket.tap();assert.equal(await ticket.textContent(),label);
  const shots=['wave','meteor','aurora','jet'];
  const buttons=p.locator('.choices button');
  assert.equal(await buttons.count(),shots.length);
  for(const [i,name] of shots.entries()){
    if(i)await buttons.nth(i).tap();
    const figure=p.locator('.windows figure:visible');
    assert.equal(await figure.count(),1);
    assert.equal(await buttons.nth(i).getAttribute('aria-pressed'),'true');
    assert.equal(await p.locator('.choices [aria-pressed=true]').count(),1);
    assert.equal(await figure.locator('img').getAttribute('src'),'/art/guide/'+name+'.webp');
    assert.equal(await figure.locator('b').textContent(),await buttons.nth(i).textContent());
    assert.equal(await figure.locator('img').getAttribute('alt'),await buttons.nth(i).textContent());
  }
  const links=await p.locator('.buy').evaluateAll(list=>list.map(a=>a.getAttribute('href')));
  assert.deepEqual(links,['','&endless=1'].map(q=>locale.root+'/hualien/?zero=1'+q));
  return links;
}

async function game(p,path,locale){
  const url=new URL(path,base);
  const response=await p.goto(url.href,{waitUntil:'domcontentloaded'});
  assert.equal(response.status(),200,path);
  await p.waitForSelector('#ovExpress');
  const actual=await p.evaluate(()=>[document.documentElement.lang,ROUTE.key,ROUTE.journey?.id||null]);
  assert.deepEqual(actual,[locale.lang,url.pathname.split('/').at(-2),url.searchParams.get('trip')],path);
  if(url.searchParams.has('zero')){
    await p.waitForSelector('#zeroPass');
    assert.equal(await p.isChecked('#zeroLoop'),url.searchParams.has('endless'),path);
  }
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']});
  try{
    const ctx=await browser.newContext({hasTouch:true,isMobile:true,reducedMotion:'reduce',serviceWorkers:'block'});
    await ctx.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
    const errors=[];
    ctx.on('page',p=>{
      p.setDefaultTimeout(8000);
      p.on('pageerror',e=>errors.push(p.url()+' '+e.message));
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status())});
    });
    const p=await ctx.newPage(),cab=await ctx.newPage();
    await p.goto(base+'/bento/');
    for(const [i,locale] of languages.entries()){
      const cards=await bento(p,locale);
      const links=await zero(p,locale);
      for(const path of [...links,...cards.map(c=>c.url)])await game(cab,path,locale);
      assert.deepEqual(errors,[]);
      console.log(locale.lang+' · 12 route pairings, filters, picks, hidden link, gallery, tickets and 320–1366 px layouts OK');
      const next=languages[(i+1)%languages.length];
      await Promise.all([p.waitForURL(base+next.root+'/zero/'),p.selectOption('.rail-lang select',next.root+'/zero/')]);
      await Promise.all([p.waitForURL(base+next.root+'/bento/'),p.tap('footer a[href="'+next.root+'/bento/"]')]);
    }
    await Promise.all([p.waitForURL(base+'/ja/bento/'),p.selectOption('.rail-lang select','/ja/bento/')]);
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
