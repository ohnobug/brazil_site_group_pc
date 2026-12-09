import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { createServer } from 'node:http';
import { siteContactMiddleware } from '../dist/src/site-contact.js';

test('localized private contact form: CSRF, escaping, durable acknowledgement, retries and limits', async () => {
  let language = 'en-PH', calls = 0, unavailable = false, conflict = false;
  const backend = createServer(async (req, res) => {
    let body = ''; for await (const chunk of req) body += chunk;
    const submission = JSON.parse(body); calls++;
    assert.equal(req.headers.origin, 'https://sinagslots.com');
    assert.equal(new URL(req.url, 'http://test').searchParams.get('domain'), 'sinagslots.com');
    res.writeHead(conflict ? 409 : unavailable ? 503 : 201, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(unavailable ? {} : { ok: true, id: submission.id }));
  });
  await new Promise(resolve => backend.listen(0, '127.0.0.1', resolve));
  const old = process.env.API_BASE; process.env.API_BASE = `http://127.0.0.1:${backend.address().port}`;
  const app = express(); app.set('views', 'views'); app.set('view engine', 'ejs');
  app.use(siteContactMiddleware({ read: async () => ({ site: { id: 'a', name: 'Sinag Slots', domain: 'sinagslots.com', language, umami: { domain: 'sinagslots.com', scriptUrl: 'https://stats.brasilgiro.com/script.js', websiteId: 'example-analytics-id' } } }), domain: () => 'sinagslots.com' }));
  app.get('/', (_, res) => res.send('<!doctype html><html lang="id"><body><footer>Original</footer></body></html>'));
  app.get('/json', (_, res) => res.json({ text: '</footer>' }));
  const server = app.listen(0, '127.0.0.1'); await new Promise(resolve => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const footer = await (await fetch(base)).text(); assert.match(footer, /Kontak \/ koreksi/); assert.equal(footer.match(/href="\/contact\?from=/g).length, 1);
    assert.deepEqual(await (await fetch(base + '/json')).json(), { text: '</footer>' });
    for (const [lang, title] of [['pt-BR', 'Fale com'], ['id', 'Hubungi'], ['bn-BD', 'সম্পাদকীয়'], ['en-PH', 'Contact the']]) {
      language = lang; const text = await (await fetch(base + '/contact')).text(); assert.ok(text.includes(title)); assert.ok(text.includes(`lang="${lang}"`));
    }
    const response = await fetch(base + '/contact?from=%2Fgames%2Fsweet-bonanza'); const html = await response.text();
    assert.match(html, /data-website-id="example-analytics-id"/);
    assert.match(html, /data-do-not-track="true"/);
    const cookie = response.headers.get('set-cookie').split(';')[0];
    assert.match(response.headers.get('content-security-policy'), /frame-ancestors 'none'/);
    const fields = Object.fromEntries(['nonce', 'id', 'pagePath'].map(name => [name, html.match(new RegExp(`name="${name}" value="([^"]+)"`))[1]]));
    assert.equal(fields.pagePath, '/games/sweet-bonanza');
    const submit = (values = {}, headers = {}) => fetch(base + '/contact/send', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: base, Cookie: cookie, ...headers }, body: new URLSearchParams({ ...fields, name: '', message: 'A useful correction', ...values }) });
    assert.equal((await submit({}, { Origin: 'https://elsewhere.example' })).status, 403);
    assert.equal((await submit({ nonce: '0'.repeat(64) })).status, 403);
    assert.equal((await submit({ message: '   ' })).status, 422);
    assert.equal(calls, 0);
    conflict = true;
    const changed = await submit(); assert.equal(changed.status, 409);
    const changedHtml = await changed.text(); assert.match(changedHtml, /earlier version/);
    assert.notEqual(changedHtml.match(/name="id" value="([^"]+)"/)[1], fields.id);
    conflict = false;
    unavailable = true;
    const failed = await submit({ message: '<script>alert("reader")</script>' }); assert.equal(failed.status, 503);
    const failedHtml = await failed.text(); assert.match(failedHtml, /&lt;script&gt;/); assert.ok(!failedHtml.includes('<script>alert'));
    unavailable = false;
    const sent = await submit(); assert.equal(sent.status, 200); assert.match(await sent.text(), /Your message has been received/);
    for (let i = 0; i < 2; i++) assert.equal((await submit()).status, 200);
    assert.equal((await submit()).status, 429);
  } finally {
    if (old === undefined) delete process.env.API_BASE; else process.env.API_BASE = old;
    server.closeAllConnections(); backend.closeAllConnections();
    await Promise.all([new Promise(r => server.close(r)), new Promise(r => backend.close(r))]);
  }
});
