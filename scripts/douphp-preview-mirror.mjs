// Adapted from this project's Playwright mirror, with per-template path boundaries.
// Fonts have an explicit bounded wait in the capture flow; retain the browser's actual fallback state.
process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY='1';
import {createRequire} from 'node:module';
const require=createRequire('E:/brazil_site_group/competitor-mirrors/tools/package.json');
const {chromium}=require('playwright'),{load}=require('cheerio'),robotsParser=require('robots-parser');
import fs from 'node:fs/promises';
import { existsSync, readdirSync, readFileSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const args = Object.fromEntries(process.argv.slice(2).map((v,i,a)=>v.startsWith('--')?[v.slice(2),a[i+1]?.startsWith('--')?true:a[i+1]??true]:null).filter(Boolean));
const output = path.resolve(args.output || '../2026-12-04');
const concurrency = Number(args.concurrency || 12);
const reportBase=String(args['report-prefix']||'summary');
const maxPages = Number(args['max-pages'] || 3000);
const maxAssetBytes = 35*1024*1024;
const startedAt = new Date().toISOString();
const hash = s => crypto.createHash('sha256').update(s).digest('hex').slice(0,12);
const slash = s => s.split(path.sep).join('/');
const sleep = ms => new Promise(r=>setTimeout(r,ms));
const agent = 'PublicReferenceMirror/1.0';
const accessErrorAsset=url=>/https:\/\/challenges\.cloudflare\.com\//i.test(url)||/\/cdn-cgi\/(?:images\/|styles\/cf\.errors\.css)/i.test(url);
const retrySkip=p=>Boolean(args['retry-skipped']&&p.skipped==='external-redirect'&&/^https:\/\/(?:www\.google\.com\/maps|www\.lkkinggamesoftres\.com\/)/.test(p.redirectTo||''));
let domains = [...new Set((await fs.readFile(args.domains || path.join(output,'domains.txt'),'utf8')).split(/\s+/).map(x=>x.trim().replace(/^https?:\/\//,'').replace(/\/$/,'')).filter(Boolean))];
if (args.only) domains = domains.filter(d=>String(args.only).split(',').includes(d));
if (args.limit) domains = domains.slice(0,Number(args.limit));
if (args.seed) domains = [new URL(args.seed).hostname];
const originOverrides=args['origins-file']?JSON.parse(await fs.readFile(args['origins-file'],'utf8')):{};
const originFor = domain => args.seed ? new URL(args.seed).origin : originOverrides[domain]||`https://${domain}`;
const rootFor = domain => args.seed ? new URL(args.seed).href.replace(/\/?$/, '/') : originFor(domain)+'/';
function documentScope(value,domain){if(!inScope(value,domain))return false;if(!args.seed)return true;try{const u=new URL(value),r=new URL(rootFor(domain));return u.hostname===r.hostname&&(u.pathname===r.pathname.slice(0,-1)||u.pathname.startsWith(r.pathname));}catch{return false;}}
const privateAddress=value=>{try{const h=new URL(value).hostname;return /^(?:localhost$|127\.|10\.|192\.168\.|169\.254\.|172\.(?:1[6-9]|2\d|3[01])\.|\[?::1\]?$)/i.test(h)||h.endsWith('.local');}catch{return true;}};
await fs.mkdir(output,{recursive:true});
// A per-template lease prevents two managers from writing the same archive.
const leaseFile=path.join(output,'crawl.lock');
for(;;){
 try{const lease=await fs.open(leaseFile,'wx');await lease.writeFile(JSON.stringify({pid:process.pid,startedAt,seed:args.seed}));await lease.close();break;}
 catch(e){if(e.code!=='EEXIST')throw e;let owner;try{owner=JSON.parse(await fs.readFile(leaseFile,'utf8'));}catch{await sleep(1000);continue;}
 let alive=true;try{process.kill(owner.pid,0);}catch(error){alive=error.code==='EPERM';}
 if(!alive){await fs.unlink(leaseFile).catch(()=>{});continue;}await sleep(1200);}
}
process.once('exit',()=>{try{if(JSON.parse(readFileSync(leaseFile,'utf8')).pid===process.pid)unlinkSync(leaseFile);}catch{}});
await fs.writeFile(path.join(output,'crawler.pid'),String(process.pid));

async function write(file,data) { await fs.mkdir(path.dirname(file),{recursive:true}); await fs.writeFile(file,data); }
async function json(file,data) { await write(file,JSON.stringify(data,null,2)); }
function normalize(value,base) {
 try {
  const u = new URL(value,base);
  if (!['http:','https:'].includes(u.protocol) || u.username || u.password) return null;
  for (const key of [...u.searchParams.keys()]) if (/^(utm_|fbclid$|gclid$|yclid$)/i.test(key)) u.searchParams.delete(key);
  u.searchParams.sort();
  if (!/^#!?\//.test(u.hash)) u.hash='';
  return u.href;
 } catch { return null; }
}
function inScope(value,domain) { try { const h=new URL(value).hostname; return h===domain || h.endsWith('.'+domain); } catch { return false; } }
function unsafe(value) {
 const candidate=new URL(value);
 if(/(?:^|\/)(?:cart|order)(?:\.php)?\/(?:add|insert|submit|create|pay|remove|delete)(?:[/.]|$)/i.test(candidate.pathname))return true;
 for(const key of ['action','do','rec','act','operation'])if(/^(?:add|addtocart|insert|submit|create|pay|purchase|checkout|delete|remove|logout|deposit|withdraw)$/i.test(candidate.searchParams.get(key)||''))return true; return /\/(?:logout|logoff|signout|delete|remove|checkout|deposit|withdraw|admin\d*|wp-admin)(?:[/?#.]|$)/i.test(new URL(value).pathname) || /[?&](?:action|do)=(?:delete|remove|logout|deposit|withdraw)/i.test(value); }
function documentCandidate(value) { const p=new URL(value).pathname; return !/\.(?:css|[cm]?js|json|xml|txt|map|ico|jpe?g|png|gif|webp|avif|svg|woff2?|ttf|eot|otf|mp[34]|webm|wav|ogg|zip|rar|7z|apk|exe|dmg|pdf)(?:$)/i.test(p) && !/^\/(?:cdn-cgi|\.well-known)\//.test(p); }
function localPath(url,domain,kind='page',contentType='') {
 const u=new URL(url);
 const clean = u.pathname.split('/').filter(Boolean).map(x=>{
  let s; try{s=decodeURIComponent(x);}catch{s=x;}
  s=s.replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').replace(/[. ]+$/,'').slice(0,100);
  if(!s || s==='.' || s==='..' || /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(s)) s='_safe_'+hash(x);
  return s;
 });
 let prefix=u.hostname===domain?[]:inScope(url,domain)?['_hosts',u.hostname]:['_external',u.hostname];
 if(kind==='page') {
  if(u.pathname.endsWith('/') || !path.posix.extname(u.pathname)) clean.push('index.html');
  else if(!/\.html?$/i.test(clean.at(-1)||'')) clean[clean.length-1]+='.html';
 } else if(u.pathname.endsWith('/') || !clean.length) clean.push(contentType.includes('css')?'style.css':'resource.bin');
 if(kind==='asset'&&clean.length&&!path.posix.extname(clean.at(-1))){if(/css/i.test(contentType))clean[clean.length-1]+='.css';else if(/javascript/i.test(contentType))clean[clean.length-1]+='.js';}
 if(u.search || u.hash) {
  const name=clean.pop(); const ext=path.posix.extname(name);
  clean.push(name.slice(0,name.length-ext.length)+'__q_'+hash(u.search+u.hash)+ext);
 }
 let result=[...prefix,...clean].join('/');
 if(result.length>210) result='_long/'+hash(url)+path.posix.extname(result);
 return result;
}
function cssReferences(text,base) {
 const result=[];
 for(const m of text.matchAll(/url\(\s*(["']?)(.*?)\1\s*\)|@import\s+["']([^"']+)["']/gi)) {
  const s=(m[2]??m[3]??'').trim();
  if(s && !/^(data:|blob:|#)/.test(s)) { const u=normalize(s,base); if(u) result.push(u); }
 }
 return result;
}

const cache = `${process.env.LOCALAPPDATA}/ms-playwright`;
if(args.seed&&!args.force&&!args['retry-errors']&&!args['retry-assets']&&!args['retry-skipped']){
 const priorFile=path.join(output,new URL(args.seed).hostname,'_mirror/manifest.json');
 try{const previous=JSON.parse(await fs.readFile(priorFile,'utf8'));
  const interrupted=(previous.errors||[]).some(e=>/Target.*closed|browser.*closed|Protocol error/i.test(e.error||''))||(previous.pages||[]).some(p=>/Target.*closed|browser.*closed/i.test(p.error||''));
  if(previous.completed&&previous.summary?.status!=='failed'&&!interrupted){console.log(JSON.stringify({event:'resumed',...previous.summary}));process.exit(0);}
 }catch{}
}
const found = existsSync(cache)?readdirSync(cache).filter(n=>/^chromium-\d+$/.test(n)).sort((a,b)=>Number(b.split('-')[1])-Number(a.split('-')[1])):[];
const executablePath = found.flatMap(n=>[`${cache}/${n}/chrome-win64/chrome.exe`,`${cache}/${n}/chrome-win/chrome.exe`]).find(existsSync);
const browser=await chromium.launch({headless:true,...(executablePath?{executablePath}:{}),...(args.proxy?{proxy:{server:String(args.proxy)}}:{}),args:['--disable-crash-reporter','--disable-dev-shm-usage']});
const summaries=new Map();
let finished=0, active=0, totalPages=0;
const activeSites=new Map();
let reportChain=Promise.resolve();
async function report() {
 const data={startedAt,updatedAt:new Date().toISOString(),engine:'Playwright Chromium',concurrency,totalDomains:domains.length,finished,active,pages:totalPages,activeSites:[...activeSites.values()],sites:[...summaries.values()].sort((a,b)=>a.domain.localeCompare(b.domain))};
 reportChain=reportChain.catch(()=>{}).then(async()=>{
  await json(path.join(output,reportBase+'.json'),data);
  const csv=['domain,status,pages,assets,bytes,failed_pages,failed_assets,skipped,folder',...data.sites.map(s=>[s.domain,s.status,s.pages,s.assets,s.bytes,s.failedPages,s.failedAssets,s.skipped,s.domain].join(','))].join('\r\n');
  await write(path.join(output,reportBase+'.csv'),'\ufeff'+csv);
 });
 await reportChain;
}
const heartbeat=setInterval(()=>{
 console.log(JSON.stringify({event:'progress',finished,total:domains.length,active,pages:totalPages,sites:[...activeSites.values()]}));
 report().catch(()=>{});
},30000);

async function crawl(domain) {
 const dir=path.join(output,domain), manifestFile=path.join(dir,'_mirror','manifest.json');
 if(existsSync(manifestFile) && !args.force) {
  try { const prev=JSON.parse(await fs.readFile(manifestFile,'utf8')); const interrupted=(prev.errors||[]).some(e=>/Target.*closed|browser.*closed|Protocol error/i.test(e.error||''))||(prev.pages||[]).some(p=>/Target.*closed|browser.*closed/i.test(p.error||'')); if(prev.completed && prev.summary?.status!=='failed' && !interrupted && !(args['retry-errors']&&prev.summary?.status==='partial') && !(args['retry-assets']&&prev.summary?.failedAssets>0) && !(prev.pages||[]).some(retrySkip)) { summaries.set(domain,prev.summary); finished++; totalPages+=prev.summary.pages; console.log(JSON.stringify({event:'resumed',...prev.summary})); return; } } catch {}
 }
 active++;
 const state={domain,current:'starting',pages:0,queued:1}; activeSites.set(domain,state);
 const m={domain,startedAt:new Date().toISOString(),completed:false,engine:'Playwright Chromium',scope:'one public template preview path, recursive public HTML; external static dependencies only',viewport:{width:1440,height:1000},pages:[],assets:[],redirects:[],interactions:[],skipped:[],errors:[]};
 const profile=args['browser-profile'];
 let profileOptions={};
 if(profile==='desktop')profileOptions={userAgent:`Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${browser.version()} Safari/537.36`};
 if(profile==='mobile'){m.viewport={width:412,height:915};profileOptions={userAgent:`Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${browser.version()} Mobile Safari/537.36`,isMobile:true,hasTouch:true,deviceScaleFactor:2.625};}
 m.browserProfile=profile||'default';
 let previous=null;
 if(!args.force && existsSync(manifestFile)){try{previous=JSON.parse(await fs.readFile(manifestFile,'utf8'));}catch{}}
 const queue=[],enqueued=new Set(),visited=new Set(),savedAssets=new Map(),assetPending=new Set(),assetQueue=[],assetFailures=new Set(),pageMap=new Map();
 const oldFiles=new Set(),oldAssetFiles=new Set();
 const navigationCache=new Map(previous?.navigationCache||[]);
 let rules=null,probeMode=false,probeUrls=[],rootSuccess=false,lastExternal=null;
 const skippedKeys=new Set();
 function skip(url,reason,from) {const k=url+'|'+reason;if(!skippedKeys.has(k)){skippedKeys.add(k);m.skipped.push({url,reason,from});}}
 function enqueue(value,from,depth=0,source='link') {
  const url=normalize(value,from||`${originFor(domain)}/`); if(!url) return;
  if(!documentScope(url,domain)){skip(url,'outside-template-preview',from);return;}
  if(unsafe(url)){skip(url,'non-read-only-or-private-route',from);return;}
  if(!documentCandidate(url)) { addAsset(url,from);return; }
  if(rules?.isAllowed(url,agent)===false){skip(url,'robots-disallow',from);return;}
  if(!enqueued.has(url)){enqueued.add(url);queue.push({url,from,depth,source});}
 }
 function addAsset(value,from) {
  const url=normalize(value,from);if(!url || savedAssets.has(url) || assetPending.has(url) || assetFailures.has(url))return;
  if(privateAddress(url)){skip(url,'source-private-address',from);return;}
  if(/\.(?:exe|apk|dmg|msi|zip|rar|7z|iso)(?:\?|$)/i.test(url)){skip(url,'installer-or-archive',from);return;}
  if(/(?:cloudflareinsights|google-analytics|googletagmanager|doubleclick|facebook\.com\/tr)/i.test(url)){skip(url,'telemetry',from);return;}
  if(inScope(url,domain) && rules?.isAllowed(url,agent)===false){skip(url,'robots-disallow',from);return;}
  assetPending.add(url);assetQueue.push({url,from});
 }
 const context=await browser.newContext({extraHTTPHeaders:{DNT:'1'},viewport:m.viewport,deviceScaleFactor:1,serviceWorkers:'block',acceptDownloads:false,ignoreHTTPSErrors:false,...(args.locale?{locale:String(args.locale)}:{}),...profileOptions});
 const page=await context.newPage();
 let lastDocumentResponse=null;
 page.on('response',response=>{try{const request=response.request();if(request.isNavigationRequest()&&request.frame()===page.mainFrame())lastDocumentResponse=response;}catch{}});
 page.setDefaultTimeout(4000);
 const assetTasks=new Set();
 function track(p){assetTasks.add(p);p.catch(e=>m.errors.push({phase:'asset-response',error:e.message})).finally(()=>assetTasks.delete(p));}
 async function saveAsset(url,buffer,type,status=200,via='browser') {
  url=normalize(url);if(!url || savedAssets.has(url) || status>=400 || buffer.length>maxAssetBytes)return;
  const file=localPath(url,domain,'asset',type);
  savedAssets.set(url,file);
  await write(path.join(dir,file),buffer);
  if(/css/i.test(type))await write(path.join(dir,'_mirror','raw-assets',file),buffer);
  m.assets.push({url,file,type,bytes:buffer.length,status,via});
  if(/css/i.test(type)) for(const u of cssReferences(buffer.toString('utf8'),url)) addAsset(u,url);
 }
 context.on('response',res=>{
  const req=res.request(),type=res.headers()['content-type']||'',url=res.url();
  if(lastDocumentResponse?.status()>=400&&accessErrorAsset(url))return;
  if(savedAssets.has(normalize(url)))return;
  if(req.isNavigationRequest() || res.status()>=400 || /(?:analytics|cloudflareinsights|doubleclick)/i.test(url))return;
  if(!['stylesheet','script','image','font','media'].includes(req.resourceType()) && !/(?:css|javascript|image\/|font\/|woff)/i.test(type))return;
  if(Number(res.headers()['content-length']||0)>maxAssetBytes)return;
  track((async()=>{try{await saveAsset(url,await res.body(),type,res.status());}catch{addAsset(url,page.url());}})());
 });
 // CDP interception sees every hop while keeping Chromium's actual network
 // stack. No APIRequest fetch is substituted for a rendered page navigation.
 const network=await context.newCDPSession(page);
 await network.send('Page.enable');
 let mainFrameId=(await network.send('Page.getFrameTree')).frameTree.frame.id;
 network.on('Page.frameNavigated',event=>{if(!event.frame.parentId)mainFrameId=event.frame.id;});
 await network.send('Network.enable');
 network.on('Network.requestWillBeSent',event=>{
  if(event.redirectResponse && event.type==='Document')m.redirects.push({from:event.redirectResponse.url,to:event.request.url,status:event.redirectResponse.status,reason:'http-redirect'});
 });
 network.on('Fetch.requestPaused',event=>{
  (async()=>{
   const url=event.request.url,document=event.resourceType==='Document',mainDocument=document&&event.frameId===mainFrameId;
   if(probeMode && document){probeUrls.push(url);await network.send('Fetch.fulfillRequest',{requestId:event.requestId,responseCode:204});return;}
   if(probeMode && !['GET','HEAD','OPTIONS'].includes(event.request.method)){await network.send('Fetch.failRequest',{requestId:event.requestId,errorReason:'Aborted'});return;}
   if(privateAddress(url)){skip(url,'source-private-address',page.url());await network.send('Fetch.failRequest',{requestId:event.requestId,errorReason:'Aborted'});return;}
   if(!['GET','HEAD','OPTIONS'].includes(event.request.method)){await network.send('Fetch.failRequest',{requestId:event.requestId,errorReason:'Aborted'});return;}
   if(document && !documentScope(url,domain)){if(mainDocument)lastExternal=url;m.redirects.push({from:page.url(),to:url,reason:mainDocument?'external-navigation':'external-iframe'});await network.send('Fetch.fulfillRequest',{requestId:event.requestId,responseCode:204});return;}
   if(unsafe(url)||(document && rules?.isAllowed(url,agent)===false)){skip(url,'blocked-navigation',page.url());await network.send('Fetch.fulfillRequest',{requestId:event.requestId,responseCode:204});return;}
   if(/(?:cloudflareinsights|google-analytics|googletagmanager|doubleclick)/i.test(url)){await network.send('Fetch.failRequest',{requestId:event.requestId,errorReason:'Aborted'});return;}
   await network.send('Fetch.continueRequest',{requestId:event.requestId});
  })().catch(()=>{});
 });
 await network.send('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]});
 context.on('page',p=>{if(p!==page){p.on('framenavigated',f=>{if(f===p.mainFrame() && f.url()!=='about:blank')probeUrls.push(f.url());});p.on('download',d=>d.cancel().catch(()=>{}));}});
 await context.addInitScript(()=>{
  window.__mirrorNavigation=[];
  for(const method of ['pushState','replaceState']) {
   const original=history[method];
   history[method]=function(state,title,url){if(url!=null)window.__mirrorNavigation.push(new URL(String(url),location.href).href);if(window.__mirrorProbing)return;return original.apply(this,arguments);};
  }
  const open=window.open;
  window.open=function(url,...rest){if(url)window.__mirrorNavigation.push(new URL(String(url),location.href).href);if(window.__mirrorProbing)return null;return open.call(this,url,...rest);};
 });
 async function getMeta(url) {
  let current=url;
  for(let i=0;i<7;i++) {
   if(!inScope(current,domain)) {skip(current,'external-metadata-redirect',url);return null;}
   const r=await context.request.get(current,{timeout:18000,maxRedirects:0,failOnStatusCode:false});
   if([301,302,303,307,308].includes(r.status()) && r.headers().location){current=new URL(r.headers().location,current).href;await r.dispose();continue;}
   let result={status:r.status(),type:r.headers()['content-type']||'',url:current,body:await r.body()};await r.dispose();
   // Some hosts reject API-style TLS clients even for robots.txt. Recheck with
   // Chromium itself before treating an API 403 as the site's access policy.
   if([403,429].includes(result.status) && rules?.isAllowed(current,agent)!==false) {
    try {
     const actual=await page.goto(current,{waitUntil:'domcontentloaded',timeout:25000});
     if(actual && inScope(page.url(),domain))result={status:actual.status(),type:actual.headers()['content-type']||'',url:page.url(),body:await actual.body()};
    }catch{}
   }
   return result;
  }
  return null;
 }
 async function flushAssets() {
  let count=0;
  while(assetQueue.length && count<3500) {
   const batch=assetQueue.splice(0,5);count+=batch.length;
   await Promise.all(batch.map(async({url,from})=>{
    if(savedAssets.has(url)){assetPending.delete(url);return;}
    try {
     // Only explicit static dependencies may cross the page scope.
     let current=url;
     for(let i=0;i<6;i++) {
      if(privateAddress(current))throw new Error('Private asset redirect');
      const r=await context.request.get(current,{timeout:Number(args['asset-timeout']||18000),...(args['identity-assets']?{headers:{'accept-encoding':'identity'}}:{}),maxRedirects:0,failOnStatusCode:false});
      if([301,302,303,307,308].includes(r.status()) && r.headers().location){current=new URL(r.headers().location,current).href;await r.dispose();continue;}
      const type=r.headers()['content-type']||'';
      if(r.status()>=400)throw new Error('HTTP '+r.status());
      if(/text\/html/i.test(type)){await r.dispose();throw new Error('HTML instead of static asset');}
      if(Number(r.headers()['content-length']||0)>maxAssetBytes){await r.dispose();skip(url,'asset-too-large',from);break;}
      const bytes=await r.body();await r.dispose();
      await saveAsset(url,bytes,type,200,'dependency');break;
     }
    } catch(e){assetFailures.add(url);m.errors.push({phase:'asset',url,error:e.message});}
    assetPending.delete(url);
   }));
  }
  if(assetQueue.length)m.errors.push({phase:'asset',error:'asset safety limit reached',remaining:assetQueue.length});
  await Promise.allSettled([...assetTasks]);
 }
 async function discoverHtml(html,url,depth) {
  const $=load(html),base=normalize($('base[href]').attr('href')||url,url)||url;
  $('a[href],area[href],iframe[src]').each((_,el)=>{const v=$(el).attr(el.name==='iframe'?'src':'href');if(v && !/^(#(?![!/])|javascript:|mailto:|tel:|data:)/i.test(v))enqueue(v,base,depth+1,'anchor');});
  $('[data-href],[data-url],[data-link]').each((_,el)=>{for(const a of ['data-href','data-url','data-link']){const v=$(el).attr(a);if(v && /^(https?:|\/|\.\/|\.\.\/)/i.test(v))enqueue(v,base,depth+1,a);}});
  $('img[src],img[data-src],source[src],script[src],video[poster],video[src],audio[src],input[type=image][src],object[data]').each((_,el)=>{for(const a of ['src','data-src','poster','data'])if($(el).attr(a))addAsset($(el).attr(a),base);});
  $('img[srcset],source[srcset],img[data-srcset]').each((_,el)=>{for(const a of ['srcset','data-srcset'])for(const item of ($(el).attr(a)||'').split(',')){const v=item.trim().split(/\s+/)[0];if(v)addAsset(v,base);}});
  $('link[href]').each((_,el)=>{if(/stylesheet|icon|preload|modulepreload|apple-touch-icon/i.test($(el).attr('rel')||''))addAsset($(el).attr('href'),base);});
  $('meta[property="og:image"],meta[name="twitter:image"]').each((_,el)=>addAsset($(el).attr('content'),base));
  for(const u of cssReferences($('style').map((_,el)=>$(el).text()).get().join('\n')+'\n'+$('[style]').map((_,el)=>$(el).attr('style')).get().join('\n'),base))addAsset(u,base);
  // Literal redirects supplement the real click probes, including hidden links.
  $('script:not([src]),[onclick]').each((_,el)=>{
   const code=el.name==='script'?$(el).html()||'':$(el).attr('onclick')||'';
   for(const match of code.matchAll(/(?:location(?:\.href)?\s*=|(?:location\.(?:assign|replace)|window\.open|router\.(?:push|replace)|navigate)\s*\()\s*["'`]([^"'`]+)["'`]/g))enqueue(match[1],base,depth+1,'inline-javascript');
  });
 }
 async function probeLinks(url,depth) {
  // Detect listeners registered with addEventListener/onclick properties, even
  // when a real href is overridden. DevTools exposes the browser's listener list.
  const session=await context.newCDPSession(page);
  try {
   await session.send('Page.enable');
   await session.send('Runtime.evaluate',{includeCommandLineAPI:true,expression:`[...document.querySelectorAll('a,area,[role=link]')].forEach(el=>{const listeners=getEventListeners(el).click||[];if(listeners.length){el.setAttribute('data-mirror-js','1');el.setAttribute('data-mirror-listeners',listeners.map(x=>String(x.listener)).join('\\n'));}})`});
  }catch{}finally{await session.detach();}
  // Open navigation menus to expose links that are created on demand.
  const menus=page.locator('button[aria-expanded="false"][aria-controls],button[aria-haspopup="menu"],button[aria-label*="menu" i],button[aria-label*="navega" i],button[aria-label*="navigation" i]');
  for(let i=0;i<Math.min(await menus.count(),8);i++) {
   try {
    const menu=menus.nth(i);if(!await menu.isVisible())continue;
    probeMode=true;await page.evaluate(()=>window.__mirrorProbing=true);
    await menu.click({timeout:1200,noWaitAfter:true});await page.waitForTimeout(180);
    await discoverHtml(await page.content(),url,depth);
   }catch{}
  }
  const candidates=await page.evaluate(()=>{
   const nodes=[...document.querySelectorAll('a,area,[role=link],[data-href],[onclick]')];
   const seen=new Set();
   return nodes.flatMap((el,i)=>{
    const href=el.getAttribute('href')||'',code=el.getAttribute('onclick')||'';
    const isJs=/^javascript:/i.test(href)||!!code||el.hasAttribute('data-mirror-js')||typeof el.onclick==='function'||el.getAttribute('role')==='link'||(!href && el.tagName==='A')||(href.startsWith('#') && !document.getElementById(href.slice(1)));
    if(!isJs || /logout|delete|remove|deposit|withdraw|pagar|apostar|sair|cart|order|buy|purchase|login|register|购买|下单|提交|购物车|登录|注册/i.test(code+' '+el.textContent))return [];
    if(el.tagName!=='A' && el.tagName!=='AREA' && el.getAttribute('role')!=='link' && !/(?:location|window\.open|router|navigate|redirect)/i.test(code))return [];
    const rect=el.getBoundingClientRect();if(!rect.width || !rect.height)return [];
    const signature=[href,code,el.textContent,JSON.stringify(el.dataset)].join('|');if(seen.has(signature))return [];seen.add(signature);
    const listenerCode=el.getAttribute('data-mirror-listeners')||'';
    const attributes=[...el.attributes].filter(a=>!a.name.startsWith('data-mirror')).map(a=>[a.name,a.value]);
    el.setAttribute('data-mirror-probe',String(i));return [{id:i,text:(el.textContent||'').trim().slice(0,100),href,code:code.slice(0,300),listenerCode,attributes}];
   });
  });
  if(!candidates.length){probeMode=false;await page.evaluate(()=>window.__mirrorProbing=false).catch(()=>{});return;}
  probeMode=true;
  await page.evaluate(()=>{window.__mirrorProbing=true;window.__mirrorNavigation=[];});
  for(const c of candidates) {
   probeUrls=[];
   const expected=c.href && !/^(#|javascript:)/i.test(c.href)?normalize(c.href,url):null;
   const signature=expected && !c.code?hash(JSON.stringify([expected,c.text,c.listenerCode,c.attributes])):null;
   const detail={id:c.id,text:c.text,href:c.href,code:c.code,controlSignature:signature};
   // An explicit external window.open is already a known out-of-scope link.
   // Record it without launching a third-party popup on every inner page.
   const literalOpen=/^javascript:\s*window\.open\s*\(\s*(['"])(.*?)\1\s*\)\s*;?$/i.exec(c.href);
   if(literalOpen&&!c.code){const destination=normalize(literalOpen[2],url);
    if(!destination||!documentScope(destination,domain)||unsafe(destination)||privateAddress(destination)){
     m.interactions.push({page:url,...detail,destinations:destination?[destination]:[],via:'explicit-external-or-invalid-literal; not executed'});
     if(destination)enqueue(destination,url,depth+1,'literal-external-window-open');continue;
    }
   }
   if(signature && navigationCache.has(signature)) {
    const destinations=navigationCache.get(signature);
    m.interactions.push({page:url,...detail,destinations,via:'previously-verified-identical-control'});
    for(const target of destinations)enqueue(target,url,depth+1,'verified-repeated-link');
    continue;
   }
   try {
    // Dispatch in the live browser so registered/delegated handlers run even
    // for off-canvas navigation links covered by a menu overlay.
    await page.locator(`[data-mirror-probe="${c.id}"]`).dispatchEvent('click',{timeout:1000});
    await page.waitForTimeout(120);
    const extra=await page.evaluate(()=>window.__mirrorNavigation.splice(0));
    probeUrls.push(...extra);
    const destinations=[...new Set(probeUrls.map(u=>normalize(u,url)).filter(Boolean))];
    m.interactions.push({page:url,...detail,destinations});
    if(signature && destinations.length===1 && destinations[0]===expected){navigationCache.set(signature,destinations);m.navigationCache=[...navigationCache];}
    for(const target of destinations)enqueue(target,url,depth+1,'javascript-click');
    // Menu and modal links that appear only after the click are also traversed.
    const revealed=await page.locator('a[href]').evaluateAll(els=>els.map(el=>el.href));
    for(const target of revealed)enqueue(target,url,depth+1,'revealed-link');
   }catch(e){m.interactions.push({page:url,...detail,error:e.message.split('\n')[0],destinations:[...probeUrls]});for(const target of probeUrls)enqueue(target,url,depth+1,'javascript-click');}
   for(const p of context.pages())if(p!==page)await p.close().catch(()=>{});
  }
  await page.waitForTimeout(400);
  for(const target of [...probeUrls,...await page.evaluate(()=>window.__mirrorNavigation||[]).catch(()=>[])])enqueue(target,url,depth+1,'delayed-javascript-click');
  probeMode=false;
  await page.evaluate(()=>{window.__mirrorProbing=false;document.querySelectorAll('[data-mirror-probe]').forEach(el=>el.removeAttribute('data-mirror-probe'));}).catch(()=>{});
 }
 try {
  await fs.mkdir(path.join(dir,'_mirror'),{recursive:true});
  let sitemaps=args.seed?[]:[`${originFor(domain)}/sitemap.xml`];
  try {
   const r=await getMeta(`${originFor(domain)}/robots.txt`);
   m.robots={url:r?.url||`${originFor(domain)}/robots.txt`,status:r?.status??null};
   if(r?.status===200 && !/<html/i.test(r.body.toString())) {const text=r.body.toString();rules=robotsParser(r.url,text);await write(path.join(dir,'robots.txt'),text);sitemaps=[...new Set([...sitemaps,...rules.getSitemaps().filter(u=>!args.seed||documentScope(u,domain))])];m.robots.policy='parsed-rules';}
   else if(r?.status>=400&&r.status<500){m.robots.policy='unavailable-4xx';}
   else if(!r||r.status>=500){m.robots.policy='deferred-unreachable';m.errors.push({phase:'robots',error:'robots unreachable '+(r?.status||'no response')});rules=robotsParser(`${originFor(domain)}/robots.txt`,'User-agent: *\nDisallow: /');}
   else {m.robots.policy='no-parseable-rules';}
   if(r&&r.status>=400){await json(path.join(dir,'_mirror','robots-response.json'),m.robots);await write(path.join(dir,'_mirror','robots-response.txt'),r.body);}
  }catch(e){m.robots={url:`${originFor(domain)}/robots.txt`,status:null,policy:'deferred-unreachable'};m.errors.push({phase:'robots',error:e.message});rules=robotsParser(`${originFor(domain)}/robots.txt`,'User-agent: *\nDisallow: /');}
  if(args['user-directed-preview']){
   if(!args.seed||!/^https:\/\/(?:mb\.douphp\.com|demo\.dou\.co)\/[^/]+\/$/.test(rootFor(domain)))throw new Error('Explicit preview scope required');
   m.robots.automatedIndexingAllowed=rules?.isAllowed(rootFor(domain),agent)!==false;
   m.robots.archiveMode='explicit-user-directed-public-preview; original robots retained; no search indexing';
   rules=null;
  }
  enqueue(rootFor(domain),null,0,'root');
  if(args['public-index'])enqueue(`${originFor(domain)}/index.html`,null,0,'public-index');
  const sitemapSeen=new Set();
  while(sitemaps.length && sitemapSeen.size<50 && m.robots?.policy!=='deferred-unreachable') {
   const url=sitemaps.shift();if(sitemapSeen.has(url)||!inScope(url,domain))continue;sitemapSeen.add(url);
   try {
    const r=await getMeta(url);if(r?.status!==200)continue;
    const text=r.body.toString('utf8');if(!/<(?:urlset|sitemapindex)[\s>]/i.test(text))continue;
    await write(path.join(dir,'_mirror','sitemaps',hash(url)+'.xml'),r.body);
    const $=load(text,{xmlMode:true});
    $('sitemap > loc').each((_,el)=>{const next=normalize($(el).text(),url);if(next)sitemaps.push(next);});
    $('url > loc').each((_,el)=>enqueue($(el).text(),url,1,'sitemap'));
    $('image\\:loc').each((_,el)=>addAsset($(el).text(),url));
   }catch(e){m.errors.push({phase:'sitemap',url,error:e.message});}
  }
  if(previous) {
   state.current='resuming saved pages';
   const retryPages=new Set(args['targeted-resume']?[]:(previous.interactions||[]).filter(i=>i.error).map(i=>i.page));
   for(const a of previous.assets||[])if(existsSync(path.join(dir,a.file))){savedAssets.set(normalize(a.url),a.file);m.assets.push(a);oldAssetFiles.add(a.file);}
   m.redirects.push(...(previous.redirects||[]));
   for(const record of previous.skipped||[])skip(record.url,record.reason,record.from);
   for(const key of ['assetRetryHistory','screenshotRepairs'])if(previous[key])m[key]=previous[key];
   for(const interaction of previous.interactions||[])for(const target of interaction.destinations||[])enqueue(target,interaction.page,1,'resumed-javascript-click');
   m.interactions.push(...(previous.interactions||[]).filter(i=>!retryPages.has(i.page)));
   for(const p of previous.pages||[]) {
    if(args['targeted-resume']&&!p.file&&!retrySkip(p)&&(!p.error||!args['retry-errors'])){m.pages.push(p);visited.add(p.url);continue;}
    if(!p.file || retryPages.has(p.finalUrl)||!existsSync(path.join(dir,'_mirror','rendered',p.file)))continue;
    m.pages.push(p);pageMap.set(p.url,p.file);pageMap.set(p.finalUrl,p.file);visited.add(p.url);visited.add(p.finalUrl);state.pages++;totalPages++;rootSuccess=true;oldFiles.add(p.file);
    if(!args['targeted-resume'])await discoverHtml(await fs.readFile(path.join(dir,'_mirror','rendered',p.file),'utf8'),p.finalUrl,p.depth||0);
   }
   for(const p of previous.pages||[])if(retrySkip(p)||(p.error&&(!args['targeted-resume']||args['retry-errors'])))enqueue(p.url,p.from,p.depth||0,'retry-error');
   for(const e of previous.errors||[])if(e.phase==='asset'&&e.url){if(args['targeted-resume']&&!args['retry-assets']){m.errors.push(e);assetFailures.add(normalize(e.url));}else addAsset(e.url,`${originFor(domain)}/`);}
   console.log(JSON.stringify({event:'site-page-resume',domain,pages:state.pages,assets:m.assets.length}));
  }
  while(queue.length && visited.size<maxPages) {
   const item=queue.shift(),url=item.url;if(visited.has(url))continue;visited.add(url);
   state.current=url;state.queued=queue.length;
   let record={url,from:item.from,depth:item.depth,source:item.source};
   try {
    probeMode=false;
    let response,externalRedirect=null;
    for(let attempt=0;attempt<2;attempt++) {
     try {
      lastExternal=null;
      lastDocumentResponse=null;
      response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:28000});
      externalRedirect=lastExternal;
      break;
     }
     catch(e){if(lastExternal){externalRedirect=lastExternal;break;}if(attempt===1)throw e;await sleep(500);}
    }
    if(externalRedirect){skip(externalRedirect,'external-redirect',url);m.pages.push({...record,skipped:'external-redirect',redirectTo:externalRedirect});continue;}
    if(args['retry-wait'])await page.waitForTimeout(Number(args['retry-wait']));
    if(lastDocumentResponse)response=lastDocumentResponse;
    const status=response?.status()||200;
    record.status=status;
    if(status>=400){
     const errorBase=path.join(dir,'_mirror','access-errors',hash(url));
     await json(errorBase+'.json',{url,finalUrl:page.url(),status,headers:response?.headers(),checkedAt:new Date().toISOString()});
     await write(errorBase+'.html',await page.content());
     throw new Error('HTTP '+status);
    }
    if(response && !/text\/html|application\/xhtml/i.test(response.headers()['content-type']||''))throw new Error('non-HTML document '+(response.headers()['content-type']||''));
    // Wait for hydration, then walk the viewport to trigger lazy loaded content.
    await page.waitForLoadState('networkidle',{timeout:1500}).catch(()=>{});
    await page.waitForTimeout(250);
    await page.evaluate(async()=>{
     const step=Math.max(innerHeight,600),limit=Math.min(document.documentElement.scrollHeight,16000);
     for(let y=0;y<limit;y+=step){scrollTo(0,y);await new Promise(r=>setTimeout(r,75));}
     scrollTo(0,0);
     if(document.fonts)await Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,700))]);
    });
    await page.waitForTimeout(150);
    const finalUrl=normalize(page.url());
    if(!finalUrl || !documentScope(finalUrl,domain))throw new Error('external redirect '+page.url());
    const html=await page.content();
    const text=await page.locator('body').innerText({timeout:3000}).catch(()=>'');
    if(/just a moment|verify you are human|checking your browser|access denied/i.test(await page.title()) || (text.length<350 && /captcha|cloudflare ray|verify.*human/i.test(text)))throw new Error('browser challenge or access block');
    const file=localPath(finalUrl,domain);
    record={...record,finalUrl,status,file,title:await page.title(),textLength:text.length,htmlBytes:Buffer.byteLength(html),renderedAt:new Date().toISOString()};
    await write(path.join(dir,'_mirror','rendered',file),html);
    if(response)await write(path.join(dir,'_mirror','raw',file),await response.body().catch(()=>Buffer.from('')));
    pageMap.set(url,file);pageMap.set(finalUrl,file);
    visited.add(finalUrl);
    if(url!==finalUrl)m.redirects.push({from:url,to:finalUrl,reason:'browser-redirect'});
    await discoverHtml(html,finalUrl,item.depth);
    for(const target of await page.evaluate(()=>window.__mirrorNavigation||[]))enqueue(target,finalUrl,item.depth+1,'history');
    if(args['all-screenshots']){await page.screenshot({path:path.join(dir,'_mirror','screenshots',file+'.jpg'),type:'jpeg',quality:85,fullPage:true,timeout:15000,animations:'allow'}).catch(async e=>{await fs.mkdir(path.dirname(path.join(dir,'_mirror','screenshots',file+'.jpg')),{recursive:true});await page.screenshot({path:path.join(dir,'_mirror','screenshots',file+'.jpg'),type:'jpeg',quality:85,fullPage:true,timeout:15000,animations:'allow'}).catch(e=>m.errors.push({phase:'screenshot',url,error:e.message}));});}
    if(!rootSuccess || url===rootFor(domain)) {
     rootSuccess=true;
     await page.screenshot({path:path.join(dir,'_mirror','homepage.png'),fullPage:true,timeout:12000,animations:'disabled'}).catch(e=>m.errors.push({phase:'screenshot',error:e.message}));
    }
    if(args['home-mobile']&&url===rootFor(domain)){await page.setViewportSize({width:390,height:1000});await page.waitForTimeout(500);await page.screenshot({path:path.join(dir,'_mirror','homepage-mobile.png'),fullPage:true,timeout:12000,animations:'disabled'}).catch(()=>{});await page.setViewportSize(m.viewport);await page.waitForTimeout(250);}
    await probeLinks(finalUrl,item.depth);
    totalPages++;state.pages++;m.pages.push(record);
   }catch(e){m.pages.push({...record,error:e.message.split('\n')[0]});}
   if(visited.size%5===0)await json(manifestFile,{...m,completed:false});
  }
  if(queue.length){m.errors.push({phase:'crawl',error:'page safety limit reached',remaining:queue.length});m.remaining=queue;}
  await Promise.allSettled([...assetTasks]);
  await page.close().catch(()=>{});
  state.current='downloading linked assets';
  await flushAssets();
  state.current='rewriting local links';
  for(let i=0;i<8;i++)for(const redirect of m.redirects)if(pageMap.has(normalize(redirect.to)))pageMap.set(normalize(redirect.from),pageMap.get(normalize(redirect.to)));
  function localRef(value,base,current,kind='any') {
   if(!value || /^(data:|blob:|javascript:|mailto:|tel:|#(?![!/]))/i.test(value))return value;
   const url=normalize(value,base);if(!url)return value;
   const target=pageMap.get(url)||savedAssets.get(url);
   if(!target)return new URL(value,base).href;
   let relative=path.posix.relative(path.posix.dirname(current),target)||path.posix.basename(target);
   if(!relative.startsWith('.'))relative='./'+relative;
   const fragment=new URL(value,base).hash;
   if(fragment&&!/^#!?\//.test(fragment))relative+=fragment;
   return relative;
  }
  const cssRef=(value,base,current)=>{if(!/^(?:[a-z]+:|\/|#)/i.test(value)){const target=path.resolve(dir,path.dirname(current),value.split(/[?#]/)[0]);if(target.startsWith(path.resolve(dir)+path.sep)&&existsSync(target))return value;}return localRef(value,base,current);};
  const rewriteCss=(text,base,current)=>text.replace(/url\(\s*(["']?)(.*?)\1\s*\)/gi,(all,q,v)=>`url("${cssRef(v.trim(),base,current)}")`).replace(/(@import\s+)["']([^"']+)["']/gi,(all,p,v)=>p+'"'+cssRef(v,base,current)+'"');
  for(const a of m.assets)if(/css/i.test(a.type)&&(!args['targeted-resume']||!oldAssetFiles.has(a.file))){const f=path.join(dir,a.file);await write(f,rewriteCss(await fs.readFile(f,'utf8'),a.url,a.file));}
  const rewritten=new Set();
  for(const p of m.pages.filter(p=>p.file)) {
   if(rewritten.has(p.file))continue;rewritten.add(p.file);
   if(args['targeted-resume']&&oldFiles.has(p.file)&&existsSync(path.join(dir,p.file))){
    const f=path.join(dir,p.file),before=await fs.readFile(f,'utf8');
    const after=before.replace(/\b(href|src|poster|data-src|data-href|data-url|data-link)=(["'])(https?:\/\/.*?)\2/gi,(all,attr,q,value)=>{const decoded=value.replace(/&amp;/g,'&'),u=normalize(decoded,p.finalUrl);return pageMap.has(u)||savedAssets.has(u)?`${attr}=${q}${localRef(decoded,p.finalUrl,p.file)}${q}`:all;});
    if(after!==before)await write(f,after);continue;
   }
   const html=await fs.readFile(path.join(dir,'_mirror','rendered',p.file),'utf8');const $=load(html),base=normalize($('base[href]').attr('href')||p.finalUrl,p.finalUrl)||p.finalUrl;
   $('base').remove();$('meta[http-equiv]').each((_,el)=>{if(/content-security-policy|refresh/i.test($(el).attr('http-equiv')||''))$(el).remove();});
   // Keep exact rendered HTML and all JS separately. The main copy freezes the
   // captured DOM so hydration or automatic redirects cannot erase the snapshot.
   $('script').each((_,el)=>{if(!/ld\+json|application\/json/i.test($(el).attr('type')||''))$(el).remove();});
   $('form').each((_,el)=>{$(el).attr('data-original-action',$(el).attr('action')||'');$(el).attr('action','#');});
   $('button[type=submit],input[type=submit]').attr('disabled','disabled');
   $('*').each((_,el)=>{
    for(const attr of Object.keys(el.attribs||{})) {
     const value=el.attribs[attr];
     if(/^on/i.test(attr)||attr==='integrity'||attr==='crossorigin'||attr==='nonce'){$(el).removeAttr(attr);continue;}
     if(['href','src','poster','data-src','data-href','data-url','data-link'].includes(attr))$(el).attr(attr,localRef(value,base,p.file));
     else if(['srcset','data-srcset'].includes(attr))$(el).attr(attr,value.split(',').map(v=>{const parts=v.trim().split(/\s+/);parts[0]=localRef(parts[0],base,p.file);return parts.join(' ');}).join(', '));
     else if(attr==='style')$(el).attr(attr,rewriteCss(value,base,p.file));
    }
   });
   $('style').each((_,el)=>$(el).text(rewriteCss($(el).text(),base,p.file)));
   await write(path.join(dir,p.file),$.html());
  }
  if(!pageMap.has(`${originFor(domain)}/`) && m.pages.find(p=>p.file)) {
   const home=m.pages.find(p=>p.file).file;
   if(home!=='index.html')await write(path.join(dir,'index.html'),`<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=./${home}"><a href="./${home}">Open captured page</a>`);
  }
 }catch(e){m.errors.push({phase:'site',error:e.stack||e.message});}
 finally {
  await context.close().catch(()=>{});
  const good=m.pages.filter(p=>p.file).length;
  const failed=m.pages.filter(p=>p.error).length;
  m.completed=true;m.completedAt=new Date().toISOString();
  m.summary={domain,status:good===0?'failed':(failed||m.remaining||m.errors.some(e=>e.phase==='site'||e.phase==='robots')?'partial':'complete'),pages:good,assets:m.assets.length,bytes:m.assets.reduce((a,b)=>a+b.bytes,0)+m.pages.reduce((a,b)=>a+(b.htmlBytes||0),0),failedPages:failed,failedAssets:assetFailures.size,skipped:m.skipped.length};
  await json(manifestFile,m);
  summaries.set(domain,m.summary);activeSites.delete(domain);active--;finished++;
  console.log(JSON.stringify({event:'site-complete',...m.summary}));await report();
 }
}

let next=0;
try {
 await Promise.all(Array.from({length:Math.min(concurrency,domains.length)},async()=>{while(next<domains.length){const domain=domains[next++];await crawl(domain);}}));
} finally {clearInterval(heartbeat);await browser.close();await report();}
console.log(JSON.stringify({event:'batch-complete',finished,total:domains.length,pages:totalPages,output}));
