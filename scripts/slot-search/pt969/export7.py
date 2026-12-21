"""Read only editorial results. The findings refer to the initial copy."""
from desk import *
import io
def export():
 out=io.StringIO()
 w=csv.writer(out)
 w.writerow(['站点','旧网址','原稿标题','处理状态','原稿初步意见','原稿与其他稿件相同的连续10词片段数','原稿问题线索（葡语，段号从1起，需对照原文）','编号'])
 latest={x['id']for rows in load(P/'seventh.json').values() for x in rows.values()}
 assert len(notes6)==358 and latest<=notes6.keys()
 for k,a in sorted(notes6.items(),key=lambda pair:(pair[0] not in latest,pair[1]['num'])):
  stage=('已改写并上线'if k in live else '已改写待核验') if k in latest else ('此前已上线' if k in live else '退修')
  msg='建议重写' if a['decision']=='rejeitar' else '需修改'
  comments=' / '.join(('全文' if n<0 else '第'+str(n+1)+'段')+' '+str(t).replace('\n',' ')for n,t in a['flags'])
  url='https://'+a['site']+a['path']
  w.writerow([("'"+t if type(t)==str and t[:1] in '=+-@'else t) for t in (a['site'],url,a['title'],stage,msg,a['match'],comments,k)])
 atomic('第七批审核清单.csv','\ufeff'+out.getvalue())
if __name__=='__main__':
 export()
 report()
