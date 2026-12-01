(() => {
  'use strict';
  const footerGroups = [...document.querySelectorAll('.cg-footer-group')];
  if (footerGroups.length) {
    const compactFooter = window.matchMedia('(max-width: 47.99em)');
    const syncFooterGroups = () => footerGroups.forEach((group, index) => {
      const open = !compactFooter.matches || index === 0;
      if (!open && group.contains(document.activeElement)) group.querySelector('summary')?.focus();
      group.open = open;
    });
    syncFooterGroups();
    compactFooter.addEventListener('change', syncFooterGroups);
  }
  const storageKey = 'centraldogiro:watchlist:v1';
  let saved = [];
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (Array.isArray(parsed)) saved = [...new Set(parsed.filter(value => typeof value === 'string' && /^\/(?:anime|manga|resenhas|noticias|destaques|trailers|articles)\//.test(value)))].slice(0, 500);
  } catch { /* Storage may be unavailable; public content remains usable. */ }
  const sync = () => {
    document.querySelectorAll('[data-save]').forEach(button => {
      const active = saved.includes(button.dataset.save);
      button.setAttribute('aria-pressed', String(active));
      button.textContent = active ? '✓ na lista' : button.classList.contains('cg-list-toggle') ? 'Adicionar à minha lista' : '+ lista';
    });
    let visible = 0;
    document.querySelectorAll('[data-list-item]').forEach(item => { item.hidden = !saved.includes(item.dataset.listItem); if (!item.hidden) visible++; });
    const empty = document.getElementById('cg-list-empty');
    if (empty) empty.hidden = visible > 0;
  };
  sync();
  document.querySelectorAll('[data-save]').forEach(button => button.addEventListener('click', () => {
    const id = button.dataset.save;
    const next = saved.includes(id) ? saved.filter(item => item !== id) : [...saved, id].slice(-500);
    const status = document.getElementById('cg-save-status');
    try { localStorage.setItem(storageKey, JSON.stringify(next)); saved = next; sync(); if (status) status.textContent = saved.includes(id) ? 'Título adicionado à sua lista.' : 'Título removido da sua lista.'; }
    catch { if (status) status.textContent = 'Não foi possível salvar. Verifique se o armazenamento do navegador está disponível.'; }
  }));
  window.addEventListener('storage', event => { if (event.key !== storageKey) return; try { const list = JSON.parse(event.newValue || '[]'); saved = Array.isArray(list) ? list.filter(item => typeof item === 'string').slice(0, 500) : []; sync(); } catch { /* Ignore invalid content. */ } });
  document.querySelectorAll('[data-carousel]').forEach(button => button.addEventListener('click', () => { const track = document.getElementById(button.dataset.carousel); if (track) track.scrollBy({ left: Number(button.dataset.direction) * (track.clientWidth - 40), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); }));
  document.querySelectorAll('.cg-track').forEach(track => track.addEventListener('keydown', event => { if (event.target === track && ['ArrowRight','ArrowLeft'].includes(event.key)) { event.preventDefault(); track.scrollBy({left:event.key==='ArrowRight'?172:-172}); } }));
  document.querySelectorAll('[data-menu]').forEach(button => button.addEventListener('click', () => { const open = button.getAttribute('aria-expanded') !== 'true'; document.querySelectorAll('[data-menu]').forEach(other => { other.setAttribute('aria-expanded','false'); document.getElementById(other.dataset.menu)?.classList.remove('is-open'); }); button.setAttribute('aria-expanded',String(open)); document.getElementById(button.dataset.menu)?.classList.toggle('is-open',open); }));
  document.addEventListener('keydown', event => { if (event.key === 'Escape') document.querySelectorAll('[data-menu]').forEach(button => { button.setAttribute('aria-expanded','false'); document.getElementById(button.dataset.menu)?.classList.remove('is-open'); }); });
  document.querySelectorAll('[data-play]').forEach(button => button.addEventListener('click', () => { const container = button.closest('[data-video]'); if (!container || !/^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]+$/.test(container.dataset.video)) return; const frame = document.createElement('iframe'); frame.src = container.dataset.video + '?autoplay=1'; frame.title = 'Trailer de anime'; frame.allow = 'autoplay; encrypted-media; picture-in-picture'; frame.allowFullscreen = true; frame.referrerPolicy = 'strict-origin-when-cross-origin'; container.replaceChildren(frame); }));
  const activateSnippet = element => {
    if (!element.dataset.code) return;
    const template = document.createElement('template');
    const code = element.dataset.code;
    template.innerHTML = /<[a-z!/][^>]*>/i.test(code) ? code : '<script>' + code + '</script>';
    template.content.querySelectorAll('script').forEach(old => { if (old.dataset.websiteId && [...document.scripts].some(script => script.dataset.websiteId === old.dataset.websiteId)) { old.remove(); return; } const script = document.createElement('script'); for (const attr of old.attributes) script.setAttribute(attr.name, attr.value); script.textContent = old.textContent; old.replaceWith(script); });
    element.append(template.content);
  };
  document.querySelectorAll('.cg-trusted').forEach(activateSnippet);
  const tracker = document.getElementById('cg-tracker');
  if (tracker && self === top && navigator.doNotTrack !== '1') {
    try { const config = JSON.parse(tracker.dataset.config); if (location.hostname === config.domain && ![...document.scripts].some(script => script.dataset.websiteId === config.websiteId)) { const script = document.createElement('script'); script.src = config.scriptUrl; script.async = true; script.dataset.websiteId = config.websiteId; script.dataset.domains = config.domain; script.dataset.doNotTrack = 'true'; document.head.append(script); } } catch { /* Optional analytics cannot break content. */ }
  }
})();
