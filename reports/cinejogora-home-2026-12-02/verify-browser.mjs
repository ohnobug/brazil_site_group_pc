import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
const require = createRequire('E:/brazil_site_group/admin/package.json');
const { chromium } = require('@playwright/test');
const folder = 'E:/brazil_site_group/pc/reports/cinejogora-home-2026-12-02';
const before = JSON.parse(await fs.readFile(folder + '/before.json', 'utf8'));
const oldSlugs = new Set(before.initial.map(row => row.slug));
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const results = [];
try {
  for (const [name, width, height] of [['desktop', 1440, 1000], ['mobile', 390, 844]]) {
    const context = await browser.newContext({ viewport: { width, height }, locale: 'pt-BR' });
    await context.route('**/*', route => route.request().resourceType() === 'script' ? route.abort() : route.continue());
    const page = await context.newPage();
    const response = await page.goto('https://cinejogora.com/', { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.evaluate(async () => {
      const images = [...document.images];
      images.forEach(img => { img.loading = 'eager'; });
      await Promise.race([
        Promise.all(images.map(img => img.complete ? Promise.resolve() : new Promise(resolve => { img.onload = resolve; img.onerror = resolve; }))),
        new Promise(resolve => setTimeout(resolve, 20000))
      ]);
      await document.fonts.ready;
    });
    const state = await page.evaluate(() => ({
      title: document.title,
      lang: document.documentElement.lang,
      headings: [...document.querySelectorAll('h1,h2')].map(node => node.textContent.trim()),
      works: [...new Set([...document.querySelectorAll('a[href^="/obra/"]')].map(node => node.getAttribute('href').split('/')[2]))],
      images: [...document.images].map(img => ({ src: img.getAttribute('src'), loaded: img.complete && img.naturalWidth > 0 })),
      horizontalOverflow: document.documentElement.scrollWidth > innerWidth
    }));
    const oldVisible = state.works.filter(slug => oldSlugs.has(slug));
    if (response.status() !== 200 || state.lang !== 'pt-BR' || oldVisible.length || !state.works.length || state.works.some(slug => !slug.startsWith('ruyi-'))) throw new Error('Homepage content verification failed: ' + JSON.stringify({ name, status: response.status(), oldVisible, state }));
    if (state.images.some(img => !img.loaded) || state.horizontalOverflow) throw new Error('Homepage visual readiness failed: ' + JSON.stringify({ name, state }));
    await page.screenshot({ path: folder + '/' + name + '.png', fullPage: true });
    results.push({ viewport: name, status: response.status(), ...state, oldVisible });
    await context.close();
  }
  await fs.writeFile(folder + '/browser.json', JSON.stringify({ verifiedAt: new Date().toISOString(), method: 'Read-only SSR browser inspection; script requests blocked to avoid analytics events', results }, null, 2) + '\n');
  console.log(JSON.stringify(results.map(row => ({ viewport: row.viewport, status: row.status, works: row.works.length, oldVisible: row.oldVisible.length, loadedImages: row.images.length, horizontalOverflow: row.horizontalOverflow, headings: row.headings }))));
} finally {
  await browser.close();
}
