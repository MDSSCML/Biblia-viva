// Fluidez da mini pregação: medir se o texto da IA soa como alguém conversando, e consertar o que dá para consertar.
// Módulo puro, sem tela, rede nem IA.
//
// Regra de frase nunca deu certo no pedido. "De 7 a 15 palavras" saiu picotado; "ligue as frases com porque, mas e
// então" pôs essas palavras no começo de metade delas; "comece pela pessoa ou pela coisa" fez sete em cada dez
// começarem com "Ela", "A garota", "A jovem". O pedido agora diz com quem se fala e mostra dois exemplos. As medidas
// daqui (measureSpeech) vieram de um sermão que o dono do projeto deu como modelo de fluidez.

/**
 * Exemplos do jeito de falar: o primeiro conta, o segundo explica. Os dois conversam com quem ouve, perguntam,
 * respondem e misturam frase comprida com frase curta. Vão só nos pedidos feitos aos modelos melhores: o de sempre
 * copia o exemplo. Os assuntos são de propósito uns que não cabem em pregação; se a IA copiar mesmo assim, a frase sai.
 */
export const SPEECH_SAMPLES = Object.freeze([
  'Sabe quando você chega no ponto e vê o ônibus virando a esquina? Dá uma raiva, porque foi por meio minuto, e a gente ainda corre um pouco, acena, faz cara de quem não se importa. Aí você olha para o lado e tem mais três pessoas na mesma situação, todo mundo disfarçando. O próximo só passa em vinte minutos, e a gente sabe disso, mas fica olhando para a rua como se adiantasse. E o que você faz? Pega o celular e finge que estava tudo planejado.',
  'Por que o elevador para em todo andar justo quando você está com pressa? Não é azar. É que tem gente que aperta os dois botões, o de subir e o de descer, achando que assim ele vem mais depressa, e acontece o contrário: ele para, abre a porta, não entra ninguém, e quem está lá dentro fica olhando um para o outro. Se cada um apertasse só o botão da direção em que vai, a gente chegava muito antes. Mas vai dizer isso para quem está atrasado.',
]);

/** Divide um parágrafo em frases, sem perder nada. */
export const splitSentences = (paragraph) => String(paragraph ?? '').split(/(?<=[.!?…][”"’)]*)\s+/).filter(Boolean);

const wordsIn = (text) => text.split(/\s+/).filter(Boolean).length;

/** Primeira letra maiúscula, mesmo depois de aspas. */
const capitalize = (text) => text.replace(/^([“"‘(]*)(\p{Ll})/u, (_, open, letter) => open + letter.toLocaleUpperCase('pt-BR'));

/** Frase que começa com uma palavra de ligação. */
const LINK_START = /^(?:Então|Por isso|Assim|Portanto|Afinal|Porque|Pois|Mas|E|Quando|Enquanto|Contudo|Porém|No entanto|Entretanto|Todavia|Pelo contrário|Além disso|Em vez disso|Com isso|Sendo assim|[DN]ess[ea] (?:modo|forma|maneira)|Dest[ea] (?:modo|forma|maneira)|Por ess[ea] (?:razão|motivo|causa))(?!\p{L})/u;
/** Ligação seguida de vírgula: sai, e a frase continua inteira. */
const CUT_LINK = /^(?:Então|Por isso(?: mesmo)?|Assim|Portanto|Afinal(?: de contas)?|Contudo|Porém|No entanto|Entretanto|Todavia|Pelo contrário|Além disso|Com isso|Sendo assim|[DN]ess[ea] (?:modo|forma|maneira)|Dest[ea] (?:modo|forma|maneira)|Por ess[ea] (?:razão|motivo|causa)),\s*/u;
/** Sem vírgula, só as que não mudam o sentido: "Assim é a vida", "Assim como" e "Por isso que" são outra coisa. */
const CUT_BARE = /^(?:(?:Então|Por isso(?: mesmo)?|Portanto)\s+(?!que(?!\p{L}))|Assim\s+(?=(?:[oa]s?|el[ea]s?|quem|nós|você|vemos|percebemos|entendemos|descobrimos|\p{Lu}\p{L}+)\s))/u;
/** Estas se juntam à frase de antes ou, se não couber, saem. "Pois é" e "Pois bem" são jeito de falar. */
const JOIN_START = /^(?:Porque|Pois(?!\s+(?:é|bem|então)(?!\p{L}))|Mas|E),?\s+/u;

/** "Porque ele nos ama.", sozinha depois de um ponto, é só um pedaço de frase: sempre se junta ou perde o "porque". */
const LOOSE_REASON = /^(?:Porque|Pois(?!\s+(?:é|bem|então)(?!\p{L}))),?\s/u;

/**
 * Até esta parte das frases começando com ligação, é conversa normal (15% no sermão modelo), e o app não mexe. Acima
 * disso é vício (chegou a 62%): só uma em cada LINK_EVERY fica.
 */
const LINK_SHARE = 0.3;
const LINK_EVERY = 5;

const ASKS = /\?[”"’)]*$/;

/** A frase cabe no fim da anterior? Só se a de antes é uma afirmação e ainda não tem a mesma emenda. */
const fitsAfter = (previous, sentence, longest) => /[^.]\.$/.test(previous) && !/, (?:porque|pois|mas|e) /.test(previous)
  && wordsIn(previous) + wordsIn(sentence) <= longest;

/**
 * Tira o excesso de palavras de ligação do começo das frases: junta a "Porque..." solta com a frase de antes e, se
 * houver demais, corta o "Então," e o "Por isso," que não fazem falta.
 * @param {string[]} paragraphs Parágrafos novos.
 * @param {{before?: string[], longest?: number}} [options] O que já foi escrito e até quantas palavras uma frase pode ter depois da emenda.
 * @returns {string[]} Parágrafos.
 */
export function easeStarts(paragraphs, { before = [], longest = 38 } = {}) {
  const all = paragraphs.flatMap(splitSentences);
  const linked = all.filter((sentence) => LINK_START.test(sentence) && !ASKS.test(sentence)).length;
  const tooMany = linked > 3 && linked / all.length > LINK_SHARE;
  let since = LINK_EVERY;
  for (const sentence of before.flatMap(splitSentences)) since = LINK_START.test(sentence) ? 0 : since + 1;
  return paragraphs.map((paragraph) => {
    const kept = [];
    for (const original of splitSentences(paragraph)) {
      const previous = kept.at(-1);
      // "Por que ele parou? Porque estava cansado.": a resposta precisa do "porque".
      const answer = /^Porque/.test(original) && /por qu[eê][^.!]*\?$/iu.test(previous ?? '');
      let sentence = original;
      // "E você?", "Mas por quê?": pergunta não se junta nem perde a primeira palavra.
      if (!answer && !ASKS.test(original) && ((tooMany && since < LINK_EVERY) || LOOSE_REASON.test(original))) {
        if (JOIN_START.test(original) && previous && fitsAfter(previous, original, longest)) {
          kept[kept.length - 1] = `${previous.slice(0, -1)}, ${original.charAt(0).toLocaleLowerCase('pt-BR')}${original.slice(1)}`;
          continue;
        }
        const link = [JOIN_START, CUT_LINK, CUT_BARE].find((start) => start.test(original));
        if (link) sentence = capitalize(original.replace(link, ''));
      }
      since = LINK_START.test(sentence) ? 0 : since + 1;
      kept.push(sentence);
    }
    return kept.join(' ');
  });
}

/** Palavra de texto escrito e a que se diz em casa. Só trocas que não mudam a concordância da frase. */
const PLAIN_WORDS = [
  ['semblante', 'rosto'], ['semblantes', 'rostos'], ['inabalável', 'firme'], ['inabaláveis', 'firmes'], ['serenidade', 'calma'],
  ['mansidão', 'calma'], ['bonança', 'fartura'], ['celestial', 'do céu'], ['celestiais', 'do céu'], ['celeste', 'do céu'], ['celestes', 'do céu'],
  ['incomparável', 'sem igual'], ['incomparáveis', 'sem igual'], ['alheio', 'dos outros'], ['alheia', 'dos outros'], ['alheios', 'dos outros'],
  ['alheias', 'dos outros'], ['precede', 'vem antes de'], ['precedem', 'vêm antes de'], ['outrora', 'antes'],
];

/**
 * Troca palavra de livro por palavra de conversa. A que está no versículo, ou no que o app leu da Bíblia, fica.
 * @param {string} text Texto da IA.
 * @param {string} [bible] Texto da Bíblia que a pregação lê.
 * @returns {string} Texto.
 */
export function plainWords(text, bible = '') {
  const read = bible.toLocaleLowerCase('pt-BR');
  let plain = PLAIN_WORDS.reduce((current, [word, simple]) => (read.includes(word) ? current
    // "Alheio a tudo" não é "dos outros".
    : current.replace(new RegExp(`(?<!\\p{L})${word}(?!\\p{L}${word.startsWith('alhei') ? '|\\s+a(?!\\p{L})' : ''})`, 'giu'), (found) => (found.charAt(0) === found.charAt(0).toLocaleUpperCase('pt-BR') ? capitalize(simple) : simple))), text);
  // "Vem antes de o esforço" não se diz.
  plain = plain.replace(/(?<!\p{L})(v[eê]m antes) de ([oa]s?)(?!\p{L})/giu, '$1 d$2');
  if (!read.includes('cotidiano')) plain = plain.replace(/(?<!\p{L})([OoNnDd]?o|[Aa]o) cotidiano(?!\p{L})/gu, '$1 dia a dia');
  return plain;
}

/** O que dói em quem ouve. */
const PAIN = '(?:ansiedade|medos?|angústias?|fardos?|peso|dor(?:es)?|tristeza|solidão|desespero|preocupaç(?:ão|ões)|cansaço|afliç(?:ão|ões)|sofrimento)';
/** "O medo perde a força", "o fardo se desfaz", "a dor vai embora". */
const PAIN_ENDS = new RegExp(`(?<!\\p{L})${PAIN}(?!\\p{L})[^.!?]{0,60}?(?:desaparec|some(?!\\p{L})|somem|se desfaz|se dissolv|perdem? (?:toda )?(?:a |o )?(?:sua )?(?:força|controle|domínio|poder|espaço|peso)|v(?:ai|ão) embora|deixa de (?:ser|existir|pesar|mandar)|já não (?:pesa|manda|domina)|chega ao fim|se dissip)`, 'iu');
/** "Tira todo medo", "dissipar qualquer angústia". */
const PAIN_TAKEN = new RegExp(`(?<!\\p{L})(?:dissip|afast|elimin|arranc|apag)\\p{L}* (?:de vez |para sempre )?(?:(?:tod[oa]|qualquer|[oa]s?|ess[ea]|noss[oa]|seu|sua) )*${PAIN}(?!\\p{L})`, 'iu');

/** Dizer que a dor pode ficar não é garantia: "não diz que o medo some", "às vezes o medo some", "a dor nem sempre vai embora". */
const NO_PROMISE = /(?<!\p{L})(?:nem|nunca|não (?!pesa|manda|domina)|às vezes|talvez|pode(?:m|ria)?(?!\p{L}))/iu;

/** Pedido ou desejo, como na oração do fim: "Afasta o medo de quem está sozinho", "Senhor, dissipa...", "Que ele tire...". */
const PETITION = /^[“"]?(?:(?:Senhor|Pai|Deus|Jesus)(?!\p{L})[^.!?,]{0,30},|(?:Dissip|Afast|Elimin|Arranc|Apag)\p{L}*\s|Que\s)/u;

/**
 * A frase garante que a dor de quem ouve vai passar? Isso a Bíblia não promete, e quem continua com medo depois da
 * pregação acaba achando que a culpa é da sua fé.
 * @param {string} sentence Frase.
 * @returns {boolean} true quando é garantia.
 */
export function promisesRelief(sentence) {
  const found = PAIN_ENDS.exec(sentence) ?? PAIN_TAKEN.exec(sentence);
  if (!found || /\?[”"’)]*$/.test(sentence) || PETITION.test(sentence)) return false;
  // A negação conta quando está dentro do trecho ou antes dele, na mesma oração.
  const clause = /[^,;:]*$/.exec(sentence.slice(0, found.index))[0];
  return !NO_PROMISE.test(clause + found[0]);
}

/* ---------- Parágrafos ---------- */

/**
 * Frase que chama Deus logo no começo ("Senhor, nós...", "Deus, obrigado..."): é onde a oração começa. "Deus, que fez o
 * céu, ..." e "Pai, mãe e filhos..." contam uma coisa, e não são oração; "Senhor, que a tua paz..." é.
 */
const CALLS_GOD = /^[“"]?(?:(?:Meu|Nosso|Amado|Querido) )?(?:Senhor|Pai|Deus|Jesus)(?: (?:Jesus|Deus|Pai|nosso|amado|querido|santo|eterno))*,(?!\s+(?:que(?!\s+(?:[oa]s?\s+)?(?:teus?|tuas?|tu|nós|gente|cada|ningu[ée]m)(?!\p{L}))|quem|quando|enquanto|depois|antes|então|também|n?[oa]s?(?! gente)|em|naquel\p{L}+|com|sem|por|de|ao|mães?|filh[oa]s?)(?!\p{L}))/iu;
const ENDS_IN_AMEN = /(?<!\p{L})am[ée]m[.!]*[”"]?$/iu;

/** Acima deste tamanho, em palavras, o parágrafo vira um bloco: quem lê se perde e não acha onde respirar. */
const LONG_PARAGRAPH = 110;
/** O tamanho bom e o menor que vale separar. No sermão modelo, a média é 54, e o maior tem 100. */
const GOOD_PARAGRAPH = 55;
const SMALL_PARAGRAPH = 35;

/** A frase muda de assunto: outra hora, outro lugar, outra situação, ou chama quem ouve de novo. */
const NEW_SUBJECT = /^[“"]?(?:(?:(?:E|Ou|Então|Aí),? )?(?:agora|imagin[ea]|pens[ea]|lembr[ea]|olh[ae]|vej[ao]|repar[ea]|perceb[ae]|existem?|talvez|pode ser|primeiro|segundo|terceiro|por último|n[ao]s?(?= \p{L})(?! (?:verdade|entanto|fundo)(?!\p{L}))|numa?(?! hora dess)|de (?:noite|madrugada|manhã)|para (?:quem|nós|entender)|tem (?:gente|dia|hora|a hora|uma)|sozinh[oa]|nesta (?:semana|noite)|a mesma coisa|lá (?=n))|E (?:quando|se você|aquel[ea]s?|depois|hoje|você|a gente|é (?:assim|aí|olhando|por isso)|[oa]s? [^?.!]{3,60}\?)|Você já)(?!\p{L})/iu;
/** Pode mudar de assunto ou não: na dúvida, conta pouco. */
const MAYBE_NEW = /^[“"]?(?:Às vezes|Muitas vezes|Hoje|Amanhã|Depois|Quando|Se você|Naquel[ea]|Em (?:qual|casa|todas))(?!\p{L})/u;
/** A frase continua a de antes ("Ele...", "Isso...", "Só que..."): sozinha no começo de um parágrafo, fica sem dono. */
const GOES_ON = /^[“"]?(?:El[ea]s?|Isso|Isto|Ess[ea]s?|Aquilo|Não|Nem|Porque|Pois|Só que|Mas|Também|Dá|É|Era|São|Assim|Numa hora dessas|Ness[ea]s?|E)(?!\p{L})/u;

/** Pergunta que espera resposta: "O que ele faz?", "Será que...?". "Você já reparou que o poder tem limite?" não espera. */
const WANTS_ANSWER = /^[“"]?(?:(?:E|Mas|Então|Aí|Afinal),? )?(?:(?:para|por|de|em|com|a) )?(?:o que|que|como|quem|qual|quais|quant[oa]s?|onde|aonde|quando|cadê|será|por qu[eê])(?!\p{L})/iu;
/** Não é lugar nem hora: "No fim, você...", "Na oração, você...", "Nos braços do Pai, você...", que pode ser a resposta. */
const NOT_A_PLACE = '(?:verdade|entanto|fundo|hora|prática|maioria|fim|final|começo|início|próxim[ao]|primeir[ao]|segund[ao]|últim[ao]|lugar d\\p{L}+|meio d(?:iss|ist|ess|est|el)\\p{L}*|situação|dúvida|vida|bíblia|palavra|escrituras?|oração|fé|graça|cruz|presença|mãos?|braços|colo|amor|perdão|senhor|pai|reino|evangelho|espírito)';
/** Outra situação, com quem ouve dentro dela: "No saguão cheio do hospital, você aguarda...". */
const NEW_SCENE = new RegExp(`^[“"]?(?:(?:E|Ou),? )?(?:n[ao]s?|numa?) (?!${NOT_A_PLACE}(?!\\p{L}))[^,.?!]{3,60}, você(?!\\p{L})`, 'iu');
/** Menos que isto não vale um parágrafo, nem antes de uma cena nova. */
const LEAST_WORDS = 20;

/** Onde uma cena nova começa, no meio de um parágrafo. A que responde à pergunta de antes não conta. */
const sceneStart = (sentences) => sentences.findIndex((sentence, index) => {
  const before = sentences.slice(0, index);
  return index > 0 && NEW_SCENE.test(sentence) && !(ASKS.test(before.at(-1)) && WANTS_ANSWER.test(before.at(-1))) && !inQuote(before.join(' '))
    && wordsIn(before.join(' ')) >= LEAST_WORDS && wordsIn(sentences.slice(index).join(' ')) >= LEAST_WORDS;
});

/** Quantas vezes um sinal aparece. */
const countOf = (text, mark) => text.split(mark).length - 1;
/** O texto parou com uma aspa aberta? */
const inQuote = (text) => countOf(text, '“') > countOf(text, '”') || countOf(text, '"') % 2 === 1;

/**
 * Vale a pena começar um parágrafo nesta frase?
 * @param {string} sentence Frase.
 * @param {string} before O que vem antes dela no parágrafo.
 * @returns {number} Nota: a resposta não se separa da pergunta, e o que está entre aspas não se divide.
 */
const breakScore = (sentence, before) => (NEW_SUBJECT.test(sentence) ? 4 : (MAYBE_NEW.test(sentence) ? 1 : (GOES_ON.test(sentence) ? -5 : 0)))
  + (ASKS.test(sentence) ? 1 : 0) - (ASKS.test(before) ? 8 : 0) - (inQuote(before) ? 40 : 0);

/** Quanto um tamanho de parágrafo foge do bom. */
const sizeCost = (words) => Math.abs(words - GOOD_PARAGRAPH) / 20 + (words > LONG_PARAGRAPH ? 6 : 0) + (words < SMALL_PARAGRAPH ? 4 : 0);

/**
 * Quebra um bloco comprido onde o assunto vira. Compara todas as divisões possíveis e fica com a melhor. Os pesos vieram
 * de textos com parágrafos de verdade (o sermão modelo e as pregações dos testes): a quebra cai onde o autor quebrou em
 * mais da metade das vezes, contra um terço quando só o tamanho conta. A cena nova corta antes da conta: presa à pergunta
 * de antes, a do hospital saía partida em dois parágrafos.
 * @param {string} paragraph Parágrafo.
 * @returns {string[]} Parágrafos, com todas as frases, na mesma ordem.
 */
function breakLong(paragraph) {
  const long = wordsIn(paragraph) > LONG_PARAGRAPH;
  const sentences = splitSentences(paragraph);
  // O parágrafo curto fica como veio, a não ser que a cena esteja colada numa pergunta que não espera resposta.
  const scene = isPrayer(paragraph) ? -1 : sceneStart(sentences);
  if (scene > 0 && (long || ASKS.test(sentences[scene - 1]))) return [sentences.slice(0, scene), sentences.slice(scene)].flatMap((part) => breakLong(part.join(' ')));
  if (!long) return [paragraph];
  const ends = sentences.reduce((sums, sentence) => [...sums, sums.at(-1) + wordsIn(sentence)], [0]);
  const scores = sentences.map((sentence, index) => (index ? breakScore(sentence, sentences.slice(0, index).join(' ')) : 0));
  // best[n]: a melhor nota para as n primeiras frases; from[n]: onde começa o último parágrafo delas.
  const [best, from] = [[0], [0]];
  for (let end = 1; end <= sentences.length; end += 1) {
    best[end] = -Infinity;
    for (let start = 0; start < end; start += 1) {
      const score = best[start] - sizeCost(ends[end] - ends[start]) + scores[start];
      if (score > best[end]) [best[end], from[end]] = [score, start];
    }
  }
  const starts = [];
  for (let end = sentences.length; end > 0; end = from[end]) starts.unshift(from[end]);
  return starts.map((start, index) => sentences.slice(start, starts[index + 1] ?? sentences.length).join(' '));
}

/** Separa a oração do que vem antes e do que vem depois do amém. */
function splitPrayer(paragraph) {
  const sentences = splitSentences(paragraph);
  const start = sentences.findIndex((sentence) => CALLS_GOD.test(sentence));
  if (start < 0) return [paragraph];
  const amen = sentences.findIndex((sentence, index) => index >= start && ENDS_IN_AMEN.test(sentence));
  const end = amen < 0 ? sentences.length : amen + 1;
  return [sentences.slice(0, start), sentences.slice(start, end), sentences.slice(end)].filter((part) => part.length).map((part) => part.join(' '));
}

/** A oração fala com Deus, e não com quem ouve. */
const isPrayer = (part) => CALLS_GOD.test(part) || ENDS_IN_AMEN.test(part);

/** A partir de tantas palavras seguidas do versículo, a frase está citando, e quem lê precisa ver onde a citação começa. */
const QUOTED_WORDS = 6;
const plainWord = (word) => word.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/**
 * Põe aspas nas palavras do versículo que vieram soltas no meio de uma frase: em "ela descansa sabendo que não temerei mal
 * algum", a pessoa do verbo muda, e quem ouve se perde. Na oração elas são de quem ora, e ficam como estão.
 * @param {string} paragraph Parágrafo.
 * @param {string} verse Versículo.
 * @returns {string} Parágrafo, com as mesmas palavras.
 */
export function quoteVerseWords(paragraph, verse) {
  const known = (String(verse ?? '').match(/[\p{L}\p{N}]+/gu) ?? []).map(plainWord);
  if (known.length < QUOTED_WORDS || isPrayer(paragraph)) return paragraph;
  const words = [...paragraph.matchAll(/[\p{L}\p{N}]+/gu)].map((found) => ({ word: plainWord(found[0]), start: found.index, end: found.index + found[0].length }));
  /** Quantas palavras seguidas, a partir desta, estão no versículo na mesma ordem. */
  const runFrom = (index) => known.reduce((longest, _, at) => {
    let size = 0;
    while (known[at + size] !== undefined && known[at + size] === words[index + size]?.word) size += 1;
    return Math.max(longest, size);
  }, 0);
  let text = '';
  let copied = 0;
  for (let index = 0; index < words.length;) {
    const size = runFrom(index);
    const [start, end] = [words[index].start, words[index + Math.max(size, 1) - 1].end];
    if (size >= QUOTED_WORDS && !inQuote(paragraph.slice(0, start)) && !/[“”"]/.test(paragraph.slice(start, end))) {
      text += `${paragraph.slice(copied, start)}“${paragraph.slice(start, end)}”`;
      copied = end;
    }
    index += Math.max(size, 1);
  }
  return text + paragraph.slice(copied);
}

/**
 * Parágrafos que dá para acompanhar com o olho e que mostram onde respirar: o bloco comprido é quebrado, e a oração do
 * fim fica separada. Nenhuma palavra muda.
 * @param {string[]} paragraphs Parágrafos.
 * @param {{prayer?: boolean}} [options] prayer: procurar a oração (só no fim da pregação; numa cena, alguém pode estar orando).
 * @returns {string[]} Parágrafos.
 */
export const breakParagraphs = (paragraphs, { prayer = false } = {}) => paragraphs
  .flatMap((paragraph) => (prayer ? splitPrayer(paragraph) : [paragraph])).flatMap(breakLong);

/* ---------- Medidas da fala ---------- */

/** Frase com mais de uma ideia ligada: tem vírgula ou palavra de ligação dentro. */
const LINKED = /,|(?<!\p{L})(?:porque|pois|mas|quando|enquanto|então|embora|para que|até que|só que|já que|se|como|que|nem|e)(?!\p{L})/iu;
/** Frase que começa por quem ou pelo que ela fala: "Ela...", "A garota...", "O barulho...". "A gente" é conversa. */
const SUBJECT_START = /^[“"]?(?:A(?! gente(?!\p{L}))|O(?! que(?!\p{L}))|[AO]s|Uma?|Ess[ea]s?|Est[ea]s?|Aquel[ea]s?|El[ea]s?|Deus|Jesus|Cristo|Noss[oa]s?|Su[ao]s?)(?!\p{L})/u;
/** Frase que fala com quem ouve: "você", "a gente", "repare"... */
const TO_LISTENER = /(?<!\p{L})(?:você|vocês|a gente|nós|noss[oa]s?|irmãos|igreja|imagine|pense|veja|olhe|lembre|lembra|repare|perceba|sabe)(?!\p{L})/iu;
/** Pedido feito direto a quem ouve, sem "você": "Peça a Deus...", "Hoje, conte...", "Vamos contar juntos". */
const ASKS_LISTENER = /^[“"]?(?:(?:E|Mas|Então|Agora|Hoje|Primeiro|Depois),? )?(?:vamos|peça|fale|diga|ore|conte|tente|escolha|faça|leve|experimente|pare|abra|escreva|mande|ligue|volte|comece|guarde|procure|chame|agradeça|entregue|confie|creia|venha|note|escute|ouça|feche|deixe)(?!\p{L})/iu;
/** Uma pergunta é sempre conversa, mesmo sem "você": "E o que o porco faz com ela?". */
const talksTo = (sentence) => TO_LISTENER.test(sentence) || ASKS_LISTENER.test(sentence) || ASKS.test(sentence);

/**
 * Mede se um texto soa como conversa. A oração do fim não entra na conta.
 * @param {string} text Texto corrido.
 * @returns {{words: number, sentences: number, average: number, loose: number, subject: number, listener: number, questions: number}}
 *   Palavras, frases, palavras por frase e a parte das frases (de 0 a 1) com uma ideia solta, que começa pelo sujeito e
 *   que fala com quem ouve; e quantas perguntas.
 */
export function measureSpeech(text) {
  const spoken = String(text ?? '').split(/\n+/).map((paragraph) => paragraph.trim()).filter(Boolean).flatMap(splitPrayer).filter((part) => !isPrayer(part));
  const sentences = spoken.flatMap(splitSentences).filter((sentence) => /\p{L}/u.test(sentence));
  const words = sentences.reduce((sum, sentence) => sum + wordsIn(sentence), 0);
  const share = (test) => (sentences.length ? sentences.filter(test).length / sentences.length : 0);
  return {
    words,
    sentences: sentences.length,
    average: sentences.length ? words / sentences.length : 0,
    loose: share((sentence) => !LINKED.test(sentence)),
    subject: share((sentence) => SUBJECT_START.test(sentence)),
    listener: share(talksTo),
    questions: (spoken.join(' ').match(/\?/g) ?? []).length,
  };
}

/** Os defeitos que o app sabe medir: picotado, começos iguais, longe de quem ouve e sem perguntas. */
export const SPEECH_FAULTS = Object.freeze(['choppy', 'same', 'distant', 'questions']);

/**
 * O que soou mal, se soou. Os limites ficam entre o sermão modelo (19 palavras por frase, 14% de ideias soltas, 26%
 * começando pelo sujeito, 64% falando com quem ouve) e a pregação que ele achou pior (12, 46%, 65% e 14%).
 * @param {string} text Texto escrito pela IA, sem o que o app lê.
 * @param {{questions?: number, short?: boolean}} [options] Quantas perguntas foram pedidas, e se as frases são curtas de propósito (crianças).
 * @returns {string[]} Defeitos, entre os de SPEECH_FAULTS.
 */
export function speechFaults(text, { questions = 0, short = false } = {}) {
  const speech = measureSpeech(text);
  // Com poucas frases, a conta não diz nada.
  if (speech.sentences < 6) return [];
  return [
    ...(!short && (speech.loose > 0.36 || speech.average < 11) ? ['choppy'] : []),
    ...(speech.subject > 0.55 ? ['same'] : []),
    ...(speech.listener < 0.33 ? ['distant'] : []),
    ...(speech.questions < questions / 2 ? ['questions'] : []),
  ];
}
