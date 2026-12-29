from pathlib import Path
import re,html,requests,json,concurrent.futures
batch=json.load(open('corrected.json'))
def run(d):
 s=batch[d]
 directory={'b100':'/jogos/' if s['locale']=='pt-BR' else '/permainan/'}.get(s['stack'],'/')
 r=requests.get('https://'+d+directory,timeout=32)
 text=html.unescape(r.content.decode('utf8','replace'))
 return d,r.status_code,sum(i['slug'] in text for i in s['items']),sum(i['title'] in text for i in s['items']),any(old in text for old in ('Desafios de tabuleiro','Retos de tablero','Tantangan papan','Desafios e leitura de telas'))
domains=['alunslot.com','talaslots.com','arcopg.com.br','pixeltelabr.com','arenjackpot.com','pgbokul.com','giroburiti.com','araraemjogo.com','agilaslots.com','telamundo.com.br']
with concurrent.futures.ThreadPoolExecutor(4) as pool:
 for r in pool.map(run,domains):print(*r)
