// Pair actual public captures; never substitute a local preview for a before image.
const fs=require('fs'),path=require('path'),{root,read,save}=require('./local-editorial-client.cjs');
const folder=root+'/batches/63',before=read(folder+'/baseline/validation.json'),after=read(folder+'/live/validation.json'),plan=read(folder+'/patches.json');
if(!before.passed||!after.passed||before.scenes!==48||after.scenes!==48||plan.patches.length!==24)throw Error('Incomplete actual public-page comparison');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const out=folder+'/visual-comparison';fs.mkdirSync(out,{recursive:true});
let html='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>第63批源图补齐：线上前后截图</title><style>body{margin:24px;background:#eef2f4;color:#18312d;font:16px/1.7 system-ui}section{margin:36px 0}h2{overflow-wrap:anywhere}.pair{display:grid;grid-template-columns:1fr 1fr;gap:16px}figure{margin:0;padding:12px;background:white;min-width:0}img{display:block;width:100%;height:auto}figcaption{font-weight:700;margin-bottom:10px}a{color:#145b91}@media(max-width:760px){.pair{grid-template-columns:1fr}}</style><h1>第63批：24篇正文整改与源图保留</h1><p>以下均为真实公开页面截图，按1440与390像素宽度对照。整改前已核对原有完整正文；整改后完成页面验收。整改24篇正文，保留38个源图位置（24张不同源图），制作成152组四种语言的SVG/JPG。源图标记保留，装饰图已与真实表单、操作界面区分。</p><p><a href="../index.html">正文与来源对照</a> · <a href="../baseline/validation.json">线上整改前核验</a> · <a href="../live/validation.json">线上整改后验收</a> · <a href="../../../index.html">总进度</a></p>';
const pairs=[];
for(const p of plan.patches)for(const width of [1440,390]){
 const b=before.results.find(r=>r.id===p.id&&r.width===width),a=after.results.find(r=>r.domain===p.domain&&r.path===p.path&&r.width===width);
 if(!b?.oldBodyTextMatched||!a||a.brokenImages||a.overflow)throw Error('Unverified comparison '+p.id+' '+width);
 const name=p.domain+'-'+p.path.split('/').pop()+'-'+width+'.png',bf=folder+'/baseline/'+b.screenshot,af=folder+'/live/'+name;
 if(!fs.existsSync(bf)||!fs.existsSync(af))throw Error('Missing public screenshot');
 pairs.push({id:p.id,domain:p.domain,path:p.path,width,before:'../baseline/'+b.screenshot,after:'../live/'+name});
 html+='<section><h2>'+esc(p.domain+p.path)+' · '+width+'px</h2><p><a href="https://'+esc(p.domain+p.path)+'">查看当前页面</a></p><div class="pair"><figure><figcaption>整改前 · '+esc(before.checkedAt)+'</figcaption><a href="../baseline/'+esc(b.screenshot)+'"><img loading="lazy" alt="整改前公开页面" src="../baseline/'+esc(b.screenshot)+'"></a></figure><figure><figcaption>整改后 · '+esc(after.checkedAt)+'</figcaption><a href="../live/'+esc(name)+'"><img loading="lazy" alt="补齐源图后的公开页面" src="../live/'+esc(name)+'"></a></figure></div></section>';
}
fs.writeFileSync(out+'/index.html',html);save(out+'/validation.json',{generatedAt:new Date().toISOString(),passed:true,actualPublicCaptures:true,pairs});
console.log(JSON.stringify({passed:true,pairs:pairs.length,report:path.join(out,'index.html')}));
