(() => {
'use strict';
const q=(s,n=document)=>n?.querySelector(s),all=(s,n=document)=>[...n.querySelectorAll(s)];
const front=q('.ed-front'),layout=document.body.dataset.edition;
if(!front||!['contents','glossary','brief','dispatch','mosaic','stack','cards','ledger','portrait'].includes(layout))return;
const host=location.hostname.replace(/^www\./,''),base='/_country-promotion/__RELEASE__/';
const cine=host==='cinetelaviva.com.br';
const text=n=>(n?.textContent||'').trim().replace(/\s+/g,' ');
const normalize=s=>s.toLowerCase().replace(/[\s↗→…·]+/gu,' ').trim();
const heading=q('h1',front);
if(!heading)return;
const title=heading.title||heading.getAttribute('aria-label')||text(heading);
const archive=q('.ed-archive');
const key=a=>a.pathname+a.search;
const local=a=>a?.origin===location.origin&&a.pathname!=='/'&&!a.closest('[data-country-promotion],.cp-entry,.cp-gallery,.cp-extra,form');
const links=all('a[href]',archive||document).filter(local);
const stories=all('.ed-story,.ed-print,.ed-fold a[href]',front).filter(local);
const caption=a=>a.closest('.ed-fold')?.querySelector('summary');
const name=a=>caption(a)?.title||text(caption(a))||a.title||text(q('h2,h3,strong,.ed-story-title',a))||text(a);
const image=a=>q('img',caption(a)||a);
const source=new Map();
const press=n=>base+'press-'+n+'.webp';
const isActual=i=>i?.src&&!i.hidden&&!/(?:_reading-art|\.svg|\/editorial\/|\/covers-|slots-gallery-)/.test(i.src);
for(const a of [...links,...stories]){
 const im=image(a);
 if(!im?.src)continue;
 if(isActual(im)||!source.has(key(a)))source.set(key(a),im.src);
}
if(cine){
 source.set('/articles/editorial-2c5a3cfa9590',press(0));
 source.set('/articles/editorial-673830c16318',press(2));
}
if(host==='betkencana.com'){
 source.set('/permainan/midas-fortune','/nusantara2/source/betkencana/0ab670fbb1d29a0e66de.webp');
 source.set('/permainan/muay-thai-champion','/nusantara2/source/betkencana/9609dd7fafb13b3c8e58.webp');
}
function assign(i,url,fallback){
 if(!i||!url||i.src===new URL(url,location.href).href)return;
 i.removeAttribute('srcset');
 i.onerror=()=>{i.onerror=null;if(fallback)i.src=fallback;else i.hidden=true};
 i.src=url;
}
for(const a of stories){
 const im=image(a),url=source.get(key(a));
 if(im&&url&&(!isActual(im)||cine))assign(im,url,cine?press([1,7,3,2][stories.indexOf(a)%4]):im.src);
}
if(cine){
 for(const a of links){
  const im=image(a);
  if(im&&source.get(key(a)))assign(im,source.get(key(a)),press(3));
 }
}
front.classList.add('ld-edition');
if(layout==='ledger'||layout==='portrait')return;
const holder=heading.parentElement;
const action=q('a.ed-action',holder);
const matches=[...stories,...links].filter(a=>name(a).length>=4&&normalize(name(a)).includes(normalize(title)));
const choice=matches.find(a=>source.has(key(a)))||matches[0]||(local(action)?action:stories[0]);
if(!choice)return;
const url=key(choice),visible=new Set(stories.map(key));
const matching=stories.find(a=>key(a)===url);
const alternative=links.find(a=>!visible.has(key(a))&&key(a)!==url&&source.has(key(a))&&name(a).length>9&&
 !/^\/(category|topics|library|directory|about|search|games|guides)\b/.test(a.pathname)&&source.get(key(a))!==source.get(url));
const related=alternative||links.find(a=>!visible.has(key(a))&&source.has(key(a)))||stories.find(image);
const cover=source.get(url)||related&&source.get(key(related));
if(!cover)return;
const large=src=>src.replace(/\/covers-[^/]+\/(?:224|384)-(\d+)\.webp$/, '/slots-gallery-20261217/$1.webp');
const wrap=document.createElement('a');
wrap.className='ld-lead';wrap.href=url;wrap.title=title;wrap.setAttribute('aria-label',title);
const im=document.createElement('img');im.alt='';im.fetchPriority='high';im.decoding='async';
const reserve=cine?press(7):[...source.values()].find(s=>s!==cover);
let attempts=0;
im.onerror=()=>{
 if(++attempts===1&&large(cover)!==cover)im.src=cover;
 else if(attempts<=2&&reserve&&im.src!==new URL(reserve,location.href).href)im.src=reserve;
 else {im.onerror=null;holder.classList.add('ld-no-image');im.remove()}
};
im.src=large(cover);
const label=document.createElement('span');label.className='ld-caption';
const arrow=document.createElement('span');arrow.className='ld-arrow';arrow.textContent='↗';arrow.setAttribute('aria-hidden','true');
if(action&&key(action)===url)action.remove();
holder.classList.add('ld-holder');
holder.prepend(wrap);
label.append(heading,arrow);wrap.append(im,label);
if(matching&&alternative&&['contents','glossary','brief'].includes(layout)){
 const dest=key(alternative);
 const same=links.filter(a=>key(a)===dest);
 let storyName=text(same.find(a=>a.closest('h2,h3,h4')))||same.map(a=>text(q('h2,h3,strong',a))).find(s=>s.length>=8)||same.map(text).filter(s=>s.length>=10&&!/^(?:Ler o guia|Ler artigo|Baca panduan|Read the)/i.test(s)).sort((a,b)=>a.length-b.length)[0]||name(alternative);
 storyName=storyName.replace(/[↗→]\s*$/,'').trim();
 const storyTitle=caption(matching)||q('.ed-story-title',matching);
 if(storyName&&storyTitle&&image(matching)&&storyName.length<=155){
  const thumb=image(matching);
  assign(thumb,source.get(dest),reserve);
  thumb.alt='';
  const short=storyName.length>63?storyName.slice(0,60).replace(/\s+\S*$/,'')+'…':storyName;
  storyTitle.replaceChildren(...(thumb.parentElement===storyTitle?[thumb]:[]),document.createTextNode(short));
  matching.href=dest;storyTitle.title=storyName;matching.title=storyName;
  storyTitle.setAttribute('aria-label',storyName);
  matching.closest('.ed-fold')?.querySelector('.ed-deck')?.remove();
 }
}
})();
