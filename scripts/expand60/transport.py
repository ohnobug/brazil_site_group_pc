from publish import *
def stage(i,names):
 import io,tarfile
 f=io.BytesIO()
 with tarfile.open(fileobj=f,mode='w:gz') as t:
  for name in names:t.add(name,arcname=Path(name).name)
 content=f.getvalue()
 dr=['/opt/brazil-traffic-report/audits/expand60-1229','','/opt/expand60-1229'][i]
 print(i,len(content),flush=True)
 print(remote(i,f"umask 077; mkdir -p {dr}; cd {dr} && tar xzf - && echo staged",content).decode())
def go(i,cmd):
 dr=['/opt/brazil-traffic-report/audits/expand60-1229','','/opt/expand60-1229'][i]
 print(remote(i,f'cd {dr} && '+cmd).decode(),flush=True)
if __name__=='__main__':
 stage(0,['check.py','batch.json'])
 go(0,"python3 -u check.py pilot all "+' '.join(d for d in pilot if batch[d]['stack']!='b100'))

