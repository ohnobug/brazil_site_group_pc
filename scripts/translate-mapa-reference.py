"""Cache public reference text in Brazilian Portuguese for the offline importer."""
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
import json
import re
import time
import requests
from bs4 import BeautifulSoup, Comment

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'scripts/mapa/translations.json'
OUT.parent.mkdir(parents=True,exist_ok=True)
soup=BeautifulSoup((ROOT.parent/'reports/ali213-reference/reference.html').read_text(encoding='utf-8'),'html.parser')
for n in soup.select('script,style'):n.decompose()
strings=set()
for n in soup.find_all(string=True):
    text=' '.join(str(n).split())
    if not isinstance(n,Comment) and re.search(r'[\u4e00-\u9fff]',text):strings.add(text)
for n in soup.select('*'):
    for attr in ['alt','title','aria-label','placeholder']:
        text=' '.join(n.get(attr,'').split())
        if re.search(r'[\u4e00-\u9fff]',text):strings.add(text)
manual={
 '游戏资讯':'Notícias','热门专题':'Jogos em destaque','游戏专区':'Saiba mais','游戏攻略':'Guias','游戏视频':'Vídeos',
 '游戏补丁':'Mods e patches','硬件资讯':'Hardware','手机游戏':'Jogos mobile','游戏评测':'Análises',
 '全站导航':'Todos os canais','游侠首页':'Página inicial','游侠商城':'Sobre o portal','资讯':'Notícias','攻略':'Guias',
 '专题':'Especiais','下载站':'Jogos PC','游戏库':'Catálogo','补丁':'Mods','硬件':'Hardware','论坛':'Comunidade',
 '网游':'Online','页游':'No navegador','手游':'Mobile','专题推荐':'Destaques','经典游戏':'Clássicos',
 '热门手游':'Mobile em alta','火爆新游':'Lançamentos','游戏销量榜':'Mais vendidos','游戏中心':'Explorar jogos',
 '游侠加速器':'Jogos em alta','热门游戏':'Em alta','近期新作':'Novidades','即将上市':'Em breve',
 '系列专题':'Franquias','推荐补丁':'Mods','网页游戏':'No navegador','热点资讯':'Últimas notícias','大侠号':'Comunidade',
 '最新汉化':'Localização','最新攻略':'Guias recentes','游戏测评':'Análises','游戏前瞻':'Prévias','数据助手':'Ferramentas',
 '论坛精华':'Na comunidade','游戏硬件':'Hardware gamer','话题探讨':'Em discussão','重点回顾':'Destaques',
 '热门讨论':'Em alta','近期大作':'Grandes lançamentos','最新游戏':'Novos jogos','单机攻略':'Guias de PC',
 '新游专题':'Descubra novos jogos','今日值得买':'Seleção de jogos','大家都在玩':'Os favoritos da comunidade',
 '本周推荐':'Escolhas da semana','最新软件':'Aplicativos','热门攻略':'Guias em alta','资讯要闻':'Notícias',
 '游戏礼包':'Explore mais','网络游戏':'Jogos online','电竞焦点':'Esports','最新资讯':'Últimas notícias',
 '新游测试榜':'Em teste','近期发号榜':'Para descobrir','热门页游':'Jogos em destaque','今日焦点':'Em foco',
 '开服表':'Descubra mais jogos','美图壁纸':'Galeria','新游期待榜':'Mais aguardados','新游人气榜':'Em alta',
 '2025年度榜':'Favoritos do ano','要闻':'News','号外':'Novo','焦点':'Foco','新':'Novo','英':'EN','合':'Multi',
 '游戏评分':'Avaliação','玩家评分':'Nota dos jogadores','良好':'Bom','佳作':'Ótimo','神作':'Excelente',
 '搜本站':'Buscar','手机客户端':'Sobre o portal','游戏名称':'Jogo','游戏名':'Jogo','日期':'Data','状态':'Status',
 '操作':'Ver','发行':'Editora','平台':'Plataforma','类型':'Gênero','立即抢购':'Conhecer','下载':'Conhecer',
 '购买':'Conhecer','商城':'Detalhes','专区':'Detalhes','我要参加':'Saiba mais','投票':'Explorar o tema',
 '我要虾说':'Leia sobre o jogo','查看详情':'Saiba mais','前往查看':'Explorar','MORE+':'MAIS+',
 '游戏资讯 · 游戏攻略 · 热门游戏':'Notícias, guias e jogos em destaque',
}
names={
 '黑神话：悟空':'Black Myth: Wukong','黑神话悟空':'Black Myth: Wukong','影之刃零':'Phantom Blade Zero',
 '侠盗猎车手6':'GTA 6','侠盗猎车手VI':'GTA VI','侠盗猎车手':'Grand Theft Auto','荒野大镖客2':'Red Dead Redemption 2',
 '大镖客2':'Red Dead Redemption 2','上古卷轴6':'The Elder Scrolls VI','老滚6':'The Elder Scrolls VI',
 '幻兽帕鲁':'Palworld','魔兽争霸3':'Warcraft III','魔兽争霸':'Warcraft','红色警戒2':'Red Alert 2',
 '红色警戒':'Red Alert','剑星':'Stellar Blade','魔兽世界无限':'World of Warcraft','魔兽世界':'World of Warcraft',
 '生化危机9：安魂曲':'Resident Evil Requiem','生化危机9安魂曲':'Resident Evil Requiem','生化危机 安魂曲':'Resident Evil Requiem',
 '生化危机4：重制版':'Resident Evil 4 Remake','生化危机':'Resident Evil','使命召唤':'Call of Duty',
 '最终幻想':'Final Fantasy','帝国时代':'Age of Empires','植物大战僵尸':'Plants vs. Zombies','暗黑破坏神':'Diablo',
 '赛博朋克2077':'Cyberpunk 2077','足球经理27':'Football Manager 27','足球经理':'Football Manager',
 '空战奇兵8 希孚之翼':'Ace Combat 8','空战奇兵':'Ace Combat','怪物猎人':'Monster Hunter','战舰世界':'World of Warships',
 '坦克世界':'World of Tanks','星际争霸':'StarCraft','反恐精英':'Counter-Strike','红色沙漠':'Crimson Desert',
 '红沙':'Crimson Desert','杀戮尖塔2':'Slay the Spire 2','死亡搁浅2':'Death Stranding 2','死亡搁浅':'Death Stranding',
 '寂静岭2：重制版':'Silent Hill 2 Remake','寂静岭':'Silent Hill','霍格沃茨之遗':'Hogwarts Legacy',
 '星露谷物语':'Stardew Valley','博德之门3':'Baldur’s Gate 3','巫师4':'The Witcher IV','巫师3':'The Witcher 3',
 '哈利波特':'Harry Potter','原神':'Genshin Impact','鸣潮':'Wuthering Waves','绝区零':'Zenless Zone Zero',
 '崩坏星穹铁道':'Honkai: Star Rail','三角洲行动':'Delta Force','英雄无敌':'Heroes of Might and Magic',
 '游侠网':'Ali213','游侠':'Ali213','鬼武者 剑之道':'Onimusha: Way of the Sword','黎明行者之血':'The Blood of Dawnwalker',
}
cache=json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else {}
cache.update(manual);cache.update(names)
pending=sorted(strings-cache.keys())
def prepared(text):
    for a,b in sorted(names.items(),key=lambda kv:-len(kv[0])):text=text.replace(a,b)
    return text
def translate_batch(rows):
    payload='\n'.join(f'[{i:04d}] '+prepared(t) for i,t in rows)
    for attempt in range(3):
        try:
            r=requests.get('https://translate.googleapis.com/translate_a/single',params={'client':'gtx','sl':'zh-CN','tl':'pt-BR','dt':'t','q':payload},timeout=35);r.raise_for_status()
            text=''.join(part[0] for part in r.json()[0] if part[0])
            matches=list(re.finditer(r'\[\s*(\d{4})\s*\]',text))
            result={}
            for j,m in enumerate(matches):
                value=text[m.end():matches[j+1].start() if j+1<len(matches) else len(text)].strip()
                result[int(m[1])]=value
            if len(result)!=len(rows):raise ValueError('Translation delimiter mismatch')
            return {original:result[i] for i,original in rows}
        except Exception:
            if attempt==2:raise
            time.sleep(1+attempt)
chunks=[list(enumerate(pending))[i:i+32] for i in range(0,len(pending),32)]
with ThreadPoolExecutor(max_workers=6) as pool:
    for future in as_completed([pool.submit(translate_batch,batch) for batch in chunks]):
        cache.update(future.result())
        OUT.write_text(json.dumps(cache,ensure_ascii=False,indent=2,sort_keys=True),encoding='utf-8')
print(json.dumps({'translated':len(cache),'new':len(pending),'remainingChinese':sum(bool(re.search(r'[\u4e00-\u9fff]',v)) for v in cache.values())}))
