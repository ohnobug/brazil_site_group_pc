/* Local progressive enhancement. No reference-site scripts or redirects. */
(() => {
  const revealOffers = () => {
    document.getElementById('cassinos')?.classList.add('farol-all-offers');
    const loadMore = document.getElementById('loadmore');
    loadMore?.setAttribute('aria-expanded', 'true');
    if (loadMore) loadMore.hidden = true;
  };
  document.getElementById('loadmore')?.addEventListener('click', () => {
    revealOffers();
    document.querySelector('[data-extra] .zms-site-col a')?.focus();
  });
  const revealHashTarget = () => {
    const target = document.getElementById(location.hash.slice(1));
    if (target?.hasAttribute('data-extra')) {
      revealOffers();
      target.scrollIntoView({block: 'start'});
    }
    if (target?.classList.contains('farol-reading-item')) target.open = true;
  };
  revealHashTarget();
  window.addEventListener('hashchange', revealHashTarget);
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
    const item = toggle.closest('.farol-menu-item');
    document.querySelectorAll('.farol-submenu-open').forEach(other => {
      if (other === item) return;
      other.classList.remove('farol-submenu-open');
      other.querySelector('.farol-submenu-toggle')?.setAttribute('aria-expanded', 'false');
    });
    item?.classList.toggle('farol-submenu-open', open);
  }));
  document.querySelectorAll('.farol-menu-item').forEach(item => {
    const setOpen = open => {
      item.classList.toggle('farol-submenu-open', open);
      item.querySelector('.farol-submenu-toggle')?.setAttribute('aria-expanded', String(open));
    };
    item.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse' && matchMedia('(min-width:1101px)').matches) setOpen(true);
    });
    item.addEventListener('pointerleave', () => {
      if (matchMedia('(min-width:1101px)').matches && !item.contains(document.activeElement)) setOpen(false);
    });
    item.addEventListener('focusout', event => {
      if (!item.contains(event.relatedTarget)) setOpen(false);
    });
  });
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
      const toggle = item.querySelector('.farol-submenu-toggle');
      toggle?.setAttribute('aria-expanded','false');
      if (item.contains(document.activeElement)) toggle?.focus();
    });
  });
})();
