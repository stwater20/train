// node tools/test_enoden_street.cjs [origin]
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const origin=(process.argv[2]||'http://127.0.0.1:8128').replace(/\/$/,'');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const page=await browser.newPage({serviceWorkers:'block',locale:'zh-TW'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    if(process.env.THREE_JS)await page.route(/\/three@.*\/three\.min\.js/,r=>r.fulfill({
      path:process.env.THREE_JS,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'}
    }));
    await page.goto(origin+'/enoden/',{waitUntil:'domcontentloaded'});
    const report=await page.evaluate(async()=>{
      frame=()=>{};sfxOn=voiceOn=false;STYLE='smooth';
      await engineReady;await startGame(false,{mode:'regular'});
      const {s:a,e:b}=ROUTE.street,art=R3x.coastArt;
      const byName=name=>R3.scene.getObjectByName(name);
      const first=byName('koshigoe-approach'),last=byName('ryukoji-approach');
      const cars=R3.scene.children.filter(o=>o.name.startsWith('koshigoe-car-'));
      const check=(s,t=120)=>{
        art.tick(s,t);
        return [first.visible,last.visible,byName('koshigoe-utilities').visible];
      };
      const entry=check(a),exit=check(b),middle=check((a+b)/2);
      const openings=[a+23,a+159,b-27].every(s=>!art.shopLot(s,1)&&!art.shopLot(s,-1));
      // Find each car's closest track coordinate independent of the motion
      // function. Check both left-hand lanes and the increased passing gap.
      const path=[];
      for(let s=a;s<=b;s++)path.push({s,...fr(s)});
      const nearest=car=>{
        const {x,z}=car.position;
        let result,distance=Infinity;
        for(const p of path){
          const dx=x-p.x,dz=z-p.z,d=dx*dx+dz*dz;
          if(d<distance){distance=d;result={s:p.s,x:dx*p.rx+dz*p.rz};}
        }
        return result;
      };
      const gaps=[];
      for(const t of [0,22,44,66,88]){
        check((a+b)/2,t);
        for(const car of cars.filter(g=>g.visible)){
          const p=nearest(car);
          if(p.s<a+60||p.s>b-60)continue;
          check(p.s-80,t);
          const lane=nearest(car).x;
          check(p.s,t);
          const passing=nearest(car).x;
          check(p.s+TRAIN_LEN,t);
          gaps.push([lane,passing,nearest(car).x]);
        }
      }
      const hidden=check(0);
      return {entry,exit,middle,openings,gaps,hidden,off:cars.every(g=>!g.visible)};
    });
    assert.deepEqual(report.entry,[true,false,true]);
    assert.deepEqual(report.exit,[false,true,true]);
    assert.deepEqual(report.middle,[false,false,true]);
    assert.ok(report.openings&&report.off);
    assert.deepEqual(report.hidden,[false,false,false]);
    for(const side of [-1,1])assert.ok(report.gaps.some(([x])=>x*side>0));
    for(const [lane,pass,tail] of report.gaps){
      assert.equal(tail,pass);
      assert.ok(lane*pass>0&&Math.abs(pass)>Math.abs(lane)+.5);
      assert.ok(Math.abs(pass)>3&&Math.abs(pass)<4);
    }
    assert.deepEqual(errors,[]);
    console.log('Enoden street approaches, gaps and traffic OK');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
