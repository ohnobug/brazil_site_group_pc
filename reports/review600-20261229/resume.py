from tracker import *
def sync():
 log=base/'server.ndjson'
 names={'updated':'已备份并改路径','origin':'源站通过待公网','public':'路径已复检','hold':'发布中断需检查','check':'公网复检异常'}
 progress={}
 if (base/'events.jsonl').is_file():
  for x in map(json.loads,(base/'events.jsonl').open(encoding='utf8')):
   if x['proof'].get('server'):progress[x['domain']]=x['proof']['server']
 last={}
 for n,line in enumerate(log.read_text('utf8').splitlines(),1):
  if not line.endswith('}'):continue
  v=json.loads(line);d=v['domain'];st=v['stage']
  if st=='public':
   assert v['proof']['status']==200 and v['proof']['pages']==12 and v['proof']['images']>=12 and v['proof']['css']==v['proof']['js']==1
  if last.get(d)=='public' and st in ('updated','origin') and not v['proof'].get('fresh',0):continue
  if n>progress.get(d,0):record(d,names[st],{**v['proof'],'server':n,'epoch':v['ts']})
  last[d]=st
 print('server records',collections.Counter(last.values()))
 update()
if __name__=='__main__':sync()
