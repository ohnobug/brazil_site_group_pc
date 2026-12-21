"""Audit the seven longest exact overlaps in the pre-release draft snapshot."""
from desk import *
import io
notes={
 63:(33,'对照原版、续作标题及词义，区分列数与线路数'),
 104:(33,'核对第三列、边框例外及动态画面，改写视频解说示例'),
 318:(33,'按说明书区分作品、模拟统计与个人余额，拆分图库说明'),
 167:(33,'区分动态卷轴变化和账户变化，重算示例并标出假设'),
 650:(32,'区分截图、游戏结束和入账记录，标明不同作品的插图'),
 524:(32,'依据真实封面和说明书重写画面识别与无障碍说明'),
 344:(32,'核对说明书第三页并区分本次新增、剩余次数与截帧时点')}
def export():
 refresh_public()
 latest={x['id']:x for rows in load(P/'tenth.json').values() for x in rows.values()}
 ix={jobs[n]['id']:n for n in notes}
 assert ix.keys()==latest.keys()
 out=io.StringIO()
 w=csv.writer(out)
 w.writerow(['编号','原网址','状态','标题','正文词数','原候选稿最长连续重复词数','复核与处理','图一','图二','手机与电脑实拍'])
 for k,i in ix.items():
  j=lookup[k];x=latest[k]
  ok=verified_public('public10',j['site'],x)
  w.writerow([k,'https://'+j['site']+j['path'],'已上线并复检' if ok else '待公网确认',x['titulo'],x['words'],*notes[i],*[v['title']for v in x['art']],'通过' if ok else '未验收'])
 atomic('第十批审核清单.csv','\ufeff'+out.getvalue())
if __name__=='__main__':
 export()
 report()
