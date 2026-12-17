"""Editorial references, public HTML and product sheets. Do not copy article text."""
from pathlib import Path
import urllib.request as ur,concurrent.futures,hashlib,json,re
from lxml import html
refs={}
def source(slug,name,fact):
    refs[slug]=('https://www.pragmaticplay.com/br/jogos/'+slug+'/','Pragmatic Play — '+name,fact)
source('gates-of-olympus','Gates of Olympus','No original, oito iguais em qualquer posição formam o mínimo da combinação comum. Quatro ou mais scatters acionam quinze giros grátis. No bônus, multiplicadores de sequências vencedoras entram no acumulado.')
source('sweet-bonanza','Sweet Bonanza','No original, a contagem de símbolos comuns iguais começa em oito, sem exigir alinhamento. Quatro a seis scatters ativam dez giros grátis. No recurso, os valores dos multiplicadores são somados no fim da cascata.')
source('big-bass-bonanza','Big Bass Bonanza','No original, três, quatro e cinco scatters abrem respectivamente dez, quinze e vinte giros grátis. No recurso, o wild coleta os símbolos de dinheiro visíveis. A contagem de wilds para reativação é outra coisa.')
source('big-bass-splash','Big Bass Splash','Três, quatro ou cinco scatters ativam respectivamente dez, quinze ou vinte giros grátis. Durante o recurso o símbolo de dinheiro é coletado quando aparece com o wild. Antes do recurso podem ser aplicados modificadores.')
source('sugar-rush','Sugar Rush','No original, o grupo mínimo tem cinco símbolos iguais conectados. Posições vencedoras ficam marcadas. Reutilizar a posição em outro grupo vencedor no mesmo giro pode criar um multiplicador. No bônus as marcas persistem pelos giros do recurso.')
source('sugar-rush-1000','Sugar Rush 1000','Uma posição ocupada por símbolo que explode fica marcada. Na segunda explosão naquele lugar começa um multiplicador de duas vezes. Com três ou mais scatters começa o bônus. As marcas persistem durante o recurso.')
source('starlight-princess','Starlight Princess','Na edição original, oito símbolos comuns iguais em qualquer parte da grade atingem o mínimo. Quatro ou mais scatters abrem quinze giros grátis. No bônus, multiplicadores de cascatas vencedoras entram no total acumulado.')
source('starlight-princess-1000','Starlight Princess 1000','As combinações são removidas e outras peças ocupam os espaços vazios. Quatro ou mais scatters abrem giros grátis em que multiplicadores são acumulados.')
source('gates-of-olympus-1000','Gates of Olympus 1000','Na grade de seis colunas por cinco linhas, a combinação comum exige ao menos oito símbolos iguais. Multiplicadores são combinados ao final da sequência. Mil é um teto do multiplicador individual, não uma frequência.')
source('sweet-bonanza-1000','Sweet Bonanza 1000','Quatro pirulitos ativam o recurso de giros grátis. As bombas multiplicadoras interagem com a queda de símbolos durante a rodada especial. O número no título não indica a quantidade de giros.')
source('fruit-party','Fruit Party','No jogo original a grade tem sete colunas por sete linhas. As combinações dependem de agrupamentos. Três ou mais scatters iniciam dez giros grátis.')
refs['rtp']=('https://www.gamblingcommission.gov.uk/public-and-players/guide/return-to-player-how-much-gaming-machines-payout','Gambling Commission — retorno ao jogador','RTP teórico é a média de pagamentos em relação ao total apostado no longo prazo. Não é a chance de uma rodada nem uma promessa de reembolso por sessão. Resultados passados não determinam o próximo resultado de um jogo aleatório independente.')
refs['vol']=('https://www.gamblingcommission.gov.uk/licensees-and-businesses/guide/live-return-to-player-performance-monitoring-of-games-of-chance','Gambling Commission — variação do retorno','Volatilidade mede dispersão dos resultados. Duas distribuições com mesma média podem variar muito. Resultados muito grandes e raros podem indicar alta dispersão. Uma amostra curta não permite estimar a volatilidade do jogo.')
refs['care']=('https://www.gov.br/fazenda/pt-br/composicao/orgaos/secretaria-de-premios-e-apostas/jogo-responsavel','Ministério da Fazenda — jogo responsável','Pausas, limites e autoexclusão são formas de proteção. Não perseguir perdas. Diferenciar uma pausa de uma restrição de acesso. Não apresentar prazos, leis ou links de operadores.')
refs['tiger']=('https://www.pgsoft.com/en/news/88/','PG Soft — Fortune Tiger','A versão descrita pela PG Soft tem três rolos com três posições cada. O recurso de novos giros é aleatório. O fator de dez vezes se aplica quando todas as posições participam da vitória, não basta ver o tigre.')
refs['rabbit']=('https://www.pgsoft.com/uploads/Games/Pdf/Fortune_Rabbit_Gameinformation_EN.pdf','PG Soft — Fortune Rabbit','A ficha do Fortune Rabbit mostra três rolos. Os dois laterais têm três posições cada, o central tem quatro. Um símbolo com valor impresso não é prova de crédito. Não confundir com a edição de outro nome.')
if __name__=='__main__':
    folder=Path('sources');folder.mkdir(exist_ok=True)
    def get(k):
        url,label,fact=refs[k]
        p=folder/(k+('.pdf' if url.endswith('pdf') else '.html'))
        if not p.exists():
            try:
                req=ur.Request(url,headers={'User-Agent':'Mozilla/5.0','Accept-Language':'pt-BR,pt;q=0.8'})
                with ur.build_opener(ur.ProxyHandler({'https':'http://127.0.0.1:7891'})).open(req,timeout=20)as resp:
                    b=resp.read()
                    if resp.status==200:p.write_bytes(b)
            except Exception as e:print(k,str(e)[:60]);return
        b=p.read_bytes()
        title='PDF' if b.startswith(b'%PDF') else html.fromstring(b).xpath('string(//title)')[:75]
        print(k,len(b),title,flush=True)
        return dict(url=url,title=title,sha256=hashlib.sha256(b).hexdigest())
    with concurrent.futures.ThreadPoolExecutor(4)as pool:
        Path('references.json').write_text(json.dumps(dict(zip(refs,pool.map(get,refs))),ensure_ascii=False),'utf8')
