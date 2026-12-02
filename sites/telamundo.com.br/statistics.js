(async function () {
    'use strict';
    // Patchy can embed itself for interface scaling. Count the outer page once.
    if (window.self !== window.top || window.__telaMundoStatistics) return;
    window.__telaMundoStatistics = true;
    try {
        const response = await fetch('/_site/config', { cache: 'no-store', credentials: 'omit' });
        if (!response.ok) return;
        const { site } = await response.json();
        if (!site || site.domain !== window.location.hostname) return;
        const tracker = site.umami;
        if (tracker && tracker.domain === site.domain && tracker.websiteId) {
            const source = new URL(tracker.scriptUrl);
            if (source.protocol === 'https:') {
                const script = document.createElement('script');
                script.id = 'telamundo-umami';
                script.defer = true;
                // Same-origin delivery keeps statistics compatible with Wasm isolation.
                script.src = source.hostname === 'stats.brasilgiro.com' ? '/_analytics/script.js' : source.href;
                script.crossOrigin = 'anonymous';
                script.setAttribute('data-website-id', tracker.websiteId);
                script.setAttribute('data-host-url', source.hostname === 'stats.brasilgiro.com' ? window.location.origin + '/_analytics' : source.origin);
                script.setAttribute('data-domains', site.domain);
                script.setAttribute('data-do-not-track', 'true');
                script.setAttribute('data-exclude-search', 'true');
                document.head.appendChild(script);
            }
        }
        // This field is trusted operator JavaScript configured in the site manager.
        const code = (site.analyticsCode || '').trim();
        if (!code) return;
        async function appendScript(source) {
            const script = document.createElement('script');
            script.dataset.telamundoCustomStatistics = 'true';
            for (const attribute of source.attributes || []) script.setAttribute(attribute.name, attribute.value);
            script.textContent = source.textContent || '';
            if (source.getAttribute?.('src')) {
                script.crossOrigin = 'anonymous';
                const ready = new Promise(resolve => { script.onload = resolve; script.onerror = resolve; });
                document.head.appendChild(script);
                await ready;
            } else document.head.appendChild(script);
        }
        if (/<script(?:\s|>)/i.test(code)) {
            const parsed = new DOMParser().parseFromString(code, 'text/html');
            for (const script of parsed.querySelectorAll('script')) await appendScript(script);
        } else await appendScript({ textContent: code });
    } catch (error) {
        console.warn('As estatísticas estão temporariamente indisponíveis.');
    }
})();
