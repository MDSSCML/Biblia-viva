import { endsSentence } from './daily-word.mjs';
import {
  breakParagraphs, easeStarts, plainWords, promisesRelief, quoteVerseWords, speechFaults, SPEECH_FAULTS, SPEECH_SAMPLES, splitSentences,
} from './sermon-speech.mjs';
import { quoteVerse } from './study-ui.mjs';
import { JESUS_SPEAKS } from './voices.mjs';

/**
 * Mini pregação a partir de um versículo: tipos de culto, minutos e montagem do texto em partes.
 *
 * - O padrão do app continua sendo o "versículo a fundo" (tipo "pessoal"): quem não mexe em "Ajustar"
 *   recebe o mesmo estudo de sempre, com o mesmo pedido à IA.
 * - O tipo de culto muda para quem se fala, o tom e o jeito de terminar (SERMON_KINDS).
 * - Os minutos viram quantidade de palavras (WORDS_PER_MINUTE).
 * - Um pedido faz o plano e outro confere o plano com a Bíblia, com o texto real das passagens que ele cita (quem
 *   busca é o app). Conferir dez linhas é mais fácil do que conferir a pregação.
 * - Depois, um modelo melhor escreve o caminho inteiro (SERMON_STEPS) de uma vez, com a mesma voz do começo ao fim.
 *   Escrita em pedaços, cada um por um modelo, a pregação não fluía: repetia ideias e trocava de assunto na emenda.
 *   Quando nenhum deles responde, o modelo de sempre escreve um passo por pedido: ele se perde com pedido grande.
 * - A parte da Bíblia é dita pelo app (spokenPlan): quem fala com quem, o versículo, o que vem antes e depois e a
 *   passagem que desfaz um engano. O texto é o da própria Bíblia: a IA só escolhe quais versículos ler. Quando era
 *   ela que resumia, a frase saía torcida ("Jesus explica que não enviou o seu Filho", em João 3:17, onde quem
 *   enviou foi Deus). Quem cuida da ordem, do tamanho e do versículo também é o app.
 *
 * Este arquivo não depende do navegador nem da IA (o pedido fica em src/sermon-prompt.mjs).
 */

/**
 * Palavras por minuto de fala, com as pausas de quem prega. Numa conversa, adultos brasileiros falam umas 130 (Santos
 * e outros, Revista Brasileira de Ciências da Saúde, 2019); no púlpito, com pausa e ênfase, é menos.
 */
export const WORDS_PER_MINUTE = 110;

/** Minutos que a pessoa pode escolher. */
export const SERMON_MINUTES = [5, 10, 15, 20, 30];

/** Tempo que já vem marcado quando a pessoa escolhe um culto. */
export const DEFAULT_MINUTES = 10;

/** Tipo que já vem marcado: o estudo de sempre, sem pregação. */
export const PERSONAL_KIND = 'pessoal';

/**
 * Plano da pregação: o nome de cada linha na resposta da IA e o campo no app. ANTES, DEPOIS e PROVA são só o
 * endereço de versículos, e o app lê o texto deles; QUEM e ENGANO são ditas como voltam da conferência; as outras
 * alimentam os passos, e cada um usa só as suas.
 */
export const PLAN_LINES = [
  ['QUEM', 'who'], ['ANTES', 'before'], ['DEPOIS', 'after'], ['CENTRO', 'center'], ['PROMESSA', 'promise'], ['ASSUNTO', 'subject'],
  ['VERDADE', 'truth'], ['OUTRA', 'otherTruth'], ['ENGANO', 'mistake'], ['PROVA', 'proof'], ['TÍTULO', 'title'],
  ['ABERTURA', 'opening'], ['SITUAÇÕES', 'life'], ['CORAÇÃO', 'heart'], ['FIM', 'closing'], ['CONVITE', 'invite'],
  ['PASSAGEM', 'passage'], ['DÚVIDA', 'doubt'],
];
export const PLAN_FIELDS = PLAN_LINES.map(([, field]) => field);
/**
 * Linhas que a conferência pode corrigir: as de fatos da Bíblia, o título, que promete com facilidade o que o
 * versículo não promete, o convite, que saía sem nada a ver com o versículo, e a VERDADE, que não pode contrariar a
 * Bíblia. Desta, a correção só vale quando não piora a frase (chooseTruth): a conferência já a trocou pelo versículo
 * ao pé da letra ("A água é obtida por poços cavados"). CENTRO fica de fora pelo mesmo motivo ("Pérolas e coisas
 * santas significam aquilo que é santo").
 */
export const CHECKED_FIELDS = ['who', 'before', 'after', 'promise', 'truth', 'mistake', 'proof', 'title', 'invite', 'passage'];
/** Linhas que podem citar outra passagem da Bíblia: o app busca o texto dela. */
const CITING_FIELDS = ['who', 'proof', 'passage'];
/** Linhas que os passos usam. As outras são só do app e não vão com eles. */
const STEP_FIELDS = ['center', 'promise', 'subject', 'truth', 'mistake', 'opening', 'life', 'heart', 'closing', 'invite', 'passage', 'doubt'];

/** Limites dos campos enviados à IA (conferidos também no servidor local). */
export const SERMON_LIMITS = { field: 700, voice: 300, book: 1600, quotes: 4000, ready: 4000, previous: 60000, rewrite: 20000, minWords: 60, maxWords: 500 };

/**
 * Tipos de culto. label e hint aparecem na tela; audience (para quem e em que tom) e ending (como termina) vão no
 * pedido à IA. invite (opcional) vai no do plano e diz que convite este culto pede. prays (opcional) diz que ele
 * termina orando, e o fim ganha mais espaço; faith (opcional), que ele chama a crer em Jesus, e o pedido lembra que é
 * pela fé que se chega a Deus; short (opcional), que as frases são curtas. firstQuestion (opcional) é a primeira
 * pergunta para conversar, posta pelo app: a da IA pedia nomes que o versículo não diz. Para criar um tipo novo, basta
 * uma linha aqui.
 *
 * Não ponha lista de exemplos em audience nem em ending: a IA copia a lista. "Graça, pecado, salvação, aliança"
 * virou três definições no fim de uma pregação, e "escola, faculdade, primeiro emprego, redes sociais", um
 * parágrafo inteiro de outra.
 */
export const SERMON_KINDS = [
  {
    id: 'domingo',
    label: 'Culto de domingo',
    hint: 'Para a igreja toda, com exemplos de casa e do trabalho.',
    audience: 'uma igreja inteira, com gente de todas as idades. Tom caloroso e firme. Explique o que for preciso, sem parecer aula.',
    ending: 'Termine com o convite e com uma última frase curta, fácil de lembrar.',
  },
  {
    id: 'ensino',
    label: 'Ensino',
    hint: 'Explica mais: o contexto, as palavras e as passagens ligadas.',
    audience: 'pessoas que vieram aprender a Bíblia. Tom calmo e claro de bom professor, que mostra o porquê de cada coisa, sem linguagem de livro.',
    ending: 'Termine recolhendo, em uma ou duas frases, o que foi aprendido e o que isso muda em quem ouviu.',
  },
  {
    id: 'jovens',
    label: 'Jovens',
    hint: 'Linguagem direta, com exemplos da vida deles.',
    invite: 'É uma coisa simples para fazer nesta semana.',
    audience: 'jovens, de adolescentes a jovens adultos. Tom direto, próximo e sincero, com situações da vida deles. Sem gíria forçada, sem bronca e sem tratar o jovem como problema.',
    ending: 'Termine com uma coisa simples para fazer nesta semana, que só faça sentido por causa deste versículo. Como convite, e não como cobrança.',
  },
  {
    id: 'oracao',
    label: 'Oração',
    hint: 'Mais sereno; termina com uma oração.',
    prays: true,
    invite: 'É um pedido que todos possam fazer a Deus em oração.',
    audience: 'pessoas reunidas para orar, algumas em dias difíceis. Tom sereno e acolhedor, com pouca explicação.',
    ending: 'Termine com uma oração curta, em nome de todos ("Senhor, nós..."), que nasça deste versículo.',
  },
  {
    id: 'celula',
    label: 'Célula',
    hint: 'Conversa de grupo pequeno; termina com perguntas para todos.',
    audience: 'um grupo pequeno, reunido numa casa, em que todos se conhecem. Tom de conversa, com palavras simples.',
    ending: 'Termine passando a palavra ao grupo com naturalidade. Depois do último parágrafo, escreva numa linha sozinha PARA CONVERSAR e, embaixo, três perguntas abertas, uma por linha, sem números: a primeira, sobre a verdade da pregação; as outras duas, sobre situações concretas da vida, sem obrigar ninguém a se expor. Nenhuma pede nome, lista ou fato da história.',
    firstQuestion: 'O que mais chamou a sua atenção neste versículo?',
  },
  {
    id: 'evangelistico',
    label: 'Evangelístico',
    hint: 'Para visitantes, sem palavras de igreja; termina com um convite e uma oração.',
    prays: true,
    faith: true,
    invite: 'É para crer em Jesus.',
    audience: 'pessoas que talvez nunca tenham aberto uma Bíblia e não conhecem a história. Tom acolhedor e honesto, sem ar de superioridade e sem palavras que só se ouvem na igreja.',
    ending: 'Termine com um convite claro e sem pressão para crer em Jesus, ligado a este versículo do jeito que a própria Bíblia liga. Chame quem quiser a dizer isso a Jesus ali mesmo, em silêncio, com as próprias palavras, e feche com uma oração de duas ou três frases. Não use medo e não prometa uma vida sem problemas.',
  },
  {
    id: 'familia',
    label: 'Família',
    hint: 'Tom de casa; vale também para quem mora só.',
    invite: 'É um gesto simples, que cabe em qualquer casa.',
    audience: 'famílias de todo tipo, e também quem mora só. Tom de casa, simples e próximo. Não mostre uma família perfeita e não use o versículo para pôr culpa em alguém.',
    ending: 'Termine com um gesto simples, ligado à verdade da pregação, que caiba em qualquer casa. Como convite.',
  },
  {
    id: 'criancas',
    label: 'Crianças',
    hint: 'Frases curtas, contado como história.',
    short: true,
    invite: 'É uma coisa que uma criança consegue fazer.',
    audience: 'crianças de uns 6 a 11 anos. Palavras que elas usam e tom alegre. Conte a cena como história, só com o que está no texto, e faça de vez em quando uma pergunta que elas possam responder em voz alta. Não assuste e não deixe a criança com culpa; se o assunto for pesado, diga com cuidado e em poucas palavras.',
    ending: 'Termine com uma frase curta, fácil de guardar, que elas possam repetir.',
  },
];

/**
 * O caminho da pregação: do texto até a pessoa, e de volta ao texto. É a "abertura de visão" do versículo a
 * fundo com mais espaço. `from` é a partir de quantos minutos o passo entra: pregação comprida precisa de
 * mais assunto, e não de mais palavras. `weight` é o tamanho dele em relação aos outros. `asks` marca os que têm uma
 * pergunta a quem ouve. `name` aparece na tela enquanto o passo é escrito. As instruções de cada um ficam em
 * src/sermon-prompt.mjs (STEP_TASKS).
 *
 * A cena do versículo e a verdade dele são um passo só: separadas, a IA explicava a mesma coisa duas vezes. O
 * personagem inventado só abre e fecha a pregação, em poucas frases: quando a história dele ocupava a vida de hoje
 * também, quase metade do texto era contada de longe, sem falar com quem ouve. Os dois últimos passos são curtos de
 * propósito: compridos, a IA os enchia repetindo paz, descanso e abrigo. O versículo e o que vem em volta dele não são
 * um passo: quem os diz é o app, entre "chegar" e "verdade" (spokenPlan).
 */
export const SERMON_STEPS = [
  { id: 'chegar', from: 5, weight: 0.55, asks: true, name: 'a abertura' },
  { id: 'verdade', from: 5, weight: 1.2, asks: true, name: 'a verdade do versículo' },
  { id: 'passagem', from: 15, weight: 1, name: 'outra cena da Bíblia' },
  { id: 'pergunta', from: 15, weight: 1, asks: true, name: 'a pergunta difícil' },
  { id: 'volta', from: 5, weight: 1.4, asks: true, name: 'a vida de hoje' },
  { id: 'lugar', from: 20, weight: 1, asks: true, name: 'o outro lado da cena' },
  { id: 'dia', from: 30, weight: 1, name: 'um dia com essa verdade' },
  { id: 'dentro', from: 10, weight: 0.5, asks: true, name: 'o que se guarda por dentro' },
  { id: 'voltar', from: 5, weight: 0.6, name: 'o fim' },
];

/** Passos que entram numa pregação, conforme os minutos. */
export const stepsFor = (minutes) => SERMON_STEPS.filter(({ from }) => minutes >= from);

/** Quantas perguntas a quem ouve cabem num pedido: uma em cada passo que tem. Em 10 minutos, quatro. */
export const questionsIn = (steps) => steps.filter(({ asks }) => asks).length;

/** Quanto um passo pode passar do tamanho dele para compensar os que saíram curtos. */
const DEBT_LIMIT = 1.1;

/** Quantos versículos o plano recebe antes e depois do escolhido. */
export const PLAN_VERSES = { before: 15, after: 5 };

/**
 * Trecho para o plano, maior do que o dos passos: quem fala com quem costuma estar bem antes do versículo. Com
 * cinco versículos, a pregação de João 3:16 não via Nicodemos e dizia que Jesus falava "a um grupo".
 * @param {Array<{number: number, text: string}>} verses Versículos do capítulo.
 * @param {number} number Versículo escolhido.
 * @param {number} limit Máximo de caracteres do trecho; se passar, saem os mais distantes.
 * @returns {Array<{number: number, text: string}>} Trecho, ou [] se o versículo não está no capítulo.
 */
export function planPassage(verses, number, limit) {
  const index = verses.findIndex((verse) => verse.number === number);
  if (index < 0) return [];
  const near = verses.slice(Math.max(0, index - PLAN_VERSES.before), index + PLAN_VERSES.after + 1);
  const size = () => near.reduce((sum, verse) => sum + verse.text.length + String(verse.number).length + 2, 0);
  while (near.length > 1 && size() > limit) {
    // Sai a ponta mais longe do versículo escolhido.
    if (number - near[0].number >= near.at(-1).number - number) near.shift(); else near.pop();
  }
  return size() > limit ? [] : near.map(({ number: own, text }) => ({ number: own, text }));
}

/** Texto sem acentos, em minúsculas e só com letras e números, para comparar. */
const lettersOf = (text) => String(text ?? '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu, '');

/**
 * Tipo de culto pelo id.
 * @param {string} id Identificação.
 * @returns {object|null} Tipo, ou null (o "pessoal" não é culto).
 */
export const sermonKind = (id) => SERMON_KINDS.find((kind) => kind.id === id) ?? null;

/**
 * Confere a escolha de culto e minutos.
 * @param {unknown} value { kind, minutes }.
 * @returns {{kind: string, minutes: number}|null} Escolha limpa, ou null quando não é uma pregação.
 */
export function cleanSermonChoice(value) {
  if (!value || !sermonKind(value.kind) || !SERMON_MINUTES.includes(value.minutes)) return null;
  return { kind: value.kind, minutes: value.minutes };
}

/** Em quantas partes um tempo é escrito: uma por passo. O plano e a conferência dele são dois pedidos a mais. */
export const sermonParts = (minutes) => stepsFor(minutes).length;

/** Quantas palavras dão os minutos escolhidos. */
export const sermonWords = (minutes) => minutes * WORDS_PER_MINUTE;

/** Número com ponto de milhar: "1.300". */
export const formatNumber = (value) => String(value).replace(/\B(?=(\d{3})+$)/g, '.');

/**
 * Conta as palavras de um texto.
 * @param {string} text Texto.
 * @returns {number} Palavras.
 */
export function countWords(text) {
  return String(text ?? '').split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
}

/** Minutos de fala de uma quantidade de palavras (pelo menos 1). */
export const spokenMinutes = (words) => Math.max(1, Math.round(words / WORDS_PER_MINUTE));

/**
 * Nome curto da pregação: "Jovens, 10 minutos".
 * @param {{kind: string, minutes: number}} choice Escolha.
 * @returns {string} Nome.
 */
export const sermonLabel = ({ kind, minutes }) => `${sermonKind(kind)?.label ?? 'Culto'}, ${minutes} minutos`;

/** O fim de um culto que termina orando: a pessoa da abertura, o convite e a oração não cabem no espaço dos outros. */
const PRAYER_WEIGHT = 1;

/**
 * Palavras a pedir no próximo passo: o que falta, dividido pelos passos que faltam conforme o peso de cada um.
 * Um passo curto é compensado nos seguintes, sem passar do que a IA escreve bem de uma vez.
 * @param {object} state Situação.
 * @param {string} [state.kind] Culto.
 * @param {number} state.minutes Minutos.
 * @param {number} state.part Passo a escrever (a partir de 1).
 * @param {number} state.written Palavras que a IA já escreveu.
 * @param {number} [state.fixed] Palavras que o app diz sozinho (spokenPlan): saem do total antes da divisão.
 * @returns {number} Palavras, em dezenas.
 */
export function wordsForPart({ kind, minutes, part, written, fixed = 0 }) {
  const goal = Math.max(0, sermonWords(minutes) - fixed);
  const weights = stepsFor(minutes).map(({ id, weight }) => (id === 'voltar' && sermonKind(kind)?.prays ? PRAYER_WEIGHT : weight));
  const sum = (list) => list.reduce((total, weight) => total + weight, 0);
  const own = weights[part - 1];
  const words = Math.round(((goal - written) * own) / sum(weights.slice(part - 1)) / 10) * 10;
  // O passo cobre só um pouco do que faltou nos outros. Quando o último herdava tudo (370 palavras no lugar de
  // 230), a IA enchia o fim com repetição: é melhor a pregação sair um pouco mais curta.
  const most = Math.round((goal * own * DEBT_LIMIT) / sum(weights) / 10) * 10;
  return Math.max(70, Math.min(450, most, words));
}

/** Quantas palavras um modelo melhor escreve de uma vez sem encurtar o fim. */
const WHOLE_WORDS = 1200;

/**
 * Passos do próximo pedido do texto inteiro. Até 10 minutos, cabem todos num pedido só; mais que isso, em dois ou três
 * do mesmo tamanho: enchendo cada um até o limite, o fim ficava sozinho num pedido.
 * @param {{kind?: string, minutes: number, part: number, written: number, fixed?: number}} state O mesmo de wordsForPart.
 * @returns {number[]} Tamanho de cada passo, em palavras.
 */
export function wholeSizes({ kind, minutes, part, written, fixed = 0 }) {
  const left = [];
  let total = 0;
  for (let next = part; next <= sermonParts(minutes); next += 1) {
    left.push(wordsForPart({ kind, minutes, part: next, written: written + total, fixed }));
    total += left.at(-1);
  }
  const share = total / Math.ceil(total / WHOLE_WORDS);
  let size = 0;
  const end = left.findIndex((words) => {
    if (size && size + words / 2 > share) return true;
    size += words;
    return false;
  });
  return end < 0 ? left : left.slice(0, end);
}

/* ---------- Medidas do que já foi escrito ---------- */

/** Palavras compridas que toda pregação usa muito: repeti-las não cansa. */
const COMMON_WORDS = new Set([
  'quando', 'porque', 'entao', 'tambem', 'sobre', 'ainda', 'mesmo', 'mesma', 'nosso', 'nossa', 'nossos', 'nossas', 'aquele', 'aquela',
  'aqueles', 'aquelas', 'aquilo', 'alguem', 'ninguem', 'alguma', 'algum', 'depois', 'antes', 'muito', 'muita', 'muitos', 'muitas', 'outra',
  'outro', 'outros', 'outras', 'entre', 'estava', 'estavam', 'estao', 'tinha', 'tinham', 'talvez', 'desse', 'dessa', 'deste', 'desta', 'nesse',
  'nessa', 'neste', 'nesta', 'seria', 'fosse', 'foram', 'pessoa', 'pessoas', 'gente', 'coisa', 'coisas', 'jesus', 'senhor', 'voces', 'agora',
  'sempre', 'nunca', 'todos', 'todas', 'quase', 'onde', 'apenas', 'imagine', 'sabia', 'sendo', 'tudo', 'nada', 'fazer', 'disse', 'dizer',
  'propria', 'proprio', 'proprias', 'proprios', 'precisa', 'preciso', 'estar', 'esses', 'essas', 'estes', 'estas', 'nesses', 'nessas',
  'versiculo', 'pelos', 'pelas', 'enquanto', 'assim', 'ontem', 'havia', 'podem', 'poder', 'aqui',
]);

/**
 * Palavras que já se repetiram demais, para a IA achar outro jeito de dizer nas partes seguintes. Ficam de
 * fora as do versículo e do assunto e os nomes próprios (Deus, Jesus, Isaque): esses precisam voltar.
 * @param {string} text O que já foi escrito.
 * @param {string} [keepText] Versículo e assunto da pregação.
 * @returns {string[]} Até 12 palavras, da mais repetida para a menos.
 */
export function tiredWords(text, keepText = '') {
  const split = (value) => String(value ?? '').toLowerCase().match(/\p{L}+/gu) ?? [];
  // As cinco primeiras letras juntam "guardar", "guarda" e "guardado".
  const root = (word) => lettersOf(word).slice(0, 5);
  // Nome próprio: aparece com maiúscula no meio de uma frase.
  const names = String(text ?? '').match(/(?<=[\p{Ll},;] )\p{Lu}\p{L}+/gu) ?? [];
  // Quatro letras bastam aqui: "cavados", no versículo, libera "cavaram".
  const stem = (word) => lettersOf(word).slice(0, 4);
  const keep = new Set([...split(keepText), ...split(names.join(' '))].filter((word) => word.length >= 4).map(stem));
  const groups = new Map();
  for (const word of split(text)) {
    if (word.length < 5 || COMMON_WORDS.has(lettersOf(word)) || keep.has(stem(word))) continue;
    const forms = groups.get(root(word)) ?? new Map();
    forms.set(word, (forms.get(word) ?? 0) + 1);
    groups.set(root(word), forms);
  }
  const limit = Math.max(4, Math.round(countWords(text) / 250));
  return [...groups.values()]
    .map((forms) => {
      const sorted = [...forms].sort((a, b) => b[1] - a[1]);
      return { word: sorted[0][0], count: sorted.reduce((sum, [, count]) => sum + count, 0) };
    })
    .filter(({ count }) => count >= limit)
    .sort((a, b) => b.count - a.count)
    .slice(0, 12)
    .map(({ word }) => word);
}

/** Começar por artigo ou preposição é o normal da língua: não conta como repetição. */
const PLAIN_STARTS = new Set(['a', 'o', 'as', 'os', 'um', 'uma', 'e', 'em', 'no', 'na', 'nos', 'nas', 'de', 'do', 'da', 'por', 'para', 'com', 'ao']);

/**
 * Começos de frase repetidos demais ("Deus...", "Ele...", "Ele..."): soam como lista na fala.
 * @param {string} text O que já foi escrito.
 * @returns {string[]} Até três palavras, da mais repetida para a menos.
 */
export function repeatedStarts(text) {
  const starts = String(text ?? '').split(/(?<=[.!?…][”"’)]*)\s+/).map((sentence) => /^\P{L}*(\p{L}+)/u.exec(sentence)?.[1]).filter(Boolean);
  const counts = new Map();
  for (const word of starts) counts.set(word, (counts.get(word) ?? 0) + 1);
  return [...counts].filter(([word, count]) => count >= 5 && count / starts.length >= 0.1 && !PLAIN_STARTS.has(word.toLocaleLowerCase('pt-BR')))
    .sort((a, b) => b[1] - a[1]).slice(0, 3).map(([word]) => word);
}

/* ---------- Leitura do que a IA escreveu ---------- */

/** Linha "PARA CONVERSAR" (perguntas da célula), com ou sem marcas. */
const QUESTIONS_LINE = /^[\s*#_]*para conversar[\s*_:]*$/i;

/** Erros que o modelo repete quase sempre iguais. O segundo já foi do app: ninguém diz "Salmos, capítulo 23". */
const SLIPS = [
  [/(?<!\p{L})([Aa])lgo parecida(?!\p{L})/gu, '$1lgo parecido'],
  // O pedido já falou em "poucas palavras do versículo", e saiu "ela se lembra de poucas palavras que já leu antes".
  [/(?<!\p{L})(lembr\p{L}*(?:-se)?) (?:de )?(?:poucas palavras|um pedaço curto)(?: (?:d(?:o|este|esse) versículo|da Bíblia|dele|que [^“”".!?:;]{2,30}))?(?=:)/gu, '$1 do versículo'],
  [/(?<!livro d[eo]s? )(?:(?<!\p{L})([Ee])m )?Salmos?,? capítulo (\d{1,3})(?=,? versículo)/gu, (_, inside, number) => `${inside ? (inside === 'E' ? 'No ' : 'no ') : ''}Salmo ${number}`],
];

/** Tira marcas de formatação e indicações de palco de uma linha. */
function cleanLine(line) {
  return SLIPS.reduce((text, [slip, right]) => text.replace(slip, right), line)
    .replace(/^\s*#{1,6}\s*/, '')
    .replace(/^\s*[-*•]\s+/, '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/__(.+?)__/g, '$1')
    .replace(/(^|\s)[*_]([^*_]+)[*_](?=$|[\s.,;:!?])/g, '$1$2')
    // "(pausa)", "[Pausa breve]", "(silêncio)": não são para falar.
    .replace(/\s*[([]\s*(?:pausa|silêncio)(?!\p{L})[^)\]]{0,40}[)\]]/giu, '')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

/** Linha que é só um título ("Parte 2", "Entrar na cena", "Continuação:"): a pregação é texto corrido. */
function isHeadingLine(line) {
  return line.length <= 70 && line.split(' ').length <= 9 && !/[.!?…,;”"’)]$/.test(line);
}

/**
 * Separa os parágrafos do texto corrido e as perguntas para conversar.
 * @param {string} text Texto da IA.
 * @returns {{paragraphs: string[], questions: string[]}} Partes limpas.
 */
export function readSermonText(text) {
  const lines = String(text ?? '').replace(/\r\n?/g, '\n').split('\n');
  const marker = lines.findIndex((line) => QUESTIONS_LINE.test(line));
  const body = marker < 0 ? lines : lines.slice(0, marker);
  const questions = (marker < 0 ? [] : lines.slice(marker + 1))
    .map((line) => cleanLine(line).replace(/^\d+\s*[.)-]\s*/, ''))
    .filter(Boolean);
  // Com linhas em branco, elas separam os parágrafos; sem nenhuma, cada linha é um parágrafo.
  const joined = body.join('\n').trim();
  const blocks = /\n\s*\n/.test(joined)
    ? joined.split(/\n\s*\n/).map((block) => {
      const own = block.split('\n').map(cleanLine).filter(Boolean);
      // Título colado no começo do parágrafo (a linha seguinte começa outra frase, e não continua esta).
      if (own.length > 1 && isHeadingLine(own[0]) && /^[\p{Lu}“"‘\d]/u.test(own[1])) own.shift();
      return own.join(' ');
    })
    : joined.split('\n').map(cleanLine);
  return { paragraphs: blocks.filter((block) => block && !isHeadingLine(block)), questions };
}

/** Monta o texto guardado: parágrafos e, quando houver, as perguntas. */
export function joinSermonText({ paragraphs, questions }) {
  return [
    ...paragraphs,
    ...(questions.length ? [`PARA CONVERSAR\n${questions.join('\n')}`] : []),
  ].join('\n\n');
}

/**
 * Lê o plano: uma linha por campo ("VERDADE: ..."). Campo que a IA esqueceu fica vazio, e o passo que
 * precisa dele se vira com o versículo.
 * @param {string} answer Resposta da IA.
 * @returns {Record<string, string>} Campos do plano.
 */
export function readSermonPlan(answer) {
  const names = new Map(PLAN_LINES.map(([label, field]) => [lettersOf(label), field]));
  const plan = {};
  let current = null;
  for (const line of String(answer ?? '').replace(/\r\n?/g, '\n').split('\n')) {
    const label = /^[\s*#_\d.)-]*(\p{L}[\p{L} ]*?)[\s*_]*:[\s*_]*(.*)$/u.exec(line);
    const field = label && names.get(lettersOf(label[1]));
    if (field) {
      // Só o primeiro de cada: um campo repetido não apaga o que já veio.
      current = plan[field] === undefined ? field : null;
      if (current) plan[field] = label[2];
    } else if (current && line.trim()) plan[current] += ` ${line.trim()}`;
  }
  const tidy = (value) => {
    const line = cleanLine(value);
    // Linha inteira entre aspas: as aspas saem. Aspas só no começo são de uma palavra citada, e ficam.
    const text = (/^[“"]([^“”"]+)[”"]\.?$/.exec(line)?.[1] ?? line).slice(0, SERMON_LIMITS.field).trim();
    return text.charAt(0).toLocaleUpperCase('pt-BR') + text.slice(1);
  };
  const filled = Object.fromEntries(Object.entries(plan).map(([field, value]) => [field, tidy(value)]).filter(([, value]) => value));
  // Título sem ponto final.
  if (filled.title) filled.title = filled.title.replace(/\.$/, '');
  return filled;
}

/* ---------- Escrita em partes ---------- */

/**
 * Rascunho vazio de uma pregação.
 * @param {{kind: string, minutes: number}} choice Escolha.
 * @returns {object} Rascunho: o plano (campos de PLAN_FIELDS), os passos prontos (done), as palavras que a IA
 *   escreveu (written) e o texto.
 */
export const createDraft = ({ kind, minutes }) => ({
  kind, minutes, planned: false, done: 0, written: 0, title: '', truth: '', paragraphs: [], questions: [],
});

/** Texto corrido do rascunho até aqui. */
export const draftText = (draft) => draft.paragraphs.join('\n\n');

/** Raízes das palavras de uma frase, sem as curtas ("que", "com"). */
const rootsOf = (sentence) => new Set((String(sentence).toLowerCase().match(/\p{L}{4,}/gu) ?? []).map((word) => lettersOf(word).slice(0, 5)));

/** Duas frases dizem a mesma coisa quase com as mesmas palavras? Frase muito curta nunca conta. */
function isEcho(first, second, share = 0.8) {
  const [a, b] = [rootsOf(first), rootsOf(second)];
  const small = Math.min(a.size, b.size);
  if (small < 5) return false;
  return [...a].filter((root) => b.has(root)).length / small >= share;
}

/** A mensagem em uma frase é dita uma vez, e pode voltar no fim. Repetida, volta quase sempre com algumas palavras trocadas. */
const TRUTH_SHARE = 0.75;

/** Até este tamanho, repetir uma frase é jeito de falar ("Não ficou."), e não descuido: pode sair duas vezes. */
const REFRAIN_WORDS = 4;

/** Frase que se apoia na de antes: "Ele continua acordado ao seu lado". Sem a de antes, ninguém sabe quem é "ele". */
const LEANS_BACK = /^[“"]?(?:(?:E|Mas|Porque|Pois),? )?(?:el[ea]s?|[dn]el[ea]s?|com el[ea]s?|isto|isso|[dn]isso|ess[ea]s?|[dn]ess[ea]s?)(?!\p{L})/iu;
/** Nem para não deixar a seguinte solta a verdade é dita mais vezes que isto. */
const TRUTH_MOST = 3;

/** Os exemplos do pedido, para a frase copiada deles não entrar na pregação. */
const SAMPLE_SENTENCES = SPEECH_SAMPLES.flatMap(splitSentences);

/** "O texto diz que", "Este versículo mostra que", "O trecho lido junto mostra que", no começo de uma frase. */
const TEXT_TALK = /^((?:E|Mas) )?(?:O|A|Este|Esta|Esse|Essa) (?:outr[oa] )?(?:texto|versículo|trecho|passagem)(?: (?:lid[oa]|de (?:antes|depois|cima)|anterior|seguinte)(?: (?:junto|antes|depois|logo (?:antes|depois)))?)? (?:nos |também )?(?:diz|mostra|ensina|conta|fala|revela|explica|lembra|deixa claro) que (?=\p{L})/iu;

/** A frase continua com o texto como sujeito: "..., mas não conta por quê". */
const TEXT_GOES_ON = /(?<!\p{L})(?:mas|porém|e|nem) (?:não |nem )?(?:diz|mostra|ensina|conta|fala|revela|explica|por ?qu[eê]|como|quando|onde)(?!\p{L})/iu;

/** "Na cena, aquele homem...": a palavra é do pedido, e não da pregação. */
const SCENE_TALK = /^((?:E|Mas) )?(?:Na|Nessa|Nesta) cena, (?=\p{L})/iu;

/**
 * Tira "O texto diz que" e "Na cena," do começo da frase: a pregação conta o que acontece, e às vezes o que
 * vinha depois de "o texto diz que" nem estava escrito. Se a frase continua falando do texto, fica.
 */
const dropTextTalk = (sentence) => {
  const talk = TEXT_TALK.test(sentence) && !TEXT_GOES_ON.test(sentence) ? TEXT_TALK : SCENE_TALK;
  if (!talk.test(sentence)) return sentence;
  // O "E" ou o "Mas" do começo fica: é ele que liga a frase à de antes.
  const rest = sentence.replace(talk, '$1');
  return rest.charAt(0).toLocaleUpperCase('pt-BR') + rest.slice(1);
};

/** A resposta não trouxe nada novo para o passo. */
class EmptyPartError extends Error {}

/** Perguntas para conversar: a do app, quando o culto tem uma, e até três da IA. */
function closingQuestions(kind, questions) {
  const first = sermonKind(kind)?.firstQuestion;
  return first ? [first, ...questions.filter((question) => lettersOf(question) !== lettersOf(first)).slice(0, 3)] : questions;
}

/** Palavras que não dizem se a frase reconta o versículo ("também não devemos..."). */
const HELPERS = new Set(['devemos', 'deve', 'devem', 'podemos', 'pode', 'podem']);
/** Raízes de quatro letras, para juntar "jogar" e "joguem", sem as palavras de ligação. */
const contentRoots = (text) => new Set((String(text).toLowerCase().match(/\p{L}{4,}/gu) ?? [])
  .filter((word) => !COMMON_WORDS.has(lettersOf(word)) && !HELPERS.has(word)).map((word) => lettersOf(word).slice(0, 4)));

/**
 * A frase só reconta o versículo? Quase todas as palavras dela estão nele. Uma palavra nova em cada cinco já é outra
 * coisa: "Deus viu o mundo do jeito que o mundo é e deu o Filho" explica João 3:16, e não o repete.
 */
function retells(sentence, verseText) {
  const roots = contentRoots(sentence);
  const verse = contentRoots(verseText);
  return roots.size >= 4 && [...roots].filter((root) => verse.has(root)).length / roots.size > 0.8;
}

/** Ordem no lugar de verdade: "é preciso", "devemos", "não devem". */
const COMMAND = /(?<!\p{L})(?:é preciso|precis(?:a|am|amos) (?:de )?\p{L}+r|dev(?:e|em|emos)|temos (?:de|que)|exig(?:e|em))(?!\p{L})/iu;

/**
 * O versículo promete alguma coisa a todo o que crê? Só então a pregação pode dizer a promessa a quem ouve. Na
 * dúvida, não: promessa feita a um povo daquele tempo virava garantia.
 * @param {string} promise Linha PROMESSA do plano ("a todos", "a outros" ou "não").
 * @returns {boolean} true só com "a todos".
 */
export const promisesToAll = (promise) => /^\P{L}*(?:a )?todos(?!\p{L})/iu.test(String(promise ?? ''));

/** Fala de garantia: "um futuro garantido", "Deus garante", "vitória certa". */
const GUARANTEE = /(?<!\p{L})(?:garant|assegurad|(?:futuro|amanhã|vitória|cura|resposta) (?:segur|cert)[oa](?!\p{L}))/iu;

/** A frase fala de todo mundo? */
const EVERYONE = /(?<!\p{L})(?:ninguém|todo mundo|todos|todas|qualquer (?:um|uma|pessoa))(?!\p{L})/iu;
/** O versículo põe uma condição ("todo aquele que nele crê")? Então a mensagem não pode valer para todo mundo. */
const CONDITION = /(?<!\p{L})(?:todo (?:aquele )?que|aquel[ea]s? que|quem|[ao]?os que|se (?:você|vocês|alguém|não|[ao]s?))(?!\p{L})/iu;
/** Mensagem mais comprida que isto não se guarda de cabeça. */
const TRUTH_WORDS = 16;

/** A frase fala de Deus? Só com maiúscula: "o pai" e "o senhor da casa" são outra coisa. */
const ABOUT_GOD = /(?<!\p{L})(?:Deus|Senhor|SENHOR|Jesus|Cristo|Pai|Criador|Espírito)(?!\p{L})/u;

/**
 * Ditado avulso: em Provérbios 10 a 29, quase sempre a frase vale sozinha, e a do lado fala de outra coisa. Os
 * outros capítulos (1 a 9, 30 e 31) são discursos e poemas, com antes e depois como qualquer passagem.
 * @param {string} reference Referência ("Provérbios 15:1").
 * @returns {boolean} true quando é um ditado avulso.
 */
export const isLoneSaying = (reference) => /^Provérbios [12]\d:/.test(String(reference ?? ''));

/**
 * Título que promete o que o versículo não promete ("um futuro garantido") dá lugar ao assunto. A conferência
 * do plano já pede isso à IA; aqui é a rede de segurança.
 * @param {string} title TÍTULO.
 * @param {string} subject ASSUNTO.
 * @param {string} [verseText] Versículo: se a palavra é dele, o título pode usá-la.
 * @returns {string} Título, ou vazio (a tela põe "Mini pregação em" e a referência).
 */
export function safeTitle(title = '', subject = '', verseText = '') {
  if (!GUARANTEE.test(title) || GUARANTEE.test(verseText)) return title;
  return GUARANTEE.test(subject) ? '' : subject.replace(/\.$/, '');
}

/**
 * Escolhe a mensagem em uma frase entre as duas do plano: a que não repete o versículo ao pé da letra, não é
 * uma ordem, não dá garantia, não fala de todo mundo num versículo que põe condição ("Ninguém está desamparado", em
 * João 3:16) e cabe na memória. No empate, a que fala de Deus: sem isso, a pregação acabava falando dos
 * sentimentos de quem ouve. Num ditado avulso, que é conselho para a vida, o empate fica com a primeira.
 * @param {string} first VERDADE.
 * @param {string} second OUTRA.
 * @param {string} [verseText] Versículo.
 * @param {string} [reference] Referência.
 * @returns {string} Mensagem.
 */
export function chooseTruth(first = '', second = '', verseText = '', reference = '') {
  const lone = isLoneSaying(reference);
  const flaws = (truth) => {
    const roots = rootsOf(truth);
    const verse = rootsOf(verseText);
    const shared = roots.size ? [...roots].filter((root) => verse.has(root)).length / roots.size : 1;
    return (shared >= 0.5 ? 2 : 0) + (COMMAND.test(truth) ? 1 : 0) + (GUARANTEE.test(truth) && !GUARANTEE.test(verseText) ? 2 : 0)
      + (EVERYONE.test(truth) && CONDITION.test(verseText) ? 2 : 0) + (countWords(truth) > TRUTH_WORDS ? 0.75 : 0)
      + (lone || ABOUT_GOD.test(truth) ? 0 : 0.5);
  };
  if (!first || !second) return first || second;
  return flaws(second) < flaws(first) ? second : first;
}

/* ---------- O que o app diz sozinho: quem fala, a Bíblia em volta do versículo e o engano ---------- */

/** Rótulo do plano que escapou para dentro de uma linha, e número de versículo entre parênteses. */
const PLAN_LABEL = /(?<!\p{L})(?:QUEM|ANTES|DEPOIS|CENTRO|PROMESSA|ASSUNTO|VERDADE|OUTRA|ENGANO|PROVA|TÍTULO|CONVITE)(?!\p{L})/u;
const VERSE_NOTE = /\s*\((?:v\.|vv\.|versículos?)\s*\d[^)]*\)/giu;

/** Uma referência no meio do texto: "Mateus 5:14". */
const CITATION = /\p{L}\s+\d{1,3}:\d{1,3}/u;

/** Quantos versículos de cada lado a IA pode escolher: só os mais próximos. */
export const NEAR_VERSES = { before: 5, after: 3 };

/** Texto numa linha só: na Bíblia online, a poesia vem com quebras de linha. */
const flat = (text) => String(text ?? '').replace(/\s+/g, ' ').trim();

/** "João 3:16-17" em partes, ou null. */
function readPlace(reference) {
  const match = /^(.*\S)\s+(\d+):(\d+)(?:[-–](\d+))?$/.exec(flat(reference));
  return match ? { book: match[1], chapter: Number(match[2]), first: Number(match[3]), last: Number(match[4] ?? match[3]) } : null;
}

/**
 * O que existe em volta do versículo, no mesmo capítulo: o primeiro não tem antes, e o último não tem depois.
 * @param {number[]} numbers Versículos do trecho, em ordem.
 * @param {string} reference Referência do versículo ("João 3:16").
 * @returns {{before: number[], after: number[]}|null} Os mais próximos de cada lado, ou null sem o trecho.
 */
export function versesAround(numbers, reference) {
  const place = readPlace(reference);
  if (!place || !numbers?.length) return null;
  return {
    before: numbers.filter((number) => number < place.first).slice(-NEAR_VERSES.before),
    after: numbers.filter((number) => number > place.last).slice(0, NEAR_VERSES.after),
  };
}

/**
 * Quantas palavras da Bíblia o app lê em volta do versículo, somando o antes e o depois: três passagens seguidas
 * cansam quem ouve. Pregação de 15 minutos em diante tem mais contexto, e a de ensino, já a partir de 10: é o que a
 * tela promete ("explica mais: o contexto...").
 * @param {{kind: string, minutes: number}} choice Culto e minutos.
 * @returns {number} Palavras.
 */
export const nearbyWords = ({ kind, minutes }) => (minutes >= 15 || (kind === 'ensino' && minutes >= 10) ? 90 : (minutes >= 10 ? FEW_NEARBY_WORDS : 45));

/** Até este espaço, o app lê só um dos lados, o antes ou o depois. */
export const FEW_NEARBY_WORDS = 60;

/** Pedaço da Bíblia que começa ou termina no meio da frase ganha reticências desse lado. */
const markCuts = (text) => `${/^[“"‘'(]*\p{Ll}/u.test(text) ? '…' : ''}${endsSentence(text) ? text : `${text.replace(/[\s,;:—–]+$/u, '')}…`}`;

/**
 * As frases mais próximas que cabem, na ordem da leitura.
 * @param {string[]} sentences Frases, em ordem.
 * @param {number} maxWords Máximo de palavras.
 * @param {boolean} [fromEnd] A mais próxima do versículo é a última?
 * @returns {string} Frases seguidas, ou vazio se nenhuma cabe.
 */
function fitSentences(sentences, maxWords, fromEnd = false) {
  const picked = [];
  let size = 0;
  for (const sentence of fromEnd ? [...sentences].reverse() : sentences) {
    const words = countWords(sentence);
    if (size + words <= maxWords) {
      picked.push(sentence);
      size += words;
    } else if (picked.length) break;
  }
  return (fromEnd ? picked.reverse() : picked).join(' ');
}

/** "Nenhum" sozinho na linha: a IA respondeu que não há o que pôr ali. */
const NOTHING = /^\P{L}*(?:nenhum[ao]?|nada|não há)\P{L}*$/iu;

/**
 * O que o app lê de um lado do versículo, com o texto da própria Bíblia: a IA só escolhe os números. Lê a frase
 * inteira, mesmo que ela comece ou termine em outro versículo.
 * @param {object} options Dados.
 * @param {Array<{number: number, text: string}>} options.verses Trecho do capítulo (planPassage), em ordem.
 * @param {string} options.reference Referência do versículo.
 * @param {'before'|'after'} options.side Lado.
 * @param {string} [options.choice] Linha do plano: "14 e 15" ou "nenhum". Vazia ou errada, vale o versículo vizinho.
 * @param {number} options.maxWords Máximo de palavras.
 * @param {number[]} [options.skip] Versículos que já vão ser lidos em outro lugar: não se lê duas vezes o mesmo.
 * @returns {string} Texto da Bíblia, ou vazio.
 */
export function readNearby({ verses, reference, side, choice = '', maxWords, skip = [] }) {
  const before = side === 'before';
  const near = versesAround(verses.map(({ number }) => number), reference)?.[side] ?? [];
  if (!near.length || (/^\P{L}*nenhum/iu.test(choice) && !/\d/.test(choice))) return '';
  // "João 3:14 e 15" vira 14 e 15. Número que não está por perto não conta.
  const asked = (String(choice).replace(/\d+\s*:\s*/g, '').match(/\d+/g) ?? []).map(Number).filter((number) => near.includes(number));
  const chosen = (asked.length ? asked : [before ? near.at(-1) : near[0]]).filter((number) => !skip.includes(number));
  if (!chosen.length) return '';
  const [from, to] = [Math.min(...chosen), Math.max(...chosen)];
  const { first, last } = readPlace(reference);
  const own = verses.filter(({ number }) => (before ? number < first : number > last));
  // Frases daquele lado, cada uma com os versículos por onde passa.
  const sentences = [];
  for (const { number, text } of own) {
    for (const piece of splitSentences(flat(text))) {
      const open = sentences.at(-1);
      if (open && !endsSentence(open.text)) {
        open.text += ` ${piece}`;
        open.numbers.push(number);
      } else sentences.push({ text: piece, numbers: [number] });
    }
  }
  const wanted = sentences.filter(({ text, numbers }) => numbers.some((number) => number >= from && number <= to)
    // "Selá" é uma marca de música dos Salmos, e não uma frase.
    && !numbers.some((number) => skip.includes(number)) && lettersOf(text) !== 'sela');
  const whole = fitSentences(wanted.map(({ text }) => text), maxWords, before);
  // Frase comprida demais: só o versículo mais próximo entre os escolhidos, com reticências onde ela foi cortada.
  const verse = own.filter(({ number }) => number >= from && number <= to && !skip.includes(number)).at(before ? -1 : 0);
  const read = whole || (verse && countWords(verse.text) <= maxWords ? flat(verse.text) : '');
  // "Ele os ensinava, dizendo:" só apresenta a fala que já foi lida.
  return read && !(before && /:[”’"\s]*$/.test(read)) ? markCuts(read) : '';
}

/** Quantas palavras da passagem que desfaz o engano o app lê. */
const PROOF_WORDS = 60;

/**
 * Passagem que desfaz o ENGANO, pronta para o app ler.
 * @param {Array<{reference: string, text: string}>} found O que o app achou na Bíblia para a linha PROVA.
 * @param {string} reference Referência do versículo da pregação.
 * @returns {{reference: string, text: string, numbers: number[]}|null} Passagem (numbers: os versículos dela, quando é
 *   do mesmo capítulo), ou null se nenhuma serve.
 */
export function pickProof(found, reference) {
  const target = readPlace(reference);
  for (const { reference: own, text } of found) {
    const place = readPlace(own);
    const near = place && target && place.book === target.book && place.chapter === target.chapter;
    // O próprio versículo da pregação não é resposta: ele já foi lido.
    if (!place || (near && place.first <= target.last && place.last >= target.first)) continue;
    const quoted = fitSentences(splitSentences(flat(text)), PROOF_WORDS);
    if (!quoted) continue;
    const numbers = near ? Array.from({ length: place.last - place.first + 1 }, (_, index) => place.first + index) : [];
    return { reference: own, text: markCuts(quoted), numbers };
  }
  return null;
}

/** Uma frase nega e a outra não? Então dizem coisas diferentes, mesmo com as mesmas palavras. */
const NEGATION = /(?<!\p{L})(?:não|nunca|jamais|nem|ninguém|sem)(?!\p{L})/iu;

/** A frase diz o mesmo que a outra? */
function saysSame(sentence, other) {
  const [roots, others] = [contentRoots(sentence), contentRoots(other)];
  return roots.size >= 3 && [...roots].filter((root) => others.has(root)).length / roots.size >= 0.8
    && NEGATION.test(sentence) === NEGATION.test(other);
}

/**
 * ENGANO pronto para o app dizer: uma frase curta. Se ele repete a verdade ou o versículo, a IA trocou os papéis,
 * e o app acabaria chamando de engano o que está certo: melhor sem ele.
 * @param {string} line Linha do plano.
 * @param {{truth?: string, verseText?: string}} [known] O que é verdade.
 * @returns {string} Frase, ou vazio.
 */
export function readMistake(line, { truth = '', verseText = '' } = {}) {
  if (!line || NOTHING.test(line)) return '';
  const thought = (splitSentences(flat(line))[0] ?? '').replace(/[“”"]/g, '').trim();
  const words = countWords(thought);
  if (words < 3 || words > 30 || CITATION.test(thought) || PLAN_LABEL.test(thought) || saysSame(thought, truth) || saysSame(thought, verseText)) return '';
  return /[.!?…]$/.test(thought) ? thought : `${thought}.`;
}

/** Dito uma vez antes de um ditado avulso, que não tem quem fala nem história em volta. */
const LONE_SAYING_INTRO = 'Provérbios junta frases curtas de sabedoria para a vida de todo dia.';

/** Quantas frases de QUEM o app diz. */
const WHO_SENTENCES = 2;

/** QUEM pronta para falar, sem a frase que copia ou reconta o versículo, que é lido logo ao lado. */
function sayWho(line, verseText) {
  const verse = lettersOf(verseText);
  const said = splitSentences(String(line ?? '').replace(VERSE_NOTE, '')).map(dropTextTalk).filter((sentence) => {
    const letters = lettersOf(sentence);
    return letters && !PLAN_LABEL.test(sentence) && !(verse && (letters.includes(verse) || retells(sentence, verseText)));
  }).slice(0, WHO_SENTENCES).join(' ');
  // "Nada.", "—", "Não há.": a IA respondeu que não tem o que dizer.
  if (lettersOf(said).length < 12) return '';
  return /[.!?…][”"’)]*$/.test(said) ? said : `${said}.`;
}

/** Texto da Bíblia entre aspas. A fala que só termina num versículo seguinte também fecha aqui. */
function quoteBible(text) {
  const quoted = quoteVerse(text);
  // O apóstrofo de "d’água" tem letra depois.
  const open = (quoted.match(/‘/g) ?? []).length - (quoted.match(/’(?!\p{L})/gu) ?? []).length;
  return open > 0 ? quoted.replace(/”$/, `${'’'.repeat(open)}”`) : quoted;
}

/** "em João 3:18", "no Salmo 23:4". */
const inPassage = (reference) => (reference.startsWith('Salmos ') ? `no Salmo ${reference.slice(7)}` : `em ${reference}`);

/** Frases do app que apresentam o que foi lido em volta do versículo. O pedido olha por elas para saber se houve. */
export const NEAR_LEADS = { before: 'Pouco antes, está escrito', next: 'E continua assim', after: 'Logo depois, está escrito' };
/** As que apresentam o próprio versículo: sozinho ou depois do que vem antes dele. */
const VERSE_LEADS = { alone: 'Está escrito assim', after: 'E então vem o nosso versículo' };

/**
 * Jeitos de apresentar o engano (lead) e a passagem que o desfaz (turn). Uma frase só, igual em todas as pregações,
 * cansava quem usa o app toda semana. Nenhum chama de errado quem pensa assim, e nenhum diz que o pensamento nasceu do
 * que acabou de ser falado: "Daí a gente pode tirar uma conclusão", logo depois de Deus como guarda, soou brusco diante
 * de "quem garante a minha segurança são as pessoas poderosas". simple: serve também para as crianças.
 */
export const MISTAKE_LEADS = Object.freeze([
  { lead: 'Aqui cabe um cuidado, porque muita gente pensa assim', turn: 'Mas olhe o que também está escrito' },
  { lead: 'Só que de vez em quando vem um pensamento assim', turn: 'Mas a Bíblia também diz,', simple: true },
  { lead: 'Talvez alguém esteja pensando agora', turn: 'Mas a Bíblia também diz,', simple: true },
  { lead: 'Mesmo sabendo disso, às vezes a gente pensa', turn: 'Só que a Bíblia também diz,', simple: true },
]);

/** O engano, dito em voz alta, sem o "Então" da frente: ele só fazia sentido quando a ponte o tirava do versículo. */
const spokenThought = (thought) => thought.replace(/^(?:Então,?|(?:Logo|Portanto|Ou seja|Por isso|Sendo assim),) (\p{L})/iu, (_, first) => first.toLocaleUpperCase('pt-BR'));

/** As pontes que o app já usou e não usa mais. */
const OLD_LEADS = [
  { lead: 'Aqui cabe um cuidado. Alguém poderia concluir', turn: 'Mas a Bíblia também diz,' },
  { lead: 'É fácil ouvir isso e pensar', turn: 'Só que a Bíblia também diz,' },
  { lead: 'Daí a gente pode tirar uma conclusão apressada', turn: 'Mas olhe o que também está escrito' },
  { lead: 'Alguém poderia concluir', turn: 'Mas a Bíblia também diz,' },
];

/**
 * Troca a ponte que saiu de uso numa pregação já guardada. O engano e a passagem ficam como estavam.
 * @param {string} paragraph Parágrafo guardado.
 * @param {{lead: string, turn: string}} bridge A ponte de agora (mistakeLead).
 * @returns {string} Parágrafo.
 */
export function renewLead(paragraph, bridge) {
  for (const { lead, turn } of OLD_LEADS) {
    const found = new RegExp(`^${lead}: “([^”]*)” ${turn}(?= )`, 'u').exec(paragraph);
    if (found) return `${bridge.lead}: “${spokenThought(found[1])}” ${bridge.turn}${paragraph.slice(found[0].length)}`;
  }
  return paragraph;
}

/**
 * A ponte desta pregação: o versículo e o culto escolhem, e é sempre a mesma para os dois.
 * @param {string} reference Referência do versículo.
 * @param {string} kind Tipo de culto.
 * @returns {{lead: string, turn: string}} Ponte.
 */
export function mistakeLead(reference, kind) {
  const leads = sermonKind(kind)?.short ? MISTAKE_LEADS.filter(({ simple }) => simple) : MISTAKE_LEADS;
  const sum = [...`${reference} ${kind}`].reduce((total, letter, index) => total + letter.codePointAt(0) * (index + 1), 0);
  return leads[sum % leads.length];
}

/**
 * O que o app diz sozinho: quem fala com quem, o que vem antes, o versículo inteiro e o que vem depois, nesta ordem, que
 * é a da Bíblia; e, no fim do passo da verdade, um engano e a passagem que o desfaz. Quando o antes era lido depois do
 * versículo, ficava solto, e a explicação começava longe do que ela explica ("Essa imagem forte...", logo depois de "Não
 * julguem"). Tudo o que é Bíblia aqui é lido da Bíblia, e não contado pela IA.
 * @param {object} plan Rascunho com os campos do plano (quotes.proof é a passagem de pickProof).
 * @param {{verseText?: string, reference?: string, verses?: Array<{number: number, text: string}>}} verse Versículo e o trecho do capítulo em volta dele.
 * @returns {{opening: string[], truth: string[]}} Parágrafos para depois da abertura e para depois da verdade.
 */
export function spokenPlan(plan, { verseText = '', reference = '', verses = [] }) {
  const lone = isLoneSaying(reference);
  const proof = plan.quotes?.proof ?? null;
  const room = nearbyWords(plan);
  const near = (side, maxWords) => (lone || maxWords <= 0 ? '' : readNearby({
    verses, reference, side, choice: plan[side], maxWords, skip: proof?.numbers,
  }));
  const before = near('before', room);
  // Até 10 minutos, um só basta, a não ser que a frase do versículo termine no seguinte.
  const enough = before && room <= FEW_NEARBY_WORDS && endsSentence(flat(verseText));
  const after = enough ? '' : near('after', room - countWords(before));
  const join = (...sentences) => sentences.filter(Boolean).join(' ');
  const say = (lead, text) => (text ? `${lead}: ${quoteBible(text)}` : '');
  // "E continua assim" só quando é mesmo o versículo seguinte.
  const place = readPlace(reference);
  const next = lettersOf(verses.find(({ number }) => number === place?.last + 1)?.text);
  const follows = Boolean(after) && next.startsWith(lettersOf(after).slice(0, 25));
  const who = lone ? LONE_SAYING_INTRO : sayWho(plan.who, verseText);
  const reading = join(
    say(before ? VERSE_LEADS.after : VERSE_LEADS.alone, verseText ? markCuts(flat(verseText)) : ''),
    say(follows ? NEAR_LEADS.next : NEAR_LEADS.after, after),
  );
  const { lead, turn } = mistakeLead(reference, plan.kind);
  return {
    opening: (before ? [join(who, say(NEAR_LEADS.before, before)), reading] : [join(who, reading)]).filter(Boolean),
    truth: plan.mistake && proof
      ? [`${lead}: “${spokenThought(plan.mistake)}” ${turn} ${inPassage(proof.reference)}: ${quoteBible(proof.text)}`]
      : [],
  };
}

/** Texto entre aspas logo depois de uma apresentação do app: é o que foi lido da Bíblia. */
const BIBLE_READING = new RegExp(`(?<=(?:${[...Object.values(NEAR_LEADS), ...Object.values(VERSE_LEADS)].join('|')}): |(?:${[...new Set(MISTAKE_LEADS.map(({ turn }) => turn))].join('|')}) [^“”]{3,60}: )“[^”]*”`, 'gu');

/**
 * Separa, num parágrafo, o que é lido da Bíblia, para a tela marcar. O engano também vem entre aspas, mas não é Bíblia.
 * @param {string} paragraph Parágrafo da pregação.
 * @returns {Array<{text: string, bible: boolean}>} Pedaços, em ordem; juntos, dão o parágrafo inteiro.
 */
export function splitBibleReading(paragraph) {
  const pieces = [];
  let end = 0;
  for (const { 0: text, index } of paragraph.matchAll(BIBLE_READING)) {
    pieces.push({ text: paragraph.slice(end, index), bible: false }, { text, bible: true });
    end = index + text.length;
  }
  pieces.push({ text: paragraph.slice(end), bible: false });
  return pieces.filter(({ text }) => text);
}

/** Parágrafo menor que isto se junta ao seguinte. */
const SHORT_PARAGRAPH = 35;

/**
 * Junta os parágrafos de uma frase só: um atrás do outro, soam como uma lista.
 * @param {string[]} paragraphs Parágrafos de um passo.
 * @param {boolean} last É o último passo? Então a última frase da pregação pode ficar sozinha.
 * @returns {string[]} Parágrafos.
 */
function joinShortParagraphs(paragraphs, last) {
  const joined = [];
  for (const paragraph of paragraphs) {
    const open = joined.at(-1);
    // Fala com travessão continua na linha dela.
    if (open !== undefined && countWords(open) < SHORT_PARAGRAPH && !/^—/.test(paragraph)) joined[joined.length - 1] = `${open} ${paragraph}`;
    else joined.push(paragraph);
  }
  if (!last && joined.length > 1 && countWords(joined.at(-1)) < SHORT_PARAGRAPH && !/^—/.test(joined.at(-1))) {
    joined.push(joined.splice(-2).join(' '));
  }
  return joined;
}

/**
 * Junta ao rascunho a resposta de um passo. Fica de fora a frase que repete outra já dita quase com as
 * mesmas palavras, a que garante que a dor de quem ouve vai passar (promisesRelief) e o versículo copiado: quem o
 * diz inteiro é o app, uma vez, logo depois da abertura, sem depender da memória da IA (ela já trocou a pontuação
 * dele e já o confundiu com o vizinho). No que fica, o app acerta a fala (src/sermon-speech.mjs). Tirar frase tem um
 * preço, porque a seguinte costuma continuar dela: na dúvida, a frase fica. No último passo, a verdade pode voltar uma
 * vez (duas nas crianças, que repetem junto): é a frase que se guarda.
 * @param {object} draft Rascunho.
 * @param {string} answer Resposta da IA.
 * @param {string} [verseText] Versículo.
 * @param {{opening: string[], truth: string[]}} [spoken] O que o app diz depois da abertura e da verdade (spokenPlan).
 * @returns {object} Rascunho novo, com um passo a mais.
 */
export function addSermonPart(draft, answer, verseText = '', spoken = { opening: [], truth: [] }) {
  const step = stepsFor(draft.minutes)[draft.done];
  const { paragraphs, questions } = readSermonText(answer);
  const verse = lettersOf(verseText);
  // O que o app lê: a IA que escreve tudo de uma vez às vezes devolve junto.
  const bible = [verseText, ...spoken.opening, ...spoken.truth].join(' ');
  const ready = lettersOf([...spoken.opening, ...spoken.truth].join(' '));
  // Um pedaço do versículo citado dentro de outra frase não é repetição: é a pregação voltando a ele.
  const cites = (sentence) => [...sentence.matchAll(/[“"‘]([^“”"‘’]+)[”"’]/g)]
    .some(([, words]) => lettersOf(words).length >= 3 && lettersOf(bible).includes(lettersOf(words)));
  // "Todo aquele que nele crê.", entre aspas e sozinho, também é a pregação voltando a ele.
  const recalls = (sentence) => cites(sentence) && countWords(sentence) <= 8;
  const last = step === stepsFor(draft.minutes).at(-1);
  const short = Boolean(sermonKind(draft.kind)?.short);
  const truthLimit = last ? (short ? 3 : 2) : 1;
  const earlier = draft.paragraphs.flatMap(splitSentences);
  const fresh = [];
  const saysTruth = (sentence) => Boolean(draft.truth) && (lettersOf(draft.truth) === lettersOf(sentence) || isEcho(draft.truth, sentence, TRUTH_SHARE));
  /** Por que a frase sai: 'out', não pode entrar; 'again', repete o que já foi dito. Vazio: fica. */
  const reasonToCut = (sentence) => {
    const letters = lettersOf(sentence);
    if (promisesRelief(sentence) || (letters.length >= 20 && ready.includes(letters) && !recalls(sentence))) return 'out';
    if (SAMPLE_SENTENCES.some((own) => isEcho(own, sentence))) return 'out';
    // Versículo copiado ou recontado ao lado da leitura dele.
    if (['chegar', 'verdade'].includes(step?.id) && verse
      && (letters.includes(verse) || (letters.length >= 20 && verse.includes(letters) && !recalls(sentence)) || (!cites(sentence) && retells(sentence, verseText)))) return 'out';
    if (saysTruth(sentence)) return earlier.filter(saysTruth).length >= truthLimit ? 'again' : '';
    const refrain = countWords(sentence) <= REFRAIN_WORDS || recalls(sentence);
    if (earlier.filter((other) => lettersOf(other) === letters).length >= (refrain ? 2 : 1)) return 'again';
    return !cites(sentence) && earlier.some((other) => isEcho(other, sentence)) ? 'again' : '';
  };
  for (const paragraph of paragraphs) {
    const sentences = splitSentences(paragraph).map(dropTextTalk);
    const cuts = sentences.map((sentence) => {
      const reason = reasonToCut(sentence);
      if (!reason) earlier.push(sentence);
      return reason;
    });
    // Repetir é melhor do que deixar a frase seguinte solta.
    for (let index = sentences.length - 2; index >= 0; index -= 1) {
      const leaned = cuts[index] === 'again' && !cuts[index + 1] && LEANS_BACK.test(sentences[index + 1]);
      if (leaned && !(saysTruth(sentences[index]) && earlier.filter(saysTruth).length >= TRUTH_MOST)) {
        cuts[index] = '';
        earlier.push(sentences[index]);
      }
    }
    const kept = sentences.filter((_, index) => !cuts[index]).join(' ');
    if (kept) fresh.push(plainWords(kept, bible));
  }
  if (!fresh.length) throw new EmptyPartError('A IA não devolveu o texto desta parte. Tente novamente.');
  const eased = easeStarts(joinShortParagraphs(fresh, last), { before: draft.paragraphs, longest: short ? 18 : 38 });
  // A IA às vezes devolve o passo inteiro num parágrafo só: o de uma pregação tinha 342 palavras.
  const own = breakParagraphs(eased, { prayer: last }).map((paragraph) => quoteVerseWords(paragraph, verseText));
  return {
    ...draft,
    done: draft.done + 1,
    written: draft.written + countWords(own.join(' ')),
    paragraphs: [
      ...draft.paragraphs,
      ...own,
      ...(step?.id === 'chegar' ? spoken.opening : []),
      ...(step?.id === 'verdade' ? spoken.truth : []),
    ],
    // As perguntas só existem no último passo; a primeira é do app.
    questions: last ? closingQuestions(draft.kind, questions) : draft.questions,
  };
}

/** Linha que abre um trecho no texto escrito de uma vez: "[2]", com ou sem marcas em volta. */
const SECTION_LINE = /^[ \t*#>]*\[\s*(\d{1,2})\s*\][ \t*:.–—-]*/gmu;

/**
 * Separa os trechos do texto escrito de uma vez.
 * @param {string} answer Resposta da IA.
 * @returns {Map<number, string>} Texto de cada passo, pelo número dele.
 */
export function readSections(answer) {
  const text = String(answer ?? '').replace(/\r\n?/g, '\n');
  const marks = [...text.matchAll(SECTION_LINE)];
  return new Map(marks.map((mark, index) => [Number(mark[1]), text.slice(mark.index + mark[0].length, marks[index + 1]?.index ?? text.length).trim()]));
}

/** Aviso de cota cheia (o mesmo texto no servidor local e no Firebase). */
const isRateLimit = (error) => /^Limite de uso/.test(error?.message ?? '');

/** "João, capítulo 3, versículo 18" vira "João 3:18", para o app achar a passagem. */
const shortCitations = (text) => String(text ?? '')
  .replace(/((?:[1-3] )?\p{Lu}\p{Ll}+),? (?:no )?capítulo (\d{1,3}),? (?:e |no )?versículos? (\d{1,3})/gu, '$1 $2:$3');

/** Passagens citadas num texto, com as palavras da Bíblia; sem Bíblia carregada, segue sem elas. */
async function findPassages(lookup, text) {
  if (!text) return [];
  try {
    return await lookup(text) ?? [];
  } catch {
    return [];
  }
}

/** Passagens como vão no pedido à IA: uma por linha. */
const quotesText = (found) => found.map(({ reference, text }) => `${reference}: “${text}”`).join('\n').slice(0, SERMON_LIMITS.quotes);

/**
 * Confere o plano com o versículo, o trecho ao redor e o texto das passagens que ele cita.
 * @param {Record<string, string>} plan Plano.
 * @param {{ask: Function, lookup: Function, choice: {kind: string, minutes: number, voice?: string, book?: string}, verseText: string, reference: string}} options Envio, busca, o que vai em todo pedido do plano e o versículo.
 * @returns {Promise<Record<string, string>>} Plano corrigido; se a conferência falhar, o mesmo.
 */
async function checkPlan(plan, { ask, lookup, choice, verseText, reference }) {
  const lines = Object.fromEntries(CHECKED_FIELDS.filter((field) => plan[field]).map((field) => [field, plan[field]]));
  if (!Object.keys(lines).length) return plan;
  const quotes = quotesText(await findPassages(lookup, CITING_FIELDS.map((field) => lines[field]).filter(Boolean).join('\n')));
  let checked;
  try {
    checked = readSermonPlan(shortCitations(await ask({ ...choice, part: 0, check: true, ...lines, ...(quotes ? { quotes } : {}) })));
  } catch (error) {
    if (error?.name === 'AbortError' || isRateLimit(error)) throw error;
    return plan;
  }
  // Só as linhas enviadas podem mudar: a conferência não acrescenta nem mexe nas cenas de hoje.
  const fixed = Object.fromEntries(Object.keys(lines).filter((field) => checked[field]).map((field) => [field, checked[field]]));
  // A verdade corrigida só fica se não for pior que a primeira (o versículo ao pé da letra, uma ordem, uma garantia).
  if (fixed.truth) fixed.truth = chooseTruth(fixed.truth, plan.truth, verseText, reference);
  return { ...plan, ...fixed };
}

/** O que vai ser falado em cada trecho, sem as perguntas para conversar. */
const speechOf = (sections) => [...sections.values()].map((text) => readSermonText(text).paragraphs.join('\n')).join('\n');

/**
 * Os defeitos da fala de um texto (speechFaults), com o que se pediu para ele.
 * @param {Map<number, string>} sections Trechos.
 * @param {object} sermon Pedido do texto inteiro.
 * @returns {string[]} Defeitos.
 */
const faultsOf = (sections, { kind, minutes, part, until }) => speechFaults(speechOf(sections), {
  questions: questionsIn(stepsFor(minutes).slice(part - 1, until)), short: Boolean(sermonKind(kind)?.short),
});

/**
 * A fala refeita serve? Só se tiver os mesmos trechos e menos defeitos, sem encolher o texto nem trazer passagem nova.
 * @param {Map<number, string>} again Trechos refeitos.
 * @param {Map<number, string>} first Trechos de antes.
 * @param {object} sermon Pedido do texto inteiro.
 * @param {string} reference Referência do versículo: dizer de onde ele é não é trazer passagem nova.
 * @returns {boolean} true quando pode ficar no lugar do primeiro.
 */
function isBetterSpeech(again, first, sermon, reference) {
  if ([...first.keys()].some((number) => !again.get(number))) return false;
  const [now, before] = [speechOf(again), speechOf(first)];
  const size = countWords(now) / countWords(before);
  const numbers = new Set(`${before} ${reference}`.match(/\d+/g) ?? []);
  return size >= 0.75 && size <= 1.5 && (now.match(/\d+/g) ?? []).every((number) => numbers.has(number))
    && faultsOf(again, sermon).length < faultsOf(first, sermon).length;
}

/**
 * Pede vários passos de uma vez a um modelo melhor. O app mede a fala do que voltou e, se ela soar picotada ou
 * distante, pede uma vez só que seja dita de outro jeito, sem mudar as ideias.
 * @param {object} draft Rascunho.
 * @param {{request: Function, sermon: object, verseText: string, reference: string, spoken: {opening: string[], truth: string[]}, onTuning: () => void}} options Envio, pedido (com until), versículo e a referência dele, o que o app diz e o aviso de que a fala vai ser refeita.
 * @returns {Promise<object|null>} Rascunho com os passos que vieram, em ordem, ou null se nenhum modelo melhor respondeu.
 */
async function writeWhole(draft, { request, sermon, verseText, reference, spoken, onTuning }) {
  let sections;
  try {
    sections = readSections((await request(sermon)).study);
  } catch (error) {
    // Cota cheia ou modelos fora do ar: a pregação segue passo a passo, com o modelo de sempre.
    if (error?.name === 'AbortError') throw error;
    return null;
  }
  if (!sections.get(sermon.part)) return null;
  const faults = faultsOf(sections, sermon);
  if (faults.length) {
    onTuning();
    const { kind, minutes, part, until } = sermon;
    const rewrite = [...sections].map(([number, text]) => `[${number}]\n${text}`).join('\n\n').slice(0, SERMON_LIMITS.rewrite);
    try {
      const again = readSections((await request({ kind, minutes, part, until, rewrite, faults })).study);
      if (isBetterSpeech(again, sections, sermon, reference)) sections = again;
    } catch (error) {
      // Não deu para refazer: fica o primeiro texto.
      if (error?.name === 'AbortError') throw error;
    }
  }
  let current = draft;
  for (let part = sermon.part; part <= sermon.until && sections.get(part); part += 1) {
    try {
      current = addSermonPart(current, sections.get(part), verseText, spoken);
    } catch (error) {
      if (!(error instanceof EmptyPartError)) throw error;
      break;
    }
  }
  return current === draft ? null : current;
}

/** Quanto esperar quando a cota por minuto enche, e quantas vezes. */
export const RATE_LIMIT_WAIT_SECONDS = 30;
const RATE_LIMIT_RETRIES = 2;

/**
 * Escreve a pregação: um pedido para o plano, um para conferi-lo e, se um modelo melhor responde, um para o texto
 * inteiro (dois ou três nas compridas), com mais um quando a fala precisa ser refeita. Senão, um por passo. Continua um
 * rascunho quando houver.
 * @param {object} options Dados.
 * @param {object} options.draft Rascunho (createDraft, ou o que sobrou de uma tentativa).
 * @param {(sermon: object) => Promise<{study: string}>} options.request Envia um pedido à IA.
 * @param {string} [options.verseText] Versículo, que o app põe inteiro depois da abertura.
 * @param {string} [options.reference] Referência do versículo.
 * @param {Array<{number: number, text: string}>} [options.verses] Trecho do capítulo em volta dele (planPassage), de onde o app lê o antes e o depois.
 * @param {{line: string, jesus: boolean}} [options.voice] O que o app já sabe sobre quem fala (readVoice).
 * @param {string} [options.book] O que o app já sabe do livro (introFacts), para o plano dizer quem fala com quem.
 * @param {(text: string) => Promise<Array<{reference: string, text: string}>>} [options.lookup] Passagens citadas numa linha do plano, com as palavras da Bíblia (as que não existem não vêm).
 * @param {(draft: object) => void} [options.onPart] Avisa a cada pedido pronto (para mostrar e poder continuar depois).
 * @param {(seconds: number) => Promise<void>} [options.wait] Espera quando a cota por minuto enche; sem ela, o erro sobe.
 * @returns {Promise<object>} Rascunho completo.
 */
export async function writeSermon({
  draft, request, verseText = '', reference = '', verses = [], voice = { line: '', jesus: false }, book = '',
  lookup = async () => [], onPart = () => {}, wait = null,
}) {
  const { kind, minutes } = draft;
  let current = { ...draft };
  // Avisos para a tela de uma tentativa que parou no meio.
  delete current.whole;
  delete current.tuning;
  // Os pedidos são muitos e pequenos: a cota por minuto pode encher no meio. Espera e tenta o mesmo de novo.
  const ask = async (sermon) => {
    for (let tries = 0; ; tries += 1) {
      try {
        return (await request(sermon)).study;
      } catch (error) {
        if (!wait || !isRateLimit(error) || tries >= RATE_LIMIT_RETRIES) throw error;
        await wait(RATE_LIMIT_WAIT_SECONDS);
      }
    }
  };
  if (!current.planned) {
    const facts = [voice.jesus && !voice.line ? JESUS_SPEAKS : '', book].filter(Boolean).join('\n').slice(0, SERMON_LIMITS.book);
    const choice = { kind, minutes, ...(voice.line ? { voice: voice.line } : {}), ...(facts ? { book: facts } : {}) };
    const { otherTruth, ...first } = readSermonPlan(shortCitations(await ask({ ...choice, part: 0 })));
    const truth = chooseTruth(first.truth, otherTruth, verseText, reference);
    // Quem fala, quando o app sabe, não é assunto da IA: a linha dela nem vai para a conferência. Um "nenhum" também não.
    if (voice.line) delete first.who;
    for (const field of ['mistake', 'proof']) if (NOTHING.test(first[field] ?? '')) delete first[field];
    const plan = await checkPlan({ ...first, ...(truth ? { truth } : {}) }, { ask, lookup, choice, verseText, reference });
    if (plan.title) plan.title = safeTitle(plan.title, plan.subject, verseText);
    const found = {};
    // Passagem que o app não achou na Bíblia não entra: sai a citação, e fica só o que não depende dela.
    for (const field of CITING_FIELDS) {
      found[field] = await findPassages(lookup, plan[field]);
      if (plan[field] && !found[field].length) plan[field] = splitSentences(plan[field]).filter((sentence) => !CITATION.test(sentence)).join(' ');
    }
    if (voice.line) plan.who = voice.line;
    else if (voice.jesus && !/Jesus/.test(plan.who ?? '')) plan.who = JESUS_SPEAKS;
    // O engano só é dito com a passagem que o desfaz.
    const proof = pickProof(found.proof, reference);
    plan.mistake = proof ? readMistake(plan.mistake, { truth: plan.truth, verseText }) : '';
    current = { ...current, ...plan, quotes: { passage: quotesText(found.passage), proof: plan.mistake ? proof : null }, planned: true };
    onPart(current);
  }
  // O app diz a parte da Bíblia; o que ela ocupa sai do tamanho pedido à IA.
  const spoken = spokenPlan(current, { verseText, reference, verses });
  const fixed = countWords([...spoken.opening, ...spoken.truth].join(' '));
  const plan = Object.fromEntries(STEP_FIELDS.filter((field) => current[field]).map((field) => [field, current[field]]));
  let whole = true;
  while (current.done < sermonParts(minutes)) {
    const part = current.done + 1;
    const previous = draftText(current);
    const sizes = whole ? wholeSizes({ kind, minutes, part, written: current.written, fixed }) : [];
    if (sizes.length > 1) {
      const until = part + sizes.length - 1;
      const ids = stepsFor(minutes).slice(part - 1, until).map(({ id }) => id);
      const sermon = {
        kind, minutes, part, until, sizes, ...plan,
        // O modelo precisa saber o que o app lê em cada ponto, para o texto seguir dali.
        ...(ids.includes('chegar') && spoken.opening.length ? { readyOpening: spoken.opening.join('\n\n') } : {}),
        ...(ids.includes('verdade') && spoken.truth.length ? { readyTruth: spoken.truth.join('\n\n') } : {}),
        ...(ids.includes('passagem') && current.quotes?.passage ? { quotes: current.quotes.passage } : {}),
        ...(part > 1 ? { previous } : {}),
      };
      onPart({ ...current, whole: true });
      const next = await writeWhole(current, {
        request, sermon, verseText, reference, spoken, onTuning: () => onPart({ ...current, whole: true, tuning: true }),
      });
      whole = Boolean(next) && next.done === until;
      current = next ?? current;
      onPart(current);
      if (next) continue;
    }
    const words = wordsForPart({ kind, minutes, part, written: current.written, fixed });
    // O texto real da passagem vai só com o passo que fala dela.
    const { id } = stepsFor(minutes)[part - 1];
    const quotes = id === 'passagem' ? current.quotes?.passage : '';
    const sermon = {
      kind, minutes, part, words, ...plan,
      ...(quotes ? { quotes } : {}),
      ...(part > 1 ? { previous } : {}),
    };
    try {
      current = addSermonPart(current, await ask(sermon), verseText, spoken);
    } catch (error) {
      // Veio vazio ou só repetiu o que já foi dito: pede mais uma vez antes de parar.
      if (!(error instanceof EmptyPartError)) throw error;
      current = addSermonPart(current, await ask(sermon), verseText, spoken);
    }
    onPart(current);
  }
  return current;
}

/**
 * Confere o campo "sermon" de um pedido (servidor local).
 * @param {unknown} value Campo recebido.
 * @returns {boolean} true quando pode ir para a IA.
 */
export function isValidSermonRequest(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const allowed = ['kind', 'minutes', 'part', 'until', 'sizes', 'words', 'check', 'voice', 'book', 'quotes', 'readyOpening', 'readyTruth', 'previous', 'rewrite', 'faults', ...PLAN_FIELDS];
  if (Object.keys(value).some((key) => !allowed.includes(key)) || !cleanSermonChoice(value)) return false;
  const text = (key, limit) => value[key] === undefined
    || (typeof value[key] === 'string' && value[key].trim() !== '' && value[key].length <= limit);
  if (!['previous', 'quotes', 'voice', 'book', 'rewrite'].every((key) => text(key, SERMON_LIMITS[key])) || !PLAN_FIELDS.every((key) => text(key, SERMON_LIMITS.field))
    || !['readyOpening', 'readyTruth'].every((key) => text(key, SERMON_LIMITS.ready))) return false;
  const count = (number, min, max) => Number.isInteger(number) && number >= min && number <= max;
  if (!count(value.part, 0, sermonParts(value.minutes))) return false;
  // Conferir (check) é só do plano, e precisa das linhas dele.
  if (value.check !== undefined && (value.check !== true || value.part !== 0 || !CHECKED_FIELDS.some((key) => value[key]))) return false;
  // O que o app sabe do livro e de quem fala só vai com o plano e a conferência dele.
  if ((value.book !== undefined || value.voice !== undefined) && value.part !== 0) return false;
  // Refazer a fala: só o texto e o que soou mal.
  if (value.rewrite !== undefined || value.faults !== undefined) {
    return value.part > 0 && count(value.until, value.part + 1, sermonParts(value.minutes))
      && value.rewrite !== undefined && Array.isArray(value.faults) && value.faults.length > 0 && value.faults.every((fault) => SPEECH_FAULTS.includes(fault))
      && Object.keys(value).every((key) => ['kind', 'minutes', 'part', 'until', 'rewrite', 'faults'].includes(key));
  }
  const size = (words) => count(words, SERMON_LIMITS.minWords, SERMON_LIMITS.maxWords);
  // Do segundo passo em diante vai o que já foi escrito.
  if ((value.part > 1) !== (value.previous !== undefined)) return false;
  // Vários passos de uma vez (until): um tamanho para cada um, e o que o app lê entre eles.
  if (value.until !== undefined) {
    return value.part > 0 && value.words === undefined && count(value.until, value.part + 1, sermonParts(value.minutes))
      && Array.isArray(value.sizes) && value.sizes.length === value.until - value.part + 1 && value.sizes.every(size);
  }
  if (['sizes', 'readyOpening', 'readyTruth'].some((key) => value[key] !== undefined)) return false;
  // O plano (parte 0) não tem tamanho; todo passo tem.
  return value.part === 0 ? value.words === undefined : size(value.words);
}

/**
 * Troca "estudo" por "pregação" nos avisos de erro do serviço de IA.
 * @param {string} message Aviso.
 * @returns {string} Aviso para a pregação.
 */
export function sermonErrorMessage(message) {
  return String(message ?? '')
    .replace('O estudo demorou demais.', 'A IA demorou demais.')
    .replace('gerar o estudo', 'escrever a pregação')
    .replace('não devolveu um estudo', 'não devolveu o texto');
}
