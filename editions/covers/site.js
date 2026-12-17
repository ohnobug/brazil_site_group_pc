(()=>{'use strict';
const root=document.querySelector('[data-country-promotion]');
if(!root||window.countryPromotionReady)return;
window.countryPromotionReady=true;
const campaign=root.querySelector('a'),copy=JSON.parse(root.dataset.copy);
const host=location.hostname.replace(/^www\./,'').toLowerCase();
const base='/_country-promotion/festival-20261217/';
const galleryBase='/_country-promotion/slots-gallery-20261217/';
const filipino=root.dataset.countryPromotion==='PH'&&/^(fil|tl)(-|$)/i.test(document.documentElement.lang);
if(filipino){
 Object.assign(copy,{entry:'I-click para pumasok ↗',alt:'A45.APP — Mga Larong Slot · I-click para pumasok',ad:'Patalastas',notice:'21+ · Panlabas na platform',close:'Isara ang patalastas'});
 root.querySelector('small').textContent=copy.ad+' · '+copy.notice;
}
// Seed 2 covers every selected image across the 615 home and end placements.
const count=417;
let start=2;
for(const ch of host)start=(Math.imul(start,31)+ch.charCodeAt(0))>>>0;
let pageSeed=0;
if(!['/','/index.html'].includes(location.pathname)){
 for(const ch of location.pathname)pageSeed=(Math.imul(pageSeed,31)+ch.charCodeAt(0))>>>0;
}
const slot=offset=>(start+pageSeed+offset*73)%count;
const samples=__SAMPLES__;
const reduced='/_country-promotion/__RELEASE__/';
function adImage(img,offset,small=false){
 const id=host==='embunreel.com'&&['/','/index.html'].includes(location.pathname)&&offset<3?[360,113,333][offset]:slot(offset);
 img.dataset.slot=String(id);
 if(offset<3){
   img.style.background='center / cover no-repeat url("data:image/webp;base64,'+samples[id%samples.length]+'")';
   img.addEventListener('load',()=>img.style.removeProperty('background'),{once:true});
 }
 const src=w=>reduced+w+'-'+id+'.webp';
 const alternate=galleryBase+id+'.webp';
 const priority=offset<3||(offset>8&&matchMedia('(min-width:1640px)').matches);
 img.loading=priority?'eager':'lazy';
 img.fetchPriority=priority?'high':'low';
 img.decoding='async';
 const failed=()=>{
   if(img.dataset.fallback==='2'){
     img.removeEventListener('error',failed);
     img.remove();
     return;
   }
   img.removeAttribute('srcset');
   const last=img.dataset.fallback==='1';
   img.dataset.fallback=last?'2':'1';
   img.src=last?art(animals[(hash+offset)%animals.length],'square',true):alternate;
 };
 img.addEventListener('error',failed);
 if(!small){
   img.sizes='(max-width: 460px) 46vw, (max-width: 600px) 45vw, (max-width: 1120px) 32vw, 355px';
   img.srcset=src(224)+' 224w, '+src(384)+' 384w'+(matchMedia('(max-width: 600px)').matches?'':', '+alternate+' 520w');
 }
 img.src=src(small?224:384);
}
let hash=0;for(const ch of host)hash=(hash*31+ch.charCodeAt(0))>>>0;
const variant=hash%20===0?'sides':hash%20===1?'shine':'article';
document.documentElement.dataset.promotionVariant=variant;
root.classList.add('cp-banner','cp-'+variant);
function link(className,text){const a=campaign.cloneNode(false);a.className=className;a.textContent=text;return a}
function visible(node){if(!node||node.closest('details:not([open]),[hidden],[inert]'))return false;for(let p=node;p;p=p.parentElement){const s=getComputedStyle(p);if(s.display==='none'||s.visibility==='hidden')return false}return !!node.getClientRects().length}
const main=[...document.querySelectorAll('main,[role="main"],.main-content,.page-content')].find(visible)||document.body;

const brands={ID:'K234.BET',PH:'A45.APP',BD:'600VIP.COM',BR:'H456.COM'};
const brand=brands[root.dataset.countryPromotion];
const countryCode=filipino?'fil':root.dataset.countryPromotion.toLowerCase();
const animals=['rat','ox','tiger','rabbit','dragon','snake','horse','goat','monkey','rooster','dog','pig','panda','leopard','lion','elephant'];
const first=animals[hash%animals.length];
const creative='covers-'+[0,1,2].map(slot).join('-');
const other=animals.filter(k=>k!==first);
const nextAnimal=offset=>other[(Math.floor(hash/animals.length)+offset)%other.length];
const art=(animal,format,still=false)=>{
 const ext=still?'-a.webp':'.gif';
 if(format==='icon')return base+animal+'-icon-a.webp';

 return base+countryCode+'-'+animal+'-'+format+ext;
};
function decorate(anchor,format,offset){
 const size=format==='wide'?3:1;
 const unit=anchor.parentElement;
 unit.dataset.adCreative='covers-'+Array.from({length:size},(_,i)=>slot(offset+i)).join('-');
 anchor.classList.add('cp-gallery');
 anchor.setAttribute('aria-label',copy.alt);
 const strip=document.createElement('span');
 strip.className='cp-covers'+(size===1?' cp-single':'');
 for(let i=0;i<size;i++){
  const img=document.createElement('img');
  img.alt='';img.width=520;img.height=407;
  // Start the two visible mobile images immediately. The third is desktop-only.
  if(size===3 && i===2 && host!=='embunreel.com' && matchMedia('(max-width:580px)').matches){
    const desktop=matchMedia('(min-width:581px)');
    const enable=()=>{ if(desktop.matches){adImage(img,offset+i);desktop.removeEventListener('change',enable)} };
    desktop.addEventListener('change',enable);
  } else adImage(img,offset+i,size===1);
  strip.append(img);
 }
 const foot=document.createElement('span'),name=document.createElement('b'),cta=document.createElement('strong');
 foot.className='cp-gallery-foot';name.textContent=brand;cta.textContent=copy.entry;
 foot.append(name,cta);anchor.replaceChildren(strip,foot);
}
root.dataset.adCreative=creative;
root.dataset.animal=first;
decorate(campaign,'wide',0);
root.dataset.creative=creative;
window.countryPromotionAssetsReady=true;
document.documentElement.dataset.promotionCountry=root.dataset.countryPromotion;
const pending=[];
function flush(){if(window.umami&&typeof window.umami.track==='function'){while(pending.length){const [name,data]=pending.shift();try{window.umami.track(name,data)}catch{}}return true}return false}
function track(name,placement,asset=creative){if(pending.length<100)pending.push([name,{country:root.dataset.countryPromotion,brand,creative:asset,copyVersion:'slots-gallery-20261217',layout:'cover-gallery',variant,placement}]);flush()}
let flushAttempts=0;const flushTimer=setInterval(()=>{if(flush()||++flushAttempts>=60)clearInterval(flushTimer)},500);
document.addEventListener('click',e=>{const a=e.target instanceof Element?e.target.closest('a'):null;if(a&&a.href===campaign.href&&a.rel.includes('sponsored')){const unit=a.closest('[data-promotion-placement]');track('promotion_click',unit?.dataset.promotionPlacement||'content',unit?.dataset.adCreative||creative)}},{passive:true,capture:true});
const viewIO='IntersectionObserver' in window?new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting){track('promotion_view',e.target.dataset.promotionPlacement,e.target.dataset.adCreative||creative);viewIO.unobserve(e.target)}}},{threshold:.5}):null;
function observe(node,placement){node.dataset.promotionPlacement=placement;if(viewIO)viewIO.observe(node)}
function entry(){
 let nav=document.querySelector('header .actions,header nav,header,.site-header,nav');
 if(!nav){nav=document.createElement('nav');nav.style.cssText='display:flex;justify-content:flex-end;max-width:1080px;margin:8px auto';main.prepend(nav)}
 const box=document.createElement('div');box.className='cp-entry';box.append(link('cp-entry-link',copy.entry));
 const label=document.createElement('small');label.textContent=copy.ad+' · '+copy.notice;box.append(label);nav.append(box);observe(box,'header');
}
function inlineArticle(){
 const article=[...main.querySelectorAll('.prose,.article-body,.article-content,.content-body,.post-content,[itemprop="articleBody"]')].find(visible)||[...main.querySelectorAll('article')].find(a=>visible(a)&&a.querySelectorAll('p').length>=3&&a.textContent.trim().length>1200);
 const paragraphs=article?[...article.querySelectorAll('p')].filter(p=>p.textContent.trim().length>50):[];
 const heading=article?[...main.querySelectorAll('.article-heading,.article-head,.entry-header')].find(visible):null;
 if(heading){heading.after(root);root.classList.add('cp-in-article');observe(root,'article_intro')}
 else if(paragraphs.length){paragraphs[0].after(root);root.classList.add('cp-in-article');observe(root,'article_intro')}
 else if(article&&article.textContent.trim().length>1200){article.append(root);observe(root,'article_end')}
 else {const section=main.querySelector('section');if(section)section.after(root);else main.append(root);observe(root,'home_feature')}
}
entry();
inlineArticle();
function extraUnit(placement,square=false){
 const format=placement==='desktop_sidebar'?'tall':square?'square':'wide';
 const animal=nextAnimal(format==='tall'?2:square?0:1);
 const box=document.createElement('aside');
 box.className='cp-extra '+(square?'cp-square':'cp-wide');
 box.dataset.animal=animal;
 box.setAttribute('aria-label',copy.ad);
 const label=document.createElement('small');label.textContent=copy.ad+' · '+copy.notice;
 const a=campaign.cloneNode(false),im=document.createElement('img');
 im.loading='lazy';im.decoding='async';a.append(im);
 box.append(label,a);
 decorate(a,format,format==='wide'?3:format==='square'?6:7);
 observe(box,placement);return box;
}
function addSlots(){
 const article=[...main.querySelectorAll('.prose,.article-body,.article-content,.content-body,.post-content,[itemprop="articleBody"]')].find(visible)||[...main.querySelectorAll('article')].find(a=>visible(a)&&a.querySelectorAll('p').length>=3&&a.textContent.trim().length>1200);
 if(article){const paragraphs=[...article.querySelectorAll('p')].filter(p=>p.textContent.trim().length>80&&!p.closest('.cp-extra,[data-country-promotion]'));if(paragraphs.length>=8)paragraphs[Math.floor(paragraphs.length/2)-1].after(extraUnit('article_middle',true));const parent=article.parentElement,display=getComputedStyle(parent).display;const end=extraUnit('article_end',false);if(parent!==main&&(display.includes('grid')||display.includes('flex')))parent.after(end);else article.after(end)}
 else{const sections=[...main.querySelectorAll(':scope > section')].filter(s=>visible(s)&&!s.closest('details'));if(sections.length>=2)sections[1].after(extraUnit('home_middle',true));main.append(extraUnit('page_end',false))}
 const sidebar=[...main.querySelectorAll('.sidebar,.toc')].find(visible);if(sidebar){const box=extraUnit('desktop_sidebar',true);box.classList.add('cp-sidebar','cp-tall');sidebar.append(box)}
 let dismissed=false;try{dismissed=sessionStorage.getItem('cp-mobile-dismissed-v3')==='1'}catch{}
 if(!dismissed){const bar=document.createElement('aside');bar.className='cp-mobile-bar';bar.hidden=true;bar.setAttribute('aria-label',copy.ad);
 const a=link('cp-mobile-link',''),im=document.createElement('img');im.alt='';im.width=56;im.height=56;im.loading='lazy';
 bar.dataset.adCreative='cover-'+slot(8);
 adImage(im,8,true);
 const words=document.createElement('span'),label=document.createElement('small'),cta=document.createElement('strong');label.textContent=copy.ad+' · '+copy.notice;cta.textContent=copy.entry;const name=document.createElement('b');name.textContent=copy.alt.split(' · ')[0];words.append(label,name,cta);a.append(im,words);
 const close=document.createElement('button');close.className='cp-mobile-close';close.type='button';close.textContent='×';close.setAttribute('aria-label',copy.close);close.onclick=()=>{track('promotion_close','mobile_bottom',bar.dataset.adCreative);bar.remove();document.body.classList.remove('cp-has-mobile');try{sessionStorage.setItem('cp-mobile-dismissed-v3','1')}catch{}};
 bar.append(a,close);document.body.append(bar);observe(bar,'mobile_bottom');const fit=()=>{if(!bar.isConnected)return;const show=matchMedia('(max-width:760px)').matches&&scrollY>650;bar.hidden=!show;document.body.classList.toggle('cp-has-mobile',show)};addEventListener('scroll',fit,{passive:true});addEventListener('resize',fit,{passive:true});fit();}
}
addSlots();
if(variant==='article')return;
if(variant==='shine'){root.classList.add('cp-shine');return}
const sides=[];
for(const side of ['left','right']){
 const key='cp-dismissed-'+side;let dismissed=false;try{dismissed=sessionStorage.getItem(key)==='1'}catch{}
 if(dismissed)continue;
 const floating=document.createElement('aside');floating.className='cp-float cp-dual cp-'+side;floating.setAttribute('aria-label',copy.ad);
 const close=document.createElement('button');close.type='button';close.className='cp-close';close.setAttribute('aria-label',copy.close);close.textContent='×';
 close.addEventListener('click',()=>{track('promotion_close',side);floating.remove();try{sessionStorage.setItem(key,'1')}catch{}});
 const label=document.createElement('small');label.textContent=copy.ad+' · '+copy.notice;
 const sideArt=link('cp-side-art','');sideArt.setAttribute('aria-label',copy.alt);
 const offset=side==='left'?9:10;
 floating.dataset.adCreative='cover-'+slot(offset);
 sideArt.classList.add('cp-side-cover');
 const thumb=document.createElement('img');thumb.alt='';adImage(thumb,offset,true);
 sideArt.style.backgroundImage='none';sideArt.append(thumb);
 const title=document.createElement('strong');title.textContent=copy.alt.split('—')[0].trim();
 floating.append(close,label,sideArt,title,link('cp-float-link',copy.entry));document.body.append(floating);observe(floating,'side-'+side);sides.push(floating);
}
function fitSides(){
 const wide=matchMedia('(min-width:1640px)').matches;
 document.body.classList.toggle('cp-sides-mode',wide);
 root.hidden=wide;root.classList.toggle('cp-wide-hidden',wide);
}
fitSides();addEventListener('resize',fitSides,{passive:true});
})();
