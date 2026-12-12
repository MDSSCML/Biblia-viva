# Bíblia Viva

## O que é
Aplicativo web local de leitura bíblica em português. Ainda não é um serviço de produção.

## Stack
- HTML, CSS e JavaScript moderno em módulos ES.
- Sem dependências externas; o leitor usa bible-api.com para metadados e capítulos, e a busca textual usa o corpus BPM local.

## Comandos
- Rodar localmente: `python -m http.server 4173`
- Testar: `node --test test\*.test.mjs`
- Checar sintaxe: `node --check src\app.mjs`, `node --check src\share-card.mjs` e `node --check test\responsive-layout.test.mjs`
- Lint: não configurado.

## Estrutura
- `index.html`, `styles.css`: interface responsiva.
- `src\app.mjs`: interface, persistência local e integração HTTP.
- `src\bible-core.mjs`: funções puras de busca e normalização.
- `corpus\por-bpm.usfx.xml`: corpus BPM local fixado; consulte `corpus\README.md` para proveniência.
- `test\`: testes nativos do Node.
- Ponto de entrada: `index.html`.

## Áreas sensíveis
- Nenhuma área crítica foi indicada; manter alterações restritas a este app.

## Particularidades
- A tradução inicial é a Bíblia Portuguesa Mundial (BPM), listada como domínio público pela API.
- A busca textual varre localmente os livros do corpus que também estão disponíveis na lista BPM da API; normaliza acentos e caixa e mostra até 50 resultados por página.
- A busca por referência e o carregamento de capítulos continuam usando a API existente; a busca textual não envia a consulta a serviços externos.
- Favoritos, anotações e progresso ficam somente no armazenamento deste navegador.
- A API depende de internet, limita requisições e não garante disponibilidade. Não baixar a Bíblia pela API; o único texto bíblico baixado para busca é o arquivo aprovado e fixado descrito em `corpus\README.md`.
