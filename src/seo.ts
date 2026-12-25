import type { Request, Response, NextFunction } from 'express';

/** Let crawlers read noindex on search/list pages; block only machine endpoints. */
export function robotsTxt(domain: string): string {
  return `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /healthz\nSitemap: https://${domain}/sitemap.xml\n`;
}

export function searchPolicy(req: Request, res: Response, next: NextFunction) {
  if (req.path === '/healthz' || req.path.startsWith('/api/')) {
    res.setHeader('X-Robots-Tag', 'noindex');
  }
  next();
}

export const clipTitle = (value: string, max = 55) => value.length <= max ? value : value.slice(0, max - 1).replace(/\s+\S*$/, '') + '…';

export function descriptionText(value: string): string {
  const plain = value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  if (plain.length <= 160) return plain;
  const text = plain.slice(0, 157);
  const boundary = text.lastIndexOf(' ');
  return text.slice(0, boundary > 110 ? boundary : 157) + '…';
}
