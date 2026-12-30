// One source at a time. No media request until Play or an explicit video submission.
const titles = {
  city: ['站前午後', 'Station Lo-fi', '駅前の午後'],
  hills: ['越過山稜', 'Over the Ridge', '山稜を越えて'],
  coast: ['海線末班', 'Coastal Night', '海辺の終電']
};

// Only the video ID and optional start time survive a pasted share URL.
function videoLink(input) {
  let url;
  try {
    const text = input.trim();
    url = new URL(/^[a-z]+:\/\//i.test(text) ? text : 'https://' + text);
  } catch { return null; }
  if (!/^https?:$/.test(url.protocol) || url.username || url.password || url.port) return null;
  const host = url.hostname, path = url.pathname;
  let id;
  if (/^(?:www\.)?youtu\.be$/.test(host)) {
    id = path.match(/^\/([\w-]{11})\/?$/)?.[1];
  } else if (/^(?:(?:www|m|music)\.)?youtube\.com$/.test(host)) {
    id = /^\/watch\/?$/.test(path) ? url.searchParams.get('v')
      : path.match(/^\/(?:shorts|embed|live)\/([\w-]{11})\/?$/)?.[1];
  } else if (/^(?:www\.)?youtube-nocookie\.com$/.test(host)) {
    id = path.match(/^\/embed\/([\w-]{11})\/?$/)?.[1];
  }
  if (!id || !/^[\w-]{11}$/.test(id)) return null;
  const time = url.searchParams.get('t') || url.searchParams.get('start') ||
    new URLSearchParams(url.hash.slice(1)).get('t') || '';
  const match = time.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/i);
  const t = match && Number(match[1] || 0) * 3600 + Number(match[2] || 0) * 60 + Number(match[3] || 0);
  return {id, start: Number.isSafeInteger(t) ? t : 0};
}

export function player(lang) {
  const $ = id => document.getElementById(id);
  const text = (...words) => words[lang === 'en' ? 1 : lang === 'ja' ? 2 : 0];
  const play = $('play'), mix = $('mix'), volume = $('volume'), msg = $('musicMsg');
  const input = $('ytURL'), frame = $('ytFrame'), link = $('ytOpen');
  let track = 'city', audio = null, active = false, attempt = 0, loading;

  function state(on) {
    active = on;
    clearTimeout(loading);
    msg.textContent = '';
    const label = mix.value === 'youtube'
      ? text('切回內建配樂並播放', 'Play the built-in soundtrack', 'オリジナル曲に戻して再生')
      : on ? text('暫停音樂', 'Pause music', '音楽を一時停止') : text('播放音樂', 'Play music', '音楽を再生');
    play.setAttribute('aria-pressed', String(on));
    play.setAttribute('aria-label', label);
    play.title = label;
  }

  function level() {
    if (!audio) return;
    audio.volume = Number(volume.value) / 100;
    audio.muted = Number(volume.value) === 0;
  }
  volume.addEventListener('input', level);

  // Detach before load() so an old pause/error event cannot change the new UI.
  function stop() {
    ++attempt;
    const old = audio;
    audio = null;
    if (old) {
      old.pause();
      old.removeAttribute('src');
      old.load();
    }
    state(false);
  }
  function failed(node) {
    if (audio !== node) return;
    stop();
    msg.textContent = text('配樂無法播放，請再按一次播放。', 'Could not play the track. Press Play to retry.',
      '曲を再生できません。再生ボタンをもう一度押してください。');
  }
  async function start() {
    if (!audio) {
      const node = audio = new Audio();
      node.loop = true;
      node.preload = 'none';
      node.addEventListener('error', () => failed(node));
      node.addEventListener('pause', () => { if (audio === node && node.paused) state(false); });
      node.addEventListener('playing', () => { if (audio === node && !node.paused) state(true); });
      node.src = '/live/music/' + track + '.mp3';
      level();
    }
    const node = audio, token = ++attempt;
    state(true);
    loading = setTimeout(() => {
      msg.textContent = text('正在載入配樂…', 'Loading music…', '曲を読み込み中…');
    }, 400);
    try {
      await node.play();
      if (token === attempt) state(!node.paused);
    } catch {
      if (token === attempt) failed(node);
    }
  }

  function select(value, resume = false) {
    const youtube = value === 'youtube';
    if (!youtube && !Object.hasOwn(titles, value)) return;
    if (!youtube) track = value;
    mix.value = value;
    stop();
    frame.replaceChildren();
    frame.hidden = link.hidden = true;
    link.removeAttribute('href');
    input.value = '';
    input.removeAttribute('aria-invalid');
    $('ytBox').hidden = !youtube;
    $('volumeRow').hidden = youtube;
    $('song').textContent = youtube ? 'YouTube' : text(...titles[track]);
    if (resume && !youtube) start();
  }
  mix.addEventListener('change', () => select(mix.value, active));
  play.addEventListener('click', () => {
    if (mix.value === 'youtube') select(track);
    if (active) {
      ++attempt;
      audio.pause();
      state(false);
    } else start();
  });
  $('ytClose').addEventListener('click', () => {
    select(track);
    mix.focus({preventScroll: true});
  });
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.addEventListener('input', () => {
    input.removeAttribute('aria-invalid');
    msg.textContent = '';
  });
  $('ytForm').addEventListener('submit', event => {
    event.preventDefault();
    if (mix.value !== 'youtube') return;
    const video = videoLink(input.value);
    if (!video) {
      input.setAttribute('aria-invalid', 'true');
      msg.textContent = text('請貼上有效的 YouTube 影片連結。', 'Enter a valid YouTube video link.',
        'YouTube 動画のリンクを確認してください。');
      input.focus();
      return;
    }
    input.value = '';
    input.removeAttribute('aria-invalid');
    msg.textContent = '';
    const {id, start} = video;
    const viewer = document.createElement('iframe');
    viewer.title = text('YouTube 影片播放器', 'YouTube video player', 'YouTube 動画プレーヤー');
    viewer.referrerPolicy = 'strict-origin-when-cross-origin';
    viewer.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    viewer.allowFullscreen = true;
    viewer.src = 'https://www.youtube-nocookie.com/embed/' + id +
      '?playsinline=1&autoplay=1' + (start ? '&start=' + start : '');
    frame.replaceChildren(viewer);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.href = 'https://www.youtube.com/watch?v=' + id + (start ? '&t=' + start + 's' : '');
    frame.hidden = link.hidden = false;
  });
  // A page restored from the back/forward cache must not reconnect to a video.
  window.addEventListener('pagehide', () => select(track));
  select(track);
}
