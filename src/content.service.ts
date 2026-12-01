import { Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import type { PublicContent } from '../shared/types/content';
import type { SerialKind, ChapterDirectory, ChapterReading } from '../shared/types/chapters';
import type { MapaPage } from './mapa-slots';

export interface VehicleSpecification { id:number; title:string; year:number|null; sourceUrl:string; updatedAt:number; fields:{key:string;label:string;group:string;value:string;unit:string}[] }
export interface GalleryPhoto { id:number; variantId:number; year:number; category:string; categoryLabel:string; label:string; url:string; thumbnail:string; sourceUrl:string; index:number; previousId:number|null; nextId:number|null }
export interface VehicleGallery { items:GalleryPhoto[]; selected:GalleryPhoto|null; variants:{id:number;year:number;title:string;count:number}[]; categories:{id:string;label:string;count:number}[]; variantId?:number; variantTitle?:string; total:number; totalPhotos:number; page:number; pages:number; updatedAt:number; status:string }

@Injectable()
export class ContentService {
  async mapaPage(host:string,key:string):Promise<MapaPage|null> {
    if(this.domain(host)!=='mapadosslots.com.br'||!/^[a-f0-9]{16}$/.test(key)) return null;
    const url=new URL('/v1/public/mapa/pages/'+key,process.env.API_BASE||process.env.NUXT_API_BASE||'http://127.0.0.1:18081');
    url.searchParams.set('domain','mapadosslots.com.br');
    try {
      const response=await fetch(url,{signal:AbortSignal.timeout(8_000),cache:'no-store'});
      if(!response.ok)return null;
      const value=await response.json() as MapaPage;
      if(!/^\/conteudo\/[a-f0-9]{16}$/.test(value.path) || typeof value.state!=='string' || (value.article && (typeof value.article.body!=='string'||value.article.language!=='pt-BR')))return null;
      return value;
    }catch{return null;}
  }
  private readonly cache = new Map<string, { value: PublicContent; expires: number }>();
  private readonly pending = new Map<string, Promise<PublicContent>>();
  private readonly parameterCache = new Map<string,{items:VehicleSpecification[];expires:number}>();

  async vehicleGallery(host:string,car:string,options:Record<string,string|number|boolean>={}):Promise<VehicleGallery> {
    const empty:VehicleGallery={items:[],selected:null,variants:[],categories:[],total:0,totalPhotos:0,page:1,pages:1,updatedAt:0,status:'pending'};
    const url=new URL(`/v1/public/cars/${encodeURIComponent(car)}/gallery`,process.env.API_BASE||process.env.NUXT_API_BASE||'http://127.0.0.1:18081');
    url.searchParams.set('domain',this.domain(host));for(const [key,value] of Object.entries(options))url.searchParams.set(key,String(value));
    try {
      const response=await fetch(url,{signal:AbortSignal.timeout(10_000)});
      if(response.status===404)return {...empty,status:'notfound'};
      if(!response.ok)throw new Error();
      const gallery=await response.json() as VehicleGallery;
      if(!Array.isArray(gallery.items)||gallery.items.length>96||!Array.isArray(gallery.variants)||!Array.isArray(gallery.categories)||!Number.isInteger(gallery.total)||!Number.isInteger(gallery.totalPhotos)||gallery.items.some(row=>!Number.isInteger(row.id)||typeof row.url!=='string'||!this.publicImage(row.url)||typeof row.thumbnail!=='string'||!this.publicImage(row.thumbnail)))throw new Error();
      return gallery;
    }catch{return {...empty,status:'unavailable'};}
  }

  async vehicleParameters(host:string, car:string):Promise<{items:VehicleSpecification[];unavailable?:boolean}> {
    const domain=this.domain(host), key=domain+':'+car, cached=this.parameterCache.get(key);
    if(cached && cached.expires>Date.now())return {items:cached.items};
    const url=new URL(`/v1/public/cars/${encodeURIComponent(car)}/parameters`,process.env.API_BASE||process.env.NUXT_API_BASE||'http://127.0.0.1:18081');
    url.searchParams.set('domain',domain);
    try {
      const response=await fetch(url,{signal:AbortSignal.timeout(8_000)});
      if(response.status===404)return {items:[]};
      if(!response.ok)throw new Error();
      const result=await response.json() as {items:VehicleSpecification[]};
      if(!Array.isArray(result.items)||result.items.length>300||result.items.some(row=>!Number.isInteger(row.id)||typeof row.title!=='string'||!Array.isArray(row.fields)||row.fields.some(field=>typeof field.label!=='string'||typeof field.value!=='string'||typeof field.unit!=='string')))throw new Error();
      if(this.parameterCache.size>=1000)this.parameterCache.delete(this.parameterCache.keys().next().value!);
      this.parameterCache.set(key,{items:result.items,expires:Date.now()+60_000});
      return result;
    }catch{return {items:[],unavailable:true};}
  }

  domain(host: string): string {
    let domain = host.toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '');
    const previewHost = process.env.PREVIEW_HOST || process.env.NUXT_PREVIEW_HOST;
    const previewDomain = process.env.PREVIEW_DOMAIN || process.env.NUXT_PREVIEW_DOMAIN;
    if (previewHost && domain === previewHost && previewDomain) domain = previewDomain;
    if (process.env.NODE_ENV !== 'production' && ['localhost', '127.0.0.1'].includes(domain)) domain = process.env.DEV_DOMAIN || process.env.NUXT_DEV_DOMAIN || 'brasilgiro.com';
    if (!/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain)) throw new NotFoundException('Site não encontrado');
    return domain;
  }

  async read(host: string): Promise<PublicContent> {
    const domain = this.domain(host);
    const cached = this.cache.get(domain);
    if (cached && cached.expires > Date.now()) return cached.value;
    const inflight = this.pending.get(domain);
    if (inflight) return inflight;
    const request = this.fetch(domain).then(value => {
      if (this.cache.size >= 1000) this.cache.delete(this.cache.keys().next().value!);
      this.cache.set(domain, { value, expires: Date.now() + (process.env.NODE_ENV === 'production' ? 60_000 : 0) });
      return value;
    }).finally(() => this.pending.delete(domain));
    this.pending.set(domain, request);
    return request;
  }

  async chapterDirectory(host: string, kind: SerialKind, work: string, page = 1): Promise<ChapterDirectory> {
    const value = await this.serial(host, kind, work, '', page) as ChapterDirectory;
    if (value.work?.id !== work || !Array.isArray(value.items) || !Number.isInteger(value.total) || value.items.some(row => !row || typeof row.id !== 'string' || typeof row.title !== 'string' || !Number.isInteger(row.number))) throw new ServiceUnavailableException('Capítulos temporariamente indisponíveis');
    return value;
  }

  async chapter(host: string, kind: SerialKind, work: string, chapter: string): Promise<ChapterReading> {
    const value = await this.serial(host, kind, work, chapter) as ChapterReading;
    if (value.work?.id !== work || value.chapter?.id !== chapter || typeof value.chapter.body !== 'string' || !Array.isArray(value.chapter.images) || value.chapter.images.some(url => typeof url !== 'string' || !this.publicImage(url))) throw new ServiceUnavailableException('Capítulo temporariamente indisponível');
    if (typeof value.chapter.title !== 'string' || !Number.isInteger(value.chapter.number) || (kind === 'novels' ? !value.chapter.body.trim() : !value.chapter.images.length)) throw new ServiceUnavailableException('Capítulo temporariamente indisponível');
    for (const neighbor of [value.previous, value.next]) if (neighbor !== null && (!neighbor || typeof neighbor.id !== 'string' || typeof neighbor.title !== 'string')) throw new ServiceUnavailableException('Capítulo temporariamente indisponível');
    return value;
  }

  private publicImage(value: string): boolean {
    if (/[\s\\]/.test(value)) return false;
    if (value.startsWith('/') && !value.startsWith('//')) return true;
    try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password; } catch { return false; }
  }

  private async serial(host: string, kind: SerialKind, work: string, chapter = '', page = 1): Promise<unknown> {
    const base = process.env.API_BASE || process.env.NUXT_API_BASE || 'http://127.0.0.1:18081';
    const url = new URL(`/v1/public/chapters/${kind}/${encodeURIComponent(work)}${chapter ? '/' + encodeURIComponent(chapter) : ''}`, base);
    url.searchParams.set('domain', this.domain(host));
    if (!chapter) url.searchParams.set('page', String(page));
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(10_000), cache: 'no-store' });
      if (response.status === 404) throw new NotFoundException('Capítulo ou obra não encontrado');
      if (!response.ok) throw new Error('Chapter service unavailable');
      return await response.json();
    } catch (error) { if (error instanceof NotFoundException) throw error; throw new ServiceUnavailableException('Capítulos temporariamente indisponíveis'); }
  }

  private async fetch(domain: string): Promise<PublicContent> {
    const base = process.env.API_BASE || process.env.NUXT_API_BASE || 'http://127.0.0.1:18081';
    try {
      const url = new URL('/v1/public/site', base);
      url.searchParams.set('domain', domain);
      const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
      if (response.status === 404) throw new NotFoundException('Site não encontrado');
      if (!response.ok) throw new Error('Upstream unavailable');
      const value = await response.json() as PublicContent;
      if (value.site?.domain !== domain || !Array.isArray(value.articles) || !Array.isArray(value.categories)) throw new Error('Invalid site response');
      return value;
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new ServiceUnavailableException('Conteúdo temporariamente indisponível');
    }
  }
}
