(() => {
  const toggle = document.getElementById('ug-menu-toggle');
  const nav = document.getElementById('ug-nav');
  function closeMenu() { nav?.classList.remove('is-open'); toggle?.setAttribute('aria-expanded','false'); toggle?.setAttribute('aria-label','Abrir navegação'); }
  toggle?.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    nav?.classList.toggle('is-open',open); toggle.setAttribute('aria-expanded',String(open));
    toggle.setAttribute('aria-label',open?'Fechar navegação':'Abrir navegação');
  });
  document.addEventListener('keydown',event=> { if(event.key==='Escape' && nav?.classList.contains('is-open')) { closeMenu(); toggle?.focus(); } });
  document.addEventListener('click',event=> { if(!event.target.closest('.ug-header')) closeMenu(); });
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const scores = document.querySelector('.scores-track');
  document.querySelectorAll('[data-score-direction]').forEach(button=>button.addEventListener('click',()=>scores?.scrollBy({left:Number(button.dataset.scoreDirection)*Math.max(180,scores.clientWidth-30),behavior:reduced.matches?'instant':'smooth'})));
  document.querySelectorAll('[data-conference]').forEach(button=>button.addEventListener('click',()=> {
    document.querySelectorAll('[data-conference]').forEach(b=> { const selected=b===button; b.setAttribute('aria-pressed',String(selected)); b.classList.toggle('selected',selected); });
    document.querySelectorAll('[data-conference-list]').forEach(list=> {list.hidden=list.dataset.conferenceList!==button.dataset.conference;});
  }));
  const hero=document.querySelector('.hero');
  if(!hero) return;
  const slides=[...hero.querySelectorAll('[data-slide]')];
  const buttons=[...hero.querySelectorAll('[data-select-slide]')];
  const pause=hero.querySelector('.hero-pause');
  let current=0, paused=reduced.matches, timer;
  function select(index) {
    current=index;
    slides.forEach((slide,i)=> {slide.hidden=i!==current;});
    buttons.forEach((button,i)=> {button.classList.toggle('selected',i===current);button.setAttribute('aria-pressed',String(i===current));});
  }
  function stop() {clearInterval(timer);timer=undefined;}
  function start() {stop();if(!paused&&!document.hidden) timer=setInterval(()=>select((current+1)%slides.length),8000);}
  function updatePause() {pause?.setAttribute('aria-pressed',String(paused));pause?.setAttribute('aria-label',paused?'Reproduzir destaques automáticos':'Pausar destaques automáticos');if(pause)pause.textContent=paused?'▶':'Ⅱ';}
  buttons.forEach((button,i)=>button.addEventListener('click',()=> {select(i);paused=true;stop();updatePause();}));
  pause?.addEventListener('click',()=> {paused=!paused;updatePause();start();});
  hero.addEventListener('mouseenter',stop);hero.addEventListener('mouseleave',start);
  hero.addEventListener('focusin',stop);hero.addEventListener('focusout',event=> {if(!hero.contains(event.relatedTarget))start();});
  hero.addEventListener('keydown',event=> {if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();select((current+(event.key==='ArrowRight'?1:slides.length-1))%slides.length);paused=true;stop();updatePause();buttons[current]?.focus();}});
  document.addEventListener('visibilitychange',()=>document.hidden?stop():start());
  reduced.addEventListener('change',()=> {paused=reduced.matches;updatePause();start();});
  updatePause();start();
})();
