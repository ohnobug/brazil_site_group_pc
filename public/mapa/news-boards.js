/* Split the existing feed into independent cards, then pack the cards into columns. */
(() => {
  const section = document.querySelector('.section1');
  const root = section?.querySelector('#s1-m-rdzx .rdzx-ul');
  if (!section || !root || section.dataset.newsBoards) return;
  const groups = [...root.querySelectorAll(':scope > .rdzx-li')];
  if (!groups.length || groups.some(group => group.querySelectorAll('.news-link-ul > li').length < 9)) return;
  const cards = [...section.children].flatMap(column => [...column.children]);
  const boards = ['Mais notícias', 'Outras manchetes'].map((title,index) => {
    const board = document.createElement('section'), heading = document.createElement('h2');
    board.className = 'mapa-news-board'; board.dataset.newsBoard = String(index);
    heading.id = `mapa-news-board-${index}`; heading.textContent = title;
    board.setAttribute('aria-labelledby',heading.id); board.append(heading);
    section.querySelector('.section1-middle').append(board);
    return board;
  });
  const panels = boards.map(() => []);
  groups.forEach((group,index) => {
    const rows = [...group.querySelectorAll('.news-link-ul > li')];
    const remaining = rows.slice(8), half = Math.ceil(remaining.length / 2);
    [remaining.slice(0,half),remaining.slice(half)].forEach((slice,boardIndex) => {
      const panel = document.createElement('div');
      panel.className = 'mapa-news-board-panel';
      let previousList, list;
      slice.forEach(row => {
        const originalList = row.parentElement;
        if (previousList !== originalList) {
          list = originalList.cloneNode(false); list.removeAttribute('id');
          panel.append(list); previousList = originalList;
        }
        list.append(row); // Move the original node, retaining every title and link.
      });
      boards[boardIndex].append(panel); panels[boardIndex][index] = panel;
    });
    group.querySelectorAll('.news-link-ul').forEach(list => {if (!list.children.length) list.remove();});
  });

  let frame;
  const allCards = [...cards,...boards];
  const layout = () => {
    frame = undefined;
    allCards.forEach(card => {
      const span = String(Math.ceil((card.getBoundingClientRect().height + 20) / 10));
      if (card.style.gridRowEnd !== `span ${span}`) card.style.gridRowEnd = `span ${span}`;
    });
  };
  const schedule = () => {if (frame === undefined) frame = requestAnimationFrame(layout);};
  const sync = () => {
    const active = Math.max(0,groups.findIndex(group => group.style.display !== 'none'));
    panels.forEach(set => set.forEach((panel,index) => {
      panel.hidden = index !== active;
      panel.setAttribute('aria-hidden',String(index !== active));
    }));
    schedule();
  };
  new MutationObserver(sync).observe(root,{subtree:true,attributes:true,attributeFilter:['style']});
  [...section.children].forEach(column => column.classList.add('mapa-board-column'));
  allCards.forEach(card => card.classList.add('mapa-board-card'));
  section.classList.add('mapa-news-grid'); section.dataset.newsBoards = 'true';
  sync(); layout();
  const observer = new ResizeObserver(schedule);
  allCards.forEach(card => observer.observe(card)); observer.observe(section);
  document.fonts?.ready.then(schedule);
})();
