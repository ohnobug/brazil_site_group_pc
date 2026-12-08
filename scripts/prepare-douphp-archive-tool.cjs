const fs=require('node:fs');
let source=fs.readFileSync('E:/brazil_site_group/competitor-mirrors/tools/mirror.mjs','utf8');
const replace=(a,b)=>{if(!source.includes(a))throw Error('Mirror adaptation guard: '+a.slice(0,90));source=source.replace(a,b);};
replace('function unsafe(value) {', `function unsafe(value) {
 const candidate=new URL(value);
 if(/(?:^|\\/)(?:cart|order)(?:\\.php)?\\/(?:add|insert|submit|create|pay|remove|delete)(?:[/.]|$)/i.test(candidate.pathname))return true;
 for(const key of ['action','do','rec','act','operation'])if(/^(?:add|addtocart|insert|submit|create|pay|purchase|checkout|delete|remove|logout|deposit|withdraw)$/i.test(candidate.searchParams.get(key)||''))return true;`);
replace("import { chromium } from 'playwright';\nimport { load } from 'cheerio';\nimport robotsParser from 'robots-parser';",`import {createRequire} from 'node:module';
const require=createRequire('E:/brazil_site_group/competitor-mirrors/tools/package.json');
const {chromium}=require('playwright'),{load}=require('cheerio'),robotsParser=require('robots-parser');`);
replace("import { existsSync, readdirSync } from 'node:fs';", "import { existsSync, readdirSync, readFileSync, unlinkSync } from 'node:fs';");
replace("const found = existsSync(cache)", `if(args.seed&&!args.force&&!args['retry-errors']&&!args['retry-assets']&&!args['retry-skipped']){
 const priorFile=path.join(output,new URL(args.seed).hostname,'_mirror/manifest.json');
 try{const previous=JSON.parse(await fs.readFile(priorFile,'utf8'));
  const interrupted=(previous.errors||[]).some(e=>/Target.*closed|browser.*closed|Protocol error/i.test(e.error||''))||(previous.pages||[]).some(p=>/Target.*closed|browser.*closed/i.test(p.error||''));
  if(previous.completed&&previous.summary?.status!=='failed'&&!interrupted){console.log(JSON.stringify({event:'resumed',...previous.summary}));process.exit(0);}
 }catch{}
}
const found = existsSync(cache)`);
replace("await fs.mkdir(output,{recursive:true});", `await fs.mkdir(output,{recursive:true});
// A per-template lease prevents two managers from writing the same archive.
const leaseFile=path.join(output,'crawl.lock');
for(;;){
 try{const lease=await fs.open(leaseFile,'wx');await lease.writeFile(JSON.stringify({pid:process.pid,startedAt,seed:args.seed}));await lease.close();break;}
 catch(e){if(e.code!=='EEXIST')throw e;let owner;try{owner=JSON.parse(await fs.readFile(leaseFile,'utf8'));}catch{await sleep(1000);continue;}
 let alive=true;try{process.kill(owner.pid,0);}catch(error){alive=error.code==='EPERM';}
 if(!alive){await fs.unlink(leaseFile).catch(()=>{});continue;}await sleep(1200);}
}
process.once('exit',()=>{try{if(JSON.parse(readFileSync(leaseFile,'utf8')).pid===process.pid)unlinkSync(leaseFile);}catch{}});`);
replace("const originFor = domain => args.seed ? new URL(args.seed).origin : originOverrides[domain]||`https://${domain}`;",`const originFor = domain => args.seed ? new URL(args.seed).origin : originOverrides[domain]||\`https://\${domain}\`;
const rootFor = domain => args.seed ? new URL(args.seed).href.replace(/\\/?$/, '/') : originFor(domain)+'/';
function documentScope(value,domain){if(!inScope(value,domain))return false;if(!args.seed)return true;try{const u=new URL(value),r=new URL(rootFor(domain));return u.hostname===r.hostname&&(u.pathname===r.pathname.slice(0,-1)||u.pathname.startsWith(r.pathname));}catch{return false;}}
const privateAddress=value=>{try{const h=new URL(value).hostname;return /^(?:localhost$|127\\.|10\\.|192\\.168\\.|169\\.254\\.|172\\.(?:1[6-9]|2\\d|3[01])\\.|\\[?::1\\]?$)/i.test(h)||h.endsWith('.local');}catch{return true;}};`);
replace("if(!inScope(url,domain)){skip(url,'external-page',from);return;}","if(!documentScope(url,domain)){skip(url,'outside-template-preview',from);return;}");
replace("if(!url || savedAssets.has(url) || assetPending.has(url) || assetFailures.has(url))return;","if(!url || savedAssets.has(url) || assetPending.has(url) || assetFailures.has(url))return;\n  if(privateAddress(url)){skip(url,'source-private-address',from);return;}");
replace("if(document && !inScope(url,domain))", "if(privateAddress(url)){skip(url,'source-private-address',page.url());await network.send('Fetch.failRequest',{requestId:event.requestId,errorReason:'Aborted'});return;}\n   if(!['GET','HEAD','OPTIONS'].includes(event.request.method)){await network.send('Fetch.failRequest',{requestId:event.requestId,errorReason:'Aborted'});return;}\n   if(document && !documentScope(url,domain))");
replace("if(document && (unsafe(url)||rules?.isAllowed(url,agent)===false))", "if(unsafe(url)||(document && rules?.isAllowed(url,agent)===false))");
replace("const r=await context.request.get(current,{timeout:Number(args['asset-timeout']||18000)","if(privateAddress(current))throw new Error('Private asset redirect');\n      const r=await context.request.get(current,{timeout:Number(args['asset-timeout']||18000)");
replace("let sitemaps=[`${originFor(domain)}/sitemap.xml`];","let sitemaps=args.seed?[]:[`${originFor(domain)}/sitemap.xml`];");
replace("sitemaps=[...new Set([...sitemaps,...rules.getSitemaps()])];","sitemaps=[...new Set([...sitemaps,...rules.getSitemaps().filter(u=>!args.seed||documentScope(u,domain))])];");
replace("enqueue(`${originFor(domain)}/`,null,0,'root');","enqueue(rootFor(domain),null,0,'root');");
replace("enqueue(rootFor(domain),null,0,'root');",`if(args['user-directed-preview']){
   if(!args.seed||!/^https:\\/\\/(?:mb\\.douphp\\.com|demo\\.dou\\.co)\\/[^/]+\\/$/.test(rootFor(domain)))throw new Error('Explicit preview scope required');
   m.robots.automatedIndexingAllowed=rules?.isAllowed(rootFor(domain),agent)!==false;
   m.robots.archiveMode='explicit-user-directed-public-preview; original robots retained; no search indexing';
   rules=null;
  }
  enqueue(rootFor(domain),null,0,'root');`);
replace("if(!finalUrl || !inScope(finalUrl,domain))", "if(!finalUrl || !documentScope(finalUrl,domain))");
replace("scope:'apex and subdomains; external static dependencies only'","scope:'one public template preview path, recursive public HTML; external static dependencies only'");
replace("const context=await browser.newContext({viewport:m.viewport,", "const context=await browser.newContext({extraHTTPHeaders:{DNT:'1'},viewport:m.viewport,");
replace("logout|delete|remove|deposit|withdraw|pagar|apostar|sair/i", "logout|delete|remove|deposit|withdraw|pagar|apostar|sair|cart|order|buy|purchase|login|register|购买|下单|提交|购物车|登录|注册/i");
replace("const detail={id:c.id,text:c.text,href:c.href,code:c.code,controlSignature:signature};", `const detail={id:c.id,text:c.text,href:c.href,code:c.code,controlSignature:signature};
   // An explicit external window.open is already a known out-of-scope link.
   // Record it without launching a third-party popup on every inner page.
   const literalOpen=/^javascript:\\s*window\\.open\\s*\\(\\s*(['"])(.*?)\\1\\s*\\)\\s*;?$/i.exec(c.href);
   if(literalOpen&&!c.code){const destination=normalize(literalOpen[2],url);
    if(!destination||!documentScope(destination,domain)||unsafe(destination)||privateAddress(destination)){
     m.interactions.push({page:url,...detail,destinations:destination?[destination]:[],via:'explicit-external-or-invalid-literal; not executed'});
     if(destination)enqueue(destination,url,depth+1,'literal-external-window-open');continue;
    }
   }`);
replace("await new Promise(r=>setTimeout(r,25))", "await new Promise(r=>setTimeout(r,75))");
replace("if(!rootSuccess || url===`${originFor(domain)}/`) {", "if(args['all-screenshots']){await page.screenshot({path:path.join(dir,'_mirror','screenshots',file+'.png'),fullPage:true,timeout:12000,animations:'disabled'}).catch(async e=>{await fs.mkdir(path.dirname(path.join(dir,'_mirror','screenshots',file+'.png')),{recursive:true});await page.screenshot({path:path.join(dir,'_mirror','screenshots',file+'.png'),fullPage:true,timeout:12000,animations:'disabled'}).catch(e=>m.errors.push({phase:'screenshot',url,error:e.message}));});}\n    if(!rootSuccess || url===rootFor(domain)) {");
replace("await probeLinks(finalUrl,item.depth);", "if(args['home-mobile']&&url===rootFor(domain)){await page.setViewportSize({width:390,height:1000});await page.waitForTimeout(500);await page.screenshot({path:path.join(dir,'_mirror','homepage-mobile.png'),fullPage:true,timeout:12000,animations:'disabled'}).catch(()=>{});await page.setViewportSize(m.viewport);await page.waitForTimeout(250);}\n    await probeLinks(finalUrl,item.depth);");
replace("state.current='downloading linked assets';", "await Promise.allSettled([...assetTasks]);\n  await page.close().catch(()=>{});\n  state.current='downloading linked assets';");
replace("m.redirects.push(...(previous.redirects||[]));", "m.redirects.push(...(previous.redirects||[]));\n   for(const record of previous.skipped||[])skip(record.url,record.reason,record.from);\n   for(const key of ['assetRetryHistory','screenshotRepairs'])if(previous[key])m[key]=previous[key];\n   for(const interaction of previous.interactions||[])for(const target of interaction.destinations||[])enqueue(target,interaction.page,1,'resumed-javascript-click');");
replace("$('script').each((_,el)=>{if(!/ld\\+json|application\\/json/i.test($(el).attr('type')||''))$(el).remove();});", "$('script').each((_,el)=>{if(!/ld\\+json|application\\/json/i.test($(el).attr('type')||''))$(el).remove();});\n   $('form').each((_,el)=>{$(el).attr('data-original-action',$(el).attr('action')||'');$(el).attr('action','#');});\n   $('button[type=submit],input[type=submit]').attr('disabled','disabled');");
source=source.replaceAll("path.join(dir,'_mirror','screenshots',file+'.png')", "path.join(dir,'_mirror','screenshots',file+'.jpg')");
source=source.replaceAll("path:path.join(dir,'_mirror','screenshots',file+'.jpg'),fullPage:true", "path:path.join(dir,'_mirror','screenshots',file+'.jpg'),type:'jpeg',quality:85,fullPage:true");
source=source.replaceAll("type:'jpeg',quality:85,fullPage:true,timeout:12000,animations:'disabled'", "type:'jpeg',quality:85,fullPage:true,timeout:15000,animations:'allow'");
source="// Adapted from this project's Playwright mirror, with per-template path boundaries.\n// Fonts have an explicit bounded wait in the capture flow; retain the browser's actual fallback state.\nprocess.env.PW_TEST_SCREENSHOT_NO_FONTS_READY='1';\n"+source;
fs.writeFileSync('scripts/douphp-preview-mirror.mjs',source);
console.log(JSON.stringify({prepared:'scripts/douphp-preview-mirror.mjs',bytes:Buffer.byteLength(source)}));
