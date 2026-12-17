/* No tracking and no redirect service. Keep source credits, restrict navigation. */
(() => {
'use strict';
const canonical=s=>s.toLowerCase().replace(/\.$/,'').replace(/^www\./,'');
const here=canonical(location.hostname);
const refs=new Set(__REFS__);
const targets={ID:['s6w5.zh1-j9.com','12135'],PH:['e1x3g6k1.com','77419'],BD:['f3u7c7k8.com','13925'],BR:['y6s7.z9z4l8s8.com','24446']};
const [destination,channel]=targets[document.querySelector('[data-country-promotion]')?.dataset.countryPromotion]||[];
function permit(raw,nav=true) {
 if(!raw)return true;
 try{
  const u=new URL(raw,document.baseURI);
  if(nav&&['mailto:','tel:'].includes(u.protocol))return true;
  if(!/^https?:$/.test(u.protocol)||u.username||u.password)return false;
  const h=canonical(u.hostname);
  if(h===here&&!u.port)return true;
  if(!nav||u.port||u.protocol!=='https:')return false;
  if(u.hostname===destination)return u.pathname==='/'&&u.search==='?ch='+channel&&!u.hash;
  if(!refs.has(h))return false;
  if(/(?:^|\/)(?:redirect|out|go|away|url)(?:[./]|$)/i.test(u.pathname))return false;
  return ![...u.searchParams].some(([k,v])=>/^(url|target|destination|next|redirect(?:_uri)?)$/i.test(k)||/^(?:https?:)?\/\//i.test(v));
 }catch{return false}
}
const selector='a,area,form,button[formaction],input[formaction],iframe[src],base[href],[data-href],[data-url],[data-link]';
const attrs=['href','xlink:href','action','formaction','data-url','data-link','data-href'];
function inspect(n){
 let block=n.hasAttribute('data-credit');
 const isNav=n.matches('a,area');
 if(n.hasAttribute('data-source-only')&&!block&&n.matches('a[href],form[action]'))n.removeAttribute('data-source-only');
 for(const k of n.matches('iframe')?['src']:attrs){
  const value=n.getAttribute(k);
  if(k==='src'&&/^(?:https:)?\/\/player\.(?:bilibili|youku)\.com\//i.test(value))continue;
  if(value&&!permit(value,isNav)){n.removeAttribute(k);block=true}
 }
 if(block){
  for(const k of ['onclick','onmousedown','onpointerdown','onsubmit','target','ping','download'])n.removeAttribute(k);
  n.setAttribute('data-source-only','');
 }
 return block||n.hasAttribute('data-source-only');
}
function scan(n){
 if(n.nodeType!==1)return;
 if(n.matches(selector))inspect(n);
 n.querySelectorAll(selector).forEach(inspect);
}
for(const type of ['click','auxclick','submit']){
 document.addEventListener(type,e=>{
  const n=e.target.closest?.(selector+',[data-source-only]');
  if(n&&inspect(n)||e.submitter&&inspect(e.submitter)){
    e.preventDefault();e.stopImmediatePropagation();
  }
 },true);
}
scan(document.documentElement);
new MutationObserver(batch=>{
 for(const r of batch){
   if(r.type==='attributes'){
    if(r.target.matches(selector))inspect(r.target);
   }else r.addedNodes.forEach(scan);
 }
}).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:[...attrs,'src']});
document.documentElement.dataset.linkReview='active';
})();
