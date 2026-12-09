import { randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { urlencoded, type Request, type Response, type NextFunction } from 'express';
import type { ContentService } from './content.service';

const languages = {
  en: { title: 'Contact the editorial team', link: 'Contact / corrections', intro: 'Share a correction, a question about a page, or feedback about this website.', name: 'Name (optional)', message: 'Your message', send: 'Send message', home: 'Home', privacy: 'Your message is private and can only be read by the website administrators. No email is required. Do not include passwords, payment details or identity documents. Without a return contact, we cannot reply directly; corrections may appear on the relevant page.', note: 'Messages are used to review feedback and make corrections. Messages are retained in the private site management system for editorial review and follow-up.', sent: 'Thank you. Your message has been received by the editorial team.', invalid: 'Enter a message between 5 and 4,000 characters. Names may contain up to 80 characters.', expired: 'This form has expired. Refresh the page and try again.', failed: 'The message could not be sent. Your text is still here; please try again.', limited: 'Too many messages. Please wait ten minutes before trying again.', related: 'Related page' },
  'pt-BR': { title: 'Fale com a equipe editorial', link: 'Contato / correções', intro: 'Envie uma correção, uma dúvida sobre uma página ou uma sugestão para este site.', name: 'Nome (opcional)', message: 'Sua mensagem', send: 'Enviar mensagem', home: 'Início', privacy: 'Sua mensagem é privada e só pode ser lida pelos administradores do site. Não é necessário informar e-mail. Não envie senhas, dados de pagamento ou documentos pessoais. Sem um contato de retorno, não podemos responder diretamente; as correções podem aparecer na página relacionada.', note: 'As mensagens são usadas para analisar sugestões e corrigir informações. As mensagens ficam no sistema privado de gestão para análise e acompanhamento editorial.', sent: 'Obrigado. Sua mensagem foi recebida pela equipe editorial.', invalid: 'Escreva uma mensagem entre 5 e 4.000 caracteres. O nome pode ter até 80 caracteres.', expired: 'Este formulário expirou. Atualize a página e tente novamente.', failed: 'Não foi possível enviar. Seu texto foi mantido; tente novamente.', limited: 'Muitas mensagens. Aguarde dez minutos antes de tentar novamente.', related: 'Página relacionada' },
  id: { title: 'Hubungi tim editorial', link: 'Kontak / koreksi', intro: 'Kirim koreksi, pertanyaan tentang halaman, atau masukan untuk situs ini.', name: 'Nama (opsional)', message: 'Pesan Anda', send: 'Kirim pesan', home: 'Beranda', privacy: 'Pesan bersifat pribadi dan hanya dapat dibaca administrator situs. Email tidak diperlukan. Jangan sertakan kata sandi, informasi pembayaran, atau dokumen identitas. Tanpa kontak balasan, kami tidak dapat membalas langsung; koreksi dapat ditampilkan pada halaman terkait.', note: 'Pesan digunakan untuk meninjau masukan dan memperbaiki informasi. Pesan disimpan di sistem pengelolaan situs yang bersifat pribadi untuk peninjauan dan tindak lanjut editorial.', sent: 'Terima kasih. Pesan Anda telah diterima oleh tim editorial.', invalid: 'Tulis pesan sepanjang 5–4.000 karakter. Nama maksimal 80 karakter.', expired: 'Formulir telah kedaluwarsa. Muat ulang halaman dan coba lagi.', failed: 'Pesan belum terkirim. Teks Anda tetap tersimpan di formulir; silakan coba lagi.', limited: 'Terlalu banyak pesan. Tunggu sepuluh menit sebelum mencoba lagi.', related: 'Halaman terkait' },
  'bn-BD': { title: 'সম্পাদকীয় দলের সঙ্গে যোগাযোগ', link: 'যোগাযোগ / সংশোধন', intro: 'তথ্য সংশোধন, কোনো পৃষ্ঠা সম্পর্কে প্রশ্ন বা এই ওয়েবসাইট নিয়ে মতামত পাঠান।', name: 'নাম (ঐচ্ছিক)', message: 'আপনার বার্তা', send: 'বার্তা পাঠান', home: 'হোম', privacy: 'আপনার বার্তা ব্যক্তিগত; শুধু ওয়েবসাইটের প্রশাসকেরা এটি পড়তে পারবেন। ইমেইল প্রয়োজন নেই। পাসওয়ার্ড, অর্থপ্রদানের তথ্য বা পরিচয়পত্র পাঠাবেন না। ফিরতি যোগাযোগের তথ্য ছাড়া সরাসরি উত্তর দেওয়া সম্ভব নয়; সংশোধন সংশ্লিষ্ট পৃষ্ঠায় প্রকাশিত হতে পারে।', note: 'মতামত পর্যালোচনা ও তথ্য সংশোধনের জন্য বার্তা ব্যবহার করা হয়। সম্পাদকীয় পর্যালোচনা ও পরবর্তী কাজের জন্য বার্তা ব্যক্তিগত ব্যবস্থাপনা সিস্টেমে সংরক্ষণ করা হয়।', sent: 'ধন্যবাদ। সম্পাদকীয় দল আপনার বার্তা পেয়েছে।', invalid: '৫ থেকে ৪,০০০ অক্ষরের বার্তা লিখুন। নাম সর্বোচ্চ ৮০ অক্ষরের হতে পারে।', expired: 'এই ফর্মের মেয়াদ শেষ হয়েছে। পৃষ্ঠা রিফ্রেশ করে আবার চেষ্টা করুন।', failed: 'বার্তা পাঠানো যায়নি। আপনার লেখা ফর্মে আছে; আবার চেষ্টা করুন।', limited: 'অনেক বার্তা পাঠানো হয়েছে। দশ মিনিট পরে আবার চেষ্টা করুন।', related: 'সংশ্লিষ্ট পৃষ্ঠা' },
};
export const contactCopy = (language: string) => languages[language as keyof typeof languages] || languages.en;
const conflictCopy = (language: string) => ({'pt-BR':'Uma versão anterior desta mensagem já foi recebida. Confira o texto e envie novamente para registrar esta nova versão.',id:'Versi sebelumnya dari pesan ini sudah diterima. Periksa teks, lalu kirim lagi untuk mengirim versi yang diubah.','bn-BD':'এই বার্তার আগের সংস্করণ ইতিমধ্যে পৌঁছেছে। লেখা পরীক্ষা করে পরিবর্তিত সংস্করণ পাঠাতে আবার জমা দিন।'}[language] || 'An earlier version of this message was already received. Check the text and send again to submit the changed version.');
const safeEqual = (a: string, b: string) => /^[a-f0-9]{64}$/.test(a) && /^[a-f0-9]{64}$/.test(b) && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const cookieValue = (req: Request, key: string) => req.headers.cookie?.split(';').map(s => s.trim()).find(s => s.startsWith(key + '='))?.slice(key.length + 1) || '';
const localPath = (value: unknown) => typeof value === 'string' && value.length <= 500 && /^\/(?!\/)[^\\?#\x00-\x1f]*$/.test(value) ? value : '/';
const escape = (v: string) => v.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export function siteContactMiddleware(content: Pick<ContentService, 'read' | 'domain'>) {
  const parse = urlencoded({ extended: false, limit: '24kb', parameterLimit: 8 });
  const limits = new Map<string, { expires: number; count: number }>();
  return async (req: Request, res: Response, next: NextFunction) => {
    // A common utility link leaves every site's own layout and content intact.
    if (!['/contact', '/contact/send'].includes(req.path)) {
      if (req.method === 'GET') {
        const send = res.send.bind(res);
        res.send = ((body: unknown) => {
          if (typeof body === 'string' && /<html[\s>]/i.test(body) && /<\/footer>/i.test(body) && !/href=["']\/contact(?:[?"'])/i.test(body)) {
            const language = body.match(/<html[^>]*\blang=["']([^"']+)/i)?.[1] || 'en';
            const index = body.toLowerCase().lastIndexOf('</footer>');
            body = body.slice(0, index) + `<p class="reader-contact-link"><a href="/contact?from=${encodeURIComponent(localPath(req.path))}">${escape(contactCopy(language).link)}</a></p>` + body.slice(index);
          }
          return send(body);
        }) as Response['send'];
      }
      return next();
    }
    if (!(req.path === '/contact' && req.method === 'GET') && !(req.path === '/contact/send' && req.method === 'POST')) return res.status(405).set('Allow', req.path === '/contact' ? 'GET' : 'POST').end();
    try {
      const publicContent = await content.read(req.headers.host || '');
      const site = publicContent.site, copy = contactCopy(site.language);
      const secure = process.env.NODE_ENV === 'production', cookie = secure ? '__Host-reader-form' : 'reader-form';
      const previous = cookieValue(req, cookie);
      const nonce = /^[a-f0-9]{64}$/.test(previous) ? previous : randomBytes(32).toString('hex');
      const analytics = site.umami?.domain === site.domain && site.umami.scriptUrl === 'https://stats.brasilgiro.com/script.js' ? site.umami : null;
      res.set('Cache-Control', 'no-store').set('Content-Security-Policy', "default-src 'none'; style-src 'self'; img-src 'self'; script-src https://stats.brasilgiro.com; connect-src https://stats.brasilgiro.com; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
      res.cookie(cookie, nonce, { httpOnly: true, secure, sameSite: 'lax', maxAge: 6 * 60 * 60 * 1000, path: '/' });
      const render = (code = 200, error = '', fields: Record<string, string> = {}, sent = false) => res.status(code).render('contact', { site, copy, analytics, nonce, id: fields.id || randomUUID(), name: fields.name || '', message: fields.message || '', pagePath: localPath(fields.pagePath || req.query.from), error, sent, canonical: `https://${site.domain}/contact` });
      if (req.method === 'GET') return render();
      parse(req, res, async (parseError?: unknown) => {
        if (parseError) return render(413, copy.invalid);
        const fields: Record<string, string> = {};
        for (const k of ['id', 'name', 'message', 'pagePath', 'nonce', 'website']) fields[k] = typeof req.body?.[k] === 'string' ? req.body[k] : '';
        const origin = req.headers.origin;
        const localOrigin = !secure && origin === `http://${req.headers.host}`;
        if ((!localOrigin && origin !== `https://${site.domain}`) || !safeEqual(previous, fields.nonce)) return render(403, copy.expired, fields);
        if (!/^[a-f0-9-]{36}$/.test(fields.id) || fields.name.trim().length > 80 || fields.message.trim().length < 5 || fields.message.length > 4000 || fields.website || localPath(fields.pagePath) !== fields.pagePath) return render(422, copy.invalid, fields);
        // Bounded per-browser window; backend also applies durable per-site quotas.
        const key = site.domain + ':' + nonce, now = Date.now();
        for (const [k, v] of limits) if (v.expires <= now) limits.delete(k);
        const window = limits.get(key) || { expires: now + 600_000, count: 0 };
        if (window.count >= 5 || (!limits.has(key) && limits.size >= 10000)) return render(429, copy.limited, fields);
        window.count++; limits.set(key, window);
        try {
          const api = new URL('/v1/public/messages', process.env.API_BASE || process.env.NUXT_API_BASE || 'http://127.0.0.1:18081');
          api.searchParams.set('domain', site.domain);
          const response = await fetch(api, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: `https://${site.domain}` }, body: JSON.stringify({ id: fields.id, name: fields.name.trim(), message: fields.message.trim(), pagePath: fields.pagePath, website: '' }), signal: AbortSignal.timeout(12000) });
          const result = await response.json().catch(() => null);
          if (response.status === 409) return render(409, conflictCopy(site.language), { ...fields, id: randomUUID() });
          if (!response.ok || result?.ok !== true || result.id !== fields.id) return render(response.status === 429 ? 429 : 503, response.status === 429 ? copy.limited : copy.failed, fields);
          return render(200, '', {}, true);
        } catch { return render(503, copy.failed, fields); }
      });
    } catch (error) { next(error); }
  };
}
