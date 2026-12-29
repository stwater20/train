/* Only station IDs + routing preferences. Re-plan on selection, so last trains,
   localised station names and any changed links always come from today's map. */
'use strict';
function routeShelf({prefix,heading,t,modes,label,restore,afterClear}){
  const el=(tag,cls,text)=>{
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(text)node.textContent=text;
    return node;
  };
  const action=(cls,title,run)=>{
    const b=el('button',cls);
    b.type='button';b.title=title;b.setAttribute('aria-label',title);b.onclick=run;
    return b;
  };
  const icon=(kind,on=false)=>{
    const node=document.createElementNS('http://www.w3.org/2000/svg','svg');
    node.setAttribute('viewBox','0 0 24 24');node.setAttribute('aria-hidden','true');
    const p=document.createElementNS(node.namespaceURI,'path');
    p.setAttribute('d',({
      keep:'M6 3h12v18l-6-4-6 4z',
      back:'M20 18v-4a6 6 0 0 0-6-6H4m5-5L4 8l5 5',
      close:'M6 6l12 12M18 6 6 18',
      time:'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v5l4 2'
    })[kind]);
    p.setAttribute('fill',on?'currentColor':'none');node.append(p);return node;
  };
  const recentKey=prefix+'Recent',savedKey=prefix+'SavedTrips';
  const defaultMode=Object.keys(modes)[0];
  let temporary=false;
  function read(key){
    try{
      const data=JSON.parse(localStorage.getItem(key));
      if(!Array.isArray(data))return [];
      return data.filter(r=>Array.isArray(r)&&typeof r[0]==='string'&&typeof r[1]==='string'&&
        r[0]!==r[1]&&label(r[0])&&label(r[1])).map(([a,b,m])=>[a,b,typeof m==='string'&&Object.hasOwn(modes,m)?m:defaultMode]);
    }catch{return [];}
  }
  function write(key,value){
    try{localStorage.setItem(key,JSON.stringify(value));}catch{temporary=true;}
  }
  const same=(a,b)=>a.every((v,i)=>v===b[i]);
  let recent=read(recentKey),saved=read(savedKey);
  const savedLabel=t('已收藏','Saved','保存済み'),saveLabel=t('收藏行程','Save trip','経路を保存');
  const title=t('我的行程','My trips','マイ経路');
  const trigger=action('shelf-launch',title,()=>{render();dialog.showModal();dialog.scrollTop=0;});
  trigger.setAttribute('aria-haspopup','dialog');
  heading.before(trigger);
  const dialog=el('dialog','route-shelf');
  dialog.setAttribute('aria-label',title);
  document.body.append(dialog);
  const close=action('shelf-close',t('關閉','Close','閉じる'),()=>dialog.close());
  close.append(icon('close'));
  const top=el('div','shelf-top');
  top.append(el('strong','',title),close);
  dialog.onclick=e=>{
    const r=dialog.getBoundingClientRect();
    if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close();
  };
  function refresh(){
    trigger.hidden=!(saved.length||recent.length);
    trigger.replaceChildren(icon(saved.length?'keep':'time',!!saved.length),title);
    for(const b of document.querySelectorAll('.shelf-save'))b.paint?.();
  }
  function saveButton(a,b,m,compact=false){
    const item=[a,b,m],button=action('shelf-save'+(compact?' compact':''),saveLabel,()=>{
      const removing=saved.some(r=>same(item,r));
      saved=removing?saved.filter(r=>!same(r,item)):[item,...saved];
      write(savedKey,saved);refresh();
      if(dialog.open){
        if(!saved.length&&!recent.length){dialog.close();return;}
        render();
        const replacement=[...dialog.querySelectorAll('.shelf-save')].find(x=>same(x.trip,item));
        (replacement||close).focus({preventScroll:true});
      }
    });
    button.trip=item;
    button.paint=()=>{
      const on=saved.some(r=>same(r,item));
      button.title=on?t('取消收藏','Remove from saved','保存を解除'):saveLabel;
      button.setAttribute('aria-label',button.title+' · '+label(a)+' → '+label(b));
      button.setAttribute('aria-pressed',String(on));
      button.replaceChildren(icon('keep',on));
      if(!compact)button.append(on?savedLabel:saveLabel);
    };
    button.paint();return button;
  }
  function render(){
    const list=el('div','shelf-body');
    const note=temporary?t('此瀏覽器無法儲存，僅保留到離開本頁。','Storage unavailable. Trips last until you leave this page.','保存できないため、このページを離れると消去されます。'):
      t('只存在這台裝置。點行程重新查詢，或直接查回程。','Saved on this device. Select a trip or look up the return journey.','この端末にのみ保存。経路を選んで再検索するか、帰りの経路を調べられます。');
    list.append(el('p','shelf-note',note));
    function section(rows,name,isRecent){
      if(!rows.length)return;
      const h=el('div','shelf-label');
      h.append(el('strong','',name));
      if(isRecent){
        const clear=action('shelf-clear',t('清除最近查詢','Clear recent searches','履歴を消去'),()=>{
          recent=[];write(recentKey,[]);afterClear?.();refresh();render();
          if(!saved.length)dialog.close();else close.focus();
        });
        clear.textContent=t('清除紀錄','Clear history','履歴を消去');h.append(clear);
      }
      list.append(h);
      for(const [a,b,m] of rows){
        const row=el('div','shelf-journey');
        const open=(x,y)=>{dialog.close();restore(x,y,m);};
        const trip=label(a)+' → '+label(b);
        const select=action('shelf-select',trip+' · '+modes[m],()=>open(a,b));
        select.append(el('b','',label(a)),el('b','',label(b)),el('small','',modes[m]));
        const back=action('shelf-return',t('查回程','Return trip','帰りを検索')+' · '+label(b)+' → '+label(a),()=>open(b,a));
        back.append(icon('back'),t('回程','Return','帰り'));
        row.append(select,back,saveButton(a,b,m,true));
        list.append(row);
      }
    }
    const other=recent.filter(r=>!saved.some(s=>same(s,r)));
    section(saved,savedLabel,recent.length&&!other.length);
    section(other,t('最近查詢','Recent searches','検索履歴'),true);
    dialog.replaceChildren(top,list);
  }
  refresh();
  window.addEventListener('storage',e=>{
    if(e.key!==savedKey&&e.key!==recentKey&&e.key!==null)return;
    saved=read(savedKey);recent=read(recentKey);refresh();
    if(dialog.open){
      if(trigger.hidden)dialog.close();
      else render();
    }
  });
  return {saveButton,remember(a,b,mode){
    const item=[a,b,mode];
    recent=[item,...recent.filter(r=>r[0]!==a||r[1]!==b)].slice(0,5);
    write(recentKey,recent);refresh();
  }};
}
