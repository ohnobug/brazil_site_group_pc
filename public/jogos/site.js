(() => {
  const tracker = document.querySelector('#site-tracker');
  if (tracker && window.self === window.top && location.hostname === tracker.dataset.domain && navigator.doNotTrack !== '1') {
    if (![...document.scripts].some(script => script.dataset.websiteId === tracker.dataset.id)) {
      const script = document.createElement('script');
      script.src = tracker.dataset.script;
      script.async = true;
      script.dataset.websiteId = tracker.dataset.id;
      script.dataset.domains = tracker.dataset.domain;
      script.dataset.doNotTrack = 'true';
      document.head.append(script);
    }
  }
  const slides = [
    ['Celebrar a vida.<br>Escrever uma nova história.', 'Descubra grandes vozes e histórias que atravessam gerações.'],
    ['Novas vozes.<br>Histórias sem fronteiras.', 'Romance, aventura e fantasia: sua próxima descoberta começa aqui.'],
    ['Um novo capítulo.<br>Um mundo de possibilidades.', 'Encontre os livros e autores que vão fazer parte da sua história.']
  ];
  document.querySelectorAll('[data-slide]').forEach(button => button.addEventListener('click', () => {
    const slide = slides[Number(button.dataset.slide)];
    const hero = document.querySelector('.hero-localized');
    if (!hero || !slide) return;
    hero.querySelector('h1').innerHTML = slide[0];
    hero.querySelector('p').textContent = slide[1];
    document.querySelectorAll('[data-slide]').forEach(item => {const active=item===button;item.classList.toggle('is-active',active);item.setAttribute('aria-pressed',String(active));});
  }));
  const storageKey = 'jogosradar.bookshelf.v1';
  const read = () => {try {const value=JSON.parse(localStorage.getItem(storageKey)||'[]');return Array.isArray(value)?value.filter(id=>typeof id==='string'):[];}catch{return [];}};
  const write = ids => {try {localStorage.setItem(storageKey,JSON.stringify(ids));return true;}catch{return false;}};
  document.querySelectorAll('[data-save-book]').forEach(button => {
    const id = button.dataset.saveBook;
    const update = () => {const saved=read().includes(id);button.setAttribute('aria-pressed',String(saved));button.textContent=saved?'Remover da minha estante':'Adicionar à minha estante';};
    update();
    button.addEventListener('click', () => {const ids=read();if(write(ids.includes(id)?ids.filter(item=>item!==id):[...ids,id])) update();else button.textContent='Não foi possível salvar neste navegador';});
  });
  const shelf = document.querySelector('#bookshelf');
  if (shelf) {
    const catalog=JSON.parse(document.querySelector('#catalog-data').textContent);
    const render=()=>{
      const saved=catalog.filter(book=>read().includes(book.id));
      if(!saved.length){shelf.textContent='Sua estante está vazia. Explore o catálogo e adicione suas próximas leituras.';return;}
      shelf.replaceChildren();
      for(const book of saved){const row=document.createElement('article');row.className='shelf-row';const link=document.createElement('a');link.href='/livros/'+encodeURIComponent(book.id);link.textContent=book.title;const button=document.createElement('button');button.textContent='Remover';button.addEventListener('click',()=>{if(write(read().filter(id=>id!==book.id)))render();});row.append(link,button);shelf.append(row);}
    };render();
  }
})();
