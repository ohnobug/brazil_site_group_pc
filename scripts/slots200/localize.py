"""Local labels for four distinct audiences. The site name stays in Latin script."""

labels = """
home|Início|Beranda|Home|প্রচ্ছদ
read|Ler a análise|Baca ulasan|Read the feature|বিশ্লেষণ পড়ুন
features|Comparações|Perbandingan|Comparisons|তুলনা
games|Catálogo|Katalog|Game index|গেম তালিকা
saved|Salvos|Tersimpan|Saved|সংরক্ষিত
about|Sobre|Tentang|About|পরিচিতি
all|Ver todas|Lihat semua|View all|সব দেখুন
both|Lado a lado|Berdampingan|Side by side|পাশাপাশি
recent|Em destaque|Pilihan editor|Editor's picks|নির্বাচিত লেখা
series|Caderno de jogos|Jurnal permainan|Slot journal|স্লট পত্রিকা
next|Continue lendo|Bacaan terkait|More to explore|আরও পড়ুন
question|O que observar|Yang perlu diamati|What to look for|কী লক্ষ করবেন
details|Como a tela muda|Perubahan layar|How the screen changes|পর্দায় কী বদলায়
library|Explore por jogo|Jelajahi per judul|Browse by game|গেম ধরে খুঁজুন
analysis|Leitura visual|Catatan visual|Visual notes|চিত্র বিশ্লেষণ
search|Buscar por título ou tema|Cari judul atau tema|Search titles or themes|নাম বা বিষয় খুঁজুন
none|Nenhum resultado. Tente outra palavra.|Tidak ada hasil. Coba kata lain.|No matches. Try another term.|কিছু পাওয়া যায়নি। অন্য শব্দ দিয়ে খুঁজুন।
remember|Salvar leitura|Simpan bacaan|Save article|লেখা রাখুন
forget|Remover dos salvos|Hapus dari daftar|Remove from saved|তালিকা থেকে সরান
empty|Abra uma análise e escolha “Salvar leitura”. A lista fica neste navegador.|Buka ulasan lalu pilih “Simpan bacaan”. Daftar hanya tersimpan di peramban ini.|Open a feature and choose “Save article”. This list stays in this browser.|লেখা খুলে “লেখা রাখুন” বেছে নিন। এই তালিকা শুধু এই ব্রাউজারেই থাকে।
source|Fontes e critérios|Sumber dan metode|Sources and method|উৎস ও পদ্ধতি
note|Leitura para adultos · Sem apostas ou depósitos|Bacaan dewasa · Tanpa taruhan atau setoran|For adult readers · No bets or deposits|প্রাপ্তবয়স্কদের জন্য · এখানে বাজি বা জমার সুবিধা নেই
method|Comparamos a arte, os símbolos e as regras visuais de jogos de rolos. Cada análise parte de duas fichas do catálogo e de suas capas. A ficha descreve uma edição específica. Outras versões podem mudar. Uma imagem isolada não permite prever resultados.|Kami membandingkan ilustrasi, simbol, dan aturan visual permainan slot. Setiap ulasan merujuk pada dua entri katalog beserta sampulnya. Versi lain dapat berbeda. Gambar tunggal tidak dapat digunakan untuk meramalkan hasil.|We study slot artwork, symbols and visual rules. Each comparison draws on a pair of catalog entries and their covers. The descriptions apply to the editions shown. Other releases may differ. A still image cannot predict an outcome.|আমরা স্লটের প্রচ্ছদ, প্রতীক ও পর্দার নিয়ম তুলনা করি। প্রতিটি লেখার ভিত্তি দুটি গেমের ক্যাটালগ ও প্রচ্ছদ। ভিন্ন সংস্করণে নিয়ম বদলাতে পারে। একটি ছবি দেখে ফল অনুমান করা যায় না।
policy|Os textos foram preparados com assistência de IA a partir de um acervo em português. As referências abaixo identificam as fichas consultadas. Não testamos apostas com dinheiro. As leituras salvas ficam no armazenamento local e podem ser removidas na página Salvos.|Teks disusun dengan bantuan AI dari arsip berbahasa Portugis. Rujukan di bawah menunjukkan asal catatan. Kami tidak menguji taruhan uang asli. Bacaan tersimpan berada di perangkat ini dan bisa dihapus lewat halaman Tersimpan.|AI assisted the adaptation of Portuguese-language archive notes. The sources below identify the original listings. We did not test real-money wagers. Saved articles use local browser storage and can be removed on the Saved page.|পর্তুগিজ ভাষার সংরক্ষিত তথ্য থেকে এআইয়ের সহায়তায় লেখাগুলো তৈরি করা হয়েছে। নিচে মূল নথির পরিচয় আছে। আমরা টাকা দিয়ে কোনো বাজি পরীক্ষা করিনি। সংরক্ষিত লেখা এই ব্রাউজারেই থাকে এবং তালিকা থেকে সরানো যায়।
a|Arte e símbolos|Seni dan simbol|Art & symbols|শিল্প ও প্রতীক
b|Formas e grades|Pola dan kisi|Patterns & grids|নকশা ও ছক
c|Movimento|Gerak|Motion|গতি
d|Temas e cenas|Tema dan latar|Themes & scenes|থিম ও দৃশ্য
jump|Ir ao conteúdo|Ke isi utama|Skip to content|মূল লেখায় যান
error|Armazenamento indisponível|Penyimpanan tidak tersedia|Storage unavailable|সংরক্ষণ করা যাচ্ছে না
count|leituras|ulasan|features|লেখা
views|Escolha dois jogos|Pilih dua judul|Choose two games|দুটি গেম বাছুন
tool|Comparar fichas|Bandingkan entri|Compare entries|তথ্য তুলনা করুন
edition|Edição|Edisi|Issue|সংখ্যা
"""
from inventory import langs


def strings(lang):
    return {
        parts[0]: parts[langs.index(lang) + 1]
        for parts in (row.split("|") for row in labels.strip().splitlines())
    }


names = """Ipê Slots|Caju Slots|Cipó Slots|Luar Slots|Maré Slots|Orla Slots|Jabuti Slot|Ponta Slots|Praia Slots|Slots da Lua|Slots Verão|Giro Slots BR|Slots da Gema|Slots da Ilha|Slots da Maré|Slots da Mata|Slots da Vila|Slots de Açaí|Slots do Alto|Slots do Arco|Slots do Cais|Slots do Fogo|Slots do Vale|Slots na Rede|Slots Pitaya|Slots Tucano|Trilha Slots|Aroeira Slots|Batuque Slots|Guaraná Slots|Jangada Slots|Mangaba Slots|Slots da Bahia|Slots de Barro|Slots de Bossa|Slots de Cores|Slots de Prata|Slots do Oceano|Slots do Frevo|Slots do Norte|Slots do Palco|Slots do Pampa|Slots do Vento|Slots Pitanga|Brisa dos Slots|Caatinga Slots|Cajueiro Slots|Girassol Slots|Slots Caramelo|Slots do Bosque""".split(
    "|"
)


def brand(s):
    if s["i"] < 50:
        return names[s["i"]]
    key = s["key"]
    special = {
        "slotsngbayan": "Slots ng Bayan",
        "mangoslotsph": "Mango Slots PH",
        "taraslotsbd": "Tara Slots BD",
        "akashslotsbd": "Akash Slots BD",
    }
    if key in special:
        return special[key]
    for x in ["slots", "slot"]:
        if key.startswith(x):
            return x.title() + " " + key[len(x) :].title()
        if key.endswith(x):
            return key[: -len(x)].title() + " " + x.title()
    raise ValueError(key)
