import requests,subprocess,time,sys
container=sys.argv[1]
ip=subprocess.check_output(['docker','inspect','--format','{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}',container],text=True).strip()
for d,p in [('mapadosslots.com.br','/sitemap.xml')]*3+[('pixeltelabr.com','/sitemap.xml'),('alunslot.com','/sitemap.xml')]:
 t=time.monotonic()
 r=requests.get('http://'+ip+':3000'+p,headers={'Host':d},timeout=75)
 print(d,r.status_code,r.content.count(b'<loc>'),round(time.monotonic()-t,3),flush=True)
 assert r.status_code==200 and r.content.count(b'<loc>')>=60
