import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
const require = createRequire('E:/brazil_site_group/admin/package.json');
const { request } = require('@playwright/test');
const folder = 'E:/brazil_site_group/pc/reports/cinejogora-home-2026-12-02';
const before = JSON.parse(await fs.readFile(folder + '/before.json', 'utf8'));
const after = JSON.parse(await fs.readFile(folder + '/after.json', 'utf8'));
if (after.published !== 200 || after.publishedRuyi !== 200 || after.storedWorks !== before.storedWorks || after.storedEpisodes !== before.storedEpisodes || after.oldHomeSlugs.length || after.initial.some(row => row.enabled || row.featured || row.revision !== 2)) throw new Error('Publication state differs from intended scope');
const client = await request.newContext({ baseURL: 'https://cinejogora.com', userAgent: 'Mozilla/5.0 (compatible; SiteGroup-Deployment-Check/1.0)' });
const results = [];
try {
  const old = new Set(before.initial.map(row => row.slug));
  for (const path of ['/catalogo', '/filmes', '/animacoes', '/obra/sintel', '/obra/' + after.homeSlugs[0], '/sitemap.xml']) {
    const response = await client.get(path, { timeout: 30000 });
    const body = await response.text();
    const expectedStatus = path === '/obra/sintel' ? 404 : 200;
    const oldVisible = response.status() === 200 ? [...old].filter(slug => body.includes('/obra/' + slug + '"') || body.includes('/obra/' + slug + '</loc>')) : [];
    if (response.status() !== expectedStatus || oldVisible.length) throw new Error('Route verification failed: ' + JSON.stringify({ path, status: response.status(), oldVisible }));
    const row = { path, status: response.status(), oldVisible };
    if (path === '/sitemap.xml') {
      row.collectedWorks = (body.match(/\/obra\/ruyi-/g) || []).length;
      if (row.collectedWorks !== 200) throw new Error('Expected 200 collected movies in sitemap');
    }
    results.push(row);
  }
  await fs.writeFile(folder + '/routes.json', JSON.stringify({ verifiedAt: new Date().toISOString(), results }, null, 2) + '\n');
  console.log(JSON.stringify(results));
} finally { await client.dispose(); }
