import type { Request, Response, NextFunction } from 'express';
import { ContentService } from './content.service';
import { descriptionText } from './seo';
import type { PublicAd, PublicContent } from '../shared/types/content';
import type { ChapterDirectory, SerialKind } from '../shared/types/chapters';
const escape = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!));
function ads(data: PublicContent, placement: string) {
  return (data.ads || []).filter(ad => ad.placement === placement).map((ad: PublicAd) => {
    if (ad.kind === 'code') return `<aside class="serial-ad" aria-label="Publicidade">${ad.code}</aside>`;
    if (!/^(https?:\/\/|\/(?!\/))/.test(ad.imageUrl)) return '';
    const image = `<img src="${escape(ad.imageUrl)}" alt="${escape(ad.name)}" loading="lazy">`;
    return `<aside class="serial-ad" aria-label="Publicidade">${/^https?:\/\//.test(ad.linkUrl) ? `<a href="${escape(ad.linkUrl)}" rel="sponsored noopener" target="_blank">${image}</a>` : image}</aside>`;
  }).join('');
}
/** Reading routes precede each portal's metadata routes; only managed works use them. */
export function serialReadingMiddleware(content: ContentService) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const match = req.path.match(/^\/(livros|manga)\/([a-zA-Z0-9_-]+)(?:\/(capitulos)(?:\/([a-zA-Z0-9_-]+))?)?\/?$/);
    if (!match) return next();
    const kind: SerialKind = match[1] === 'livros' ? 'novels' : 'comics';
    const workId = match[2], chapterId = match[4];
    let data: PublicContent | undefined;
    try {
      data = await content.read(req.headers.host || '');
      const work = data.catalogs?.[kind]?.find(row => row.id === workId);
      if (!work && !match[3]) return next();
      if (!work) return res.status(404).render('serial/error', { data, kind, status: 404, title: 'Obra não encontrada', description: '', canonical: `https://${data.site.domain}${req.path}` });
      const root = `/${match[1]}/${encodeURIComponent(workId)}`, directoryUrl = root + '/capitulos';
      const chapterUrl = (id: string) => directoryUrl + '/' + encodeURIComponent(id);
      const reading = chapterId ? await content.chapter(req.headers.host || '', kind, workId, chapterId) : null;
      const page = match[3] && !chapterId ? Number(req.query.pagina || 1) : 1;
      if (!Number.isSafeInteger(page) || page < 1 || page > 100000) return res.redirect(302, directoryUrl);
      let directory: ChapterDirectory | null = null;
      if (!chapterId) {
        try { directory = await content.chapterDirectory(req.headers.host || '', kind, workId, page); }
        catch (error) { if (match[3] || (error as { getStatus?: () => number }).getStatus?.() === 404) throw error; }
      }
      if (directory && page > 1 && !directory.items.length) return res.status(404).render('serial/error', { data, kind, status: 404, title: 'Página não encontrada', description: '', canonical: `https://${data.site.domain}${directoryUrl}` });
      const currentWork = { ...work, ...(reading?.work || directory?.work || {}) };
      const title = reading ? `${reading.chapter.title} — ${currentWork.title}` : match[3] ? `Capítulos de ${currentWork.title}` : currentWork.title;
      const canonical = `https://${data.site.domain}${chapterId ? chapterUrl(chapterId) : match[3] ? directoryUrl + (page > 1 ? '?pagina=' + page : '') : root}`;
      return res.set('Cache-Control', 'no-store').render('serial/page', { data, kind, work: currentWork, directory, reading, root, directoryUrl, chapterUrl, page, title: title + ' · ' + data.site.name, description: descriptionText(reading?.chapter.body || currentWork.summary), canonical, ads: (placement: string) => ads(data!, placement), noindex: !reading && directory?.total === 0 });
    } catch (error) {
      const status = (error as { getStatus?: () => number }).getStatus?.() === 404 ? 404 : 503;
      if (data) return res.status(status).render('serial/error', { data, kind, status, title: status === 404 ? 'Capítulo não encontrado' : 'Leitura temporariamente indisponível', description: '', canonical: `https://${data.site.domain}${req.path}` });
      return res.status(status).type('html').send('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Leitura indisponível</title><main><h1>Leitura indisponível</h1><a href="/">Voltar ao início</a></main></html>');
    }
  };
}
