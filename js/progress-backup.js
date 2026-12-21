/* Local, portable progress only. The encrypted payload has a fixed format.
   Never import arbitrary origin storage, HTML, account data or settings. */
const encoder=new TextEncoder(), header=encoder.encode('TRAIN-SAVE/v1\n');
const limit=1024*1024,keys=['cabXP','cabRuns','cabStreak','cabAch','cabTours','cabStamps','cabFlags','cabEnvDone','cabDuties','cabPractice'];
const isRoute=s=>ROUTE_KEYS.includes(s)||/^metro-[a-z0-9]+-[A-Za-z0-9_]+-[A-Za-z0-9_]+$/.test(s);
const allowed=k=>keys.includes(k)||k==='cabBest'||k.startsWith('cabBest_')&&isRoute(k.slice(8))||
  k.startsWith('cabTut_')&&isRoute(k.slice(7))||/^cab(?:Train|Env)Seen_[a-zA-Z0-9_-]{1,48}$/.test(k);
const requireValid=x=>{if(!x)throw Error('Invalid progress');};
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const integer=(n,max=1e10)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const timestamp=n=>integer(n,8640000000000000);
const score=n=>Number.isSafeInteger(n)&&Math.abs(n)<=1e7;
function entries(o,valid){
  requireValid(record(o));
  for(const [key,v] of Object.entries(o)){
    requireValid(key.length<=150&&!Object.hasOwn(Object.prototype,key)&&key!=='prototype'&&valid(key,v));
  }
  return true;
}
function check(key,v){
  if(!allowed(key))return false;
  if(key==='cabXP'||key==='cabStreak'||key==='cabRuns')return integer(v);
  if(key.startsWith('cabTut_'))return v===1;
  if(key.includes('Seen_'))return v===true;
  if(key.startsWith('cabBest'))return record(v)&&Object.keys(v).length===3&&score(v.score)&&timestamp(v.at)&&['S','A','B','C','D'].includes(v.grade);
  if(key==='cabTours')return entries(v,(id,t)=>isRoute(id)&&timestamp(t));
  if(key==='cabAch')return entries(v,(id,t)=>ACHS.some(a=>a.id===id)&&timestamp(t));
  if(key==='cabStamps')return entries(v,(id,t)=>/^[\p{L}\p{N} .・·、（）()／\-]+$/u.test(id)&&timestamp(t));
  if(key==='cabFlags')return entries(v,(id,t)=>timestamp(t)&&(/^rank[2-5]$/.test(id)||
    /^(gradeA|pro|done|S)_/.test(id)&&isRoute(id.slice(id.indexOf('_')+1))));
  if(key==='cabEnvDone')return entries(v,(id,envs)=>isRoute(id)&&entries(envs,(k,value)=>Object.hasOwn(ENVS,k)&&value===1));
  if(key==='cabDuties')return entries(v,(id,result)=>{
    const [route,diff,job,...more]=id.split('/');
    return !more.length&&isRoute(route)&&Object.hasOwn(DIFFS,diff)&&jobKeys.includes(job)&&record(result)&&
      Object.keys(result).length===2&&score(result.score)&&integer(result.stars,3);
  });
  if(key==='cabPractice')return entries(v,(id,n)=>{
    const [route,train,diff,env,stop,...more]=id.split('/');
    return !more.length&&isRoute(route)&&!!train&&/^[\w-]+$/.test(train)&&Object.hasOwn(DIFFS,diff)&&Object.hasOwn(ENVS,env)&&
      /^[1-9]\d{0,2}$/.test(stop)&&Number.isFinite(n)&&n>=0&&n<1e5;
  });
  return false;
}
function storage(){
  return new Map(Object.keys(localStorage).filter(allowed).sort().map(k=>[k,localStorage.getItem(k)]));
}
function readProgress(){
  const d=Object.fromEntries([...storage()].map(([k,v])=>[k,JSON.parse(v)]));
  entries(d,check);
  return d;
}
// Keep exact previous strings for rollback, even if a write hits the browser quota.
function replaceProgress(data,before){
  entries(data,check);
  requireValid(JSON.stringify([...storage()])===before);
  const old=JSON.parse(before);
  try{
    for(const [k] of old)localStorage.removeItem(k);
    for(const [k,v] of Object.entries(data))localStorage.setItem(k,JSON.stringify(v));
  }catch(error){
    for(const k of Object.keys(data))localStorage.removeItem(k);
    for(const [k,v] of old)localStorage.setItem(k,v);
    throw error;
  }
}
async function derive(pass,salt){
  const material=await crypto.subtle.importKey('raw',encoder.encode(pass),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function pack(pass){
  const data=encoder.encode(JSON.stringify({created:Date.now(),progress:readProgress()}));
  requireValid(data.length+header.length+44<=limit);
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
  const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:header},await derive(pass,salt),data);
  return new Blob([header,salt,iv,cipher],{type:'application/octet-stream'});
}
async function unpack(file,pass){
  const offset=header.length;
  requireValid(file&&file.size<=limit&&file.size>offset+44);
  const bytes=new Uint8Array(await file.arrayBuffer());
  requireValid(header.every((n,i)=>bytes[i]===n));
  const salt=bytes.slice(offset,offset+16),iv=bytes.slice(offset+16,offset+28);
  const data=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:header},await derive(pass,salt),bytes.subarray(offset+28));
  const payload=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data));
  requireValid(record(payload)&&timestamp(payload.created)&&entries(payload.progress,check));
  return payload;
}
export function mount(panel,dialog){
  if(!window.crypto?.subtle){
    panel.textContent=L('請使用支援 Web Crypto 的瀏覽器及 HTTPS 連線。','Use HTTPS and a browser with Web Crypto.','HTTPS と Web Crypto 対応ブラウザが必要です。');return;
  }
  panel.innerHTML=`<div class="save-panel">
    <h3>${L('備份與還原','Back up and restore','バックアップと復元')}</h3>
    <p>${L('備份本機的職級、解鎖、成就、紀念章、任務及行車紀錄。在另一台裝置選取檔案，輸入原密碼即可還原。','Move ranks, unlocks, achievements, stamps, missions and scores to another device with an encrypted file and your password.','ランク、解放状況、実績、スタンプ、ミッション、乗務記録を暗号化したファイルで他の端末に移せます。')}</p>
    <p>${L('密碼只在此裝置使用，遺失無法找回。檔案不會上傳。','The file stays on this device. A lost password cannot be recovered.','ファイルは送信されません。パスワードを忘れると復元できません。')}</p>
    <label>${L('備份密碼（至少 10 個字元）','Backup password (10+ characters)','パスワード（10文字以上）')}<input class="save-pass" type="password" autocomplete="new-password" maxlength="128"></label>
    <label class="show-pass"><input type="checkbox"> ${L('顯示密碼','Show password','表示する')}</label>
    <button class="save-out" type="button">${L('下載加密備份','Download encrypted backup','暗号化して保存')}</button>
    <label class="save-file">${L('從備份還原','Restore a backup','バックアップを復元')}<input type="file" accept=".railpass,application/octet-stream"></label>
    <button type="button" class="save-in">${L('驗證並預覽','Verify and preview','検証して確認')}</button>
    <p role="status" class="save-status"></p>
    <div hidden class="verify-save">
      <p></p>
      <strong>${L('還原會取代本機進度。建議先下載目前的備份。','Restoring replaces local progress. Save a copy of your current progress first.','現在の記録を上書きします。先に現在のバックアップを保存してください。')}</strong>
      <button class="save-confirm" type="button">${L('確認取代並還原','Replace and restore','上書きして復元')}</button>
      <button class="save-cancel" type="button">${L('取消','Cancel','キャンセル')}</button>
    </div></div>`;
  const find=s=>panel.querySelector(s),pass=find('.save-pass'),file=find('[type=file]'),msg=find('.save-status'),preview=find('.verify-save');
  const controls=panel.querySelectorAll('input,button');
  let pending=null,before=null;
  const cancel=()=>{pending=null;before=null;preview.hidden=true;msg.textContent='';};
  file.onchange=pass.oninput=find('.save-cancel').onclick=cancel;
  find('[type=checkbox]').onchange=e=>pass.type=e.target.checked?'text':'password';
  async function act(save){
    cancel();
    if(pass.value.length<10||!pass.value.trim()){
      msg.textContent=L('請輸入至少 10 個字元的密碼。','Enter at least 10 characters.','10文字以上入力してください。');pass.focus();return;
    }
    if(!save&&!file.files.length){msg.textContent=L('請先選取 .railpass 備份。','Choose a .railpass file.','.railpass ファイルを選んでください。');return;}
    controls.forEach(x=>x.disabled=true);
    msg.textContent=L('處理中…','Working…','処理中…');
    try{
      if(save){
        const blob=await pack(pass.value);
        if(!dialog.open||!panel.isConnected)return;
        const a=document.createElement('a');
        a.href=URL.createObjectURL(blob);
        a.download='train-'+new Date().toISOString().slice(0,10)+'.railpass';
        a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
        msg.textContent=L('已建立加密備份，請確認下載完成並妥善保存。','Backup created. Check your downloads and keep the file safe.','バックアップを作成しました。保存先を確認してください。');
      }else{
        const result=await unpack(file.files[0],pass.value);
        if(!dialog.open||!panel.isConnected)return;
        pending=result.progress;
        before=JSON.stringify([...storage()]);
        const summary=d=>xpNumber(d.cabXP||0)+' XP · '+(d.cabRuns||0)+L(' 班',' trips',' 乗務')+' · '+Object.keys(d.cabAch||{}).length+L(' 項成就',' badges',' 実績');
        msg.textContent=L('驗證通過','Verified','検証済み')+' · '+new Date(result.created).toLocaleString();
        let local;
        try{local=summary(readProgress());}
        catch{local=L('本機紀錄格式有誤','Invalid local data','端末の記録は無効です');}
        preview.querySelector('p').textContent=L('目前　','Now    ','現在　')+local+'\n'+L('備份　','Backup    ','保存　')+summary(pending);
        preview.hidden=false;preview.scrollIntoView({block:'nearest'});
      }
    }catch{
      cancel();msg.textContent=save?L('無法建立備份，請檢查瀏覽器儲存權限和紀錄。','Check browser storage and progress data.','ブラウザの保存権限と記録をご確認ください。'):
        L('密碼不符、檔案受損或格式不支援。原進度未變更。','Wrong password, damaged file or unsupported format. No changes made.','パスワードまたはファイルが無効です。記録は変更していません。');
    }finally{controls.forEach(x=>x.disabled=false);}
  }
  find('.save-out').onclick=()=>act(true);
  find('.save-in').onclick=()=>act(false);
  find('.save-confirm').onclick=()=>{
    if(!pending||!dialog.open)return;
    try{replaceProgress(pending,before);location.reload();}
    catch{cancel();msg.textContent=L('進度已變更或儲存空間不足，請重新驗證。','Progress changed or storage is full. Verify again.','記録の変更または容量不足です。もう一度検証してください。');}
  };
  dialog.addEventListener('close',()=>{pass.value='';file.value='';cancel();},{once:true});
}
