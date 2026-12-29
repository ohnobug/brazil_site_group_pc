import requests,json,subprocess,sys
container=sys.argv[1] if len(sys.argv)>1 else 'preview-pc-slottopics'
ip=subprocess.check_output(['docker','inspect','--format','{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}',container],text=True).strip()
b=json.load(open(__import__('pathlib').Path(__file__).with_name('corrected.json')))
for d in ['alunslot.com','pixeltelabr.com']:
 for path in ['/','/sitemap.xml',b[d]['items'][-1]['path'],b[d]['items'][0]['path']]:
  r=requests.get('http://'+ip+':3000'+path,headers={'Host':d},timeout=40)
  t=r.content.decode()
  print(d,path[:35],r.status_code,len(t),t.count('<loc>'),t.count('<td'))
  assert r.status_code==200,t[:200]
  if path.endswith('.xml'):assert t.count('<loc>')>=52
  elif path!='/':assert '<h1' in t and (d=='pixeltelabr.com' and 'INTERFACES DE JOGOS' in t or '<table' in t)

  if d=='pixeltelabr.com' and path.startswith('/articles/'):assert 'MECÂNICAS DE CAÇA-NÍQUEIS' in t
