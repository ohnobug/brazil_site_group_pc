"""Assemble the handoff only after all release gates pass."""
import json,csv,hashlib,shutil
from pathlib import Path
folder=Path(__file__).resolve().parents[1]/'reports/regional-140-2026-12-14'
out=Path('E:/brazil_site_group/reports/regional-140-2026-12-14')
def read(name):return json.loads((folder/(name+'.json')).read_text('utf8'))
def first(name):return read(name)[0]
def index(rows):return {r['domain']:r for r in rows}
countries={'ID':'印度尼西亚','PH':'菲律宾','BD':'孟加拉国','BR':'巴西'}
hosts=['46.250.237.49','216.128.173.106']
mapping=index(read('mapping')['sites']);designs=index(read('designs'))
public={};deployed={};containers={}
for host in hosts:
 live=first('public-live-'+host);runtime=read('final-'+host);verified=first('deploy-verify-'+host)
 assert live['tested']==live['passed']==live['tracker']==verified['sites']==runtime['newContainers']
 assert live['staging']==0 and verified['passed'] and verified['analyticsComplete']
 assert runtime['oldGatewayUnchanged'] and runtime['nginxTest']
 public.update(index(live['results']));deployed.update(index(verified['results']));containers.update(index(runtime['sites']))
assert read('browser-local')['passed']==560
browser=index(read('browser-public')['results'])
assert read('browser-public')['passed']==140 and all(row['passed'] and row['search'] for row in browser.values())
native=first('native-verify-46.250.237.49')
assert native['publishedArticles']==native['editableArticles']==native['publishedTasks']==1911
assert native['uniqueAnalyticsBindings']==140 and native['allLiveBodiesMatchNativeSanitizedTranslation']
assert first('native-finalize-46.250.237.49')['sites']==140
binding=index(native['perSite'])
assert set(public)==set(deployed)==set(containers)==set(mapping)==set(designs)==set(browser)==set(binding)
assert len(mapping)==140 and len(set(r['headline'] for r in designs.values()))==140
assert sum(v['images'] for v in deployed.values())==1027
assert sum(v['sitemapArticles'] for v in designs.values())==823
assert sum(v['pages'] for v in deployed.values())==1911
version=read('release-plan')
version['operations']='52057c0513960386701a61e8ce82619c1c113f7e'
version['revert']='git revert --no-edit '+' '.join(version[k] for k in ['operations','revision','designRevision','initial'])
version['revertDesign']='git revert --no-edit '+version['revision']+' '+version['designRevision']
(folder/'release-plan.json').write_text(json.dumps(version,indent=2),'utf8')
columns=['国家','域名','网站','源站 IP','语言','首页标题','后台内容数（含首页）','图片数','站点地图文章数','重复排除','短文或限定类型排除','内容来源类型','参考域名','证书到期（GMT）','HTTPS','www 跳转','浏览器打开文章和搜索','统计绑定']
lines=['# 140 站公网验收记录','', '2026 年 12 月 14 日（北京时间）','',
'全部站点使用同一套 [管理后台](https://46.250.237.49/brazil-admin/)，数据库与内容接口位于 46.250.237.49。每站运行独立 Docker 前端，非特权用户、只读根文件系统、只读媒体挂载。巴西站跨区通过已验证的 HTTPS 读取内容。','',
'[可筛选的桌面和手机预览](gallery.html) · [逐站验收清单](sites-140.csv) · [分组网址](domains.txt)','',
'| 地区 | 前端 IP | 网站 | 后台条目（含首页） | 站点地图文章 |','| --- | --- | ---: | ---: | ---: |']
urls=[]
with (folder/'sites-140.csv').open('w',newline='',encoding='utf-8-sig') as f:
 w=csv.writer(f);w.writerow(columns)
 for code,country in countries.items():
  ds=[k for k,p in mapping.items() if p['country']==code]
  ip=mapping[ds[0]]['host']
  lines.append(f'| {country} | {ip} | {len(ds)} | {sum(deployed[d]["pages"] for d in ds)} | {sum(designs[d]["sitemapArticles"] for d in ds)} |')
  urls.extend([country+'（'+str(len(ds))+' 个）','解析到：'+ip,''])
  for d in ds:
   m=mapping[d];v=deployed[d];s=designs[d]
   assert v['uniqueTracker']==browser[d]['tracker']==binding[d]['analyticsWebsiteId']
   assert browser[d]['headline']==s['headline'] and v['pages']==binding[d]['articles']
   assert v['host']==m['host'] and public[d]['language']==m['language']
   assert public[d]['sharedOmitted']==s['otherExcluded']+s['duplicates']
   assert sorted(containers[d]['dns'])==sorted([d,'www.'+d])
   urls.append('https://'+d+'/')
   w.writerow([country,d,'https://'+d+'/',ip,m['language'],s['headline'],v['pages'],v['images'],s['sitemapArticles'],s['duplicates'],s['otherExcluded'],{'partial':'部分存档','complete':'完整存档选编','original':'自编指南'}[m['sourceStatus']],m.get('reference',''),containers[d]['expires'],'通过','通过','通过','Umami 已绑定'])
  urls+=['','']
(folder/'domains.txt').write_text('\n'.join(urls).rstrip()+'\n','utf8')
lines.extend(['','## 验收范围','',
'- 140 个根域名和 140 个 www 已验证回源地址。每站一张双域名证书，浏览器按 HTTPS 打开，www 跳转到根域名。两台机器的证书续期定时器处于活动状态。','- 25 项自动测试、560 项本地浏览器检查和 140 个公网浏览器访问流程通过。逐站核对首页、推荐文章、搜索结果、站点地图、索引指令和样式。核对了 1,911 条发布内容和 1,027 个图片文件。','- 140 个独立 Umami 统计绑定均能通过发布工具读取，浏览器检查了跟踪 ID 并禁止发送测试浏览量。普通后台界面的实时统计读数还未核验。没有新建 Cloudflare Token。','',
'## 内容与设计','',
'采用 8 种首屏构图，组合不同的导航、栏目和文章布局。每个站有自己的标题、导读和主题配置。使用同一套维护代码。首页使用自绘矢量图或文字索引，部分正文存档图仍可能保留来源标识。','',
'130 个站使用未分配的不同参考来源，其中 94 个来自完整存档，36 个来自部分存档。其余 10 个站使用自编指南。内容经过自动翻译和结构检查，未由母语编辑逐篇审核，未核验存档素材的再发布授权。','',
'每站地图包含独立首页与筛选出的文章。合计 140 个首页和 823 个文章网址。785 个重复版本和 163 个短文或限定类型页面保留在后台和阅读路径中，设置 noindex。搜索引擎是否实际收录、收录时间和排名尚未确认。','',
'## 版本和回退','',
'| 用途 | 标识 |','| --- | --- |',f'| 初始基线 | {version["baseline"]} |',f'| 制作前标签 | {version["checkpoint"]} |',f'| 初版实现 | {version["initial"]} |',f'| 逐站设计前标签 | {version["designBaseline"]} |',f'| 改版及预览镜像版本 | {version["designRevision"]} |',f'| 正式发布前标签 | {version["preHttps"]} |',f'| 正式前端版本 | {version["revision"]} |',f'| 发布与验收脚本 | {version["operations"]} |',
f'| 两台服务器的正式镜像 | {read("final-"+hosts[0])["imageId"]} |',
'','在只包含本次改动的发布分支上，以下命令按相反顺序撤销代码与部署脚本。执行前需核对后续提交是否依赖这些改动。','',
'```shell',version['revert'],'```','',
'线上按单个站点恢复。以下以亚太服务器的 pgangsoka.com 为例，先用不带 --apply 的命令核对新旧镜像。两台机器都已通过单站回退预检，未实际执行回退。','',
'```shell','python3 /opt/brazil-site-group/deploy/restore-regional140-20261214.py pgangsoka.com','python3 /opt/brazil-site-group/deploy/restore-regional140-20261214.py pgangsoka.com --apply','```','',
'命令复用该域名的已验证预览镜像并恢复禁止收录，保留证书、其他站、文章、图片、数据库和采集记录。服务器快照位于 /opt/brazil-site-group/backups/regional140-20261214/。本批次路由独立维护在 nginx/regional140.conf。巴西共享配置更新时曾清除早期追加的路由，已改为独立文件并完成复验。','',
'对比记录确认原有 85 个亚太容器、18 个巴西容器及两个原始共享网关文件保持一致。中央库旧站的站点、文章、分类、发布任务、广告和统计绑定逐项摘要相同。巴西本地库的旧站数量和绑定未变，验收期间其文章及发布记录有新增，本次未向该库写入或回滚数据。',''])
(folder/'README.md').write_text('\n'.join(lines),'utf8')
for name in ['README.md','sites-140.csv','domains.txt','release-plan.json','designs.json','browser-public.json','browser-local.json','runtime-before.json','production-before.json']+['final-'+h+'.json' for h in hosts]+['public-live-'+h+'.json' for h in hosts]:
 shutil.copyfile(folder/name,out/name)
local=folder/'README.md'
local.write_text(local.read_text('utf8').replace('[可筛选的桌面和手机预览](gallery.html)','本地预览见交付目录中的 gallery.html（由 scripts/preview-index-regional140.py 生成）'),'utf8')
print(out,'140 sites verified')
