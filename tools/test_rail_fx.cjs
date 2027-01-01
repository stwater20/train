// Run with node tools/test_rail_fx.cjs. Drive the controller with a
// deterministic animation clock, independently of the test host's GPU.
const assert = require('node:assert/strict');
const {runInNewContext} = require('node:vm');
const {readFileSync} = require('node:fs');
const script = readFileSync(__dirname+'/../js/rail-fx.js', 'utf8');

function device({mobile=true, cores, memory, saved, blocked=false}={}) {
  const doc = new EventTarget();
  doc.documentElement = {dataset:{}};
  const motion = new EventTarget();
  motion.matches = false;
  const window = new EventTarget();
  let changes = 0, now = 0;
  const localStorage = {
    getItem(key) {
      assert.equal(key, 'railLightMode');
      if (blocked) throw Error('storage disabled');
      return saved;
    },
    setItem(key, value) {
      assert.equal(key, 'railLightMode');
      if (blocked) throw Error('storage disabled');
      saved = value;
    }
  };
  runInNewContext(script, {
    matchMedia:query=>query.includes('motion')?motion:{matches:mobile},
    navigator:{hardwareConcurrency:cores, deviceMemory:memory},
    Event, window, document:doc, localStorage
  });
  const fx=window.railFX;
  window.addEventListener('railfxchange',()=>changes++);
  function frames(fps, seconds, view) {
    for(let i=0; i<fps*seconds; i++) fx.sample(now+=1000/fps, view);
    assert.equal(doc.documentElement.dataset.railFx,['eco','standard','fine'][fx.level]);
    return fx.level;
  }
  return {fx, doc, frames, motion, saved:()=>saved, changes:()=>changes};
}

const phone = device();
assert.equal(phone.fx.mode,'auto');
assert.equal(phone.frames(60,15,'poster'),1);
assert.equal(phone.frames(30,20),1);
assert.equal(phone.frames(60,10),2);
assert.equal(phone.frames(5,.2),2); // one long frame
assert.equal(phone.frames(23,4),1);
assert.equal(phone.frames(13,2),0);
assert.equal(phone.frames(60,10),0); // recovery cooldown
assert.equal(phone.frames(60,25),1);
assert.equal(phone.saved(),undefined);
assert.equal(phone.changes(),4);

const map = device();
assert.equal(map.frames(30,10,'map'),2);
assert.equal(map.frames(24,12,'map'),2);
assert.equal(map.frames(15,6,'map'),0);
assert.equal(device({cores:2}).frames(60,50),1);
assert.equal(device({memory:2}).fx.level,0);
assert.equal(device({mobile:false,cores:4}).fx.level,1);
assert.equal(device({mobile:false,saved:'bogus'}).fx.level,2);

const tab = device({mobile:false});
tab.frames(22,2);
tab.doc.hidden=true;
tab.doc.dispatchEvent(new Event('visibilitychange'));
assert.equal(tab.frames(12,12),2);
tab.doc.hidden=false;
tab.doc.dispatchEvent(new Event('visibilitychange'));
assert.equal(tab.frames(22,2),2);
assert.equal(tab.frames(1,10),2); // sleeping
assert.equal(tab.frames(22,2,'deck'),2);
assert.equal(tab.frames(22,2,'scene'),2);
tab.fx.select('eco');
assert.equal(tab.frames(60,60),0);
assert.equal(device({saved:tab.saved()}).fx.mode,'eco');
tab.fx.select('fine');
tab.fx.select('invalid');
assert.equal(tab.frames(12,15),2);
tab.fx.select('auto');
assert.equal(tab.frames(12,5),0);
const privateTab = device({blocked:true});
privateTab.fx.select('fine');
assert.equal(privateTab.frames(12,15),2);
privateTab.motion.matches=true;
privateTab.motion.dispatchEvent(new Event('change'));
assert.equal(privateTab.fx.reduced,true);
assert.equal(privateTab.changes(),2);
console.log('Adaptive lighting, frame caps, recovery, preferences and reduced motion OK');
