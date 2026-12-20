"""Homepage reading paths. Slugs below must resolve to an existing guide on the same site."""
def rows(data):
    return {row.split('|')[0]:row.split('|')[1:] for row in data.strip().splitlines()}


portals=rows("""
alunslot|5-fortune-dragon|Mengenali gulungan pengali di Fortune Dragon|Cari kolom yang memuat tanda ×. Pisahkan angka di kolom itu dari jumlah simbol yang terlihat di papan.
cerahspin|4-fortune-snake|Apa arti Wild x10 di Fortune Snake?|Periksa dua bagian pada tabel simbol. Bagian pertama menjelaskan fungsi pengganti, bagian kedua menjelaskan pengali.
embunspin|kebijakan-privasi|Data apa yang diminta aplikasi?|Baca bagian tujuan pengumpulan data sebelum menyetujui izin akses. Cocokkan keterangan itu dengan izin yang muncul di ponsel.
kasinoaruna|kontrak-penggunaan|Mencari batas wilayah dalam syarat penggunaan|Gunakan fitur pencarian di peramban untuk menemukan kata “wilayah”. Periksa apakah ketentuan itu menyebut Indonesia.
kasinokilau|6-fortune-mouse|Apa yang tetap saat gulungan berputar lagi?|Di Fortune Mouse, amati posisi di tengah lalu bandingkan dengan dua gulungan di sampingnya.
kasinopijar|9-mahjong-ways|Membaca urutan perubahan di Mahjong Ways|Ikuti satu ubin dari atas ke bawah. Catat posisinya sebelum simbol hilang dan setelah ruang kosong terisi.
kiranaspin|7-lucky-neko|Simbol kucing di Lucky Neko|Perhatikan tulisan di samping simbol kucing. Pisahkan jumlah simbol yang muncul dari nilai pengali pada layar.
koinlentera|bermain-tanggung-jawab|Kapan perlu berhenti sejenak?|Tentukan batas waktu sebelum membuka permainan. Pasang pengingat di ponsel dan periksa kembali berapa lama waktu yang sudah berlalu.
lenterareel|kontak-dan-layanan|Cara mencatat kendala akses di ponsel|Tulis waktu kejadian beserta zona WIB, WITA, atau WIT. Saat melampirkan tangkapan layar, tutupi nomor telepon dan kode masuk.
mahkotareel|5-fortune-dragon|Membaca angka di samping naga emas|Pada gambar Fortune Dragon, periksa apakah angka berada di gulungan atau di panel hasil. Letaknya membantu menjelaskan fungsi angka itu.
putarpermata|8-ganesha-gold|Cara membaca tabel Ganesha Gold|Mulai dari satu ikon. Temukan baris dengan ikon yang sama lalu cocokkan jumlah kemunculan dengan judul kolom.
reelrimba|3-fortune-rabbit|Mencocokkan edisi Fortune Rabbit|Periksa nama pengembang pada layar bantuan. Sampul dengan gambar kelinci saja belum cukup untuk mengenali versi yang dibahas.
reelsenja|4-fortune-snake|Menelusuri susunan Wild di Fortune Snake|Amati satu kolom saat simbol tersusun vertikal. Periksa berapa petak yang ditempati sebelum membaca keterangan Wild.
slotseruni|ninja-raccoon|Menelaah profil Ninja Raccoon Frenzy|Pisahkan keterangan studio dan nama edisi dari uraian fitur. Periksa bagian mana yang dapat dicocokkan dengan layar bantuan.
tirtareel|9-mahjong-ways|Warna ubin dan urutan di Mahjong Ways|Pilih satu ubin berwarna untuk diikuti. Periksa apakah warnanya berubah atau ubin lain jatuh ke posisi yang sama.
dalisaybet|starlight-princess|What does 1000 mean in Starlight Princess 1000?|Keep the number in the edition name when comparing rules. Check the grid shown in the guide against the one on your phone.
gintoslots|speed-winner|How to read the Speed Winner game sheet|Start with the provider and full title. Then match the layout in the illustration to the size listed in the game sheet.
hirayaslots|gem-saviour-sword|Which Gem Saviour edition is on screen?|Look for the word Sword in the title, then compare the symbols in the guide with the help screen on your phone.
hiwagabet|tree-of-fortune|How to read the Tree of Fortune symbol list|Start with an ordinary symbol and find its row. Check whether special symbols have a separate entry before applying the same rule.
liwaywaybet|fortune-horse|Which Fortune Horse details are documented?|Separate the values printed on the game sheet from claims in a review. A missing field is a question to check, not a zero.
mahikaslots|fortune-snake|Stacked symbols in Fortune Snake|Trace one column from top to bottom. Count the positions it covers before comparing it with the Wild entry in the rules.
mindanaoslots|gem-saviour-sword|Finding the right Gem Saviour Sword rules|Compare the edition shown on your phone with the name in the provider profile. Similar cover art can hide a different rule set.
silahisbet|wild-bounty|Reading a Wild Bounty Showdown feature|Find the trigger symbol in the help panel and note its required positions. A feature animation alone does not explain how it started.
visayasslots|mahjong-ways-2|What changes in Mahjong Ways 2?|Follow one tile through a cascade. Use the next frame to distinguish a falling tile from one that changed in place.
bongoslots|le-zeus|লে জিউসের প্রতীক চেনার উপায়|ছবিতে একটি প্রতীক বেছে নিয়ে নিয়মের তালিকায় মিলিয়ে দেখুন। সাধারণ প্রতীক আর বিশেষ চিহ্নের ব্যাখ্যা আলাদা জায়গায় থাকতে পারে।
kusumslots|shark-bounty|Shark Bounty-এর পর্দা কীভাবে পড়বেন?|প্রথমে গেমের পুরো নাম ও নির্মাতার নাম মিলিয়ে নিন। তারপর ছবির একেকটি কলাম ধরে দৃশ্যমান ঘর গুনুন।
meghslots|lucky-neko|Lucky Neko-তে খালি ঘর কীভাবে ভরে?|একটি প্রতীক সরে যাওয়ার পর তার ওপরের ঘরটি লক্ষ করুন। পরের ছবিতে কোন প্রতীকটি নেমে এসেছে তা মিলিয়ে দেখুন।
mitalibet|jungle-delight|Jungle Delight-এর নিয়মে কোন তথ্য কোথায়?|নির্মাতার নাম দিয়ে শুরু করুন। এরপর নিয়মের পাতায় সাধারণ প্রতীক ও বিশেষ ফিচারের বর্ণনা আলাদা করে পড়ুন।
ronginbet|the-dog-house|The Dog House-এর কোন সংস্করণ দেখছেন?|ছবির নামের শেষে বাড়তি কোনো শব্দ আছে কি না দেখুন। একই রকম প্রচ্ছদ থাকলেও খেলার ছক ভিন্ন হতে পারে।
shokalslots|wolf-gold|Wolf Gold-এর ছবির সঙ্গে নিয়ম মেলাবেন কীভাবে?|একটি চিহ্ন বেছে নিয়ে তালিকায় তার সারি খুঁজুন। পাশে লেখা সংখ্যাটি প্রতীকের সংখ্যা নাকি অন্য কোনো মান তা দেখুন।
sylhetslots|fruit-party|Fruit Party-তে পাশাপাশি থাকা চিহ্ন গোনা|একই রঙের চিহ্নগুলো কোথায় ছুঁয়েছে দেখুন। কোন দিকের সংযোগ গণনায় আসে তা নিয়মের ছবি থেকে মিলিয়ে নিন।
cinejogora|como-montar|Uma sessão de jogos em casa|Confira quantos controles estão disponíveis e quanto tempo cada pessoa tem. Escolha uma partida que caiba nesse intervalo.
jogopixelbr|acessibilidade|Como testar a acessibilidade de um jogo|Baixe o volume e observe se as legendas indicam de onde vem o som. Depois confira se o tamanho do texto pode ser ajustado.
pixeltelabr|cores-contraste|Quando a cor não basta na tela|Compare dois botões com o brilho do celular reduzido. Veja se o texto e a forma ainda permitem distinguir as ações.
telaflixbrasil|como-escolher|Uma série para uma noite curta|Some a duração dos episódios que pretende ver e reserve um intervalo. Confira se a história fecha um arco no tempo disponível.
""")

focus=rows("""
embunreel|/ponsel/memeriksa-keamanan-unduhan|Sebelum memasang aplikasi di ponsel|Bandingkan nama penerbit pada halaman unduhan dengan nama di toko aplikasi. Periksa izin yang diminta sebelum memasang.
kasinoaksara|/panduan/cara-membandingkan-platform|Membandingkan dua halaman bantuan|Cari tanggal pembaruan, wilayah layanan, dan cara menghubungi pengelola pada kedua halaman. Tandai keterangan yang belum ada.
kasinosembada|/akun/daftar-periksa-pendaftaran-akun|Kolom wajib dan pilihan saat mendaftar|Cari tanda bintang pada formulir. Baca tujuan pengumpulan data sebelum mengisi kolom tambahan.
nirmalaspin|/akun/akses-dan-keamanan-akun|Memeriksa sesi akun yang masih aktif|Cocokkan nama perangkat dan waktu masuk dengan aktivitas Anda. Periksa zona waktu yang dipakai pada daftar sesi.
putartambora|/ponsel/memeriksa-keamanan-unduhan|Kenali halaman unduhan yang keliru|Baca nama domain secara lengkap di bilah alamat. Periksa kembali nama pengembang jika halaman berpindah setelah diketuk.
reelkemuning|/akun/akses-dan-keamanan-akun|Apa yang perlu dicek setelah berganti ponsel?|Periksa perangkat yang terhubung dan metode pemulihan akun. Pastikan alamat email pemulihan masih dapat dibuka.
reeltambora|/akun/daftar-periksa-pendaftaran-akun|Nomor Indonesia pada formulir akun|Jika +62 sudah muncul di depan kolom, baca contoh format yang diminta. Hindari menuliskan kode negara dua kali.
spinsamirana|/panduan/cara-membandingkan-platform|Apakah panduan ini berlaku di Indonesia?|Temukan bagian tentang wilayah dan bahasa layanan. Contoh dari negara lain belum tentu sesuai dengan ketentuan di Indonesia.
arcopg|/articles/editorial-|O que a data de uma ficha revela?|Procure a data do registro e a da consulta. Uma função descrita na versão antiga pode ter mudado na tela atual.
brilhopg|/articles/editorial-|Como conferir uma ficha de jogo|Compare o nome do estúdio e da edição no guia com o que aparece na tela de ajuda. Marque os dados que faltam.
brisa777|/articles/editorial-|Cashback e categoria VIP têm o mesmo prazo?|Confira a data de apuração e a de validade em cada regulamento. Um prazo pode terminar antes do outro.
luapg777|/articles/editorial-|Títulos parecidos, edições diferentes|Leia até o fim do nome. Um número ou subtítulo pode identificar outra versão, com uma tabela de símbolos própria.
nexopg|/articles/editorial-|Como ler as telas de Plinko e Mines|Compare as instruções do tabuleiro com as configurações da conta. Cada uma responde a uma dúvida diferente.
pulsopg|/articles/editorial-|O bônus faz parte do jogo?|Procure a descrição na ajuda do próprio jogo. Se houver um regulamento separado, confira quem o publicou e por quanto tempo vale.
ritmo777|/articles/editorial-|Como comparar duas edições de um jogo|Anote o nome completo e o estúdio antes de colocar as telas lado a lado. Compare uma função por vez.
trevopg777|/articles/editorial-|Starlight Princess e Fortune Gems em detalhe|Localize um símbolo especial em cada tabela e confira quando ele aparece. A animação sozinha não explica a regra.
velapg|/articles/editorial-|Onde confirmar as informações de um guia?|Veja se a ficha identifica a edição e a data da consulta. Abra a ajuda daquela versão para conferir o que mudou.
vivapg777|/articles/editorial-|A mesma cor indica a mesma função?|Escolha um ícone em cada tela e consulte as duas legendas. Compare o que os textos atribuem a cada ícone.
""")

topics=rows("""
arenjackpot|Muay Thai|Bagaimana membaca RTP Muay Thai Champion?|Angka RTP merangkum banyak putaran teoretis. Catat versi dan persentase yang dicantumkan pada panel informasi.
bayupg|Lucky Panda|RTP Lucky Panda dan hasil satu sesi|Satu sesi singkat bisa sangat berbeda dari nilai teoretis. Periksa edisi pada menu bantuan sebelum membandingkan dua angka.
betangin|Mask Carnival|Apa yang dikalikan di Mask Carnival?|Temukan angka sebelum tanda × dan keterangan di sampingnya. Periksa apakah pengali diterapkan pada simbol tertentu atau pada jumlah akhir.
betkenanga|Lucky Tiger|Cara membaca papan Lucky Tiger|Mulai dari kolom paling kiri. Hitung posisi yang terlihat lalu cocokkan susunannya dengan ilustrasi dalam panduan.
betkencana|Midas Fortune|Simbol apa yang diganti Wild di Midas Fortune?|Temukan Wild pada legenda lalu periksa daftar pengecualiannya. Jangan menyimpulkan fungsinya hanya dari warna simbol.
damarspin|Wild Fireworks|Mengenali Wild di Wild Fireworks|Cari gambar Wild pada tabel simbol. Baca baris yang menyebutkan kapan ikon itu bisa menggantikan ikon lain.
danaupg|The Dog House|RTP edisi The Dog House Megaways|Pastikan kata Megaways tercantum pada kedua sumber. Angka dari edisi berbeda tidak bisa langsung dibandingkan.
jawapg|Wild Coaster|Kapan pengali Wild Coaster diterapkan?|Perhatikan angka di panel hasil sebelum dan sesudah animasi. Cari langkah yang mengubah nilai dasar pada rincian putaran.
kasinorasi|Shark Bounty|Membaca susunan gulungan Shark Bounty|Hitung kolom terlebih dahulu, lalu periksa jumlah posisi pada tiap kolom. Cocokkan hasilnya dengan gambar di menu aturan.
koinbanyu|Medusa|Membaca persentase RTP Medusa|Periksa tanda koma atau titik pada angka desimal. Dalam penulisan Indonesia, 96,5% dan 96.5% pada layar berbahasa Inggris merujuk nilai yang sama.
koinmeranti|Wild Bounty|Pengali pada Wild Bounty Showdown|Pilih satu baris hasil lalu telusuri nilai sebelum dikalikan. Periksa apakah angka akhir sudah memasukkan pengali.
koinrasi|Big Bass Splash|RTP mana yang berlaku untuk Big Bass Splash?|Cari judul lengkap di menu informasi. Simpan tanggal dan versi ketika dua ulasan menampilkan persentase yang berbeda.
merakreel|Speed Winner|Membedakan pengali dan jumlah di Speed Winner|Tanda × biasanya menyertai faktor pengali. Lihat kolom yang dirujuk oleh tanda itu sebelum menafsirkan angka di sebelahnya.
mustikareel|Phoenix Rises|Apa arti RTP di lembar Phoenix Rises?|Periksa satuan pada tabel informasi. Angka dalam persen menjelaskan rata-rata teoretis jangka panjang.
padireel|Release the Kraken|Cara memeriksa RTP Release the Kraken|Cocokkan judul dan studio pada layar pembuka dengan halaman aturan. Catat apakah halaman itu mencantumkan satu nilai atau beberapa versi.
pgcempaka|Jungle Delight|Jungle Delight dan angka rata-rata teoretis|Periksa keterangan di samping RTP. Nilai rata-rata jangka panjang tidak menunjukkan apa yang akan terjadi pada putaran berikutnya.
reelsagara|Farmstead Fortune|Membaca data RTP Farmstead Fortune|Catat judul kolom sebelum menyalin persentase. RTP dan frekuensi kemunculan suatu hasil mengukur dua hal berbeda.
slotkenari|Bali Vacation|Melihat versi dan RTP Bali Vacation|Buka bagian informasi, cocokkan nama studio dan periksa apakah persentase itu merujuk pada edisi yang terlihat di layar.
slotpurnama|Wisdom of Athena|Edisi 1000 pada Wisdom of Athena|Sertakan angka 1000 ketika mencari lembar aturan. Pastikan edisinya sama sebelum mencocokkan nilai RTP.
spinkemuning|Dragon Tiger Luck|Cara membaca tanda × di Dragon Tiger Luck|Cari nilai yang berada tepat sebelum pengali diterapkan. Pisahkan angka pengali dari banyaknya simbol yang muncul.
spinmatoa|Azteca Legacy|Urutan pengali pada Azteca Legacy|Ikuti rincian hasil dari atas ke bawah. Lihat kapan pengali masuk dalam perhitungan agar tidak menghitungnya dua kali.
""")
