const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),folder=path.join(root,'reports/benchmark-batch1-2026-12-04'),file=path.join(folder,'ledger.json'),data=JSON.parse(fs.readFileSync(file,'utf8'));
if(process.argv.includes('--managed')){for(const s of data.sites)if(s.siteId)s.phase='已接入后台，待绑定域名';}
data.updatedAt=new Date().toISOString();fs.writeFileSync(file,JSON.stringify(data,null,2)+'\n');
const selected=data.sites.filter(s=>s.siteId),pending=data.sites.filter(s=>!s.siteId);
const text=`# 站点对标与制作台账\n\n已采集可用站点 ${data.sourceTotal} 个；本批选用 ${selected.length} 个；剩余待选 ${pending.length} 个。对标标记不表示复制原站代码。\n\n## 首批五站\n\n| 新站 | 对标网站 | 新布局 | 状态 | 候选域名 | 预览 |\n|---|---|---|---|---|---|\n${selected.map(s=>`| ${s.siteName} | https://${s.reference}/ | ${s.template} | ${s.phase} | ${s.proposedDomain}（待注册绑定） | ${s.preview} |`).join('\n')}\n\n## 剩余待选 ${pending.length} 站\n\n| 对标域名 | 已采集页面 | 采集状态 | 制作状态 |\n|---|---:|---|---|\n${pending.map(s=>`| ${s.reference} | ${s.capturedPages} | ${s.captureStatus} | 待选择 |`).join('\n')}\n\n记录源：ledger.json。后台通过站点的 referenceUrl 和 notes 保存同一对标关系，模板按稳定站点 ID 关联。新品牌、EJS、CSS、插画与初始文章均为本项目新制作。\n`;
fs.writeFileSync(path.join(folder,'ledger.md'),text);console.log(JSON.stringify({selected:selected.length,remaining:pending.length,table:path.join(folder,'ledger.md')}));
