import type { Request, Response, NextFunction } from 'express';
import type { PublicContent, PublicGif } from '../shared/types/content';
import seedGifs from './generated/explora-gifs.json';
import { descriptionText, robotsTxt } from './seo';

const DOMAIN = 'exploraslots.com';
const PAGE_SIZE = 12;
const normalize = (value:string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const xml = (value:string) => value.replace(/[<>&"']/g, c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]!));
const labels:Record<string,string> = {reacoes:'Reações',humor:'Humor',gatos:'Gatos',cachorros:'Cachorros',animais:'Animais',fofura:'Fofura',amor:'Amor',surpresa:'Surpresa',aplausos:'Aplausos',aprovacao:'Aprovação',desaprovacao:'Desaprovação',alegria:'Alegria',tristeza:'Tristeza',vergonha:'Vergonha',silencio:'Silêncio',series:'Séries',filmes:'Filmes',animacao:'Animação',esportes:'Esportes',musica:'Música',memes:'Memes','preto-e-branco':'Preto e branco'};
const policies:Record<string,{title:string;paragraphs:string[]}> = {
  '/sobre':{title:'Sobre o Explora Slots',paragraphs:[
    'O Explora Slots é uma coleção independente de GIFs e reações, com títulos, descrições e categorias em português do Brasil.',
    'A seleção inicial reúne imagens encontradas no WiffleGif. Cada página de GIF identifica a fonte consultada. Não temos vínculo institucional com o site de referência, com os artistas ou com as marcas representadas.',
    'As imagens pertencem aos respectivos titulares. A disponibilidade de um arquivo para visualização não concede automaticamente uma licença de uso comercial. Consulte a fonte e as condições do titular antes de reutilizar uma imagem.',
    'Para encontrar uma reação, use a busca por palavras, escolha uma categoria ou navegue pelas páginas da coleção.'
  ]},
  '/privacidade':{title:'Privacidade',paragraphs:[
    'A navegação e a busca são públicas e não exigem cadastro. O termo pesquisado aparece na URL para permitir compartilhar a busca.',
    'Os GIFs e suas prévias são servidos pelo próprio portal. O botão de origem leva à página externa indicada, sujeita à política de privacidade desse serviço.',
    'Quando configuradas pela administração, as estatísticas de acesso respeitam a opção Do Not Track. Anúncios podem adotar políticas próprias. O portal não solicita senhas ou dados de pagamento.'
  ]},
  '/direitos-autorais':{title:'Créditos e direitos autorais',paragraphs:[
    'Os direitos sobre os GIFs, personagens, cenas e marcas permanecem com os respectivos titulares. Os créditos e links da seleção estão disponíveis em cada página de imagem.',
    'A indicação da fonte não equivale a uma licença. Para reutilização comercial, verifique os direitos com o titular. O portal não promete exclusividade ou autorização sobre as imagens.',
    'Solicitações relativas a um conteúdo devem identificar a URL da página e a titularidade ou autorização correspondente. Os dados institucionais disponíveis são apresentados na página Sobre.'
  ]}
};

export function exploraGifsMiddleware(content:{domain:(host:string)=>string;read:(host:string)=>Promise<PublicContent>}) {
  return async (req:Request,res:Response,next:NextFunction) => {
    if(!['GET','HEAD'].includes(req.method)||req.path==='/healthz') return next();
    try {if(content.domain(req.headers.host||'')!==DOMAIN)return next();} catch{return next();}
    try {
      const data=await content.read(req.headers.host||'');
      const seeds = new Set(seedGifs.map(g => g.source));
      const gifs = [...(data.gifs || []).filter(g => !seeds.has(g.source)), ...seedGifs];
      const media = /^\/explora\/media\/live\/([a-zA-Z0-9_-]{1,100})\.(gif|webp)$/.exec(req.path);
      if (media) {
        if (!data.gifs?.some(g => g.id === media[1])) return res.sendStatus(404);
        const base = process.env.API_BASE || process.env.NUXT_API_BASE || 'http://127.0.0.1:18081';
        const url = new URL('/v1/public/gifs/' + encodeURIComponent(media[1]!) + '/media/' + media[2], base);
        url.searchParams.set('domain', DOMAIN);
        const upstream = await fetch(url, { signal: AbortSignal.timeout(15_000) });
        if (!upstream.ok) return res.sendStatus(upstream.status === 404 ? 404 : 503);
        res.set('Cache-Control', 'public, max-age=86400, immutable');
        if (upstream.headers.get('etag')) res.set('ETag', upstream.headers.get('etag')!);
        return res.type(media[2] === 'gif' ? 'image/gif' : 'image/webp').send(Buffer.from(await upstream.arrayBuffer()));
      }
      const path=req.path.replace(/\/$/,'')||'/';
      const q=typeof req.query.q==='string'?req.query.q.trim().slice(0,120):'';
      const pageText=typeof req.query.page==='string'?req.query.page:'1';
      const pageNumber=/^[1-9]\d{0,4}$/.test(pageText)?Number(pageText):0;
      const tags=Object.entries(labels).filter(([id])=>gifs.some(g=>g.tags.includes(id))).map(([id,label])=>({id,label,count:gifs.filter(g=>g.tags.includes(id)).length}));
      const sourcePath=path.split('/');
      const tag=path.startsWith('/tags/')?tags.find(t=>path==='/tags/'+t.id):undefined;
      const selectedRaw=path.startsWith('/gifs/')?gifs.find(g=>path==='/gifs/'+((g as PublicGif).slug||g.id)):undefined;
      const gifDescription=(g:{title:string;description:string;tags:string[]})=>{const plain=(g.description||'').replace(/#[^\s#]+/g,' ').replace(/\s+/g,' ').trim();if(plain.length>=24)return descriptionText(plain);const tagNames=g.tags.map(t=>labels[t]).filter(Boolean).join(', ');return descriptionText(`GIF de ${g.title} para usar em conversas em português${tagNames?`, temas: ${tagNames}`:''}.`);};
      const selected=selectedRaw?{...selectedRaw,description:gifDescription(selectedRaw)}:undefined;
      const article=data.articles.find(a=>path==='/articles/'+encodeURIComponent(a.slug));
      if(path==='/api/content')return res.json(data);
      if(path==='/robots.txt')return res.type('text/plain').send(robotsTxt(DOMAIN));
      if(path==='/sitemap.xml'){
        const paths=['/',...Object.keys(policies),...tags.map(t=>'/tags/'+t.id),...gifs.map(g=>'/gifs/'+((g as PublicGif).slug||g.id)),...Array.from({length:Math.max(0,Math.ceil(gifs.length/PAGE_SIZE)-1)},(_,i)=>'/gifs?page='+(i+2)),...data.articles.map(a=>'/articles/'+encodeURIComponent(a.slug))];
        return res.type('application/xml').send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(p=>'<url><loc>'+xml('https://'+DOMAIN+p)+'</loc></url>').join('')+'</urlset>');
      }
      let page='listing',heading='GIFs para cada reação',description='Explore GIFs engraçados, animais e reações para compartilhar. Encontre a imagem do seu momento no Explora Slots, em português do Brasil.';
      let items=gifs,paragraphs:string[]=[];
      let noindex=path==='/buscar';
      if(path==='/buscar'){
        heading=q?'Resultados para “'+q+'”':'Buscar GIFs';
        items=q?gifs.filter(g=>normalize(g.title+' '+g.description+' '+g.tags.map(t=>labels[t]).join(' ')).includes(normalize(q))):[];
        description='Busque na coleção do Explora Slots por emoções, personagens, animais e reações.';
      } else if(tag){heading='GIFs de '+tag.label.toLocaleLowerCase('pt-BR');items=gifs.filter(g=>g.tags.includes(tag.id));description='Encontre GIFs de '+tag.label.toLocaleLowerCase('pt-BR')+' na seleção do Explora Slots. Explore as imagens, veja os detalhes e compartilhe sua próxima reação.';}
      else if(selected){page='detail';heading=selected.title;description=selected.description;}
      else if(article){page='article';heading=article.title;description=article.summary;}
      else if(policies[path]){page='info';heading=policies[path]!.title;paragraphs=policies[path]!.paragraphs;description=paragraphs[0]!;}
      else if(!['/','/gifs'].includes(path)){page='error';heading='GIF não encontrado';noindex=true;res.status(404);}
      const total=items.length;
      const pages=Math.max(1,Math.ceil(total/PAGE_SIZE));
      const visiblePages = Array.from({length:pages},(_,i)=>i+1).filter(i=>pages<=7||i===1||i===pages||Math.abs(i-pageNumber)<=1||(pageNumber<=3&&i<=5)||(pageNumber>=pages-2&&i>=pages-4));
      const pagination: (number | null)[] = [];
      visiblePages.forEach((i,index)=>{if(index&&i-visiblePages[index-1]!>1)pagination.push(null);pagination.push(i);});
      if(page==='listing'&&(!pageNumber||pageNumber>pages||sourcePath.length>3)) {page='error';heading='Página não encontrada';noindex=true;res.status(404);}
      if(page==='listing'&&!items.length)noindex=true;
      const basePath=tag?'/tags/'+tag.id:path==='/buscar'?'/buscar':'/gifs';
      const pageHref=(number:number)=>basePath+(number>1||path==='/buscar'?'?'+new URLSearchParams({...path==='/buscar'?{q}:{},...number>1?{page:String(number)}:{}}).toString():'');
      if(page==='listing'&&path==='/gifs'&&pageNumber===1)return res.redirect(301,'/');
      if(path==='/'&&pageNumber>1)return res.redirect(301,'/gifs?page='+pageNumber);
      const canonical='https://'+DOMAIN+(page==='listing'&&!tag&&path!=='/buscar'?(pageNumber>1?'/gifs?page='+pageNumber:'/'):path+(page==='listing'&&pageNumber>1?'?page='+pageNumber:''));
      return res.render('explora/layout',{data,page,heading,description:descriptionText(description),title:(page==='listing'&&!tag&&path!=='/buscar'?'GIFs e reações em português':heading)+(pageNumber>1&&page==='listing'?' — Página '+pageNumber:'')+' | Explora Slots',canonical,noindex,
        items:page==='listing'?items.slice((pageNumber-1)*PAGE_SIZE,pageNumber*PAGE_SIZE):items,selected,article,tags,tag,labels,paragraphs,q,total,pages,pageNumber,pageHref,pagination,
        related:selected?gifs.filter(g=>g.id!==selected.id&&g.tags.some(t=>selected.tags.includes(t))).slice(0,8):[],
        json:(value:unknown)=>JSON.stringify(value).replace(/</g,'\\u003c')});
    }catch(error){
      const status=(error as {getStatus?:()=>number}).getStatus?.()||503;
      return res.status(status).type('html').send('<!doctype html><html lang="pt-BR"><meta name="robots" content="noindex"><title>Explora Slots</title><h1>Conteúdo temporariamente indisponível</h1><p>Tente novamente mais tarde.</p></html>');
    }
  };
}
