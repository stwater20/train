import {findParking} from './model-assist.mjs?v=2027010401';
// The shared board owns the physical trains. Only the player's recent
// formations are kept here, never driver identities or locations.
import {MAX_TRAINS,manualTrains,trainForDriver} from './layout.mjs?v=2027010401';
import {sprite} from './model-workshop.mjs?v=2027010401';

const presets=[['steam','coach','coach'],['electric','coach','coach'],['diesel','container','tank']];
const labels={steam:'蒸汽機車',electric:'電聯車',diesel:'柴油機車'};
const number=t=>String((t.key??0)+1).padStart(2,'0');
const storageKey='rail-garage-v1';
const valid=c=>Array.isArray(c)&&c.length>=1&&c.length<=5&&typeof c[0]==='string'&&
  Object.hasOwn(labels,c[0])&&c.slice(1).every(k=>['coach','tank','container'].includes(k));
const formation=c=>'<span class="mgStock">'+c.map(sprite).join('')+'</span>';
function load(){
  try{
    const entries=JSON.parse(localStorage.getItem(storageKey));
    if(Array.isArray(entries))return entries.filter(valid).slice(0,6);
  }catch{}
  return [];
}
export function createGarage({root,action,compose,place,ride,notice}){
  const d=document.createElement('dialog');
  d.id='modelGaragePanel';d.setAttribute('aria-label','列車庫');
  d.innerHTML=`
    <div class="mtTitle"><span>列車庫</span><button id="mgClose" aria-label="關閉列車庫">關閉</button></div>
    <div class="mgBody">
      <div class="mgHeading"><strong>桌上列車</strong><small id="mgCount"></small></div>
      <div id="mgList"></div>
      <div class="mgHeading mgPersonal"><strong>我的車庫</strong><button id="mgEdit">自訂編組</button></div>
      <div id="mgOptions"></div>
      <div class="mgChoice" role="group" aria-label="放車方式">
        <button id="mgPrivate">私人車</button><button id="mgShared">共用車</button>
      </div>
      <p id="mgNote"></p>
    </div>
    <div class="mgActions"><button id="mgPlace">自己選位置</button><button id="mgAuto">自動放車</button></div>`;
  root.append(d);
  const $=id=>d.querySelector('#mg'+id);
  let board,me,personal=true,chosen,marked,entries=load(),saved=true,lastList='';
  function remember(c){
    if(!valid(c))return;
    entries=[c.slice(),...entries.filter(v=>v.join()!==c.join())].slice(0,6);
    try{localStorage.setItem(storageKey,JSON.stringify(entries));saved=true;}
    catch{saved=false;notice('瀏覽器未開放儲存，編組只保留到本次遊戲結束');}
  }
  function choices(){
    const options=[...entries,...presets.filter(c=>!entries.some(v=>v.join()===c.join()))];
    chosen=options[0];
    $('Options').innerHTML=options.map((c,i)=>
      '<button data-pick="'+i+'" aria-pressed="'+(i===0)+'">'+formation(c)+
      '<span>'+labels[c[0]]+' · '+c.length+' 輛</span></button>').join('');
    for(const b of $('Options').children)b.onclick=()=>{
      chosen=options[+b.dataset.pick];
      for(const opt of $('Options').children)opt.setAttribute('aria-pressed',String(opt===b));
      paint();
    };
  }
  function paint(){
    if(!board||!d.open)return;
    const mine=trainForDriver(board,me),busy=mine&&(mine.speed||mine.level);
    const cars=manualTrains(board).sort((a,b)=>(a.key??0)-(b.key??0));
    const maySwap=!busy&&!mine?.private;
    $('Count').textContent=cars.length+' / '+MAX_TRAINS+' 列 · '+board.people.length+' 人同桌';
    // Keep the focused button stable while the room ticks.
    const list=cars.map(t=>{
      const key=t.key??0,self=t===mine;
      const driver=board.people.find(p=>p.id===t.driver);
      const status=self?'你在駕駛':driver?driver.name.replaceAll('&','&amp;').replaceAll('<','&lt;'):'空車';
      let controls='';
      const button=(cmd,label,disabled=false)=>'<button data-op="'+cmd+'" data-key="'+key+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
      if(self){
        if(busy)controls=button('brake',t.level?'煞停':'停車中',!t.level);
        else{
          if(!t.private)controls+=button('release','交車');
          if(key)controls+=button('store','收車');
        }
      }else if(!t.driver&&!t.private)controls=button('claim','接手',!maySwap);
      else if(!mine)controls=button('ride','同乘');
      return '<div class="mgRow'+(self?' mgMine':'')+(marked===key?' mgSelected':'')+'">'+
        '<b>'+number(t)+'</b><div><strong>'+labels[t.consist[0]]+' · '+t.consist.length+' 輛</strong>'+
        '<small>'+(t.private?'私人':'共用')+' · '+status+'</small></div>'+controls+'</div>';
    }).join('');
    if(lastList!==list){
      $('List').innerHTML=list;
      lastList=list;
    }
    $('Private').setAttribute('aria-pressed',String(personal));
    $('Shared').setAttribute('aria-pressed',String(!personal));
    const why=busy?'請先煞停':mine?.private?'先收回私人車':cars.length>=MAX_TRAINS?'桌上已滿，請先收車':'';
    $('Place').disabled=$('Auto').disabled=!!why;
    $('Auto').textContent=why||'自動放車';
    $('Place').textContent='自己選位置';
    $('Note').textContent=personal?'只有你能開，離開時自動收回車庫。':
      '停車後可以交給朋友，離開時列車會留下。';
    if(mine&&maySwap)$('Note').textContent='放車時會交出 '+number(mine)+' 號車。'+$('Note').textContent;
    if(!saved)$('Note').textContent+=' 目前只能暫存編組。';
    if(!maySwap)$('Note').textContent=why+'，就能換車。';
  }
  function close(){if(d.open)d.close();}
  $('List').onclick=e=>{
    const b=e.target.closest('button');
    if(!b||b.disabled)return;
    const key=+b.dataset.key,op=b.dataset.op;
    if(op==='brake'){action('power',{key,level:0});return;}
    close();
    if(op==='ride')return ride(key);
    action(op,{key,...(op==='claim'&&{swap:true})});
  };
  function put(auto){
    const index=auto?findParking(board,me,chosen):null;
    if(auto&&index==null){
      $('Note').textContent='找不到合適空位，請先延長軌道或縮短編組。';
      $('Note').scrollIntoView({block:'nearest'});
      return;
    }
    close();
    place({consist:chosen.slice(),private:personal,swap:!!trainForDriver(board,me)},index);
  }
  $('Place').onclick=()=>put(false);
  $('Auto').onclick=()=>put(true);
  $('Edit').onclick=()=>compose(chosen,c=>{
    remember(c);choices();paint();
    $('Options').firstElementChild.scrollIntoView({block:'nearest'});
  });
  $('Private').onclick=()=>{personal=true;paint();};
  $('Shared').onclick=()=>{personal=false;paint();};
  $('Close').onclick=close;
  d.onkeydown=e=>e.stopPropagation();
  d.oncancel=e=>{e.preventDefault();close();};
  return {
    open(key){
      if(!board||!me)return;
      marked=key;personal=true;choices();
      d.showModal();paint();d.querySelector('.mgBody').scrollTop=0;
      if(key!=null)d.querySelector('.mgSelected')?.scrollIntoView({block:'nearest'});
    },
    sync(next,id){
      const mine=trainForDriver(next,id),old=trainForDriver(board,me);
      if(mine&&(mine.key&&mine.key!==old?.key||old&&old.consist.join()!==mine.consist.join()))
        remember(mine.consist);
      board=next;me=id;
      if(!me||!board)close();
      else paint();
    },
    get active(){return d.open;},close
  };
}
