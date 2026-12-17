/* Local editorial covers. Navigation stays on the original article, never on an ad. */
(() => {
'use strict';
const base='/_country-promotion/__RELEASE__/';
const host=location.hostname.replace(/^www\./,'');
const excluded=__NATIVE__;
if(excluded.includes(host)||!document.querySelector('[data-country-promotion]'))return;
const own=(q,n=document)=>n.querySelector(q), all=(q,n=document)=>[...n.querySelectorAll(q)];
const main=own('main'),front=own('.ed-front'),home=['/','/index.html'].includes(location.pathname);
if(!main||main.dataset.illustrated)return;
main.dataset.illustrated='true';
// The independent header module supplies its own editorial selection and rendering.
if(host==='embunreel.com'){
 const prepare=()=>{
  all('.er-guide-image img,.er-cover,.er-article-cover',main).forEach((im,i)=>{
   const n=im.src.match(/slots-gallery-20261217\/(\d+)\.webp/);
   if(!n)return;
   const original=im.src;
   im.loading=i<4?'eager':'lazy';
   im.onerror=()=>{im.onerror=null;im.removeAttribute('srcset');im.src=original};
   im.sizes='(max-width: 640px) 45vw, 295px';
   im.srcset=base+'224-'+n[1]+'.webp 224w, '+base+'384-'+n[1]+'.webp 384w';
  });
 };
 if(document.readyState==='complete')prepare();else addEventListener('DOMContentLoaded',prepare,{once:true});
 return;
}
const slug=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,'').replace(/[^a-z0-9]+/g,'-');
const hash=s=>[...s].reduce((h,c)=>(Math.imul(h,31)+c.charCodeAt(0))>>>0,2);
const games=__GAMES__;
const pool=[0,1,2,5,6,7,8,9,10,11,12,16,17,18,19,22,24,25,26,28,31,33,38,41,42,44,46,48,50,53,56,58,59,60,62,63,64,65,66,68,69,72,73,77,78,79,85,86,87,91,92,96,97,99,102,106,108,109,110,111,112,113,114,118,119,121,122,123,124,130,132,134,135,137,139,141,143,144,148,149,152,153,154,156,157,158,159,160,162,163,165,166,169,171,174,175,178,185,186,188,189,191,193,194,195,198,200,201,202,203,207,209,210,211,212,213,215,216,217,219,220,223,224,225,231,234,235,237,239,243,244,245,246,249,251,255,256,259,264,265,266,268,271,272,273,274,276,280,281,282,284,287,289,290,291,293,295,296,297,302,307,310,312,314,316,319,320,322,324,325,328,331,333,334,335,337,341,342,343,344,345,349,351,355,356,357,358,359,360,361,362,363,365,367,370,371,374,375,381,382,384,385,386,387,388,393,394,395,399,401,403,407,409,410,412,416];
const themes=[
 [/aztec|maya|inca|temple|treasure|pyramid/, [265,296,281,271,342,287,73,156,235]],
 [/olymp|zeus|hades|greek|god-|deus/, [337,345,220,12,324,191,198,139]],
 [/tiger|harimau|tigre|leopard|jaguar|lion/, [113,363,108,280,169,216,358]],
 [/dragon|naga|dragao|phoenix|hatch/, [50,381,387,16,275,216,354]],
 [/fortune|neko|lucky|panda|mahjong/, [17,63,331,357,255,388,149,237]],
 [/sweet|sugar|fruit|candy|bonanza|jelly/, [24,46,166,87,310,174,137,408]],
 [/bass|fish|sea|ocean|pirate|pesca/, [195,367,282,374,112,239,19,22]],
 [/west|bandito|wild-bounty|cowboy/, [158,153,302,95,126,152,403,356]],
 [/screen|layar|tela|reel|symbol|simbol|grid|rules|regras|aturan|putaran|volta|spin/, [335,59,151,201,272,412,65,246,387,276]],
 [/security|registr|akun|segur|login|support|privac|akses|account|download|pendaftar|verif|daftar/, [65,416,325,281,193,342,235,271,73,255,234,112]],
 [/pay|deposit|saque|withdraw|bank|pix|pagar|money|cash|wallet|pagamento/, [416,325,9,174,92,86,352,394,63,216]]
];
const catalog=new Map(),shown=new Set(),reserved=new Set(Array.from({length:11},(_,i)=>(hash(host)+i*73)%417));
const clean=s=>s.replace(/^\s*(?:[a-f0-9]{4,8}|ff)\s+(?=[A-Z])/,'').replace(/^\s*\d{2}\s+/,'').replace(/\s+/g,' ').trim();
const words=n=>clean(n?.textContent||'');
const local=a=>a&&a.origin===location.origin&&a.pathname!=='/'&&!a.hasAttribute('download')&&!a.closest('[data-country-promotion],.cp-extra,.cp-entry,.cp-float,footer,header,nav,form,.ad');
const key=a=>a.pathname+a.search;
function pick(url,title,unique=false) {
 const saved=catalog.get(url);
 if(saved&&(!unique||!shown.has(saved)))return saved;
 const s=slug(title+' '+url),id=hash(host+url);
 const game=games.filter(g=>('-'+s+'-').includes('-'+g+'-')).sort((a,b)=>('-'+s+'-').indexOf('-'+a+'-')-('-'+s+'-').indexOf('-'+b+'-'))[0];
 let code=game&&'g-'+game;
 if(!code||unique&&shown.has(code)){
   const candidates=themes.find(([pattern])=>pattern.test(s))?.[1]||pool;
   const choose=items=>Array.from({length:items.length},(_,i)=>items[(id+i)%items.length]).find(n=>!reserved.has(n)&&!shown.has(n));
   code=choose(candidates)??choose(pool)??pool[id%pool.length];
 }
 if(!saved)catalog.set(url,code);
 return code;
}
function img(code,large=false,urgent=false) {
 const im=document.createElement('img');
 im.width=large?384:224;im.height=large?300:175;
 im.alt='';im.className='rc-art';im.loading=urgent?'eager':'lazy';im.decoding='async';
 if(urgent)im.fetchPriority='high';
 const game=typeof code==='string';
 const src=(game?code:(large?'384-':'224-')+code)+'.webp';
 const fallback=game?pool[hash(code)%pool.length]:code;
 let attempts=0;
 im.onerror=()=>{
    im.removeAttribute('srcset');
    if(++attempts===1) im.src='/_country-promotion/slots-gallery-20261217/'+fallback+'.webp';
    else if(attempts===2) im.src=base+'224-'+pool[(hash(src)+13)%pool.length]+'.webp';
    else {im.onerror=null;im.remove()}
 };
 if(large&&!game){im.sizes='(max-width: 550px) 44vw, 345px';im.srcset=base+'224-'+code+'.webp 224w, '+base+'384-'+code+'.webp 384w'}
 im.src=base+src;
 return im;
}
function photo(url,title,large=false,priority=false,unique=false){
 const code=pick(url,title,unique);
 if(unique)shown.add(code);
 return img(code,large,priority);
}
const shortTitles={
 'Why Does a Brazilian Payment Page Appear in Philippine Gaming Guides?':'Brazilian payment pages in Philippine guides',
 'A Game Rule Says What Happens — Not When It Will Happen to You':'How to read a game rule',
 'Feedback vs. Support: What Each Channel Needs From You':'Feedback or support?',
 'Before You Trust a Support Page: Who Actually Holds Your Account?':'Who holds your account?',
 'Buffalo King Megaways: What the Source Page Tells You':'Buffalo King Megaways',
 'Berapa putaran yang tersisa?':'Sisa putaran',
 'Sebelum Anda mendaftar':'Sebelum mendaftar',
 'Membaca layar permainan':'Membaca layar',
 'Siapa di balik judul game?':'Studio di balik game',
 'গ্রিড আর প্রতীকের গাঠনিক পার্থক্য':'গ্রিড ও প্রতীক'
};
function brief(t,max){
 t=clean(t);
 if(shortTitles[t])return shortTitles[t];
 if(t.length<=max)return t;
 const first=t.split(/[:|—–] | \· | \| | \? /)[0];
 if(first.length>9&&first.length<=max)return first;
 const chunks=t.split(/\s+/);
 let line=chunks.shift();
 for(const chunk of chunks){if(line.length+chunk.length>max-1)break;line+=' '+chunk}
 return line.replace(/[,.;:–—-]+$/,'')+'…';
}
function shorten(el,limit){
 if(!el||el.childElementCount)return;
 const raw=words(el);el.title=raw;el.setAttribute('aria-label',raw);el.textContent=brief(raw,limit);
}
const inside=a=>local(a)&&!/^\/(?:topics?|category|kategori|categorias|about|contact|search|directory|library|termos|privacidade)(\/|$)/.test(a.pathname);
const index=new Map();
for(const a of all('a[href]',main)){
 if(!inside(a)||a.closest('.ed-front')||a.getAttribute('href').startsWith('#'))continue;
 const title=words(own('h2,h3,strong',a)||a)||own('img',a)?.alt||'';
 if(title.length<5)continue;
 const prev=index.get(key(a));
 const score=(a.matches('h2 a,h3 a')||own('h2,h3',a)?100:0)+Math.min(title.length,65);
 if(!prev||prev.score<score)index.set(key(a),{title,score,url:key(a)});
}
const items=[...index.values()].sort((a,b)=>Number(b.score>100)-Number(a.score>100));
function band(target,choices,count,cls){
 const grid=document.createElement('div');grid.className='rc-band '+cls;
 for(const t of choices.slice(0,count)){
  const a=document.createElement('a');a.href=t.url;a.className='rc-tile';a.title=t.title;a.setAttribute('aria-label',t.title);
  const b=document.createElement('span');b.textContent=brief(t.title,36);
  a.append(photo(t.url,t.title,true,true,true),b);grid.append(a);
 }
 if(grid.childElementCount)target.append(grid);
}
if(front){
 const layout=document.body.dataset.edition;
 const heading=own('h1',front);
 const young=own('.ed-copy,.ed-intro,.ed-briefing,.ed-panel,.ed-headline',front);
 shorten(heading,50);
 if(layout==='stack'&&host==='alokslots.com')heading.textContent='গ্রিড ও প্রতীকের পার্থক্য';
 const previous=all('.ed-story,.ed-print',front).filter(inside);
 for(const a of previous){
  const label=own('.ed-story-title,strong',a),source=index.get(key(a));
  const title=words(label)||source?.title||own('img',a)?.alt;
  if(!title)continue;
  const old=own('img',a);
  if(old){const n=old.src.match(/\/(?:art|media)\/([a-z0-9-]+)\./);if(n)shown.add('g-'+n[1]);}
  if(!old||old.hidden||old.src.includes('_reading-art')||old.src.includes('1686.webp')){
   const fresh=photo(key(a),title+' '+(source?.title||''),a.matches('.ed-print,.ed-columns a'),true,true);
   if(old)old.replaceWith(fresh);else {own('.ed-num',a)?.remove();a.prepend(fresh)}
  }else{
    old.addEventListener('error',()=>old.replaceWith(photo(key(a),title,false,true,true)),{once:true});
    if(!old.naturalWidth&&old.complete)old.replaceWith(photo(key(a),title,false,true,true));
  }
  if(label)shorten(label,a.matches('.ed-print')?27:40);
  a.title=title;
 }
 for(const f of all('.ed-fold',front)){
  const summary=own('summary',f),link=own('a[href]',f);
  if(!summary||!link)continue;
  shorten(summary,41);
  summary.prepend(photo(key(link),summary.title,false,true,true));
 }
 if(layout==='counter'){
   const t=own('.ed-copy',front);
   const set=['panduan-permainan-slot','pustaka-permainan','cara-membandingkan-platform'].map(k=>items.find(t=>t.url.includes(k))).filter(Boolean);
   band(t,[...new Set([...set,...items])],3,'rc-count');
 }else if(layout==='check'){
   const t=own('.ed-intro',front);
   band(t,items.filter(x=>/unduhan|daftar-periksa|akses-dan-keamanan/.test(x.url)),3,'rc-guide');
 }else if(layout==='atlas'){
   band(young,items.filter(x=>/f1d00ee|09b1695|367f0e1/.test(x.url)).map(x=>({...x,title:x.url.includes('f1d00ee')?'Layar kecil':x.url.includes('367f0e1')?'Sweet Bonanza':'Gulungan'})),3,'rc-atlas');
 }else if(layout==='fortune'){
   const buttons=all('.ed-option',front);
   for(const [i,b]of buttons.entries()){
    const name=['Rabbit','Tiger','Dragon'][i];if(!name)continue;
    const thumb=document.createElement('img');thumb.src=base+name+'-sm.webp';thumb.alt='';b.prepend(thumb);
   }
 }else if(layout==='studio'){
   for(const a of all('.ed-rail .ed-story',front))a.classList.add('rc-mini');
 }else if(layout==='broadsheet'){
   const columns=own('.ed-columns',front);
   const first=own('a',columns);
   if(first&&words(heading)===brief(first.title,50)&&items.length>3){
     const next=items.find(t=>!previous.some(a=>key(a)===t.url));
     if(next){
       first.href=next.url;first.title=next.title;
       const label=own('.ed-story-title',first);label.textContent=brief(next.title,40);label.setAttribute('aria-label',next.title);label.title=next.title;
       own('img',first).replaceWith(photo(next.url,next.title,true,true,true));
     }
   }
 }
 const used=new Set(all('a[href]:has(img)',front).map(key));
 const others=items.filter(t=>!used.has(t.url));
 const count=all('a img,summary img',front).length;
 if(young&&count<3&&layout!=='fortune'&&others.length)band(young,others,Math.min(3,Math.max(2,4-count)),'rc-fill');
 if(layout==='library'){
  const filter=own('.ed-filter',front);
  filter?.addEventListener('input',()=>{
   let n=0;
   for(const a of all('.ed-list .ed-story',front)){
     a.hidden=!(a.title+' '+words(a)).toLowerCase().includes(filter.value.trim().toLowerCase());
     if(!a.hidden)n++;
   }
   own('.ed-total',front).textContent=n;
  });
 }
}
const root=own('.ed-archive')||main;
const weak=im=>im.hidden||!im.src||/\/_reading-art\/|\/nusantara3\/editorial\/|\.svg(\?|$)/.test(im.src);
const articleLink=a=>inside(a)&&!a.closest('.rc-band,.ed-root:not(.ed-extra),.topic-bar,.r-topic-strip,.p-topic-nav,.pagination,[class*="breadcrumb"]')&&a.getAttribute('href')[0]!=='#';
const cards=new Set();
for(const a of all('a[href]',root)){
 if(!articleLink(a))continue;
 if(a.closest('.ed-extra,.p-section-heading,[class$="-section"] > a[href]')&&(!own('h2,h3',a)&&words(a).length<24))continue;
 if(/^(?:View all|Lihat semua|Ver todos|Ver tudo|সব দেখুন|Mulai membaca|Jelajahi panduan|Leia mais|Read the guide|Ler artigo)\s*[↗→]?$/i.test(words(a)))continue;
 const item=index.get(key(a));
 const card=a.closest('article,.p-feature,.story,.r-card,.p-book,li,.r-library-card,.p-item');
 const box=card&&card.querySelectorAll('h1,h2,h3').length<=1&&!card.querySelector('h1,.prose,.article-body')?card:a;
 if(cards.has(box)||a.closest('.rc-covered')||(!item&&!own('img',a)))continue;
 if(!item||item.title.length<5||box.matches('a')&&words(box).length<8&&!own('img',box))continue;
 if(!home&&a.closest('.prose,.article-body,.article-content,.content-body,.post-content,[itemprop="articleBody"],p'))continue;
 if(!home&&box===a&&!a.matches('h2 a,h3 a,[class*="card"],[class*="tile"]')&&!own('h2,h3',a))continue;
 if(box.matches('a')&&box.closest('h1,h2,h3,h4')&&!card)continue;
 cards.add(box);
 const originals=all('img',box).filter(im=>!im.closest('.cp-extra,[data-country-promotion]'));
 const wide=!box.matches('a,li')||!!own('h2,h3',box);
 const fill=()=>photo(item.url,item.title,wide);
 if(originals.length){
   for(const im of originals){
     if(weak(im)||im.complete&&!im.naturalWidth)im.replaceWith(fill());
     else im.addEventListener('error',()=>im.replaceWith(fill()),{once:true});
   }
   continue;
 }
 if(box.matches('a')&&box.closest('article')?.querySelector('img'))continue;
 const target=box.matches('a')?box:document.createElement('a');
 if(target!==box){
   target.href=item.url;target.className='rc-jump';target.setAttribute('aria-label',item.title);
   const prev=own('.ed-plain-link,.p-feature-art,.cover:empty',box);
   if(prev)prev.replaceWith(target);else box.prepend(target);
 }
 if(box.matches('.rail>a')){
   const head=words(box);box.title=head;box.setAttribute('aria-label',head);
   const span=document.createElement('strong');span.textContent=brief(head,48);box.replaceChildren(span);
 }
 target.prepend(fill());
 box.classList.add('rc-covered',wide?'rc-wide':'rc-row');
}
if(!home){
 const title=own('h1',main);
 const body=own('.article-body,.prose,.content-body,.post-content,.article-content,[itemprop="articleBody"]',main)||own('article',main);
 const detail=/^\/(?:articles?|read|games|jogos|permainan|panduan|koleksi|akun|ponsel|penawaran|guides|offers|accounts|artigos|guias|topik|temas)\/.+/.test(location.pathname)||/^\/[a-z-]+-vs-[a-z0-9-]+\.html$/.test(location.pathname);
 if(title&&((body&&body.querySelectorAll('p').length>=2)||detail&&main.querySelectorAll('p').length>=2)){
   const url=location.pathname+location.search,caption=words(title);
   const featured=all('img',main).find(i=>!i.closest('aside,.rc-covered,header nav,.cp-gallery,.related,.r-card,.story,.recommendations,footer')&&(i.closest('figure,.cover,.article-cover,.hero,.editorial-image,.r-prose,[class$="-pair"]')||i.width>220));
   if(!featured||weak(featured)){
     const figure=document.createElement('figure');figure.className='rc-feature';
     const fill=photo(url,caption,true,true);
     figure.append(fill);
     if(featured)featured.replaceWith(fill);else title.after(figure);
   }
 }
}
})();
