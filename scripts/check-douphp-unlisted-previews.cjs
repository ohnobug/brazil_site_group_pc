const fs=require('node:fs'),{createRequire}=require('node:module');
const {chromium}=createRequire('E:/brazil_site_group/competitor-mirrors/tools/package.json')('playwright');
const base='reports/douphp-design-study-2026-12-08',catalog=JSON.parse(fs.readFileSync(base+'/catalog.json','utf8'));
(async()=>{
 const cache=process.env.LOCALAPPDATA+'/ms-playwright',version=fs.readdirSync(cache).filter(s=>/^chromium-\d+$/.test(s)).sort((a,b)=>Number(b.split('-')[1])-Number(a.split('-')[1]))[0];
 const browser=await chromium.launch({headless:true,executablePath:cache+'/'+version+'/chrome-win64/chrome.exe',proxy:{server:'http://127.0.0.1:7891'}}),jobs=catalog.items.filter(i=>!i.preview),results=[];let next=0;
 try{await Promise.all(Array.from({length:2},async()=>{
  const context=await browser.newContext({serviceWorkers:'block',extraHTTPHeaders:{DNT:'1'}});await context.route('**/*',route=>['GET','HEAD','OPTIONS'].includes(route.request().method())?route.continue():route.abort());const page=await context.newPage();
  for(;;){const item=jobs[next++];if(!item)break;let row={id:item.id,detail:item.detail};try{
   const response=await page.goto(item.detail,{waitUntil:'domcontentloaded',timeout:30000});await page.waitForTimeout(250);row.status=response.status();
   row.controls=await page.locator('a,button').evaluateAll(nodes=>nodes.map(n=>({text:n.textContent.trim(),href:n.href||n.getAttribute('href')||'',onclick:n.getAttribute('onclick')||''})).filter(n=>/预览|演示|preview|demo/i.test(n.text+' '+n.href)).map(n=>({...n,text:n.text.slice(0,100),onclick:n.onclick.slice(0,350)})));
  }catch(e){row.error=e.message.split('\n')[0];}results.push(row);console.log(JSON.stringify(row));}
  await context.close();
 }));}finally{await browser.close();}
 fs.writeFileSync(base+'/unlisted-preview-audit.json',JSON.stringify({checkedAt:new Date().toISOString(),results},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
