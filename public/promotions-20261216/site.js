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
const main=document.querySelector('main,[role="main"],.main-content,.page-content')||document.body;
function track(name,placement){if(window.umami&&typeof window.umami.track==='function'){try{window.umami.track(name,{country:root.dataset.countryPromotion,variant,placement})}catch{}}}
document.addEventListener('click',e=>{const a=e.target instanceof Element?e.target.closest('a'):null;if(a&&a.href===campaign.href&&a.rel.includes('sponsored'))track('promotion_click',a.closest('.cp-entry')?'header':a.closest('.cp-float')?'side':'content')},{passive:true});
const viewIO='IntersectionObserver' in window?new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting){track('promotion_view',e.target.dataset.promotionPlacement);viewIO.unobserve(e.target)}}},{threshold:.5}):null;
function observe(node,placement){node.dataset.promotionPlacement=placement;if(viewIO)viewIO.observe(node)}
observe(root,'content');
function entry(){
 let nav=document.querySelector('header .actions,header nav,header,.site-header,nav');
 if(!nav){nav=document.createElement('nav');nav.style.cssText='display:flex;justify-content:flex-end;max-width:1080px;margin:8px auto';main.prepend(nav)}
 const box=document.createElement('div');box.className='cp-entry';box.append(link('cp-entry-link',copy.entry));
 const label=document.createElement('small');label.textContent=copy.ad+' · '+copy.notice;box.append(label);nav.append(box);observe(box,'header');
}
function inlineArticle(){
 const article=document.querySelector('article,.article-body,.article-content,.prose,.content-body');
 const paragraphs=article?[...article.querySelectorAll('p')].filter(p=>p.textContent.trim().length>50):[];
 if(paragraphs.length>=3){paragraphs[2].after(root);root.classList.add('cp-in-article')}
 else if(article&&article.textContent.trim().length>1200)article.append(root);
 else {const section=main.querySelector('section');if(section)section.after(root);else main.append(root)}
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
