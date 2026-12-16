"""Audit all existing origin routes without executing analytics or clicking ads."""
from pathlib import Path
import json,os,subprocess,sys
ROOT=Path(__file__).resolve().parents[1];REPORT=Path('E:/brazil_site_group/reports/promotion-more-slots-20261216');host=sys.argv[1]
domains=[x['domain'] for x in json.loads((ROOT/'reports/promotions-20261216'/(host+'.json')).read_text(encoding='utf8'))['verified'] if x['ok']];regions=json.loads((ROOT/'deploy/promotions-20261216/domains.json').read_text(encoding='utf8'));markets=json.loads((ROOT/'deploy/promotions-20261216/markets.json').read_text(encoding='utf8'));codes={'巴西':'BR','印度尼西亚':'ID','菲律宾':'PH','孟加拉国':'BD'}
items=[{'domain':d,'country':codes[regions[d]],'url':markets[codes[regions[d]]]['url']} for d in domains]
program='''import json,subprocess,concurrent.futures
items=json.loads(PAYLOAD)
def check(i):
 d=i['domain']
 try:
  r=subprocess.run(['curl','--silent','--show-error','--insecure','--noproxy','*','--resolve',d+':443:127.0.0.1','--max-time','20','-w','\\n%{http_code}','https://'+d+'/?release=gif2'],capture_output=True,text=True,timeout=25)
  html,_,status=r.stdout.rpartition('\\n')
  ok=status=='200' and 'site.js?v=gif2' in html and 'data-country-promotion="'+i['country']+'"' in html and i['url'] in html and 'sponsored nofollow noopener noreferrer' in html
  return {'domain':d,'country':i['country'],'status':status,'passed':ok,'error':r.stderr[-160:]}
 except Exception as e:return {'domain':d,'passed':False,'error':str(e)}
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:rows=list(pool.map(check,items))
print(json.dumps({'count':len(rows),'passed':sum(x['passed'] for x in rows),'rows':rows}))
'''.replace('PAYLOAD',repr(json.dumps(items)))
if host=='217.216.112.216':
 import paramiko
 client=paramiko.SSHClient();client.load_host_keys('E:/brazil_site_group/reports/regional-100-2026-12-15/known_hosts');client.set_missing_host_key_policy(paramiko.RejectPolicy());client.connect(host,username='root',password=os.environ['PROMOTION_SSH217_PASSWORD'],look_for_keys=False,allow_agent=False,timeout=20)
 _,out,err=client.exec_command('python3 -u -',timeout=300);out.channel.sendall(program.encode());out.channel.shutdown_write();raw=out.read().decode();error=err.read().decode();rc=out.channel.recv_exit_status();client.close();assert rc==0,error
else:
 p=subprocess.run(['ssh.exe','-i','C:/Users/22815/.ssh/gitee','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','root@'+host,'python3','-u','-'],input=program,text=True,capture_output=True,timeout=300);assert p.returncode==0,p.stderr;raw=p.stdout
result=json.loads(raw);(REPORT/('origin-'+host+'.json')).write_text(json.dumps(result,indent=2),encoding='utf8');print(json.dumps({'host':host,'count':result['count'],'passed':result['passed'],'failures':[x for x in result['rows'] if not x['passed']]}));sys.exit(0 if result['count']==result['passed'] else 1)
