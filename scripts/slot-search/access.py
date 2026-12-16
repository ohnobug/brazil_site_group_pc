"""Pinned SSH connections to the three existing publishing origins."""
import json, os, sys, subprocess
from pathlib import Path
HOSTS={'asia':('216.128.173.106','brazil-site-group-production-nginx-1','/opt/brazil-site-group/nginx'),
       'br':('46.250.237.49','brazil-site-group-nginx-1','/opt/brazil-site-group/nginx'),
       'new':('217.216.112.216','br-id100-edge','/opt/br-id100/conf')}
def remote(name,body):
    host,edge,folder=HOSTS[name]
    src=f'EDGE={edge!r}\nFOLDER={folder!r}\n'+body
    if name=='new':
        import paramiko
        with paramiko.SSHClient() as c:
            c.load_host_keys(os.environ['SLOT_KNOWN_HOSTS'])
            c.connect(host,username='root',password=os.environ['SLOTS_DEPLOY_PASS'],look_for_keys=False,allow_agent=False,timeout=20)
            i,o,e=c.exec_command('python3 -u -',timeout=600)
            i.channel.sendall(src.encode())
            i.channel.shutdown_write()
            result=o.read()
            if o.channel.recv_exit_status():
                raise RuntimeError(e.read().decode()[-800:])
            return result
    return subprocess.run(['ssh.exe','-i',str(Path.home()/'.ssh/gitee'),'-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ConnectTimeout=15','root@'+host,'python3 -u -'],input=src.encode(),stdout=subprocess.PIPE,check=True,timeout=650).stdout
if __name__=='__main__':
    sys.stdout.buffer.write(remote(sys.argv[1],sys.stdin.read()))
