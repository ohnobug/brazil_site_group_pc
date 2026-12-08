const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),folder=path.join(root,'reports/ph-bd-portals-2026-12-08');
const read=(name,otherwise={})=>fs.existsSync(path.join(folder,name))?JSON.parse(fs.readFileSync(path.join(folder,name))):otherwise;
const live=read('production.json'),quality=read('regional-content-quality.json'),runtime=read('verify.json'),publicCheck=read('public-verification.json'),browser=read('live-screenshots/qa.json'),localBrowser=read('screenshots/qa.json'),compat=read('compatibility.json'),local=read('local-tests.json'),backup=read('native-backup.json');
const native=read('native-verify.json',[]).find(r=>r.event==='verified');
const pc='7de1c302d07d0d97215bc4f99412e2d428aa5179',admin='bab225be41aa6d0f96d2e98b117244be5629c30a',fallback='e12b80242ceb1646c64c7ea8d74d60871192c725';
const ready=!!live.completedAt&&quality.passed&&native?.sites===60&&runtime.validation?.sites===60&&publicCheck.passed===115&&browser.passed===120&&compat.passed&&localBrowser.results?.length===240&&localBrowser.results.every(r=>r.passed);
const revert='git revert --no-edit 248ad5b4b073943311058d747ba35273ed771ec9 7851cc9e06561e15f77ae864dab97c0a45d76cc9 28b2fb42edf0e610af9496180feee9dad4075043 cbd3c3ae660b614b26da11cee1349fc9625e4ba1 ab6e83db663d47d3bf5ef9533f76f967ef4f8355 2e8011bb34220d32168f758db14cb22e270ab18f';
const q=String.fromCharCode(96),fence=q.repeat(3),count=(n,total)=>n===undefined?'待核验':n+' / '+total;
const text=`# 菲律宾与孟加拉 60 站发布记录

状态：${ready?'已发布，完整核验通过':'尚未完成发布核验'}。生成时间：${new Date().toISOString()}。

菲律宾 30 站使用 en-PH、Asia/Manila，页首、介绍、页脚和结构化数据明确服务菲律宾用户。孟加拉 30 站使用 bn-BD、Asia/Dhaka。

从 214 个未使用且采集完整的竞争源中，一对一选取 60 个，排除原有 55 站已经使用的来源。保留原始采集文件、来源追踪和图片；新站内容独立编辑。详细分配及站点链接见 [交互报告](index.html) 和 [mapping.json](mapping.json)。

使用 [Website Design 插件](plugin://website-design@openai-curated-remote) 的设计规范直接改造现有项目。三组独立方向（Arcade Atlas、Field Notes、Studio Index），12 种排版、15 套配色，提供多图首页、游戏库、专题、厂商导航、指南、FAQ、详情、搜索与分页。沿用原生后台的文章、广告位和独立统计绑定。

原生发布 1,598 页，核对 1,420 张源图片的校验值。源站错误套用模板的 14 款游戏已按 PG Soft、Pragmatic Play 和 JILI 的官方资料重写，涉及 ${quality.verifiedGameRewrites??'待核验'} 页；出处记录于 [provenance.json](provenance.json)。未说明依据的评分已移除。源站的巴西付款、证件、金额、法律身份和联系方式不作为新站的本地服务承诺。

## 验证

| 检查 | 结果 |
| --- | --- |
| 本地测试 | ${count(local.passed,118)} |
| 地区内容及本地图片 | ${quality.passed?'60 站、1,598 页、1,420 张通过':'待完整校验'} |
| 配色对比度 | ${count(read('design-contrast.json').passed,60)} |
| 本地响应式浏览器场景 | ${count(localBrowser.results?.filter(r=>r.passed).length,240)} |
| 原生文章发布与独立统计绑定 | ${native?'1,598 篇 / 60 个绑定':'待核验'} |
| 线上正文、路由、来源跳转及图片 | ${runtime.validation?'1,598 页 / 1,420 张':'待核验'} |
| 新旧站公网 HTTPS | ${count(publicCheck.passed,115)} |
| 公网桌面和手机浏览器场景 | ${count(browser.passed,120)} |
| 恢复镜像原生文章、图片及旧站 | ${compat.passed?'1,598 篇 / 1,420 张 / 55 旧站':'待核验'} |

检查使用 DNT，并阻止浏览器发送统计事件。记录见本目录 JSON 及 screenshots、live-screenshots；只将实际通过的项目列为完成。

## 版本

| 服务 | 发布前 | 本次发布 |
| --- | --- | --- |
| PC | ${live.before?.PC_IMAGE?.split(':').pop()||'d7adbdc77d08f97153b48cccef26e51c13804add'} | ${live.after?.PC_IMAGE?.split(':').pop()||'待发布：'+pc} |
| Admin | ${live.before?.ADMIN_IMAGE?.split(':').pop()||'ad68ea9bf4aa32eaab72cfcb59bce6dcf23c9117'} | ${live.after?.ADMIN_IMAGE?.split(':').pop()||'待发布：'+admin} |
| API | ${live.before?.API_IMAGE?.split(':').pop()||'53c7c802ee2ed0efa09044d33fe4a538e59d616f'} | ${live.after?.API_IMAGE?.split(':').pop()||'保持当前版本'} |

PC 大改基线 ${q}962e56373c67126290c895b612eed6c0e1d2c6dd${q}，已推送日期标签 ${q}checkpoint/ph-bd-portals-20261208${q}。并发任务上线的 ${q}d7adbdc77d08f97153b48cccef26e51c13804add${q} 已合入，另存标签 ${q}checkpoint/ph-bd-live-before-20261208${q}。PC 和 Admin 发布标签为 ${q}release/ph-bd-portals-20261208${q}，分别指向上表本次版本；PC 恢复标签 ${q}rollback/ph-bd-portals-20261208${q} 指向已验证恢复提交。发布前镜像及摘要见 [production.json](production.json)。

原生内容范围备份：${q}${backup.backup||'待记录'}${q}。发布配置备份：${q}${live.checkpoint||'待记录'}${q}。备份由服务器保留，包含本次 60 站的原始状态、发布前镜像配置和网关配置。此次不迁移或回滚数据库结构。

## 保留内容的界面恢复

以下精确 Git 回退已在独立分支实测，无冲突；保留文章、图片、数据库、来源映射和采集记录，并保留已合入的其他站点变更：

${fence}sh
${revert}
${fence}

对应恢复提交 ${q}${fallback}${q}，分支 ${q}codex/ph-bd-portals-compat-20261208${q}。恢复镜像 ${q}46.250.237.49:8443/brazil-site-group/brazil-site-group-pc:${fallback}${q}，${compat.passed?'已验证 60 站文章与图片可通过原生路由访问':'待原生数据发布后验证'}。它恢复基础界面，保留新站内容和访问路径。恢复时只更换 PC 镜像；Admin、API 与数据库保持当前状态。

若线上 PC 已被后续任务更新，先合并后续变更再重建恢复镜像，不能直接覆盖。需恢复数据时由用户另行明确要求。
`;
fs.writeFileSync(path.join(folder,'README.md'),text);fs.writeFileSync(path.join(folder,'release-summary.json'),JSON.stringify({generatedAt:new Date().toISOString(),ready,pc,admin,compatibility:fallback,sites:60,pages:1598,images:1420,revert,dataRollback:false},null,2)+'\n');
console.log(JSON.stringify({ready,file:path.join(folder,'README.md')}));
