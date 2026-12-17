import json,re,hashlib,subprocess,fcntl,tempfile,os,sys
from pathlib import Path
ROOT=Path(sys.argv[1]);EDGE=sys.argv[2]
config=json.loads((ROOT/'promotions-20261216/config.json').read_text())
regions=config['regions']
# TelaMundo is an independent, ad-free Portuguese game magazine.
regions.pop('telamundo.com.br', None)
codes={'巴西':'BR','印度尼西亚':'ID','菲律宾':'PH','孟加拉国':'BD'}
def blocks(s):
 for m in re.finditer(r'(?m)^server\s*\{',s):
  start=m.start();i=m.end();depth=1;quote=None;esc=False
  while i<len(s) and depth:
   ch=s[i]
   if quote:
    if esc:esc=False
    elif ch=='\\':esc=True
    elif ch==quote:quote=None
   elif ch in "'\"":quote=ch
   elif ch=='{':depth+=1
   elif ch=='}':depth-=1
   i+=1
  if depth:raise RuntimeError('unbalanced')
  yield start,i,s[start:i]

def atomic(path,data):
 with tempfile.NamedTemporaryFile(dir=path.parent,delete=False) as f:f.write(data);os.fchmod(f.fileno(),0o644)
 os.replace(f.name,path)
with (ROOT/'promotions-20261216/keeper.lock').open('a') as lk:
 fcntl.flock(lk,fcntl.LOCK_EX)
 updates={}
 for path in ROOT.glob('*.conf'):
  source=path.read_text();changes=[]
  for start,end,block in blocks(source):
   match=re.search(r'server_name\s+([^;]+);',block);names=match[1].split() if match else []
   mapped={codes[regions[n.removeprefix('www.')]] for n in names if n.removeprefix('www.') in regions and regions[n.removeprefix('www.')] in codes}
   if len(mapped)!=1 or 'proxy_pass ' not in block:continue
   code=next(iter(mapped));modified=block
   if '# country-promotion-server' not in modified:
    modified=re.sub(r'(server_name\s+[^;]+;)', r'\1\n    include /etc/nginx/conf.d/promotions-20261216/'+code+'-server.inc; # country-promotion-server\n',modified,count=1)
   if '/promotions-20261216/'+code+'.inc;' not in modified:
    modified=re.sub(r'(location\s+/\s*\{)',r'\1\n        include /etc/nginx/conf.d/promotions-20261216/'+code+'.inc;',modified,count=1)
   if 'location ^~ /_country-promotion/' not in modified:
    modified=modified[:-1]+'\n    location ^~ /_country-promotion/ { alias /etc/nginx/conf.d/promotions-20261216/assets/; autoindex off; add_header Cache-Control "public, max-age=86400"; add_header X-Content-Type-Options nosniff; }\n}'
   if modified!=block:changes.append((start,end,modified))
  changed=source
  for start,end,modified in reversed(changes):changed=changed[:start]+modified+changed[end:]
  if changed!=source:updates[path]=(source.encode(),changed.encode())
 if updates:
  for p,(old,new) in updates.items():
   assert p.read_bytes()==old
   atomic(p,new)
  try:
   subprocess.run(['docker','exec',EDGE,'nginx','-t'],capture_output=True,check=True)
   subprocess.run(['docker','exec',EDGE,'nginx','-s','reload'],capture_output=True,check=True)
  except Exception:
   for p,(old,new) in updates.items():
    if p.read_bytes()==new:atomic(p,old)
   raise
 print('Maintained',len(updates),'gateway files')

