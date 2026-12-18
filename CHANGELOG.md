# Changelog

## [Não lançado]

### Adicionado
- Instalar como aplicativo e ler sem internet (PWA): `manifest.webmanifest` com ícones próprios (`assets/icons/`, inclusive maskable e Apple), `sw.js` que guarda o app e o arquivo BPM (rede primeiro para o código; cópia primeiro, com atualização em segundo plano, para a Bíblia e as imagens) e leitura de livros, capítulos e versículos pelo arquivo BPM quando a bible-api não responde (`src/offline-bible.mjs`). Faixa de aviso "Sem internet" ou "A Bíblia online não respondeu agora", rótulo do topo que muda de cor, e aviso claro no estudo e nas perguntas com IA sem conexão. Cartão "Tenha a Bíblia Viva na tela inicial" e item "Instalar app" no menu: botão Instalar onde o navegador permite, instruções no iPhone e iPad, "Agora não" por 30 dias, nada depois de instalado (`src/install.mjs`).
- Versículo a fundo: o ✦ de um versículo, o "Estudar com IA" dos favoritos e o do versículo do dia passam a usar um pedido próprio, que explica o versículo frase por frase (Contexto, Frase por frase, Sentido do versículo, Ligações na Bíblia, Para hoje), com regras contra invenção. Vão junto até 5 versículos antes e depois, do mesmo capítulo, só para situar. O servidor local aceita `kind: 'verse'` e `context` em `/api/study`, com validação; o Firebase usa o mesmo pedido. Na tela, cada trecho citado ganha destaque, e a janela muda o título e o botão ("Explicar versículo").
- Pergunte enquanto lê: campo fixo no fim do leitor que abre um painel de perguntas sobre o capítulo aberto. Três perguntas fixas no começo e até três sugestões da IA depois de cada resposta, vindas na mesma resposta. A IA recebe só o capítulo aberto, a pergunta e as duas últimas trocas; as respostas têm até 120 palavras, em partes curtas, com os versículos citados como botões que levam até eles. Autorização pedida uma vez. Chave "Perguntas com IA" para ligar e desligar, salva no navegador, com aviso ao trocar. Funciona pelo servidor local (`POST /api/ask`, com validação) e pelo Firebase (mesmo SDK do estudo). `createGeminiGenerator` passa a aceitar `buildPrompt`.
- Modo conversa: seletor "Texto / Conversa" nos capítulos de histórias com diálogo (304 capítulos). As falas de Jesus ficam em balões à esquerda (marcação `<wj>` da BPM), as das outras pessoas à direita e a narração no centro. A frase que apresenta a fala sempre vira o rótulo do balão, em letra normal quando é longa. Os balões de Jesus mostram "Jesus" quando a frase não diz o nome dele. Falas longas viram balões seguidos e nenhuma palavra é cortada. Inclui uma barra de ações por versículo, a escolha salva no navegador, o lugar da leitura mantido ao trocar, o modo noturno e o tamanho do texto. A leitura do arquivo BPM passa a guardar as partes com fala de Jesus.
- Tamanho do texto: botão "Aa" no leitor com cinco níveis (90% a 150%), aplicado só aos textos de leitura, salvo no navegador, aplicado antes do CSS e sem perder o lugar da leitura ao trocar. As setas de capítulo e o "Aa" ficam juntos num grupo (`.reader-tools`).
- Capítulos lidos na ofensiva: registro dos capítulos terminados, aviso discreto e animado ao abrir um capítulo já lido (com a data e se conta hoje), botão para o próximo capítulo não lido, ✓ no seletor de capítulos. Reler um capítulo de outro dia não conta de novo para a ofensiva.
- Ofensiva sem culpa: contador de dias seguidos de leitura (fim de capítulo com 15 s de leitura ou dia do plano concluído), congelamentos automáticos (começa com 1, +1 a cada 7 dias, máximo 2), melhor marca, janela com a última semana e aviso curto ao registrar o dia. Substitui o ✦ decorativo da tela inicial.
- Modo noturno: botão de lua/sol ao lado do logo; segue o modo escuro do sistema até a pessoa escolher, guarda a escolha no navegador, sincroniza abas e aplica o tema antes do CSS para não piscar. Paleta escura quente com contraste conferido em todas as telas (leitor, busca, temas, favoritos, plano, estudo, anotação, compartilhar e emoções).
- "Como você está hoje?" (conexão emocional): sete emoções na tela inicial (grade no computador, carrossel no celular) que abrem uma janela de acolhimento com frase curta, 4 versículos curtos da BPM sorteados de uma lista de 12 a 14 por emoção (sem repetir os da vez anterior), frase e oração também sorteadas e botão "Mostrar outros versículos"; cada versículo pode ser favoritado, ouvido em voz calma (Web Speech API) ou compartilhado.
- Compartilhamento de trechos curtos com mais de um versículo (por exemplo, `Filipenses 4:6-7`) no texto e no cartão PNG.
- Proteção opcional contra ferramentas do desenvolvedor no site publicado (atalhos, botão direito e armadilha com `debugger`), desligada em localhost e configurável em `src/devtools-guard.mjs`.
- Estudo por IA sem servidor próprio pelo Firebase AI Logic, com App Check (reCAPTCHA Enterprise), para hospedagem estática como o GitHub Pages; o SDK só é carregado ao gerar um estudo e o servidor local continua disponível em localhost.
- Cartão de versículo do dia com sorteio sem repetição e data e hora no compartilhamento.
- Página de temas bíblicos com busca de passagens na BPM local e paginação completa.
- Cartão PNG de versículo com foto opcional escolhida no dispositivo, prévia, envio de imagem quando compatível, download e alternativas de compartilhamento de texto.
- Leitura bíblica em português com busca por referência e busca textual em toda a Bíblia.
- Favoritos, anotações, plano de leitura, retomada da posição e backup dos dados locais.
- Corpus BPM local para busca textual e testes automatizados.

### Alterado
- Pedido do estudo por IA reescrito para soar natural: tom de professor conversando, parágrafos corridos, sem frases feitas e sem rótulos como "Ilustração:" ou "Inferência:"; a honestidade sobre o que é certo, provável ou incerto passa a vir dentro da frase. Os seis títulos continuam os mesmos.
- Pergunte enquanto lê: perguntas simples recebem resposta corrida, sem títulos; a IA não elogia nem repete a pergunta e corrige com gentileza quando a pergunta afirma algo que o texto não diz.
- O texto do pedido de estudo passa a ficar em `src/study-prompt.mjs`, compartilhado pelo servidor local e pelo Firebase.
- Adapta navegação, leitores, busca, temas, favoritos, plano e diálogos a celulares, tablets e desktops; preserva foco visível, movimento reduzido e acesso aos controles em telas baixas.
- Remove os círculos decorativos do cabeçalho dos cartões sem foto.
- Separa o envio do cartão PNG do compartilhamento de texto, sem enviar os dois juntos.

### Corrigido
- Contraste da janela do estudo no modo claro: o texto da passagem (que herdava a cor clara de `.note-verse`), o "ESTUDO DA PASSAGEM" e o resumo do resultado.
- Troca o modelo do estudo por IA de `gemini-2.5-flash-lite`, indisponível para projetos novos, para `gemini-3.5-flash-lite`.
- Deixa a `GEMINI_API_KEY` vazia no `.env.example` e corrige o `AGENTS.md`, que indicava servir a pasta com `python -m http.server`.
- Alinha os temas “Os Dez Mandamentos”, “Amando a Deus” e “Ansiedade” às passagens e formas presentes na BPM, evitando correspondências genéricas.
- Amplia os termos ligados à raiva e evita confundir “ira” com o verbo “irá”.
