/* The full catalogue is static. Load its compact cross-collection index on demand. */
(() => {
  'use strict';
  const get = id => document.getElementById(id);
  const form = get('finder'), query = get('stockQuery'), shelf = get('shelf'), kind = get('kind'), era = get('era');
  const browse = get('browse'), results = get('matches'), tray = get('tray'), dialog = get('comparison');
  const heading = results.querySelector('h2'), list = results.querySelector('div'), more = results.querySelector('button');
  const lang = document.documentElement.lang;
  const index = lang === 'en' ? 1 : lang === 'ja' ? 2 : 0;
  const t = (...choices) => choices[index], prefix = index ? '/' + lang : '';
  const base = prefix + '/trains/japan/';
  const initial = shelf.value;
  const favorites=window.railShelf;
  const filters = [get('pictures'),get('playable')];
  const toggle=get('filterToggle'), panel=get('filterPanel'), count=toggle.querySelector('span');
  function expand(open){
    panel.hidden=!open;
    toggle.setAttribute('aria-expanded',String(open));
  }
  toggle.onclick=()=>expand(panel.hidden);
  panel.addEventListener('keydown',event=>{
    if(event.key==='Escape'){ expand(false); toggle.focus(); }
  });
  const labels = [t('製造起年','Built from','製造開始'),t('開始營運','In service from','運用開始'),
    t('營運最高速','Top service speed','最高運転速度'),t('軌距','Gauge','軌間')];
  const names = s => Object.fromEntries([...s.options].map(o=>[o.value,o.textContent]));
  const groups = names(shelf), kinds = names(kind);
  const normalize = s => s.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f\s・．.‐–_\-]/gu,'')
    .replaceAll('鐵','鉄').replaceAll('電鐡','電鉄').replaceAll('國','国').replaceAll('號','号').replaceAll('臺','台');
  const node = (tag, text) => {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    return el;
  };
  const link = (text,url) => {
    const a=node('a',text); a.href=url; return a;
  };
  const button = (text,fn) => {
    const btn=node('button',text); btn.type='button'; btn.onclick=fn; return btn;
  };
  function rights([,by,source,license,licenseURL,title]){
    const details=node('details'), summary=node('summary'), credit=node('div'), terms=link(license,licenseURL);
    details.className='photo-rights';
    details.dataset.original='';
    const line=node('span',t('攝影','Photo','撮影')+' '+by+' · '), label=node('span',license);
    label.className='terms-name';
    line.append(label);
    summary.append(line);
    terms.rel='license';
    credit.append(link(title||t('原圖','Source','原典'),source),' · Wikimedia Commons',node('br'),terms,' · ',
      t('縮放並轉為 WebP','Resized and converted to WebP','縮小・WebP 変換'));
    details.append(summary,credit);
    return details;
  }
  function photo(p,ja) {
    const fig=node('figure'), a=link(null,p[2]), img=node('img'), cap=node('figcaption');
    img.src=p[0]; img.alt=ja; img.loading='lazy';
    a.append(img); cap.append(rights(p));
    fig.append(a,cap); return fig;
  }
  let request, data, selected=[], matches=[], shown=0, revision=0;
  async function load() {
    if(data) return data;
    if(!request) request=fetch('/trains/japan/stock.json?v=2026122210').then(r=>{
      if(!r.ok) throw new Error('stock');
      return r.json();
    }).then(rows=>rows.map(([id,g,ja,en,k,built,entered,speed,gauge,aliases,profiles,pic,game,builders])=>{
      const title=index===1 && en ? en : ja;
      return {id,g,ja,en,k,title,profiles,pic,game,builders,built,url:base+g+'/#v'+id,
        specs:[built,entered,speed && speed+' km/h',gauge && gauge+' mm'],
        text:normalize([ja,en,groups[g],g,kinds[k],k,aliases,...builders,...profiles.flatMap(p=>p[1])].join(' '))};
    }));
    try { data=await request; return data; }
    catch {
      request=null;
      results.hidden=false;
      heading.textContent=t('索引暫時讀不到，請重試或從分類瀏覽。','Index unavailable. Try again or browse by collection.','検索データを読み込めません。分類からもご覧いただけます。');
      list.replaceChildren(); more.hidden=true; browse.hidden=false;
      return null;
    }
  }
  function record(r){
    const el=node('article'), copy=node('div'), h=node('h3'), a=link(null,r.url), dl=node('dl');
    el.className='record';
    if(r.pic){el.classList.add('illustrated');el.append(photo(r.pic,r.ja));}
    a.append(node('b',r.title)); if(r.en)a.append(node('span',index===1?r.ja:r.en));
    h.append(a); copy.append(node('small',groups[r.g]+' · '+kinds[r.k]),h);
    r.specs.forEach((value,i)=>{
      if(!value)return;
      const cell=node('div'); cell.append(node('dt',labels[i]),node('dd',value)); dl.append(cell);
    });
    if(dl.children.length)copy.append(dl);
    if(r.builders.length){
      const makers=node('small',t('製造','Built by','製造')+'　'+r.builders.join('、'));
      makers.className='builder'; copy.append(makers);
    }
    const links=node('div'); links.className='record-links';
    for(const [path,names] of r.profiles)links.append(link(names[index],prefix+path));
    links.append(link(t('系列資料','Record','形式情報'),r.url));
    const btn=node('button',t('比較','Compare','比較'));
    btn.dataset.compare=r.id; links.append(btn); copy.append(links);
    el.append(copy); return el;
  }
  function showBatch(){
    const batch=matches.slice(shown,shown+24);
    list.append(...batch.map(record)); shown+=batch.length;
    more.hidden=shown>=matches.length;
    highlight();
  }
  function pressed(b){return b.getAttribute('aria-pressed')==='true';}
  async function search(){
    const token=++revision;
    const terms=query.value.trim().split(/\s+/u).map(normalize).filter(Boolean);
    const g=shelf.value, k=kind.value, decade=era.value, [pictures,game]=filters.map(pressed);
    const active=[g!==initial,k,decade,pictures,game].filter(Boolean).length;
    count.hidden=!active;
    count.textContent=String(active);
    const saved=favorites?.onlySaved();
    if(!saved&&!terms.length&&!pictures&&!game&&g===initial&&!k&&!decade){
      results.hidden=true; browse.hidden=false; list.replaceChildren(); return;
    }
    heading.textContent=t('查詢中…','Searching…','検索中…');
    results.hidden=false; browse.hidden=true; more.hidden=true;
    const rows=saved&&!favorites.count()?[]:await load(); if(!rows || token!==revision)return;
    matches=rows.filter(r=>(!saved||favorites.has(r.id))&&(!g||r.g===g)&&(!k||r.k===k)&&(!pictures||r.pic)&&(!game||r.game)
      &&(!decade || (r.built && (decade==='past' ? r.built<1950 : Math.floor(r.built/10)*10===Number(decade))))
      &&terms.every(w=>r.text.includes(w)));
    shown=0; list.replaceChildren();
    const n=matches.length;
    heading.textContent=saved&&!favorites.count()?t('尚未收藏車型。再按一次「我的收藏」回到圖鑑。','No saved trains yet. Tap Saved trains again to browse.','お気に入りはまだありません。もう一度押すと図鑑に戻ります。'):
      n?t('找到 '+n+' 筆',n===1?'1 match':n+' matches',n+'件'):
      t('沒有符合的車型，試試簡短的型號或重設條件。','No matches. Try a shorter model number or reset filters.','該当なし。形式名を短くするか、条件をリセットしてください。');
    showBatch();
  }
  function highlight(){
    for(const b of document.querySelectorAll('[data-compare]')){
      if(favorites&&!b.parentElement.querySelector('[data-save-model]')){
        favorites.attach(b.parentElement,b.dataset.compare,b.closest('article').querySelector('h3 b').textContent);
      }
      b.hidden=false;
      b.setAttribute('aria-pressed',String(selected.some(r=>r.id===b.dataset.compare)));
    }
  }
  function update(){
    highlight(); tray.replaceChildren(); tray.hidden=!selected.length;
    if(!selected.length)return;
    const clear=button(t('清除','Clear','クリア'),()=>{selected=[];update();});
    tray.append(node('span',selected.map(r=>r.title).join(' / ')));
    if(selected.length===1) tray.append(node('span',t('再選一款比較','Pick another train','もう1形式を選択')));
    else tray.append(button(t('比較','Compare','比較'),()=>compare(true)));
    tray.append(clear);
  }
  let previousHash='';
  function compare(setHash){
    const hash='#compare-'+selected.map(r=>r.id).join('-');
    if(setHash){
      previousHash=location.hash.startsWith('#compare-')?'':location.hash;
      history.replaceState(null,'',hash);
    }
    const title=node('h2',t('車型比較','Compare trains','車両比較'));
    title.id='comparisonTitle';
    const header=node('header'), table=node('table'), foot=node('footer');
    header.append(title,button(t('關閉','Close','閉じる'),()=>dialog.close()));
    const row=(name,values,key=false)=>{
      const tr=node('tr'); tr.append(node('th',name));
      for(const x of values){const td=node(key?'th':'td'); td.append(x||'—'); tr.append(td);}
      table.append(tr);
    };
    row(t('車型','Class','形式'),selected.map(r=>{
      const title=link(r.title,r.url);
      if(r.pic){
        const img=node('img');
        img.src=r.pic[0]; img.alt='';
        title.prepend(img);
      }
      return title;
    }),true);
    row(t('分類','Collection','分類'),selected.map(r=>groups[r.g]));
    row(t('車種','Type','車種'),selected.map(r=>kinds[r.k]));
    labels.forEach((label,i)=>row(label,selected.map(r=>String(r.specs[i]||'—'))));
    const credits=node('div');
    credits.className='compare-credits';
    selected.forEach(r=>{
      if(!r.pic)return;
      const item=rights(r.pic);
      item.querySelector('span').prepend(r.title+' · ');
      credits.append(item);
    });
    foot.append(button(t('分享比較','Share','共有'),()=>window.railShare(title.textContent,location.pathname+hash)),
      button(t('重新選擇','Start over','選び直す'),()=>{dialog.close();selected=[];update();}));
    dialog.replaceChildren(header,table,node('p',t('— 表示規格有差異或缺資料。','A dash means variable or unavailable data.','— は仕様差または資料不足です。')),credits,foot);
    if(!dialog.open)dialog.showModal();
  }
  dialog.onclose=()=>{
    if(location.hash.startsWith('#compare-')) history.replaceState(null,'',location.pathname+location.search+previousHash);
  };
  async function fromHash(){
    const m=location.hash.match(/^#compare-(\d+)-(\d+)$/);
    if(!m||m[1]===m[2])return;
    const rows=await load(); if(!rows)return;
    const pair=m.slice(1).map(id=>rows.find(r=>r.id===id));
    if(pair.every(Boolean)){selected=pair;update();compare(false);}
  }
  // A match on the current shelf links back to its server-rendered record.
  list.addEventListener('click',e=>{
    const a=e.target.closest('a');
    if(a && a.pathname===location.pathname && /^#v\d+$/.test(a.hash)){
      const target=get(a.hash.slice(1));
      if(!target)return;
      form.reset();results.hidden=true; browse.hidden=false;
      requestAnimationFrame(()=>target.scrollIntoView({block:'center'}));
    }
  });
  document.addEventListener('click',async e=>{
    const id=e.target.closest('[data-compare]')?.dataset.compare;
    if(!id)return;
    const rows=await load(), item=rows?.find(r=>r.id===id); if(!item)return;
    if(selected.includes(item))selected=selected.filter(r=>r!==item);
    else selected=[...selected.slice(-1),item];
    update(); if(selected.length===2)compare(true);
  });
  for(const b of filters)b.onclick=()=>{b.setAttribute('aria-pressed',String(!pressed(b)));search();};
  more.onclick=showBatch;
  form.oninput=search;
  form.onsubmit=e=>{e.preventDefault();expand(false);query.blur();search();};
  form.onreset=()=>{favorites?.reset();for(const b of filters)b.setAttribute('aria-pressed','false');setTimeout(search,0);};
  form.hidden=false;highlight();
  favorites?.listen(search);
  addEventListener('hashchange',fromHash);
  fromHash();
})();
