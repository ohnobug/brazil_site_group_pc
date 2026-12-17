/* Runs only on the canonical landing page. CMS data and forms are read at render time. */
(() => {
'use strict';
const [domain,layout,base] = EDITION_SPEC;
if (!['/','/index.html'].includes(location.pathname) || location.hostname.replace(/^www\./,'')!==domain ||
    document.body.dataset.edition || document.querySelector('[data-ed-header]')) return;
const [shape,nav,flow,phone,theme,family] = layout;
const q=(s,root=document)=>root.querySelector(s);
const all=(s,root=document)=>Array.from(root.querySelectorAll(s));
const text=n=>(n?.textContent||'').replace(/\s+/g,' ').trim();
const node=(name,cls='',content='')=>{const t=document.createElement(name);if(cls)t.className=cls;if(content)t.textContent=content;return t};
const el=(cls,...children)=>{const t=node('div',cls);t.append(...children.filter(Boolean));return t};
const link=(href,label,cls='ed-link')=>{const t=node('a',cls,label);t.href=href;return t};
const btn=(label,cls)=>{const b=node('button',cls,label);b.type='button';return b};
const image=(src,alt)=>{const t=node('img','ed-image');t.src=src;t.alt=alt;t.decoding='async';t.addEventListener('error',()=>{t.hidden=true;t.parentElement?.classList.add('ed-missing')},{once:true});return t};
const local=a=>a && a.origin===location.origin && /^https?:$/.test(a.protocol) && !a.getAttribute('href').startsWith('#');
const lang=document.documentElement.lang.split('-')[0];
const [read,more,label,search,menu,topics,reset]=({
 id:['Baca panduan','Bacaan lainnya','Pilihan redaksi','Cari','Menu','Topik','Semua'],
 pt:['Ler artigo','Mais leituras','Em destaque','Buscar','Menu','Assuntos','Tudo'],
 bn:['পড়ুন','আরও পড়ুন','বাছাই করা লেখা','খুঁজুন','মেনু','বিষয়','সব'],
 fil:['Basahin','Iba pang babasahin','Tampok','Hanapin','Menu','Mga paksa','Lahat'],
 en:['Read the story','Further reading','In focus','Search','Menu','Topics','All']
})[lang]||['Read','More','Featured','Search','Menu','Topics','All'];
const main=q('main'),header=q('header');
const coverNames={'Fortune Rabbit':'Rabbit1686.webp','Fortune Tiger':'Tiger1686.webp','Fortune Dragon':'Dragon1686.webp','Starlight Princess 1000':'Starlight-Princess-1000_339x180.png','Gates of Olympus 1000':'Gates-of-Olympus_1000_339x180.png'};
const art=name=>base+'art/'+coverNames[name];
const h=(title)=>node('h1','ed-title',title),p=copy=>node('p','ed-deck',copy),tag=title=>node('span','ed-label',title);
const pad=n=>String(n+1).padStart(2,'0');
const num=i=>node('span','ed-num',pad(i));
const titleOf=(a)=>text(q('h2,h3,strong',a))||text(a)||a.getAttribute('aria-label')||q('img',a)?.alt||'';
function portal(){
  const area=shape==='books'?q('#conteudo'):shape==='editor'?q('#loader'):main;
  if(!area)return;
  document.body.dataset.edition=shape;
  if(shape==='editor')return;
  const settings={
    motor:['Garagem','Carros por categoria','/carros?tipo='],
    anime:['Caderno de cultura japonesa','Guias da comunidade','/guias/'],
    cinema:['Programação','Ir para uma seleção','h2'],
    reactions:['Explore por reação','Escolha um tema','/tags/'],
    review:['Roteiro de leitura','Comparações e guias','#'],
    language:['Caderno de inglês','Estude por assunto','h2'],
    catalog:['Biblioteca de jogos','Catálogo e filtros','h2'],
    books:['Na estante','Livros e autores','/livro'],
    news:['Pauta do dia','Leia em destaque','/conteudo/'],
    portfolio:['Índice visual','Projetos por categoria','/categoria/'],
    arcade:['Escolha seu estilo','Categorias de jogos','/categoria/']
  };
  const [name,desc,selector]=settings[shape];
  const bar=node('nav','ed-portal ed-root ed-'+shape);
  bar.setAttribute('aria-label',desc);bar.append(node('strong','',name));
  const seen=new Set();
  const choices=selector==='h2'?all('h2',area).filter(t=>!t.closest('[hidden],dialog')&&text(t)&&!text(t).startsWith('Nenhum')):all('a[href]',area).filter(a=>a.getAttribute('href').startsWith(selector)&&a.origin===location.origin);
  if(!choices.length&&shape==='books')choices.push(...all('a[href]',area).filter(a=>local(a)&&text(a).length>3));
  for(const a of choices){
    const heading=a.tagName==='H2';
    if(heading&&!a.id)a.id='ed-part-'+seen.size;
    const url=heading?'#'+a.id:a.getAttribute('href');
    if(!url||url==='#'||seen.has(url)||!text(a)||(url[0]==='#'&&!document.getElementById(url.slice(1))))continue;
    seen.add(url);
    const caption=(text(q('strong,b,h3',a))||text(a)).replace(/[\uE000-\uF8FF]/g,'').trim();
    const item=link(url,caption,'ed-jump');item.title=caption;
    if(['books','news','cinema','language'].includes(shape))item.prepend(num(seen.size-1));
    bar.append(item);
    if(seen.size>=(['news','books','anime'].includes(shape)?3:6))break;
  }
  if(seen.size)area.prepend(bar);
}
if(nav==='native'){portal();return}
if(!main||!header||!q('h1',main)||!q('a[href]',main))return;
const original=q('h1',main),brandNode=q('a[href="/"],a[href="index.html"]',header);
if(!brandNode)return;
const brandCopy=brandNode.cloneNode(true);
all('small,i,svg,[aria-hidden=true],img',brandCopy).forEach(n=>n.remove());
const brand=brandNode.getAttribute('aria-label')||text(brandCopy)||text(original);
const oldLinks=all('a[href]',main).filter(local);
const byUrl=new Map();
for(const a of oldLinks){
  const url=a.getAttribute('href'),title=titleOf(a).replace(/^\d\d(?=\s|[A-Za-z\u0980-\u09ff])\s*/,'').replace(/[↗→]\s*$/,'').trim();
  if(!title||title.length<3)continue;
  const old=byUrl.get(a.href);
  const img=q('img',a);
  const media=img&&!/\/editorial\/(account|mobile|reading)-v2|\/_reading-art\/|\.svg($|\?)/i.test(img.src)?img.src:'';
  const match=Object.keys(coverNames).find(n=>(title+' '+(img?.alt||'')).toLowerCase().includes(n.toLowerCase()));
  const clean=match?art(match):media;
  const item={url,title,pic:clean,alt:match||img?.alt||title,sub:text(q('p',a)),match};
  if(!old||(!old.pic&&clean)||(!old.match&&match)||(!old.pic&&title.length>old.title.length))byUrl.set(a.href,item);
}
const entries=[...byUrl.values()];
if(entries.length<2)return;
const media=entries.filter(t=>t.pic).filter((t,i,arr)=>arr.findIndex(x=>x.pic===t.pic)===i);
const texts=entries.filter((t,i,arr)=>t.title.length>10&&!/^\/(topics\/|category\/|directory$|library$|guides$|games$|about$)/.test(t.url)&&arr.findIndex(a=>a.title===t.title)===i);
const stories=texts.length>=3?texts:entries;
const choose=(needle)=>entries.find(t=>t.url.includes(needle))||stories[0];
const lead=family==='compare'?oldLinks[0]?.getAttribute('href'):family==='catalog'?media[0]?.url:stories[0].url;
const focus=q('[data-slot-reading] a[href]',main);
const generic=q('.p-hero,.r-hero,.r-catalog-hero,.r-journal-hero',main)||header.classList.contains('masthead');
const subject=text(focus).split(' — ')[0];
const featureTitle=subject.length>5&&subject.length<72?subject:stories.find(t=>t.title.length>20&&t.title.length<86&&!t.title.endsWith('…'))?.title;
const heroTitle=generic&&featureTitle?featureTitle:text(original);
const intro=text(q('h1 + p',original.parentElement))||text(q('.deck,.intro p',main));
const head=node('header','ed-root ed-header ed-'+nav);
head.setAttribute('data-ed-header','');
const logo=link(brandNode.getAttribute('href'),brand,'ed-logo tw-shrink-0');
const mark=q('svg,img',brandNode)?.cloneNode(true);
if(mark){mark.setAttribute('aria-hidden','true');logo.prepend(mark)}
const links=node('nav','ed-nav');links.setAttribute('aria-label',menu);
const used=new Set([brandNode.href]);
for(const a of all('a[href]',header)){
 if(!local(a)||used.has(a.href))continue;
 const label=text(a)||a.getAttribute('aria-label')||a.title;
 if(!label)continue;
 used.add(a.href);links.append(link(a.getAttribute('href'),label.replace(/↗/g,'').trim(),'ed-tab'));
}
const toggle=btn(menu,'ed-toggle');
links.id='ed-navigation';toggle.setAttribute('aria-controls',links.id);toggle.setAttribute('aria-expanded','false');
toggle.onclick=()=>{const open=head.classList.toggle('ed-open');toggle.setAttribute('aria-expanded',String(open))};
head.addEventListener('keydown',e=>{if(e.key==='Escape'&&head.classList.contains('ed-open')){toggle.click();toggle.focus()}});
const form=q('form',header)?.cloneNode(true);
if(form){
 form.className='ed-search';
 const input=q('input:not([type=hidden])',form);
 if(input){input.setAttribute('aria-label',input.getAttribute('aria-label')||input.placeholder||search);input.placeholder=input.placeholder||search}
 all('label',form).forEach(n=>n.className='ed-sr');
 if(q('button',form))q('button',form).textContent=search;
}
const tools=el('ed-tools',form,toggle);
if(nav==='mast'||nav==='ribbon'||nav==='split'||nav==='center'){
 const slot=el('ed-sponsor');const attach=()=>{const ad=q(':scope > .cp-entry',head);if(ad){slot.append(ad);tools.prepend(slot);watch.disconnect()}};
 const watch=new MutationObserver(attach);watch.observe(head,{childList:true});setTimeout(()=>watch.disconnect(),10000);
}
if(nav==='mast'||nav==='ribbon')head.append(el('ed-row',logo,tools),links);
else if(nav==='center')head.append(links,logo,tools);
else if(nav==='split')head.append(el('ed-row',logo,links),tools);
else head.append(logo,links,tools);
const section=node('section','ed-root ed-front ed-'+shape);
const shown=new Set();
const story=(t,i,show=false)=>{
 const a=link(t.url,'','ed-story');
 const draw=show&&t.pic&&!shown.has(t.pic);if(draw)shown.add(t.pic);
 a.append(draw?image(t.pic,t.alt):num(i),node('span','ed-story-title',t.title));
 return a;
};
const list=(items,show=false)=>el('ed-list',...items.map((t,i)=>story(t,i,show)));
const posters=(items)=>el('ed-prints',...items.map(t=>{
 const a=link(t.url,'','ed-print');a.append(image(t.pic,t.alt),node('strong','',t.alt));return a
}));
const action=(t,caption=read)=>link(t.url,caption,'ed-action');
const copy=(title,desc,url)=>el('ed-copy',h(title),desc&&p(desc),url&&action({url}));
const rail=(items)=>el('ed-rail',node('h2','ed-subhead',more),list(items,true));
function custom(){
 if(shape==='fortune'){
  const games=['Fortune Rabbit','Fortune Tiger','Fortune Dragon'].map(name=>({...entries.find(t=>t.match===name),pic:art(name),alt:name}));
  if(games.some(t=>!t.url))return false;
  const artLink=link(games[0].url,'','ed-cover');
  const frame=image(games[0].pic,games[0].alt);artLink.append(frame);
  const caption=node('strong','ed-caption','Fortune Rabbit');
  const info=node('p','ed-deck','Bagaimana membedakan klaim iklan dari data permainan?');
  const go=action(games[0],'Baca tentang Fortune Rabbit');
  const tabs=el('ed-switch');
  games.forEach((game,i)=>{
   const button=btn(game.alt.replace('Fortune ',''),'ed-option');button.setAttribute('aria-pressed',String(i===0));
   button.onclick=()=>{frame.src=game.pic;frame.alt=game.alt;artLink.href=go.href=game.url;go.textContent='Baca tentang '+game.alt;
    info.textContent=['Bagaimana membedakan klaim iklan dari data permainan?','Apa yang membedakan versi demo dari judul Fortune lainnya?','Bagaimana memeriksa angka RTP yang disebutkan dalam ulasan?'][i];
    caption.textContent=game.alt;all('button',tabs).forEach(b=>b.setAttribute('aria-pressed',String(b===button)))};
   tabs.append(button);
  });
  section.append(el('ed-intro',h('Keluarga Fortune'),tabs),el('ed-stage',artLink,el('ed-feature',tag('PG Soft'),caption,info,go)));
 }else if(shape==='studio'){
  const story=choose('31da852');
  section.append(el('ed-headline',tag('Studio & permainan'),h('Siapa di balik judul game?'),p('Cocokkan nama studio, edisi, dan aturan sebelum membandingkan dua judul.')),
   el('ed-leadcard',image(art('Starlight Princess 1000'),'Starlight Princess 1000'),node('h2','ed-subhead','Starlight Princess 1000 × Big Bass Amazon Xtreme'),action(story,'Baca perbandingan')),
   el('ed-rail',node('h2','ed-subhead','Catatan redaksi'),list(['ceffe318','04a8f2c','21b96a79'].map(choose))));
 }else if(shape==='atlas'){
  const lead=choose('357348be');
  section.append(el('ed-copy',tag('Gates of Olympus 1000'),h('Membaca layar permainan'),p('Ikuti perubahan simbol dan temukan hasil akhir satu putaran.'),action(lead,'Buka panduan layar')),
  el('ed-plate',image(art('Gates of Olympus 1000'),'Gates of Olympus 1000'),node('h2','ed-subhead','Latihan membaca'),list([{url:choose('ad55dffe').url,title:'Bandingkan papan dengan Fortune Ox'},{url:choose('5cea937').url,title:'Temukan hasil pada tiga gulungan'}])));
 }else if(shape==='counter'){
  const n=node('output','ed-digits','08'),explain=p('Sebelum putaran, penghitung menunjukkan delapan putaran tersisa.');
  const b=btn('Lihat sesudah satu putaran','ed-action');
  b.onclick=()=>{const after=n.value==='08';n.value=after?'07':'08';b.textContent=after?'Kembali ke awal':'Lihat sesudah satu putaran';explain.textContent=after?'Satu putaran telah dipakai. Tanpa tambahan putaran, sisanya tujuh.':'Sebelum putaran, penghitung menunjukkan delapan putaran tersisa.'};
  section.append(el('ed-copy',tag('Contoh penghitung'),h('Berapa putaran yang tersisa?'),explain,action(choose('panduan-permainan-slot'),'Baca aturan putaran gratis')),
  el('ed-meter',node('span','ed-label','Sisa putaran'),n,b));
 }else if(shape==='check'){
  const tally=node('output','ed-total','0 / 3'),progress=node('progress','ed-progress');progress.max=3;progress.value=0;
  const items=el('ed-tasks');
  [['Periksa sumber unduhan','memeriksa-keamanan-unduhan'],['Tinjau data pendaftaran','daftar-periksa'],['Amankan akses akun','akses-dan-keamanan']].forEach(([name,url])=>{
   const input=node('input');input.type='checkbox';
   const field=node('label');field.append(input,node('span','',name));items.append(el('ed-task',field,link(choose(url).url,'Panduan')));
  });
  items.onchange=()=>{progress.value=all('input:checked',items).length;tally.value=progress.value+' / 3'};
  section.append(el('ed-intro',tag('Keamanan akun'),h('Sebelum Anda mendaftar'),p('Periksa tiga hal ini sebelum memasang aplikasi atau membagikan data pribadi.')),
  el('ed-notebook',el('ed-row',node('h2','ed-subhead','Daftar periksa'),tally),progress,items));
 }else return false;
 return true;
}

const concise=t=>t.length>245?t.slice(0,230).replace(/\s+\S*$/,'')+'…':t;
const gallery=media.slice(0,5);
const leadUrl=generic&&featureTitle?(subject===featureTitle?focus.getAttribute('href'):stories.find(t=>t.title===featureTitle)?.url||lead):lead;
const heading=copy(heroTitle,concise(intro),leadUrl);
const introBlock=el('ed-intro',h(heroTitle),intro&&p(concise(intro)));
function build(){
 const other=stories.filter(t=>t.url!==lead);
 const side=()=>rail(other.slice(0,3));
 const first=stories[0], artStory=media.find(t=>t.match);
 const picture=posters(gallery.slice(0,2));
 const pages=()=>list(stories.slice(0,4),true);
 switch(shape){
  case 'duel':section.append(picture,heading,el('ed-foot',...other.slice(-2).map((t,i)=>story(t,i))));break;
  case 'panorama':section.append(posters(gallery),heading);break;
  case 'feature':section.append(heading,posters(gallery.slice(0,1)),side());break;
  case 'mosaic':section.append(posters(gallery.slice(0,4)),heading);break;
  case 'portrait':section.append(posters(gallery.slice(0,1)),heading,list(other.slice(0,3)));break;
  case 'gallery':section.append(el('ed-intro',h(heroTitle),action({url:lead})),posters(gallery.slice(0,4)),intro&&p(concise(intro)));break;
  case 'cards':section.append(heading,el('ed-cards',...gallery.slice(0,3).map((t,i)=>story(t,i,true))));break;
  case 'stack':section.append(el('ed-rail',tag(label),posters(gallery.slice(0,3))),heading,list(other.slice(0,2)));break;
  case 'podium':section.append(heading,posters(gallery.slice(0,3)),list(other.slice(-2)));break;
  case 'strip':section.append(el('ed-rail',posters(gallery.slice(0,4))),el('ed-panel',heading,list(other.slice(-2))));break;
  case 'diptych':section.append(posters(gallery.slice(0,1)),heading,posters(gallery.slice(1,2)));break;
  case 'dossier':section.append(el('ed-intro',tag(label),h(heroTitle)),picture,el('ed-copy',intro&&p(concise(intro)),action({url:lead}),list(other.slice(-2))));break;
  case 'glossary':section.append(introBlock,el('ed-folds',...stories.slice(0,4).map((t,i)=>{
    const wrap=node('details','ed-fold');wrap.open=i===0;
    const title=node('summary','',t.title);wrap.append(title);if(t.sub)wrap.append(p(concise(t.sub)));wrap.append(action(t));return wrap
  })));break;
  case 'brief':section.append(el('ed-briefing',tag(label),h(heroTitle),action(first)),pages());break;
  case 'dispatch':section.append(side(),heading,el('ed-foot',list(other.slice(3,5))));break;
  case 'spotlight':section.append(heading,artStory?posters([artStory]):story(first,0,true),list(other.slice(0,2)));break;
  case 'ledger':section.append(el('ed-intro',h(heroTitle),action(first)),list(stories.slice(0,5),true));break;
  case 'journal':section.append(el('ed-intro',tag(label),h(heroTitle)),el('ed-copy',intro&&p(concise(intro)),action(first)),el('ed-foot',...other.slice(0,3).map((t,i)=>story(t,i,true))));break;
  case 'contents':section.append(heading,el('ed-rail',node('h2','ed-subhead',topics),list(stories.slice(0,4))));break;
  case 'broadsheet':section.append(introBlock,el('ed-columns',...stories.slice(0,3).map((t,i)=>story(t,i,true))));break;
  case 'library':{
   const input=node('input','ed-filter');input.type='search';input.placeholder=search;input.setAttribute('aria-label',search);
   const count=node('output','ed-total',String(stories.length));
   const results=list(stories,true);
   const clear=btn(reset,'ed-option');
   input.oninput=()=>{let n=0;for(const a of results.children){a.hidden=!text(a).toLowerCase().includes(input.value.toLowerCase().trim());if(!a.hidden)n++}count.value=String(n)};
   clear.onclick=()=>{input.value='';input.oninput();input.focus()};
   section.append(el('ed-intro',h(heroTitle),el('ed-row',input,clear,count)),results);break;
  }
  default:if(!custom())section.append(heading,pages());
 }
}
build();
const oldLead=original.closest('.cover,.hero,.r-hero,.r-journal-hero,.r-catalog-hero,.p-hero,[class$="-lead"]');
const suppressed=oldLead&&main.contains(oldLead)?oldLead:original;
const variation=layout[6];
if(variation){
 const picks=stories.filter(t=>t.url!==leadUrl).slice(-variation);
 const related=el('ed-journal-links',tag(more),...picks.map((t,i)=>story(t,i)));
 if(variation===1)section.prepend(related);else section.append(related);
}
const left=all('a[href]',suppressed).filter(local).filter(a=>!all('a',section).some(t=>t.href===a.href));
const extras=el('ed-root ed-extra');
for(const a of left){
 if(!all('a',extras).some(t=>t.href===a.href)&&titleOf(a))extras.append(link(a.getAttribute('href'),titleOf(a)));
}
const archive=el('ed-archive ed-flow-'+flow);
const blocks=Array.from(main.children).filter(t=>t!==suppressed);
if(!section.querySelector('h1'))return;
const blockPattern={
 rows:['.index,.reading-rail,.p-library,.list','nav,.topic-bar'],
 columns:['.feature,.p-picks,.latest,.essays,.r-editorial','nav,.topic-bar'],
 list:['nav,.p-topics,.topic-bar,.r-topic-strip','.index,.reading-rail,.p-library'],
 tiles:['.p-picks,.r-section,.latest,.feature,.essays','.index,.list,.p-library'],
 shelf:['.topic-nav,.p-topic-nav,.r-studios,.topic-bar','.r-section,.index,.feature,.p-library']
}[flow];
const ordered=family==='text'||family==='guide'||family==='illustrated'?Array.from(new Set([...blockPattern.flatMap(s=>blocks.filter(b=>b.matches(s))),...blocks])):blocks;
// Only touch the host DOM after the new edition is ready. Keep original article nodes, listeners and form actions.
const keep=all('a[href]',header).filter(a=>!local(a)&&a.getAttribute('href').startsWith('#')&&document.getElementById(a.hash.slice(1)));
for(const a of keep)links.append(a.cloneNode(true));
header.replaceWith(head);
suppressed.remove();
if(extras.children.length)archive.append(extras);
if(family==='compare'&&['rows','shelf'].includes(flow)&&ordered.length>=3)[ordered[0],ordered[1]]=[ordered[1],ordered[0]];
for(const t of ordered)archive.append(t);
if(family==='catalog'){
 const band=archive.querySelector('.strip,.spread,.library,.folio');
 if(band)band.classList.add('ed-original-index');
}
for(const im of all('img[src*="/_reading-art/"],img[src*="/nusantara3/editorial/"],svg.plate',archive)){
 const container=im.closest('.cover,.p-feature-art,.editorial-image,.cover-art')||im;
 const holder=container.closest('article,.p-feature,[class$="-item"]');
 if(holder)holder.classList.add('ed-text-only');
 if(container.tagName==='A'&&!all('a',archive).some(a=>a!==container&&a.href===container.href&&text(a))){
   container.replaceChildren(node('span','',im.alt||read));container.className='ed-plain-link';
 }else container.remove();
}
for(const t of all('.market,.r-market,.country-strip',document.body))if(!main.contains(t))t.remove();
if(shape==='check'){
 const meta=q('meta[name="description"]');
 if(meta)meta.content='Panduan Embun Reel untuk memeriksa sumber unduhan, data pendaftaran, serta keamanan akses akun di Indonesia.';
 for(const n of all('.r-source-home p',archive))n.textContent=text(n).replace(/,\s*termasuk 0 pengenalan permainan/g,'');
}
main.prepend(section);
main.append(archive);
main.classList.add('ed-main');
document.body.classList.add('ed-body');
document.body.dataset.edition=shape;
document.body.dataset.edNav=nav;
document.body.dataset.edFlow=flow;
document.body.dataset.edPhone=phone;
document.body.dataset.edTheme=theme;
if(head.parentElement===main.parentElement&&main.parentElement!==document.body)main.parentElement.classList.add('ed-shell');
if(nav==='rail'&&head.parentElement!==main.parentElement)head.classList.add('ed-horizontal');
})();