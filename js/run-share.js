/* A public result is a snapshot. No save data, timestamps or player identity. */
'use strict';
(() => {
  const text=(value,n=100)=>Array.from(String(value??'').trim()).slice(0,n).join('');
  const label=(id)=>ACHS.find(a=>a.id===id&&ACH[id]);
  const badge=({id,name,desc})=>({id,name:text(name),desc:text(desc,180)});
  const number=n=>n.toLocaleString('en-US');
  const two=n=>String(n).padStart(2,'0');
  const clock=t=>two(Math.floor(t/6000))+':'+two(Math.floor(t/100)%60)+'.'+two(t%100);
  function result(kind,grade){
    if(kind==='badge')return {kind,badges:[]};
    if(S.phase!=='end'||S.tour||S.practice||S.liveLink||S.replay)return;
    const zero=kind==='zero';
    if(zero?(!S.express||(!S.endless&&S.pos<END)):(kind!=='run'||S.express||!/^[SABCD]$/.test(grade)))return;
    // Build the replay path from route configuration, never location.search
    // (which can contain challenges, campaign tags or a previous share).
    const url=new URL(shareUrl({},{replay:true}));
    const badges=lastNew.map(label).filter(a=>a&&!!a.zero===zero).slice(0,3).map(badge);
    return {kind,route:recordRoute,path:url.pathname+url.search,
      line:text(LINE_NAME+(zero&&S.endless?' · ∞'+S.laps+L(" 圈"," laps"," 周"):"")),from:text(stName(STATIONS[0])),to:text(stName(STATIONS.at(-1))),train:text(TRAIN.name),
      meters:Math.round(zero&&S.endless?S.laps*END+S.pos:END),time:Math.round(S.t*100),speed:Math.round((S.maxV||0)*3.6),
      ...(zero?{power:S.multiplier,...(S.endless?{endless:true}:{})}:{grade,score:Math.round(S.score)}),badges};
  }
  function publicURL(record){
    const bytes=new TextEncoder().encode(JSON.stringify(record));
    const token=btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
    return SITE_URL+'/share/?lang='+LANG+'#v1.'+token;
  }
  function node(parent,tag,cls,value){
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    if(value!==undefined)el.textContent=value;
    parent.append(el);
    return el;
  }
  function renderTicket(ticket,record){
    const zero=record.kind==='zero';
    const heading=node(ticket,'div','rs-top');
    node(heading,'b','',zero?L('零號列車','Train Zero','零号列車'):L('正式班次','Scored run','通常乗務'));
    node(heading,'strong','',zero?'×'+number(record.power):record.grade);
    node(ticket,'h3','',record.line);
    const route=node(ticket,'div','rs-route');
    node(route,'span','',record.from);
    node(route,'i').setAttribute('aria-hidden','true');
    node(route,'span','',record.to);
    node(ticket,'p','rs-model',record.train+' · '+(record.meters/1000).toFixed(2)+' km');
    const cells=node(ticket,'dl','rs-fields');
    function field(name,value,unit=''){
      const row=node(cells,'div');
      node(row,'dt','',name);
      const dd=node(row,'dd','',value);
      if(unit)node(dd,'small','',unit);
    }
    if(!zero)field(L('得分','Score','得点'),number(record.score));
    field(L('最高時速','Top speed','最高速度'),number(record.speed),'km/h');
    field(L('全程用時','Elapsed','所要時間'),clock(record.time));
    if(record.badges.length)node(ticket,'p','rs-earned',record.badges.map(a=>a.name).join(' · '));
  }
  window.showRailShare=(kind,grade,selected)=>{
    if(document.getElementById('runShare'))return;
    const record=result(kind,grade);
    if(!record)return;
    const picking=kind==='badge';
    const title=picking?L('分享我的成就','Share my badges','実績をシェア'):
      kind==='zero'?L('分享零號紀錄','Share Train Zero','零号列車の記録をシェア'):L('分享本班戰績','Share run result','乗務記録をシェア');
    const dialog=document.createElement('dialog');
    dialog.id='runShare';
    dialog.setAttribute('aria-labelledby','rsTitle');
    dialog.dataset.kind=kind;
    const head=node(dialog,'header');
    node(head,'h2','',title).id='rsTitle';
    const close=node(head,'button','rs-close','×');
    close.setAttribute('aria-label',L('關閉','Close','閉じる'));
    close.onclick=()=>dialog.close();
    const body=node(dialog,'section','rs-body');
    if(!picking)renderTicket(node(body,'article','rs-ticket'),record);
    const footer=node(dialog,'footer');
    const preview=node(footer,'a','rs-preview',L('預覽分享頁','Preview page','共有ページを見る'));
    preview.target='_blank';preview.rel='noopener noreferrer';
    const prompt=L('網址只包含畫面上的遊戲紀錄。取得連結的人都能查看。','Anyone with the link can view the game results shown here.','表示したゲーム記録はリンクを知る人が閲覧できます。');
    node(footer,'p','rs-note',picking?L('連結只包含你選的成就。','Only the selected badges are included.','選んだ実績だけを共有します。'):prompt);
    const manual=node(footer,'input','rs-manual');
    manual.hidden=true;manual.readOnly=true;
    manual.setAttribute('aria-label',L('分享網址','Share link','共有リンク'));
    const actions=node(footer,'div','rs-actions');
    const copy=node(actions,'button','rs-copy',L('複製網址','Copy link','リンクをコピー'));
    const native=node(actions,'button','rs-native',L('分享','Share','シェア'));
    native.hidden=typeof navigator.share!=='function';
    const status=node(footer,'div','rs-status');
    status.setAttribute('role','status');
    let url='';
    function update(){
      url=picking&&!record.badges.length?'':publicURL(record);
      status.textContent='';manual.hidden=true;manual.value=url;
      copy.disabled=native.disabled=!url;
      if(url)preview.href=url;else preview.removeAttribute('href');
      preview.setAttribute('aria-disabled',String(!url));
    }
    if(picking){
      const earned=ACHS.filter(a=>ACH[a.id]).sort((a,b)=>ACH[b.id]-ACH[a.id]);
      const hint=node(body,'div','rs-pick');
      node(hint,'b','',L('選擇已取得的成就','Choose earned badges','獲得済みの実績を選択'));
      const count=node(hint,'span','', '0 / 3');
      count.setAttribute('aria-live','polite');
      const choices=node(body,'div','rs-options');
      const buttons=earned.map(a=>{
        const control=node(choices,'button');
        control.dataset.earned=a.id;control.setAttribute('aria-pressed','false');
        control.insertAdjacentHTML('beforeend',railBadge(a,true,false));
        node(control,'b','',a.name);node(control,'small','',a.desc);
        control.onclick=()=>{
          const i=record.badges.findIndex(b=>b.id===a.id);
          if(i!==-1)record.badges.splice(i,1);
          else if(ACH[a.id]&&record.badges.length<3)record.badges.push(badge(a));
          count.textContent=record.badges.length+' / 3';
          for(const button of buttons){
            const on=record.badges.some(b=>b.id===button.dataset.earned);
            button.setAttribute('aria-pressed',String(on));
            button.disabled=!on&&record.badges.length>=3;
          }
          update();
        };
        return control;
      });
      buttons.find(b=>b.dataset.earned===selected)?.click();
    }
    update();
    copy.onclick=async()=>{
      const link=url;
      try{
        await navigator.clipboard.writeText(link);
        if(link===url)status.textContent=L('已複製網址','Link copied','コピーしました');
      }catch{
        if(link!==url)return;
        manual.hidden=false;manual.focus();manual.select();
        status.textContent=L('已選取網址，請手動複製。','Link selected. Copy it manually.','リンクを選択しました。手動でコピーしてください。');
      }
    };
    native.onclick=async()=>{
      try{await navigator.share({title,url});}
      catch(e){if(e.name!=='AbortError')status.textContent=L('無法開啟分享，請改用複製網址。','Sharing unavailable. Copy the link instead.','共有できません。リンクをコピーしてください。');}
    };
    // Escape closes just this dialog. Do not pass game shortcuts through to the cab.
    dialog.addEventListener('keydown',e=>e.stopPropagation());
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    document.body.append(dialog);
    dialog.showModal();
  };
})();
