'use strict';
(()=>{
  const $=id=>document.getElementById(id);
  const t=(zh,en,ja)=>({en,ja})[document.documentElement.lang]||zh;
  if($('stamp')){
    const shots=[...document.querySelectorAll('.windows figure')],buttons=[];
    const select=i=>{
      shots.forEach((shot,j)=>{
        shot.hidden=i!==j;
        buttons[j].setAttribute('aria-pressed',String(j===i));
      });
    };
    for(const [i,shot] of shots.entries()){
      const b=document.createElement('button');
      b.textContent=shot.querySelector('b').textContent;
      b.onclick=()=>select(i);
      buttons.push(b);document.querySelector('.choices').append(b);
    }
    select(0);
    const mark=$('stamp'),label=mark.textContent;
    mark.onclick=()=>{
      const stamped=document.body.classList.toggle('stamped');
      mark.setAttribute('aria-pressed',String(stamped));
      mark.textContent=stamped?t('00:00　月台 0 · 剪票完成','00:00   PLATFORM 0 · PUNCHED','00:00　0 番線 · 入鋏済み'):label;
    };
    return;
  }
  const cards=[...document.querySelectorAll('article')];
  const regions=[...document.querySelectorAll('[data-place]')];
  const search=$('search'),tag=$('tag');
  const intro=$('chat').textContent;
  const fold=s=>s.normalize('NFKC').toLowerCase().replaceAll('臺','台').replaceAll('灣','湾')
    .replaceAll('駅','站').replaceAll('橫','横').replaceAll('濱','浜').replaceAll('鐵','鉄')
    .replaceAll('壽','寿').replaceAll('弁当','便當').replaceAll('便当','便當').trim();
  const compact=s=>s.replace(/[\s‐‑-]+/g,'');
  const descriptions=cards.map(c=>compact(fold(c.dataset.words)));
  function terms(text){
    return fold(text)
      .replace(/(\p{L})\s*(?:火?[車车]站|站|驛)(?=$|\s)/gu,'$1')
      .replace(/([a-z])\s+sta(?:tion|\.)?(?=$|\s)/g,'$1')
      .split(/\s+/).map(compact).filter(Boolean);
  }
  const actions=document.createElement('div');
  actions.className='pick-actions';
  const again=document.createElement('button'),back=document.createElement('a');
  again.type='button';
  again.textContent=t('再抽一盒','Pick another','もう一つ選ぶ');
  back.href='#picks';
  back.textContent=t('調整篩選','Edit filters','条件を変更');
  actions.append(again,back);
  let region='all',last=null;
  function filter(){
    const q=search.value.trim(),words=terms(q);
    const filtered=region!=='all'||q!==''||tag.value!=='all';
    actions.remove();
    let count=0;
    for(const [i,c] of cards.entries()){
      c.hidden=(region!=='all'&&region!==c.dataset.region)||(tag.value!=='all'&&tag.value!==c.dataset.tag)
        ||!words.every(word=>descriptions[i].includes(word));
      if(!c.hidden)count++;
      c.classList.remove('chosen');
    }
    for(const b of regions)b.setAttribute('aria-pressed',String(region===b.dataset.place));
    $('pick').disabled=!count;
    $('count').textContent=count;
    $('chat').textContent=!count?$('empty').querySelector('p').textContent:intro;
    $('empty').hidden=!!count;
    $('reset').hidden=!filtered;
    if(!count)for(const link of $('empty').querySelectorAll('a')){
      const url=new URL(link.href);
      if(q)url.searchParams.set('q',q);
      else url.searchParams.delete('q');
      link.href=url.href;
    }
  }
  function update(){
    filter();
    const url=new URL(location.href);
    for(const [key,value] of [['q',search.value.trim()],['region',region],['tag',tag.value]]){
      if(value&&(key==='q'||value!=='all'))url.searchParams.set(key,value);
      else url.searchParams.delete(key);
    }
    if(url.href!==location.href)history.replaceState(history.state,'',url);
  }
  function restore(){
    const params=new URLSearchParams(location.search);
    search.value=(params.get('q')||'').slice(0,search.maxLength);
    region=regions.find(b=>b.dataset.place===params.get('region'))?.dataset.place||'all';
    tag.value=[...tag.options].find(o=>o.value===params.get('tag'))?.value||'all';
    filter();
  }
  for(const b of regions)b.onclick=()=>{region=b.dataset.place;update()};
  search.oninput=event=>{if(!event.isComposing)update()};
  search.addEventListener('compositionend',update);
  tag.onchange=update;
  $('reset').onclick=()=>{region='all';tag.value='all';search.value='';update();regions[0].focus()};
  $('pick').onclick=again.onclick=()=>{
    const visible=cards.filter(c=>!c.hidden);
    const candidates=visible.length>1?visible.filter(c=>c!==last):visible;
    if(!candidates.length)return;
    last?.classList.remove('chosen');
    last=candidates[Math.floor(Math.random()*candidates.length)];
    last.classList.add('chosen');
    again.hidden=visible.length<2;
    last.querySelector('.recipe').prepend(actions);
    const name=last.querySelector('h2').textContent;
    $('chat').textContent=t('今天就吃「'+name+'」吧！','My choice today is '+name+'!','今日は「'+name+'」にしよう！');
    last.tabIndex=-1;
    last.focus({preventScroll:true});
    last.scrollIntoView({block:'start'});
  };
  let taps=0;
  $('chef').onclick=()=>{
    const secrets=[
      t('排骨底下的飯，最值得留到最後一口！','Save the rice under the pork chop for last!','排骨の下のご飯は、最後のひと口に！'),
      t('我最喜歡靠海的窗邊。你呢？','I always take the seat by the sea. And you?','私のお気に入りは海側の席。あなたは？'),
      t('噓，零號月台的便當，要在午夜以前吃完喔。','Psst… finish your bento before midnight at platform zero.','内緒だよ。0番線のお弁当は日付が変わる前に食べてね。')];
    $('chat').textContent=secrets[taps++%secrets.length];
    if(taps%secrets.length===0){
      const a=document.createElement('a');
      a.href=$('other').href;
      a.textContent=t('前往零號月台','Find platform zero','0番線へ');
      $('chat').append(document.createElement('br'),a);
    }
  };
  window.addEventListener('popstate',restore);
  restore();
})();
