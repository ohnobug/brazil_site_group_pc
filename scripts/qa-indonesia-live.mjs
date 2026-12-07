import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire('E:/brazil_site_group/competitor-mirrors/tools/package.json'),{chromium}=require('playwright');
const all=Object.values(JSON.parse(fs.readFileSync('src/generated/indonesia-portals.json','utf8'))),sample=process.argv.includes('--sample');
const sites=all,widths=[1440,375];
const folder=path.resolve('reports/indonesia-portals-2026-12-07/'+'live-screenshots');fs.mkdirSync(folder,{recursive:true});
const cache=process.env.LOCALAPPDATA+'/ms-playwright';
const executablePath=fs.readdirSync(cache).filter(n=>/^chromium-\d+$/.test(n)).sort((a,b)=>+b.split('-')[1]-a.split('-')[1]).map(n=>cache+'/'+n+'/chrome-win64/chrome.exe').find(fs.existsSync);
const transport=process.env.INDONESIA_QA_PROXY||'';
const browser=await chromium.launch({headless:true,executablePath,...(transport?{proxy:{server:transport}}:{args:['--no-proxy-server']})}),results=[];
try{
 const jobs=sites.flatMap(site=>widths.map(width=>({site,width})));let nextJob=0;
 await Promise.all(Array.from({length:3},async()=>{for(;;){const job=jobs[nextJob++];if(!job)return;const {site,width}=job;
  const context=await browser.newContext({viewport:{width,height:1000},extraHTTPHeaders:{DNT:'1'},serviceWorkers:'block'}),page=await context.newPage(),errors=[];
  await context.addInitScript(()=>Object.defineProperty(navigator,'doNotTrack',{get:()=> '1'}));
  page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  const base='https://'+site.domain;let row={domain:site.domain,width};
  try{
   const response=await page.goto(base,{waitUntil:'domcontentloaded',timeout:60000});await page.locator('h1').first().waitFor();
   await page.locator('img').evaluateAll(async nodes=>{nodes.forEach(n=>n.loading='eager');await Promise.all(nodes.map(n=>n.decode().catch(()=>{})));});
   row.home=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+1,language:document.documentElement.lang,images:[...document.images].map(i=>({src:new URL(i.src).pathname,loaded:i.complete&&i.naturalWidth>0}))}));
   await page.screenshot({path:path.join(folder,site.key+'-'+(width===1440?'desktop':'mobile')+'.png'),fullPage:true});
   if(sample&&width===1440)await page.screenshot({path:path.join(folder,site.key+'-abovefold.png'),fullPage:false});
   if(width===375){await page.locator('.i-mobile-nav summary').click();await page.locator('.i-mobile-nav').getByRole('link',{name:'Cari',exact:true}).click();await page.waitForURL('**/cari');}
   const entry=site.entries.find(e=>e.kind==='game')||site.entries.find(e=>e.kind!=='home');
   const detail=await page.goto(base+entry.path,{waitUntil:'domcontentloaded'});await page.locator('.i-prose').first().waitFor();
   row.article=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+1,h1:document.querySelector('h1')?.textContent,paragraphs:document.querySelectorAll('.i-prose p').length}));
   await page.goto(base+'/cari?q='+encodeURIComponent(entry.gameName||entry.title.split(' ').slice(0,2).join(' ')),{waitUntil:'domcontentloaded'});
   if(!await page.locator('.i-card').count())errors.push('Known title search returned no results');
   await page.goto(base+'/permainan',{waitUntil:'domcontentloaded'});const next=page.locator('a[rel="next"]');if(await next.count()){await next.click();await page.waitForURL('**halaman=2');if(!await page.locator('.i-card').count())errors.push('Second page is empty');}
   row.status=response.status();row.detailStatus=detail.status();row.errors=errors;row.passed=row.status===200&&row.detailStatus===200&&!row.home.overflow&&!row.article.overflow&&row.home.language==='id'&&row.home.images.every(i=>i.loaded&&i.src.startsWith('/indonesia/source/'+site.key+'/'))&&!errors.length;
  }catch(error){row.passed=false;row.error=error.message;}
  results.push(row);fs.writeFileSync(path.join(folder,'qa-progress.json'),JSON.stringify({checkedAt:new Date().toISOString(),transport:transport||'direct',results},null,2));console.log(JSON.stringify({domain:site.domain,width,passed:row.passed,errors:row.errors,error:row.error}));await context.close();
 }}));
}finally{await browser.close();}
fs.writeFileSync(path.join(folder,'qa.json'),JSON.stringify({checkedAt:new Date().toISOString(),sample,transport:transport||'direct',results},null,2)+'\n');
console.log(JSON.stringify({scenes:results.length,passed:results.filter(r=>r.passed).length}));if(results.some(r=>!r.passed))process.exitCode=1;
