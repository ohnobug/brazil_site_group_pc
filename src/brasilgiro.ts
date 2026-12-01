import type { PublicArticle, PublicCategory } from '../shared/types/content';

export const automotiveCategories = ['Lançamentos', 'Avaliações', 'Mercado', 'Tecnologia'];
export const normalizeAuto = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const publicUrl = (value = '') => /^https?:\/\/[^\s<>"']+$/i.test(value) || /^\/(?!\/)[^\s<>"']*$/.test(value) ? value : '';
export const articleCover = (article: { body: string; image?: string }) => publicUrl(article.image || (article.body.match(/<img\b[^>]*\ssrc=["']([^"']+)["']/i)?.[1] || '').replace(/&amp;/g,'&').replace(/&#(?:x26|38);/gi,'&'));

export interface AutoStory {
  id: string; slug: string; title: string; summary: string; body: string; publishedAt: string;
  image: string; category: string; sourceUrl: string; kind: 'news' | 'video' | 'photo'; reference: boolean; href: string;
}

export function automotiveStories(articles: PublicArticle[], editorials: (Omit<AutoStory, 'kind' | 'reference' | 'href'>)[], categories: PublicCategory[]): AutoStory[] {
  const published: AutoStory[] = articles.map(a => {
    const category = categories.find(c => c.id === a.categoryId)?.name || 'Notícias';
    const kind = /^(vídeos|videos)$/i.test(category) ? 'video' : /^(fotos|galerias)$/i.test(category) ? 'photo' : 'news';
    return { ...a, image: articleCover(a), category, sourceUrl: publicUrl(a.sourceUrl || ''), kind, reference: false, href: kind === 'video' ? '/videos/' + encodeURIComponent(a.slug) : '/articles/' + encodeURIComponent(a.slug) };
  });
  return [...published, ...editorials.map(a => ({ ...a, kind: 'news' as const, reference: true, href: '/articles/' + encodeURIComponent(a.slug) }))];
}

export function filterStories(stories: AutoStory[], q: string, category: string, categories: PublicCategory[]) {
  const categoryName = categories.find(c => c.id === category)?.name || category;
  return stories.filter(a => (!q || normalizeAuto(a.title + ' ' + a.summary).includes(normalizeAuto(q))) && (!category || normalizeAuto(a.category) === normalizeAuto(categoryName)));
}

export function paginateAuto<T>(rows: T[], value: unknown, size = 12) {
  const page = typeof value === 'string' && /^\d{1,5}$/.test(value) ? Math.max(1, Number(value)) : 1;
  const pages = Math.max(1, Math.ceil(rows.length / size));
  return { items: rows.slice((page - 1) * size, page * size), page, pages, total: rows.length };
}
