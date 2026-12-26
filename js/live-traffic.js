/* 即時地圖的交通圖層。資料點以來源的時間為準，不外推公車位置。 */
'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const areas = JSON.parse($('busAreas').textContent);
  const levels = { '-1':['封閉','#81778e'], 1:['順暢','#16b77a'], 2:['車多','#eab631'],
    3:['車多','#f17b24'], 4:['壅塞','#ec4448'], 5:['嚴重壅塞','#ae234b'] };
  const directions = {S:'南下', N:'北上', E:'東向', W:'西向'};
  const railIds = ['tra','thsr','trtc'];
  const svg = path => `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
  const icons = {
    layers:svg('M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5'),
    bus:svg('M5 17V6Q5 3 8 3H16Q19 3 19 6V17Q19 19 17 19H7Q5 19 5 17ZM5 12H19M5 7H19M8 15.5h.5M15.5 15.5h.5M8 19v2M16 19v2'),
    road:svg('M3 21 7 3M21 21 17 3M12 4v3m0 4v3m0 4v3M4 10h16'),
  };
  function section(key,title,hint,content) {
    return `<div class="layerRow" data-layer="${key}">
      <label><i>${icons[key]}</i><span>${title}<small id="${key}Status" role="status">${hint}</small></span>
        <input id="t-${key}" type="checkbox" role="switch" aria-label="${title}"></label>
      <div id="${key}Options" hidden>${content}
        <button id="${key}Retry" class="layerRetry" hidden>重新整理</button>
      </div></div>`;
  }
  $('mapActions').insertAdjacentHTML('beforeend', `
    <div id="traffic">
      <button id="layerBtn" aria-expanded="false" aria-controls="layerPanel">${icons.layers}圖層<span hidden></span></button>
      <section id="layerPanel" hidden aria-label="地圖圖層">
        <header><h2>地圖圖層</h2><button id="layerClose" aria-label="關閉圖層面板">×</button></header>
        <div id="layerReplay" hidden>回放期間暫停公車和國道路況<button>回到即時</button></div>
        ${section('bus','公車位置','市區公車、跨縣市客運',`
          <div class="layerFilter">
            <select id="busArea" aria-label="公車服務區域">${Object.entries(areas).map(([id,s])=>'<option value="'+id+'">'+s+'</option>').join('')}</select>
            <input id="busFind" type="search" placeholder="路線或車牌" aria-label="篩選公車路線或車牌">
          </div>
          <div id="busList" class="layerResults"></div>
          <button id="busLocate" class="layerLocate" hidden>在地圖上查看</button>`)}
        ${section('road','高速公路路況','依國道路段與行車方向顯示',`
          <div class="roadScale" aria-label="速率，單位為公里每小時">
            ${['80+','60–79','40–59','20–39','<20'].map((s,i)=>'<span style="--level:'+levels[i+1][1]+'">'+s+'</span>').join('')}
          </div>
          <div class="layerFilter"><select id="roadName" aria-label="選擇國道"><option value="">全部道路</option></select>
            <select id="roadDir" aria-label="選擇方向"><option value="">雙向</option><option value="NW">北上／西向</option><option value="SE">南下／東向</option></select></div>
          <input id="roadFind" type="search" aria-label="搜尋交流道" placeholder="搜尋交流道或路段">
          <div id="roadList" class="layerResults"></div>
          <button id="roadLocate" class="layerLocate" hidden>查看所選路段</button>`)}
        <div class="layerRail"><b>鐵路</b>${railIds.map((k,i)=>'<label><input type="checkbox" data-rail="'+k+'">'+['臺鐵','高鐵','北捷'][i]+'</label>').join('')}</div>
        <footer>資料來自 <a href="https://data.taipei/" target="_blank" rel="noopener">雙北公車</a>、<a href="https://tdx.transportdata.tw/" target="_blank" rel="noopener">TDX</a>、<a href="https://tisvcloud.freeway.gov.tw/" target="_blank" rel="noopener">高速公路局</a> · km/h</footer>
      </section>
    </div>`);

  const panel = $('layerPanel'), button = $('layerBtn');
  const byTime = new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',hour12:false,hour:'2-digit',minute:'2-digit',second:'2-digit'});
  const time = ms => byTime.format(ms);
  const clean = s => String(s).trim().normalize('NFKC').replace(/臺/g,'台').toLowerCase();
  const state = {bus:{}, road:{}};
  const localFeeds = {Taipei:'blobbus', NewTaipei:'ntpcbus'};
  const snapshots = new Map(), failures = new Map();
  const source = k => 'traffic-' + k;
  let map, freeways, routes, popup, replay = false, filming = false, enabled = false;
  const active = key => enabled && !replay && !filming && $('t-' + key).checked;
  const visible = key => active(key) && !document.hidden;
  function openPanel(open) {
    if (open) window.liveLocation?.close();
    panel.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    if (open) {
      popup?.remove();
      for (const k of railIds) panel.querySelector('[data-rail="'+k+'"]').checked = $('t-'+k).checked;
    }
  }
  function status(key, text, retry = false) {
    const label = $(key+'Status');
    if (label.textContent !== text) label.textContent = text;
    $(key+'Retry').hidden = !retry;
    label.classList.toggle('stale',retry);
  }

  function vehicleIcon() {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 56;
    const c = cv.getContext('2d');
    c.beginPath(); c.arc(28,28,25,0,Math.PI*2);
    c.fillStyle='#076971'; c.fill(); c.strokeStyle='#ecfffe'; c.lineWidth=3; c.stroke();
    c.beginPath(); c.roundRect(15,11,26,31,6); c.fillStyle='#e8fffc'; c.fill();
    c.fillRect(18,39,5,6); c.fillRect(33,39,5,6);
    c.fillStyle='#06424f'; c.fillRect(18,18,20,11);
    c.fillRect(22,13,12,2); c.fillRect(18,34,4,3); c.fillRect(34,34,4,3);
    return c.getImageData(0,0,56,56);
  }
  const empty = () => ({type:'FeatureCollection', features:[]});
  function mount(key) {
    const id = source(key);
    if (!map?.getLayer('rail') || map.getSource(id)) return;
    const bus = key === 'bus';
    map.addSource(id, {type:'geojson', data:empty(), ...(bus ? {cluster:true,clusterMaxZoom:12,clusterRadius:38} : {})});
    const add = (name,type,paint,layout = {},filter) => map.addLayer({
      id:name,type,source:id,layout,paint,...(filter ? {filter} : {})
    }, bus ? undefined : 'rail-glow');
    if (bus) {
      const group = ['has','point_count'], single = ['!',group];
      if (!map.hasImage('traffic-vehicle')) map.addImage('traffic-vehicle',vehicleIcon(),{pixelRatio:2});
      add('bus-group','circle',{'circle-color':'#076971','circle-radius':['step',['get','point_count'],14,10,17,100,20],
        'circle-stroke-color':'#c3f5ea','circle-stroke-width':1.8},{},group);
      add('bus-count','symbol',{'text-color':'#ffffff'},{'text-field':['get','point_count_abbreviated'],
        'text-font':['Noto Sans Bold'],'text-size':12,'text-allow-overlap':true},group);
      add('bus-pin','symbol',{'text-color':'#ffffff','text-halo-color':'#063448','text-halo-width':2},
        {'icon-image':'traffic-vehicle','icon-size':['interpolate',['linear'],['zoom'],8,.52,14,.9,17,1.1],
          'icon-allow-overlap':true,'text-optional':true,'text-font':['Noto Sans Bold'],'text-size':12,
          'text-offset':[0,1.75],'text-field':['step',['zoom'],'',14,['get','label']]},single);
    } else {
      const zoom = (a,b,c) => ['interpolate',['linear'],['zoom'],7,a,11,b,15,c];
      const layout = {'line-cap':'round','line-join':'round'};
      add('road-casing','line',{'line-color':'#142737','line-opacity':.55,'line-width':zoom(3.8,6.4,9.4),'line-offset':zoom(1.2,2.4,3)},layout);
      add('road-line','line',{'line-color':['get','color'],'line-width':zoom(2.5,4.6,7.3),'line-offset':zoom(1.2,2.4,3)},layout);
    }
  }
  function push(key, features) {
    if (!map?.getSource(source(key))) return;
    map.getSource(source(key)).setData({type:'FeatureCollection',features});
  }
  function locate(key) {
    const items = state[key].matches || [];
    const bounds = new maplibregl.LngLatBounds();
    for (const row of items) {
      if (key === 'bus') bounds.extend([row.lon,row.lat]);
      else for (const p of row.shape) bounds.extend(p);
    }
    if (bounds.isEmpty()) return;
    openPanel(false);
    map.fitBounds(bounds,{padding:{left:innerWidth>880?340:42,right:55,top:innerWidth<580?195:100,bottom:130},maxZoom:15.6,duration:700});
  }

  const safeSpeed = s => Number.isFinite(s) && s >= 0 && s <= 250;
  const speed = row => row.level === -1 ? '道路封閉' : safeSpeed(row.speed) ? Math.round(row.speed)+' km/h' : '未提供車速';
  function busLabel(b) {
    const route = routes?.[b.city]?.[b.route];
    return b.line || route?.[0] || '路線 ' + b.route;
  }
  function destination(b) {
    const route = routes?.[b.city]?.[b.route];
    const dest = b.dir === 0 ? route?.[2] : b.dir === 1 ? route?.[1] : null;
    return dest ? '往 ' + dest : ['去程','返程'][b.dir] || '';
  }
  function roadTitle(row) { return row.name + ' · ' + (directions[row.dir] || row.dir); }
  function lineText(row) { return row.from + ' 至 ' + row.to; }
  function showFeature(key, row, center, zoom = false) {
    popup?.remove();
    const bus = key === 'bus';
    const dom = document.createElement('div');
    dom.className = 'trafficInfo';
    const add = (tag,txt) => {
      const child = document.createElement(tag);
      child.textContent = txt; dom.append(child);
    };
    dom.style.setProperty('--traffic-color', bus ? '#1b9998' : row.color);
    add('small',bus ? (areas[row.city] + ' · ' + row.id) : roadTitle(row));
    add('b',bus ? [busLabel(row),destination(row)].filter(Boolean).join('　') : lineText(row));
    if (bus) add('span',speed(row) + ' · ' + time(row.at) + ' 定位');
    else {
      const duration = row.seconds > 0 && row.level > 0 ? ' · 約 ' + Math.ceil(row.seconds/60) + ' 分' : '';
      add('span',(row.level !== -1 ? row.desc + ' · ' : '') + speed(row) + duration);
      add('small','高公局 · ' + time(row.at) + ' 更新');
    }
    if (zoom) {
      openPanel(false);
      map.easeTo({center,zoom:bus ? 15.5 : 12.2,duration:550});
    }
    popup = new maplibregl.Popup({className:'livePopup',maxWidth:'270px',offset:18,closeOnClick:false,focusAfterOpen:false})
      .setLngLat(center).setDOMContent(dom).addTo(map);
    popup.layerKey = key;
    popup.recordId = row.id;
  }
  function list(key, results) {
    const el = $(key+'List');
    el.replaceChildren();
    for (const row of results) {
      const bus = key === 'bus';
      const b = document.createElement('button');
      const l = document.createElement('span'), r = document.createElement('small');
      if (bus) {
        l.textContent = [busLabel(row),destination(row)].filter(Boolean).join(' · ');
        r.textContent = row.id;
        b.onclick = () => showFeature(key, row, [row.lon,row.lat], true);
      } else {
        const label = roadTitle(row) + '　' + lineText(row);
        l.textContent = label;
        r.textContent = speed(row);
        b.title = label + ' · ' + time(row.at) + ' 更新';
        b.style.setProperty('--traffic-color',row.color);
        if (row.shape.length) b.onclick = () => showFeature(key,row,row.shape[Math.floor(row.shape.length/2)],true);
        else {
          b.disabled = true;
          l.textContent += '（僅提供車速）';
          b.title += ' · 尚無對應的路段地圖';
        }
      }
      b.append(l,r); el.append(b);
    }
  }
  // 國道抓不到新資料時，最多沿用 15 分鐘，畫面會標出資料時間
  const ageLimit = key => key === 'bus' ? 180000 : state.road.issue ? 900000 : 300000;
  function render(key) {
    if (!active(key)) return;
    const info = state[key];
    if (!info.data) return;
    const bus = key === 'bus';
    const term = clean($(key+'Find').value);
    const road = $('roadName').value, dir = $('roadDir').value;
    const limit = ageLimit(key);
    const now = Date.now();
    const fresh = ms => ms && ms <= now + 120000 && now-ms < limit;
    const rows = info.data.filter(row => fresh(row.at));
    const routeMatch = bus && term && rows.some(row => clean(busLabel(row)).includes(term));
    const matches = rows.filter(row => {
      if (bus) return !term || (routeMatch ? clean(busLabel(row)).includes(term) :
        clean([row.id,row.route,destination(row)].join(' ')).includes(term));
      return (!road || row.name === road) && (!dir || dir.includes(row.dir))
        && (!term || clean(row.name + lineText(row)).includes(term));
    });
    info.matches = matches;
    const stale = info.data.length && rows.length === 0;
    let text = (bus ? matches.length + ' 輛' : matches.length + ' 路段') + ' · ' + (info.at ? time(info.at) : '本次無回報');
    if (stale) text = '資料過期，已隱藏 · ' + time(info.at);
    else if (info.issue) text = info.issue + ' · ' + text;
    else if (term && !matches.length) text = '沒有符合條件的' + (bus ? '公車' : '路段');
    status(key, text, !!stale && !info.issue);
    $(key+'Locate').hidden = !matches.some(row=>bus || row.shape.length);
    const limited = term || road || dir;
    const results = bus ? (term ? matches.slice(0,16) : []) :
      (limited ? matches : matches.filter(r => r.level === -1 || r.level >= 4)).slice().sort((a,b)=>a.speed-b.speed).slice(0,limited?100:3);
    list(key,results);
    push(key, matches.filter(r=>bus || r.shape.length).map(row=>({
      type:'Feature',properties:bus ? {id:row.id, label:busLabel(row)} : {id:row.id, color:row.color},
      geometry:bus ? {type:'Point',coordinates:[row.lon,row.lat]} : {type:'LineString',coordinates:row.shape},
    })));
    if (popup?.layerKey === key && popup.isOpen()) {
      const current = matches.find(r=>r.id === popup.recordId);
      if (current) showFeature(key,current,bus ? [current.lon,current.lat] : popup.getLngLat());
      else popup.remove();
    }
  }
  async function json(url, signal) {
    const res = await fetch(url, {signal});
    if (!res.ok) {
      const error = await res.json().catch(()=>null);
      const limited = res.status === 429 || error?.status === 429;
      throw new Error(limited ? '達流量上限' : '暫時無法連線');
    }
    return res.json();
  }
  // 雙北開放資料支援跨來源讀取。可直接解壓縮時，不經過 Worker 和 TDX。
  async function localBuses(bucket, signal) {
    const res = await fetch('https://tcgbusfs.blob.core.windows.net/' + bucket + '/GetBusData.gz',
      {signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
    if (!res.ok) throw new Error(res.status === 429 ? '達流量上限' : '更新失敗');
    const bytes = new Uint8Array(await res.arrayBuffer());
    const body = new Response(bytes);
    const data = await (bytes[0] === 31 && bytes[1] === 139 ?
      new Response(body.body.pipeThrough(new DecompressionStream('gzip'))) : body).json();
    const date = s => Date.parse(String(s).replaceAll('/','-').replace(' ','T') + '+08:00');
    const number = s => s != null && s !== '' && Number.isFinite(+s) ? +s : null;
    const items = [];
    for (const b of data.BusInfo) {
      if (+b.DutyStatus !== 1 || +b.BusStatus === 99 || !b.BusID || !+b.RouteID) continue;
      const lon = +b.Longitude, lat = +b.Latitude, at = date(b.DataTime);
      if (!at || !(lon >= 118 && lon <= 123 && lat >= 21 && lat <= 27)) continue;
      items.push({id:b.BusID,route:String(b.RouteID),dir:number(b.GoBack),lon,lat,
        az:number(b.Azimuth),speed:number(b.Speed),at});
    }
    return {items,updated:date(data.EssentialInfo?.UpdateTime)};
  }
  // 短時間切換圖層、區域和分頁不重抓。冷卻時間依來源計算，避免一家中斷拖累其他圖層。
  async function snapshot(id, signal) {
    const failed = failures.get(id);
    if (failed?.until > Date.now()) throw failed.error;
    const recent = snapshots.get(id);
    if (recent?.until > Date.now()) return recent;
    const bucket = localFeeds[id], period = bucket || id === 'freeway' ? 60000 : 90000;
    const path = '/layers/' + (id === 'freeway' ? id : 'bus/' + id);
    try {
      let data;
      if (bucket && window.DecompressionStream) {
        try { data = await localBuses(bucket,signal); }
        catch (e) { if (signal.aborted || e.message === '達流量上限') throw e; }
      }
      if (!data) data = await window.railData.api(path,signal);
      const value = {data,until:Date.now() + (data.stale ? 25000 : period)};
      failures.delete(id);
      snapshots.delete(id);
      if (snapshots.size >= 5) snapshots.delete(snapshots.keys().next().value);
      snapshots.set(id,value);
      return value;
    } catch (error) {
      if (!signal.aborted) {
        const until = Math.max(error.retryAt || 0, Date.now() + (failed ? 300000 : 120000));
        failures.set(id,{error,until});
      }
      throw error;
    }
  }
  async function update(key) {
    if (!visible(key)) return;
    const info = state[key];
    clearTimeout(info.next);
    info.controller?.abort();
    const controller = new AbortController(), signal = controller.signal;
    info.controller = controller;
    const timeout = setTimeout(()=>controller.abort(),15500);
    if (!info.data) status(key,'讀取中…');
    const bus = key === 'bus';
    let delay = 120000;
    try {
      const area = $('busArea').value;
      const cities = area === 'Twin' ? ['Taipei','NewTaipei'] : [area];
      const requests = bus ? cities : ['freeway'];
      const meta = bus ? (cities.some(c=>c === 'Taipei' || c === 'NewTaipei') && !routes ? '/live/bus-routes.json' : '') :
        !freeways ? '/live/freeways.json' : '';
      const [files, values] = await Promise.all([
        meta && json(meta,signal),
        Promise.allSettled(requests.map(id=>snapshot(id,signal))),
      ]);
      if (controller !== info.controller) return;
      if (files && bus) routes = files;
      else if (files) {
        freeways = files;
        const roads = new Set(Object.values(files).map(s=>s[0]));
        for (const name of [...roads].sort((a,b)=>a.localeCompare(b,'zh-TW',{numeric:true}))) $('roadName').add(new Option(name,name));
        const road = $('roadName');
        if (roads.has(road.dataset.initial)) road.value = road.dataset.initial;
        delete road.dataset.initial;
      }
      const ok = values.filter(v=>v.status === 'fulfilled');
      delay = Math.max(1000, Math.min(...values.map((v,i) =>
        v.value?.until || failures.get(requests[i])?.until || Date.now()+120000)) - Date.now());
      if (!ok.length) throw values[0].reason;
      info.issue = ok.length !== requests.length ? '部分來源中斷' : ok.some(v=>v.value.data.stale) ? '暫用上次資料' : '';
      const fresh = new Map();
      let at = 0;
      values.forEach((result,i)=>{
        if (result.status !== 'fulfilled') return;
        const data = result.value.data;
        at = Math.max(at, data.updated || 0);
        for (const row of data.items) {
          if (bus) {
            if (!fresh.has(row.id) || fresh.get(row.id).at < row.at) fresh.set(row.id,{...row,city:cities[i]});
          } else {
            const [name,dir,from,to,shape] = freeways[row.id] || [];
            if (!name) continue;
            const [desc,color] = levels[row.level] || ['無資料','#8899ac'];
            fresh.set(row.id,{...row,name,dir,from,to,shape,desc,color});
          }
        }
      });
      info.at = at; info.data = [...fresh.values()];
      render(key);
    } catch (e) {
      if (controller !== info.controller) return;
      const tdx = bus && !['Taipei','NewTaipei','Twin'].includes($('busArea').value);
      info.issue = e.limit || e.message === '達流量上限' ? '達流量上限' : tdx ? 'TDX 暫無回應' : '更新失敗';
      if (info.data) render(key);
      else status(key,info.issue + '，' + Math.ceil(delay/60000) + ' 分鐘內重試');
    } finally {
      clearTimeout(timeout);
      if (controller === info.controller && visible(key)) {
        info.next = setTimeout(()=>update(key),Math.min(delay,2147483647));
        clearTimeout(info.expire);
        if (info.issue && info.matches?.length) {
          const expire = Math.max(...info.matches.map(r=>r.at)) + ageLimit(key);
          if (expire < Date.now() + delay) info.expire = setTimeout(()=>render(key),Math.max(0,expire-Date.now()));
        }
      }
    }
  }

  function reset(key) {
    const info = state[key];
    clearTimeout(info.next);
    clearTimeout(info.expire);
    info.controller?.abort(); info.controller = null;
    info.data = info.matches = null;
    push(key,[]);
    $(key+'List').replaceChildren();
    $(key+'Locate').hidden = true;
    if (popup?.layerKey === key) popup.remove();
  }
  function apply(key) {
    reset(key);
    const on = $('t-'+ key).checked;
    $(key+'Options').hidden = !on || replay;
    if (on && !replay) {
      mount(key);
      status(key,'等待地圖…');
      update(key);
    } else status(key, on ? '回放期間暫停' : key === 'bus' ? '市區公車、跨縣市客運' : '依國道路段與行車方向顯示');
    const count = ['bus','road'].filter(active).length;
    button.querySelector('span').hidden = !count;
    button.querySelector('span').textContent = count;
    document.body.classList.toggle('traffic-on',count > 0);
  }
  function pause(sim, film) {
    if (sim === replay && film === filming) return;
    replay = sim; filming = film;
    if (film) openPanel(false);
    $('layerReplay').hidden = !sim;
    for (const key of ['bus','road']) apply(key);
  }
  for (const key of ['bus','road']) {
    $('t-'+key).autocomplete = 'off';
    $('t-'+key).checked = false;
    $('t-'+key).onchange = () => apply(key);
    $(key+'Retry').onclick = () => update(key);
    $(key+'Find').oninput = () => render(key);
    $(key+'Locate').onclick = () => locate(key);
  }
  $('busArea').onchange = () => { $('busFind').value=''; apply('bus'); };
  $('roadDir').onchange = $('roadName').onchange = () => render('road');
  for (const k of railIds) {
    const input = panel.querySelector('[data-rail="'+k+'"]');
    input.onchange = () => {
      const original = $('t-'+k);
      original.checked = input.checked;
      original.dispatchEvent(new Event('change'));
    };
    $('t-'+k).addEventListener('change',e=>{ input.checked=e.target.checked; });
  }
  $('layerReplay').querySelector('button').onclick = () => $('tLive').click();
  $('layerClose').onclick = () => { openPanel(false); button.focus(); };
  button.onclick = () => openPanel(panel.hidden);
  document.addEventListener('pointerdown',e=>{
    if (!panel.hidden && !$('traffic').contains(e.target)) openPanel(false);
  });
  document.addEventListener('keydown',e=>{
    if (!panel.hidden && e.key === 'Escape') { openPanel(false); button.focus(); }
  });
  document.addEventListener('visibilitychange',()=>{
    for (const key of ['bus','road']) if (active(key)) {
      if (document.hidden) {
        clearTimeout(state[key].next);
        clearTimeout(state[key].expire);
        state[key].controller?.abort();
        state[key].controller = null;
      }
      else { render(key); update(key); }
    }
  });

  function hit(point) {
    const layers = ['bus-group','bus-pin','road-line'].filter(n=>map.getLayer(n));
    if (!layers.length) return false;
    const nearby = map.queryRenderedFeatures([[point.x-5,point.y-5],[point.x+5,point.y+5]],{layers});
    const feature = nearby.find(f=>f.layer.id !== 'road-line') || map.queryRenderedFeatures(point,{layers}).find(f=>f.layer.id === 'road-line') || nearby[0];
    if (!feature) { popup?.remove(); return false; }
    const {properties,geometry,layer} = feature;
    if (layer.id === 'bus-group') {
      map.easeTo({center:geometry.coordinates,zoom:Math.min(map.getZoom()+2.25,14.2),duration:540});
      return true;
    }
    const key = layer.id === 'bus-pin' ? 'bus' : 'road';
    const row = state[key].matches?.find(r=>String(r.id) === String(properties.id));
    if (!row || !active(key)) return false;
    showFeature(key,row,key === 'bus' ? geometry.coordinates : map.unproject(point));
    return true;
  }
  window.liveTraffic = {
    dismiss() { openPanel(false); popup?.remove(); },
    attach(m, sim) {
      map = m; enabled = true; replay = sim; filming = !!window.liveFilm?.active;
      // 只在使用者從查詢頁送出表單時開圖層。移除一次性條件，重新整理仍以鐵路為主。
      const url = new URL(location.href), q = url.searchParams, layer = q.get('layer');
      if (!sim && !filming && (layer === 'bus' || layer === 'freeway')) {
        const key = layer === 'bus' ? 'bus' : 'road';
        if (key === 'bus') {
          $('busArea').value = Object.hasOwn(areas,q.get('area')) ? q.get('area') : 'Twin';
          $('busFind').value = (q.get('pick') || q.get('find') || '').slice(0,50);
        } else {
          $('roadName').dataset.initial = (q.get('pick') || q.get('road') || '').slice(0,50);
          $('roadDir').value = ['NW','SE'].includes(q.get('dir')) ? q.get('dir') : '';
          $('roadFind').value = (q.get('find') || '').slice(0,50);
        }
        $('t-'+key).checked = true;
        for (const name of ['layer','pick','area','find','dir','road']) q.delete(name);
        history.replaceState(history.state,'',url);
        openPanel(true);
      }
      $('layerReplay').hidden = !sim;
      for (const key of ['bus','road']) apply(key);
    },
    restore() {
      for (const k of ['bus','road']) if (active(k)) { mount(k); render(k); }
    },
    hit, pause,
    get active() { return active('bus') || active('road'); },
  };
})();
