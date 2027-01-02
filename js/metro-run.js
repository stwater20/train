/* Loaded only on /metro/drive/. Never interpolate query text into game markup.
   A service is an ordered path through a line. Paths that need a transfer cannot be driven in one run. */
'use strict';
function metroRoute(base,search){
  const query=new URLSearchParams(search), id=query.get('line');
  const key=Object.hasOwn(METRO.lines,id)?id:'r', line=METRO.lines[key];
  const start=query.get('start'), end=query.get('end');
  const path=line.services.find(codes=>codes.includes(start)&&codes.includes(end)&&(line.loop||start!==end));
  const invalid=(id!==key||!path)&&(query.has('start')||query.has('end')||id!==key);
  const service=path||line.services[0];
  const a=path?path.indexOf(start):0, b=path?path.indexOf(end):line.loop?0:service.length-1;
  const ring=line.loop&&metroLoop(service,a,b,query.get('dir'));
  const forward=ring?ring.forward:a<b;
  const codes=ring?ring.codes():service.slice(Math.min(a,b),Math.max(a,b)+1);
  if(!ring&&!forward) codes.reverse();
  const light=['k','v','c'].includes(key), airport=key==='a';
  // Route data loads before TRAINS. Lengths are for a complete consist (m).
  // https://www.dorts.gov.taipei/News_toggle.aspx?PageSize=200&n=2A66A485FACB0D5B&page=1&sms=87415A8B9CE81B16
  // https://www.ntmetro.com.tw/basic/?node=10012
  // https://www.tymetro.com.tw/tymetro-new/tw/_pages/travel-guide/introduce.html
  const [cars,trainLen]=({
    br:[4,55.12],y:[4,68.4],lb:[2,35],a:[4,82],
    // CAF Urbos 3 · https://mtbu.kcg.gov.tw/FAQs/C004600?PageType=1&id=197ec037-d14b-460e-9c86-f1b677a76d93
    c:[5,34.16],v:[5,34.45],k:[5,34.45],r22a:[3,70.5],g03a:[3,70.5],
    sb:[4,72] // Planned line, approximate.
  })[key]||[6,141];
  // Y and LB both list an 80 km/h operating ceiling. Local restrictions still apply.
  // https://www.ntmetro.com.tw/basic/?node=10012
  const lineMax=light?50:airport?95:key==='br'||key==='sb'?70:80;
  // Use the same geometry for a segment in either direction, including partial trips.
  const curves=[], grades=[], limits=[];
  let pos=0;
  const interchanges=new Map();
  for(const [other,route] of Object.entries(METRO.lines)){
    if(key===other||route.planned) continue;
    for(const c of new Set(route.services.flat())){
      const [name]=METRO.stops[c];
      if(!interchanges.has(name)) interchanges.set(name,[]);
      interchanges.get(name).push(route.name);
    }
  }
  const layout=code=>metroDeckLayout(key,code,forward,metroLayout(key,code,line.tunnel.includes(code)));
  const stations=codes.map((code,i)=>{
    const [name,slug]=METRO.stops[code], section=layout(code), {underground}=section;
    let leg=0;
    if(i){
      const j=service.indexOf(forward?codes[i-1]:code);
      const seed=(j*7+line.badge.charCodeAt(0))%5;
      const shape=typeof metroAlignment==='function'&&metroAlignment(codes[i-1],code,Math.max(85,trainLen+34));
      const distance=shape?shape.distance:(light?410:airport?790:540)+seed*52;
      const dir=forward?1:-1, turn=(j%2?1:-1)*dir;
      const mid=pos+distance/2;
      const g=underground===layout(codes[i-1]).underground?turn*(3+seed):underground?-18:18;
      if(shape)for(const c of shape.curves)curves.push({s:pos+c.s,e:pos+c.e,k:c.k});
      else curves.push({s:mid-70,e:mid+70,k:turn*(.0012+seed*.00022)});
      if(key==='c'){
        // Only Love Pier is elevated. Approximate the ramps in both directions.
        if(code==='C11'||codes[i-1]==='C11'){
          const [lo,hi]=service[j]==='C10'?[.10,.43]:[.25,.75];
          const s=pos+distance*(forward?lo:1-hi),e=pos+distance*(forward?hi:1-lo);
          grades.push({s,e,g:(code==='C11'?7000:-7000)/(e-s)});
        }
        // Slow down on the sharper urban bends. These are game speed boards.
        for(const c of shape?.curves||[])if(Math.abs(c.k)>.0025)
          limits.push({s:pos+c.s,e:pos+c.e,v:Math.abs(c.k)>.004?25:35});
      }else{
        grades.push({s:mid-100,e:mid+100,g});
        if(seed===4) limits.push({s:mid-80,e:mid+70,v:lineMax-15});
      }
      pos+=distance;
      leg=Math.round(distance*3.6/lineMax+lineMax/3.6+12+(key==='c'?10:seed===4?6:0));
    }
    return {name,code,slug,en:METRO.aliases?name:code,ja:name,pos,leg,...section,
      note:METRO.notes[name],
      spot:line.planned?null:METRO.spots[name],transfer:interchanges.get(name)?.join('、')};
  });
  // New Taipei LRT uses 750 V DC overhead power. The Binhai/Shalun
  // junction just beyond V09 is battery-operated, not the entire surface line.
  // https://www.iot.gov.tw/uploads/asset/data/6619651f367376304acd4d1f/109-112-1431%E5%85%A8%E6%96%87.pdf#page=47
  // https://www.dorts.ntpc.gov.tw/documentary/video/0g4d6lNQm5Db?type=149&vid=BjeZYjWMmAwv
  const wireGaps=[];
  if(key==='v'){
    const junction=stations.find(st=>st.code==='V09');
    const branch=stations.find(st=>st.code==='V10'||st.code==='V28');
    if(junction&&branch){
      // Schematic distances measured from V09, mirrored for inbound trips.
      const dir=Math.sign(branch.pos-junction.pos);
      wireGaps.push([junction.pos+dir*95,junction.pos+dir*215].sort((a,b)=>a-b));
    }
  }
  const params=new URLSearchParams({line:key,start:codes[0],end:codes.at(-1)});
  if(ring)params.set('dir',ring.dir);
  const title=line.planned?L('規劃路段試駕','Planned line','計画区間'):L('捷運駕駛室','Metro cab','MRT運転台');
  const desc=ring?(forward?L('順行','Clockwise','時計回り'):L('逆行','Counterclockwise','反時計回り')):line.alias;
  return {...base,key:'metro-'+key+'-'+[codes[0],codes.at(-1)].join('-').replaceAll('/','_')+(ring?'-'+ring.dir:''),
    metro:key,forward,service,badge:line.badge,planned:line.planned,invalid,color:line.color,name:line.name,title,
    url:LANG_PATH[LANG]+'metro/drive/?'+params,desc,train:light?L('低地板輕軌','Low-floor tram','低床電車'):airport?L('機捷普通車','Airport local','空港線普通車'):L('捷運電聯車','Metro EMU','MRT電車'),
    cars,trainLen,lineMax,platLen:Math.max(85,trainLen+34),envs:['morning','dusk','night','rain'],
    thirdRail:!light,wireGaps,visElevate:true,stations,curves,grades,limits};
}

// The running rail is fixed at zero. Only approach tracks on the
// same side can join the through track without crossing the train.
function metroTrackOffset(s,stations,length,nominal){
  for(const st of stations){
    if(s<st.pos-length+21-140)break;
    if(s>st.pos+169)continue;
    const gap=Math.max(st.pos-length+21-s,s-st.pos-29,0);
    const t=Math.min(1,gap/140);
    return nominal+((st.returnX??nominal)-nominal)*(1-t*t*(3-2*t));
  }
  return nominal;
}
function metroReturnTrack(s){
  return metroTrackOffset(s,STATIONS,PL,-4.2);
}

function buildLightRailWires({T,M,fr,line,inst,S0,S1,RT,LOOP_LAT},gaps,route=ROUTE,branches=[]){
  if(route.metro==='c')return; // Onboard storage, charged at stops.
  // A shared centre pole keeps the outer platforms, shelters and parapets
  // clear. Both wires follow the rail profile, including the return track.
  const poles=[],feet=[],beams=[],hangers=[];
  const offset=s=>metroTrackOffset(s,route.stations,route.platLen,-LOOP_LAT);
  const contact=RT+5.29; // top of the light-rail collector in picture-train.js
  let start=S0;
  for(const [end,next] of [...gaps,[S1,S1]]){
    const tracks=[[],[]],bays=Math.ceil((end-start)/36);
    for(let i=0;i<=bays;i++){
      const s=start+(end-start)*i/bays;
      const far=offset(s),mid=far/2;
      // A portal clears an island and the short-turn track at Ankang.
      const spread=far< -4.25;
      for(const lat of spread?[far-2.86,2.86]:[mid]){
        poles.push({s,lat,h:(contact+.72)/2});
        feet.push({s,lat,h:.29});
      }
      beams.push({s,lat:mid,h:contact+.49,sx:(-far+(spread?6.05:.68))/(LOOP_LAT+.68)});
      for(const lat of [0,far])hangers.push({s,lat,h:contact+.245});
      for(const b of branches)if(b.s<s&&s<b.e&&b.reserved(s)>.5)
        hangers.push({s,lat:b.lat(s),h:contact+.245});
    }
    // End each contact wire exactly at its last support, including both
    // sides of the battery section. Do not interpolate across the gap.
    const samples=bays*12;
    for(let i=0;i<=samples;i++){
      const s=start+(end-start)*i/samples,f=fr(s);
      for(let j=0;j<2;j++){
        const x=j*offset(s);
        tracks[j].push(new T.Vector3(f.x+f.rx*x,f.y+contact,f.z+f.rz*x));
      }
    }
    for(const points of tracks)line(points).name='lrt-contact';
    for(const b of branches){
      const a=Math.max(start,b.s),z=Math.min(end,b.e);
      if(z<=a)continue;
      const extra=[],n=Math.ceil((z-a)/3);
      for(let i=0;i<=n;i++){
        const s=a+(z-a)*i/n,f=fr(s),x=b.lat(s);
        extra.push(new T.Vector3(f.x+f.rx*x,f.y+contact,f.z+f.rz*x));
      }
      line(extra).name='lrt-branch-contact';
    }
    start=next;
  }
  inst(new T.CylinderGeometry(.074,.106,contact+.72,8),M.mast,poles,{cast:true});
  inst(new T.BoxGeometry(.43,.58,.49),M.concrete,feet,{receive:true});
  inst(new T.BoxGeometry(LOOP_LAT+.68,.098,.094),M.post,beams,{cast:true});
  inst(new T.CylinderGeometry(.046,.046,.49,6),M.post,hangers);
}

function stationFeature(st){
  return `<a class="station-feature" href="${LANG_PATH[LANG]}metro/station/${st.slug}/#${ROUTE.metro}" target="_blank" rel="noopener">
    <img width="100" height="75" src="/art/stops/${st.spot.art}.svg" alt="">
    <span><small>${st.code}　${st.name}</small><b>${st.spot.title}</b><span>看本站介紹</span></span></a>`;
}

let metroTourLink=new URLSearchParams(globalThis.location?.search).get('view');
function showMetroLobby(){
  const first=STATIONS[0],last=STATIONS.at(-1), url=LANG_PATH[LANG]+'metro/'+ROUTE.metro+'/';
  const choices=(items,current)=>items.map(item=>'<option value="'+item.key+'"'+(item===current?' selected':'')+'>'+item.name+'</option>').join('');
  const loop=first.code===last.code;
  const count=STATIONS.length-Number(loop);
  const heading=first.name+(loop?L(' 環行一圈',' · Full loop','から一周'):L(' 至 ',' → ',' → ')+last.name);
  document.title=heading+'｜'+ROUTE.name+'・'+ROUTE.title;
  ov.scrollTop=0;
  ovCard.className='lobby metro-gate';
  ovCard.style.setProperty('--route',ROUTE.color);
  ovCard.innerHTML=`
    <nav class="platform">
      <div class="metro-brand"><a href="${LANG_PATH[LANG]}" aria-label="回首頁" style="width:34px">${trainLogo}</a>${lobbyVersion()}</div>
      <a href="${url}">${ROUTE.name}・${L('重選區間','Change section','区間を変更')}</a><a href="${LANG_PATH[LANG]}metro/">捷運導覽</a>${document.getElementById('metro-lang')?.innerHTML||''}</nav>
    <div class="gate-art"><div class="scene">${$(ROUTE.metro==='c'?'kaohsiung-scene':'metro-scene').innerHTML}</div><div class="platform">
      <div class="kicker">${ROUTE.name}　/　${ROUTE.desc}</div>
      <div class="heading"><b class="badge${METRO.lines[ROUTE.metro].dark?' dark':''}" style="--route:${ROUTE.color}">${ROUTE.badge}</b><h1>${heading}</h1></div>
      <p>${TRAIN.name} · ${count} ${L('站 · 模擬','stops · simulated','駅・ゲーム内')} ${(END/1000).toFixed(1)} km</p>
    </div></div>
    <main class="platform dispatch">
      ${ROUTE.invalid?'<p role="alert">找不到指定的直通區間，已改顯示預設班次。請確認或重選區間。</p>':''}
      ${challengeHTML()}
      <h2>發車設定</h2>
      <p>車門關妥即可起步。請依駕駛台的 ATP 速限行駛，顯示速度提高後再加速。</p>
      ${TRAIN.master?.percent?'<p>'+metroControls.note()+'</p>':''}
      <div><label>時段與天氣<select id="metroEnv">${choices(ROUTE.envs.map(k=>ENVS[k]),ENV)}</select></label>
      <label>難度<select id="metroDiff">${choices(Object.values(DIFFS),DIFF)}</select></label>
      <label>駕駛任務<select id="metroDuty"><option value="regular">各站停靠</option>
      ${jobKeys.map(k=>'<option value="'+k+'">'+serviceLabels[k]+'</option>').join('')}
      <option value="practice">終點站停車練習</option>
      <option value="trial">${trialTitle}</option></select></label></div>
      <section id="metroTrial" hidden></section>
      <div><button id="ovGo" class="action">開始駕駛</button>
      <button class="btn" id="ovRide">${liIcon('seat')}乘客視角</button><button class="btn" id="ovTour">${liIcon('tour')}自動駕駛</button>
      <button class="btn" id="ovPlatforms" aria-haspopup="dialog">${liIcon('camera')}${L('月台巡覽','Platform tour','ホーム見学')}</button>
      <button class="btn" id="ovHelp">${liIcon('help')}操作說明</button></div>
      <p class="ride-tip">${L('選「乘客視角」就能坐著搭車，途中可拖曳看四周或換座。','Choose Passenger view to sit down. Drag to look around or tap Swap to change sides.','「乗客視点」で着席。ドラッグで見回し、「席替え」で反対側に移れます。')} <a href="${LANG_PATH[LANG]}updates/scenery/#sit">${L('座位介紹','Seat guide','座席の案内')}</a></p>
      ${zeroTrain.button()}
      <p id="cabError" role="alert" hidden></p>
      ${vehicleLinks()}
      <details><summary>車輛性能　${TRAIN.name}</summary>
        <p>${specText(TRAIN)}</p>
        <p>${TRAIN.est?'此車型暫採同級車輛估算。':TRAIN.key==='c370'?'<a href="https://2427junction.com/taiwantaipeicarbt.html" target="_blank" rel="noopener">370 型車輛資料</a>':'<a href="'+railReport+'" target="_blank" rel="noopener">鐵道局車輛規格表 2-6</a>'}　高速牽引力、制動反應時間及路線坡度為模擬值。</p>
      </details>
      <details><summary>沿途停靠　${count} 站</summary><ol>${STATIONS.map(st=>'<li><a href="'+LANG_PATH[LANG]+'metro/station/'+st.slug+'/#'+ROUTE.metro+'"><small>'+st.code+'</small>'+st.name+'</a></li>').join('')}</ol></details>
      ${first.spot?stationFeature(first):''}
      <p>${ROUTE.planned?'基隆捷運尚未通車，規劃站名可能調整。':''}場景、時刻與站距為遊戲設定。</p>
    </main><footer class="platform"><a href="${LANG_PATH[LANG]}">列車駕駛模擬器</a><a href="${url}">查看完整站序</a><a class="site-credit" href="${stUrl('metro-drive')}" target="_blank" rel="noopener">SecTools.tw</a></footer>`;
  bindLobbyVersion(ovCard);
  const previewTrial=()=>{
    const preview=$('metroTrial');
    preview.hidden=$('metroDuty').value!=='trial';
    if(!preview.hidden)preview.innerHTML=trialCard();
  };
  $('metroEnv').onchange=e=>{setEnv(e.target.value);previewTrial();};
  $('metroDiff').onchange=e=>{setDiff(e.target.value);previewTrial();};
  $('metroDuty').onchange=previewTrial;
  $('ovGo').onclick=()=>$('metroDuty').value==='trial'?startTrial():startGame(false,{mode:$('metroDuty').value,stop:STATIONS.length-1});
  $('ovExpress').onclick=zeroTrain.open;
  $('ovRide').onclick=()=>startTour(true);
  $('ovTour').onclick=()=>startTour();
  $('ovPlatforms').onclick=()=>visitPlatforms();
  if(!ROUTE.invalid&&(metroTourLink==='levels'||metroTourLink==='gates')){
    const view=metroTourLink;
    metroTourLink=null;
    requestAnimationFrame(()=>visitPlatforms(view));
  }
  $('ovHelp').onclick=openHelp;
}

// An on-demand still view of the same scene. Keep the game on the title
// screen so station changes never step the timetable or record a trip.
async function visitPlatforms(view){
  if(loadingCab||(!R3&&!(await prepareCab())))return;
  if(R3.prepareView)await R3.prepareView();
  if(!R3||S.phase!=='title'||curOv!=='title'||$('platformTour'))return;
  const dlg=document.createElement('dialog');
  dlg.id='platformTour';
  const title=L('月台巡覽','Platform tour','ホーム見学');
  const views=[L('月台','Platform','ホーム'),L('列車','Train','列車'),L('壁畫','Mural','壁画'),L('候車','Gates','乗り場'),L('站體','Levels','構内')];
  dlg.setAttribute('aria-label',title);
  dlg.innerHTML=`<header><b>${ROUTE.name}　${ROUTE.planned?L('規劃路段','Planned line','計画区間'):title}</b>
    <small>${L('拖曳畫面環顧四周','Drag to look around','ドラッグで見回す')}</small>
    <button aria-label="${L('關閉','Close','閉じる')}" type="button">×</button></header>
    <div class="platform-scene">
      <canvas role="img"></canvas>
      <div class="platform-decks" hidden></div>
      <div class="platform-key" hidden></div>
    </div>
    <div class="platform-shots">${views.map((text,i)=>`<button type="button" data-shot="${i}">${text}</button>`).join('')}</div>
    <div class="platform-choose"><button type="button" aria-label="${L('上一站','Previous stop','前の駅')}">${liIcon('left')}</button>
    <select aria-label="${L('選擇車站','Station','駅を選択')}"></select>
    <button type="button" aria-label="${L('下一站','Next stop','次の駅')}">${liIcon('right')}</button></div>`;
  const pick=dlg.querySelector('.platform-choose select'), output=dlg.querySelector('canvas');
  const [prev,next]=dlg.querySelectorAll('.platform-choose button');
  const buttons=dlg.querySelectorAll('[data-shot]');
  STATIONS.forEach((st,i)=>pick.add(new Option(st.code+'　'+st.name,i)));
  const {renderer,scene}=R3,cam=new THREE.PerspectiveCamera(58,1,.075,14000);
  const img=output.getContext('2d',{alpha:false});
  const toolbar=dlg.querySelector('.platform-decks'), legend=dlg.querySelector('.platform-key');
  let shot=view==='levels'?4:view==='gates'?3:0,turn=0,pitch=0,drag,request,section,focus,bankIndex;
  function control(label,value,chosen,action){
    const button=document.createElement('button');
    button.type='button';button.textContent=label;
    button.setAttribute('aria-pressed',String(chosen));
    button.onclick=()=>{action(value);reset();update();};
    toolbar.append(button);
  }
  function update(){
    const st=STATIONS[pick.selectedIndex];
    toolbar.replaceChildren();legend.replaceChildren();
    toolbar.hidden=legend.hidden=true;
    if(shot===4){
      section??=metroSectionView(THREE,st);
      const {data,home}=section;
      if(data.length>1){
        toolbar.hidden=false;
        if(home.length>1)control(L('全站','All','全体'),null,!focus,x=>focus=x);
        for(const deck of data){
          const badges=new Set(metroSection(deck).edges.filter(e=>e.key).map(e=>METRO.lines[e.key].badge));
          const remote=deck.detached&&deck!==st.deck;
          control((remote?L('另棟 ','Link ','別棟 '):'')+deck.level+' · '+[...badges].join('/'),
            deck,focus===deck||(!focus&&home.length===1&&deck===st.deck),x=>focus=x);
        }
      }
      legend.hidden=false;
      for(const deck of focus?[focus]:home){
        const row=document.createElement('div');
        const tag=document.createElement('strong');
        tag.textContent=(deck.detached&&deck!==st.deck?L('另棟 ','Link ','別棟 '):'')+
          (deck.level||st.code)+(deck.level?.includes('*')?L(' 示意',' Est.',' 想定'):'');
        row.append(tag);
        const {rails,edges}=metroSection(deck);
        for(const bank of edges){
          if(!bank.key)continue;
          const {key,line,num,code,terminus,path,forward,express}=metroFaceService(st,bank);
          const badge=document.createElement('b');
          badge.style.backgroundColor=line.color;
          if(line.dark)badge.style.color='#192936';
          badge.textContent=line.badge+(num?' · '+num:'');
          const name=document.createElement('span');
          name.textContent=METRO.stops[terminus][1]===st.slug?L('終點','Arrival','終点'):METRO.stops[terminus][0];
          if(express)name.textContent=L('直達 ','Express ','快速 ')+name.textContent;
          // Every label opens the corresponding gate. Other floors may run
          // on another line or in the opposite direction. Choose the short
          // two-stop service that really uses this edge.
          const link=document.createElement('a');
          link.append(badge,name);
          const at=path.indexOf(code),step=forward?1:-1;
          const adjacent=line.loop?terminus:path[at+step];
          const params=new URLSearchParams({line:key,start:adjacent?code:path[at-step],end:adjacent||code,
            view:'gates',station:code,edge:bank.index});
          link.href=LANG_PATH[LANG]+'metro/drive/?'+params;
          link.title=L('前往月台','Visit platform','ホームへ');
          if(deck===st.deck)link.onclick=e=>{
            if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
            e.preventDefault();shot=3;bankIndex=bank.index;update();reset();
          };
          row.append(link);
        }
        const passing=rails.filter(x=>!edges.some(e=>e.x===x)).length;
        if(passing){
          const note=document.createElement('span');
          note.textContent='＋ '+passing+L(' 股通過線',' through tracks',' 通過線');row.append(note);
        }
        legend.append(row);
      }
    }else if(shot===3&&st.decks.length){
      toolbar.hidden=false;
      for(const [i,bank] of st.banks.entries()){
        if(!bank.key)continue;
        const {line,num,terminus,express}=metroFaceService(st,bank);
        const label=line.badge+(num?' · '+num:'')+' '+(express?L('直達 ','Express ','快速 '):'')+METRO.stops[terminus][0];
        control(label,i,bankIndex===i,k=>bankIndex=k);
      }
    }
    const selected=toolbar.querySelector('[aria-pressed=true]');
    toolbar.scrollLeft=selected?selected.offsetLeft+(selected.offsetWidth-toolbar.clientWidth)/2:0;
    legend.scrollLeft=0;
  }
  function point(s,x,h){
    const f=fr(s);
    return new THREE.Vector3(f.x+f.rx*x,f.y+PT+h,f.z+f.rz*x);
  }
  function draw(){
    request=0;
    if(!dlg.open)return;
    const i=pick.selectedIndex,st=STATIONS[i];
    const {bay,light,seed,height}=metroArchitecture(st,i);
    buttons.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===shot)));
    output.setAttribute('aria-label',st.name+' · '+views[shot]);
    const ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(2100000/(output.clientWidth*output.clientHeight)));
    const w=Math.round(output.clientWidth*ratio),h=Math.round(output.clientHeight*ratio);
    if(!w||!h)return;
    // Reuse the route's own lighting, train and visible scenery window.
    const pos=S.pos;
    try{S.pos=st.pos;positionView(0);}finally{S.pos=pos;}
    // A pending quality change or rotation can resize the renderer alone.
    if(output.width!==w||output.height!==h){output.width=w;output.height=h;}
    if(cv.width!==w||cv.height!==h)renderer.setDrawingBufferSize(w,h,1);
    if(shot===4){
      section.draw(renderer,img,w,h,turn,pitch,focus);
      return;
    }
    const anchor=st.pos-18.56;
    const bank=st.banks[bankIndex],side=shot===3?bank.side:platformRight(st)?1:-1;
    cam.aspect=w/h;
    cam.fov=cam.aspect<1?74:56;
    if(shot===0){
      cam.position.copy(point(anchor-bay*.36,side*3.85,1.59));
      cam.lookAt(point(anchor+bay*.64,side*5.09,1.61));
    }else if(shot===1){
      cam.position.copy(point(st.pos+5.9,side*3.09,1.63));
      cam.lookAt(point(st.pos-2.8,side*1.56,1.39));
      R3.platformTrain??=R3.makeTrain(TRAIN.key);
      for(const [k,car] of R3.platformTrain.entries()){
        car.visible=true;place(car,st.pos+.76-(car.userData.center??(k+.5)*R3.LIVERY.len),0,0);
      }
    }else if(shot===2){
      const mural=anchor+(seed%3===1?-1:1)*(light?1.37:1.64);
      const rear=light?6.675:st.island?8.68:st.underground?8.635:8.175;
      cam.position.copy(point(mural,side*(light?2.72:3.01),1.54));
      cam.lookAt(point(mural,side*rear,1.66));
      cam.fov=Math.max(44,2*Math.atan((light?2.7:3.28)/(rear-(light?2.72:3.01))/cam.aspect)*180/Math.PI);
    }else{
      const door=st.pos-(light?21.2:ROUTE.metro==='br'?19.6:['y','a','lb','sb'].includes(ROUTE.metro)?20.3:21.2);
      // Include the complete fascia under the floor picker, even at the
      // higher transfer stations. The sign is 3.5 m from the camera.
      cam.position.copy(point(door,bank.x+side*5.62,1.66));
      cam.lookAt(point(door,bank.x,light?1.54:1.66+(height*.5-1.47)*1.6));
      cam.fov=cam.aspect<1?75:light?57:62;
    }
    cam.rotateY(turn);cam.rotateX(pitch);cam.updateProjectionMatrix();
    R3.sky.position.copy(cam.position);R3.stars.position.copy(cam.position);
    R3.glare.visible=false;
    // The cab desk belongs to the driving camera, still in the scene.
    R3.cam.visible=false;
    try{
      renderer.setRenderTarget(null);renderer.render(scene,cam);
      img.drawImage(cv,0,0,w,h);
    }finally{
      R3.cam.visible=true;
      if(R3.platformTrain)for(const car of R3.platformTrain)car.visible=false;
    }
  }
  const schedule=()=>{if(!request)request=requestAnimationFrame(draw);};
  const reset=()=>{turn=pitch=0;drag=null;schedule();};
  function selectStation(delta){
    pick.selectedIndex=clamp(pick.selectedIndex+delta,0,STATIONS.length-1);
    prev.disabled=pick.selectedIndex===0;
    next.disabled=pick.selectedIndex===STATIONS.length-1;
    section?.dispose();section=focus=null;
    bankIndex=STATIONS[pick.selectedIndex].banks.findIndex(b=>b.boarding);
    update();reset();
  }
  pick.onchange=()=>selectStation(0);
  prev.onclick=()=>selectStation(-1);
  next.onclick=()=>selectStation(1);
  buttons.forEach((b,i)=>b.onclick=()=>{shot=i;update();reset();});
  output.onpointerdown=e=>{
    output.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,turn,pitch};
  };
  output.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    turn=drag.turn+(e.clientX-drag.x)*2.6/output.clientWidth;
    pitch=clamp(drag.pitch+(e.clientY-drag.y)*1.65/output.clientHeight,-1.23,1.23);
    schedule();
  };
  output.onlostpointercapture=()=>{drag=null;};
  // ResizeObserver also provides the first frame after showModal().
  const observer=new ResizeObserver(schedule);
  const pending=[...printSheets.values()].filter(image=>!image.complete);
  for(const image of pending)image.addEventListener('load',schedule,{once:true});
  dlg.querySelector('header button').onclick=()=>dlg.close();
  dlg.onclose=()=>{
    for(const image of pending)image.removeEventListener('load',schedule);
    section?.dispose();observer.disconnect();cancelAnimationFrame(request);dlg.remove();
    R3.drawW=0;resize();positionView(0);
  };
  ovCard.append(dlg);dlg.showModal();
  const query=new URLSearchParams(location.search);
  if(view)pick.selectedIndex=Math.max(0,STATIONS.findIndex(st=>st.code===query.get('station')));
  selectStation(0);
  if(shot===3&&query.has('edge')){
    const edge=Number(query.get('edge'));
    if(STATIONS[pick.selectedIndex].banks[edge]?.key){bankIndex=edge;update();}
  }
  observer.observe(output);
}
