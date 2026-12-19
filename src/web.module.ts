import { Controller, Get, Module, Param, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { ContentService } from './content.service';
import catalog from './generated/catalog.json';
import { managedCars } from './managed-catalogs';
import type { PublicContent } from '../shared/types/content';
import { descriptionText, robotsTxt } from './seo';
import { localAssetPath, marketFor } from './market';

export const isAutomotive = (data: PublicContent) => data.site.domain === 'brasilgiro.com';
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const query = (req: Request, key: string) => typeof req.query[key] === 'string' ? String(req.query[key]).slice(0, 200) : '';
const xml = (s: string) => s.replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]!));

@Controller()
class WebController {
  constructor(private readonly content: ContentService) {}

  private async model(req: Request) {
    const data = await this.content.read(req.headers.host || '');
    const automotive = isAutomotive(data);
    const market = marketFor(data.site.language, data.site.domain);
    const imageForArticle = (article: { image?: string; imageUrl?: string } | undefined) => localAssetPath(article?.image || article?.imageUrl);
    return { ...data, automotive, market, fallbackImage: '/images/editorial-fallback.svg', imageForArticle, catalog: { ...catalog, cars: [...managedCars(data), ...catalog.cars] }, title: automotive ? 'BrasilGiro — carros, lançamentos, avaliações e notícias' : data.site.name,
      description: descriptionText(automotive ? 'Seu próximo carro começa aqui. Notícias, lançamentos, avaliações, fotos e novidades do mundo automotivo em português.' : data.site.description || `Publicações e novas descobertas no ${data.site.name}. ${market.homeDescription}`),
      noindex: req.path === '/buscar' || !!Object.keys(req.query).find(k => ['q','categoria','marca','tipo','eletrico'].includes(k)) || (!automotive && req.path === '/' && !data.articles.length),
      canonical: `https://${data.site.domain}${req.path}`, pathname: req.path, q: query(req, 'q'), category: query(req, 'categoria'), brand: query(req, 'marca'), type: query(req, 'tipo'), electric: query(req, 'eletrico'),
      active: 'Início', articles: data.articles, editorials: automotive ? catalog.editorials : [],
      date: (value: string) => { const d = new Date(value); return Number.isNaN(+d) ? '' : new Intl.DateTimeFormat(data.site.language || 'pt-BR', { dateStyle: 'long', timeZone: 'America/Sao_Paulo' }).format(d); },
      json: (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c'),
    };
  }

  @Get('healthz') health() { return { ok: true, renderer: 'nestjs-ssr' }; }
  @Get('api/content') async api(@Req() req: Request) { return this.content.read(req.headers.host || ''); }

  @Get() async home(@Req() req: Request, @Res() res: Response) {
    const m = await this.model(req);
    if (m.category) m.articles = m.articles.filter(a => a.categoryId === m.category);
    return res.render(m.automotive ? 'home' : 'generic', m);
  }

  @Get('carros') async cars(@Req() req: Request, @Res() res: Response) {
    const m = await this.model(req);
    if (!m.automotive) return this.notFound(res, m);
    const cars = m.catalog.cars.filter(car => (!m.q || normalize(car.name + ' ' + car.brand).includes(normalize(m.q))) && (!m.brand || car.brand === m.brand) && (!m.type || car.type === m.type) && (!m.electric || car.electric));
    return res.render('catalog', { ...m, title: 'Encontrar carros · BrasilGiro', active: 'Carros', cars, selected: undefined });
  }

  @Get('carros/:id') async car(@Req() req: Request, @Param('id') id: string, @Res() res: Response) {
    const m = await this.model(req);
    const selected = m.automotive && m.catalog.cars.find(car => car.id === id);
    if (!selected) return this.notFound(res, m);
    return res.render('catalog', { ...m, title: `${selected.name} · BrasilGiro`, active: 'Carros', cars: [], selected });
  }

  @Get(['buscar', 'noticias', 'videos', 'fotos']) async browse(@Req() req: Request, @Res() res: Response) {
    const m = await this.model(req);
    const has = (text: string) => !m.q || normalize(text).includes(normalize(m.q));
    const editorials = m.editorials.filter(a => has(a.title + ' ' + a.summary) && (!m.category || a.category === m.category));
    const articles = m.articles.filter(a => has(a.title + ' ' + a.summary) && (!m.category || a.categoryId === m.category));
    const active = req.path === '/videos' ? 'Vídeos' : req.path === '/fotos' ? 'Fotos' : req.path === '/buscar' ? 'Busca' : 'Notícias';
    const cars = m.automotive && m.q ? m.catalog.cars.filter(car => has(car.name + ' ' + car.brand)) : [];
    return res.render('browse', { ...m, active, title: `${active} · ${m.site.name}`, editorials, articles, cars });
  }

  @Get('articles/:slug') async article(@Req() req: Request, @Param('slug') slug: string, @Res() res: Response) {
    const m = await this.model(req);
    const published = m.articles.find(a => a.slug === slug);
    const editorial = m.editorials.find(a => a.slug === slug);
    const article = published || editorial;
    if (!article) return this.notFound(res, m);
    const categoryName = published ? m.categories.find(c => c.id === published.categoryId)?.name : editorial?.category;
    return res.render('article', { ...m, title: `${article.title} · ${m.site.name}`, description: descriptionText(article.summary), article, categoryName, sourceUrl: editorial && !published ? editorial.sourceUrl : '', image: m.imageForArticle(article) });
  }

  @Get(['sobre', 'privacidade']) async info(@Req() req: Request, @Res() res: Response) {
    const m = await this.model(req);
    return res.render('info', { ...m, title: `${req.path === '/sobre' ? 'Sobre' : 'Privacidade'} · ${m.site.name}` });
  }

  @Get('robots.txt') async robots(@Req() req: Request, @Res() res: Response) {
    const m = await this.model(req);
    return res.type('text/plain').send(robotsTxt(m.site.domain));
  }

  @Get('sitemap.xml') async sitemap(@Req() req: Request, @Res() res: Response) {
    const m = await this.model(req);
    const paths = [...(m.automotive || m.articles.length ? ['/'] : []), '/sobre', '/privacidade', ...(m.automotive ? ['/carros','/noticias','/fotos'] : []), ...m.articles.map(a => '/articles/' + encodeURIComponent(a.slug)), ...m.editorials.map(a => '/articles/' + a.slug), ...(m.automotive ? m.catalog.cars.map(c => '/carros/' + c.id) : [])];
    return res.type('application/xml').send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + [...new Set(paths)].map(p => `<url><loc>${xml('https://' + m.site.domain + p)}</loc></url>`).join('') + '</urlset>');
  }

  private notFound(res: Response, model: object) { return res.status(404).render('error', { ...model, noindex:true, title: 'Página não encontrada', message: 'A página que você procura não está disponível.' }); }
}

@Module({ controllers: [WebController], providers: [ContentService] })
export class AppModule {}
