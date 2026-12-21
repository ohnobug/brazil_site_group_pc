"""Page-scoped, hash-guarded Brazilian reading editions."""
import hashlib, html, json
from pathlib import Path
from html import escape as esc

ITEMS=json.loads(Path(__file__).with_name('batch.json').read_bytes())
BASE='/_country-promotion/slots-gallery-20261217/'
STYLE="""<style id="leitura-pt969">
.prose .pt969{min-width:0;overflow-wrap:anywhere}
.prose .pt969 h2{line-height:1.24;margin-top:1.7em}
.prose .pt969 h2:first-child{margin-top:0}
.prose .pt969 p{line-height:1.74;margin:0 0 1.05em}
.prose .pt969 figure{display:block;width:100%;max-width:640px;margin:1.3em auto 1.55em}
.prose .pt969 figure img{display:block;margin:auto;width:auto;height:auto;max-height:min(66vh,510px);max-width:100%;object-fit:contain;border-radius:9px}
.prose .pt969 figcaption{font-size:.85em;line-height:1.52;color:inherit;padding:.65em .1em;border-bottom:1px solid currentColor}
</style>"""
def sha(s):return hashlib.sha256(s.encode()).hexdigest()

def picurl(a):
    return ('/_pt969-images/' if a.get('local') else BASE)+a['file']

PICTURES={picurl(a): Path(__file__).parent/'media8'/a['file']
          for rows in ITEMS.values() for x in rows.values() for a in x['art'] if a.get('local')}

def figure(art,first):
    credit=' · '+art['author'] if art['author']!='autoria coletiva' else ''
    loading='eager' if first else 'lazy'
    return ('<figure><img src="'+picurl(art)+'" alt="'+esc(art['desc'])+'" loading="'+loading+'" decoding="async">'
        '<figcaption><strong>'+esc(art['title'])+'</strong>'+esc(credit)+' · '+esc(art.get('caption','Ilustração de outra obra para comparação visual.'))+'</figcaption></figure>')

def story(row):
    out=['<div class="pt969" data-article="'+row['id']+'">']
    pending=list(row['art'])
    for number,section in enumerate(row['secoes']):
        out.append('<h2>'+esc(section['h'])+'</h2>')
        for t in section['p']:
            while pending and pending[0].get('section',number)==number and pending[0]['title'] in t:
                out.append(figure(pending[0],len(pending)==2))
                pending.pop(0)
            out.append('<p>'+esc(t)+'</p>')
    if pending:raise ValueError('Unused illustration')
    return ''.join(out)+'</div>'

def apply(site,d):
    for path,row in ITEMS[site].items():
        a=d['_by_path'].get(path)
        if not a or a.get('_feature') or a.get('_noindex'):continue
        if [sha(a['body']),sha(a['title']),a.get('id')]!=row['guard']:continue
        a.update(title=row['titulo'],summary=row['resumo'],body=story(row),updatedAt=row['modified'],
                 _pt969=True,_cover=picurl(row['art'][0]))
