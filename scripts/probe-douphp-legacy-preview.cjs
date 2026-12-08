const fs=require('node:fs'),{createRequire}=require('node:module');
const {chromium}=createRequire('E:/brazil_site_group/competitor-mirrors/tools/package.json')('playwright');
(async()=>{
 const cache=process.env.LOCALAPPDATA+'/ms-playwright',v=fs.readdirSync(cache).filter(s=>/^chromium-\d+$/.test(s)).sort((a,b)=>Number(b.split('-')[1])-Number(a.split('-')[1]))[0];
 const browser=await chromium.launch({headless:true,executablePath:cache+'/'+v+'/chrome-win64/chrome.exe',proxy:{server:'http://127.0.0.1:7891'}}),result={checkedAt:new Date().toISOString(),id:'doushop',detail:'https://www.douphp.com/template/61.html',checks:[]};
 try{
  const context=await browser.newContext({serviceWorkers:'block',extraHTTPHeaders:{DNT:'1'},acceptDownloads:false});await context.route('**/*',r=>['GET','HEAD','OPTIONS'].includes(r.request().method())?r.continue():r.abort());const page=await context.newPage();
  for(const url of ['http://demo.douphp.com/doushop/','https://demo.douphp.com/doushop/']){let row={url};try{let response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000});await page.waitForTimeout(500);Object.assign(row,{status:response?.status(),finalUrl:page.url(),title:await page.title(),text:(await page.locator('body').innerText()).slice(0,450)});}catch(e){row.error=e.message.split('\n')[0];row.finalUrl=page.url();}result.checks.push(row);console.log(JSON.stringify(row));}
  await context.close();
 }finally{await browser.close();}
 fs.writeFileSync('reports/douphp-design-study-2026-12-08/legacy-preview-probe.json',JSON.stringify(result,null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
