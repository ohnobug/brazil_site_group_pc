const fs=require('node:fs'),path=require('node:path');
const {createRequire}=require('node:module');
const {chromium}=createRequire('E:/brazil_site_group/competitor-mirrors/tools/package.json')('playwright');
const root='E:/brazil_site_group/design-reference-mirrors/DouPHP/2026-12-08';
const registry=JSON.parse(fs.readFileSync(root+'/archive-index.json','utf8'));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const style=`*{box-sizing:border-box}body{margin:0;font-family:system-ui,'Microsoft YaHei',sans-serif;color:#1e3149;background:#e8edf3}header{background:#18314d;color:#fff;padding:28px 32px}header h1{margin:0 0 12px}header a{color:#d5e7ff}main{padding:25px;max-width:1800px;margin:auto}.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px}.tile{background:#fff;border:1px solid #bfcbd9;min-width:0}h2{font-size:14px;line-height:1.4;margin:0;padding:10px 12px;border-bottom:1px solid #dbe3ec;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}h2 b{color:#174f8b;margin-right:8px}.cover{height:225px;overflow:hidden;background:#d7e1ec}.cover img{width:100%;height:auto;display:block}.empty{padding:35px 15px;color:#596d83}.links{padding:9px 12px;font-size:12px;display:flex;gap:12px}a{color:#174f8b}input{padding:12px 16px;font:inherit;width:100%;border:1px solid #8da0b8;margin-bottom:22px}p{line-height:1.6}a:focus-visible,input:focus-visible{outline:3px solid #b65b17;outline-offset:3px}footer{padding:25px;font-size:13px;color:#506780}.sheet main{padding:20px}.sheet header{padding:15px 20px}.sheet h1{font-size:24px}.sheet header p{margin:0}.sheet .cover{height:225px}.sheet .links{display:none}@media(max-width:1100px){.grid{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:800px){.grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:480px){.grid{grid-template-columns:1fr}}`;
const card=(t,lazy=true)=>{
 const prefix=`${t.id}/${t.host}/_mirror/`,image=prefix+(fs.existsSync(path.join(root,prefix+'homepage-viewport.png'))?'homepage-viewport.png':'homepage.png'),exists=fs.existsSync(path.join(root,image));
 return `<article class="tile" data-template><h2 title="${esc(t.name)}"><b>${esc(t.id)}</b>${esc(t.name)}</h2><a href="${esc(t.inventory)}" aria-label="${esc(t.id+' '+t.name+' 全部子页')}"><div class="cover">${exists?`<img ${lazy?'loading="lazy"':''} src="${esc(image)}" alt="${esc(t.name)}真实预览截图">`:'<div class="empty">预览尚未采集或入口无法访问</div>'}</div></a><div class="links"><a href="${esc(t.inventory)}">全部子页</a>${t.localHome?`<a href="${esc(t.localHome)}">离线首页</a>`:''}<a href="${esc(t.url)}">原预览</a></div></article>`;
};
const shell=(title,items,sheet=false)=>`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${esc(title)}</title><style>${style}</style><body class="${sheet?'sheet':''}"><header><h1>${esc(title)}</h1><p>真实公开预览截图，用于并排比较导航、主视觉和版式。完整章节、内页与资源见各模板目录。${sheet?'':'<a href="index.html">返回归档台账</a>'}</p></header><main>${sheet?'':'<input aria-label="筛选模板图鉴" placeholder="按编号或模板名称筛选">'}<div class="grid">${items.map(t=>card(t,!sheet)).join('')}</div></main>${sheet?'':'<footer>154 个独立预览地址；图片为采集当时状态。源站空白、坏图等情况保留，不自动替换为其他设计。</footer><script>document.querySelector("input").addEventListener("input",e=>{let q=e.target.value.trim().toLowerCase();document.querySelectorAll("[data-template]").forEach(t=>t.hidden=!t.textContent.toLowerCase().includes(q))})</script>'}</body></html>`;
fs.writeFileSync(root+'/gallery.html',shell('DouPHP · 全部预览设计图鉴',registry.templates));
const fitScript=`<script>document.querySelectorAll('.cover img').forEach(img=>{const fit=()=>img.style.width=(Math.max(1440,img.naturalWidth)/1440*100)+'%';if(img.complete)fit();else img.addEventListener('load',fit)})</script>`;
fs.writeFileSync(root+'/gallery.html',fs.readFileSync(root+'/gallery.html','utf8').replace('</body>',fitScript+'</body>'));
if(!process.argv.includes('--sheets')){console.log(JSON.stringify({gallery:root+'/gallery.html',templates:registry.templates.length}));process.exit(0);}
(async()=>{
 const exeRoot=process.env.LOCALAPPDATA+'/ms-playwright',v=fs.readdirSync(exeRoot).filter(s=>/^chromium-\d+$/.test(s)).sort((a,b)=>Number(b.split('-')[1])-Number(a.split('-')[1]))[0];
 const browser=await chromium.launch({headless:true,executablePath:exeRoot+'/'+v+'/chrome-win64/chrome.exe'});
 const overview=root+'/_overview';fs.mkdirSync(overview,{recursive:true});
 try{
  const page=await browser.newPage({viewport:{width:1720,height:1400}});
  for(let i=0;i<registry.templates.length;i+=16){
   const n=String(i/16+1).padStart(2,'0'),file=root+'/sheet-'+n+'.html';
   fs.writeFileSync(file,shell(`DouPHP 预览对照 · ${i+1}—${Math.min(i+16,registry.templates.length)}`,registry.templates.slice(i,i+16),true).replace('</body>',fitScript+'</body>'));
   await page.goto('file:///'+file);await page.evaluate(()=>Promise.all([...document.images].map(img=>img.decode().catch(()=>{}))));
   await page.screenshot({path:overview+'/sheet-'+n+'.png',fullPage:true,timeout:30000});fs.unlinkSync(file);
  }
 }finally{await browser.close();}
 console.log(JSON.stringify({gallery:root+'/gallery.html',templates:registry.templates.length,sheets:Math.ceil(registry.templates.length/16),overview}));
})().catch(e=>{console.error(e);process.exitCode=1});
