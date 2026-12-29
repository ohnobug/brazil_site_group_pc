from access60 import *
def get(i):
 rows=db(i,"""select s.domain,s.id,s.enabled,coalesce(s.data->>'$.language',''),coalesce(max(a.ordinal),0),count(a.id),sum(a.id like 'kw26%'),coalesce(max(if(a.id like 'kw26%',a.data->>'$.categoryId',null)),max(a.data->>'$.categoryId'),''),coalesce(max(if(a.id like 'kw26%',a.data->>'$.language',null)),max(a.data->>'$.language'),''),coalesce(max(a.data->>'$.updatedAt'),''),coalesce(max(if(a.id like 'kw26%',a.data->>'$.status',null)),max(a.data->>'$.status'),'ready'),(select count(*) from published p where p.site_id=s.id) from sites s left join articles a on a.site_id=s.id group by s.id;""")
 Path('sites'+str(i)+'.tsv').write_text(rows,encoding='utf8')
 print(i,len(rows.splitlines()))
if __name__=='__main__':
 with concurrent.futures.ThreadPoolExecutor(3) as pool:
  for x in [pool.submit(get,0),pool.submit(get,1),pool.submit(pull,"initial")]:x.result()
