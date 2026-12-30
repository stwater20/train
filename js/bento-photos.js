// The anchor remains a working full-size image link without dialog support.
(() => {
  'use strict';
  const gallery = [...document.querySelectorAll('.meal-photo .magnify')];
  if (!gallery.length || !window.HTMLDialogElement?.prototype.showModal) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'photo-viewer';
  dialog.setAttribute('aria-labelledby', 'photo-title');
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = ({en:'Close', ja:'閉じる'})[document.documentElement.lang] || '關閉';
  close.autofocus = true;
  const title = document.createElement('strong');
  title.id = 'photo-title';
  const figure = document.createElement('figure');
  dialog.append(title, close, figure);
  document.body.append(dialog);

  for (const link of gallery) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const img = link.querySelector('img').cloneNode(false);
      title.textContent = img.alt;
      img.loading = 'eager';
      figure.replaceChildren(img, link.parentElement.querySelector('figcaption').cloneNode(true));
      dialog.showModal();
    });
  }
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => figure.replaceChildren());
})();
