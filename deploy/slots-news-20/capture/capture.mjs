import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const defaultDomains = [
  'girodoslots777.com.br', 'slotbrasil777.com.br', 'rodadas777.com.br', 'jogatina777.com.br', 'premios777.com.br',
  'cassinobr777.com.br', 'jackpotbr777.com.br', 'maquinas777.com.br', 'girorapido777.com.br', 'jogomestre777.com.br',
  'slotmania777.com.br', 'sortebrasil777.com.br', 'jogofeliz777.com.br', 'giropremiado777.com.br', 'arena777.com.br',
  'placar777.com.br', 'roletabr777.com.br', 'mundoslot777.com.br', 'jogobr777.com.br', 'premioalto777.com.br',
];

const domainsFile = process.env.DOMAINS_FILE || '';
const domains = domainsFile
  ? (await readFile(domainsFile, 'utf8')).split(/\r?\n/).map((domain) => domain.trim()).filter(Boolean)
  : defaultDomains;

const output = process.env.OUTPUT_DIR || '/out';
const viewport = { width: 1920, height: 1080 };
const waitAfterLoadMs = 700;
const keyFor = (domain) => domain.replace(/\.com\.br$/, '').replace(/[^a-z0-9]+/g, '-');

async function waitForVisualResources(page) {
  await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {});
  await page.evaluate(async () => {
    if (document.fonts?.ready) await document.fonts.ready;
    const images = [...document.images].filter((image) => image.currentSrc || image.src);
    images.forEach((image) => { image.loading = 'eager'; });
    await Promise.all(images.map(async (image) => {
      if (!image.complete) await new Promise((resolve) => {
        image.addEventListener('load', resolve, { once: true });
        image.addEventListener('error', resolve, { once: true });
      });
      if (image.decode) await image.decode().catch(() => {});
    }));
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  await new Promise((resolve) => setTimeout(resolve, waitAfterLoadMs));
  const broken = await page.locator('img').evaluateAll((images) => images
    .filter((image) => (image.currentSrc || image.src) && image.getBoundingClientRect().width > 0 && image.getBoundingClientRect().height > 0 && image.naturalWidth === 0)
    .map((image) => image.currentSrc || image.src));
  if (broken.length) throw new Error(`broken images: ${broken.slice(0, 3).join(', ')}`);
}

await mkdir(output, { recursive: true });
const startedAt = new Date().toISOString();
const results = [];
const browser = await chromium.launch({ args: ['--disable-dev-shm-usage', '--disable-background-networking', '--disable-gpu'] });
try {
  for (const domain of domains) {
    const started = Date.now();
    const key = keyFor(domain);
    const target = `https://${domain}/?capture=1`;
    const finalPath = join(output, `${key}.png`);
    const tempPath = `${finalPath}.tmp-${process.pid}`;
    const context = await browser.newContext({ viewport, deviceScaleFactor: 1, serviceWorkers: 'block' });
    const page = await context.newPage();
    try {
      await page.goto(target, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await waitForVisualResources(page);
      await page.screenshot({ path: tempPath, fullPage: true, animations: 'disabled', type: 'png' });
      await rename(tempPath, finalPath);
      results.push({ domain, status: 'ok', path: finalPath, elapsedMs: Date.now() - started });
      console.log(JSON.stringify(results.at(-1)));
    } catch (error) {
      results.push({ domain, status: 'failed', error: String(error).slice(0, 240), elapsedMs: Date.now() - started });
      console.error(JSON.stringify(results.at(-1)));
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}

const summary = { startedAt, finishedAt: new Date().toISOString(), total: domains.length, succeeded: results.filter((item) => item.status === 'ok').length, failed: results.filter((item) => item.status === 'failed').length, results };
await writeFile(join(output, 'last-run.json'), JSON.stringify(summary, null, 2) + '\n', 'utf8');
if (summary.failed) process.exitCode = 1;
