"""Draft on the local model. This script cannot publish anything."""
from pathlib import Path
import json,re,requests,sys,time,collections,concurrent.futures,os,threading,hashlib
from plan import art
from local import local
jobs=json.loads(Path('jobs.json').read_bytes())
drafts=Path('drafts');drafts.mkdir(exist_ok=True)
roles=dict(ritmo777='Crônica de leitura quadro a quadro. Trabalhe o tempo de uma animação em contraste com a imagem fixa.',nexopg='Análise de interface. Localize elementos concretos e proponha um pequeno mapa em papel ou uma maneira de testar uma leitura.',luapg777='Oficina de catalogação para quem consulta uma ficha no celular. Nomes, traduções, edições, busca, grafia e apelidos no Brasil.',trevopg777='Ensaio de tradução e leitura visual. Ilustre termos em português do Brasil, com exemplos de como uma legenda pode mudar o sentido.',vivapg777='Uma leitura dedicada à acessibilidade. Inclua alternativas de descrição para quem usa zoom, lê sem cor ou ouve a descrição de uma imagem.')
WORD=re.compile(r"[^\W\d_]+(?:[’'-][^\W\d_]+)*",re.UNICODE)
def words(s):return len(WORD.findall(s))
def body(x):return [p for s in x['secoes']for p in s['p']]
def norm(s):return ' '.join(WORD.findall(s.casefold().replace("’","'")))
def issue(x,j):
 try:
  assert 4<=len(x['secoes'])<=10,'sections'
  ps=body(x);txt=' '.join(ps)
  assert 1200<=words(txt)<=2450,'words '+str(words(txt))
  assert len(set(map(norm,ps)))==len(ps),'repeat'
  assert len(x['titulo'])<=118 and len(x['titulo'])>10 and 55<=len(x['resumo'])<=260,'meta'
  assert all(isinstance(q['p'],list) and len(q['p'])>=1 and 3<len(q['h'])<=145 for q in x['secoes']),'heading'
  assert all(15<=words(p)<=250 for p in ps),'paragraph'
  assert not re.search(r'https?://|www\.|[<>#*\[\]{}]|[\u4e00-\u9fff]|\b(?:clique aqui|ganho garantido|aposte agora|jogue agora|neste artigo vamos|como modelo de (?:ia|linguagem)|imagem (?-i:[AB12])\b|briefing|prompt|inteligência artificial|não tenho acesso|segundo a descrição|material fornecido|referência (?-i:[AB])\b|parágrafo|leitor brasileiro que|não posso|biblioteca de mídia)\b',txt+' '+x['titulo'],re.I),'markup'
  assert all(norm(art[str(i)]['title']) in norm(txt) for i in j['art']),'art_missing'
  assert all(norm(g[0]) in norm(txt) for g in j['games']),'game_missing'
  assert len(set(norm(p)for p in ps))==len(ps),'duplicated'
  assert not re.search(r'\d[.,]?\d*\s*%|R\$\s*\d|\b20(?:2[789]|3\d)\b',txt),'stats'
  assert re.search(r'brasil',txt,re.I) and not re.search(r'\b(?:ecrã|telemóvel|ficheiro|utilizador|aplicação móvel)\b',txt,re.I),'locale'
  assert len(re.findall(' (?:para|como|com|uma|que|mais|pode|entre) ',txt.lower()))>=28,'language'
  assert clean(' '.join(q["h"] for q in x["secoes"])+' '+txt),'language/repetition'
  return ''
 except Exception as ex:return str(ex)[:75] or type(ex).__name__

def clean(s):
 w=norm(s).split()
 return (not any(c.isalpha() and ord(c)>255 for c in s)
    and max(collections.Counter(zip(*(w[i:]for i in range(6)))).values(),default=0)<4
    and not re.search(r"\b(\w{3,})(?:\s+\1){2,}\b|instruções fornecidas|deste texto|https?://",s,re.I))
def save(f,x):
 p=f.with_suffix('.tmp'+str(os.getpid()));p.write_text(json.dumps(x,ensure_ascii=False),'utf8');p.replace(f)
