"""Prepare dated public NBA editorial metadata and local media, without system proxies.

Usage: python scripts/prepare-universo-reference.py --reference-dir ../reports/nba-reference
Only public news metadata, game results and media are imported; no third-party scripts.
"""
import argparse
import hashlib
import io
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import requests
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--reference-dir', type=Path, required=True)
args = parser.parse_args()
assets = ROOT / 'public/universo/assets'
assets.mkdir(parents=True, exist_ok=True)
origins = {}

def asset(url):
    if url.startswith('//'): url = 'https:' + url
    key = hashlib.sha256(url.encode()).hexdigest()[:18]
    extension = '.svg' if '.svg' in url else '.webp'
    target = assets / (key + extension)
    if not target.exists():
        session = requests.Session(); session.trust_env = False
        response = session.get(url, headers={'User-Agent': 'Mozilla/5.0', 'Referer': 'https://china.nba.cn/'}, timeout=35)
        response.raise_for_status()
        if extension == '.svg':
            if b'<svg' not in response.content: raise ValueError('Invalid SVG: '+url)
            target.write_bytes(response.content)
        else:
            image = Image.open(io.BytesIO(response.content))
            image.thumbnail((1600, 1200))
            image.save(target, 'WEBP', quality=86, method=6)
    path = '/universo/assets/' + target.name
    origins[path] = url
    return path

copy = [
 ('Wembanyama faz história contra o Celtics', 'O pivô de San Antonio terminou a partida com 40 pontos, 10 rebotes e sete bloqueios. Confira o destaque da rodada no relato da NBA.', 'noticias'),
 ('Ja Morant volta às quadras pelos Blazers', 'O armador voltou a jogar depois de uma lesão muscular. A cobertura oficial acompanha seu retorno diante dos Pelicans.', 'noticias'),
 ('Deni Avdija deixa a partida contra os Pelicans', 'O jogador de Portland saiu antes do intervalo. Veja a atualização publicada pela NBA e acompanhe as informações na fonte.', 'noticias'),
 ('Curry fala sobre a recuperação e o retorno', 'Stephen Curry segue em recuperação. O armador comentou a expectativa de voltar à rotação do Golden State.', 'noticias'),
 ('Washington anuncia mudança no comando técnico', 'Brian Keefe deixa o cargo e Adam Caporn assume interinamente. A NBA detalha a decisão dos Wizards.', 'noticias'),
 ('Luka e Wembanyama movimentam a corrida pelo MVP', 'A edição de 27 de novembro do ranking editorial da NBA destaca Luka Dončić e Victor Wembanyama na disputa pelo prêmio.', 'especiais'),
 ('O novo patamar de Luka Dončić', 'Produção ofensiva, leitura de jogo e protagonismo: uma análise da NBA sobre a temporada do armador dos Lakers.', 'especiais'),
 ('NBA Cup: definidos os classificados ao mata-mata', 'A fase de grupos terminou com mudanças na disputa pelas vagas. Relembre a rodada decisiva na cobertura da competição.', 'nba-cup'),
 ('Quem está com a bola? O uso das posses na NBA', 'A análise compara a participação dos jogadores nas posses e no tempo com a bola em relação à temporada anterior.', 'especiais'),
 ('Giro da rodada: Rockets, Nets e Bulls em destaque', 'A seleção diária da NBA reúne os principais assuntos das quadras e os confrontos do fim de semana.', 'noticias'),
 ('Davis e Anthony Black ficam fora de Wizards x Magic', 'Os dois jogadores não participaram do confronto de sábado. Confira as informações divulgadas antes da partida.', 'noticias'),
 ('Sem LeBron e Embiid, Sixers enfrentam os Rockets', 'Philadelphia não contou com os dois atletas na segunda noite de jogos consecutivos. Houston venceu por 131 a 93.', 'noticias'),
 ('Spurs avançam e o mata-mata da NBA Cup ganha forma', 'A vitória sobre os Lakers e a definição dos oito classificados marcaram o encerramento da fase de grupos.', 'nba-cup'),
 ('Warriors procuram ritmo durante a ausência de Curry', 'Golden State trabalha o ataque e a consistência defensiva enquanto seu armador se recupera.', 'noticias'),
 ('NBA Cup: os caminhos da última rodada de grupos', 'Relembre os cenários que envolveram a rodada decisiva da fase de grupos e a corrida pela classificação.', 'nba-cup'),
 ('Fantasy: os destaques da sexta semana', 'Uma seleção editorial dos jogadores que se destacaram na semana para quem acompanha o fantasy de basquete.', 'especiais'),
 ('Fantasy: o ranking da sexta semana', 'Confira a análise semanal e os critérios da seleção publicada pela NBA para a temporada 2026–27.', 'especiais'),
 ('O panorama da Copa depois da rodada de quarta', 'A edição diária da NBA recapitula os jogos da NBA Cup antes da pausa do calendário de novembro.', 'nba-cup'),
 ('LaMelo Ball fica fora contra os Grizzlies', 'O armador sofreu uma lesão no tornozelo durante o confronto com Oklahoma City. Confira a atualização na fonte.', 'noticias'),
 ('Orlando anuncia a chegada de Kevin Porter Jr.', 'O Magic anunciou a contratação do armador. Veja o comunicado e os detalhes publicados pela NBA.', 'noticias'),
 ('Kevin Durant alcança 33 mil pontos na carreira', 'Durant tornou-se o quinto jogador a atingir a marca na temporada regular. Um novo capítulo entre os grandes cestinhas da liga.', 'especiais'),
]
page = json.loads((args.reference_dir / 'news-next.json').read_text(encoding='utf-8'))['props']['pageProps']
raw = page['features'] + page['latest']['items']
articles = []
def prepare_news(pair):
    item, text = pair
    title, summary, category = text
    return {'slug': item['slug'], 'path': '/articles/'+item['slug'], 'title':title, 'summary':summary, 'category':category,
            'image':asset(item['featuredImage']), 'source':item['permalink'], 'sourceName':'NBA.com', 'date':item['date'], 'kind':'news'}
with ThreadPoolExecutor(max_workers=8) as executor:
    articles = list(executor.map(prepare_news, zip(raw, copy)))

team_info = [
 ('ATL','Atlanta Hawks','Leste'),('BOS','Boston Celtics','Leste'),('BKN','Brooklyn Nets','Leste'),('CHA','Charlotte Hornets','Leste'),('CHI','Chicago Bulls','Leste'),('CLE','Cleveland Cavaliers','Leste'),('DET','Detroit Pistons','Leste'),('IND','Indiana Pacers','Leste'),('MIA','Miami Heat','Leste'),('MIL','Milwaukee Bucks','Leste'),('NYK','New York Knicks','Leste'),('ORL','Orlando Magic','Leste'),('PHI','Philadelphia 76ers','Leste'),('TOR','Toronto Raptors','Leste'),('WAS','Washington Wizards','Leste'),
 ('DAL','Dallas Mavericks','Oeste'),('DEN','Denver Nuggets','Oeste'),('GSW','Golden State Warriors','Oeste'),('HOU','Houston Rockets','Oeste'),('LAC','LA Clippers','Oeste'),('LAL','Los Angeles Lakers','Oeste'),('MEM','Memphis Grizzlies','Oeste'),('MIN','Minnesota Timberwolves','Oeste'),('NOP','New Orleans Pelicans','Oeste'),('OKC','Oklahoma City Thunder','Oeste'),('PHX','Phoenix Suns','Oeste'),('POR','Portland Trail Blazers','Oeste'),('SAC','Sacramento Kings','Oeste'),('SAS','San Antonio Spurs','Oeste'),('UTA','Utah Jazz','Oeste')]
def prepare_team(item):
    abbr,name,conference=item
    url = 'https://cdn.nba.com/logos/nba/1610612757/primary/L/logo.svg' if abbr == 'POR' else 'https://res.nba.cn/media/img/teams/logos/'+abbr+'_logo.svg'
    return {'abbr':abbr,'name':name,'conference':conference,'path':'/equipes/'+abbr.lower(),'image':asset(url)}
with ThreadPoolExecutor(max_workers=8) as executor: teams=list(executor.map(prepare_team,team_info))

games_page=json.loads((args.reference_dir/'games-next.json').read_text(encoding='utf-8'))['props']['pageProps']
games=[]; videos=[]; leaders=[]
for module in games_page['gameCardFeed']['modules']:
    for card in module.get('cards',[]):
        item=card.get('cardData',{})
        if 'gameId' not in item: continue
        home=item['homeTeam']; away=item['awayTeam']
        games.append({'id':item['gameId'],'path':'/partidas/'+item['gameId'],'home':home['teamTricode'],'away':away['teamTricode'],
                      'homeScore':home['score'],'awayScore':away['score'],'status':'Encerrado' if item['gameStatus']==3 else 'Programado',
                      'date':item['gameTimeUtc'],'source':item['shareUrl']})
        recap=item.get('heroConfiguration',{}).get('gameRecap')
        if recap:
            title=f"{away['teamName']} x {home['teamName']}: melhores momentos"
            videos.append({'slug':recap['slug'],'path':'/videos/'+recap['slug'],'title':title,
                           'summary':f"Reveja os principais lances da partida de 29 de novembro de 2026, na cobertura em vídeo da NBA.",
                           'image':asset(recap['image']['imageUrl']),'source':recap['shareUrl'],'sourceName':'NBA.com',
                           'date':item['gameTimeUtc'],'category':'videos','kind':'video','duration':recap['videoDuration']})
        for team in [away,home]:
            player=team.get('teamLeader')
            if player: leaders.append({'name':player['name'],'id':str(player['personId']),'abbr':team['teamTricode'],
                                       'points':int(player['points']),'rebounds':int(player['rebounds']),'assists':int(player['assists']),
                                       'path':'/partidas/'+item['gameId']})
leaders=sorted(leaders,key=lambda p:p['points'],reverse=True)[:5]
for player in leaders: player['image']=asset('https://res.nba.cn/media/img/players/head/260x190/'+player['id']+'.png')

players=[]
for pid,name in [('1630611','Gui Santos'),('2760','Anderson Varejão'),('2571','Leandro Barbosa'),('2403','Nenê Hilário'),('1641705','Victor Wembanyama'),('201939','Stephen Curry'),('1629029','Luka Dončić'),('201142','Kevin Durant')]:
    players.append({'id':pid,'name':name,'path':'/jogadores/'+pid,'image':asset('https://res.nba.cn/media/img/players/head/260x190/'+pid+'.png'),'source':'https://www.nba.com/player/'+pid})
background=asset('https://res.nba.cn/static/webmaster/assets/png/name-fa182f8e.png')
result={'captured':'2026-11-30','edition':'30 nov 2026','gamesDate':'29/11/2026','articles':articles,'videos':videos,'teams':teams,'players':players,'games':games,'leaders':leaders,'background':background}
(ROOT/'src/generated/universo-home.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
(ROOT/'public/universo/sources.json').write_text(json.dumps({'reference':'https://china.nba.cn/index','captured':'2026-11-30','assets':origins,'newsSource':'https://www.nba.com/news','gamesSource':'https://www.nba.com/games?date=2026-11-29'},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps({'articles':len(articles),'videos':len(videos),'games':len(games),'teams':len(teams),'assets':len(origins)}))
