"""Deterministic board-reading exercises with independently checkable answers."""
import itertools as it,random,hashlib,re,unicodedata,html,math,collections
from functools import lru_cache
def slugify(s):
 return re.sub('[^a-z0-9]+','-',unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower()).strip('-')[:90].strip('-')
def key(d):return int(hashlib.sha256(d.encode()).hexdigest(),16)
def make(d,lang,k,salt=0):
 L=['pt-BR','es-MX','id-ID'].index(lang)
 def t(s):return s.split('|')[L]
 rng=random.Random(key(f'{d}/{k}/{salt}'))
 def again():return make(d,lang,k,salt+1)
 n=rng.choice([4,5,6])
 def a(x,y):return chr(x+65)+str(y+1)
 def pos(p):return a(p%n,p//n)
 def join(xs):return ' → '.join(map(str,xs))
 def plus(xs):return ' + '.join(map(str,xs))+' = '+str(sum(xs))
 def coords(xs):return ', '.join(map(pos,xs))
 def near(x):return [j for j in range(n*n) if abs(j%n-x%n)+abs(j//n-x//n)==1]
 v=[rng.randint(1,9) for _ in range(n*n)]
 def graph(groups):
  return ' · '.join(f'{pos(x)} ({v[x]})' for x in groups)
 end=pos(n*n-1)
 if k==0:
  paths=[]
  for down in it.combinations(range(n*2-2),n-1):
   cells=[0]
   for i in range(n*2-2):cells.append(cells[-1]+(n if i in down else 1))
   paths.append((sum(v[q] for q in cells),cells))
  paths.sort()
  if paths[0][0]==paths[1][0]:return again()
  (cost,path),(cost2,other)=paths[:2]
  divergence=next(i for i,(x,y) in enumerate(zip(path,other)) if x!=y)
  fork=pos(path[divergence-1]);turn=pos(path[divergence])
  title=t(f'O caminho de menor custo até {end} passa por {turn}?|¿La ruta más barata a {end} pasa por {turn}?|Apakah jalur termurah ke {end} melewati {turn}?')
  if salt%2:title=t(f'Com {cost} pontos de energia, o caminho de {fork} até {end} passa por {turn}?|Ruta de A1 a {end} con {cost} puntos de energía, ¿por dónde seguir desde {fork}?|Dari A1 ke {end} dengan {cost} energi, lewat mana setelah {fork}?')
  summary=t(f'Saia de A1 e gaste o mínimo de energia. Há {len(paths)} trajetos possíveis e só um leva a melhor.|Sal de A1 y gasta la menor energía posible. Hay {len(paths)} recorridos y un solo mínimo.|Mulai di A1 dan hemat energi. Dari {len(paths)} rute hanya satu yang paling hemat.')
  intro=t(f'Só vale andar para a direita ou para baixo. Conte a energia de cada casa pisada, inclusive as duas pontas. Um passo barato pode levar a uma sequência cara. Guarde duas opções em {fork}.|Solo puedes avanzar hacia la derecha o hacia abajo. Suma la energía de cada casilla, incluida la salida y la meta. Un paso barato puede salir caro más adelante. Conserva dos opciones en {fork}.|Kamu hanya boleh melangkah ke kanan atau ke bawah. Hitung energi semua petak yang dilewati, termasuk titik awal dan akhir. Langkah murah bisa berujung mahal. Simpan dua pilihan saat tiba di {fork}.')
  hint=t('Em cada casa anote o valor dela mais o menor total entre o vizinho de cima e o da esquerda. Nas bordas só existe um antecessor.|Anota en cada casilla su costo más el menor acumulado entre la casilla de arriba y la de la izquierda. En las orillas solo existe una entrada.|Di setiap petak, tambahkan nilainya ke total terkecil dari atas atau kiri. Di tepi papan hanya ada satu petak asal.')
  solution=join(map(pos,path))+' <br>'+plus([v[q] for q in path])+'.'
  proof=t(f'Em {fork}, siga para {turn}. A segunda melhor rota custa {cost2}, uma diferença de {cost2-cost}. Refaça a soma dela para conferir.|En {fork} avanza a {turn}. El segundo recorrido cuesta {cost2}, una diferencia de {cost2-cost}. Comprueba la suma de esta alternativa.|Dari {fork} lanjutkan ke {turn}. Rute terbaik kedua menghabiskan {cost2}, selisihnya {cost2-cost}. Periksa dengan menghitung rute berikut.')+' '+join(map(pos,other))+'.'
 elif k==1:
  size=rng.choice([2,3])
  boxes=[]
  for y in range(n-size+1):
   for x in range(n-size+1):
    p=[(y+j)*n+x+i for j in range(size) for i in range(size)]
    boxes.append((sum(v[z] for z in p),p))
  boxes.sort(reverse=True)
  (b,g),(c,h)=boxes[:2]
  if b==c:return again()
  q=pos(h[0]);w=pos(h[-1])
  title=t(f'Janela {size} × {size} no tabuleiro de {end} — dá para superar {c}?|Ventana de {size} × {size} hasta {end} — ¿puedes superar {c}?|Jendela {size} × {size} di papan hingga {end}, bisakah melampaui {c}?')
  if salt%2:title=t(f'Deslize o quadrado de {q} a {w} e supere a soma de {c}|Mueve el cuadro de {q} a {w} para superar la suma de {c}|Geser kotak dari {q} sampai {w} untuk melampaui {c}')
  summary=t(f'A área de {q} a {w} soma {c} pontos. Deslize a moldura e encontre uma posição melhor.|El bloque de {q} a {w} suma {c} puntos. Desliza el marco para encontrar una mejor posición.|Kotak dari {q} sampai {w} bernilai {c} poin. Geser bingkai untuk menemukan posisi yang lebih baik.')
  intro=t(f'A moldura cobre {size*size} casas vizinhas em um quadrado. Não vale juntar peças soltas nem sair da borda. Desenhe a moldura de referência e marque os cantos onde ela ainda cabe.|El marco abarca un cuadrado de {size*size} casillas contiguas. No se pueden juntar fichas sueltas ni salir del tablero. Dibuja la ventana de referencia y marca cada esquina donde todavía cabe.|Bingkai mencakup {size*size} petak bersebelahan dalam bentuk persegi. Petak yang terpisah tidak boleh digabung. Tandai semua sudut kiri atas tempat bingkai masih muat.')
  hint=t('Ao mover uma coluna para a direita, desconte a faixa que saiu e some a nova. Compare o maior valor de cada linha de partida.|Al mover el marco un espacio a la derecha, resta la columna que sale y suma la que entra. Conserva el mejor total de cada fila inicial.|Saat bergeser ke kanan, kurangi kolom yang keluar dan tambahkan kolom baru. Catat nilai tertinggi untuk setiap baris awal.')
  solution=f'{pos(g[0])} → {pos(g[-1])}. '+plus([v[z] for z in g])+'.'
  rowmax=', '.join(str(max(m for m,p in boxes if p[0]//n==u)) for u in range(n-size+1))
  proof=t(f'Entre as {len(boxes)} posições, os máximos por linha de partida, de cima para baixo, são {rowmax}. A margem sobre o quadro de referência é de {b-c}.|Entre las {len(boxes)} posiciones, los máximos por fila de inicio, de arriba hacia abajo, son {rowmax}. La ventaja sobre el marco de referencia es de {b-c}.|Dari {len(boxes)} posisi, nilai tertinggi per baris awal dari atas ke bawah adalah {rowmax}. Selisih dari kotak acuan sebesar {b-c}.')
 elif k==2:
  threshold=rng.randint(4,7)
  un={i for i,x in enumerate(v) if x>=threshold}
  clusters=[]
  while un:
   p=[min(un)];un.remove(p[0])
   for q in p:
    for j in near(q):
     if j in un:un.remove(j);p.append(j)
   clusters.append(p)
  clusters.sort(key=len,reverse=True)
  if len(clusters)<3 or len(clusters[0])<5 or len(clusters[0])==len(clusters[1]):return again()
  win=clusters[0];start=pos(clusters[1][0]);edge=pos(win[-1])
  title=t(f'Ilhas de {threshold} ou mais — compare {start} com {edge}|Islas de {threshold} o más — compara {start} con {edge}|Gugus bernilai minimal {threshold}, bandingkan {start} dan {edge}')
  summary=t(f'Duas peças podem se tocar na diagonal sem fazer parte do mesmo grupo. Qual é a maior ilha deste mapa de {n*n} casas?|Dos fichas pueden tocarse por una esquina sin compartir grupo. ¿Cuál es la isla más grande de estas {n*n} casillas?|Dua petak yang bersentuhan di sudut belum tentu satu kelompok. Mana gugus terbesar di antara {n*n} petak?')
  intro=t(f'Pinte toda casa com valor igual ou superior a {threshold}. Só há passagem por lados compartilhados. O objetivo é cobrir o maior número de casas, mesmo que outra ilha tenha um número mais alto.|Marca toda casilla cuyo valor sea de {threshold} en adelante. Solo se puede pasar por lados compartidos. Cuenta casillas, aunque en otra isla aparezca un número mayor.|Tandai semua petak dengan nilai {threshold} ke atas. Sambungan hanya berlaku lewat sisi yang sama. Utamakan jumlah petak meski ada angka lebih tinggi di kelompok lain.')
  hint=t(f'Comece em {start}, circule cada vizinho permitido e repita a partir dos recém-marcados. Depois faça a mesma coisa em {edge}.|Empieza en {start}, encierra a cada vecino válido y repite desde las fichas recién marcadas. Haz lo mismo en {edge}.|Mulailah dari {start}. Lingkari tetangga yang memenuhi syarat lalu periksa tetangga baru satu per satu. Ulangi dari {edge}.')
  solution=t(f'A ilha de {edge} tem {len(win)} casas. Ordem de descoberta possível|La isla de {edge} tiene {len(win)} casillas. Un orden posible de exploración|Gugus {edge} memiliki {len(win)} petak. Salah satu urutan penelusuran')+' — '+graph(win)+'.'
  proof=t(f'Há {len(clusters)} ilhas. As demais começam nas casas abaixo. Se duas delas viraram uma só, confira as diagonais.|Hay {len(clusters)} islas. Las demás empiezan en las siguientes casillas. Si te quedaron unidas, revisa las diagonales.|Ada {len(clusters)} gugus. Berikut titik awal dan ukuran kelompok lainnya. Jika ada yang menyatu, periksa kembali arah diagonal.')+' '+' · '.join(f'{pos(z[0])} ({len(z)})' for z in clusters[1:])+'.'
 elif k==3:
  removed=sorted(rng.sample(range(n*n),n+2))
  c=rng.choice([x for x in range(n) if sum(i%n==x for i in removed)>=1])
  col=[i for i in range(c,n*n,n)]
  keep=[i for i in col if i not in removed]
  if len(keep)<2 or not any(i>keep[0] and i in removed for i in col):return again()
  slots=col[-len(keep):];moving=[(i,j) for i,j in zip(keep,slots) if i!=j]
  ch=chr(65+c);last=pos(moving[-1][0]);which=pos(moving[0][0])
  title=t(f'Queda de peças na coluna {ch} — aonde vai o {v[moving[0][0]]} de {which}?|Caída en la columna {ch} — ¿adónde llega el {v[moving[0][0]]} de {which}?|Pergeseran kolom {ch}, ke mana angka {v[moving[0][0]]} dari {which} jatuh?')
  if salt%2:title=t(f'Que peças da coluna {ch} caem ao apagar {coords([z for z in col if z in removed])}?|¿Qué fichas de la columna {ch} caen al quitar {coords([z for z in col if z in removed])}?|Keping mana di kolom {ch} yang turun saat {coords([z for z in col if z in removed])} dihapus?')
  summary=t(f'Retire {len(removed)} peças de uma vez e reconstrua a coluna sem alterar a ordem das peças restantes.|Quita {len(removed)} fichas al mismo tiempo y reconstruye la columna sin alterar el orden de las demás.|Angkat {len(removed)} keping sekaligus lalu susun kembali kolom tanpa mengubah urutan sisanya.')
  intro=t('Este é um exercício de leitura de cascata. As peças caem até encostar na base ou em outra peça. Nenhuma entra pelo topo. Remova apenas estas posições|En este ejemplo de cascada, cada ficha cae hasta tocar la base u otra ficha. No entran fichas nuevas por arriba. Elimina únicamente estas posiciones|Dalam latihan runtuhan ini, keping turun sampai menyentuh dasar atau keping lain. Belum ada keping baru dari atas. Hapus hanya posisi berikut')+' — '+coords(removed)+'.'
  hint=t(f'Leia a coluna {ch} de baixo para cima. Para cada peça que fica, conte quantos espaços foram abertos abaixo dela. Os buracos nas outras colunas não contam.|Lee la columna {ch} desde abajo. Por cada ficha que se queda, cuenta los huecos abiertos debajo de ella. Ignora las columnas vecinas.|Baca kolom {ch} dari bawah. Untuk setiap keping yang tersisa, hitung ruang kosong di bawahnya. Abaikan lubang di kolom lain.')
  solution=t('Movimentos na coluna|Movimientos en la columna|Perpindahan dalam kolom')+' '+ch+' — '+' · '.join(f'{pos(i)} → {pos(j)} ({v[i]})' for i,j in moving)+'.'
  proof=t('De cima para baixo, o traço indica um espaço vazio. Confira se a sequência das casas preservadas se mantém.|De arriba abajo, el guion indica un espacio libre. Comprueba que se conserve el orden de las fichas restantes.|Tanda garis menunjukkan ruang kosong. Baca dari atas ke bawah untuk memastikan urutan keping tetap sama.')+' '+' · '.join(['—']*(n-len(keep))+[str(v[i]) for i in keep])+'.'
 elif k==4:
  skip=rng.sample(range(n*n),2)
  i,j=skip
  if i//n==j//n or i%n==j%n or v[i]==v[j]:return again()
  row=[sum(v[q:q+n]) for q in range(0,n*n,n)];col=[sum(v[q::n]) for q in range(n)]
  title=t(f'Placar incompleto — o que falta em {pos(i)} e {pos(j)}?|Marcador incompleto — ¿qué falta en {pos(i)} y {pos(j)}?|Skor belum lengkap, berapa nilai {pos(i)} dan {pos(j)}?')
  summary=t(f'Duas casas sumiram de uma tela com {sum(row)} pontos. Use os subtotais para recuperar os dois algarismos.|Faltan dos casillas en una pantalla con {sum(row)} puntos. Usa los subtotales para recuperar ambas cifras.|Dua angka hilang dari papan dengan total {sum(row)} poin. Pulihkan keduanya dengan memeriksa subtotal.')
  intro=t('Cada interrogação substitui um valor de 1 a 9. Os totais das linhas, de cima para baixo, são|Cada signo de interrogación oculta un valor del 1 al 9. Los totales por fila, de arriba hacia abajo, son|Setiap tanda tanya menyembunyikan angka 1 sampai 9. Jumlah tiap baris dari atas ke bawah adalah')+' '+', '.join(map(str,row))+'. '+t('Totais das colunas da esquerda para a direita|Totales de las columnas de izquierda a derecha|Jumlah tiap kolom dari kiri ke kanan')+' — '+', '.join(map(str,col))+'.'
  hint=t('Escolha uma linha com uma lacuna. Some só as casas visíveis e subtraia o resultado do subtotal. Repita na outra linha sem olhar as colunas.|Elige una fila con un hueco. Suma solo las casillas visibles y resta ese resultado del subtotal. Repite en la otra fila sin mirar las columnas.|Pilih baris dengan tanda tanya. Jumlahkan angka yang terlihat dan kurangi subtotal dengan hasilnya. Ulangi di baris lain sebelum memeriksa kolom.')
  solution=' · '.join(f'{pos(x)} = {row[x//n]} − {row[x//n]-v[x]} = {v[x]}' for x in skip)+'.'
  proof=t('A conferência independente vem das colunas. Se um resultado divergir, confira se você começou a contar as linhas pelo topo.|Las columnas permiten comprobar el cálculo por separado. Si un resultado cambia, revisa si contaste las filas desde arriba.|Gunakan kolom sebagai pemeriksaan terpisah. Jika hasil berbeda, pastikan baris dihitung dari atas.')+' '+' · '.join(f'{pos(x)} = {col[x%n]} − {col[x%n]-v[x]} = {v[x]}' for x in skip)+'.'
  for x in skip:v[x]='?'

 elif k==5:
  lines=[[i*n+j for j in range(n)] for i in range(n)]+[list(range(i,n*n,n)) for i in range(n)]+[list(range(0,n*n,n+1)),list(range(n-1,n*n-1,n-1))]
  seq=sorted(((sum(v[x] for x in g),g) for g in lines),reverse=True)
  (b,g),(c,h)=seq[:2]
  if b==c:return again()
  p=pos(h[0]);q=pos(h[-1])
  title=t(f'Soma em linha reta — quem supera {p} a {q} com {c} pontos?|Suma en línea recta — ¿qué línea supera los {c} puntos de {p} a {q}?|Jumlah garis lurus, adakah yang melampaui {c} poin dari {p} ke {q}?')
  summary=t(f'Compare {len(lines)} linhas completas. A referência fica em segundo lugar por uma diferença que você pode calcular à mão.|Compara {len(lines)} líneas completas. La referencia queda en segundo lugar por una diferencia que puedes calcular a mano.|Bandingkan {len(lines)} garis penuh. Garis acuan berada di urutan kedua. Hitung selisihnya dengan pemenang.')
  intro=t(f'Cada percurso precisa ter {n} números em linha reta. Valem fileiras horizontais, colunas e as duas diagonais longas. Ler o mesmo caminho ao contrário não cria outra jogada.|Cada recorrido debe tener {n} números en línea recta. Cuentan las filas, las columnas y las dos diagonales largas. Recorrer una línea al revés no crea otra jugada.|Setiap lintasan harus memuat {n} angka dalam satu garis. Hitung baris, kolom, dan dua diagonal panjang. Membaca garis yang sama dari arah sebaliknya tidak menambah pilihan.')
  hint=t('Some primeiro as extremidades. Continue aos pares até chegar ao meio. Se sobrar uma casa central, conte só uma vez.|Suma los extremos y sigue por parejas hacia el centro. Si queda una casilla en medio, cuéntala una sola vez.|Jumlahkan kedua ujung lalu pasangkan angka hingga ke tengah. Jika ada angka di tengah yang tersisa, hitung satu kali saja.')
  solution=f'{pos(g[0])} → {pos(g[-1])}. '+plus([v[x] for x in g])+'.'
  proof=t('Confira a segunda colocada|Comprueba el segundo lugar|Periksa peringkat kedua')+' — '+plus([v[x] for x in h])+f'. {b} − {c} = {b-c}. '+t('Totais das duas diagonais|Totales de las diagonales|Jumlah kedua diagonal')+' — '+' · '.join(plus([v[x] for x in line]) for line in lines[-2:])+'.'
 elif k==6:
  cells=range(n*n)
  counts=collections.Counter(v)
  counts=sorted(counts.items(),key=lambda q:-q[1])
  if counts[0][1]==counts[1][1] or len(counts)<7:return again()
  x,b=counts[0];y,c=counts[1]
  ps=[z for z in cells if v[z]==x]
  title=t(f'Qual símbolo ocupa {b} das {n*n} casas? Comece por {pos(ps[1])}|¿Qué símbolo ocupa {b} de las {n*n} casillas? Empieza en {pos(ps[1])}|Simbol mana yang menempati {b} dari {n*n} petak? Mulai di {pos(ps[1])}')
  if salt%2:title=t(f'Quantas vezes o símbolo {x} aparece entre A1 e {end}? Veja a casa {pos(ps[-1])}|¿Cuántas veces aparece el {x} entre A1 y {end}? Revisa {pos(ps[-1])}|Berapa kali angka {x} muncul dari A1 sampai {end}? Cek {pos(ps[-1])}')
  summary=t('Separe frequência e valor contando as peças de uma única tela. A posição mais comum pode aparecer em blocos ou isolada.|Distingue frecuencia y valor al contar las fichas de una pantalla. El símbolo más común puede aparecer en grupos o por separado.|Bedakan frekuensi dan nilai dengan menghitung keping pada satu layar. Simbol yang sering muncul bisa tersebar atau berkelompok.')
  intro=t('Use os números como rótulos de peças. Um 9 conta como uma ocorrência, assim como um 1. Descubra a peça mais frequente e a fração do quadro que ela ocupa.|Toma los números como etiquetas. Un 9 se cuenta una vez, igual que un 1. Encuentra la ficha más frecuente y calcula qué fracción del tablero ocupa.|Angka berfungsi sebagai label. Angka 9 dihitung satu kali, sama seperti angka 1. Temukan label yang paling sering muncul lalu hitung bagiannya dari seluruh papan.')
  hint=t('Faça uma marca para cada ocorrência e passe para a próxima fileira. Se a soma das marcas não bater com o tamanho do quadro, procure uma linha contada duas vezes.|Haz una marca por cada aparición antes de pasar a la siguiente fila. Si la suma no coincide con el tamaño del tablero, revisa si repetiste una fila.|Buat satu tanda untuk tiap kemunculan sebelum pindah baris. Jika jumlah tanda berbeda dari jumlah petak, periksa apakah satu baris terhitung dua kali.')
  pct=f'{b/(n*n)*100:.1f}'.replace('.',',' if L!=1 else '.')
  solution=f'{x} → {coords(ps)}. {b}/{n*n} ≈ {pct}%.'
  proof=t(f'O símbolo {y} aparece {c} vezes. A contagem descreve somente este quadro e não permite prever o próximo. Confira as frequências de cada símbolo usado|El símbolo {y} aparece {c} veces. El conteo solo describe este tablero y no predice el siguiente. Revisa las frecuencias de cada símbolo utilizado|Simbol {y} muncul {c} kali. Hitungan ini hanya menggambarkan papan saat ini dan tidak meramalkan papan berikutnya. Periksa frekuensi tiap label yang muncul')+' — '+' · '.join(f'{k} ({z})' for k,z in sorted(counts))+'.'
 elif k==7:
  p=rng.randrange(n*n)
  y,x=divmod(p,n)
  seq=[]
  for i in range(n*n):
   if i%n==x or i//n==y:continue
   for step in (1,n):
    j=i+step
    if j>=n*n or step==1 and j//n!=i//n:continue
    for h in (1,n):
     l=j+h
     if l>=n*n or h==1 and l//n!=j//n or h==step:continue
     seq.append([i,j,l])
  if not seq:return again()
  bucket=collections.defaultdict(list)
  for path in seq:bucket[sum(v[i] for i in path)].append(path)
  ok=[z for z,b in bucket.items() if len(b)==1]
  if not ok:return again()
  total=rng.choice(ok);path=bucket[total][0];row=y+1;ch=chr(x+65)
  title=t(f'Desafio em L — some {total} sem largar na linha {row} ou na coluna {ch}|Reto en L — suma {total} sin salir de la fila {row} ni de la columna {ch} como punto inicial|Tantangan bentuk L, capai {total} tanpa mulai di baris {row} atau kolom {ch}')
  if L==1:title=f'Reto de {total} puntos en L con fila {row} y columna {ch} bloqueadas al inicio'
  summary=t('Três casas, uma curva e uma única solução. A restrição de posição vale apenas na largada.|Tres casillas, una vuelta y una solución. La restricción de posición solo se aplica al inicio.|Tiga petak, satu belokan, dan satu jawaban. Batas posisi hanya berlaku untuk titik awal.')
  intro=t(f'Escolha uma casa fora da linha {row} e também fora da coluna {ch}. Dê um passo para a direita e um para baixo, em qualquer ordem. Some as três casas, incluindo a inicial, para chegar a {total}.|Elige una casilla fuera de la fila {row} y de la columna {ch}. Da un paso a la derecha y otro hacia abajo en cualquier orden. Incluye la casilla inicial para sumar {total}.|Pilih petak awal di luar baris {row} dan di luar kolom {ch}. Bergerak satu langkah ke kanan dan satu ke bawah dalam urutan bebas. Jumlahkan ketiga petak termasuk titik awal untuk mencapai {total}.')
  hint=t('As duas ordens levam ao mesmo destino. Some as pontas primeiro e veja quanto falta para o alvo. Procure a diferença em uma das duas curvas.|Ambos órdenes terminan en la misma casilla. Suma primero los extremos y busca la diferencia con la meta en una de las dos esquinas.|Kedua urutan berakhir di petak yang sama. Jumlahkan kedua ujung lebih dahulu. Cari selisih terhadap target di salah satu sudut.')
  solution=join(map(pos,path))+'. '+plus([v[x] for x in path])+'.'
  alt=next(s for s in seq if s[0]==path[0] and s!=path)
  proof=t(f'Dos {len(seq)} percursos válidos, só um fecha a conta. Trocando o canto por {pos(alt[1])} o resultado muda|De los {len(seq)} recorridos válidos, solo uno alcanza la cifra. Al cambiar la esquina por {pos(alt[1])} cambia el resultado|Dari {len(seq)} lintasan yang sah, hanya satu yang tepat. Jika melalui sudut {pos(alt[1])}, hasilnya berubah')+' — '+plus([v[x] for x in alt])+'.'
 else:
  col=rng.randrange(n);h=rng.randrange(1,n);g=v[col::n];ch=chr(65+col)
  if len(set(g))<3:return again()
  title=t(f'Como fica a coluna {ch} depois de {h} deslocamentos? |¿Cómo queda la columna {ch} tras moverla {h} veces?|Bagaimana urutan kolom {ch} setelah bergeser {h} kali?').strip()
  summary=t('Treine a leitura de um painel circular. As peças da base voltam ao topo e nenhuma desaparece.|Practica con un panel circular en el que las fichas de abajo vuelven a la parte superior.|Latih pembacaan panel melingkar. Keping paling bawah kembali ke atas tanpa menghilang.')
  intro=t(f'Cada deslocamento empurra todas as peças da coluna {ch} uma casa para baixo. A última peça ocupa o primeiro lugar. Identifique a nova sequência e acompanhe a peça que começou no topo.|Cada paso baja una casilla las fichas de la columna {ch}. La última regresa arriba. Reconstruye la secuencia y sigue la ficha que inició en el primer lugar.|Setiap langkah menurunkan semua keping di kolom {ch} satu petak. Keping terbawah kembali ke atas. Susun urutan baru dan ikuti keping yang semula paling atas.')
  hint=t('Anote as posições antes de mover os símbolos. Números repetidos continuam sendo peças distintas.|Apunta las posiciones antes de mover los símbolos. Los números repetidos representan fichas diferentes.|Catat posisi sebelum memindahkan simbol. Angka yang sama tetap mewakili keping berbeda.')
  solution=join(g)+' ⟶ '+join(g[-h:]+g[:-h])+f'. {ch}1 → {ch}{h+1}.'
  proof=t(f'Desloque mais {n-h} vezes para completar uma volta. A sequência inicial deve reaparecer.|Avanza otras {n-h} veces para completar la vuelta. La secuencia inicial debe reaparecer.|Geser lagi sebanyak {n-h} kali untuk menyelesaikan putaran. Urutan awal akan kembali.')
 title=title.strip()
 table='<table style="max-width:100%;width:23em;text-align:center;font-variant-numeric:tabular-nums;border-collapse:separate;border-spacing:3px"><thead><tr><th></th>'+''.join(f'<th scope="col">{chr(i+65)}</th>' for i in range(n))+'</tr></thead><tbody>'
 for y in range(n):
  table+=f'<tr><th scope="row">{y+1}</th>'+''.join(f'<td style="padding:.36em 0;background:rgba(78,150,183,.16);text-align:center;border-radius:5px">{x}</td>' for x in v[y*n:y*n+n])+'</tr>'
 table+='</tbody></table>'
 body='<p>'+intro+'</p>'+table+'<h2>'+t('Uma pista|Una pista|Petunjuk')+'</h2><p>'+hint+'</p><h2>'+t('Resolução|Solución|Pembahasan')+'</h2><p>'+solution+'</p><p>'+proof+'</p>'
 return dict(title=title,summary=summary,body=body,slug=slugify(title))

