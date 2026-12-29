// A shelf is a view of cabAch. Looking at or sharing a badge never awards it.
'use strict';
const badgeAlbum=(()=>{
  const groups=[
    [L('乘務紀錄','On duty','乗務記録'),'grad firstDuty weekDuty runs10 runs30 rank3 rank5 garage streak3'],
    [L('台灣巡禮','Taiwan','台湾の旅'),'first pingxi zhushan tamsui airport thsr fengtian sunrise'],
    [L('日本巡禮','Japan','日本の旅'),'enoshima keiyo keikyu haneda yamanote chuo shinkansen komagome'],
    [L('零號列車','Train Zero','零号列車'),'zeroPass zeroSonic zeroCentury zeroKilo zeroFinale zeroOverride'],
    [L('駕駛技術','Driving skills','運転技術'),'perfect sniper perfect3 gradeS proS clean ontime horn century overtake redrun skip'],
    [L('探索與收藏','Discovery','探索と収集'),'stamps night rain allroutes proall sgold sall allweather stamproute goldenrun firstrun'],
    [L('沿線祕密','Secrets','沿線の秘密'),'']
  ];
  const series=new Map(groups.flatMap(([,ids],i)=>ids.split(' ').map(id=>[id,i])));
  const category=a=>series.get(a.id)??(a.hidden?6:5);
  const label=a=>groups[category(a)][0];
  const serial=a=>'Nº '+String(ACHS.indexOf(a)+1).padStart(2,'0');
  const date=a=>{
    const stamp=Number(ACH[a.id]);
    if(!Number.isFinite(stamp)||stamp<946684800000||stamp>Date.now()+86400000)return '';
    return new Date(stamp).toLocaleDateString(LANG==='zh'?'zh-TW':LANG,{year:'numeric',month:'short',day:'numeric'});
  };
  const title=a=>a.hidden&&!ACH[a.id]?L('隱藏成就','Secret','隠し実績'):a.name;
  function progress(a){
    if(ACH[a.id]||!a.prog||a.hidden)return '';
    const [n,max]=a.prog();
    if(!(max>0&&Number.isFinite(n)))return '';
    return `<span class="pin-progress"><progress max="${max}" value="${n}" aria-label="${title(a)}"></progress><small>${n}/${max}</small></span>`;
  }
  function pin(a,fresh=false){
    const earned=!!ACH[a.id];
    return `<button type="button" class="ach pin${earned?' on':''}${fresh?' new':''}" data-pin="${a.id}" aria-haspopup="dialog">
      <span class="pin-id">${serial(a)}</span>
      ${railBadge(a,earned,fresh)}<span class="an">${title(a)}</span>
      ${earned?`<small>${fresh?L('新取得','Just earned','新規獲得'):date(a)||L('已取得','Earned','獲得済み')}</small>`:progress(a)||`<small>${L('看解鎖條件','How to earn','獲得条件')}</small>`}
    </button>`;
  }
  function grid(ids){
    if(ids)return `<div class="achs pin-grid new-pins">${ACHS.filter(a=>ids.includes(a.id)).map(a=>pin(a,true)).join('')}</div>`;
    return groups.map(([heading],i)=>{
      const items=ACHS.filter(a=>category(a)===i);
      if(!items.length)return '';
      const count=items.filter(a=>ACH[a.id]).length;
      return `<section class="pin-shelf"><h3>${heading}<small>${count} / ${items.length}</small></h3>
        <div class="achs pin-grid">${items.map(a=>pin(a)).join('')}</div></section>`;
    }).join('');
  }
  function feature(){
    const have=ACHS.filter(a=>ACH[a.id]).sort((a,b)=>ACH[b.id]-ACH[a.id]);
    const last=have[0]||ACHS.find(a=>a.id==='grad');
    return `<button type="button" class="pin-latest" aria-haspopup="dialog" data-pin="${last.id}">
      ${railBadge(last,!!have.length,false)}
      <span><small>${have.length?L('最近取得','Latest badge','最近の実績'):L('第一枚勳章','Your first badge','最初の実績')}</small>
      <b>${last.name}</b><small>${have.length?date(last):last.desc}</small></span>
    </button>`;
  }
  function show(a){
    if(document.getElementById('pinDetail'))return;
    const dlg=document.createElement('dialog'),earned=!!ACH[a.id],secret=a.hidden&&!earned;
    dlg.id='pinDetail';dlg.setAttribute('aria-labelledby','pinName');
    const text=secret?L('這是隱藏成就。留意沿線風景和偶發事件，取得後會揭曉圖案。','Watch for surprises along the line. Earn this secret to reveal its design.','沿線の風景やイベントに注目しましょう。獲得後に絵柄が現れます。'):a.desc;
    dlg.innerHTML=`<div class="pin-portrait">
      <span>${label(a)}　/　${serial(a)}</span>
      <button type="button" aria-label="${L('關閉','Close','閉じる')}" autofocus>${SICON.close}</button>
      ${railBadge(a,earned,false)}
    </div><div class="pin-paper">
      <small>${earned?[L('已取得','Earned','獲得済み'),date(a)].filter(Boolean).join(' · '):L('解鎖條件','How to earn','獲得条件')}</small>
      <h2 id="pinName">${title(a)}</h2><p>${text}</p>${progress(a)}
      ${earned?`<button type="button" class="pin-share">${L('分享這枚勳章','Share this badge','この実績をシェア')}</button>`:''}
    </div>`;
    dlg.querySelector('button').onclick=()=>dlg.close();
    dlg.querySelector('.pin-share')?.addEventListener('click',()=>{dlg.close();showRailShare('badge',null,a.id);});
    dlg.addEventListener('keydown',e=>e.stopPropagation());
    dlg.onclose=()=>dlg.remove();
    dlg.onclick=e=>{if(e.target===dlg)dlg.close();};
    document.body.append(dlg);dlg.showModal();
  }
  document.addEventListener('click',e=>{
    const id=e.target.closest?.('[data-pin]')?.dataset.pin;
    if(id){const a=ACHS.find(a=>a.id===id);if(a)show(a);}
  });
  return {feature,grid};
})();
