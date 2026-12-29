from transport import *
import io,tarfile
app=Path('../../pc-expand60-20261229')
paths=['dist/src/web.module.js','dist/src/jogonova.js','views/jogonova/page.ejs','views/jogonova/guide.ejs','views/article.ejs']
if __name__=='__main__':
 f=io.BytesIO()
 with tarfile.open(fileobj=f,mode='w:gz') as t:
  for name in paths:t.add(app/name,arcname=name)
 print(remote(0,"mkdir -p /opt/brazil-traffic-report/audits/expand60-1229/release/patch && cd /opt/brazil-traffic-report/audits/expand60-1229/release/patch && tar xzf - && chmod -R go-w .",f.getvalue()))
 stage(0,['retry60.py','preview60.sh','smoke60.py'])
 go(0,"(nohup python3 -u retry60.py harbor2 harbor >harbor2.log 2>&1 </dev/null & ); bash preview60.sh")
