"""Assemble local structured data from the explicitly imported design reference."""
from pathlib import Path
from bs4 import BeautifulSoup
import json
import re

project = Path(__file__).resolve().parents[1]
reference = project.parent / 'reports/farol-reference'
s = BeautifulSoup((reference / 'localized-body.html').read_text(encoding='utf-8'), 'html.parser')
offers = json.loads((project / 'public/farol/offers.json').read_text(encoding='utf-8'))
for offer, row in zip(offers, s.select('.zms-sctablerow2')):
    offer['review'] = row.select_one('.zms-bonus-col a') is not None
    offer['image'] = str(offer['image'])
    offer['hasTerms'] = bool(offer['hasTerms'])
    offer['badge'] = str(offer['badge'])

guides = {}
def guide(title, path):
    if path not in guides:
        if any(x in title.lower() for x in ['pix','pay','visa','master','cart','boleto','pagament','crypto','skrill','neteller','astropay']):
            paragraphs = [f'{title}: consulte as opções disponíveis na página de pagamentos do operador. Verifique se a conta e o método precisam estar no mesmo nome, quais moedas são aceitas e se há custos de conversão.', 'Depósitos e saques podem ter limites e prazos diferentes. Leia os valores mínimos, o tempo de processamento, os procedimentos de verificação e as condições de cada método antes de transferir dinheiro.', 'O Farol dos Slots não processa pagamentos. Não compartilhe códigos, senhas ou documentos fora dos canais oficiais do serviço escolhido.']
        elif any(x in title.lower() for x in ['bônus','bonus','grátis','spins','depósito','deposit']):
            paragraphs = [f'{title}: compare o valor apresentado com os requisitos completos. Um anúncio promocional não mostra sozinho todas as condições para utilizar uma oferta.', 'Confira elegibilidade, valor mínimo, código promocional, jogos participantes, requisitos de apostas, prazo, limite de aposta e limite de saque. Condições são definidas pelo operador e podem ser alteradas.', 'Os exemplos da comparação são informativos. Consulte a página do cassino na lista para ver os detalhes disponíveis. Conteúdo exclusivo para maiores de 18 anos.']
        else:
            paragraphs = [f'{title}: conheça os critérios usados para organizar as informações no Farol dos Slots. A comparação reúne características de jogos e ofertas para facilitar a leitura dos detalhes.', 'Observe a identificação do operador, as regras de cada jogo, a qualidade do suporte, a apresentação no celular e as condições de depósito e saque. Consulte os termos diretamente no serviço responsável.', 'Nenhuma posição na lista garante ganhos. Defina limites pessoais, considere o risco de perda e verifique a autorização do serviço para a sua localização. Conteúdo para maiores de 18 anos.']
        guides[path] = {'path':path,'title':title,'paragraphs':paragraphs}
    return path

navigation=[]
for i,li in enumerate(s.select('#primary-menu > ul > li')):
    a=li.find('a',recursive=False)
    title=' '.join(a.stripped_strings).strip()
    href='/' if i==0 else guide(title,'/guias/'+['inicio','bonus','giros-gratis','bonus-sem-deposito','novos-cassinos','caca-niqueis'][i])
    items=[]
    for link in li.select('.sub-menu a'):
        label=link.get_text(' ',strip=True)
        slug=re.sub(r'[^a-z0-9-]', '', link.get('href','').rstrip('/').split('/')[-1].lower()) or str(len(items))
        matched=next((x for x in offers if x['slug'] in slug or x['name'].lower()==label.lower()),None)
        route='/cassinos/'+matched['slug'] if matched else guide(label,'/guias/'+slug)
        items.append({'title':label,'href':route})
    navigation.append({'title':title,'href':href,'items':items})
for title,slug in [('Giros grátis','giros-gratis'),('Bônus de cassino','bonus')]:guide(title,'/guias/'+slug)

posts=[]
for index,li in enumerate(s.select('.wp-block-latest-posts > li')):
    img=li.select_one('img');a=li.select_one('.wp-block-latest-posts__post-title')
    title=a.get_text(' ',strip=True)
    matched=next((x for x in offers if x['slug'] in a['href'] or x['name'].lower() in title.lower()),None)
    href='/cassinos/'+matched['slug'] if matched else guide(title,'/guias/'+a['href'].rstrip('/').split('/')[-1])
    posts.append({'title':title,'href':href,'image':img['src'],'width':int(img.get('width',300)),'height':int(img.get('height',150))})

# Original editorial copy; the reference's legal claims and personal endorsements
# are not republished as facts about this portal.
copy = {
'Brazil Online Gambling Market Overview': [
 'Online casino comparisons bring together several different questions: who operates the service, what games it offers, how payments work and what the promotional conditions actually require. Treat each of those questions separately rather than relying on one headline or rating.',
 'A website accepting Brazilian reais or offering Portuguese support does not by itself establish authorization to operate in Brazil. Verify the operator against current official information and read its terms before sharing personal information. This page is an editorial comparison, not a licensing register.'
],
'History of Gambling in Brazil': [
 'Games of chance have appeared in many forms throughout Brazilian history, from physical venues and lotteries to digital services. Different activities have followed different rules, so a description of one type of game cannot simply be applied to every other category.',
 'The move from physical machines to online platforms also changed how people discover games, compare promotions and contact operators. An online interface can make a service easy to access while leaving important questions about its identity and terms unanswered.',
 'For readers comparing services today, history provides context rather than proof of current eligibility. Look for information that names the operator, identifies the relevant jurisdiction and gives a clear date.',
 'Our comparison focuses on practical information you can inspect: offer amounts, participating games, payment features and links to local explanations. It does not promise access, successful registration or a financial return.'
],
'Gambling Legislation in Brazil': [
 'Rules depend on the activity, the operator and the jurisdiction. The presence of a familiar payment method, a Portuguese interface or a commercial advertisement is not a substitute for checking current official authorization.',
 'Before using a service, consult current information from the responsible public authority and read the operator’s full terms. Check that the legal entity and website domain match the service you intend to use.',
 'This comparison is informational and does not determine whether an individual can use a particular service. If the applicable rules are unclear, obtain qualified advice before providing documents or transferring money.'
],
'How to Choose the Best Online Casino in Brazil': [
 'Begin with facts that can be checked. Identify the company behind the website, read the terms, locate customer support and inspect the payment conditions. A large game catalog or a colorful promotion should come after those basic checks.',
 'Use the same checklist for every service so comparisons remain consistent. Consider eligibility, security, games, payment limits, promotional restrictions, support availability and the way important controls work on your phone.'
],
'License & Security': [
 'Read the legal entity, license information and website domain together. If an operator names a regulator, check the corresponding official record instead of relying only on a logo placed in the website footer.',
 'Use a unique password, enable additional account protection when available and keep verification documents within the official service. An encrypted connection protects data in transit, but it does not prove that every claim on a website is reliable.'
],
'Games & Providers': [
 'A game library is easier to compare when you separate categories, providers and rules. Two services can advertise the same number of titles while offering very different combinations of slots, card games and live tables.',
 'Inspect individual game information for stake ranges, rules and published return information. Familiar studio names can help identify a title, but the available version and its rules still deserve attention.',
 'The following categories describe common formats. Availability varies by service and location; a listing here does not guarantee that a particular game is offered to every reader.'
],
'Slots': ['Slot titles use different combinations of reels, paylines and bonus features. Read the game information before playing to understand how a stake is calculated and which features can change the cost of a round. Published return percentages describe long-run models and do not predict an individual session.'],
'Table and Card Games': ['Blackjack, roulette and baccarat can appear in several versions, each with its own rules, limits and payout table. Compare the specific version rather than assuming the familiar game name tells you everything. A small rule difference can change the way a game behaves.'],
'Live Casino Games': ['Live tables use video streams and scheduled or continuous rounds. Check the table language, limits and connection requirements. If the stream or interface becomes unclear, stop and read the published procedure for interruptions before placing another stake.'],
'Instant Win Games': ['Instant games resolve rounds quickly and can make it easy to lose track of repeated stakes. Review the rules, set a session limit and avoid treating previous outcomes as a forecast. Fast results do not remove the risk of loss.'],
'Bonuses & Promotions': [
 'A promotion is a conditional offer rather than cash with no restrictions. The useful comparison is between its complete requirements: qualifying deposit, contribution of different games, wagering multiple, deadline and maximum convertible winnings.',
 'Read those conditions together. A large headline amount with a short expiry or a restrictive stake limit can be less suitable than it first appears. Declining an offer is always an option when the terms do not fit your budget.'
],
'Welcome Bonuses': ['A welcome offer normally applies to a qualifying first registration or deposit. Check how it is activated, whether a code is needed and whether your selected payment method is eligible. Keep a copy of the terms that apply when you opt in.'],
'No Deposit Bonuses': ['A no-deposit label describes how an offer may be activated, not every condition attached to it. Identity checks, wagering rules, expiry dates or withdrawal limits can still apply. Read the operator’s terms before assuming that an advertised credit can be withdrawn.'],
'Reload Bonuses': ['Reload offers are typically directed at existing accounts. Compare the qualifying dates, minimum amount and any previous-offer restrictions. Additional deposits create additional exposure to loss, even when a promotional credit is attached.'],
'Free Spins': ['Free-spin offers can be limited to a named title, a fixed stake or a daily allocation. Check the number of spins, their expiry and how winnings are treated. An advertised spin is not necessarily equivalent to a withdrawable cash balance.'],
'Other Casino Deals': ['Cashback, loyalty points and tournaments use different calculations. Read which transactions count, when any reward becomes available and whether the amount is cash or another promotional balance. Do not increase spending solely to reach a reward threshold.'],
'Currency & Payment Options': [
 'Look at deposits and withdrawals separately. A method accepted for a deposit may have different withdrawal rules, verification requirements or limits. Confirm the account currency and any charges for conversion before proceeding.',
 'Keep transaction records and use accounts held in your own name where the service requires it. Digital assets can add price fluctuations and network fees; a fast transfer does not guarantee an equally fast withdrawal review.'
],
'Other Factors to Consider': [
 'Support quality becomes especially relevant when a payment or account question arises. Check the published contact channels, language coverage and response procedure before you need assistance. Clear answers matter more than a generic availability claim.',
 'On mobile, make sure the terms, transaction history and responsible-play controls remain readable. Test basic navigation before sharing documents. A responsive interface should preserve essential information rather than hiding it behind promotional panels.'
],
'Brazil Online Casinos Pros & Cons': ['Compare convenience with the questions that remain. A wide catalog and mobile access may be appealing, but identity checks, payment rules and promotional restrictions still need close attention. Your own spending limits should guide any decision.'],
'Pros': ['Digital comparisons make it possible to inspect game categories, interface languages and offer conditions in one place. You can read details at your own pace, compare payment limits and return to a saved checklist before making a decision.'],
'Cons': ['Promotional terms can be difficult to compare, information can become outdated and some services may not be authorized for your location. Registration can involve personal data and every money-based game involves possible loss. Verify the details and be ready to step away.'],
}
sections=[]
for heading in s.select('.entry-content > h2, .entry-content > h3'):
    title=heading.get_text(' ',strip=True)
    if title not in copy:continue
    image='';caption=''
    for sibling in heading.next_siblings:
        if getattr(sibling,'name',None) in ['h2','h3']:break
        if getattr(sibling,'select_one',None):
            img=sibling.select_one('img')
            if img:image=img['src'];caption='Compare clear terms, available support and the conditions that apply to each service.'
    sections.append({'level':heading.name,'id':re.sub(r'[^a-z0-9]+','-',title.lower()).strip('-'),'title':title,'paragraphs':copy[title],'image':image,'caption':caption})
banner=s.select('.entry-content > div[data-urid] img')
# data-urid is deliberately removed during import; find source art by its alt.
banner=s.select('img[alt="Zamsino Brazil Head Banner"]')
telegram=s.select('img[alt*="telegram banner"]')
data={'offers':offers,'navigation':navigation,'guides':list(guides.values()),'posts':posts,'sections':sections,'bannerDesktop':banner[0]['src'],'bannerMobile':banner[1]['src'],'telegramDesktop':telegram[0]['src'],'telegramMobile':telegram[1]['src']}
(project/'src/generated/farol-home.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps({'offers':len(offers),'navigation':len(navigation),'guides':len(guides),'posts':len(posts),'sections':len(sections)}))
