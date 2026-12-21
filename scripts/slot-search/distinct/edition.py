"""Scoped reading editions. A later CMS revision supersedes each frozen article."""
import hashlib
import html
import json
from pathlib import Path

BASE = Path(__file__).parent
DATA = json.loads((BASE / 'edition.json').read_bytes())
MODE, RUBRIC, HEAD, SUMMARY, CALL, STORIES = DATA['story']
CSS = (BASE / 'edition.css').read_text(encoding='utf-8')
esc = html.escape
PATHS = ['/' + item[0] + '.html' for item in STORIES]


def asset(game):
    if game in ('fortune-rabbit','fortune-tiger','double-fortune'):
        return '/_country-promotion/market-20261218-c870fb74ca/tile-'+game+'.webp'
    # These are already served by each site's read-only editorial art library.
    art = {'mahjong-ways-2':'mahjong-4-8','sugar-rush':'candy-0-4',
           'wild-ace':'cards-0-0','plinko':'plinko-0-1','mines':'mines-1-8',
           'fortune-gems':'gems-3-6','starlight-princess':'crown-5-0'}
    return '/_reading-art/20261217b/'+art[game]+'.svg'


def prepare(p, data):
    if p['domain'] != DATA['domain']:
        raise ValueError('Mismatched edition')
    by_path = {a['_path']: a for a in data['articles']}
    aliases = set()
    for path, item in by_path.items():
        slug = '/articles/' + item['slug']
        if slug != path and slug not in by_path:
            aliases.add(slug)
        digest = hashlib.sha256(item['body'].encode()).hexdigest()
        if digest == DATA['archive'].get(path):
            item['_archived'] = item['_noindex'] = True
        if path in PATHS and digest == DATA['cases'][path]['sha'] and item['title'] == DATA['cases'][path]['title']:
            i = PATHS.index(path)
            game, name, title, summary, body = STORIES[i]
            img = asset(game)
            item.update(title=title, summary=summary, _cover=img, _feature=True,
                        body='<figure class="plate"><img width="240" src="'+img+'" alt="Ilustração de '+esc(name)+'"></figure>'+body,
                        updatedAt=DATA['modified'])
    data['_by_path'] = by_path
    data['_features'] = all(by_path.get(t, {}).get('_feature') for t in PATHS)
    data['_hidden'] = aliases | {t for t, a in by_path.items() if a.get('_noindex')}
    # Keep direct lookup and slug redirects available in the unfiltered list.
    data['_complete'] = data['articles']
    data['articles'] = [a for a in data['articles'] if not a.get('_archived')]


def sitemap(data, paths):
    return [t for t in paths if t not in data['_hidden']]


def page_head(data, title, description):
    if data['_features']:
        return HEAD+' · '+data['site']['name'], SUMMARY
    return title, description


def presentation(markup):
    if 'class="ed-front ' not in markup and 'class="edition-prose"' not in markup and 'class="edition-note"' not in markup:
        return markup
    return markup.replace('</head>', '<style id="edicao-br">'+CSS+'</style></head>', 1)


def related(data, item, old):
    if item.get('_feature') and data['_features']:
        other = data['_by_path'][PATHS[1-PATHS.index(item['_path'])]]
        return [other] + [a for a in old if a['id'] != other['id']][:2]
    return old


def detail(item, body):
    if item.get('_archived'):
        note = '<aside class="edition-note"><strong>Arquivo editorial</strong> · O mês no título identifica uma seleção temática. A data de publicação aparece acima. <a href="/">Ver a edição atual</a></aside>'
        return note + body
    if item.get('_feature'):
        return '<div class="edition-prose">'+body+'</div>'
    return body


def heading(data):
    names = [esc(s[1]) for s in STORIES]
    def cover(i, label=''):
        src = asset(STORIES[i][0])
        return ('<a class="ed-book" href="'+PATHS[i]+'"><img src="'+src+
                '" alt="" fetchpriority="high" decoding="async"><span>'+label+names[i]+'</span></a>')
    def intro(action):
        return ('<div class="ed-intro"><strong>'+RUBRIC+'</strong><h1>'+HEAD+'</h1><p>'+SUMMARY+
                '</p>'+action+'</div>')
    button = '<a class="ed-action" href="'+PATHS[0]+'">'+CALL+' <span aria-hidden="true">↗</span></a>'
    if MODE == 'sequencia':
        inside = (intro(button)+'<div class="ed-strip">'+cover(0,'01　')+cover(1,'02　')+'</div>')
    elif MODE == 'indice':
        inside = (cover(0)+intro('<nav aria-label="Índice de títulos">'+
                  ''.join('<a href="'+PATHS[i]+'">'+names[i]+' ↗</a>' for i in (0,1))+'</nav>')+cover(1))
    elif MODE == 'mapa':
        inside = (intro(button)+'<div class="ed-plots">'+cover(0,'A　')+
                  '<div class="ed-grid" role="img" aria-label="Grade de nove posições com o centro B2 em destaque">'+
                  ''.join('<span>'+r+str(n)+'</span>' for r in 'ABC' for n in range(1,4))+'</div>'+cover(1,'B　')+'</div>')
    elif MODE == 'lexico':
        def term(i, en, pt, hint):
            return ('<div class="ed-entry">'+cover(i)+'<div><h2><a href="'+PATHS[i]+'"><i lang="en">'+en+
                    '</i> · '+pt+'</a></h2><p>'+hint+'</p></div></div>')
        inside = (intro(button)+'<div>'+term(0,'Star','estrela','Uma figura, uma personagem ou um efeito de luz?')+
                  term(1,'Gem','gema','Como traduzir o desenho sem mudar o nome da obra.')+'</div>')
    elif MODE == 'acesso':
        inside = ('<input type="checkbox" id="ed-desaturar"><div class="ed-viva">'+
                  '<div class="ed-pair">'+cover(0)+cover(1)+'</div>'+
                  intro('<label for="ed-desaturar">Ver em tons de cinza</label>')+'</div>')
    else:
        raise ValueError(MODE)
    return '<section class="ed-front '+MODE+'">'+inside+'</section>'
