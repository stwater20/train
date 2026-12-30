/* Photo editor. Only load thumbnails once the camera is open. */
'use strict';
const photoStickers=(()=>{
  // Numbering matches the two albums on /stickers/. The image captions stay in Traditional Chinese.
  const captions={
    d:'好喔 謝謝啦 收到！ 很不錯捏 早安 吃飯囉 辛苦了 晚安 出發囉 在路上 等我一下 慢慢來 我到了 幫你留位 路上小心 到家了 哈哈哈 蛤 拍謝啦 沒電了 加油！ 下班啦 抱一個 愛你',
    w:'收到，謝謝 沒問題 謝謝您 辛苦了 確認中 馬上處理 稍後回覆 已完成 麻煩您了 方便通話嗎？ 不好意思 請多指教 早安 一起加油 恭喜您 明天見'
  };

  // A route change can load a different document before the first photo.
  // Remove the query now so reloads and links copied from the game won't replay it.
  const key='railNextPhotoSticker';
  const valid=id=>/^(?:d(?:0[1-9]|1[0-9]|2[0-4])|w(?:0[1-9]|1[0-6]))$/.test(id);
  let localPick=null;
  const link=new URL(location.href);
  if(link.searchParams.has('sticker')){
    const id=link.searchParams.get('sticker');
    try{
      if(valid(id))sessionStorage.setItem(key,id);
      else sessionStorage.removeItem(key);
    }catch{if(valid(id))localPick=id;}
    link.searchParams.delete('sticker');
    try{history.replaceState(history.state,'',link);}catch{}
  }
  function pending(){
    let pick=localPick;
    try{pick=pick||sessionStorage.getItem(key);}catch{}
    return valid(pick)?pick:null;
  }

  function arrival(){
    const id=pending();
    if(!id)return '';
    const label=captions[id[0]].split(' ')[Number(id.slice(1))-1];
    return `<div class="photo-arrival">
      <img src="/art/stickers/${id}.webp" alt="${label}" lang="zh-Hant" width="60" height="52">
      <span>${L('貼圖已帶上車。駕駛時點相機或按 K 拍照。','Sticker on board! Tap the camera or press K while driving.','スタンプを選びました。運転中にカメラか K キーで撮影できます。')}</span>
    </div>`;
  }

  function mount(m,base,update,setLoading){
    const editor=document.createElement('section');
    editor.className='pm-editor';
    editor.setAttribute('aria-label',L('照片貼圖','Photo stickers','写真にスタンプ'));
    const corners=[
      L('右下','Bottom right','右下'),L('左下','Bottom left','左下'),
      L('左上','Top left','左上'),L('右上','Top right','右上')
    ];
    const position=L('換位置','Move','位置変更');
    editor.innerHTML=`
      <div class="pm-tools">
        <b>${L('加貼圖','Stickers','スタンプ')}</b>
        <div class="pm-sets">
          <button type="button" id="pmDaily" aria-pressed="true">${L('日常','Daily','日常')} 24</button>
          <button type="button" id="pmWork" aria-pressed="false">${L('職場','Work','仕事')} 16</button>
        </div>
        <div class="pm-adjust" hidden>
          <button type="button" id="pmPosition"></button>
          <button type="button" id="pmRemove">${L('移除','Remove','外す')}</button>
        </div>
      </div>
      <div class="pm-tray">
        <button type="button" class="pm-page" aria-label="${L('往左看貼圖','Previous stickers','前のスタンプ')}">‹</button>
        <div id="pmStickers"></div>
        <button type="button" class="pm-page" aria-label="${L('往右看貼圖','More stickers','次のスタンプ')}">›</button>
      </div>
      <p class="pm-note" role="status" hidden></p>`;
    m.querySelector('#pmImg').after(editor);
    const strip=editor.querySelector('#pmStickers'), move=editor.querySelector('#pmPosition');
    const actions=editor.querySelector('.pm-adjust'), note=editor.querySelector('.pm-note');
    const pages=editor.querySelectorAll('.pm-page'), tabs=editor.querySelectorAll('.pm-sets button');
    let current=null,corner=0,selection=0;
    const preview=m.querySelector('#pmImg'),plainAlt=preview.alt;
    function paint(button){
      const img=button?.querySelector('img');
      let frame=base;
      if(img){
        frame=document.createElement('canvas');
        frame.width=base.width; frame.height=base.height;
        const ctx=frame.getContext('2d');
        ctx.drawImage(base,0,0);
        // Keep the route, station, clock and credit in the bottom 130 px clear.
        const width=240,height=208;
        const x=corner===0||corner===3?frame.width-width-24:24;
        const y=corner<2?frame.height-height-130:24;
        ctx.drawImage(img,x,y,width,height);
      }
      current?.setAttribute('aria-pressed','false');
      current=button;
      current?.setAttribute('aria-pressed','true');
      actions.hidden=!current;
      move.textContent=position+' · '+corners[corner];
      preview.alt=img?plainAlt+' · '+img.alt+' · '+corners[corner]:plainAlt;
      note.hidden=true;
      const render=update(frame);
      setLoading(false);
      return render;
    }
    async function select(button){
      const id=++selection, img=button.querySelector('img');
      if(!img.complete || !img.naturalWidth){
        setLoading(true);
        img.loading='eager';
        if(img.complete&&!img.naturalWidth)img.src=img.src;
        note.textContent=L('貼圖載入中…','Loading sticker…','読み込み中…');
        note.hidden=false;
        try{await img.decode();}
        catch{
          if(id===selection&&m.isConnected){
            setLoading(false);
            note.textContent=L('這張貼圖載入失敗，請選另一張。','Sticker unavailable. Try another.','読み込めません。別のスタンプをお選びください。');
          }
          return;
        }
      }
      if(id===selection&&m.isConnected)return paint(button);
    }
    function syncPages(){
      pages[0].disabled=strip.scrollLeft<=1;
      pages[1].disabled=strip.scrollLeft+strip.clientWidth>=strip.scrollWidth-1;
    }
    function show(group){
      selection++;
      setLoading(false);
      note.hidden=true;
      tabs[0].setAttribute('aria-pressed',String(group==='d'));
      tabs[1].setAttribute('aria-pressed',String(group==='w'));
      for(const b of strip.children)b.hidden=!b.dataset.sticker.startsWith(group);
      strip.scrollLeft=0;
      syncPages();
    }
    for(const [group,words] of Object.entries(captions)){
      words.split(' ').forEach((caption,i)=>{
        const key=group+String(i+1).padStart(2,'0');
        const b=document.createElement('button'),img=new Image(240,208);
        b.type='button';b.dataset.sticker=key;b.title=caption;
        b.setAttribute('aria-pressed','false');
        img.alt=caption;img.lang='zh-Hant';img.loading='lazy';img.src='/art/stickers/'+key+'.webp';
        b.append(img);strip.append(b);
        b.onclick=()=>select(b);
      });
    }
    tabs[0].onclick=()=>show('d');
    tabs[1].onclick=()=>show('w');
    const pick=pending();
    localPick=null;
    try{sessionStorage.removeItem(key);}catch{}
    show(pick?.[0]||'d');
    let ready;
    if(pick){
      const chosen=strip.querySelector('[data-sticker="'+pick+'"]');
      const rect=chosen.getBoundingClientRect(),tray=strip.getBoundingClientRect();
      strip.scrollLeft+=rect.left-tray.left-(tray.width-rect.width)/2;
      syncPages();
      ready=select(chosen);
    }
    pages.forEach((b,i)=>b.onclick=()=>{strip.scrollLeft+=(i?1:-1)*Math.max(56,strip.clientWidth-64);});
    strip.addEventListener('scroll',syncPages,{passive:true});
    strip.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
      e.preventDefault();
      const list=[...strip.querySelectorAll('button:not([hidden])')];
      const next=e.key==='Home'?0:e.key==='End'?list.length-1:list.indexOf(e.target)+(e.key==='ArrowRight'?1:-1);
      list[(next+list.length)%list.length].focus();
    });
    move.onclick=()=>{selection++;corner=(corner+1)%4;paint(current);};
    editor.querySelector('#pmRemove').onclick=()=>{
      selection++;
      const prev=current;
      paint(null);
      (prev&&!prev.hidden?prev:editor.querySelector('.pm-sets [aria-pressed=true]')).focus({preventScroll:true});
    };
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(syncPages):null;
    observer?.observe(strip);
    function unmount(){
      observer?.disconnect();
      selection++;
      return current?.querySelector('img');
    }
    return {unmount,ready};
  }

  // Keep a temporary reaction at a windscreen edge and behind the HUD.
  function flash(img){
    if(!img||S.phase!=='run'||S.paused||S.film||S.replay||S.tut||S.express||S.coachHold||document.body.classList.contains('imm'))return;
    const stage=document.querySelector('.stage');
    if(!stage||stage.clientWidth<240||stage.clientHeight<150)return;
    const badge=img.cloneNode();
    badge.className='cab-sticker';badge.alt='';badge.loading='eager';
    badge.setAttribute('aria-hidden','true');
    stage.querySelector('.cab-sticker')?.remove();
    stage.insertBefore(badge,stage.querySelector('#fx').nextSibling);
    const overlaps=()=>{
      const box=badge.getBoundingClientRect();
      return [...stage.querySelectorAll('.hud,.ann,.fact,.toast:not([data-off]),.callcue,.tourcap,#seatBar,#doorChoice')].some(node=>{
        const r=node.getBoundingClientRect();
        return r.width&&r.height&&box.right>r.left&&box.left<r.right&&box.top<r.bottom&&box.bottom>r.top;
      });
    };
    if(overlaps())badge.classList.add('cab-sticker-left');
    if(overlaps()){badge.remove();return;}
    setTimeout(()=>badge.remove(),3000);
  }
  return {arrival,mount,flash};
})();
