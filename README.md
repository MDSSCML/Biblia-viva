# Bíblia Viva

Um leitor bíblico web, responsivo e sem dependências de build.

## Estudo por IA: dois caminhos

- **No site publicado (GitHub Pages ou outra hospedagem estática):** pelo Firebase AI Logic, sem servidor próprio e sem chave no código. Veja "Estudo por IA no GitHub Pages".
- **No computador local:** pelo servidor Node com o `.env`. Veja "Estudo por IA no computador local".

O estudo e o **Pergunte enquanto lê** usam o mesmo caminho e o mesmo modelo: no servidor local, as perguntas vão para `/api/ask`; no Firebase, usam o SDK já carregado para o estudo.

O app escolhe sozinho. Em `localhost` e `127.0.0.1`, usa o servidor local (ou o Firebase, se `localhostUses` for `'firebase'`). Em qualquer outro endereço, usa o Firebase quando `src/firebase-config.mjs` estiver preenchido; se não estiver, o diálogo de estudo avisa que o recurso não está configurado.

## Estudo por IA no GitHub Pages (Firebase AI Logic)

A chave do Gemini fica guardada no Firebase, do lado do Google, e nunca vai para o código nem para o GitHub. O app conversa com o Firebase AI Logic, e o App Check (reCAPTCHA Enterprise) confirma que o pedido vem do seu site. O SDK do Firebase e o reCAPTCHA só são baixados quando alguém clica em **Gerar estudo**; quem apenas lê a Bíblia não os carrega.

1. **Criar o projeto e ligar o AI Logic.** No [console do Firebase](https://console.firebase.google.com/), crie ou escolha um projeto, abra **AI Services > AI Logic > Get started**, escolha a **Gemini Developer API** e registre um **app da Web**. O Firebase cria sozinho a chave do Gemini (no Google Cloud ela aparece como "Gemini Developer API key (auto created by Firebase)"). Não copie essa chave para lugar nenhum.
2. **Preencher `src/firebase-config.mjs`.** Copie o objeto `firebaseConfig` do app da Web (Configurações do projeto > Seus apps) para o campo `firebase`. Esses valores são públicos e podem ir para o GitHub.
3. **Configurar o App Check.** Crie uma chave de site do **reCAPTCHA Enterprise** para web com o domínio do site (por exemplo, `seu-usuario.github.io`) e **sem** `localhost`. Registre o app da Web em **Security > App Check > Apps** com essa chave e copie a chave de site para `recaptchaSiteKey`. Na aba **APIs**, a linha **Firebase AI Logic** deve estar em **Enforced** (o Firebase já aplica isso automaticamente).
4. **Restringir a chave pública (obrigatório).** No [Google Cloud console](https://console.cloud.google.com/apis/credentials) do mesmo projeto, abra a chave usada no `apiKey` (normalmente "Browser key (auto created by Firebase)"). Em **API restrictions**, mantenha **Restrict key**: a lista precisa ter a **Firebase AI Logic API** e a **Firebase App Check API**, e **não pode** ter a **Generative Language API**. Restrinja também qualquer outra chave do projeto que esteja sem restrição: quando o Gemini é ativado, toda chave sem restrição do projeto passa a poder chamá-lo. Se o console do navegador mostrar erro 403 citando outra API do Firebase, acrescente essa API à lista (nunca a Generative Language API).
5. **Publicar.** Envie o projeto ao GitHub e ative o GitHub Pages. Abra o site, gere um estudo e, se algo falhar, veja o motivo técnico no console do navegador (F12).

**Testar o Firebase no computador local (opcional).** Por padrão, `localhost` continua usando o servidor Node. Para testar o Firebase localmente, mude `localhostUses` para `'firebase'` em `src/firebase-config.mjs`, abra o app pelo servidor Node e gere um estudo. O console do navegador mostra um "App Check debug token"; cadastre-o em **Security > App Check > Apps > Manage debug tokens** e gere o estudo de novo. Não compartilhe esse token e volte `localhostUses` para `'server'` quando terminar.

**Cota e custos.** No caminho do Firebase, todos os visitantes usam a cota do **seu** projeto. No nível gratuito não há cobrança; se um dia ativar o faturamento, crie um alerta de orçamento no Google Cloud. O SDK vem do CDN do Firebase na versão fixada em `src/study-firebase.mjs` (`FIREBASE_SDK_VERSION`).

## Estudo por IA no computador local (servidor Node)

**Antes de criar `.env`, pare o `python -m http.server` existente** no terminal em que ele estiver rodando. Ele pode servir o arquivo e expor a chave; também precisa liberar a porta 4173 para o servidor Node.

Use Node.js 20.6 ou superior, sem instalar dependências. Crie uma chave da Gemini API no [Google AI Studio](https://aistudio.google.com/api-keys). Copie `.env.example` para `.env` e preencha `GEMINI_API_KEY` localmente; não compartilhe nem publique esse arquivo. Não coloque a chave no `.env.example`: o servidor não lê esse arquivo e ele é versionado pelo Git. No PowerShell:

```powershell
Copy-Item .env.example .env
# Edite .env no seu editor e preencha GEMINI_API_KEY sem aspas adicionais.
node --env-file=.env server.mjs
```

Depois, acesse **http://localhost:4173** para manter a origem e os dados anteriormente salvos nesse endereço. `http://127.0.0.1:4173` também funciona, mas é outra origem: seus dados locais são separados e não são migrados automaticamente. Para ler sem configurar IA, rode `node server.mjs`; a geração ficará indisponível. O navegador precisa de internet para livros e capítulos e o servidor precisa de internet para o Gemini.

Em hospedagem estática, o estudo por IA usa o Firebase (seção anterior). **Não sirva esta pasta com `python -m http.server` nem outro servidor estático genérico enquanto `.env` existir**: ele pode publicar o arquivo e expor a chave na rede.

O servidor Node escuta apenas em `127.0.0.1`, aceita os hosts `localhost:4173` e `127.0.0.1:4173` e exige na API uma origem HTTP exatamente correspondente ao host solicitado. Publica somente arquivos explicitamente permitidos. Não tem autenticação nem limites próprios e não é adequado para uso público, proxy reverso ou acesso por outras máquinas. Outros programas locais podem chamá-lo; mantenha a máquina e a chave protegidas.

O modelo é `gemini-3.5-flash-lite` (a mini pregação tenta outros antes; veja [Mini pregação](#mini-pregação)) ([documentação oficial](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite)), indicado pelo Google para projetos novos e gratuito no nível gratuito segundo a página de preços. O `gemini-2.5-flash-lite`, usado antes, só atende projetos que já o utilizavam e devolve erro 404 em projetos novos. No caminho do Firebase, o modelo fica em `src/firebase-config.mjs`; no servidor local, em `src/gemini-provider.mjs`. Disponibilidade, regiões e cotas podem mudar. Verifique no AI Studio se seu projeto está efetivamente no nível gratuito e sem faturamento ativado: a aplicação não ativa faturamento, mas também não controla a configuração da conta Google. Consulte [preços e tratamento de dados](https://aistudio.google.com/docs/pricing).

**Restrições de uso:** os [termos da Gemini API](https://aistudio.google.com/docs/terms) destinam a API a desenvolvedores para fins profissionais ou comerciais, não para uso de consumidor. É necessário ter 18 anos ou mais para usar a API; aplicativos que a utilizam não podem ser direcionados a menores de 18 anos nem provavelmente acessados por eles. Verifique os termos antes de usar este recurso.

### Problemas comuns

- **`code 501, message Unsupported method ('POST')` no terminal:** quem respondeu foi o `python -m http.server`, não o servidor Node. Feche o Python (Ctrl+C) e use só `node --env-file=.env server.mjs`. Como o Python escuta em IPv6 (`::1`) e o Node em `127.0.0.1`, os dois podem subir juntos sem conflito de porta e o navegador acaba no Python.
- **"Estudo por IA indisponível ou não configurado.":** o `.env` não existe, está sem `GEMINI_API_KEY` ou o servidor foi iniciado sem `--env-file=.env`.
- **"Não foi possível gerar o estudo.":** o Google recusou a chamada (chave inválida ou revogada, modelo indisponível para o projeto ou cota esgotada). Teste a chave diretamente na API para ver a mensagem do Google.
- **"Servidor local indisponível.":** o servidor Node não está rodando. Inicie-o e mantenha o terminal aberto.
- **`.env` criado pelo PowerShell:** grave em ASCII (`Set-Content -Encoding ascii`). O `>` do PowerShell 5 grava em UTF-16 e o Node não encontra a chave.
- **"O estudo por IA não está configurado neste site.":** o site publicado está com `src/firebase-config.mjs` vazio.
- **"O pedido foi recusado pela verificação de segurança do site.":** o App Check recusou o pedido (domínio fora da chave do reCAPTCHA ou, em localhost, token de depuração não cadastrado) ou a chave pública não libera a Firebase AI Logic API ou a Firebase App Check API. O motivo técnico aparece no console do navegador (F12).
- **"O estudo por IA ainda não foi ativado no projeto Firebase deste site.":** falta concluir **AI Services > AI Logic** no console do Firebase.
- **"Não foi possível carregar o serviço de estudo.":** sem internet, ou um bloqueador impede o acesso ao CDN do Firebase (`www.gstatic.com`).

## Instalar como aplicativo e ler sem internet (PWA)

O Bíblia Viva pode ser instalado na tela inicial do celular ou do computador e abre como aplicativo, em tela cheia, até sem internet.

- **Instalar:** no Android, no Chrome e no Edge, aparece o cartão "Tenha a Bíblia Viva na tela inicial" com o botão **Instalar** (e o item **Instalar app** no menu). No iPhone e no iPad, o cartão explica o caminho: **Compartilhar → Adicionar à Tela de Início**. "Agora não" esconde o cartão por 30 dias; o item do menu continua. Depois de instalado, nada disso aparece.
- **Sem internet:** na primeira visita com internet, o navegador guarda o app e o arquivo da Bíblia BPM (cerca de 6 MB). Depois, sem internet, o app abre e lê qualquer capítulo de qualquer livro, com busca, favoritos, anotações, plano e ofensiva funcionando. Uma faixa no topo avisa "Sem internet"; o estudo e as perguntas com IA mostram um aviso e voltam quando a conexão voltar. Os devocionais também abrem, com as fotos pequenas dos cartões; a foto grande de cada um é baixada e guardada quando ele é aberto pela primeira vez.
- **Bíblia online fora do ar:** se a bible-api não responder (sem rede, demora, limite de pedidos ou erro do servidor), a leitura passa para a cópia do aparelho, com o aviso "A Bíblia online não respondeu agora". Um 404 (capítulo que não existe) continua sendo erro.
- **Atualizações:** o código, a página e os estilos vêm sempre da rede quando há internet (a cópia só é usada sem rede ou com a rede lenta, depois de 4 s), então publicar uma versão nova não exige nada a mais. O arquivo da Bíblia e as imagens abrem da cópia e se atualizam em segundo plano.
- **Como funciona:** `manifest.webmanifest` (nome, cores e ícones em `assets/icons/`), `sw.js` (service worker, só em HTTPS ou `localhost`) e `src/offline-bible.mjs` (monta, a partir do arquivo BPM, as mesmas respostas da bible-api). O service worker não mexe em pedidos para fora do site (bible-api, Firebase) nem na IA local (`/api/`).
- **Arquivo novo no app:** entra em `PUBLIC_FILES` (`src/study-server.mjs`) e em `APP_FILES` (`sw.js`). Há teste que confere as duas listas.

## Página Hoje e "Seu momento de hoje"

O app abre na página **Hoje**, com um convite só: **Seu momento de hoje**, cinco telas curtas em volta do versículo do dia, em cerca de 5 minutos.

1. **Respire:** uma frase para parar um pouco e o versículo, sozinho na tela.
2. **Leia:** o trecho em volta dele, com uma frase de contexto e o botão **Ouvir**.
3. **Pense:** uma palavra escrita para aquele versículo (também com **Ouvir**), uma pergunta do tema e um espaço para anotar. O texto fica junto das outras anotações, no versículo do dia.
4. **Ore:** uma oração do tema do versículo, para ler ou ouvir.
5. **Amém:** uma bênção para levar, os dias seguidos e o botão de enviar o versículo. **Quero ler mais** abre a leitura do plano (se ainda falta a de hoje) ou o capítulo do versículo.

- **Parar no meio:** o X, a tecla Esc e o botão "voltar" do celular fecham sem perder nada; o convite vira **Continuar de onde parei** até o fim do dia. A seta do topo volta um passo.
- **Depois do Amém:** o cartão mostra o versículo do dia com **Ler capítulo**, **Favoritar**, **Compartilhar**, **Estudar com IA** e **Rever o momento**.
- **Fotos:** a foto do cartão e a que fica atrás da oração mudam com o tema do versículo, então o dia seguinte já traz outras (`MOMENT_PHOTOS`, em `src/moment.mjs`). Cada uma é guardada no aparelho quando aparece; sem internet e sem ela, fica a paisagem que vem com o app.
- **Ou vá direto:** devocionais, Palavra do dia, continuar a leitura, plano em andamento, grupo de leitura, "Como você está se sentindo?" (abre as carinhas) e procurar um versículo. A busca do topo não aparece nesta página.
- **A lista:** 479 versículos escolhidos a mão, cada um com trecho, contexto e palavra própria: mais de um ano sem repetir. As orações são 72 (seis por tema), as perguntas, 60. Tema e livro nunca se repetem em dias seguidos. Nenhuma frase aparece cortada: quando ela só termina no versículo seguinte, os dois vêm juntos (Filipenses 4:6–7).
- **Sem IA e sem internet:** tudo já está no aparelho. O momento não marca o capítulo como lido, porque o trecho é só uma parte dele.
- **Trocar versículos, contextos ou palavras:** edite `tools/versiculos-do-momento.mjs` e rode `node tools/gerar-versiculos-notificacao.mjs`, que confere tudo com a BPM. Frases de respirar, perguntas, orações e bênçãos estão em `src/moment-texts.mjs`.

### O momento aprende com a pessoa

Quem busca "ansiedade", abre o tema Família, toca na carinha Triste ou favorita um versículo passa a receber mais palavras sobre isso no momento.

- **Quando vale:** a partir do dia seguinte; o versículo de hoje não muda no meio do dia. Até dois de cada três dias vêm dos assuntos da pessoa, e o terceiro vem da lista comum. Um assunto perde metade da força a cada 21 dias sem aparecer. Nada se repete antes de um ano.
- **O que fica guardado:** só o assunto (são 20, como "Ansiedade" e "Luto e saudade") e a força dele, só neste aparelho. As palavras digitadas não são guardadas, e nada vai para a internet, a IA, a cópia na nuvem ou a troca de aparelho. Perguntas à IA e anotações não contam.
- **Controle:** o link no pé do cartão ("Como o momento é escolhido") mostra o que o app percebeu e permite tirar um assunto, apagar tudo ou desligar.
- **Notificação:** o app deixa os próximos 45 dias marcados, e a notificação mostra o mesmo versículo. Quem ainda não tem assuntos recebe a lista comum, igual para todos.
- **Mudar as palavras de cada assunto:** `SUBJECT_WORDS`, em `src/moment-learning.mjs`.

### Palavra do dia

Uma passagem por dia sorteada da Bíblia inteira, sem repetir, numa linha de "Ou vá direto". O toque abre o texto com **Ler o capítulo**, **Favoritar**, **Compartilhar** e **Estudar com IA**. A frase vem sempre completa: Mateus 26:6 para no meio, então aparecem os versículos 6 e 7. Frases com mais de quatro versículos, quase sempre listas, ficam fora. Quem já usava o sorteio antigo continua de onde estava. Regras em `src/daily-word.mjs`.

## Devocionais

Textos para ler com calma, escritos para o que a pessoa está vivendo. São 24, dois para cada situação. Cada um traz uma passagem da Bíblia, uma reflexão de três ou quatro minutos, uma direção para o dia e uma oração. Abrem pelo menu, em **Devocionais**, ou pela primeira linha de "Ou vá direto", na página Hoje.

- **Pelo momento:** "O que você está vivendo?" mostra 12 cartões com foto: Estou sem forças, Estou com medo, Perdi alguém, Errei e quero recomeçar, Não sei que caminho tomar, Eu me sinto só, Espero há muito tempo, Preciso perdoar, Minha casa precisa de paz, Minha fé esfriou, As contas não fecham e Quero agradecer. Cada cartão traz a foto e o título do texto daquele momento, e o toque abre o texto.
- **Leu os 12, entram outros 12:** enquanto falta algum, os 12 cartões continuam os mesmos, e cada texto lido ganha **✓ Lido**. No **Amém** do último aparecem as fotos dos 12 que entraram e o botão **Ver os 12 novos**, e os cartões mudam todos juntos, com o aviso **Novo**. A frase no alto da página diz quantos a pessoa já leu. Quem já leu todos recebe de volta o que leu há mais tempo. Regras em `src/devotionals.mjs`.
- **Pela Bíblia:** os textos na ordem dos livros, separados por Testamento, com **✓ Lido** ou **Novo**. É aqui que ficam os que saíram dos cartões; os que ainda não entraram só aparecem depois que a pessoa termina os 12. **Guardados** aparece quando há algum guardado pelo coração do topo.
- **Leitura:** a passagem vem na versão que a pessoa lê, com **Ler a passagem inteira**. **Ouvir** lê tudo em voz alta, destaca o parágrafo e acompanha na tela; dá para pausar de qualquer ponto pelo botão do topo. O tamanho da letra é o mesmo escolhido no "Aa".
- **Uma direção:** **Quero fazer isto** leva uma frase curta para o alto da página Hoje ("Chamar alguém para um café"), até a pessoa tocar em **Já fiz** ou **Tirar**. Uma por vez, sem cobrança e sem lembrete.
- **Amém:** marca o texto como lido e conta o dia na ofensiva. Não marca o capítulo como lido, porque a passagem é só uma parte dele. Depois dele aparece **Seu próximo, quando você quiser**: um dos 12 que ainda falta ler, de um momento parecido com o que a pessoa acabou de ler. O luto só é sugerido por último, a quem não o escolheu. Embaixo ficam **Escolher outro**, **Enviar o devocional** e **Ler o capítulo inteiro**.
- **Na página Hoje:** quem já leu algum vê na linha "Devocional" a foto e o título do próximo, e o toque abre o texto. Os textos só são lidos do aparelho depois que o app abriu, e só para quem já usa os devocionais.
- **Link:** quem recebe vê a foto e o título na conversa. Quem já tem o app vai direto para o texto, até sem internet; quem não tem vê a página do devocional, com o texto inteiro e o botão **Abrir no aplicativo**. Pelo link abre qualquer texto, mesmo um que ainda não entrou nos cartões da pessoa. Essas páginas ficam em `devocional/` e também são as que o Google lê (veja "Páginas para o Google", abaixo).
- **Sem IA e sem internet:** os textos já estão no aparelho. O que a pessoa escolhe em "O que você está vivendo?" não é enviado a lugar nenhum nem muda os versículos do momento.
- **Mudar ou escrever textos:** edite `tools/devocionais.mjs` (as regras de escrita estão no alto do arquivo) e rode `node tools/gerar-devocionais.mjs`, que confere tamanho, passagem, palavras e fotos, põe os versículos exatos da BPM e refaz `data/devocionais.json` e os créditos das fotos. Depois, escreva o título e a descrição do devocional novo em `tools/paginas/devocionais.mjs` e rode `node tools/gerar-paginas.mjs`, que refaz as páginas. Os textos entram em levas de 12, um para cada situação, no fim da lista; o gerador não aceita leva incompleta. A miniatura de cada foto nova entra também em `APP_FILES` (`sw.js`) e em `PUBLIC_FILES` (`src/study-server.mjs`).
- **Fotos:** `tools/fotos.mjs` tem autor, licença e endereço de cada uma, e [assets/fotos/LEIA-ME.md](assets/fotos/LEIA-ME.md) mostra tudo numa tabela. O crédito aparece no fim de cada devocional.

## Páginas para o Google

O app é uma página só, montada pelo navegador, e o Google quase não tem o que ler nela. Por isso o site tem também **162 páginas prontas**, com o texto inteiro, feitas para quem procura a Bíblia no Google e ainda não conhece o app. Cada uma responde a uma busca e leva para o app no lugar certo.

| Pasta | O que tem | Quantas |
| --- | --- | --- |
| `livros/` | os 66 livros: resumo, quem escreveu, época, contexto, divisão e versículos conhecidos; e a lista em ordem e por letra | 67 |
| `versiculos/` | versículos por tema (ansiedade, gratidão, aniversário, abertura de culto...), cada um com explicação curta | 29 |
| `passagens/` | as passagens mais procuradas, explicadas (Salmos 91, 23 e 121, os 10 Mandamentos, João 3:16...) | 17 |
| `planos/` | os 13 planos do app, dia a dia, cada um com a folha em PDF para imprimir | 14 |
| `devocional/` | os 24 devocionais, com o texto inteiro, e a lista por situação com o de hoje | 25 |
| `palavras/` | dicionário bíblico: palavras difíceis e medidas | 9 |
| `versiculo-do-dia/` | o versículo de hoje, o mesmo do aviso diário, e o de cada dia do ano | 1 |

Além delas, `sobre/` diz quem criou o app e traz o e-mail para contato e sugestões.

- **De onde vêm os textos:** quase tudo é do próprio app (introduções, devocionais, palavras difíceis, planos, versículos do momento). O que foi escrito para as páginas está em `tools/paginas/`: temas, passagens, explicações, títulos e descrições. O texto da Bíblia é sempre lido da BPM.
- **Como os assuntos foram escolhidos:** pelas sugestões da busca do Google no Brasil, em 29/12/2026 ("versículos para abertura de culto com explicação", "quanto vale um talento na Bíblia", "plano de leitura bíblica 2027 para imprimir").
- **Refazer as páginas:** `node tools/gerar-paginas.mjs`. Rode sempre que mudar um texto do app usado nelas (introduções, devocionais, palavras difíceis, planos, versículos) ou um texto de `tools/paginas/`. O teste avisa quando as páginas ficaram para trás. Só são regravadas as que mudaram, e a data de cada uma só muda junto com o conteúdo (mudar o topo ou o rodapé, iguais em todas, não conta). Não edite à mão os arquivos dessas pastas, o `sitemap.xml` nem o `404.html`.
- **O gerador para e avisa** quando um título ou uma descrição não cabe no resultado do Google, quando dois são iguais, quando um link não leva a lugar nenhum ou quando um versículo ficou pela metade.
- **O ano troca sozinho:** nenhum texto tem o ano escrito. Ao abrir uma página depois da virada, a pessoa já vê o ano novo nos títulos, nas datas e no PDF, sem ninguém publicar nada (veja "Folhas para imprimir", abaixo). O Google e a prévia do link mostram o que está gravado: por isso, **uma vez em dezembro**, rode `node tools/gerar-paginas.mjs` e publique. Não é preciso mudar nenhum texto.
- **Endereço não muda:** depois de publicada, uma página não troca de endereço. O Google e quem guardou o link perderiam o caminho.
- **No app:** as páginas usam o mesmo tema e o mesmo tamanho de letra escolhidos no app. No fim da página Hoje, **Para ler e compartilhar** leva a cada parte. Elas não são instaladas com o app: ficam guardadas quando a pessoa abre. No computador, `node server.mjs` também as mostra (http://localhost:4173/livros/).
- **Quem criou e contato (`sobre/`):** o link **Contato e sugestões** fica no fim de toda tela do app, também no modo simples, e no rodapé de todas as páginas. O nome, o e-mail e os textos estão em `tools/paginas/sobre.mjs`: mude lá e rode o gerador (o nome também está no rodapé do `index.html`; o teste avisa se ficarem diferentes). O e-mail é guardado em duas partes e sai em código no HTML: quem visita vê e copia normalmente, e robôs simples de spam não o reconhecem.
- **`sitemap.xml`** é a lista dos endereços para os buscadores. **`404.html`** é a página que o GitHub mostra quando o endereço não existe.

### Folhas para imprimir (PDF)

Cada plano tem uma folha A4 em PDF, com um quadradinho para marcar cada dia. O botão **Baixar** fica no alto da página do plano, todas estão juntas em `planos/`, e no app o link **Baixar para imprimir** aparece ao lado da lista de dias.

- **Bíblia em 1 ano:** uma folha, frente e verso, com as datas do ano e os domingos em negrito. Dobrada nas marcas, cabe dentro da Bíblia. Tem também sem datas, para começar em qualquer dia, e com letra grande, em três folhas.
- **Os outros 12 planos:** uma página cada. Nos mais curtos sobram linhas para anotar uma frase da leitura; os de época trazem as datas daquele ano.
- **De volta ao app:** o código QR (ou um toque, para quem lê na tela) abre o plano no aplicativo. O rodapé diz quem criou e que pode copiar e distribuir.
- **Virada do ano:** em 1º de dezembro, a Bíblia em 1 ano passa para o ano seguinte, porque é quando as pessoas procuram o plano novo. Quaresma, Semana Santa e as outras datas passam no dia seguinte ao fim de cada uma. Enquanto o gerador não roda de novo, a própria página faz a troca e monta o PDF no aparelho da pessoa (`folhas/ano.mjs`). Os textos e as leituras não mudam: em ano bissexto, 29 de fevereiro fica livre, e cada data tem a mesma leitura todo ano.
- **Onde fica:** o desenho, as letras e a explicação de cada arquivo estão em [folhas/LEIA-ME.md](folhas/LEIA-ME.md).

### Avisar o Google (uma vez só)

1. Abra o [Google Search Console](https://search.google.com/search-console) e escolha **Prefixo do URL**: `https://mdsscml.github.io/Biblia-viva/`.
2. Em **Arquivo HTML**, baixe o arquivo de confirmação (`google....html`), ponha na pasta do projeto, ao lado do `index.html`, publique e toque em **Verificar**. Não apague esse arquivo depois: a confirmação depende dele.
3. Em **Sitemaps**, escreva `sitemap.xml` e envie.
4. Em **Inspeção de URL**, cole o endereço das páginas mais importantes e toque em **Solicitar indexação** (há um limite por dia).

As páginas aparecem aos poucos, em dias ou semanas, e a posição de cada uma quem decide é o Google. Em **Desempenho**, o Search Console mostra o que as pessoas digitaram para chegar: é o melhor lugar para descobrir a próxima página a escrever. Para ver o que já entrou, procure no Google por `site:mdsscml.github.io/Biblia-viva`.

Trocar o endereço do site (um domínio próprio, por exemplo) pede três passos: mudar o endereço nas marcas `og:` e `canonical` do `index.html`, rodar o gerador, que usa o endereço de lá em todas as páginas, e enviar o mapa de novo no Search Console.

## Notificação diária ("Hora da Palavra")

A pessoa escolhe um horário e recebe todo dia, no celular ou no computador, uma notificação com o versículo do dia. Ela toca com o som de notificação do aparelho e, ao ser tocada, abre o app no versículo.

- **Onde ativar:** no convite "Uma notificação para ler todo dia", que aparece na página Hoje depois do primeiro capítulo lido ou do primeiro momento e quando o cartão de instalar não está na tela, ou na janela da ofensiva, em **Notificação diária**. A folha tem horários prontos (6:00, 7:00, 12:00 e 21:00), uma lista de 30 em 30 minutos, o botão **Enviar um teste agora** e o botão **Desativar**. "Agora não" esconde o convite por 30 dias.
- **Aparelhos:** no Android funciona com o Chrome, e no computador com Chrome, Edge ou Firefox. No iPhone e no iPad, só com o app instalado na tela de início; antes disso, a folha explica como instalar. Se a permissão estiver bloqueada, a folha explica como liberar.
- **Como funciona:** um servidor de notificações gratuito na Cloudflare (pasta `notificacoes/`) guarda o endereço de notificação do aparelho, o horário e o fuso. A cada 30 minutos ele manda um aviso sem conteúdo, e o `sw.js` mostra o versículo do dia a partir de `data/versiculos-notificacao.json`, que tem 479 versículos com o texto exato da BPM. É sempre o mesmo versículo do momento da página Hoje: o da lista comum ou o que o app escolheu pelos assuntos da pessoa (veja "O momento aprende com a pessoa"). Ao abrir, o app confirma a inscrição de vez em quando e refaz se ela tiver se perdido.
- **Ligar:** siga o passo a passo em [notificacoes/README.md](notificacoes/README.md) e preencha `src/notify-config.mjs`. Enquanto esse arquivo estiver vazio, nada da notificação aparece no app.
- **Trocar os versículos:** edite a lista em `tools/versiculos-do-momento.mjs` e rode `node tools\gerar-versiculos-notificacao.mjs`. O teste confere o texto com a BPM.

## Planos de leitura

Na seção **Planos de leitura**, a pessoa escolhe um plano e lê poucos minutos por dia. São 13 planos em quatro grupos:

| Grupo | Planos |
|---|---|
| Para esta época (só perto da data) | Quaresma em 40 dias, Semana Santa em 8 dias, Pentecostes em 7 dias, Dia das Mães em 7 dias, Dia dos Pais em 7 dias, Natal em 7 dias |
| Para começar | Marcos em 16 dias, Salmos em 30 dias, Provérbios em 31 dias |
| Para o seu momento | Ansiedade em 7 dias, Sete dias de esperança |
| Para ir mais longe | Novo Testamento em 90 dias, Bíblia em 1 ano |

- **Planos de época:** o app calcula as datas de cada ano (a Páscoa pelo cálculo gregoriano; Dia das Mães e dos Pais no 2º domingo de maio e de agosto; Natal em 25/12) e mostra cada plano só perto da data. Antes do dia ideal, o catálogo diz "Comece em 21 de março · Domingo de Ramos" e a página do plano oferece **Começar em 21 de março** (fica marcado e a notificação só traz o plano a partir desse dia) ou **Prefiro começar hoje**. Começando no dia ideal, o último dia cai na data: a Quaresma (40 dias) vai da Quarta-feira de Cinzas ao Domingo de Ramos; a Semana Santa (8 dias), do Domingo de Ramos à Páscoa; o Pentecostes, a semana até o domingo de Pentecostes; o Dia das Mães e o dos Pais, a semana até o domingo; o Natal, de 18 a 24 de dezembro. Quem começou continua vendo o plano depois da época.

- **Sem culpa, por sequência:** o plano anda pelo dia seguinte ao último lido, não pela data. Quem para alguns dias vê "Você parou no Dia 5. Sem pressa, é só continuar." e segue de onde parou; nada de "atrasado".
- **Na página Hoje:** uma linha mostra o plano e a leitura do dia ("Dia 5 · Marcos 5 · 4 min") e abre direto nela. Depois de ler, diz que a leitura de hoje está feita. O cartão completo, com a barrinha dos dias, fica em **Planos de leitura**.
- **No leitor:** quando o capítulo aberto é a leitura do plano, aparece a barra do plano em cima e, no fim, o cartão "Fim da leitura de hoje". Chegando ao fim do capítulo (aberto há pelo menos 15 s), o dia é marcado sozinho; o botão "Concluir o dia" marca na hora. Dias com vários capítulos levam ao próximo capítulo do dia. Concluir um dia conta para a ofensiva.
- **Página do plano:** descrição, dias, minutos por dia e capítulos; **Baixar para imprimir**, que leva à folha em PDF; começar, continuar, retomar, recomeçar ou parar; a lista de dias (os planos longos mostram os dias em volta de onde a pessoa está) e **Convidar pelo WhatsApp**, que manda o link `?plano=ID`. Quem abre o link cai na página do plano com o aviso do convite.
- **Plano concluído:** uma janela comemora, gera um cartão PNG (1080 × 1080) para compartilhar ou baixar e sugere os próximos planos.
- **Bíblia no Ano Novo:** em dezembro, o catálogo destaca "Bíblia em (ano seguinte)", que pode ser marcada para começar em 1º de janeiro; em janeiro, para começar já.
- **Notificação:** com um plano em andamento, a notificação diária traz a leitura do dia ("Dia 5 de 16 · Marcos em 16 dias") e abre direto nela (`?leitura=ID`). Se a pessoa já concluiu um dia do plano hoje, ou escolheu "Sempre o versículo do dia" na folha da notificação, chega o versículo do dia. Quem decide é o próprio celular (`sw.js`); o servidor de notificações não fica sabendo do plano.
- **Tempos de leitura:** vêm da contagem de palavras da BPM, a 200 palavras por minuto. Os planos de livros inteiros dividem os capítulos em dias de tamanho parecido, sem cortar capítulo.
- **Mudar os planos:** edite `PLANOS` em `tools/gerar-planos.mjs` e rode `node tools\gerar-planos.mjs`; ele gera `data/planos.json`. O teste confere tudo com a BPM. Para um plano de época, use `temporada` com a âncora (`pascoa`, `maes`, `pais` ou `natal`), os dias em que ele aparece (`de`, `ate`) e o dia ideal para começar (`inicio`, com `nomeInicio` opcional).
- O antigo plano de 7 dias virou "Sete dias de esperança"; quem já tinha dias concluídos continua de onde estava.

## Grupo de leitura

Amigos leem o mesmo plano, cada um no seu celular, e veem quem já leu hoje. Sem cadastro: cada pessoa entra só com um apelido.

- **Criar:** na página de um plano, **Ler com amigos num grupo**. Escolhe o nome do grupo, quando começa (hoje, amanhã, a próxima segunda ou, nos planos de época, o dia ideal) e o apelido. O plano do grupo fica ativo neste aparelho, do Dia 1. Se havia outro plano em andamento, ele fica guardado; o app avisa antes.
- **Convidar:** pelo WhatsApp ou copiando o link `?grupo=CÓDIGO`. Quem abre o link vê o grupo, o plano, o dia em que o grupo está e quem já entrou, escolhe um apelido e entra. Cabem 30 pessoas.
- **Tela do grupo:** a leitura de hoje com o botão de ler; **Hoje no grupo**, com quem já leu e a hora (quem leu aparece primeiro), e o botão **Amém** para quem já leu; **Os dias até aqui**, com quantos leram cada um dos últimos 7 dias; convite; e as opções (trocar o apelido, sair; quem criou também pode parar de aceitar pessoas novas e tirar alguém). Ninguém aparece como atrasado: cada um lê no seu ritmo.
- **Ler:** concluir o dia do plano do grupo, no leitor ou ouvindo, avisa o grupo sozinho. Sem internet, a leitura fica guardada e vai quando a conexão volta. O fim da leitura do dia diz "O grupo … já sabe que você leu hoje".
- **Amém:** quem recebe vê um aviso ao abrir o app ("Bia e Ana disseram Amém pela sua leitura"), uma vez por pessoa e por dia. O Amém não manda notificação.
- **Na página Hoje:** uma linha com o nome do grupo e "3 de 5 já leram hoje" abre o grupo. A mesma informação aparece no cartão do plano.
- **Notificação:** com o plano do grupo em andamento, a notificação diária traz o nome do grupo e quem já leu ("Dia 3 de 16 · Célula da quinta" / "Marcos 3 · 3 min. Bia e Ana já leram hoje."). Sem internet, ela sai igual, sem essa linha.
- **Depois do plano:** quem criou escolhe o próximo plano (na página de um plano, **Ler este plano com o grupo**). Os outros veem **Começar junto** na tela do grupo.
- **Servidor:** o mesmo Worker das notificações, com um banco D1 gratuito da Cloudflare. Para ligar, siga [notificacoes/README.md](notificacoes/README.md#grupos-de-leitura-banco-d1). Enquanto `workerUrl` estiver vazio em `src/notify-config.mjs`, nada do grupo aparece.

## Passagens ligadas (referências cruzadas)

Cada versículo que tem ligação com outras partes da Bíblia ganha, no leitor, um quinto botão: o **elo** (depois do ✦). Ele abre o painel **Passagens ligadas**.

- **De onde vêm as ligações:** da base aberta da [OpenBible.info](https://www.openbible.info/labs/cross-references/), que parte do *Treasury of Scripture Knowledge* (domínio público), com pontuação dada pela comunidade. A licença é **CC BY**, e o crédito aparece no painel. O app guarda só as ligações com pontuação 3 ou mais, no máximo 15 por versículo, conferidas uma a uma com a BPM: cerca de 103 mil ligações em 24 mil versículos. A base diz só quais versículos se ligam; **o texto mostrado é sempre o da BPM**.
- **No leitor:** o elo só aparece nos versículos que têm ligação. Na primeira vez, uma dica "NOVO" aponta o elo (uma vez por aparelho). No modo conversa, o elo fica na barra de ações do versículo. Buscas, temas e favoritos não têm elo.
- **Painel:** o versículo, quantas passagens se ligam a ele, filtros **Todas / Antigo Testamento / Novo Testamento** (com a contagem de cada um), as 6 mais fortes com o começo do texto e **Ver mais**. Um trecho mostra o primeiro versículo e quantos versículos tem ("João 1:1–3 · 3 versículos"). No celular o painel sobe de baixo; fecha no ×, no Esc ou tocando fora.
- **Abrir uma ligação:** o capítulo abre no versículo, com o trecho destacado e a etiqueta "Ligado a Gênesis 1:1". No título do capítulo aparece a barra **Voltar para Gênesis 1:1**, com **Lista** (volta ao painel), **Ligação 1 de 15** e **Próxima: Isaías 45:18**. O × fecha a barra e fica no capítulo.
- **No estudo:** o botão **Estudar … a fundo** do painel abre o versículo a fundo. A lista de passagens ligadas vai junto, com o texto da BPM, e a IA escolhe nela as **Ligações na Bíblia** (uma de fora só com certeza absoluta). No cartão, cada referência abre a passagem no leitor (com a mesma barra de volta), e um selo diz "Escolhidas entre as 15 passagens ligadas" ou, se a IA usou alguma de fora, "Com apoio das 15 passagens ligadas".
- **Sem internet:** os arquivos das ligações (`data/referencias/`, um por livro, 1,6 MB ao todo) não entram na instalação; cada livro fica guardado no aparelho na primeira vez que é aberto e depois funciona sem internet.
- **Atualizar as ligações:** baixe a base da OpenBible.info e rode `node tools\gerar-referencias.mjs caminho\para\cross_references.txt`. Os passos estão em [data/referencias/LEIA-ME.md](data/referencias/LEIA-ME.md). O teste confere cada ligação com a BPM.

## Wikipédia no versículo a fundo

No estudo de um versículo, o app busca na Wikipédia em português resumos de até 3 artigos sobre os lugares, povos, reis e costumes do versículo e os manda junto no pedido ao Gemini. Vale para o ✦ do versículo, para os favoritos e para o versículo do dia. O estudo do capítulo e o "Pergunte sobre o capítulo" ainda não usam a Wikipédia.

- **Para que serve:** só fatos do mundo do texto (onde fica Jope, quem eram os samaritanos, quanto valia um denário). O sentido do versículo continua vindo da Bíblia. O pedido manda a IA contar com as próprias palavras, não copiar e apresentar com respeito o que for debate.
- **Quais artigos vão:** os do próprio versículo. Só quando ele não tem nenhum entra o artigo do livro; se houver só um, completa com uma pessoa do versículo ou com um nome do trecho ao redor, até 2.
- **Tamanho e tom:** o pedido manda usar um ou dois fatos, no lugar de frases genéricas, para a explicação não crescer nem ficar com cara de enciclopédia.
- **Como o artigo é escolhido:** por uma lista feita à mão (`src/wiki-topics.mjs`), que separa homônimos pela passagem (os três Herodes, José do Egito e José de Nazaré). Página que não existe, de desambiguação ou que não fala do mundo da Bíblia é descartada.
- **Na tela:** no fim do estudo, **Artigos da Wikipédia consultados**, com os links e a licença CC BY-SA 4.0.
- **Sem resposta:** sem internet, com a Wikipédia fora do ar ou depois de 4 segundos, o estudo sai sem ela, com o mesmo pedido de antes, palavra por palavra.
- **Custo:** nenhum. O pedido sai do aparelho da pessoa, um por estudo, sem chave e sem passar pela Cloudflare. Os resumos ficam guardados no aparelho por 30 dias.
- **Conferir a lista:** com internet, `node tools\conferir-wikipedia.mjs` mostra o artigo de cada nome e quais ficaram sem artigo.

## Notas e pedaços do versículo a fundo

- **Notas prontas:** quando o versículo tem uma palavra de peso (ungido, aliança, amor leal, Seol, alma, carne, vaidade...) ou é um dos trechos conhecidos da lista ("nada me faltará", os três dias de Nínive), o app manda à IA uma explicação já conferida. No máximo uma por versículo; cerca de 1.100 versículos têm, em cada versão. As listas ficam em `src/bpm-notes.mjs`.
- **Leituras das igrejas protestantes:** em 134 versículos em que elas divergem (batismo, ceia, línguas, fim dos tempos, papel da mulher...) ou que são muito usados fora do sentido ("não julguem", "tudo o que pedirem"), a nota traz as leituras lado a lado e o que elas têm em comum, sem dizer qual é a certa. Ficam em `src/reading-notes.mjs`.
- **Na versão lida ou só na BPM:** se a palavra está no texto da pessoa, a nota explica a palavra. Se a tradução a deixou de fora (a ONBV diz "o homem escolhido por Deus" onde a BPM guarda "ungido", em Isaías 45:1), a nota conta isso. Fora esse caso, a IA não compara traduções.
- **Numeração diferente:** em poucos lugares (1 Reis 22:44–53) o mesmo número é outro texto. O app percebe pelas palavras e deixa a BPM de lado.
- **Pedaços do "Frase por frase":** quem corta o versículo é o app (`src/verse-pieces.mjs`), pela pontuação e pelo tamanho, e a IA só explica cada pedaço. Assim nenhum começo é pulado e nenhuma frase é picada demais.
- **Ligações sem repetição:** passagem já citada no "Frase por frase" não aparece de novo nas "Ligações na Bíblia".

## Mini pregação

Na janela do **versículo a fundo**, a linha **Ajustar** troca o estudo por uma mini pregação em texto corrido, para falar em voz alta. Ela vem fechada em "Estudo pessoal, tamanho padrão": quem não mexe recebe o estudo de sempre, com o mesmo pedido à IA.

- **Culto:** Culto de domingo, Ensino, Jovens, Oração, Célula, Evangelístico, Família e Crianças. Cada um muda para quem se fala, o tom e o jeito de terminar (Oração termina orando; Célula, com quatro perguntas; Evangelístico, com um convite e uma oração).
- **Minutos:** 5, 10, 15, 20 ou 30, a 110 palavras por minuto de fala, já com as pausas de quem prega (numa conversa são umas 130).
- **Escrita de uma vez, com uma voz só:** o app faz um pedido para o plano, um para conferir o plano com a Bíblia e um para o texto inteiro, da abertura ao fim (dois nas de 15 e 20 minutos, três na de 30). A IA que escreve sabe o que o app vai ler em cada ponto e continua dali. Se nenhum dos modelos melhores responde, o modelo de sempre, que se perde com pedido grande, escreve um passo por pedido (a abertura, a verdade do versículo, a vida de hoje, o que se guarda por dentro, o fim), e cada pedido só leva o que aquele passo usa.
- **A parte da Bíblia é lida da Bíblia:** o versículo, o que vem antes ou depois e a passagem que desfaz um engano saem com o texto da versão aberta, frase inteira, e não contados pela IA. Ela só escolhe quais versículos ler, entre os cinco anteriores e os três seguintes, e pode responder "nenhum". Na tela, uma barra ao lado mostra onde cada leitura começa e termina.
- **Na ordem da Bíblia:** o versículo de antes é lido antes ("Pouco antes, está escrito: ..."), depois vem o da pregação e, por fim, o seguinte. Em seguida, a pregação diz em uma frase o que um tem a ver com o outro. Até 10 minutos, o app lê só um versículo em volta do escolhido, porque três trechos seguidos cansam quem ouve; o Ensino de 10 minutos e as pregações mais compridas podem ler os dois.
- **Quem fala:** o app já sabe quando é Jesus (pela marcação do texto) e com quem ele fala nos discursos mais longos, quem fala em cada capítulo de Jó, de quem é cada salmo, quando o título dele diz ("Este é um salmo de Davi, de quando ele fugia do próprio filho, Absalão"), e quem escreveu cada carta, para quem e em que situação ("Da prisão, Paulo escreve à igreja de Filipos"). Fica em `src/voices.mjs`, conferido com o texto da Bíblia pelos testes. Nos outros versículos, a IA diz, e a conferência revisa.
- **Wikipédia:** os artigos dos lugares, povos e costumes do versículo ajudam na explicação. O artigo do próprio livro, que fala de autoria e data, só vai no estudo: numa pregação, ele foi parar na abertura.
- **O engano:** depois da verdade, a pregação traz uma conclusão errada que alguém poderia tirar do versículo e lê a passagem que a desfaz: "Mesmo sabendo disso, às vezes a gente pensa: “...” Só que a Bíblia também diz, em João 3:18: “...”". São quatro jeitos de fazer essa ponte (`MISTAKE_LEADS`, em `src/sermon.mjs`), escolhidos pelo versículo e pelo culto, para não ser a mesma frase em todas. Nenhum diz que o pensamento nasceu do que acabou de ser falado, e por isso servem para qualquer um. As pregações guardadas com uma ponte antiga aparecem com a de agora. Sem passagem que exista, o engano não é dito. Nos versículos que as igrejas protestantes leem de jeitos diferentes, essa parte não aparece.
- **A mensagem em uma frase:** o plano traz duas, e o app fica com a que não repete o versículo ao pé da letra, não dá uma ordem e não promete garantia. Também perde a que fala de "ninguém" ou de "todos" quando o versículo põe uma condição, como crer, e a que é comprida demais para guardar de cabeça (o pedido é de até 14 palavras). No empate, fica a que fala de Deus (nos ditados de Provérbios, que são conselho para a vida, a primeira).
- **Para qualquer versículo:** o pedido muda sozinho. O primeiro versículo do capítulo não tem "antes", o último não tem "depois", e um ditado de Provérbios não tem história em volta. Promessa feita a todos os que creem pode ser dita a quem ouve; a que foi feita a um povo daquele tempo, não. O versículo que compara gente com bicho ("porcos", "raça de víboras") leva um cuidado: a comparação é com a atitude, e ninguém é chamado assim.
- **Conferência do plano:** outro pedido, feito a outro modelo, confere se o engano é mesmo engano, se a passagem responde a ele, se os versículos lidos em volta se entendem sozinhos, se a mensagem não contraria a Bíblia, se o convite nasce deste versículo e, seguido ao pé da letra, não contraria outro lugar da Bíblia, e se o título não promete demais. O app busca na Bíblia do aparelho o texto das passagens que o plano cita e manda junto. A que não existe não entra.
- **Modelos da IA:** a pregação usa os melhores do nível gratuito, do preferido ao reserva: `gemini-helium`, `gemini-3.8-flash`, `gemini-3.6-flash` e `gemini-4-hydrogen` (a ordem muda um pouco para o plano, a conferência e o texto). Se um demora mais de 40 segundos ou falha, o seguinte começa também, e vale quem responder primeiro. Por último entra o `gemini-3.5-flash-lite`, um passo por vez, e a pregação não para. As listas ficam em `src/sermon-models.mjs`. **Se um dia você ativar o faturamento no projeto do Google, esses modelos passam a ser cobrados:** deixe as três listas vazias para usar só o de sempre. O estudo do versículo e as perguntas continuam só no de sempre.
- **Cota:** até 10 minutos são 3 pedidos; 15 e 20 minutos, 4; 30 minutos, 5. Quando a fala precisa ser refeita, é mais um pedido para cada parte do texto. Cada modelo melhor tem cerca de 20 pedidos por dia (o número atual aparece no AI Studio; o do `gemini-helium` o Google não publica), contados em separado e somados entre todas as pessoas que usam o site: dá para umas 12 a 15 pregações de até 10 minutos por dia, contando os pedidos que se perdem. Depois disso, elas saem do modelo de sempre, com 6 a 11 pedidos cada uma. Se a cota por minuto encher, o app espera 30 segundos e continua sozinho (até duas vezes).
- **Jeito de falar:** a pregação conversa com quem ouve, com "você" e "a gente", do começo ao fim. O pedido não tem regra de frase (tamanho, por onde começar, que palavra ligar), porque cada uma virou um vício novo nos testes. Ele diz com quem se fala e mostra dois exemplos curtos de alguém conversando sobre um assunto qualquer.
- **Perguntas:** umas três em 5 minutos e quatro em 10, espalhadas, e alguma respondida na hora.
- **O app mede a fala:** quando o texto volta, ele conta quantas frases saíram picotadas, quantas começam igual, quantas falam com quem ouve e quantas são perguntas (`measureSpeech`, em `src/sermon-speech.mjs`). Se soar mal, a tela mostra "Acertando o jeito de falar..." e o app pede uma vez só que o texto seja dito de outro jeito, com as mesmas ideias. A nova versão só entra se ficar melhor e não trouxer passagem da Bíblia que não estava lá.
- **O que o app conserta sozinho:** junta à frase de antes o "Porque..." solto, tira o excesso de "Então," e "Por isso," do começo das frases, quando há demais, troca palavra de livro por palavra de conversa ("semblante" vira "rosto"), põe aspas nas palavras do versículo que vieram soltas numa frase, diz "Salmo 23" no lugar de "Salmos, capítulo 23" e junta os parágrafos de uma frase só.
- **Parágrafos curtos:** às vezes a IA devolve cada parte num bloco só. O app quebra o que passa de 110 palavras onde o assunto muda, sem trocar nenhuma palavra e sem separar a pergunta da resposta, abre um parágrafo em cada situação nova ("No saguão do hospital, você...") e deixa a oração do fim num parágrafo só dela. As pregações que já estavam guardadas também aparecem assim.
- **Tamanho e repetição:** o app conta o que já saiu, tira a frase que repete outra, a não ser que a seguinte dependa dela ("Ele continua ao seu lado"), e deixa a mensagem ser dita uma vez no meio e mais uma no fim. Passo a passo, também pede um pouco mais quando um trecho vem curto e diz à IA quais palavras e quais começos de frase já cansaram. Se a IA escrever pouco, a pregação sai um pouco mais curta, em vez de cheia de repetição.
- **A pessoa da abertura:** a cena de hoje só abre e fecha a pregação, em poucas frases. O meio não tem personagem: passa por duas ou três situações da vida de quem ouve, escritas com "você", e diz o que a verdade do versículo muda em cada uma. Quando a história do personagem ocupava o meio também, quase metade da pregação era contada de longe.
- **O sentimento:** o plano escolhe um sentimento comum e difícil, desses que a gente costuma guardar, e a pregação responde a ele com a verdade do versículo, sem dizer que ele vai passar.
- **Sem garantia:** a frase que diz que o medo, a dor ou o peso de quem ouve vai passar não entra. A Bíblia não promete isso, e quem continua com medo depois da pregação acaba achando que a culpa é da sua fé.
- **Cuidado com quem sofre em casa:** nas cenas, ninguém tem medo de outra pessoa da casa, e o convite nunca pede a quem tem medo que acalme alguém, se cale ou volte para quem machuca.
- **Ver o que aconteceu, no computador:** a janela do servidor mostra qual modelo escreveu cada pedido, quanto demorou e por que os outros ficaram para trás. A linha "fala das partes 1 a 5 refeita (picotada, longe de quem ouve)" é o pedido para dizer o texto de outro jeito, com o que soou mal na primeira vez. `$env:VER_PLANO="1"` antes de `node --env-file=.env server.mjs` mostra também o plano e a conferência. `$env:MODELO_PREGACAO="gemini-3.6-flash"` usa um modelo só, sem trocar, para comparar. Valem só nesta janela do PowerShell; o site publicado não muda.
- **Se parar no meio:** o que já saiu continua na tela, e **Continuar a pregação** segue dali. O rascunho vale até fechar ou recarregar o app.
- **Tempo mostrado:** é o do texto que saiu de verdade. Se ficar bem menor que o pedido, a tela avisa.
- **Depois de pronta:** fica guardada na aba **Estudos**, ao lado do estudo do versículo (uma por versículo, versão, culto e minutos), com **Enviar** e **Copiar texto**.

Para mudar um tipo de culto ou criar outro, edite `SERMON_KINDS` em `src/sermon.mjs`. O pedido à IA fica em `src/sermon-prompt.mjs`. Evite lista de exemplos nos dois: a IA copia a lista na pregação.

## Estudos guardados

Cada **versículo a fundo** pronto fica guardado sozinho no aparelho. Não há botão de salvar.

- **Abrir de novo:** toque no ✦ do mesmo versículo ou no cartão da aba **Estudos**, na página Favoritos. Abre na hora, sem internet e sem gastar a cota do Gemini.
- **Gerar uma explicação nova:** volta ao formulário, porque cada envio ao Google pede autorização. A explicação guardada só é trocada quando a nova fica pronta; se der erro ou a pessoa desistir, a antiga continua.
- **Enviar:** só o resumo (versículo, Sentido e Para hoje), o estudo inteiro ou uma imagem com o versículo e o Para hoje. Abre o menu do aparelho (WhatsApp e outros). Sem esse menu, copia o texto ou baixa a imagem. Todo texto leva a versão da Bíblia, o aviso de que a explicação é da IA e um link que abre o app no versículo (`?versiculo=JON.3.3`). Anotações nunca vão junto.
- **Lista:** procura por palavras sem acento, na referência, no versículo e na explicação. A lixeira apaga, com "Desfazer" até sair da aba.
- **Onde fica:** no IndexedDB (banco `biblia-viva`, tabela `estado`, chave `estudos`), até 100 estudos, um por versículo e versão; os mais antigos saem primeiro. Não vai no backup, na troca de aparelho nem na cópia na nuvem. Limpar os dados do navegador apaga os estudos.
- **Fora disso:** o estudo do capítulo não é guardado. No modo simples, a aba some e os estudos continuam no aparelho.

## Compartilhar versículos

O botão **↗** (ou **Compartilhar**) de um versículo abre uma janela com a imagem pronta e o texto. Quem quer mandar um versículo só não faz mais nada: escolhe **Enviar imagem** ou **Compartilhar texto**. Os botões ficam sempre à vista, embaixo.

- **Juntar mais versículos:** no alto da janela há uma fila com os números do capítulo. Tocar num número junta aquele versículo; tocar de novo tira. A referência, a imagem e o texto mudam na hora ("João 3:16-18"). Vale para qualquer versículo do mesmo capítulo, também os que vêm antes.
- **Pular versículos:** com o 16 e o 20, vão só esses dois ("João 3:16, 20"), e aparece o botão **Completar do 16 ao 20**.
- **Números:** com mais de um versículo, cada um leva o número pequeno na frente, na imagem e no texto (no texto, um por linha). Um versículo sozinho sai sem número, como sempre.
- **Trecho comprido:** passando de uns cinco ou seis versículos (640 letras), a janela sugere mandar como texto; **Ver como imagem** continua ali. Acima de 5.000 letras, só texto.
- **Aspas:** se a fala começa antes do trecho ou continua depois dele, as aspas são abertas e fechadas. Nenhuma palavra muda.
- **Onde vale:** na leitura (texto, conversa e modo simples), na busca, nos temas, nos favoritos, nos marcados, no versículo do dia, na palavra do dia e nos versículos das emoções. O texto é o da versão do versículo, e o nome dela sai no fim. Se o capítulo não abrir (sem internet, numa versão que não está no aparelho), a fila não aparece e o versículo sai como antes.
- **Foto:** a opção de pôr uma foto no cartão fica logo abaixo da imagem e continua valendo quando os versículos mudam.
- **Teclado e leitor de tela:** a fila é uma parada só do Tab; as setas andam entre os números, Home e End vão às pontas e espaço ou Enter juntam ou tiram.
- **Por dentro:** as contas ficam em `src/share-verses.mjs`; o texto, em `formatVerseForSharing` (`src/bible-core.mjs`); a imagem, em `src/share-card.mjs`. Tudo roda no aparelho.

## Marca-texto

Cada versículo tem um botão de **caneta** (depois do coração). Ele abre uma paleta com cinco cores: **amarelo, verde, azul, rosa e lilás**. O texto marcado fica com fundo de caneta, no modo texto e nos balões do modo conversa, e o botão fica da cor escolhida.

- **Trocar ou tirar:** abra a paleta de novo e toque em outra cor. Para tirar, toque em "Tirar a cor" ou na cor atual (ela aparece com um anel e ✓).
- **Onde funciona:** no leitor, na busca da Bíblia inteira, nos temas e na barra de ações do modo conversa. Favoritos marcados aparecem com a cor.
- **Lista "Marcados":** na página Favoritos, aba **Marcados**. Ela tem filtro por cor (só as cores usadas, com quantos versículos cada uma tem) e ordem **Mais recentes** ou **Ordem da Bíblia**. Versículos vizinhos do mesmo capítulo e da mesma cor viram um cartão só ("João 3:16-17"). Cada cartão tem **Trocar cor**, **Compartilhar** (o trecho inteiro, já escolhido na fila de números) e **Tirar a marca**, e a referência abre o versículo no leitor. Aparecem 40 cartões de cada vez, com "Mostrar mais".
- **Teclado e leitor de tela:** ao abrir a paleta, o foco vai para a cor atual. As setas andam entre as cores e Esc fecha e devolve o foco ao botão. A mudança é avisada só para leitores de tela ("João 3:16 marcado de amarelo"), sem aviso amarelo no topo.
- **Onde fica guardado:** junto com favoritos e anotações (chave `biblia-viva:data`, campo `highlights`), com o texto do versículo, para a lista abrir sem carregar o capítulo. Vai no backup. Importar um backup antigo, sem marcas, mantém as marcas atuais. Um backup com uma marca inválida é recusado inteiro, sem mudar nada.

## Modo simples

Para quem quer só o essencial (pais, avós, quem não se dá bem com tecnologia). Liga na chave **Modo simples** do painel "Aa" (onde a pessoa vai aumentar a letra) ou no botão **Usar o modo simples** do rodapé. O rodapé também mostra **Sair do modo simples**.

- **Fica:** ler, ouvir, buscar, favoritar e marcar, além do momento de hoje e do versículo do dia (Ler capítulo, Favoritar e Compartilhar), dos planos de leitura, dos temas, da notificação e do modo noturno.
- **Some:** a IA (estudo do capítulo e do versículo, "Pergunte enquanto lê", "Estudar com IA"), o modo conversa (o capítulo fica em texto), as passagens ligadas (o app nem baixa os arquivos delas), a ofensiva e o aviso dela, o Mapa da leitura e o "Como você está hoje?".
- **Versículos:** a linha fica limpa, como num livro. Tocar no versículo abre três botões grandes, com nome escrito: **Favoritar**, **Marcar** e **Compartilhar**. Pelo teclado, o número do versículo é um botão que abre e fecha. Uma dica no leitor explica o toque. Selecionar um trecho para copiar não abre os botões.
- **Maior:** menus, busca, seletores de livro e capítulo, setas, "Ouvir" e botões ficam maiores. O tamanho do texto continua no "Aa".
- **Nada é apagado:** favoritos, marcas, anotações, plano e ofensiva continuam guardados. Ao desligar, tudo volta como estava, inclusive a escolha "Conversa".
- **Por dentro:** a escolha fica salva (chave `biblia-viva:simple-mode`, `on`/`off`) e é aplicada por `src/theme-boot.js` antes do CSS (atributo `data-simple="on"` no `<html>`), então a tela não pisca. O CSS esconde o que tem `data-advanced` no HTML (ou a classe `is-advanced`, nos elementos criados pelo app). Outras abas acompanham a mudança. Regras em `src/simple-mode.mjs`.

## Versões da Bíblia

Além da BPM, o leitor tem mais três versões, todas de domínio público ou com licença aberta:

| Versão | Sigla | Linguagem | Licença |
|---|---|---|---|
| Bíblia Portuguesa Mundial (padrão) | BPM | português de hoje | domínio público |
| Biblica® Open Nova Bíblia Viva | ONBV | bem atual e fácil, frases curtas | CC BY-SA 4.0 |
| Bíblia Livre | BLIVRE | Almeida atualizada, linguagem clássica | CC BY 3.0 BR |
| Almeida Revista e Corrigida de 1911 | ARC1911 | grafia da época (“aquelle”, “creou”) | domínio público |

- **Onde trocar:** tocando na linha acima do título do capítulo ("BÍBLIA PORTUGUESA MUNDIAL · BPM ⌄") ou em **Versão da Bíblia**, no painel "Aa". A janela mostra o resumo de cada versão, a licença e se ela já está guardada no aparelho ou quanto baixa na primeira vez (cerca de 1,2 a 1,4 MB).
- **O que muda:** o capítulo (no mesmo ponto da leitura), a busca por palavra e por referência, o "Ouvir", o estudo e as perguntas com IA (o pedido diz em que tradução está o texto) e o texto das passagens ligadas. A escolha fica salva (`biblia-viva:versao`), vai no backup e na troca de aparelho, e outras abas acompanham.
- **O que não muda:** favoritos, marcas e anotações continuam valendo em qualquer versão (a chave é o versículo). Quem favorita ou marca lendo outra versão guarda o texto daquela versão, com a sigla ao lado da referência na lista, e o compartilhamento sai com o nome dela. O versículo do dia, os temas, as emoções e a notificação continuam na BPM. O modo conversa só existe na BPM, que é a única que marca as falas de Jesus; nas outras, o capítulo fica em texto.
- **Créditos:** o fim de cada capítulo mostra o crédito completo da versão aberta, com o link da licença (as licenças abertas pedem). O texto compartilhado termina com o nome da versão (e a licença, na ONBV).
- **Sem internet:** cada versão é guardada pelo service worker quando a pessoa a escolhe (a de 1911, também na primeira busca por uma frase que não está no texto). Sem internet, uma versão já guardada abre normalmente; uma que nunca foi aberta avisa e o app continua na versão de antes.
- **Por que não ARA, ARC (atual), NAA, NTLH, NVI, NVT ou ACF:** essas têm direitos das editoras (Sociedade Bíblica do Brasil, Biblica, Mundo Cristão, SBTB) e só podem entrar no app com autorização por escrito.
- **Por dentro:** catálogo, créditos e leitura dos arquivos em `src/bible-versions.mjs`; textos em `data/versoes/<ID>.json`, gerados por `tools/gerar-versoes.mjs` a partir do projeto open-bibles (o mesmo da BPM, no mesmo commit). Proveniência, licenças e o que foi adaptado: [data/versoes/README.md](data/versoes/README.md).

## Palavras difíceis e medidas

Palavras que muita gente não entende (côvado, siclo, fariseu, éfode, propiciatório...) aparecem com um **sublinhado pontilhado leve** no texto. Tocar na palavra abre uma explicação curta, em linguagem simples.

- **Medidas convertidas:** côvado, palmo, estádio, milha, efa, ômer, bato, siclo, talento, denário, dracma e outras mostram quanto seriam hoje ("Cerca de 45 cm") e fazem a conta do versículo tocado: em Gênesis 6:15, "trezentos côvados ≈ 135 m", "cinquenta côvados ≈ 22,5 m" e "trinta côvados ≈ 13,5 m". O app lê números por extenso e em algarismos, inclusive "dois côvados e meio", "meio homer", "duas ou três metretas" e a grafia de 1911 ("cincoenta", "d’um"). Moedas viram dias de trabalho ("dez mil talentos ≈ 60 milhões de dias de trabalho, uns 200 mil anos"); horas e vigílias viram o horário de hoje ("hora nona: por volta das 3h da tarde").
- **Sem poluir a leitura:** cada palavra é sublinhada só na primeira vez do capítulo. Uma medida volta a ser sublinhada num versículo seguinte só quando ele traz uma conta nova.
- **Explicação:** o grupo (medida, pessoas, culto, palavras da fé...), o que quer dizer, quanto seria hoje, as contas do versículo, uma nota quando precisa, **Veja também** (palavras ligadas), **Ler** (um versículo sobre o assunto) e **Procurar na Bíblia** (a busca do leitor, na versão aberta, com a forma da palavra que existe nela).
- **Lista completa:** no painel "Aa", **Palavras difíceis** › **Ver a lista completa**. São 134 palavras em oito grupos (Comprimento, Volume, Peso e dinheiro, Horas e festas, Culto e templo, Pessoas e grupos, Palavras da fé, Vida e costumes), com procura sem acentos e pela grafia antiga.
- **Onde aparece:** no capítulo, no modo texto e no modo conversa, nas quatro versões e no modo simples. Não aparece nos resultados da busca, nos temas e nos favoritos. Tocar na palavra não abre as ações do versículo; selecionar um trecho para copiar continua funcionando.
- **Desligar:** chave **Palavras difíceis** no painel "Aa" (ligada por padrão). A escolha fica salva (`biblia-viva:palavras`, `on`/`off`), vai no backup e na troca de aparelho, e outras abas acompanham.
- **Cuidado com o sentido:** cada palavra tem regras para não errar. "Bato" só é medida com quantidade (não "estou à porta e bato"); "coro", "mina" e "geras" também; "Efa", "Gômer" e "Sela" com maiúscula são nomes; "ômer" é a porção de maná em Êxodo 16 e o hômer em Levítico 27 e Ezequiel 45 (algumas versões usam a mesma palavra); "palmo" que traduz a largura da mão vira 7,5 cm; o talento é peso no Antigo Testamento e no Apocalipse, e dinheiro nas parábolas. Os testes conferem essas regras nas quatro versões.
- **Valores aproximados:** as medidas mudavam com a época e o lugar; a explicação avisa. Os valores seguem os usados em dicionários e tabelas bíblicas (côvado de 45 cm, siclo de 11,4 g, efa de 22 litros, denário como um dia de trabalho).
- **Por dentro:** textos e regras de cada palavra em `src/glossary-data.mjs`; leitura dos números, conversões, escolha do que sublinhar e procura em `src/glossary.mjs`. Testes: `test/glossario.test.mjs`.

## Introdução de cada livro ("Sobre o livro")

Antes de ler um livro, a pessoa vê do que ele trata, quem escreveu e em que situação. São 66 introduções curtas (cerca de 2 minutos de leitura cada), escritas para o app, sem IA e sem servidor. Funcionam sem internet.

- **Onde aparece:** botão **Sobre o livro** na barra do leitor (em qualquer capítulo), cartão "Antes de ler …" no alto do capítulo 1 e **Sobre este livro** na janela do livro, no Mapa da leitura. Continua no modo simples, com letras maiores.
- **O que mostra:** o livro numa frase; número de capítulos, tempo de leitura e quantos a pessoa já leu; do que trata; quem escreveu, quando e para quem; o que estava acontecendo; como o livro está dividido, com "Você está aqui" (tocar numa parte abre o começo dela); três versículos para guardar, no texto da versão escolhida; uma dica de leitura; e como o livro se liga ao restante da Bíblia. No fim, os livros vizinhos.
- **Referências:** tocar numa referência do texto ("Romanos 5:12-19") mostra os versículos ali mesmo, sem sair da introdução, com um botão para abrir no leitor.
- **Cuidado com o conteúdo:** o texto separa o que o próprio livro diz, o que é tradição e onde os estudiosos discordam (autoria e datas), e não toma partido em pontos em que as igrejas divergem.
- **Editar um texto:** abra `data/introducoes.json`, mude o texto do livro e rode `node --test test\introducoes.test.mjs`. O teste avisa se uma referência não existe em alguma das quatro versões, se a divisão deixou um pedaço do livro de fora ou se uma aspa ficou sem par.
- **Por dentro:** textos em `data/introducoes.json` (cerca de 120 KB, uns 40 KB na transferência); regras, com a explicação de cada campo, em `src/book-intros.mjs`; tela no bloco "Introdução de cada livro" de `src/app.mjs`.

## Trocar de aparelho

Leva tudo de um aparelho para outro (celular novo, computador) com um código de 8 letras e números, sem conta e sem arquivo. Fica no rodapé, no botão **Trocar de aparelho**, e aparece quando o servidor de notificações está ligado (`workerUrl` em `src/notify-config.mjs`).

- **No aparelho antigo:** "Este é o aparelho antigo" mostra a lista do que vai e o botão **Gerar código**. O código aparece grande (`K7MP-9QX2`), com **Copiar**, a contagem de 15 minutos e "Esperando o outro aparelho…". Quando o novo recebe, a tela muda para "Pronto! O outro aparelho recebeu seus dados" (tudo continua no antigo também). Também há **Gerar outro código** e **Cancelar este código**. Fechar a janela não cancela: ao abrir de novo (até recarregando a página), o mesmo código volta com o tempo que sobra.
- **No aparelho novo:** "Este é o aparelho novo" pede o código. Traços, espaços e minúsculas não importam; letras que se confundem (0, O, 1, I, L) não existem no código, e o app avisa se forem digitadas. Antes de aplicar, mostra o que chegou ("12 favoritos, 3 versículos marcados, Plano “Salmos em 30 dias”…") e, se este aparelho já tiver dados, avisa que eles serão substituídos. Depois de aplicar, a página recarrega e mostra "Pronto! Seus dados chegaram do outro aparelho".
- **O que vai:** favoritos, marcas, anotações, planos de leitura, grupo de leitura, ofensiva, capítulos lidos, devocionais lidos e guardados, a direção escolhida, o ponto onde a pessoa parou e as preferências (tema, tamanho da letra, modo simples, texto ou conversa, voz e velocidade do "Ouvir", versão da Bíblia, palavras difíceis ligadas ou não). A notificação diária precisa ser ligada de novo no aparelho novo (a permissão é de cada aparelho); o aviso de "Pronto!" lembra o horário que estava escolhido.
- **Outra chance:** um código errado mostra "Não encontramos esse código" e deixa tentar de novo. Se o código vencer ou já tiver sido usado, é só tocar em **Gerar outro código** no aparelho antigo. Depois de 10 códigos errados (ou 10 códigos gerados) em 15 minutos, o servidor pede para esperar alguns minutos.
- **Segurança e privacidade:** os dados são embaralhados no aparelho antigo (AES-GCM, chave tirada do código com PBKDF2, 200 mil voltas) e só são desembaralhados no novo. O código nunca vai para o servidor; ele recebe só os dados embaralhados e um identificador que não deixa voltar ao código. Os dados saem do servidor assim que o aparelho novo busca (o código só serve uma vez). Se ninguém buscar, o código vence em 15 minutos e é apagado na limpeza seguinte. Detalhes em [notificacoes/README.md](notificacoes/README.md#trocar-de-aparelho-mesmo-banco-d1).
- **Por dentro:** a troca usa o mesmo formato do **Exportar backup** (`createBackup`/`validateBackup` em `src/bible-core.mjs`), que agora também leva a ofensiva, os capítulos lidos, os devocionais e as preferências (`src/preferences.mjs`). Código, chave, embaralhamento e chamadas ao servidor ficam em `src/device-transfer.mjs`; as regras que o app e o Worker dividem (tempo, alfabeto, tamanhos) em `src/transfer-rules.mjs`; o servidor em `notificacoes/src/transfer.mjs` e `notificacoes/migrations/0002_trocas.sql`. O aparelho antigo guarda o código em andamento em `biblia-viva:troca-v1` (com o "token" do aparelho) até ele ser usado, vencer ou ser cancelado.

## Proteger meus dados (cópia na nuvem)

Favoritos, anotações e o resto ficam no navegador. Se a pessoa limpar os dados de navegação, apagar o app ou trocar de celular sem fazer a troca, tudo some. A cópia na nuvem resolve isso sem conta, e-mail ou senha: o app guarda uma cópia **trancada** no servidor do projeto e a atualiza sozinho. Fica no rodapé, no botão **Proteger meus dados** (com a proteção ligada, **✓ Dados protegidos**), e aparece quando o servidor está ligado (`workerUrl` em `src/notify-config.mjs`) e o banco das cópias foi criado ([notificacoes/README.md](notificacoes/README.md#proteger-meus-dados-banco-d1-separado)).

- **Proteger com a digital ou o rosto:** cria uma chave de acesso (passkey) "Bíblia Viva" no gerenciador de senhas do aparelho (Google, iCloud, Samsung…). Nada para anotar. Num celular novo, basta entrar na mesma conta Google ou iCloud. Usa a extensão PRF do WebAuthn: a chave devolve um segredo que só existe nela. Em aparelhos ou gerenciadores sem PRF, o app avisa e oferece o código.
- **Proteger com um código:** o app mostra um código de 16 letras e números (`K7MP-9QX2-ABCD-EFG3`), com **Copiar**. A proteção só liga depois de marcar "Anotei o código em lugar seguro". O código fica guardado neste aparelho para **Ver o código de recuperação** depois. Um símbolo de conferência pega letra trocada antes de ir ao servidor.
- **Recuperar:** quando o app está vazio (navegador limpo, celular novo), aparece no topo "Já usava a Bíblia Viva? **Recuperar**". Também dá pelo rodapé: **Proteger meus dados** → **Recuperar meus dados**, com a digital ou o rosto ou com o código. O app mostra o que tem na cópia antes de trazer. Num aparelho que já tem dados, junta os dois (nada se perde) e a proteção continua ligada nele.
- **Atualização sozinha:** o app manda a cópia quando algo mudou, ao esconder ou fechar o app, de 10 em 10 minutos com o app aberto, quando a internet volta e em **Copiar agora**. Sem mudança, não fala com o servidor. Um aparelho vazio nunca grava por cima da nuvem sozinho.
- **Dois aparelhos com a mesma proteção:** se os dois mudarem, o servidor recusa a gravação de quem não viu a última versão; o app traz a outra, junta as duas e grava de novo. Junção: favoritos, anotações, marcas, capítulos lidos, devocionais e dias da ofensiva somam; no mesmo item vale o do aparelho; anotações diferentes no mesmo versículo ficam as duas; planos, o mexido por último. A mudança de outro aparelho só é aplicada ao abrir ou voltar ao app (recarrega com aviso), nunca no meio da leitura, com uma janela aberta ou com texto sendo digitado. Ao abrir, o app confere a nuvem no máximo a cada 6 horas.
- **Parar de proteger:** apaga a cópia do servidor na hora (os dados continuam no aparelho). Os outros aparelhos com a mesma proteção ficam sabendo na próxima conferência e desligam com aviso.
- **2 anos sem uso:** a cópia é apagada se ninguém abrir o app em nenhum aparelho por 2 anos (o aviso aparece antes de ligar). Abrir o app conta como uso: ele avisa o servidor no máximo uma vez por mês, sem gravar dados.
- **Aviso no topo:** "Proteja seus dados" aparece para quem já tem pelo menos 5 itens guardados (favoritos, anotações, marcas e capítulos) e ainda não protegeu, depois do cartão de instalar sair; "Agora não" esconde por 30 dias.
- **Também:** com a proteção ligada (e no app instalado), o app pede ao navegador para não apagar os dados sozinho por falta de espaço (`navigator.storage.persist`). Isso não impede a pessoa de limpar; por isso a cópia.
- **Por dentro:** regras que o app e o Worker dividem em `src/cloud-rules.mjs`; código de recuperação, chaves, tranca, junção, decisões de quando copiar e chamadas ao servidor em `src/cloud-backup.mjs`; chave de acesso em `src/cloud-passkey.mjs`; o servidor em `notificacoes/src/backups.mjs` e `notificacoes/migrations-copias/0001_copias.sql`. Neste aparelho: `biblia-viva:copia` (estado), `biblia-viva:copia-aviso` ("Agora não" do cartão) e o cadeado no IndexedDB (`biblia-viva`, chave `copia-cadeado`), guardado como chave que não pode ser copiada para fora.

## Proteção contra ferramentas do desenvolvedor

O arquivo `src/devtools-guard.mjs` dificulta abrir as ferramentas do desenvolvedor no site publicado: bloqueia F12, Ctrl+Shift+I/J/C/K, Ctrl+U e Ctrl+S (e os equivalentes com Cmd no Mac), bloqueia o menu do botão direito fora dos campos de texto e usa uma armadilha com `debugger` que troca a página por um aviso se as ferramentas forem abertas. Tudo se ajusta em `devtoolsGuardConfig`, no início do arquivo.

**Não é segurança de verdade:** o código está público no GitHub e qualquer pessoa ainda pode abrir as ferramentas pelo menu do navegador, usar `view-source:`, desativar o JavaScript ou baixar os arquivos. Serve só para desencorajar curiosos; o que protege o estudo por IA é a restrição da `apiKey` e o App Check.

- **Depurar no computador:** a proteção fica desligada em `localhost` e `127.0.0.1`.
- **Depurar o site publicado:** mude `enabled` para `false`, publique, depure e volte para `true`.
- **Detecção pelo tamanho da janela** (`detectBySize`): desligada por padrão, porque zoom e barras laterais do navegador causam falso positivo e bloqueariam leitores comuns.
- **Copiar, colar, imprimir e buscar** continuam funcionando; o botão direito continua disponível nos campos de texto (anotações), para colar e usar o corretor ortográfico.

## Recursos do MVP

- Navegação pelos livros e capítulos da Bíblia, com identificação do capítulo visível durante a leitura.
- Página Hoje com uma foto que muda com o tema do dia, data e hora locais e o versículo do dia (veja "Página Hoje", acima); permite abrir o capítulo, favoritar e compartilhar. O compartilhamento diário inclui o título, a data e a hora locais de abertura no texto e em destaque no PNG.
- Busca por referência, por palavra, pelo nome de uma passagem e pela frase do jeito que a pessoa lembra, em toda a Bíblia. Depois de buscar, a tela desce até o resultado.
  - **Referência:** aceita o nome do livro como na lista (`João 3:16`), sem acento (`joao 3:16`), colado ao número (`João3:16`), com ponto ou vírgula (`João 3.16`, `João 3,16`), com ordinal ou romano (`1ª Coríntios 13`, `I Coríntios 13`), abreviado como nas Bíblias de estudo (`Jo 3:16`, `Sl 23`, `1Co 13`, `Gn 1`) ou pelo começo do nome, quando só um livro começa assim (`Apoc 21`). `Jo` é João; Jó se escreve com acento. Nos livros de um capítulo só, `Judas 5` abre o versículo 5. Aceita também do jeito que o celular escreve o que a pessoa fala (`João 3 16`, `João capítulo 3 versículo 16`, `Primeira Coríntios 13`), trechos (`Mateus 5 a 7`, `Gênesis 1:1-2:3`) e a referência no meio de outras palavras (`Porque Deus amou o mundo (João 3:16)`).
  - **Palavra:** acha a palavra inteira e o plural (`amor` acha "amor" e "amores", mas não "amorreus" nem "clamor"; `céu` acha "céus"; `homem` acha "homens"), sem diferenciar caixa ou pontuação. Várias palavras são procuradas juntas e na ordem (`amor de Deus`).
  - **Acentos:** com acento, vale só aquela forma (`irá`). Sem acento, vale a forma escrita assim, se ela existe no texto (`ira` não acha "irá"); se só existe com acento, acha a acentuada (`ceu` acha "céu").
  - **Começo de palavra:** com `*` no fim, acha todas as palavras que começam assim (`amar*` acha "amarás", "amaram"). Depois de buscar uma palavra só, o botão "Incluir palavras que começam com …" faz isso sem precisar digitar o `*`.
  - **A frase que a pessoa lembra:** quando as palavras não estão na versão aberta, o app procura os versículos mais parecidos. `tudo posso naquele que me fortalece` acha Filipenses 4:13, mostra o texto da versão aberta e, embaixo, a frase na Almeida de 1911, que é de onde vem a maior parte do que se sabe de cor. Vale com erro de digitação (`renovarao as forsas`), fora de ordem, pela metade ou com outras palavras (`a resposta calma acaba com a raiva` acha Provérbios 15:1). A tela diz o que aconteceu: "está com outras palavras", "não achei com essas palavras" ou, para um ditado como "Deus ajuda quem cedo madruga", que talvez a frase não esteja na Bíblia.
  - **Passagem pelo nome:** `filho pródigo`, `arca de Noé`, `os 10 mandamentos` e outras 280, com um cartão que abre a leitura no começo da passagem. Vale também contar a história (`homem que subiu na árvore para ver Jesus` leva a Zaqueu).
  - **Capítulo com palavras:** `Salmo 91 mil cairão` procura só naquele capítulo.
  - **Uma palavra só:** o erro de digitação é consertado (`miseriocordia`), e a tela avisa. A palavra que a Bíblia não tem, mas tem assunto conhecido (`depressão`, `desempregado`), mostra os versículos escolhidos para ele. Quem escreve que quer morrer recebe acolhimento e os versículos de consolo, em vez de versículos com essas palavras.
  - **Sem IA e sem servidor:** tudo roda no aparelho. Na primeira frase que não está no texto, o app baixa a Almeida de 1911 (cerca de 1,2 MB, uma vez; depois fica guardada). Sem internet, ou com a economia de dados do celular ligada, a busca usa o que já estiver no aparelho.
  - **Por dentro:** o caminho inteiro em `src/bible-search.mjs`; o motor em `src/verse-finder.mjs`; os nomes das passagens em `src/known-passages.mjs`. A medida é uma lista de 724 frases como as pessoas lembram (`test/fixtures/frases-lembradas.mjs`): o versículo certo vem em primeiro em 97% delas e aparece na lista em 99%.
- Resultados globais mostram livro, capítulo e versículo; exibem no máximo 50 inicialmente e permitem carregar páginas adicionais. Favoritos e anotações continuam disponíveis em cada resultado.
- Explora 17 temas bíblicos e reúne, sem duplicatas, todos os versos que correspondem às palavras e expressões relacionadas no corpus BPM local; resultados grandes podem ser percorridos em páginas.
- No tema Raiva, a busca reúne palavras relacionadas, como “ira”, “irado” e “fúria”, e diferencia acentos para não confundir “ira” com “irá”; os outros temas mantêm a busca sem diferenciar acentos.
- Compartilha um ou mais versículos do mesmo capítulo (veja "Compartilhar versículos", acima).
- Gera um cartão PNG com identidade visual, referência e texto integral do versículo ou do trecho, com opção de incluir uma foto JPEG, PNG ou WebP de até 10 MB. O envio da imagem e o compartilhamento de texto são opções separadas: o menu nativo recebe somente o PNG ou somente o texto, nunca os dois juntos.
- Favoritos e anotações salvos no navegador.
- **Marca-texto** com cinco cores e a lista "Marcados" (veja "Marca-texto", acima).
- **Modo simples**, só com o essencial e botões maiores (veja "Modo simples", acima).
- **Como você está se sentindo?** Na página Hoje, a linha com esse nome abre sete emoções (Ansioso, Triste, Cansado, Com medo, Grato, Sem direção e Com raiva) em grade no computador e em carrossel no celular. Cada uma abre uma janela (bottom sheet no celular) com uma frase de acolhimento, 4 versículos curtos da BPM e uma oração de 3 linhas. Para não parecer mecânico, cada emoção tem de 12 a 14 versículos e 3 frases e orações: a cada toque o app sorteia como num baralho, nunca repete os da vez anterior e mostra a lista inteira antes de recomeçar (o baralho fica salvo no navegador, na chave `biblia-viva:mood-v1`). O botão "Mostrar outros versículos" troca a lista sem fechar a janela. Cada versículo pode ser favoritado, ouvido em voz calma ou compartilhado; a referência abre o capítulo.
- **Modo noturno.** Botão de lua/sol ao lado do logo (no canto da barra lateral no computador e da barra do topo no celular). Na primeira visita o app acompanha o modo escuro do sistema; depois de tocar no botão, a escolha fica salva neste navegador (chave `biblia-viva:theme`) e vale em todas as abas. O tema é aplicado por `src/theme-boot.js` antes do CSS, então a página não pisca clara à noite. Cores escuras e quentes, conferidas para contraste legível (WCAG AA); o cartão PNG de compartilhamento continua claro.
- **Modo conversa.** Nos capítulos de histórias com diálogo aparece, abaixo do título, o seletor **Texto / Conversa**. Em "Conversa", as falas de Jesus ficam em balões à esquerda, com letras vermelhas suaves, e as das outras pessoas, em balões à direita. A narração fica no centro: etiqueta quando é curta, bloco de texto quando é longa. A frase da Bíblia que apresenta a fala ("Disse-lhe Jesus:") vira o rótulo do balão, mesmo quando é longa (aí aparece em letra normal), então todo balão novo diz quem fala. Quando a frase não diz o nome de Jesus ("Ele lhes disse:"), o balão dele mostra "Jesus". Balões seguidos do mesmo lado continuam a fala da mesma pessoa. Nenhuma palavra é cortada: só somem as aspas que abrem e fecham as falas. Tocar no número ou no texto de um versículo abre a barra com favoritar, anotar, compartilhar e estudar. O botão só aparece nos livros de histórias (Gênesis, Êxodo, Números, Josué, Juízes, Rute, Samuel, Reis, Crônicas, Neemias, Ester, Daniel, Jonas, os 4 Evangelhos e Atos). Dentro deles, só nos capítulos com pelo menos 4 falas, com metade das falas de até 60 palavras e com as aspas fechando direito. São 304 dos 1.189 capítulos. As falas de Jesus vêm da marcação `<wj>` do arquivo BPM local, e a conversa só aparece quando esse arquivo tem exatamente as mesmas palavras do capítulo na tela. A escolha fica salva (chave `biblia-viva:reading-mode`). O versículo que a pessoa está lendo continua no mesmo lugar ao trocar de modo.
- **Tamanho do texto.** Botão "Aa" na barra do leitor, ao lado das setas de capítulo. Abre um painel com A− e A+ em cinco níveis (Pequeno 90%, Normal, Grande 115%, Maior 130% e Muito grande 150%) e "Voltar ao tamanho normal". Muda só os textos de leitura (versículos no leitor, busca e temas, favoritos, emoções, oração, estudo e anotação); menus, botões, títulos e o versículo do dia continuam iguais. O versículo que a pessoa está lendo fica no mesmo lugar da tela ao trocar o tamanho. A escolha fica salva (chave `biblia-viva:text-size`) e é aplicada antes do CSS por `src/theme-boot.js`, sem o texto "pular" ao abrir.
- **Ofensiva sem culpa.** Contador 🔥 de dias seguidos de leitura ao lado do cumprimento, na página Hoje. Um dia conta quando a pessoa termina o momento de hoje, chega ao fim de um capítulo no leitor (com o capítulo aberto há pelo menos 15 segundos), ouve um capítulo inteiro em "Ouvir" ou conclui um dia do plano. Congelamentos protegem a sequência sozinhos quando um dia passa sem leitura: começa com 1, ganha mais 1 a cada 7 dias de leitura (guarda até 2); dia congelado segura, mas não soma. Se a ausência for maior que os congelamentos, a ofensiva recomeça sem aviso, sem gastar os congelamentos guardados e sem perder a melhor marca. Tocar no contador abre a semana, os congelamentos e a melhor marca. Fica salvo neste navegador (chave `biblia-viva:streak-v1`) e vai no backup e na troca de aparelho.
- **Capítulos lidos.** Cada capítulo terminado no leitor fica registrado (primeiro e último dia, chave `biblia-viva:reading-log-v1`). Ao abrir um capítulo já lido, uma faixa discreta sob o título avisa "Você já leu este capítulo ontem" (ou hoje, ou a data), diz se ele conta para a ofensiva de hoje e oferece um botão para o próximo capítulo ainda não lido, mesmo em outro livro. O seletor de capítulos mostra ✓ nos já lidos. Reler um capítulo de outro dia não conta de novo para a ofensiva. Vai no backup e na troca de aparelho.
- **Ouvir capítulo.** Botão "Ouvir" no título do capítulo (só aparece quando o navegador tem voz). A voz do próprio aparelho lê o capítulo, sem internet e sem custo: primeiro o nome do capítulo ("Gênesis, capítulo 1.") e depois cada versículo, sem ler os números. O versículo lido fica em destaque, também no modo conversa, e a tela acompanha; se a pessoa rolar a tela, a leitura espera 6 segundos antes de voltar a puxar. Um player fica preso embaixo da tela, em qualquer seção, com versículo anterior, pausar/continuar, próximo versículo, "Voz e velocidade" e parar. No fim do capítulo, a leitura segue para o próximo, inclusive de um livro para o outro; na leitura do plano, segue para o próximo capítulo do dia ou termina com "Fim da leitura de hoje". Ouvir o capítulo inteiro conta como leitura (ofensiva, plano e mapa da leitura); pulando versículos para a frente, vale a regra dos 15 segundos de quem lê. Abrir outro capítulo à mão, buscar ou ouvir uma emoção encerra a leitura. Versículos longos são divididos em falas curtas (até 160 letras), porque no Chrome do computador falas longas podem parar no meio. Enquanto ouve, a tela fica acesa (Screen Wake Lock), porque muitos celulares param a voz ao apagar a tela; se a voz parar mesmo assim, o player mostra "A leitura parou" e continua com um toque.
- **Voz e velocidade.** Janela aberta pelo player: quatro velocidades (Bem devagar, Calma, que é a padrão, Normal e Mais rápida), a lista das vozes em português do aparelho (as do Brasil primeiro, com "voz natural" e "precisa de internet" quando for o caso), "Ouvir exemplo", "Seguir para o próximo capítulo" e "Manter a tela acesa enquanto ouve". Vale também para o "Ouvir" das emoções. No Android, o navegador entrega uma voz por idioma; a janela mostra o caminho para trocar a voz nas configurações do celular (Configurações → texto em voz → mecanismo do Google → Instalar dados de voz → Português (Brasil)). Fica salvo neste navegador (chave `biblia-viva:listen-v1`). Regras em `src/listen.mjs`.
- **Mapa da leitura.** Item "Mapa da leitura" no menu e atalho na janela da ofensiva. Mostra quantos dos 1.189 capítulos a pessoa já leu (com a porcentagem, os capítulos novos da semana e os livros completos), os números de cada Testamento, os marcos do caminho (primeiro capítulo, primeiro livro inteiro, um Evangelho inteiro, os 4 Evangelhos, 100 capítulos, Novo Testamento inteiro e a Bíblia inteira, com a data em que cada um foi alcançado e uma dica para o próximo) e os 66 livros com uma barrinha cada. Tocar num livro abre os capítulos dele (lidos em verde) e "Continuar em ...". Terminar o último capítulo que faltava de um livro mostra o aviso "Você terminou de ler ...". Usa o registro de capítulos lidos; contas em `src/reading-map.mjs`.
- Estudo opcional por IA do capítulo completo ("Estudar capítulo com IA"), organizado em contexto, sentido, lições, aplicação, reflexão e oração, mediante consentimento para cada envio.
- **Versículo a fundo.** O ✦ de um versículo (no leitor e no modo conversa), o "Estudar com IA" dos favoritos e o do versículo do dia não geram o estudo do capítulo: a IA explica aquele versículo parte por parte, em cinco cartões (Contexto, Frase por frase, Sentido do versículo, Ligações na Bíblia e Para hoje). Em "Frase por frase", cada trecho do versículo aparece em destaque, seguido da explicação. Para a IA saber quem fala e o que está acontecendo, vão junto até 5 versículos antes e 5 depois, só do mesmo capítulo (do capítulo na tela ou, se for outro, do arquivo BPM local). Vão também as passagens ligadas ao versículo (veja "Passagens ligadas", acima), para a IA escolher nelas as Ligações na Bíblia. O pedido proíbe inventar: palavra em hebraico ou grego só quando há certeza, nenhuma citação de estudiosos, passagens relacionadas só quando há certeza (senão a parte fica de fora) e leituras diferentes apresentadas sem escolher um lado. Para a explicação fluir, o pedido também dá um fio: a IA descobre o que o versículo faz no lugar onde está e faz cada parágrafo avançar a partir do anterior, sem repetir. Imagens, só as que o próprio texto usa; pergunta no fim, só quando nasce do texto; em versículo sem fio seguro, como uma genealogia, as partes são explicadas com clareza, sem ligação inventada. Por baixo, o pedido traz o jeito de pensar de um comentário bíblico profundo, falado em linguagem simples ("pense fundo, fale simples"): mostra o que o versículo revela sobre Deus, o passo que ele dá no assunto do trecho e o sentido para quem o leu primeiro antes das ligações que a própria Bíblia faz (inclusive com Cristo, só quando a Bíblia faz essa ligação). Antes disso, duas checagens entram sempre que se aplicam: a quem a promessa, ordem ou advertência foi dita primeiro (o que foi prometido a um povo numa situação não vira garantia pessoal automática; o que o versículo mostra sobre Deus vale para todos) e se o versículo é traduzido de jeitos bem diferentes. Quando o versículo pede, a IA também explica a imagem no mundo dela, mantém juntas duas verdades que parecem opostas, separa a coisa do mau uso dela, diz o que o texto não autoriza e mostra a esperança sem apagar o peso de um aviso. A explicação de sentido fecha com uma frase que recolhe o versículo, e a aplicação mostra em que a pessoa confia, em vez de mandar fazer algo. Também é preciso autorizar cada envio.
- **Pergunte enquanto lê.** No fim da tela do leitor fica o campo "Pergunte sobre {livro} {capítulo}…". Ele abre um painel (bottom sheet no celular) onde a pessoa digita uma pergunta simples ou toca numa sugestão. Antes da primeira pergunta aparecem três perguntas fixas, iguais em todo capítulo: "Explique este capítulo em poucas palavras", "Quem são as pessoas aqui?" e "O que isso significa hoje?". Depois de cada resposta, a própria IA manda até três novas sugestões na mesma resposta, sem pedido extra. Uma pergunta simples recebe de 2 a 4 frases corridas, sem títulos; só respostas com duas partes de verdade ganham títulos curtos ("No texto", "Contexto", "Para pensar"). A IA fala como quem explica a um amigo, sem elogiar a pergunta, e corrige com gentileza quando a pergunta afirma algo que o texto não diz. Cada resposta tem no máximo 120 palavras, e os versículos citados viram botões (4:2) que fecham o painel e levam até o versículo. A IA recebe só o capítulo aberto (texto da BPM), a pergunta e as duas últimas perguntas e respostas da conversa; não busca no livro todo. Trocar de capítulo começa uma conversa nova. A chave **Perguntas com IA**, ao lado de "Estudar capítulo com IA", liga e desliga o recurso: desligada, o campo some e nada é enviado; a escolha fica salva (chave `biblia-viva:ask-enabled`) e vale em todas as abas. A chave e o campo não aparecem quando a IA não está configurada.
- Planos de leitura com andamento local (veja "Planos de leitura", acima).
- Devocionais para o que a pessoa está vivendo, com foto, passagem, direção e oração, para ler ou ouvir; quem termina os 12 recebe outros 12 (veja "Devocionais", acima).
- 162 páginas prontas para quem procura a Bíblia no Google, cada uma com o caminho para o app (veja "Páginas para o Google", acima).
- Página de quem criou o app, com e-mail para contato, sugestões e aviso de erro (`sobre/`).
- Passagens ligadas de cada versículo, com o texto da BPM (veja "Passagens ligadas", acima).
- Retoma o último livro e capítulo lidos após recarregar a página.
- Exporta e importa um arquivo JSON com favoritos, anotações, marcas do marca-texto, andamento dos planos, grupo, ofensiva, capítulos lidos, devocionais, preferências e posição de leitura. A importação valida o arquivo, pede confirmação antes de substituir os dados atuais e recarrega a página.
- Troca de aparelho por código de 8 letras, com os dados embaralhados de ponta a ponta (veja "Trocar de aparelho", acima).
- Quatro versões da Bíblia livres para publicar: BPM, Biblica® Open Nova Bíblia Viva, Bíblia Livre e Almeida Revista e Corrigida de 1911 (veja "Versões da Bíblia", acima).
- Palavras difíceis sublinhadas no texto, com explicação curta e as medidas antigas convertidas para as de hoje, e a lista completa no painel "Aa" (veja "Palavras difíceis e medidas", acima).
- Interface responsiva para celulares, tablets e desktops, com navegação móvel rolável, foco visível, controles acessíveis ao toque e diálogos adaptados a telas baixas.

## Texto e privacidade

O texto padrão é a **Bíblia Portuguesa Mundial (BPM)**; as outras versões (veja "Versões da Bíblia") vêm de arquivos do próprio app, sem chamar serviço externo. A busca textual lê o arquivo USFX local `corpus/por-bpm.usfx.xml`; a origem, licença declarada e identificação exata do arquivo estão em [corpus/README.md](corpus/README.md). O índice inclui somente os livros presentes tanto no corpus como na lista BPM devolvida pela API. A consulta textual é processada localmente e não é enviada pela rede.

O leitor continua usando [bible-api.com](https://bible-api.com/) para obter a lista de livros, carregar capítulos e resolver referências. Esse serviço é externo, requer internet, pode ficar indisponível e limita requisições; consulte sua documentação antes de disponibilizar o app publicamente. Segundo a política publicada pelo serviço, logs técnicos podem incluir IP, horário e referência solicitada, com retenção de até 30 dias. A busca textual não baixa o conteúdo bíblico pela API nem integra outra tradução ou serviço.

O cartão diário usa todos os livros e versículos disponíveis no arquivo BPM local, sem consultar a API para sorteá-los. A primeira seleção conserva a passagem exibida na data da atualização e considera usadas as 12 referências do ciclo anterior. Uma ordem embaralhada compacta fica no `localStorage`: a mesma data local mantém a passagem; ao retornar em outra data, avança uma posição, mesmo que vários dias tenham passado. Ao esgotar o acervo, o cartão avisa e não reinicia automaticamente. O botão de leitura depende da API e pode não abrir livros do corpus que ela não disponibiliza.

A proteção entre abas exige navegador com Web Locks e contexto seguro (por exemplo, HTTPS ou localhost). Se o armazenamento falhar, o relógio retroceder ou o estado salvo for incompatível ou estiver corrompido, o cartão informa o erro em vez de prometer ausência de repetição. Limpar os dados do site, usar outro navegador/dispositivo ou restaurar um estado antigo perde o histórico e pode causar repetições; o backup de favoritos e anotações **não inclui** esse histórico. Depois de apagado, o histórico não pode ser recuperado nem distinguido de uma primeira utilização.

Favoritos, anotações, progresso e posição de leitura não são enviados à API: ficam no `localStorage` do navegador em uso. Use **Exportar backup** para baixar uma cópia local; **Importar backup** substitui os dados atuais somente após validação e confirmação. A gravação é feita como uma única substituição local, então uma falha de armazenamento não aplica parcialmente o backup. Guarde o arquivo exportado em local seguro: qualquer pessoa com acesso a ele poderá ler favoritos e anotações. Não há conta; a única sincronização é a cópia na nuvem, que a pessoa liga se quiser. O backup também leva os planos, o grupo, a ofensiva, os capítulos lidos, os devocionais e as preferências (tema, tamanho da letra, modo simples, modo de leitura, voz e velocidade); importar um backup recarrega a página para tudo valer na hora.

Na **troca de aparelho**, os mesmos dados do backup passam pelo servidor do projeto (o Worker, banco D1) **embaralhados** com uma chave tirada do código de 8 letras, que fica só nos dois aparelhos: o servidor não consegue ler nada. Ele guarda os dados embaralhados, um identificador tirado do código e o hash do "token" do aparelho antigo; os dados saem assim que o aparelho novo busca, e o registro inteiro sai depois que o código vence (15 minutos). Para frear tentativas de adivinhar códigos, o servidor conta, por 15 minutos, quantos códigos errados e quantos códigos novos cada endereço de internet fez, guardando só o hash do endereço.

Na **cópia na nuvem** ("Proteger meus dados", só se a pessoa ligar), os mesmos dados do backup ficam no servidor do projeto (o Worker, num banco D1 próprio, `biblia-viva-copias`) **trancados** no aparelho com AES-GCM, numa chave que sai da chave de acesso do celular ou do código de recuperação: o servidor não consegue ler nada e nunca recebe a chave nem o código. Ele guarda, por pessoa, uma linha com o hash de um "endereço" tirado da mesma chave, a versão, o tamanho, a hora da última gravação, a hora do último uso e os dados trancados, sempre por cima (sem versões antigas). Para frear quem cria cópias sem parar, conta por 1 hora quantas cópias cada endereço de internet criou, guardando só o hash do endereço. A cópia sai na hora em **Parar de proteger** e sozinha depois de 2 anos sem uso. Quem tiver o código de recuperação (ou a chave de acesso) consegue ler e apagar a cópia: guarde-o como uma senha.

No **Pergunte enquanto lê**, a primeira pergunta pede uma autorização, que fica salva neste navegador (chave `biblia-viva:ask-consent`). A cada pergunta são enviados ao Google a referência e o texto do capítulo aberto, a pergunta digitada e as duas últimas perguntas e respostas da conversa; nada mais. Por isso o painel avisa para não escrever dados pessoais. Com a chave **Perguntas com IA** desligada, nenhuma pergunta é enviada.

Ao autorizar um estudo, somente a referência e o texto bíblico selecionados são enviados ao Google (no estudo de um versículo, também até 5 versículos antes e depois dele, do mesmo capítulo, o texto das passagens bíblicas ligadas a ele, uma nota sobre alguma palavra dele, quando há, e resumos da Wikipédia; a Wikipédia recebe só os títulos dos artigos pedidos e, como todo site, o endereço de internet do aparelho), pelo servidor local ou, no site publicado, pelo Firebase AI Logic; favoritos e anotações nunca são enviados. No caminho do Firebase, o SDK do Firebase e o reCAPTCHA Enterprise só são carregados depois que a pessoa autoriza e clica em **Gerar estudo**; o reCAPTCHA coleta sinais do navegador para o Google confirmar que o pedido vem do app. O Google pode usar o conteúdo para melhorar seus produtos no nível gratuito. Resultados de IA podem conter erros e devem ser conferidos. Cancelar interrompe a solicitação quando possível, mas não garante a eliminação de dados já recebidos pelo Google.

As fotos do momento e dos devocionais ficam no próprio site, sem pedir nada a outros serviços; autor, licença e endereço de cada uma estão em [assets/fotos/LEIA-ME.md](assets/fotos/LEIA-ME.md). A prévia do link do app, e o cartão do dia quando não há internet, usam uma fotografia de Denali, de Tim Rains / National Park Service, disponibilizada em [domínio público](https://npgallery.nps.gov/AssetDetail/2C5A97C9-1DD8-B71C-0762857084D025D1).

Nos **devocionais**, o que foi lido, guardado e escolhido fica só neste navegador (`localStorage`, chave `biblia-viva:devocionais`) e vai no backup, na troca de aparelho e na cópia na nuvem, como os favoritos. Abrir um cartão de "O que você está vivendo?" não é registrado: só o **Amém**, o coração e **Quero fazer isto** guardam alguma coisa.

A leitura em voz alta de "Como você está hoje?" usa o sintetizador de voz do próprio navegador e do aparelho (Web Speech API): nada é enviado pelo app, a voz depende das vozes em português instaladas no dispositivo e o botão Ouvir não aparece em navegadores sem esse recurso. A curadoria fica em `src/emotions.mjs`; o texto bíblico é sempre lido do corpus BPM local.

Nos **planos de leitura**, o andamento fica só neste navegador: no IndexedDB (banco `biblia-viva`, tabela `estado`, chave `planos`), que a notificação lê no próprio aparelho, e numa cópia no `localStorage` (chave `biblia-viva:planos-v1`). Nada do plano é enviado a servidor algum; o backup inclui os planos.

No **grupo de leitura**, o servidor do projeto (o mesmo Worker, com um banco D1 da Cloudflare) guarda o nome do grupo, o plano, o apelido de cada pessoa, quais dias cada uma leu e a hora, e os "Amém" do dia. Não guarda nome completo, e-mail, telefone nem IP; apelidos e nomes de grupo não aceitam links, e-mails ou números de telefone. Neste navegador ficam o grupo e a chave de acesso da pessoa (IndexedDB, chave `grupo`, e `localStorage`, chave `biblia-viva:grupo-v1`); o servidor guarda só o hash da chave. O backup leva o grupo, com a chave: quem tiver o arquivo entra no grupo como você. Sair do grupo apaga o seu apelido e as suas leituras do servidor; grupos parados há 90 dias são apagados sozinhos.

Na **notificação diária**, ao ativar, o servidor de notificações (Cloudflare Worker do próprio projeto) recebe o endereço de notificação criado pelo navegador, o código "auth" desse endereço, o horário e o fuso; nada mais. O serviço de notificações do aparelho (Google, Apple, Mozilla ou Microsoft) recebe só um aviso sem conteúdo, e o versículo é montado no próprio aparelho. **Desativar** apaga a inscrição no servidor e no aparelho. O que fica salvo neste navegador está na chave `biblia-viva:notify`.

O cartão de versículo e o recorte opcional da foto são processados localmente no navegador, sem imagens externas. A foto escolhida só entra no PNG e a imagem ou o texto só é enviado quando a pessoa usuária confirma o menu de compartilhamento do dispositivo; também é possível baixar o PNG para anexá-lo manualmente. Favoritos, anotações e demais dados locais não são incluídos.

## Testes

```powershell
node --test test\bible-core.test.mjs test\daily-clock.test.mjs test\favorites-layout.test.mjs test\responsive-layout.test.mjs test\gemini-study.test.mjs test\gemini-provider.test.mjs test\study-server-security.test.mjs test\study-ui.test.mjs test\study-firebase.test.mjs test\devtools-guard.test.mjs test\emotions.test.mjs test\devocionais.test.mjs test\paginas.test.mjs test\theme.test.mjs test\streak.test.mjs test\reading-log.test.mjs test\text-size.test.mjs test\conversation.test.mjs test\pwa.test.mjs test\notify.test.mjs test\notificacoes.test.mjs test\plans.test.mjs test\plan-notify.test.mjs test\listen.test.mjs test\reading-map.test.mjs test\grupo-app.test.mjs test\grupos-servidor.test.mjs test\cross-refs.test.mjs test\cross-refs-study.test.mjs test\cross-refs-app.test.mjs test\ask.test.mjs test\busca-palavras.test.mjs test\busca-lembrada.test.mjs test\compartilhar-versiculos.test.mjs test\navegacao-final.test.mjs test\topics-favorites-sync.test.mjs test\verse-study.test.mjs test\highlights.test.mjs test\simple-mode.test.mjs test\troca-servidor.test.mjs test\troca-app.test.mjs test\versoes.test.mjs test\glossario.test.mjs test\copia-servidor.test.mjs test\copia-app.test.mjs test\introducoes.test.mjs test\wiki.test.mjs test\versiculo-bpm.test.mjs test\mini-pregacao.test.mjs test\vozes.test.mjs test\modelos-pregacao.test.mjs test\fala.test.mjs
node --check src\app.mjs
node --check src\bible-core.mjs
node --check src\bible-search.mjs
node --check src\verse-finder.mjs
node --check src\known-passages.mjs
node --check src\share-card.mjs
node --check src\share-verses.mjs
node --check src\devotionals.mjs
node --check tools\devocionais.mjs
node --check tools\fotos.mjs
node --check tools\gerar-devocionais.mjs
node --check tools\gerar-paginas.mjs
node --check paginas.js
node --check src\study-firebase.mjs
node --check src\devtools-guard.mjs
node --check src\emotions.mjs
node --check src\theme.mjs
node --check src\theme-boot.js
node --check src\streak.mjs
node --check src\reading-log.mjs
node --check src\text-size.mjs
node --check src\conversation.mjs
node --check src\notify.mjs
node --check sw.js
node --check notificacoes\src\index.mjs
node --check src\plans.mjs
node --check src\plan-store.mjs
node --check src\plan-card.mjs
node --check src\listen.mjs
node --check src\reading-map.mjs
node --check src\group-rules.mjs
node --check src\group.mjs
node --check src\group-store.mjs
node --check src\group-api.mjs
node --check src\cross-refs.mjs
node --check src\wiki.mjs
node --check src\bpm-notes.mjs
node --check src\verse-pieces.mjs
node --check src\reading-notes.mjs
node --check src\wiki-topics.mjs
node --check tools\conferir-wikipedia.mjs
node --check tools\gerar-referencias.mjs
node --check notificacoes\src\groups.mjs
node --check src\highlights.mjs
node --check src\simple-mode.mjs
node --check src\preferences.mjs
node --check src\transfer-rules.mjs
node --check src\device-transfer.mjs
node --check notificacoes\src\transfer.mjs
node --check src\book-intros.mjs
node --check src\cloud-rules.mjs
node --check src\cloud-backup.mjs
node --check src\cloud-passkey.mjs
node --check notificacoes\src\backups.mjs
node --check src\bible-versions.mjs
node --check tools\gerar-versoes.mjs
node --check test\responsive-layout.test.mjs
```
