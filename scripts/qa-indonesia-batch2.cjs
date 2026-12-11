const fs=require('fs'),path=require('path');
const {chromium}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/playwright');
const profiles=Object.values(require('../src/generated/indonesia-batch2.json'));
const publicMode=process.argv.includes('--public'),folder='reports/indonesia-batch2-2026-12-11',selectedKeys=(process.argv.find(a=>a.startsWith('--sites='))?.slice(8)||'').split(',').filter(Boolean),oldFile=folder+'/browser-'+(publicMode?'public':'local')+'.json',results=selectedKeys.length&&fs.existsSync(oldFile)?JSON.parse(fs.readFileSync(oldFile)).results.filter(r=>!selectedKeys.some(key=>r.domain===key+'.com')):[];
fs.mkdirSync(folder+'/screenshots',{recursive:true});
(async()=>{
 const executablePath=process.env.QA_CHROMIUM||'C:/Users/22815/AppData/Local/ms-playwright/chromium-1234/chrome-win64/chrome.exe';
 const browser=await chromium.launch({executablePath,headless:true,args:publicMode?[]:['--no-proxy-server','--host-resolver-rules=MAP * 127.0.0.1, EXCLUDE localhost'],...(publicMode?{proxy:{server:'http://127.0.0.1:7891'}}:{})});
 for(const p of profiles.filter(p=>!selectedKeys.length||selectedKeys.includes(p.key))){
  const context=await browser.newContext({extraHTTPHeaders:{DNT:'1'},ignoreHTTPSErrors:false});
  await context.route('**/*',route=>route.request().method()==='POST'?route.abort():route.continue());
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  for(const viewport of (publicMode?[{width:390,height:844},{width:1440,height:1000}]:[{width:360,height:800},{width:390,height:844},{width:768,height:1024},{width:1440,height:1000}])){
   await page.setViewportSize(viewport);const url=(publicMode?'https://':'http://')+p.domain+(publicMode?'':':3321')+'/';
   try{const r=await page.goto(url,{waitUntil:'networkidle',timeout:60000});
    const checks=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+1,lang:document.documentElement.lang,headings:document.querySelectorAll('h1').length,images:[...document.querySelectorAll('img')].filter(i=>i.getBoundingClientRect().top<innerHeight).every(i=>i.complete&&i.naturalWidth>0),canonical:document.querySelector('link[rel=canonical]')?.href,body:document.body.innerText.includes('Untuk pembaca di Indonesia'),title:document.title,sections:document.querySelectorAll('main section').length}));
    const version=['intanspin','rasiwin','pinangspin'].includes(p.key)?'20261211-4':'20261211-3';
    const finalDesign=await page.locator('body.r-family-arcade,body.r-family-catalog,body.r-family-journal').count()===1&&await page.locator('link[href="/nusantara2/site.css?v='+version+'"]').count()===1;
    const passed=r.status()===200&&!checks.overflow&&checks.lang==='id-ID'&&checks.headings===1&&checks.images&&checks.body&&checks.sections>=7&&finalDesign&&!errors.length;
    results.push({domain:p.domain,width:viewport.width,status:r.status(),...checks,errors:[...errors],passed});
    if((selectedKeys.length||[0,1,2,5,11].includes(profiles.indexOf(p)))&&[390,1440].includes(viewport.width))await page.screenshot({path:folder+'/screenshots/'+(publicMode?'public':'local')+'-'+p.key+'-'+viewport.width+'.png',fullPage:true});
   }catch(e){results.push({domain:p.domain,width:viewport.width,passed:false,error:e.message});}
  }
  await context.close();console.log(p.domain+': '+results.filter(r=>r.domain===p.domain&&r.passed).length+' passed');
 }
 await browser.close();const result={checkedAt:new Date().toISOString(),mode:publicMode?'public':'local',total:results.length,passed:results.filter(r=>r.passed).length,results};fs.writeFileSync(folder+'/browser-'+result.mode+'.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({total:result.total,passed:result.passed,failures:results.filter(r=>!r.passed)}));if(result.passed!==result.total)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
