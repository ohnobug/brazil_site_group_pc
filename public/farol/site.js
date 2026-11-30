/* Local progressive enhancement. No reference-site scripts or redirects. */
(() => {
  document.getElementById('loadmore')?.addEventListener('click', event => {
    document.getElementById('cassinos')?.classList.add('farol-all-offers');
    event.currentTarget.setAttribute('aria-expanded', 'true');
    event.currentTarget.hidden = true;
  });
  document.querySelectorAll('.nomble-readmore-toggle').forEach(toggle => {
    const content = document.getElementById(toggle.getAttribute('aria-controls'));
    if (!content) return;
    toggle.addEventListener('click', event => {
      event.preventDefault();
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? toggle.dataset.lessText : toggle.dataset.moreText;
      content.hidden = !open;
      content.style.maxHeight = open ? 'none' : '';
      toggle.closest('.nomble-readmore-block')?.querySelector('.nomble-readmore-visible')?.classList.toggle('nomble-readmore-expanded', open);
    });
  });
  const button = document.querySelector('.farol-mobile-toggle');
  const nav = document.getElementById('site-navigation');
  button?.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    nav?.classList.toggle('farol-open', open);
  });
  document.querySelectorAll('.farol-submenu-toggle').forEach(toggle => toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    toggle.parentElement.classList.toggle('farol-submenu-open', open);
  }));
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (nav?.classList.contains('farol-open')) {
      nav.classList.remove('farol-open');
      button?.setAttribute('aria-expanded','false');
      button?.setAttribute('aria-label','Abrir menu');
      button?.focus();
    }
    document.querySelectorAll('.farol-submenu-open').forEach(item => {
      item.classList.remove('farol-submenu-open');
      item.querySelector('.farol-submenu-toggle')?.setAttribute('aria-expanded','false');
    });
  });
})();
