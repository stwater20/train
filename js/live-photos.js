// Wikimedia Commons photographs. Retain individual attribution, source and license when redistributing.
'use strict';
(() => {
// A cached page may predate the language bundle. Keep its original controls usable.
const railLocale=window.railLocale||{lang:'zh-Hant',tr:x=>x,path:x=>x};
const photos = {
  "700t": {"label": "700T", "author": "Rsa", "cc": "by-sa/3.0", "y": 78, "source": "https://commons.wikimedia.org/wiki/File:THSR_700T_TR17_20130907.jpg"},
  "taroko": {"label": "TEMU1000", "author": "billy1125 from Hualien, Taiwan", "cc": "by/2.0", "y": 72, "source": "https://commons.wikimedia.org/wiki/File:%E8%B1%90%E6%9D%91%E5%B9%B3%E4%BA%A4%E9%81%93_(32736588913).jpg"},
  "puyuma": {"label": "TEMU2000", "author": "LucasLiu0910", "cc": "by-sa/4.0", "y": 53, "source": "https://commons.wikimedia.org/wiki/File:%E5%8F%B0%E9%90%B5%E6%99%AE%E6%82%A0%E7%91%AA.jpg"},
  "emu3000": {"label": "EMU3000", "author": "Samson Ng . D201@EAL", "cc": "by-sa/4.0", "y": 58, "source": "https://commons.wikimedia.org/wiki/File:EMU3000_Series_EMU.jpg"},
  "e1000": {"label": "E1000 推拉式", "author": "jason199567", "cc": "by-sa/4.0", "y": 50, "source": "https://commons.wikimedia.org/wiki/File:TRA_E1000_Push-pull_Express_train_on_the_Western_Line.jpg"},
  "dr3100": {"label": "DR3100", "author": "jason199567", "cc": "by-sa/2.0", "y": 55, "source": "https://commons.wikimedia.org/wiki/File:TRA_DR3100_train_in_Taoyuan_2023-01-30.jpg"},
  "chukuang": {"label": "莒光號", "author": "billy1125 from Taiwan", "cc": "by/2.0", "y": 54, "source": "https://commons.wikimedia.org/wiki/File:TRA_E229_with_Chu-kuang_Express_at_Xizhi_Station_20140602.jpg"},
  "emu900": {"label": "EMU900", "author": "jason199567", "cc": "by-sa/4.0", "y": 53, "source": "https://commons.wikimedia.org/wiki/File:TRA_EMU900_running_a_local_train_service_on_the_Western_Line.jpg"},
  "val256": {"label": "文湖線 VAL256", "author": "CCY18999", "cc": "by-sa/3.0", "y": 52, "source": "https://commons.wikimedia.org/wiki/File:TRTC_VAL256_IN_Wenhu_Line.jpg"},
  "c381": {"label": "北捷 C381", "author": "Rsa", "cc": "by-sa/3.0", "y": 49, "source": "https://commons.wikimedia.org/wiki/File:Taipei-MRT_C381_20130908.jpg"},
  "c371": {"label": "北捷 C371", "author": "Kirk", "cc": "by-sa/3.0", "y": 65, "source": "https://commons.wikimedia.org/wiki/File:C371_on_Tamsui_Line_20090221.jpg"},
};

// A timetable describes a service, never a verified trainset number.
function photoFor(t) {
  if (t.sys === 'thsr') return ['700t', '高鐵車型示意'];
  if (t.sys === 'trtc') {
    if (t.line === 'BR') return ['val256', '文湖線示意'];
    return [t.line === 'R' ? 'c381' : 'c371', '北捷高運量示意'];
  }
  if (t.code === '3' && /推拉式/.test(t.detail)) return ['e1000', '同型車示意'];
  if (t.code === '3' && /3100/.test(t.detail)) return ['dr3100', '同型車示意'];
  const key = {1:'taroko', 2:'puyuma', 4:'chukuang', 6:'emu900', 10:'emu900', 11:'emu3000'}[t.code];
  if (key) return [key, ['1','2','11'].includes(t.code) ? '同型車示意' : '車種示意'];
  return [];
}
const el = id => document.getElementById(id);
const button = el('photoButton'), dialog = el('photoDialog');
window.setLivePhoto = t => {
  const [key, hint] = photoFor(t);
  const p = photos[key];
  button.hidden = !p;
  if (!p) return;
  const img = el('fPhoto');
  img.onerror = () => { button.hidden = true; };
  img.src = '/art/rolling-stock/' + key + '.webp';
  img.alt = p.label + ' 實車照片';
  img.style.objectPosition = '50% ' + p.y + '%';
  el('photoLabel').textContent = p.label;
  el('photoHint').textContent = hint;
  button.setAttribute('aria-label', '放大照片與查看授權，' + p.label + '，' + hint);
  button.onclick = () => {
    el('fullPhoto').src = img.src;
    el('fullPhoto').alt = img.alt;
    el('photoTitle').textContent = p.label + ' · ' + hint;
    el('photoGuide').href=railLocale.path('/trains/')+key+'/';
    el('photoGuide').textContent='認識 '+p.label+' 與車輛編組';
    el('photoBy').textContent = p.author;
    el('photoBy').href = p.source;
    el('photoLicense').textContent = 'CC ' + p.cc.replace('/', ' ').toUpperCase();
    el('photoLicense').href = 'https://creativecommons.org/licenses/' + p.cc + '/';
    dialog.showModal();
  };
};
el('photoClose').onclick = () => dialog.close();
dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
})();
