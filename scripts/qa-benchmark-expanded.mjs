import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire('E:/brazil_site_group/competitor-mirrors/tools/package.json'),{chromium}=require('playwright');
const sites=[1,2].flatMap(b=>JSON.parse(fs.readFileSync(`src/generated/benchmark-batch${b}.json`,'utf8')));
const metadata=JSON.parse(fs.readFileSync('src/generated/benchmark-expansion.json','utf8'));
const folder=path.resolve('reports/benchmark-expansion-2026-12-07/screenshots');fs.mkdirSync(folder,{recursive:true});
const cache=process.env.LOCALAPPDATA+'/ms-playwright';
const executablePath=fs.readdirSync(cache).filter(n=>/^chromium-\d+$/.test(n)).sort((a,b)=>+b.split('-')[1]-a.split('-')[1]).map(n=>cache+'/'+n+'/chrome-win64/chrome.exe').find(fs.existsSync);
const browser=await chromium.launch({headless:true,executablePath}),results=[];
try{
 for(const [index,site] of sites.entries()){
  for(const width of [1440,1024,768,375]){
   const context=await browser.newContext({viewport:{width,height:1000},serviceWorkers:'block'}),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
   await context.route('**/*',route=>route.request().url().startsWith('http://127.0.0.1:')?route.continue():route.abort());
   const base='http://127.0.0.1:'+(4411+index);
   await page.goto(base,{waitUntil:'networkidle'});await page.locator('.fs-home-hero h1').waitFor({state:'visible'});
   await page.locator('img').evaluateAll(async nodes=>{nodes.forEach(n=>n.loading='eager');await Promise.all(nodes.map(n=>n.decode().catch(()=>{})));});
   const home=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+1,images:[...document.images].map(i=>({src:new URL(i.src).pathname,loaded:i.complete&&i.naturalWidth>0})),language:document.documentElement.lang,headings:document.querySelectorAll('main h2').length}));
   await page.screenshot({path:path.join(folder,site.key+'-'+width+'.png'),fullPage:true});
   if(width===375){await page.locator('.fs-mobile-nav summary').click();await page.locator('.fs-mobile-nav').getByRole('link',{name:'Buscar',exact:true}).click();await page.waitForURL('**/buscar');}
   const target=metadata[site.id].entries.find(e=>e.kind==='game')||metadata[site.id].entries.find(e=>e.kind==='guide')||metadata[site.id].entries.find(e=>e.kind==='help');
   const response=await page.goto(base+target.path,{waitUntil:'networkidle'});await page.locator('.fs-prose h2').first().waitFor();
   const article=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+1,h1:document.querySelector('h1')?.textContent,paragraphs:document.querySelectorAll('.fs-prose p').length}));
   const word=target.title.split(':')[0].split(' ').slice(0,2).join(' ');
   await page.goto(base+'/buscar?q='+encodeURIComponent(word),{waitUntil:'networkidle'});
   if(await page.locator('.fs-story').count()===0)errors.push('Known title search returned no result');
   await page.goto(base+'/guias',{waitUntil:'networkidle'});
   const next=page.locator('a[rel="next"]');if(await next.count()){await next.click();await page.waitForURL('**pagina=2');if(await page.locator('.fs-story').count()===0)errors.push('Second page is empty');}
   const row={site:site.domain,width,home,article,articleStatus:response.status(),errors,passed:!home.overflow&&!article.overflow&&home.language==='pt-BR'&&home.images.every(i=>i.loaded&&i.src.startsWith('/benchmarks/source/'))&&response.status()===200&&!errors.length};
   results.push(row);console.log(JSON.stringify({site:site.key,width,passed:row.passed,errors}));await context.close();
  }
 }
}finally{await browser.close();}
fs.writeFileSync(path.join(folder,'qa.json'),JSON.stringify({checkedAt:new Date().toISOString(),results},null,2)+'\n');
console.log(JSON.stringify({scenes:results.length,passed:results.filter(r=>r.passed).length}));if(results.some(r=>!r.passed))process.exitCode=1;
