// Progressive enhancement: the complete directory and all deep links are static.
(() => {
  const form = document.querySelector('.trip-filter');
  const field = form?.querySelector('#tripQuery');
  const result = form?.querySelector('output');
  const main = form?.closest('main');
  const nav = main?.querySelector('nav');
  if (!field || !result || !nav) return;

  const lang = document.documentElement.lang.split('-')[0];
  const copy = {
    zh: {
      clear: '清除',
      count: (n, total) => n === total ? '共 ' + n + ' 段' : n + ' / ' + total + ' 段',
      empty: '找不到符合的旅程，請試試其他站名或路線。'
    },
    ja: {
      clear: 'クリア',
      count: (n, total) => n === total ? '全' + n + '区間' : n + ' / ' + total + ' 区間',
      empty: '該当する区間がありません。別の駅名や路線名でお試しください。'
    },
    en: {
      clear: 'Clear',
      count: (n, total) => n === total ? n + ' trips' : n + ' of ' + total + ' trips',
      empty: 'No trips found. Try a different station or line.'
    }
  }[lang];
  if (!copy) return;

  // Match Taiwanese and Japanese forms of the same names, e.g. 壽豐 / 寿豊.
  const variants = {
    臺:'台', 灣:'湾', 鐵:'鉄', 迴:'廻', 溪:'渓', 龍:'竜', 豐:'豊', 壽:'寿', 德:'徳',
    關:'関', 學:'学', 營:'営', 榮:'栄', 樂:'楽', 雙:'双', 萬:'万', 龜:'亀', 邊:'辺',
    廣:'広', 內:'内', 權:'権', 縱:'縦', 區:'区', 歸:'帰', 來:'来', 穗:'穂', 瀧:'滝',
    鶯:'鴬', 鐡:'鉄', 回:'廻', 橫:'横', 讚:'賛'
  };
  const fold = text => text.normalize('NFKD').toLowerCase()
    .replace(/[\u0300-\u036f’'ʼ_‐‑–—-]/g, '')
    .replace(/[\u3400-\u9fff]/g, c => variants[c] || c);

  const links = new Map(Array.from(nav.querySelectorAll('a[href^="#"]'), a => [a.hash.slice(1), a]));
  const groups = Array.from(main.querySelectorAll('section[id]'), section => {
    const link = links.get(section.id);
    const cards = Array.from(section.querySelectorAll('.segment'), card => {
      const index = [link?.textContent, card.querySelector('.kicker b')?.textContent,
        card.querySelector('h3')?.textContent, card.dataset.stations];
      return {card, text: fold(index.join(' '))};
    });
    return {section, link, cards};
  }).filter(group => group.cards.length);
  const total = groups.reduce((sum, group) => sum + group.cards.length, 0);
  if (!total) return;

  const box = document.createElement('div');
  box.className = 'trip-query';
  const clear = document.createElement('button');
  clear.type = 'reset';
  clear.textContent = copy.clear;
  field.before(box);
  box.append(field, clear);
  const empty = document.createElement('p');
  empty.className = 'trip-empty';
  empty.textContent = copy.empty;
  form.append(empty);

  function update() {
    const terms = fold(field.value).trim().replace(/(?:(?:火?車)?站|駅|(?: main)? station)$/, '')
      .split(/[\s、,]+/).filter(Boolean);
    let matches = 0;
    for (const {section, link, cards} of groups) {
      let count = 0;
      for (const {card, text} of cards) {
        card.hidden = !terms.every(term => text.includes(term));
        if (!card.hidden) count++;
      }
      section.hidden = !count;
      if (link) link.hidden = !count;
      matches += count;
    }
    nav.hidden = !matches;
    empty.hidden = matches > 0;
    clear.hidden = !field.value;
    result.value = copy.count(matches, total);
  }

  field.addEventListener('input', event => { if (!event.isComposing) update(); });
  field.addEventListener('compositionend', update);
  field.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.isComposing || !field.value) return;
    event.preventDefault();
    form.reset();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    update();
    field.blur();
  });
  form.addEventListener('reset', event => {
    event.preventDefault();
    field.value = '';
    update();
    field.focus({preventScroll: true});
  });
  // A browser Back action or an incoming fragment may point outside the filter.
  window.addEventListener('hashchange', () => {
    const target = document.getElementById(location.hash.slice(1));
    if (!target?.closest('.segment[hidden],section[hidden]')) return;
    field.value = '';
    update();
    target.scrollIntoView();
  });
  update();
  form.hidden = false;
})();
