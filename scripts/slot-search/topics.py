"""Editorial notes by intent. Indices are 1-based within each 125-row market."""
# keyword, label, short worked reading example
TEXT = {
'free':[
(38,'Rodadas grátis nos slots','Quando aparece um contador, compare o número antes e depois do giro. Uma nova rodada pode gastar uma unidade, enquanto uma reativação acrescenta outras. O saldo de giros e o valor do prêmio são medidas diferentes.'),
(38,'Putaran gratis di slot','Perhatikan penghitung sebelum dan sesudah satu putaran. Jika putaran tambahan masuk, sisa putaran bisa bertambah walau satu sudah terpakai. Angka itu menunjukkan giliran yang tersisa, bukan nilai hadiah.'),
(38,'স্লট গেমে ফ্রি স্পিন','স্পিনের আগে ও পরে কতটি স্পিন বাকি আছে দেখুন। একটি স্পিন খরচ হলেও নতুন স্পিন যোগ হলে সংখ্যাটি বাড়তে পারে। এই সংখ্যা বাকি স্পিনের হিসাব দেয়, পুরস্কারের অঙ্ক নয়।'),
(38,'Free spins in slots','Compare the counter before and after a spin. If the game adds extra spins, the remaining count can rise even though one spin was used. The counter tells you how many turns remain, not how much they are worth.'),
(38,'Mga libreng ikot sa slot','Tingnan ang bilang bago at pagkatapos ng ikot. Kapag may idinagdag na libreng ikot, puwedeng tumaas ang bilang kahit may nagamit na isa. Bilang ito ng natitirang ikot, hindi halaga ng premyo.')],
'mult':[
(39,'Multiplicadores nos slots','Se o visor mostra 3×, procure o valor ao qual o fator se aplica. Uma combinação de 4 créditos passaria a 12. Se os 12 já aparecem no total, multiplicá-los de novo contaria o mesmo efeito duas vezes.'),
(39,'Pengali dalam permainan slot','Jika layar menampilkan 3×, cari nilai yang terkena pengali. Kombinasi 4 kredit menjadi 12 kredit. Bila total sudah menunjukkan 12, mengalikannya lagi berarti menghitung efek yang sama dua kali.'),
(39,'স্লট গেমে গুণকের হিসাব','পর্দায় ৩× দেখলে আগে দেখুন কোন অঙ্কের ওপর গুণকটি বসবে। ৪ ক্রেডিটের সমন্বয়ে তা প্রযোজ্য হলে ফল ১২ ক্রেডিট। মোট হিসাবে ১২ দেখালে আবার গুণ করলে একই সুবিধা দুবার গোনা হবে।'),
(39,'Slot multipliers','A 3× symbol needs a starting value. If it applies to a four-credit combination, the result is twelve credits. Check whether the total already includes those twelve before applying the multiplier a second time.'),
(39,'Multiplier sa slot','Kapag may 3× sa screen, alamin muna kung aling halaga ang sakop nito. Kung apat na kredito ang batayan, labindalawa ang resulta. Kung kasama na iyon sa kabuuan, huwag nang imultiplika ulit.')],
'wild':[
(43,'O símbolo Wild nos slots','Na tabela, encontre a lista de símbolos que o Wild pode substituir. Depois olhe as exceções. Um desenho que completa uma linha de frutas pode não valer como o símbolo exigido para abrir uma rodada especial.'),
(43,'Simbol Wild pada slot','Buka tabel pembayaran dan cari simbol yang dapat digantikan Wild. Periksa juga pengecualiannya. Wild yang melengkapi deretan buah belum tentu dapat menggantikan simbol pemicu babak bonus.'),
(43,'স্লট গেমে ওয়াইল্ড প্রতীক','পে টেবিলে দেখুন ওয়াইল্ড কোন কোন প্রতীকের জায়গায় বসতে পারে। ব্যতিক্রমগুলোও পড়ুন। ফলের সারি পূরণ করতে পারলেও বোনাস রাউন্ড চালুর জন্য প্রয়োজনীয় প্রতীকের বদলে সেটি কাজে নাও লাগতে পারে।'),
(43,'Wild symbols in slots','Check the substitution list in the paytable, then look for exceptions. A wild that fills the gap in a row of fruit may be unable to stand in for the symbol that triggers a bonus.'),
(43,'Wild na simbolo sa slot','Hanapin sa talaan ng bayad ang mga simbolong puwedeng palitan ng Wild. Tingnan din ang mga eksepsiyon. Maaaring mabuo nito ang hanay ng prutas pero hindi nito laging mapapalitan ang simbolo para sa bonus.')],
'cascade':[
(35,'Slots com cascatas','Acompanhe uma posição que acabou de ficar vazia. Se outro símbolo ocupar o espaço sem um novo giro, anote o valor de cada etapa e compare a soma com o total da rodada.'),
(35,'Simbol berjatuhan di slot','Pilih satu petak yang baru kosong. Jika simbol baru mengisinya tanpa putaran baru, catat nilai tiap tahap. Bandingkan jumlahnya dengan total yang ditampilkan ketika rangkaian berhenti.'),
(35,'ক্যাসকেডিং রিল স্লট','একটি খালি ঘর লক্ষ করুন। নতুন স্পিন ছাড়াই সেখানে আরেকটি প্রতীক এলে প্রতিটি ধাপের অঙ্ক আলাদা করে লিখুন। ধাপগুলো থামলে যোগফলটি পুরো স্পিনের মোটের সঙ্গে মিলিয়ে দেখুন।'),
(35,'Cascading reels in slots','Follow one space after a symbol disappears. If a new symbol fills it without another spin, note the amount at each step. Compare the sum with the final spin total when the sequence ends.'),
(35,'Pagbagsak ng mga simbolo sa slot','Pumili ng puwestong nabakante. Kapag may pumalit na simbolo nang walang bagong ikot, itala ang halaga sa bawat hakbang. Ihambing ang suma sa kabuuang ipinakita sa dulo ng ikot.')],
'rtp':[
(54,'O que é RTP nos slots?','O RTP descreve uma média teórica de longo prazo. Para comparar duas fichas, confira a versão do jogo e a configuração exibida nas regras. O saldo de uma sessão curta não serve para calcular essa média.'),
(54,'Arti RTP slot','RTP menunjukkan rata-rata teoretis dalam jangka panjang. Saat dua halaman mencantumkan angka berbeda, cocokkan versi dan konfigurasi permainan lebih dulu. Saldo dari satu sesi singkat tidak mengukur RTP.'),
(54,'স্লট গেমে আরটিপি কী?','আরটিপি দীর্ঘ সময়ের তাত্ত্বিক গড় ফেরতের হার। দুই জায়গায় আলাদা হার দেখলে গেমের সংস্করণ ও সেটিংস মিলিয়ে দেখুন। অল্প সময়ের ব্যালান্স থেকে এই হার মাপা যায় না।'),
(54,'What is RTP in slots?','RTP is a theoretical average over a large number of plays. If two listings show different percentages, check the edition and the setting in the rules. A short session cannot establish that average.'),
(54,'Ano ang RTP sa slot?','Ang RTP ay teoretikal na average sa napakaraming ikot. Kung magkaiba ang porsiyento sa dalawang pahina, itugma muna ang bersiyon at mga setting. Hindi ito nasusukat sa balanse ng maikling sesyon.')],
'lines':[
(61,'Linhas de pagamento nos slots','Comece pela primeira coluna e siga o traçado indicado na tabela. Três símbolos na mesma altura só formam uma combinação se a linha passar por todos e a direção de leitura coincidir com a regra.'),
(61,'Garis pembayaran slot','Mulai dari kolom pertama dan ikuti jalur pada tabel pembayaran. Tiga simbol yang sejajar baru membentuk kombinasi jika jalurnya melewati ketiganya dan arah pembacaannya sesuai aturan.'),
(61,'স্লট গেমে পে লাইন','প্রথম কলাম থেকে পে টেবিলে দেখানো রেখাটি অনুসরণ করুন। একই সারির তিনটি প্রতীক তখনই একটি লাইনে মিলবে, যখন রেখাটি তিনটির ওপর দিয়ে যাবে এবং পড়ার দিকটিও নিয়মের সঙ্গে মিলবে।'),
(61,'Slot paylines','Trace the highlighted path from the first reel. Three symbols at the same height only count together on a line if the path crosses all three and the rules allow that direction.'),
(61,'Mga linya ng bayad sa slot','Sundan ang guhit mula sa unang reel. Kahit magkakapantay ang tatlong simbolo, kailangang daanan silang lahat ng linya sa direksiyong itinakda sa tuntunin.')],
'cluster':[
(36,'Slots com pagamento por grupos','Marque dois símbolos iguais que se tocam apenas pela ponta. Confira se a regra aceita diagonais ou se exige lados em comum. Essa diferença muda a contagem antes mesmo de consultar o tamanho mínimo do grupo.'),
(36,'Slot dengan sistem cluster','Cari dua simbol sama yang hanya bertemu di sudut. Periksa apakah sambungan diagonal dihitung atau harus berbagi sisi. Perbedaan ini mengubah ukuran kelompok sebelum batas minimum diterapkan.'),
(36,'ক্লাস্টার পে স্লট','একই রকম দুটি প্রতীক শুধু কোণে ছুঁয়ে থাকলে নিয়মে দেখুন তির্যক সংযোগ ধরা হয় কি না। কেবল পাশাপাশি বা ওপর-নিচে থাকা ঘর গুনলে দলের আকার বদলে যেতে পারে।'),
(36,'Cluster pays slots','Find two matching symbols touching at a corner. Check whether diagonal contact counts or whether they must share an edge. This can change the cluster size before you even check the minimum required.'),
(36,'Mga kumpol ng simbolo sa slot','Pansinin ang dalawang simbolong magkadikit lang sa sulok. Alamin kung kasama ang pahilis o kung kailangang magkatabi ang mga gilid. Magbabago ang bilang ng simbolo sa kumpol depende rito.')],
'resp':[
(45,'Respin nos slots','Ao rever uma repetição, observe quais rolos ficaram parados e quais giraram outra vez. Uma posição fixa ajuda a identificar o que foi mantido entre as duas telas.'),
(45,'Fitur respin pada slot','Bandingkan dua tampilan berurutan. Tandai gulungan yang diam dan gulungan yang berputar lagi. Posisi yang tidak bergerak menunjukkan bagian yang dipertahankan selama respin.'),
(45,'স্লটে রিস্পিন','পরপর দুটি পর্দা মিলিয়ে দেখুন কোন রিলটি স্থির ছিল আর কোনটি আবার ঘুরেছে। একই ঘরে থেকে যাওয়া প্রতীকটি দেখে বোঝা যায় রিস্পিনে কোন অংশ ধরে রাখা হয়েছিল।'),
(45,'Respins in slots','Compare the screen before and after a respin. Mark which reels stayed still and which moved. A symbol that remains in place helps identify what the feature carried forward.'),
(45,'Respin sa slot','Ihambing ang dalawang magkasunod na larawan. Tukuyin ang mga reel na nanatili at ang mga umikot muli. Makikita sa mga simbolong hindi gumalaw kung ano ang pinanatili sa respin.')],
'scatter':[
(44,'Scatter nos slots','Confira quantos símbolos são exigidos para ativar o recurso e em quais rolos podem aparecer. Verifique separadamente se a mesma combinação também paga créditos. São duas regras distintas.'),
(44,'Simbol Scatter di slot','Periksa berapa simbol yang diperlukan untuk mengaktifkan fitur dan pada gulungan mana simbol itu boleh muncul. Baca bagian pembayaran secara terpisah untuk mengetahui apakah kombinasi yang sama juga memberi kredit.'),
(44,'স্লটে স্ক্যাটার প্রতীক','ফিচার চালু করতে কয়টি স্ক্যাটার লাগে এবং কোন রিলে সেগুলো থাকতে হবে তা দেখুন। একই সমন্বয়ে ক্রেডিটও মেলে কি না জানতে পে টেবিলের আলাদা ঘরটি পড়ুন।'),
(44,'Scatter symbols in slots','Check how many scatters open the feature and which reels can carry them. Then look at the payout column separately. Triggering a feature and receiving credits for the symbols can have different requirements.'),
(44,'Scatter sa slot','Tingnan kung ilang Scatter ang kailangan para sa tampok at saang reel sila maaaring lumitaw. Hiwalay na basahin kung may katumbas ding kredito ang kombinasyong iyon.')],
'pay':[
(53,'Como ler a tabela de um slot','Escolha um símbolo e siga a linha até a coluna com a quantidade que apareceu. Confira a unidade antes de comparar o resultado com o visor. Créditos e valores em moeda podem usar escalas diferentes.'),
(53,'Cara membaca tabel pembayaran slot','Pilih satu simbol lalu ikuti barisnya sampai kolom yang sesuai dengan jumlah simbol di layar. Periksa satuannya sebelum membandingkan hasil. Kredit dan nilai uang bisa memakai skala yang berbeda.'),
(53,'স্লট গেমের পে টেবিল পড়ার নিয়ম','একটি প্রতীক বেছে নিয়ে তার সারিতে যান। পর্দায় যতটি মিলেছে সেই সংখ্যার কলাম দেখুন। ক্রেডিট আর টাকার অঙ্ক তুলনা করার আগে একক মিলিয়ে নিন।'),
(53,'How to read a slot paytable','Pick one symbol and follow its row to the column for the number of matches. Before comparing that entry with the screen total, check the unit. Credits and cash amounts can use different scales.'),
(53,'Pagbasa ng paytable sa slot','Pumili ng simbolo at sundan ang hilera hanggang sa bilang ng mga nagkatugma. Suriin ang yunit bago ihambing sa kabuuan. Maaaring magkaiba ang halaga ng isang kredito at isang piso.')],
'layout':[
(52,'Como funciona um slot online','Escolha uma coluna na imagem e conte as posições visíveis. Repita a leitura nas bordas e no centro. Se uma coluna for mais alta, multiplicar a largura pela altura máxima vai incluir posições que não existem.'),
(52,'Cara kerja mesin slot','Hitung posisi yang terlihat pada tiap gulungan, mulai dari tepi lalu ke tengah. Bila tinggi gulungan berbeda, mengalikan lebar dengan tinggi maksimum akan memasukkan petak yang sebenarnya tidak ada.'),
(52,'স্লট মেশিন কীভাবে কাজ করে','প্রান্ত থেকে মাঝখান পর্যন্ত প্রতিটি রিলে কয়টি ঘর দেখা যায় গুনুন। রিলের উচ্চতা আলাদা হলে সবচেয়ে লম্বা রিলের ঘরসংখ্যা দিয়ে সব রিলকে গুণ করলে বাড়তি ঘর ধরা পড়বে।'),
(52,'How online slots work','Count the visible positions on each reel, starting at the edge and moving inward. If the reels differ in height, multiplying the width by the tallest reel will include spaces that do not exist.'),
(52,'Paano basahin ang mga reel ng slot','Bilangin ang nakikitang puwesto sa bawat reel mula sa gilid papunta sa gitna. Kung iba-iba ang taas, sobra ang mabibilang kapag ginamit ang pinakamataas na reel para sa lahat.')]}

