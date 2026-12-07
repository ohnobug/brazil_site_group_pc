import fs from 'node:fs/promises';
import {existsSync,readdirSync} from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(process.env.PLAYWRIGHT_MODULE||'E:/brazil_site_group/competitor-mirrors/tools/package.json');
const {chromium}=require('playwright');
const catalog=[...JSON.parse(await fs.readFile('src/generated/benchmark-batch1.json','utf8')),...JSON.parse(await fs.readFile('src/generated/benchmark-batch2.json','utf8'))];
const folder=path.resolve('reports/benchmark-media-2026-12-07/screenshots');await fs.mkdir(folder,{recursive:true});
const cache=`${process.env.LOCALAPPDATA}/ms-playwright`;
const exe=readdirSync(cache).filter(n=>/^chromium-\d+$/.test(n)).sort((a,b)=>+b.split('-')[1]-a.split('-')[1]).map(n=>`${cache}/${n}/chrome-win64/chrome.exe`).find(existsSync);
const catalogArticles=JSON.parse(await fs.readFile('reports/benchmark-content-2026-12-04/articles.json','utf8'));
const browser=await chromium.launch({headless:true,executablePath:exe});const results=[];
for(const [i,site] of catalog.entries()){
 for(const width of [1440,1024,768,375]){
  const context=await browser.newContext({viewport:{width,height:1000},deviceScaleFactor:1}),page=await context.newPage(),errors=[],external=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  await page.route('**/*',r=>{if(!r.request().url().startsWith('http://127.0.0.1:')){external.push(r.request().url());return r.abort();}return r.continue();});
  const base='http://127.0.0.1:'+(4311+i);await page.goto(base,{waitUntil:'networkidle'});
  await page.evaluate(async()=>{for(let y=0;y<document.documentElement.scrollHeight;y+=800){scrollTo(0,y);await new Promise(r=>setTimeout(r,60));}scrollTo(0,0);await Promise.all([...document.images].map(image=>image.decode().catch(()=>{})));});
  const metrics=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,h1:document.querySelector('h1')?.innerText,images:[...document.images].map(x=>({src:x.currentSrc||x.src,loaded:x.complete&&x.naturalWidth>0,sourceImage:new URL(x.currentSrc||x.src).pathname.startsWith('/benchmarks/media/')})),style:getComputedStyle(document.body).backgroundColor}));
  await page.screenshot({path:path.join(folder,site.key+'-'+width+'.png'),fullPage:true});
  if(width===375){await page.locator('.mobile-menu summary').click();await page.getByRole('link',{name:'Buscar',exact:true}).click();await page.locator('#search-content').fill('celular');await page.locator('#search-content').press('Enter');await page.waitForURL('**/buscar?q=celular');if(await page.locator('.story-card').count()<1)errors.push('Search returned no mobile guide');}
  await page.goto(base+'/guia/'+catalogArticles.find(a=>a.siteId===site.id).slug,{waitUntil:'networkidle'});const articleTitle=await page.locator('h1').innerText();const articleOverflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
  results.push({site:site.name,width,...metrics,articleTitle,articleOverflow,errors,external});await context.close();
 }
}
await browser.close();await fs.writeFile(path.join(folder,'qa.json'),JSON.stringify(results,null,2));
console.log(JSON.stringify(results.map(x=>({site:x.site,width:x.width,overflow:x.overflow,articleOverflow:x.articleOverflow,loaded:x.images.every(i=>i.loaded),errors:x.errors,external:x.external}))));
if(results.some(x=>x.overflow||x.articleOverflow||x.errors.length||x.external.length||x.images.some(i=>!i.loaded||!i.sourceImage)))process.exitCode=1;
