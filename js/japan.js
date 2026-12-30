/* Railway topology, independent of train times and live API credentials. */
'use strict';

function japanRouter({stations,lines,walks}){
  const graph=new Map(Object.keys(stations).map(id=>[id,[]]));
  function edge(from,to,key,index,direction,occurrence,next){
    graph.get(from).push({from,to,key,index,direction,occurrence,next});
  }
  // Tochomae is both a terminus and a through station. Do not join the
  // two occurrences without counting a transfer. JY really is a loop.
  for(const [key,{stops}] of Object.entries(lines)){
    const occurrence=i=>key==='oedo'?i:0;
    for(let i=0;i<stops.length-1;i++){
      edge(stops[i],stops[i+1],key,i,1,occurrence(i),occurrence(i+1));
      edge(stops[i+1],stops[i],key,i,-1,occurrence(i+1),occurrence(i));
    }
  }
  for(const [a,b] of walks){
    edge(a,b,'walk',0,1,0,0);
    edge(b,a,'walk',0,-1,0,0);
  }
  return function route(a,b,priority='changes'){
    if(!graph.has(a)||!graph.has(b)||a===b)return [];
    const queue=[{id:a,cost:0}], best=new Map();
    const few=priority==='stops';
    while(queue.length){
      const p=queue.pop();
      if(p.id===b){
        const legs=[[]];
        for(let q=p;q.edge;q=q.previous){
          legs[0].unshift(q.edge);
          if(!q.same&&q.previous.edge)legs.unshift([]);
        }
        return legs;
      }
      if(p.cost>best.get(p.state))continue;
      for(const e of graph.get(p.id)){
        const {key,to,next}=e;
        const paid=['shinkansen','nex','skyliner'].includes(key);
        if(priority==='local'&&paid)continue;
        const same=p.edge?.key===key&&p.edge.next===e.occurrence;
        if(key==='walk'&&same)continue;
        const change=p.edge&&p.edge.key!=='walk'&&!same;
        // Cost is a preference score, never presented as minutes.
        const cost=p.cost+(change?(few?2:1000):0)+(key==='walk'?4:1)+(paid&&!same?(few?.5:12):0);
        const state=to+'/'+key+'/'+next;
        if(best.has(state)&&cost>=best.get(state))continue;
        best.set(state,cost);
        let i=queue.length;
        while(i&&queue[i-1].cost<cost)i--;
        queue.splice(i,0,{id:to,state,cost,same,previous:p,edge:e});
      }
    }
    return [];
  };
}
if(typeof module!=='undefined')module.exports=japanRouter;

if(typeof document!=='undefined') (async function(){
  const $=id=>document.getElementById(id);
  const lang=document.documentElement.lang, index={en:1,ja:2}[lang]||0;
  const t=(...words)=>words[index], base=(index?'/'+lang:'')+'/japan/';
  const page=document.body.dataset;
  const query=new URLSearchParams(location.search);
  const status=$('load'), step=status.querySelector('[role=status]');
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),18000);
  $('planner').inert=true;
  function failed(){
    status.hidden=false;
    step.textContent=t('無法顯示路網圖，請重新載入。','Could not display the map. Please reload.','地図を表示できません。再読み込みしてください。');
    status.classList.add('failed');
  }
  let network;
  try{
    // The service worker caches both the map and its multilingual line notes.
    const revision=new URL(document.currentScript?.src || location.href).searchParams.get('v');
    const response=await fetch('/japan/network.json?v='+encodeURIComponent(revision||''),{signal:controller.signal});
    if(!response.ok)throw new Error(response.status);
    network=await response.json();
    if(!network?.stations?.tokyo||!network.lines||!network.land)throw new Error('Invalid rail map');
  }catch{
    failed();
    return;
  }finally{clearTimeout(timeout);}
  step.textContent=t('正在繪製路線與車站','Drawing routes and stations','路線と駅を描画中');
  try{
  const {lines,stations,drives,trips}=network;
  const ids=Object.keys(stations);
  const known=id=>Object.hasOwn(stations,id)?id:'';
  const name=id=>stations[id].names[index];
  const lineName=key=>lines[key].names[index];
  const lineURL=k=>base+'line/'+k+'/';
  const stationLink=id=>'<a href="'+base+'station/'+id+'/">'+name(id)+'</a>';
  const badge=(key,id)=>'<i class="code" style="--line:'+lines[key].color+'">'+(key==='shinkansen'&&index===1?'HSR':stations[id].codes[key])+'</i>';
  const codes=id=>Object.keys(stations[id].codes).map(k=>badge(k,id)).join('');
  const play=k=>'<a class="ride" href="'+base.replace('japan/',k+'/')+'"><span><b>'+t('試開 ','Drive ','運転体験 ')+lineName(k)+'</b><small>'+drives[k].map(name).join(' → ')+'</small></span><em>3D</em></a>';
  const normalize=s=>s.normalize('NFKD').toLowerCase().replace(/[\s・._'’ー\-\u0300-\u036f]/g,'').replace(/(?:站|駅|station)$/,'');
  const aliases={
    tokyo:'東京車站 东京 TokyoStation',shinjuku:'新宿車站',shibuya:'涩谷 渋谷',shimbashi:'Shinbashi',
    'omote-sando':'Omotesando',yurakucho:'Yurakucho',enoshima:'江之島 江の島',
    kamakurakokomae:'灌籃高手',maihama:'迪士尼 ディズニー Disney',
    'haneda-airport-t3':'羽田機場第三航廈 羽田空港 HND HanedaTerminal3',
    'haneda-airport-t1-t2':'羽田機場第一航廈 羽田機場第二航廈 羽田機場第1航廈 羽田機場第2航廈 羽田空港第2ターミナル HanedaT1 HanedaT2 HND',
    'narita-airport-t1':'成田空港 成田機場 NRT 成田機場第一航廈 NaritaTerminal1',
    'narita-airport-t2-t3':'成田空港第2 成田空港第3 成田機場第2航廈 成田機場第3航廈 成田機場第二航廈 成田機場第三航廈 NaritaT2 NaritaT3 NRT'
  };
  const terms=ids.map(id=>[id,[...stations[id].names,...Object.values(stations[id].codes),...(aliases[id]||'').split(' ')].filter(Boolean).map(normalize)]);
  function matches(raw){
    const q=normalize(raw);
    if(!q)return ['tokyo','shinjuku','shibuya','ueno','haneda-airport-t3','narita-airport-t1','kamakura'];
    return terms.map(([id,all])=>[id,Math.min(...all.map((s,i)=>s===q?(i<3?0:1):s.startsWith(q)?2:s.includes(q)?3:4))])
      .filter(row=>row[1]<4).sort((a,b)=>a[1]-b[1]).map(row=>row[0]);
  }

  let selected='',picked='',legs=[];
  const route=japanRouter(network);
  const map=japanMap(network,name,chooseStation,()=>{
    status.hidden=true;
    $('planner').inert=false;
  },failed);
  const routeHeading=page.from&&page.to&&document.querySelector('.plan h1');
  const defaultHeading=routeHeading&&routeHeading.textContent;
  const shelf=window.routeShelf?.({
    prefix:'japan',heading:document.querySelector('.plan>small'),t,
    modes:Object.fromEntries([...$('priority').options].map(o=>[o.value,o.textContent])),
    label:id=>known(id)&&name(id),
    restore(a,b,mode){
      set('from',a);set('to',b);$('priority').value=mode;search();
    }
  });
  function closePin(){
    picked=''; $('pin').hidden=true;map.pick('');
  }
  function chooseStation(id){
    if(!id){closePin();return;}
    const el=$('pin');
    picked=id;map.pick(id);
    el.innerHTML='<button id="unpin" aria-label="'+t('關閉','Close','閉じる')+'">×</button><b>'+stationLink(id)+'</b><div class="codes">'+codes(id)+'</div><div class="actions"><button id="begin">'+t('設為起點','From here','ここから')+'</button><button id="finish">'+t('設為終點','To here','ここまで')+'</button></div>';
    el.hidden=false;
    $('unpin').onclick=closePin;
    $('begin').onclick=()=>set('from',id,true);
    $('finish').onclick=()=>set('to',id,true);
  }
  function closeOptions(input){
    input.setAttribute('aria-expanded','false');
    input.removeAttribute('aria-activedescendant');
    $(input.id+'-list').hidden=true;
  }
  function fail(msg){
    $('error').textContent=msg;
    $('error').hidden=!msg;
  }
  function set(key,id,advance=false){
    const input=$(key);
    input.dataset.id=id;
    input.value=id?name(id):'';
    closeOptions(input);
    fail('');
    if(!advance)return;
    closePin();
    const other=key==='from'?'to':'from';
    if($(other).dataset.id)search();
    else{
      discardTrip();
      resetView('',id);
      if(document.body.classList.contains('expanded'))return;
      if(key==='from'&&!matchMedia('(pointer:coarse)').matches)$('to').focus({preventScroll:true});
    }
  }
  for(const key of ['from','to']){
    const input=$(key), list=$(key+'-list');
    let choices=[],cursor=-1;
    function display(){
      cursor=-1;
      choices=matches(input.value).slice(0,12);
      list.innerHTML=choices.map((id,i)=>'<span id="'+key+'-'+i+'" role="option" aria-selected="false" data-id="'+id+'"><b>'+name(id)+'</b><small>'+stations[id].names[index===1?2:1]+' · '+Object.values(stations[id].codes).slice(0,3).join(' ')+'</small></span>').join('')||
        '<span>'+t('收錄範圍內找不到這個車站','No matching station in this network','掲載駅に該当なし')+'</span>';
      list.hidden=false;list.scrollTop=0;
      input.setAttribute('aria-expanded','true');
    }
    input.onfocus=()=>{input.select();display();};
    input.onclick=()=>{if(list.hidden)display();};
    input.oninput=()=>{input.dataset.id='';discardTrip();fail('');display();};
    input.onkeydown=e=>{
      if(e.isComposing)return;
      if(e.key==='Escape')closeOptions(input);
      if(e.key==='Enter'&&!list.hidden&&choices.length&&(cursor>=0||normalize(input.value))){
        e.preventDefault();set(key,choices[Math.max(0,cursor)],true);return;
      }
      if(!['ArrowDown','ArrowUp'].includes(e.key))return;
      e.preventDefault();if(list.hidden)display();
      if(!choices.length)return;
      cursor=cursor<0&&e.key==='ArrowUp'?choices.length-1:(cursor+(e.key==='ArrowDown'?1:-1)+choices.length)%choices.length;
      for(let i=0;i<choices.length;i++)list.children[i].setAttribute('aria-selected',String(i===cursor));
      input.setAttribute('aria-activedescendant',key+'-'+cursor);
      list.children[cursor].scrollIntoView({block:'nearest'});
    };
    list.onmousedown=e=>e.preventDefault();
    list.onclick=e=>{
      const row=e.target.closest('[data-id]');
      if(row){e.preventDefault();set(key,row.dataset.id,true);}
    };
    input.onblur=()=>setTimeout(()=>{if(document.activeElement!==input)closeOptions(input);},180);
  }
  function resetView(k,focus){
    selected=k;legs=[];closePin();fail('');
    if(routeHeading)routeHeading.textContent=defaultHeading;
    $('filter').value=k;
    $('results').replaceChildren();$('context').hidden=false;
    $('caption').hidden=!k;
    if(k)$('caption').innerHTML='<a href="'+lineURL(k)+'">'+lineName(k)+' · '+t('查看各站','All stops','駅一覧')+'</a>';
    map.show(selected,legs,focus);
    if(focus)chooseStation(focus);
  }
  // A changed endpoint must never leave the previous trip on the map or in a shared URL.
  function discardTrip(){
    const path=new URL(location.href);
    if(!legs.length&&!path.searchParams.has('from')&&!path.searchParams.has('to'))return;
    resetView('','');
    for(const key of ['from','to','mode'])path.searchParams.delete(key);
    if(page.from&&page.to)path.searchParams.set('line','all');
    history.replaceState(null,'',path);
  }
  function locationFor(a,b){
    let path=trips.some(([s,e])=>a===s&&b===e)?base+'route/'+a+'-to-'+b+'/':base+'?from='+a+'&to='+b;
    if($('priority').value!=='changes')path+=(path.includes('?')?'&':'?')+'mode='+$('priority').value;
    return path;
  }
  function describe(group){
    const {key,from,direction}=group[0],to=group.at(-1).to;
    if(key==='walk')return '<p class="walk">'+t('步行連接','Walk','徒歩連絡')+'　'+stationLink(from)+' → '+stationLink(to)+'</p>';
    const stops=lines[key].stops;
    const way=key==='yamanote'?(direction>0?t('內環','Inner loop','内回り'):t('外環','Outer loop','外回り')):
      t('往 ','Towards ','')+name(direction>0?stops.at(-1):stops[0])+t('','','方面');
    const mid=group.slice(0,-1).map(e=>stationLink(e.to)).join(' · ');
    const count=group.length+t(' 站',group.length===1?' stop':' stops',' 駅');
    return '<section class="leg" style="--line:'+lines[key].color+'"><a class="line" href="'+lineURL(key)+'">'+badge(key,from)+lineName(key)+'</a><small>'+way+'</small><b>'+stationLink(from)+' → '+stationLink(to)+'</b>'+
      (mid?'<details><summary>'+count+'</summary>'+mid+'</details>':'<small>'+count+'</small>')+
      '<p>'+lines[key].notes[index]+'</p></section>';
  }
  function search(update=true){
    for(const key of ['from','to']){
      const id=$(key).dataset.id||(normalize($(key).value)&&matches($(key).value)[0]);
      if(!id){discardTrip();closeOptions($(key));fail(t('請從清單選擇起點與終點。','Choose both stations from the list.','出発駅と到着駅を候補から選択してください。'));return;}
      set(key,id);
    }
    const a=$('from').dataset.id,b=$('to').dataset.id;
    if(a===b){discardTrip();fail(t('請選兩個不同的車站。','Choose two different stations.','異なる2駅をお選びください。'));return;}
    const next=route(a,b,$('priority').value);
    if(update){
      const path=new URL(location.href);
      path.search='';path.hash='';
      path.searchParams.set('from',a);path.searchParams.set('to',b);
      if($('priority').value!=='changes')path.searchParams.set('mode',$('priority').value);
      history.replaceState(null,'',path);
    }
    resetView('','');
    document.querySelector('aside').scrollTop=0;
    if(!next.length){
      fail(t('這個條件下找不到路線。可改選少轉乘。','No route with this filter. Try fewer transfers.','この条件では経路がありません。乗換が少ない条件をお試しください。'));return;
    }
    legs=next;
    if(routeHeading)routeHeading.textContent=name(a)+' → '+name(b);
    const riding=legs.filter(l=>l[0].key!=='walk');
    const changes=Math.max(0,riding.length-1);
    const stops=riding.reduce((sum,group)=>sum+group.length,0);
    const distance=stops?t(stops+' 站',stops+(stops===1?' stop':' stops'),stops+' 駅'):'';
    const transfers=changes?t('轉乘 '+changes+' 次',changes+(changes===1?' transfer':' transfers'),'乗換 '+changes+' 回'):
      riding.length?t('免轉乘','No transfers','乗換なし'):t('步行','Walk','徒歩');
    const summary=[distance,transfers,stops&&riding.length<legs.length?t('含步行','Walk included','徒歩あり'):''].filter(Boolean).join(' · ');
    const direct=Object.keys(drives).filter(k=>riding.some(l=>l[0].key===k));
    $('results').innerHTML='<h2>'+name(a)+' → '+name(b)+'</h2><div class="trip-summary"><strong>'+summary+'</strong>'+
      '<button id="trip-share">'+t('分享','Share','共有')+'</button><button id="trip-clear">'+t('清除','Clear','クリア')+'</button></div>'+
      legs.map(describe).join('')+direct.map(play).join('');
    if(shelf){
      const mode=$('priority').value;
      if(update||query.has('from'))shelf.remember(a,b,mode);
      $('trip-share').before(shelf.saveButton(a,b,mode));
    }
    $('trip-share').onclick=()=>window.railShare(name(a)+' → '+name(b),locationFor(a,b));
    $('trip-clear').onclick=()=>{
      set('from','');set('to','');discardTrip();
      $('planner').scrollIntoView({block:'nearest'});
      if(!matchMedia('(pointer:coarse)').matches)$('from').focus({preventScroll:true});
    };
    $('context').hidden=true;
    map.show('',legs,'');
    if(update){
      $('from').blur();$('to').blur();
      if(document.body.classList.contains('expanded'))toggleExpand();
      if(matchMedia('(max-width:760px)').matches)document.querySelector('.carto').scrollIntoView({block:'start'});
    }
  }
  $('planner').onsubmit=e=>{e.preventDefault();search();};
  $('priority').onchange=()=>{if($('from').dataset.id&&$('to').dataset.id)search();};
  $('swap').onclick=()=>{
    const a=$('from'),b=$('to');
    [a.value,b.value]=[b.value,a.value];
    [a.dataset.id,b.dataset.id]=[b.dataset.id,a.dataset.id];
    closeOptions(a);closeOptions(b);fail('');
    if(a.value&&b.value)search();
    else discardTrip();
  };
  $('filter').onchange=()=>{
    resetView($('filter').value,'');
    const path=new URL(location.href);
    path.search='';path.searchParams.set('line',selected||'all');
    history.replaceState(null,'',path);
  };
  $('share').onclick=()=>{
    const a=legs[0]?.[0].from,b=legs.at(-1)?.at(-1).to;
    const path=picked?base+'station/'+picked+'/':a?locationFor(a,b):selected?lineURL(selected):base;
    window.railShare(picked?name(picked):a?name(a)+' → '+name(b):selected?lineName(selected):document.title,path);
  };
  const expandLabel=$('expand').getAttribute('aria-label');
  function toggleExpand(){
    const big=document.body.classList.toggle('expanded');
    $('expand').setAttribute('aria-pressed',String(big));
    $('expand').title=big?t('返回','Return','戻る'):expandLabel;
    $('expand').setAttribute('aria-label',$('expand').title);
    requestAnimationFrame(map.fit);
  }
  $('expand').onclick=toggleExpand;
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('expanded'))toggleExpand();});
  $('plus').onclick=()=>map.zoom(1.5);
  $('minus').onclick=()=>map.zoom(1/1.5);
  $('fit').onclick=map.fit;
  for(const key of ['from','to'])set(key,known(query.get(key)||(query.has('line')?'':page[key])));
  if(['stops','local'].includes(query.get('mode')))$('priority').value=query.get('mode');
  const filter=query.get('line')||page.line;
  resetView(Object.hasOwn(lines,filter)?filter:'',query.has('line')?'':page.focus);
  if(!query.has('line')&&$('from').dataset.id&&$('to').dataset.id)search(false);
  }catch(error){
    console.warn('Rail map unavailable',error);
    failed();
  }
})();


/* Draw in metres, reserving screen-space boxes for labels at each zoom.
   The map is inert between interactions. No tiles, polling or geolocation. */
function japanMap({lines,stations,land},name,select,ready,failed){
  const canvas=document.getElementById('map'),ctx=canvas.getContext('2d',{alpha:false});
  const xy=id=>stations[id].xy;
  const paths={},hubs=['tokyo','shinjuku','shibuya','ikebukuro','ueno','shinagawa','asakusa','akihabara','ginza','yokohama','kamakura','odawara','haneda-airport-t3','narita-airport-t1','nagoya','kyoto','shin-osaka','maihama','kichijoji','chiba','roppongi','nippori','shin-yokohama','fujisawa','enoshima'];
  const ranks=Object.fromEntries(Object.keys(stations).map(id=>[id,hubs.includes(id)?120-hubs.indexOf(id):Object.keys(stations[id].codes).length]));
  const order=Object.keys(stations).sort((a,b)=>ranks[b]-ranks[a]);
  // Compile the 31 line paths once. Only the camera transform changes during a drag.
  function polyline(segments){
    const path=new Path2D();
    for(const points of segments){
      path.moveTo(...points[0]);
      for(let i=1;i<points.length;i++)path.lineTo(...points[i]);
    }
    return path;
  }
  const rails={},bounds={},widths=new Map();
  for(const [key,l] of Object.entries(lines)){
    paths[key]=l.track.map((p,i)=>[xy(l.stops[i]),...p,xy(l.stops[i+1])]);
    rails[key]=polyline(paths[key]);
    let west=Infinity,east=-Infinity,north=Infinity,south=-Infinity;
    for(const segment of paths[key])for(const [u,v] of segment){
      west=Math.min(west,u);east=Math.max(east,u);
      north=Math.min(north,v);south=Math.max(south,v);
    }
    bounds[key]={west,east,north,south};
  }
  const drawOrder=Object.keys(lines).sort((a,b)=>Number(['yamanote','chuo'].includes(a))-Number(['yamanote','chuo'].includes(b)));
  const terrain=new Path2D();
  for(const ring of land){
    terrain.moveTo(...ring[0]);
    for(const p of ring)terrain.lineTo(...p);
    terrain.closePath();
  }
  const parks=polyline([
    [[-3390,-1310],[-2100,-1050],[-1510,-1840],[-500,-970],[-560,170],[-1240,660],[-2090,405],[-2310,-380],[-3000,-650]],
    [[-7170,-50],[-5740,-350],[-5380,455],[-6140,1170],[-7170,1320]],
    [[-5490,-730],[-4460,-735],[-4040,-130],[-5320,-125]],
    [[-100,-4460],[710,-4610],[805,-3610],[220,-3010],[-110,-3210]],
    [[-2310,1680],[-1620,1410],[-1300,1990],[-2340,2190]]
  ]);
  const rivers=[
    [[-9310,-12510],[-6300,-7550],[-1360,-6020],[2430,-6940],[4140,-5340],[4600,-2580],[3670,-1810],[3330,480],[2440,1400],[1800,2770],[230,4700]],
    [[-14350,-14380],[-5700,-10800],[2300,-10400],[6460,-5710],[8200,-2400],[10300,2550],[10300,4900]],
    [[-5870,-2380],[-3710,-3140],[-2300,-2430],[-1450,-2750],[0,-2100],[900,-1980],[2140,-1800],[3550,-1690]],
    [[-30200,-11200],[-26400,4580],[-19500,11100],[-12000,13250],[-7900,17000],[3630,17500]]
  ].map(p=>polyline([p]));
  let x=0,y=0,scale=.04,w=1,h=1,pending=false,active='',legs=[],station='',picked='',hits=[];
  const limit=s=>Math.min(.6,Math.max(.00045,s));
  const screen=([u,v])=>[(u-x)*scale+w/2,(v-y)*scale+h/2];
  function draw(){
    if(pending)return;
    pending=true;
    requestAnimationFrame(()=>{
      pending=false;
      try{
        paint();
        if(ready){ready();ready=null;}
      }catch(error){
        console.warn('Could not draw the rail map',error);
        failed();
      }
    });
  }
  function paint(){
    const ratio=canvas.width/w;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    const left=w/2-x*scale,top=h/2-y*scale;
    ctx.fillStyle='#bedde3';ctx.fillRect(0,0,w,h);
    ctx.save();
    ctx.translate(left,top);
    ctx.scale(scale,scale);
    ctx.lineJoin=ctx.lineCap='round';
    ctx.fillStyle='#f4f1e6';ctx.fill(terrain,'evenodd');
    ctx.fillStyle='#dce7ce';ctx.fill(parks);
    rivers.forEach((p,i)=>{
      ctx.strokeStyle='#bedde3';ctx.lineWidth=[95,220,28,190][i];ctx.stroke(p);
    });
    const chosen=legs.length>0||!!active;
    function stroke(path,color,width,alpha=1){
      ctx.globalAlpha=alpha;ctx.lineWidth=width/scale;ctx.strokeStyle=color;
      ctx.stroke(path);
    }
    for(const k of drawOrder){
      const b=bounds[k];
      if(b.east*scale+left< -5||b.west*scale+left>w+5||b.south*scale+top< -5||b.north*scale+top>h+5)continue;
      const primary=['chuo','yamanote','keikyu','enoden','keiyo','shinkansen','haneda'].includes(k);
      const width=primary?3.8:scale>.062?2.8:1.95;
      if(!chosen&&primary)stroke(rails[k],'#fffff6',width+2.5);
      stroke(rails[k],chosen?'#728580':lines[k].color,chosen?1.35:width,chosen?.28:primary?1:scale>.048?.72:.56);
    }
    const points=[];
    if(active){
      stroke(rails[active],'white',8);stroke(rails[active],lines[active].color,4.8);
      points.push(...lines[active].stops);
    }
    const pins=[];
    for(const {leg,segments} of journey){
      const k=leg[0].key;
      stroke(segments,'white',8.8);
      if(k==='walk')ctx.setLineDash([3/scale,6/scale]);
      stroke(segments,lines[k]?.color||'#30444a',5);
      ctx.setLineDash([]);
      pins.push(leg[0].from,leg.at(-1).to);
      points.push(leg[0].from,...leg.map(e=>e.to));
    }
    ctx.globalAlpha=1;ctx.restore();
    const occupied=[[0,0,Math.min(w-50,235),57],[w-65,0,w,60],[w-60,h-175,w,h],[w-165,h-20,w,h]];
    if(active)occupied.push([0,h-62,w-56,h]);
    if(picked)occupied.push([0,h-170,Math.min(335,w-50),h]);
    const priority=[picked,station,...pins].filter(Boolean);
    const served=new Set(points);
    const list=priority.length||served.size?[...new Set([...priority,...order.filter(id=>served.has(id)),...order])]:order;
    const labels=[];hits=[];
    ctx.lineJoin='round';ctx.textBaseline='middle';
    for(const id of list){
      const [u,v]=screen(xy(id)), main=priority.includes(id), on=served.has(id);
      if(u<0||v<0||u>w||v>h)continue;
      if(chosen&&!on&&!main&&scale<.14)continue;
      const major=ranks[id]>50;
      const r=main?6.8:major?4.2:on?3.5:ranks[id]>1?3.1:2.4;
      const big=main||major;
      const font=(big?'750 ':'600 ')+(main?15:major?13:11.5)+'px system-ui, sans-serif';
      const label=name(id);
      let b;
      if(big||on||scale>.07||ranks[id]>1&&scale>.02){
        const key=font+id;
        if(!widths.has(key)){ctx.font=font;widths.set(key,ctx.measureText(label).width);}
        const width=widths.get(key);
        for(const [left,top] of [[u+8,v-10],[u-8-width,v-10],[u-width/2,v-31],[u-width/2,v+11]]){
          if(left<4||top<3||left+width>w-5||top>h-25)continue;
          if(occupied.some(([x1,y1,x2,y2])=>left<x2&&top<y2&&left+width>x1&&top+20>y1))continue;
          b=[left-5,top-2,left+width+5,top+21];occupied.push(b);
          labels.push({label,font,left,top,main,major,on});break;
        }
      }
      if(!main&&!b&&(scale<.021||!on&&scale<.047||hits.some(hit=>Math.hypot(u-hit.u,v-hit.v)<13)))continue;
      hits.push({u,v,id,b});
      ctx.fillStyle=main?'#ef672f':'#fffcf2';
      ctx.strokeStyle=main?'white':major||on?'#183f40':'#687f79';
      ctx.lineWidth=main?2.8:major||on?1.9:1.1;
      ctx.beginPath();ctx.arc(u,v,r,0,2*Math.PI);ctx.fill();ctx.stroke();
    }
    for(const {label,font,left,top,main,major,on} of labels){
      ctx.font=font;ctx.lineWidth=4;ctx.strokeStyle='#fbf9f0';
      ctx.strokeText(label,left,top+10);
      ctx.fillStyle=main?'#a03115':major||on?'#123e3d':'#415958';
      ctx.fillText(label,left,top+10);
    }
    const units=[100,250,500,1000,2000,5000,10000,20000,50000,100000].find(n=>n*scale>=42)||100000;
    if(!active&&!picked){
      ctx.fillStyle='#274342';ctx.font='600 10px system-ui';
      ctx.fillText(units>=1000?units/1000+' km':units+' m',14,h-22);ctx.fillRect(14,h-13,scale*units,2);
    }
  }
  function fit(){
    const all=legs.length?legs.flatMap(group=>group.flatMap(e=>e.key==='walk'?[xy(e.from),xy(e.to)]:paths[e.key][e.index])):
      active?paths[active].flat():station?[xy(station)]:[[-8050,-6500],[2800,6300]];
    const bounds=axis=>[Math.min(...all.map(p=>p[axis])),Math.max(...all.map(p=>p[axis]))];
    const [a,b]=bounds(0),[c,d]=bounds(1);
    scale=limit(Math.min((w-Math.min(135,w*.32))/Math.max(b-a,2400),(h-152)/Math.max(d-c,2200)));
    x=(a+b)/2;y=(c+d)/2+(station?38:0)/scale;
    draw();
  }
  function zoom(factor,u=w/2,v=h/2){
    const before=scale;
    scale=limit(scale*factor);
    x+=(u-w/2)*(1/before-1/scale);y+=(v-h/2)*(1/before-1/scale);
    draw();
  }
  function resize(){
    const nextWidth=canvas.clientWidth,nextHeight=canvas.clientHeight;
    const ratio=Math.min(window.devicePixelRatio||1,2);
    if(!nextWidth||!nextHeight)return;
    if(w===nextWidth&&h===nextHeight&&canvas.width===Math.round(w*ratio)&&canvas.height===Math.round(h*ratio))return;
    w=nextWidth;h=nextHeight;
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);fit();
  }
  new ResizeObserver(resize).observe(canvas);
  const touches=new Map();
  let dragged=false;
  function gesture(){
    const [a,b=a]=touches.values();
    return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1])];
  }
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    touches.set(e.pointerId,[e.offsetX,e.offsetY]);
    dragged=touches.size>1;
  };
  canvas.onpointermove=e=>{
    if(!touches.has(e.pointerId))return;
    const [a,b,d]=gesture(),p=touches.get(e.pointerId);
    if(!dragged&&Math.hypot(e.offsetX-p[0],e.offsetY-p[1])<5)return;
    dragged=true;touches.set(e.pointerId,[e.offsetX,e.offsetY]);
    const [u,v,length]=gesture();
    x-=(u-a)/scale;y-=(v-b)/scale;
    if(d&&length)zoom(length/d,u,v);
    draw();
  };
  canvas.onpointerup=e=>{
    touches.delete(e.pointerId);if(dragged)return;
    const u=e.offsetX,v=e.offsetY;
    const inside=b=>b&&u>b[0]&&v>b[1]&&u<b[2]&&v<b[3];
    const byLabel=hits.find(p=>inside(p.b));
    let nearest='',dist=16*16;
    if(!byLabel)for(const p of hits){
      const d=(p.u-u)**2+(p.v-v)**2;
      if(d<dist){nearest=p.id;dist=d;}
    }
    select(byLabel?.id||nearest);
  };
  canvas.onpointercancel=e=>touches.delete(e.pointerId);
  canvas.onwheel=e=>{
    if(!document.body.classList.contains('expanded')&&!e.ctrlKey&&!e.metaKey)return;
    e.preventDefault();zoom(Math.exp(-e.deltaY*.0018),e.offsetX,e.offsetY);
  };
  canvas.onkeydown=e=>{
    if(e.key==='+'||e.key==='-')zoom(e.key==='+'?1.4:1/1.4);
    else if(e.key==='Home')fit();
    else if(e.key.startsWith('Arrow')){
      x+=({ArrowRight:70,ArrowLeft:-70}[e.key]||0)/scale;
      y+=({ArrowUp:-70,ArrowDown:70}[e.key]||0)/scale;
      draw();
    }else return;
    e.preventDefault();
  };
  let journey=[];
  resize();
  return {fit,zoom,pick(id){picked=id;draw();},show(k,route,id){
    active=k;legs=route;station=id;
    journey=legs.map(leg=>({leg,segments:polyline(leg.map(e=>e.key==='walk'?[xy(e.from),xy(e.to)]:paths[e.key][e.index]))}));
    fit();
  }};
}
