// The visible transcript is the source of the words spoken by the player.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const labels = JSON.parse($('labels').textContent);
  const list = [...$('scripts').querySelectorAll('article')];
  const links = [...document.querySelectorAll('.shelf a')];
  const line = $('line'), translation = $('translation'), rate = $('rate');
  const play = $('play'), message = $('message'), reading = $('reading');
  const lang = document.documentElement.lang;
  const base = $('drive').getAttribute('href').replace(/hualien\/$/, '');
  const settings = new Map();
  let group, chapter, sentences = [], spoken, route;

  function stateChanged({state, index}) {
    const playing = state === 'playing', paused = state === 'paused';
    document.body.classList.toggle('playing', playing);
    play.querySelector('span').textContent = playing ? labels.pause : paused ? labels.resume : labels.play;
    if (playing) message.textContent = '';
    sentences.forEach((row, n) => {
      if (n === index && (playing || paused)) row.setAttribute('aria-current', 'true');
      else row.removeAttribute('aria-current');
    });
  }

  const player = window.createAnnouncementAudio({
    onChange: stateChanged,
    onError: reason => { message.textContent = labels[reason] || labels.failed; }
  });
  play.disabled = rate.disabled = !player.supported;
  function applyTranslation() {
    for (const item of chapter.querySelectorAll('.gloss')) item.hidden = item.lang !== translation.value;
    for (const item of chapter.querySelectorAll('.reading')) item.hidden = !reading.checked;
  }
  function updateURL() {
    const url = new URL(location.href);
    url.searchParams.set('line', route);
    url.searchParams.set('lesson', chapter.dataset.kind);
    history.replaceState(null, '', url);
  }
  function selectLesson(next, save = true) {
    chapter = next;
    for (const item of list) item.hidden = item !== chapter;
    $('lines')?.removeAttribute('id');
    chapter.querySelector('ol').id = 'lines';
    sentences = [...chapter.querySelectorAll('li')];
    const words = sentences.map(row => {
      const phrase = row.querySelector('strong');
      row.querySelector('button').disabled = !player.supported;
      return {text:phrase.textContent, lang:phrase.lang, reading:row.querySelector('.reading')?.textContent};
    });
    message.textContent = player.supported ? '' : labels.unsupported;
    player.load(words);
    for (const button of $('lessons').children) {
      button.setAttribute('aria-pressed', String(button.dataset.kind === chapter.dataset.kind));
    }
    $('title').textContent = chapter.querySelector('h3').lastChild.textContent;
    spoken = words[0].lang.startsWith('ja') ? 'ja' : 'zh-Hant';
    $('readingLabel').hidden = spoken !== 'ja';
    for (const option of translation.options) {
      option.hidden = option.disabled = option.value === spoken;
    }
    translation.value = settings.get(spoken) ?? (spoken === lang ? 'en' : lang);
    applyTranslation();
    if (save) updateURL();
  }
  function chooseRoute(key, kind, save = true) {
    group = list.filter(el => el.dataset.route === key);
    if (!group.length) return chooseRoute('hualien', 'departure', save);
    route = line.value = key;
    const option = line.selectedOptions[0], name = option.textContent;
    $('code').textContent = option.dataset.code;
    $('name').textContent = name + '　·　' + (option.dataset.code.startsWith('TW') ? labels.zh : labels.ja);
    $('drive').href = base + route + '/';
    $('drive').querySelector('span').textContent = labels.drive.replace('{line}', name);
    $('poster').src = '/art/' + route + '.webp?v=2026123172';
    $('poster').parentNode.dataset.route = route;
    $('lessons').replaceChildren(...group.map(item => {
      const button = document.createElement('button');
      button.textContent = item.dataset.label;
      button.dataset.kind = item.dataset.kind;
      button.addEventListener('click', () => selectLesson(item));
      return button;
    }));
    for (const link of links) {
      if (link.dataset.line === route) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    selectLesson(group.find(item => item.dataset.kind === kind) || group[0], save);
  }
  function step(delta) {
    selectLesson(group[(group.indexOf(chapter) + delta + group.length) % group.length]);
  }
  $('prev').addEventListener('click', () => step(-1));
  $('next').addEventListener('click', () => step(1));
  line.addEventListener('change', () => chooseRoute(line.value));
  reading.addEventListener('change', applyTranslation);
  rate.addEventListener('change', () => player.setRate(rate.value));
  translation.addEventListener('change', () => {
    settings.set(spoken, translation.value);
    applyTranslation();
  });
  play.addEventListener('click', () => {
    const {state} = player.getState();
    if (state === 'playing') player.pause();
    else if (state === 'paused') player.resume();
    else player.play();
  });
  $('scripts').addEventListener('click', event => {
    const row = event.target.closest('li');
    if (!row || !player.supported || window.getSelection()?.toString()) return;
    player.play(sentences.indexOf(row), true);
  });
  for (const link of links) link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    chooseRoute(link.dataset.line);
    line.focus({preventScroll:true});
    window.scrollTo({top:0});
  });
  const params = new URLSearchParams(location.search);
  chooseRoute(params.get('line') || 'hualien', params.get('lesson'), false);
  document.body.classList.add('ready');
})();
