"""Prepare a bounded, attributed GIF selection from saved public reference pages."""
import concurrent.futures
import hashlib
import io
import json
from pathlib import Path
import urllib.request
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'public/explora/sources.json'
ASSETS = ROOT / 'public/explora/media'
ASSETS.mkdir(parents=True, exist_ok=True)
# Portuguese metadata is editorial localization, not copied search/engagement counts.
COPY = {
 '653479':('A surpresa da câmera do beijo',['amor','surpresa','esportes'],'Uma situação inesperada na câmera do beijo de uma partida de basquete.'),
 '650642':('O cochilo do filhote de bulldog',['cachorros','fofura','humor'],'Um filhote pega uma meia e se acomoda para tirar uma soneca.'),
 '71752':('Charlie Sheen aplaudindo',['aplausos','humor','reacoes'],'Aplausos de Charlie Sheen para expressar aprovação com um toque de ironia.'),
 '563258':('Uma manobra de skate em loop',['esportes','surpresa','humor'],'Uma manobra com skate, uma escada e um movimento que se repete.'),
 '638348':('Shiba inu, o clássico dos memes',['cachorros','fofura','memes'],'Um shiba inu em uma reação para quem adora os memes de cachorro.'),
 '549385':('Pinguins saindo da neve',['animais','fofura','surpresa'],'Pinguins aparecem em sequência em uma cena na neve.'),
 '681723':('Porquinho-da-índia surpreso',['animais','surpresa','reacoes'],'A expressão de surpresa de um porquinho-da-índia, para aquele momento inesperado.'),
 '154179':('Jon Stewart no The Daily Show',['humor','series','reacoes'],'Uma reação de Jon Stewart no programa The Daily Show.'),
 '674020':('Uma dose de fofura e bom humor',['fofura','humor','animais'],'Uma cena divertida para compartilhar um momento de leveza na conversa.'),
 '681617':('Um sinal de aprovação',['aprovacao','reacoes','filmes'],'Um gesto de positivo para dizer que está tudo certo.'),
 '49421':('Gatinho em preto e branco',['gatos','fofura','humor'],'Um gatinho em uma cena animada em preto e branco.'),
 '681647':('Pug: como é que é?',['cachorros','surpresa','reacoes'],'Um pug com uma expressão que combina com aquela notícia difícil de acreditar.'),
 '649908':('Idris Elba em The Office',['series','humor','reacoes'],'Uma reação de Idris Elba na série The Office.'),
 '541881':('Kristen Bell mostrando os músculos',['reacoes','humor','aprovacao'],'Uma reação de Kristen Bell para comemorar disposição e força.'),
 '677716':('Jack Nicholson concordando',['aprovacao','filmes','reacoes'],'O aceno de Jack Nicholson para quando a resposta é um grande sim.'),
 '680918':('Jim tentando se esconder',['vergonha','series','reacoes'],'Jim, de The Office, tenta desaparecer no banco do carro.'),
 '190190':('Uma reação de Parks and Recreation',['series','humor','reacoes'],'Uma cena de Parks and Recreation com o humor característico da série.'),
 '370795':('Jennifer Aniston em Friends',['series','humor','reacoes'],'Uma reação de Jennifer Aniston na comédia Friends.'),
 '508366':('Brad Pitt em Friends',['series','reacoes','humor'],'Uma cena com Brad Pitt em Friends para reagir na conversa.'),
 '603340':('Jonah Hill e uma reação inesperada',['filmes','humor','surpresa'],'Uma reação de Jonah Hill para aqueles momentos que pegam a gente de surpresa.'),
 '555064':('O salto de alegria da cabra',['animais','humor','alegria'],'Uma cabra animada transforma um salto em um momento de bom humor.'),
 '475346':('Uma cena de House of Cards',['series','reacoes','preto-e-branco'],'Uma cena em preto e branco com Michael Kelly em House of Cards.'),
 '650641':('Benny, o mascote, e a pipoca',['esportes','humor','surpresa'],'O mascote do Chicago Bulls se envolve em um encontro inesperado com a pipoca.'),
 '621552':('Filhote de shiba pulando na câmera',['cachorros','fofura','alegria'],'Um filhote de shiba inu se aproxima da câmera durante a brincadeira.'),
 '552811':('Iggy Azalea em Fancy',['musica','reacoes','humor'],'Uma cena de Iggy Azalea no universo do videoclipe Fancy.'),
 '690426':('Ariel em um momento de tristeza',['animacao','tristeza','reacoes'],'Uma cena de A Pequena Sereia para expressar tristeza.'),
 '689793':('Anastasia: deixa falar',['animacao','reacoes','memes'],'Uma reação de Anastasia para seguir em frente sem ligar para os comentários.'),
 '689885':('Snape pede silêncio',['filmes','reacoes','silencio'],'Severus Snape, de Harry Potter, em uma reação que pede silêncio.'),
 '690188':('Miley Cyrus pede silêncio',['musica','reacoes','silencio'],'Uma reação de Miley Cyrus para quando a conversa precisa de uma pausa.'),
 '689962':('Bob Esponja e Patrick desaprovam',['animacao','desaprovacao','reacoes'],'Bob Esponja e Patrick mostram que não gostaram nada da ideia.'),
 '689396':('Uma reação de Bob Esponja',['animacao','humor','reacoes'],'Uma cena de Bob Esponja para uma resposta bem-humorada.'),
}

def prepare(row):
    if row['id'] not in COPY:
        return None
    key = row['id']
    gif = ASSETS / (key + '.gif')
    if not gif.exists():
        req = urllib.request.Request(row['imageSource'], headers={'User-Agent':'Mozilla/5.0'})
        raw = urllib.request.urlopen(req, timeout=25).read(12_000_001)
        if len(raw) > 12_000_000:
            raise ValueError('GIF exceeds import limit')
        with Image.open(io.BytesIO(raw)) as image:
            if image.format != 'GIF':
                raise ValueError('Expected GIF content')
        gif.write_bytes(raw)
    with Image.open(gif) as image:
        width, height = image.size
        frames = getattr(image, 'n_frames', 1)
        poster = image.convert('RGB')
        poster.thumbnail((540,540))
        poster.save(ASSETS / (key + '.webp'), 'WEBP', quality=80)
    title,tags,description = COPY[key]
    return dict(id=key,title=title,tags=tags,description=description,width=width,height=height,frames=frames,
                image='/explora/media/'+key+'.gif',poster='/explora/media/'+key+'.webp',bytes=gif.stat().st_size,
                source=row['source'],imageSource=row['imageSource'],sha256=hashlib.sha256(gif.read_bytes()).hexdigest())

if __name__ == '__main__':
    manifest = json.loads(SOURCE.read_text(encoding='utf-8'))
    source = manifest['items'] if isinstance(manifest, dict) else manifest
    items, failures = [], []
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        tasks = {pool.submit(prepare,row): row for row in source if row['id'] in COPY}
        for task in concurrent.futures.as_completed(tasks):
            row = tasks[task]
            try:
                item = task.result()
                if item: items.append(item)
            except Exception as error:
                failures.append({'id':row['id'],'error':str(error)})
    order = {row['id']:i for i,row in enumerate(source)}
    items.sort(key=lambda item:order[item['id']])
    (ROOT/'src/generated/explora-gifs.json').write_text(json.dumps(items,ensure_ascii=False,indent=2),encoding='utf-8')
    (ROOT/'public/explora/sources.json').write_text(json.dumps({'capturedAt':'2026-12-01','items':items,'failures':failures},ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps({'downloaded':len(items),'bytes':sum(item['bytes'] for item in items),'failures':failures}))
