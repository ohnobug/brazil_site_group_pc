import base64,hashlib,os,subprocess,sys,gzip,concurrent.futures,json,shlex
from pathlib import Path
hosts=['216.128.173.106','46.250.237.49','217.216.112.216']
def remote(i,cmd,content=b''):
 if isinstance(content,str):content=content.encode()
 if i!=2:
  r=subprocess.run(['ssh.exe','-i',str(Path.home()/'.ssh/gitee'),'-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ServerAliveInterval=15','-o','ConnectTimeout=12','root@'+hosts[i],cmd],input=content,capture_output=True,timeout=950)
  if r.returncode:raise RuntimeError((r.returncode,r.stderr[-800:]))
  return r.stdout
 import paramiko
 class Pin(paramiko.MissingHostKeyPolicy):
  def missing_host_key(self,c,h,k):
   if base64.b64encode(hashlib.sha256(k.asbytes()).digest()).decode().strip('=')!='w2q9AVtOUzgpdjdPh69FwtqbIHh25MjvE7UF6mZSh/s':raise ValueError('Unexpected host key')
 with paramiko.SSHClient() as c:
  c.set_missing_host_key_policy(Pin())
  c.connect(hosts[i],username='root',password=os.environ['SLOTS_DEPLOY_PASS'],look_for_keys=False,allow_agent=False,timeout=16)
  a,b,e=c.exec_command(cmd,timeout=600)
  if content:a.write(content);a.flush()
  a.channel.shutdown_write()
  out=b.read()
  if b.channel.recv_exit_status():raise RuntimeError((e.read()[-800:],out[-450:]))
  return out
def db(i,sql):
 cont=['brazil-site-group-production-mysql-1','brazil-site-group-mysql-1'][i]
 return remote(i,'gzip -dc | docker exec -i '+cont+''' sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql --default-character-set=utf8mb4 --batch --raw --skip-column-names -uroot "$MYSQL_DATABASE"' ''',gzip.compress(sql.encode(),compresslevel=3)).decode()
def pull(label):
 f=label+'.jsonl'
 data=gzip.decompress(remote(0,'gzip -c /opt/brazil-traffic-report/audits/expand60-1229/'+f))
 Path(f).write_bytes(data);print(f,len(data.splitlines()))
def snap(i):
 data=remote(i,"docker ps --no-trunc --format '{{.Names}}\t{{.Image}}\t{{.ID}}'")
 Path('versions'+str(i)+'.tsv').write_bytes(data)
 print(i,len(data.splitlines()))

