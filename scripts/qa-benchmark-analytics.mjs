import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
const require=createRequire(process.env.PLAYWRIGHT_MODULE||'E:/brazil_site_group/competitor-mirrors/tools/package.json');
const {chromium}=require('playwright');
const folder=path.resolve('reports/benchmark-analytics-2026-12-04');
const snapshot=JSON.parse(fs.readFileSync(path.join(folder,'production-snapshots.json'),'utf8'));
const limit=Number(process.argv.find(a=>a.startsWith('--limit='))?.split('=')[1]||10);
const cache=process.env.LOCALAPPDATA+'/ms-playwright';
const executablePath=fs.readdirSync(cache).filter(n=>/^chromium-\d+$/.test(n)).sort((a,b)=>+b.split('-')[1]-a.split('-')[1]).map(n=>`${cache}/${n}/chrome-win64/chrome.exe`).find(fs.existsSync);
const browser=await chromium.launch({headless:true,executablePath,...(process.argv.includes('--proxy')?{proxy:{server:'http://127.0.0.1:7891'}}:{})});
const results=[],sdkHashes=new Set();
const trafficOrigin='https://stats.brasilgiro.com';
async function scenario(site,{dnt=false}={}){
 const context=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});
 if(dnt)await context.addInitScript(()=>Object.defineProperty(navigator,'doNotTrack',{get:()=> '1'}));
 const page=await context.newPage(),events=[],errors=[],unknown=[],sdkResponses=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',response=>{
  if(response.url()===trafficOrigin+'/script.js')sdkResponses.push(response.body().then(body=>{sdkHashes.add(crypto.createHash('sha256').update(body).digest('hex'));if(response.status()!==200)errors.push('SDK status '+response.status());}).catch(e=>errors.push('SDK body: '+e.message)));
 });
 await context.route('**/*',async route=>{
  const request=route.request(),url=new URL(request.url());
  if(url.hostname===site.domain){
   const resource=site.pages[url.pathname+url.search]||snapshot.assets[url.pathname];
   if(resource)return route.fulfill({status:resource.status||200,headers:resource.headers,body:resource.body});
   if(url.pathname==='/favicon.ico')return route.fulfill({status:204});
   unknown.push(request.url());return route.fulfill({status:404,body:'Not captured'});
  }
  if(url.origin===trafficOrigin){
   if(request.method()==='OPTIONS')return route.fulfill({status:204,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type,x-umami-cache'}});
   if(request.method()==='POST'){
    const data=request.postDataJSON();events.push({endpoint:url.pathname,type:data.type,payload:data.payload||data});
    return route.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:'{}'});
   }
   return route.continue();
  }
  unknown.push(request.url());return route.abort();
 });
 const checks=[];
 for(const [index,routePath] of Object.keys(site.pages).entries()){
  if(dnt&&index>0)break;
  events.length=0;
  await page.goto('http://'+site.domain+routePath,{waitUntil:'networkidle'});
  if(!dnt){for(let i=0;i<100&&!events.length;i++)await new Promise(resolve=>setTimeout(resolve,100));}
  const scripts=await page.locator('script[data-website-id]').evaluateAll(nodes=>nodes.map(n=>({websiteId:n.dataset.websiteId,domain:n.dataset.domains,src:n.src})));
  if(dnt){if(events.length||scripts.length)throw new Error('DNT was not respected');}
  else{
   if(scripts.length!==1||scripts[0].websiteId!==site.websiteId||scripts[0].domain!==site.domain||scripts[0].src!==trafficOrigin+'/script.js')throw new Error('Incorrect SDK identity '+site.domain+routePath);
   if(events.length!==1||events[0].endpoint!=='/api/send')throw new Error('Expected one pageview '+site.domain+routePath+' '+JSON.stringify({events,errors,unknown}));
   const payload=events[0].payload;
   if(payload.website!==site.websiteId||payload.hostname!==site.domain||new URL(payload.url,'http://'+site.domain).pathname!==new URL(routePath,'http://'+site.domain).pathname)throw new Error('Incorrect event attribution '+JSON.stringify(events));
   if(index===0){
    await page.addScriptTag({content:snapshot.assets['/js/site.js'].body});
    await new Promise(resolve=>setTimeout(resolve,250));
    if(events.length!==1||await page.locator('script[data-website-id]').count()!==1)throw new Error('Duplicate tracking after repeated loader');
   }
  }
  checks.push({path:routePath,scripts:scripts.length,events:events.length,websiteId:events[0]?.payload.website||null,hostname:events[0]?.payload.hostname||null,eventUrl:events[0]?.payload.url||null});
 }
 await Promise.all(sdkResponses);
 if(errors.length||unknown.length)throw new Error(JSON.stringify({domain:site.domain,errors,unknown}));
 await context.close();return {domain:site.domain,mode:dnt?'Do Not Track':'pageviews',checks,errors,unexpectedRequests:unknown};
}
try{
 for(const site of snapshot.sites.slice(0,limit))results.push(await scenario(site));
 results.push(await scenario(snapshot.sites[0],{dnt:true}));
 const report={checkedAt:new Date().toISOString(),method:'Production Nginx snapshots replayed at each intended domain because public DNS is pending; live HTTPS Umami SDK loaded. Every event is intercepted before submission, so this test adds no visitor data.',sites:limit,pages:results.filter(r=>r.mode==='pageviews').reduce((n,r)=>n+r.checks.length,0),eventsSubmitted:0,sdkSha256:[...sdkHashes],results};
 fs.writeFileSync(path.join(folder,limit===10?'browser-qa.json':'browser-pilot.json'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({sites:report.sites,pages:report.pages,eventsSubmitted:0,dnt:true,duplicateLoader:true,sdkSha256:report.sdkSha256}));
}finally{await browser.close();}
