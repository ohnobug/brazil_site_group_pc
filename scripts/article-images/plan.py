"""Run in the 60-page report workspace. Matched local artwork only."""
from pathlib import Path
import hashlib,html,json,csv,collections,random
p=Path('slots/fill')
h=lambda x:hashlib.sha256(x.encode() if isinstance(x,str) else x).hexdigest()
gallery=Path('../homepage-covers-20261217/media')
batch=json.load(open('slots/corrected.json',encoding='utf8'))
missing={row[3] for row in list(csv.reader(open('slots/media/missing-pages.csv',encoding='utf-8-sig')))[1:]}
# Each row identifies a visually inspected WebP, with literal localized alt text.
info="""10|Frutas, campana y Wild en la columna central|Buah, lonceng, dan Wild di gulungan tengah|Frutas, sino e Wild no rolo central
59|Wild, Scatter y Bonus juntos en la fila central|Wild, Scatter, dan Bonus di baris tengah|Wild, Scatter e Bônus na fileira central
65|Un Wild y un emblema de giros gratis en la fila superior|Wild dan lambang putaran gratis di baris atas|Wild e símbolo de giros grátis na fileira superior
131|Tres búhos Wild a distintas alturas entre los rodillos|Tiga burung hantu Wild pada ketinggian yang berbeda|Três corujas Wild em alturas diferentes nos rolos
140|Dos Scatter en extremos opuestos y dos ojos Wild|Dua Scatter di sisi berlawanan dan dua mata Wild|Dois Scatter em extremos opostos e dois olhos Wild
151|Cinco rodillos con una figura alta en el centro y un Wild en la base|Lima gulungan dengan sosok tinggi di tengah dan Wild di bawah|Cinco rolos com uma figura alta no centro e um Wild na base
154|Dos campanas doradas y un Scatter encima de una flor|Dua lonceng emas dan Scatter di atas bunga|Dois sinos dourados e um Scatter acima de uma flor
189|Caramelos de colores en una cuadrícula de cinco columnas|Permen warna-warni pada kisi lima kolom|Doces coloridos em uma grade de cinco colunas
201|Tres plátanos en el mismo rodillo, un Wild y un Scatter|Tiga pisang pada satu gulungan, satu Wild dan satu Scatter|Três bananas no mesmo rolo, um Wild e um Scatter
246|Cámaras y bebidas en distintas posiciones de cinco rodillos|Kamera dan minuman di berbagai posisi pada lima gulungan|Câmeras e bebidas em posições diferentes nos cinco rolos
263|Cuatro valores de multiplicador alrededor de un minero|Empat nilai pengali di sekitar seorang penambang|Quatro valores de multiplicador ao redor de um garimpeiro
272|Cuatro símbolos de cartas sobre dos filas de tesoros|Empat lambang kartu di atas dua baris harta karun|Quatro naipes sobre duas fileiras de tesouros
276|Cinco rodillos con letras y retratos sobre un fondo violeta|Lima gulungan berisi huruf dan potret berlatar ungu|Cinco rolos com letras e retratos sobre fundo roxo
355|Manzanas contiguas y un Wild en la misma fila|Apel berdampingan dengan Wild di baris yang sama|Maçãs lado a lado com um Wild na mesma fileira
375|Un Scatter en el centro y un Wild en la fila superior|Scatter di tengah dan Wild pada baris atas|Scatter no centro e Wild na fileira superior
387|Tres letras A en diagonal e ilustraciones de flores|Tiga huruf A pada garis diagonal dan gambar bunga|Três letras A na diagonal e ilustrações de flores
412|Un Wild en el centro de la fila inferior y un Bonus a la derecha|Wild di tengah baris bawah dan Bonus di kanan|Um Wild no centro da fileira inferior e um Bônus à direita"""
alts={int(n):v for n,*v in (s.split('|') for s in info.splitlines())}
choices={0:[387,131,151,246,276],1:[59,140,154,201,375],2:[59,140,154,201,375],
         3:[201,131,246,276,387],4:[189,355,201,10],5:[189,154,387,355,276,10,246],
         6:[263,272,412,151,131,59],7:[65,140,201,154,59,375],8:[387,151,131,246,276]}
prompts="""Sigue una casilla por rodillo, incluso cuando la línea cambia de fila.|Ikuti satu petak per gulungan meski garis berpindah baris.|Siga uma casa por rolo, mesmo quando a linha muda de fileira.
Ubica el Wild y el Scatter por separado antes de revisar la línea.|Cari Wild dan Scatter secara terpisah sebelum memeriksa garis.|Localize o Wild e o Scatter separadamente antes de ler a linha.
Fíjate en qué rodillo cae cada Scatter. En la tabla, S marca sus posiciones.|Perhatikan gulungan tempat setiap Scatter muncul. Huruf S pada tabel menandai posisinya.|Veja em que rolo aparece cada Scatter. Na tabela, a letra S marca essas posições.
Compara cuántas veces se repite una figura dentro de cada rodillo.|Bandingkan jumlah kemunculan simbol yang sama di tiap gulungan.|Compare quantas vezes a mesma figura aparece em cada rolo.
Busca figuras iguales que compartan un lado. Una esquina no basta para unirlas.|Cari simbol sama yang berbagi sisi. Sentuhan di sudut saja tidak cukup.|Procure figuras iguais que compartilhem um lado. Só encostar pelo canto não basta.
Elige una columna y lee sus símbolos de arriba hacia abajo antes de seguir la caída.|Pilih satu kolom dan baca simbol dari atas ke bawah sebelum mengikuti pergeserannya.|Escolha uma coluna e leia os símbolos de cima para baixo antes de acompanhar a queda.
Separa el valor de la línea del saldo acumulado antes de aplicar el multiplicador.|Pisahkan nilai garis dari total sebelumnya sebelum menerapkan pengali.|Separe o valor da linha do total acumulado antes de aplicar o multiplicador.
Distingue los símbolos que activan la función del contador de giros restantes.|Bedakan simbol pemicu fitur dari penghitung sisa putaran.|Diferencie os símbolos que ativam o recurso do contador de giros restantes.
Empieza por el primer rodillo y verifica dónde se interrumpe la secuencia.|Mulai dari gulungan pertama dan periksa letak terputusnya rangkaian.|Comece pelo primeiro rolo e veja onde a sequência é interrompida."""
tips=[q.split('|') for q in prompts.splitlines()]
prefix=['Referencia visual','Contoh tampilan','Referência visual']
out=[]
for d,s in batch.items():
 used=set()
 lang=['es-MX','id-ID','pt-BR'].index(s['locale'])
 for a in sorted(s['items'],key=lambda x:x['topic'] not in [1,2,4]):
  url='https://'+d+a['path']
  if url not in missing:continue
  t=a['topic']
  ids=[v for v in choices[t] if v not in used]
  assert ids,(d,t)
  n=random.Random(a['id']).choice(ids)
  if t==6 and h(d)[0] in '0123456789':n=263
  if t==7 and h(d)[1] in '01234567':n=65
  assert n not in used
  used.add(n)
  filename=f'384-{n}.webp'
  filehash=h((gallery/filename).read_bytes())
  src=('/_country-promotion/covers-20261217-b0c53d2256/' if s['stack']=='harbor' else '/art-1229/')+filename
  label=html.escape(alts[n][lang])
  caption=prefix[lang]+' · '+tips[t][lang]
  style='' if s['stack']=='tel' else ' style="max-width:384px;margin:1.25rem auto;"'
  imgstyle='' if s['stack']=='tel' else ' style="display:block;width:100%;max-width:384px;height:auto;margin:0 auto;border-radius:10px;"'
  cs='' if s['stack']=='tel' else ' style="display:block;font-size:0.9em;line-height:1.45;margin-top:0.55rem;text-align:left;"'
  figure=f'<figure class="reel-example"{style}><img src="{src}" width="384" height="300" alt="{label}" decoding="async"{imgstyle}><figcaption{cs}>{caption}</figcaption></figure>'
  assert a['body'].startswith('<p>') and '<img' not in a['body'] and '<table' in a['body']
  body=a['body'].replace('</p>','</p>'+figure,1)
  out.append(dict(domain=d,id=a['id'],stack=s['stack'],path=a['path'],slug=a['slug'],title=h(a['title']),original=h(a['body']),result=h(body),src=src,sha=filehash,figure=figure))
assert len(out)==len(missing)==410
(p/'plan.json').write_text(json.dumps(out,ensure_ascii=False,indent=1),encoding='utf8')
print(collections.Counter(x['stack'] for x in out),len({x['src'].split('/')[-1] for x in out}))

