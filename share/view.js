/* A ticket is a self-reported snapshot in a URL fragment. It is never a save file.
   Only load static reference data here, never the simulator or its profile code. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const lang = new URLSearchParams(location.search).get('lang');
  const language = ['en','ja'].includes(lang) ? lang : 'zh';
  const prefix = language === 'zh' ? '/' : '/'+language+'/';
  const albumURL = prefix+'?badges=all';
  const L = (zh,en,ja) => language === 'en' ? en : language === 'ja' ? ja : zh;
  const number = new Intl.NumberFormat('en-US');
  const routes = new Set(['hualien','pingxi','alishan','tamsui','airport','thsr',
    'enoden','keikyu','keiyo','haneda','chuo','yamanote','shinkansen']);
  const powers = [10,25,50,100,500,1000,10000];
  const stampLetters = ['S','A','B','C','D'];
  const copyLabel = L('複製連結','Copy link','リンクをコピー');
  const shared = L('玩家分享・未經驗證','Shared by a player · Unverified','プレイヤーの投稿・未検証');
  const generalTitle = L('鐵道紀念票','Rail keepsake','鉄道記念きっぷ');
  const homeLabel = L('回到遊戲首頁','Back to the game','ゲームのホームへ');
  const scene = key => '/art/'+key+'.webp';
  const text = (id,value) => { $(id).textContent=value; };
  const optional = (id,value) => { text(id,value || ''); $(id).hidden=!value; };
  function check(ok) { if(!ok) throw new Error('Invalid ticket'); }
  function label(value,max=100) {
    if(value==null)return '';
    check(typeof value==='string' && value.length<=max);
    // Avoid direction overrides, invisible controls and HTML-like labels.
    check(!/[<>\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/u.test(value));
    return value.trim();
  }
  function int(n,min,max) {
    check(Number.isSafeInteger(n) && n>=min && n<=max);
    return n;
  }
  function decode() {
    const raw=location.hash;
    check(raw.length<=8192 && /^#v1\.[A-Za-z0-9_-]+$/.test(raw));
    const bytes=atob(raw.slice(4).replaceAll('-','+').replaceAll('_','/'));
    const json=new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(bytes,c=>c.charCodeAt(0)));
    const t=JSON.parse(json);
    check(t && ['zero','run','badge'].includes(t.kind));
    const badges=t.badges??[];
    check(Array.isArray(badges) && badges.length<=3 && (t.kind!=='badge'||badges.length>0));
    const ids=new Set();
    const awards=badges.map(item=>{
      const id=label(item.id,48),name=label(item.name),desc=label(item.desc,180);
      check(/^[A-Za-z0-9_-]+$/.test(id) && name && !ids.has(id));
      ids.add(id);
      return {id,name,desc};
    });
    const result={kind:t.kind,line:label(t.line),from:label(t.from),to:label(t.to),train:label(t.train),awards};
    if(t.kind==='run'){
      check(stampLetters.includes(t.grade));
      result.grade=t.grade;
      result.score=int(t.score,-9999999,99999);
    }
    if(t.kind==='zero'){
      check(powers.includes(t.power));
      result.power=t.power;
    }
    if(t.kind==='zero'||t.speed!=null)result.speed=int(t.speed,0,10000000);
    if(t.kind==='zero'||t.time!=null)result.time=int(t.time,0,99999999999);
    if(t.meters!=null)result.meters=int(t.meters,0,999999999999);
    return {...result,...destination(t)};
  }
  function destination(t) {
    if(t.kind==='badge'&&!t.path&&!t.route)return {art:scene('hualien'),href:albumURL};
    const id=label(t.route),path=label(t.path,280);
    // Rebuild each URL from a known route and known options. Do not resolve
    // arbitrary paths or carry over referrers, tracking, or launch commands.
    if(path)check(/^\/(?:en\/|ja\/)?(?:[a-z]+|metro\/drive)\/(?:\?[\w=&%]+)?$/.test(path));
    const [base,query]=path.replace(/^\/(?:en\/|ja\/)?/,'').split('?');
    const args=new URLSearchParams(query),out=new URLSearchParams();
    const only=keys=>check([...args.keys()].every(k=>keys.includes(k)&&args.getAll(k).length===1));
    let key=base?base.slice(0,-1):id,art;
    const stock=branch=>{
      if(!args.has('train'))return;
      const pick=args.get('train');
      const fleet=['emu800','chukuang','e1000','emu3000','puyuma','taroko'];
      if(!branch)fleet.push('emu500','emu900');
      check(fleet.includes(pick));
      out.set('train',pick);
    };
    if(key==='metro/drive'){
      only(['line','start','end']);
      const line=args.get('line'),start=args.get('start'),end=args.get('end');
      check(Object.hasOwn(METRO.lines,line)&&start!==end &&
        METRO.lines[line].services.some(codes=>codes.includes(start)&&codes.includes(end)));
      check(!id||id==='metro-'+line+'-'+(start+'-'+end).replaceAll('/','_'));
      out.set('line',line);out.set('start',start);out.set('end',end);
      art='/art/metro.svg';
    }else{
      check(routes.has(key));
      art=scene(key);
      if(args.has('trip')){
        only(['trip','train']);
        const trip=ISLAND_DATA.find(x=>x.base===key&&x.id===args.get('trip'));
        check(trip&&(!id||id===key||id==='trip-'+trip.id));
        out.set('trip',trip.id);
        if(args.has('train')){ check(['coast','south','chishang','yilanWest'].includes(trip.id)); stock(true); }
        art=scene('taiwan/'+trip.id);
      }else{
        check(!id||id===key);
        if(key==='thsr'&&args.has('train')){
          only(['train']);
          const train=args.get('train');
          check(train==='t700'||train==='n700st');
          out.set('train',train);
          if(train==='n700st')art=scene(train);
        }else if(key==='hualien'){
          only(['extended','train']);
          if(args.has('extended')){
            check(args.get('extended')==='1');
            out.set('extended','1');
          }
          stock(false);
        }else if(key==='yamanote'&&args.has('extended')){
          only(['extended']);
          check(args.get('extended')==='1');
          out.set('extended','1');
        }else only([]);
      }
    }
    if(t.kind==='run'&&t.score>=0)out.set('vs',String(t.score)+t.grade);
    if(t.kind==='zero'){
      out.set('zero','1');
      if(t.endless===true)out.set('endless','1');
    }
    return {art,href:prefix+key+'/'+(out.size?'?'+out:'')};
  }
  function time(cs){
    const pad=n=>String(n).padStart(2,'0');
    return pad(Math.floor(cs/6000))+':'+pad(Math.floor(cs/100)%60)+'.'+pad(cs%100);
  }
  function child(parent,tag,value){
    const el=document.createElement(tag);
    if(value!=null)el.textContent=value;
    parent.append(el);
    return el;
  }
  function stat(name,value,unit){
    const item=child($('numbers'),'div');
    child(item,'dt',name);
    const amount=child(item,'dd',value);
    if(unit)child(amount,'small',' '+unit);
  }
  function mark(row,id){
    // railBadge only selects a built-in drawing by key. All player-supplied
    // names and descriptions are rendered separately as plain text.
    if(typeof railBadge==='function')row.insertAdjacentHTML('beforeend',railBadge({id},true,false));
  }
  function render(ticket){
    const {kind,line,from,to,train,awards,power,speed,grade,score,meters}=ticket;
    const zero=kind==='zero',run=kind==='run',badge=kind==='badge';
    const title=zero?L('零號列車紀念票','Train Zero ticket','零号列車記念券'):
      run?L('行車成績單','Driving record','運転成績票'):L('成就紀念票','Achievement ticket','実績記念券');
    const name=line||(badge?L('鐵道成就冊','Badge album','実績帳'):generalTitle);
    document.title=title+' | SecTools.tw';
    $('record').dataset.kind=kind;
    text('title',title);
    text('source',shared);
    text('service',zero?'TRAIN ZERO   /   00':run?'DRIVER’S TICKET':'BADGE COLLECTION');
    text('line',name);
    // A different ticket can be opened via a hash change on this page.
    $('badgeDisplay')?.remove();
    if(badge&&typeof railBadge==='function'){
      const display=child($('line').parentNode,'div');
      display.id='badgeDisplay';
      for(const award of awards)mark(display,award.id);
    }
    $('stops').hidden=!(from&&to);
    text('from',from);text('to',to);
    const distanceByTrain=run&&meters!=null&&speed!=null&&ticket.time!=null;
    optional('train',distanceByTrain?[train,number.format(meters/1000)+' km'].filter(Boolean).join(' · '):train);
    $('art').src=ticket.art;
    const seal=zero?'×'+power:run?grade:('0'+awards.length);
    text('stamp',seal);$('stamp').className=seal.length>=5?'small':seal.length>2?'medium':'';
    $('numbers').replaceChildren();
    if(run){
      stat(L('評價','Grade','評価'),grade);
      stat(L('得分','Score','得点'),number.format(score),L('分','pts','点'));
    }
    if(zero)stat(L('極速倍率','Speed boost','速度倍率'),'×'+number.format(power));
    if(!badge&&speed!=null)stat(L('最高時速','Top speed','最高速度'),number.format(speed),'km/h');
    if(!badge&&ticket.time!=null)stat(L('全程用時','Elapsed time','所要時間'),time(ticket.time));
    if(!badge&&meters!=null&&!distanceByTrain)stat(L('行駛里程','Distance','走行距離'),number.format(meters/1000),'km');
    $('numbers').hidden=!$('numbers').children.length;
    $('awards').replaceChildren();
    $('awards').hidden=!awards.length;
    $('awards').setAttribute('aria-label',L('成就','Achievements','実績'));
    for(const award of awards){
      const row=child($('awards'),'li');
      mark(row,award.id);
      const field=child(row,'div');
      child(field,'h3',award.name);
      if(award.desc)child(field,'p',award.desc);
    }
    text('series',zero?'ZERO · 00':run?'RUN · '+grade:'BADGE · 0'+awards.length);
    text('note',L('資料來自分享連結，開啟這張票不會更動你的遊戲進度。',
      'This ticket uses data from the link. Viewing it won’t change your game progress.',
      'リンク内の情報を表示しています。開いてもゲームの進行状況は変わりません。'));
    const challenge=ticket.href===albumURL?L('打開我的成就冊','Open my badge album','自分の実績帳を開く'):
      zero?L('挑戰零號列車','Drive Train Zero','零号列車に挑戦'):
      run&&score>=0?L('挑戰同一路線','Take the challenge','同じ路線に挑戦'):
      L('駕駛同一路線','Drive this route','この路線を運転');
    $('challenge').href=ticket.href;text('challenge',challenge);
    $('record').hidden=false;
  }
  function load(){
    $('record').hidden=$('invalid').hidden=$('fallback').hidden=true;
    $('home').hidden=false;
    $('link').value='';
    text('copyLabel',copyLabel);
    try { render(decode()); }
    catch {
      document.title=generalTitle+' | SecTools.tw';
      text('badTitle',L('無法讀取這張票','This ticket can’t be read','きっぷを読み込めません'));
      text('badText',L('請確認網址包含 #v1. 後的完整內容，或請朋友重新分享。','Check that the link includes everything after #v1. or ask your friend for a new link.','URL の #v1. 以降がすべて含まれているか確認するか、もう一度共有してもらってください。'));
      $('invalid').hidden=false;
    }
  }
  const localLink=code=>'/share/?lang='+code+location.hash;
  document.documentElement.lang=L('zh-Hant','en','ja');
  text('game',L('列車駕駛模擬器','Train Simulator','電車運転シミュレーター'));
  text('home',homeLabel);
  $('brand').href=$('home').href=prefix;
  $('locale').value=language;
  $('locale').setAttribute('aria-label',L('語言','Language','言語'));
  $('locale').onchange=()=>location.assign(localLink($('locale').value));
  $('link').onclick=()=>$('link').select();
  $('copy').onclick=async()=>{
    if($('record').hidden)return;
    const url=location.origin+localLink(language);
    try{
      await navigator.clipboard.writeText(url);
      if(url!==location.origin+localLink(language))return;
      $('fallback').hidden=true;
      text('copyLabel',L('已複製','Copied','コピーしました'));
    }catch{
      if(url!==location.origin+localLink(language))return;
      text('manual',L('請選取並複製以下連結','Select and copy this link','リンクを選択してコピーしてください'));
      $('fallback').hidden=false;
      $('link').value=url;$('link').focus();$('link').select();
    }
  };
  window.addEventListener('hashchange',load);
  load();
})();
