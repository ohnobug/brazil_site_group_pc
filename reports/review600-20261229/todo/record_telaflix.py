import json,datetime
from pathlib import Path
base=Path(r'E:\brazil_site_group\reports\expand60-20261229\full615\todo');p=base/'sites'/'telaflixbrasil.com.br.json';j=json.loads(p.read_text(encoding='utf8'))
ev={'time':datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).isoformat(timespec='seconds'),'domain':'telaflixbrasil.com.br','stage':'素材不足待补库','proof':{'pages':19,'language':'pt-BR','reason':'该域名 /art-1229/ 无 HTTP 200 素材，已探测 /media/、/assets/ 等路径仍无可用本地图片','scope':'未修改 articles、published、标题或正文','next':'补充该站专属本地图库后再逐页补图'}};j['status']='素材不足待补库';j['evidence'].append(ev);p.write_text(json.dumps(j,ensure_ascii=False,indent=1),encoding='utf8');(base/'events.jsonl').open('a',encoding='utf8').write(json.dumps(ev,ensure_ascii=False)+'\n')
