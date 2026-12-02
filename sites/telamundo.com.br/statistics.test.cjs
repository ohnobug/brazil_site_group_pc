const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const statistics = fs.readFileSync(__dirname + '/statistics.js', 'utf8');
const locale = fs.readFileSync(__dirname + '/locale.js', 'utf8');
const site = { domain: 'telamundo.com.br', analyticsCode: '', umami: { domain: 'telamundo.com.br', websiteId: '4aec39e6-f0a2-571e-bd8a-59b2c539c2af', scriptUrl: 'https://stats.brasilgiro.com/script.js' } };
function harness(config = site) {
    const scripts = []; let requests = 0;
    const window = { location: { hostname: site.domain, origin: 'https://' + site.domain } };
    window.top = window.self = window;
    const context = vm.createContext({ window, URL, console: { warn() {} }, fetch: async () => { requests++; return { ok: true, json: async () => ({ site: config }) }; }, document: { createElement: () => ({ dataset: {}, attributes: {}, setAttribute(key, value) { this.attributes[key] = value; } }), head: { appendChild(script) { scripts.push(script); script.onload?.(); } } } });
    return { context, scripts, get requests() { return requests; }, run: () => vm.runInContext(statistics, context) };
}
test('manager binding loads one tracker through the isolated same-origin path', async () => {
    const h = harness(); await h.run(); await h.run();
    assert.equal(h.requests, 1); assert.equal(h.scripts.length, 1);
    assert.equal(h.scripts[0].src, '/_analytics/script.js');
    assert.equal(h.scripts[0].attributes['data-website-id'], site.umami.websiteId);
    assert.equal(h.scripts[0].attributes['data-host-url'], 'https://telamundo.com.br/_analytics');
    assert.equal(h.scripts[0].attributes['data-do-not-track'], 'true');
    assert.equal(h.scripts[0].attributes['data-exclude-search'], 'true');
});
test('scaled iframe creates no extra visits or configuration requests', async () => {
    const h = harness(); h.context.window.self = {}; await h.run();
    assert.equal(h.requests, 0); assert.equal(h.scripts.length, 0);
});
test('configuration for a different domain is never executed', async () => {
    const h = harness({ ...site, domain: 'other.example', analyticsCode: 'bad();' }); await h.run();
    assert.equal(h.scripts.length, 0);
});
test('the site manager plain JavaScript field runs once after the default binding', async () => {
    const h = harness({ ...site, analyticsCode: 'window.customVisitorCounter = true;' }); await h.run(); await h.run();
    assert.equal(h.scripts.length, 2); assert.equal(h.scripts[1].textContent, 'window.customVisitorCounter = true;');
});
test('script-tag custom statistics preserve the configured URL and inline code', async () => {
    const h = harness({ ...site, analyticsCode: '<script src="https://example.com/stats.js"></script><script>recordVisit()</script>' });
    h.context.DOMParser = class { parseFromString() { return { querySelectorAll: () => [{ attributes: [{ name: 'src', value: 'https://example.com/stats.js' }], getAttribute: () => 'https://example.com/stats.js', textContent: '' }, { attributes: [], getAttribute: () => null, textContent: 'recordVisit()' }] }; } };
    await h.run(); assert.equal(h.scripts.length, 3);
    assert.equal(h.scripts[1].attributes.src, 'https://example.com/stats.js'); assert.equal(h.scripts[2].textContent, 'recordVisit()');
});
test('missing analytics binding does not block custom JavaScript', async () => {
    const h = harness({ ...site, umami: null, analyticsCode: 'recordVisit()' }); await h.run();
    assert.equal(h.scripts.length, 1); assert.equal(h.scripts[0].textContent, 'recordVisit()');
});
test('Portuguese is the first-visit default and existing preferences remain valid', () => {
    const values = new Map(); const context = { localStorage: { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) } };
    vm.runInNewContext(locale, context); assert.equal([...values.values()][0], 'pt_BR');
    values.set([...values.keys()][0], 'en'); vm.runInNewContext(locale, context); assert.equal([...values.values()][0], 'en');
    assert.doesNotThrow(() => vm.runInNewContext(locale, { localStorage: { getItem() { throw Error('disabled'); } } }));
});
