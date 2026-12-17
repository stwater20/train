// Usage: node tools/test_carriage.cjs [port] with Playwright and the site served locally.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base='http://127.0.0.1:'+Number(process.argv[2]||8000);

(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try {
    const page=await browser.newPage({locale:'zh-TW',viewport:{width:1050,height:720},reducedMotion:'no-preference'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base+'/metro/drive/?line=g&start=G01&end=G03',{waitUntil:'domcontentloaded'});
    await page.waitForSelector('.metro-gate');
    await page.evaluate(()=>{sfxOn=false; voiceOn=false; frame=()=>{};});
    await page.click('#ovRide');
    await page.waitForFunction(()=>S.phase==='run');
    const stationBoards=await page.evaluate(async()=>{
      await Promise.all([...printSheets.values()].map(image=>image.decode()));
      const boards=R3.scene.children.filter(o=>o.material?.name?.startsWith('travel-'));
      return STATIONS.map(st=>{
        const signs=boards.filter(o=>o.material.name==='travel-'+st.code);
        if(!signs.length) return false;
        const image=signs[0].material.map.image;
        const pixels=image.getContext('2d').getImageData(0,0,360,300).data;
        // 燈箱確實貼上圖版，且兩側共用材質。
        return signs.length>=3 && signs.every(o=>o.material===signs[0].material) &&
          new Set(pixels).size>100;
      });
    });
    assert.deepEqual(stationBoards,[true,true,true]);
    const sample=async acceleration=>page.evaluate(a=>{
      selectSeat(0);
      S.lookNow=S.look;
      S.v=12;
      S.t=0;
      S.acc=a;
      render(.02);
      const {straps}=R3.carriage;
      const matrix=new THREE.Matrix4(),point=new THREE.Vector3();
      let error=0, count=0, offset=0;
      for(const row of straps){
        row.updateMatrix();
        const points=new Set();
        for(const mesh of row.children){
          for(let i=0;i<mesh.count;i++){
            mesh.getMatrixAt(i,matrix);
            matrix.premultiply(row.matrix);
            point.setFromMatrixPosition(matrix);
            const z=mesh.userData.anchors[i];
            points.add(z);
            error=Math.max(error,Math.abs(point.y-2.13),Math.abs(Math.abs(point.x)-.69),Math.abs(point.z-z));
            offset+=point.set(0,-.235,0).applyMatrix4(matrix).z-z;
          }
        }
        count+=points.size;
      }
      return {error,count,offset:offset/count};
    },acceleration);
    for(const a of [1.1,0,-1.45]){
      const {error,count,offset}=await sample(a);
      assert.equal(count,60);
      assert.ok(error<1e-5,'a hand strap moved off its rail');
      assert.ok(a?offset*a>0:Math.abs(offset)<1e-5,'unexpected swing direction');
    }
    await page.emulateMedia({reducedMotion:'reduce'});
    assert.ok(Math.abs((await sample(1)).offset)<1e-5);
    const stop=()=>page.evaluate(()=>{
      const station=STATIONS[S.next];
      S.pos=station.pos; S.t=station.arr; S.v=S.acc=0; action(); render(.02);
    });
    const depart=()=>page.evaluate(()=>{ S.dwell=.01; step(1/60); render(.02); });
    await stop();
    const link=page.locator('.fact .station-feature');
    assert.ok(await link.isVisible());
    assert.equal(await link.getAttribute('href'),'/metro/station/g02/#g');
    assert.equal(await link.getAttribute('target'),'_blank');
    await depart();
    assert.ok(await link.isHidden());
    await page.evaluate(()=>setPassenger(false));
    await stop();
    assert.ok(await link.isVisible());
    assert.equal(await link.getAttribute('href'),'/metro/station/g03/#g');
    await depart();
    assert.ok(await link.isHidden());
    assert.equal(await page.locator('.card .station-feature').getAttribute('href'),'/metro/station/g03/#g');
    assert.deepEqual(errors,[]);
    console.log('60 fixed pivots, acceleration, braking, reduced motion, passenger and cab arrivals, terminal OK');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e); process.exitCode=1;});
