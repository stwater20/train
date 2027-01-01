(() => {
  const seal = document.getElementById('seal');
  if (window.stationSeal) seal.innerHTML = window.stationSeal(Number(seal.dataset.index));
  const copy = document.getElementById('share');
  const input = document.getElementById('shareURL');
  const caption = copy.textContent;
  let timer;
  copy.hidden = false;
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(input.value);
      input.hidden = true;
      copy.textContent = copy.dataset.copied;
      clearTimeout(timer);
      timer = setTimeout(() => { copy.textContent = caption; }, 2400);
    } catch {
      input.hidden = false;
      input.focus();
      input.select();
    }
  };
})();
