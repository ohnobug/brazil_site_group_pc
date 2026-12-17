(async()=>{'use strict';
const root=document.querySelector('[data-country-promotion]');
if(!root||window.countryPromotionReady)return;
window.countryPromotionReady=true;
const campaign=root.querySelector('a'),copy=JSON.parse(root.dataset.copy);
const host=location.hostname.replace(/^www\./,'').toLowerCase();
const base='/_country-promotion/festival-20261217/';
const siteBase=base+'sites';
const filipino=root.dataset.countryPromotion==='PH'&&/^(fil|tl)(-|$)/i.test(document.documentElement.lang);
if(filipino){
 Object.assign(copy,{entry:'I-click para pumasok ↗',alt:'A45.APP — Mga Larong Slot · I-click para pumasok',ad:'Patalastas',notice:'21+ · Panlabas na platform',close:'Isara ang patalastas'});
 root.querySelector('small').textContent=copy.ad+' · '+copy.notice;
}
let siteCreative=null;
try{const response=await fetch(siteBase+'/manifest.json',{signal:AbortSignal.timeout(3000)});if(response.ok){const items=await response.json();const item=items[host];if(item&&item.country===root.dataset.countryPromotion)siteCreative=item}}catch{}
if(siteCreative){document.documentElement.dataset.perSiteAd=siteCreative.family;root.classList.add('cp-site-banner');}
let hash=0;for(const ch of host)hash=(hash*31+ch.charCodeAt(0))>>>0;
const variant=hash%20===0?'sides':hash%20===1?'shine':'article';
document.documentElement.dataset.promotionVariant=variant;
root.classList.add('cp-banner','cp-'+variant);
function link(className,text){const a=campaign.cloneNode(false);a.className=className;a.textContent=text;return a}
function visible(node){if(!node||node.closest('details:not([open]),[hidden],[inert]'))return false;for(let p=node;p;p=p.parentElement){const s=getComputedStyle(p);if(s.display==='none'||s.visibility==='hidden')return false}return !!node.getClientRects().length}
const main=[...document.querySelectorAll('main,[role="main"],.main-content,.page-content')].find(visible)||document.body;

const brands={ID:'K234.BET',PH:'A45.APP',BD:'600VIP.COM',BR:'H456.COM'};
const brand=siteCreative?.brand||brands[root.dataset.countryPromotion];
const countryCode=filipino?'fil':root.dataset.countryPromotion.toLowerCase();
const animals=['rat','ox','tiger','rabbit','dragon','snake','horse','goat','monkey','rooster','dog','pig','panda','leopard','lion','elephant'];
const first=siteCreative?.scene||animals[hash%animals.length];
const creative=siteCreative?'site-v2-'+host+'-zodiac-'+first:'zodiac-'+first+'-wide';
const other=animals.filter(k=>k!==first);
const nextAnimal=offset=>other[(Math.floor(hash/animals.length)+offset)%other.length];
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const art=(animal,format,still=false,custom=false)=>{
 const ext=still?'-a.webp':'.gif';
 if(format==='icon')return base+animal+'-icon-a.webp';
 if(custom&&siteCreative)return siteBase+'/'+host+'/'+(format==='wide'?'pc':'mobile')+ext;
 return base+countryCode+'-'+animal+'-'+format+ext;
};
function decorate(anchor,animal,format,custom=false){
 const im=anchor.querySelector('img'),picture=document.createElement('picture');
 im.dataset.adFormat=format;
 im.alt=copy.alt;
 im.width=format==='wide'?1200:format==='tall'?480:640;
 im.height=format==='wide'?400:640;
 function source(media,kind,still){
  const node=document.createElement('source');
  node.media=media;node.srcset=art(animal,kind,still,custom);picture.append(node);
 }
 if(format==='wide'){
  source('(max-width:760px) and (prefers-reduced-motion: reduce)','square',true);
  source('(max-width:760px)','square',false);
 }
 source('(prefers-reduced-motion: reduce)',format,true);
 im.replaceWith(picture);
 picture.append(im);
 im.src=art(animal,format,false,custom);
}
root.dataset.adCreative=creative;
root.dataset.animal=first;
decorate(campaign,first,'wide',true);
root.dataset.creative=creative;
window.countryPromotionAssetsReady=true;
document.documentElement.dataset.promotionCountry=root.dataset.countryPromotion;
const pending=[];
function flush(){if(window.umami&&typeof window.umami.track==='function'){while(pending.length){const [name,data]=pending.shift();try{window.umami.track(name,data)}catch{}}return true}return false}
function track(name,placement,asset=creative){if(pending.length<100)pending.push([name,{country:root.dataset.countryPromotion,brand,creative:asset,copyVersion:'festival-20261217',layout:siteCreative?'per-site-v2-'+siteCreative.family:'expanded-slots-v3',variant,placement}]);flush()}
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
 box.dataset.animal=animal;box.dataset.adCreative='zodiac-'+animal+'-'+format;
 box.setAttribute('aria-label',copy.ad);
 const label=document.createElement('small');label.textContent=copy.ad+' · '+copy.notice;
 const a=campaign.cloneNode(false),im=document.createElement('img');
 im.loading='lazy';im.decoding='async';a.append(im);
 decorate(a,animal,format);
 box.append(label,a);observe(box,placement);return box;
}
function addSlots(){
 const article=[...main.querySelectorAll('.prose,.article-body,.article-content,.content-body,.post-content,[itemprop="articleBody"]')].find(visible)||[...main.querySelectorAll('article')].find(a=>visible(a)&&a.querySelectorAll('p').length>=3&&a.textContent.trim().length>1200);
 if(article){const paragraphs=[...article.querySelectorAll('p')].filter(p=>p.textContent.trim().length>80&&!p.closest('.cp-extra,[data-country-promotion]'));if(paragraphs.length>=8)paragraphs[Math.floor(paragraphs.length/2)-1].after(extraUnit('article_middle',true));const parent=article.parentElement,display=getComputedStyle(parent).display;const end=extraUnit('article_end',false);if(parent!==main&&(display.includes('grid')||display.includes('flex')))parent.after(end);else article.after(end)}
 else{const sections=[...main.querySelectorAll(':scope > section')].filter(s=>visible(s)&&!s.closest('details'));if(sections.length>=2)sections[1].after(extraUnit('home_middle',true));main.append(extraUnit('page_end',false))}
 const sidebar=[...main.querySelectorAll('.sidebar,.toc')].find(visible);if(sidebar){const box=extraUnit('desktop_sidebar',true);box.classList.add('cp-sidebar','cp-tall');sidebar.append(box)}
 let dismissed=false;try{dismissed=sessionStorage.getItem('cp-mobile-dismissed-v3')==='1'}catch{}
 if(!dismissed){const bar=document.createElement('aside');bar.className='cp-mobile-bar';bar.hidden=true;bar.dataset.adCreative='zodiac-'+nextAnimal(3)+'-icon';bar.setAttribute('aria-label',copy.ad);
 const a=link('cp-mobile-link',''),im=document.createElement('img');im.src=art(nextAnimal(3),'icon');im.alt='';im.width=56;im.height=56;im.loading='lazy';bar.dataset.adCreative='zodiac-'+nextAnimal(3)+'-icon';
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
 const floating=document.createElement('aside');floating.className='cp-float cp-dual cp-'+side;floating.dataset.adCreative='zodiac-'+nextAnimal(side==='left'?4:5)+'-tall';floating.setAttribute('aria-label',copy.ad);
 const close=document.createElement('button');close.type='button';close.className='cp-close';close.setAttribute('aria-label',copy.close);close.textContent='×';
 close.addEventListener('click',()=>{track('promotion_close',side);floating.remove();try{sessionStorage.setItem(key,'1')}catch{}});
 const label=document.createElement('small');label.textContent=copy.ad+' · '+copy.notice;
 const sideArt=link('cp-side-art','');sideArt.setAttribute('aria-label',copy.alt);sideArt.style.backgroundImage='url("'+art(nextAnimal(side==='left'?4:5),'tall',reduced)+'")';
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
