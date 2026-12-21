"""Summarize decisions on the high overlap subset and join with public checks."""
from desk import *
import io
notes={
 476:'把群聊改为假设案例，去掉无法核实的身份与余额结论',
 556:'依据五列三行的说明改写，以图形和口述的辨识度为主',
 41:'区分格数与路径数，修正把列高写成单格数量的问题',
 270:'核对两种 Joker 的名称与条件，区分名称和视频放大效果',
 293:'乐器描述有错词，需对照两张封面重写音乐与动作的关系',
 473:'存在英文夹杂，需区分网页收藏与游戏内操作，核对版本名称',
 588:'官方数字缺对应版本依据，需删除无来源的数值并校对语法',
 379:'按原图写人物和道具，删除未经证实的人物身份',
 511:'区分 RTP、组合数和波动性，未填写厂商页面未证实的比例',
 205:'虚构人物被当作实录，账单与金额格式需要更正',
 56:'按厂商文件核对两个版本各自的行列，重做尺寸示例',
 58:'分开解释 Wild 标记和 Golden Joker 的出现条件',
 122:'改用对应作品的收集与倍数机制，区分对比插图与实际画面',
 498:'算例和统计解释需逐项重算，删除无依据的概括',
 171:'检索拼写举例重复且夹杂外语，需按真实标题校正',
 374:'逐图对照光源、手势、硬币遮挡和人物位置，补充构图练习',
 383:'混入英文，针对巴西读者的概括缺少依据，需补充版本资料',
 137:'裁切对手势含义的推断过强，需明确可见范围与出处',
 155:'牌面术语拼写有误，删去无依据的巴西读者反应描述'}
def export():
 refresh_public()
 latest={x['id']:x for rows in load(P/'eighth.json').values() for x in rows.values()}
 ix={jobs[n]['id']:n for n in notes}
 records=load('b7-matches.json')
 assert len(ix)==len(records)==19 and set(ix)=={r[0] for r in records}
 assert latest.keys()<=ix.keys()
 out=io.StringIO()
 w=csv.writer(out)
 w.writerow(['编号','原网址','本批决定','标题或原选题','本批正文词数','旧稿最长连续重复词数','复核与处理','图一','图二','手机与电脑实拍'])
 for k,_,_,spans in records:
  j=lookup[k];i=ix[k];x=latest.get(k)
  ok=bool(x and verified_public('public8',j['site'],x))
  state=('已上线并复检' if ok else '已校订待公网确认') if x else '退修，保留原页'
  w.writerow([k,'https://'+j['site']+j['path'],state,x['titulo'] if x else j['topic'],x['words'] if x else '',max(z[0]for z in spans),notes[i],*([v['title'] for v in x['art']] if x else ['','']),'通过' if ok else '未验收'])
 atomic('第八批审核清单.csv','\ufeff'+out.getvalue())
if __name__=='__main__':
 export()
 report()
