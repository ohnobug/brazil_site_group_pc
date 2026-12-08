const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),folder=path.join(root,'reports/ph-bd-portals-2026-12-08');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const domains=fs.readFileSync(path.join(folder,'domains.txt'),'utf8').trim().split(/\s+/);
const before=JSON.parse(fs.readFileSync(path.join(folder,'runtime-before.json'),'utf8'));
const used=new Set(before.native.sites.map(s=>{try{return new URL(s.referenceUrl).hostname.replace(/^www\./,'')}catch{return ''}}));
const archive='E:/brazil_site_group/competitor-mirrors/2026-12-04';
const all=JSON.parse(fs.readFileSync(path.join(archive,'summary.json'),'utf8')).sites;
const candidates=all.filter(s=>!used.has(s.domain)&&s.status==='complete'&&s.pages>=17&&s.pages<=60)
 .sort((a,b)=>(b.pages>=20)-(a.pages>=20)||a.failedAssets-b.failedAssets||b.pages-a.pages||a.domain.localeCompare(b.domain));
if(candidates.length<60)throw Error('Not enough unused complete sources');
const selected=candidates.slice(0,60).sort((a,b)=>sha(a.domain).localeCompare(sha(b.domain)));
const sites=domains.map((domain,i)=>{
 const key=domain.split('.')[0],market=i<30?'PH':'BD',reference=selected[i].domain;
 return {id:'region_'+key,key,name:key.replace(/(slots|bet)$/,' $1').replace(/\b\w/g,c=>c.toUpperCase()),domain,reference,referenceUrl:'https://'+reference+'/',sourceCaptureStatus:'complete',capturedResponses:selected[i].pages,sourcePages:0,language:market==='PH'?'en-PH':'bn-BD',timezone:market==='PH'?'Asia/Manila':'Asia/Dhaka',country:market,layout:i%12,palette:i%15};
});
for(const s of sites){const m=JSON.parse(fs.readFileSync(path.join(archive,s.reference,'_mirror/manifest.json'),'utf8'));s.sourcePages=new Set(m.pages.filter(p=>p.status===200&&p.file?.endsWith('.html')).map(p=>p.file)).size;}
if(new Set(sites.map(s=>s.reference)).size!==60||sites.some(s=>used.has(s.reference)))throw Error('Source reused');
fs.writeFileSync(path.join(folder,'mapping.json'),JSON.stringify({createdAt:new Date().toISOString(),unusedReferencesSelected:60,existingSourcesExcluded:[...used].filter(Boolean),sourcePages:sites.reduce((n,s)=>n+s.sourcePages,0),sites},null,2)+'\n');
fs.writeFileSync(path.join(folder,'PLAN.md'),`# 菲律宾与孟加拉 60 站\n\n菲律宾 30 站面向菲律宾用户，英语 en-PH、Asia/Manila；孟加拉 30 站面向孟加拉用户，孟加拉语 bn-BD、Asia/Dhaka。60 个竞争源各分配一次，排除当前 55 站已用来源。\n\n以已有采集材料的信息结构、游戏图片为参考，使用项目原生 NestJS/EJS 和后台发布数据；地区内容重新编辑，巴西支付、证件、金额、促销和牌照表述不作为本地服务承诺。页面提供游戏介绍和操作知识，不伪造登录、充值或下注功能。\n\n基线标签 checkpoint/ph-bd-portals-20261208 已推送；PC 基线 962e56373c67126290c895b612eed6c0e1d2c6dd。大改独立提交，发布前再次检查并保留并发发布。代码回退保留文章、图片、数据库和采集记录。\n`);
console.log(JSON.stringify({sites:60,pages:sites.reduce((n,s)=>n+s.sourcePages,0),countries:['PH','BD'],unusedOnly:true}));
