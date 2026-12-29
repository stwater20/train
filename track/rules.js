// Track puzzle. Each map is an original, fictional railway inspired by its region.
// Times are in seconds at the public boundary, centiseconds in the timetable.
(() => {
  'use strict';
  const levels = [];
  const solutions = new Map();
  function stage(name, rows, rails, bridges, goal, limit, par, ...routes) {
    const theme = ['spring', 'coast', 'autumn', 'dusk'][levels.length >> 2];
    const level = { name, rows, theme, rails, bridges, goal, limit, par };
    levels.push(level);
    solutions.set(level, routes);
  }

  stage(['花蓮・晨班車', 'Hualien Morning', '花蓮・朝の便'], [
    '#H..##',
    '...H..',
    'S..2.F',
    '#....H',
    '~~.###'
  ], 7, 0, 2, 8, 5, 'RRRRR');

  stage(['吉安・田埂', 'Ji’an Fields', '吉安・あぜ道'], [
    '##H..#.',
    '..2...F',
    '.#.#.H.',
    'S...1..',
    'H.#..~~'
  ], 14, 0, 2, 14, 11, 'UURRRRDDRRUU', 'UURRDDRRRRUU', 'RRUURRDDRRUU', 'UURRDDRRUURR');

  stage(['壽豐・溪橋', 'Shoufeng Creek', '寿豊・小さな橋'], [
    '#..~..H',
    '..1~#F.',
    '.#.~~..',
    'S...~2.',
    '.H.#~.#',
    '##..~H#'
  ], 13, 1, 2, 13, 11, 'UURRDDRRRUU');

  stage(['鳳林・三村', 'Fenglin Villages', '鳳林・三つの村'], [
    '##F..#H',
    '..H...2',
    '.#..#..',
    '.2..#..',
    '#.H...1',
    '.S..###'
  ], 20, 0, 4, 18, 15, 'UURRDRRRUUULLLUL', 'UURRDRRRUUULLULL');

  stage(['鎌倉・海風', 'Kamakura Breeze', '鎌倉・潮風'], [
    'H.#..S.#',
    '..1.#..H',
    '.#.....2',
    '..2.H...',
    'F....~~~',
    '#..~~~~~'
  ], 21, 0, 4, 19, 17, 'RDDRDLLULLULDDDLL', 'RDDRDLLULLULDDLLD', 'DRDRDLLULLULDDDLL');

  stage(['江之島・沙洲', 'Enoshima Sandbar', '江ノ島・砂州'], [
    '#..1~.F#',
    'H.#.~..H',
    'S...~2.#',
    '.#..~...',
    '.2..~..1',
    '~~~~~~~.'
  ], 24, 1, 4, 23, 21, 'DDRRRUUUURRDDDDRRULUUU', 'DDRRURUUURRDDDDRRULUUU', 'DDRRUURUURRDDDDRRULUUU');

  stage(['小田原・漁港', 'Odawara Harbor', '小田原・漁港'], [
    '#H..#...#',
    '.S..~..2.',
    '.#2.~~.#.',
    '...H~...F',
    '.1..~.1H.',
    '#..~~~..~',
    '.~~~~~~~.'
  ], 21, 1, 5, 20, 18, 'RDDLDRRRRRUUURRDD');

  stage(['熱海・雙灣', 'Atami Bays', '熱海・二つの湾'], [
    'H..##..H#',
    '.2..~.1..',
    '.#..~.#.S',
    'F.~.2.#..',
    'H.~..~..3',
    '..~~~~~..',
    '~~~~~~~~~'
  ], 23, 1, 6, 21, 19, 'DDLUUULLDDLLUULLLDD', 'DDLUUULLDDLLLUULLDD', 'DDLUUULLDDLLULULLDD');

  stage(['集集・樟林', 'Jiji Grove', '集集・クスノキ林'], [
    '#H..#..1#',
    '..3..#...',
    '.#.#...#.',
    'S....2..F',
    '.#..H..#.',
    '.1..#....',
    '##..H.###'
  ], 26, 0, 6, 23, 21, 'DDRRUUUURRDDRRUUURDRDD');

  stage(['車埕・水岸', 'Checheng Banks', '車埕・水辺'], [
    'H..~.##..',
    '.2.~.1..F',
    '.#.~.#.#.',
    '...~..2..',
    '#..~~..H#',
    'S..1~...#',
    '.##.~..##'
  ], 30, 1, 5, 26, 24, 'RUULUURRDDDDRRRRUULLUURRRR', 'RUULUURRDDDDRRRURULLUURRRR');

  stage(['竹崎・山麓', 'Zhuqi Foothills', '竹崎・山のふもと'], [
    '..##.F..H',
    '.1...#.3.',
    '.#.H.#..#',
    '..2..~...',
    '##.~~~~#.',
    '...~.#..1',
    '.S.~.2.H.',
    'H..#..###'
  ], 34, 1, 7, 30, 28, 'RUUULLUURRRRDDDDDRRURRUULUUULL', 'URUULLUURRRRDDDDDRRURRUULUUULL');

  stage(['奮起湖・霧徑', 'Fenqihu Mist', '奮起湖・霧の道'], [
    '#.1.#.2.#',
    '...H....F',
    '.#..~.#..',
    'S..#~..3.',
    '.#..~...#',
    '..2.~...H',
    'H#..~.1..',
    '###.~~.##'
  ], 32, 1, 7, 29, 27, 'UURURDDDDDDRRRRRUUULLUUURRDR', 'UURURDDDDDDRRRRRUUULLUUURDRR', 'UURURDDDDDRRRRDRUUULLUUURRDR', 'UURURDDDDDRRRRDRUUULLUUURDRR', 'UURURDDDDDRRRDRRUUULLUUURRDR');

  stage(['青梅・暮色', 'Ōme Twilight', '青梅・夕暮れ'], [
    '.H..H#..3.',
    '...2...#..',
    '.#.##.~..S',
    '.1..~~~.#.',
    '#.H.~H.2..',
    'F..1~..#..',
    'H.#.~....H'
  ], 32, 1, 7, 29, 26, 'DDLLUURUULLDLLLLLLDDRRRDDLLL');

  stage(['宇治・燈火', 'Uji Lanterns', '宇治・灯り'], [
    'H..~..H..#',
    '.1.~..2..F',
    '.#.~.#..#.',
    '.S.~~..3..',
    '.#..~.#.#.',
    '..2.~...H.',
    'H..~~.1...',
    '.##~..#..#'
  ], 28, 1, 7, 26, 24, 'LUURRDDDDRRRRDRUUULUURRR', 'LUURRDDDDRRRRDRUUUULURRR', 'LUURRDDDDRRRDRRUUULUURRR', 'LUURRDDDDRRRDRRUUUULURRR', 'LUURRDDDDRRRDRURUULUURRR');

  stage(['嵐山・渡月', 'Arashiyama Moon', '嵐山・渡月'], [
    '##..F.H..#',
    '..3#...2..',
    '.#...#..#.',
    '..~~~~~.1.',
    '.#..H.~.#H',
    '.1....~..S',
    '#..#2.~.#.',
    '.H.#..~..#'
  ], 36, 2, 8, 32, 30, 'LLUURRUULLLDDDLDDLULLLLUUUURRURR', 'LLUURRUULLLDDLDDDLULLLLUUUURRURR');

  stage(['小樽・終電', 'Otaru Last Train', '小樽・終電'], [
    'H..#..~..H',
    '.2...3~.1.',
    '.#.#..~.#.',
    'F..~~~~..S',
    'H.#...~.#.',
    '..1.H.2..#',
    '.#..3.#...',
    '###..H..##'
  ], 33, 2, 10, 31, 29, 'UULLDDDDLLDLLLURURRUUULLLLLDD', 'UULLDDDDLLDLLLURURUURULLLLLDD');

  const same = (a,b) => a[0] === b[0] && a[1] === b[1];
  const outside = (rows,c) => !Array.isArray(c) || c.length !== 2 ||
    !Number.isInteger(c[0]) || !Number.isInteger(c[1]) || !rows[c[1]]?.[c[0]];
  const dist = (a,b) => Math.abs(a[0]-b[0]) + Math.abs(a[1]-b[1]);
  const count = t => +t || 0;
  const tile = (rows,c) => rows[c[1]][c[0]];
  function start({rows}) {
    const z = rows.findIndex(row => row.includes('S'));
    return [rows[z].indexOf('S'),z];
  }
  function plan(level,path) {
    const {rows} = level;
    const total = [...rows.join('')].reduce((n,t) => n + count(t), 0);
    let elapsed = 0, passengers = 0, bridges = 0, turns = 0, finished = false, error = '';
    const steps = [], seen = new Set();
    if (!Array.isArray(path) || !path.length || outside(rows,path[0]) || !same(start(level),path[0])) {
      error = 'invalid';
    } else {
      seen.add(String(path[0]));
      for (let i=1; i<path.length; i++) {
        const cell = path[i], prev = path[i-1];
        if (outside(rows,cell)) { error='bounds'; break; }
        if (finished) { error='finished'; break; }
        if (dist(prev,cell) !== 1) { error='adjacent'; break; }
        if (seen.has(String(cell))) { error='invalid'; break; }
        const t = tile(rows,cell);
        if (t === '#' || t === 'H') { error='blocked'; break; }
        if (i > level.rails) { error='rails'; break; }
        if (t === '~' && bridges >= level.bridges) { error='bridges'; break; }
        const turn = i>1 && cell[0] !== path[i-2][0] && cell[1] !== path[i-2][1];
        const boarding = count(t);
        const arrival = elapsed + 60 + (turn ? 30 : 0) + (t === '~' ? 40 : 0);
        const departure = arrival + (boarding ? 85 + 15*boarding : 0);
        steps.push({begin:elapsed, arrival, departure, boarding});
        elapsed = departure;
        passengers += boarding;
        turns += Number(turn);
        bridges += Number(t === '~');
        finished = t === 'F';
        seen.add(String(cell));
      }
    }
    return {duration:elapsed/100, passengers, total, bridges, finished, turns, rails:steps.length,
      valid:!error, error, steps};
  }

  function extend(level,path,cell) {
    if (outside(level.rows,cell)) return {path,error:'bounds'};
    if (!plan(level,path).valid) return {path,error:'invalid'};
    const cut = path.findIndex(c => same(c,cell));
    if (cut >= 0) return {path:path.slice(0,cut+1),error:''};
    const next = [...path,[...cell]];
    const {error} = plan(level,next);
    return {path:error ? path : next,error};
  }

  function sample(level,path,time) {
    const result = plan(level,path);
    const {steps,finished,duration} = result;
    const t = Math.min(level.limit,Math.max(0,+time||0));
    const tick = Math.round(t*100000) / 1000;
    const picked = [];
    let progress=0, passengers=0, stopped=true, reason='', stars=0;
    for (let i=0;i<steps.length;i++) {
      const {begin,arrival,departure,boarding} = steps[i];
      if (tick < arrival) {
        let f = (tick-begin)/(arrival-begin);
        const fromStop = i === 0 || steps[i-1].boarding;
        const toStop = boarding || i === steps.length-1;
        if (fromStop && toStop) f = f*f*(3-2*f);
        else if (fromStop) f = f*f*(2-f);
        else if (toStop) f = f*(1+f-f*f);
        progress = i+f;
        stopped = false;
        break;
      }
      progress = i+1;
      if (tick < departure) break;
      if (boarding) { picked.push(progress); passengers += boarding; }
    }
    if (!result.valid) reason = 'invalid';
    else if (t >= level.limit && duration > level.limit) reason = 'timeout';
    else if (t >= duration) {
      if (!finished) reason = 'incomplete';
      else if (passengers < level.goal) reason = 'passengers';
      else if (passengers < result.total) stars=1;
      else stars=duration <= level.par ? 3 : 2;
    }
    const phase = reason ? 'lost' : stars ? 'won' : 'run';
    return {progress,picked,stopped:stopped||phase!=='run',passengers,phase,reason,stars};
  }
  const moves = {U:[0,-1],D:[0,1],L:[-1,0],R:[1,0]};
  function hint(level,path) {
    if (!plan(level,path).valid || sample(level,path,level.limit).stars === 3) return null;
    let best = -1, next = null;
    for (const route of solutions.get(level) || []) {
      let [x,z] = start(level);
      for (let i=0;i<route.length;i++) {
        const [dx,dz] = moves[route[i]];
        const cell = [x+=dx,z+=dz];
        if (i+1 === path.length) return cell;
        if (!same(cell,path[i+1])) {
          if (i>best) { best=i; next=path[i]; }
          break;
        }
      }
    }
    return next;
  }
  globalThis.TrackRules = {levels,start,extend,plan,sample,hint};
})();
