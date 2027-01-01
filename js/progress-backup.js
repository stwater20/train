/* Local, portable progress only. The encrypted payload has a fixed format.
   Never import arbitrary origin storage, HTML, account data or settings. */
const encoder=new TextEncoder(), header=encoder.encode('TRAIN-SAVE/v1\n');
const limit=1024*1024,keys=['cabXP','cabRuns','cabStreak','cabAch','cabTours','cabStamps','cabFlags','cabEnvDone','cabDuties','cabPractice','cabPracticeSeries','cabDutyDays'];
// Match the route variants recorded by runBook. Replays, photos, map queries
// and the optional weather cache stay outside the portable progress set.
// Backups also open in the lobby, which does not load the island scenery.
// Only accept known journey IDs, and check the rolling stock for each trip.
const tripFleet=new Map();
for(const id of ['beimen','dulishan','jiaoliping','fenqihu','shizilu','erwanping','summit','zhaoping','shenmu','sunrise','mianyue','shuishan'])
  tripFleet.set('trip-'+id,TRAINS.alishan.map(t=>t.key));
for(const id of ['shenao','neiwan','jiji'])tripFleet.set('trip-'+id,['dr1000']);
for(const id of intercityTrips)tripFleet.set('trip-'+id,intercityFleet.map(t=>t.key));
for(const id of ['liujia','chengzhui','shalun','yilanHills','yilanCoast','yilanPlain','yilanLuodong','yilanSuao','northNanao','northHeping','northChongde','northHualien'])tripFleet.set('trip-'+id,['emu800']);
function validTrain(route,train){
  // The Pingxi template switches to an EMU on electrified journeys.
  if(route==='pingxi')return train==='dr1000';
  if(tripFleet.has(route))return tripFleet.get(route).includes(train);
  return ROUTE_KEYS.includes(route)&&TRAINS[route].some(t=>t.key===train);
}
function precisionRoute(key){
  const m=/^cabPrecision_((?:trip-)?[a-zA-Z0-9]+)(\+?)_([a-z]+)$/.exec(key);
  if(!m||(!ROUTE_KEYS.includes(m[1])&&!tripFleet.has(m[1]))||!Object.hasOwn(DIFFS,m[3]))return null;
  if(m[2]&&!['hualien','yamanote'].includes(m[1]))return null;
  return m[1];
}
const isRoute=s=>ROUTE_KEYS.includes(s)||tripFleet.has(s)||/^metro-[a-z0-9]+-[A-Za-z0-9_]+-[A-Za-z0-9_]+$/.test(s);
const allowed=k=>keys.includes(k)||!!precisionRoute(k)||k==='cabBest'||k.startsWith('cabBest_')&&isRoute(k.slice(8))||
  k.startsWith('cabTut_')&&isRoute(k.slice(7))||/^cab(?:Train|Env)Seen_[a-zA-Z0-9_-]{1,48}$/.test(k);
const requireValid=x=>{if(!x)throw Error('Invalid progress');};
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const integer=(n,max=1e10)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const dutyDay=n=>n>0&&integer(n,Math.floor((Date.now()+8*3600000)/86400000));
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
  if(key==='cabDutyDays')return Array.isArray(v)&&v.length<=366&&v.every((day,i)=>dutyDay(day)&&(!i||day>v[i-1]));
  const route=precisionRoute(key);
  if(route)return Array.isArray(v)&&v.length<=10&&v.every((r,i)=>
    record(r)&&Object.keys(r).length===4&&dutyDay(r.day)&&validTrain(route,r.train)&&
    integer(r.comfort,100)&&Number.isFinite(r.error)&&r.error>=0&&r.error<=15&&
    (!i||v[i-1].error<r.error||v[i-1].error===r.error&&v[i-1].comfort>=r.comfort));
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
  if(key==='cabPracticeSeries')return entries(v,(id,n)=>{
    const [line,train,diff,env,...more]=id.split('/');
    const route=line.replace(/\+$/,'');
    if(line.startsWith('metro-'))return !more.length&&isRoute(line)&&/^[a-z0-9]{1,24}$/.test(train)&&
      Object.hasOwn(DIFFS,diff)&&Object.hasOwn(ENVS,env)&&integer(n,3);
    return !more.length&&(route===line||['hualien','yamanote'].includes(route))&&
      validTrain(route,train)&&Object.hasOwn(DIFFS,diff)&&Object.hasOwn(ENVS,env)&&integer(n,3);
  });
  if(key==='cabPractice')return entries(v,(id,n)=>{
    const [route,train,diff,env,stop,...more]=id.split('/');
    if(more.length){
      const approach=route==='thsr'&&more[0]==='atc'&&Number(stop)>=3&&Number(stop)<=11||
        route==='shinkansen'&&/^atc-[123]$/.test(more[0])&&stop==='1';
      if(!approach||more.length!==1||!validTrain(route,train)||!ROUTES[route].envs.includes(env)||n>15)return false;
    }
    return isRoute(route)&&(!tripFleet.has(route)||validTrain(route,train))&&!!train&&/^[\w-]+$/.test(train)&&Object.hasOwn(DIFFS,diff)&&Object.hasOwn(ENVS,env)&&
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
    <p>${L('備份職級、解鎖、成就、紀念章、任務、成績、每日勤務完成日與個人停車榜。行車回放與攝影圖鑑縮圖只留在這台裝置，還原時也會保留。','Back up ranks, unlocks, achievements, stamps, missions, scores, daily duty dates and personal precision rankings. Replays and photo thumbnails stay on this device and survive a restore.','ランク、解放状況、実績、スタンプ、ミッション、成績、乗務達成日と個人の停止精度ランキングを保存します。運転記録の再生データと写真のサムネイルは端末に残り、復元時にも上書きされません。')}</p>
    <a class="guide-ref" href="${LANG_PATH[LANG]}privacy/" target="_blank" rel="noopener">${L('遊戲資料與隱私','Game data and privacy','ゲームデータとプライバシー')}</a>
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
        const summary=d=>{
          const ranks=Object.keys(d).reduce((n,k)=>n+(precisionRoute(k)?d[k].length:0),0);
          return xpNumber(d.cabXP||0)+' XP · '+(d.cabRuns||0)+L(' 班',' trips',' 乗務')+' · '+
            Object.keys(d.cabAch||{}).length+L(' 項成就',' badges',' 実績')+' · '+
            (d.cabDutyDays?.length||0)+L(' 天勤務',' duty days',' 乗務日')+' · '+ranks+L(' 筆停車榜紀錄',' precision entries',' 件の停止記録')+
            ' · '+Object.keys(d.cabPracticeSeries||{}).length+L(' 筆三連挑戰',' precision challenges',' 件の停車チャレンジ');
        };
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
