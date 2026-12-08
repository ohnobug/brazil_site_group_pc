const fs=require('node:fs'),fsp=require('node:fs/promises'),path=require('node:path'),{createRequire}=require('node:module');
process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY='1';
const {chromium}=createRequire('E:/brazil_site_group/competitor-mirrors/tools/package.json')('playwright');
const root='E:/brazil_site_group/design-reference-mirrors/DouPHP/2026-12-08',study='reports/douphp-design-study-2026-12-08';
const selected=new Set('m148 m143 m121 m110 m063 m053 m037 m013 m019 m001 wideb m137 m136 m132 m055 m007 m086'.split(' '));
const detailed=new Set(JSON.parse(fs.readFileSync(study+'/selection.json','utf8')).map(s=>s.id));
const jobs=JSON.parse(fs.readFileSync(root+'/plan.json','utf8')).templates.filter(t=>selected.has(t.id));
const report={capturedAt:new Date().toISOString(),reason:'Visual QA found loading overlays or incomplete first-frame presentation; retain original captures and add settled native-browser references.',results:[]};
(async()=>{
 const cache=process.env.LOCALAPPDATA+'/ms-playwright',v=fs.readdirSync(cache).filter(s=>/^chromium-\d+$/.test(s)).sort((a,b)=>Number(b.split('-')[1])-Number(a.split('-')[1]))[0];
 const browser=await chromium.launch({headless:true,executablePath:cache+'/'+v+'/chrome-win64/chrome.exe',proxy:{server:'http://127.0.0.1:7891'}});let next=0;
 try{await Promise.all(Array.from({length:3},async()=>{
  for(;;){const item=jobs[next++];if(!item)return;const dir=path.join(item.folder,new URL(item.url).hostname),scope=new URL(item.url),out=path.join(dir,'_mirror/settled-home'),lock=path.join(item.folder,'crawl.lock');let context;
   const row={id:item.id,url:item.url};
   try{
    const h=await fsp.open(lock,'wx');await h.writeFile(JSON.stringify({pid:process.pid,operation:'settled-home-reference',startedAt:report.capturedAt}));await h.close();
    context=await browser.newContext({viewport:{width:1440,height:1000},serviceWorkers:'block',acceptDownloads:false,extraHTTPHeaders:{DNT:'1'}});
    await context.route('**/*',route=>{const req=route.request();let u;try{u=new URL(req.url());}catch{return route.abort();}
     if(!['GET','HEAD','OPTIONS'].includes(req.method())||/^(?:localhost$|127\.|10\.|192\.168\.|169\.254\.|172\.(?:1[6-9]|2\d|3[01])\.)/i.test(u.hostname)||u.hostname.endsWith('.local')||/analytics|cloudflareinsights|googletagmanager|doubleclick/i.test(u.hostname))return route.abort();
     if(req.isNavigationRequest()&&(u.hostname!==scope.hostname||!(u.pathname===scope.pathname.slice(0,-1)||u.pathname.startsWith(scope.pathname))))return route.abort();return route.continue();});
    const page=await context.newPage(),response=await page.goto(item.url,{waitUntil:'domcontentloaded',timeout:30000});if(response?.status()>=400)throw Error('HTTP '+response.status());
    await page.waitForLoadState('load',{timeout:10000}).catch(()=>{});await page.waitForTimeout(1600);
    await page.evaluate(async()=>{for(let y=0;y<Math.min(document.documentElement.scrollHeight,18000);y+=900){scrollTo(0,y);await new Promise(r=>setTimeout(r,80));}scrollTo(0,0);if(document.fonts)await Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,1200))]);});await page.waitForTimeout(600);
    row.desktop=await page.evaluate(()=>({title:document.title,width:innerWidth,height:document.documentElement.scrollHeight,scrollWidth:document.documentElement.scrollWidth,blockingLoaders:[...document.querySelectorAll('.preloader,#preloader,.page-loader,#page-loader')].filter(e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return s.display!=='none'&&s.visibility!=='hidden'&&+s.opacity>.05&&r.width>innerWidth*.6&&r.height>innerHeight*.6;}).length,images:[...document.images].filter(i=>i.complete&&!i.naturalWidth).length}));
    fs.mkdirSync(out,{recursive:true});fs.writeFileSync(out+'/rendered.html',await page.content());if(response)fs.writeFileSync(out+'/raw.html',await response.body());
    await page.screenshot({path:path.join(dir,'_mirror/homepage-viewport.png'),animations:'allow',timeout:30000});await page.screenshot({path:path.join(dir,'_mirror/homepage-settled.png'),fullPage:true,animations:'allow',timeout:30000});
    await page.setViewportSize({width:390,height:1000});await page.waitForTimeout(800);await page.screenshot({path:path.join(dir,'_mirror/homepage-mobile-viewport.png'),animations:'allow',timeout:30000});await page.screenshot({path:path.join(dir,'_mirror/homepage-mobile-settled.png'),fullPage:true,animations:'allow',timeout:30000});
    row.success=true;row.capturedAt=new Date().toISOString();fs.writeFileSync(out+'/metadata.json',JSON.stringify(row,null,2));
    const manifest=path.join(dir,'_mirror/manifest.json'),m=JSON.parse(fs.readFileSync(manifest,'utf8'));m.settledHomeReference={at:row.capturedAt,reason:report.reason,metadata:'_mirror/settled-home/metadata.json',desktop:'_mirror/homepage-viewport.png',desktopFull:'_mirror/homepage-settled.png',mobile:'_mirror/homepage-mobile-viewport.png',mobileFull:'_mirror/homepage-mobile-settled.png',originalsPreserved:true};fs.writeFileSync(manifest,JSON.stringify(m,null,2));
    if(detailed.has(item.id)&&!row.desktop.blockingLoaders){for(const [source,target]of [['homepage-viewport.png','1440-settled'],['homepage-settled.png','1440-full-settled'],['homepage-mobile-viewport.png','390-settled'],['homepage-mobile-settled.png','390-full-settled']])fs.copyFileSync(path.join(dir,'_mirror',source),`${study}/captures/${item.id}-${target}.png`);}
   }catch(e){row.error=e.message.split('\n')[0];}finally{await context?.close().catch(()=>{});try{if(JSON.parse(fs.readFileSync(lock,'utf8')).pid===process.pid)fs.unlinkSync(lock);}catch{}}
   report.results.push(row);console.log(JSON.stringify({id:item.id,success:row.success,loaders:row.desktop?.blockingLoaders,error:row.error}));
  }
 }));}finally{await browser.close();}
 fs.writeFileSync(study+'/settled-home-review.json',JSON.stringify(report,null,2));console.log(JSON.stringify({templates:report.results.length,successful:report.results.filter(s=>s.success).length,remainingLoaders:report.results.filter(s=>s.desktop?.blockingLoaders).map(s=>s.id)}));
})().catch(e=>{console.error(e);process.exitCode=1});
