import type { Request, Response, NextFunction } from 'express';
import type { ContentService } from './content.service';
import external from './generated/jogonova-games.json';
import { robotsTxt } from './seo';
const xml=(v:string)=>v.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

export const PIXELTELA_DOMAIN = 'pixeltelabr.com';
export const gameCategories = [
  {id:'todos',label:'Todos os jogos',icon:'✦'}, {id:'aventura',label:'Aventura',icon:'🚀'},
  {id:'carros',label:'Carros',icon:'🏎️'}, {id:'puzzle',label:'Puzzle',icon:'🧩'},
  {id:'esportes',label:'Esportes',icon:'⚽'}, {id:'acao',label:'Ação',icon:'⚡'},
  {id:'habilidade',label:'Habilidade',icon:'🎯'}, {id:'casuais',label:'Casuais',icon:'🍭'},
  {id:'2-jogadores',label:'2 jogadores',icon:'👾'}
];
export const jogoNovaGames = external;
export const legacyGameDestinations:Record<string,string> = {
 '2048':'https://poki.com/br/g/2048',
 'jogo-da-velha':'https://poki.com/br/g/tic-tac-toe-ultimate',
 'cobra-tropical':'https://poki.com/br',
 'memoria-pop':'https://poki.com/br',
 'campo-minado':'https://poki.com/br',
 'reflexo':'https://poki.com/br'
};
const normalize=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR');
const policies:Record<string,{title:string;body:string[]}>={
 '/sobre':{title:'Diversão que começa com um clique',body:['A PixelTela BR é um catálogo de jogos em português do Brasil. Explore por categoria, salve seus favoritos neste navegador e escolha sua próxima partida.','Todas as capas levam diretamente ao jogo no Poki, em uma nova aba. A PixelTela BR é independente do Poki. Os jogos são executados no site do provedor.','As marcas, nomes e imagens dos jogos pertencem aos seus respectivos titulares. A referência visual deste portal é o catálogo do Poki.']},
 '/privacidade':{title:'Sua privacidade',body:['Você pode explorar o catálogo sem criar uma conta. Favoritos e jogos recentes são salvos apenas no armazenamento local deste navegador; você pode apagá-los a qualquer momento na página de favoritos.','Quando configuradas pela administração, ferramentas de estatística podem receber eventos de navegação. O rastreador respeita a opção Não Rastrear do navegador.','Ao escolher um jogo, você abre o Poki em outra aba. A partida e os dados coletados no site externo seguem as regras e a política de privacidade dele.']},
 '/ajuda':{title:'Vamos jogar?',body:['Como jogar? Escolha uma capa: o jogo abre diretamente no Poki, em uma nova aba.','Preciso baixar algo? Os jogos são oferecidos no navegador pelo Poki. Confira os controles e os dispositivos compatíveis na página de cada jogo.','Como salvar um jogo? Toque no coração ao lado da capa. Os favoritos ficam neste navegador, mesmo depois de fechar a página.','O jogo não abriu? Confira a conexão e tente abrir o Poki diretamente. A disponibilidade e as regras dos jogos são definidas pelo provedor.']}
};
export function jogoNovaMiddleware(content:ContentService){
 return async(req:Request,res:Response,next:NextFunction)=>{
  let domain:string;try{domain=content.domain(req.headers.host||'');}catch{return next();}
  if(domain!==PIXELTELA_DOMAIN||['/healthz','/api/content'].includes(req.path))return next();
  try{
   const data=await content.read(req.headers.host||'');
   const guides=data.articles.filter(a=>a.language==='pt-BR' && /^(?:editorial-pixeltelabr-com-|lt20261225-ptb-|ex60_)/.test(a.id) && /^[a-z0-9-]+$/.test(a.slug));
   const path=req.path.replace(/\/$/,'')||'/';
   if(req.path!==path&&req.path!=='/')return res.redirect(301,path+(req.url.includes('?')?req.url.slice(req.url.indexOf('?')):''));
   if(path==='/robots.txt')return res.type('text/plain').send(robotsTxt(domain));
   if(path==='/sitemap.xml')return res.type('application/xml').send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+['/',...gameCategories.filter(c=>c.id!=='todos').map(c=>'/categoria/'+c.id),...Object.keys(policies),...guides.map(a=>'/articles/'+a.slug)].map(p=>'<url><loc>'+xml('https://'+domain+p)+'</loc></url>').join('')+'</urlset>');
   const guide=guides.find(a=>path==='/articles/'+a.slug);
   if(guide){
    const blocks=Array.from(guide.body.matchAll(/<(p|h2)>([\s\S]*?)<\/\1>/gi)).filter(m=>!/(href|src)=/i.test(m[2])).map(m=>({tag:m[1],text:m[2].replace(/<[^>]+>/g,'')}));
    const localImages=Array.from(guide.body.matchAll(/<figure>\s*<img\s+src="(\/jogonova\/thumbs\/[a-z0-9-]+\.webp)"(?:\s+width="(\d{2,4})")?(?:\s+height="(\d{2,4})")?\s+alt="([^"]{1,240})"[^>]*>\s*<figcaption>([^<]{0,240})<\/figcaption>\s*<\/figure>/gi)).map(m=>({src:m[1],width:m[2]||'384',height:m[3]||'300',alt:m[4],caption:m[5]}));
    return res.render('jogonova/guide',{data,guide,blocks,localImages,guides,canonical:'https://'+domain+path});
   }
   const q=typeof req.query.q==='string'?req.query.q.trim().slice(0,100):'';
   const category=gameCategories.find(c=>path==='/categoria/'+c.id&&c.id!=='todos');
   const selected=jogoNovaGames.find(g=>path==='/jogo/'+g.id);
   if(selected)return res.redirect(302,selected.source);
   const legacy=Object.entries(legacyGameDestinations).find(([id])=>path==='/jogo/'+id);
   if(legacy)return res.redirect(302,legacy[1]);
   let page='catalog',heading='Descubra seu próximo favorito.',items=jogoNovaGames,body:string[]=[],noindex=false;
   if(category){heading='Jogos de '+category.label;items=items.filter(g=>g.category===category.id||(category.id==='2-jogadores'&&g.id==='tic-tac-toe-3'));}
   else if(path==='/buscar'){heading=q?'Resultados para “'+q+'”':'Encontre seu próximo jogo';items=q?items.filter(g=>normalize(g.title+' '+g.description+' '+gameCategories.find(c=>c.id===g.category)?.label).includes(normalize(q))):[];noindex=true;}
   else if(path==='/favoritos'||path==='/recentes'){page='saved';heading=path==='/favoritos'?'Seus jogos favoritos':'Continue de onde parou';noindex=true;}
   else if(policies[path]){page='info';heading=policies[path].title;body=policies[path].body;}
   else if(path!=='/'){page='error';heading='Esse jogo saiu de cena.';res.status(404);noindex=true;}
   const description='Descubra jogos no Poki com a seleção da PixelTela BR em português do Brasil. Explore aventuras, carros, esportes e puzzles e abra sua próxima partida.';
   const featured=['subway-surfers','drive-mad','monkey-mart','level-devil','drift-boss','stickman-hook','retro-bowl','blocky-blast-puzzle','penalty-shooters-2','tic-tac-toe-3'].map(id=>jogoNovaGames.find(g=>g.id===id)!);
   return res.render('jogonova/page',{data,guides,page,heading,description,title:(path==='/'?'PixelTela BR — Jogos online, diversão sem pausa':heading+' | PixelTela BR'),canonical:'https://'+domain+path,noindex,path,q,category,items,body,categories:gameCategories,games:jogoNovaGames,featured,json:(v:unknown)=>JSON.stringify(v).replace(/</g,'\\u003c')});
  }catch(error){const status=(error as {getStatus?:()=>number}).getStatus?.()||503;return res.status(status).type('html').send('<!doctype html><html lang="pt-BR"><meta name="robots" content="noindex"><title>PixelTela BR</title><h1>Voltamos em instantes</h1><p>Não foi possível carregar os jogos. Tente novamente mais tarde.</p></html>');}
 };
}
