/* 只分享呼叫端組好的公開網址，定位點、瀏覽紀錄與追蹤參數留在原頁。 */
'use strict';
window.railShare = async (title, path) => {
  const link = new URL(path,location.origin);
  if (link.origin !== location.origin) return;
  if (/^\/(?:live|delays|trains|museum|status)\//.test(link.pathname) && window.railLocale) link.pathname=railLocale.path(link.pathname);
  if(window.railLocale?.message) title=railLocale.message(title);
  const lang=document.documentElement.lang;
  const label=(zh,en,ja)=>lang==='ja'?ja:lang==='en'?en:zh;
  const url = link.href;
  if (navigator.share) {
    try { await navigator.share({title,url}); return; }
    catch (error) { if (error.name === 'AbortError') return; }
  }
  try {
    await navigator.clipboard.writeText(url);
    let toast = document.getElementById('railShareToast');
    if (!toast) {
      toast=document.createElement('div');
      toast.id='railShareToast';
      toast.setAttribute('role','status');
      document.body.append(toast);
    }
    toast.textContent=label('已複製連結','Link copied','リンクをコピーしました');
    toast.hidden=false;
    clearTimeout(toast.timer);
    toast.timer=setTimeout(()=>{toast.hidden=true},2600);
  } catch {
    // 非安全來源、App 內建瀏覽器或剪貼簿權限關閉時仍可長按複製。
    const box=document.createElement('dialog');
    box.id='railShareBox';
    box.innerHTML='<form method="dialog"><label>'+label('長按複製連結','Press and hold to copy','長押しでコピー')+'<input readonly></label><button>'+label('關閉','Close','閉じる')+'</button></form>';
    document.body.append(box);
    const input=box.querySelector('input');
    input.value=url;
    box.onclose=()=>box.remove();
    box.showModal(); input.select();
    input.onclick=()=>input.select();
  }
};
document.getElementById('sharePage')?.addEventListener('click',()=>{
  window.railShare(document.title,location.pathname+location.hash);
});
