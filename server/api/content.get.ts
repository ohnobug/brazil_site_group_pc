import type { PublicContent } from '../../shared/types/content';
import { createDomainCache } from '../utils/domain-cache.mjs';

const read = createDomainCache({ ttl: import.meta.dev ? 0 : 60_000 });
export default defineEventHandler(async event => {
  const config = useRuntimeConfig(event);
  const raw = (getHeader(event, 'host') || '').toLowerCase();
  let domain = raw.replace(/:\d+$/, '').replace(/\.$/, '');
  if (config.previewHost && domain === config.previewHost && config.previewDomain) domain = config.previewDomain;
  if (import.meta.dev && ['localhost', '127.0.0.1'].includes(domain) && config.devDomain) domain = config.devDomain;
  if (!/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain)) throw createError({ statusCode: 404, statusMessage: 'Unknown site' });
  try {
    const data: PublicContent = await read(domain, () => $fetch<PublicContent>(`${config.apiBase}/v1/public/site`, { query: { domain }, timeout: 10000 }));
    // Browser/CDN no-store avoids stacking two TTLs; server data cache lasts at most 60 seconds.
    setHeader(event, 'Cache-Control', 'no-store');
    return data;
  } catch (reason) {
    const status = (reason as { statusCode?: number; response?: { status?: number } }).response?.status;
    throw createError({ statusCode: status === 404 ? 404 : 503, statusMessage: status === 404 ? 'Unknown site' : 'Content temporarily unavailable' });
  }
});
