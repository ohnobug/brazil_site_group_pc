const fs=require('node:fs'),fsp=require('node:fs/promises'),path=require('node:path');
process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY='1';
const {createRequire}=require('node:module');
const {chromium}=createRequire('E:/brazil_site_group/competitor-mirrors/tools/package.json')('playwright');
const root='E:/brazil_site_group/design-reference-mirrors/DouPHP/2026-12-08';
const plan=JSON.parse(fs.readFileSync(root+'/plan.json','utf8'));
const report={checkedAt:new Date().toISOString(),repaired:[],failed:[],skippedActive:[]};
(async()=>{
 const exeRoot=process.env.LOCALAPPDATA+'/ms-playwright',v=fs.readdirSync(exeRoot).filter(s=>/^chromium-\d+$/.test(s)).sort((a,b)=>Number(b.split('-')[1])-Number(a.split('-')[1]))[0];
 const browser=await chromium.launch({headless:true,executablePath:exeRoot+'/'+v+'/chrome-win64/chrome.exe',proxy:{server:'http://127.0.0.1:7891'}});
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000},acceptDownloads:false,serviceWorkers:'block',extraHTTPHeaders:{DNT:'1'}});
  let scope;
  await context.route('**/*',async route=>{
   const req=route.request();let u;try{u=new URL(req.url());}catch{return route.abort();}
   const privateHost=/^(?:localhost$|127\.|10\.|192\.168\.|169\.254\.|172\.(?:1[6-9]|2\d|3[01])\.|\[?::1\]?$)/i.test(u.hostname)||u.hostname.endsWith('.local');
   if(privateHost||!['GET','HEAD','OPTIONS'].includes(req.method())||['action','do','rec','act'].some(k=>/^(?:add|insert|submit|create|pay|delete|remove|logout|deposit|withdraw)$/i.test(u.searchParams.get(k)||'')))return route.abort();
   if(req.isNavigationRequest()&&scope&&(u.hostname!==scope.hostname||!(u.pathname===scope.pathname.slice(0,-1)||u.pathname.startsWith(scope.pathname))))return route.abort();
   return route.continue();
  });
  const page=await context.newPage();
  for(const item of plan.templates){
   const dir=path.join(item.folder,new URL(item.url).hostname),manifest=path.join(dir,'_mirror/manifest.json'),lock=path.join(item.folder,'crawl.lock');
   let m;try{m=JSON.parse(fs.readFileSync(manifest,'utf8'));}catch{continue;}
   if(!m.completed||!m.robots?.archiveMode)continue;
   const allPages=[...new Map(m.pages.filter(p=>p.file).map(p=>[p.file,p])).values()];
   const pages=allPages.filter(p=>!fs.existsSync(path.join(dir,'_mirror/screenshots',p.file+'.png'))&&!fs.existsSync(path.join(dir,'_mirror/screenshots',p.file+'.jpg')));
   const home=m.pages.find(p=>p.url===item.url&&p.file)||allPages[0];
   const homeMissing=home&&(!fs.existsSync(path.join(dir,'_mirror/homepage.png'))||!fs.existsSync(path.join(dir,'_mirror/homepage-mobile.png')));
   if(homeMissing&&!pages.some(p=>p.file===home.file))pages.unshift(home);
   if(!pages.length)continue;
   try{const handle=await fsp.open(lock,'wx');await handle.writeFile(JSON.stringify({pid:process.pid,operation:'screenshot-repair',startedAt:report.checkedAt}));await handle.close();}catch(e){if(e.code==='EEXIST'){report.skippedActive.push(item.id);continue;}throw e;}
   try{
    m=JSON.parse(fs.readFileSync(manifest,'utf8'));scope=new URL(item.url);
    for(const p of pages){
     try{
      const response=await page.goto(p.finalUrl||p.url,{waitUntil:'domcontentloaded',timeout:30000});if(response?.status()>=400)throw Error('HTTP '+response.status());
      await page.waitForLoadState('networkidle',{timeout:2000}).catch(()=>{});
      await page.evaluate(async()=>{for(let y=0;y<Math.min(document.documentElement.scrollHeight,16000);y+=900){scrollTo(0,y);await new Promise(r=>setTimeout(r,75));}scrollTo(0,0);if(document.fonts)await Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,1000))]);});
      await page.waitForTimeout(300);
      const record=(file,kind)=>{const repaired={id:item.id,url:p.finalUrl||p.url,file,kind,at:new Date().toISOString()};report.repaired.push(repaired);m.screenshotRepairs=[...(m.screenshotRepairs||[]),repaired];};
      if(!fs.existsSync(path.join(dir,'_mirror/screenshots',p.file+'.png'))&&!fs.existsSync(path.join(dir,'_mirror/screenshots',p.file+'.jpg'))){
       const file=path.join(dir,'_mirror/screenshots',p.file+'.jpg');fs.mkdirSync(path.dirname(file),{recursive:true});await page.screenshot({path:file,type:'jpeg',quality:85,fullPage:true,animations:'allow',timeout:30000});record(file,'page');
      }
      if(p.file===home?.file){
       const desktop=path.join(dir,'_mirror/homepage.png'),mobile=path.join(dir,'_mirror/homepage-mobile.png');
       if(!fs.existsSync(desktop)){await page.screenshot({path:desktop,fullPage:true,animations:'allow',timeout:30000});record(desktop,'home-desktop');}
       if(!fs.existsSync(mobile)){await page.setViewportSize({width:390,height:1000});await page.waitForTimeout(500);await page.screenshot({path:mobile,fullPage:true,animations:'allow',timeout:30000});record(mobile,'home-mobile');await page.setViewportSize({width:1440,height:1000});}
      }
     }catch(e){report.failed.push({id:item.id,url:p.url,error:e.message.split('\n')[0]});}
    }
    fs.writeFileSync(manifest,JSON.stringify(m,null,2));
   }finally{try{if(JSON.parse(fs.readFileSync(lock,'utf8')).pid===process.pid)fs.unlinkSync(lock);}catch{}}
  }
  await context.close();
 }finally{await browser.close();}
 fs.writeFileSync(root+'/screenshot-repair-'+report.checkedAt.replace(/[:.]/g,'-')+'.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
})().catch(e=>{console.error(e);process.exitCode=1});
