'use strict';
(() => {
  const byId = id => document.getElementById(id);
  const tabs = [...document.querySelectorAll('[data-show]')];
  function showLine(selected) {
    for (const button of tabs) {
      button.setAttribute('aria-pressed', button === selected);
      byId(button.getAttribute('aria-controls')).hidden = button !== selected;
    }
  }
  for (const button of tabs) {
    const route = byId(button.getAttribute('aria-controls'));
    const stations = route.querySelectorAll('button[data-station]');
    const answer = route.querySelector('.answer');
    function select(stop) {
      for (const other of stations) other.setAttribute('aria-pressed', other === stop);
      answer.querySelector('h3').textContent = stop.dataset.station;
      answer.querySelector('p').textContent = stop.dataset.served;
    }
    for (const stop of stations) {
      stop.closest('tr').onclick = () => select(stop);
      if (stop.getAttribute('aria-pressed') === 'true') select(stop);
    }
    button.onclick = () => {
      showLine(button);
      const url = new URL(location.href);
      url.searchParams.set('line',button.dataset.show);
      history.replaceState(null,'',url);
    };
  }
  const line = new URLSearchParams(location.search).get('line');
  showLine(tabs.find(t => t.dataset.show === line) || tabs[0]);
  document.querySelector('.choices').hidden = false;
  document.body.classList.add('interactive');

  const kana = byId('kana');
  kana.hidden = false;
  kana.onclick = () => {
    const hide = kana.getAttribute('aria-pressed') === 'true';
    for (const row of document.querySelectorAll('.reading')) row.hidden = hide;
    kana.setAttribute('aria-pressed', !hide);
  };

  const course = JSON.parse(byId('questions').textContent);
  const prompt = byId('prompt'), options = byId('options'), next = byId('next');
  const feedback = byId('feedback'), progress = document.querySelector('progress');
  const count = course.questions.length;
  let question = 0, correct = 0;
  function ask(focus) {
    const done = question === count;
    byId('step').textContent = (done ? correct : question + 1) + ' / ' + count;
    progress.max = count;
    progress.value = question;
    feedback.replaceChildren();
    options.replaceChildren();
    next.hidden = !done;
    if (done) {
      prompt.textContent = course.done + ' · ' + correct + ' / ' + count;
      next.textContent = course.restart;
      const review = document.createElement('a');
      review.href = '#stops';
      review.textContent = course.review;
      feedback.append(review);
    } else {
      const [text,answers,solution,why] = course.questions[question];
      prompt.textContent = text;
      answers.forEach((answer, i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.lang = 'ja';
        button.textContent = answer;
        button.onclick = () => {
          if (!next.hidden) return;
          if (i === solution) correct++;
          else button.classList.add('wrong');
          options.children[solution].classList.add('right');
          for (const b of options.children) b.setAttribute('aria-disabled','true');
          const label = document.createElement('strong');
          label.textContent = (i === solution ? course.correct : course.solution) + ' · ' + answers[solution];
          feedback.append(label,document.createTextNode(why));
          progress.value = question + 1;
          next.textContent = question + 1 === count ? course.finish : course.next;
          next.hidden = false;
        };
        options.append(button);
      });
    }
    if (focus) prompt.focus({preventScroll:true});
  }
  next.onclick = () => {
    if (question === count) {question = 0; correct = 0;}
    else question++;
    ask(true);
  };
  ask(false);
  byId('practice').hidden = false;
})();
