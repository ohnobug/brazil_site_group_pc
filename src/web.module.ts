import { Controller, Get, Module, Param, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { ContentService } from './content.service';
import catalog from './generated/catalog.json';
import modelMedia from './generated/brasilgiro-media.json';
import { managedCars } from './managed-catalogs';
import { mergeAutomotiveCars, type AutomotiveCar } from './automotive-catalog';
import type { PublicContent } from '../shared/types/content';
import { clipTitle, descriptionText, robotsTxt } from './seo';
import { articleCover, automotiveCategories, automotiveStories, filterStories, paginateAuto } from './brasilgiro';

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
    const stories = automotive ? automotiveStories(data.articles, catalog.editorials, data.categories) : [];
    const page = ['/carros','/noticias','/videos','/fotos'].includes(req.path) ? paginateAuto([], req.query.pagina).page : 1;
    const cars:AutomotiveCar[]=automotive ? mergeAutomotiveCars(managedCars(data),catalog.cars,data.managedCarCatalog) : [...managedCars(data), ...catalog.cars];
    return { ...data, automotive, catalog: { ...catalog, cars }, title: automotive ? 'BrasilGiro — carros, lançamentos, avaliações e notícias' : data.site.name,
      description: descriptionText(automotive ? 'Seu próximo carro começa aqui. Notícias, lançamentos, avaliações, fotos e novidades do mundo automotivo em português.' : data.site.description || `Publicações e novas descobertas no ${data.site.name}. Explore os conteúdos do portal em português.`),
      noindex: req.path === '/buscar' || !!Object.keys(req.query).find(k => ['q','categoria','marca','tipo','eletrico'].includes(k)) || (!automotive && req.path === '/' && !data.articles.length),
      canonical: `https://${data.site.domain}${req.path}${page>1?'?pagina='+page:''}`, pathname: req.path, q: query(req, 'q'), category: query(req, 'categoria'), brand: query(req, 'marca'), type: query(req, 'tipo'), electric: query(req, 'eletrico'),
      active: 'Início', articles: automotive ? data.articles.map(a => ({ ...a, image: articleCover(a), category: data.categories.find(c => c.id === a.categoryId)?.name || 'Notícias' })) : data.articles, editorials: automotive ? catalog.editorials : [],
      stories, automotiveCategories, pageHref: (page: number) => { const params = new URLSearchParams(); for (const key of ['q','categoria','marca','tipo','eletrico']) { const value = query(req, key); if (value) params.set(key, value); } if (page > 1) params.set('pagina', String(page)); return req.path + (params.size ? '?' + params.toString() : ''); },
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
    const pagination = paginateAuto(cars, req.query.pagina,24);
    if (pagination.page > pagination.pages) return this.notFound(res, m);
    return res.render('brasilgiro/catalog', { ...m, title: 'Encontrar carros · BrasilGiro', active: 'Carros', cars: pagination.items, pagination });
  }

  @Get('carros/:id') async car(@Req() req: Request, @Param('id') id: string, @Res() res: Response) {
    const m = await this.model(req);
    const selected = m.automotive && m.catalog.cars.find(car => car.id === id || car.managedId === id);
    if (!selected) return this.notFound(res, m);
    if(selected.id!==id)return res.redirect(301,'/carros/'+selected.id);
    const detailImage = 'managed' in selected ? selected.image : modelMedia[selected.id as keyof typeof modelMedia]?.image || selected.image;
    const parameterId='managedId' in selected&&typeof selected.managedId==='string'?selected.managedId:selected.id;
    const parameters='sourceModelId' in selected&&selected.sourceModelId?await this.content.vehicleParameters(req.headers.host||'',parameterId):{items:[]};
    const specification=parameters.items.find(row=>String(row.id)===query(req,'versao'))||parameters.items[0];
    const gallery=await this.content.vehicleGallery(req.headers.host||'',parameterId,{preview:true,pageSize:8});
    return res.render('brasilgiro/model', { ...m, title: `${selected.name} · BrasilGiro`, active: 'Carros', selected, detailImage, parameters, specification, gallery, relatedCars: m.catalog.cars.filter(c => c.id !== selected.id && (c.brand === selected.brand || c.type === selected.type)).slice(0,4) });
  }

  @Get(['buscar', 'noticias', 'videos', 'fotos']) async browse(@Req() req: Request, @Res() res: Response) {
    const m = await this.model(req);
    const has = (text: string) => !m.q || normalize(text).includes(normalize(m.q));
    const editorials = m.editorials.filter(a => has(a.title + ' ' + a.summary) && (!m.category || a.category === m.category));
    const articles = m.articles.filter(a => has(a.title + ' ' + a.summary) && (!m.category || a.categoryId === m.category));
    const active = req.path === '/videos' ? 'Vídeos' : req.path === '/fotos' ? 'Fotos' : req.path === '/buscar' ? 'Busca' : 'Notícias';
    const cars = m.automotive && m.q ? m.catalog.cars.filter(car => has(car.name + ' ' + car.brand)) : [];
    if (m.automotive) {
      const filtered = filterStories(m.stories, m.q, m.category, m.categories);
      const selectedStories = req.path === '/videos' ? filtered.filter(a => a.kind === 'video' || /^https?:\/\/pcauto\.pcvideo\.com\.cn\//i.test(a.sourceUrl)) : req.path === '/fotos' ? filtered.filter(a => a.kind === 'photo') : filtered.filter(a => req.path === '/buscar' || a.kind === 'news');
      const pagination = paginateAuto(selectedStories, req.query.pagina);
      if (pagination.page > pagination.pages) return this.notFound(res, m);
      const galleryCars = m.catalog.cars.filter(car => has(car.name + ' ' + car.brand) && (!m.brand || car.brand === m.brand) && (!m.type || car.type === m.type) && (!m.electric || car.electric));
      return res.render(req.path === '/videos' ? 'brasilgiro/videos' : req.path === '/fotos' ? 'brasilgiro/photos' : 'brasilgiro/news', { ...m, active, title: `${active} · BrasilGiro`, items: pagination.items, pagination, cars, galleryCars });
    }
    return res.render('browse', { ...m, active, title: `${active} · ${m.site.name}`, editorials, articles, cars });
  }

  @Get('fotos/:id') async gallery(@Req() req: Request, @Param('id') id: string, @Res() res: Response) {
    const m = await this.model(req);
    const selected = m.automotive && m.catalog.cars.find(car => car.id === id || car.managedId === id);
    if (!selected || !selected.image) return this.notFound(res, m);
    if(selected.id!==id)return res.redirect(301,'/fotos/'+selected.id);
    const detailImage = 'managed' in selected ? selected.image : modelMedia[selected.id as keyof typeof modelMedia]?.image || selected.image;
    const managedId='managedId' in selected&&typeof selected.managedId==='string'?selected.managedId:selected.id;
    const category=['exterior','interior','space','detail'].includes(query(req,'categoria'))?query(req,'categoria'):'all';
    const numeric=(key:string,fallback=0)=>/^\d{1,10}$/.test(query(req,key))?Number(query(req,key)):fallback;
    const gallery=await this.content.vehicleGallery(req.headers.host||'',managedId,{variant:numeric('versao'),category,page:numeric('pagina',1)||1,image:numeric('imagem')});
    if(gallery.status==='notfound')return this.notFound(res,m);
    const galleryHref=(values:{image?:number|null;category?:string;variant?:number;page?:number})=>{
      const params=new URLSearchParams();const variant=values.variant||gallery.variantId;if(variant)params.set('versao',String(variant));
      const kind=values.category||category;if(kind!=='all')params.set('categoria',kind);
      if(values.image)params.set('imagem',String(values.image));if(values.page&&values.page>1)params.set('pagina',String(values.page));
      return '/fotos/'+selected.id+(params.size?'?'+params.toString():'');
    };
    return res.render('brasilgiro/gallery', { ...m, title: `Fotos do ${selected.name} · BrasilGiro`, active: 'Fotos', selected, detailImage, gallery, galleryCategory:category, galleryHref });
  }

  @Get('videos/:slug') async video(@Req() req: Request, @Param('slug') slug: string, @Res() res: Response) {
    const m = await this.model(req);
    const story = m.stories.find(a => a.slug === slug && (a.kind === 'video' || /^https?:\/\/pcauto\.pcvideo\.com\.cn\//i.test(a.sourceUrl)));
    if (!story) return this.notFound(res, m);
    return res.render('brasilgiro/story', { ...m, title: `${story.title} · BrasilGiro`, active: 'Vídeos', story, video: true, related: m.stories.filter(a => a.slug !== slug).slice(0,4) });
  }

  @Get('articles/:slug') async article(@Req() req: Request, @Param('slug') slug: string, @Res() res: Response) {
    const m = await this.model(req);
    const published = m.articles.find(a => a.slug === slug);
    const editorial = m.editorials.find(a => a.slug === slug);
    const article = published || editorial;
    if (!article) return this.notFound(res, m);
    if (m.automotive) {
      const story = m.stories.find(a => a.slug === slug)!;
      if (story.kind === 'video') return res.redirect(301, story.href);
      return res.render('brasilgiro/story', { ...m, title: `${story.title} · BrasilGiro`, description: descriptionText(story.summary), active: 'Notícias', story, video: false, related: m.stories.filter(a => a.slug !== slug).slice(0,4) });
    }
    const categoryName = published ? m.categories.find(c => c.id === published.categoryId)?.name : editorial?.category;
    return res.render('article', { ...m, title: `${clipTitle(article.title)} · ${m.site.name}`, description: descriptionText(article.summary), article, categoryName, sourceUrl: editorial && !published ? editorial.sourceUrl : '', image: editorial && !published ? editorial.image : '' });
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
    const paths = [...(m.automotive || m.articles.length ? ['/'] : []), '/sobre', '/privacidade', ...(m.automotive ? ['/carros','/noticias','/videos','/fotos'] : []), ...m.articles.map(a => m.automotive ? m.stories.find(s => s.slug === a.slug)!.href : '/articles/' + encodeURIComponent(a.slug)), ...m.editorials.map(a => '/articles/' + a.slug), ...(m.automotive ? m.catalog.cars.flatMap(c => ['/carros/' + c.id,...(c.image ? ['/fotos/' + c.id] : [])]) : []), ...m.stories.filter(a => a.kind === 'video' || /^https?:\/\/pcauto\.pcvideo\.com\.cn\//i.test(a.sourceUrl)).map(a => '/videos/' + encodeURIComponent(a.slug))];
    return res.type('application/xml').send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + [...new Set(paths)].map(p => `<url><loc>${xml('https://' + m.site.domain + p)}</loc></url>`).join('') + '</urlset>');
  }

  private notFound(res: Response, model: object) { return res.status(404).render('error', { ...model, noindex:true, title: 'Página não encontrada', message: 'A página que você procura não está disponível.' }); }
}

@Module({ controllers: [WebController], providers: [ContentService] })
export class AppModule {}
