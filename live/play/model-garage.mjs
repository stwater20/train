import {collectionBoxes} from './model-boxes.mjs?v=2027010404';
import {findParking} from './model-assist.mjs?v=2027010501';
// The shared board owns the physical trains. Only the player's recent
// formations are kept here, never driver identities or locations.
import {MAX_TRAINS,MAX_CARS,validConsist,manualTrains,trainForDriver,doubleReason} from './layout.mjs?v=2027010501';
import {sprite} from './model-workshop.mjs?v=2027010501';

const presets=[['steam','coach','coach'],['electric',...Array(5).fill('coach')],['diesel','container','tank']];
const labels={steam:'蒸汽機車',electric:'電聯車',diesel:'柴油機車'};
const number=t=>String((t.key??0)+1).padStart(2,'0');
const storageKey='rail-garage-v1';
const boxOf=c=>collectionBoxes[c?.paint-1];
function formation(c){
  const cars=c.map(k=>sprite(k,c.paint));
  const row=list=>'<span class="mgStock">'+list.join('')+'</span>';
  return cars.length<=6?row(cars):'<span class="mgLong">'+row(cars.slice(0,6))+row(cars.slice(6))+'</span>';
}
function load(){
  try{
    const entries=JSON.parse(localStorage.getItem(storageKey));
    if(Array.isArray(entries))return entries.map(v=>validConsist(v?.cars)&&Number.isInteger(v.paint)&&boxOf(v)?
      Object.assign(v.cars,{paint:v.paint}):v).filter(validConsist).slice(0,6);
  }catch{}
  return [];
}
export function createGarage({root,action,compose,place,ride,notice,collection,planLoop}){
  const d=document.createElement('dialog');
  d.id='modelGaragePanel';d.setAttribute('aria-label','列車庫');
  d.innerHTML=`
    <div class="mtTitle"><span>列車庫</span><button id="mgClose" aria-label="關閉列車庫">關閉</button></div>
    <div class="mgBody">
      <div class="mgHeading"><strong>桌上列車</strong><small id="mgCount"></small></div>
      <div id="mgList"></div>
      <div class="mgHeading mgPersonal"><strong>我的車庫</strong><button id="mgBoxes">收藏車盒</button><button id="mgEdit">新增編組<small>1 至 ${MAX_CARS} 輛</small></button></div>
      <div id="mgOptions"></div>
      <div class="mgChoice" role="group" aria-label="放車方式">
        <button id="mgPrivate">私人車</button><button id="mgShared">共用車</button>
      </div>
      <p id="mgNote"></p>
    </div>
    <div class="mgActions">
      <div id="mgHandoff" hidden><span id="mgHandoffText"></span><button id="mgLoop" hidden>加鋪第二環線</button></div>
      <button id="mgPlace" aria-describedby="mgHandoffText">自己選位置</button>
      <button id="mgAuto" aria-describedby="mgHandoffText">自動放車</button>
    </div>`;
  root.append(d);
  const $=id=>d.querySelector('#mg'+id);
  let exhibit,board,me,personal=true,chosen,marked,entries=load(),saved=true,lastList='',loopRevision=-1;
  $('Boxes').onclick=()=>{close();collection();};
  $('Loop').onclick=()=>{
    if(!planLoop||!board||doubleReason(board))return;
    close();
    planLoop(()=>{
      if(!board||!me||d.open)return;
      loopRevision=board.revision;
      d.showModal();paint();
      $('Options').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
    });
  };
  function remember(c,color){
    if(!validConsist(c))return;
    const savedCars=c.slice();
    if(color)savedCars.paint=color;
    entries=[savedCars,...entries.filter(v=>v.join()!==c.join()||v.paint!==color)].slice(0,6);
    try{localStorage.setItem(storageKey,JSON.stringify(entries.map(v=>v.paint?{cars:v,paint:v.paint}:v)));saved=true;}
    catch{saved=false;notice('瀏覽器未開放儲存，編組只保留到本次遊戲結束');}
  }
  function choices(){
    const options=[...entries,...presets.filter(c=>!entries.some(v=>!v.paint&&v.join()===c.join()))];
    if(exhibit)options.unshift(Object.assign(exhibit.consist.slice(),{paint:exhibit.paint}));
    chosen=options[0];
    if(boxOf(chosen))personal=true;
    $('Options').innerHTML=options.map((c,i)=>
      '<button data-pick="'+i+'" aria-pressed="'+(i===0)+'">'+formation(c)+
      '<span>'+(boxOf(c)?.name||labels[c[0]])+' · '+c.length+' 輛</span></button>').join('');
    for(const b of $('Options').children)b.onclick=()=>{
      chosen=options[+b.dataset.pick];
      if(boxOf(chosen))personal=true;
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
          controls+=button('edit','改這列<small>1 至 '+MAX_CARS+' 輛</small>');
          if(!t.private)controls+=button('release','交車');
          if(key)controls+=button('store','收車');
        }
      }else if(!t.driver&&!t.private)controls=button('claim','接手',!maySwap);
      else if(!mine)controls=button('ride','同乘');
      return '<div class="mgRow'+(self?' mgMine':'')+(marked===key?' mgSelected':'')+'">'+
        '<b>'+number(t)+'</b><div><strong>'+(collectionBoxes[t.paint-1]?.name||labels[t.consist[0]])+' · '+t.consist.length+' 輛</strong>'+
        '<small>'+(t.private?'私人':'共用')+' · '+status+'</small></div>'+controls+'</div>';
    }).join('');
    if(lastList!==list){
      $('List').innerHTML=list;
      lastList=list;
    }
    $('Private').setAttribute('aria-pressed',String(personal));
    const boxed=boxOf(chosen);
    $('Shared').disabled=!!boxed;
    $('Shared').setAttribute('aria-pressed',String(!personal));
    const why=busy?'請先煞停':mine?.private?'先收回私人車':cars.length>=MAX_TRAINS?'桌上已滿，請先收車':'';
    $('Place').disabled=$('Auto').disabled=!!why;
    $('Auto').textContent=why||'自動放車';
    $('Place').textContent='自己選位置';
    $('Note').textContent=personal?'只有你能開，離開時自動收回車庫。':
      '停車後可以交給朋友，離開時列車會留下。';
    const canLoop=!!planLoop&&!why&&!doubleReason(board);
    const handoff=loopRevision===board.revision&&!why?'第二環線已鋪好。'+(mine?number(mine)+' 號會留在原軌道。':'請選位置或自動放車。'):
      mine&&!why?'放新車後，'+number(mine)+' 號會停在軌道上。也可「改這列」。':
      canLoop?'想一起開車？先鋪一圈，兩列車就能分開跑。':'';
    $('Loop').hidden=!canLoop;
    $('Handoff').hidden=!handoff;
    if($('HandoffText').textContent!==handoff)$('HandoffText').textContent=handoff;
    if(!saved)$('Note').textContent+=' 目前只能暫存編組。';
    if(!maySwap)$('Note').textContent=why+'，就能換車。';
    if(boxed)$('Note').textContent=boxed.name+' · '+(maySwap?'私人車，離桌時收回車庫。':why+'，再按自動放車。');
  }
  function close(){if(d.open)d.close();}
  $('List').onclick=e=>{
    const b=e.target.closest('button');
    if(!b||b.disabled)return;
    const key=+b.dataset.key,op=b.dataset.op;
    if(op==='brake'){action('power',{key,level:0});return;}
    if(op==='edit'){
      const mine=trainForDriver(board,me);
      if(!mine||(mine.key??0)!==key)return;
      close();compose(mine.consist,null,mine.paint);return;
    }
    if(!exhibit||op!=='store')close();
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
    place({consist:chosen.slice(),...(chosen.paint&&{paint:chosen.paint}),private:personal,swap:!!trainForDriver(board,me)},index);
  }
  $('Place').onclick=()=>put(false);
  $('Auto').onclick=()=>put(true);
  $('Edit').onclick=()=>{
    const color=chosen.paint;
    compose(chosen,c=>{
      exhibit=null;remember(c,color);choices();paint();
      $('Options').firstElementChild.scrollIntoView({block:'nearest'});
    },color);
  };
  $('Private').onclick=()=>{personal=true;paint();};
  $('Shared').onclick=()=>{personal=false;paint();};
  $('Close').onclick=close;
  d.onkeydown=e=>e.stopPropagation();
  d.oncancel=e=>{e.preventDefault();close();};
  return {
    open(key,box=null){
      exhibit=box;
      if(!board||!me)return;
      marked=key;personal=true;loopRevision=-1;choices();
      d.showModal();paint();d.querySelector('.mgBody').scrollTop=0;
      if(key!=null)d.querySelector('.mgSelected')?.scrollIntoView({block:'nearest'});
    },
    sync(next,id){
      const mine=trainForDriver(next,id),old=trainForDriver(board,me);
      if(mine&&(mine.key&&mine.key!==old?.key||old&&old.consist.join()!==mine.consist.join()))
        remember(mine.consist,mine.paint);
      board=next;me=id;
      if(!me||!board)close();
      else paint();
    },
    get active(){return d.open;},close
  };
}
