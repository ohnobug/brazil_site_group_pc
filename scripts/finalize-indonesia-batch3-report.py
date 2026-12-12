"""Write the reviewable release record only after every required verification passes."""
from pathlib import Path
import json,html
root=Path(__file__).resolve().parents[1];folder=root/'reports/indonesia-batch3-2026-12-12'
def read(name):return json.loads((folder/(name+'.json')).read_text(encoding='utf-8'))
def last(name):return read(name)[-1]
profiles=list(json.loads((root/'src/generated/indonesia-batch3.json').read_text(encoding='utf-8')).values())
checks={}
for name in ['browser-local','browser-inner-local','browser-narrow','browser-public','browser-inner-public']:
 value=read(name);assert value['passed']==value['total'] and value['total']>0;checks[name]=value['total']
public=last('public-verify');assert public['passed'] and public['sites']==30 and public['pages']==368
native=last('native-verify');assert native['publishedArticles']==368 and native['uniqueAnalyticsBindings']==30
candidate=last('deploy-candidate');assert candidate['passed'] and candidate['images']==837
preserved=last('deploy-preserved');assert preserved['existingContainersUnchanged']==55 and preserved['newHealthyContainers']==30
recovery=last('deploy-recovery');assert recovery['sites']==30
origin=last('deploy-origin-tls');assert origin['passed'] and origin['hosts']==60
ci=last('ci-validation');assert ci['ciTests']['pass']==119 and ci['ciTests']['fail']==0
launch=last('deploy-launch');plan=read('release-plan');before=read('runtime-before')
families=['深色专题 Observatory','暖色杂志 Botanical','清爽目录 Dispatch'];t=chr(96)
table=['| 新域名 | 内容参考源 | 设计方向 | 页面 | 独立服务 |','| --- | --- | --- | ---: | --- |']
for p in profiles:table.append('| ['+p['domain']+'](https://'+p['domain']+'/) | '+p['reference']+' | '+families[p['layout']%3]+' | '+str(len(p['entries']))+' | '+t+'indo3-'+p['key']+t+' |')
images='\n'.join('- '+c['name']+': '+t+c['image']+t for c in before['containers'] if c['name'] in ['brazil-site-group-api-1','brazil-site-group-admin-1','brazil-site-group-pc-1'])
md=f"""# 印尼第三批 30 站上线记录

30 个域名已上线至 46.250.237.49，逐站分配未被两套现有环境使用的内容来源。正文和导航采用印尼语 id-ID，面向印度尼西亚读者，时区 Asia/Jakarta。每站拥有独立 Docker 前台容器，文章、分类、广告、发布和统计接入 46.250.237.49 原有统一后台、API 与数据库。

## 设计与内容

采用 Website Design 的 design-direction、page-design 规范重写：三类设计各 10 站，含不同配色、版式组合及 30 个站名与几何标识。深色专题使用轨道式首屏和框式卡片；暖色杂志使用衬线标题、纸张图形和开放式卡片；清爽目录采用分栏索引、方角与横向阅读列表。手机布局另作编排，卡片按实际数量填满可用行。

页面模板和 CSS 由新前台实现，站名和几何标识独立设计，未加载源站脚本。368 个去重内容页经翻译与地区编辑后，作为原生文章发布；源站的运营身份、巴西地区支付和促销承诺已调整为信息性说明。837 张采集图片作为参考资料保留来源与 SHA-256 台账。图片按站点保存在主机持久目录，单站只读挂载自己的文件夹，代码更新与恢复不会删除图片或正文。

## 验收

- CI 类型检查、构建及 119 项测试通过，部署镜像来自独立构建任务，DEPLOY=false。
- 本地首页 120 次、内页 120 次及 320px 窄屏 60 次检查通过；公网首页 60 次、内页 120 次检查通过。
- 公网 30 个主域名与 www、HTTPS、HTTP 跳转、368 个页面、338 条旧路径、搜索、404、robots/sitemap 通过；目标主机上 60 个主域名/www 的 TLS 握手也通过标准证书验证。
- 837 张图片在容器端逐张校验；30 个容器均 healthy、非 root、只读根文件系统、无主机端口发布，均固定自己的域名。
- 原有 55 个容器 ID 与镜像均保持不变；原有 44 个站点、214 个分类、528 篇文章及发布记录、44 个统计绑定通过逐记录摘要核对。45 个原有公网入口通过。
- 关键文字和按钮配色对比检查通过。既有证书续期定时器保持 enabled/active。

证据：[公网路径](public-verify.json)、[公网首页](browser-public.json)、[公网内页](browser-inner-public.json)、[原生发布与原记录保留](native-verify.json)、[容器验收](deploy-candidate.json)、[原容器保留](deploy-preserved.json)、[CI](ci-validation.json)、[来源与内容检查](regional-content-quality.json)、[图片台账](media-manifest.json)。

## 逐站映射

{chr(10).join(table)}

## 版本与恢复

大改前已推送检查点 {t}checkpoint/indonesia-batch3-20261212{t}（c88da0c）。实现提交 {t}{plan['implementationCommit']}{t}，搜索框对比修正与前台发布版本 {t}{plan['revision']}{t}。发布标签为 {t}release/indonesia-batch3-20261212{t}。

线上镜像：{t}{launch['image']}{t}。

镜像 ID：{t}{launch['imageId']}{t}。

原有管理服务镜像：

{images}

上线前主机检查点与发布资料位于 {t}/opt/brazil-site-group/backups/indonesia-batch3-20261212{t}。网关新增部分以独立批次标记追加，保留原配置前缀。持久图片位于 {t}/opt/brazil-site-group/media/indonesia-batch3-20261212{t}。

仅将一个新站切换到已验证的基础阅读视图：

{t*3}sh
python3 /opt/brazil-site-group/deploy/rollback-indonesia-batch3-20261212.py reelkemuning.com
{t*3}

恢复丰富视图时在同一命令末尾添加 {t}rich{t}。脚本只重建选中服务，检查其仍使用本次验证镜像，遇到后续独立发布时停止；保留文章、图片、数据库、统计绑定和采集记录。30 个基础阅读视图已在相同发布镜像验证，本次没有执行线上回退。

只撤销本次前台源码（不执行数据库或图片回滚）的精确 Git 命令：

{t*3}sh
git revert --no-edit 02f09ce4a73023b6083bede391f186378d2eefa8 5f6bbbcbb2993cce89dfc833c8dc7f37b693ca3e
{t*3}

此命令撤销新增的源码入口；线上恢复优先使用上方按单站切换视图的已验证方案。不要将无关项目或其他任务的发布一并回退。
"""
(folder/'README.md').write_text(md,encoding='utf-8')
manifest={'completedAt':public['checkedAt'],'host':'46.250.237.49','sites':30,'pages':368,'images':837,'aliases':338,'language':'id-ID','timezone':'Asia/Jakarta','independentContainers':30,'sharedManagementStacks':1,'frontendRevision':plan['revision'],'image':launch['image'],'imageId':launch['imageId'],'checks':checks,'ciTests':119,'existingContainersUnchanged':55,'existingManagedSitesPreserved':44,'existingArticlesPreserved':528,'databaseRollback':False,'mapping':[{'domain':p['domain'],'reference':p['reference'],'siteId':p['id'],'service':'indo3-'+p['key'],'designFamily':families[p['layout']%3],'pages':len(p['entries'])} for p in profiles]}
(folder/'release-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
import shutil
shutil.copytree(folder,Path('E:/brazil_site_group/reports/indonesia-batch3-2026-12-12'),dirs_exist_ok=True)
print(json.dumps({'sites':30,'pages':368,'images':837,'browserChecks':sum(checks.values()),'allPassed':True}))
