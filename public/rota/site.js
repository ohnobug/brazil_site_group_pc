(() => {
  const menu=document.getElementById('rota-menu');
  const toggle=document.querySelector('[data-ds-element="menu-toggle"]');
  function setMenu(open){
    if(!menu||!toggle)return;
    menu.hidden=!open;toggle.setAttribute('aria-expanded',String(open));document.body.classList.toggle('rota-menu-open',open);
    toggle.querySelector('[data-ds-element="menu-hamburger"]')?.classList.toggle('hidden',open);
    toggle.querySelector('[data-ds-element="menu-close"]')?.classList.toggle('hidden',!open);
    if(open)menu.querySelector('input')?.focus();else toggle.focus();
  }
  toggle?.addEventListener('click',()=>setMenu(menu.hidden));
  document.addEventListener('keydown',event=>{
    if(!menu||menu.hidden)return;
    if(event.key==='Escape'){setMenu(false);return;}
    if(event.key==='Tab'){
      const nodes=[...menu.querySelectorAll('a[href],button,input')].filter(el=>el.getClientRects().length);
      const first=nodes[0],last=nodes.at(-1);
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();toggle.focus();}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();toggle.focus();}
      else if(document.activeElement===toggle){event.preventDefault();(event.shiftKey?last:first)?.focus();}
    }
  });
  document.addEventListener('click',event=>{if(menu&&!menu.hidden&&!menu.contains(event.target)&&!toggle.contains(event.target))setMenu(false);});
  document.querySelectorAll('[data-ds-component="btn-close"]').forEach(button=>button.addEventListener('click',()=>{const ad=button.closest('[data-ad-type]');if(ad)ad.hidden=true;}));
  document.querySelectorAll('.splide').forEach(carousel=>{
    const track=carousel.querySelector('.splide__track');if(!track)return;
    const prev=carousel.querySelector('.splide__arrow--prev'),next=carousel.querySelector('.splide__arrow--next');
    function update(){if(prev)prev.disabled=track.scrollLeft<=1;if(next)next.disabled=track.scrollLeft+track.clientWidth>=track.scrollWidth-2;}
    prev?.addEventListener('click',()=>track.scrollBy({left:-track.clientWidth*.8,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}));
    next?.addEventListener('click',()=>track.scrollBy({left:track.clientWidth*.8,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}));
    track.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update);update();
  });
})();
