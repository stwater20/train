/* 電影視角只接手相機。查車結果、原本的追蹤對象與網址留在 live.js。 */
'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const cameraIcon = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-4v12l-6-4z"/></svg>`;
  $('fCam').insertAdjacentHTML('afterend', '<button id="fMovie">電影視角</button>');
  $('toolsPanel').querySelector('.tgame').insertAdjacentHTML('afterend',
    '<a class="tgame" href="/live/?intro=1">' + cameraIcon + '<b>重播台灣鐵道開場</b></a>');
  $('mapActions').insertAdjacentHTML('beforeend', `<button id="filmStart">${cameraIcon}電影視角</button>`);
  document.querySelector('main').insertAdjacentHTML('beforeend', `
    <section id="film" aria-label="電影視角" hidden>
      <div class="filmTop">
        <a class="filmHome" href="/" aria-label="台灣鐵道首頁"><img width="32" height="32" src="/icons/icon.svg" alt=""><span>台灣鐵道</span></a>
        <a class="filmBrand" href="https://sectools.tw/?utm_source=train-game&amp;utm_medium=referral&amp;utm_campaign=live-film" target="_blank" rel="noopener" aria-label="SecTools.tw（另開分頁）"><span>SecTools<b>.tw</b></span></a>
        <button id="filmDJ" type="button" aria-label="DJ 模式" aria-pressed="false" title="自動鏡位跟著重拍切鏡，列車與地圖隨音樂變化">DJ</button>
        <button id="filmSound" aria-controls="music" aria-label="選擇配樂" aria-expanded="false">
          <svg viewBox="0 0 18 18" width="16" height="16" aria-hidden="true" fill="currentColor"><path d="M5 3 16 1v12a2.7 2.7 0 1 1-1.8-2.5V5L7 6.5V15a2.7 2.7 0 1 1-2-2.6z"/></svg>
          <span id="filmSoundText">配樂</span>
        </button>
        <button id="filmExit">離開</button>
      </div>
      <div class="filmWait" role="status">
        <i aria-hidden="true"></i><span id="filmStatus"></span><div id="filmQuota" hidden></div>
        <button id="filmPeak" hidden>看 07:30 尖峰回放</button>
        <button id="filmTry" hidden>重新載入班次</button>
        <button id="filmBack" hidden>返回地圖</button>
      </div>
      <div class="filmFoot">
        <div class="filmCaption">
          <div class="filmKicker" id="filmInfo"></div>
          <h2 id="filmTitle"></h2>
          <p id="filmStation"></p>
        </div>
        <div class="filmControls">
          <button id="filmAngle" title="切換鏡位">${cameraIcon}<span>自動鏡位</span></button>
          <button id="filmNext">換一班車</button>
        </div>
      </div>
    </section>`);
  const film = $('film'), sound = $('filmSound');
  const shot = $('filmAngle').querySelector('span');
  const wait = film.querySelector('.filmWait');
  const score = window.liveScore;
  const shots = [
    { name:'跟車', pitch:61, zoom:16.15, bearing:-28 },
    { name:'側拍', pitch:54, zoom:15.85, bearing:-75 },
    { name:'俯瞰', pitch:25, zoom:13.85, bearing:-38 },
  ];
  // 所有鏡頭都留在軌道同一側，切換時車頭不會突然朝反方向跑。
  const djShots = [
    shots[0],
    { name:'側拍', pitch:58, zoom:16.05, bearing:-83 },
    { name:'俯瞰', pitch:24, zoom:14.8, bearing:-54 },
    { name:'前側', pitch:56, zoom:16.1, bearing:-122 },
  ];
  const direction = t => 90 + (t.ang || 0) * 180 / Math.PI;
  const turn = (a,b) => ((b - a) % 360 + 540) % 360 - 180;
  const ease = k => k * k * (3 - 2 * k);
  const mix = (a,b,k) => a + (b - a) * k;
  const update = (id, text) => { text=window.railLocale?.message?.(text)||text; if ($(id).textContent !== text) $(id).textContent = text; };

  let context, map, target, saved, source, timer, restoreTime;
  let active = false, selected = false, next = false;
  let angle, started, last, lastCaption, inPoint, montage;
  function resetCamera() {
    montage = null;
    $('filmAngle').title = '切換鏡位';
  }
  let sampleOffered = false;
  function showStatus(text, offer = false, failed = false) {
    sampleOffered = failed && !!offer;
    const quota = failed && context?.quota?.();
    $('filmQuota').hidden = !quota;
    if (quota && $('filmQuota').innerHTML !== quota) $('filmQuota').innerHTML = quota;
    $('filmStatus').hidden = !!quota;
    if (!quota) update('filmStatus', text);
    wait.hidden = false;
    wait.classList.toggle('busy', !offer && !failed);
    $('filmPeak').hidden = !offer;
    update('filmPeak', failed ? '看 ' + context?.example() + ' 範例回放' : '看 07:30 尖峰回放');
    $('filmTry').hidden = !failed || !!quota;
    $('filmBack').hidden = !failed;
    film.querySelector('.filmFoot').hidden = true;
  }
  function start(useSelection = false) {
    if (active) return;
    window.liveLocation?.close();
    active = true; next = false; selected = useSelection;
    source = useSelection ? $('fMovie') : $('filmStart');
    angle = reduced.matches ? 2 : -1;
    shot.textContent = angle < 0 ? '自動鏡位' : shots[angle].name;
    showStatus('正在尋找行駛中的列車…');
    document.body.classList.add('is-film');
    film.hidden = false;
    if (map) {
      map.stop();
      map.getCanvas().inert = true;
    }
    if (!context) score?.scene(null, null, (Date.now() / 1000 + 28800) % 86400, false);
    score?.enter();
    $('filmExit').focus({preventScroll:true});
    timer = setTimeout(() => {
      if (!target && (!$('filmQuota').hidden || !$('filmPeak').hidden || !$('filmTry').hidden)) return;
      if (!target) {
        showStatus('地圖或班次載入較久，可離開後再試');
        wait.classList.remove('busy');
      }
    }, 16000);
  }
  function leave() {
    if (!active) return;
    clearTimeout(timer);
    active = false; film.hidden = true;
    resetCamera();
    document.body.classList.remove('is-film');
    score?.leave();
    restoreTime?.(); restoreTime = null;
    if (map) {
      map.getCanvas().inert = false;
      if (saved) map.jumpTo(saved);
      if (saved) context.paint(context.follow());
    }
    target = saved = null;
    source.focus({preventScroll:true});
  }
  function snapshot() {
    return { center:map.getCenter(), zoom:map.getZoom(), pitch:map.getPitch(), bearing:map.getBearing(), padding:map.getPadding() };
  }
  function board(t, ts) {
    const first = !saved;
    inPoint = snapshot();
    if (first) saved = inPoint;
    started = last = ts; lastCaption = -Infinity;
    target = t; next = false; selected = false;
    resetCamera();
    context.paint(t);
    wait.hidden = true;
    film.querySelector('.filmFoot').hidden = false;
    clearTimeout(timer);
    // 切到另一區的車時，拉到能看見兩地的高度再跟上，避免貼地橫掃整座島。
    const [lon, lat] = context.coords(t);
    const distance = Math.hypot(lon - inPoint.center.lng, lat - inPoint.center.lat);
    inPoint.far = distance > .12 && inPoint.zoom > 11;
    inPoint.duration = reduced.matches ? 0 : inPoint.far ? 4300 : first ? 3900 : 2400;
    inPoint.heading = direction(t);
  }
  function rhythmCamera(ts, t, opts) {
    const m = window.liveBeat;
    // 第一次進入從當下取景接手。暫停、換曲、跳播及切回分頁都不補切。
    if (!montage) {
      montage = { index:0, at:ts-900, heading:map.getBearing()-djShots[0].bearing, push:0, last:ts };
      if (active) $('filmAngle').title = '節拍運鏡，點按切換手動鏡位';
    }
    const e = montage, dt = Math.min(100,ts-e.last);
    const bar = Math.floor(m.beats / 4);
    let snap = false;
    const continuous = m.on && m.track === e.track && m.tempo === e.tempo &&
      ts - e.last < 400 && m.beats > e.beats && m.beats - e.beats < 1;
    if (continuous && bar > Math.floor(e.beats / 4) && m.bar < .15) {
      const strong = m.accent >= .94 || (bar % 2 === 0 && m.accent > .48);
      // 重拍直接切到下一個景別。較弱的小節只讓鏡頭順勢推近，快歌也有閱讀畫面的時間。
      if (strong && ts - e.at >= 1750) {
        e.index = (e.index + 1) % djShots.length;
        e.at = ts;
        e.heading = direction(t);
        snap = true;
      }
      e.push = .19 * m.accent;
    }
    e.last = ts; e.beats = m.beats; e.track = m.on ? m.track : null; e.tempo = m.tempo;
    e.heading += turn(e.heading, direction(t)) * (1 - Math.exp(-dt / 680));
    e.push *= Math.exp(-dt / 270);
    const lens = djShots[e.index];
    const glide = m.on ? Math.sin(m.bar * 2 * Math.PI) : 0;
    const k = 1 - Math.exp(-dt / 540);
    // 只有過拍當下快速換景，其他時間平滑跟車，始終以同一列車為中心。
    opts.zoom = snap ? lens.zoom + e.push : mix(map.getZoom(), lens.zoom + glide * .12 + e.push, k);
    opts.pitch = snap ? lens.pitch : mix(map.getPitch(), lens.pitch, k);
    opts.bearing = map.getBearing() + turn(map.getBearing(), e.heading + lens.bearing + 5 * glide) * (snap ? 1 : k);
    if (snap && active) $('filmAngle').title = '節拍運鏡 · ' + lens.name + '，點按切換手動鏡位';
  }
  // 一般地圖只有使用者明確選擇追蹤視角，才接手運鏡。
  function chaseCamera(ts,t,opts) {
    if (!t || !window.liveBeat?.dj || reduced.matches) {
      montage = null;
      return false;
    }
    rhythmCamera(ts,t,opts);
    return true;
  }
  function camera(ts, t) {
    const [lon, lat] = context.coords(t);
    const dt = Math.min(100, ts - last); last = ts;
    const elapsed = ts - started;
    const p = inPoint, progress = p.duration ? Math.min(1, elapsed / p.duration) : 1;
    const automatic = angle < 0 && !reduced.matches;
    const dj = automatic && window.liveBeat?.dj;
    if (!dj && montage) resetCamera();
    const name = dj ? '節拍運鏡' : angle >= 0 ? shots[angle].name : '自動鏡位';
    const caption=window.railLocale?.message?.(name)||name;
    if (shot.textContent !== caption) shot.textContent = caption;
    const index = dj ? 0 : angle >= 0 ? angle : automatic ? Math.floor(elapsed / 16500) % shots.length : 2;
    const lens = shots[index];
    const drift = automatic ? Math.sin(elapsed / 5700) : 0;
    const zoom = lens.zoom + drift * .21;
    const bearing = reduced.matches ? 0 : direction(t) + lens.bearing + drift * 9;
    const opts = {center:[lon, lat], padding:{left:0,right:0,top:0,bottom:0}};
    if (progress < 1) {
      const k = ease(progress);
      const move = p.far ? ease(Math.min(1, Math.max(0, (progress - .15) / .6))) : 1 - (1 - progress) ** 5;
      opts.center = [mix(p.center.lng, lon, move), mix(p.center.lat, lat, move)];
      opts.zoom = mix(p.zoom, zoom, k) - (p.far ? Math.sin(Math.PI * progress) ** 2 * 6.5 : 0);
      opts.bearing = p.bearing + turn(p.bearing, p.heading + lens.bearing) * k;
      opts.pitch = mix(p.pitch, lens.pitch, k) * (p.far ? 1 - Math.sin(Math.PI * progress) : 1);
      for (const side in opts.padding) opts.padding[side] = p.padding[side] * (1 - k);
    } else if (dj) {
      rhythmCamera(ts, t, opts);
    } else {
      const k = reduced.matches ? 1 : 1 - Math.exp(-dt / 1520);
      opts.zoom = mix(map.getZoom(), zoom, k);
      opts.pitch = mix(map.getPitch(), lens.pitch, k);
      opts.bearing = map.getBearing() + turn(map.getBearing(), bearing) * k;
    }
    map.jumpTo(opts);
  }
  // 每節車的前後端各自投影，依遠近畫側板、端面和車頂。長度是地圖示意比例。
  function drawConsist(c, t, paint, track, zoom, pitch, width, djHeadlamp) {
    const count = t.sys === 'trtc' ? 4 : t.sys === 'thsr' ? 7 : 6;
    const length = Math.min(width * .78 / count, 56, 36 * 2 ** ((zoom - 15) * .57));
    const tilt = pitch * Math.PI / 180, cos = Math.cos(tilt);
    const joints = Array.from({length:count + 1}, (_, i) => track((i - count / 2) * length));
    const music = window.liveBeat;
    const strength = music?.on ? music.strength : 0;
    const dj = music?.on && music.dj;
    if (dj) djHeadlamp(c,joints[count],Math.max(6,length*.24));
    // 光色只在車身表面移動，不遮住軌道路線。
    const glint = music?.on ? music.bar * (count + 3) - 1.5 : -10;
    // 車身、窗戶和頭燈分別依播放進度調光。
    c.save();
    c.beginPath();
    for (const [x,y] of joints) c.lineTo(x, y);
    c.strokeStyle = '#091222bb'; c.lineWidth = length * .24; c.lineCap = 'round';
    c.shadowColor = '#020512'; c.shadowOffsetY = 4; c.shadowBlur = 6; c.stroke();
    c.restore();
    const order = Array.from({length:count}, (_, i) => i).sort((a,b) => joints[a][1] - joints[b][1]);
    function rect(color, x, y, w, h) {
      c.fillStyle = color; c.fillRect(x,y,w,h);
    }
    for (const i of order) {
      const front = i === count - 1, tail = i === 0;
      const sheen = strength * Math.exp(-1.5 * (glint - i - .5) ** 2);
      const [x,y] = joints[i], [endX,endY] = joints[i+1];
      const u = (endX - x) / 54, v = (endY - y) / 54;
      const a = -v / cos, b = u * cos, height = Math.hypot(u, a) * Math.sin(tilt);
      const side = u > 0 ? 6 : -6;
      // 可見側的窗帶、車門與塗裝
      c.save();
      c.transform(u, v, 0, height, x + a * side, y + b * side - height * 12);
      rect('#091422',0,1,54,11);
      rect(paint.body,1,0,52,10);
      rect(paint.s1,1,6,52,3);
      if (paint.s2) rect(paint.s2,1,8,52,1.3);
      rect(paint.cab,1,1.5,52,4.7);
      if (sheen > .04) { c.shadowBlur = (dj ? 12 : 6) * sheen; c.shadowColor = dj ? '#bdfbff' : '#ffca75'; }
      for (let k = 4; k <= 46; k += 5) {
        if ((front && k > 40) || (tail && k < 10)) continue;
        rect(dj ? (i%2 ? '#ec98ed' : '#7ae6ff') : k % 2 ? '#ffd294' : '#fff1bd',k,2,3.7,3.3);
        c.globalAlpha = Math.min(1,sheen * (dj ? 2 : .5));
        rect('#ffffff',k,2,3.7,3.3);
        c.globalAlpha = 1;
      }
      c.shadowBlur = 0;
      for (const door of [10,39]) {
        rect('#798391',door,1,4,9); rect('#2a394a',door+.5,2,3,3);
      }
      c.restore();

      const end = v > 0 ? 54 : 0;
      const cab = end ? front : tail;
      c.save();
      c.transform(a, b, 0, height, x + end * u, y + end * v - height * 12);
      rect(cab ? paint.body : '#354355', -6,0,12,10);
      rect(paint.cab,-5,1,10,5);
      rect(paint.s1,-6,6,12,3);
      if (cab) {
        c.shadowColor = front ? '#fff1b1' : '#ff291a'; c.shadowBlur = 5 + strength * 9;
        for (const k of [-5,3]) rect(front ? '#fffde1' : '#ff6647',k,6,2,1.7);
      }
      c.restore();

      c.save();
      c.transform(u, v, a, b, x, y - height * 12);
      const roof = c.createLinearGradient(0,-6,0,6);
      roof.addColorStop(0, '#8896a6'); roof.addColorStop(.3, '#fffef5'); roof.addColorStop(.73, paint.body); roof.addColorStop(1, '#8996a4');
      rect(roof, .7,-6,52.6,12);
      rect(paint.s1,1,4.8,52,1.2); rect(paint.s1,1,-6,52,1.2);
      if (dj) {
        c.save();
        c.globalAlpha = Math.min(.83,.13 + sheen * 1.23 + music.pulse*.12);
        const hue = 196 + 100 * (.5+.5*Math.sin((music.bar-i/count)*2*Math.PI));
        const tint = 'hsl(' + hue + ',92%,69%)';
        rect(tint,1,-5.6,52,11.2);
        c.restore();
      }
      for (const hatch of [13,30]) {
        rect('#a3adba',hatch,-3.5,10,7);
        for (let k = 1; k < 10; k += 2) rect('#5d6b7c',hatch + k,-2.6,.9,5.2);
      }
      if (front || tail) {
        if (tail) { c.translate(54,0); c.scale(-1,1); }
        const nose = paint.nose === 'long' ? 10 : 4;
        rect(paint.cab,48 - nose,-5,6,10);
        rect('#58748e',49 - nose,-4,1.8,8);
        rect(paint.body,54 - nose,-5,nose,10);
        if (front && t.moving !== false) {
          const reach = 50 + (dj ? 38 : 17) * strength;
          const beam = c.createRadialGradient(55,0,2,55,0,reach);
          beam.addColorStop(0,'#fff9cecc'); beam.addColorStop(1,'#ffce8000');
          c.fillStyle = beam; c.beginPath(); c.moveTo(53,-4); c.lineTo(55+reach,-.44*reach);
          c.lineTo(55+reach,.44*reach); c.lineTo(53,4); c.fill();
        }
      }
      c.restore();
    }
  }
  function caption(t, time, replay, speed) {
    const metro = t.sys === 'trtc';
    const basis = typeof replay === 'string' ? replay + ' 範例回放' : replay ? '時刻表回放 ' + speed + '×' : metro ? '進站倒數推估' : t.live ? '即時誤點推估' : '時刻表推估';
    const station = metro ? t.nextName : t.stops[t.next]?.name;
    const info = [context.hm(time), basis];
    if (!replay && t.live && t.delay > 0) info.push('晚 ' + t.delay + ' 分');
    update('filmInfo', info.join('  ·  '));
    update('filmTitle', metro ? '台北捷運　' + context.label(t) : context.label(t) + ' 次');
    const stop = station ? (t.moving === false ? '停靠 ' : '下一站 ') + station : '抵達終點';
    update('filmStation', metro ? stop : '往 ' + t.head + '　 · 　' + stop);
    score?.scene(...context.coords(t), time, metro);
  }
  function frame(ts, shown, time, sim, status) {
    if (!active) return;
    if (target?.sys === 'trtc') {
      // 捷運的倒數資料每次更新都會產生新物件，取同方向最近的一班。
      let best = .01, match;
      for (const t of shown) if (t.id === target.id && t.sys === 'trtc') {
        const d = Math.hypot(t.x - target.x, t.y - target.y);
        if (d < best) { best = d; match = t; }
      }
      if (match) target = match;
    }
    if (!target || next || !shown.includes(target)) {
      if (!shown.length || (!target && status === 'wait' && !selected && shown.every(t => t.sys === 'trtc'))) {
        if (target) { target = null; context.paint(null); }
        if (status === 'ok') {
          const replayable = context.canReplay();
          showStatus(replayable ? '這個時段沒有行駛中的列車' : '請先開啟臺鐵或高鐵圖層', replayable);
          wait.classList.remove('busy');
        } else if (status === 'down') {
          showStatus('暫時讀不到今天的班次', context.example() && context.canReplay(), true);
        }
        return;
      }
      const choice = selected && context.follow();
      if (choice && shown.includes(choice)) board(choice, ts);
      else {
        const others = shown.filter(t => t !== target);
        const moving = others.filter(t => t.moving && t.sys !== 'trtc');
        const pool = moving.length ? moving : others;
        const candidates = pool.filter(t => t.sys !== target?.sys);
        const list = candidates.length ? candidates : pool;
        if (list.length) board(list[Math.floor(Math.random() * list.length)], ts);
        else next = false;
      }
    }
    $('filmNext').disabled = shown.length < 2;
    if (ts - lastCaption > 500) {
      caption(target, time, sim.sample?.date || sim.on, sim.x);
      lastCaption = ts;
    }
    camera(ts, target);
  }

  $('filmStart').onclick = () => start();
  $('fMovie').onclick = () => start(true);
  $('filmNext').onclick = () => { next = true; };
  $('filmAngle').onclick = () => {
    angle = angle === shots.length - 1 ? (reduced.matches ? 0 : -1) : angle + 1;
    shot.textContent = angle < 0 ? '自動鏡位' : shots[angle].name;
    if (inPoint) inPoint.duration = 0;
  };
  $('filmPeak').onclick = () => {
    restoreTime?.();
    restoreTime = context.preview(sampleOffered);
    showStatus('正在載入尖峰回放…');
  };
  $('filmTry').onclick = () => { showStatus('正在重新載入班次…'); context.retry(); };
  $('filmBack').onclick = leave;
  sound.onclick = () => score?.toggle();
  $('filmDJ').disabled = reduced.matches;
  $('filmDJ').onclick = () => $('scoreDJ').click();
  const syncPanel = () => sound.setAttribute('aria-expanded', String(!$('music').hidden));
  new MutationObserver(syncPanel).observe($('music'), {attributes:true, attributeFilter:['hidden']});
  $('filmExit').onclick = leave;
  window.addEventListener('keydown', e => {
    if (active && e.key === 'Escape' && !e.target?.closest?.('dialog')) { e.stopPropagation(); leave(); }
  }, true);
  window.addEventListener('hashchange', leave);
  window.liveFilm = {
    start, frame, drawConsist, chaseCamera, resetCamera, get active() { return active; }, get target() { return active ? target : null; },
    attach(api) {
      context = api; map = api.map;
      if (active) map.getCanvas().inert = true;
    },
  };
})();
