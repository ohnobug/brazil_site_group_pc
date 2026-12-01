(() => {
  const node = document.querySelector('#serial-tracker');
  if (node && window.self === window.top && navigator.doNotTrack !== '1') {
    try {
      const config = JSON.parse(node.dataset.config || '{}');
      const url = new URL(config.scriptUrl);
      if (url.protocol === 'https:' && location.hostname === config.domain && typeof config.websiteId === 'string' && ![...document.scripts].some(script => script.dataset.websiteId === config.websiteId)) {
        const script = document.createElement('script');script.src = url.href;script.async = true;script.dataset.websiteId = config.websiteId;script.dataset.domains = config.domain;script.dataset.doNotTrack = 'true';document.head.append(script);
      }
    } catch { /* Reading remains usable if optional analytics is unavailable. */ }
  }
  document.addEventListener('keydown', event => {
    const editing = event.target instanceof Element && event.target.closest('input,textarea,select,[contenteditable=true]');
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || editing) return;
    const direction = event.key === 'ArrowLeft' ? 'prev' : event.key === 'ArrowRight' ? 'next' : '';
    const link = direction && document.querySelector(`.reading-navigation a[rel="${direction}"]`);
    if (link) { event.preventDefault(); location.assign(link.href); }
  });
})();
