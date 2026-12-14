const fs=require('fs'),{chromium}=require('E:/brazil_site_group/competitor-mirrors/tools/node_modules/playwright');
const folder='reports/regional-140-2026-12-14/',read=n=>JSON.parse(fs.readFileSync(folder+n+'.json'));
const profiles=Object.values(read('profiles'));
const targets=profiles.map(p=>p.domain);
const outDir='reports/editorial-140-2026-12-14/';
fs.mkdirSync(outDir+'screenshots',{recursive:true});
const report=outDir+'browser-public.json',past=fs.existsSync(report)?JSON.parse(fs.readFileSync(report)).results.filter(r=>r.passed&&targets.includes(r.domain)):[];
const drafts=JSON.parse(fs.readFileSync(outDir+'drafts.json'));
if(profiles.length!==140||Object.keys(drafts).length!==1771)throw Error('Incomplete edition');
const work=profiles.filter(p=>!past.find(r=>r.domain===p.domain));const results=past.slice();
function record(r){results.push(r);fs.writeFileSync(report,JSON.stringify({total:results.length,passed:results.filter(a=>a.passed).length,results},null,2));if(results.length%10===0)console.log('Checked',results.length)}
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Users/22815/AppData/Local/ms-playwright/chromium-1234/chrome-win64/chrome.exe',headless:true,proxy:{server:'http://127.0.0.1:7891'}});
 let index=0;
 async function worker(){
  while(index<work.length){
   const p=work[index++],d=p.domain,base='https://'+d;
   const out={domain:d,checkedAt:new Date().toISOString(),passed:false};
   for(let attempt=0;attempt<2;attempt++){
    const ctx=await browser.newContext({viewport:{width:390,height:844},extraHTTPHeaders:{DNT:'1'}});const page=await ctx.newPage();
    try{
     await ctx.route('**/*',r=>r.request().resourceType()==='image'||r.request().method()==='POST'||new URL(r.request().url()).hostname!==d?r.abort():r.continue());
     page.setDefaultTimeout(16000);
     const response=await page.goto(base+'/',{waitUntil:'domcontentloaded',timeout:18000});
     if(response.status()!==200)throw Error('HTTP '+response.status());
     await page.waitForFunction(()=>getComputedStyle(document.querySelector('.cover .button')).display==='inline-flex',null,{timeout:6000});const a=await page.evaluate(()=>({title:document.querySelector('h1')?.innerText,lang:document.documentElement.lang,canonical:document.querySelector('[rel=canonical]')?.href,robots:document.querySelector('meta[name=robots]')?.content,tracker:document.querySelector('[data-website-id]')?.dataset.websiteId,over:document.documentElement.scrollWidth>innerWidth+1,css:getComputedStyle(document.querySelector('.cover')).display}));
     if(a.title!==p.ui.intro||a.lang!==p.language||a.canonical!==base+'/'||a.robots!=='index, follow'||!a.tracker||a.over||!['flex','grid','block'].includes(a.css))throw Error('Homepage mismatch: '+JSON.stringify(a));
     out.headline=a.title;out.tracker=a.tracker;
     if(profiles.find(t=>t.country===p.country).id===p.id)await page.screenshot({path:outDir+'screenshots/verified-'+p.country+'.jpg'});
     const lead=await page.locator('.cover-copy .button').getAttribute('href');
     await page.locator('.cover-copy .button').click();
     await page.locator('.article-layout .prose').waitFor({state:'visible'});
     if(page.url()!==base+lead)throw Error('Incorrect target');
     out.article=lead;
     const heading=await page.locator('h1').innerText();
     const key=p.entries.find(e=>e.path===lead)?.id,expected=drafts[key];
     if(!expected||heading.trim().replace(/\s+/g,' ')!==expected.title.trim().replace(/\s+/g,' '))throw Error('Article title mismatch');
     if(await page.locator('.article-layout .prose h2').count()!==expected.sections.length)throw Error('Wrong section count');
     if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))throw Error('Article overflow');
     out.articleHeading=heading;
     const term=heading.split(/\s+/u).find(t=>t.length>2)||heading;
     await page.locator('input[name=q]').fill(term.slice(0,35));
     await page.locator('form.search button').click();
     await page.locator('.list-stories .story').first().waitFor({state:'visible'});
     if(!page.url().startsWith(base+'/search?')||!await page.locator('.list-stories a[href="'+lead+'"]').count())throw Error('Search result mismatch');
     out.search=true;out.passed=true;delete out.error;break;
    }catch(e){out.error=String(e.message).slice(0,230)}
    finally{await ctx.close()}
   }
   record(out);
  }
 }
 await Promise.all(Array.from({length:8},worker));await browser.close();
 console.log({total:results.length,failed:results.filter(a=>!a.passed).length});if(results.some(a=>!a.passed))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
