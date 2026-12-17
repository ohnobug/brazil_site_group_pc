/* Specialized portals have their own application and event handlers. Preserve those nodes. */
(() => {
 const s=document.body.dataset.edition;
 const bar=document.querySelector('nav.ed-portal');
 const q=t=>document.querySelector(t);
 if(s==='editor'){
   const loader=q('#loader'),screen=q('#screen');
   if(!loader||!screen)return;
   const name=document.createElement('strong');
   name.textContent='Estúdio de imagem';
   name.className='ed-editor-name';
   loader.prepend(name);
   const desk=document.createElement('main');
   desk.id='ed-workbench';
   const title=document.createElement('header');
   const brand=document.createElement('a');brand.href='/';brand.textContent='TelaMundo';
   const button=document.createElement('button');button.type='button';button.textContent='Tela cheia';
   button.addEventListener('click',async()=>{
     try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
     catch{document.body.classList.toggle('ed-wide')}
   });
   document.addEventListener('fullscreenchange',()=>{button.textContent=document.fullscreenElement?'Sair da tela cheia':'Tela cheia'});
   if(!document.fullscreenEnabled)button.hidden=true;
   title.append(brand,button);desk.append(title);
   screen.before(desk);desk.append(screen,loader);
   const frame=()=>{const f=q('#scaled-app');if(f&&!desk.contains(f))desk.append(f)};
   new MutationObserver(frame).observe(document.body,{childList:true});frame();
   return;
 }
 if(!bar)return;
 const anchors=Array.from(bar.querySelectorAll('a'));
 if(s==='anime'){
   const labels=['Cultura japonesa','Animes da temporada','Primeiro desenho'];
   anchors.forEach((a,i)=>{a.textContent=labels[i]||a.textContent});
 }
 if(s==='reactions'||s==='arcade'){
   const original=q(s==='reactions'?'.gif-chips':'.categories');
   if(original){
     anchors.forEach(a=>a.remove());
     for(const a of [...original.querySelectorAll('a')]){a.classList.add('ed-jump');bar.append(a)}
     original.replaceWith(bar);
   }
 }
 if(s==='review'){
   anchors.forEach(a=>a.remove());
   for(const part of document.querySelectorAll('.farol-home-content > section')){
     const h=part.querySelector('h2');if(!h)continue;
     if(!h.id)h.id='ed-'+part.classList[0];
     const a=document.createElement('a');a.className='ed-jump';a.href='#'+h.id;a.textContent=h.textContent.trim();bar.append(a)
   }
   q('.farol-hero')?.after(bar);
 }
 if(s==='portfolio'){
   const intro=q('.gallery-intro');if(intro){intro.after(bar);intro.querySelectorAll('a[href^="/categoria/"]').forEach(a=>{if(anchors.some(item=>item.href===a.href))a.remove()})}
 }
 if(s==='motor'){
   const panel=q('.selector-panel');if(panel)panel.prepend(bar)
 }
 if(s==='language'){
   const copy=q('.hero-copy');if(copy)copy.after(bar)
 }
 if(s==='cinema'){
   const hero=q('.hero');if(hero)hero.after(bar)
 }
 if(s==='news'){
   const highlights=q('.mapa-published');if(highlights)highlights.after(bar)
 }
 if(s==='catalog'){
   const intro=q('.catalog-intro');if(intro)intro.after(bar)
 }
 if(s==='books'){
   const menu=q('.qm-row');if(menu)menu.after(bar)
 }
})();
