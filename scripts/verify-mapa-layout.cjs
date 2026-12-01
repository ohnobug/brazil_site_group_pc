const {chromium}=require('../../admin/node_modules/playwright');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const out=path.resolve('reports/mapa-layout');fs.mkdirSync(out,{recursive:true});
const previewUrl=process.env.MAPA_PREVIEW_URL||'http://127.0.0.1:8898/';
assert.ok(['localhost','127.0.0.1','[::1]'].includes(new URL(previewUrl).hostname),'Visual checks run against a local preview only');
(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome'});
 const report=[];
 try{
  for(const width of [1080,375,768,1440,1024]){
   const context=await browser.newContext({viewport:{width,height:900},deviceScaleFactor:1,reducedMotion:'reduce'});
   const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(previewUrl,{waitUntil:'networkidle'});
   await page.screenshot({path:path.join(out,`top-${width}.png`)});
   const metrics=await page.evaluate(()=>{
    const box=s=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom,right:r.right}};
    const overflow=[...document.body.querySelectorAll('*')].filter(e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&r.right>innerWidth+2&&r.left>=0}).slice(0,18).map(e=>({tag:e.tagName,class:e.className,right:e.getBoundingClientRect().right}));
    return {width:innerWidth,scrollWidth:document.documentElement.scrollWidth,top:box('.top-container'),channel:box('.channel-con'),main:box('#main'),hero:box('.section1'),overflow};
   });
   await page.locator('.left-icon5').focus();
   await page.screenshot({path:path.join(out,`menu-${width}.png`)});
   metrics.menu=await page.locator('.ali-header-menu-box').evaluate(el=>{
    const r=el.getBoundingClientRect();
    const links=[...el.querySelectorAll('a')].map(a=>({text:a.textContent.trim(),r:a.getBoundingClientRect()}));
    const intersections=[];for(let i=0;i<links.length;i++)for(let j=i+1;j<links.length;j++){const a=links[i],b=links[j];if(Math.min(a.r.right,b.r.right)-Math.max(a.r.left,b.r.left)>1&&Math.min(a.r.bottom,b.r.bottom)-Math.max(a.r.top,b.r.top)>1)intersections.push([a.text,b.text]);}
    return {x:r.x,right:r.right,width:r.width,height:r.height,linkOverlaps:intersections};
   });
   await page.locator('.to-index').focus();
   for(const section of [1,2,3,4,5,6,7,8]){
    await page.locator(`.section${section}`).evaluate(el=>window.scrollTo(0,el.getBoundingClientRect().top+scrollY-18));
    await page.locator(`.section${section} img`).evaluateAll(images=>Promise.all(images.map(img=>{img.loading='eager';return img.decode().catch(()=>{});}))); 
    await page.screenshot({path:path.join(out,`section${section}-${width}.png`)});
   }
   if(width===1440){
    await page.locator('img').evaluateAll(images=>Promise.all(images.map(img=>{img.loading='eager';return img.decode().catch(()=>{});}))); 
    await page.screenshot({path:path.join(out,'homepage-full-1440.png'),fullPage:true});
   }
   metrics.errors=errors;report.push(metrics);console.log(JSON.stringify(metrics));
   await context.close();
  }
  for(const r of report){
   assert.equal(r.scrollWidth,r.width,`Horizontal page overflow at ${r.width}px`);
   assert.deepEqual(r.overflow,[],`Off-canvas content at ${r.width}px`);
   assert.deepEqual(r.menu.linkOverlaps,[],`Overlapping menu links at ${r.width}px`);
   assert.ok(r.channel.bottom<=r.top.bottom+1,`Catalog escapes container at ${r.width}px`);
   assert.ok(r.hero.y>=r.top.bottom,`Catalog overlaps news at ${r.width}px`);
   assert.deepEqual(r.errors,[],`Browser errors at ${r.width}px`);
  }
  console.log('PASS: all five viewport layout checks');
 }finally{await browser.close();fs.writeFileSync(path.join(out,'metrics.json'),JSON.stringify(report,null,2));}
})().catch(e=>{console.error(e);process.exitCode=1});
