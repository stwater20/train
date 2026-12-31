// node tools/test_tw_consists.cjs — no browser, generated pages or network.
'use strict';
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');

const scripts=new Map();
function simulate(line,lang,trip=''){
  const context=vm.createContext({
    URL,URLSearchParams,location:new URL('https://train.test/'+line+'/?trip='+trip),
    document:{documentElement:{},currentScript:{src:'https://train.test/js/data.js'}},
    // The separate approach challenge does not run during a peak service.
    createThsrApproach:()=>({}),
    FORCE_LANG:lang,FORCE_ROUTE:line,AL:line==='alishan',S:{},R3:null,$:()=>({}),
  });
  context.window=context;
  const files=['tokyo-track','thsr-track','island-data','island-trips'];
  if(line!=='thsr')files.push('rail-map/'+line);
  for(const file of [...files,'data','service']){
    const filename=join(__dirname,'../js',file+'.js');
    if(!scripts.has(file))scripts.set(file,new vm.Script(readFileSync(filename,'utf8'),{filename}));
    scripts.get(file).runInContext(context);
  }
  return vm.runInContext(`(() => {
    serviceHud=()=>{};
    return Object.fromEntries(TRAINS[ROUTE.key].map(t=>{
      configureTrain(t);
      beginService({mode:'peak'});
      return [t.key,{cars:ROUTE.cars,passengerCars:S.job.passengerCars,description:ROUTE.desc,
        title:ROUTE.train,name:t.name,note:t.note}];
    }));
  })()`,context);
}

for(const lang of ['zh','en','ja']){
  const local=simulate('hualien',lang);
  for(const [key,count] of Object.entries({emu500:4,emu800:8,emu900:10,emu3000:12,puyuma:8,taroko:8,chu:9,ppush:14})){
    assert.equal(local[key].cars,count,key);
    assert.equal(local[key].passengerCars,({chu:8,ppush:12})[key]||count,key);
  }
  const hsr=simulate('thsr',lang);
  assert.equal(hsr.t700.cars,12);
  assert.equal(hsr.n700st.cars,12);
  assert.match(hsr.n700st.note,/2027/);
  for(const trip of ['','sunrise','beimen']){
    const forest=simulate('alishan',lang,trip);
    for(const key of ['dl','sl31','hinoki']){
      const t=forest[key];
      assert.equal(t.cars,4,key);
      assert.equal(t.passengerCars,3,key);
      assert(t.title.includes(t.name),key);
      assert.equal(/對高岳|Duigaoyue|対高岳/.test(t.description),trip!=='beimen');
    }
    assert.doesNotMatch(forest.hinoki.name,/阿里山號|阿里山号|\(Alishan\)/);
  }
}
console.log('Taiwan consists and passenger cars verified in zh, en and ja.');
