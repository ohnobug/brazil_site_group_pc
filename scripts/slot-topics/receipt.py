from audit import *
from xml.etree import ElementTree as ET
a,bad=tally()
assert not bad and set(a)==set(batch)
assert sum(q['ok'] for q in a.values())==4535
assert all(q['ok']==q['expected'] and not q.get('missing') for q in a.values())
with open(root/'slot-sites.csv','w',encoding='utf-8-sig',newline='') as f:
 out=csv.writer(f)
 out.writerow(['站点','目标语言','订正页数','公网通过','站点地图本批漏列','结果'])
 for d,s in batch.items():
  r=a[d]
  out.writerow([d,s['locale'],len(s['items']),r['ok'],len(r['missing']),'通过'])
print('verified',len(a),sum(q['ok'] for q in a.values()))
