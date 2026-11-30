/* Progressive enhancement only. Content, links, search and filters work without JS. */
(() => {
  const toggle = document.querySelector('.mobile-toggle');
  const nav = document.getElementById('site-nav');
  toggle?.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fechar navegação' : 'Abrir navegação');
    nav?.classList.toggle('is-open', open);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav?.classList.contains('is-open')) {
      nav.classList.remove('is-open'); toggle?.setAttribute('aria-expanded', 'false'); toggle?.focus();
    }
  });
  document.querySelectorAll('[data-carousel]').forEach(carousel => {
    const track = carousel.querySelector('.feature-track');
    if (!track) return;
    const page = carousel.querySelector('[data-page]');
    function update() {
      const pages = Math.max(1, Math.round(track.scrollWidth / track.clientWidth));
      const current = Math.min(pages, Math.round(track.scrollLeft / track.clientWidth) + 1);
      if (page) page.textContent = `${current} / ${pages}`;
    }
    carousel.querySelectorAll('[data-direction]').forEach(button => button.addEventListener('click', () => {
      const direction = Number(button.dataset.direction);
      const end = track.scrollLeft >= track.scrollWidth - track.clientWidth - 5;
      const atStart = track.scrollLeft < 5;
      track.scrollTo({ left: direction > 0 && end ? 0 : direction < 0 && atStart ? track.scrollWidth : track.scrollLeft + direction * (track.clientWidth + 16), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    }));
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
  });
  const tracker = document.getElementById('site-tracker');
  if (tracker && window.self === window.top && navigator.doNotTrack !== '1') {
    try {
      const config = JSON.parse(tracker.dataset.config);
      if (location.hostname === config.domain && !document.querySelector('script[data-website-id="' + CSS.escape(config.websiteId) + '"]')) {
        const script = document.createElement('script');
        script.src = config.scriptUrl; script.async = true;
        script.dataset.websiteId = config.websiteId; script.dataset.domains = config.domain; script.dataset.doNotTrack = 'true';
        document.head.append(script);
      }
    } catch { /* Invalid optional analytics configuration must not break content. */ }
  }
  const executed = new Set();
  async function mountSnippet(container) {
    const code = container.dataset.code || '';
    const key = container.dataset.once;
    if (!code.trim() || (key && executed.has(key))) return;
    if (key) executed.add(key);
    const template = document.createElement('template');
    if (code.trimStart().startsWith('<')) template.innerHTML = code;
    else { const script = document.createElement('script'); script.textContent = code; template.content.append(script); }
    const scripts = [...template.content.querySelectorAll('script')].map(source => {
      const marker = document.createComment('operator-script'); source.replaceWith(marker); return { source, marker };
    });
    container.append(template.content);
    for (const { source, marker } of scripts) {
      const websiteId = source.getAttribute('data-website-id');
      if (websiteId && [...document.querySelectorAll('script[data-website-id]')].some(s => s.dataset.websiteId === websiteId)) { marker.remove(); continue; }
      const script = document.createElement('script');
      for (const attr of source.attributes) if (!attr.name.toLowerCase().startsWith('on')) script.setAttribute(attr.name, attr.value);
      script.textContent = source.textContent;
      if (script.src && !source.hasAttribute('async')) {
        script.async = false;
        await new Promise(resolve => { script.onload = resolve; script.onerror = resolve; marker.replaceWith(script); });
      } else marker.replaceWith(script);
    }
  }
  document.querySelectorAll('.trusted-snippet').forEach(container => void mountSnippet(container));
})();
