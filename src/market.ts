import { existsSync } from 'node:fs';
import { join } from 'node:path';

export type MarketCode = 'BR' | 'ID' | 'PH' | 'BD';

export interface Market {
  code: MarketCode;
  countryCode: MarketCode;
  countryName: string;
  flag: string;
  htmlLang: string;
  ogLocale: string;
  languageLabel: string;
  badgeTitle: string;
  searchPlaceholder: string;
  searchLabel: string;
  navLatest: string;
  navAbout: string;
  publicationsEyebrow: string;
  allCategories: string;
  readArticle: string;
  emptyState: string;
  homeDescription: string;
  footerDescription: string;
  timezone: string;
}

const markets: Record<MarketCode, Market> = {
  BR: { code: 'BR', countryCode: 'BR', countryName: 'Brasil', flag: '🇧🇷', htmlLang: 'pt-BR', ogLocale: 'pt_BR', languageLabel: 'Português (Brasil)', badgeTitle: 'Edição Brasil', searchPlaceholder: 'Buscar publicações', searchLabel: 'Buscar no site', navLatest: 'Publicações', navAbout: 'Sobre nós', publicationsEyebrow: 'PUBLICAÇÕES', allCategories: 'Todas', readArticle: 'Ler artigo', emptyState: 'Nenhuma publicação disponível.', homeDescription: 'Conteúdo editorial para leitores no Brasil.', footerDescription: 'Conteúdo editorial para leitores no Brasil.', timezone: 'America/Sao_Paulo' },
  ID: { code: 'ID', countryCode: 'ID', countryName: 'Indonesia', flag: '🇮🇩', htmlLang: 'id-ID', ogLocale: 'id_ID', languageLabel: 'Bahasa Indonesia', badgeTitle: 'Edisi Indonesia', searchPlaceholder: 'Cari panduan dan artikel', searchLabel: 'Cari di situs', navLatest: 'Publikasi', navAbout: 'Tentang kami', publicationsEyebrow: 'PUBLIKASI', allCategories: 'Semua', readArticle: 'Baca artikel', emptyState: 'Belum ada publikasi.', homeDescription: 'Konten editorial untuk pembaca di Indonesia.', footerDescription: 'Konten editorial untuk pembaca di Indonesia.', timezone: 'Asia/Jakarta' },
  PH: { code: 'PH', countryCode: 'PH', countryName: 'Pilipinas', flag: '🇵🇭', htmlLang: 'fil-PH', ogLocale: 'fil_PH', languageLabel: 'Filipino', badgeTitle: 'Edisyong Pilipinas', searchPlaceholder: 'Maghanap ng gabay at artikulo', searchLabel: 'Maghanap sa site', navLatest: 'Mga publikasyon', navAbout: 'Tungkol sa amin', publicationsEyebrow: 'MGA PUBLIKASYON', allCategories: 'Lahat', readArticle: 'Basahin ang artikulo', emptyState: 'Wala pang publikasyon.', homeDescription: 'Nilalamang editoryal para sa mga mambabasa sa Pilipinas.', footerDescription: 'Nilalamang editoryal para sa mga mambabasa sa Pilipinas.', timezone: 'Asia/Manila' },
  BD: { code: 'BD', countryCode: 'BD', countryName: 'বাংলাদেশ', flag: '🇧🇩', htmlLang: 'bn-BD', ogLocale: 'bn_BD', languageLabel: 'বাংলা', badgeTitle: 'বাংলাদেশ সংস্করণ', searchPlaceholder: 'গাইড ও নিবন্ধ খুঁজুন', searchLabel: 'সাইটে খুঁজুন', navLatest: 'প্রকাশনা', navAbout: 'আমাদের সম্পর্কে', publicationsEyebrow: 'প্রকাশনা', allCategories: 'সব', readArticle: 'নিবন্ধ পড়ুন', emptyState: 'কোনো প্রকাশনা নেই।', homeDescription: 'বাংলাদেশের পাঠকদের জন্য সম্পাদকীয় কনটেন্ট।', footerDescription: 'বাংলাদেশের পাঠকদের জন্য সম্পাদকীয় কনটেন্ট।', timezone: 'Asia/Dhaka' },
};

function languageCode(language: string | undefined): string {
  return String(language || '').trim().toLowerCase().replace('_', '-');
}

/** Resolve the editorial market from the configured site language, with a domain fallback. */
export function marketFor(language?: string, domain?: string): Market {
  const locale = languageCode(language);
  if (locale === 'id' || locale.startsWith('id-')) return markets.ID;
  if (locale === 'fil' || locale === 'tl' || locale.startsWith('fil-') || locale.startsWith('tl-') || locale === 'en-ph') return markets.PH;
  if (locale === 'bn' || locale.startsWith('bn-') || locale === 'en-bd') return markets.BD;
  const host = String(domain || '').toLowerCase();
  if (host.endsWith('.id')) return markets.ID;
  if (host.endsWith('.ph')) return markets.PH;
  if (host.endsWith('.bd')) return markets.BD;
  return markets.BR;
}

const adTargets: Record<MarketCode, string> = { ID: 's6w5.zh1-j9.com', PH: 'e1x3g6k1.com', BD: 'f3u7c7k8.com', BR: 'y6s7.z9z4l8s8.com' };

/** Keep ad clicks on the current site or the single approved market destination. */
export function safeAdvertisementHref(value: string | undefined, market: Market, siteDomain: string): string {
  if (!value) return '';
  if (value.startsWith('/') && !value.startsWith('//')) return value;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    if (host === siteDomain.toLowerCase() || host === adTargets[market.code]) return url.href;
  } catch { /* invalid links are rendered without a click target */ }
  return '';
}

/** Only serve images from this application's public directory. */
export function localAssetPath(value: unknown, fallback = '/images/editorial-fallback.svg'): string {
  if (typeof value !== 'string') return fallback;
  const path = value.trim();
  if (!path.startsWith('/') || path.startsWith('//')) return fallback;
  const pathname = path.split(/[?#]/, 1)[0];
  return existsSync(join(process.cwd(), 'public', pathname.slice(1))) ? path : fallback;
}

/** Replace remote or missing article-body images with the local editorial asset. */
export function localizeHtmlImages(value: unknown, fallback = '/images/editorial-fallback.svg'): string {
  if (typeof value !== 'string' || !value) return typeof value === 'string' ? value : '';
  return value.replace(/(<img\b[^>]*\bsrc\s*=\s*["'])([^"']+)(["'][^>]*>)/gi, (_match, before: string, source: string, after: string) => {
    return before + localAssetPath(source, fallback) + after;
  }).replace(/(<img\b[^>]*\bsrcset\s*=\s*["'])([^"']+)(["'][^>]*>)/gi, (_match, before: string, sourceSet: string, after: string) => {
    const localSet = sourceSet.split(',').map(item => {
      const [source, descriptor] = item.trim().split(/\s+/, 2);
      return [localAssetPath(source, fallback), descriptor].filter(Boolean).join(' ');
    }).join(', ');
    return before + localSet + after;
  });
}
