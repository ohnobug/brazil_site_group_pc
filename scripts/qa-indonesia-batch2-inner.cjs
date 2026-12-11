const fs=require('fs'),{chromium}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/playwright');
const profiles=Object.values(require('../src/generated/indonesia-batch2.json')),folder='reports/indonesia-batch2-2026-12-11';
const publicMode=process.argv.includes('--public'),selectedKeys=(process.argv.find(a=>a.startsWith('--sites='))?.slice(8)||'').split(',').filter(Boolean),oldFile=folder+'/browser-inner-'+(publicMode?'public':'local')+'.json';
(async()=>{const browser=await chromium.launch({executablePath:'C:/Users/22815/AppData/Local/ms-playwright/chromium-1234/chrome-win64/chrome.exe',headless:true,args:publicMode?[]:['--no-proxy-server','--host-resolver-rules=MAP * 127.0.0.1'],...(publicMode?{proxy:{server:'http://127.0.0.1:7891'}}:{})}),results=selectedKeys.length&&fs.existsSync(oldFile)?JSON.parse(fs.readFileSync(oldFile)).results.filter(r=>!selectedKeys.some(key=>r.domain===key+'.com')):[];
for(const [index,p] of profiles.filter(p=>!selectedKeys.length||selectedKeys.includes(p.key)).entries()){
 const context=await browser.newContext({extraHTTPHeaders:{DNT:'1'}});await context.route('**/*',r=>r.request().method()==='POST'?r.abort():r.continue());const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const entry=p.entries.find(e=>e.kind==='game')||p.entries.find(e=>!['home','policy'].includes(e.kind));
 for(const route of ['/games',entry.path])for(const width of [390,1440]){
  await page.setViewportSize({width,height:900});try{const response=await page.goto((publicMode?'https://':'http://')+p.domain+(publicMode?'':':3321')+route,{waitUntil:'networkidle',timeout:60000});
   const checks=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+1,h1:document.querySelectorAll('h1').length,lang:document.documentElement.lang,prose:document.querySelector('.r-prose')?.innerText.length||0,cards:document.querySelectorAll('.r-card').length,family:[...document.body.classList].find(c=>c.startsWith('r-family-'))}));
   const passed=response.status()===200&&!checks.overflow&&checks.h1===1&&checks.lang==='id-ID'&&(route==='/games'?checks.cards>0:checks.prose>100)&&!errors.length;
   results.push({domain:p.domain,path:route,width,status:response.status(),...checks,errors:[...errors],passed});
   if(index<3)await page.screenshot({path:folder+'/screenshots/'+(publicMode?'public':'local')+'-'+p.key+'-'+(route==='/games'?'list':'article')+'-'+width+'.png'});
  }catch(e){results.push({domain:p.domain,path:route,width,passed:false,error:e.message});}
 }
 await context.close();console.log(p.domain+': '+results.filter(r=>r.domain===p.domain&&r.passed).length+' inner checks passed');
}
await browser.close();const result={checkedAt:new Date().toISOString(),mode:publicMode?'public':'local',total:results.length,passed:results.filter(r=>r.passed).length,results};fs.writeFileSync(folder+'/browser-inner-'+result.mode+'.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({total:result.total,passed:result.passed,failures:results.filter(r=>!r.passed)}));if(result.passed!==result.total)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
