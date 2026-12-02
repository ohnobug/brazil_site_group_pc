import type {ScreenWork} from './index';

export interface HomeSection {
 id:string;
 title:string;
 nav:string;
 href:string;
 items:ScreenWork[];
}

const normalize=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim();
export function isAmerican(work:ScreenWork):boolean{
 const country=normalize(work.country||'').replace(/\./g,'');
 return country.includes('美国')||/\b(?:estados unidos(?! mexicanos)|united states|usa|eua|us)\b/.test(country);
}

function americanSelection(works:ScreenWork[]):ScreenWork[]{
 const documentary=(work:ScreenWork)=>work.genres.some(genre=>normalize(genre)==='documentario');
 return works.filter(isAmerican).sort((a,b)=>Number(documentary(a))-Number(documentary(b))||Number(b.featured)-Number(a.featured)||(a.sortOrder??99999)-(b.sortOrder??99999)||b.updatedAt.localeCompare(a.updatedAt));
}
export function homeHero(works:ScreenWork[]):ScreenWork|undefined{
 const american=americanSelection(works);
 return american.find(work=>work.featured&&work.backdropUrl)||american[0]||works.find(work=>work.featured)||works[0];
}

/** Curate real public works, spreading different films across the homepage. */
export function homeSections(works:ScreenWork[]):HomeSection[]{
 const unique=[...new Map(works.map(work=>[work.id,work])).values()];
 unique.sort((a,b)=>Number(isAmerican(b))-Number(isAmerican(a)));
 const latest=[...unique].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)||a.title.localeCompare(b.title,'pt-BR'));
 const seen=new Set<string>();
 const sections:HomeSection[]=[];
 function add(id:string,title:string,nav:string,href:string,candidates:ScreenWork[]){
  const items=[...candidates.filter(work=>!seen.has(work.id)),...candidates.filter(work=>seen.has(work.id))].slice(0,16);
  if(!items.length)return;
  items.forEach(work=>seen.add(work.id));
  sections.push({id,title,nav,href,items});
 }
 add('cinema-americano','Cinema dos Estados Unidos','Cinema americano','/filmes',americanSelection(unique));
 add('destaques','Escolhas para a sua próxima sessão','Destaques','/catalogo',unique);
 add('recentes','Adicionados recentemente','Novidades','/catalogo?ordem=latest',latest);
 const themes=[
  ['acao','Ação em cada cena','Ação','Ação'],
  ['comedia','Comédias para relaxar','Comédia','Comédia'],
  ['suspense','Suspense do começo ao fim','Suspense','Suspense'],
  ['animacao','Mundos de animação','Animação','Animação'],
  ['romance','Histórias de amor','Romance','Romance'],
  ['terror','Terror para a noite','Terror','Terror'],
  ['drama','Dramas que ficam com você','Drama','Drama'],
  ['fantasia','Além da imaginação','Fantasia','Fantasia'],
  ['documentarios','Documentários para descobrir','Documentários','Documentário'],
 ];
 for(const [id,title,nav,genre] of themes){
  add(id,title,nav,'/catalogo?genero='+encodeURIComponent(genre),unique.filter(work=>work.genres.some(value=>normalize(value)===normalize(genre))||(id==='animacao'&&work.kind==='animation')));
 }
 const series=unique.filter(work=>work.kind==='series');
 if(series.length)add('series','Histórias em episódios','Séries','/series',series);
 const remaining=unique.filter(work=>!seen.has(work.id));
 if(remaining.length)add('descobertas','Mais filmes para descobrir','Descobertas','/catalogo',remaining);
 return sections;
}
