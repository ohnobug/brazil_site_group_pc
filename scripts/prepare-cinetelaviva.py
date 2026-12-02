"""Maintain the dated reference selection; no BBC article bodies are copied."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
import gzip
import hashlib
import json
import urllib.request

from bs4 import BeautifulSoup
from PIL import Image
from io import BytesIO

ROOT = Path(__file__).resolve().parents[1]
REFERENCE = 'https://www.bbc.com/news/topics/cmj34zmw77wt'
# Short editorial paraphrases, rather than translations of the full reports.
COPY = [
    ('neymar-500-gols', 'Neymar ultrapassa 500 gols na carreira', 'Atacante marcou duas vezes pelo Santos.', 'esporte', '2026-11-30', 'Neymar comemorando'),
    ('brasil-carne-macron', 'Brasil contesta declaração de Macron sobre a carne', 'Comentário francês provocou reação brasileira.', 'economia', '2026-11-27', 'Emmanuel Macron'),
    ('alan-ruschel-acesso', 'Sobrevivente da Chapecoense encerra carreira com acesso', 'Alan Ruschel celebrou a promoção em sua despedida.', 'esporte', '2026-11-15', 'Alan Ruschel'),
    ('oposicao-bolsonaro', 'Flávio Bolsonaro anuncia oposição após derrota eleitoral', 'Candidato derrotado falou dos Estados Unidos.', 'politica', '2026-10-29', 'Flávio Bolsonaro'),
    ('trajeto-miami', 'O trajeto de Flávio Bolsonaro até Miami', 'BBC Verify reconstitui a viagem.', 'politica', '2026-10-29', 'Desembarque de Bolsonaro'),
    ('bolsonaro-nega-fuga', 'Flávio Bolsonaro nega ter fugido do Brasil', 'Declaração foi feita após sua chegada a Miami.', 'politica', '2026-10-29', 'Desembarque de Bolsonaro'),
    ('viagem-justica', 'Viagem de Bolsonaro aos EUA: as questões judiciais', 'Análise examina o contexto da saída do país.', 'politica', '2026-10-28', 'Flávio Bolsonaro'),
    ('rota-internacional', 'Como Bolsonaro chegou aos Estados Unidos', 'Verificação acompanha a rota internacional.', 'politica', '2026-10-28', 'Flávio Bolsonaro'),
    ('chegada-eua', 'O que se sabe sobre a chegada de Bolsonaro aos EUA', 'Correspondente explica os acontecimentos.', 'politica', '2026-10-28', 'Chegada de Bolsonaro'),
]

def fetch(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=40) as response:
        value = response.read()
        return gzip.decompress(value) if value[:2] == b'\x1f\x8b' else value

def main():
    soup = BeautifulSoup(fetch(REFERENCE), 'html.parser')
    cards = soup.select('main [data-testid="liverpool-card"]')
    assert len(cards) >= len(COPY), 'Reference markup changed; review before updating'
    assets = ROOT / 'public/cinetelaviva/images'
    assets.mkdir(parents=True, exist_ok=True)
    def prepare(pair):
        index, (slug, title, summary, category, date, alt) = pair
        card = cards[index]
        image = next(img['src'] for img in card.select('img') if 'ichef.bbci.co.uk' in img.get('src', '')).replace('/news/480/', '/news/1536/')
        body = fetch(image)
        target = assets / (slug + '.webp')
        Image.open(BytesIO(body)).convert('RGB').resize((1200, 675), Image.Resampling.LANCZOS).save(target, 'WEBP', quality=86)
        # Preserve the day precision given by the topic card.
        article = dict(path='/leitura/'+slug, title=title, summary=summary, category=category, date=date,
                       image='/cinetelaviva/images/'+target.name, alt=alt,
                       video='/videos/' in card.select_one('a[href]')['href'],
                       source='https://www.bbc.com'+card.select_one('a[href]')['href'])
        return article, dict(path=article['image'], source=image, article=article['source'], sha256=hashlib.sha256(target.read_bytes()).hexdigest(), width=1200, height=675)
    with ThreadPoolExecutor(max_workers=4) as executor:
        results = list(executor.map(prepare, enumerate(COPY)))
    result = dict(source=REFERENCE, sourceDate='2026-12-02', categories=[dict(slug='brasil',title='Brasil'),dict(slug='politica',title='Política'),dict(slug='economia',title='Economia'),dict(slug='esporte',title='Esporte')], articles=[row[0] for row in results])
    (ROOT/'src/generated/cinetelaviva.json').write_text(json.dumps(result, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    (ROOT/'public/cinetelaviva/sources.json').write_text(json.dumps(dict(reference=REFERENCE, consultedAt=datetime.now(timezone.utc).isoformat(), assets=[row[1] for row in results]), ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    print(json.dumps({'articles':len(results),'images':len(results),'editorialWords':sum(len(' '.join(row[1:3]).split()) for row in COPY)}))

if __name__ == '__main__':
    main()
