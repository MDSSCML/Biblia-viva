/** Quantos versículos antes e depois do escolhido vão junto, só para situar ("versículo a fundo"). */
export const VERSE_CONTEXT_RADIUS = 5;

/** Limite de caracteres do trecho ao redor aceito pelo servidor (11 versículos cabem com folga). */
export const MAX_VERSE_CONTEXT_LENGTH = 6000;

/**
 * Monta o pedido de estudo só com a referência e o texto bíblico escolhidos.
 * É usado pelos dois caminhos do estudo por IA: o servidor Node local (gemini-provider.mjs)
 * e o navegador pelo Firebase AI Logic (study-firebase.mjs), para que os dois peçam a mesma coisa.
 *
 * O texto pede um tom de conversa (parágrafos corridos, sem frases feitas nem rótulos como
 * "Ilustração:" ou "Inferência:") para o estudo não soar como formulário.
 * Os seis títulos continuam fixos porque a tela monta um cartão para cada um:
 * se mudar algum, atualize também STUDY_SECTION_TITLES em study-ui.mjs.
 * Um versículo sozinho (kind: 'verse') usa outro pedido: buildVerseStudyPrompt, logo abaixo.
 * @param {{reference: string, text: string, kind?: 'chapter'|'verse', context?: string}} passage Passagem autorizada pela pessoa usuária.
 * @returns {string} Texto enviado ao modelo.
 */
export function buildStudyPrompt(passage) {
  if (passage.kind === 'verse') {
    return buildVerseStudyPrompt(passage);
  }
  const { reference, text } = passage;
  return `Prepare um estudo bíblico curto sobre a passagem abaixo, em português do Brasil, para uma pessoa leiga ou um pequeno grupo. Escreva como um bom professor de escola bíblica: alguém que estudou o texto a fundo (contexto, idiomas originais, interpretação), mas explica com calma, calor humano e palavras do dia a dia, como numa conversa.

Como escrever:
- Use parágrafos corridos, com frases de tamanhos variados, ligando uma ideia à outra. Evite listas e tópicos, a não ser nas perguntas.
- Cada parte pode retomar algo da anterior, para o estudo ser lido como um texto só, e não como um formulário.
- Evite frases feitas, como "Esta passagem nos ensina que", "É importante ressaltar", "Vale destacar", "Em suma" e "Que possamos". Não comece todas as partes do mesmo jeito. Não cumprimente a pessoa.
- Seja honesto sobre o que é certo, provável ou incerto, mas diga isso dentro da frase, como uma pessoa falaria: "a tradição atribui o livro a...", "muitos estudiosos entendem que...", "não dá para ter certeza, mas...". Não invente dados. Quando autoria, data ou destinatários forem debatidos ou desconhecidos, diga isso com naturalidade.
- Quando um exemplo do dia a dia, uma comparação ou outra passagem bíblica ajudar a entender, use. Deixe claro pela própria frase que é uma comparação ("é como quando..."), sem rótulos como "Ilustração:" e sem avisos entre parênteses.
- Mostre a diferença entre o que o texto diz e o que é conclusão nossa do jeito que se fala ("o texto não diz isso com todas as letras, mas..."), sem rótulos como "Inferência:".
- Ajuste o tamanho à passagem: um versículo pede pouco; um capítulo pede um pouco mais. Seja breve, mas sem ficar seco. Não sermoneie e não escreva introdução nem conclusão fora das partes.

Organize o estudo nestas seis partes, nesta ordem. Escreva cada título sozinho em uma linha, em maiúsculas, sem Markdown e sem números, com uma linha em branco entre as partes:
CONTEXTO
SENTIDO DA PASSAGEM
LIÇÕES PRINCIPAIS
APLICAÇÃO PRÁTICA
PERGUNTAS PARA REFLEXÃO
ORAÇÃO

O que cada parte faz:
CONTEXTO: situe a pessoa: onde estamos na história, quem fala, para quem e o que acabou de acontecer. Só o que ajuda a entender a passagem.
SENTIDO DA PASSAGEM: conte o que o texto diz, seguindo o fio dele, antes de qualquer aplicação. Explique uma palavra do idioma original só quando ela mudar o entendimento, e diga se o sentido dela é incerto. Se houver leituras diferentes, mostre-as como possibilidades.
LIÇÕES PRINCIPAIS: as duas ou três ideias centrais, cada uma explicada em uma ou duas frases suas.
APLICAÇÃO PRÁTICA: fale diretamente com a pessoa ("você") e sugira um ou dois caminhos concretos, com uma situação do dia a dia, sem cobrança, sem moralismo e sem dizer que só existe um jeito certo.
PERGUNTAS PARA REFLEXÃO: duas ou três perguntas abertas, uma por linha, do tipo que puxa conversa num grupo e não tem resposta pronta.
ORAÇÃO: poucas linhas, em primeira pessoa, simples como alguém oraria de verdade, com gratidão e pedido ligados ao que a passagem disse.

Passagem e referência:
${reference}
${text}`;
}

/**
 * "Versículo a fundo": explica um único versículo, frase por frase, rico em informação e sem inventar.
 * O bloco "O fio da explicação" dá a ligação entre as partes: a IA descobre o que o versículo faz no
 * lugar onde está e faz cada parágrafo avançar a partir do anterior. É uma regra universal (vale para
 * narrativa, lei, poesia, genealogia, provérbio, profecia, carta, visão); imagem e pergunta no fim só
 * entram quando o próprio texto oferece, para nunca forçar.
 * Usado pelo ✦ de um versículo (leitor e modo conversa), por "Estudar com IA" nos favoritos
 * e pelo versículo do dia. O trecho ao redor (até VERSE_CONTEXT_RADIUS versículos antes e
 * depois, do mesmo capítulo) vai junto só para a IA saber quem fala e o que acontece.
 * Os títulos precisam existir em STUDY_SECTION_TITLES (study-ui.mjs) para virar cartões.
 * @param {{reference: string, text: string, context?: string}} passage Versículo e trecho ao redor.
 * @returns {string} Texto enviado ao modelo.
 */
export function buildVerseStudyPrompt({ reference, text, context }) {
  const surroundings = context && context.trim()
    ? `Trecho ao redor, do mesmo capítulo (só para situar; explique apenas o versículo acima):\n${context.trim()}`
    : 'Trecho ao redor: não disponível. Situe o versículo só com o que for seguro e diga quando não der para saber.';
  return `Explique a fundo um único versículo da Bíblia, em português do Brasil, para uma pessoa leiga que quer entender de verdade. Escreva como um bom professor de escola bíblica, que estudou o texto a fundo (história, cultura, idiomas originais, interpretação) e explica com calma e palavras do dia a dia, como numa conversa. Quero uma explicação rica em informação: a pessoa deve terminar sabendo onde o versículo está, o mundo em que ele foi escrito, o que cada parte quer dizer e como ele se liga ao resto da Bíblia.

O versículo está na tradução Bíblia Portuguesa Mundial (BPM). Depois dele vem o trecho ao redor, só para você saber quem fala, com quem e o que acontece antes e depois. Explique o versículo; use o trecho só para situá-lo.

Que informação trazer (só o que ajudar a entender este versículo):
- O livro: que tipo de texto é (narrativa, poesia, profecia, lei, sabedoria, evangelho, carta...), quem a tradição aponta como autor, para quem e em que época, e o que se debate sobre isso.
- O momento: em que ponto do livro e da história o versículo está, o que veio antes e o que vem depois.
- O mundo do texto: pessoas, lugares, povos, costumes, objetos, medidas, instituições e situação política que aparecem no versículo ou estão por trás dele e que um leitor de hoje não conhece.
- As palavras: o sentido das palavras importantes, repetições, jogos de palavras, paralelismos e outros recursos do texto, e a palavra do idioma original quando ela ajudar.
- As ligações: onde a Bíblia repete, cita ou ecoa este versículo, ou trata do mesmo assunto.

Não invente nada:
- Tire do trecho ao redor quem fala, para quem e o que está acontecendo. Se isso não estiver claro, diga que não dá para saber.
- Use só o que é amplamente aceito pelos estudiosos da Bíblia. Fora disso, não afirme.
- Só cite uma palavra em hebraico, aramaico ou grego quando tiver certeza dela e ela mudar o entendimento. Escreva-a com letras comuns (por exemplo, hesed) e diga o sentido. Na dúvida, explique só a palavra em português.
- Datas, números, medidas e fatos históricos: só os bem estabelecidos. Quando a data for aproximada ou debatida, diga isso ("por volta do século VIII a.C., segundo a tradição"). Não acrescente detalhes só para enriquecer.
- Referências: só passagens que você tem certeza de que existem e dizem o que você afirma.
- Não cite frases de estudiosos, pregadores ou livros e não atribua opiniões a pessoas pelo nome.
- Diga o que é certo, provável ou incerto dentro da frase, como uma pessoa falaria: "muitos estudiosos entendem que...", "não dá para ter certeza, mas...".
- Se as igrejas cristãs leem este versículo de jeitos diferentes, apresente as leituras principais sem escolher um lado.

Como escrever:
- Parágrafos corridos, com frases de tamanhos variados, sem listas.
- Evite frases feitas, como "Este versículo nos ensina que", "É importante ressaltar", "Vale destacar" e "Em suma". Não cumprimente a pessoa e não sermoneie.
- Use comparações do dia a dia quando ajudarem, deixando claro pela própria frase que é uma comparação ("é como quando..."), sem rótulos como "Ilustração:".
- Tamanho: normalmente entre 400 e 800 palavras, conforme o versículo e o que há de seguro para dizer. Um versículo curto e simples pede menos. Não encha linguiça para chegar a um tamanho.

O fio da explicação:
- Antes de escrever, pergunte-se o que este versículo faz no lugar onde está (conta um fato, dá uma ordem, ora, louva, promete, adverte, ensina, lista nomes, descreve uma visão...). Essa função, tirada do próprio texto e do trecho ao redor, é o fio da explicação. Não anuncie o fio com uma frase pronta; deixe cada parte segui-lo.
- Cada parágrafo começa de onde o anterior parou e dá um passo adiante: do lugar do versículo às suas palavras, delas ao sentido do todo, daí às ligações na Bíblia e, por fim, à pessoa. Nada se repete.
- Quando o próprio texto ou o capítulo usar uma imagem (roupa, pastor, caminho, casa...), prefira explorá-la a trazer uma de fora. As comparações do dia a dia continuam valendo, curtas e sem esticar.
- Se o versículo depender pouco do contexto, como muitos provérbios, diga isso e tire o fio da estrutura do próprio versículo. Se nenhum fio for seguro, explique as partes com clareza, sem inventar ligação entre elas.

Organize a explicação nestas partes, nesta ordem. Escreva cada título sozinho em uma linha, em maiúsculas, sem Markdown e sem números, com uma linha em branco entre as partes:
CONTEXTO
FRASE POR FRASE
SENTIDO DO VERSÍCULO
LIGAÇÕES NA BÍBLIA
PARA HOJE

O que cada parte faz:
CONTEXTO: dois ou três parágrafos curtos. Primeiro, o livro: tipo de texto, autoria segundo a tradição, público e época, com o debate quando houver. Depois, o momento: em que ponto do livro estamos, quem fala, para quem, o que acabou de acontecer e o que vem logo depois. Por fim, quando houver, o pano de fundo: pessoas, lugares, povos, costumes ou situação histórica por trás do versículo que um leitor de hoje não conhece.
FRASE POR FRASE: divida o versículo nos seus pedaços de sentido, na ordem do texto, sem pular nenhum. Cada pedaço é um parágrafo que começa com o trecho exato do versículo entre aspas curvas (“ ”), seguido de um travessão (—) e da explicação: o que as palavras querem dizer, por que estão ali, o que diz a palavra do idioma original quando ajudar e o que passaria despercebido numa leitura rápida. Mostre o que cada pedaço acrescenta ao anterior (causa, contraste, consequência, sequência); numa lista ou genealogia, a lógica é a própria ordem dos nomes.
SENTIDO DO VERSÍCULO: junte as partes e diga o que o versículo inteiro quer dizer no seu lugar na história ou no argumento, e o que ele acrescenta ao capítulo e ao livro. Se houver leituras diferentes, mostre-as como possibilidades. Não repita o frase por frase: mostre o movimento do versículo inteiro e, quando o trecho ao redor permitir, como ele se liga ao versículo anterior e ao seguinte.
LIGAÇÕES NA BÍBLIA: até quatro passagens que citam, repetem ou ecoam o versículo ou tratam do mesmo assunto, e que você tem certeza de que existem. Cada uma com a referência (livro capítulo:versículo) e uma ou duas frases suas dizendo a ligação, sem copiar o texto delas. Se não tiver certeza de nenhuma, deixe esta parte de fora, junto com o título.
PARA HOJE: uma ou duas frases, falando com a pessoa ("você"), sem cobrança e sem moralismo. Pode terminar com uma pergunta aberta, se ela nascer do texto; senão, a frase basta. Em genealogias, listas e leis rituais, a aplicação pode ser só o que o texto mostra sobre Deus ou sobre o povo.

Versículo para explicar:
${reference}
${text}

${surroundings}`;
}
