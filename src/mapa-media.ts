import type {Request, Response} from 'express';

const types: Record<string,string> = {png:'image/png',jpg:'image/jpeg',webp:'image/webp',gif:'image/gif'};

export async function mapaArticleMedia(req: Request, res: Response) {
  const match = /^\/mapa\/media\/live\/(col-[a-f0-9]{40})\/([a-f0-9]{64})\.(png|jpg|webp|gif)$/.exec(req.path);
  if (!match) return res.status(404).end();
  const base = process.env.API_BASE || process.env.NUXT_API_BASE || 'http://127.0.0.1:18081';
  const url = new URL(`/v1/public/articles/${match[1]}/media/${match[2]}`, base);
  url.searchParams.set('domain','mapadosslots.com.br');
  const controller = new AbortController();
  const timer = setTimeout(()=>controller.abort(),15_000);
  try {
    const upstream = await fetch(url, {signal:controller.signal, redirect:'error', headers:req.headers['if-none-match'] ? {'If-None-Match':req.headers['if-none-match']} : {}});
    if (upstream.status === 404) return res.status(404).end();
    if (![200,304].includes(upstream.status)) throw new Error('Media unavailable');
    const headers = {'Cache-Control':'public, max-age=86400, immutable','ETag':`"${match[2]}"`,'X-Content-Type-Options':'nosniff'};
    if (upstream.status === 304) return res.set(headers).status(304).end();
    if (upstream.headers.get('content-type')?.split(';')[0] !== types[match[3]!] || Number(upstream.headers.get('content-length')) > 8_000_000 || !upstream.body) throw new Error('Invalid media');
    const chunks: Uint8Array[] = []; let size = 0;
    for await (const chunk of upstream.body) {
      size += chunk.length;
      if (size > 8_000_000) {controller.abort(); throw new Error('Media too large');}
      chunks.push(chunk);
    }
    return res.set(headers).type(types[match[3]!]!).send(Buffer.concat(chunks));
  } catch {
    return res.status(503).set('Cache-Control','no-store').end();
  } finally {clearTimeout(timer);}
}
