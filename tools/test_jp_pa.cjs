// node tools/test_jp_pa.cjs [local origin]
// Exercise the real game hooks. No WebGL, audio device or downloaded voices required.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const origin=new URL(process.argv[2]||'http://127.0.0.1:8157').origin;
const cases=[
  ['haneda','こうじや','はねだくうこうだいいち・だいにターミナル'],
  ['en/keikyu','きたしながわ','たちあいがわ'],
  ['ja/enoden','しちりがはま','えのしま'],
  ['keiyo','かさいりんかいこうえん','いちかわしおはま'],
  ['en/chuo','かんだ','しんじゅく'],
  ['ja/shinkansen','しながわ','しながわ'],
  ['yamanote','かんだ','にっぽり'],
  ['en/yamanote','かんだ','こまごめ','&extended=1']
];

(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'});
    const el=s=>p.locator(s),errors=[];
    p.on('pageerror',e=>errors.push(p.url()+' '+e.message));
    await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
    await p.addInitScript(()=>{
      window.spoken=[];
      Object.defineProperty(window,'speechSynthesis',{value:{
        cancel(){},getVoices(){return [];},speak(u){if(u.text.trim())spoken.push([u.lang,u.text]);}
      }});
      window.addEventListener('DOMContentLoaded',()=>{frame=()=>{};prepareCab=async()=>true;sfxOn=false;voiceOn=true;});
    });
    for(const [path,first,last,extra=''] of cases){
      const end=path==='haneda';
      await p.goto(origin+'/'+path+'/?pa=1'+extra,{waitUntil:'domcontentloaded'});
      assert.equal(await p.evaluate(()=>NATIVE),'ja');
      await p.evaluate(()=>openLobbyDialog('settings'));
      const setting=el('.pa-settings input');
      assert(await setting.isChecked());
      await el('#subsTog').uncheck();
      assert(!await setting.isChecked());
      await setting.check();
      assert(await el('#subsTog').isChecked());
      const data=await p.evaluate(async()=>{
        document.querySelector('dialog[open]').close();
        await startGame(false,{mode:'regular'});
        extrasTick(4.1);extrasTick(7.2);
        const messages=STATIONS.map((st,i)=>{
          const last=i===STATIONS.length-1;
          const prep=ANN.approach(st,last),next=ANN.next(st,last),stop=jpPA.message('stop',st);
          return {
            kana:[prep,next,stop].every(m=>!/[一-龥]/.test(m.spoken)),
            terminal:[prep,next,stop].every(m=>m.ja.includes('終点')),
            wait:stop.ja.includes('快特'),expectedWait:!!st.overtake
          };
        });
        return {messages,first:spoken.filter(a=>a[0]==='ja-JP').at(-1)[1]};
      });
      assert(data.first.includes(first),path);
      assert((await el('.jp-pa rt').allTextContents()).includes(first));
      for(const [i,m] of data.messages.entries()){
        assert(m.kana,path+' reading at '+i);
        assert.equal(m.terminal,end&&i===data.messages.length-1,path+' terminal at '+i);
        assert.equal(m.wait,m.expectedWait);
      }
      const arrival=await p.evaluate(()=>{
        S.next=STATIONS.length-1;
        S.v=8; S.doors=false; S.pos=STATIONS.at(-1).pos-550;
        const before=spoken.length;
        extrasTick(.2);
        const radioCount=spoken.length-before;
        S.pos=STATIONS.at(-1).pos-120; extrasTick(.2);
        return {radioCount,last:spoken.filter(a=>a[0]==='ja-JP').at(-1)[1]};
      });
      assert.equal(arrival.radioCount,0,'radio is text-only during a run');
      assert(arrival.last.includes(last));
      for(const [width,height] of [[320,568],[844,390],[1240,800],[390,844]]){
        await p.setViewportSize({width,height});
        assert(await el('.jp-pa .pa-line').evaluate(e=>e.offsetHeight>0&&e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().right<=innerWidth+1));
      }
      await p.evaluate(()=>togglePause());
      const history=el('.pa-review select');
      assert.equal(await history.locator('option').count(),end?3:4);
      if(!end){
        await history.selectOption('2');
        assert.match(await el('.pa-review .pa-line').innerText(),/乗務員交代/);
        assert(!/終点/.test(await el('.pa-review .pa-line').innerText()));
      }
      assert(await el('.pa-review small').isVisible());
      await history.selectOption('1');
      const before=await p.evaluate(()=>spoken.length);
      await el('.pa-review button').tap();
      assert.equal(await p.evaluate(()=>spoken.length),before+1);
      assert.deepEqual(await p.evaluate(()=>spoken.at(-1)),['ja-JP',data.first]);
      await p.evaluate(()=>{togglePause();setVoice(false);annSay(ANN.doors());togglePause();});
      assert(await el('.pa-review button').isDisabled());
      assert.equal(await p.evaluate(()=>spoken.length),before+1);
      assert.match(await el('.pa-review .pa-line').innerText(),/ドア/);
      await p.evaluate(()=>togglePause());
      await el('.pa-switch').tap();
      assert(!await el('.jp-pa .pa-line').isVisible());
      await el('.pa-switch').tap();
      assert(await el('.jp-pa .pa-line').isVisible());
      console.log(path+extra,'ok');
    }
    await p.goto(origin+'/hualien/?pa=1',{waitUntil:'domcontentloaded'});
    assert.equal(await el('.jp-pa').count(),0);
    assert.equal(await p.evaluate(()=>NATIVE),'zh');
    assert.deepEqual(errors,[]);
    console.log('Japanese announcement checks passed.');
  }finally{await browser.close();}
})();
