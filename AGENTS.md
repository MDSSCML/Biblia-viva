# Bíblia Viva

## O que é
Aplicativo web local de leitura bíblica em português. Ainda não é um serviço de produção.

## Stack
- HTML, CSS e JavaScript moderno em módulos ES.
- Sem dependências instaladas nem build; o leitor usa bible-api.com para metadados e capítulos, e a busca textual usa o corpus BPM local.
- O estudo por IA usa o Gemini (`gemini-3.5-flash-lite`) por dois caminhos: Firebase AI Logic no navegador (site publicado; SDK 13.5.0 baixado do CDN só ao gerar um estudo) ou o servidor Node local `server.mjs` com `.env`. A escolha fica em `selectStudyMode`.

## Comandos
- Rodar localmente: `node --env-file=.env server.mjs` (com estudo por IA) ou `node server.mjs` (sem IA). Não usar `python -m http.server` nem outro servidor estático: ele não atende a API de estudo e pode expor o `.env`.
- Testar: `node --test test\*.test.mjs`
- Checar sintaxe: `node --check src\app.mjs`, `node --check src\share-card.mjs`, `node --check src\gemini-provider.mjs`, `node --check src\study-firebase.mjs`, `node --check src\devtools-guard.mjs`, `node --check src\emotions.mjs`, `node --check src\theme.mjs`, `node --check src\theme-boot.js`, `node --check src\streak.mjs`, `node --check src\reading-log.mjs`, `node --check src\text-size.mjs`, `node --check src\conversation.mjs`, `node --check src\ask.mjs`, `node --check server.mjs` e `node --check test\responsive-layout.test.mjs`
- Lint: não configurado.

## Estrutura
- `index.html`, `styles.css`: interface responsiva.
- `src\app.mjs`: interface, persistência local e integração HTTP.
- `src\bible-core.mjs`: funções puras de busca e normalização.
- `server.mjs`: servidor Node local (somente 127.0.0.1:4173) que serve o app e a API de estudo.
- `src\study-server.mjs`: rotas e validações do servidor local.
- `src\gemini-provider.mjs`: chamada à Gemini API pelo servidor local; define o modelo desse caminho.
- `src\study-firebase.mjs`: estudo pelo Firebase AI Logic no navegador, com App Check e carregamento sob demanda do SDK.
- `src\firebase-config.mjs`: configuração pública do Firebase, chave de site do reCAPTCHA e modelo do caminho Firebase.
- `src\study-prompt.mjs`: texto do pedido de estudo, compartilhado pelos dois caminhos. O tom é de conversa (parágrafos corridos, sem frases feitas, sem rótulos como "Ilustração:"); mantenha assim. Os seis títulos são fixos porque a tela faz um cartão para cada um: mudar algum exige atualizar `STUDY_SECTION_TITLES` em `src\study-ui.mjs`. Um versículo sozinho (`kind: 'verse'`) usa `buildVerseStudyPrompt` ("versículo a fundo": CONTEXTO, FRASE POR FRASE, SENTIDO DO VERSÍCULO, LIGAÇÕES NA BÍBLIA, PARA HOJE), e `buildStudyPrompt` escolhe sozinho, então o servidor e o Firebase não mudam. O trecho ao redor (`context`, até `VERSE_CONTEXT_RADIUS` = 5 versículos antes e depois, do mesmo capítulo) vem de `findVerseSurroundings` em `src\app.mjs`: capítulo da tela quando é o mesmo, senão o corpus local. `createStudyHandler` só aceita `context` junto de `kind: 'verse'` e até `MAX_VERSE_CONTEXT_LENGTH`; há teste conferindo que o maior trecho da Bíblia cabe. Os botões de estudo de versículo precisam mandar `bookId`. Em "Frase por frase", `appendStudyParagraphs` destaca o trecho entre aspas no começo do parágrafo (`.study-quote`).
- `src\theme.mjs` e `src\theme-boot.js`: modo noturno. O boot é script clássico no `<head>`, antes do CSS (evita piscar claro), e repete a chave `biblia-viva:theme` e as cores de `THEME_COLORS` (há teste conferindo). O CSS escuro fica na seção "Modo noturno" no fim do `styles.css`, com seletores `:root[data-theme="dark"]`; ao criar um componente novo com cor fixa, inclua a versão escura ali.
- `src\streak.mjs`: regras puras da ofensiva (dias seguidos, congelamento, melhor marca, resumo da semana), com datas locais AAAA-MM-DD. O app conta a leitura em `startChapterReading`/`maybeCountChapterReading` (fim do capítulo visível + 15 s) e em `togglePlanDay` (ao concluir). Regra "sem culpa": nunca gastar congelamento quando a ausência é maior do que eles cobrem, e nenhum aviso quando a sequência recomeça.
- `src\reading-log.mjs`: registro puro dos capítulos terminados (`markChapterRead` decide `countsForStreak`: só capítulo novo ou lido pela primeira vez hoje) e `findNextUnreadChapter`. No app, `maybeCountChapterReading` registra todo capítulo terminado e só chama `registerStreakReading` se ele contar; `state.chapterReadBefore` é capturado no `loadChapter`, então o aviso não aparece no meio da leitura que acabou de terminar.
- `src\conversation.mjs`: regras puras do modo conversa. `analyzeChapter(bookId, verses)` decide se o capítulo ganha o botão: livro em `CONVERSATION_BOOKS`, aspas coerentes, pelo menos 4 falas e mediana de até 60 palavras. A função devolve os blocos `narration`/`speech` (rótulo, `labelSize`, `speakerName`, pedaços por versículo, `startsVerse`, `continued`). A frase que apresenta a fala sempre vira rótulo: até `MAX_LABEL_WORDS` (14) fica em negrito, e acima disso vira `chat-label-long`. `speakerName` só é "Jesus" (certo pelo `<wj>`) quando o rótulo não diz o nome; não adivinhe o nome de outras pessoas. As aspas seguem as convenções da BPM: “ ‘ “ ” ’ ” em três níveis; parágrafo novo de uma fala reabre “ (ou “‘) sem fechar; fala aberta no fim do capítulo continua no seguinte. Aspas suspeitas, como em João 8:58 ou Lucas 3:8, deixam o capítulo em texto corrido: o erro possível é não mostrar a conversa, nunca mostrar errado. Em `src\app.mjs`, `loadSearchCorpus` guarda `parts` (com `jesus`) só nos versículos com `<wj>`. `findChapterConversation` usa o corpus local e só ativa a conversa quando `sameScriptureText` confirma as mesmas palavras da API. As ações reaproveitam os botões de `createVerseRow`, e `keepReadingPosition` também ancora em `.chat-piece[id]`. `test\usfx-corpus.mjs` lê o corpus em Node para os testes, e `test\conversation.test.mjs` confere no corpus inteiro que nenhuma palavra some. Se as regras mudarem de propósito, atualize o total de capítulos nesse teste.
- `src\ask.mjs`: regras puras do "Pergunte enquanto lê". `FIXED_QUESTIONS` aparecem com a conversa vazia; `buildAskPrompt` monta o pedido (só o capítulo aberto, a pergunta e `buildAskHistory`, no máximo `MAX_HISTORY_TURNS` trocas) e pede resposta corrida sem títulos para perguntas simples (títulos NO TEXTO/CONTEXTO/PARA PENSAR só quando há duas partes de verdade), tom de quem explica a um amigo e o bloco SUGESTÕES; `parseAskAnswer` separa seções, referências `[4:2]` e sugestões, tolerando Markdown e títulos faltando; `pickSuggestions` escolhe as sugestões (as da IA ou as fixas, sem repetir perguntas feitas). As sugestões vêm na mesma resposta: não crie um segundo pedido para elas. No servidor, `createAskHandler` (`src\study-handler.mjs`) valida `POST /api/ask` (só `reference`, `text`, `question`, `history`, com tamanhos limitados); no Firebase, `requestStudy.ask` reaproveita o mesmo SDK e modelo. Em `src\app.mjs`, a chave `#ask-switch` (`biblia-viva:ask-enabled`, `'on'`/`'off'`) esconde o `#ask-dock` e cancela pedidos em andamento ao desligar; `resetAskForChapter` limpa a conversa ao trocar de capítulo; os botões de versículo só aparecem para versículos que existem no capítulo.
- `src\text-size.mjs`: níveis do tamanho do texto (90 a 150%). O CSS usa `calc(Npx * var(--reading-scale))` só nos textos de leitura (`.verse-text`, `.saved-verse`, `.mood-verse-text`, `.mood-prayer-text`, `.study-passage`, `.study-section-copy`, `.note-verse`); o número do versículo não cresce (coluna estreita), só o `padding-top` acompanha a primeira linha. `src\theme-boot.js` repete a chave e os níveis. Ao trocar, `keepReadingPosition` mantém o versículo da linha de leitura no lugar (rolagem `instant`, porque o app usa `scroll-behavior: smooth`). Texto de leitura novo deve usar a mesma escala.
- `src\emotions.mjs`: curadoria do "Como você está hoje?" (emoções, referências, acolhimento e oração) e funções puras; o texto bíblico vem do corpus local, nunca fica escrito no módulo.
- `src\devtools-guard.mjs`: dificulta abrir as ferramentas do desenvolvedor no site publicado (desligada em localhost); é o primeiro import de `app.mjs`.
- `corpus\por-bpm.usfx.xml`: corpus BPM local fixado; consulte `corpus\README.md` para proveniência.
- `test\`: testes nativos do Node.
- Ponto de entrada: `index.html`.

## Áreas sensíveis
- `.env`: guarda a `GEMINI_API_KEY`; nunca versionar, servir ou registrar em logs. O `.env.example` deve ficar sem chave.
- `src\firebase-config.mjs`: só valores públicos do Firebase; nunca colocar ali a chave do Gemini. A `apiKey` dele precisa estar restrita no Google Cloud, sem a Generative Language API.
- Todo módulo novo importado pelo app precisa entrar em `PUBLIC_FILES` de `src\study-server.mjs` (há teste que confere).
- Manter alterações restritas a este app.

## Particularidades
- A tradução inicial é a Bíblia Portuguesa Mundial (BPM), listada como domínio público pela API.
- A busca textual varre localmente os livros do corpus que também estão disponíveis na lista BPM da API; normaliza acentos e caixa e mostra até 50 resultados por página.
- A busca por referência e o carregamento de capítulos continuam usando a API existente; a busca textual não envia a consulta a serviços externos.
- Favoritos, anotações e progresso ficam somente no armazenamento deste navegador.
- "Como você está hoje?": cada emoção tem de 12 a 14 trechos curtos (cada trecho em uma só emoção), 3 frases de acolhimento e 3 orações de 3 linhas; cada abertura sorteia 4 trechos como baralho (`drawPassages`), sem repetir os da vez anterior, com estado em `biblia-viva:mood-v1` (fora do backup); trechos de vários versículos são favoritados versículo a versículo. A leitura em voz alta usa a Web Speech API do navegador (sem rede) e para ao fechar a janela. Há teste que confere todas as referências no corpus.
- O SDK do Firebase e o reCAPTCHA não devem ser carregados ao abrir a página, só depois do consentimento e do clique em Gerar estudo.
- A proteção contra ferramentas do desenvolvedor é só um desestímulo; não tratá-la como segurança nem bloquear copiar, colar, imprimir ou o menu do botão direito nos campos de texto.
- A API depende de internet, limita requisições e não garante disponibilidade. Não baixar a Bíblia pela API; o único texto bíblico baixado para busca é o arquivo aprovado e fixado descrito em `corpus\README.md`.
