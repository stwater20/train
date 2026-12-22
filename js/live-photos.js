// Wikimedia Commons photographs. Retain individual attribution, source and license when redistributing.
'use strict';
(() => {
// A cached page may predate the language bundle. Keep its original controls usable.
const railLocale=window.railLocale||{lang:'zh-Hant',tr:x=>x,path:x=>x};
const photos = {
  "700t": {"label": "700T", "title": "THSR 700T TR17 20130907", "author": "Rsa", "cc": "by-sa/3.0", "y": 78, "source": "https://commons.wikimedia.org/wiki/File:THSR_700T_TR17_20130907.jpg", "src": "/art/rolling-stock/700t.webp"},
  "taroko": {"label": "TEMU1000", "title": "豐村平交道", "commonsTitle": "豐村平交道 (32736588913)", "author": "billy1125 from Hualien, Taiwan", "cc": "by/2.0", "y": 72, "source": "https://commons.wikimedia.org/wiki/File:%E8%B1%90%E6%9D%91%E5%B9%B3%E4%BA%A4%E9%81%93_(32736588913).jpg", "src": "/art/rolling-stock/taroko.webp"},
  "puyuma": {"label": "TEMU2000", "title": "台鐵普悠瑪", "author": "LucasLiu0910", "cc": "by-sa/4.0", "y": 53, "source": "https://commons.wikimedia.org/wiki/File:%E5%8F%B0%E9%90%B5%E6%99%AE%E6%82%A0%E7%91%AA.jpg", "src": "/art/rolling-stock/puyuma.webp"},
  "emu3000": {"label": "EMU3000", "title": "Taiwan Railways Administration EMU3000 near Yingge Station 20210819", "author": "Subscriptshoe9", "cc": "by-sa/4.0", "y": 51, "source": "https://commons.wikimedia.org/wiki/File:Taiwan_Railways_Administration_EMU3000_near_Yingge_Station_20210819.jpg", "src": "/art/rolling-stock/emu3000-v2.webp"},
  "e1000": {"label": "E1000 推拉式", "title": "D4S_3489", "commonsTitle": "TRA E1000 Push-pull Express train on the Western Line", "author": "jason199567", "cc": "by-sa/4.0", "y": 50, "source": "https://commons.wikimedia.org/wiki/File:TRA_E1000_Push-pull_Express_train_on_the_Western_Line.jpg", "src": "/art/rolling-stock/e1000.webp"},
  "dr3100": {"label": "DR3100", "title": "850_4736", "commonsTitle": "TRA DR3100 train in Taoyuan 2023-01-30", "author": "jason199567", "cc": "by-sa/2.0", "y": 55, "source": "https://commons.wikimedia.org/wiki/File:TRA_DR3100_train_in_Taoyuan_2023-01-30.jpg", "src": "/art/rolling-stock/dr3100.webp"},
  "chukuang": {"label": "莒光號", "title": "汐止車站", "commonsTitle": "TRA E229 with Chu-kuang Express at Xizhi Station 20140602", "author": "billy1125 from Taiwan", "cc": "by/2.0", "y": 54, "source": "https://commons.wikimedia.org/wiki/File:TRA_E229_with_Chu-kuang_Express_at_Xizhi_Station_20140602.jpg", "src": "/art/rolling-stock/chukuang.webp"},
  "emu900": {"label": "EMU900", "title": "DSC_8726", "commonsTitle": "TRA EMU900 running a local train service on the Western Line", "author": "jason199567", "cc": "by-sa/4.0", "y": 53, "source": "https://commons.wikimedia.org/wiki/File:TRA_EMU900_running_a_local_train_service_on_the_Western_Line.jpg", "src": "/art/rolling-stock/emu900.webp"},
  "val256": {"label": "文湖線 VAL256", "title": "TRTC VAL256 IN Wenhu Line", "author": "CCY18999", "cc": "by-sa/3.0", "y": 52, "source": "https://commons.wikimedia.org/wiki/File:TRTC_VAL256_IN_Wenhu_Line.jpg", "src": "/art/rolling-stock/val256.webp"},
  "c381": {"label": "北捷 C381", "title": "Taipei-MRT C381 20130908", "author": "Rsa", "cc": "by-sa/3.0", "y": 49, "source": "https://commons.wikimedia.org/wiki/File:Taipei-MRT_C381_20130908.jpg", "src": "/art/rolling-stock/c381.webp"},
  "c371": {"label": "北捷 C371", "title": "C371 on Tamsui Line 20090221", "author": "Kirk", "cc": "by-sa/3.0", "y": 65, "source": "https://commons.wikimedia.org/wiki/File:C371_on_Tamsui_Line_20090221.jpg", "src": "/art/rolling-stock/c371.webp"},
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
  img.src = p.src;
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
    el('photoGuide').textContent = railLocale.tr('查看列車圖鑑') + ' · ' + p.label;
    const work = el('photoWork');
    if (work) work.textContent = p.title;
    el('photoBy').textContent = p.author;
    el('photoBy').href = p.source;
    el('photoBy').title = 'Wikimedia Commons · ' + (p.commonsTitle || p.title);
    el('photoLicense').textContent = 'CC ' + p.cc.replace('/', ' ').toUpperCase();
    el('photoLicense').href = 'https://creativecommons.org/licenses/' + p.cc + '/';
    dialog.showModal();
  };
};
el('photoClose').onclick = () => dialog.close();
dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
})();
