(() => {
  const stage=document.querySelector('[data-gallery-main]'), thumbs=document.querySelector('[data-gallery-thumbnails]');
  if(!stage||!thumbs)return;
  const previous=document.querySelector('[data-gallery-previous]'),next=document.querySelector('[data-gallery-next]');
  function arrow(link,id,url){if(!link)return;link.hidden=!id;if(id){const target=new URL(url,location.href);target.searchParams.set('imagem',id);link.href=target.href;}}
  thumbs.addEventListener('click',event=>{
    const link=event.target.closest('a[data-gallery-photo]');if(!link||event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();stage.src=link.dataset.full;stage.alt=link.getAttribute('aria-label');
    document.querySelector('[data-gallery-caption]').textContent=' · '+link.dataset.caption;
    const counter=document.querySelector('[data-gallery-counter]');counter.textContent=link.dataset.index+' / '+counter.textContent.split('/').at(-1).trim();
    document.querySelector('[data-gallery-open]').href=link.dataset.full;
    document.querySelector('[data-gallery-source]').href=link.dataset.source;
    thumbs.querySelectorAll('[aria-current]').forEach(item=>item.removeAttribute('aria-current'));link.setAttribute('aria-current','true');
    arrow(previous,link.dataset.previous,link.href);arrow(next,link.dataset.next,link.href);
    history.pushState(null,'',link.href);
  });
  document.addEventListener('keydown',event=>{if(event.target instanceof Element&&event.target.matches('input,select,textarea')||event.ctrlKey||event.metaKey||event.altKey)return;const target=event.key==='ArrowLeft'?previous:event.key==='ArrowRight'?next:null;if(target&&!target.hidden){event.preventDefault();location.assign(target.href);}});
  window.addEventListener('popstate',()=>location.reload());
})();
