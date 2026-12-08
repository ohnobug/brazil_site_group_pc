import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire('E:/brazil_site_group/competitor-mirrors/tools/package.json'),{chromium}=require('playwright');
const profiles=Object.values(JSON.parse(fs.readFileSync('src/generated/region-portals.json','utf8')));
const folder=path.resolve('reports/ph-bd-portals-2026-12-08/live-screenshots');fs.mkdirSync(folder,{recursive:true});
const cache=process.env.LOCALAPPDATA+'/ms-playwright',executablePath=fs.readdirSync(cache).filter(s=>/^chromium-\d+$/.test(s)).sort((a,b)=>+b.split('-')[1]-a.split('-')[1]).map(s=>cache+'/'+s+'/chrome-win64/chrome.exe').find(fs.existsSync);
const browser=await chromium.launch({headless:true,executablePath,proxy:{server:'http://127.0.0.1:7891'}}),results=[];
if(process.argv.includes('--resume')){const prior=JSON.parse(fs.readFileSync(path.join(folder,'qa.json'),'utf8'));results.push(...prior.results.filter(r=>r.passed));}
const jobs=profiles.flatMap(site=>[1440,390].map(width=>({site,width}))).filter(({site,width})=>!results.some(r=>r.domain===site.domain&&r.width===width));let next=0;
try{
 const workers=Math.min(6,Math.max(1,Number(process.env.PH_BD_QA_WORKERS)||3));
 await Promise.all(Array.from({length:workers},async()=>{for(;;){const job=jobs[next++];if(!job)return;const {site,width}=job;
  const context=await browser.newContext({viewport:{width,height:1000},extraHTTPHeaders:{DNT:'1'},serviceWorkers:'block'}),page=await context.newPage(),errors=[];
  await context.addInitScript(()=>Object.defineProperty(navigator,'doNotTrack',{get:()=> '1'}));
  page.on('pageerror',e=>errors.push(e.message));
  await context.route('**/*',route=>{const u=new URL(route.request().url());if(u.hostname===site.domain||u.hostname==='www.'+site.domain)return route.continue();if(u.hostname==='stats.brasilgiro.com'&&route.request().method()==='GET')return route.continue();return route.abort();});
  const row={domain:site.domain,width,language:site.language};
  try{
   const response=await page.goto('https://'+site.domain+'/',{waitUntil:'networkidle',timeout:45000});await page.locator('h1').waitFor();
   await page.locator('img').evaluateAll(async nodes=>{nodes.forEach(n=>n.loading='eager');await Promise.all(nodes.map(n=>n.decode().catch(()=>{})));});
   row.home=await page.evaluate(()=>({language:document.documentElement.lang,overflow:document.documentElement.scrollWidth>innerWidth+1,h1:document.querySelector('h1')?.textContent,images:[...document.images].filter(i=>i.getBoundingClientRect().width>0).every(i=>i.complete&&i.naturalWidth>0),audience:document.querySelector('.r-market')?.textContent,tracker:document.querySelector('script[data-website-id]')?.getAttribute('data-website-id')}));
   await page.screenshot({path:path.join(folder,site.key+'-'+width+'.png'),fullPage:true});
   const entry=site.entries.find(e=>e.kind==='game')||site.entries.find(e=>e.kind!=='home');
   const detail=await page.goto('https://'+site.domain+entry.path,{waitUntil:'networkidle',timeout:45000});
   await page.locator('.r-prose').waitFor();row.article=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+1,text:document.querySelector('.r-prose')?.textContent.length||0,language:document.documentElement.lang}));
   await page.goto('https://'+site.domain+'/search?q='+encodeURIComponent(entry.gameName||entry.title),{waitUntil:'networkidle',timeout:45000});if(!await page.locator('.r-card').count())errors.push('Search returned no matching publication');
   row.status=response.status();row.detailStatus=detail.status();row.errors=errors;
   const country=site.country==='PH'?'Philippines':'বাংলাদেশ';
   row.passed=row.status===200&&row.detailStatus===200&&row.home.language===site.language&&row.article.language===site.language&&!row.home.overflow&&!row.article.overflow&&row.article.text>30&&row.home.images&&row.home.audience?.includes(country)&&!!row.home.tracker&&!errors.length;
  }catch(e){row.passed=false;row.error=e.message;}
  results.push(row);fs.writeFileSync(path.join(folder,'qa-progress.json'),JSON.stringify({checkedAt:new Date().toISOString(),results},null,2)+'\n');console.log(JSON.stringify({domain:site.domain,width,passed:row.passed,errors:row.errors,error:row.error}));await context.close();
 }}));
}finally{await browser.close();}
const result={checkedAt:new Date().toISOString(),scenes:results.length,passed:results.filter(r=>r.passed).length,results};fs.writeFileSync(path.join(folder,'qa.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({scenes:result.scenes,passed:result.passed}));if(results.some(r=>!r.passed))process.exitCode=1;
