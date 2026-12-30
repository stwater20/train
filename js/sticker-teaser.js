// Four scenes from the letter. Manual controls keep the selected frame on screen.
(() => {
  const cover = document.querySelector('.cover'), story = document.querySelector('.story');
  const frames = Array.from(story.querySelectorAll('.exchange'));
  const start = document.getElementById('start'), play = document.getElementById('play');
  const counter = document.getElementById('page');
  const stage = document.querySelector('.prologue');
  const shots = Array.from(stage.querySelectorAll('[data-shot]'));
  function project(scene, hold) {
    if (scene) stage.dataset.scene = scene;
    else delete stage.dataset.scene;
    for (const shot of shots) shot.toggleAttribute('hidden',shot.dataset.shot !== (scene || 'station'));
    stage.classList.toggle('hold',hold);
    document.dispatchEvent(new Event('sticker-scene'));
  }
  // A trail of reflected port lights follows the launch in the letter's SVG.
  const svgTag = name => document.createElementNS('http://www.w3.org/2000/svg',name);
  const waves = stage.querySelector('#ripples');
  for (let row=0;row<5;row++) {
    const group=svgTag('g');
    group.style.animationDelay=(-.63*row)+'s';
    for(let i=0;i<40;i++) {
      const streak=svgTag('path'), gold=i<13;
      const y=(row*37+i*91)%124;
      const x=gold ? 855+Math.sin(i*17+row)*(30+y*.56) : 370+(i*173+row*311)%868;
      streak.setAttribute('d','M'+x+' '+(284+y)+'h'+(4+i%17+y*.1));
      streak.setAttribute('stroke',gold?'#ffcf8e':'#83a5c6');
      streak.setAttribute('stroke-width',1+y*.016);
      streak.setAttribute('opacity',.68-y*.004);
      group.appendChild(streak);
    }
    waves.appendChild(group);
  }
  let index = 0, timer, playing = false, onScreen = true;
  function close() {
    clearTimeout(timer);
    playing = false;
    story.hidden = true;
    cover.hidden = false;
    project(null,false);
    start.querySelector('b').textContent = start.dataset.replay;
    start.focus({preventScroll:true});
  }
  function schedule() {
    clearTimeout(timer);
    stage.classList.toggle('away',!onScreen || document.hidden);
    if (playing && onScreen && !document.hidden) {
      timer = setTimeout(() => show(index + 1, true), index === frames.length-1 ? 8600 : 6200);
    }
  }
  function show(next, autoplay) {
    if (next >= frames.length) return close();
    index = Math.max(0,next);
    playing = autoplay;
    frames.forEach((frame,i) => { frame.hidden = index !== i; });
    project(frames[index].dataset.scene,!autoplay);
    document.getElementById('prev').disabled = index === 0;
    counter.textContent = (index+1) + ' / ' + frames.length;
    play.textContent = playing ? play.dataset.pause : play.dataset.play;
    schedule();
  }
  start.hidden = false;
  start.onclick = () => {
    cover.hidden = true;
    story.hidden = false;
    show(0,!matchMedia('(prefers-reduced-motion: reduce)').matches);
    play.focus({preventScroll:true});
  };
  play.onclick = () => show(index, !playing);
  document.getElementById('prev').onclick = () => show(index-1,false);
  document.getElementById('next').onclick = () => show(index+1,false);
  document.getElementById('end').onclick = close;
  story.addEventListener('keydown', e => {
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(index-1,false);
    if (e.key === 'ArrowRight') show(index+1,false);
  });
  document.addEventListener('visibilitychange', schedule);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      schedule();
    }).observe(story);
  }
})();
