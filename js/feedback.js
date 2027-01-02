// Only the public release manifest is fetched. Drafts stay on this page until shared.
(() => {
  const form=document.getElementById('issue'), preview=document.getElementById('draft');
  const lang=document.documentElement.lang;
  const t=(zh,en,ja)=>lang==='en'?en:lang==='ja'?ja:zh;
  const status=form.querySelector('[role=status]');
  const field=n=>form.elements.namedItem(n);
  const requested=new URLSearchParams(location.search).get('route');
  const route=field('route');
  if(Array.from(route.options).some(o=>o.value===requested))route.value=requested;
  const names=['route','steps','actual','expected','version','device','quality'];
  // Coarse categories only. Never copy user-agent strings or arbitrary storage values.
  const touch=matchMedia('(pointer: coarse)').matches;
  const phone=navigator.userAgentData?.mobile || (touch && Math.min(screen.width,screen.height)<600);
  field('device').value=phone?t('手機','Phone','スマートフォン')
    :touch?t('平板','Tablet','タブレット'):t('電腦','Computer','パソコン');
  let style,light;
  try{
    style=localStorage.getItem('cabStyle');
    light=localStorage.getItem('railLightMode');
  }catch{}
  const look=style==='"block"'?t('方塊','Blocky','ブロック'):t('寫實','Realistic','リアル');
  const lighting=light==='eco'?t('省電','Eco','省電力'):light==='standard'?t('標準','Standard','標準')
    :light==='fine'?t('細緻','High','高精細'):t('自動','Auto','自動');
  field('quality').value=look+' · '+lighting;
  const version=field('version');
  let edited=false;
  version.addEventListener('input',()=>{edited=true});
  window.railRelease?.current.then(release=>{
    if(release && !edited && !version.value){
      version.value=release.version;
      draft();
    }
  });
  function draft(){
    status.textContent='';
    document.getElementById('copyIssue').textContent=t('複製回報','Copy report','内容をコピー');
    const group=route.selectedOptions[0].textContent;
    const title=`[${group}] ${field('title').value.trim()}`;
    const body=names.map(n=>{
      const input=field(n),value=n==='route'?group:input.value.trim();
      return value?'### '+input.labels[0].querySelector('span').textContent+'\n'+value:'';
    }).filter(Boolean).join('\n\n');
    preview.textContent=title+'\n\n'+body;
    return {title,body};
  }
  form.addEventListener('input',e=>{e.target.setCustomValidity('');draft()});
  form.addEventListener('submit',e=>{
    e.preventDefault();
    for(const name of ['title','steps','actual']){
      if(!field(name).value.trim()){
        field(name).setCustomValidity(t('請填寫內容','Enter a value','内容を入力してください'));
        field(name).reportValidity();return;
      }
    }
    const url='https://github.com/stwater20/train/issues/new?'+new URLSearchParams(draft());
    if(url.length>7500){
      status.textContent=t('網址太長，請複製回報後前往 GitHub 貼上。','Copy this long report and paste it on GitHub.','長文のためコピーしてGitHubに貼り付けてください。');
      const a=document.createElement('a');a.href='https://github.com/stwater20/train/issues/new';
      a.target='_blank';a.rel='noreferrer';a.textContent=' GitHub';status.append(a);return;
    }
    window.open(url,'_blank','noopener,noreferrer');
  });
  document.getElementById('copyIssue').onclick=async()=>{
    try{
      await navigator.clipboard.writeText(preview.textContent);
      document.getElementById('copyIssue').textContent=t('已複製','Copied','コピー済み');
    }catch{
      const range=document.createRange();range.selectNodeContents(preview);
      const selection=getSelection();selection.removeAllRanges();selection.addRange(range);
    }
  };
  draft();
})();
