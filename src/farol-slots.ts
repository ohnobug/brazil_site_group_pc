import { robotsTxt } from './seo';
import type { Request, Response, NextFunction } from 'express';
import type { PublicContent } from '../shared/types/content';
import home from './generated/farol-home.json';
import { localAssetPath, marketFor, safeAdvertisementHref } from './market';

const DOMAIN = 'faroldoslots.com.br';
const escapeXml = (value: string) => value.replace(/[<>&"']/g, c => ({ '<':'&lt;', '>':'&gt;', '&':'&amp;', '"':'&quot;', "'":'&apos;' }[c]!));
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const policies: Record<string, { title: string; paragraphs: string[] }> = {
  '/sobre': { title: 'Sobre o Farol dos Slots', paragraphs: ['O Farol dos Slots é um portal editorial independente de comparação de cassinos e informações sobre jogos. Aqui você encontra uma seleção organizada de ofertas e critérios para entender suas condições.', 'Não somos um cassino, não abrimos contas de jogo, não recebemos depósitos e não processamos saques. As imagens e marcas dos operadores pertencem aos seus respectivos titulares.', 'As informações promocionais podem mudar. Verifique os termos e a autorização do operador antes de usar qualquer serviço. Conteúdo destinado a maiores de 18 anos.'] },
  '/privacidade': { title: 'Política de privacidade', paragraphs: ['Você pode consultar os conteúdos sem criar uma conta. A busca usa apenas o texto informado na URL. O site não solicita documentos, credenciais de cassino ou informações de pagamento.', 'Quando habilitadas pelo administrador, as estatísticas de visita usam a configuração própria deste domínio e respeitam a preferência Do Not Track do navegador.', 'Os anúncios e links externos, quando configurados pelo operador do portal, podem levar a serviços com políticas próprias. Consulte essas políticas antes de fornecer dados.'] },
  '/termos': { title: 'Termos de uso', paragraphs: ['O conteúdo deste portal tem finalidade informativa. Valores promocionais, condições, disponibilidade e elegibilidade podem mudar sem aviso pelo respectivo operador.', 'A posição na lista não garante um resultado, um prêmio ou a adequação de um serviço a uma pessoa. Nenhum jogo oferece retorno financeiro garantido.', 'O uso de serviços de terceiros está sujeito às regras e condições desses serviços. O portal é destinado a pessoas com 18 anos ou mais.'] },
  '/jogo-responsavel': { title: 'Jogo responsável', paragraphs: ['Jogos com dinheiro envolvem risco de perda. Defina limites de tempo e de gastos antes de começar, use somente valores que pode perder e não tente recuperar perdas aumentando apostas.', 'Se o jogo estiver interferindo na sua rotina, faça uma pausa e procure apoio. Recursos de limites, pausas e autoexclusão devem estar acessíveis no serviço escolhido.', 'Este portal não aceita apostas. O conteúdo é destinado exclusivamente a adultos com 18 anos ou mais.'] },
  '/divulgacao': { title: 'Divulgação do anunciante', paragraphs: ['Esta página apresenta informações editoriais e ofertas de operadores. Links comerciais poderão ser adicionados pelo responsável pelo portal e identificados quando aplicável.', 'Enquanto os links de parceiros não estiverem configurados, os botões JOGAR abrem páginas de informação dentro do próprio Farol dos Slots. Não há cadastro ou depósito neste site.'] },
  '/contato': { title: 'Contato', paragraphs: ['Para questões sobre a sua conta, depósitos, saques ou requisitos de uma promoção, entre em contato diretamente com o suporte do operador responsável.', 'O Farol dos Slots não solicita senhas, documentos ou pagamentos. As informações institucionais e a política de privacidade do portal estão disponíveis no rodapé.'] },
};

export function farolSlotsMiddleware(content: { domain(host: string): string; read(host: string): Promise<PublicContent> }) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!['GET','HEAD'].includes(req.method) || req.path === '/healthz') return next();
    try { if (content.domain(req.headers.host || '') !== DOMAIN) return next(); } catch { return next(); }
    try {
      const data = await content.read(req.headers.host || '');
      const path = req.path.replace(/\/$/, '') || '/';
      const q = typeof req.query.q === 'string' ? req.query.q.slice(0,120) : '';
      const sitemap = ['/', ...Object.keys(policies), ...home.offers.map(x => '/cassinos/' + x.slug), ...home.guides.map(x => x.path), ...data.articles.map(x => '/articles/' + encodeURIComponent(x.slug))];
      if (path === '/api/content') return res.json(data);
      if (path === '/robots.txt') return res.type('text/plain').send(robotsTxt(DOMAIN));
      if (path === '/sitemap.xml') return res.type('application/xml').send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + [...new Set(sitemap)].map(p => `<url><loc>${escapeXml('https://' + DOMAIN + p)}</loc></url>`).join('') + '</urlset>');
      let page = 'home', heading = 'Cassinos online: ofertas e condições';
      let paragraphs: string[] = [], article: PublicContent['articles'][number] | undefined;
      const offer = home.offers.find(x => path === '/cassinos/' + x.slug);
      const guide = home.guides.find(x => x.path === path);
      let offers = home.offers;
      if (offer) { page = 'offer'; heading = offer.name; }
      else if (policies[path]) { page = 'info'; heading = policies[path]!.title; paragraphs = policies[path]!.paragraphs; }
      else if (guide) { page = 'info'; heading = guide.title; paragraphs = guide.paragraphs; }
      else if (path.startsWith('/articles/')) { article = data.articles.find(x => '/articles/' + x.slug === path); page = article ? 'article' : 'error'; heading = article?.title || 'Página não encontrada'; }
      else if (path === '/buscar') { page = 'search'; heading = 'Buscar cassinos'; offers = home.offers.filter(x => normalize(x.name + ' ' + x.bonus + ' ' + x.facts.join(' ')).includes(normalize(q))); }
      else if (!['/', '/br/brazil', '/cassinos'].includes(path)) { page = 'error'; heading = 'Página não encontrada'; }
      if (page === 'error') res.status(404);
      return res.render('farol/layout', {
        data, home, page, heading, paragraphs, article, offer, offers, q, marketFor, safeAdvertisementHref, localAssetPath, fallbackImage:'/images/editorial-fallback.svg',
        title: heading + ' | Farol dos Slots',
        description: article?.summary || 'Compare cassinos, bônus e condições de ofertas no Farol dos Slots. Guia informativo para maiores de 18 anos.',
        canonical: 'https://' + DOMAIN + (['/br/brazil','/cassinos'].includes(path) ? '/' : path),
        noindex: page === 'error' || page === 'search',
        isHome: page === 'home',
        json: (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c'),
      });
    } catch (error) {
      const status = (error as { getStatus?: () => number }).getStatus?.() || 503;
      return res.status(status).type('html').send('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="robots" content="noindex"><title>Farol dos Slots</title><h1>Conteúdo temporariamente indisponível</h1><p>Tente novamente mais tarde.</p></html>');
    }
  };
}
