// Share the localized game lobby, never the donation page.
(() => {
  const button = document.getElementById('copy');
  const label = button.querySelector('span');
  const link = document.querySelector('.actions input');
  const initial = label.textContent;
  let reset;
  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(link.value);
      label.textContent = button.dataset.copied;
      clearTimeout(reset);
      reset = setTimeout(() => { label.textContent = initial; }, 3000);
    } catch {
      link.hidden = false;
      link.focus();
      link.select();
    }
  });
})();
