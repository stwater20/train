// End-to-end private box placement, driver switching and synchronized paint.
const {webkit,chromium}=require('playwright');
const assert=require('node:assert/strict');
const {setTimeout:delay}=require('node:timers/promises');
const url='http://127.0.0.1:'+Number(process.argv[2]||8905)+'/live/play/#model';
async function run(engine){
  const b=await ({webkit,chromium})[engine].launch(engine==='chromium'?{channel:'chrome'}:{});
  const errors=[];
  async function user(address,width){
    const p=await b.newPage({viewport:{width,height:760},isMobile:true,hasTouch:true,deviceScaleFactor:2,locale:'zh-TW',serviceWorkers:'block'});
    const phone={p};
    p.setDefaultTimeout(9500);
    p.on('pageerror',e=>{console.error(e.message);errors.push(e.message);});
    p.on('websocket',socket=>socket.on('framereceived',({payload})=>{
      const m=JSON.parse(payload);
      if(m.type==='layout')phone.board=m.layout;
      if(m.type==='error'){console.error(m.message);errors.push(m.message);}
    }));
    await p.goto(address);await p.waitForSelector('#modelCanvas[aria-busy=false]');
    return phone;
  }
  try{
    const a=await user(url,390),p=a.p,tap=id=>p.tap('#'+id);
    await tap('modelRooms');await tap('mrNew');await tap('mrCreate');
    await p.waitForFunction(()=>document.querySelector('#modelPeople').textContent.includes('私人'));
    const guest=await user(p.url(),320);
    for(const i of [1,2,3,0]){
      await tap('modelGarage');await tap('mgBoxes');
      await p.tap('#modelCollection [data-box="'+i+'"]');
      await tap('mcOpenBox');await tap('mcAll');await tap('mcTest');
      await tap('mcLamp');await tap('mcUp');await tap('mcBrake');await tap('mcUse');
      for(let j=0;j<60&&guest.board?.trains[0]?.paint!==i+1;j++)await delay(80);
      for(const u of [a,guest]){
        assert.equal(u.board.trains[0].paint,i+1);
        assert.ok(u.board.trains[0].private);
      }
      await p.waitForTimeout(300);
      if(process.argv[3])await p.screenshot({path:process.argv[3]+'/'+engine+'-box-'+i+'.png',scale:'css'});
      await tap('modelGarage');
      const name=['東海岸','潮汐號','金穗號','山嵐號'][i];
      assert.ok((await p.textContent('#mgList')).includes(name));
      assert.ok((await p.textContent('#mgOptions')).includes(name));
      await p.tap('#mgList [data-op="store"]');
      for(let j=0;j<60&&guest.board?.trains.length;j++)await delay(80);
      assert.equal(guest.board.trains.length,0);
      if(await p.isVisible('#mgClose'))await tap('mgClose');
    }
    assert.deepEqual(errors,[]);console.log('PASS',engine,'4 liveries across two connected players');
  }finally{await b.close();}
}
(async()=>{if(process.argv[3])require('node:fs').mkdirSync(process.argv[3],{recursive:true});
for(const e of ['chromium','webkit'])await run(e);})().catch(e=>{console.error(e);process.exitCode=1;});
