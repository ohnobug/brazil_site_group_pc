(async function () {
  'use strict';
  if (window.self !== window.top || window.__jogoNovaStatistics) return;
  window.__jogoNovaStatistics = true;
  try {
    const response = await fetch('/_site/config', { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(8000) });
    if (!response.ok) return;
    const { site } = await response.json();
    const tracker = site?.umami;
    if (site?.domain !== window.location.hostname || tracker?.domain !== site.domain || !tracker.websiteId) return;
    const source = new URL(tracker.scriptUrl);
    if (source.origin !== 'https://stats.brasilgiro.com' || source.pathname !== '/script.js') return;
    if ([...document.scripts].some(script => script.dataset.websiteId === tracker.websiteId)) return;
    const script = document.createElement('script');
    script.src = source.href;
    script.async = true;
    script.dataset.websiteId = tracker.websiteId;
    script.dataset.domains = site.domain;
    script.dataset.doNotTrack = 'true';
    script.dataset.excludeSearch = 'true';
    document.head.appendChild(script);
  } catch {
    // Optional statistics must not interrupt the learning tools.
  }
})();
