(()=>{'use strict';
 const images=[...document.querySelectorAll('.gif-media')];
 const globalButton=document.querySelector('#gif-motion');
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 let playing=false;
 const setImage=(img,on)=>{
   const url=on?img.dataset.animated:img.dataset.poster;
   if(url&&img.getAttribute('src')!==url)img.src=url;
   const button=img.closest('.gif-card-media,.gif-stage')?.querySelector('.gif-play');
   if(button){button.setAttribute('aria-pressed',String(on));button.setAttribute('aria-label',(on?'Pausar ':'Reproduzir ')+img.alt);if(button.closest('.gif-stage'))button.textContent=on?'Pausar GIF':'Reproduzir GIF';}
 };
 document.querySelectorAll('.gif-play').forEach(button=>button.addEventListener('click',()=>{
   const img=button.closest('.gif-card-media,.gif-stage')?.querySelector('.gif-media');
   if(img)setImage(img,button.getAttribute('aria-pressed')!=='true');
 }));
 const visible=new Set();
 if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{entry.isIntersecting?visible.add(entry.target):visible.delete(entry.target);if(playing)setImage(entry.target,entry.isIntersecting);}),{rootMargin:'80px'});images.forEach(img=>observer.observe(img));}
 else images.forEach(img=>visible.add(img));
 globalButton?.addEventListener('click',()=>{playing=!playing;globalButton.setAttribute('aria-pressed',String(playing));globalButton.textContent=playing?'Pausar GIFs':'Reproduzir GIFs';images.forEach(img=>setImage(img,playing&&visible.has(img)));});
 reduced.addEventListener?.('change',event=>{if(event.matches){playing=false;images.forEach(img=>setImage(img,false));if(globalButton){globalButton.setAttribute('aria-pressed','false');globalButton.textContent='Reproduzir GIFs';}}});
 document.querySelectorAll('.gif-nav details').forEach(detail=>{detail.addEventListener('toggle',()=>{if(detail.open)document.querySelectorAll('.gif-nav details').forEach(other=>{if(other!==detail)other.open=false;});});detail.addEventListener('keydown',event=>{if(event.key==='Escape'){detail.open=false;detail.querySelector('summary')?.focus();}});});
 const copy=document.querySelector('#gif-copy');
 copy?.addEventListener('click',async()=>{const status=document.querySelector('#gif-copy-status');try{await navigator.clipboard.writeText(copy.dataset.url);status.textContent='Link copiado. Pronto para compartilhar!';}catch{status.textContent='Copie o endereço desta página na barra do navegador.';}});
})();
