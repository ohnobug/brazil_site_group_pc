const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const folder='reports/sixty-distinct-design-2026-12-09',out='E:/brazil_site_group/reports/sixty-distinct-design-2026-12-09';
const read=f=>JSON.parse(fs.readFileSync(folder+'/'+f,'utf8'));
const production=read('production.json'),verification=read('verify.json'),live=read('live/qa.json');
if(live.results.length!==120||live.results.some(r=>!r.passed)||verification.validation.sites!==60||verification.validation.existingSitesChecked!==55)throw Error('Release checks incomplete');
const checkpoint='checkpoint/sixty-distinct-design-20261209';const commits=execFileSync('git',['rev-list',checkpoint+'..HEAD'],{encoding:'utf8'}).trim().split(/\s+/);const patch=execFileSync('git',['diff','--binary',checkpoint,'HEAD']);execFileSync('git',['apply','--reverse','--check'],{input:patch});
const summary={completedAt:new Date().toISOString(),pcImage:production.after.PC_IMAGE,previousPcImage:production.before.PC_IMAGE,unchangedServices:['admin','api'],sites:60,nativePages:verification.validation.pages,sourceImages:verification.validation.sourceImages,uniqueAnalyticsIds:verification.validation.uniqueAnalyticsIds,oldSitesVerified:55,localBrowserScenes:240,publicBrowserScenes:120,existingTests:118,reversePatchChecked:true,databaseChanged:false};
fs.writeFileSync(folder+'/release-summary.json',JSON.stringify(summary,null,2)+'\n');fs.writeFileSync(folder+'/public-browser-validation.json',JSON.stringify(live,null,2)+'\n');
const revert='git revert --no-edit '+commits.join(' ');
const text=`# 60站设计调整发布记录（2026-12-09）

状态：60站已发布并验证。逐站编排目录、多栏资料、封面拼贴、品牌侧栏、图片索引及章节阅读，导航、列表和阅读框架配套。共享基础图文组件；实际差异见桌面、手机和内容页截图，不以配置名称数量作为视觉验收证据。

DouPHP学习记录位于 E:/brazil_site_group/reports/douphp-design-study-2026-12-08。逐站设计对应见 DESIGN-MAP.md。本次保留所有原生文章、授权源图、URL和独立统计，不修改其他55站及TelaMundo。

验证：118项既有测试、240个本地视口场景、120个公网浏览器场景通过。隔离镜像与生产均验证 ${summary.nativePages} 篇原生全文、${summary.sourceImages} 张源图校验值、60个独立Umami ID和55个旧站。公网检查屏蔽统计请求并使用DNT，避免制造访问量。

PC镜像：${summary.pcImage}。
发布前镜像：${summary.previousPcImage}。
Admin/API保持原版本，具体镜像、摘要及服务器备份目录见 production.json；没有数据库迁移或数据回滚。

基线提交1fc084958a3cd5d29c94c9938814a2acff936bed，标签 checkpoint/sixty-distinct-design-20261209 已在大改前推送。运行时发布提交476287a5bc03ab3c9c773d25c6ca0949cf9cefaf，辅助脚本和验证记录另存于工作分支。

## 保留内容的恢复

已通过反向补丁检查，精确回退本任务代码及辅助脚本：

\`\`\`sh
${revert}
\`\`\`

线上优先复用发布前已验证镜像，仅更换PC。保留文章、图片、数据库与采集记录。若线上已有后续任务发布，先合并其变更再构建恢复版本，不能直接覆盖。服务器发布前备份：${production.checkpoint}。

图册：E:/brazil_site_group/reports/sixty-distinct-design-2026-12-09/index.html；改版前图册保留于 E:/brazil_site_group/reports/sixty-homepages-2026-12-09/index.html。
`;
fs.writeFileSync(folder+'/README.md',text);
for(const f of ['README.md','release-summary.json','production.json','candidate.json','verify.json','build-pc.json','public-browser-validation.json'])fs.copyFileSync(folder+'/'+f,out+'/'+f);
fs.mkdirSync(out+'/live-screenshots',{recursive:true});for(const name of fs.readdirSync(folder+'/live').filter(f=>f.endsWith('.png')))fs.copyFileSync(folder+'/live/'+name,out+'/live-screenshots/'+name);
const index=fs.readFileSync(out+'/index.html','utf8');fs.writeFileSync(out+'/preview-index.html',index);fs.writeFileSync(out+'/index.html',index.replaceAll('screenshots/','live-screenshots/').replace('已生成 60 / 60 站本地预览；尚未发布。点击截图查看整页。','60站已发布；以下为公网实测截图。点击查看整页。').replace('<main>','<p><a href="../sixty-homepages-2026-12-09/index.html">改版前图册</a> · <a href="DESIGN-MAP.md">逐站设计记录</a> · <a href="README.md">发布与恢复记录</a></p><main>'));
console.log(JSON.stringify(summary));
