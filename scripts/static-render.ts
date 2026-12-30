import { createApp } from '../src/main';
import { promises as fs } from 'node:fs';
import * as http from 'node:http';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';

type RenderResult = { domain: string; pages: number; bytes: number; skippedQueryPages: number; errors: string[] };
type RenderOptions = { outDir: string; domains: string[]; port?: number };

const DEFAULT_OUT = process.env.STATIC_RENDER_OUT || '/data/static';
const DEFAULT_DOMAINS = process.env.STATIC_DOMAINS_FILE || '/config/domains.txt';
const sleep = (ms: number) => new Promise(resolvePromise => setTimeout(resolvePromise, ms));

export function normalizeDomain(value: string): string {
  const domain = value.trim().toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '');
  if (!/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain)) throw new Error(`Invalid domain: ${value}`);
  return domain;
}

export function routeFile(pathname: string): string {
  const clean = pathname.replace(/^\/+/, '').replace(/\/{2,}/g, '/');
  if (!clean) return 'index.html';
  if (clean.endsWith('/')) return clean + 'index.html';
  if (extname(clean)) return clean;
  return clean + '/index.html';
}

async function readDomains(file: string): Promise<string[]> {
  const text = await fs.readFile(file, 'utf8');
  return [...new Set(text.split(/\r?\n/).map(line => line.split('#', 1)[0].trim()).filter(Boolean).map(normalizeDomain))];
}

async function copyAssets(out: string): Promise<void> {
  const source = resolve(process.cwd(), 'public');
  const target = join(out, '_assets');
  await fs.rm(target, { recursive: true, force: true });
  await fs.cp(source, target, { recursive: true, force: true });
}

function request(serverPort: number, domain: string, route: string): Promise<{ status: number; contentType: string; body: Buffer; location?: string }> {
  return new Promise((resolveRequest, reject) => {
    const client = http.request({ hostname: '127.0.0.1', port: serverPort, path: route, method: 'GET', headers: { Host: domain, Accept: '*/*' } }, response => {
      const chunks: Buffer[] = [];
      response.on('data', chunk => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
      response.on('end', () => resolveRequest({ status: response.statusCode || 0, contentType: String(response.headers['content-type'] || ''), body: Buffer.concat(chunks), location: response.headers.location }));
    });
    client.on('error', reject);
    client.end();
  });
}

function sitemapRoutes(body: Buffer, domain: string): string[] {
  const xml = body.toString('utf8');
  const routes: string[] = [];
  for (const match of xml.matchAll(/<loc>([^<]+)<\/loc>/gi)) {
    try {
      const url = new URL(match[1]);
      if (url.hostname.toLowerCase() === domain) routes.push(`${url.pathname}${url.search}`);
    } catch { /* malformed URLs are reported by sitemap status */ }
  }
  return [...new Set(routes)];
}

async function writeResponse(siteDir: string, route: string, body: Buffer): Promise<void> {
  const target = join(siteDir, routeFile(new URL(route, 'http://static.invalid').pathname));
  await fs.mkdir(dirname(target), { recursive: true });
  await fs.writeFile(target, body);
}

async function linkAssets(siteDir: string, assetDir: string): Promise<void> {
  await fs.cp(assetDir, siteDir, { recursive: true, force: true });
}

async function renderDomain(serverPort: number, out: string, domain: string): Promise<RenderResult> {
  const siteDir = join(out, domain);
  await fs.rm(siteDir, { recursive: true, force: true });
  await fs.mkdir(siteDir, { recursive: true });
  const errors: string[] = [];
  let bytes = 0;
  let skippedQueryPages = 0;
  let pageCount = 0;
  let sitemap: Awaited<ReturnType<typeof request>>;
  try { sitemap = await request(serverPort, domain, '/sitemap.xml'); }
  catch (error) { return { domain, pages: 0, bytes: 0, skippedQueryPages: 0, errors: [`sitemap:${error instanceof Error ? error.message : String(error)}`] }; }
  if (sitemap.status !== 200) return { domain, pages: 0, bytes: 0, skippedQueryPages: 0, errors: [`sitemap:${sitemap.status}`] };
  const routes = ['/sitemap.xml', '/robots.txt', ...sitemapRoutes(sitemap.body, domain)];
  for (const route of [...new Set(routes)]) {
    if (new URL(route, 'http://static.invalid').search) { skippedQueryPages++; continue; }
    try {
      const response = await request(serverPort, domain, route);
      if (response.status !== 200) { errors.push(`${route}:${response.status}`); continue; }
      await writeResponse(siteDir, route, response.body);
      bytes += response.body.byteLength;
      pageCount++;
    } catch (error) { errors.push(`${route}:${error instanceof Error ? error.message : String(error)}`); }
  }
  if (!errors.length) await linkAssets(siteDir, join(out, '_assets'));
  return { domain, pages: pageCount, bytes, skippedQueryPages, errors };
}

export async function renderOnce(options: RenderOptions): Promise<{ generatedAt: string; results: RenderResult[]; published: boolean }> {
  const app = await createApp();
  await app.listen(options.port || 0, '127.0.0.1');
  const address = app.getHttpServer().address();
  const serverPort = typeof address === 'object' && address ? address.port : options.port || 0;
  const staging = join(options.outDir, '.render-stage');
  const stagingCurrent = join(staging, 'current');
  const generatedAt = new Date().toISOString();
  await fs.rm(staging, { recursive: true, force: true });
  await fs.mkdir(stagingCurrent, { recursive: true });
  try {
    await copyAssets(stagingCurrent);
    const results: RenderResult[] = [];
    for (const domain of options.domains) results.push(await renderDomain(serverPort, stagingCurrent, domain));
    const failed = results.filter(row => row.errors.length);
    if (failed.length) {
      await fs.writeFile(join(options.outDir, '.failed-render-manifest.json'), JSON.stringify({ generatedAt, results }, null, 2));
      return { generatedAt, results, published: false };
    }
    await fs.writeFile(join(stagingCurrent, '.render-manifest.json'), JSON.stringify({ generatedAt, results }, null, 2));
    const current = join(options.outDir, 'current');
    const previous = join(options.outDir, 'previous');
    await fs.rm(previous, { recursive: true, force: true });
    try { await fs.rename(current, previous); } catch { /* first install */ }
    await fs.rename(stagingCurrent, current);
    return { generatedAt, results, published: true };
  } finally {
    await app.close();
    await fs.rm(staging, { recursive: true, force: true });
  }
}

async function main(): Promise<void> {
  const domains = await readDomains(process.env.STATIC_DOMAINS_FILE || DEFAULT_DOMAINS);
  if (!domains.length) throw new Error('No domains configured');
  const outDir = process.env.STATIC_RENDER_OUT || DEFAULT_OUT;
  const interval = Number(process.env.STATIC_RENDER_INTERVAL_SECONDS || 0);
  do {
    const result = await renderOnce({ outDir, domains });
    console.log(JSON.stringify({ generatedAt: result.generatedAt, sites: result.results.length, published: result.published, failed: result.results.filter(row => row.errors.length).map(row => ({ domain: row.domain, errors: row.errors.slice(0, 3) })) }));
    if (interval <= 0) break;
    await sleep(interval * 1000);
  } while (true);
}

if (require.main === module) main().catch(error => { console.error(error); process.exitCode = 1; });
