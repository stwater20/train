/* 電影視角只接手相機。查車結果、原本的追蹤對象與網址留在 live.js。 */
'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const cameraIcon = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-4v12l-6-4z"/></svg>`;
  $('fShare').insertAdjacentHTML('afterend', '<button id="fMovie" type="button">電影視角</button>');
  document.querySelector('main').insertAdjacentHTML('beforeend', `
    <section id="film" aria-label="電影視角" hidden>
      <div class="filmTop">
        <a class="filmHome" href="/" aria-label="台灣鐵道首頁"><img width="32" height="32" src="/icons/icon.svg" alt=""><span>台灣鐵道</span></a>
        <a class="filmBrand" href="https://sectools.tw/?utm_source=train-game&amp;utm_medium=referral&amp;utm_campaign=live-film" target="_blank" rel="noopener" aria-label="SecTools.tw（另開分頁）"><span>SecTools<b>.tw</b></span></a>
        <button id="filmDJ" type="button" aria-label="DJ 模式" aria-pressed="false" title="自動鏡位跟著重拍切鏡，列車與地圖隨音樂變化">DJ</button>
        <button id="filmSound" aria-controls="music" aria-label="選擇配樂" aria-expanded="false">
          <svg viewBox="0 0 18 18" width="16" height="16" aria-hidden="true" fill="currentColor"><path d="M5 3 16 1v12a2.7 2.7 0 1 1-1.8-2.5V5L7 6.5V15a2.7 2.7 0 1 1-2-2.6z"/></svg>
          <span id="filmSoundText">配樂</span>
        </button>
        <button id="filmExit">離開</button>
      </div>
      <div class="filmWait" role="status">
        <i aria-hidden="true"></i><span id="filmStatus"></span><div id="filmQuota" hidden></div>
        <button id="filmPeak" hidden>看 07:30 尖峰回放</button>
        <button id="filmTry" hidden>重新載入班次</button>
        <button id="filmBack" hidden>返回地圖</button>
      </div>
      <div class="filmFoot">
        <div class="filmCaption">
          <div class="filmKicker" id="filmInfo"></div>
          <h2 id="filmTitle"></h2>
          <p id="filmStation"></p>
        </div>
        <div class="filmControls">
          <button id="filmAngle" title="切換鏡位">${cameraIcon}<span>自動鏡位</span></button>
          <button id="filmNext">換一班車</button>
        </div>
      </div>
    </section>`);
  const film = $('film'), sound = $('filmSound');
  const shot = $('filmAngle').querySelector('span');
  const wait = film.querySelector('.filmWait');
  const score = window.liveScore;
  const shots = [
    { name:'跟車', pitch:61, zoom:16.15, bearing:-28 },
    { name:'側拍', pitch:54, zoom:15.85, bearing:-75 },
    { name:'俯瞰', pitch:25, zoom:13.85, bearing:-38 },
  ];
  // 所有鏡頭都留在軌道同一側，切換時車頭不會突然朝反方向跑。
  const djShots = [
    shots[0],
    { name:'側拍', pitch:58, zoom:16.05, bearing:-83 },
    { name:'俯瞰', pitch:24, zoom:14.8, bearing:-54 },
    { name:'前側', pitch:56, zoom:16.1, bearing:-122 },
  ];
  const direction = t => 90 + (t.ang || 0) * 180 / Math.PI;
  const turn = (a,b) => ((b - a) % 360 + 540) % 360 - 180;
  const ease = k => k * k * (3 - 2 * k);
  const mix = (a,b,k) => a + (b - a) * k;
  const update = (id, text) => { text=window.railLocale?.message?.(text)||text; if ($(id).textContent !== text) $(id).textContent = text; };

  let context, map, target, saved, source, timer, restoreTime;
  let active = false, selected = false, next = false;
  let angle, started, last, lastCaption, inPoint, montage;
  function resetCamera() {
    montage = null;
    $('filmAngle').title = '切換鏡位';
  }
  let sampleOffered = false;
  function showStatus(text, offer = false, failed = false) {
    sampleOffered = failed && !!offer;
    const quota = failed && context?.quota?.();
    $('filmQuota').hidden = !quota;
    if (quota && $('filmQuota').innerHTML !== quota) $('filmQuota').innerHTML = quota;
    $('filmStatus').hidden = !!quota;
    if (!quota) update('filmStatus', text);
    wait.hidden = false;
    wait.classList.toggle('busy', !offer && !failed);
    $('filmPeak').hidden = !offer;
    update('filmPeak', failed ? '看 ' + context?.example() + ' 範例回放' : '看 07:30 尖峰回放');
    $('filmTry').hidden = !failed || !!quota;
    $('filmBack').hidden = !failed;
    film.querySelector('.filmFoot').hidden = true;
  }
  function start(useSelection = false) {
    if (active) return;
    if (!window.railFX) import('./rail-fx.js?v=2027010121').catch(()=>{});
    window.liveLocation?.close();
    active = true; next = false; selected = useSelection;
    source = useSelection ? $('fMovie') : $('toolsBtn');
    angle = reduced.matches ? 2 : -1;
    shot.textContent = angle < 0 ? '自動鏡位' : shots[angle].name;
    showStatus('正在尋找行駛中的列車…');
    document.body.classList.add('is-film');
    film.hidden = false;
    if (map) {
      map.stop();
      map.getCanvas().inert = true;
    }
    if (!context) score?.scene(null, null, (Date.now() / 1000 + 28800) % 86400, false);
    score?.enter();
    $('filmExit').focus({preventScroll:true});
    timer = setTimeout(() => {
      if (!target && (!$('filmQuota').hidden || !$('filmPeak').hidden || !$('filmTry').hidden)) return;
      if (!target) {
        showStatus('地圖或班次載入較久，可離開後再試');
        wait.classList.remove('busy');
      }
    }, 16000);
  }
  function leave() {
    if (!active) return;
    clearTimeout(timer);
    active = false; film.hidden = true;
    resetCamera();
    document.body.classList.remove('is-film');
    score?.leave();
    restoreTime?.(); restoreTime = null;
    if (map) {
      map.getCanvas().inert = false;
      if (saved) map.jumpTo(saved);
      if (saved) context.paint(context.follow());
    }
    target = saved = null;
    source.focus({preventScroll:true});
  }
  function snapshot() {
    return { center:map.getCenter(), zoom:map.getZoom(), pitch:map.getPitch(), bearing:map.getBearing(), padding:map.getPadding() };
  }
  function board(t, ts) {
    const first = !saved;
    inPoint = snapshot();
    if (first) saved = inPoint;
    started = last = ts; lastCaption = -Infinity;
    target = t; next = false; selected = false;
    resetCamera();
    context.paint(t);
    wait.hidden = true;
    film.querySelector('.filmFoot').hidden = false;
    clearTimeout(timer);
    // 切到另一區的車時，拉到能看見兩地的高度再跟上，避免貼地橫掃整座島。
    const [lon, lat] = context.coords(t);
    const distance = Math.hypot(lon - inPoint.center.lng, lat - inPoint.center.lat);
    inPoint.far = distance > .12 && inPoint.zoom > 11;
    inPoint.duration = reduced.matches ? 0 : inPoint.far ? 4300 : first ? 3900 : 2400;
    inPoint.heading = direction(t);
  }
  function rhythmCamera(ts, t, opts) {
    const m = window.liveBeat;
    // 第一次進入從當下取景接手。暫停、換曲、跳播及切回分頁都不補切。
    if (!montage) {
      montage = { index:0, at:ts-900, heading:map.getBearing()-djShots[0].bearing, push:0, last:ts };
      if (active) $('filmAngle').title = '節拍運鏡，點按切換手動鏡位';
    }
    const e = montage, dt = Math.min(100,ts-e.last);
    const bar = Math.floor(m.beats / 4);
    let snap = false;
    const continuous = m.on && m.track === e.track && m.tempo === e.tempo &&
      ts - e.last < 400 && m.beats > e.beats && m.beats - e.beats < 1;
    if (continuous && bar > Math.floor(e.beats / 4) && m.bar < .15) {
      const strong = m.accent >= .94 || (bar % 2 === 0 && m.accent > .48);
      // 重拍直接切到下一個景別。較弱的小節只讓鏡頭順勢推近，快歌也有閱讀畫面的時間。
      if (strong && ts - e.at >= 1750) {
        e.index = (e.index + 1) % djShots.length;
        e.at = ts;
        e.heading = direction(t);
        snap = true;
      }
      e.push = .19 * m.accent;
    }
    e.last = ts; e.beats = m.beats; e.track = m.on ? m.track : null; e.tempo = m.tempo;
    e.heading += turn(e.heading, direction(t)) * (1 - Math.exp(-dt / 680));
    e.push *= Math.exp(-dt / 270);
    const lens = djShots[e.index];
    const glide = m.on ? Math.sin(m.bar * 2 * Math.PI) : 0;
    const k = 1 - Math.exp(-dt / 540);
    // 只有過拍當下快速換景，其他時間平滑跟車，始終以同一列車為中心。
    opts.zoom = snap ? lens.zoom + e.push : mix(map.getZoom(), lens.zoom + glide * .12 + e.push, k);
    opts.pitch = snap ? lens.pitch : mix(map.getPitch(), lens.pitch, k);
    opts.bearing = map.getBearing() + turn(map.getBearing(), e.heading + lens.bearing + 5 * glide) * (snap ? 1 : k);
    if (snap && active) $('filmAngle').title = '節拍運鏡 · ' + lens.name + '，點按切換手動鏡位';
  }
  // 一般地圖只有使用者明確選擇追蹤視角，才接手運鏡。
  function chaseCamera(ts,t,opts) {
    if (!t || !window.liveBeat?.dj || reduced.matches) {
      montage = null;
      return false;
    }
    rhythmCamera(ts,t,opts);
    return true;
  }
  function camera(ts, t) {
    const [lon, lat] = context.coords(t);
    const dt = Math.min(100, ts - last); last = ts;
    const elapsed = ts - started;
    const p = inPoint, progress = p.duration ? Math.min(1, elapsed / p.duration) : 1;
    const automatic = angle < 0 && !reduced.matches;
    const dj = automatic && window.liveBeat?.dj;
    if (!dj && montage) resetCamera();
    const name = dj ? '節拍運鏡' : angle >= 0 ? shots[angle].name : '自動鏡位';
    const caption=window.railLocale?.message?.(name)||name;
    if (shot.textContent !== caption) shot.textContent = caption;
    const index = dj ? 0 : angle >= 0 ? angle : automatic ? Math.floor(elapsed / 16500) % shots.length : 2;
    const lens = shots[index];
    const drift = automatic ? Math.sin(elapsed / 5700) : 0;
    const zoom = lens.zoom + drift * .21;
    const bearing = reduced.matches ? 0 : direction(t) + lens.bearing + drift * 9;
    const opts = {center:[lon, lat], padding:{left:0,right:0,top:0,bottom:0}};
    if (progress < 1) {
      const k = ease(progress);
      const move = p.far ? ease(Math.min(1, Math.max(0, (progress - .15) / .6))) : 1 - (1 - progress) ** 5;
      opts.center = [mix(p.center.lng, lon, move), mix(p.center.lat, lat, move)];
      opts.zoom = mix(p.zoom, zoom, k) - (p.far ? Math.sin(Math.PI * progress) ** 2 * 6.5 : 0);
      opts.bearing = p.bearing + turn(p.bearing, p.heading + lens.bearing) * k;
      opts.pitch = mix(p.pitch, lens.pitch, k) * (p.far ? 1 - Math.sin(Math.PI * progress) : 1);
      for (const side in opts.padding) opts.padding[side] = p.padding[side] * (1 - k);
    } else if (dj) {
      rhythmCamera(ts, t, opts);
    } else {
      const k = reduced.matches ? 1 : 1 - Math.exp(-dt / 1520);
      opts.zoom = mix(map.getZoom(), zoom, k);
      opts.pitch = mix(map.getPitch(), lens.pitch, k);
      opts.bearing = map.getBearing() + turn(map.getBearing(), bearing) * k;
    }
    map.jumpTo(opts);
  }
  // 每節車的前後端各自投影，依遠近畫側板、端面和車頂。長度是地圖示意比例。
  // 700T 的短車鼻以 js/n700st.js 的斷面比例簡化。末端鏡射整個車軸，
  // 讓前後駕駛室的擋風玻璃、肩線、車燈都跟著各自車廂的切線轉動。
  // 每列為車長方向位置、半寬、脊高、肩高、底裙離地高。
  const noses = {
    long:[[32,5.2,11,10.3,1.5],[36,5.17,10.94,9.7,1.5],[39.5,5.02,10.65,8.2,1.5],
      [42,4.95,10.1,7.1,1.5],[45,4.84,9.17,5.95,1.5],[48,4.68,7.6,5.26,1.5],
      [51,4.35,5.64,4.53,1.78],[53,3.36,4.18,3.91,2.04],[53.8,1.96,3.56,3.39,2.33],[54,0,3,3,2.55]],
    point:[[42,5.2,11,10.3,1.5],[46,5.14,10.87,9.8,1.5],[49,4.9,10.1,8.47,1.58],
      [51,4.55,8.37,6.7,1.8],[53,3.81,5.76,5.34,2.1],[54,2.61,4.63,4.32,2.6]],
    short:[[49,5.2,11,10.3,1.5],[51,5.17,10.84,10.1,1.5],[53,4.82,10.36,9.58,1.54],[54,4.19,9.91,9.38,1.79]]
  };
  const saver = $('eco');
  function drawConsist(c, t, paint, track, zoom, pitch, width, djHeadlamp) {
    const eco=saver?.getAttribute('aria-pressed')==='true';
    if (!eco) window.railFX?.sample(performance.now(),'map');
    const metro=t.sys==='trtc', high=t.sys==='thsr';
    const count=metro?4:high?7:6;
    const length=Math.min(Math.max(1,width)*.78/count,56,36*2**((zoom-15)*.57));
    const tilt=pitch*Math.PI/180, cos=Math.max(.1,Math.cos(tilt));
    const night=document.documentElement.dataset.theme!=='light';
    const quality=eco?0:(window.railFX?.level??1), detail=quality>0&&length>=26, fine=quality>1&&length>=36;
    const joints=Array.from({length:count+1},(_,i)=>track((i-count/2)*length));
    const music=window.liveBeat;
    const reactive=music?.on&&!reduced.matches, strength=reactive?music.strength:0;
    const dj=reactive&&music.dj;
    if(dj)djHeadlamp(c,joints[count],Math.max(6,length*.24));
    const glint=reactive?music.bar*(count+3)-1.5:-10;
    c.save();
    c.beginPath();
    for(const [x,y] of joints)c.lineTo(x,y);
    c.strokeStyle='#07132161';c.lineWidth=length*.156;c.lineCap='round';
    if(quality){c.shadowColor='#07101ba6';c.shadowOffsetY=length*.053;c.shadowBlur=length*.095;}
    c.stroke();c.restore();
    const order=Array.from({length:count},(_,i)=>i).sort((i,j)=>
      joints[i][1]+joints[i+1][1]-joints[j][1]-joints[j+1][1]);
    const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    function polygon(color,points){
      c.beginPath();
      for(const p of points)c.lineTo(p[0],p[1]);
      c.closePath();c.fillStyle=color;c.fill();
    }
    c.save();
    for(const i of order){
      const front=i===count-1,tail=i===0,cab=front||tail;
      const sheen=strength*Math.exp(-1.5*(glint-i-.5)**2);
      const [x,y]=joints[tail?1:i],[endX,endY]=joints[tail?0:i+1];
      const u=(endX-x)/54,v=(endY-y)/54,a=-v/cos,b=u*cos;
      const scale=Math.hypot(u,a),h=scale*Math.sin(tilt);
      if(scale<.006)continue;
      const side=u>0?1:-1;
      const pt=(s,w,z)=>[x+u*s+a*w,y+v*s+b*w-h*z];
      const profile=high?noses.long:noses[paint.nose]||noses.short;
      const limit=cab?profile[0][0]:53.4;
      const tint=dj?'hsl('+(196+100*(.5+.5*Math.sin((music.bar-i/count)*2*Math.PI)))+',92%,69%)':null;
      const tintAlpha=dj?Math.min(.83,.13+sheen*1.23+music.pulse*.12):0;
      if(front&&t.moving!==false){
        // The headlight spills down onto the track, independent of roof height.
        c.save();c.transform(u,v,a,b,x,y);
        const reach=(night?46:28)+(dj?38:17)*strength;
        const beam=c.createLinearGradient(52,0,54+reach,0);
        beam.addColorStop(0,night?'#fff5c7ca':'#ffe79b77');
        beam.addColorStop(.38,night?'#ffdb8256':'#ffd7842a');beam.addColorStop(1,'#ffb23d00');
        const spread=reach*.29;
        polygon(beam,[[52,-3],[54+reach,-spread],[54+reach,spread],[52,3]]);
        c.restore();
      }
      // The same physical roofline projects into a narrower or wider visible
      // side depending on the camera angle. Skip edge-on, singular transforms.
      if(Math.abs(u)>.001&&h>.001){
        c.save();c.transform(u,v,0,-h,x+a*5.2*side,y+b*5.2*side);
        rect('#0e1925',.4,.91,limit-.4,4.7);
        if(detail)for(const hub of [7.1,high&&cab?35:45]){
          rect('#394553',hub-4,.6,8,1.1);
          for(const dx of [-2.5,2.5]){
            c.fillStyle='#111927';c.beginPath();c.arc(hub+dx,.91,1.37,0,Math.PI*2);c.fill();
            rect('#8793a0',hub+dx-.54,.56,1.08,.7);
          }
        }
        rect(paint.body,.6,1.62,limit-.5,8.69);
        rect('#17314b55',.65,1.66,limit-.55,1.18);
        rect(paint.s1,.6,3.08,limit-.5,high?1.28:1.99);
        if(paint.s2)rect(paint.s2,.6,high?2.79:3.02,limit-.5,high?.42:.73);
        if(!high)rect(paint.cab,.6,5.14,limit-.5,3.31);
        const doors=metro?[3,16.9,30.8,44.7]:cab?[2.1,limit-5]:[2.1,48.45];
        const doorWidth=metro?4.7:3.3;
        if(sheen>.04&&quality){c.shadowBlur=(dj?9:4)*sheen;c.shadowColor=dj?'#bdfbff':'#ffca75';}
        const glass=dj?(i%2?'#ec98ed':'#7ae6ff'):night?'#ffdf9f':'#254056';
        const spacing=high?4.14:4.51;
        for(let k=6.65;k+2.84<limit;k+=spacing){
          if(doors.some(d=>k+2.84>d-.35&&k<d+doorWidth+.35))continue;
          if(high)rect('#14283b',k-.22,5.19,3.23,3.13);
          rect(glass,k,5.49,2.8,2.55);
          if(fine)rect(night?'#fffbd3':'#7fabbf',k,7.35,2.8,.64);
          if(sheen>.04){
            c.globalAlpha=Math.min(1,sheen*(dj?2:.5));
            rect('#ffffff',k,5.49,2.8,2.55);c.globalAlpha=1;
          }
        }
        c.shadowBlur=0;
        for(const door of doors){
          rect('#6c7a87',door,1.91,doorWidth,7.38);
          rect(paint.body,door+.33,2.26,doorWidth-.66,6.67);
          rect(paint.s1,door+.33,3.08,doorWidth-.66,high?1.28:1.99);
          rect('#29475a',door+.59,5.58,doorWidth-1.18,2.59);
          if(metro)rect('#667582',door+2.17,2.2,.37,6.72);
        }
        c.restore();
      }
      // Recessed gangway at the near end of an intermediate carriage.
      if(v<0||!cab){
        const end=v>0?54:0;
        polygon('#26313d',[pt(end,-4.85,1.2),pt(end,4.85,1.2),pt(end,4.85,9.8),pt(end,-4.85,9.8)]);
      }
      c.save();c.transform(u,v,a,b,x,y-h*10.3);
      const roof=c.createLinearGradient(0,-5.2,0,5.2);
      roof.addColorStop(0,'#8599aa');roof.addColorStop(.26,'#fffef7');roof.addColorStop(.72,paint.body);roof.addColorStop(1,'#8096aa');
      rect(roof,.49,-5.2,limit-.25,10.4);
      if(!high)for(const w of [-5.2,4.52])rect(paint.s1,.6,w,limit-.4,.68);
      if(dj){c.globalAlpha=tintAlpha;rect(tint,.6,-5.2,limit-.4,10.4);c.globalAlpha=1;}
      const collector=!metro&&!cab&&(high?i===2||i===count-3:
        ['4','5','7'].includes(String(t.code))?false:i===1||i===count-2);
      if(high){
        if(detail)for(let k=5;k<limit-2;k+=8)rect('#7a899760',k,-4.52,.58,9.04);
        if(collector)rect('#b6c3cc',15,-3.9,20,7.8);
      }else{
        for(const hatch of [8,30]){
          if(hatch+11>limit)continue;
          rect('#67768a',hatch,-3.29,11,6.58);
          rect('#bdcad1',hatch+.4,-2.93,10.2,5.6);
          if(detail)for(let k=2;k<10;k+=2)rect('#6b7b8c',hatch+k,-2.32,.94,4.64);
        }
      }
      c.restore();
      if(collector&&detail){
        c.save();
        for(const s of [-1,1]){
          const line=[pt(21,s*1.61,10.8),pt(28,s*1.61,13.18),pt(23.5,s*1.61,15.67)];
          c.beginPath();for(const p of line)c.lineTo(...p);
          c.strokeStyle='#334654';c.lineWidth=scale*1.1;c.stroke();
        }
        c.beginPath();c.moveTo(...pt(23.5,-3.92,15.67));c.lineTo(...pt(23.5,3.92,15.67));
        c.lineWidth=scale*1.23;c.strokeStyle='#985c35';c.stroke();
        c.restore();
      }
      if(!cab)continue;
      // Sweep the contour with continuous ribbons to avoid hairline gaps
      // between stations. The roof is a separate curved surface from the belt.
      const strip=(color,first,last)=>{
        const ribbon=[];
        for(const r of profile)ribbon.push(first(...r));
        for(let n=profile.length-1;n>=0;n--)ribbon.push(last(...profile[n]));
        polygon(color,ribbon);
      };
      const skirt=(l,w,h,r,z)=>pt(l,w*side,z);
      const shoulder=(l,w,h,r)=>pt(l,w*side,r);
      const far=(l,w,h,r)=>pt(l,-w*side,r);
      const crest=(l,w,h)=>pt(l,0,h);
      strip('#8797a9',skirt,far);
      strip(paint.body,skirt,shoulder);
      strip(paint.s1,(l,w,h,r,z)=>pt(l,w*side,z+Math.min(r-z,1.58)),
        (l,w,h,r,z)=>pt(l,w*side,Math.min(r,z+(high?2.84:3.57))));
      if(paint.s2)strip(paint.s2,(l,w,h,r,z)=>pt(l,w*side,Math.min(r,z+1.14)),
        (l,w,h,r,z)=>pt(l,w*side,Math.min(r,z+1.58)));
      strip(paint.body,far,crest);
      strip('#f9f9f8',crest,shoulder);
      strip('#516f8c33',crest,shoulder);
      if(dj){c.save();c.globalAlpha=tintAlpha;strip(tint,far,shoulder);c.restore();}
      const tip=profile.at(-1);
      if(v>0){
        const [s,w,r,bottom,z]=tip;
        polygon(paint.body,[pt(s,-w,z),pt(s,w,z),pt(s,w,bottom),pt(s,0,r),pt(s,-w,bottom)]);
        if(w)polygon(paint.s1,[pt(s,-w,z+1.1),pt(s,w,z+1.1),pt(s,w,Math.min(z+3,bottom)),pt(s,-w,Math.min(z+3,bottom))]);
      }
      const short=profile===noses.short;
      const rear=high?38:short?51:46,screen=high?47:short?54:52;
      const base=high?8:short?5.6:6.6;
      if(short){
        polygon(paint.cab,[pt(49,5.2*side,5.15),pt(49,5.2*side,8.45),
          pt(52.85,4.82*side,8.45),pt(53.6,4.45*side,5.15)]);
        if(v<0)continue;
      }
      const canopy=[pt(rear,-3.23,10.2),pt(rear,3.23,10.2),
        pt(screen-1,4.02,base+.68),pt(screen,3,base),pt(screen,-3,base),pt(screen-1,-4.02,base+.68)];
      polygon(paint.cab,canopy);
      if(detail)polygon('#517993',[pt(rear+.6,-2.75,10.04),pt(rear+.6,2.76,10.04),
        pt(screen-2,3.36,base+1.39),pt(screen-1.3,-2.52,base+.95)]);
      if(fine)polygon('#d9f4ff9b',[pt(rear+.8,-1.9,9.98),pt(rear+.8,-.2,9.98),
        pt(screen-1.76,1.92,base+1.21),pt(screen-1.42,1.1,base+1)]);
      if(v<0&&-v>cos*scale*.74)continue;
      c.save();
      const lamp=front?'#fff9c4':'#ff4e3c';
      c.shadowColor=front?'#ffe195':'#fb4426';c.shadowBlur=quality?(night?4:1.5)+strength*5:0;
      for(const sign of [-1,1]){
        const [px,py]=pt(high?47.1:short?54:52.2,(high?2.42:3.08)*sign,high?7.87:short?4.83:5.53);
        c.fillStyle=lamp;c.beginPath();c.arc(px,py,.95*scale,0,Math.PI*2);c.fill();
      }
      c.restore();
    }
    c.restore();
  }
  function caption(t, time, replay, speed) {
    const metro = t.sys === 'trtc';
    const basis = typeof replay === 'string' ? replay + ' 範例回放' : replay ? '時刻表回放 ' + speed + '×' : metro ? '進站倒數推估' : t.live ? '即時誤點推估' : '時刻表推估';
    const station = metro ? t.nextName : t.stops[t.next]?.name;
    const info = [context.hm(time), basis];
    if (!replay && t.live && t.delay > 0) info.push('晚 ' + t.delay + ' 分');
    update('filmInfo', info.join('  ·  '));
    update('filmTitle', metro ? '台北捷運　' + context.label(t) : context.label(t) + ' 次');
    const stop = station ? (t.moving === false ? '停靠 ' : '下一站 ') + station : '抵達終點';
    update('filmStation', metro ? stop : '往 ' + t.head + '　 · 　' + stop);
    score?.scene(...context.coords(t), time, metro);
  }
  function frame(ts, shown, time, sim, status) {
    if (!active) return;
    if (target?.sys === 'trtc') {
      // 捷運的倒數資料每次更新都會產生新物件，取同方向最近的一班。
      let best = .01, match;
      for (const t of shown) if (t.id === target.id && t.sys === 'trtc') {
        const d = Math.hypot(t.x - target.x, t.y - target.y);
        if (d < best) { best = d; match = t; }
      }
      if (match) target = match;
    }
    if (!target || next || !shown.includes(target)) {
      if (!shown.length || (!target && status === 'wait' && !selected && shown.every(t => t.sys === 'trtc'))) {
        if (target) { target = null; context.paint(null); }
        if (status === 'ok') {
          const replayable = context.canReplay();
          showStatus(replayable ? '這個時段沒有行駛中的列車' : '請先開啟臺鐵或高鐵圖層', replayable);
          wait.classList.remove('busy');
        } else if (status === 'down') {
          showStatus('暫時讀不到今天的班次', context.example() && context.canReplay(), true);
        }
        return;
      }
      const choice = selected && context.follow();
      if (choice && shown.includes(choice)) board(choice, ts);
      else {
        const others = shown.filter(t => t !== target);
        const moving = others.filter(t => t.moving && t.sys !== 'trtc');
        const pool = moving.length ? moving : others;
        const candidates = pool.filter(t => t.sys !== target?.sys);
        const list = candidates.length ? candidates : pool;
        if (list.length) board(list[Math.floor(Math.random() * list.length)], ts);
        else next = false;
      }
    }
    $('filmNext').disabled = shown.length < 2;
    if (ts - lastCaption > 500) {
      caption(target, time, sim.sample?.date || sim.on, sim.x);
      lastCaption = ts;
    }
    camera(ts, target);
  }

  $('filmStart').onclick = () => start();
  $('fMovie').onclick = () => start(true);
  $('filmNext').onclick = () => { next = true; };
  $('filmAngle').onclick = () => {
    angle = angle === shots.length - 1 ? (reduced.matches ? 0 : -1) : angle + 1;
    shot.textContent = angle < 0 ? '自動鏡位' : shots[angle].name;
    if (inPoint) inPoint.duration = 0;
  };
  $('filmPeak').onclick = () => {
    restoreTime?.();
    restoreTime = context.preview(sampleOffered);
    showStatus('正在載入尖峰回放…');
  };
  $('filmTry').onclick = () => { showStatus('正在重新載入班次…'); context.retry(); };
  $('filmBack').onclick = leave;
  sound.onclick = () => score?.toggle();
  $('filmDJ').disabled = reduced.matches;
  $('filmDJ').onclick = () => $('scoreDJ').click();
  const syncPanel = () => sound.setAttribute('aria-expanded', String(!$('music').hidden));
  new MutationObserver(syncPanel).observe($('music'), {attributes:true, attributeFilter:['hidden']});
  $('filmExit').onclick = leave;
  window.addEventListener('keydown', e => {
    if (active && e.key === 'Escape' && !e.target?.closest?.('dialog')) { e.stopPropagation(); leave(); }
  }, true);
  window.addEventListener('hashchange', leave);
  window.liveFilm = {
    start, frame, drawConsist, chaseCamera, resetCamera, get active() { return active; }, get target() { return active ? target : null; },
    attach(api) {
      context = api; map = api.map;
      if (active) map.getCanvas().inert = true;
    },
  };
})();
