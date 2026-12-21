"""Localize legacy utility pages and article chrome while keeping the original prose."""
import re,html
from lxml import html as H
labels={
'BR':('Ir para o conteúdo','Links úteis','Rodapé','Privacidade','Mapa do site','Voltar ao topo','Sobre','Início','Leituras','Todas as leituras','Você está aqui'),
'ID':('Lewati ke isi','Tautan','Kaki halaman','Privasi','Peta situs','Kembali ke atas','Tentang','Beranda','Artikel','Semua artikel','Lokasi halaman'),
'PH':('Skip to content','Useful links','Footer','Privacy','Site map','Back to top','About','Home','Guides','All guides','Breadcrumb'),
'BD':('মূল লেখায় যান','প্রয়োজনীয় লিংক','পাদলেখ','গোপনীয়তা','সাইটম্যাপ','ওপরে ফিরুন','আমাদের সম্পর্কে','প্রচ্ছদ','নির্দেশিকা','সব লেখা','আপনার অবস্থান')}
privacy={
 'ID':('Situs ini menyediakan informasi untuk umum. Kata yang Anda masukkan di kolom pencarian digunakan untuk menampilkan hasil di situs ini.',
 'Jika pengukuran kunjungan aktif, situs ini menggunakan Umami untuk menghimpun statistik penelusuran dan menghormati pilihan Do Not Track. Iklan dapat menggunakan layanan pihak ketiga.',
 'Tautan eksternal mengarah ke situs yang memiliki kebijakan privasi sendiri. Baca kebijakan layanan tersebut sebelum memberikan informasi pribadi.'),
 'PH':('This site publishes information for the public. When you search, the words you enter are used to show results on this site.',
 'When audience measurement is enabled, the site uses Umami to compile aggregate browsing statistics and respects the Do Not Track preference. Ads may use third-party services.',
 'External links lead to sites with their own privacy policies. Review those policies before sharing personal information.'),
 'BD':('এই সাইটে সবার জন্য উন্মুক্ত তথ্য প্রকাশ করা হয়। খোঁজার ঘরে আপনার লেখা শব্দগুলো দিয়ে এই সাইটের ফলাফল দেখানো হয়।',
 'ভিজিট গণনা চালু থাকলে সাইটটি Umami দিয়ে ব্রাউজিংয়ের সামগ্রিক পরিসংখ্যান তৈরি করে এবং আপনার Do Not Track পছন্দ মেনে চলে। বিজ্ঞাপনে তৃতীয় পক্ষের পরিষেবা ব্যবহার করা হতে পারে।',
 'বাইরের লিংকে গেলে সেই সাইটের নিজস্ব গোপনীয়তা নীতি প্রযোজ্য। ব্যক্তিগত তথ্য দেওয়ার আগে সংশ্লিষ্ট পরিষেবার নীতি পড়ে নিন।')}
ph={'Edisyong Pilipinas':'Philippine edition','Pilipinas':'Philippines','Filipino':'English','Maghanap sa site':'Search','Maghanap ng gabay at artikulo':'Search guides and articles','Mga publikasyon':'All guides','Tungkol sa amin':'About us','Nilalamang editoryal para sa mga mambabasa sa Philippines.':'Independent reading guides for the Philippines.'}
def inner(u,s,b,market):
    edits=[]
    lab=labels[market]
    def add(a,v):
        if a==v:return
        assert s.count(a)==1 and b.count(a)==1,(u,a[:50])
        edits.append((a,v))
    def chrome(v):
        for a,c in zip(labels['BR'][:6],lab[:6]):v=v.replace(a,c)
        if market=='PH':
            for a,c in ph.items():v=v.replace(a,c)
        return v
    def part(begin,end):
        i=s.index(begin)
        return s[i:s.index(end,i)+len(end)]
    page=u.split('/',1)[1]
    aux=page in ('privacidade','sobre')
    head=s[:s.index('</head>')+7]
    h=head
    if market=='PH':
        h=h.replace('fil-PH','en-PH').replace('fil_PH','en_PH').replace('Pilipinas','Philippines')
        brand=H.fromstring(s).xpath('string(//a[@class="footer-brand"])').strip()
        if brand:h=h.replace(' · '+brand+' · '+brand,' · '+brand)
    if aux and market!='BR':
        h=h.replace('Privacidade · ',lab[3]+' · ').replace('Sobre · ',lab[6]+' · ')
        art=part('<article class="article-detail panel">','</article>')
        if page=='privacidade':
            assert 'Do Not Track'in art and 'Umami'in art and art.count('<p>')==3
            text='<h1>'+lab[3]+'</h1><div class="prose">'+''.join('<p>'+html.escape(i)+'</p>'for i in privacy[market])+'</div>'
            h=re.sub(r'(<meta (?:property|name)="(?:twitter:|og:)?description" content=")[^"]*"',lambda m:m[1]+html.escape(privacy[market][0])+'"',h)
        else:
            name=H.fromstring(art).xpath('string(//h1)').removeprefix('Sobre ').strip()
            title=name+' সম্পর্কে'if market=='BD'else lab[6]+' '+name
            lead=H.fromstring(art).xpath('string(//p[@class="article-lead"])').strip()
            assert lead and name
            text='<h1>'+html.escape(title)+'</h1><p class="article-lead">'+html.escape(lead)+'</p>'
        add(art,'<article class="article-detail panel">'+text+'<a class="text-link" href="/">← '+lab[7]+'</a></article>')
    add(head,h)
    if 'Elétricos'in s:
        i=s.index('<div class="brazil-edition"')
        prefix=s[i:s.index('<article class="article-detail panel">' if aux else '<span class="eyebrow">',s.index('<main'))]
        v=re.sub('<a href="/carros[?]eletrico=1">.*?</a>','',prefix)
        v=chrome(v).replace('Você está aqui',lab[10]).replace('>Início</a>','>'+lab[7]+'</a>').replace('<a href="/noticias">Notícias</a>',lab[8])
        add(prefix,v)
        if not aux:
            add('<a class="text-link" href="/noticias">← Todas as notícias</a>','<a class="text-link" href="/">← '+lab[9]+'</a>')
            add('"@type":"NewsArticle"','"@type":"Article"')
    footer=part('<footer class="site-footer">','</footer>')
    add(footer,chrome(footer))
    add('aria-label="Voltar ao topo"','aria-label="'+lab[5]+'"')
    return edits
