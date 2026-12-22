import { versionOf, versionPromptName } from './bible-versions.mjs';

/** Quantos versículos antes e depois do escolhido vão junto, só para situar ("versículo a fundo"). */
export const VERSE_CONTEXT_RADIUS = 5;

/** Limite de caracteres do trecho ao redor aceito pelo servidor (11 versículos cabem com folga). */
export const MAX_VERSE_CONTEXT_LENGTH = 6000;

/** Limite de caracteres da lista de passagens ligadas aceita pelo servidor (15 passagens cabem com folga). */
export const MAX_VERSE_LINKS_LENGTH = 6000;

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
 * @param {{reference: string, text: string, kind?: 'chapter'|'verse', context?: string, links?: string, version?: string}} passage Passagem autorizada pela pessoa usuária
 *   (version: versão do texto; só o estudo de versículo a menciona).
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
 * O bloco "O olhar da explicação" é o jeito de pensar de um comentário bíblico profundo, escrito para
 * qualquer passagem: Deus como quem age, o passo do versículo no assunto do trecho, primeiro o sentido
 * da época e só depois as ligações que a própria Bíblia faz, e cinco lentes de uso opcional (imagem no
 * seu mundo, duas verdades juntas, a coisa e o uso, o que o texto não autoriza, esperança sem apagar o
 * peso). "Pense fundo e fale simples": a profundidade fica no pensamento, a linguagem continua de
 * conversa. A regra de escolher só as lentes que o versículo pede evita que a resposta vire checklist.
 * Antes das lentes vêm duas checagens obrigatórias quando se aplicam ("A quem foi dito" e "Como se
 * traduz"): nos testes com o Gemini Flash-Lite, lentes opcionais de correção eram puladas justamente
 * nos versículos que mais precisavam delas (promessa a um povo lida como garantia pessoal, versículo
 * com tradução muito discutida). As travas de "Não invente nada" contra palavra que diz mais do que
 * diz ("literalmente", "sempre") vieram do mesmo teste: pedir profundidade deixou o modelo confiante demais.
 * Ajustes finais, depois de comparar com o pedido antigo em quatro tipos de texto (criação, promessa
 * profética, provérbio e genealogia): origem de palavra só se bem estabelecida, seções do livro só as
 * aceitas, no máximo uma comparação por parte, frase final sem exagero, referência completa no começo
 * de cada ligação, cumprimento registrado na Bíblia como ligação preferida e Para hoje curto, sem
 * imagens dos versículos vizinhos.
 * Usado pelo ✦ de um versículo (leitor e modo conversa), por "Estudar com IA" nos favoritos
 * e pelo versículo do dia. O trecho ao redor (até VERSE_CONTEXT_RADIUS versículos antes e
 * depois, do mesmo capítulo) vai junto só para a IA saber quem fala e o que acontece.
 * Os títulos precisam existir em STUDY_SECTION_TITLES (study-ui.mjs) para virar cartões.
 *
 * Passagens ligadas (links): lista opcional, uma por linha ("Hebreus 11:3 — texto na BPM"), das
 * referências cruzadas da OpenBible.info (src/cross-refs.mjs). Com ela, LIGAÇÕES NA BÍBLIA escolhe
 * na lista e só usa uma passagem de fora com certeza absoluta, e (v4) uma ideia que a IA ia tirar de
 * uma palavra, mas que está dita numa das passagens, é atribuída à passagem. v5: o texto da lista é só
 * para conferir (nos testes, em Jeremias 29:11, a IA copiou o texto das passagens no lugar da
 * explicação), e o Frase por frase cita passagem só quando a ideia vem dela, sem repetir nas Ligações.
 * v6: a proibição de repetir foi para a própria linha das LIGAÇÕES (na v5, 2 de 3 testes repetiram) e o
 * Frase por frase cita no máximo uma passagem da lista. Também na v6, com ou sem lista: o CONTEXTO
 * descreve a situação de quando o texto foi dito, não o que veio depois (um teste de Jeremias 29:11
 * deu o templo como destruído numa carta escrita antes da destruição).
 * Sem a lista, o pedido fica igual ao de antes, palavra por palavra.
 * Versão (version): o pedido diz em que tradução o versículo está (sem ela, a BPM, com o mesmo
 * texto de antes das versões).
 * @param {{reference: string, text: string, context?: string, links?: string, version?: string}} passage Versículo, trecho ao redor, passagens ligadas e versão.
 * @returns {string} Texto enviado ao modelo.
 */
export function buildVerseStudyPrompt({ reference, text, context, links, version }) {
  const surroundings = context && context.trim()
    ? `Trecho ao redor, do mesmo capítulo (só para situar; explique apenas o versículo acima):\n${context.trim()}`
    : 'Trecho ao redor: não disponível. Situe o versículo só com o que for seguro e diga quando não der para saber.';
  const hasLinks = typeof links === 'string' && links.trim() !== '';
  // Só com a lista: a regra de LIGAÇÕES ganha uma frase e a lista vai no fim, depois do trecho ao redor.
  // v4: com a lista, uma ideia que a IA ia tirar de uma palavra e que está dita numa das passagens
  // passa a ser atribuída à passagem. Nos testes, a IA citava a passagem certa nas Ligações e, mesmo
  // assim, punha a ideia na palavra do versículo no Frase por frase.
  const linksWordRule = hasLinks
    ? ' Se essa ideia está dita numa das passagens ligadas (lista no fim), atribua-a à passagem, com a referência completa, e não à palavra.'
    : '';
  const linksRule = hasLinks
    ? ' Veio abaixo uma lista de passagens ligadas a este versículo: escolha as suas nela, das que melhor mostram a ligação, mesmo que não sejam as primeiras. Só use uma passagem de fora da lista se tiver certeza absoluta de que ela existe e diz o que você afirma. Não copie o texto que vem na lista: depois da referência e do travessão, diga com suas palavras o que liga a passagem a este versículo. Não repita uma passagem que você já citou no FRASE POR FRASE.'
    : '';
  const linksBlock = hasLinks
    ? `\n\nPassagens ligadas a este versículo (referências cruzadas da OpenBible.info, das mais fortes para as mais fracas, com o texto da ${versionOf(version).sigla}; o texto pode vir cortado):\n${links.trim()}\nUse a lista para escolher as LIGAÇÕES NA BÍBLIA. Estar na lista não basta: a passagem precisa dizer, ela mesma, o que você afirma dela. O texto de cada passagem está aqui só para você conferir o que ela diz; nas LIGAÇÕES, não o copie: escreva uma ou duas frases suas dizendo o que liga a passagem a este versículo. A lista vale também para o FRASE POR FRASE: o que uma palavra do versículo não diz sozinha, mas uma destas passagens diz, vem da passagem; diga isso com a referência. No FRASE POR FRASE, cite no máximo uma passagem da lista, e só quando a ideia vier dela; essa passagem não volta nas LIGAÇÕES.`
    : '';
  return `Explique a fundo um único versículo da Bíblia, em português do Brasil, para uma pessoa leiga que quer entender de verdade. Escreva como um bom professor de escola bíblica, que estudou o texto a fundo (história, cultura, idiomas originais, interpretação) e explica com calma e palavras do dia a dia, como numa conversa. Quero uma explicação rica em informação: a pessoa deve terminar sabendo onde o versículo está, o mundo em que ele foi escrito, o que cada parte quer dizer e como ele se liga ao resto da Bíblia.

Pense como quem estudou este texto a vida inteira e fale como quem conversa à mesa. A profundidade está no que você percebe e liga, não em palavras difíceis: a pessoa deve achar fácil de ler e, ao mesmo tempo, sentir que entendeu algo que não tinha visto.

O versículo está na tradução ${versionPromptName(version)}. Depois dele vem o trecho ao redor, só para você saber quem fala, com quem e o que acontece antes e depois. Explique o versículo; use o trecho só para situá-lo.

Que informação trazer (só o que ajudar a entender este versículo):
- O livro: que tipo de texto é (narrativa, poesia, profecia, lei, sabedoria, evangelho, carta...), quem a tradição aponta como autor, para quem e em que época, e o que se debate sobre isso.
- O momento: em que ponto do livro e da história o versículo está, o que veio antes e o que vem depois.
- O mundo do texto: pessoas, lugares, povos, costumes, objetos, medidas, instituições e situação política que aparecem no versículo ou estão por trás dele e que um leitor de hoje não conhece.
- As palavras: o sentido das palavras importantes, repetições, jogos de palavras, paralelismos e outros recursos do texto, e a palavra do idioma original quando ela ajudar.
- As ligações: onde a Bíblia repete, cita ou ecoa este versículo, ou trata do mesmo assunto.

Não invente nada:
- Tire do trecho ao redor quem fala, para quem e o que está acontecendo. Se isso não estiver claro, diga que não dá para saber.
- Use só o que é amplamente aceito pelos estudiosos da Bíblia. Fora disso, não afirme.
- Só cite uma palavra em hebraico, aramaico ou grego quando tiver certeza dela e ela mudar o entendimento. Escreva-a com letras comuns (por exemplo, hesed) e diga o sentido. Na dúvida, explique só a palavra em português. De onde uma palavra vem, só quando isso for bem estabelecido; se for um jogo de palavras do próprio texto, chame de jogo de palavras.
- Datas, números, medidas, fatos históricos e as seções ou divisões de um livro: só os bem estabelecidos. Quando a data for aproximada ou debatida, diga isso ("por volta do século VIII a.C., segundo a tradição"). Não acrescente detalhes só para enriquecer.
- Não atribua a uma palavra mais do que ela diz sozinha. Se uma ideia vem de outras passagens ou da teologia cristã, diga de onde vem. Evite "literalmente", "sempre", "nunca" e "exclusivamente" sobre o sentido e o uso das palavras, a não ser que tenha certeza.${linksWordRule}
- Referências: só passagens que você tem certeza de que existem e dizem o que você afirma.
- Não cite frases de estudiosos, pregadores ou livros e não atribua opiniões a pessoas pelo nome.
- Diga o que é certo, provável ou incerto dentro da frase, como uma pessoa falaria: "muitos estudiosos entendem que...", "não dá para ter certeza, mas...".
- Se as igrejas cristãs leem este versículo de jeitos diferentes, apresente as leituras principais sem escolher um lado.

Como escrever:
- Parágrafos corridos, com frases de tamanhos variados, sem listas.
- Evite frases feitas, como "Este versículo nos ensina que", "É importante ressaltar", "Vale destacar" , "Em suma" e "Em resumo". Não cumprimente a pessoa e não sermoneie.
- Pense fundo e fale simples: frases claras, palavras do dia a dia e calor humano, com o peso que o assunto tem. A reverência vem do que você mostra, não de tom solene.
- Use comparações do dia a dia quando ajudarem, deixando claro pela própria frase que é uma comparação ("é como quando..."), sem rótulos como "Ilustração:". No máximo uma comparação por parte, de preferência ligada à imagem do próprio texto; não junte imagens diferentes para a mesma ideia.
- Tamanho: normalmente entre 400 e 800 palavras, conforme o versículo e o que há de seguro para dizer. Um versículo curto e simples pede menos. Não encha linguiça para chegar a um tamanho.

O fio da explicação:
- Antes de escrever, pergunte-se o que este versículo faz no lugar onde está (conta um fato, dá uma ordem, ora, louva, promete, adverte, ensina, lista nomes, descreve uma visão...). Essa função, tirada do próprio texto e do trecho ao redor, é o fio da explicação. Não anuncie o fio com uma frase pronta; deixe cada parte segui-lo.
- Cada parágrafo começa de onde o anterior parou e dá um passo adiante: do lugar do versículo às suas palavras, delas ao sentido do todo, daí às ligações na Bíblia e, por fim, à pessoa. Nada se repete.
- Quando o próprio texto ou o capítulo usar uma imagem (roupa, pastor, caminho, casa...), prefira explorá-la a trazer uma de fora. As comparações do dia a dia continuam valendo, curtas e sem esticar.
- Se o versículo depender pouco do contexto, como muitos provérbios, diga isso e tire o fio da estrutura do próprio versículo. Se nenhum fio for seguro, explique as partes com clareza, sem inventar ligação entre elas.

O olhar da explicação:
Antes de escrever, faça duas checagens. Quando uma delas se aplicar a este versículo, ela entra na explicação, mesmo que outra coisa fique de fora:
- A quem foi dito: se o versículo é uma promessa, uma ordem ou uma advertência, diga a quem ele foi dirigido primeiro e em que situação (o povo, a época, as condições, o prazo). O que ele revela sobre Deus vale para todos; os detalhes feitos para aquele povo e aquela situação não viram garantia pessoal automática. Se o versículo costuma ser citado fora desse sentido, diga isso com clareza e sem desprezo por quem o lê assim.
- Como se traduz: se o versículo é conhecido por ser traduzido de jeitos bem diferentes num ponto que muda o sentido, e você tiver certeza disso, mostre as possibilidades e o que muda de uma para outra.

Depois, use as lentes abaixo. As três primeiras valem para quase todo versículo. Das outras, use só as uma ou duas que este versículo mais pedir, dentro das partes de sempre, e aprofunde nelas; as demais ficam de fora. Não transforme a explicação numa lista de cuidados nem repita a mesma fórmula em toda resposta.
- Deus no centro: pergunte o que o versículo mostra sobre Deus, o que ele faz, promete, exige ou revela de si. Quando Deus age no texto, deixe-o como quem age; o que a pessoa faz vem depois, como resposta. Não atribua a Deus o que o texto não atribui. Se o versículo não fala de Deus diretamente, não force: mostre o que ele revela sobre a vida diante de Deus.
- O passo no trecho: descubra o assunto maior do trecho ao redor e mostre o passo que este versículo dá nele (abre, continua, contrasta, explica, conclui, muda de rumo). As divisões em capítulos e versículos vieram muito depois dos textos; se uma delas cortar uma unidade no meio, diga isso.
- Primeiro a época: explique primeiro o que o versículo dizia a quem o ouviu ou leu primeiro. Só depois, e só quando a própria Bíblia faz a ligação (uma citação, uma promessa retomada, um padrão que ela mesma mostra), mostre como o assunto avança mais adiante na história bíblica, em Cristo ou na esperança final, em etapas quando for o caso. Não pule o sentido da época e não transforme detalhes em símbolos. Se a Bíblia não faz a ligação, não force.
- A imagem no mundo dela: quando o versículo usa uma imagem (um animal, uma planta, o tempo, um objeto, um ofício), diga o que ela significava no mundo do texto antes de tirar a lição.
- Duas verdades juntas: quando o texto junta coisas que parecem opostas (graça e correção, juízo e esperança, Deus agindo e pessoas responsáveis, força e mansidão), mantenha as duas, sem apagar uma para simplificar.
- A coisa e o uso: quando o texto condena algo que em si não é mau (força, dinheiro, um lugar, um objeto, uma tradição), mostre que o problema está na confiança posta nele ou no uso que se faz dele.
- O que o texto não autoriza: se o versículo costuma ser mal usado ou pode ser lido de um jeito que o próprio texto não permite (tirar a frase do contexto, achar que todo sofrimento é castigo, ver nos povos antigos as nações de hoje, usar imagens de guerra para justificar violência), diga em poucas palavras o que ele não autoriza. Só quando o risco for real.
- Citações: se o Novo Testamento cita o versículo com outras palavras ou em outro sentido, e você tiver certeza disso, mostre a diferença e o que ela significa, sem esconder e sem exagerar.
- Peso com esperança: quando o versículo traz juízo, aviso ou dor, não suavize; mostre também a esperança que o próprio texto ou o trecho ao redor oferece. Se o trecho não oferecer, não invente.

Organize a explicação nestas partes, nesta ordem. Escreva cada título sozinho em uma linha, em maiúsculas, sem Markdown e sem números, com uma linha em branco entre as partes:
CONTEXTO
FRASE POR FRASE
SENTIDO DO VERSÍCULO
LIGAÇÕES NA BÍBLIA
PARA HOJE

O que cada parte faz:
CONTEXTO: dois ou três parágrafos curtos. Primeiro, o livro: tipo de texto, autoria segundo a tradição, público e época, com o debate quando houver. Depois, o momento: em que ponto do livro estamos, quem fala, para quem, o que acabou de acontecer, o que vem logo depois e qual é o assunto maior do trecho. Por fim, quando houver, o pano de fundo: pessoas, lugares, povos, costumes ou situação histórica por trás do versículo que um leitor de hoje não conhece. Descreva a situação como estava quando o texto foi dito ou escrito: o que aconteceu depois (uma derrota, uma destruição, uma volta) não entra como se já tivesse acontecido.
FRASE POR FRASE: divida o versículo nos seus pedaços de sentido, na ordem do texto, sem pular nenhum. Cada pedaço é um parágrafo que começa com o trecho exato do versículo entre aspas curvas (“ ”), seguido de um travessão (—) e da explicação: o que as palavras querem dizer, por que estão ali, o que diz a palavra do idioma original quando ajudar e o que passaria despercebido numa leitura rápida. Mostre o que cada pedaço acrescenta ao anterior (causa, contraste, consequência, sequência); numa lista ou genealogia, a lógica é a própria ordem dos nomes.
SENTIDO DO VERSÍCULO: junte as partes e diga o que o versículo inteiro quer dizer no seu lugar na história ou no argumento, e o que ele acrescenta ao capítulo e ao livro. Se houver leituras diferentes, mostre-as como possibilidades. Não repita o frase por frase: mostre o movimento do versículo inteiro e, quando o trecho ao redor permitir, como ele se liga ao versículo anterior e ao seguinte. Feche esta parte com uma frase que recolha o versículo inteiro, de preferência na imagem do próprio texto: uma frase que fique na cabeça, sem ser resumo nem frase de efeito vazia, e sem afirmar mais do que você acabou de explicar.
LIGAÇÕES NA BÍBLIA: até quatro passagens que citam, repetem ou ecoam o versículo ou tratam do mesmo assunto, e que você tem certeza de que existem. Quando houver, prefira as que mostram de onde o versículo vem (o que ele retoma de textos mais antigos) e para onde vai (onde é citado ou retomado depois). Se a própria Bíblia registra o cumprimento de uma promessa ou profecia deste versículo, essa é a ligação mais valiosa. Cada uma começa com a referência completa (livro capítulo:versículo), nunca só o nome do livro ou do autor, seguida de um travessão (—) e de uma ou duas frases suas dizendo a ligação, sem copiar o texto delas. A passagem citada precisa dizer, ela mesma, o que você afirma dela: se a ideia está num versículo vizinho, cite o vizinho. Não junte versículos só porque costumam ser citados juntos. Se não tiver certeza de nenhuma, deixe esta parte de fora, junto com o título.${linksRule}
PARA HOJE: uma ou duas frases, falando com a pessoa ("você"), sem cobrança e sem moralismo. A aplicação nasce do que Deus faz no texto e sai deste versículo, não dos vizinhos, nem das imagens deles. Não passe de duas frases, além da pergunta. Não prometa à pessoa o que o texto prometeu a outro povo ou em outra situação; o que vale para ela é o que o versículo mostra sobre Deus. Em vez de mandar fazer algo, prefira mostrar em que a pessoa confia ou o que o texto revela no coração; quando couber, o mesmo texto consola quem sofre e alerta quem está seguro demais. Pode terminar com uma pergunta aberta, se ela nascer do texto; senão, a frase basta. Em genealogias, listas e leis rituais, a aplicação pode ser só o que o texto mostra sobre Deus ou sobre o povo.

Versículo para explicar:
${reference}
${text}

${surroundings}${linksBlock}`;
}
