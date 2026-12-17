import json
from html import escape
from pathlib import Path
from stories import stories

site = Path(__file__).resolve().parent / "site"
base = "https://telamundo.com.br"
credit = {
    "0 A.D.": "Wildfire Games · CC BY-SA 3.0",
    "OpenTTD": "OpenTTD · OpenGFX",
    "SuperTuxKart": "Equipe SuperTuxKart",
}
icons = {
    "search": '<circle cx="10.5" cy="10.5" r="7.25"/><path d="m16 16 5 5"/>',
    "right": '<path d="M3 12h17m-7-7 7 7-7 7"/>',
    "left": '<path d="M21 12H4m7 7-7-7 7-7"/>',
    "save": '<path d="M5 3h14v18l-7-5-7 5z"/>',
    "close": '<path d="M5 5l14 14M5 19 19 5"/>',
}
def icon(name):
    return f'<svg viewBox="0 0 24 24" aria-hidden="true" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{icons[name]}</svg>'

def brand():
    return '<a href="/" class="brand"><img width="41" height="38" src="/tm.svg" alt="">TelaMundo</a>'

def page(title, desc, body, path="", photo="vale"):
    return f"""<!doctype html>
<html lang="pt-BR"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{escape(title)}</title><meta name="description" content="{escape(desc)}">
<link rel="canonical" href="{base}/{path}"><link rel="icon" href="/tm.svg">
<link rel="preload" href="/archivo.woff2" as="font" type="font/woff2" crossorigin>
<meta property="og:title" content="{escape(title)}"><meta property="og:description" content="{escape(desc)}">
<meta property="og:image" content="{base}/{photo}.webp"><meta property="og:locale" content="pt_BR">
<link rel="stylesheet" href="/revista.css"><script src="/revista.js" defer></script>
<script defer data-website-id="4aec39e6-f0a2-571e-bd8a-59b2c539c2af" data-domains="telamundo.com.br" data-do-not-track="true" src="https://stats.brasilgiro.com/script.js"></script></head>
<body><a class="skip" href="#conteudo">Pular para o conteúdo</a>
<header><div class="wrap top">{brand()}<nav aria-label="Principal">
<a href="/" {'aria-current="page"' if not path else ''}>Início</a><a href="/#guias">Guias</a><a href="/#jogos">Jogos</a><a href="#sobre">Sobre</a>
</nav><div class="actions" hidden>
<button id="find" aria-label="Buscar guias">{icon('search')}</button>
<a id="library" href="/#salvos" aria-label="Guias salvos">{icon('save')}<span>Salvos</span><b id="count">0</b></a>
</div></div></header>
<main id="conteudo" class="wrap">{body}</main>
<footer id="sobre"><div class="wrap bottom"><div>{brand()}<p>Uma revista independente sobre jogos para PC, em português do Brasil. Guias para experimentar na próxima partida.</p></div>
<div><a href="/contact">Contato</a><details><summary>Imagens e créditos</summary>
<p>Capturas de 0 A.D. por Wildfire Games, Vale of Tempe e Sanctuary. Fonte play0ad.com/media/screenshots/ · CC BY-SA 3.0 · creativecommons.org/licenses/by-sa/3.0/. As versões em WebP mantêm a mesma licença.</p>
<p>SuperTuxKart Team · STK 0.9.3 e 1.5, galeria do projeto SuperTuxKart, <a href="/LICENSE-stk.txt">licença do site</a>. OpenTTD Team · OpenGFX e Industry Trams, galeria openttd.org/screenshots. Imagens convertidas para WebP e ajustadas à tela.</p><p>Archivo por Omnibus-Type · <a href="/OFL.txt">SIL OFL</a>.</p></details>
<details><summary>Privacidade</summary><p>Usamos o Umami para medir visitas. Os guias salvos ficam apenas neste navegador. Use o marcador de cada guia para removê-lo da lista.</p></details></div></div></footer>
<dialog aria-labelledby="title-search"><div class="line"><h2 id="title-search">Buscar na revista</h2><button aria-label="Fechar" id="close">{icon('close')}</button></div><input type="search" placeholder="Nome do jogo ou assunto" aria-label="Palavra-chave" autofocus><div id="results"></div></dialog>
</body></html>"""

def item(s, kind):
    slug, cat, game, img, alt, title, desc, sections = s
    bookmark = f'<button hidden data-save="{slug}" aria-label="Salvar guia" aria-pressed="false">{icon("save")}</button>' if kind=='card' else ""
    extra = f'<p>{desc}</p><span class="read">Ler o guia {icon("right")}</span>' if kind=='cover' else ""
    heading = "h1" if kind=="cover" else "h3"
    load = 'fetchpriority="high"' if kind=='cover' else 'loading="lazy"' if kind=='card' else ''
    return f"""<article class="{kind}" data-game="{game}" data-cat="{cat}" data-key="{slug}"><a href="/{slug}.html">
    <img src="/{img}.webp" alt="{alt}" {load}><div class="caption">
    <div class="meta">{cat} <i></i> {game}</div><{heading}>{title}</{heading}>{extra}</div></a>{bookmark}</article>"""

def save(path, markup):
    (site/path).write_text(markup, encoding="utf8")

games = list(dict.fromkeys(s[2] for s in stories))
cards = "".join(item(s, "card") for s in stories[3:]+stories[:3])
front = f"""
<section class="features" aria-label="Destaques">{item(stories[0], "cover")}
<aside><h2 class="kicker">Escolhas da redação</h2>{item(stories[1], "pick")}{item(stories[2], "pick")}</aside></section>
<section id="guias"><div class="line"><h2 id="shelf">Todos os guias</h2>
<div id="filters" hidden>{''.join(f'<button aria-pressed="false">{x}</button>' for x in ['Todos','Estratégia','Corrida','Simulação'])}</div></div>
<p id="empty" hidden>Você ainda não salvou nenhum guia. Selecione o marcador na capa de um guia para guardá-lo aqui.</p>
<div class="grid">{cards}</div></section>
<section id="jogos"><h2>Por jogo</h2><div class="games">
{''.join(f'<a href="/#jogo-{idx}">{g} {icon("right")}</a>' for idx,g in enumerate(games))}</div></section>"""
save("index.html", page("TelaMundo — Revista de jogos para PC", "Guias em português para descobrir as pistas de SuperTuxKart, planejar cidades em 0 A.D. e montar redes de transporte em OpenTTD.", front))
for idx,s in enumerate(stories):
    slug, cat, game, img, alt, title, desc, sections = s
    paragraphs = "".join(f'<h2>{head}</h2>' + ''.join(f'<p>{p}</p>' for p in text) for head, *text in sections)
    other = [t for t in stories if t[2]==game and t!=s][0]
    article = f"""<article class="story">
    <div class="line"><a class="back" href="/#guias">{icon("left")} Todos os guias</a><button hidden data-save="{slug}" aria-label="Salvar guia" aria-pressed="false">{icon('save')}<span>Salvar</span></button></div>
    <div class="meta">{cat}<i></i>{game}</div><h1>{title}</h1><p class="deck">{desc}</p>
    <figure><img src="/{img}.webp" alt="{alt}" fetchpriority="high"><figcaption>{game} · {credit[game]}</figcaption></figure>
    <div class="prose">{paragraphs}<a class="next" href="/{other[0]}.html"><small>Mais sobre {game}</small>{other[5]} {icon("right")}</a></div></article>"""
    save(slug+".html", page(title+" — TelaMundo",desc,article,slug+".html",img))
save("sitemap.xml",'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join('<url><loc>'+base+'/'+s+'</loc></url>' for s in [""]+[x[0]+".html" for x in stories])+'</urlset>')
save("robots.txt","User-agent: *\nAllow: /\nSitemap: "+base+"/sitemap.xml\n")
save('catalogo.json', json.dumps([[s[0],s[2],s[5]] for s in stories],ensure_ascii=False))
