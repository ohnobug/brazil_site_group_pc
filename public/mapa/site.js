/* Local progressive enhancement; no source scripts, account SDKs or remote widgets. */
(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const list = (selector, root = document) => [...root.querySelectorAll(selector)];
  const select = (items, index) => items.forEach((item, i) => {
    item.style.display = i === index ? 'block' : 'none';
    item.setAttribute('aria-hidden', String(i !== index));
  });
  document.addEventListener('keydown', event => {
    const control = event.target.closest('[role="button"]');
    if (control && event.target === control && ['Enter', ' '].includes(event.key)) { event.preventDefault();control.click(); }
  });
  list('.toggle-ul').forEach(bar => {
    const tabs = list(':scope > .toggle-li', bar);
    const panel = bar.nextElementSibling;
    if (!panel?.classList.contains('toggle-con-ul')) return;
    const pages = list(':scope > .toggle-con-li', panel);
    tabs.forEach((tab, i) => {
      if (tab.classList.contains('link-li') || !pages[i]) return;
      tab.setAttribute('aria-pressed', String(tab.classList.contains('active')));
      const change = () => {
        tabs.forEach((t,j) => {t.classList.toggle('active',i===j);t.setAttribute('aria-pressed',String(i===j));});
        select(pages, i);
      };
      tab.addEventListener('click', event => {if (!event.target.closest('a')) change();});
      tab.addEventListener('focus', change);
      if (bar.closest('.section2-right, .s1-l-2')) tab.addEventListener('mouseenter', change);
    });
  });
  list('.s1-l-1').forEach(carousel => {
    const slides = list('.s1-l-con > a', carousel);
    const dots = list('.s1-toggle > span', carousel);
    if (!slides.length) return;
    let index = 0, timer;
    const show = next => {
      index = (next + slides.length) % slides.length;
      select(slides,index);
      dots.forEach((dot,i) => {dot.classList.toggle('active',i===index);dot.setAttribute('aria-pressed',String(i===index));});
    };
    const stop = () => {clearInterval(timer);timer=undefined;};
    const start = () => {stop();if(!reduced.matches && !document.hidden)timer=setInterval(()=>show(index+1),4500);};
    carousel.querySelector('.s1-left')?.addEventListener('click',()=>show(index-1));
    carousel.querySelector('.s1-right')?.addEventListener('click',()=>show(index+1));
    dots.forEach((dot,i)=>dot.addEventListener('click',()=>show(i)));
    carousel.addEventListener('mouseenter',stop);carousel.addEventListener('mouseleave',start);
    carousel.addEventListener('focusin',stop);carousel.addEventListener('focusout',()=>{if(!carousel.contains(document.activeElement))start();});
    carousel.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){e.preventDefault();show(index-1);}if(e.key==='ArrowRight'){e.preventDefault();show(index+1);}});
    document.addEventListener('visibilitychange',()=>document.hidden?stop():start());
    reduced.addEventListener('change',start);
    show(0);start();
  });
  list('.s1-4-ul').forEach(track => {
    const parent=track.parentElement, slides=list(':scope > .s1-4-li',track);
    const dots=list('.s1-4-toggle span',parent);let index=0;
    const show=n=>{index=(n+slides.length)%slides.length;select(slides,index);dots.forEach((d,i)=>d.classList.toggle('active',i===index));};
    if(!slides.length)return;
    parent.querySelector('.s1-4-left')?.addEventListener('click',()=>show(index-1));
    parent.querySelector('.s1-4-right')?.addEventListener('click',()=>show(index+1));
    dots.forEach((d,i)=>d.addEventListener('click',()=>show(i)));show(0);
  });
  list('.s1-bottom-toggle').forEach(bar=>{
    const parent=bar.parentElement;
    const groups=list('.rdzx-li,.dxh-li,.new-hh-ul,.zxgl-li',parent);
    const dots=list('.s1-bottom-li',bar);let index=0;
    if(!groups.length)return;
    const show=n=>{index=(n+groups.length)%groups.length;select(groups,index);dots.forEach((d,i)=>d.classList.toggle('active',i===index));};
    bar.querySelector('.s1-bottom-left')?.addEventListener('click',()=>show(index-1));
    bar.querySelector('.s1-bottom-right')?.addEventListener('click',()=>show(index+1));
    dots.forEach((d,i)=>d.addEventListener('click',()=>show(i)));show(0);
  });
  for(const selector of ['.s1-r-newdown-li','.s3-p3-r-li','.ranking-li']) {
    list(selector).forEach(item=>{
      const show=()=>{list(':scope > '+selector,item.parentElement).forEach(sibling=>sibling.classList.toggle('active',sibling===item));};
      item.addEventListener('mouseenter',show);item.addEventListener('focusin',show);
      item.addEventListener('click',event=>{if(!event.target.closest('a[href]'))show();});
      item.tabIndex=0;
      item.addEventListener('keydown',event=>{if(event.key==='Enter' && event.target===item){event.preventDefault();show();}});
    });
  }
  list('.mobile-games').forEach(parent=>{
    const slides=list('.m-g-li',parent),dots=list('.m-g-toggle-li',parent);
    dots.forEach((dot,i)=>{dot.tabIndex=0;dot.setAttribute('role','button');dot.setAttribute('aria-label','Selecionar jogo mobile '+(i+1));dot.addEventListener('click',()=>{select(slides,i);dots.forEach((d,j)=>d.classList.toggle('active',i===j));});});
  });
  const top=document.querySelector('.go-top');
  if(top){const update=()=>{top.style.display=scrollY>600?'block':'none';};window.addEventListener('scroll',update,{passive:true});top.addEventListener('click',()=>window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'}));update();}
})();
