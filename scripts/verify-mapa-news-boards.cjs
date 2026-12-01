const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.MAPA_PLAYWRIGHT_MODULE || '../../admin/node_modules/playwright');
const url=process.env.MAPA_PREVIEW_URL || 'http://127.0.0.1:8898/';
assert.ok(['127.0.0.1','localhost','[::1]'].includes(new URL(url).hostname),'Interaction checks use a local preview');
const out=path.resolve(process.env.MAPA_REPORT_DIR || 'reports/mapa-news-boards');fs.mkdirSync(out,{recursive:true});
const fingerprint=()=>({links:[...document.querySelectorAll('.section1 a[href]')].map(a=>a.getAttribute('href')+'|'+a.textContent).sort(),images:[...document.querySelectorAll('.section1 img[src]')].map(i=>i.getAttribute('src')).sort()});
const settled=()=>{
 const nodes=[...document.querySelectorAll('.mapa-board-card')],cards=nodes.map(e=>e.getBoundingClientRect());
 return cards.length>10&&nodes.every((e,i)=>e.style.gridRowEnd===`span ${Math.ceil((cards[i].height+20)/10)}`)&&!cards.some((a,i)=>cards.some((b,j)=>i<j&&Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1));
};
(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome'}),report=[];
 try{
  for(const width of [1440,1080,768,375]){
   const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'});
   const baseline=await context.newPage();await baseline.route('**/mapa/news-boards.*',r=>r.abort());
   await baseline.goto(url,{waitUntil:'networkidle'});const original=await baseline.evaluate(fingerprint);await baseline.close();
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(url,{waitUntil:'networkidle'});await page.locator('.section1[data-news-boards=true]').waitFor();
   await page.locator('.section1 img').evaluateAll(images=>Promise.all(images.map(img=>{img.loading='eager';return img.decode().catch(()=>{});})));await page.waitForFunction(settled);
   assert.deepEqual(await page.evaluate(fingerprint),original,'All original titles, links and images survive the card split');
   assert.equal(await page.locator('.mapa-news-board').count(),2);
   assert.equal(await page.locator('#s1-m-rdzx .news-link-ul>li').count()+await page.locator('.mapa-news-board li').count(),120);
   const dots=page.locator('#s1-m-rdzx .s1-bottom-li');assert.equal(await dots.count(),3);
   for(let index=0;index<3;index++){
    await dots.nth(index).click();
    await page.waitForFunction(i=>[...document.querySelectorAll('.mapa-news-board')].every(board=>!board.querySelectorAll('.mapa-news-board-panel')[i].hidden),index);
    assert.equal(await page.locator('#s1-m-rdzx .news-link-ul>li:visible').count(),8);
    assert.equal(await page.locator('.mapa-news-board li:visible').count(),32);
    await page.waitForFunction(settled);
   }
   await dots.first().click();
   await page.getByRole('button',{name:'Comunidade',exact:true}).click();await page.waitForFunction(settled);
   await page.getByRole('button',{name:'Últimas notícias',exact:true}).click();await page.waitForFunction(settled);
   assert.deepEqual(await page.evaluate(fingerprint),original);
   const metrics=await page.evaluate(()=>({width:innerWidth,sectionHeight:document.querySelector('.section1').getBoundingClientRect().height,newsCardHeight:document.querySelector('.s1-m-1').getBoundingClientRect().height,cards:document.querySelectorAll('.mapa-board-card').length,columns:getComputedStyle(document.querySelector('.section1')).gridTemplateColumns.split(' ').length,scrollWidth:document.documentElement.scrollWidth,newsScroll:getComputedStyle(document.querySelector('.rdzx-ul')).overflowY,extraBoards:[...document.querySelectorAll('.mapa-news-board')].map(e=>({heading:e.querySelector('h2').textContent,height:e.getBoundingClientRect().height}))}));
   assert.equal(metrics.scrollWidth,width);assert.equal(metrics.columns,width>980?3:width>620?2:1);assert.equal(metrics.newsScroll,'visible');assert.ok(metrics.newsCardHeight<1400);
   await page.locator('.section1').screenshot({path:path.join(out,`section1-${width}.png`)});
   await page.locator('.s1-m-1').screenshot({path:path.join(out,`news-${width}.png`)});
   assert.deepEqual(errors,[]);report.push({...metrics,originalLinks:original.links.length,originalImages:original.images.length,contentRetained:true,overlap:false,errors});await context.close();
  }
  fs.writeFileSync(path.join(out,'verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({ok:true,report}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
