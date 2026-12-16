(()=>{'use strict';
const root=document.querySelector('[data-country-promotion]');
if(!root||window.countryPromotionReady)return;
window.countryPromotionReady=true;
const market=root.dataset.countryPromotion;
const campaign=root.querySelector('a');
const copy=JSON.parse(root.dataset.copy);
const main=document.querySelector('main, [role="main"], .main-content, .page-content');
if(main)main.prepend(root);
root.classList.add('cp-banner');
function link(className,text){const a=campaign.cloneNode(false);a.className=className;a.textContent=text;return a}
let nav=document.querySelector('header nav, header .actions, header, .site-header, nav');
if(!nav){nav=document.createElement('nav');nav.style.cssText='display:flex;justify-content:flex-end;max-width:1080px;margin:8px auto';root.before(nav)}
if(nav){const box=document.createElement('div');box.className='cp-entry';box.append(link('cp-entry-link',copy.entry));const label=document.createElement('small');label.textContent=copy.ad+' · '+copy.notice;box.append(label);nav.append(box)}
const bottom=root.cloneNode(true);bottom.removeAttribute('data-country-promotion');bottom.removeAttribute('id');bottom.classList.add('cp-bottom');
if(main&&main.querySelector('article'))main.append(bottom);
const floating=document.createElement('aside');floating.className='cp-float';floating.setAttribute('aria-label',copy.ad);
const close=document.createElement('button');close.type='button';close.className='cp-close';close.setAttribute('aria-label',copy.close);close.textContent='×';
close.addEventListener('click',()=>{floating.remove();try{sessionStorage.setItem('cp-dismissed','1')}catch{}});
floating.append(close,link('cp-float-link',copy.entry));const small=document.createElement('small');small.textContent=copy.ad+' · '+copy.notice;floating.append(small);
let dismissed=false;try{dismissed=sessionStorage.getItem('cp-dismissed')==='1'}catch{}
if(!dismissed)document.body.append(floating);
})();
