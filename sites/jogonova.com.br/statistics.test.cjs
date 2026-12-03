const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const binding = { site: { domain: 'jogonova.com.br', umami: { domain: 'jogonova.com.br', websiteId: 'website-jogonova', scriptUrl: 'https://stats.brasilgiro.com/script.js' } } };
function harness(config = binding, options = {}) {
  const scripts = []; let requests = 0;
  const window = { location: { hostname: 'jogonova.com.br' } };
  window.self = window.top = window;
  if (options.iframe) window.self = {};
  const context = vm.createContext({ window, URL, AbortSignal, fetch: async (url, init) => { requests++; assert.equal(url, '/_site/config'); assert.equal(init.credentials, 'omit'); return { ok: !options.failed, json: async () => config }; }, document: { scripts, createElement: () => ({ dataset: {} }), head: { appendChild: script => scripts.push(script) } } });
  return { scripts, get requests() { return requests; }, run: () => vm.runInContext(fs.readFileSync(__dirname + '/statistics.js', 'utf8'), context) };
}

test('home and vocabulary pages include the statistics loader once', () => {
  for (const file of ['dist/index.html', 'dist/vocabulario/index.html', 'dist/palavra/learn/index.html']) {
    const html = fs.readFileSync(__dirname + '/' + file, 'utf8');
    assert.equal((html.match(/src="\/assets\/statistics\.js"/g) || []).length, 1, file);
  }
});
test('loads the manager binding once with domain and privacy controls', async () => {
  const h = harness(); await h.run(); await h.run();
  assert.equal(h.requests, 1); assert.equal(h.scripts.length, 1);
  assert.equal(h.scripts[0].src, binding.site.umami.scriptUrl);
  assert.equal(h.scripts[0].dataset.websiteId, 'website-jogonova');
  assert.equal(h.scripts[0].dataset.domains, 'jogonova.com.br');
  assert.equal(h.scripts[0].dataset.doNotTrack, 'true');
  assert.equal(h.scripts[0].dataset.excludeSearch, 'true');
});
test('does not load tracking inside a preview iframe', async () => {
  const h = harness(binding, { iframe: true }); await h.run();
  assert.equal(h.requests, 0); assert.equal(h.scripts.length, 0);
});
test('missing binding and unavailable configuration leave learning usable', async () => {
  for (const h of [harness({ site: { domain: 'jogonova.com.br', umami: null } }), harness(binding, { failed: true })]) {
    await h.run(); assert.equal(h.scripts.length, 0);
  }
});
test('ignores another domain and unexpected tracker hosts', async () => {
  for (const config of [{ site: { ...binding.site, domain: 'other.example' } }, { site: { ...binding.site, umami: { ...binding.site.umami, domain: 'other.example' } } }, { site: { ...binding.site, umami: { ...binding.site.umami, scriptUrl: 'https://other.example/script.js' } } }]) {
    const h = harness(config); await h.run(); assert.equal(h.scripts.length, 0);
  }
});
