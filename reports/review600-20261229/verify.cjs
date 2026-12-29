const fs=require('fs'),z=require('zlib'),{chromium}=require('playwright-core');
const jobs=JSON.parse(fs.readFileSync('/study/verify.json'));
const rez=JSON.parse(fs.readFileSync('/study/refs.json'));
let index=0;
async function work(browser,width){
 const ctx=await browser.newContext({viewport:{width,height:865},isMobile:width===390,serviceWorkers:'block'});
 const p=await ctx.newPage();let job;
 await p.route('**/*',async r=>{
  try{
   const [d,u,k]=job,req=r.request(),w=new URL(req.url());
   if(req.resourceType()==='document'&&w.hostname===d&&w.pathname===u)return await r.fulfill({body:z.gunzipSync(fs.readFileSync('/html/'+k+'.gz')),contentType:'text/html; charset=utf-8'});
   const val=rez[w.hostname+w.pathname+w.search];
   if(val&&['script','stylesheet','image'].includes(req.resourceType()))return await r.fulfill({body:fs.readFileSync('/res/'+val[0]),contentType:val[1]});
   return await r.abort()
  }catch{await r.abort().catch(()=>{})}
 });
 for(;;){
  const n=index++;if(n>=jobs.length*2)break;job=jobs[Math.floor(n/2)];
  let vw=n%2?390:1366;
  if(width!==vw){await p.setViewportSize({width:vw,height:865});width=vw}
  try{
   await p.goto('https://'+job[0]+job[1],{waitUntil:'load',timeout:10000});
   const data=await p.evaluate(async()=>{
    let main=document.querySelector('main')||document.body;
    let pics=[...main.querySelectorAll('img')].filter(el=>!el.closest('nav,footer,aside,.related,.recommendations,.cp-extra,.cp-gallery,[data-country-promotion],.story-grid,.story-copy,.r-card,.related-posts,.bg-related,.mapa-sidebar,.mapa-related,.guide-grid,.rc-covered,.fs-story-grid,[class$="-stack"],[class$="-more"],[class$="-related"],[class$="-suggestions"],.other-games')&&!el.matches('.logo,.brand,.icon,.avatar'));
    await Promise.allSettled(pics.map(el=>{el.loading='eager';return el.decode()}));
    return pics.map(el=>{
     let b=el.getBoundingClientRect();return [el.currentSrc||el.src,el.naturalWidth,Math.round(b.width),Math.round(b.height),el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})&&b.right>0&&b.left<innerWidth]})
   });
   console.log(JSON.stringify([job[0],job[1],job[3],vw,data]))
  }catch(e){console.log(JSON.stringify([job[0],job[1],job[3],vw,[],String(e).slice(0,75)]))}
 }
 await ctx.close()
}
(async()=>{let b=await chromium.launch({executablePath:'/usr/local/bin/playwright-browsers/chromium-1255/chrome-linux64/chrome',args:['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--disable-gpu']});await Promise.all([390,1366,390,1366].map(w=>work(b,w)));await b.close()})().catch(e=>{console.error(e);process.exit(1)})
