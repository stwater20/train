// node tools/test_model_stock.cjs — generated HTML and local simulator scripts only.
'use strict';
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const vm = require('node:vm');

const origin = 'https://train.test';
const read = file => readFileSync(join(__dirname, '..', file), 'utf8');
const archive = new Map(JSON.parse(read('trains/japan/stock.json')).map(r => [r[0], r]));
const {stops:metroStops,lines:metroLines} = vm.runInNewContext(read('js/metro-network.js') + '\nMETRO');
const codes = {
  emu800:'EMU800', emu500:'EMU500', emu900:'EMU900', emu3000:'EMU3000',
  taroko:'TEMU1000', puyuma:'TEMU2000', chu:'E200', ppush:'E1000',
  dl:'DL-42', sl31:'SL-31', hinoki:'Hinoki', dr1000:'DR1000',
  c301:'C301', c321:'C321', c370:'C370', medium:'117', danhai:'1101',
  ankeng:'2115', urbos:'CAF Urbos 3', ap1000:'AP1000', ap2000:'AP2000',
  t700:'700T', n700st:'N700ST', c371:'C371', c381:'C381',
  e1000:'1000', e300:'300', e10:'10', e500:'500', e235:'E235-0',
  e233chuo:'E233-0', e233:'E233-5000', k201:'201', k205:'205', k209:'209-500',
  kk1000:'1000', kk2100:'2100', kk600:'600', kk800:'800', n700s:'N700S'
};

function page(path, lang) {
  assert.match(path, /^\/(?:[a-z0-9-]+\/)+$/);
  const html = read(path + 'index.html');
  assert.equal(html.match(/<html\b[^>]*\blang="([^"]+)"/)?.[1], lang === 'zh' ? 'zh-Hant' : lang, path);
  return html;
}

// Load route data in the order used by the target page. A query that just
// falls back to the first train must not pass as a valid selection.
const scripts = new Map();
function simulate(url, html) {
  const context = vm.createContext({URL, URLSearchParams, location:url, document:{documentElement:{}}});
  context.window = context;
  for (const [,key,value] of html.matchAll(/window\.(FORCE_LANG|FORCE_ROUTE)="([^"]+)"/g)) context[key] = value;
  for (const [,src] of html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)) {
    const script = new URL(src, url);
    const file = script.pathname;
    if (script.origin !== origin || !/^\/js\/(?:rail-map\/[\w-]+|(?:en\/|ja\/)?metro-network|metro-loop|metro-layout|metro-levels|metro-decks|metro-alignment|metro-run|tokyo-track|thsr-track|island-data|data|vehicle-sources)\.js$/.test(file)) continue;
    if (!scripts.has(file)) scripts.set(file, new vm.Script(read(file), {filename:file}));
    context.document.currentScript = {src:script.href};
    scripts.get(file).runInContext(context);
  }
  return vm.runInContext(`(() => {
    const train = (THSR || ROUTE.metro) ? TRAIN : selectedStock();
    const end = ROUTE.dest || STATIONS.at(-1);
    return {lang:LANG, key:train?.key, line:ROUTE.key, invalid:ROUTE.invalid,
      fleet:Object.values(TRAINS).flat().map(t=>t.key),
      cars:train?.cars || ROUTE.cars, length:train?.length || ROUTE.trainLen, gauge:ROUTE.gauge,
      dest:ROUTE.key === 'enoden' || ROUTE.jpSign ? end.ja : end.name, source:vehicleSource(train)?.url,
      metro:ROUTE.metro, start:STATIONS[0].code, end:STATIONS.at(-1).code};
  })()`,context);
}

function checkModel(row, lang, prefix, twIndex) {
  const url = new URL(row.play, origin);
  assert.equal(url.origin, origin);
  assert.equal(row.play, url.pathname + url.search);
  const actual = simulate(url, page(url.pathname, lang));
  assert.equal(actual.lang, lang);
  assert(!actual.invalid, 'Invalid metro interval');
  for (const field of ['key','cars','length','gauge']) assert.equal(row[field], actual[field], field);
  // The gallery links to the short, clockwise harbor trip. The simulator
  // also stores its direction in the route key to disambiguate loop saves.
  assert.equal(row.line+(metroLines[actual.metro]?.loop?'-cw':''),actual.line,'line');
  // Metro displays retain the local Chinese script in all editions. KK2100
  // is displayed as the passing limited express at Samezu.
  const dest = actual.metro ? metroStops[actual.end][0] : actual.dest;
  assert.equal(row.dest, row.key === 'kk2100' ? '三崎口' : dest);
  assert.equal(row.code.replace(/^(?:新|New )/,'').replace(/[形系]$/,''), codes[row.key]);
  assert.match(row.accent, /^#[a-f\d]{6}$/i);
  for (const field of ['name','note','id']) assert(row[field].trim(), field);

  const jp = row.country === 'jp';
  const slug = {ppush:'e1000', chu:'chukuang', t700:'700t'}[row.key] || row.key;
  const expected = actual.metro ?
    `/metro/drive/?line=${actual.metro}&start=${actual.start}&end=${actual.end}` :
    `/${row.line}/?train=${jp ? row.key : slug}`;
  assert.equal(row.play, prefix + expected);
  if (jp) {
    const record = archive.get(row.id);
    assert(row.mapped && record?.[12], 'Expected a playable Japanese class');
    assert(record[10].some(([path]) => prefix + path === row.guide), 'Class and profile disagree');
    const profile = page(row.guide,lang);
    assert(profile.includes(`#v${row.id}"`) && profile.includes(`href="${row.play}"`), 'Wrong profile or route');
  } else {
    assert.equal(row.country,'tw');
    assert.equal(row.id,slug);
    const mapped = twIndex.includes(`data-key="${slug}"`);
    assert.equal(row.mapped,mapped);
    if (mapped) {
      assert.equal(row.guide, prefix + '/trains/' + slug + '/');
      page(row.guide,lang);
    } else if (['emu800','emu500','dr1000'].includes(row.key)) {
      assert.equal(row.guide, actual.source);
      assert.equal(row.guide, 'https://commons.wikimedia.org/wiki/Category:TRA_' + row.code);
    } else if (row.line==='alishan') {
      assert.equal(row.guide,prefix+'/taiwan/#sunrise');
      assert(page(prefix+'/taiwan/',lang).includes('id="sunrise"'));
    } else {
      const service=actual.metro||{tamsui:'r',airport:'a'}[row.line];
      assert.equal(row.guide,prefix+'/metro/'+service+'/');
      page(row.guide,lang);
    }
  }
}

// The metro roster is assigned at route load. Simulate every line, even
// lines not linked from the shelf, so additions cannot silently go missing.
const fleet=new Set();
for(const line of Object.keys(metroLines)){
  const url=new URL('/metro/drive/?line='+line,origin);
  for(const key of simulate(url,page(url.pathname,'zh')).fleet)fleet.add(key);
}
assert.deepEqual([...fleet].sort(),Object.keys(codes).sort(),'Simulator and model gallery stock differ');
let count = 0;
for (const lang of ['zh','en','ja']) {
  const prefix = lang === 'zh' ? '' : '/' + lang;
  const html = page(prefix + '/trains/models/',lang);
  const data = html.match(/<script\b(?=[^>]*\bid="modelData")(?=[^>]*\btype="application\/json")[^>]*>([\s\S]*?)<\/script>/);
  assert(data, lang + ' missing #modelData');
  const rows = JSON.parse(data[1]);
  assert.equal(rows[0].key,'emu800');
  assert.deepEqual(rows.map(r=>r.key).sort(),[...fleet].sort(),lang + ' missing or duplicate model');
  assert.deepEqual([...html.matchAll(/class="model" href="\?train=([^"]+)"/g)].map(m=>m[1]),rows.map(r=>r.key));
  assert.match(html, /id="hd"[^>]*>.*?<\/svg>2\.5D /);
  const twIndex = page(prefix + '/trains/',lang);
  for (const row of rows) {
    try { checkModel(row,lang,prefix,twIndex); }
    catch (error) { throw new Error(`${lang} ${row.key} (${row.play})`, {cause:error}); }
    count++;
  }
}
console.log(`${count} model entries in three languages: simulator routes, consists, liveries, favorites and guide links OK`);
