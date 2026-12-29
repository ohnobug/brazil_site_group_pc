import json,datetime
from pathlib import Path
base=Path(r'E:\brazil_site_group\reports\expand60-20261229\full615\todo')
p=base/'sites'/'mapadosslots.com.br.json'
j=json.loads(p.read_text(encoding='utf8'))
ev={'time':datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).isoformat(timespec='seconds'),'domain':'mapadosslots.com.br','stage':'路径已复检','proof':{'public_home_status':200,'public_detail_status':200,'detail_response_bytes':124683,'detail_response_time_ms':80,'production_image':'brazil-site-group-pc:mapa-light-7aefcb28','fix':'文章详情先走单页接口，避免整站快照读取','scope':'只改前台读取路径，未修改 articles、published 或正文图片','rollback':'git revert 7aefcb28'}}
j['status']='路径已复检';j['evidence'].append(ev);p.write_text(json.dumps(j,ensure_ascii=False,indent=1),encoding='utf8')
with (base/'events.jsonl').open('a',encoding='utf8') as f:f.write(json.dumps(ev,ensure_ascii=False)+'\n')
