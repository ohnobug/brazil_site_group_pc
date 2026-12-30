from plan import *
for x in map(json.loads,read("confirm.jsonl").splitlines()):
 d=x['domain']
 if not x['issues'] and len(x['urls'])>=len(initial[d]['urls']):initial[d]=x
assert len(initial)==615 and not any(t['issues'] for t in initial.values())
excluded={d for d in initial if d.lower().endswith('.id')}
assert len(excluded)==15
scope={}
for d,t in sorted(initial.items()):
 if d in excluded:continue
 n=len(t['urls'])
 lang={'墨西哥':'es-MX','印度尼西亚':'id-ID','巴西':'pt-BR'}[t['region']]
 g='pixel' if d=='pixeltelabr.com' else stack(d)
 scope[d]=dict(stack=g,locale=lang,initial=n,add=max(0,60-n),local=t['local'])
Path("scope.json").write_text(json.dumps(scope,ensure_ascii=False,indent=1),encoding="utf8")
from hashlib import sha256
Path('before.tsv').write_text('domain\tlocale\tstack\taccess\tpages\tshortfall\tpaths_sha256\n'+''.join(f"{d}\t{s['locale']}\t{s['stack']}\t{'origin' if s['local'] else 'https'}\t{s['initial']}\t{s['add']}\t{sha256(chr(10).join(sorted(initial[d]['urls'])).encode()).hexdigest()}\n" for d,s in scope.items()),encoding='utf8')
print('active',len(scope),'excluded_id',len(excluded),collections.Counter(s['stack'] for s in scope.values() if s['add']),sum(s['add'] for s in scope.values()),sum(s['local'] for s in scope.values()))

