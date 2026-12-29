const fs=require('fs'),crypto=require('crypto'),{chromium}=require('playwright-core');
const cases=JSON.parse(fs.readFileSync('/study/plan.json')),base='/study/test-render/';
const list=cases.filter(x=>fs.existsSync(base+x.id+'.html'));
const key=url=>crypto.createHash('sha256').update(url).digest('hex');
let index=0;
async function work(b, mobile){
 const ctx=await b.newContext({viewport:mobile?{width:390,height:844}:{width:1366,height:900},isMobile:mobile,serviceWorkers:'block'});
 const page=await ctx.newPage();
 let job;
 await page.route('**/*',async route=>{
 const u=route.request().url(),type=route.request().resourceType();
 const x=new URL(u);
 if(x.hostname!==job.domain)return route.abort();
 if(type==='document'&&x.pathname===job.path)return route.fulfill({contentType:'text/html;charset=utf-8',body:fs.readFileSync(base+job.id+'.html')});
 if(type==='image'&&x.pathname===job.src)return route.fulfill({contentType:'image/webp',body:fs.readFileSync(base+job.id+'.webp')});
 const f='/res/'+key(u);
 if(fs.existsSync(f))return route.fulfill({contentType:({script:'application/javascript',stylesheet:'text/css',image:'image/webp'})[type]||'application/octet-stream',body:fs.readFileSync(f)});
 return route.abort();
 });
 for(;;){
 job=list[index++];if(!job)break;
 try{
 const bad=[];const filter=r=>{if(['script','stylesheet'].includes(r.resourceType())&&new URL(r.url()).hostname===job.domain)bad.push(r.url())};
 page.on('requestfailed',filter);
 await page.goto('https://'+job.domain+job.path,{waitUntil:'load',timeout:12000});
 const check=await page.evaluate(async src=>{
 const img=[...document.images].find(i=>i.getAttribute('src')===src&&i.closest('main,.prose,article'));
 if(!img)return {error:'absent'};
 await img.decode();
 img.scrollIntoView({block:'center'});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 const r=img.getBoundingClientRect(),w=innerWidth,s=getComputedStyle(img);
 const ok=r.width>=175&&r.height>=120&&r.x>=-1&&r.right<=w+1&&img.naturalWidth>0&&s.visibility==='visible'&&s.opacity!=='0'&&!!document.querySelector('table')&&!!img.alt&&!!img.closest('figure')?.querySelector('figcaption');
 return {ok,w,iw:Math.round(r.width),ih:Math.round(r.height),left:Math.round(r.x),natural:img.naturalWidth,linked:!!img.closest('a'),overflow:document.documentElement.scrollWidth-w};
 },job.src);
 page.off('requestfailed',filter);
 console.log(JSON.stringify({d:job.domain,id:job.id,mobile,...check,bad}));
 }catch(e){console.log(JSON.stringify({id:job.id,mobile,error:String(e).slice(0,80)}))}
 }
 await ctx.close();
}
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/local/bin/playwright-browsers/chromium-1255/chrome-linux64/chrome',args:['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--disable-gpu']});
 try{for(const mobile of [false,true]){index=0;await Promise.all([work(b,mobile),work(b,mobile),work(b,mobile)])}}finally{await b.close()}
})()
