/* 原創配樂的音量包絡於建置時離線計算，播放時只查表，不需持續分析音訊。
   YouTube 的聲音在對方的 iframe 裡，網頁讀不到波形，所以節拍用「影片播放時間 × BPM」推算；
   BPM 可以手動調，或在拍點上連點「跟拍」幾下自動算出 BPM 和起拍位置（每支影片各自記住）。
   window.liveBeat 提供跟拍資訊給地圖，window.liveScore 負責電影視角的配樂。 */
'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const win = $('music'); if (!win) return;
  const KEY = 'live-music';
  const store = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} };
  store.bpm = store.bpm || {};
  const beat = window.liveBeat = { on:false, strength:0, bar:0, phase:0, pulse:0, dj:false, update };
  let player = null, ready = false, playing = false, vid = '', bpm = 120, offset = 0, taps = [];
  let clock = { t:0, at:0, rate:1 }, lastFollow, lastCheck = 0;

  // 本機配樂只在按下播放或進入電影視角後載入，與 YouTube 共用一個播放狀態。
  const tracks = [
    { id:'hills', bpm:82, name:'越過山稜', genre:'鋼琴與弦樂' },
    { id:'city', bpm:94, name:'站前午後', genre:'Lo-fi' },
    { id:'coast', bpm:68, name:'海線末班', genre:'夜曲' },
  ];
  win.querySelector('.mhead').insertAdjacentHTML('afterend', `
    <div class="musicSources" role="group" aria-label="配樂來源">
      <button id="sourceScore" aria-pressed="true">鐵道原聲</button><button id="sourceVideo" aria-pressed="false">YouTube</button>
    </div>
    <div class="score">
      <div class="scoreHead"><button id="scoreAuto">自動選曲</button><small>依時段與地點</small></div>
      ${tracks.map((t,i) => `<button data-track="${i}"><span>0${i+1}</span>${t.name}<small>${t.genre}</small></button>`).join('')}
      <div class="scoreVolume"><button id="scorePlay">播放</button>
        <input id="scoreVolume" type="range" min="0" max="100" aria-label="配樂音量">
        <output id="scoreLevel" for="scoreVolume"></output></div>
    </div>`);
  win.insertAdjacentHTML('beforeend', `
    <div class="musicFx" role="group" aria-label="音樂光效">
      <button id="scoreFx">列車跟拍</button>
      <button id="scoreDJ" aria-pressed="false" title="列車與地圖跟拍，電影視角自動在重拍切鏡">DJ 模式</button>
    </div>`);
  function source(video) {
    if (!video && vid) stopVideo();
    win.classList.toggle('video-tab',video);
    $('sourceScore').setAttribute('aria-pressed',!video);
    $('sourceVideo').setAttribute('aria-pressed',video);
    if (video && !$('mUrl').value) $('mUrl').value = store.last || '';
    sync();
  }
  $('sourceScore').onclick = () => source(false);
  $('sourceVideo').onclick = () => source(true);
  const audio = new Audio();
  audio.id = 'liveAudio'; audio.loop = true; audio.preload = 'none';
  win.append(audio);
  let index = tracks.findIndex(t => t.id === store.score);
  let auto = index === -1, suggested = 0, filmSession = null, request = 0;
  if (auto) index = 0;
  const volume = $('scoreVolume');
  volume.value = store.volume ?? 45;
  let fading;
  function setVolume() {
    cancelAnimationFrame(fading);
    audio.volume = Number(volume.value) / 100;
    $('scoreLevel').textContent = volume.value + '%';
  }
  setVolume();
  volume.oninput = () => {
    setVolume();
    if (!audio.paused && audio.dataset.track !== tracks[index].id) resume();
  };
  volume.onchange = () => { store.volume = +volume.value; save(); };
  function sync() {
    const on = !audio.paused;
    const intro = $('openingAudio');
    if (intro) {
      intro.setAttribute('aria-pressed', on);
      intro.querySelector('span').textContent = on ? '暫停配樂' : '開啟配樂';
    }
    $('scoreAuto').setAttribute('aria-pressed', auto);
    $('scorePlay').textContent = on ? '暫停' : '播放';
    win.querySelectorAll('[data-track]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.track === index && !vid));
    win.querySelector('.mhead b').textContent = vid === 'cg827JeX9ws' ? 'Midnight Drift' : vid ? 'YouTube' : on ? tracks[index].name : '配樂';
    $('musicBtn').classList.toggle('sounding', on || playing);
    const status = $('filmSoundText');
    if (status) status.textContent = vid ? 'YouTube' : on ? tracks[index].name : '配樂';
  }
  function stopVideo() {
    request++;
    if (player?.destroy) player.destroy();
    player = null; playing = ready = false; vid = '';
    win.classList.remove('has-video');
    $('mVideo').replaceChildren();
    label('');
  }
  function resume(fadeIn = false) {
    setVolume();
    if (fadeIn) audio.volume = 0;
    if (vid || win.classList.contains('video-tab')) source(false);
    label('');
    const id = tracks[index].id;
    if (audio.dataset.track !== id) {
      audio.dataset.track = id;
      audio.src = '/live/music/' + id + '.mp3';
    }
    const playback = audio.play();
    if (fadeIn) fade(0, +volume.value / 100, 780);
    playback.catch(err => {
      if (err.name === 'AbortError' || vid || audio.dataset.track !== id) return;
      label(err.name === 'NotAllowedError' ? '請按播放開啟配樂' : '配樂暫時無法播放，請重試或換一首');
      sync();
    });
  }
  // 同一個播放器先淡出再換曲，避免行經城市邊界時突然切歌。
  function fade(from, to, duration, done) {
    cancelAnimationFrame(fading);
    const start = performance.now();
    function step(ts) {
      const ratio = Math.min(1, Math.max(0, (ts - start) / duration));
      const ease = .5 - .5 * Math.cos(Math.PI * ratio);
      audio.volume = from + (to - from) * ease;
      if (ratio < 1) fading = requestAnimationFrame(step);
      else done?.();
    }
    fading = requestAnimationFrame(step);
  }
  function selectTrack(i) {
    auto = i === -1;
    index = auto ? suggested : i;
    store.score = auto ? '' : tracks[i].id; store.quiet = false; save();
    if (!audio.paused && !vid && audio.dataset.track !== tracks[index].id) {
      fade(audio.volume, 0, 240, () => { if (!audio.paused && !vid) resume(true); });
    } else resume();
    sync();
  }
  win.querySelectorAll('[data-track]').forEach(b => b.onclick = () => selectTrack(+b.dataset.track));
  $('scoreAuto').onclick = () => selectTrack(auto && !audio.paused ? index : -1);
  $('scorePlay').onclick = () => {
    store.quiet = !audio.paused; save();
    if (audio.paused) resume(); else audio.pause();
  };
  for (const event of ['play','pause','playing','error']) audio.addEventListener(event, sync);
  audio.addEventListener('pause', () => { if (audio.paused) setVolume(); });
  function scene(lon, lat, sec, metro) {
    const night = sec < 6 * 3600 || sec >= 19 * 3600;
    const city = metro || [[121.52,25.04],[120.68,24.15],[120.3,22.64],[120.21,23],[120.96,24.8]]
      .some(([x,y]) => Math.hypot(x - lon, y - lat) < .135);
    suggested = night ? 2 : city ? 1 : 0;
    if (!auto || vid || suggested === index) return;
    index = suggested;
    if (!audio.paused) fade(audio.volume, 0, 480, () => {
      if (!audio.paused && !vid && auto) resume(true);
    });
    sync();
  }
  window.liveScore = {
    scene,
    enter() {
      filmSession = { running: !audio.paused, hidden: win.hidden, mini: win.classList.contains('mini'), video:vid };
      if (!vid && audio.paused && !store.quiet) resume();
      if (!vid) { win.hidden = true; win.classList.remove('mini'); }
      sync();
    },
    leave() {
      if (!filmSession) return;
      if (!filmSession.running) audio.pause();
      if (vid && vid !== filmSession.video) stopVideo();
      win.hidden = filmSession.hidden;
      win.classList.toggle('mini', filmSession.mini);
      $('musicBtn').setAttribute('aria-expanded', String(!win.hidden));
      filmSession = null; sync();
    },
    toggle() {
      if (vid || win.classList.contains('mini')) win.classList.toggle('mini');
      else win.hidden = !win.hidden;
      sync();
    },
  };
  sync();
  function parse(text) {
    text = (text || '').trim();
    if (/^[\w-]{11}$/.test(text)) return { id: text, start: 0 };
    let u; try { u = new URL(text); } catch (e) { return null; }
    const host = u.hostname.replace(/^(www|m|music)\./, '');
    let id = '';
    if (host === 'youtu.be') id = u.pathname.slice(1, 12);
    else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      id = u.searchParams.get('v') || (u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{11})/) || [])[1] || '';
    }
    if (!/^[\w-]{11}$/.test(id)) return null;
    const t = u.searchParams.get('t') || u.searchParams.get('start') || '0';
    const m = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(\d+)s?$/);
    return { id, start: m ? (+(m[1] || 0)) * 3600 + (+(m[2] || 0)) * 60 + (+m[3]) : 0 };
  }
  const label = (text, busy) => { $('mState').textContent = text; $('mState').classList.toggle('busy', !!busy); };
  function showBpm() { $('mBpm').textContent = Math.round(bpm); }
  function loadApi(cb) {
    if (window.YT && window.YT.Player) return cb();
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev && prev(); cb(); };
    if (!document.getElementById('yt-api')) {
      const s = document.createElement('script'); s.id = 'yt-api'; s.src = 'https://www.youtube.com/iframe_api';
      s.onerror = () => label('YouTube 載入失敗，檢查網路或擋廣告外掛');
      document.head.append(s);
    }
  }
  function play(text) {
    const v = parse(text);
    if (!v) { label('看不懂這個連結，請貼 YouTube 影片網址'); return; }
    audio.pause();
    const token = ++request;
    taps = []; vid = v.id; store.last = text; save(); sync();
    const saved = store.bpm[vid];
    bpm = saved ? saved[0] : vid === 'cg827JeX9ws' ? 100 : 120;
    offset = saved ? saved[1] : 0;
    showBpm();
    win.classList.add('has-video'); label('載入 YouTube…', true);
    loadApi(() => {
      if (token !== request || win.hidden) return;
      if (player && ready) { player.loadVideoById({ videoId: vid, startSeconds: v.start }); return; }
      player?.destroy?.();
      const mount = document.createElement('div'); $('mVideo').replaceChildren(mount);
      player = new YT.Player(mount, {
        videoId: vid, width: '100%', height: '100%',
        playerVars: { autoplay: 1, playsinline: 1, rel: 0, start: v.start, origin: location.origin, mute: store.muted ? 1 : 0 },
        events: {
          onReady({target}) { if (target !== player || win.hidden) return; ready = true; player.playVideo(); },
          onAutoplayBlocked() { label('請點影片開始播放'); },
          onError({data,target}) {
            if (target !== player) return;
            playing = false; sync();
            label('YouTube 暫時無法播放（' + data + '），可換一支影片或選鐵道原聲');
          },
          onStateChange({ data, target }) {
            if (target !== player) return;
            playing = data === 1; sync();
            if (data === 1) { tick(true); lastFollow = null; label('播放中'); }
            else if (data === 2) label('已暫停');
            else if (data === 3) label('緩衝中…', true);
            else if (data === 0) label('播完了');
          },
        },
      });
    });
  }
  // 讀播放時間：getCurrentTime 有點粗，兩次讀取之間用 performance.now() 補
  function tick(force) {
    if (!ready || !player || !player.getCurrentTime) return;
    const t = player.getCurrentTime(), now = performance.now(), rate = player.getPlaybackRate?.() || 1;
    lastCheck = now;
    if (force || rate !== clock.rate || Math.abs(t - videoTime()) > .08) clock = { t, at:now, rate };
  }
  function videoTime() { return clock.t + (playing ? (performance.now() - clock.at) * clock.rate / 1000 : 0); }
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const fx = $('scoreFx'), meter = $('mDot');
  const bars = Array.from({length:5}, () => meter.appendChild(document.createElement('i')));
  meter.setAttribute('aria-hidden','true');
  let levels, loading, lastMeter = 0, lastTick = 0;
  const enabled = () => store.fx !== false && !motion.matches;
  function fxSetting() {
    fx.disabled = motion.matches;
    $('scoreDJ').disabled = motion.matches;
    if (!enabled()) beat.dj = false;
    $('scoreDJ').setAttribute('aria-pressed',beat.dj);
    if ($('filmDJ')) {
      $('filmDJ').setAttribute('aria-pressed',beat.dj);
      $('filmDJ').disabled = motion.matches;
    }
    fx.setAttribute('aria-pressed', enabled());
    fx.title = motion.matches ? '已依系統的減少動態效果設定關閉' : '追蹤列車或進入電影視角時，車燈隨音樂明暗變化';
  }
  fx.onclick = () => { store.fx = !enabled(); save(); fxSetting(); };
  $('scoreDJ').onclick = () => {
    if (motion.matches) return;
    beat.dj = !beat.dj;
    if (beat.dj) {
      store.fx = true;
      if (vid) { if (!playing) player?.playVideo?.(); }
      else if (audio.paused) { store.quiet = false; resume(true); }
      save();
    }
    fxSetting();
  };
  motion.addEventListener('change', fxSetting);
  fxSetting();

  // 由地圖的繪圖迴圈取樣。換歌、拖曳進度或切回分頁都以播放器的時間為準。
  function update(ts, following) {
    const yt = playing && !win.hidden;
    if (yt && ts - lastCheck > 250) tick(false);
    if (yt && following !== lastFollow) {
      lastFollow = following;
      if (!taps.length) label(following ? '播放中・連點「跟拍」對準節奏' : '播放中・點選列車就能跟車');
    }
    const native = !vid && !audio.paused && !audio.muted && audio.volume > 0 && +volume.value > 0 && audio.readyState >= 2;
    if (!enabled() || document.hidden || !(native || (yt && !player?.isMuted?.() && player?.getVolume?.() !== 0))) {
      if (beat.on) { beat.on = false; beat.strength = beat.pulse = 0; bars.forEach(b => b.style.removeProperty('transform')); }
      return;
    }
    if (native && !loading) {
      loading = fetch('/live/music/dynamics.json').then(r => r.json()).then(d => {
        for (const id in d.tracks) d.tracks[id] = atob(d.tracks[id]);
        levels = d;
      }).catch(() => {}); // 音量檔暫時無法載入時仍能依拍速呈現
    }
    const pos = native ? audio.currentTime : videoTime();
    const song = native && tracks.find(t => t.id === audio.dataset.track);
    const tempo = native ? (song?.bpm || 82) : bpm;
    const origin = native ? .06 : offset;
    const b = (pos - origin) * tempo / 60;
    const curve = native && levels?.tracks[audio.dataset.track];
    const sample = curve ? Math.max(0,pos * levels.hz - .5) : 0;
    const level = i => curve ? (curve.charCodeAt(i) || 0) / 255 : .72;
    const i = Math.floor(sample);
    const energy = level(i) + (level(i + 1) - level(i)) * (sample - i);
    const gain = native ? Math.min(1, audio.volume / (+volume.value / 100)) : 1;
    // 運鏡與光效共用同一個播放時鐘。原聲取小節開頭約 150ms 的實際強度，
    // YouTube 只能用校正過的拍速和播放時間，兩小節一次強拍。
    beat.beats = b;
    beat.track = native ? audio.dataset.track : vid;
    beat.tempo = tempo;
    const bar = Math.floor(b/4);
    if (curve) {
      const k = Math.max(0,Math.floor((origin + bar * 240 / tempo) * levels.hz));
      beat.accent = gain * Math.max(level(k),level(k+1),level(k+2),level(k+3));
    } else beat.accent = bar % 2 === 0 ? 1 : .78;
    beat.bar = b/4 - Math.floor(b/4);
    beat.phase = b - Math.floor(b);
    beat.phrase = b/16 - Math.floor(b/16);
    const pulse = (.5 + .5 * Math.cos(2 * Math.PI * b)) ** 2;
    beat.pulse = pulse * gain * Math.min(1,energy * 1.65);
    const target = gain * energy * (.46 + pulse * (.44 + .1 * Math.cos(2 * Math.PI * beat.bar)));
    const dt = Math.min(100, ts - lastTick);
    beat.strength += (target - beat.strength) * (1 - Math.exp(-dt / (beat.strength < target ? 52 : 155)));
    beat.on = true;
    lastTick = ts;
    if (!win.hidden && ts - lastMeter > 70) {
      lastMeter = ts;
      bars.forEach((el,j) => {
        const v = curve ? level(i - (4 - j)) : .4 + .4 * Math.cos(b * Math.PI * 2 - j * 1.2);
        el.style.transform = 'scaleY(' + (.16 + .84 * v).toFixed(2) + ')';
      });
    }
  }
  // 跟拍：在拍點上連點，用最近幾下的平均間隔算 BPM，最後一下當起拍
  $('mTap').onclick = () => {
    if (!playing) { label('先播放音樂再跟拍'); return; }
    const t = videoTime();
    if (!Number.isFinite(t)) return;
    if (taps.length && (t <= taps[taps.length - 1] || t - taps[taps.length - 1] > 2)) taps = [];
    if (taps.length && t - taps[taps.length - 1] < .1) return;
    taps.push(t); if (taps.length > 8) taps.shift();
    if (taps.length >= 3) {
      const iv = (taps[taps.length - 1] - taps[0]) / (taps.length - 1);
      let b = 60 / iv; while (b < 70) b *= 2; while (b > 190) b /= 2;
      bpm = b; offset = t; store.bpm[vid] = [Math.round(bpm * 10) / 10, offset]; save(); showBpm();
      label(`已對準：${Math.round(bpm)} BPM`);
    } else label(`再點 ${3 - taps.length} 下…`);
  };
  const nudge = d => { bpm = Math.max(50, Math.min(220, bpm + d)); if (vid) { store.bpm[vid] = [bpm, offset]; save(); } showBpm(); };
  $('mSlower').onclick = () => nudge(-1); $('mFaster').onclick = () => nudge(1);
  // 範例曲：Midnight Drift · SOUNDYXI（遊戲調度頁也用這首），約 100 BPM
  const DEMO = 'https://www.youtube.com/watch?v=cg827JeX9ws';
  $('mDemo').onclick = () => { $('mUrl').value = DEMO; play(DEMO); };
  $('mForm').onsubmit = e => { e.preventDefault(); play($('mUrl').value); };
  $('mClose').onclick = () => {
    win.hidden = true; $('musicBtn').setAttribute('aria-expanded', 'false');
    if (vid) stopVideo();
    audio.pause(); sync();
  };
  $('mMin').onclick = () => win.classList.toggle('mini');
  $('musicBtn').onclick = () => {
    if (!win.hidden && vid) { win.classList.toggle('mini'); return; }
    win.hidden = !win.hidden; $('musicBtn').setAttribute('aria-expanded', String(!win.hidden));
    if (!win.hidden) win.classList.remove('mini');
    if (win.hidden && vid) player?.pauseVideo?.();
    if (!win.hidden && !vid && !$('mUrl').value) $('mUrl').value = store.last || '';
  };
  // 側欄依實際播放器位置留白，包含舊版儲存的拖曳位置。
  function reserve() {
    const side = $('side');
    if (win.hidden || filmSession || innerWidth <= 760) {
      side.style.removeProperty('max-height');
      if (side.classList.contains('music-away')) side.classList.remove('music-away');
      return;
    }
    const panel = side.getBoundingClientRect(), rect = win.getBoundingClientRect();
    const space = rect.top - panel.top - 12;
    const near = panel.right + 6 > rect.left;
    side.classList.toggle('music-away',near && space < 76);
    if (near) side.style.maxHeight = Math.max(76,space) + 'px';
    else side.style.removeProperty('max-height');
  }
  const head = win.querySelector('.mhead');
  const place = (x, y) => {
    x = Math.max(4, Math.min(innerWidth - win.offsetWidth - 4, x)); y = Math.max(76, Math.min($('map').offsetHeight - win.offsetHeight - 6, y));
    Object.assign(win.style, { left: x + 'px', top: y + 'px', right: 'auto', bottom: 'auto' });
    reserve();
    return [x, y];
  };
  head.addEventListener('pointerdown', e => {
    if (filmSession || e.target.closest('button') || innerWidth <= 760) return;
    const r = win.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    head.setPointerCapture(e.pointerId);
    const move = ev => { store.pos = place(ev.clientX - dx, ev.clientY - dy); };
    const up = () => { head.removeEventListener('pointermove', move); head.removeEventListener('pointerup', up); save(); };
    head.addEventListener('pointermove', move); head.addEventListener('pointerup', up);
  });
  function restorePosition() {
    if (innerWidth <= 760) win.removeAttribute('style');
    else if (store.pos && !win.hidden && !filmSession) place(...store.pos);
    reserve();
  }
  window.addEventListener('resize', restorePosition);
  new ResizeObserver(restorePosition).observe(win);
  new MutationObserver(restorePosition).observe(win,{attributes:true,attributeFilter:['hidden','class']});
  new MutationObserver(reserve).observe($('side'),{attributes:true,attributeFilter:['class']});
  showBpm();
})();
