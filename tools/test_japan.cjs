// node tools/test_japan.cjs [base URL] [screenshot directory/]
'use strict';
const assert=require('node:assert/strict');
const network=require('../japan/network.json');
const route=require('../js/japan.js')(network);
const {chromium}=require('playwright');
const trip=(...args)=>route(...args).map(leg=>leg[0].key);
for(const [a,b] of network.trips){
  assert(route(a,b).length>0);
  assert(route(b,a).length>0);
}
assert.deepEqual(trip('shinjuku','kamakura'),['shonan']);
assert.deepEqual(trip('tokyo','kyoto','local'),[]);
assert.deepEqual(trip('narita-airport-t1','shinjuku'),['nex']);
assert.deepEqual(trip('kyoto','tokyo'),['shinkansen']);
assert.deepEqual(trip('tokyo','enoshima'),['tokaido','enoden']);
assert.deepEqual(trip('harajuku','meiji-jingumae'),['walk']);
assert.equal(route('tokyo','yurakucho')[0][0].direction,-1);
assert.equal(route('tokyo','nippori')[0].length,6);
assert.deepEqual(trip('shinjuku-nishiguchi','nishi-shinjuku-gochome','stops'),['oedo','oedo']);
for(const id of Object.keys(network.stations)){
  if(id!=='tokyo')assert(route('tokyo',id).length>0,id);
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const base=process.argv[2]||'http://127.0.0.1:8128';
    const p=await browser.newPage({viewport:{width:1340,height:780},hasTouch:true,locale:'zh-TW'});
    const errors=[],shares=[];
    p.on('pageerror',e=>{errors.push(e);console.error(e);});
    p.on('console',m=>{if(m.text().startsWith('share:'))shares.push(m.text());});
    await p.addInitScript(()=>{navigator.share=async data=>console.log('share:'+data.url);});
    p.setDefaultTimeout(4500);
    const go=async path=>{
      await p.goto(base+path);
      await p.waitForSelector('#load[hidden]',{state:'attached'});
      await p.waitForTimeout(250);
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    };
    const snap=async key=>{if(process.argv[3])await p.screenshot({path:process.argv[3]+'jp-'+key+'.jpg',quality:90});};
    const enter=async (field,value)=>{
      await p.fill('#'+field,value);
      await p.locator('#'+field+'-list [data-id]').first().tap();
    };
    await go('/japan/');
    await snap('atlas');
    await enter('from','JY01');
    await enter('to','江之島');
    await p.waitForSelector('.leg');
    assert.equal(await p.locator('.leg').count(),2);
    await snap('trip');
    await p.tap('#share');
    assert(shares.at(-1).includes('tokyo-to-enoshima'));
    await p.tap('#swap');
    assert.equal(await p.inputValue('#to'),'東京');
    await p.selectOption('.rail-lang select','/en/japan/');
    await p.waitForURL('**/en/japan/?*');
    await p.waitForSelector('.leg');
    assert.equal(await p.inputValue('#from'),'Enoshima');
    await p.setViewportSize({width:390,height:844});
    await go('/ja/japan/station/shinjuku/');
    await snap('mobile');
    await p.tap('#unpin');
    await p.selectOption('#filter','yamanote');
    await p.tap('#expand');
    await p.tap('#plus');await p.tap('#fit');
    await p.waitForTimeout(250);
    await snap('loop');
    await p.tap('#expand');
    await go('/en/japan/?from=asakusa&to=ginza');
    assert((await p.locator('#results').innerText()).includes('Ginza Line'));
    await go('/en/japan/line/chuo/');
    await snap('line');
    await go('/japan/route/tokyo-to-kyoto/');
    await p.selectOption('#priority','local');
    assert(await p.isVisible('#error'));
    await p.setViewportSize({width:320,height:690});
    await go('/en/japan/station/haneda-airport-t1-t2/');
    assert(!errors.length);
    console.log('Atlas, mobile controls, station lookup, walking, loop, transfers, language and share OK');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
