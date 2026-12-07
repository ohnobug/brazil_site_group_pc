// Read-only public TLS diagnosis. DNT avoids adding diagnostic visits to analytics.
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/playwright');
const workspace='C:/Users/22815/.codex/worktrees/benchmark-batch1/pc';
const folder=path.join(workspace,'reports/benchmark-expansion-2026-12-07');
const sites=[1,2].flatMap(b=>JSON.parse(fs.readFileSync(path.join(workspace,`src/generated/benchmark-batch${b}.json`),'utf8')));
const cache=process.env.LOCALAPPDATA+'/ms-playwright';
const executablePath=fs.readdirSync(cache).filter(n=>/^chromium-\d+$/.test(n)).sort((a,b)=>+b.split('-')[1]-a.split('-')[1]).map(n=>`${cache}/${n}/chrome-win64/chrome.exe`).find(fs.existsSync);
(async()=>{
 fs.mkdirSync(folder,{recursive:true});
 const browser=await chromium.launch({headless:true,executablePath,...(process.argv.includes('--proxy')?{proxy:{server:'http://127.0.0.1:7891'}}:{})});
 const results=[];
 try{
  for(const site of sites){
   const context=await browser.newContext({viewport:{width:1440,height:960},extraHTTPHeaders:{DNT:'1'}});
   await context.addInitScript(()=>Object.defineProperty(navigator,'doNotTrack',{get:()=> '1'}));
   const page=await context.newPage(),errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   const row={domain:site.domain};
   try{
    const response=await page.goto('https://'+site.domain+'/',{waitUntil:'networkidle',timeout:30000});
    await page.locator('body.fs-portal h1').waitFor({state:'visible'});await page.locator('img').evaluateAll(async nodes=>{nodes.forEach(n=>n.loading='eager');await Promise.all(nodes.map(n=>n.decode().catch(()=>{})));});row.expanded=await page.locator('body').getAttribute('data-benchmark')==='full-'+site.key;row.overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
    row.status=response.status();row.url=page.url();row.title=await page.title();
    row.certificate=await response.securityDetails();
    row.language=await page.locator('html').getAttribute('lang');
    row.brokenImages=await page.locator('img').evaluateAll(nodes=>nodes.filter(img=>!img.complete||!img.naturalWidth).map(img=>img.src));
    row.sourceImages=await page.locator('img').evaluateAll(nodes=>nodes.every(img=>new URL(img.src).pathname.startsWith('/benchmarks/source/')));row.errors=errors;row.passed=row.sourceImages&&row.status===200&&row.language==='pt-BR'&&!row.brokenImages.length&&!errors.length;
    if(true){
     await page.screenshot({path:path.join(folder,site.key+'-live-desktop.png'),fullPage:true});
     await page.setViewportSize({width:390,height:844});
     await page.screenshot({path:path.join(folder,site.key+'-live-mobile.png'),fullPage:true});row.mobileOverflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);await page.locator('.fs-mobile-nav summary').click();await page.locator('.fs-mobile-nav').getByRole('link',{name:'Buscar',exact:true}).click();await page.waitForURL('**/buscar');row.mobileMenuWorks=await page.locator('h1').isVisible();
    }
   }catch(error){row.passed=false;row.error=error.message;await page.screenshot({path:path.join(folder,site.domain+'-failure.png')}).catch(()=>{});}
   row.passed=row.passed&&row.expanded&&!row.overflow&&!row.mobileOverflow&&row.mobileMenuWorks;results.push(row);console.log(JSON.stringify({domain:row.domain,passed:row.passed,status:row.status,error:row.error}));
   await context.close();
  }
 }finally{await browser.close();}
 const report={checkedAt:new Date().toISOString(),mode:process.argv.includes('--proxy')?'user-authorized-proxy':'direct',httpsErrorsIgnored:false,doNotTrack:true,results};
 fs.writeFileSync(path.join(folder,'browser.json'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({sites:results.length,passed:results.filter(s=>s.passed).length,httpsErrorsIgnored:false}));
})().catch(error=>{console.error(error);process.exitCode=1;});
