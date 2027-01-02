'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const API='https://rail-api.sectools.tw/status';
  const names={site:'網站與即時地圖',delay:'臺鐵車次動態',arrivals:'北捷進站看板',traDay:'臺鐵每日時刻表',thsrDay:'高鐵每日時刻表',tra:'臺鐵營運公告',thsr:'高鐵營運公告',trtc:'北捷營運公告'};
  const lang=document.documentElement.lang;
  const local=(zh,en,ja)=>lang==='en'?en:lang==='ja'?ja:zh;
  const operators={tra:local('臺鐵','TRA','台鉄'),thsr:local('台灣高鐵','THSR','台湾高速鉄道'),trtc:local('台北捷運','Taipei Metro','台北MRT')};
  const official={tra:'https://www.railway.gov.tw/',thsr:'https://www.thsrc.com.tw/',trtc:'https://www.metro.taipei/'};
  const summaryMinutes=5, noticeMinutes=60;
  const freshness={delay:5,arrivals:3,traDay:120,thsrDay:120,site:45};
  const labels={ok:'讀取正常',stale:'更新延遲',invalid:'格式異常',limit:'流量受限',down:'暫時無法讀取',empty:'暫無班次',unknown:'待更新'};
  const html=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const arrow='<i class="chevron" aria-hidden="true"></i>';
  const dt=t=>new Date(t+28800000).toISOString();
  const day=t=>dt(t).slice(0,10);
  const when=t=>t?dt(t).slice(5,16).replace('T',' ').replace('-','/'):'尚未取得';
  const recent={}, limit=new Map(), checking=new Set(), failedNotices=new Map();
  let rows={},checked=0,offline=false,tab='rail',busy=false,usage,cooldown=0,unlockTimer;
  const now=id=>rows[id]?.now;
  const availableAt=id=>Math.max(limit.get(id)||0,cooldown,now(id)?.retryUntil||0);
  const blocked=id=>availableAt(id)>Date.now();
  // Share only the retry time between tabs. TDX quotas are enforced on the server.
  const retryKey=id=>'rail.notice.retry.'+id;
  function rememberLimit(id,until) {
    if(until<=(limit.get(id)||0))return;
    limit.set(id,until);
    if(operators[id])try{localStorage.setItem(retryKey(id),String(until))}catch{}
  }
  function restoreLimit(id) {
    if(!operators[id])return;
    try{
      const until=Number(localStorage.getItem(retryKey(id)));
      if(Number.isFinite(until)&&until>Math.max(Date.now(),limit.get(id)||0))limit.set(id,until);
    }catch{}
  }
  Object.keys(operators).forEach(restoreLimit);
  window.addEventListener('storage',event=>{
    const id=Object.keys(operators).find(k=>event.key===retryKey(k));
    if(!id)return;
    restoreLimit(id);
    if(checked||offline)render();
  });
  const expires=(id,t)=>t+(freshness[id]||noticeMinutes)*60000;
  function state(id) {
    const s=now(id);
    if (!s?.at || (offline && !recent[id]) || Date.now()>=expires(id,s.at)) return 'unknown';
    if (s.state==='ok' && (id==='delay'||id==='arrivals') && (!s.timeAt||Date.now()>=expires(id,s.timeAt))) return 'stale';
    if (s.state==='ok' && id.endsWith('Day') && s.date!==day(Date.now())) return 'stale';
    return s.state;
  }
  const tone=s=>s==='ok'?'good':s==='down'?'bad':s==='unknown'||s==='empty'?'grey':'amber';
  const tag=(kind,text)=>'<span class="tag '+kind+'"><i></i>'+html(text)+'</span>';
  function railState(id) {
    if(state(id)!=='ok') return ['grey','待確認'];
    const s=now(id);
    if(s.notices?.length) return ['amber','營運公告'];
    return ['good',s.normal?'營運正常':'暫無公告'];
  }
  // The badge is about the operator's notices, independent of individual
  // trains. A long-running notice can have a much older publication time.
  function noticeReason(id) {
    const s=now(id), failed=blocked(id)&&failedNotices.get(id);
    if(failed)return noticeFailure(failed);
    if(offline && !recent[id]) return local('暫時連不上公告服務','Cannot reach the notice service','運行情報サービスに接続できません');
    if(!s?.at) return local('尚無公告查詢紀錄','Notices have not been checked yet','運行情報の確認履歴がありません');
    const minutes=Math.floor((Date.now()-s.at)/60000);
    if(minutes>=noticeMinutes){
      const days=minutes>=1440, n=Math.floor(minutes/(days?1440:60));
      return local('公告已 '+n+(days?' 天':' 小時')+'未查',
        'Last notice check '+n+(days?' d':' h')+' ago',
        '運行情報の最終確認は'+n+(days?'日':'時間')+'前');
    }
    return noticeFailure(s.state);
  }
  function noticeFailure(status) {
    if(status==='limit') return local('公告查詢次數受限','Notice checks are rate limited','運行情報の照会回数が制限されています');
    if(status==='invalid') return local('公告格式異常，無法判讀','Unexpected notice format','運行情報の形式を読み取れません');
    if(status==='stale') return local('公告資料更新延遲','Notice updates are delayed','運行情報の更新が遅れています');
    return local('暫時讀不到公告','Could not retrieve notices','運行情報を取得できません');
  }
  function noticeAction(id) {
    const until=availableAt(id), busy=checking.has(id), wait=until>Date.now();
    const time=wait?(day(until)===day(Date.now())?'':when(until).slice(0,5)+' ')+dt(until).slice(11,19):'';
    const label=busy?local('查詢中…','Checking…','照会中…'):
      wait?local('可再查時間','Retry at','再確認可能時刻'):local('立即查公告','Check now','今すぐ確認');
    const name=[label,operators[id],busy?'':time].join(' ').trim();
    return '<span class="notice-action" data-original><span class="notice-reason">'+html(noticeReason(id))+'</span>'+
      '<button type="button" class="notice-check" data-id="'+id+'" aria-label="'+name+'"'+
      (busy||wait?' disabled':'')+'>'+label+(!busy&&wait?'<span>'+time+'</span>':'')+'</button></span>';
  }
  function inspect(id,showButton=true) {
    const s=now(id);
    const disabled=id!=='site'&&blocked(id);
    const stale=state(id)==='unknown'&&s;
    const retry=showButton&&disabled?'<small data-original class="retry">'+local('可再查時間','Retry at','再照会可能時刻')+' '+when(availableAt(id))+':'+dt(availableAt(id)).slice(17,19)+'</small>':'';
    return '<div class="inspect"><span><b>'+names[id]+'</b> · '+(stale?'先前紀錄':labels[state(id)])+'<small>檢查 '+when(s?.at)+(s?.timeAt?'　來源 '+when(s.timeAt):'')+'</small>'+retry+'</span>'+
      (id==='site'||!showButton?'':'<button class="load" data-id="'+id+'" '+(disabled?'disabled':'')+'>'+(disabled?'稍後再查':'查最新')+'</button>')+'</div>';
  }
  const icon=(k)=>'<svg aria-hidden="true" class="train '+k+'" viewBox="0 0 38 38" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+
    (k==='thsr'?'<path d="M3 26h32M35 9H23Q17 9 8 19Q4 23 10 23H35M9 18h26M15 13h10l-3 3H11"/><path d="m9 29 5-3m7 3 5-3"/>':'<rect x="8" y="5" width="22" height="24" rx="'+(k==='tra'?6:10)+'"/><path d="M9 19h20m-15-9h10M11 33l4-4m12 4-4-4M13 24h2m8 0h2"/>'+(k==='tra'?'<path d="M19 10v9"/>':'<path d="M10 14h18"/>'))+'</svg>';
  function operator(id) {
    const s=now(id), d=now('delay'), m=now('arrivals');
    const [kind,text]=railState(id);
    const pending=kind==='grey';
    const reason=pending?noticeAction(id):'';
    let line=pending?'':'最近檢查 '+when(s.at);
    const notices=kind==='amber'?s.notices.map(x=>'<p class="advice">'+html(x)+'</p>').join(''):'';
    let info='',stamp='';
    const source={tra:'delay',trtc:'arrivals',thsr:'thsrDay'}[id];
    const feed=state(source);
    const reported=now(source)?.timeAt;
    if(id!=='thsr'&&reported){
      stamp=' <time data-original datetime="'+new Date(reported).toISOString()+'">'+
        (feed==='ok'?local('資料時間','As of','データ時刻'):local('上次回報','Last report','最終報告'))+' '+
        (day(reported)===day(Date.now())?when(reported).slice(-5):when(reported))+'</time>';
    }
    if(id==='tra') {
      if(state('delay')==='ok') {
        line=d.total+' 班有回報，'+d.late+' 班晚 3 分以上';
        info+='<h3>臺鐵誤點較多的車次</h3><p>'+d.major+' 班晚 10 分鐘以上，點車次可追蹤。</p>'+
          d.top.map(t=>'<a class="late" href="/live/#tra-'+encodeURIComponent(t.no)+'"><b>'+html(t.no)+' 次</b><span>'+html(t.station)+'</span><strong>晚 '+t.min+' 分</strong></a>').join('');
      } else line=feed==='empty'?local('暫無車次回報','No train reports','列車情報なし'):
        local('暫無最新誤點資料','Delay updates unavailable','最新の遅延情報なし');
      info+=inspect('delay');
    } else if(id==='trtc') {
      if(state('arrivals')==='ok') {
        const lines=Object.entries(m.counts);
        line=lines.length+' 條路線，'+m.total+' 筆進站預報';
        info+='<div class="lines">'+lines.map(([n,count])=>'<span>'+html(n)+' '+count+' 筆</span>').join('')+'</div>';
      } else line=feed==='empty'?local('暫無進站班次','No arrivals','到着予定なし'):
        local('暫無最新進站預報','Arrival updates unavailable','最新の到着予測なし');
      info+=inspect('arrivals');
    } else {
      info+='<p>高鐵提供全線公告與時刻表，無逐班即時誤點資料。</p>';
    }
    const action=id==='tra'&&feed==='ok'?['/delays/',local('查看全部誤點','All delays','遅延一覧')]:
      id==='trtc'?['/metro/',local('查捷運路線','Metro routes','地下鉄路線')]:
      ['/live/route/',local('查詢班次與票價','Timetables & fares','時刻・運賃検索')];
    const guide='<div class="guide">'+
      (feed!=='ok'||kind!=='good'?'<a class="jump" href="'+official[id]+'" data-original>'+local('至官網確認','Check operator website','公式サイトで確認')+'</a>':'')+
      '<a class="jump" href="'+action[0]+'">'+action[1]+'</a></div>';
    const alert=feed!=='ok'&&id!=='thsr';
    return '<details id="op-'+id+'"><summary>'+icon(id)+'<span class="name">'+operators[id]+'<small'+(alert?' class="unconfirmed" data-original':'')+'>'+reason+line+stamp+'</small></span>'+tag(kind,text)+arrow+'</summary><div class="inside">'+guide+notices+inspect(id,!pending)+info+'</div></details>';
  }
  function getDays(n) {
    const today=Date.now();
    return Array.from({length:n},(_,i)=>day(today-(n-1-i)*86400000));
  }
  function color(d){return !d?'none':d.issue?tone(d.issue):d.ok===d.n?'good':'grey'}
  function metric(d){
    return d?d.ok+' / '+d.n+' 次讀取正常'+(d.issue?' · '+labels[d.issue]:d.n>d.ok?' · 含空班次':''):'沒有檢查紀錄';
  }
  // 用量只讀狀態摘要。舊版服務沒有此欄時，不顯示估算值。
  const traffic=document.createElement('div'), quota=document.createElement('p');
  $('services').querySelector('.helper').before(traffic);
  quota.id='quota';quota.className='advice';quota.hidden=true;quota.setAttribute('role','status');quota.dataset.original='';
  $('overview').before(quota);
  const amount=n=>n.toLocaleString(lang,{maximumFractionDigits:4});
  const count=n=>Number.isFinite(n)&&n>=0;
  let trialBudget='';
  const budgetLabel=()=>local('本站月預算','Site monthly budget','当サイトの月間予算');
  function exhaustion(u) {
    const f=u.forecast, configured=count(f.budget)&&f.budget>0;
    const budget=configured?f.budget:Number(trialBudget);
    if(!configured&&!trialBudget)return local('輸入本月可用點數以試算。僅供本頁預覽。','Enter a point allowance to preview the date on this page.','試算するには今月の利用可能ポイントを入力してください。このページでのみ有効です。');
    if(!count(budget)||budget<=0)return local('請輸入正數。','Use a positive number.','正の数を入力してください。');
    const remaining=budget-u.month.points;
    if(remaining<=0)return local('本月估計已用完這筆預算。','Estimated usage has reached this budget.','今月はすでに予算に達した見込みです。');
    if(!count(f.projected)||!count(f.perDay)||f.perDay===0)
      return local('用量資料不足。','Not enough usage data.','使用量の記録が足りません。');
    if(f.projected<=budget)return local('照目前用量，預計可用到月底。','At this pace the budget should last through month-end.','現在のペースなら月末まで利用できる見込みです。');
    const date=configured?f.depletionDay:day(f.asOf+86400000*(remaining/f.perDay));
    if(!/^\d{4}-\d\d-\d\d$/.test(date))return '';
    return local('預計用完日期','Estimated depletion','予測消尽日')+' '+date;
  }
  function forecastView(u,paused) {
    const f=u.forecast;
    if(!f||!count(f.asOf)||day(f.asOf)!==u.day)return '';
    const points=v=>amount(v)+' '+local('點','pts','pt');
    const projection=count(f.projected)?points(f.projected):'—';
    const configured=count(f.budget)&&f.budget>0;
    const estimate=local('按本月日均用量推估，不足一天按一天計。','Based on this month’s daily average, counting at least one day.','今月の1日平均から推定します。1日未満は1日として計算します。');
    const partial=f.partial?local('本月只計入開始統計後的用量。','Only usage since tracking began is included.','今月の集計開始前の使用量は含まれません。'):'';
    const pace=f.saving&&!paused?local('已放慢部分資料更新，優先保留臺鐵誤點查詢。','Some feeds update less often to prioritize TRA delay reports.','台鉄の遅延情報を優先し、一部の更新頻度を抑えています。'):'';
    const configuredLabel=configured?budgetLabel()+' '+points(f.budget)+' · '+
      local('估計剩餘','Est. remaining','推定残高')+' '+points(Math.max(0,f.budget-u.month.points)):'';
    return `<div class="usage-forecast">
      <b>${local('預估月底用量','Projected month-end usage','月末の予測使用量')}　${projection}</b>
      ${configured?'<span>'+configuredLabel+'</span>':
        `<label>${local('試算月預算（點）','Try a monthly budget (pts)','月間予算の試算（pt）')}
          <input id="trial-budget" type="number" step="any" min="0" inputmode="decimal" autocomplete="off" value="${html(trialBudget)}" aria-describedby="trial-date">
        </label>`}
      <output id="trial-date" aria-live="polite">${html(exhaustion(u))}</output>
      <span>${[estimate,partial,pace].filter(Boolean).join(' ')}</span>
    </div>`;
  }
  traffic.addEventListener('input',e=>{
    if(e.target.id!=='trial-budget'||!usage?.forecast)return;
    trialBudget=e.target.value;
    $('trial-date').textContent=exhaustion(usage);
  });
  quota.innerHTML=local('TDX 查詢量已達上限，即時資料暫停更新。地圖先依時刻表推算列車位置，恢復後會自動更新。','TDX has reached its query limit, so live data is paused. The map estimates positions from the timetable until updates resume.','TDX の利用上限に達したため、運行データの更新を休止しています。地図は復旧まで時刻表から列車位置を推定します。')+
    ' <a href="https://sectools.tw/support" target="_blank" rel="noopener">'+local('小額贊助資料費用','Help fund the data','データ費用を少額で応援')+'</a>';
  function trafficView(u) {
    if (!u || u.day!==day(Date.now()) || ![u.today,u.month].every(p=>count(p?.points)&&count(p.calls)&&count(p.bytes))) return '';
    const paused=cooldown>Date.now();
    const saving=u.forecast?.saving;
    const mode=paused?local('已達上限','Limit reached','上限に達しました'):
      saving?local('節省用量','Saving data','節約中'):local('正常','Normal','通常');
    const units=local('點','pts','pt');
    const total=(p,title)=>`<span class="usage-total"><span>${title}</span><b>${amount(p.points)} ${units}</b></span>`;
    const title=local('TDX 查詢用量','TDX data usage','TDX データ使用量');
    const today=local('今天','Today','今日'), month=local('本月','Month','今月');
    const volume=n=>n<1000?n+' B':n<1e6?amount(Math.round(n/10)/100)+' kB':amount(Math.round(n/1e4)/100)+' MB';
    const cells=p=>`<td>${amount(p.calls)}</td><td>${volume(p.bytes)}</td>`;
    const row=(p,name)=>`<tr><th scope="row">${name}</th>${cells(p)}</tr>`;
    const extra={bus:local('公車','Buses','バス'),fare:local('票價','Fares','運賃'),other:local('其他','Other','その他')};
    const sources=Object.entries(u.today.bySource||{}).filter(([k,p])=>(Object.hasOwn(names,k)||Object.hasOwn(extra,k))&&
      count(p?.calls)&&p.calls&&count(p.bytes)).sort((a,b)=>b[1].calls-a[1].calls);
    const since=Number.isFinite(u.since)&&u.since>0&&u.since<=Date.now()+60000?
      local('統計起點','Tracking since','集計開始')+' '+dt(u.since).slice(0,16).replace('T',' ')+' UTC+8':'';
    const note=local('點數由本站查詢量估算，實際用量與餘額以 TDX 會員中心為準。','Points are estimated from this site’s requests. Check TDX for official usage and balance.','ポイントは当サイトの通信量に基づく推定値です。実際の使用量と残高は TDX 会員ページでご確認ください。');
    return `<details class="box" id="tdx-usage" data-original>
      <summary><span class="usage-heading"><b>${title}</b>${tag(paused||saving?'amber':'good',mode)}</span>
        ${total(u.today,today)}${total(u.month,month)}${arrow}</summary>
      <div class="usage-breakdown">${forecastView(u,paused)}<table>
        <thead><tr><th>${local('期間','Period','期間')}</th><th>${local('請求次數','Requests','リクエスト数')}</th><th>${local('傳輸量','Data','通信量')}</th></tr></thead>
        <tbody>${row(u.today,today)}${row(u.month,month)}</tbody>
        ${sources.length?'<tbody><tr><th colspan="3">'+local('今天各來源用量','Today by source','今日の内訳')+'</th></tr>'+
          sources.map(([k,p])=>'<tr><th scope="row">'+html(extra[k]||window.railLocale?.tr(names[k])||names[k])+'</th>'+cells(p)+'</tr>').join('')+'</tbody>':''}
      </table><p>${note}<span>${since}</span></p></div></details>`;
  }
  function source(id) {
    const s=state(id), d=rows[id]?.days||{}, dates=getDays(30);
    const points=dates.map(date=>d[date]).filter(Boolean);
    const total=points.reduce((a,b)=>a+b.n,0), ok=points.reduce((a,b)=>a+b.ok,0);
    const ratio=total?'近 30 天 '+(ok*100/total).toFixed(1)+'% · '+total+' 筆樣本':'近 30 天沒有樣本';
    const bars=dates.map((day,i)=>'<i class="'+color(d[day])+'" data-day="'+day+'"></i>').join('');
    const checks=id==='site' && now(id)?.checks ? '<div class="lines">'+[['home','首頁'],['map','即時地圖'],['net','路網檔案']].map(([k,label])=>'<span>'+label+' · '+(now(id).checks[k]?'正常':'未通過')+'</span>').join('')+'</div>' : '';
    return '<article data-source="'+id+'"><div class="service"><h3>'+names[id]+'</h3>'+tag(tone(s),labels[s])+'</div>'+
      '<div class="strip" role="slider" tabindex="0" aria-label="'+names[id]+'每日檢查" aria-valuemin="1" aria-valuemax="30" aria-valuenow="30">'+bars+'</div>'+
      '<div class="scale"><span>30 天</span><span>'+ratio+'</span><span>今天</span></div><p class="reading" hidden></p>'+checks+inspect(id)+'</article>';
  }
  function history() {
    const dates=getDays(+$('range').value).reverse();
    let count=0;
    const entries=dates.map(date=>{
      const list=Object.keys(names).filter(k=>rows[k]?.days?.[date]);
      if (!list.length) return '';
      count++;
      const issues=list.filter(k=>rows[k].days[date].issue);
      const alerts=list.filter(k=>rows[k].days[date].notice);
      const major=rows.delay?.days?.[date]?.major;
      const info=[alerts.length&&alerts.length+' 個系統有公告',major&&'曾有 '+major+' 班晚 10 分以上',issues.length&&issues.length+' 項資料異常'].filter(Boolean).join(' · ');
      return '<details id="day-'+date+'"><summary><span class="name">'+date.replaceAll('-',' / ')+'<small>'+ (info||'當日有 '+list.length+' 項服務紀錄')+'</small></span>'+arrow+'</summary><div class="inside">'+list.map(k=>{
        const d=rows[k].days[date];
        return '<div class="daily"><b>'+names[k]+'</b><span>'+metric(d)+'</span></div>'+(d.notice?'<p class="advice">'+html(d.notice)+'</p>':'');
      }).join('')+'</div></details>';
    }).join('');
    $('timeline').innerHTML=entries||'<p class="none">這段時間還沒有檢查紀錄。</p>';
    if(count===1) $('timeline').querySelector('details').open=true;
  }
  function render(){
    const expanded=[...document.querySelectorAll('details[open][id]')].map(n=>n.id);
    const focus=document.activeElement;
    const restore=focus?.dataset.id?focus.closest('section')?.id+' button[data-id="'+focus.dataset.id+'"]':null;
    const rail=Object.keys(operators).map(railState);
    const status=Object.keys(names).map(state);
    const unknown=rail.some(([k])=>k==='grey'), issues=rail.filter(([k])=>k==='amber').length;
    const faults=status.filter(k=>!['ok','empty','unknown'].includes(k)).length;
    let level,headline,sub;
    if (tab==='history') {
      level='grey';headline='最近 90 天的紀錄';sub='只列出有檢查紀錄的日期，點開可看各項結果。';
    } else if (tab==='services') {
      level=faults?'amber':status.every(k=>k==='ok')?'good':'grey';
      headline=faults?faults+' 項資料需要留意':level==='good'?'服務檢查正常':'部分服務等待更新';
      sub=status.filter(k=>k==='ok').length+' / '+status.length+' 項近期檢查正常。資料異常不代表列車停駛。';
    } else {
      level=issues?'amber':unknown?'grey':'good';
      headline=issues?issues+' 個系統有營運公告':unknown?local('營運公告待確認','Unconfirmed service notices','運行情報を確認中'):'目前沒有異常公告';
      const d=now('delay');
      sub=state('delay')==='ok'?'臺鐵 '+d.major+' 班晚 10 分鐘以上，資料時間 '+when(d.timeAt)+'。':
        offline?'仍可前往下方的官方網站。':'公告顯示全線狀況，個別車次仍可能誤點。';
    }
    const query=tab==='rail' && !offline && ['unknown','stale'].includes(state('delay')) && !blocked('delay')
      ? '<button class="quick" data-id="delay">查最新臺鐵誤點</button>' : '';
    $('overview').innerHTML='<div class="banner '+level+'"><div class="signal" aria-hidden="true"><i></i><i></i><i></i></div><div><strong>'+headline+'</strong><p>'+sub+'</p>'+query+'</div></div>';
    $('at').textContent=checked?'摘要讀取 '+when(checked)+' · 台灣時間':'暫時無法取得摘要';
    $('operators').innerHTML=Object.keys(operators).map(operator).join('');
    traffic.innerHTML=trafficView(usage);
    quota.hidden=cooldown<=Date.now();
    $('components').innerHTML=Object.keys(names).map(source).join('');
    history();
    for(const id of expanded) if($(id)) $(id).open=true;
    if (restore) document.querySelector('#'+restore)?.focus({preventScroll:true});
    if(focus?.id==='trial-budget'&&$('trial-budget')) $('trial-budget').focus({preventScroll:true});
    else if(focus?.closest('#tdx-usage')) $('tdx-usage')?.querySelector('summary').focus({preventScroll:true});
    clearTimeout(unlockTimer);
    // Expire reports locally even while the next five-minute network check is pending.
    const time=Date.now();
    const waits=[...limit.values(),cooldown].filter(t=>t>time);
    for(const id of Object.keys(names)){
      const s=now(id);
      if(!s)continue;
      if(s.retryUntil>time)waits.push(s.retryUntil);
      const until=expires(id,s.at);
      if(until>time)waits.push(until);
      if((id==='delay'||id==='arrivals')&&state(id)==='ok')waits.push(expires(id,s.timeAt));
    }
    if(waits.length) unlockTimer=setTimeout(render,Math.min(2147483647,Math.min(...waits)-Date.now()+1));
  }
  function change(){
    tab=['services','history'].includes(location.hash.slice(1))?location.hash.slice(1):'rail';
    for(const a of document.querySelectorAll('.parts a')){
      const current=a.hash==='#'+tab;
      if(current) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current');
      $(a.hash.slice(1)).hidden=!current;
    }
    if (checked||offline) render();
  }
  function showError(message){
    $('warning').textContent=message;
    $('warning').hidden=!message;
  }
  async function request(path){
    const r=await fetch(API+path,{signal:AbortSignal.timeout(13500)});
    if(!r.ok) {
      const data=await r.json().catch(()=>({}));
      throw Object.assign(new Error('unavailable'),{status:r.status,retryAfter:data?.retryAfter||Number(r.headers.get('Retry-After'))});
    }
    return r.json();
  }
  async function read(){
    if(busy)return;
    busy=true;
    $('refresh').disabled=true;
    try{
      const data=await request('');
      if (!data.rows?.site || !data.at) throw new Error('invalid summary');
      rows=data.rows; checked=data.at; offline=false; usage=data.usage;
      if(count(usage?.cooldownUntil))cooldown=usage.cooldownUntil;
      for (const [id,s] of Object.entries(recent)) if (rows[id] && s.at>(now(id)?.at||0)) rows[id].now=s;
      showError(data.missing?'部分歷史紀錄暫時無法讀取。':'');
    }catch{
      offline=true;usage=undefined;showError('暫時連不上狀態服務。請稍後重新整理，或直接查看下方的官方資訊。');
    }finally{busy=false;$('refresh').disabled=false;render()}
  }
  document.addEventListener('click',async e=>{
    const b=e.target.closest('button[data-id]');
    if(!b)return;
    const notice=b.classList.contains('notice-check');
    if(notice)e.preventDefault(); // Keep the disclosure in its current state.
    const id=b.dataset.id;
    const openDelays=b.classList.contains('quick');
    if(b.disabled||checking.has(id))return;
    restoreLimit(id);
    if(blocked(id)){render();return}
    checking.add(id);
    failedNotices.delete(id);
    rememberLimit(id,Date.now()+60000);
    b.disabled=true;
    b.textContent=local('查詢中…','Checking…','照会中…');
    if(notice)b.setAttribute('aria-label',b.textContent+' '+operators[id]);
    let retry;
    try{
      const s=await request('/'+id);
      retry=s.retryAfter;
      if(!s.at||!labels[s.state])throw new Error();
      recent[id]=s;
      (rows[id]||={days:{}}).now=s;
      if(!offline)showError('');
      if(!retry&&s.state==='limit')retry=120;
    } catch (e) {
      retry=e.retryAfter||retry;
      if(notice)failedNotices.set(id,e.status===429?'limit':'down');
      else showError(names[id]+'暫時查不到，稍後可重新查詢。');
    } finally {checking.delete(id)}
    if(count(retry))rememberLimit(id,Date.now()+retry*1000);
    render();
    if(notice && tab==='rail' && document.activeElement===document.body)
      $('op-'+id).querySelector('summary').focus({preventScroll:true});
    if (openDelays && tab==='rail') {
      $('op-tra').open=true;
      $('op-tra').scrollIntoView({block:'nearest'});
      $('op-tra').querySelector('summary').focus({preventScroll:true});
    }
  });
  function point(strip,i) {
    i=Math.max(0,Math.min(i,29));
    const item=strip.children[i],date=item.dataset.day,article=strip.closest('article');
    const output=article.querySelector('.reading');
    const d=rows[article.dataset.source]?.days[date];
    output.hidden=false;
    output.textContent=date+'　'+metric(d);
    strip.setAttribute('aria-valuenow',i+1);
    strip.setAttribute('aria-valuetext',output.textContent);
    strip.querySelector('.picked')?.classList.remove('picked');
    item.classList.add('picked');
  }
  const track=e=>{
    const strip=e.target.closest('.strip');
    if(!strip||e.type==='pointermove'&&e.pointerType!=='mouse')return;
    const r=strip.getBoundingClientRect();
    point(strip,Math.floor((e.clientX-r.left)/r.width*30));
  };
  $('components').addEventListener('click',track);
  $('components').addEventListener('pointermove',track);
  $('components').addEventListener('keydown',e=>{
    if(!e.target.matches('.strip')||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    e.preventDefault();
    const index=+e.target.getAttribute('aria-valuenow')-1;
    point(e.target,e.key==='Home'?0:e.key==='End'?29:index+(e.key==='ArrowRight'?1:-1));
  });
  document.querySelector('.parts').onclick=e=>{
    const link=e.target.closest('a');
    if(!link||e.metaKey||e.ctrlKey||e.shiftKey)return;
    e.preventDefault();
    if(location.hash!==link.hash) window.history.pushState(null,'',link.hash);
    change();
  };
  window.addEventListener('hashchange',change);
  $('range').onchange=history;
  $('refresh').onclick=read;
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-checked>120000)read()});
  setInterval(()=>{if(!document.hidden && navigator.onLine)read()},summaryMinutes*60000);
  change();read();
})();
