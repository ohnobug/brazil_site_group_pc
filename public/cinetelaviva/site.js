(() => {
  const toggle = document.querySelector('.menu-toggle');
  const drawer = document.getElementById('menu-drawer');
  function closeMenu() { if (!toggle || !drawer) return; drawer.hidden = true; toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-label', 'Abrir menu'); }
  if (toggle && drawer) {
    toggle.addEventListener('click', () => { const open = drawer.hidden; drawer.hidden = !open; toggle.setAttribute('aria-expanded', String(open)); toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu'); if (open) drawer.querySelector('input')?.focus(); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && !drawer.hidden) { closeMenu(); toggle.focus(); } });
  }
  const share = document.querySelector('[data-share]');
  share?.addEventListener('click', async () => {
    const status = document.querySelector('.share-status');
    try {
      const url = document.querySelector('link[rel="canonical"]')?.href || location.href;
      if (navigator.share) await navigator.share({ title: document.title, url });
      else if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(url); if (status) status.textContent = 'Link copiado.'; }
      else if (status) status.textContent = 'Copie o endereço desta página para compartilhar.';
    } catch (error) { if (error.name !== 'AbortError' && status) status.textContent = 'Não foi possível compartilhar. Copie o endereço da página.'; }
  });
})();
