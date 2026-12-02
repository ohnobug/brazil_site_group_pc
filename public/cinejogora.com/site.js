(()=>{
 'use strict';
 const header=document.querySelector('.site-header'),menu=document.querySelector('.menu-toggle');
 menu?.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',String(open));header?.classList.toggle('menu-open',open);});
 const key='cinejogora:my-list:v1';
 const safeUrl=value=>typeof value==='string'&&!/[\s\\]/.test(value)&&(/^\/(?!\/)/.test(value)||/^https:\/\//.test(value));
 function read(){try{const value=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(value)?value.filter(row=>row&&/^[a-z0-9-]+$/.test(row.slug)&&typeof row.title==='string'&&row.title.length<201).slice(0,200):[];}catch{return [];}}
 function state(button){try{const work=JSON.parse(button.dataset.work||'{}');const saved=read().some(row=>row.slug===work.slug);button.setAttribute('aria-pressed',String(saved));button.textContent=saved?'✓ Na minha lista':'＋ Minha lista';}catch{button.disabled=true;}}
 document.querySelectorAll('.save-title').forEach(button=>{state(button);button.addEventListener('click',()=>{try{const work=JSON.parse(button.dataset.work);let list=read();list=list.some(row=>row.slug===work.slug)?list.filter(row=>row.slug!==work.slug):[work,...list].slice(0,200);localStorage.setItem(key,JSON.stringify(list));state(button);}catch{const message=document.querySelector('.save-feedback');if(message)message.textContent='Não foi possível salvar neste navegador.';}});});
 const container=document.querySelector('#saved-titles');
 function render(){if(!container)return;container.replaceChildren();const list=read();const empty=document.querySelector('#saved-empty');if(empty)empty.hidden=!!list.length;for(const row of list){const card=document.createElement('article');card.className='film-card';const link=document.createElement('a');link.className='poster';link.href='/obra/'+row.slug;link.setAttribute('aria-label','Ver '+row.title);if(safeUrl(row.posterUrl)){const image=document.createElement('img');image.src=row.posterUrl;image.alt='Capa de '+row.title;image.loading='lazy';link.append(image);}const caption=document.createElement('div');caption.className='card-caption';const heading=document.createElement('h3');const title=document.createElement('a');title.href=link.href;title.textContent=row.title;heading.append(title);const info=document.createElement('p');info.textContent=[row.year,row.kind].filter(Boolean).join(' · ');const remove=document.createElement('button');remove.className='clear-filters';remove.textContent='Remover da lista';remove.type='button';remove.addEventListener('click',()=>{try{localStorage.setItem(key,JSON.stringify(read().filter(work=>work.slug!==row.slug)));render();}catch{}});caption.append(heading,info,remove);card.append(link,caption);container.append(card);}}
 render();window.addEventListener('storage',()=>{render();document.querySelectorAll('.save-title').forEach(state);});
 const player=document.querySelector('.player video');
 if(player){const source=player.querySelector('source')?.src;if(source&&/\.m3u8(?:\?|$)/i.test(source)&&!player.canPlayType('application/vnd.apple.mpegurl')){player.dataset.hls='loading';const script=document.createElement('script');script.src='/cinejogora.com/vendor/hls.min.js';script.onload=()=>{if(window.Hls?.isSupported()){const hls=new window.Hls({maxBufferLength:30,maxMaxBufferLength:60});hls.loadSource(source);hls.attachMedia(player);hls.on(window.Hls.Events.MANIFEST_PARSED,()=>{player.dataset.hls='ready';const message=document.querySelector('.player-status');if(message)message.textContent='';});hls.on(window.Hls.Events.ERROR,(_event,data)=>{if(data.fatal){const message=document.querySelector('.player-status');if(message)message.textContent='Não foi possível carregar o vídeo. Tente novamente mais tarde.';hls.destroy();}});window.addEventListener('pagehide',()=>hls.destroy(),{once:true});}else{const message=document.querySelector('.player-status');if(message)message.textContent='Este navegador não oferece suporte à reprodução deste vídeo.';}};script.onerror=()=>{const message=document.querySelector('.player-status');if(message)message.textContent='Não foi possível carregar o player. Atualize a página para tentar novamente.';};document.head.append(script);}}
 if(player){const work=document.querySelector('.player').dataset.work+':'+document.querySelector('.player').dataset.episode;let latest=0;player.addEventListener('error',()=>{if(player.dataset.hls==='loading')return;const message=document.querySelector('.player-status');if(message)message.textContent='Não foi possível reproduzir o vídeo. Tente novamente ou escolha outro episódio.';});player.addEventListener('timeupdate',()=>{if(Date.now()-latest<5000)return;latest=Date.now();try{localStorage.setItem('cinejogora:resume:'+work,JSON.stringify({time:Math.floor(player.currentTime),updated:Date.now()}));}catch{}});player.addEventListener('loadedmetadata',()=>{try{const saved=JSON.parse(localStorage.getItem('cinejogora:resume:'+work)||'null');if(saved?.time>10&&saved.time<player.duration-10){const button=document.createElement('button');button.type='button';button.className='button secondary';button.textContent='Continuar de '+Math.floor(saved.time/60)+':'+String(saved.time%60).padStart(2,'0');button.addEventListener('click',()=>{player.currentTime=saved.time;void player.play().catch(()=>{});button.remove();});document.querySelector('.player-status')?.append(button);}}catch{}});}
 const loadMore=document.querySelector('#load-more-films'),moreGrid=document.querySelector('#more-films-grid'),moreStatus=document.querySelector('#load-more-status');
 function filmCard(work){
  if(!work||typeof work.slug!=='string'||!/^[a-z0-9-]+$/.test(work.slug)||typeof work.title!=='string')return null;
  const labels={movie:'Filme',series:'Série',animation:'Animação',variety:'Variedades'};
  const card=document.createElement('article');card.className='film-card';card.dataset.slug=work.slug;
  const poster=document.createElement('a');poster.className='poster';poster.href='/obra/'+work.slug;poster.setAttribute('aria-label','Ver '+work.title);
  if(safeUrl(work.posterUrl)){const image=document.createElement('img');image.src=work.posterUrl;image.alt='Capa de '+work.title;image.loading='lazy';image.decoding='async';poster.append(image);}
  const type=document.createElement('span');type.className='poster-type';type.textContent=labels[work.kind]||'Filme';poster.append(type);
  const play=document.createElement('span');play.className='poster-play';play.setAttribute('aria-hidden','true');play.textContent='▶';poster.append(play);
  if(work.episodeCount){const available=document.createElement('span');available.className='poster-count';available.textContent=work.kind==='series'?work.episodeCount+' episódios':'Disponível';poster.append(available);}
  const caption=document.createElement('div');caption.className='card-caption';const heading=document.createElement('h3');const title=document.createElement('a');title.href=poster.href;title.textContent=work.title;heading.append(title);
  const info=document.createElement('p');info.textContent=[work.year,Array.isArray(work.genres)?work.genres[0]:labels[work.kind]].filter(Boolean).join(' · ');caption.append(heading,info);card.append(poster,caption);return card;
 }
 loadMore?.addEventListener('click',async()=>{
  if(loadMore.disabled||!moreGrid)return;
  const seen=new Set([...document.querySelectorAll('.home-main .film-card')].map(card=>card.dataset.slug));
  let cursor=Number(loadMore.dataset.nextPage||1),rounds=0;const cards=[],controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),20000);
  loadMore.disabled=true;loadMore.textContent='Carregando…';moreGrid.setAttribute('aria-busy','true');if(moreStatus)moreStatus.textContent='';
  try{
   while(cursor&&cards.length<24&&rounds++<12){
    const response=await fetch('/inicio/mais?pagina='+cursor,{headers:{Accept:'application/json'},cache:'no-store',signal:controller.signal});
    if(!response.ok)throw new Error('Unable to load films');
    const batch=await response.json();
    if(!Array.isArray(batch.items)||(batch.nextPage!==null&&(!Number.isSafeInteger(batch.nextPage)||batch.nextPage<=cursor||batch.nextPage>10000)))throw new Error('Invalid film response');
    for(const work of batch.items){if(seen.has(work.slug))continue;const card=filmCard(work);if(card){seen.add(work.slug);cards.push(card);}}
    cursor=batch.nextPage;
   }
   if(cards.length){const fragment=document.createDocumentFragment();cards.forEach(card=>fragment.append(card));moreGrid.append(fragment);document.querySelector('#mais-filmes').hidden=false;cards[0].querySelector('a').focus({preventScroll:true});cards[0].scrollIntoView({block:'start'});}
   loadMore.dataset.nextPage=cursor===null?'':String(cursor);loadMore.hidden=cursor===null;
   if(moreStatus)moreStatus.textContent=cursor===null?'Confira outros temas no catálogo.':'Mais títulos carregados.';
  }catch{if(moreStatus)moreStatus.textContent='Não foi possível carregar os filmes. Tente novamente.';}
  finally{clearTimeout(timeout);loadMore.disabled=false;loadMore.textContent='Carregar mais';moreGrid.setAttribute('aria-busy','false');}
 });
 const tracker=document.querySelector('#cine-tracker');if(tracker&&window.self===window.top&&navigator.doNotTrack!=='1'){try{const config=JSON.parse(tracker.dataset.config||'{}');const url=new URL(config.scriptUrl);if(url.protocol==='https:'&&location.hostname===config.domain&&typeof config.websiteId==='string'&&![...document.scripts].some(script=>script.dataset.websiteId===config.websiteId)){const script=document.createElement('script');script.src=url.href;script.defer=true;script.dataset.websiteId=config.websiteId;script.dataset.domains=config.domain;script.dataset.doNotTrack='true';document.head.append(script);}}catch{}}
})();
