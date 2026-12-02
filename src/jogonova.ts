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
const local = [
  {id:'cobra-tropical',title:'Cobra Tropical',category:'habilidade',description:'Guie a cobrinha, pegue as frutas e cresça sem esbarrar. Use as setas do teclado ou os botões na tela.'},
  {id:'memoria-pop',title:'Memória Pop',category:'puzzle',description:'Encontre os oito pares de figuras. Toque em duas cartas por vez e tente usar o menor número de jogadas.'},
  {id:'2048',title:'2048',category:'puzzle',description:'Deslize os blocos com as setas ou os botões. Junte números iguais até chegar a 2048. Você pode continuar depois de vencer.'},
  {id:'jogo-da-velha',title:'Jogo da Velha',category:'2-jogadores',description:'Chame alguém para jogar na mesma tela. Alternem entre X e O: quem alinhar três símbolos primeiro vence.'},
  {id:'campo-minado',title:'Campo Minado',category:'puzzle',description:'Abra as casas sem encontrar uma mina. Os números indicam minas vizinhas. Ative o modo Bandeira para marcar uma casa.'},
  {id:'reflexo',title:'Reflexo Relâmpago',category:'habilidade',description:'Espere o painel ficar verde e toque o mais rápido possível. Se tocar antes da hora, tente de novo.'}
].map(g=>({...g,local:true,image:'/jogonova/thumbs/'+g.id+'.svg',source:'',sourceImage:'',sha256:''}));
export const jogoNovaGames = [...local,...external];
const normalize=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR');
const policies:Record<string,{title:string;body:string[]}>={
 '/sobre':{title:'Diversão que começa com um clique',body:['A PixelTela BR é um portal de jogos em português do Brasil. Explore por categoria, salve seus favoritos neste navegador e escolha sua próxima partida.','Os jogos identificados como PixelTela BR rodam aqui mesmo. Os demais têm uma página de apresentação com um link para jogar no Poki, onde são oferecidos por seus respectivos desenvolvedores. A PixelTela BR é independente do Poki.','As marcas, nomes e imagens dos jogos pertencem aos seus respectivos titulares. A referência visual deste portal é o catálogo do Poki.']},
 '/privacidade':{title:'Sua privacidade',body:['Você pode explorar o catálogo e jogar sem criar uma conta. Favoritos e jogos recentes são salvos apenas no armazenamento local deste navegador; você pode apagá-los a qualquer momento na página de favoritos.','Quando configuradas pela administração, ferramentas de estatística podem receber eventos de navegação. O rastreador respeita a opção Não Rastrear do navegador.','Jogos externos abrem no site do provedor. Ao acessar outro site, consulte a política de privacidade dele.']},
 '/ajuda':{title:'Vamos jogar?',body:['Como jogar? Escolha uma capa e abra a página do jogo. Os jogos PixelTela BR funcionam diretamente nesta página. Nos outros, use Jogar no Poki.','Preciso baixar algo? Os jogos locais funcionam no navegador, sem instalação. Eles oferecem controles para teclado e toque.','Como salvar um jogo? Toque no coração da página do jogo. Os favoritos ficam neste navegador, mesmo depois de fechar a página.','O jogo externo não abriu? Confira a conexão e tente abrir o provedor diretamente. A disponibilidade e as regras dos jogos externos são definidas por ele.']}
};
export function jogoNovaMiddleware(content:ContentService){
 return async(req:Request,res:Response,next:NextFunction)=>{
  let domain:string;try{domain=content.domain(req.headers.host||'');}catch{return next();}
  if(domain!==PIXELTELA_DOMAIN||['/healthz','/api/content'].includes(req.path))return next();
  try{
   const data=await content.read(req.headers.host||'');
   const path=req.path.replace(/\/$/,'')||'/';
   if(req.path!==path&&req.path!=='/')return res.redirect(301,path+(req.url.includes('?')?req.url.slice(req.url.indexOf('?')):''));
   if(path==='/robots.txt')return res.type('text/plain').send(robotsTxt(domain));
   if(path==='/sitemap.xml')return res.type('application/xml').send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+['/',...gameCategories.filter(c=>c.id!=='todos').map(c=>'/categoria/'+c.id),...jogoNovaGames.map(g=>'/jogo/'+g.id),...Object.keys(policies)].map(p=>'<url><loc>'+xml('https://'+domain+p)+'</loc></url>').join('')+'</urlset>');
   const q=typeof req.query.q==='string'?req.query.q.trim().slice(0,100):'';
   const category=gameCategories.find(c=>path==='/categoria/'+c.id&&c.id!=='todos');
   const selected=jogoNovaGames.find(g=>path==='/jogo/'+g.id);
   let page='catalog',heading='Descubra seu próximo favorito.',items=jogoNovaGames,body:string[]=[],noindex=false;
   if(category){heading='Jogos de '+category.label;items=items.filter(g=>g.category===category.id);}
   else if(selected){page='game';heading=selected.title;}
   else if(path==='/buscar'){heading=q?'Resultados para “'+q+'”':'Encontre seu próximo jogo';items=q?items.filter(g=>normalize(g.title+' '+g.description+' '+gameCategories.find(c=>c.id===g.category)?.label).includes(normalize(q))):[];noindex=true;}
   else if(path==='/favoritos'||path==='/recentes'){page='saved';heading=path==='/favoritos'?'Seus jogos favoritos':'Continue de onde parou';noindex=true;}
   else if(policies[path]){page='info';heading=policies[path].title;body=policies[path].body;}
   else if(path!=='/'){page='error';heading='Esse jogo saiu de cena.';res.status(404);noindex=true;}
   const description=selected?.description||'Jogos online em português do Brasil. Explore aventuras, carros, esportes e puzzles. Jogue os originais PixelTela BR ou descubra jogos no Poki.';
   const featured=[...local.slice(0,1),...external.filter(g=>['subway-surfers','drive-mad','monkey-mart','level-devil'].includes(g.id)),local[2],local[1],...external.filter(g=>g.category==='esportes').slice(0,2),...external.filter(g=>g.category==='carros').slice(0,2)];
   return res.render('jogonova/page',{data,page,heading,description,title:(path==='/'?'PixelTela BR — Jogos online, diversão sem pausa':heading+' | PixelTela BR'),canonical:'https://'+domain+path,noindex,path,q,category,selected,items,body,categories:gameCategories,games:jogoNovaGames,featured,related:jogoNovaGames.filter(g=>g.id!==selected?.id&&g.category===selected?.category).slice(0,8),json:(v:unknown)=>JSON.stringify(v).replace(/</g,'\\u003c')});
  }catch(error){const status=(error as {getStatus?:()=>number}).getStatus?.()||503;return res.status(status).type('html').send('<!doctype html><html lang="pt-BR"><meta name="robots" content="noindex"><title>PixelTela BR</title><h1>Voltamos em instantes</h1><p>Não foi possível carregar os jogos. Tente novamente mais tarde.</p></html>');}
 };
}
