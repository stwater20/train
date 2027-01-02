import {PARTS,createGauge,inspectGauge,previewGauge,placeGauge,removeGauge,switchGauge,gaugeRoute,
  gaugeCapacity,GAUGE_CAR_STEP,GAUGE_END,encodeGauge,decodeGauge,starterGauge,ovalGauge,OVAL_PARTS} from './model-gauge.mjs?v=2027010501';
import {createGaugeView} from './model-gauge-view.mjs?v=2027010503';

import {openPlanner,downloadSheet} from './model-planner.mjs?v=2027010503';

const $=s=>document.getElementById('mp'+s);
const store='rail-play-precision/1';
const preference=store+'/cars',fitKey=store+'/fit';
const mm=n=>Math.round(n).toLocaleString('en-US')+' mm';
const button=(key,title)=>'<button id="mp'+key+'">'+title+'</button>';
function partIcon(id){
  const t=PARTS[id],bend=t.type==='curve',sign=t.degrees>0?1:-1;
  const path=bend?'M3 10Q27 10 39 '+(10+sign*(Math.abs(t.degrees)>20?9:5)):
    t.type==='turnout'?'M3 10h36M3 10C20 10 22 '+(10+7*sign)+' 39 '+(10+7*sign):'M'+(21-t.length*.072)+' 10h'+(t.length*.144);
  return '<svg viewBox="0 0 42 20" aria-hidden="true" stroke-linecap="round"><path stroke="#887548" stroke-width="7" d="'+path+'"/><path stroke="#f6deb0" stroke-width="4" d="'+path+'"/><path stroke="#333936" stroke-width="2" d="'+path+'"/></svg>';
}

export function createPrecision(parent,{sound,notify}){
  const d=document.createElement('dialog');
  d.id='modelPrecision';d.setAttribute('aria-label','精密鋪軌');
  d.innerHTML=`
    <div class="mpBar">
      <button id="mpExit" aria-label="返回模型桌"><svg viewBox="0 0 24 24"><path d="M20 12H4m7-7-7 7 7 7"/></svg></button>
      <div><strong>精密鋪軌</strong><small id="mpInfo"></small></div>
      ${button('List','零件單')}${button('View','斜看')}${button('Fit','全桌')}
    </div>
    <div class="mpStage">
      <canvas id="mpCanvas" aria-label="點亮著的接頭接軌，點已鋪軌道選取，雙指縮放"></canvas>
      <div id="mpGuide"><b id="mpGoal"></b><span id="mpHint"></span></div>
    </div>
    <div class="mpDeck">
      <div id="mpEdit">
        <div class="mpLine" id="mpTabs">${button('Straight','直軌')}${button('Curve','彎軌')}${button('Turnout','道岔')}${button('Planner','配軌')}${button('Preset','圖樣')}</div>
        <div class="mpLine" id="mpRack"></div>
        <div class="mpLine" id="mpSelection" hidden>${button('Discard','拆下這段')}${button('Switch','切換道岔')}${button('Done','取消選取')}</div>
        <div class="mpLine" id="mpActions">${button('Undo','復原')}${button('Rotate','反接')}${button('Add','接上')}${button('Drive','試車')}</div>
      </div>
      <div id="mpDrivePanel" hidden><div class="mpLine">${button('Park','收車')}<select id="mpCars" aria-label="試車編組輛數，含車頭"></select>${button('Ride','跟拍')}${button('Pause','暫停')}</div>
        <label for="mpSpeed"><span>速度</span><input type="range" id="mpSpeed" min="0" max="320" value="140" step="10"><output id="mpRate"></output></label>
      </div>
      <div id="mpStatus" role="status"></div>
    </div>
    <dialog id="mpBox" aria-labelledby="mpHeading"><div class="mpLine"><b id="mpHeading">零件單</b>${button('Dismiss','關閉')}</div>
      <div id="mpBody"></div>
    </dialog>`;
  parent.append(d);
  let board,fit,view,part,target,entry,orientation,plan,moving,lens,guide,paused,saved,history=[],radius=282;
  const info=()=>inspectGauge(board);
  const selected=()=>target?.id&&target.port==null&&board.pieces.find(p=>p.id===target.id);
  function save(){
    const code=encodeGauge(board);
    saved=false;
    try{
      if(code){
        localStorage.setItem(store,code);saved=true;
        if(fit)localStorage.setItem(fitKey,JSON.stringify({...fit,width:board.width,height:board.height}));
        else localStorage.removeItem(fitKey);
      }
    }catch{}
  }
  function snapshot(){return {code:encodeGauge(board),target,part,entry,orientation,guide,fit};}
  function commit(item){
    if(item.code)history.push(item);
    if(history.length>36)history.shift();
    save();sound('click');render();
  }
  function setup(next,tutorial,settings=null){
    fit=settings;board=next;entry=orientation=0;guide=tutorial;part='S248';
    target=info().open.find(p=>p.port===1)||null;
    if(guide)recommend();
  }
  function recommend(){
    const n=board.pieces.length;
    if(!guide||n>=OVAL_PARTS.length)return;
    part=OVAL_PARTS[n];radius=282;entry=0;
  }
  function options(){
    return target?.id?{target,port:entry}:{...target,angle:orientation,snap:18};
  }
  function choose(hit){
    if(moving)return;
    target=hit;entry=orientation=0;
    if(guide&&target?.id===board.pieces.at(-1)?.id&&target.port===1)recommend();
    render();
  }
  function setPart(id){part=id;entry=0;render();}
  function rack(){
    const t=PARTS[part],host=$('Rack');
    host.replaceChildren();
    for(const tab of ['Straight','Curve','Turnout'])$(tab).setAttribute('aria-pressed',String(tab.toLowerCase()===t.type));
    if(t.type==='curve'){
      const r=document.createElement('button');
      r.id='mpRadius';r.innerHTML='<small>半徑 ↻</small>R'+radius;
      r.onclick=()=>{radius=radius===249?282:radius===282?315:249;setPart(part.replace(/\d{3}/,radius));};
      host.append(r);
    }
    for(const p of Object.values(PARTS)){
      if(p.type!==t.type||p.type==='curve'&&p.radius!==radius)continue;
      const b=document.createElement('button');
      b.dataset.part=p.id;b.title=p.label;b.setAttribute('aria-pressed',String(part===p.id));
      b.innerHTML=partIcon(p.id)+(p.type==='straight'?p.length+' mm':p.type==='curve'?(p.degrees<0?'左':'右')+Math.abs(p.degrees)+'°':p.label);
      b.onclick=()=>setPart(p.id);
      host.append(b);
    }
  }
  function render(){
    const stats=info(),n=board.pieces.length,pick=selected(),hasEnd=!!target?.id&&target.port!=null;
    plan=target&&!pick?previewGauge(board,part,options()):null;
    $('Info').textContent=n+' 段 · '+(stats.closed?'已接通':stats.open.length+' 接頭');
    $('Undo').disabled=!history.length;
    $('Rack').hidden=!!pick;$('Selection').hidden=!pick;
    $('Switch').hidden=!pick||PARTS[pick.part].type!=='turnout';
    if(pick)$('Switch').textContent=pick.branch?'切往直線':'切往側線';
    $('Rotate').disabled=!target||!!pick||!!(hasEnd&&guide&&PARTS[part].type==='straight');
    $('Rotate').textContent=hasEnd?(entry===0?'反接':entry===1?'反接中':'側接中'):'轉 15°';
    $('Add').disabled=!plan?.ok;$('Add').textContent=hasEnd?'接上':'放置';
    $('Drive').disabled=n===0;
    $('Drive').classList.toggle('mpGold',!!stats.closed);
    $('Add').classList.toggle('mpGold',!stats.closed);
    $('Status').textContent=saved?'本機自動保存 · '+mm(board.width)+' × '+mm(board.height):'此瀏覽器無法保存，請先複製圖樣';
    const step=guide&&n<14&&hasEnd&&target.id===board.pieces.at(-1)?.id&&target.port===1&&entry===0&&OVAL_PARTS[n]===part;
    let goal=step?'第一圈　'+n+' / 14':pick?PARTS[pick.part].label:target?PARTS[part].label:stats.closed?'已接通 · 可以試車':'自由拼裝';
    let hint=step?'接上'+PARTS[OVAL_PARTS[n]].label+'，下一段會自動選好':pick?'拆下或點其他接頭繼續拼裝':stats.closed&&!target?'選試車看列車運行，點軌道可拆卸':hasEnd?'亮色是下一段，點接上固定':target?'選方向後放置，靠近接頭會自動吸附':'點接頭往外接，或點空地放一段新軌';
    if(guide&&!step&&target&&plan)hint='接上後改為自由拼裝，按復原可回教學';
    if(plan&&!plan.ok)hint=plan.reason;
    if(moving){
      const limit=gaugeCapacity(moving);
      goal=(moving.closed?'環線試車':'往返試車')+' · '+$('Cars').value+' 輛';
      hint='行駛路段 '+mm(moving.length)+' · '+(paused?'已暫停':'試車中');
      $('Info').textContent=mm(moving.length);
      $('Status').textContent=limit===1?'短軌限單輛，接長軌道可加掛':'點輛數換編組 · 最多 '+limit+' 輛含車頭';
    }
    $('Guide').hidden=stats.closed&&!target&&!moving;
    $('Goal').textContent=goal;$('Hint').textContent=hint;
    $('Guide').classList.toggle('mpBad',!!(plan&&!plan.ok&&!moving));
    $('Edit').hidden=!!moving;$('DrivePanel').hidden=!moving;
    if(!moving){rack();view.update(board,target,plan);}
  }
  $('Add').onclick=()=>{
    if(!plan?.ok)return;
    const prev=snapshot(),p=placeGauge(board,part,options());
    if(!p.ok)return render();
    if(guide&&(part!==OVAL_PARTS[board.pieces.length-1]||entry||target?.id!==board.pieces.at(-2)?.id||target.port!==1))guide=false;
    const open=info().open;
    target=open.find(x=>x.id===p.piece.id&&x.port===(entry?0:1))||open.find(x=>x.id===p.piece.id)||null;
    entry=0;recommend();commit(prev);
    if(prev.guide&&!guide)$('Hint').textContent='已切到自由拼裝 · 按復原可繼續第一圈';
  };
  $('Rotate').onclick=()=>{
    if(target?.id)entry=(entry+1)%(PARTS[part].type==='turnout'?3:2);
    else orientation=(orientation+15)%360;
    render();
  };
  $('Straight').onclick=()=>setPart('S248');
  $('Curve').onclick=()=>setPart('R'+radius+'-45');
  $('Turnout').onclick=()=>setPart('TR');
  $('Done').onclick=()=>choose(info().open.at(-1)||null);
  $('Discard').onclick=()=>{
    const prev=snapshot();
    removeGauge(board,target.id);guide=false;target=info().open.at(-1)||null;commit(prev);
  };
  $('Switch').onclick=()=>{const prev=snapshot();switchGauge(board,target.id);commit(prev);};
  $('Undo').onclick=()=>{
    const prev=history.pop();
    if(!prev)return;
    board=decodeGauge(prev.code);
    ({target,part,entry,orientation,guide,fit}=prev);
    if(PARTS[part].type==='curve')radius=PARTS[part].radius;
    save();render();
  };
  function camera(next){
    lens=next;view.camera(next);
    $('View').textContent=lens==='top'?'斜看':'俯瞰';
    $('Ride').setAttribute('aria-pressed',String(lens==='follow'));
  }
  $('View').onclick=()=>camera(lens==='top'?'orbit':'top');
  $('Fit').onclick=()=>{camera('top');view.fit();};
  $('Ride').onclick=()=>camera(lens==='follow'?'orbit':'follow');
  function run(){
    const speed=paused?0:Number($('Speed').value);
    $('Rate').textContent=speed+' mm/s';
    $('Pause').textContent=paused?'繼續':'暫停';
    view.run(moving,speed,Number($('Cars').value));
  }
  $('Cars').onchange=()=>{
    // Save a preferred test train separately. A shorter line may temporarily
    // reduce the actual number without rewriting the player's G1 blueprint.
    try{localStorage.setItem(preference,$('Cars').value);}catch{}
    sound('detent');run();render();
  };
  $('Speed').oninput=()=>{paused=false;run();render();};
  $('Pause').onclick=()=>{paused=!paused;if(!paused&&!Number($('Speed').value))$('Speed').value=140;run();render();};
  $('Park').onclick=()=>{view.run(null,0);moving=null;camera('top');render();};
  $('Drive').onclick=()=>{
    const from=target?.id?target:info().open[0];
    let path=gaugeRoute(board,from?{id:from.id,port:from.port??0}:undefined);
    const fallback=!gaugeCapacity(path);
    if(fallback){
      for(const t of [...info().open,...board.pieces]){
        const other=gaugeRoute(board,{id:t.id,port:t.port??0});
        if(other.length>path.length)path=other;
        if(gaugeCapacity(path))break;
      }
    }
    const limit=gaugeCapacity(path);
    if(!limit){
      $('Hint').textContent='先接出至少 '+mm(GAUGE_CAR_STEP+GAUGE_END)+' 的連續軌道，再從接頭試車。';return;
    }
    let preferred=3;
    try{preferred=Number(localStorage.getItem(preference))||3;}catch{}
    $('Cars').replaceChildren(...Array.from({length:limit},(_,i)=>new Option((i+1)+' 輛',i+1)));
    $('Cars').value=Math.min(limit,Number.isInteger(preferred)&&preferred>0?preferred:3);
    $('Cars').disabled=limit===1;
    moving=path;paused=false;
    if(!Number($('Speed').value))$('Speed').value=140;
    run();camera('follow');render();
    if(fallback)$('Hint').textContent='此接頭未通，改試主線 · '+mm(path.length);
  };
  function box(title){
    $('Heading').textContent=title;
    const body=$('Body');body.replaceChildren();
    $('Box').showModal();$('Box').scrollTop=0;
    return body;
  }
  function option(body,title,click){
    const b=document.createElement('button');
    b.textContent=title;b.onclick=click;body.append(b);return b;
  }
  $('Planner').onclick=()=>{
    const body=box('量桌配軌 · 試算');
    openPlanner(body,board,fit,(next,settings)=>{
      const prev=snapshot();
      setup(next,false,settings);$('Box').close();commit(prev);camera('top');view.fit();
    });
  };
  $('List').onclick=()=>{
    const body=box('零件單 · 9 mm 軌距'),stats=info();
    const total=board.pieces.reduce((s,p)=>s+PARTS[p.part].length,0);
    body.innerHTML='<p>主線軌長合計 '+mm(total)+' · '+(Number.isFinite(stats.minRadius)?'最小 R'+Math.round(stats.minRadius):'無彎道')+'</p><p>可填入每款持有數量，空白代表不限。</p>';
    option(body,'下載桌面圖與零件單 · SVG',()=>downloadSheet(board)).id='mpSheet';
    const form=document.createElement('form');
    for(const t of stats.bom){
      const label=document.createElement('label');
      label.textContent=PARTS[t.part].label+' × '+t.count;
      const input=document.createElement('input');
      Object.assign(input,{name:t.part,type:'number',min:String(t.count),max:'9999',value:t.stock??'',placeholder:'不限',inputMode:'numeric'});
      input.disabled=!!moving;
      input.addEventListener('invalid',()=>{
        const message='已用 '+t.count+' 段，至少填 '+t.count+'，或留空不限';
        $('Heading').textContent=message;
        label.classList.add('mpInvalid');
      });
      input.oninput=()=>{label.classList.remove('mpInvalid');$('Heading').textContent='零件單 · 9 mm 軌距';};
      label.append(input);form.append(label);
    }
    body.append(form);
    if(!moving)option(form,'套用庫存',()=>{}).className='mpGold';
    form.onsubmit=e=>{
      e.preventDefault();
      const prev=snapshot();
      board.stock=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v===''?null:Number(v)]));
      $('Box').close();commit(prev);
    };
  };
  $('Preset').onclick=()=>{
    const body=box('工作台圖樣');
    body.innerHTML='<p>選擇新的圖樣會替換工作台。可用「復原」回到上一步。</p>';
    for(const [label,make] of [['從第一段學接一圈',starterGauge],['完整環線 · 14 段',ovalGauge],['空白工作台',createGauge]]){
      option(body,label,()=>{
        const prev=snapshot();
        setup(make(),make===starterGauge);
        $('Box').close();commit(prev);camera('top');view.fit();
      });
    }
    const text=document.createElement('textarea');
    text.setAttribute('aria-label','圖樣代碼');text.placeholder='貼上朋友的 G1 圖樣代碼';
    body.append(text);
    option(body,'複製目前圖樣代碼',async()=>{
      text.value=encodeGauge(board);
      try{await navigator.clipboard.writeText(text.value);text.select();}catch{text.select();}
    });
    option(body,'載入貼上的圖樣',()=>{
      const next=decodeGauge(text.value.trim());
      if(!next){text.setCustomValidity('無法讀取，請確認圖樣代碼是否完整。');text.reportValidity();return;}
      const prev=snapshot();setup(next,false);$('Box').close();commit(prev);camera('top');view.fit();
    });
  };
  $('Dismiss').onclick=()=>$('Box').close();
  function close(){
    if(!d.open)return;
    if($('Box').open)$('Box').close();
    view?.dispose();view=null;d.close();
    parent.dispatchEvent(new Event('modelreturn'));
  }
  $('Exit').onclick=close;
  d.oncancel=e=>{if(e.target===d){e.preventDefault();close();}};
  d.onkeydown=e=>e.stopPropagation();
  function open(){
    if(d.open)return;
    let stored;
    try{stored=decodeGauge(localStorage.getItem(store));}catch{}
    const n=stored?.pieces.length;
    const tutorial=!stored||n>0&&n<14&&!inspectGauge(stored).closed&&stored.pieces.every((p,i)=>p.part===OVAL_PARTS[i]&&p.id===i+1);
    // G1 remains a physical layout. Remember the planning inputs locally
    // so reopening the fitting panel doesn't silently change a chosen radius.
    let settings;
    try{
      const f=JSON.parse(localStorage.getItem(fitKey));
      if(stored&&f&&f.width===stored.width&&f.height===stored.height&&
        Number.isInteger(f.margin)&&f.margin>=0&&f.margin<=200&&[0,249,282,315].includes(f.radius))
        settings={margin:f.margin,radius:f.radius};
    }catch{}
    setup(stored||starterGauge(),tutorial,settings);
    const canvas=$('Canvas').cloneNode(false);$('Canvas').replaceWith(canvas);
    history=[];moving=null;
    d.showModal();
    try{view=createGaugeView(canvas,{choose});camera('top');save();render();}
    catch(error){close();notify('無法開啟精密鋪軌，請重新整理再試。');console.error(error);}
  }
  return {open,close};
}
