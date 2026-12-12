// The same rendered acceptance checks, scheduled with at most three browser contexts.
const {load}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/cheerio');
const fs=require('fs'),crypto=require('crypto'),{createRequire}=require('module'),{save}=require('./local-editorial-client.cjs');
const {chromium}=createRequire('E:/brazil_site_group/competitor-mirrors/tools/package.json')('playwright');
const folder=process.argv.find(a=>a.startsWith('--folder='))?.slice(9)||'E:/brazil_site_group/reports/regional-editorial-2026-12-09/batch-01';
const patches=JSON.parse(fs.readFileSync(folder+'/patches.json')).patches,live=process.argv.includes('--live'),out=folder+'/'+(live?'live':'preview');
const concurrency=Number(process.env.EDITORIAL_QA_CONCURRENCY||3);
if(!Number.isInteger(concurrency)||concurrency<1||concurrency>3)throw Error('Browser concurrency must be between1 and3');
const jobs=patches.flatMap(p=>[1440,390].map(width=>({p,width}))).map((job,index)=>({...job,index}));
if(new Set(jobs.map(j=>j.p.domain+j.p.path+'@'+j.width)).size!==jobs.length)throw Error('Duplicate screenshot destination');
fs.mkdirSync(out,{recursive:true});
const digest=()=>crypto.createHash('sha256').update(fs.readFileSync(folder+'/patches.json')).digest('hex'),packetSha256=digest();
if(fs.existsSync(out+'/validation.json'))save(out+'/attempts/validation-before-'+Date.now()+'.json',JSON.parse(fs.readFileSync(out+'/validation.json','utf8')));
save(out+'/validation.json',{startedAt:new Date().toISOString(),passed:false,phase:'checking',scenes:0,packetSha256,concurrency,results:[]});
(async()=>{
 const startedAt=new Date().toISOString(),started=Date.now(),cache=process.env.LOCALAPPDATA+'/ms-playwright';
 const v=fs.readdirSync(cache).filter(s=>/^chromium-\d+$/.test(s)).sort((a,b)=>+b.split('-')[1]-a.split('-')[1])[0];
 const browser=await chromium.launch({headless:true,executablePath:cache+'/'+v+'/chrome-win64/chrome.exe',...(live?{proxy:{server:'http://127.0.0.1:7891'}}:{args:['--no-proxy-server','--host-resolver-rules=MAP *.regions.test 127.0.0.1, EXCLUDE localhost']})});
 const results=[];let next=0,failure;
 async function check({p,width,index}){
  const context=await browser.newContext({viewport:{width,height:1000},extraHTTPHeaders:{DNT:'1'}});
  try{
   await context.route('**/*',r=>{const u=new URL(r.request().url());return(live?u.hostname===p.domain:u.hostname.endsWith('.regions.test'))?r.continue():r.abort()});
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   const base=live?'https://'+p.domain:'http://'+p.domain.split('.')[0]+'.regions.test:'+String(process.env.REGION_PREVIEW_PORT||4514);
   const response=await page.goto(base+p.path,{waitUntil:'networkidle'});
   await page.locator('img').evaluateAll(async imgs=>{imgs.forEach(i=>i.loading='eager');await Promise.all(imgs.map(i=>i.decode().catch(()=>{})))});
   const state=await page.evaluate(()=>({h1:document.querySelector('h1')?.textContent,language:document.documentElement.lang,overflow:document.documentElement.scrollWidth>innerWidth+1,broken:[...document.images].filter(i=>!i.naturalWidth).map(i=>i.src),text:document.querySelector('.r-prose')?.textContent,images:[...document.querySelectorAll('.r-prose img')].map(i=>i.getAttribute('src')),canonical:document.querySelector('link[rel=canonical]')?.href}));
   const expectedText=load(p.changes.body).text().replace(/\s+/g,' ').trim();
   if(state.text?.replace(/\s+/g,' ').trim()!==expectedText||response.status()!==200||state.h1!==p.changes.title||state.language!==p.language||state.overflow||state.broken.length||errors.length||((p.images?.all?.length??1)>0&&(!state.images.includes(p.images.illustration)||state.images.some(s=>!s.endsWith('.jpg'))))||((p.images?.all?.length===0)&&state.images.length>0)||state.canonical!=='https://'+p.domain+p.path)throw Error(JSON.stringify({domain:p.domain,width,...state,text:undefined,errors}));
   for(const source of p.sources)if(!await page.locator('.r-prose a').evaluateAll((as,url)=>as.some(a=>a.href===url),source.url))throw Error('Missing readable source');
   await page.screenshot({path:out+'/'+p.domain+'-'+p.path.split('/').pop()+'-'+width+'.png',fullPage:true});
   results.push({index,domain:p.domain,path:p.path,width,language:p.language,title:state.h1,originalUrlPreserved:true,publishedTextMatched:true,jpgIllustrations:state.images.length>0&&state.images.every(s=>s.endsWith('.jpg')),bodyImages:state.images.length,sourceLinks:p.sources.length,overflow:false,brokenImages:0});
   save(out+'/progress.json',{updatedAt:new Date().toISOString(),live,concurrency,totalScenes:jobs.length,completedScenes:results.length,lastPage:p.domain+p.path,lastWidth:width,finalAcceptance:false});
   console.log(JSON.stringify({scene:results.length,total:jobs.length,domain:p.domain,path:p.path,width,finalAcceptance:false}));
  }finally{await context.close()}
 }
 try{
  await Promise.all(Array.from({length:Math.min(concurrency,jobs.length)},async()=>{while(!failure){const job=jobs[next++];if(!job)return;try{await check(job)}catch(error){failure=error;return}}}));
  if(failure)throw failure;
  if(results.length!==jobs.length)throw Error('Incomplete rendered page checks');
  if(digest()!==packetSha256)throw Error('Frozen article packet changed during browser checks');
  results.sort((a,b)=>a.index-b.index);const ordered=results.map(({index,...result})=>result);
  save(out+'/validation.json',{startedAt,checkedAt:new Date().toISOString(),durationMs:Date.now()-started,packetSha256,concurrency,passed:true,scenes:ordered.length,results:ordered});
  console.log(JSON.stringify({live,scenes:ordered.length,concurrency,durationMs:Date.now()-started,passed:true}));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
