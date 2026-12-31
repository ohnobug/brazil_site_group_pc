import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';
import { normalize } from 'node:path/posix';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const profilesRoot = join(root, 'profiles');
const mediaRoot = join(root, 'media');
const liveCoversRoot = join(root, 'live-covers');
const PORT = Number(process.env.PORT || 8080);
const profileCache = new Map();
const htmlCache = new Map();
const htmlCacheRoot = join(root, 'cache');
const pageSize = 12;
const remoteLiveCoversBase = (process.env.LIVE_COVER_BASE_URL || '').replace(/\/+$/, '');
const remoteLiveCoverCache = new Map();
const esc = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[char]));
const slug = (value) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const text = (value) => value.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const date = (value) => new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeZone: 'America/Sao_Paulo' }).format(new Date(value));
const jsonLd = (value) => JSON.stringify(value).replace(/</g, '\\u003c');

async function profile(host) {
  const domain = host.toLowerCase().replace(/^www\./, '').split(':')[0];
  if (profileCache.has(domain)) return profileCache.get(domain);
  const key = domain.replace(/\.com\.br$/, '');
  const value = JSON.parse(await readFile(join(profilesRoot, `${key}.json`), 'utf8'));
  if (value.site.domain !== domain) throw new Error('unknown host');
  profileCache.set(domain, value);
  return value;
}

function css(p) {
  return `
:root{--dark:${p.theme.dark};--light:${p.theme.light};--accent:${p.theme.accent};--ink:${p.theme.ink};--font:${p.theme.font},system-ui,sans-serif;--radius:${p.theme.layout%3===0?'2px':p.theme.layout%3===1?'12px':'22px'}}
*{box-sizing:border-box}html{background:var(--light);color:var(--ink);font-family:var(--font);line-height:1.6}body{margin:0}a{color:inherit}img{display:block;max-width:100%}.skip{position:absolute;left:-9999px}.skip:focus{left:16px;top:16px;background:#fff;padding:10px;z-index:5}.mast{background:var(--dark);color:#fff}.mast-inner,.wrap{width:min(1180px,calc(100% - 40px));margin:auto}.mast-inner{display:grid;grid-template-columns:auto 1fr minmax(190px,290px);align-items:center;gap:30px;min-height:84px}.brand{font-weight:800;letter-spacing:-.04em;text-decoration:none;font-size:clamp(20px,2.8vw,31px)}.brand-wrap{display:inline-flex;align-items:center;gap:11px}.brand-copy{display:block}.brand-logo{flex:0 0 42px;border-radius:14px}.brand small{display:block;color:color-mix(in srgb,#fff 68%,var(--accent));font-size:10px;letter-spacing:.14em;text-transform:uppercase}.nav{display:flex;gap:20px;justify-content:center;font-size:14px}.nav a{text-decoration:none;opacity:.86}.nav a:hover,.nav a:focus-visible{opacity:1;color:var(--accent)}.search{display:flex;border:1px solid #ffffff44;border-radius:999px;overflow:hidden}.search input{min-width:0;flex:1;padding:10px 14px;border:0;background:#ffffff12;color:#fff}.search button{border:0;background:var(--accent);color:#111;padding:0 16px;font-weight:700}.edition{font-size:12px;color:color-mix(in srgb,var(--ink) 60%,transparent);padding:12px 0;border-bottom:1px solid color-mix(in srgb,var(--ink) 13%,transparent)}main{padding:30px 0 70px}.hero{display:grid;grid-template-columns:1.1fr .9fr;gap:30px;align-items:stretch}.hero-copy{background:var(--dark);color:#fff;border-radius:var(--radius);padding:clamp(28px,5vw,60px);display:flex;flex-direction:column;justify-content:center}.eyebrow{text-transform:uppercase;letter-spacing:.13em;font-size:11px;color:var(--accent);font-weight:800}.hero h1{font-size:clamp(38px,6vw,72px);line-height:1.05;letter-spacing:-.06em;margin:12px 0 18px;text-wrap:balance}.hero p{font-size:17px;color:#ffffffc4;max-width:58ch}.hero-art{width:100%;height:auto;aspect-ratio:16/10;min-height:340px;object-fit:contain;object-position:center;border-radius:var(--radius);background:var(--dark);align-self:start}.notice{border-left:4px solid var(--accent);padding:16px 20px;background:#fff;margin:26px 0}.section-head{display:flex;justify-content:space-between;gap:20px;align-items:end;margin:50px 0 16px;border-bottom:2px solid var(--dark);padding-bottom:10px}.section-head h2{margin:0;font-size:26px;letter-spacing:-.04em}.section-head a{font-size:13px;color:var(--accent);font-weight:700}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:22px}.card{background:#fff;border:1px solid color-mix(in srgb,var(--ink) 14%,transparent);border-radius:var(--radius);overflow:hidden;text-decoration:none;display:flex;flex-direction:column;min-width:0;transition:transform .18s ease,box-shadow .18s ease}.card:hover{transform:translateY(-3px);box-shadow:0 12px 25px #17213d18}.card img{aspect-ratio:16/10;width:100%;height:240px;object-fit:cover;object-position:center;background:var(--dark)}.card-copy{padding:18px}.card-copy h3{font-size:20px;line-height:1.25;margin:8px 0}.card-copy p{margin:0;color:color-mix(in srgb,var(--ink) 68%,transparent);font-size:14px}.card-copy time{font-size:11px;color:color-mix(in srgb,var(--ink) 56%,transparent)}.topic-row{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:28px}.topic{padding:20px;background:var(--dark);color:#fff;border-radius:var(--radius);text-decoration:none}.topic h3{margin:6px 0;font-size:19px}.topic p{margin:0;color:#fffbd}.topic .eyebrow{color:var(--accent)}.footer{background:var(--dark);color:#fff;padding:38px 0}.footer-inner{display:flex;justify-content:space-between;gap:30px}.footer small{color:#ffffffa8}.footer a{color:#fff}.filters{display:flex;gap:10px;margin:25px 0;flex-wrap:wrap}.filters a{padding:8px 14px;border:1px solid color-mix(in srgb,var(--ink) 20%,transparent);border-radius:999px;text-decoration:none;font-size:13px}.filters a.active{background:var(--dark);color:#fff;border-color:var(--dark)}.page-title{max-width:800px}.page-title h1{font-size:clamp(34px,5vw,62px);line-height:1.1;margin:8px 0}.article-layout{display:grid;grid-template-columns:minmax(0,800px) 260px;gap:45px;align-items:start}.article{background:#fff;padding:clamp(22px,4vw,52px);border-radius:var(--radius)}.article h1{font-size:clamp(36px,5vw,58px);line-height:1.08;letter-spacing:-.05em;margin:10px 0}.lead{font-size:19px;color:color-mix(in srgb,var(--ink) 68%,transparent)}.article-cover{width:100%;margin:28px 0;border-radius:var(--radius)}.prose{font-size:17px}.prose h2{font-size:29px;line-height:1.2;margin-top:36px}.prose li{margin:8px 0}.aside{position:sticky;top:20px;border-top:3px solid var(--dark)}.aside a{display:block;text-decoration:none;padding:14px 0;border-bottom:1px solid color-mix(in srgb,var(--ink) 18%,transparent);font-size:14px}.aside small{display:block;color:var(--accent);font-weight:800}.crumb{font-size:13px;color:color-mix(in srgb,var(--ink) 65%,transparent);margin-bottom:20px}.empty{padding:70px 0}.error{max-width:640px;margin:auto;text-align:center}.legal{max-width:800px;background:#fff;padding:35px;border-radius:var(--radius)}.site-label{display:inline-flex;align-items:center;gap:8px;padding:5px 9px;background:color-mix(in srgb,var(--accent) 16%,transparent);border-radius:999px;font-size:11px;font-weight:800;color:var(--ink)}
 .pagination{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;margin:34px 0 8px}.pagination a,.pagination span{min-width:38px;padding:8px 12px;border:1px solid color-mix(in srgb,var(--ink) 18%,transparent);border-radius:999px;text-align:center;text-decoration:none;font-size:13px}.pagination a:hover,.pagination a:focus-visible,.pagination .current{background:var(--dark);color:#fff;border-color:var(--dark)}.pagination .disabled{opacity:.45;pointer-events:none}
@media(max-width:800px){.mast-inner{grid-template-columns:1fr auto;gap:14px;padding:17px 0}.nav{grid-column:1/-1;justify-content:flex-start;overflow:auto;white-space:nowrap;order:3}.search{grid-column:1/-1;order:4}.hero{grid-template-columns:1fr}.hero-art{min-height:240px}.grid{grid-template-columns:repeat(2,minmax(0,1fr))}.article-layout{grid-template-columns:1fr}.aside{position:static;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 20px}.aside .eyebrow{grid-column:1/-1}.topic-row{grid-template-columns:1fr}}
@media(max-width:520px){.mast-inner,.wrap{width:min(100% - 28px,1180px)}main{padding-top:20px}.grid{grid-template-columns:1fr}.hero h1{font-size:42px}.hero-copy{padding:28px 22px}.section-head{margin-top:38px}.footer-inner{display:block}.footer nav{margin-top:20px}.article{padding:20px 16px}.article h1{font-size:37px}.prose{font-size:16px}.aside{grid-template-columns:1fr}.topic-row{gap:10px}}
@media(prefers-reduced-motion:reduce){.card{transition:none}}
`;
}

function logoMark(p) {
  const logo = p.logo || { variant: 'reels', short: 'SL' };
  const accent = p.theme.accent;
  const light = '#ffffff';
  const dark = p.theme.dark;
  const shapes = {
    reels: `<rect x="9" y="8" width="8" height="28" rx="4" fill="${accent}"/><rect x="21" y="13" width="8" height="23" rx="4" fill="${light}" opacity=".9"/><rect x="33" y="5" width="8" height="31" rx="4" fill="${accent}"/><circle cx="13" cy="13" r="2" fill="${dark}"/><circle cx="25" cy="18" r="2" fill="${dark}"/><circle cx="37" cy="10" r="2" fill="${dark}"/>`,
    sun: `<circle cx="25" cy="25" r="10" fill="${accent}"/><path d="M25 4v7M25 39v7M4 25h7M39 25h7M10 10l5 5M35 35l5 5M40 10l-5 5M15 35l-5 5" stroke="${light}" stroke-width="4" stroke-linecap="round"/>`,
    compass: `<path d="M25 4 42 25 25 46 8 25Z" fill="${accent}"/><path d="m31 18-5 13-13 5 5-13Z" fill="${light}"/><circle cx="25" cy="25" r="3" fill="${dark}"/>`,
    cards: `<rect x="8" y="12" width="23" height="30" rx="4" fill="${light}" transform="rotate(-12 8 12)"/><rect x="20" y="7" width="23" height="30" rx="4" fill="${accent}" transform="rotate(12 20 7)"/><path d="m31 16 2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1Z" fill="${dark}"/>`,
    crown: `<path d="m6 14 10 8 9-15 9 15 10-8-4 29H10Z" fill="${accent}"/><path d="M11 35h28" stroke="${light}" stroke-width="4" stroke-linecap="round"/><circle cx="6" cy="14" r="3" fill="${light}"/><circle cx="25" cy="7" r="3" fill="${light}"/><circle cx="44" cy="14" r="3" fill="${light}"/>`,
    target: `<circle cx="25" cy="25" r="20" fill="${accent}"/><circle cx="25" cy="25" r="12" fill="none" stroke="${light}" stroke-width="4"/><circle cx="25" cy="25" r="4" fill="${dark}"/><path d="M25 3v8M25 39v8M3 25h8M39 25h8" stroke="${light}" stroke-width="3"/>`,
    bolt: `<path d="M29 3 8 28h14l-3 19 22-27H27Z" fill="${accent}"/><path d="M27 10 16 25h10l-2 8 11-14H26Z" fill="${light}" opacity=".9"/>`,
    grid: `<rect x="7" y="7" width="16" height="16" rx="3" fill="${accent}"/><rect x="27" y="7" width="16" height="16" rx="3" fill="${light}" opacity=".9"/><rect x="7" y="27" width="16" height="16" rx="3" fill="${light}" opacity=".9"/><rect x="27" y="27" width="16" height="16" rx="3" fill="${accent}"/>`,
    orbit: `<circle cx="25" cy="25" r="8" fill="${accent}"/><ellipse cx="25" cy="25" rx="20" ry="9" fill="none" stroke="${light}" stroke-width="4" transform="rotate(-25 25 25)"/><circle cx="42" cy="14" r="4" fill="${accent}"/>`,
    star: `<path d="m25 4 6 14 15 1-12 10 4 15-13-8-13 8 4-15L4 19l15-1Z" fill="${accent}"/><circle cx="25" cy="25" r="4" fill="${light}"/>`,
    dice: `<rect x="7" y="7" width="36" height="36" rx="9" fill="${accent}"/><circle cx="17" cy="17" r="3" fill="${dark}"/><circle cx="33" cy="17" r="3" fill="${dark}"/><circle cx="25" cy="25" r="3" fill="${dark}"/><circle cx="17" cy="33" r="3" fill="${dark}"/><circle cx="33" cy="33" r="3" fill="${dark}"/>`,
    clover: `<circle cx="25" cy="15" r="10" fill="${accent}"/><circle cx="15" cy="27" r="10" fill="${accent}"/><circle cx="35" cy="27" r="10" fill="${accent}"/><path d="M25 27v17" stroke="${light}" stroke-width="4" stroke-linecap="round"/><circle cx="25" cy="25" r="4" fill="${dark}"/>`,
    wave: `<path d="M4 29c8-18 16 18 24 0s16 18 24 0" fill="none" stroke="${accent}" stroke-width="7" stroke-linecap="round"/><path d="M4 17c8-18 16 18 24 0s16 18 24 0" fill="none" stroke="${light}" stroke-width="4" stroke-linecap="round" opacity=".85"/>`,
    medal: `<circle cx="25" cy="24" r="16" fill="${accent}"/><path d="M17 5h16l-4 13h-8Z" fill="${light}" opacity=".9"/><path d="m25 14 3 7 7 1-5 5 2 7-7-4-7 4 2-7-5-5 7-1Z" fill="${dark}"/>`,
    hex: `<path d="m25 4 18 10v22L25 46 7 36V14Z" fill="${accent}"/><path d="m25 12 11 6v14l-11 6-11-6V18Z" fill="none" stroke="${light}" stroke-width="4"/><circle cx="25" cy="25" r="4" fill="${light}"/>`,
    ring: `<circle cx="25" cy="25" r="18" fill="none" stroke="${accent}" stroke-width="8"/><path d="m25 7 7 18-7 18-7-18Z" fill="${light}" opacity=".9"/>`,
    tile: `<path d="m25 5 20 20-20 20L5 25Z" fill="${accent}"/><path d="m25 13 12 12-12 12-12-12Z" fill="${dark}"/><circle cx="25" cy="25" r="5" fill="${light}"/>`,
    flag: `<path d="M12 44V6" stroke="${light}" stroke-width="4" stroke-linecap="round"/><path d="M14 8h28l-8 9 8 9H14Z" fill="${accent}"/><circle cx="21" cy="17" r="3" fill="${dark}"/>`,
    knot: `<path d="M11 15c8-11 20 5 28 0M11 35c8 11 20-5 28 0M15 11c-11 8 5 20 0 28M35 11c11 8-5 20 0 28" fill="none" stroke="${accent}" stroke-width="5" stroke-linecap="round"/><circle cx="25" cy="25" r="5" fill="${light}"/>`,
    prism: `<path d="M25 4 44 15v20L25 46 6 35V15Z" fill="${accent}"/><path d="M25 4v42M6 15l38 20M44 15 6 35" stroke="${light}" stroke-width="3" opacity=".85"/><circle cx="25" cy="25" r="4" fill="${dark}"/>`,
  };
  return `<svg class="brand-logo" viewBox="0 0 50 50" width="42" height="42" aria-hidden="true" focusable="false"><rect width="50" height="50" rx="14" fill="${dark}"/>${shapes[logo.variant] || shapes.reels}</svg>`;
}

function brand(p) {
  const s = p.site;
  return `<span class="brand-wrap">${logoMark(p)}<span class="brand-copy"><small>${esc(p.theme.section)}</small>${esc(s.name)}</span></span>`;
}

function layout(p, title, description, body, canonical, type = 'website') {
  const s = p.site;
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(description.slice(0, 158))}"><meta name="robots" content="index,follow"><link rel="canonical" href="${esc(canonical)}"><meta name="theme-color" content="${p.theme.dark}"><style>${css(p)}</style><script type="application/ld+json">${jsonLd({'@context':'https://schema.org','@type':type,name:title,description,inLanguage:'pt-BR',url:canonical,publisher:{'@type':'Organization',name:s.name}})}</script></head><body><a class="skip" href="#conteudo">Pular para o conteúdo</a><header class="mast"><div class="mast-inner"><a class="brand" href="/" aria-label="${esc(s.name)}">${brand(p)}</a><nav class="nav" aria-label="Navegação principal"><a href="/">Início</a><a href="/noticias">Notícias</a><a href="/guias">Guias</a><a href="/avaliacoes">Avaliações</a><a href="/sobre">Sobre</a></nav><form class="search" action="/buscar" method="get"><input name="q" aria-label="Buscar no portal" placeholder="Buscar um assunto"><button>Buscar</button></form></div></header><div class="wrap"><div class="edition">Publicação independente em português do Brasil · conteúdo informativo para adultos</div><main id="conteudo">${body}</main></div><footer class="footer"><div class="wrap footer-inner"><div><a class="brand" href="/" aria-label="${esc(s.name)}">${brand(p)}</a><p><small>${esc(s.description)}</small></p></div><nav aria-label="Links institucionais"><a href="/sobre">Sobre</a> · <a href="/privacidade">Privacidade</a> · <a href="/termos">Termos</a></nav></div></footer></body></html>`;
}

function articleCard(article, siteCover = '') {
  const cover = siteCover || article.cover;
  return `<a class="card" href="/artigo/${esc(article.slug)}"><img src="${esc(cover)}" alt="${esc(article.title)}" width="960" height="600" loading="lazy"><div class="card-copy"><time datetime="${esc(article.publishedAt)}">${date(article.publishedAt)}</time><h3>${esc(article.title)}</h3><p>${esc(article.summary)}</p></div></a>`;
}

function pageLink(path, query, page) {
  const params = new URLSearchParams(query);
  params.set('page', String(page));
  return `${path}?${params.toString()}`;
}

function pagination(path, query, page, totalPages) {
  if (totalPages <= 1) return '';
  const links = [];
  links.push(`<a class="${page <= 1 ? 'disabled' : ''}" href="${pageLink(path, query, Math.max(1, page - 1))}" aria-label="Página anterior">‹</a>`);
  for (let index = 1; index <= totalPages; index += 1) {
    links.push(index === page
      ? `<span class="current" aria-current="page">${index}</span>`
      : `<a href="${pageLink(path, query, index)}">${index}</a>`);
  }
  links.push(`<a class="${page >= totalPages ? 'disabled' : ''}" href="${pageLink(path, query, Math.min(totalPages, page + 1))}" aria-label="Próxima página">›</a>`);
  return `<nav class="pagination" aria-label="Paginação">${links.join('')}</nav>`;
}

function render(p, path, query) {
  const s = p.site;
  const articles = p.articles;
  const canonical = `https://${s.domain}${path}`;
  if (path === '/robots.txt') return { type: 'text/plain; charset=utf-8', body: `User-agent: *\nAllow: /\nDisallow: /buscar\nSitemap: https://${s.domain}/sitemap.xml\n` };
  if (path === '/sitemap.xml') {
    const listUrls = ['/noticias', '/guias', '/avaliacoes'].flatMap((listPath) => {
      const count = listPath === '/avaliacoes'
        ? articles.filter((a) => a.category === 'Avaliações').length
        : listPath === '/guias'
          ? articles.filter((a) => ['Guias', 'Conhecimento', 'Mecânicas', 'Responsabilidade'].includes(a.category)).length
          : articles.length;
      return Array.from({ length: Math.max(1, Math.ceil(count / pageSize)) }, (_, index) => index === 0 ? listPath : `${listPath}?page=${index + 1}`);
    });
    const items = ['/', ...listUrls, '/sobre', '/privacidade', '/termos', ...articles.map((a) => `/artigo/${a.slug}`)];
    return { type: 'application/xml; charset=utf-8', body: `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${items.map((item) => `<url><loc>https://${s.domain}${item.includes('?') ? `${item.slice(0, item.indexOf('?'))}${item.slice(item.indexOf('?'))}` : item}</loc></url>`).join('')}</urlset>` };
  }
  if (path === '/') {
    const lead = articles[0];
    const liveCover = s.cover?.startsWith('/live-covers/') ? s.cover.slice('/live-covers/'.length) : '';
    const captureMode = query.get('capture') === '1';
    const heroCover = !captureMode && liveCover && (remoteLiveCoversBase || existsSync(join(liveCoversRoot, liveCover))) ? s.cover : lead.cover;
    const cardCover = captureMode ? '' : heroCover;
    const body = `<section class="hero"><div class="hero-copy"><span class="eyebrow">${esc(p.theme.section)}</span><h1>Slots explicados com contexto e clareza</h1><p>${esc(s.description)}</p><a class="site-label" href="/artigo/${esc(lead.slug)}">Ler a análise em destaque →</a></div><img class="hero-art" src="${heroCover}" alt="${esc(lead.title)}" width="960" height="600"></section><div class="notice"><strong>Nota editorial</strong><br>Este portal é independente. As páginas descrevem mecânicas e termos de jogos para fins informativos. Não oferecemos apostas, depósitos ou saques.</div><div class="section-head"><h2>Leituras recentes</h2><a href="/noticias">Ver todas →</a></div><section class="grid">${articles.slice(0, 6).map((article) => articleCard(article, cardCover)).join('')}</section><div class="section-head"><h2>Comece por um tema</h2><a href="/guias">Explorar guias →</a></div><section class="topic-row">${['Mecânicas e símbolos','Conhecimento','Responsabilidade'].map((name, i) => `<a class="topic" href="/guias?tema=${encodeURIComponent(name)}"><span class="eyebrow">0${i + 1}</span><h3>${name}</h3><p>Termos e perguntas para uma leitura mais cuidadosa.</p></a>`).join('')}</section>`;
    return { body: layout(p, `${s.name} · Slots, guias e avaliações`, s.description, body, canonical, 'WebSite') };
  }
  if (path === '/noticias' || path === '/guias' || path === '/avaliacoes' || path === '/buscar') {
    const q = query.get('q')?.trim().toLowerCase() || '';
    const requestedPage = Number.parseInt(query.get('page') || '1', 10);
    let items = articles;
    if (path === '/avaliacoes') items = items.filter((a) => a.category === 'Avaliações');
    if (path === '/guias') items = items.filter((a) => ['Guias', 'Conhecimento', 'Mecânicas', 'Responsabilidade'].includes(a.category));
    const topic = query.get('tema')?.trim().toLowerCase() || '';
    if (topic && path === '/guias') items = items.filter((a) => `${a.category} ${a.title} ${a.summary}`.toLowerCase().includes(topic));
    if (q) items = items.filter((a) => `${a.title} ${a.summary} ${a.category}`.toLowerCase().includes(q));
    const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
    const page = Number.isFinite(requestedPage) ? Math.min(totalPages, Math.max(1, requestedPage)) : 1;
    const visibleItems = items.slice((page - 1) * pageSize, page * pageSize);
    const heading = path === '/noticias' ? 'Notícias e contexto' : path === '/avaliacoes' ? 'Avaliações editoriais' : path === '/buscar' ? `Resultados para “${q || 'todos os assuntos'}”` : 'Guias para entender slots';
    const canonicalUrl = page > 1 || topic || q ? `https://${s.domain}${path}?${new URLSearchParams(query).toString()}` : canonical;
    const liveCover = s.cover?.startsWith('/live-covers/') ? s.cover : '';
    const body = `<header class="page-title"><span class="eyebrow">${esc(p.theme.section)}</span><h1>${heading}</h1><p>Leituras em português do Brasil sobre mecânicas, fichas técnicas, vocabulário e responsabilidade.</p></header><div class="filters"><a class="active" href="${path}">Todos</a><a href="/guias?tema=Mecânicas">Mecânicas</a><a href="/guias?tema=Conhecimento">Conhecimento</a><a href="/avaliacoes">Avaliações</a></div><section class="grid">${visibleItems.map((article) => articleCard(article, liveCover && (remoteLiveCoversBase || existsSync(join(liveCoversRoot, liveCover.slice('/live-covers/'.length)))) ? liveCover : '')).join('')}</section>${pagination(path, query, page, totalPages)}`;
    return { body: layout(p, `${heading} · ${s.name}`, s.description, body, canonicalUrl) };
  }
  if (path.startsWith('/artigo/')) {
    const article = articles.find((item) => item.slug === path.slice('/artigo/'.length));
    if (!article) return null;
    const related = articles.filter((item) => item.slug !== article.slug && item.category === article.category).slice(0, 3);
    const body = `<div class="article-layout"><article class="article"><div class="crumb"><a href="/">Início</a> / <a href="/noticias">Publicações</a> / ${esc(article.category)}</div><span class="eyebrow">${esc(article.category)}</span><h1>${esc(article.title)}</h1><p class="lead">${esc(article.summary)}</p><p><small>Equipe editorial · atualizado em ${date(article.publishedAt)}</small></p><img class="article-cover" src="${article.cover}" alt="${esc(article.title)}" width="960" height="600"> <div class="prose">${article.body}</div><p class="notice"><strong>Importante</strong><br>Resultados de jogos dependem de aleatoriedade e não podem ser previstos por esta publicação. Consulte as regras exibidas pelo serviço responsável e mantenha hábitos responsáveis.</p></article><aside class="aside"><span class="eyebrow">Continue lendo</span>${related.map((item) => `<a href="/artigo/${item.slug}"><small>${esc(item.category)}</small>${esc(item.title)}</a>`).join('')}</aside></div>`;
    return { body: layout(p, `${article.title} · ${s.name}`, article.summary, body, canonical, 'Article') };
  }
  if (path === '/sobre' || path === '/privacidade' || path === '/termos') {
    const title = path === '/sobre' ? `Sobre ${s.name}` : path === '/privacidade' ? 'Privacidade' : 'Termos de uso';
    const body = `<article class="legal"><span class="eyebrow">${esc(s.name)}</span><h1>${title}</h1>${path === '/sobre' ? `<p>${esc(s.description)}</p><h2>Como trabalhamos</h2><p>Somos uma publicação independente. As fichas e análises organizam vocabulário, mecânicas e contexto para facilitar a leitura de jogos de slot. Não representamos estúdios, operadores ou marcas de terceiros.</p><h2>Escopo editorial</h2><p>As páginas podem ser atualizadas quando uma ficha pública muda. Quando uma informação não pode ser confirmada, ela é apresentada como contexto ou fica fora da publicação.</p>` : path === '/privacidade' ? `<p>Você pode ler o conteúdo sem criar uma conta. Registros técnicos e estatísticas de acesso podem ser processados para segurança, desempenho e melhoria editorial. Consulte as configurações do seu navegador para controlar preferências.</p>` : `<p>O conteúdo tem finalidade informativa. Não oferece apostas, depósitos, saques ou garantia de resultado. Regras, disponibilidade e informações de serviços externos devem ser verificadas diretamente nas páginas responsáveis.</p>`}</article>`;
    return { body: layout(p, `${title} · ${s.name}`, s.description, body, canonical) };
  }
  return null;
}

function cacheKey(p, path, query) {
  return createHash('sha1').update(`${p.site.domain}|${path}|${query.toString()}`).digest('hex');
}

async function renderCached(p, path, query) {
  const key = cacheKey(p, path, query);
  const liveHome = path === '/' && p.site.cover?.startsWith('/live-covers/');
  if (liveHome) return render(p, path, query);
  if (htmlCache.has(key)) return htmlCache.get(key);
  const cacheFile = join(htmlCacheRoot, p.site.domain, `${key}.html`);
  try {
    const body = await readFile(cacheFile, 'utf8');
    const result = { body };
    htmlCache.set(key, result);
    return result;
  } catch {}
  const result = render(p, path, query);
  if (result?.body && (!result.type || result.type.startsWith('text/html'))) {
    await mkdir(join(htmlCacheRoot, p.site.domain), { recursive: true });
    await writeFile(cacheFile, result.body, 'utf8');
  }
  htmlCache.set(key, result);
  return result;
}

async function warmCache() {
  const paths = new Set(['/','/noticias','/guias','/avaliacoes','/sobre','/privacidade','/termos','/robots.txt','/sitemap.xml']);
  for (const p of profileCache.values()) {
    for (const path of ['/noticias', '/guias', '/avaliacoes']) {
      const count = path === '/avaliacoes'
        ? p.articles.filter((a) => a.category === 'Avaliações').length
        : path === '/guias'
          ? p.articles.filter((a) => ['Guias', 'Conhecimento', 'Mecânicas', 'Responsabilidade'].includes(a.category)).length
          : p.articles.length;
      for (let page = 1; page <= Math.max(1, Math.ceil(count / pageSize)); page += 1) paths.add(`${path}?page=${page}`);
    }
    for (const article of p.articles) paths.add(`/artigo/${article.slug}`);
    for (const value of paths) {
      const separator = value.indexOf('?');
      const path = separator === -1 ? value : value.slice(0, separator);
      const query = separator === -1 ? new URLSearchParams() : new URLSearchParams(value.slice(separator + 1));
      await renderCached(p, path, query);
    }
  }
  console.log(`HTML cache warmed for ${profileCache.size} sites`);
}

const server = createServer(async (request, response) => {
  try {
    const p = await profile(request.headers.host || '');
    const url = new URL(request.url || '/', `http://${request.headers.host || p.site.domain}`);
    const path = normalize(url.pathname);
    if (path.startsWith('/live-covers/')) {
      const name = path.slice('/live-covers/'.length);
      if (!name || name.includes('..') || name.includes('/')) throw new Error('bad live cover path');
      let body = remoteLiveCoverCache.get(name)?.expiresAt > Date.now() ? remoteLiveCoverCache.get(name).body : null;
      if (!body && remoteLiveCoversBase) {
        const upstream = await fetch(`${remoteLiveCoversBase}/${encodeURIComponent(name)}`, { cache: 'no-store' });
        if (!upstream.ok) throw new Error('live cover unavailable');
        body = Buffer.from(await upstream.arrayBuffer());
        remoteLiveCoverCache.set(name, { body, expiresAt: Date.now() + 300000 });
      }
      if (!body) {
        const file = normalize(join(liveCoversRoot, name));
        if (!file.startsWith(liveCoversRoot) || relative(liveCoversRoot, file).startsWith('..')) throw new Error('bad live cover path');
        body = await readFile(file);
      }
      response.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=300', 'X-Content-Type-Options': 'nosniff' });
      return response.end(body);
    }
    if (path.startsWith('/media/')) {
      const file = normalize(join(mediaRoot, path.slice('/media/'.length)));
      if (!file.startsWith(mediaRoot) || relative(mediaRoot, file).startsWith('..')) throw new Error('bad media path');
      const body = await readFile(file);
      const extension = file.slice(file.lastIndexOf('.')).toLowerCase(); const mediaTypes = { '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif' }; response.writeHead(200, { 'Content-Type': mediaTypes[extension] || 'application/octet-stream', 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' });
      return response.end(body);
    }
    const result = request.method === 'GET' ? await renderCached(p, path, url.searchParams) : render(p, path, url.searchParams);
    if (!result) { response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return response.end('Página não encontrada'); }
    response.writeHead(200, { 'Content-Type': result.type || 'text/html; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' });
    response.end(result.body);
  } catch { response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); response.end('Página não encontrada'); }
});
server.listen(PORT, '0.0.0.0', async () => {
  console.log(`slots-news-20 listening on ${PORT}`);
  for (const domain of [
    'girodoslots777.com.br','slotbrasil777.com.br','rodadas777.com.br','jogatina777.com.br','premios777.com.br',
    'cassinobr777.com.br','jackpotbr777.com.br','maquinas777.com.br','girorapido777.com.br','jogomestre777.com.br',
    'slotmania777.com.br','sortebrasil777.com.br','jogofeliz777.com.br','giropremiado777.com.br','arena777.com.br',
    'placar777.com.br','roletabr777.com.br','mundoslot777.com.br','jogobr777.com.br','premioalto777.com.br'
  ]) {
    try { await profile(domain); } catch (error) { console.error(`profile load failed for ${domain}`, error.message); }
  }
  warmCache().catch((error) => console.error('HTML cache warm failed', error));
});
