// Illustrated route. Each row has the stop, its label anchor and the curve to the
// next featured station, in pixels of coast.svg. Distances come from journey.js.
window.railMap = function railMap(stops, stationName, ride) {
  'use strict';
  const layout = [
    [1197,165,1118,125,'C1155 162 1160 194 1126 198 Q1082 198 1062 248'],
    [1062,248,998,237,'C1034 294 1004 302 977 334 Q948 356 938 385'],
    [938,385,879,357,'Q933 396 924 407'],
    [924,407,852,451,'C919 440 943 447 926 474 S909 499 911 544'],
    [911,544,824,529,'C908 568 873 590 858 625'],
    [858,625,795,621,'Q846 645 853 663 Q863 690 891 707'],
    [891,707,816,713,'C921 700 932 680 957 695 S973 749 970 770'],
    [970,770,903,831,'Q963 801 985 800 C1013 797 1005 719 1073 696'],
    [1073,696,1137,783,'C1086 679 1116 662 1111 643'],
    [1111,643,1188,685,'Q1104 619 1112 602'],
    [1112,602,1210,586,'Q1119 589 1127 570'],
    [1127,570,1238,491,'C1140 525 1170 504 1164 474 S1166 427 1202 402'],
    [1202,402,1280,397,'C1220 359 1237 358 1259 311 S1262 265 1250 242'],
    [1250,242,1323,305,'C1248 214 1290 200 1297 180'],
    [1297,180,1348,213,'Q1302 164 1280 161'],
    [1280,161,1340,118,'C1260 146 1235 178 1197 165']
  ];
  const rail = document.getElementById('rail');
  const labels = document.getElementById('stops');
  const train = document.getElementById('train');
  const place = (el,x,y) => {
    el.style.left = x/15.86+'%';
    el.style.top = y/9.92+'%';
  };
  const draw = (d,cls) => {
    const p = document.createElementNS('http://www.w3.org/2000/svg','path');
    p.setAttribute('d',d);
    p.setAttribute('class',cls);
    rail.append(p);
    return p;
  };
  const line = 'M1197 165 '+layout.map(s=>s[4]).join(' ')+' Z';
  draw(line,'ballast');
  draw(line,'rails');
  draw(line,'ties');

  const segments = layout.map(([x,y,lx,ly,curve],i) => {
    draw('M'+x+' '+y+' L'+lx+' '+ly,'lead');
    const segment = draw('M'+x+' '+y+' '+curve,'guide');
    const dot = document.createElement('button');
    dot.className = 'dot';
    dot.tabIndex = -1;
    dot.setAttribute('aria-hidden','true');
    place(dot,x,y);
    const button = document.createElement('button');
    button.className = 'stop '+(lx < x?'west':'east');
    button.textContent = stationName(stops[i]);
    place(button,lx,ly);
    dot.onclick = button.onclick = () => ride(i);
    labels.append(dot,button);
    return {segment, dot, button, length: segment.getTotalLength()};
  });

  function show(current,book,done) {
    place(train,...layout[current]);
    segments.forEach(({button,dot},i)=>{
      const active = current === i, visited = Boolean(book[stops[i].id]);
      for (const el of [button,dot]) {
        el.classList.toggle('here',active);
        el.classList.toggle('visited',visited);
      }
      button.setAttribute('aria-current',active?'location':'false');
      button.setAttribute('aria-label',button.textContent+(visited?', '+done:''));
    });
  }

  // Choose the shorter way round the actual network, not the shorter arc on screen.
  function plan(start,end,dir) {
    let km=0, length=0;
    const parts=[];
    for (let i=start; i!==end;) {
      const next = (i+dir+stops.length)%stops.length;
      const id = dir===1 ? i : next;
      parts.push({...segments[id],start:length});
      km+=stops[id].km;
      length+=segments[id].length;
      i=next;
    }
    return {dir,km,length,parts};
  }

  function route(start,end) {
    const forward=plan(start,end,1), back=plan(start,end,-1);
    return forward.km<=back.km ? forward : back;
  }

  function travel({dir,length,parts}) {
    const duration=matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : Math.min(3100,950+length*1.6);
    train.classList.add('rolling');
    const begin=performance.now();
    return new Promise(resolve=>{
      function frame(now) {
        const t=duration===0?1:Math.max(0, Math.min(1,(now-begin)/duration));
        const at=length*(1-Math.cos(t*Math.PI))/2;
        const part=parts.find(p=>p.start+p.length>=at) || parts.at(-1);
        const offset=dir===1 ? at-part.start : part.length-at+part.start;
        const point=part.segment.getPointAtLength(offset);
        const ahead=part.segment.getPointAtLength(offset+dir*3);
        if (Math.abs(ahead.x-point.x)>.45) train.classList.toggle('reverse',ahead.x>point.x);
        place(train,point.x,point.y);
        if (t<1) return requestAnimationFrame(frame);
        train.classList.remove('rolling','reverse');
        resolve();
      }
      requestAnimationFrame(frame);
    });
  }
  return {show,route,travel};
};
