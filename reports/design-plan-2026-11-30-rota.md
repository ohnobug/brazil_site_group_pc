# Rota dos Jogos — plano de implementação

Fonte: HTML e CSS públicos de https://www.infomoney.com.br/, capturados em 2026-11-30. A estrutura DOM, classes responsivas, fontes originais e dimensões das imagens são a referência. A ferramenta de navegador Windows bloqueou a inspeção por não conseguir confirmar a URL; não há evidência de comparação por screenshots.

## Implementação

- Novo middleware `src/rota-jogos.ts`, registrado em `src/main.ts`, limitado a rotadosjogos.com.br e reutilizando ContentService.
- Templates `views/rota/{layout,header,home,footer,listing,detail}.ejs`; estrutura da referência preservada na página inicial.
- `public/rota/reference.css`, fontes e imagens locais, `site.css` para identidade Rota e estados acessíveis; `site.js` para menu, busca e carrossel.
- `src/generated/rota-home.json` guarda índice editorial da captura; a ferramenta offline `scripts/prepare-rota-reference.py` gera recursos reproduzíveis com mapa de origens.
- Reutilizar anúncios e estatísticas existentes. Nenhum SDK, formulário de autenticação ou rastreador da referência será instalado.

## Fluxo e estados

ContentService resolve Host e obtém artigos, categorias, anúncios e Umami do domínio. A home combina a captura com artigos publicados no painel. Busca e editorias retornam HTML SSR, incluindo resultado vazio. Artigos publicados usam o texto do painel; chamadas da captura têm página de referência com fonte identificada. Rotas desconhecidas retornam 404; falha de API retorna 503 e site desativado preserva 404.

## Componentes e adaptação

Preservar cabeçalho escuro, navegação horizontal, anúncio superior, manchete em duas colunas, listas secundárias, Em alta, Colunistas, editorias, Stories, cursos e rodapé. Reutilizar classes/tokens da referência em namespace próprio. Desktop e mobile usam os mesmos breakpoints CSS da captura. Menu acessível com busca local e Escape; Stories rolam horizontalmente com botões nomeados.

## Diferenças intencionais e limites

Marca, canonical, textos institucionais e links locais pertencem ao Rota dos Jogos. Não declarar propriedade, vínculo com XP ou apuração jornalística da referência. Cotações não são inventadas. Espaços de publicidade mantêm a geometria da referência e os anúncios do painel. Imagens promocionais podem conter marcas incorporadas ao bitmap. A captura editorial é estática; novos artigos vêm do painel.

## Validação

Typecheck, suite existente e regressões HTTP para o domínio, recursos locais, busca, detalhes, sitemap, erros e isolamento. Publicação por Jenkins: PC em UAT, verificação HTTPS/Host e promoção somente do PC, preservando imagens API/admin de produção. Verificação pública de todos os domínios após promoção.
