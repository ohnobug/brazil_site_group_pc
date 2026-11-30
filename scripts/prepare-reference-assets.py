"""Build a local, auditable asset set from the requested reference snapshot."""
import concurrent.futures
import json
from pathlib import Path
import urllib.request
from bs4 import BeautifulSoup
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
soup = BeautifulSoup((ROOT / 'reports/reference/homepage.html').read_text(encoding='utf-8'), 'html.parser')
assets = ROOT / 'public/images'
assets.mkdir(parents=True, exist_ok=True)
downloads = []

def asset(url, name):
    if url.startswith('//'): url = 'https:' + url
    if url.startswith('/'): url = 'https://www.pcauto.com.cn' + url
    suffix = '.webp' if name.startswith('feature-') else '.' + url.split('?')[0].rsplit('.', 1)[-1]
    filename = name + suffix
    downloads.append((url, assets / filename))
    return '/images/' + filename

names = {
    '轩逸': ('Nissan Sylphy', 'Nissan'), '奥迪A6L': ('Audi A6L', 'Audi'),
    '宋PLUS': ('BYD Song PLUS', 'BYD'), 'RAV4荣放': ('Toyota RAV4', 'Toyota'),
    '长安启源Q05': ('Changan Q05', 'Changan'), '逸动新能源': ('Changan Eado EV', 'Changan'),
    '缤越07': ('Geely Binyue 07', 'Geely'), '深蓝S05': ('Deepal S05', 'Deepal'),
    '奇瑞QQ3EV': ('Chery QQ3 EV', 'Chery'), '海鸥': ('BYD Seagull', 'BYD'),
    '吉利星愿': ('Geely Xingyuan', 'Geely'), '秦7': ('BYD Qin 7', 'BYD'),
    '奔驰E级': ('Mercedes-Benz Classe E', 'Mercedes-Benz'), '本田CR-V': ('Honda CR-V', 'Honda'),
    '帕萨特': ('Volkswagen Passat', 'Volkswagen'), '朗逸': ('Volkswagen Lavida', 'Volkswagen'),
    '迈腾': ('Volkswagen Magotan', 'Volkswagen'), '速腾': ('Volkswagen Sagitar', 'Volkswagen'),
    '凯美瑞': ('Toyota Camry', 'Toyota'), '途观L': ('Volkswagen Tiguan L', 'Volkswagen'),
    '理想L6': ('Li Auto L6', 'Li Auto'), '博越L PLUS': ('Geely Boyue L PLUS', 'Geely'),
    '极氪7X': ('Zeekr 7X', 'Zeekr'), '宝马i3': ('BMW i3', 'BMW'),
    '宝马3系': ('BMW Série 3', 'BMW'), '雅阁': ('Honda Accord', 'Honda'),
    'Model 3': ('Tesla Model 3', 'Tesla'), 'Model Y': ('Tesla Model Y', 'Tesla'),
}
cars = []
seen = set()
for img in soup.select('img'):
    original = img.get('alt', '')
    if original not in names or original in seen or not img.get('src'): continue
    seen.add(original)
    name, brand = names[original]
    cars.append({'id': 'car-' + str(len(cars) + 1), 'name': name, 'brand': brand,
                 'image': asset(img['src'], 'car-' + str(len(cars) + 1)),
                 'type': 'SUV' if any(x in name for x in ['RAV4','PLUS','S05','Q05','CR-V','L6','7X','Tiguan','Model Y']) else 'Sedã' if any(x in name for x in ['Audi','Sylphy','Passat','Série','Classe','Camry','Accord','Qin','Lavida','Sagitar','Magotan']) else 'Hatch',
                 'electric': any(x in name for x in ['BYD','EV','Zeekr','Deepal','Xingyuan','Tesla','BMW i3'])})

brand_names = {'大众':'Volkswagen','比亚迪':'BYD','丰田':'Toyota','奥迪':'Audi','吉利':'Geely','本田':'Honda','宝马':'BMW','奔驰':'Mercedes-Benz','奇瑞':'Chery','长安汽车':'Changan','日产':'Nissan','长城汽车':'GWM'}
brands = []
for img in soup.select('img.brand-logo'):
    name = brand_names.get(img.get('alt', ''))
    if name and name not in [x['name'] for x in brands]:
        brands.append({'name':name,'image':asset(img['src'], 'brand-'+str(len(brands)+1))})

titles = [
 ('Salao de Guangzhou 2026', 'Guangzhou 2026: os destaques do salão do automóvel', 'Uma seleção das novidades apresentadas no salão chinês: novos elétricos, SUVs e soluções de mobilidade.', 'Lançamentos'),
 ('compactos-no-salao', 'Compactos por fora, surpreendentes por dentro', 'Os pequenos carros urbanos mostram novas soluções para aproveitar o espaço interno no Salão de Guangzhou.', 'Avaliações'),
 ('marcas-tradicionais', 'A resposta das marcas tradicionais em Guangzhou', 'Eletrificação, tecnologia e novas propostas de design estão entre as apostas das fabricantes tradicionais no evento.', 'Mercado'),
 ('xpeng-iron', 'XPeng IRON: o próximo passo da robótica', 'O robô humanoide da XPeng atrai a atenção dos visitantes e amplia o debate sobre tecnologia na indústria automotiva.', 'Tecnologia'),
 ('byd-seal-08', 'BYD Seal 08: desempenho que chama a atenção', 'O novo modelo da BYD é um dos destaques da cobertura do salão. Conheça os pontos que diferenciam suas versões.', 'Avaliações'),
 ('yangwang-luxo', 'Yangwang: os detalhes de uma nova visão de luxo', 'Acabamento, personalização e design estão no centro da proposta de luxo apresentada pela marca chinesa.', 'Lançamentos'),
 ('audi-q9', 'Audi Q9: um novo capítulo para os grandes SUVs', 'O Q9 ganha destaque na apresentação da Audi em Guangzhou, com foco em espaço e posicionamento de luxo.', 'Lançamentos'),
 ('yijing-x9', 'Yijing X9: tecnologia para a família', 'O SUV familiar reúne espaço e recursos de assistência à condução na cobertura do Salão de Guangzhou.', 'Avaliações'),
 ('nio-inteligencia-artificial', 'Nio aposta em uma nova etapa da inteligência artificial', 'A evolução dos recursos digitais e da experiência a bordo está entre os temas da marca na cobertura do evento.', 'Tecnologia'),
]
editorials = []
for i,(img,row) in enumerate(zip(soup.select('.key-content .swiper-slide img'),titles)):
    slug,title,summary,category = row
    if i == 0: slug='salao-guangzhou-2026'
    editorials.append({'id':'feature-'+str(i+1),'slug':slug,'title':title,'summary':summary,'category':category,
                       'image':asset(img['src'],'feature-'+str(i+1)), 'publishedAt':'2026-11-30T09:00:00Z',
                       'sourceUrl':img.find_parent('a').get('href','https://www.pcauto.com.cn/'),
                       'body':'<p>'+summary+'</p><p>Esta cobertura acompanha o mercado chinês e as apresentações do Salão de Guangzhou 2026. A presença de um modelo no evento não confirma sua comercialização no Brasil.</p><p>Para conferir todos os detalhes, imagens e informações de lançamento, consulte a reportagem original da PCauto, indicada abaixo. Preços anunciados na China são expressos em yuan (CNY) e não correspondem a preços de venda no Brasil.</p>'})

catalog={'cars':cars,'brands':brands,'editorials':editorials}
out=ROOT/'src/generated/catalog.json';out.parent.mkdir(parents=True,exist_ok=True);out.write_text(json.dumps(catalog,ensure_ascii=False,indent=2),encoding='utf-8')

def download(item):
    url,path=item
    if not path.exists():
        req=urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0','Referer':'https://www.pcauto.com.cn/'})
        raw = urllib.request.urlopen(req,timeout=35).read()
        if path.suffix == '.webp':
            import io
            im = Image.open(io.BytesIO(raw)).convert('RGB')
            im.thumbnail((1200, 900))
            im.save(path, 'WEBP', quality=86)
        else:
            path.write_bytes(raw)
    return path.name,path.stat().st_size

with concurrent.futures.ThreadPoolExecutor(max_workers=6) as executor:
    for result in executor.map(download,downloads):print(*result)
(ROOT/'public/images/sources.json').write_text(json.dumps([{'source':u,'file':p.name} for u,p in downloads],indent=2),encoding='utf-8')
print('Catalog:',len(cars),'cars,',len(brands),'brands,',len(editorials),'editorials')
