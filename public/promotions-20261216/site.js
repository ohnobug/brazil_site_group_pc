(()=>{'use strict';
const root=document.querySelector('[data-country-promotion]');
if(!root||window.countryPromotionReady)return;
window.countryPromotionReady=true;
const campaign=root.querySelector('a'),copy=JSON.parse(root.dataset.copy);
const host=location.hostname.replace(/^www\./,'').toLowerCase();
let hash=0;for(const ch of host)hash=(hash*31+ch.charCodeAt(0))>>>0;
const variant=hash%20===0?'sides':hash%20===1?'shine':'article';
document.documentElement.dataset.promotionVariant=variant;
root.classList.add('cp-banner','cp-'+variant);
function link(className,text){const a=campaign.cloneNode(false);a.className=className;a.textContent=text;return a}
function visible(node){if(!node||node.closest('details:not([open]),[hidden],[inert]'))return false;for(let p=node;p;p=p.parentElement){const s=getComputedStyle(p);if(s.display==='none'||s.visibility==='hidden')return false}return !!node.getClientRects().length}
const main=[...document.querySelectorAll('main,[role="main"],.main-content,.page-content')].find(visible)||document.body;
const creative='brand-20261216-v1';
const brands={ID:'K234.TOP',PH:'A45.APP',BD:'600VIP.COM',BR:'H456.COM'};
const brand=brands[root.dataset.countryPromotion];
root.dataset.creative=creative;
document.documentElement.dataset.promotionCountry=root.dataset.countryPromotion;
const pending=[];
function flush(){if(window.umami&&typeof window.umami.track==='function'){while(pending.length){const [name,data]=pending.shift();try{window.umami.track(name,data)}catch{}}return true}return false}
function track(name,placement){if(pending.length<100)pending.push([name,{country:root.dataset.countryPromotion,brand,creative,layout:'visible-intro-v2',variant,placement}]);flush()}
let flushAttempts=0;const flushTimer=setInterval(()=>{if(flush()||++flushAttempts>=60)clearInterval(flushTimer)},500);
document.addEventListener('click',e=>{const a=e.target instanceof Element?e.target.closest('a'):null;if(a&&a.href===campaign.href&&a.rel.includes('sponsored'))track('promotion_click',a.closest('.cp-entry')?'header':a.closest('.cp-float')?'side':root.dataset.promotionPlacement||'content')},{passive:true,capture:true});
const viewIO='IntersectionObserver' in window?new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting){track('promotion_view',e.target.dataset.promotionPlacement);viewIO.unobserve(e.target)}}},{threshold:.5}):null;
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
 const art=document.createElement('div');art.className='cp-side-art';art.style.backgroundImage='url("'+root.querySelector('img').src+'")';
 const title=document.createElement('strong');title.textContent=copy.alt.split('—')[0].trim();
 floating.append(close,label,art,title,link('cp-float-link',copy.entry));document.body.append(floating);observe(floating,'side-'+side);sides.push(floating);
}
function fitSides(){
 const wide=matchMedia('(min-width:1640px)').matches;
 document.body.classList.toggle('cp-sides-mode',wide);
 root.hidden=wide;root.classList.toggle('cp-wide-hidden',wide);
}
fitSides();addEventListener('resize',fitSides,{passive:true});
})();
