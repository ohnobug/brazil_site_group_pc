/* The catalog and search are SSR. Collections are an optional browser feature. */
(()=>{
 const root=document.body,domain=root.dataset.portal,key='collection:'+domain,toast=document.querySelector('.portal-toast');
 if(!domain)return;
 document.documentElement.classList.add('has-portal-js');
 const filters=document.querySelector('.filter-disclosure');
 if(filters){const mobile=matchMedia('(max-width:767px)');filters.open=!mobile.matches;mobile.addEventListener('change',()=>{filters.open=!mobile.matches;});}
 let saved=[];let available=true,timer;
 try{const value=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(value))saved=value.filter(id=>typeof id==='string').slice(0,100);}catch{available=false;}
 const notify=text=>{if(!toast)return;toast.textContent=text;toast.classList.add('visible');clearTimeout(timer);timer=setTimeout(()=>toast.classList.remove('visible'),3000);};
 function refresh(){
  document.querySelectorAll('[data-save]').forEach(button=>{const active=saved.includes(button.dataset.save);button.setAttribute('aria-pressed',String(active));if(button.classList.contains('save-button'))button.textContent=active?'Salvo na coleção':'Salvar';else{button.textContent=active?'♥':'♡';button.setAttribute('aria-label',(active?'Remover ':'Salvar ')+button.dataset.title);}});
  const list=document.querySelector('[data-saved-list]');if(list){let count=0;list.querySelectorAll('[data-entry]').forEach(card=>{const show=saved.includes(card.dataset.entry);card.hidden=!show;if(show)count++;});const empty=document.querySelector('[data-empty]');if(empty)empty.hidden=count>0;document.querySelectorAll('[data-result-count]').forEach(el=>el.textContent=String(count));}
 }
 function persist(next){if(!available){notify('O navegador não permite salvar a coleção. Verifique as configurações de armazenamento.');return false;}try{localStorage.setItem(key,JSON.stringify(next));saved=next;return true;}catch{notify('Não foi possível salvar. Verifique o armazenamento do navegador.');return false;}}
 document.addEventListener('click',event=>{const button=event.target.closest('[data-save]');if(button){const id=button.dataset.save,active=saved.includes(id),next=active?saved.filter(x=>x!==id):[...saved,id].slice(-100);if(persist(next)){refresh();notify(active?'Removido da coleção.':'Salvo na sua coleção.');}}const clear=event.target.closest('[data-clear-saved]');if(clear&&persist([])){refresh();notify('Coleção limpa neste navegador.');}});
 window.addEventListener('storage',event=>{if(event.key===key){try{const value=JSON.parse(event.newValue||'[]');if(Array.isArray(value)){saved=value.filter(x=>typeof x==='string');refresh();}}catch{}}});refresh();
})();
