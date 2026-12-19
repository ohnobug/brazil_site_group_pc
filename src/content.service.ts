import { Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import type { PublicContent } from '../shared/types/content';
import { localizeHtmlImages } from './market';

@Injectable()
export class ContentService {
  private readonly cache = new Map<string, { value: PublicContent; expires: number }>();
  private readonly pending = new Map<string, Promise<PublicContent>>();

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
      return {
        ...value,
        articles: value.articles.map(article => ({ ...article, body: localizeHtmlImages(article.body) })),
      };
    }).finally(() => this.pending.delete(domain));
    this.pending.set(domain, request);
    return request;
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
