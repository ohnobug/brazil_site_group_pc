import type {Request,Response,NextFunction} from 'express';
import type {ContentService} from './content.service';
import {robotsTxt} from './seo';
import expansion from './generated/portal-expansion.json';
import detailFacts from './generated/portal-detail-facts.json';
import projectStories from './generated/portal-project-details.json';
import detailMedia from './generated/portal-detail-media.json';

export interface PortalEntry {id:string;title:string;credit:string;category:string;summary:string;source:string;rtp?:number;palette?:string[];hasImage?:boolean;release?:string;variance?:string;lines?:number;maxWin?:number;}
interface GameDetail {id:string;source:string;collected:string;features:string[];themes:string[];layout?:string;minBet?:number;maxBet?:number;hitFrequency?:number;type?:string;publisher?:string;}
interface ProjectStory {overview:string;reading:string;highlights:string[];tools?:string[];contributors?:string[];published?:string;}
interface DetailImage {projectId:string;image:string;source:string;width:number;height:number;}
export const portalSites={
 'jogopixelbr.com.br':{brand:'JogoPixel BR',kind:'catalog',description:'Slots com a energia do Brasil. Explore jogos, temas e provedores em um catálogo editorial em português brasileiro.'},
 'telaflixbrasil.com.br':{brand:'TelaFlix Brasil',kind:'gallery',description:'Inspiração para criar. Uma seleção de identidade visual, interfaces e direção de arte para jogos, com um olhar brasileiro.'}
} as const;
export const slotEntries:PortalEntry[]=[
 {id:'reels-of-rio',title:'Reels of Rio',credit:'Spinomenal',category:'carnaval',rtp:93.31,summary:'Máscaras, tambores e luzes de neon em uma leitura vibrante do carnaval carioca. Um jogo de cinco rolos e 30 linhas com uma identidade visual cheia de ritmo.',source:'https://slotcatalog.com/en/slots/Reels-Of-Rio'},
 {id:'carnaval-forever',title:'Carnaval Forever',credit:'Betsoft',category:'carnaval',summary:'O desfile toma conta dos rolos. Personagens, fantasias e instrumentos constroem a atmosfera de uma noite de carnaval, em uma apresentação de cinco rolos e dez linhas.',source:'https://slotcatalog.com/en/slots/Carnaval-Forever'},
 {id:'king-of-samba',title:'King of Samba',credit:'AvatarUX',category:'carnaval',summary:'Uma avenida iluminada, figurinos exuberantes e o som imaginado dos tambores. A festa brasileira inspira os personagens e o cenário deste título da AvatarUX.',source:'https://respinix.com/demo/king-of-samba/'},
 {id:'copacabana-megaways',title:'Copacabana Megaways',credit:'Red Tiger',category:'praia',rtp:92.08,summary:'A orla de Copacabana encontra os rolos variáveis da mecânica Megaways. A praia carioca é o ponto de partida para esta experiência tropical da Red Tiger.',source:'https://slotcatalog.com/en/slots/Copacabana-Megaways'},
 {id:'brazil-carnival',title:'Brazil Carnival',credit:'Mancala Gaming',category:'carnaval',summary:'Confetes, dançarinas e uma cidade em festa formam o cenário. Um catálogo de símbolos inspirado nas cores e nos instrumentos do carnaval brasileiro.',source:'https://www.slotstemple.com/us/free-slots/brazil-carnival/'},
 {id:'jeitinho-brasileiro',title:'Jeitinho Brasileiro',credit:'Pragmatic Play',category:'brasil',summary:'Araras, futebol, chinelos e capoeira em uma coleção de símbolos reconhecíveis. Uma interpretação bem-humorada de referências do cotidiano brasileiro.',source:'https://www.pragmaticplay.com/en/games/jeitinho-brasileiro/'},
 {id:'rio-carnival',title:'Rio Carnival',credit:'Novomatic',category:'carnaval',summary:'Uma interpretação clássica da festa carioca, com símbolos de carnaval e rodadas extras. As regras e a tabela de pagamentos devem ser conferidas no material oficial do jogo.',source:'https://www.novomatic.com/en/products/gaming/games/rio-carnival'},
 {id:'cash-a-cabana',title:'Cash-a-Cabana',credit:'Play’n GO',category:'palco',summary:'Cortinas azuis e detalhes dourados em uma atmosfera de cabaré. A direção de arte se concentra no palco, nas personagens e no brilho de uma apresentação noturna.',source:'https://www.playngo.com/games/cash-a-cabana'}
];
export const designEntries:PortalEntry[]=[
 {id:'bozo-br',title:'Bozó BR — 100% brasileiro',credit:'Créditos no projeto original',category:'identidade',summary:'Verde e amarelo, formas geométricas e tipografia marcante. Uma identidade brasileira que conecta marca e experiência digital sem perder personalidade.',source:'https://www.behance.net/gallery/188159035/Bozo-BR-Cassino-Brasileiro-UXUI-Game-Design',palette:['#073f35','#f4cc24','#0c1917']},
 {id:'betwaves',title:'BetWaves — design de experiência',credit:'Ando Ananyan',category:'interface',summary:'Uma interface de alto contraste com detalhes dourados. A composição organiza navegação, categorias e conteúdo entre telas de computador e celular.',source:'https://www.behance.net/gallery/213696465/Casino-Website-Design-UIUX',palette:['#171510','#ffa600','#fefefe']},
 {id:'bellagio',title:'Bellagio — interface em movimento',credit:'Alexander Kovalenko',category:'mobile',summary:'Uma linguagem digital que aproxima telas desktop e mobile. O verde elétrico guia a atenção sobre uma base escura, combinando ilustração e interface.',source:'https://www.behance.net/gallery/235268593/Online-Casino-Design-UIUX-for-the-Game-Industry',palette:['#142016','#76e741','#ffffff']},
 {id:'betbull',title:'BetBull — universo visual',credit:'Créditos no projeto original',category:'direcao-de-arte',summary:'Iluminação quente, elementos tridimensionais e uma linguagem dourada. Um estudo de como a direção de arte pode unificar uma experiência em diferentes dispositivos.',source:'https://www.behance.net/gallery/195583029/Online-Casino-Betting-Gambling',palette:['#38241a','#ddb06d','#101111']},
 {id:'betline',title:'Betline — presença digital',credit:'Yaroslav Yakovishin',category:'direcao-de-arte',summary:'Objetos de cena, materiais metálicos e telas com uma estética escura. O projeto explora profundidade, contraste e apresentação de uma plataforma digital.',source:'https://www.behance.net/gallery/192366101/Betlinepro',palette:['#191715','#d8b566','#8b52d3']},
 {id:'wolf777',title:'Wolf777 — um sistema para jogar',credit:'Juicy ART',category:'interface',summary:'Categorias, personagens e navegação lateral em uma experiência de entretenimento. Um exemplo de organização de muitos tipos de conteúdo em um mesmo sistema.',source:'https://www.behance.net/gallery/102844425/CASINO-Wolf777',palette:['#151a1c','#e8b923','#f8f5ed']},
 {id:'pokerhouse',title:'PokerHouse — produto em foco',credit:'Créditos no projeto original',category:'interface',summary:'Verde intenso sobre preto, objetos 3D e hierarquia de navegação. O projeto reúne categorias de produto em uma interface visualmente consistente.',source:'https://www.behance.net/gallery/243228045/PokerHouse-Poker-Room-Online-Casino-Betting',palette:['#151b19','#53c958','#d4e6da']},
 {id:'piratechest',title:'PirateChest — direção de arte',credit:'Créditos no projeto original',category:'direcao-de-arte',summary:'Um universo de piratas apresentado com personagens, baús e luz dramática. A ambientação sustenta a identidade do projeto do primeiro contato às telas de conteúdo.',source:'https://www.behance.net/gallery/128715173/PirateChest-Casino-Landing-Page',palette:['#231616','#f6c449','#ea389d']}
];
const catalogs=[{id:'carnaval',label:'Carnaval'},{id:'praia',label:'Praia e Rio'},{id:'brasil',label:'Cultura brasileira'},{id:'palco',label:'Palco e espetáculo'},{id:'futebol',label:'Futebol'},{id:'outros',label:'Outros jogos'}];
const designs=[{id:'identidade',label:'Identidade visual'},{id:'interface',label:'UI/UX'},{id:'direcao-de-arte',label:'Direção de arte'},{id:'mobile',label:'Mobile'}];
// Source facts stay in a dated, reviewable snapshot; do not request reference sites at runtime.
for(const row of expansion.slots as PortalEntry[]){const existing=slotEntries.find(g=>g.id===row.id);if(existing)Object.assign(existing,row);else slotEntries.push(row);}
designEntries.push(...expansion.design as PortalEntry[]);
Object.assign(slotEntries.find(g=>g.id==='rio-carnival')!,{lines:50});
Object.assign(slotEntries.find(g=>g.id==='cash-a-cabana')!,{release:'2023-01-05'});
Object.assign(slotEntries.find(g=>g.id==='brazil-carnival')!,{rtp:95,lines:25});
Object.assign(slotEntries.find(g=>g.id==='jeitinho-brasileiro')!,{rtp:95.5,lines:25,maxWin:10500,release:'2024-01-08',variance:'Média',source:'https://slotcatalog.com/en/slots/Jeitinho-Brasileiro'});
Object.assign(designEntries.find(g=>g.id==='bozo-br')!,{credit:'Mylena M Queiroz / Mônica Carvalho'});
slotEntries.sort((a,b)=>Number(a.hasImage===false)-Number(b.hasImage===false));
const normalize=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR');
const xml=(v:string)=>v.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
export function brazilPortalsMiddleware(content:ContentService){
 return async(req:Request,res:Response,next:NextFunction)=>{
  let host:string;try{host=content.domain(req.headers.host||'');}catch{return next();}
  const site=portalSites[host as keyof typeof portalSites];
  if(!site||['/healthz','/api/content'].includes(req.path))return next();
  try{
   const data=await content.read(req.headers.host||''),gallery=site.kind==='gallery';
   const entries=gallery?designEntries:slotEntries,categories=gallery?designs:catalogs;
   const path=req.path.replace(/\/+$/,'')||'/';
   if(req.path!==path)return res.redirect(301,path+(req.url.includes('?')?req.url.slice(req.url.indexOf('?')):''));
   const base='https://'+host,prefix=gallery?'/projeto/':'/jogo/';
   const info:Record<string,{title:string;paragraphs:string[]}>= {
    '/sobre':{title:gallery?'Um olhar brasileiro para o design de jogos':'Conheça a JogoPixel BR',paragraphs:gallery?['A TelaFlix Brasil é uma seleção editorial independente de projetos de design para jogos. Reunimos referências de identidade, interfaces e direção de arte para profissionais e pessoas curiosas por criação visual.','As descrições e a navegação estão em português do Brasil. Os projetos selecionados podem ter origem em diferentes países. As imagens preservam o idioma e a identidade do trabalho original.','Cada projeto tem um link para a publicação original no Behance, onde você pode consultar a autoria completa. A seleção não representa contratação, patrocínio ou parceria com os criadores. Não oferecemos apostas.']:['A JogoPixel BR é um catálogo editorial de jogos com temas brasileiros e tropicais. A navegação, as descrições e os guias são escritos em português do Brasil.','A estrutura de descoberta tem como referência o SlotCatalog. As marcas, jogos e imagens pertencem aos seus respectivos titulares; este portal é independente.','As fichas são referências editoriais consultadas em 3 de dezembro de 2026. Configurações podem variar entre versões. O portal não opera jogos, não recebe depósitos e não promete resultados.']},
    '/privacidade':{title:'Privacidade',paragraphs:['Você pode navegar sem criar uma conta. Ao usar o botão Salvar, os identificadores dos itens ficam somente no armazenamento local deste navegador. A página Salvos permite apagar essa coleção.','As estatísticas de acesso, quando configuradas pela administração, utilizam a identificação deste site e respeitam a opção Não Rastrear. Anúncios administrados pelo site podem carregar conteúdo de terceiros.','Links para fontes abrem sites independentes, sujeitos às próprias políticas. Não coletamos dados de pagamento e não recebemos apostas.']},
    '/guia':{title:gallery?'Como observar um projeto de design':'Como ler uma ficha de slot',paragraphs:gallery?['Comece pela hierarquia: observe o que chama atenção e se os elementos ajudam a encontrar o conteúdo. Depois, compare a apresentação em telas grandes e pequenas.','Observe o contraste da tipografia, a consistência dos componentes, o ritmo das imagens e o papel das cores. A identidade deve continuar reconhecível nas diferentes telas.','Consulte o projeto original para conhecer o contexto, o processo e os créditos. Uma imagem de apresentação não confirma que a interface foi implementada ou testada com usuários.']:['O tema descreve a linguagem visual; o provedor identifica o desenvolvedor. Conhecer o tema não permite prever o resultado de uma rodada.','RTP é uma referência teórica calculada sobre um grande número de rodadas. Não é uma previsão de retorno individual. O valor pode variar conforme a versão e deve ser confirmado na tabela de pagamentos do próprio jogo.','Volatilidade descreve a variação dos resultados, sem garantir frequência ou valor de ganhos. Consulte regras, limites e versão no material original.','Conteúdo para maiores de 18 anos. Apostas envolvem risco de perda. Estabeleça limites de tempo e dinheiro e procure apoio se o jogo causar dificuldades.']}
   };
   if(path==='/robots.txt')return res.type('text/plain').send(robotsTxt(host));
   if(path==='/sitemap.xml'){
    const paged=(p:string,count:number)=>Array.from({length:Math.max(1,Math.ceil(count/24))},(_,i)=>p+(i?'?pagina='+(i+1):''));
    const routes=[...paged('/',entries.length),...categories.flatMap(c=>paged('/categoria/'+c.id,entries.filter(g=>g.category===c.id).length)),...entries.map(g=>prefix+g.id),...Object.keys(info),'/noticias',...data.articles.map(a=>'/noticia/'+a.slug)];
    return res.type('application/xml').send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+routes.map(p=>'<url><loc>'+xml(base+p)+'</loc></url>').join('')+'</urlset>');
   }
   const query=(key:string)=>typeof req.query[key]==='string'?(req.query[key] as string).trim().slice(0,100):'';
   const q=query('q'),provider=query('provedor'),sort=query('ordem'),theme=query('tema');
   const category=categories.find(c=>path==='/categoria/'+c.id),entry=entries.find(g=>path===prefix+g.id);
   let mode='list',heading=gallery?'Ideias que merecem um olhar.':'Slots com a energia do Brasil.',paragraphs:string[]=[],noindex=Object.keys(req.query).some(k=>k!=='pagina');
   let items=entries.filter(g=>(!q||normalize(g.title+' '+g.credit+' '+g.summary).includes(normalize(q)))&&(!provider||g.credit===provider)&&(!(category?.id||theme)||g.category===(category?.id||theme)));
   if(sort==='az')items=[...items].sort((a,b)=>a.title.localeCompare(b.title,'pt-BR'));
   if(sort==='rtp'&&!gallery)items=[...items].sort((a,b)=>(b.rtp||0)-(a.rtp||0));
   if(category)heading=category.label;
   else if(path==='/buscar')heading=q?'Resultados para “'+q+'”':gallery?'Explore a seleção':'Encontre um jogo';
   else if(path==='/salvos'){heading=gallery?'Sua coleção de referências':'Seus jogos salvos';noindex=true;mode='saved';}
   else if(entry){mode='detail';heading=entry.title;}
   else if(info[path]){mode='info';heading=info[path].title;paragraphs=info[path].paragraphs;}
   else if(path==='/provedores'&&!gallery){mode='providers';heading='Quem cria os jogos';}
   else if(path==='/noticias'){mode='news';heading=gallery?'Leituras sobre criação':'Novidades e leituras';}
   const article=data.articles.find(a=>path==='/noticia/'+a.slug);
   if(article){mode='article';heading=article.title;}
   else if(!entry&&!category&&!info[path]&&!['/','/buscar','/salvos','/noticias',...(!gallery?['/provedores']:[])].includes(path)){mode='error';heading='Página não encontrada';res.status(404);noindex=true;}
   const total=items.length,pageSize=24,pageCount=Math.max(1,Math.ceil(total/pageSize));
   const pageValue=query('pagina'),pageNo=pageValue&&/^[1-9]\d{0,3}$/.test(pageValue)?Number(pageValue):1;
   const pageUrl=(page:number)=>{const params=new URLSearchParams();for(const key of ['q','tema','provedor','ordem']){const value=query(key);if(value)params.set(key,value);}if(page>1)params.set('pagina',String(page));return path+(params.size?'?'+params:'');};
   if(mode==='list'){
    if((pageValue&&!/^[1-9]\d{0,3}$/.test(pageValue))||pageNo>pageCount){mode='error';heading='Página não encontrada';res.status(404);noindex=true;}
    else items=items.slice((pageNo-1)*pageSize,pageNo*pageSize);
   }
   const description=entry?.summary||article?.summary||site.description;
   const facts=(detailFacts as GameDetail[]).find(f=>f.id===entry?.id);
   const story=entry&&gallery?(projectStories as Record<string,ProjectStory>)[entry.id]:undefined;
   const pictures=(detailMedia as DetailImage[]).filter(m=>m.projectId===entry?.id);
   const related=entries.filter(g=>g.id!==entry?.id).map((g,index)=>({g,index,score:(entry?.credit!=='Créditos no projeto original'&&g.credit===entry?.credit?2:0)+(g.category===entry?.category?1:0)})).sort((a,b)=>b.score-a.score||a.index-b.index).slice(0,6).map(row=>row.g);
   return res.render(host+'/page',{data,site,gallery,host,base,prefix,path,mode,heading,description,title:heading+' | '+site.brand,canonical:base+path+(mode==='list'&&pageNo>1?'?pagina='+pageNo:''),noindex,q,provider,sort,theme,category,entry,entries,items,total,pageNo,pageSize,pageCount,pageUrl,categories,paragraphs,article,facts,story,pictures,related,providers:[...new Set(entries.map(g=>g.credit))],image:(id:string)=>'/'+host+'/images/'+id+'.webp',categoryLabel:(id:string)=>categories.find(c=>c.id===id)?.label||id});
  }catch(error){const status=(error as {getStatus?:()=>number}).getStatus?.()||503;return res.status(status).type('html').send('<!doctype html><html lang="pt-BR"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>'+site.brand+'</title><h1>Voltamos em instantes</h1><p>Não foi possível carregar o conteúdo. Tente novamente mais tarde.</p></html>');}
 };
}
