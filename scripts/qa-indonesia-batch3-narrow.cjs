const fs=require('fs'),{chromium}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/playwright');
const profiles=Object.values(require('../src/generated/indonesia-batch3.json')),folder='reports/indonesia-batch3-2026-12-12';
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Users/22815/AppData/Local/ms-playwright/chromium-1234/chrome-win64/chrome.exe',headless:true,args:['--no-proxy-server','--host-resolver-rules=MAP * 127.0.0.1']});
 const page=await browser.newPage({viewport:{width:320,height:800},extraHTTPHeaders:{DNT:'1'}}),results=[];
 for(const p of profiles)for(const path of ['/',p.entries.find(e=>!['home','policy'].includes(e.kind)).path]){
  const r=await page.goto('http://'+p.domain+':3321'+path,{waitUntil:'networkidle'}),state=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+1,h1:document.querySelectorAll('h1').length}));
  const passed=r.status()===200&&!state.overflow&&state.h1===1;results.push({domain:p.domain,path,width:320,status:r.status(),...state,passed});
 }
 for(const key of ['reelkemuning','reelseroja','reeltambora']){await page.setViewportSize({width:390,height:844});await page.goto('http://'+key+'.com:3321/',{waitUntil:'networkidle'});await page.screenshot({path:folder+'/screenshots/final-'+key+'-390.png'});}
 await browser.close();const result={total:results.length,passed:results.filter(r=>r.passed).length,results};fs.writeFileSync(folder+'/browser-narrow.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({total:result.total,passed:result.passed,failures:results.filter(r=>!r.passed)}));if(result.total!==result.passed)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
