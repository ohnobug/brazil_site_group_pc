"""Public review results for the last nine high-overlap drafts of batch eight."""
from desk import *
import io
notes={
 137:'核对裁切范围和两种封面，区分可见动作和推断',
 155:'核对两家厂商及三个版本的术语，修正 ás 拼写',
 171:'把标题、检索别名和工作室分开，去除臆测的界面与搜索结果',
 205:'改写为虚构的累西腓家庭核账案例，复算票据并区分余额和转账',
 293:'区分可见乐器与想象中的声音，后台演出明确为虚构场景',
 383:'核对收集、计数和附加阶段的条件，以文具店订单区分计数与总量',
 473:'去除未经验证的手机操作和性能承诺，区分标题拼写与版本',
 498:'按四次到站、三个间隔复算两组均值，删除对下一次结果的预测',
 588:'删除虚构采访，逐版本核对列数、行数和路径数，保留未确认字段'}
def export():
 refresh_public()
 latest={x['id']:x for rows in load(P/'ninth.json').values() for x in rows.values()}
 ix={jobs[n]['id']:n for n in notes}
 assert ix.keys()==latest.keys()
 out=io.StringIO()
 w=csv.writer(out)
 w.writerow(['编号','原网址','状态','标题','正文词数','旧稿最长连续重复词数','复核与处理','图一','图二','手机与电脑实拍'])
 for k,_,_,spans in load('b7-matches.json'):
  if k not in ix:continue
  j=lookup[k];x=latest[k]
  ok=verified_public('public9',j['site'],x)
  w.writerow([k,'https://'+j['site']+j['path'],'已上线并复检' if ok else '待公网确认',x['titulo'],x['words'],max(z[0]for z in spans),notes[ix[k]],*[v['title']for v in x['art']],'通过' if ok else '未验收'])
 atomic('第九批审核清单.csv','\ufeff'+out.getvalue())
if __name__=='__main__':
 export()
 report()
