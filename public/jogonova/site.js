(() => {
 'use strict';
 const keys = {favorites:'pixeltela:favorites', recent:'pixeltela:recent'};
 const catalog = document.querySelector('#game-catalog');
 if (!catalog) return;
 const games = JSON.parse(catalog.textContent);
 const savedGrid = document.querySelector('[data-saved]');
 const toast = document.querySelector('.toast');
 let timer;
 const read = kind => {
  try {
   const value = JSON.parse(localStorage.getItem(keys[kind]) || '[]');
   return Array.isArray(value) ? [...new Set(value.filter(id => typeof id === 'string'))].slice(0,100) : [];
  } catch { return []; }
 };
 const show = text => {
  if (!toast) return;
  toast.textContent = text;
  toast.classList.add('show');
  clearTimeout(timer);
  timer = setTimeout(() => toast.classList.remove('show'),2800);
 };
 const write = (kind,value) => {
  try { localStorage.setItem(keys[kind],JSON.stringify(value)); return true; }
  catch { show('Não foi possível salvar neste navegador.'); return false; }
 };
 const refreshFavorites = () => {
  const favorites = read('favorites');
  document.querySelectorAll('[data-favorite]').forEach(button => {
   const game = games.find(game => game.id === button.dataset.favorite);
   if (!game) return;
   const saved = favorites.includes(game.id);
   button.setAttribute('aria-pressed',String(saved));
   button.setAttribute('aria-label',(saved ? 'Remover ' : 'Adicionar ') + game.title + (saved ? ' dos favoritos' : ' aos favoritos'));
   button.textContent = saved ? '♥' : '♡';
  });
 };
 const renderSaved = () => {
  if (!savedGrid) return;
  savedGrid.replaceChildren();
  read(savedGrid.dataset.saved).forEach(id => {
   const game = games.find(game => game.id === id);
   if (!game) return;
   const wrapper = document.createElement('article');
   wrapper.className = 'game-tile';
   const link = document.createElement('a');
   link.className = 'game-card';
   link.href = game.source;
   link.target = '_blank';
   link.rel = 'noopener noreferrer';
   link.dataset.gameId = game.id;
   link.setAttribute('aria-label','Jogar ' + game.title + ' no Poki (abre em nova aba)');
   const img = document.createElement('img');
   img.src = game.image;
   img.alt = game.title;
   img.width = 360;
   img.height = 360;
   img.loading = 'lazy';
   const label = document.createElement('span');
   label.className = 'card-label';
   const title = document.createElement('strong');
   title.textContent = game.title;
   const action = document.createElement('span');
   action.textContent = 'Jogar no Poki';
   label.append(title,action);
   link.append(img,label);
   const favorite = document.createElement('button');
   favorite.type = 'button';
   favorite.className = 'card-favorite';
   favorite.dataset.favorite = game.id;
   wrapper.append(link,favorite);
   savedGrid.append(wrapper);
  });
  document.querySelector('.saved-empty').hidden = savedGrid.children.length > 0;
  refreshFavorites();
 };
 const recordRecent = event => {
  if (event.button > 1) return;
  const link = event.target.closest('a[data-game-id]');
  if (!link || !games.some(game => game.id === link.dataset.gameId)) return;
  const id = link.dataset.gameId;
  write('recent',[id,...read('recent').filter(value => value !== id)].slice(0,30));
 };
 document.addEventListener('click',event => {
  const button = event.target.closest('[data-favorite]');
  if (button) {
   const game = games.find(game => game.id === button.dataset.favorite);
   if (!game) return;
   const favorites = read('favorites');
   const saved = favorites.includes(game.id);
   if (write('favorites',saved ? favorites.filter(id => id !== game.id) : [game.id,...favorites].slice(0,100))) {
    if (savedGrid?.dataset.saved === 'favorites') renderSaved();
    else refreshFavorites();
    show(saved ? 'Removido dos favoritos' : 'Salvo nos seus favoritos');
   }
   return;
  }
  recordRecent(event);
 });
 document.addEventListener('auxclick',recordRecent);
 document.querySelector('#clear-saved')?.addEventListener('click',() => {
  if (write(savedGrid.dataset.saved,[])) { renderSaved(); show('Lista limpa neste navegador'); }
 });
 window.addEventListener('storage',event => {
  if (Object.values(keys).includes(event.key) || event.key === null) {
   if (savedGrid) renderSaved();
   else refreshFavorites();
  }
 });
 renderSaved();
 refreshFavorites();
})();
