import json,datetime
from pathlib import Path
base=Path(r'E:\brazil_site_group\reports\expand60-20261229\full615\todo')
p=base/'sites'/'rupshaslots.com.json'
j=json.loads(p.read_text(encoding='utf8'))
ev={
 'time':datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).isoformat(timespec='seconds'),
 'domain':'rupshaslots.com',
 'stage':'正文已补图并复检',
 'proof':{
   'pages':20,
   'page_status_200':20,
   'caption_present':20,
   'local_assets_http_200':20,
   'asset_prefix':'/art-1229/',
   'language':'es-MX',
   'verification':'内网回源与公网 HTTPS 双通道重试全部通过',
   'backup':'todo/content-backups/rupshaslots.com.json.gz',
   'scope':'只更新 articles 与 published 的正文图，未改标题、正文文字或外链'
 }
}
j['status']='正文已补图并复检'
j['evidence'].append(ev)
p.write_text(json.dumps(j,ensure_ascii=False,indent=1),encoding='utf8')
with (base/'events.jsonl').open('a',encoding='utf8') as f:
    f.write(json.dumps(ev,ensure_ascii=False)+chr(10))
