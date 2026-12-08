// Read-only inventory for the user's 60-site publishing deadline.
const fs=require('node:fs'),path=require('node:path'),{createRequire}=require('node:module');
const {chromium}=createRequire('E:/brazil_site_group/competitor-mirrors/tools/package.json')('playwright');
const argument=(name,fallback)=>process.argv.includes(name)?process.argv[process.argv.indexOf(name)+1]:fallback;
const packet=JSON.parse(fs.readFileSync(argument('--input','reports/design-review-2026-12-08/sites.json'),'utf8'));
const known=Array.isArray(packet)?packet:packet.sites;
const label=argument('--label','existing-sites');if(!/^[a-z0-9-]+$/.test(label))throw Error('Invalid inventory label');
const destination='reports/today-60-preflight-2026-12-08';fs.mkdirSync(destination,{recursive:true});
const result={checkedAt:new Date().toISOString(),scope:label+'; read-only public HTTPS inventory',tracking:'Not assessed by HTTP-only DNT preflight; native analytics bindings are recorded separately in the release audit.',sites:[]};
(async()=>{
 const exeRoot=process.env.LOCALAPPDATA+'/ms-playwright',v=fs.readdirSync(exeRoot).filter(s=>/^chromium-\d+$/.test(s)).sort((a,b)=>Number(b.split('-')[1])-Number(a.split('-')[1]))[0];
 const browser=await chromium.launch({headless:true,executablePath:exeRoot+'/'+v+'/chrome-win64/chrome.exe',proxy:{server:'http://127.0.0.1:7891'}});
 try{
  const context=await browser.newContext({extraHTTPHeaders:{DNT:'1'}});let next=0;
  await Promise.all(Array.from({length:4},async()=>{for(;;){const site=known[next++];if(!site)return;const row={domain:site.domain,id:site.id,enabled:site.enabled,configuredLanguage:site.language};
   try{const response=await context.request.get('https://'+site.domain+'/',{timeout:25000});const html=await response.text();row.status=response.status();row.finalUrl=response.url();row.language=html.match(/<html[^>]*lang=["']([^"']+)/i)?.[1]||'';row.title=html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]||'';row.websiteId=html.match(/data-website-id=["']([^"']+)/i)?.[1]||null;row.hasH1=/<h1\b/i.test(html);row.canonical=html.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)/i)?.[1]||null;row.bytes=Buffer.byteLength(html);}catch(e){row.error=e.message.split('\n')[0];}
   result.sites.push(row);fs.writeFileSync(destination+'/'+label+'.json',JSON.stringify(result,null,2));
  }}));await context.close();
 }finally{await browser.close();}
 result.summary={knownSites:known.length,https200:result.sites.filter(s=>s.status===200).length,errors:result.sites.filter(s=>s.status!==200).map(s=>({domain:s.domain,status:s.status,error:s.error}))};
 fs.writeFileSync(destination+'/'+label+'.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result.summary));
})().catch(e=>{console.error(e);process.exitCode=1});
