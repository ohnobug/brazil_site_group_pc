"""Reel-reader lessons. No external game parameters, outcomes or spend links."""
from pathlib import Path
import random,hashlib,html,json,re,collections,math,itertools
def digest(item):return hashlib.sha256('\n'.join(item[k] for k in ('title','summary','body')).encode()).hexdigest()
def lesson(d,lang,topic,seq):
 rng=random.Random(hashlib.sha256(f'{d}|{topic}|{seq}'.encode()).digest())
 L=['pt-BR','es-MX','id-ID'].index(lang)
 t=lambda line:line.split('|')[L]
 pick=rng.choice
 def phr(*variants):return t(pick(variants))
 def nums(z):return ' · '.join(str(i) for i in z)
 slot=t('Caça-níquel|Tragamonedas|Slot')
 symbol=t('cereja sino limão estrela coroa uva trevo diamante lua sol moeda âncora rosa concha rubi chave|cereza campana limón estrella corona uva trébol diamante luna sol moneda ancla rosa concha rubí llave|ceri lonceng lemon bintang mahkota anggur semanggi berlian bulan matahari koin jangkar mawar kerang rubi kunci').split()
 chars='🍒 🔔 🍋 ⭐ 👑 🍇 🍀 💎 🌙 ☀ 🪙 ⚓ 🌹 🐚 🔴 🔑'.split()
 # Every diagram includes letters as well as pictograms so the rules work without emoji fonts.
 symbols=rng.sample(range(len(symbol)),5)
 labels=dict(zip('ABCDE',[symbol[i] for i in symbols]))
 icons=dict(zip('ABCDE',[chars[i] for i in symbols]))
 labels.update(W='Wild',S='Scatter',F='×2')
 icons.update(W='◆',S='✦',F='')
 A,B,C,D,E=list(labels.values())[:5]
 name=lambda s:labels[s]
 def label(k):return k+' ('+labels[k]+')'
 H=3;W=5
 def blank():return [[pick('BCDE') for _ in range(W)] for _ in range(H)]
 def coord(x,y):return f'{x+1}{chr(97+y)}'
 def picture(m):
  body='<table style="width:100%;max-width:28rem;table-layout:fixed;border-spacing:3px;text-align:center;margin:1em auto;font-weight:700"><thead><tr><th style="width:1.35rem"></th>'+''.join('<th scope="col">'+str(j+1)+'</th>' for j in range(len(m[0])))+'</tr></thead><tbody>'
  for y,row in enumerate(m):
   body+='<tr><th scope="row">'+chr(97+y)+'</th>'
   for c in row:
    shade={'A':'#d3f6df','W':'#ffe6a1','S':'#eadfff','F':'#ffd7d1'}.get(c,'#ebf1f6')
    body+=f'<td style="background:{shade};color:#14283c;border-radius:6px;padding:.35em 0;text-align:center;line-height:1.35;overflow-wrap:anywhere"><span aria-hidden="true">{icons[c]}</span><br>{c}</td>'
   body+='</tr>'
  return body+'</tbody></table>'
 def mark(x):return chr(97+x)
 def points(m,k):
  return [coord(x,y) for x in range(len(m[0])) for y in range(len(m)) if m[y][x]==k]
 m=blank();mats=[m]
 head=t('Leitura dos rolos|Lectura de los rodillos|Membaca gulungan')
 result=t('Como conferir no histórico|Cómo revisarlo en el historial|Cara memeriksa riwayat')
 note=t('Simulação didática de caça-níquel. Os símbolos e as regras valem apenas para este exemplo.|Ejemplo didáctico de una tragamonedas. Los símbolos y las reglas corresponden solo a esta simulación.|Simulasi untuk memahami mesin slot. Simbol dan aturan di sini hanya berlaku pada contoh ini.')
 def trace(m,line):return ' → '.join(m[r][x] for x,r in enumerate(line))
 if topic==0:
  line=rng.choices(range(3),k=5)
  while len(set(line))<2:line=rng.choices(range(3),k=5)
  stop=rng.randint(2,4)
  for x,y in enumerate(line):m[y][x]='A' if x!=stop else 'B'
  off=(line[stop]+rng.randint(1,2))%3;m[off][stop]='A'
  route=' → '.join(coord(x,y) for x,y in enumerate(line))
  r=coord(stop,line[stop]);z=coord(stop,off)
  paid=stop>=3
  title=phr(f'{slot} com linha em zigue-zague — por que {A} em {z} fica de fora?|{slot} en zigzag — ¿por qué queda fuera el símbolo {A} en {z}?|{slot} garis zig-zag, mengapa simbol {A} di {z} tidak dihitung?',f'{slot} com {A} e {B} — onde a linha se interrompe?|{slot} con {A} y {B} — ¿dónde se corta la línea?|{slot} dengan {A} dan {B}, di mana garis terputus?')
  summary=t(f'Um desenho de {A} aparece em cada rolo. Siga a linha ativa para ver quantos entram na mesma sequência.|Hay un símbolo de {A} en cada rodillo. Sigue la línea activa para contar cuántos forman parte de la misma serie.|Setiap gulungan memuat simbol {A}. Ikuti garis aktif untuk mengetahui berapa yang termasuk dalam satu rangkaian.')
  intro=t('O mapa da linha de pagamento indica uma posição por rolo. Neste modelo ela começa à esquerda e exige ao menos três símbolos iguais consecutivos. Primeiro marque a posição em cada coluna. Só então leia as figuras.|El mapa de la línea de pago señala una posición por rodillo. En este ejemplo hay que enlazar al menos tres símbolos iguales desde la izquierda. Marca una casilla en cada columna antes de leer las figuras.|Peta garis pembayaran menentukan satu posisi untuk tiap gulungan. Dalam model ini, minimal tiga simbol sama harus berurutan dari kiri. Tandai satu petak di tiap kolom sebelum membaca gambarnya.')+' '+route+'.'
  analysis=t(f'A linha mostra {trace(m,line)}. A sequência de {A} termina com {stop} símbolos porque em {r} aparece {B}. A figura em {z} pertence ao mesmo rolo, mas a linha não passa por ela.|La línea muestra {trace(m,line)}. La serie de {A} se queda en {stop} porque en {r} aparece {B}. El dibujo de {z} está en el mismo rodillo, fuera de la línea marcada.|Garis menunjukkan {trace(m,line)}. Rangkaian {A} berhenti setelah {stop} simbol karena {r} menampilkan {B}. Simbol di {z} berada di gulungan yang sama, di luar garis aktif.')
  proof=t('O trecho inicial atende ao mínimo. No histórico, compare a quantidade marcada com a coluna correspondente da tabela de pagamentos.|El tramo inicial alcanza el mínimo. En el historial, compara el largo de la serie con la columna correspondiente de la tabla de pagos.|Bagian awal memenuhi batas minimal. Cocokkan panjang rangkaiannya dengan kolom pada tabel pembayaran di riwayat.') if paid else t('Faltou a terceira figura na posição certa. Uma animação que ilumina o rolo inteiro pode esconder esse detalhe. Pause a repetição com o traçado visível.|Faltó la tercera figura en la posición indicada. Una animación que ilumina todo el rodillo puede ocultar este detalle. Pausa la repetición con el trazo visible.|Simbol ketiga tidak berada di posisi yang disyaratkan. Sorotan satu gulungan penuh bisa menyamarkan detail ini. Jeda tayangan ulang ketika garis terlihat.')
 elif topic==1:
  row=rng.randrange(3);x=rng.randint(1,3);m[row]=list('AAAAA');m[row][x]='W'
  sy=(row+rng.randint(1,2))%3
  for col in rng.sample([z for z in range(5) if z!=x],2):m[sy][col]='S'
  loc=coord(x,row);ss=nums(points(m,'S'))
  title=phr(f'{slot} com Wild em {loc} — ele substitui {A} ou Scatter?|{slot} con Wild en {loc} — ¿sustituye a {A} o a Scatter?|{slot} dengan Wild di {loc}, bisa mengganti {A} atau Scatter?',f'Wild e Scatter no caça-níquel — a linha de {A} e a posição {loc}|Wild y Scatter en la tragamonedas — la línea de {A} y la casilla {loc}|Wild dan Scatter dalam slot, garis {A} dan posisi {loc}')
  summary=t(f'Um curinga completa a fileira {mark(row)}. Para saber se também ativa o recurso especial, é preciso ler a exceção na legenda.|Un comodín completa la fila {mark(row)}. La excepción en la leyenda explica si también activa la función especial.|Simbol pengganti melengkapi baris {mark(row)}. Periksa pengecualian pada legenda untuk mengetahui apakah fitur khusus ikut aktif.')
  intro=t('A tabela deste exemplo permite trocar o Wild por qualquer símbolo comum na linha horizontal. O Scatter tem uma condição separada. Três ocorrências visíveis em qualquer posição abrem uma rodada adicional e o Wild fica excluído dessa contagem.|En esta tabla el Wild sustituye a cualquier figura común en una línea horizontal. El Scatter tiene otra condición. Se necesitan tres símbolos visibles en cualquier posición para activar una ronda adicional y el Wild queda excluido de ese conteo.|Dalam tabel ini Wild bisa menggantikan simbol biasa di garis mendatar. Scatter memiliki aturan terpisah. Tiga Scatter yang terlihat di posisi mana pun membuka putaran tambahan. Wild tidak ikut dalam hitungan tersebut.')
  analysis=t(f'Na linha {mark(row)} a leitura é {nums(m[row])}. Em {loc}, o Wild assume a função de {A}. Assim, quatro figuras iguais e um curinga são avaliados como cinco figuras de {A}.|En la fila {mark(row)} se lee {nums(m[row])}. El Wild en {loc} representa el símbolo {A}. Las cuatro figuras iguales y el comodín se evalúan como cinco símbolos de {A}.|Urutan baris {mark(row)} adalah {nums(m[row])}. Wild di {loc} berperan sebagai {A}. Empat simbol yang sama dan satu Wild dinilai sebagai lima simbol {A}.')
  proof=t(f'Agora conte apenas as letras S em {ss}. São duas. A linha está completa, mas a rodada adicional não foi ativada. Ao consultar outra tabela, procure a lista de exceções ao lado do Wild.|Cuenta ahora solo las letras S en {ss}. Hay dos. La línea queda completa y la ronda adicional sigue inactiva. Al consultar otra tabla, revisa las excepciones junto al Wild.|Sekarang hitung hanya huruf S di {ss}. Jumlahnya dua. Garis sudah lengkap, tetapi putaran tambahan belum aktif. Saat membaca tabel lain, periksa daftar pengecualian Wild.')
 elif topic==2:
  cols=rng.sample(range(5),3);col=cols[0]
  y,z=rng.sample(range(3),2)
  m[y][col]=m[z][col]=m[rng.randrange(3)][cols[1]]='S'
  m[rng.randrange(3)][cols[2]]='A'
  ss=nums(points(m,'S'));pos=coord(col,z)
  title=t(f'Scatter em dobro no rolo {col+1} do caça-níquel — o que muda em {pos}?|Dos Scatter en el rodillo {col+1} de la tragamonedas — ¿qué cambia en {pos}?|Dua Scatter di gulungan {col+1} mesin slot, apa yang berubah di {pos}?')
  summary=t(f'Três símbolos especiais aparecem em duas colunas. A figura de {A} ajuda a testar duas condições diferentes de ativação.|Tres símbolos especiales aparecen en dos columnas. Usa la figura de {A} para comparar dos condiciones de activación.|Tiga simbol khusus muncul di dua kolom. Gunakan simbol {A} untuk membandingkan dua syarat aktivasi.')
  intro=t('Compare duas descrições possíveis de um recurso de giros grátis. Uma pede três Scatter em qualquer lugar. A outra pede Scatter em três rolos diferentes. Leia a mesma parada de rolos sem desenhar uma linha de pagamento.|Compara dos descripciones posibles de una función de giros gratis. Una pide tres Scatter en cualquier lugar. La otra exige Scatter en tres rodillos distintos. Lee la misma pantalla sin trazar una línea de pago.|Bandingkan dua aturan putaran gratis. Aturan pertama meminta tiga Scatter di mana saja. Aturan kedua mensyaratkan Scatter pada tiga gulungan berbeda. Baca layar yang sama tanpa menarik garis pembayaran.')
  here=points(m,'A')[0]
  analysis=t(f'As posições {ss} dão três ocorrências. Ao agrupar por rolo, sobram apenas os números {nums(sorted(z+1 for z in cols[:2]))}. A primeira condição foi atendida. Pela segunda, a repetição no rolo {col+1} vale uma vez só.|Las posiciones {ss} suman tres apariciones. Al agruparlas por rodillo quedan los números {nums(sorted(z+1 for z in cols[:2]))}. Se cumple la primera condición. En la segunda, el rodillo {col+1} cuenta una sola vez.|Posisi {ss} menunjukkan tiga kemunculan. Jika dikelompokkan per gulungan, tersisa nomor {nums(sorted(z+1 for z in cols[:2]))}. Syarat pertama terpenuhi. Pada syarat kedua, gulungan {col+1} hanya dihitung sekali.')
  proof=t(f'Imagine trocar o Scatter de {pos} pela figura de {A} em {here}. A quantidade de símbolos permanece a mesma, mas agora há três rolos distintos. As duas descrições passam a dar o mesmo resultado.|Imagina intercambiar el Scatter de {pos} con la figura de {A} en {here}. El total de símbolos se mantiene, pero ahora hay tres rodillos distintos. Ambas descripciones dan el mismo resultado.|Bayangkan Scatter di {pos} bertukar tempat dengan simbol {A} di {here}. Jumlah simbol tetap sama, tetapi kini tersebar di tiga gulungan. Kedua aturan memberi hasil yang sama.')
  title+=' · '+t(f'teste com {A}|caso de {A}|contoh {A}')
 elif topic==3:
  H=pick([3,4]);m=blank();mats=[m];n=pick([3,4,5])
  cnt=[rng.randint(1,H) for _ in range(n)]
  if math.prod(cnt)<3:cnt[0]=3
  for x,num in enumerate(cnt):
   for y in rng.sample(range(H),num):m[y][x]='A'
  prod=math.prod(cnt);f=' × '.join(map(str,cnt));mx=H**5
  title=t(f'{slot} de {mx} caminhos — como contar as sequências de {A} em {n} rolos|{slot} de {mx} formas — cómo contar las series de {A} en {n} rodillos|{slot} dengan {mx} cara, menghitung rangkaian {A} di {n} gulungan')
  if seq%2:title=t(f'{prod} combinações de {A} no caça-níquel de {mx} caminhos|{prod} combinaciones de {A} en una tragamonedas de {mx} formas|{prod} kombinasi {A} pada slot dengan {mx} cara')
  summary=t(f'Cada um dos cinco rolos tem {H} posições. O número no topo da tela descreve a estrutura do jogo. Para ler esta rodada, conte uma figura por vez.|Cada uno de los cinco rodillos tiene {H} posiciones. La cifra del encabezado describe la estructura del juego. Para leer este giro, cuenta una figura a la vez.|Setiap gulungan memiliki {H} posisi. Angka di bagian atas layar menjelaskan susunan permainan. Baca hasil putaran untuk satu jenis simbol dahulu.')
  intro=t(f'Nesta regra de caminhos, escolha uma ocorrência de {A} por rolo consecutivo a partir da esquerda. A altura pode mudar livremente. A sequência termina quando um rolo não tem a figura. Conte apenas a extensão máxima de cada caminho.|En este sistema de formas se toma una aparición de {A} por rodillo consecutivo desde la izquierda. Se puede cambiar de fila. La serie termina si falta la figura en un rodillo. Cuenta solo la extensión máxima de cada recorrido.|Dalam contoh ini, ambil satu simbol {A} pada tiap gulungan berurutan dari kiri. Barisnya boleh berbeda. Rangkaian berhenti saat simbol tidak muncul pada satu gulungan. Hitung hanya rangkaian terpanjang untuk tiap lintasan.')
  analysis=t(f'As quantidades por rolo até o fim da sequência são {nums(cnt)}. Cada escolha pode ser combinada com todas as opções do rolo seguinte. A conta para {A} é {f} = {prod}.|Los conteos por rodillo hasta el final de la serie son {nums(cnt)}. Cada opción se combina con todas las del siguiente rodillo. Para el símbolo {A} la cuenta es {f} = {prod}.|Jumlah per gulungan sampai rangkaian berakhir adalah {nums(cnt)}. Setiap pilihan dapat dipasangkan dengan semua pilihan pada gulungan berikutnya. Untuk {A}, hasilnya {f} = {prod}.')
  proof=t(f'O total de {mx} vem de multiplicar {H} por si mesmo em cinco fatores, permitindo qualquer posição. A quantidade de caminhos não revela a probabilidade de uma parada nem o valor do resultado.|La cifra de {mx} sale de multiplicar cinco factores de {H}, admitiendo cualquier posición. El número de formas no indica la probabilidad de obtener esa pantalla ni el valor del resultado.|Angka {mx} berasal dari perkalian lima faktor bernilai {H} jika semua posisi diperbolehkan. Jumlah cara tidak menunjukkan peluang munculnya layar ini ataupun nilai hasilnya.')

 elif topic==4:
  H=5;m=blank();mats=[m]
  x,y=rng.randint(0,2),rng.randint(0,2)
  cluster=[(x,y),(x+1,y),(x+1,y+1),(x+2,y+1),(x+2,y+2)]
  if rng.randrange(2):cluster.append((x,y+1))
  free=[(i,j) for i in range(5) for j in range(5) if min(abs(i-u)+abs(j-v) for u,v in cluster)>1 and min(max(abs(i-u),abs(j-v)) for u,v in cluster)==1]
  p=pick(free)
  for i,j in cluster+[p]:m[j][i]='A'
  isolated=coord(*p);num=len(cluster)
  title=t(f'Caça-níquel por grupos — por que o símbolo {A} em {isolated} não entra?|Tragamonedas por grupos — ¿por qué queda fuera el símbolo {A} de {isolated}?|Slot berbasis gugus, mengapa {A} di {isolated} tidak ikut dihitung?')
  summary=t(f'Um grupo precisa de cinco figuras ligadas pelos lados. A tela tem {num+1} símbolos de {A}. Veja quais participam da remoção.|Un grupo requiere cinco figuras unidas por los lados. Hay {num+1} símbolos de {A} en la pantalla. Identifica cuáles desaparecen.|Satu gugus memerlukan lima simbol yang terhubung lewat sisi. Layar memuat {num+1} simbol {A}. Periksa mana yang akan dihapus.')
  intro=t('Na regra de pagamento por grupos deste exemplo, a primeira coluna não tem privilégio. A busca pode começar em qualquer rolo. Duas posições fazem parte do mesmo conjunto se houver um caminho contínuo de símbolos iguais na horizontal ou vertical.|En esta regla de pago por grupos, la primera columna no tiene prioridad. La búsqueda puede comenzar en cualquier rodillo. Dos casillas pertenecen al mismo grupo si las conecta una cadena continua de figuras iguales en horizontal o vertical.|Pada contoh pembayaran gugus ini, kolom pertama tidak mendapat prioritas. Pemeriksaan bisa dimulai di gulungan mana saja. Dua posisi menjadi satu kelompok jika terhubung lewat rangkaian simbol sama secara mendatar atau tegak.')
  cs=nums(coord(i,j) for i,j in cluster)
  analysis=t(f'Partindo de {coord(x,y)}, o grupo alcança {num} casas. Confira a lista {cs}. A figura em {isolated} só toca o grupo por um canto. Ela continua na tela quando o conjunto marcado desaparece.|Desde {coord(x,y)} el grupo alcanza {num} casillas. Revisa la lista {cs}. La figura en {isolated} solo toca al grupo por una esquina. Se queda en pantalla cuando desaparecen las demás.|Mulai dari {coord(x,y)}, gugus mencakup {num} petak. Periksa daftar {cs}. Simbol di {isolated} hanya menyentuh sudut kelompok. Simbol tersebut tetap berada di layar saat gugus dihapus.')
  proof=t('Se a legenda aceitasse diagonais, a contagem aumentaria em uma peça. Antes de comparar o destaque com a tabela de pagamentos, confira quais direções a regra aceita e qual é o tamanho mínimo do grupo.|Si la leyenda admitiera diagonales, el total aumentaría en una ficha. Antes de comparar el resaltado con la tabla de pagos, revisa las direcciones permitidas y el tamaño mínimo del grupo.|Jika legenda memperbolehkan hubungan diagonal, jumlahnya bertambah satu. Sebelum mencocokkan sorotan dengan tabel pembayaran, periksa arah yang diperbolehkan serta ukuran minimum gugus.')
 elif topic==5:
  y=rng.randint(1,2);n=pick([3,4,5])
  for i in range(n):m[y][i]='A'
  x=rng.randrange(n);m[y-1][x]='B'
  after=[r[:] for r in m]
  for col in range(n):
   for j in range(y,0,-1):after[j][col]=m[j-1][col]
   after[0][col]=pick('CDE')
  mats.append(after);before=coord(x,y-1);afterpos=coord(x,y)
  title=t(f'Cascata no caça-níquel — de {before} a {afterpos} com o símbolo {B}|Cascada en la tragamonedas — de {before} a {afterpos} con el símbolo {B}|Runtuhan pada slot, simbol {B} berpindah dari {before} ke {afterpos}')
  if seq%2:title=t(f'Cascata no caça-níquel — saem {n} figuras de {A} e {B} cai em {afterpos}|Cascada en la tragamonedas — salen {n} símbolos de {A} y {B} cae en {afterpos}|Runtuhan slot, {n} simbol {A} hilang dan {B} turun ke {afterpos}')
  summary=t(f'Compare duas telas do mesmo giro. A remoção de {n} símbolos de {A} abre espaço para novas figuras no topo dos rolos.|Compara dos pantallas de un mismo giro. Al desaparecer {n} símbolos de {A}, entran figuras nuevas por la parte superior.|Bandingkan dua layar dari putaran yang sama. Setelah {n} simbol {A} menghilang, simbol baru masuk dari atas.')
  intro=t(f'No primeiro quadro, a linha horizontal {mark(y)} destaca uma sequência da esquerda para a direita. Neste exemplo, só as posições marcadas com A vão sair. Depois da remoção, cada símbolo acima de uma lacuna desce uma posição. Os demais permanecem no lugar.|En la primera imagen, la fila {mark(y)} marca una serie de izquierda a derecha. En este ejemplo solo desaparecen las posiciones con A. Después, cada figura encima de un hueco baja una casilla. Las demás siguen en su lugar.|Pada layar pertama, baris {mark(y)} menunjukkan rangkaian dari kiri ke kanan. Dalam contoh ini hanya posisi A yang hilang. Setiap simbol di atas ruang kosong turun satu posisi. Simbol lain tetap di tempat.')
  head=t('A tela depois da queda|La pantalla después de la caída|Layar setelah simbol turun')
  analysis=t(f'No rolo {x+1}, siga {B} de {before} para {afterpos}. Compare as duas colunas de cima para baixo. A primeira mostra {nums(row[x] for row in m)}. Depois da queda, a ordem é {nums(row[x] for row in after)}.|En el rodillo {x+1}, sigue el símbolo {B} desde {before} hasta {afterpos}. Compara ambas columnas de arriba hacia abajo. La primera muestra {nums(row[x] for row in m)}. Después de la caída se lee {nums(row[x] for row in after)}.|Di gulungan {x+1}, ikuti {B} dari {before} ke {afterpos}. Baca dua kolom dari atas ke bawah. Urutan pertama adalah {nums(row[x] for row in m)}. Setelah runtuhan menjadi {nums(row[x] for row in after)}.')
  proof=t('A troca de imagem pode dar a impressão de um novo giro. No histórico, procure o identificador da rodada e as etapas associadas a ele. A simulação mostra uma queda e termina antes da próxima avaliação.|El cambio de pantalla puede parecer otro giro. Busca en el historial el identificador de la ronda y las etapas que reúne. Esta simulación muestra una caída y termina antes de la siguiente evaluación.|Perubahan layar bisa terlihat seperti putaran baru. Cari nomor putaran beserta tahap di bawahnya pada riwayat. Simulasi ini menampilkan satu runtuhan dan berakhir sebelum evaluasi berikutnya.')
 elif topic==6:
  row=rng.randrange(3);n=pick([3,4]);m[row]=list('A'*n+'B'*(5-n));reel=rng.randrange(n,5);m[(row+1)%3][reel]='F'
  base=rng.randint(3,35);prev=rng.randint(2,22);line=base*2;total=line+prev;wrong=(base+prev)*2
  title=t(f'Multiplicador ×2 no caça-níquel — {base} créditos na linha de {A}|Multiplicador ×2 de la tragamonedas — {base} créditos en la línea de {A}|Pengali ×2 pada slot, {base} kredit untuk garis {A}')
  summary=t(f'A tela mostra um subtotal anterior de {prev} créditos. O que acontece quando o multiplicador vale apenas para a linha atual?|La pantalla muestra un subtotal previo de {prev} créditos. ¿Qué sucede cuando el multiplicador solo afecta la línea actual?|Layar menunjukkan subtotal sebelumnya sebesar {prev} kredit. Apa yang terjadi jika pengali hanya berlaku untuk garis saat ini?')
  intro=t(f'A regra desta simulação atribui {base} créditos fictícios à sequência de {n} símbolos de {A} na linha {mark(row)}. O marcador F representa um multiplicador de duas vezes aplicado à sequência destacada. Ele não substitui nenhum desenho.|Esta simulación asigna {base} créditos ficticios a la serie de {n} símbolos de {A} en la fila {mark(row)}. La marca F representa un multiplicador de dos aplicado a la serie resaltada. No sustituye ninguna figura.|Simulasi ini memberikan {base} kredit ilustrasi untuk rangkaian {n} simbol {A} di baris {mark(row)}. Tanda F berarti pengali dua kali untuk rangkaian yang disorot. F tidak menggantikan simbol lain.')
  analysis=t(f'Leia a linha {nums(m[row])}. O marcador de {points(m,"F")[0]} modifica o valor atual. Primeiro calcule {base} × 2 = {line}. Só depois some o que já estava registrado. O painel passa a indicar {prev} + {line} = {total} créditos.|Lee la fila {nums(m[row])}. La marca en {points(m,"F")[0]} modifica el valor actual. Primero calcula {base} × 2 = {line}. Después suma el registro previo. El panel indica {prev} + {line} = {total} créditos.|Baca urutan {nums(m[row])}. Penanda di {points(m,"F")[0]} mengubah nilai saat ini. Hitung dahulu {base} × 2 = {line}. Lalu tambahkan catatan sebelumnya. Panel menunjukkan {prev} + {line} = {total} kredit.')
  proof=t(f'Aplicar o dobro ao acumulado daria {wrong}. A diferença de {prev} vem de duplicar o subtotal antigo. Para evitar essa leitura, encontre a indicação de linha, etapa ou rodada ao lado do multiplicador.|Duplicar todo el acumulado daría {wrong}. La diferencia de {prev} se debe a duplicar el subtotal anterior. Revisa si la leyenda del multiplicador menciona una línea, una etapa o toda la ronda.|Menggandakan seluruh akumulasi akan menghasilkan {wrong}. Selisih {prev} berasal dari subtotal lama yang ikut digandakan. Periksa apakah keterangan pengali menyebut garis, tahap, atau seluruh putaran.')
 elif topic==7:
  n=rng.randint(3,14);bonus=rng.randint(2,8)
  cols=sorted(rng.sample(range(W),3))
  for x in cols:m[rng.randrange(3)][x]='S'
  x=next(x for x in range(W) if x not in cols);m[rng.randrange(3)][x]='A'
  hx=points(m,'A')[0];ss=nums(points(m,'S'))
  title=t(f'Giros grátis no caça-níquel — de {n} para {n+bonus-1} com três Scatter|Giros gratis en la tragamonedas — de {n} a {n+bonus-1} con tres Scatter|Putaran gratis pada slot, dari {n} menjadi {n+bonus-1} setelah tiga Scatter')
  summary=t(f'O contador ainda incluía o giro em andamento. Leia o instante da atualização e acompanhe o acréscimo de {bonus} giros.|El contador todavía incluía el giro en curso. Revisa cuándo se actualiza y sigue la suma de {bonus} giros adicionales.|Penghitung masih menyertakan putaran yang berlangsung. Perhatikan kapan nilainya berubah dan bagaimana {bonus} putaran ditambahkan.')
  intro=t(f'Considere uma tela que mostra {n} giros restantes antes de os rolos pararem. Nesta regra, três Scatter durante o recurso concedem {bonus} giros adicionais. O contador desconta o giro concluído antes de registrar o acréscimo.|Imagina una pantalla que indica {n} giros restantes antes de que se detengan los rodillos. En este ejemplo, tres Scatter durante la función agregan {bonus} giros. El contador descuenta el giro que acaba de terminar antes de registrar los nuevos.|Bayangkan layar yang menunjukkan sisa {n} putaran sebelum gulungan berhenti. Dalam aturan ini, tiga Scatter selama fitur berlangsung menambah {bonus} putaran. Penghitung mengurangi putaran yang selesai sebelum menambahkan putaran baru.')
  analysis=t(f'Os Scatter aparecem em {ss}. A figura de {A} em {hx} não participa da ativação. A sequência no painel é {n} → {n-1} → {n+bonus-1}. A última mudança corresponde ao acréscimo completo.|Los Scatter aparecen en {ss}. La figura de {A} en {hx} queda fuera de la activación. La secuencia del panel es {n} → {n-1} → {n+bonus-1}. El último cambio refleja el incremento completo.|Scatter berada di {ss}. Simbol {A} di {hx} tidak memicu fitur. Urutan pada panel adalah {n} → {n-1} → {n+bonus-1}. Perubahan terakhir menunjukkan seluruh putaran tambahan.')
  proof=t(f'Se a primeira captura tivesse sido feita depois do desconto, o mesmo número inicial levaria a {n+bonus}. Compare duas capturas com a indicação de giro concluído para saber qual momento cada uma registra.|Si la primera captura se hubiera tomado después del descuento, la misma cifra inicial llevaría a {n+bonus}. Compara dos capturas con el indicador de giro terminado para ubicar cada momento.|Jika gambar pertama diambil sesudah pengurangan, angka awal yang sama akan menghasilkan {n+bonus}. Bandingkan dua gambar dengan penanda putaran selesai agar urutan waktunya jelas.')
  title+=' · '+t(f'{A} em {hx}|{A} en {hx}|{A} di {hx}')
 else:
  row=rng.randrange(3);m[row]=list('BAAAA')
  title=t(f'{slot} com leitura da direita — a sequência de {A} na linha {mark(row)}|{slot} de derecha a izquierda — la serie de {A} en la fila {mark(row)}|{slot} dari kanan ke kiri, rangkaian {A} di baris {mark(row)}')
  summary=t('Quatro símbolos juntos podem ter leituras diferentes conforme a seta na tabela de pagamentos.|Cuatro símbolos seguidos se pueden evaluar de dos maneras según la flecha de la tabla de pagos.|Empat simbol berurutan bisa dinilai berbeda sesuai arah panah pada tabel pembayaran.')
  intro=t('O exemplo exige três figuras iguais a partir do rolo de origem. A seta indica qual extremidade inicia a sequência. A mesma tela permite comparar as duas direções.|Este ejemplo exige tres figuras iguales desde el rodillo de origen. La flecha indica en qué extremo comienza la serie. Usa la misma pantalla para comparar ambos sentidos.|Contoh ini mensyaratkan tiga simbol sama mulai dari gulungan awal. Panah menunjukkan sisi awal rangkaian. Bandingkan kedua arah pada layar yang sama.')
  analysis=t(f'Da esquerda para a direita, {B} ocupa a primeira posição na linha {mark(row)}. A fileira de {A} começa tarde demais. Da direita para a esquerda, os rolos 5, 4, 3 e 2 formam uma sequência de quatro símbolos.|De izquierda a derecha, {B} ocupa la primera posición de la fila {mark(row)}. La serie de {A} empieza demasiado tarde. De derecha a izquierda, los rodillos 5, 4, 3 y 2 forman una serie de cuatro símbolos.|Dari kiri, {B} menempati posisi pertama di baris {mark(row)}. Rangkaian {A} terlambat dimulai. Dari kanan, gulungan 5, 4, 3, dan 2 membentuk rangkaian empat simbol.')
  proof=t('Verifique a seta da linha antes de consultar a coluna de quatro símbolos. A possibilidade de ler nos dois sentidos precisa constar na regra.|Revisa la flecha antes de consultar la columna de cuatro símbolos. La lectura en ambos sentidos debe figurar en la regla.|Periksa arah panah sebelum melihat kolom empat simbol. Pembacaan dua arah harus tercantum dalam aturan.')
 used=set(k for z in mats for row in z for k in row)
 legend=' · '.join(label(k) for k in labels if k in used)
 axis=t('Número do rolo e letra da fileira|Número del rodillo y letra de la fila|Nomor gulungan dan huruf baris')
 body=f'<p>{intro}</p><p><strong>{axis}</strong></p>'+picture(m)+f'<p>{legend}</p><h2>{head}</h2>'
 if len(mats)>1:body+=picture(mats[1])
 body+=f'<p>{analysis}</p><h2>{result}</h2><p>{proof}</p><p><em>{note}</em></p>'
 for cx,cy in re.findall(r'\b([1-5])([a-e])\b',title+' '+intro+' '+analysis+' '+proof):
  assert 1<=int(cx)<=W and ord(cy)-97<H
 if topic==2:assert pos in points(m,'S')
 if topic==5:assert after[y][x]==m[y-1][x]=='B'
 return dict(title=title,body=body,summary=summary)
def generate():
 original=json.load(open('batch.json',encoding='utf8'))
 titles=set();bodies=set();meta=[]
 for d,s in original.items():
  s['items']=[a for a in s['items'] if a['topic']>=0]
  for a in s['items']:
   a['before']=digest(a)
   for seq in range(700):
    v=lesson(d,s['locale'],a['topic'],seq)
    if v['title'] not in titles:break
   assert v['title'] not in titles,(d,a['topic'])
   assert v['body'] not in bodies and not re.search('https?://|<script|<a ',v['body'])
   titles.add(v['title']);bodies.add(v['body'])
   a.update(v);a['after']=digest(a)
   meta.append([d,s['locale'],a['id'],a['path'],str(a['topic']),a['before'],a['after']])
 assert len(titles)==4535
 Path('slots/corrected.json').write_text(json.dumps(original,ensure_ascii=False),encoding='utf8')
 Path('slots/topics.tsv').write_text('domain\tlocale\tid\tpath\ttopic\tbefore_sha256\tafter_sha256\n'+''.join('\t'.join(x)+'\n' for x in meta),encoding='utf8')
 print(len(original),len(titles),collections.Counter(a[4] for a in meta),max(map(len,titles)))
if __name__=='__main__':generate()
