"""Reviewed reader questions and examples. Scope = 168 colliding home subjects."""
from collections import defaultdict
import html,re
from lxml import html as H
seen=defaultdict(int)
def option(key,choices):
    i=seen[key];seen[key]+=1
    return choices[i%len(choices)]

def lines(source):
    return [line.split('~',1) for line in source.strip().splitlines()]

BR=dict(zip('brilhopg faroldoslots giroaroeira girobacaba girodoce giroguatambu giroinga giromangaba giromurici luapg777 pgaroeira pgburiti pgcopaiba pgguatambu pginga pgmangaba reeljatoba reelmangaba reelmurici slotsdebossa vivapg777'.split(),lines("""
Fortune Dragon e a leitura da tabela de símbolos~Localize um desenho na tabela. Leia a quantidade indicada ao lado dele antes de comparar os valores de duas colunas.
Como distinguir uma análise de um anúncio~Veja quem assina o texto, de onde vêm os dados e para onde aponta o botão. Uma chamada comercial não comprova a avaliação do autor.
De qual estúdio é o jogo da capa?~Duas capas podem usar a mesma personagem. Abra a ficha e confira o nome do estúdio e o subtítulo da edição antes de consultar as regras.
Como conferir uma análise de jogo~Separe uma afirmação do texto e procure a mesma regra no menu de ajuda. Anote a versão se os dois exemplos forem diferentes.
Gates of Olympus e Sugar Rush em sequência~Acompanhe um único espaço da grade. Ao comparar as duas telas, separe o valor do símbolo do multiplicador indicado no painel.
Fortune Rabbit e o fim de uma rodada~A última animação nem sempre marca o fim. Compare o contador no início com o resumo exibido quando os controles voltam a responder.
O que observar na demonstração de Fortune Rabbit~Identifique o saldo de demonstração e confira a unidade no painel. Uma simulação serve para conhecer a interface e não prevê resultados futuros.
Fortune Rabbit sem áudio no celular~Silencie a demonstração e procure os avisos escritos. Verifique se mudanças no contador continuam legíveis sem o sinal sonoro.
Double Fortune e os símbolos parecidos~Compare o contorno e a legenda de dois símbolos próximos. Uma pequena marca pode levar a uma linha diferente da tabela.
Como ler a ficha de Fortune Rabbit~Confira o estúdio, o título completo e a versão da ficha. Só compare descrições depois de confirmar que tratam da mesma edição.
Double Fortune do primeiro quadro ao resumo~No histórico, compare o início da rodada com o total final. Não some outra vez um valor parcial que já entrou no total.
Gates of Olympus e a ordem das cascatas~Marque a posição que ficou vazia e observe o símbolo que ocupou o espaço. Essa troca ajuda a distinguir uma cascata de uma nova rodada.
Como identificar a edição de Starlight Princess~Procure o número que acompanha o título na capa e na tela de ajuda. Uma versão diferente pode ter regras próprias.
Gates of Olympus e a esfera multiplicadora~Leia o número na esfera e depois procure no resumo a base usada no cálculo. O ícone por si só não indica o total da rodada.
Peixe e pescador nas fichas de Big Bass~Confira na legenda qual figura traz o valor e qual descreve uma ação. Depois identifique em que etapa essa ação é válida.
Fortune Rabbit além das cores da tela~Compare a silhueta de cada desenho com a legenda. No celular, aumente a imagem para distinguir duas figuras da mesma cor.
Como diferenciar as edições de Big Bass~Comece pelo subtítulo e pelo estúdio. Uma captura recortada pode deixar de fora a parte do nome que distingue duas edições.
Como ler símbolos que mudam de função~Compare a legenda da tela inicial com a da rodada especial. Registre em qual delas o mesmo ícone passa a ter outro significado.
O contador de Big Bass Bonanza~Veja se a indicação mostra rodadas usadas ou restantes. Compare o valor antes e depois da animação para descobrir o sentido da contagem.
Como os grupos mudam a leitura de Sugar Rush~Siga a borda de um grupo e verifique se as casas diagonais contam. Compare essa regra com a de Gates of Olympus antes de interpretar a segunda tela.
Double Fortune em português e inglês~Na tela de ajuda, encontre a expressão em inglês e o desenho correspondente na tradução. Compare a quantidade exigida nas duas legendas.
""")))
IDRULE=lines("""
Apa arti remaining pada penghitung putaran?~Jika angka berubah dari 8 menjadi 7 setelah satu putaran, angka kedua menunjukkan sisa putaran. Catat kapan penghitung diperbarui.
Putaran tambahan dan jumlah yang tersisa~Misalnya tersisa empat putaran. Sesudah satu dipakai dan dua ditambahkan, layar akan menunjukkan lima jika keduanya langsung dicatat.
Mengapa RTP berbeda dari hasil satu sesi?~Persentase teoretis merangkum banyak putaran. Catatan sepuluh putaran hanya menjelaskan sesi itu dan tidak cukup untuk mengukur persentase jangka panjang.
Cara mencocokkan penghitung dengan riwayat~Buka satu catatan yang sudah selesai. Bandingkan angka di awal dan akhir sebelum menghitung berapa kali penghitung benar-benar berubah.
Kapan putaran gratis mulai dihitung?~Perhatikan saat layar pengantar ditutup. Cari angka pertama pada panel fitur dan bedakan dari angka yang muncul selama animasi pembuka.
Membaca putaran gratis pada layar kecil~Cari label di dekat tombol bantuan. Jika angkanya terpotong dalam posisi tegak, putar layar sebelum membandingkan dua tangkapan gambar.
Angka nol di akhir putaran gratis~Setelah penghitung mencapai nol, periksa apakah ringkasan masih terbuka. Angka nol menjelaskan sisa giliran, bukan nilai yang ditampilkan pada ringkasan.
Free spins dan bonus round dalam bahasa Indonesia~Istilah pertama merujuk pada jumlah putaran, sedangkan istilah kedua menamai suatu tahap. Cek apakah tahap tersebut memiliki penghitung tersendiri.
Membaca koma desimal pada angka RTP~Angka 96,5% dalam penulisan Indonesia sama dengan 96.5% pada tampilan berbahasa Inggris. Periksa tanda persen sebelum membandingkan.
Dari delapan putaran menjadi tujuh~Angka 08 menunjukkan jumlah awal dalam contoh ini. Satu putaran yang selesai mengubahnya menjadi 07. Perhatikan bagian layar yang tetap dan bagian yang berubah.
Membedakan putaran dan animasi beruntun~Perubahan gambar dapat terjadi beberapa kali dalam satu giliran. Amati apakah penghitung ikut berkurang setiap kali gambar berganti.
RTP versi mana yang sedang dibaca?~Catat nama lengkap, penyedia dan versi dari menu bantuan. Dua lembar informasi dengan gambar yang sama belum tentu memakai konfigurasi yang sama.
RTP dan frekuensi hasil dalam satu tabel~Satu kolom membahas nilai teoretis, kolom lain bisa menghitung seberapa sering peristiwa muncul. Bandingkan judul kolom sebelum membaca persentasenya.
Mengapa penghitung bertambah di tengah fitur?~Periksa apakah ada baris tambahan di riwayat. Pisahkan angka yang baru ditambahkan dari sisa yang sudah tercatat sebelumnya.
Satu putaran atau satu rangkaian gambar?~Lihat nomor ronde di riwayat demonstrasi. Beberapa gambar dengan nomor yang sama dapat menunjukkan tahapan berbeda dari satu putaran.
Cara membaca ringkasan putaran gratis~Bandingkan penghitung terakhir dengan jumlah putaran pada ringkasan. Satu menunjukkan sisa saat itu dan satu lagi merangkum seluruh fitur.
Mencocokkan simbol dengan kolom tabel~Pilih satu ikon lalu ikuti barisnya ke kanan. Cari jumlah simbol di kepala kolom sebelum menafsirkan angka pada perpotongan baris dan kolom.
Pengali berlaku pada angka yang mana?~Dalam contoh, hanya bagian kedua senilai 4 yang mendapat pengali 3×. Jika bagian pertama 2, jumlahnya 2 + 12, bukan 18.
Membaca notifikasi putaran ekstra~Catat sisa putaran sebelum notifikasi muncul. Jika layar sudah memperbarui jumlahnya, jangan menambahkan angka pada notifikasi untuk kedua kalinya.
Pengali bertahap dan nilai akhir~Tuliskan urutan perubahan dari 1× ke 2× lalu 3×. Periksa apakah angka baru menggantikan angka lama atau digabungkan dengannya.
Putaran tersisa setelah layar dimuat ulang~Bandingkan identitas ronde dan waktu pada riwayat sebelum dan sesudah halaman dimuat ulang. Layar yang sama dapat menampilkan kembali tahap yang sudah selesai.
Dua pengali pada satu tampilan~Tanda 2× dan 3× bisa berada di dua panel berbeda. Baca keterangan masing-masing sebelum menganggap keduanya digunakan dalam perhitungan yang sama.
RTP dan angka dalam riwayat pribadi~Riwayat mencatat kejadian yang telah selesai. RTP adalah parameter teoretis, sehingga selisih keduanya tidak menunjukkan bahwa hasil tertentu akan segera muncul.
Putaran otomatis dan putaran gratis~Perhatikan nama fitur yang tampil di atas angka. Penghitung mode otomatis dan penghitung putaran fitur menjelaskan dua hal yang berbeda.
Membaca simbol pemicu putaran gratis~Buka daftar simbol dan periksa posisi yang diizinkan. Cocokkan baris pemicu dengan tahap yang sedang ditampilkan pada layar.
Mencari sumber angka RTP pada ponsel~Periksa panel informasi versi yang sedang dibuka. Angka pada gambar promosi lama perlu dicocokkan dengan keterangan pada panel tersebut.
Mengapa dua ulasan mencantumkan RTP berbeda?~Bandingkan tanggal ulasan, nama varian, dan versi aturan. Jika data versi tidak ada, tandai kedua angka itu sebagai data yang belum sebanding.
""")
IDDOM='betkemuning betseroja harimaureel intanspin jackpotkenari jackpottambora kasinosemarak koincempaka koinseroja merantireel nayakaspin pinangspin pradanareel putarkemuning rasiwin reelmahitala reelparamita reelsamirana reelseroja reelsuralaya serojareel slotgemintang slotprabaswara slotsembada slotwirama spincandrika tarunareel'.split()
assert len(IDRULE)==len(IDDOM)==27 and len(BR)==21
RULES=dict(zip(IDDOM,IDRULE))
IDARCH=lines("""
nama edisi~Bandingkan judul di sampul dan nama lengkap pada menu bantuan. Satu kata tambahan bisa menandai edisi lain.
gambar simbol~Pilih satu ikon pada tiap gambar, lalu cocokkan dengan baris legenda. Warna yang serupa tidak menjamin fungsi yang sama.
urutan layar~Pisahkan gambar pembuka, layar permainan dan ringkasan. Urutan gambar pada artikel belum tentu mengikuti waktu kejadian.
istilah asli~Catat label berbahasa Inggris di samping terjemahannya. Cari label yang sama di menu sebelum mengartikan sebuah angka.
tanggal ulasan~Periksa tanggal gambar dan tanggal terbit tulisan. Bila keduanya berbeda, gunakan catatan versi untuk menjelaskan selisihnya.
panel bantuan~Perhatikan ikon informasi dan letak daftar aturan. Bandingkan keterangan lengkap dengan kalimat singkat di bawah sampul.
versi seluler~Buka kedua gambar pada lebar layar yang sama. Periksa bagian panel bawah yang mungkin hilang dari potongan tangkapan layar.
kolom angka~Cari satuan pada kepala kolom. Nilai simbol, jumlah ikon dan pengali perlu dicatat terpisah.
""")
GUIDES={
'id-ID':lines("""
Cara memeriksa versi~Cocokkan judul dan penyedia pada layar bantuan dengan keterangan di bawah gambar. Catat perbedaan kecil pada nama edisi.
Membaca legenda simbol~Ikuti satu simbol dari ilustrasi menuju tabel. Periksa apakah kolom di atasnya menunjukkan jumlah ikon atau nilai pengali.
Urutan satu putaran~Amati bagian awal, perubahan di tengah dan ringkasan. Bandingkan nomor ronde untuk mengetahui apakah urutan tersebut masih satu peristiwa.
Tampilan ponsel~Bandingkan dua posisi layar pada ponsel. Jika satu keterangan hilang ketika tampilan dipersempit, periksa panel bantuan lengkap.
Arti angka di layar~Baca satuan di samping angka sebelum membandingkan nilai. Tanda persen, tanda kali dan hitungan putaran memiliki fungsi berbeda.
Istilah dalam bantuan~Tandai kata yang belum jelas di panel informasi. Bandingkan label asli dengan kalimat di sekitarnya, lalu cari contoh pada layar yang sama.
"""),
'en-PH':lines("""
Reading the feature counter~Check whether the number records rounds left or rounds completed. A change from eight to seven gives a different answer from a change from zero to one.
Finding the rule behind an icon~Match one icon to the help screen. Look for a limit on where it can appear before applying that rule to the whole grid.
Checking a screenshot on mobile~Compare the top and bottom edges of the screenshot with the full help screen. A cropped label can make a running count look like a final total.
"""),
'fil-PH':lines("""
Ano ang ibig sabihin ng RTP?~Ang RTP ay teoretikal na porsiyento para sa napakaraming ikot. Hindi nito masasabi ang resulta ng susunod na ikot.
Saan makikita ang bersiyon ng laro?~Ihambing ang pamagat sa pabalat at ang nakasulat sa menu ng tulong. Magkaibang bersiyon ang maaaring gumamit ng magkaparehong larawan.
Paano basahin ang porsiyento?~Tingnan kung ano ang sinusukat ng bilang. Ang porsiyento sa talaan ng laro ay iba sa bilang ng natapos na ikot.
Bakit magkaiba ang dalawang tala?~Ihambing ang petsa at pangalan ng gumawa sa dalawang tala. Kapag magkaiba ang bersiyon, suriin muna ang kani-kaniyang tuntunin.
Ano ang ipinapakita ng isang ikot?~Ang buod ay para sa natapos na ikot. Ang RTP sa talaan ay tumutukoy sa inaasahang halaga sa napakaraming ikot.
"""),
'bn-BD':lines("""
তথ্যপর্দার সংখ্যা পড়ার উপায়~সংখ্যার পাশে শতাংশ, গুণচিহ্ন বা বাকি ধাপের উল্লেখ আছে কি না দেখুন। একই সংখ্যা ভিন্ন ঘরে ভিন্ন অর্থ বহন করতে পারে।
একটি রাউন্ডের শুরু ও শেষ~শুরুর ছবি আর শেষের সারাংশ পাশাপাশি রাখুন। রাউন্ডের নম্বর একই থাকলে মাঝের পরিবর্তনগুলো একই ঘটনার আলাদা ধাপ হতে পারে।
প্রতীকের তালিকা কীভাবে পড়বেন~একটি চিহ্ন বেছে নিয়ে তার সারি ধরে ডান দিকে যান। ঘরের সংখ্যাটি বোঝার আগে কলামের শিরোনাম পড়ুন।
মোবাইলের ছবিতে কী বাদ পড়েছে~ছবির ওপরের ও নিচের প্রান্ত মিলিয়ে দেখুন। ছোট পর্দায় কাটা পড়া একটি শব্দ সংখ্যাটির অর্থ বদলে দিতে পারে।
একই নামের ভিন্ন সংস্করণ~প্রচ্ছদের নামের সঙ্গে সহায়তা পাতার পুরো নাম ও নির্মাতার নাম মেলান। পুরোনো ছবির তথ্য বর্তমান সংস্করণে আলাদা হতে পারে।
বিবরণ আর উদাহরণের তফাত~নিয়মের বাক্যটি আগে পড়ুন। তার পরে ছবির উদাহরণে কোন শর্তটি পূরণ হয়েছে এবং কোনটি দেখানো হয়নি তা চিহ্নিত করুন।
শেষের সারাংশে কোন সংখ্যা দেখবেন~আলাদা ধাপের হিসাব আর সব ধাপের মোট আলাদা করে লিখুন। যে অংশটি মোটের মধ্যে আছে সেটি দ্বিতীয়বার যোগ করবেন না।
ছবির চিহ্ন ও সহায়তার ভাষা~ছবির নিচের ছোট লেখাটি পড়ুন। রং এক হলেও দুটি চিহ্নের কাজ আলাদা হলে তা বোঝার জন্য পাশের সংজ্ঞা দুটো মিলিয়ে দেখুন।
""")}
def home(d,meta):
    tag=meta['iso']
    stem=d.split('.')[0]
    start,brand=html.unescape(meta['title']).split(' | ')
    brand=brand.split(' · ')[-1]
    name=start.split(' — ')[-1].replace('Arsip slot ','')
    if tag=='pt-BR':head,lead=BR[stem]
    elif stem in RULES:head,lead=RULES[stem]
    elif start.startswith('Arsip slot '):
        angle,lead=option(name,IDARCH)
        head=name+' — '+angle
    else:
        topic=meta.get('term','')
        if tag=='fil-PH'and 'RTP' not in topic:
            variants={'Scatter sa slot':['Ano ang scatter?','Hanapin ang simbolo sa talaan ng laro. Tingnan kung kailangan itong nasa isang linya o kung puwede itong lumitaw sa magkakaibang puwesto.'],
             'Wild na simbolo sa slot':['Kailan ginagamit ang Wild?','Basahin ang listahan ng mga simbolong puwedeng palitan ng Wild. Hanapin din ang mga nakasaad na eksepsiyon.'],
             'Paano basahin ang mga reel ng slot':['Paano bilangin ang mga reel?','Bilangin ang mga hanay mula kaliwa pakanan. Ihiwalay ang bilang ng mga hanay sa dami ng nakikitang simbolo sa bawat isa.']}
            angle,lead=variants[topic]
        else:
            angle,lead=option((tag,name.casefold()),GUIDES[tag])
        head=name+' — '+angle
    return head,lead,brand
