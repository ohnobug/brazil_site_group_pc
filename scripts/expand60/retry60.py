import sys,json,subprocess
a={}
for f in sys.argv[2:]:
 for r in map(json.loads,open(f+'.results')):
  a[r['domain']]=r
bad=[d for d,r in a.items() if r['errors'] or r['missing'] or r['sm']<60]
print(len(bad),bad[:6],flush=True)
if bad:subprocess.run(['python3','-u','check.py',sys.argv[1],'any',*bad],check=True)
