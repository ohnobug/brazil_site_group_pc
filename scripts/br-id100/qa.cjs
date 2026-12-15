const fs=require('fs'),o='E:/brazil_site_group/reports/regional-100-2026-12-15',base='E:/brazil_site_group/competitor-mirrors/tools/node_modules/', {chromium}=require(base+'playwright'),jobs=require(o+'/jobs.json'),live=process.argv.includes('--live'),preview=process.argv.includes('--preview'),mode=live?'public':preview?'sample-shots':'shots',dir=o+'/'+mode,results=[];
fs.mkdirSync(dir,{recursive:true});
(async()=>{
const b=await chromium.launch({executablePath:process.env.LOCALAPPDATA+'/ms-playwright/chromium-1234/chrome-win64/chrome.exe',args:live?[]:['--no-proxy-server','--host-resolver-rules=MAP *.com 127.0.0.1'] ,...(live?{proxy:{server:'http://127.0.0.1:7891'}}:{})})
let counter=0;const q=jobs.slice(0,preview?20:100).flatMap(s=>(preview?[1440,390]:live?[390]:[1440,390]).map(width=>({s,width})));
if(process.argv.includes('--retry')){let prev=JSON.parse(fs.readFileSync(dir+'/qa.json'));results.push(...prev.filter(x=>x.passed));for(let i=q.length-1;i>=0;i--)if(results.find(x=>x.domain===q[i].s.domain&&x.width===q[i].width))q.splice(i,1)}await Promise.all(Array.from({length:4},async()=>{
const ctx=await b.newContext({serviceWorkers:'block',extraHTTPHeaders:{DNT:'1'}});if(live)await ctx.route('https://stats.brasilgiro.com/**',r=>r.abort());const p=await ctx.newPage();
p.setDefaultTimeout(17000);
while(counter<q.length){
const {s,width}=q[counter++],u=live?'https://'+s.domain:'http://'+s.domain+':4699',row={domain:s.domain,width,passed:false};
try{
await p.setViewportSize({width,height:width===390?844:940})
async function check(){
await p.waitForLoadState('load');if(await p.evaluate(()=>[...document.images].some(i=>!i.naturalWidth)))await p.reload();const v=await p.evaluate(()=>[document.documentElement.lang,document.documentElement.scrollWidth,document.querySelectorAll('h1').length,[...document.images].filter(i=>!i.naturalWidth).length,document.querySelector('[data-website-id]')?.dataset.websiteId]);if(v[0]!==s.language||v[1]>width+1||v[2]!==1||v[3]||live&&!v[4])throw Error('layout '+v);row.lang=v[0];row.umami=v[4]}
let res=await p.goto(u+'/');if(res.status()!=200)throw Error('home '+res.status());await check();
await p.screenshot({path:dir+'/'+s.key+'-'+width+'.jpg',quality:78});
if(!preview){
const spec=await p.locator('.essays a').first().getAttribute('href');if(await p.locator('.essays a').count()!=3)throw Error('topic count');let href=await p.locator('main a[href*="/'+s.items[0].k+'/"]').first().getAttribute('href');await p.goto(u+href);await check();
let g=JSON.parse(fs.readFileSync(o+'/profiles/'+s.key+'.json')).local.articles[0];
if(!(await p.locator('article').innerText()).replace(/\s+/g,' ').includes(g.summary.trim().slice(0,45)))throw Error('article differs')
await p.locator('header input').fill(s.items[0].title);await Promise.all([p.waitForURL('**/*?q=*'),p.locator('header button').click()]);await p.waitForLoadState();await check();if(!await p.locator('#catalog a[href="'+href+'"]:visible').count())throw Error('search');await p.locator('#sort').click();await p.goto(u+spec);await check();if(await p.locator('.report p').count()<3)throw Error('short feature');
}
row.passed=true
}catch(e){row.error=e.message.slice(0,180)}results.push(row);fs.writeFileSync(dir+'/qa.json',JSON.stringify(results))
}await ctx.close()
}));await b.close();console.log(results.length,results.filter(x=>!x.passed).slice(0,5));if(results.some(x=>!x.passed))process.exitCode=1
})().catch(e=>{console.error(e);process.exit(1)})


