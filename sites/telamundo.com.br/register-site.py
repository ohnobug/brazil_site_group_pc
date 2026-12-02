import json,os,uuid
from sqlalchemy import select,insert,update,func
from app.storage import Database,sites,state
from app.schemas import Site
from app.analytics import Analytics
db=Database(os.environ['DATABASE_URL']);domain='telamundo.com.br'
with db.connect() as connection:
 revision=db.lock(connection)
 existing=connection.execute(select(sites.c.data).where(sites.c.domain==domain)).scalar_one_or_none()
 if existing:
  assert existing.get('referenceUrl')=='https://github.com/viliusle/miniPaint','Domain reserved by another task'
  site=existing;created=False
 else:
  site=Site.model_validate({'id':str(uuid.uuid5(uuid.NAMESPACE_URL,'brazil-site-group:'+domain)),'name':'TelaMundo · 独立图片编辑器','domain':domain,'language':'pt-BR','timezone':'America/Sao_Paulo','enabled':False,'description':'Editor de imagens online em português brasileiro, com camadas, texto, filtros e exportação PNG/JPG/WebP. Baseado no miniPaint.','notes':'独立系统：miniPaint 4.14.3，GitHub 3508 星（2026-12-02）。独立容器 brazil-telamundo-editor；由站群 Nginx 配置管理域名与启停，不使用文章/广告模块。访问：https://telamundo.com.br/ 。不支持原生 PSD/PSB 读写。','referenceUrl':'https://github.com/viliusle/miniPaint','enabledModules':[]}).model_dump()
  ordinal=connection.execute(select(func.max(sites.c.ordinal))).scalar_one()
  connection.execute(insert(sites).values(id=site['id'],domain=domain,enabled=False,ordinal=(ordinal+1 if ordinal is not None else 0),data=site))
  connection.execute(update(state).where(state.c.id==1).values(revision=revision+1));created=True
analytics=Analytics(db);analytics.ensure(site)
print(json.dumps({'created':created,'site':site,'tracker':analytics.tracker(site)},ensure_ascii=False))
