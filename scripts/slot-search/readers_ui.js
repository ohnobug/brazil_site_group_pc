// Follow the same editorial choice after the site's optional layout has run.
(() => {
  const data = document.querySelector('meta[name="reading-path"]');
  if (!data || location.pathname !== '/' || location.search) return;
  const path = data.content;
  if (!path.startsWith('/') || path.startsWith('//')) return;
  const apply = () => {
    const front = document.querySelector('main .ed-front, main .mk-feature');
    if (!front) return;
    const h = front.querySelector('h1');
    if (!h || front.querySelector('input[type=checkbox],button.ed-action')) return;
    const target = data.dataset.heading;
    const anchor = h.closest('a');
    const button = front.querySelector('a.mk-action,a.ed-action');
    const addLink = () => {
      const link = document.createElement('a');
      link.href = path;
      link.className = 'reading-guide';
      link.textContent = data.dataset.action + ' →';
      link.title = target;
      link.style.cssText = 'display:inline-block;color:inherit;text-decoration:underline;margin:.55em 0;font-size:1rem;line-height:1.45;font-weight:600';
      (anchor || h).after(link);
    };
    if (!anchor && !button) {
      h.textContent = target;
      h.title = target;
      addLink();
      return;
    }
    if (anchor && (anchor.origin !== location.origin || anchor.closest('[data-country-promotion]'))) return;
    const same = [...document.querySelectorAll('main a[href]')].filter(a => a.origin === location.origin && a.pathname === path);
    if (!same.length) {addLink();return;}
    if (anchor && anchor.pathname !== path && anchor.querySelector('img')) {
      const match = same.map(a => a.querySelector('img')).find(i => i && i.getAttribute('src') && i.src.startsWith(location.origin + '/') && !/fallback|\.svg/.test(i.src));
      if (!match) {addLink();return;}
      const picture = anchor.querySelector('img');
      picture.removeAttribute('srcset');
      picture.src = match.src;
      picture.alt = '';
    }
    for (const a of [anchor,button]) {
      if (!a || a.origin !== location.origin || a.closest('[data-country-promotion]')) continue;
      a.href = path;
      a.title = target;
      a.setAttribute('aria-label',target);
    }
    h.textContent = target;
    h.title = target;
    if (h.hasAttribute('aria-label')) h.setAttribute('aria-label',target);
    const summary = front.querySelector('.mk-summary, .ed-deck');
    if (summary) summary.textContent = document.querySelector('meta[name="description"]').content;
  };
  document.addEventListener('DOMContentLoaded', () => setTimeout(apply,0), {once:true});
})();
