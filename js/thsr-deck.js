/* A self-contained vestibule for passenger mode. The 700T uses car 5 as
 * reference (THSR facilities diagram); N700ST is an illustrative preview.
 * The window tool and railway police event are game props, not instructions.
 * Only loaded on demand. Borrow the cab canvas, never a second GL context. */
const T=THREE;
import {buildVestibule} from './thsr-vestibule.js?v=2027010106';
import {deckGrade} from './thsr-grade.js?v=2027010121';
const labels={
  hall:L('車廂探索','Explore the car','車内探索'),
  vend:L('飲料販賣機','Vending machine','自動販売機'),
  wc:L('洗手間','Restroom','お手洗い'),
  hammer:L('車窗擊破器','Window hammer','非常用ハンマー'),
  seat:L('回座位','Back to seat','座席に戻る'),
  return:L('回玄關','Vestibule','デッキへ'),
  escort:L('本次乘車結束','Ride ended','乗車終了')
};
const icons={
  seat:'M5 3h3l2 9h7c3 0 3 3 2 4H7L4 5zM9 16l-1 5m8-5 1 5M11 9h5',
  vend:'M5 2h14v20H5zM8 5h8v6H8zM12 5v6M8 18h8m-2-4h2',
  wc:'M12 3v18M4 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M6 10v10m-3-5 1-5h4l1 5M16 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M18 16v4m-2-10h4l2 6h-8z',
  hammer:'M12 2 3 6v6c0 5 5 8 9 10 4-2 9-5 9-10V6zM12 7v6m0 3v.5',
  water:'M12 2Q5 11 5 14a7 7 0 0 0 14 0q0-3-7-12M9 14q0 3 3 3',
  flush:'M5 7a9 9 0 1 1-1 8M5 2v6h6M9 14l3 3 3-3m-3 2V9',
  dry:'M3 8h11a3 3 0 1 0-3-3M4 12h15a2.5 2.5 0 1 0-2-4M3 16h9a3 3 0 1 1-3 3'
};
const icon=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
const drinks=[
  [L('山泉水','Water','天然水'),'清泉','SPRING','#3189bb','#b2eff8'],
  [L('烏龍茶','Oolong','烏龍茶'),'山霧','OOLONG','#156858','#cdda89'],
  [L('柚子汽水','Yuzu soda','ゆずソーダ'),'日和','YUZU','#dc662d','#ffdb58']
];
const control=(key,title,style='',prefix=icons[key]?icon(key):'')=>
  `<button type="button" data-action="${key}" class="${style}">${prefix}${title}</button>`;
const back=control('hall',labels.return);
const exitLabel=L('離開洗手間','Leave restroom','退出');
const shots={
  // eye, aim, vertical and minimum horizontal field of view in degrees
  hall:[0,1.42,1.33,0,1.25,-1.9,64,67],
  vend:[.656,1.143,-1.031,-.722,1.12,-.996,74,55],
  pickup:[-.02,.684,-1.006,-.573,.562,-.964,47,53],
  wc:[-.58,1.31,-1.05,.73,1.14,-1.05,81,57],
  inside:[.82,1.357,-1.04,2.01,.94,-1.04,79,65],
  hammer:[-.452,1.36,-1.999,-.51,1.321,-2.8,61,44],
  escort:[-.2,1.54,1.26,.03,1.337,-2.22,61,48]
};
const ease=p=>p*p*(3-2*p);
const stopAt=(n,max=1)=>Math.max(0,Math.min(max,n));

export function exploreCoach(ride,abortRide,serve){
  const arrival=STATIONS[ride.next]||STATIONS.at(-1);
  const model=buildVestibule(TRAIN.key,arrival,drinks);
  const {scene,camera}=model;
  const renderer=R3.renderer, canvas=renderer.domElement, home=canvas.parentNode, sibling=canvas.nextSibling;
  let grade=deckGrade(renderer),tier=window.railFX?.level;
  const dialog=document.createElement('dialog');
  dialog.id='railDeck';
  dialog.setAttribute('aria-labelledby','dkTitle');
  dialog.innerHTML=`<header><b>05</b><div><strong id="dkTitle"></strong>
      <span>${TRAIN.name} · ${TRAIN.key==='t700'?L('遊戲場景','Game scene','ゲーム内'):L('試駕示意','Preview','試乗版')} · ${L('行程暫停','Paused','一時停止')}</span></div>
      ${control('seat',labels.seat)}</header>
    <div class="dk-view"></div>
    <section class="dk-foot"><div class="dk-note" role="status"></div><div class="dk-options"></div></section>`;
  const find=s=>dialog.querySelector(s);
  const view=find('.dk-view'),seat=find('[data-action=seat]'),note=find('.dk-note'),bar=find('.dk-options');
  const startLabel=canvas.getAttribute('aria-label');
  const menu=L('回出發大廳','Back to lobby','出発ロビーへ');
  let order=null;
  let page='',shot='',from=null,chosen=null,escort=false,disposed=false;
  let start=0,transition=0,frameId=0,timer=0,open=0,originOpen=0,dirty=true;
  const volume=()=>AU.ready&&sfxOn;
  const ray=new T.Raycaster(),point=new T.Vector2();
  const observer=new ResizeObserver(()=>{dirty=true;});
  let cameraPose=shots.hall.slice();
  function after(ms,fn){
    clearTimeout(timer);
    timer=setTimeout(()=>{if(!disposed&&S===ride)fn();},ms);
  }
  function buttons(str){
    const focused=bar.contains(document.activeElement);
    bar.innerHTML=str;
    if(focused)bar.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
  }
  function go(next){
    const current=page;
    page=next;
    const target={drop:'pickup',collect:'pickup',enjoy:'vend',enter:'wc',water:'inside',dry:'inside',flush:'inside',confirm:'hammer'}[page]||page;
    dirty=true;
    start=performance.now();
    clearTimeout(timer);
    originOpen=open;
    if(target!==shot){
      // Cut between the vestibule and enclosed spaces, never through a wall.
      from=!shot||target==='escort'||target==='inside'||shot==='inside'||reduceMotion.matches?null:cameraPose.slice();
      transition=start;shot=target;
    }
    dialog.dataset.page=page;
    find('#dkTitle').textContent=labels[shot==='inside'?'wc':shot==='pickup'?'vend':shot];
    canvas.setAttribute('aria-label',find('#dkTitle').textContent);
    find('.dk-foot a')?.remove();
    seat.hidden=escort;
    if(volume()&&!['drop','enter','water','dry','flush','escort'].includes(page))ping(610,.08,.018);
    switch(next){
      case 'hall':
        chosen=null;
        note.textContent=L('選擇要探索的設備，也可以直接點畫面裡的物件。','Choose a facility or tap it in the scene.','設備を選ぶか、画面内の設備にタッチしてください。');
        buttons(['vend','wc','hammer'].map(k=>control(k,labels[k])).join(''));
        break;
      case 'vend':
        note.textContent=L('選一罐冷飲。遊戲內免費，不需付款。','Pick a cold drink. No payment needed.','好きなドリンクを選んでください。ゲーム内では無料です。');
        buttons(drinks.map(([name,,,shade],i)=>control('drink'+i,name,'',`<i class="dk-drink" style="--drink:${shade}"></i>`)).join('')+back);
        break;
      case 'drop':
        if(volume())ping(910,.109,.04);
        note.textContent=L('出貨中…','Dispensing…','取り出し口へ…');
        buttons('<button disabled>'+drinks[chosen][0]+'</button>');
        after(760,()=>go('collect'));
        break;
      case 'collect':
        if(volume()){clack(.21,false);ping(278,.18,.048);}
        note.textContent=L('喀咚！飲料掉到下方的取物口了。','Your drink is in the tray below.','下の取り出し口にドリンクが届きました。');
        buttons(control('enjoy',L('拿取','Take ','受け取る　')+drinks[chosen][0],'dk-action'));
        break;
      case 'enjoy':{
        if(volume())puff(.22,.042);
        order=chosen;
        note.textContent=L('拿到了！','Enjoy your ','受け取りました　')+drinks[order][0]+L('，帶回座位慢慢喝。','.','。');
        buttons(control('vend',L('再選一罐','Another drink','もう一本'))+back);
        const link=document.createElement('a');
        link.href='https://vending-machine.sectools.tw/'+(LANG==='zh'?'':LANG+'/');
        link.rel='noopener noreferrer'; link.target='_blank';
        link.textContent=L('想收集更多飲料？試玩 SecTools.tw 販賣機模擬器','Collect drinks in the SecTools.tw vending machine game','SecTools.tw の自販機ゲームでドリンクを集める');
        find('.dk-foot').appendChild(link);
        break;
      }
      case 'wc':
        note.textContent=L('綠燈亮起，洗手間無人使用。','The green light means the restroom is vacant.','緑のランプは空室の合図です。');
        buttons(control('enter',L('開門','Open door','ドアを開ける'),'dk-action')+back);
        break;
      case 'enter':
        doorSound(true);
        note.textContent=L('門已開啟，進入後會自動鎖門。','The door locks when you enter.','入室後に自動で施錠します。');
        buttons(control('inside',L('進入洗手間','Step inside','入室'),'dk-action')+control('wc',L('關門','Close door','閉める')));
        break;
      case 'inside':
        if(current==='enter')doorSound(false);
        note.textContent=current==='water'?L('手洗好了，記得烘乾。','Hands washed. Try the dryer.','手を乾かしましょう。'):
          current==='dry'?L('雙手已烘乾。','Hands dry.','手が乾きました。'):
          current==='flush'?L('已沖水。','Flushed.','洗浄しました。'):
          L('使用中 · 已鎖門','Occupied · Door locked','使用中・施錠済み');
        buttons(control('flush',L('沖水','Flush','流す'))+control('water',L('洗手','Wash','手洗い'))+
          control('dry',L('烘手','Dry','乾燥'))+control('hall',exitLabel,'dk-action'));
        break;
      case 'water':case 'dry':case 'flush':{
        const time=page==='flush'?1040:1550;
        if(volume()){
          puff(time/1000,page==='dry'?.128:.069);
          if(page==='flush')ping(99,.64,.086);
        }
        note.textContent=page==='water'?L('感應出水…','Washing…','手洗い中…'):page==='dry'?L('烘手中…','Drying…','乾燥中…'):L('沖水中…','Flushing…','洗浄中…');
        buttons(control('hall',exitLabel));
        after(time,()=>go('inside'));
        break;
      }
      case 'hammer':
        note.textContent=L('車窗擊破器只供緊急逃生使用。目前沒有緊急狀況，請勿取用。','For emergencies only. There is no emergency on this train. Leave it in place.','非常用の脱出器具です。異常はありません。手を触れないでください。');
        buttons(control('hall',labels.return,'dk-action')+control('confirm',L('嘗試取下','Attempt to remove','取り外そうとする')));
        break;
      case 'confirm':
        note.textContent=L('遊戲事件 · 未經允許取下，鐵路警察將在'+stName(arrival)+'站請你下車，本趟立即結束。',
          'Game event · If you remove it without permission, railway police will escort you off at '+stName(arrival)+'. Your run will end.',
          'ゲーム内のイベントです。無断で取り外すと、鉄道警察により'+stName(arrival)+'駅で降車となり、今回の乗車は終了します。');
        buttons(control('hall',L('不拿，回玄關','Leave it in place','取り外さず戻る'),'dk-action')+
          control('escort',L('仍要取下','Remove anyway','それでも外す'),'dk-danger'));
        break;
      case 'escort':
        escort=true;
        seat.hidden=true;
        if(volume()){clack(.16,false);ping(335,.21,.045);ping(250,.2,.05,'sine',.22);}
        note.textContent=L('你未經允許取下擊破器，列車長已通知鐵路警察。','The conductor has notified railway police about the missing hammer.','ハンマーの無断取り外しを受け、車掌が鉄道警察に連絡しました。');
        buttons('<button disabled>'+L('列車抵達','Arriving at ','到着　')+stName(arrival)+'</button>');
        after(reduceMotion.matches?200:2000,()=>{
          note.textContent=L('遊戲事件 · '+stName(arrival)+'站，鐵路警察已將你請下列車。本次行程結束。',
            'Game event · Railway police escorted you off at '+stName(arrival)+'. Your ride has ended.',
            'ゲーム内イベント・'+stName(arrival)+'駅で鉄道警察により降車となりました。');
          buttons(control('exit',menu,'dk-action'));
          bar.querySelector('button').focus({preventScroll:true});
        });
        break;
    }
  }
  function act(name){
    if(escort){if(name==='exit')close();return;}
    if(name==='seat'){close();return;}
    if(name==='wc'&&page==='wc')name='enter';
    if(name==='collect'&&page==='collect')name='enjoy';
    if(!bar.querySelector('[data-action="'+name+'"]'))return;
    if(name.startsWith('drink')){chosen=Number(name.at(-1));go('drop');}
    else go(name);
  }
  function draw(now){
    if(disposed)return;
    if(S!==ride){close();return;}
    const elapsed=(now-start)/1000, quiet=reduceMotion.matches;
    const blend=from?ease(stopAt((now-transition)/500)):1;
    const sliding=quiet?1:ease(stopAt(elapsed/.6));
    const moving=blend<1||sliding<1||(!quiet&&(page==='drop'||page==='water'||page==='dry'||page==='flush'||escort&&elapsed<2.25));
    if(moving||dirty||tier!==window.railFX?.level){
      if(moving)window.railFX?.sample(now,'deck');
      if(tier!==window.railFX?.level){
        tier=window.railFX?.level;
        grade.dispose();
        resize();
        grade=deckGrade(renderer);
      }
      dirty=moving;
      const dim=shots[shot];
      cameraPose=dim.map((a,i)=>from?from[i]*(1-blend)+a*blend:a);
      const [x,y,z,ax,ay,az,vertical,horizontal]=cameraPose;
      const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);
      camera.aspect=aspect;
      camera.fov=Math.min(105,Math.max(vertical,Math.atan(Math.tan(horizontal*Math.PI/360)/aspect)*360/Math.PI));
      camera.updateProjectionMatrix();
      camera.position.set(x,y,z);
      camera.lookAt(ax,ay,az);
      model.hall.visible=!escort;
      model.exit.visible=escort;
      open=originOpen+(Number(page==='enter')-originOpen)*sliding;
      model.door.position.x=-open*.99;
      model.door.position.z=-open*.099;
      model.inside.visible=shot==='inside';
      const drop=page==='drop'&&!quiet?stopAt((elapsed-.44)/.32):1;
      model.setVending(chosen,page,drop);
      model.water.visible=model.basin.visible=page==='water';
      model.basin.scale.x=.19+(quiet?0:Math.sin(elapsed*25)*.012);
      model.jets.visible=page==='dry';
      if(model.jets.visible)model.jets.children.forEach((jet,i)=>{
        const p=quiet?.6:(elapsed*3+i*.32)%1;
        jet.position.y=-.103*p;
        jet.material.opacity=.9*Math.sin(p*Math.PI);
      });
      model.bowl.material.color.setHex(page==='flush'?0xaadfeb:0x636c73);
      model.bowl.position.y=.474+(page==='flush'&&!quiet?.019*Math.sin(elapsed*12):0);
      if(escort){
        const t=quiet?1:ease(stopAt((elapsed-.4)/1.55));
        model.leaves.forEach((leaf,i)=>leaf.position.x=(i?1:-1)*(.715+1.04*stopAt(t*3)));
        camera.position.z-=t*1.65;
        camera.lookAt(0,1.445,-2.1);
        model.escortPose(t);
      }
      renderer.setRenderTarget(null);
      grade.render(scene,camera);
    }
    if(AU.ready&&AU.hissUntil&&actx.currentTime>=AU.hissUntil){
      ramp(AU.hiss.g.gain,0,.085);AU.hissUntil=0;
    }
    frameId=requestAnimationFrame(draw);
  }
  function close(){
    if(disposed)return;
    disposed=true;
    cancelAnimationFrame(frameId);clearTimeout(timer);
    observer.disconnect();
    view.removeEventListener('pointerdown',pick,true);
    home.insertBefore(canvas,sibling);
    canvas.setAttribute('aria-label',startLabel);
    dialog.close();dialog.remove();
    grade.dispose();model.dispose();
    ride.deckOpen=false;ride.paused=false;
    resize();
    if(S!==ride)return;
    if(escort)abortRide();
    else if(order!==null){
      toast(L('帶回座位 · ','Back at your seat · ','座席に戻りました · ')+drinks[order][0]);
      serve(order);
    }
  }
  function pick(e){
    if(e.button!==0||!e.isPrimary||escort)return;
    const box=canvas.getBoundingClientRect();
    point.set((e.clientX-box.left)/box.width*2-1,1-2*(e.clientY-box.top)/box.height);
    ray.setFromCamera(point,camera);
    for(const {object} of ray.intersectObjects(model.targets,false)){
      const name=object.userData.tap;
      if(page==='hall'){
        if(name==='vend'||name.startsWith('drink')||name==='collect'){act('vend');break;}
        if(name==='hammer'||name==='wc'||name==='seat'){act(name);break;}
      }else if(page==='vend'&&name.startsWith('drink')||page==='wc'&&name==='wc'||page==='collect'&&name==='collect'||
        page==='inside'&&['water','dry','flush'].includes(name)){
        act(name);break;
      }
    }
  }
  dialog.onkeydown=e=>e.stopPropagation();
  dialog.oncancel=e=>{
    e.preventDefault();
    if(escort){if(bar.querySelector('[data-action=exit]'))close();}
    else if(page==='hall')close();
    else go('hall');
  };
  dialog.onclick=e=>{const button=e.target.closest('[data-action]');if(button)act(button.dataset.action);};
  view.addEventListener('pointerdown',pick,true);
  try{
    document.body.append(dialog);dialog.showModal();
    ride.deckOpen=true;ride.paused=true;audioTick(0);
    view.prepend(canvas);
    resize();
    observer.observe(view);
    go('hall');draw(performance.now());
  }catch(err){close();throw err;}
}
