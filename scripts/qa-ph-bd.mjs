import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire('E:/brazil_site_group/competitor-mirrors/tools/package.json'),{chromium}=require('playwright');
const all=Object.values(JSON.parse(fs.readFileSync('src/generated/region-portals.json','utf8'))),sample=process.argv.includes('--sample')||process.argv.includes('--mixed'),resume=process.argv.includes('--resume');
const sites=process.argv.includes('--mixed')?[...all.slice(0,3),...all.slice(30,33)]:sample?all.slice(0,6):all,widths=sample?[1440,375]:[1440,1024,768,375];
const folder=path.resolve('reports/ph-bd-portals-2026-12-08/'+(sample?'preview-screenshots':'screenshots'));fs.mkdirSync(folder,{recursive:true});
const cache=process.env.LOCALAPPDATA+'/ms-playwright';
const executablePath=fs.readdirSync(cache).filter(n=>/^chromium-\d+$/.test(n)).sort((a,b)=>+b.split('-')[1]-a.split('-')[1]).map(n=>cache+'/'+n+'/chrome-win64/chrome.exe').find(fs.existsSync);
const browser=await chromium.launch({headless:true,executablePath,args:['--no-proxy-server','--host-resolver-rules=MAP *.regions.test 127.0.0.1, EXCLUDE localhost']}),results=[];
try{
 const prior=resume?JSON.parse(fs.readFileSync(path.join(folder,'qa.json'),'utf8')).results:[];results.push(...prior.filter(r=>r.passed));const jobs=sites.flatMap(site=>widths.map(width=>({site,width}))).filter(({site,width})=>!results.some(r=>r.domain===site.domain&&r.width===width));let nextJob=0;
 await Promise.all(Array.from({length:3},async()=>{for(;;){const job=jobs[nextJob++];if(!job)return;const {site,width}=job;
  const context=await browser.newContext({viewport:{width,height:1000},extraHTTPHeaders:{DNT:'1'},serviceWorkers:'block'}),page=await context.newPage(),errors=[];
  await context.addInitScript(()=>Object.defineProperty(navigator,'doNotTrack',{get:()=> '1'}));
  page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  await context.route('**/*',route=>new URL(route.request().url()).hostname.endsWith('.regions.test')?route.continue():route.abort());
  const base='http://'+site.key+'.regions.test:4513';let row={domain:site.domain,width};
  try{
   const response=await page.goto(base,{waitUntil:'networkidle',timeout:30000});await page.locator('h1').first().waitFor();
   await page.locator('img').evaluateAll(async nodes=>{nodes.forEach(n=>n.loading='eager');await Promise.all(nodes.map(n=>n.decode().catch(()=>{})));});
   row.home=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+1,language:document.documentElement.lang,images:[...document.images].map(i=>({src:new URL(i.src).pathname,loaded:i.complete&&i.naturalWidth>0}))}));
   await page.screenshot({path:path.join(folder,site.key+'-'+width+'.png'),fullPage:true});
   if(sample&&width===1440)await page.screenshot({path:path.join(folder,site.key+'-abovefold.png'),fullPage:false});
   if(width===375){await page.locator('#search').fill('game');await page.locator('.r-search button').click();await page.waitForURL('**/search?q=game');}
   const entry=site.entries.find(e=>e.kind==='game')||site.entries.find(e=>e.kind!=='home');
   const detail=await page.goto(base+entry.path,{waitUntil:'networkidle'});await page.locator('.r-prose').first().waitFor();
   row.article=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+1,h1:document.querySelector('h1')?.textContent,paragraphs:document.querySelectorAll('.r-prose p').length}));
   await page.goto(base+'/search?q='+encodeURIComponent(entry.gameName||entry.title.split(' ').slice(0,2).join(' ')),{waitUntil:'networkidle'});
   if(!await page.locator('.r-card').count())errors.push('Known title search returned no results');
   await page.goto(base+'/games',{waitUntil:'networkidle'});const next=page.locator('.r-pagination a').last();if(await next.count()){await next.click();await page.waitForURL('**page=2');if(!await page.locator('.r-card').count())errors.push('Second page is empty');}
   row.status=response.status();row.detailStatus=detail.status();row.errors=errors;row.passed=row.status===200&&row.detailStatus===200&&!row.home.overflow&&!row.article.overflow&&row.home.language===site.language&&row.home.images.every(i=>i.loaded&&i.src.startsWith('/regions/source/'+site.key+'/'))&&!errors.length;
  }catch(error){row.passed=false;row.error=error.message;}
  results.push(row);console.log(JSON.stringify({domain:site.domain,width,passed:row.passed,errors:row.errors,error:row.error}));await context.close();
 }}));
}finally{await browser.close();}
fs.writeFileSync(path.join(folder,'qa.json'),JSON.stringify({checkedAt:new Date().toISOString(),sample,results},null,2)+'\n');
console.log(JSON.stringify({scenes:results.length,passed:results.filter(r=>r.passed).length}));if(results.some(r=>!r.passed))process.exitCode=1;
