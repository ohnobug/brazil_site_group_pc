"""Market-specific readings. Preserve the cited document, author and original body."""
import html,re
from lxml import html as H
from discovery_home import lines,option

en=lines("""
How to read a game information panel~Begin with the exact edition and studio. Match the caption beside one symbol to the help screen before interpreting the figures in the table.
Which details belong to this edition?~Look for the full game name in the help menu. If a subtitle or version differs, keep the two sets of figures separate.
What the screenshot leaves out~Compare the screen edges with the complete information panel. On a phone, a cropped column can hide the unit attached to a figure.
Where the figures come from~Separate the studio’s stated rules from the reviewer’s observations. A number in an illustration only describes the example shown.
Matching the title to the rules~Read the title in the menu rather than relying on the cover art. A similar name on a second page can refer to a different release.
How to read the symbols on a phone~Enlarge a single row of the legend. Compare the icon, the number beside it and the label above it before moving to the next row.
A closer look at the feature list~Choose one feature and find its condition in the rules. If the review gives only a name, leave the condition unconfirmed.
From a screen capture to a rule~Mark what you can see in the picture, then look for the corresponding sentence in the help panel. Keep any missing steps separate from what the picture actually shows.
A guide to the labels in the archive~Start with the words directly beside the displayed value. The same icon in a promotional banner may have a different role in the game itself.
""")
bn=lines("""
গেমের তথ্যপর্দা কীভাবে পড়বেন~প্রথমে পুরো নাম আর নির্মাতা মিলিয়ে নিন। ছবিতে একটি প্রতীক বেছে নিয়ে সহায়তা পাতার বর্ণনার সঙ্গে মিলিয়ে দেখুন।
সংস্করণ চেনার সহজ উপায়~ছবির নিচে লেখা নাম আর মেনুর নাম পাশাপাশি রাখুন। নামের শেষের শব্দ বা সংখ্যা বদলে গেলে নিয়মগুলো আলাদা করে যাচাই করুন।
ছবিতে কোন তথ্য নেই~ফোনে পুরো ছবিটি খুলে ওপর ও নিচের অংশ দেখুন। কোনো সংখ্যা দেখা গেলেও তার একক কাটা পড়ে থাকলে অর্থ বদলে যেতে পারে।
নিয়ম আর উদাহরণের পার্থক্য~লেখকের বর্ণনা ও নিয়মের বাক্য আলাদা করে পড়ুন। উদাহরণে একটি ঘটনা দেখা গেলেও তা প্রতিবার ঘটবে এমন কোনো অর্থ নেই।
প্রতীক ও বর্ণনার মিল~একই রঙের দুটি চিহ্নের নাম আলাদা কি না দেখুন। তারপর তালিকার সংশ্লিষ্ট সারিতে গিয়ে চিহ্নটির কাজ পড়ুন।
মোবাইলে তালিকার ঘর পড়া~ফোনে একটি সারি বড় করে দেখুন। ওপরের শিরোনাম ও সংখ্যার পাশের চিহ্ন না দেখে এক ঘরের সঙ্গে অন্য ঘরের তুলনা করবেন না।
ছবির তারিখ ও নতুন সংস্করণ~পুরোনো পর্দার বর্ণনায় যে বোতাম আছে তা এখন অন্য নামে থাকতে পারে। একই সংস্করণের সহায়তা পাতায় মিলিয়ে দেখুন।
বৈশিষ্ট্যের শর্ত কোথায় পাবেন~কোন ধাপে চিহ্নটি কাজ করে তা নিয়মের তালিকায় দেখুন। কেবল নাম লেখা থাকলে কাজটি অনুমান করে নেবেন না।
""")
indo=lines("""
Cara membaca informasi permainan~Buka menu informasi dan cocokkan nama lengkap permainan dengan judul pada gambar. Periksa penyedia dan versi sebelum membandingkan dua tabel.
Simbol dan keterangan pada layar~Pilih satu gambar pada legenda. Ikuti barisnya ke samping, lalu cocokkan nilai yang tertera dengan judul kolom.
Membedakan edisi dan ilustrasi~Perhatikan subjudul pada layar awal. Gambar yang serupa belum cukup untuk memastikan bahwa dua ulasan membahas edisi yang sama.
Membaca panel pada ponsel~Buka gambar dalam ukuran penuh dan periksa ujung kanan panel. Angka tanpa satuan bisa berubah arti ketika judul kolom terlihat.
""")
topics={
 'support':[
 ('How to check a support channel','Find the contact page from the service’s own menu. Record the time in Philippine time and keep the ticket number. A contact quoted in a foreign archive is not a Philippine help desk.'),
 ('সহায়তার ঠিকানা ও টিকিট যাচাই','নিজের ব্যবহৃত সেবার সহায়তা মেনুতে ঠিকানা মিলিয়ে নিন। ঘটনার সময় বাংলাদেশ সময়ে লিখুন এবং টিকিট নম্বর রাখুন। উদ্ধৃত বিদেশি ঠিকানাটি বাংলাদেশের সহায়তাকেন্দ্র নয়।')],
 'faq':[
 ('Which help answers apply in the Philippines?','Match the country, service name and update date before relying on a help answer. If the entry only describes an overseas account, its requirements do not establish what applies here.'),
 ('কোন প্রশ্নের উত্তর বাংলাদেশে প্রযোজ্য?','প্রথমে দেশ, সেবার নাম ও হালনাগাদের তারিখ মিলিয়ে নিন। বিদেশি পরিচয়পত্র বা পেমেন্ট পদ্ধতির উদাহরণ বাংলাদেশের জন্য কোনো নির্দেশনা দেয় না।')],
 'terms':[
 ('How to read a worked example and its limits','Identify the unit, the time period and who set the limit. Amounts quoted from a foreign page are examples in the original currency. They are not peso amounts or limits for Philippine accounts.'),
 ('উদাহরণের অঙ্ক আর প্রকৃত শর্তের তফাত','টাকার অঙ্ক দেখলে আগে মুদ্রা ও সময়সীমা পড়ুন। উদ্ধৃত বিদেশি অঙ্কটি বাংলাদেশি টাকায় কোনো নির্ধারিত সীমা বা স্থানীয় প্রস্তাব বোঝায় না।')],
 'mobile':[
 ('Checking a mobile app listing in the Philippines','Use the listing shown for your region. Compare its publisher, device requirements and update date with the screenshot. A download button in an old screenshot is not a current installation link.'),
 ('বাংলাদেশে মোবাইল অ্যাপের তালিকা যাচাই','আপনার অঞ্চলে দেখা তালিকায় প্রকাশক, হালনাগাদের তারিখ ও ফোনের প্রয়োজনীয় সংস্করণ মিলিয়ে নিন। পুরোনো ছবির বোতামকে বর্তমান ডাউনলোড লিংক ধরে নেবেন না।')],
 'compare':[
 ('Comparing platform information by region','Make one column for each source. Write down the stated country, date and edition. Leave a field blank if it is missing instead of borrowing the answer from the other column.'),
 ('দুটি প্ল্যাটফর্মের তথ্য তুলনা করবেন কীভাবে','দুটি আলাদা কলামে দেশ, তারিখ আর সংস্করণ লিখুন। একটিতে কোনো তথ্য না থাকলে অন্যটির শর্ত বসাবেন না। বাংলাদেশের কথা স্পষ্ট করে বলা আছে কি না দেখুন।')],
 'feedback':[
 ('How to describe an issue so it can be reproduced','Note the device, page and exact step where the screen changed. Include what you expected and what you saw. Remove account details from the screenshot.'),
 ('সমস্যার বিবরণ লেখার নমুনা','ফোনের ধরন, পাতার নাম ও কোন ধাপে সমস্যা দেখা গেছে লিখুন। প্রত্যাশিত ফল আর বাস্তবে কী দেখেছেন তা আলাদা রাখুন। ছবিতে ব্যক্তিগত তথ্য থাকলে বাদ দিন।')],
 'rules':[
 ('How to read a game format description','Check the order of events and identify when the round ends. Compare the example to the rules for that edition before treating an animation as a separate round.'),
 ('খেলার ধাপ ও নিয়ম আলাদা করে পড়ুন','ঘটনাগুলো কোন ক্রমে দেখা যায় আর রাউন্ড কোথায় শেষ হয় তা চিহ্নিত করুন। আলাদা ছবি দেখলেই নতুন রাউন্ড শুরু হয়েছে ধরে নেবেন না।')],
 'source':[
 ('How to use an archived guide in the Philippines','Read the date and country beside the source. A feature description can help explain a screen, but the account terms of an overseas site are not local instructions.'),
 ('বাংলাদেশ থেকে সংরক্ষিত গাইড পড়ার উপায়','উৎসের পাশে লেখা তারিখ ও দেশ দেখুন। পুরোনো ছবি পর্দার কোনো অংশ বোঝাতে পারে। তবে বিদেশি সেবার নিয়মকে বাংলাদেশের জন্য প্রযোজ্য ধরে নেবেন না।')]
}
# Additional questions by subject, each anchored to a section in the actual article.
hints={
 'support':['Compare the address inside the app with the one in the message before replying.','অ্যাপের ভেতরের ঠিকানা আর বার্তায় আসা ঠিকানা মেলে কি না দেখুন।'],
 'terms':['Check whether a figure refers to a single event or the entire period.','অঙ্কটি একটি ঘটনার নাকি পুরো সময়ের হিসাব তা আলাদা করুন।'],
 'mobile':['A cropped store image may omit the developer name.','কাটা ছবিতে প্রকাশকের নাম বাদ পড়তে পারে।'],
 'faq':['A date on the article is not necessarily the effective date of a policy.','লেখা প্রকাশের দিন আর শর্ত কার্যকর হওয়ার দিন এক নাও হতে পারে।'],
 'feedback':['A useful report describes one issue at a time.','একটি বার্তায় একটি নির্দিষ্ট সমস্যা লিখলে বুঝতে সুবিধা হয়।'],
 'compare':['If the time zones differ, convert both dates before comparing them.','সময়ের অঞ্চল আলাদা হলে একই সময়ে রূপান্তর করে তারিখ মিলিয়ে দেখুন।']}
special={
 4:('Why an overseas payment example appears in a Philippine guide','This article traces the source of a payment screenshot. The names, codes and currency belong to the cited market. They do not establish which services a Philippine account can use.'),
 9:('Payment code or receipt? How to tell them apart','A code identifies a request. To check what happened afterwards, compare the timestamp, currency and status in your own records. A screenshot of the request alone cannot confirm completion.'),
 87:('Reading the session example in Sugar Rush 1000','The sample uses a foreign currency. Separate the amount for one round from the amount for the whole session. Neither figure sets a limit for Philippine readers.'),
 147:('Reading a sample ticket and its time stamp','The quoted example uses another market’s units and clock. Identify the time zone, separate each item from the total and check which entries are still pending.'),
 156:('Wild West Gold dan Fortune Tiger — membaca dua fitur','Catat kapan fitur muncul dan kapan tahap itu selesai. Nama yang mirip belum tentu menunjukkan urutan atau fungsi yang sama pada kedua permainan.'),
 157:('Memisahkan aturan permainan dari contoh pembayaran','Untuk pembaca Indonesia, mulailah dari menu bantuan permainan. Bagian tentang pembayaran di sumber asing menjelaskan layanan lain dan tidak menentukan cara kerja simbol.'),
 226:('Membaca status dan waktu pada catatan transaksi','Periksa mata uang, zona waktu, dan status pada catatan asli. Nominal dalam contoh luar negeri tidak dinyatakan dalam rupiah dan tidak menetapkan batas layanan di Indonesia.'),
 330:('Apa beda fitur permainan dan ketentuan akun?','Cari keterangan fitur pada panel bantuan dan ketentuan akun pada dokumen layanan. Contoh pembayaran dari pasar lain tidak menunjukkan bahwa metode tersebut tersedia di Indonesia.'),
 339:('Permainan pesawat — menafsirkan grafik satu ronde','Perhatikan titik awal dan akhir satu grafik. Riwayat hanya merekam ronde yang sudah selesai. Bentuk kurva sebelumnya tidak menentukan hasil ronde berikutnya.'),
 299:('অ্যাকাউন্ট পুনরুদ্ধারের বার্তা যাচাই','বার্তায় দেওয়া ঠিকানার বদলে সেবার নিজস্ব সহায়তা পাতায় অভিযোগ নম্বর মিলিয়ে দেখুন। পুরোনো বিদেশি সহায়তা পাতা বাংলাদেশের গ্রাহকের অ্যাকাউন্ট খুলে দিতে পারে না।'),
 34:('প্ল্যাটফর্মের সীমা ও মুদ্রার পরিচয়','কোন মুদ্রায় হিসাব দেখানো হয়েছে আর সীমাটি কত সময়ের জন্য লেখা তা আগে পড়ুন। বিদেশি সেবার অঙ্ককে বাংলাদেশি টাকায় কোনো প্রস্তাব বলে ধরে নেবেন না।'),
 85:('Aviator and the end of one round','Follow one graph from its start to its final marker. A history panel shows finished rounds and does not tell you when the next one will stop.'),
 188:('Aviator-এর একটি রাউন্ডের শুরু ও শেষ','একটি রেখার শুরু ও শেষ চিহ্নিত করুন। আগের রাউন্ডের শেষ বিন্দুগুলো ইতিহাসের অংশ, পরের রাউন্ড কখন থামবে তা জানায় না।')}
CATS={
 'payments':('Payment records and their original currency','লেনদেনের নথি ও মুদ্রা যাচাই','Catatan transaksi dan mata uang asal'),
 'accounts':('Account access and recovery','অ্যাকাউন্টে প্রবেশ ও পুনরুদ্ধার','Akses dan pemulihan akun'),
 'mobile':('Mobile apps and publisher details','মোবাইল অ্যাপ ও প্রকাশকের তথ্য','Aplikasi dan informasi penerbit'),
 'offers':('How to check the date and region of an offer','অফারের সময় ও অঞ্চল যাচাই','Cara memeriksa periode dan wilayah promosi'),
 'policies':('Effective dates and policy changes','নীতির পরিবর্তন ও কার্যকর তারিখ','Tanggal dan perubahan kebijakan'),
 'guides':('How to read source material','উৎসের তথ্য পড়ার নির্দেশিকা','Panduan membaca sumber'),
 'games':('Comparing games and editions','খেলার ধরন ও সংস্করণ','Membandingkan permainan dan edisi'),
 'library':('Reading library','পাঠাগার','Pustaka bacaan')}
FOREIGN=re.compile(r'(?i)\b(?:pix|cpf|brazil(?:ian)?|brasil|jogo do)\b|R\$|\.com\.br\b|ব্রাজিল')
def topic(u):
    for k,pattern in [('support','help|support'),('mobile','mobile|download'),('feedback','feedback'),('faq','questions'),('terms','betting'),('compare','compare|platform-guide'),('rules','games|formats|collections|live-game')]:
        if re.search(pattern,u):return k
    return 'source'
def game_title(t):
    if t['r']=='ID':
        return re.sub(r'^#\d+ *','',t['h'].split(':')[0]).split(' di ')[0].strip()
    return t['u'].split('/')[-1].replace('-',' ').title().replace(' Of ',' of ').replace(' Xmas',' Xmas')
def brief(i,t):
    r,u=t['r'],t['u']
    z=['PH','BD','ID'].index(r)
    if i in special:return special[i]
    if u.startswith('/category/') or u=='/library':
        item=u.split('/')[-1]
        k={'pembayaran':'payments','promosi':'offers','panduan':'guides','permainan':'games','collections':'games'}.get(item,item)
        lead=['Check which market each article describes. Figures in an overseas example keep their original currency. They are not a price list for readers in the Philippines.',
              'লেখাটি কোন দেশের তথ্য নিয়ে তৈরি তা আগে দেখুন। বিদেশি উদাহরণের অঙ্ক বা পরিচয়পত্রের উল্লেখ বাংলাদেশের পাঠকের জন্য প্রযোজ্য শর্ত নয়।',
              'Periksa wilayah dan tanggal pada setiap sumber. Nilai yang berasal dari luar negeri tetap dalam mata uang aslinya dan bukan penawaran untuk pembaca Indonesia.'][z]
        return CATS[k][z],lead
    if u.startswith(('/games/','/permainan/')):
        name=game_title(t)
        h,p=option(('game',r,name),[en,bn,indo][z])
        return name+' — '+h,p
    if u.startswith('/articles/'):
        lead=topics['source'][z][1]
        if i==88:lead=topics['feedback'][0][1]
        return t['h'].split(' · ')[0],lead
    kind=topic(u)
    h,p=topics[kind][z]
    if kind in hints and i%2:p+=' '+hints[kind][z]
    if not FOREIGN.search(t['h']) and len(t['h'])<90 and not re.search(r'(?i)\d{2}|archiv|source|\.com|platform guide|অপারেটর|আর্কাইভ',t['h']):
        h=t['h'].split(' · ')[0]
    if u.startswith('/collections/')or 'game-formats' in u or 'live-game'in u or 'card-game'in u:
        h=t['h'].split(' · ')[0]
    return h,p
