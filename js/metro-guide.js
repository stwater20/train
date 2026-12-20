/* Progressive enhancement. All stops, directions and game links are in the HTML. */
'use strict';
const guideLanguage=window.railLocale||{lang:'zh-Hant',tr:x=>x,path:x=>x};
// 淺色／深色：跟首頁、即時地圖共用 localStorage theme
(()=>{
  const b=document.querySelector('#themeBtn'); if(!b) return;
  const sun='<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  const moon='<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/></svg>';
  const root=document.documentElement, paint=()=>{const l=root.dataset.theme==='light'; b.innerHTML=l?moon:sun; document.querySelector('meta[name=theme-color]').content=l?'#f4f6f8':'#0b1016';};
  b.onclick=()=>{root.dataset.theme=root.dataset.theme==='light'?'dark':'light'; try{localStorage.setItem('theme',root.dataset.theme)}catch(e){} paint();};
  paint();
})();
(()=>{
  const input=document.querySelector('#lookup'), results=document.querySelector('#results');
  if(input){
    const normalize=s=>s.toLowerCase().replace(/臺/g,'台').replace(/[\s-]/g,'');
    const entries=[], stations=new Map();
    for(const [key,line] of Object.entries(METRO.lines)){
      const label=line.name+(line.planned?'（規劃中）':'');
      entries.push({name:label,detail:line.badge+' · '+line.alias,path:'/metro/'+key+'/'});
      for(const code of new Set(line.services.flat())){
        const [name,id]=METRO.stops[code];
        if(!stations.has(name)) stations.set(name,{name,detail:'',path:'/metro/station/'+id+'/',spot:METRO.spots[name]});
        const row=stations.get(name);
        row.detail+=(row.detail?' · ':'')+code+(line.planned?' 規劃中':'');
      }
    }
    entries.push(...stations.values());
    function update(){
      let q=normalize(input.value);
      if(q.length>1 && q.endsWith('站') && !q.endsWith('車站')) q=q.slice(0,-1);
      results.replaceChildren();
      results.hidden=!q;
      if(!q) return;
      const score=row=>{
        if(normalize(row.name)===q||row.detail.split(/[ /]/).some(c=>normalize(c)===q)) return 0;
        if(normalize(row.name+' '+row.detail+' '+(METRO.aliases?.[row.name]||'')).includes(q)) return 1;
        if(row.spot && [row.spot.place,row.spot.title].some(t=>normalize(t).includes(q))) return 2;
        return 3;
      };
      const matches=entries.filter(row=>score(row)<3);
      const via=Object.entries(METRO.lines).find(([,line])=>line.services.some(path=>path.some(c=>normalize(c)===q)));
      for(const row of matches.sort((a,b)=>score(a)-score(b))){
        const link=document.createElement('a'), detail=document.createElement('small');
        link.href=guideLanguage.path(row.path)+(via&&row.path.includes('/station/')?'#'+via[0]:'');
        link.textContent=row.name;
        detail.textContent=score(row)===2?row.spot.title:row.detail;
        link.append(detail);
        results.append(link);
      }
      if(!matches.length) results.textContent='查無相符的站名、路線或景點。';
    }
    input.oninput=input.onfocus=update;
    document.addEventListener('keydown',e=>{
      if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.target.matches('input,select,textarea')){
        e.preventDefault(); input.focus();
      }
    });
    input.onkeydown=e=>{
      if(e.isComposing) return;
      if(e.key==='ArrowDown'||e.key==='Enter'){
        e.preventDefault();
        results.querySelector('a')?.[e.key==='Enter'?'click':'focus']();
      }
    };
    const box=input.closest('.lookup');
    box.hidden=false;
    box.addEventListener('keydown',e=>{
      if(e.key==='Escape'){ input.focus(); results.hidden=true; }
    });
    box.addEventListener('focusout',e=>{ if(!box.contains(e.relatedTarget)) results.hidden=true; });
  }
  const filters=document.querySelector('.filters');
  if(filters){
    filters.hidden=false;
    filters.onclick=event=>{
      const active=event.target.closest('button');
      if(!active) return;
      for(const button of filters.children) button.setAttribute('aria-pressed',button===active);
      for(const row of document.querySelectorAll('.board')){
        row.hidden=active.dataset.group!=='全部'&&row.dataset.operator!==active.dataset.group;
      }
    };
  }
  const sign=document.querySelector('.station-sign');
  if(sign){
    const tabs=[...sign.querySelectorAll('[data-line]')];
    const current=()=>tabs.find(t=>t.hash===location.hash||'#'+t.dataset.line===location.hash)||tabs[0];
    const show=active=>{
      sign.style.setProperty('--route',METRO.lines[active.dataset.line].color);
      for(const tab of tabs) tab.setAttribute('aria-current',tab===active);
      for(const near of sign.querySelectorAll('[data-near]')) near.hidden=near.dataset.near!==active.dataset.line;
      for(const view of document.querySelectorAll('.directions')) view.hidden='#'+view.id!==active.hash;
    };
    tabs.forEach(tab=>tab.onclick=event=>{
      if(event.metaKey||event.ctrlKey||event.shiftKey) return;
      event.preventDefault();
      history.replaceState(null,'','#'+tab.dataset.line);
      show(tab);
    });
    show(current());
    window.addEventListener('hashchange',()=>show(current()));
  }
  const forms=[...document.querySelectorAll('.choose')];
  if(forms.length>1){
    const tabs=document.querySelector('.branches');
    tabs.hidden=false;
    function use(index){
      for(const button of tabs.children) button.setAttribute('aria-pressed',Number(button.dataset.service)===index);
      forms.forEach((form,i)=>form.hidden=i!==index);
    }
    for(const button of tabs.children) button.onclick=()=>use(Number(button.dataset.service));
    use(0);
  }
  for(const form of forms){
    const {start,end}=form.elements;
    form.querySelector('.swap').onclick=()=>{
      [start.value,end.value]=[end.value,start.value];
      form.onchange();
    };
    form.onchange=()=>{
      const count=Math.abs(start.selectedIndex-end.selectedIndex);
      end.setCustomValidity(count?'':guideLanguage.tr('請選擇不同的起點和終點。'));
      form.querySelector('output').textContent=count?({en:count+(count===1?' stop':' stops'),ja:count+'駅'}[guideLanguage.lang]||'行駛 '+count+' 站'):'請選不同車站';
    };
    form.onchange();
  }
})();

// Each ride edge is one uninterrupted trip on a single service. A transfer is
// necessary even when two branches share a colour. Costs rank suggestions only.
function routeGraph(){
  const graph=new Map();
  function add(from,to,edge){
    const name=METRO.stops[from][0];
    if(!graph.has(name)) graph.set(name,[]);
    graph.get(name).push({from,to,name:METRO.stops[to][0],...edge});
  }
  for(const [key,line] of Object.entries(METRO.lines)){
    if(line.planned) continue;
    for(const path of line.services){
      path.forEach((from,i)=>path.forEach((to,j)=>{
        if(i===j) return;
        const stops=Math.abs(j-i);
        add(from,to,{key,stops,cost:stops+5,terminal:METRO.stops[path.at(j>i?-1:0)][0]});
      }));
    }
  }
  for(const [a,b] of METRO.walk){
    add(a,b,{cost:3});
    add(b,a,{cost:3});
  }
  return graph;
}

function planMetro(graph,origin,destination){
  if(!graph.has(origin)||!graph.has(destination)) return null;
  const open=new Set([origin]), costs=new Map([[origin,0]]), trips=new Map([[origin,[]]]);
  while(open.size){
    let current;
    for(const name of open) if(!current||costs.get(name)<costs.get(current)) current=name;
    if(current===destination) return trips.get(current);
    open.delete(current);
    for(const edge of graph.get(current)){
      const score=costs.get(current)+edge.cost;
      if(score>=(costs.get(edge.name)??Infinity)) continue;
      costs.set(edge.name,score);
      trips.set(edge.name,[...trips.get(current),edge]);
      open.add(edge.name);
    }
  }
  return null;
}

(()=>{
  const planner=document.querySelector('#planner');
  if(!planner) return;
  const field=planner.querySelector('input'), list=planner.querySelector('datalist');
  const origin=planner.dataset.origin, result=document.querySelector('#itinerary');
  const graph=routeGraph();
  const norm=t=>t.toLowerCase().replace(/臺/g,'台').replace(/\s+/g,'');
  const aliases=new Map(), codes=new Map();
  for(const [code,[name]] of Object.entries(METRO.stops)){
    if(!graph.has(name)||code.startsWith('SB')) continue;
    if(!codes.has(name)) codes.set(name,[]);
    codes.get(name).push(code);
    for(const alias of [name,code,name+'站',name+'駅',name.replace(/駅$/,'車站'),name+' Station',METRO.aliases?.[name]].filter(Boolean)) aliases.set(norm(alias),name);
  }
  for(const [name,ids] of codes){
    if(name!==origin) list.append(new Option(ids.join(' / '),name));
  }
  planner.closest('aside').hidden=false;
  field.oninput=()=>result.replaceChildren();
  planner.onsubmit=event=>{
    event.preventDefault();
    const dest=aliases.get(norm(field.value));
    const trip=planMetro(graph,origin,dest);
    if(!trip){ result.textContent='請選擇營運中的捷運站。'; return; }
    if(!trip.length){ result.textContent='起點與終點相同。'; return; }
    field.value=dest;
    result.replaceChildren();
    for(const leg of trip){
      const row=document.createElement('div'), title=document.createElement('strong');
      const to=document.createElement('a');
      to.href=guideLanguage.path('/metro/station/')+METRO.stops[leg.to][1]+'/';
      to.textContent=leg.to+' '+leg.name;
      if(leg.key){
        const line=METRO.lines[leg.key], run=document.createElement('a');
        title.textContent=line.name+' · '+({en:'To '+leg.terminal,ja:leg.terminal+'方面'}[guideLanguage.lang]||'往'+leg.terminal);
        row.style.borderColor=line.color;
        run.href=guideLanguage.path('/metro/drive/?')+new URLSearchParams({line:leg.key,start:leg.from,end:leg.to});
        run.textContent='試駕這段';
        row.append(title,leg.stops+({en:leg.stops===1?' stop to ':' stops to ',ja:'駅 → '}[guideLanguage.lang]||' 站到 '),to,run);
      }else{
        title.textContent='出站步行';
        row.append(title,'循指標前往 ',to);
      }
      result.append(row);
    }
    const note=document.createElement('p');
    note.textContent='依站數與轉乘次數推薦，機捷以普通車計算。實際行車時間與步行距離請查官方資訊。';
    result.append(note);
  };
})();
