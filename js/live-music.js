/* 即時地圖的配樂視窗：貼上 YouTube 連結在畫面上的小視窗播放，列車跟著節拍閃光。
   YouTube 的聲音在對方的 iframe 裡，網頁讀不到波形，所以節拍用「影片播放時間 × BPM」推算；
   BPM 可以手動調，或在拍點上連點「跟拍」幾下自動算出 BPM 和起拍位置（每支影片各自記住）。
   對外只提供 window.liveBeat：{ on, phase(0–1，拍點=0), index(第幾拍) }，由 live.js 畫特效。 */
'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const win = $('music'); if (!win) return;
  const KEY = 'live-music';
  const store = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} };
  store.bpm = store.bpm || {};
  const beat = window.liveBeat = { on: false, phase: 0, index: 0 };
  let player = null, ready = false, playing = false, vid = '', bpm = 120, offset = 0, taps = [];
  let clock = { t: 0, at: 0 }, lastFollow;   // 最近一次讀到的影片時間，與讀取當下的 performance.now()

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
    taps = []; vid = v.id; store.last = text; save();
    const saved = store.bpm[vid]; bpm = saved ? saved[0] : 120; offset = saved ? saved[1] : 0; showBpm();
    win.classList.add('has-video'); label('載入 YouTube…', true);
    loadApi(() => {
      if (player) { player.loadVideoById({ videoId: vid, startSeconds: v.start }); return; }
      const mount = document.createElement('div'); $('mVideo').replaceChildren(mount);
      player = new YT.Player(mount, {
        videoId: vid, width: '100%', height: '100%',
        playerVars: { autoplay: 1, playsinline: 1, rel: 0, start: v.start, origin: location.origin, mute: store.muted ? 1 : 0 },
        events: {
          onReady() { ready = true; player.playVideo(); },
          onAutoplayBlocked() { label('請點影片開始播放'); },
          onError() { label('這支影片不能嵌入播放，換一支試試'); },
          onStateChange({ data }) {
            playing = data === 1;
            if (data === 1) { label(beat.following ? '播放中・在拍點上連點「跟拍」對準節奏' : '播放中・點地圖上一班車追蹤，它會跟著節奏閃'); tick(true); }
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
    const t = player.getCurrentTime(), now = performance.now();
    if (force || Math.abs(t - (clock.t + (now - clock.at) / 1000)) > 0.08) clock = { t, at: now };
  }
  setInterval(() => tick(false), 250);
  function videoTime() { return clock.t + (playing ? (performance.now() - clock.at) / 1000 : 0); }
  function update() {
    requestAnimationFrame(update);
    beat.on = playing && !win.hidden;
    if (!beat.on) return;
    if (beat.following !== lastFollow) { lastFollow = beat.following; if (!taps.length) label(beat.following ? '播放中・在拍點上連點「跟拍」對準節奏' : '播放中・點地圖上一班車追蹤，它會跟著節奏閃'); }
    const b = (videoTime() - offset) * bpm / 60;
    beat.index = Math.floor(b); beat.phase = b - beat.index;
    const k = Math.exp(-beat.phase * 5);
    $('mDot').style.transform = `scale(${1 + k * 0.6})`; $('mDot').style.opacity = 0.35 + k * 0.65;
  }
  requestAnimationFrame(update);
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
  $('mDemo').onclick = () => { if (!store.bpm.cg827JeX9ws) store.bpm.cg827JeX9ws = [100, 0]; $('mUrl').value = DEMO; play(DEMO); };
  $('mForm').onsubmit = e => { e.preventDefault(); play($('mUrl').value); };
  $('mClose').onclick = () => { win.hidden = true; $('musicBtn').setAttribute('aria-expanded', 'false'); if (player && player.pauseVideo) player.pauseVideo(); };
  $('mMin').onclick = () => win.classList.toggle('mini');
  $('musicBtn').onclick = () => {
    win.hidden = !win.hidden; $('musicBtn').setAttribute('aria-expanded', String(!win.hidden));
    if (!win.hidden) win.classList.remove('mini');
    if (!win.hidden && !vid) { $('mUrl').value = store.last || ''; $('mUrl').focus(); }
  };
  // 拖曳標題列移動視窗，位置記住
  const head = win.querySelector('.mhead');
  const place = (x, y) => {
    x = Math.max(4, Math.min(innerWidth - win.offsetWidth - 4, x)); y = Math.max(76, Math.min(innerHeight - win.offsetHeight - 6, y));
    Object.assign(win.style, { left: x + 'px', top: y + 'px', right: 'auto', bottom: 'auto' });
    return [x, y];
  };
  head.addEventListener('pointerdown', e => {
    if (e.target.closest('button') || innerWidth <= 760) return;
    const r = win.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    head.setPointerCapture(e.pointerId);
    const move = ev => { store.pos = place(ev.clientX - dx, ev.clientY - dy); };
    const up = () => { head.removeEventListener('pointermove', move); head.removeEventListener('pointerup', up); save(); };
    head.addEventListener('pointermove', move); head.addEventListener('pointerup', up);
  });
  function restorePosition() {
    if (innerWidth <= 760) win.removeAttribute('style');
    else if (store.pos && !win.hidden) place(...store.pos);
  }
  window.addEventListener('resize', restorePosition);
  new ResizeObserver(restorePosition).observe(win);
  showBpm();
})();
