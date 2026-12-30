// The four conversations play only on request. Leave time to read either language.
(() => {
  const cover = document.querySelector('.cover'), story = document.querySelector('.story');
  const frames = Array.from(story.querySelectorAll('.exchange'));
  const start = document.getElementById('start'), play = document.getElementById('play');
  const counter = document.getElementById('page');
  let index = 0, timer, playing = false, onScreen = true;
  function close() {
    clearTimeout(timer);
    playing = false;
    story.hidden = true;
    cover.hidden = false;
    start.querySelector('b').textContent = start.dataset.replay;
    start.focus({preventScroll:true});
  }
  function schedule() {
    clearTimeout(timer);
    if (playing && onScreen && !document.hidden) {
      timer = setTimeout(() => show(index + 1, true), 4500);
    }
  }
  function show(next, autoplay) {
    if (next >= frames.length) return close();
    index = Math.max(0,next);
    playing = autoplay;
    frames.forEach((frame,i) => { frame.hidden = index !== i; });
    counter.textContent = (index+1) + ' / ' + frames.length;
    play.textContent = playing ? play.dataset.pause : play.dataset.play;
    schedule();
  }
  start.hidden = false;
  start.onclick = () => {
    cover.hidden = true;
    story.hidden = false;
    show(0,true);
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
