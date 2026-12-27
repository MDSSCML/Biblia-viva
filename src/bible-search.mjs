// A busca do app, do que a pessoa digitou até o que a tela mostra. Regras puras: quem chama entrega os textos e desenha.
// Nada sai do aparelho e não há IA. Cada passo só acontece quando o anterior não achou nada:
// 1. As palavras como vieram, na versão aberta (searchBible, em bible-core.mjs).
// 2. O nome de uma passagem: "filho pródigo" (known-passages.mjs). Ela aparece também em cima do que o passo 1 achou.
// 3. Palavras com o capítulo: "Salmo 91 mil cairão".
// 4. Só o assunto do pedido: "versículo que fala sobre casamento".
// 5. Uma palavra só: conserta o erro de digitação ("miseriocordia") ou, se a Bíblia não a tem ("depressão"), mostra versículos
//    escolhidos para aquele assunto (a lista do momento, data/versiculos-notificacao.json).
// 6. Os versículos mais parecidos com o que a pessoa lembra (verse-finder.mjs), na BPM e na Almeida de 1911, que é de onde
//    vem a maior parte das frases que se sabe de cor. O texto que aparece é sempre o da versão aberta.
// Antes de tudo: quem escreve que quer morrer recebe acolhimento, e não uma lista de versículos com essas palavras.
import { findBookByName, searchBible, splitReference } from './bible-core.mjs';
import { DEFAULT_VERSION, placeInVersion, versionOf } from './bible-versions.mjs';
import { emotions } from './emotions.mjs';
import { findKnownPassage } from './known-passages.mjs';
import { EMOTION_SUBJECTS, SUBJECTS, soundsInDanger, subjectsInText } from './moment-learning.mjs';
import { createVerseFinder, searchSubject } from './verse-finder.mjs';

/** A versão de domínio público com a frase que muita gente decorou. */
export const OLD_VERSION = 'ARC1911';
/** Nome da versão para as frases da tela, sem o que só interessa na ficha dela: "Almeida de 1911". */
export const spokenName = (id) => versionOf(id).nome.replace('Revista e Corrigida ', '');
/** Quanto a montagem trabalha antes de deixar a tela respirar, em milissegundos. */
const SLICE = 16;
/** Quanto a busca espera a Almeida de 1911 antes de mostrar o que já tem: pouco, se já achou; mais, se ainda não. */
const WAIT = { sure: 600, unsure: 3000 };
/** Quantos versículos parecidos aparecem, e quantos de um assunto por vez. */
const MOST = 8;
/**
 * Cortes da lista de parecidos, medidos com test/fixtures/frases-lembradas.mjs: least, a menor nota que aparece; near, a parte
 * da nota do primeiro que os outros precisam ter; far, abaixo dela o mais provável é que a frase não esteja na Bíblia.
 */
const CUT = { least: 0.35, near: 0.75, far: 0.5 };
/** A partir de quantas palavras uma frase tem jeito de versículo lembrado. */
const LONG_PHRASE = 5;
/** O texto de outra versão só aparece junto quando a frase se parece bem mais com ele do que com o da versão aberta. */
const QUOTE_GAIN = 0.08;

/** O versículo está dentro da passagem? */
const isInside = ({ bookId, chapter, number }, passage) => bookId === passage.bookId
  && (chapter > passage.chapter || (chapter === passage.chapter && number >= passage.verse))
  && (chapter < passage.lastChapter || (chapter === passage.lastChapter && number <= passage.lastVerse));

/**
 * Confere o cartão da passagem com o que apareceu. A palavra que está no texto dispensa o cartão que só tem parte dela ("um dia
 * para o Senhor é como mil anos" não é "os mil anos" de Apocalipse). O versículo achado em outro lugar vem antes do cartão.
 */
function checkPassage(found) {
  const { kind, passage, results, level } = found;
  if (!passage || passage.exact) return found;
  if (kind === 'words') return passage.alone || results.some((verse) => isInside(verse, passage)) ? found : { ...found, passage: null };
  return kind === 'similar' && level === 'sure' && !isInside(results[0], passage) ? { ...found, passageLast: true } : found;
}

/** Espera um tempo e devolve sempre o mesmo valor. */
const after = (time, value) => new Promise((resolve) => { setTimeout(resolve, time, value); });

/**
 * @typedef {object} FoundVerse
 * @property {string} bookId Livro.
 * @property {string} bookName Nome do livro na versão aberta.
 * @property {number} chapter Capítulo, na versão aberta.
 * @property {number} number Versículo, na versão aberta.
 * @property {string} text Texto, da versão aberta.
 * @property {{version: string, text: string}} [quote] O trecho da versão em que a frase está, quando a aberta diz de outro jeito.
 * @property {string} [version] Só quando a versão aberta não traz o versículo: de que versão é o texto.
 * @property {number|null} [openAt] Só nesse caso: o versículo da versão aberta que fica logo antes.
 */

/**
 * @typedef {object} SearchFound
 * @property {'reference'|'words'|'passage'|'similar'|'subject'|'none'} kind reference: abrir direto; words: a palavra está no
 *   texto; passage: a passagem conhecida (às vezes, com versículos dela); similar: versículos parecidos; subject: versículos escolhidos para o assunto.
 * @property {string} query O que a pessoa digitou.
 * @property {string} term O que foi procurado de fato.
 * @property {string} version Versão aberta.
 * @property {number} total Quantos há.
 * @property {FoundVerse[]} results Os que aparecem agora.
 * @property {object|null} passage Passagem conhecida (findKnownPassage).
 * @property {boolean} [passageLast] O cartão dela vem depois dos versículos.
 * @property {{book: string, chapter: number, firstVerse: number|null, lastVerse: number|null}|null} place Referência digitada junto.
 * @property {string} [corrected] A palavra digitada com erro (term já é a certa).
 * @property {'sure'|'near'|'far'} [level] Nos parecidos: achou, chegou perto ou talvez a frase não esteja na Bíblia.
 * @property {string} [subject] Assunto dos versículos escolhidos ("tristeza").
 * @property {string} [offer] Assunto que vale oferecer embaixo dos parecidos, para quem não estava lembrando de um versículo.
 * @property {boolean} [offered] A pessoa tocou no assunto oferecido.
 * @property {boolean} [danger] A pessoa pode estar pedindo socorro.
 * @property {(offset: number) => FoundVerse[]} [more] Próxima página, na busca por palavra e no assunto.
 * @property {Promise<SearchFound|null>|null} [later] Resposta melhor, quando a Almeida de 1911 ainda está chegando.
 */

/**
 * Prepara a busca do app.
 * @param {object} sources De onde vêm os textos.
 * @param {() => Array<object>} sources.readBpm Livros da BPM (vazio enquanto não carregaram).
 * @param {() => Promise<Array<object>|null>} sources.readOld Livros da Almeida de 1911, ou null quando não é hora de baixar.
 * @param {() => Array<{code: string, end?: number, text: string, subjects: string[]}>|null} [sources.readChosen] Lista do momento.
 * @param {() => Promise<void>} [sources.pause] Pausa entre os pedaços da montagem.
 * @returns {{prepare: () => Promise<boolean>, prepareOld: () => Promise<boolean>, search: (query: string, open: object) => Promise<SearchFound>, openSubject: Function}} Busca.
 */
export function createBibleSearch({ readBpm, readOld, readChosen = () => null, pause = () => after(0) }) {
  // Os da lista do momento são os mais conhecidos: na disputa apertada, vêm antes.
  let known = null;
  const finder = createVerseFinder({
    isKnown: (key) => (known ??= readChosen() ? new Set(readChosen().map(({ code }) => code)) : null)?.has(key) ?? false,
  });
  let bpmReady = null;
  let oldReady = null;

  /** Monta uma versão aos poucos, sem travar a tela. */
  async function build(version, books) {
    let start = performance.now();
    const steps = finder.add(version, books);
    while (!steps.next().done) {
      if (performance.now() - start < SLICE) continue;
      await pause();
      start = performance.now();
    }
    return true;
  }

  /**
   * Deixa a busca por frase pronta na BPM. Pode ser chamada antes, enquanto a pessoa digita.
   * @returns {Promise<boolean>} false enquanto o texto da BPM não carregou.
   */
  function prepare() {
    const books = readBpm();
    if (!books?.length) return Promise.resolve(false);
    bpmReady ??= build(DEFAULT_VERSION, books);
    return bpmReady;
  }

  /**
   * Junta a Almeida de 1911. Sem ela (sem internet, economia de dados), a busca segue só com a BPM e tenta na próxima.
   * @returns {Promise<boolean>} true quando ela está pronta.
   */
  function prepareOld() {
    oldReady ??= prepare().then(readOld)
      .then((books) => (books?.length ? build(OLD_VERSION, books) : false))
      .catch(() => false)
      .then((ready) => {
        if (!ready) oldReady = null;
        return ready;
      });
    return oldReady;
  }

  /**
   * Um versículo achado em outra versão, com o texto e o número da versão aberta.
   * @returns {FoundVerse} Versículo.
   */
  function inOpenVersion(books, verse) {
    const book = books.find(({ id }) => id === verse.bookId);
    const here = placeInVersion(books, verse);
    const { chapter, number, text } = here ?? verse;
    const result = { bookId: verse.bookId, bookName: book?.name ?? verse.bookId, chapter, number, text };
    if (here) return result;
    const numbers = book?.chapters.find((item) => Number(item.chapter) === chapter)?.verses.map((item) => Number(item.number)) ?? [];
    return { ...result, version: verse.version, openAt: numbers.filter((each) => each < number).at(-1) ?? null };
  }

  /** O pedaço do texto que mais se parece com a busca, com "…" onde ele foi cortado e sem as aspas de fala (ele já vai entre aspas). */
  function excerpt(term, full) {
    const text = full.replace(/[“”]/g, '');
    const parts = text.match(/[^,;:.!?]+[,;:.!?]*\s*/g) ?? [text];
    let best = { score: 0, text };
    for (let from = 0; from < parts.length; from += 1) {
      for (let to = from + 1; to <= parts.length; to += 1) {
        const piece = parts.slice(from, to).join('').trim();
        const score = finder.compare(term, piece);
        if (score <= best.score) continue;
        best = { score, text: `${from ? '…' : ''}${to < parts.length ? `${piece.replace(/[,;:]$/, '')}…` : piece}` };
      }
    }
    return best.text;
  }

  /** Os versículos parecidos com a frase. */
  function look({ term, books, base }) {
    const { place, version } = base;
    const found = finder.find(term, { limit: place ? 60 : MOST });
    const inside = place ? found.filter((verse) => verse.bookId === place.book && verse.chapter === place.chapter) : [];
    const list = inside.length ? inside : found;
    const top = list[0]?.score ?? 0;
    // Com uma palavra só, todos os que têm a palavra (ou outra da mesma família) valem quase o mesmo.
    const least = Math.max(CUT.least, /\s/.test(term) ? top * CUT.near : 0);
    const results = [];
    for (const verse of list.filter(({ score }) => score >= least).slice(0, MOST)) {
      const result = inOpenVersion(books, verse);
      if (results.some((item) => item.bookId === result.bookId && item.chapter === result.chapter && item.number === result.number)) continue;
      const better = verse.version !== version && !result.version && finder.compare(term, verse.text) - finder.compare(term, result.text) >= QUOTE_GAIN;
      results.push(better ? { ...result, quote: { version: verse.version, text: excerpt(term, verse.text) } } : result);
    }
    const level = list[0]?.sure ? 'sure' : top >= CUT.far ? 'near' : 'far';
    return { ...base, kind: results.length ? 'similar' : 'none', term, total: results.length, results, level };
  }

  /** Os versículos escolhidos para um assunto, do que mais acolhe para os outros, como "PSA.34.18". */
  function chosenFor(subject) {
    // Os das carinhas de "Como você está hoje?" vêm antes; depois, os que têm o assunto em primeiro lugar.
    const comfort = emotions.filter(({ id }) => EMOTION_SUBJECTS[id].includes(subject)).flatMap(({ passages }) => passages)
      .filter(({ verses }) => verses.length === 1).map(({ bookId, chapter, verses }) => `${bookId}.${chapter}.${verses[0]}`);
    const listed = (readChosen() ?? []).filter(({ end, subjects }) => !end && subjects.includes(subject));
    const first = listed.filter(({ subjects }) => subjects[0] === subject);
    return [...new Set([...comfort, ...[...first, ...listed].map(({ code }) => code)])];
  }

  /**
   * Versículos escolhidos para um assunto.
   * @param {{term: string, books: Array<object>, base: object}} asked Busca.
   * @param {string} [subject] Assunto (sem ele, o da busca).
   * @returns {SearchFound|null} null quando a busca não tem assunto conhecido ou os textos ainda não chegaram.
   */
  function aboutSubject({ term, books, base }, subject = subjectsInText(term, 1)[0]) {
    const bpm = readBpm();
    if (!subject || !bpm?.length) return null;
    const verses = chosenFor(subject).map((code) => {
      const [bookId, chapter, number] = code.split('.');
      const text = bpm.find(({ id }) => id === bookId)?.chapters.find((item) => Number(item.chapter) === Number(chapter))?.verses
        .find((item) => Number(item.number) === Number(number))?.text;
      return { bookId, chapter: Number(chapter), number: Number(number), text, version: DEFAULT_VERSION };
    }).filter(({ text }) => text);
    if (!verses.length) return null;
    const page = (offset, size) => verses.slice(offset, offset + size).map((verse) => inOpenVersion(books, verse));
    return { ...base, kind: 'subject', term, subject, total: verses.length, results: page(0, MOST), more: (offset) => page(offset, 50) };
  }

  /**
   * Procura o que a pessoa digitou.
   * @param {string} query Texto.
   * @param {{books: Array<object>, version: string, limit?: number}} open Livros e id da versão aberta; limit: tamanho da página.
   * @returns {Promise<SearchFound>} O que mostrar.
   */
  async function search(query, open) {
    const found = checkPassage(await findText(query, open));
    if (found.later) found.later = found.later.then((better) => better && checkPassage(better));
    return found;
  }

  /** Os passos da busca, na ordem do alto deste arquivo. */
  async function findText(query, { books, version, limit = 50 }) {
    const typed = String(query ?? '').trim();
    const base = { query: typed, version, passage: findKnownPassage(typed), place: null };
    if (soundsInDanger(typed)) {
      const comfort = aboutSubject({ term: typed, books, base: { ...base, passage: null } }, 'tristeza');
      if (comfort) return { ...comfort, danger: true };
    }
    const nothing = { ...base, kind: 'none', term: typed, total: 0, results: [] };
    /** Busca por palavra; null quando não acha. */
    const words = (term, where = books) => {
      const { total, results } = searchBible(where, term, { offset: 0, limit });
      const more = (offset) => searchBible(where, term, { offset, limit: 50 }).results;
      return total ? { ...base, kind: 'words', term, total, results, more } : null;
    };

    const asTyped = words(typed);
    if (asTyped) return asTyped;
    if (typed.includes('*')) return nothing;
    const onlyPassage = { ...nothing, kind: 'passage' };
    if (base.passage?.exact) return onlyPassage;
    // "1 João", "Apocalipse": o nome do livro, sem capítulo.
    const book = findBookByName(typed, books);
    if (book) return { ...nothing, kind: 'reference', place: { book, chapter: 1, firstVerse: null, lastVerse: null } };

    let term = typed;
    const split = splitReference(typed, books);
    if (split) {
      const { text, ...place } = split;
      if (place.firstVerse !== null) return { ...nothing, kind: 'reference', place };
      term = text;
      base.place = place;
      base.passage ??= findKnownPassage(text);
      const chapter = books.filter(({ id }) => id === place.book)
        .map((item) => ({ ...item, chapters: item.chapters.filter((each) => Number(each.chapter) === place.chapter) }));
      const inChapter = words(text, chapter);
      if (inChapter) return inChapter;
    }
    const subject = searchSubject(term);
    const askedAbout = subject !== term;
    term = subject;
    if (term !== typed) {
      const about = words(term);
      if (about) return { ...about, place: null };
    }
    if (!(await prepare())) return base.passage?.alone ? onlyPassage : aboutSubject({ term, books, base }) ?? { ...nothing, term };

    const asked = { term, books, base };
    const alone = !/\s/.test(term);
    /** A palavra consertada, se ela está mesmo na versão aberta. */
    const corrected = (options) => {
      const right = alone && finder.correctWord(term, options);
      const fixed = right && words(right);
      return fixed ? { ...fixed, corrected: term } : null;
    };
    /**
     * Entre os parecidos e o assunto. Ficam com o assunto a palavra que a Bíblia não tem ("depressão"), o pedido curto de um
     * tema ("versículo para quem está desempregado") e a frase curta que não se parece com nada ("estou desempregado"). Na
     * frase comprida a pessoa quase sempre está lembrando de um versículo: vão os parecidos, e o assunto fica oferecido.
     */
    const choose = (found) => {
      const { passage } = base;
      if (passage) {
        // O nome de uma passagem com uma palavra diferente: os parecidos só entram se a frase estiver mesmo no texto.
        if (found.kind === 'none' || (passage.alone && (alone || found.level !== 'sure'))) return onlyPassage;
        // A história contada com as próprias palavras: os versículos dela vêm antes, e os de fora só quando se parecem mesmo.
        const inside = found.results.filter((verse) => isInside(verse, passage));
        if (found.level === 'far') return { ...onlyPassage, results: inside, total: inside.length };
        return found.level === 'near' ? { ...found, results: [...inside, ...found.results.filter((verse) => !inside.includes(verse))] } : found;
      }
      if (alone || found.kind === 'none') return aboutSubject(asked) ?? corrected({ near: true }) ?? found;
      if (found.level === 'sure') return found;
      const about = aboutSubject(asked);
      if (about && (askedAbout || found.level === 'far') && term.split(/\s+/).length < LONG_PHRASE) return about;
      return about ? { ...found, offer: about.subject } : found;
    };

    const fixed = corrected();
    if (fixed) return fixed;
    const first = look(asked);
    if (finder.has(OLD_VERSION)) return choose(first);
    const ready = prepareOld();
    const arrived = await Promise.race([ready, after(first.level === 'sure' ? WAIT.sure : WAIT.unsure, null)]);
    if (arrived) return choose(look(asked));
    return arrived === null ? { ...choose(first), later: ready.then((done) => (done ? choose(look(asked)) : null)) } : choose(first);
  }

  /**
   * Os versículos do assunto que a busca ofereceu embaixo dos parecidos.
   * @param {SearchFound} found O que a busca achou (com offer).
   * @param {Array<object>} books Livros da versão aberta.
   * @returns {SearchFound|null} Versículos.
   */
  const openSubject = ({ query, term, version, offer }, books) => {
    const found = aboutSubject({ term, books, base: { query, version, passage: null, place: null } }, offer);
    return found && { ...found, offered: true };
  };

  return { prepare, prepareOld, search, openSubject };
}

/**
 * As frases da tela de resultados.
 * @param {SearchFound} found O que a busca achou.
 * @returns {{summary: string, count: string, hint: string}} summary: o quadro no alto; count: ao lado do título; hint: no lugar da
 *   lista, quando não há nada.
 */
export function searchMessages(found) {
  const { kind, query, term, total, results, corrected, place, passage } = found;
  const { sigla } = versionOf(found.version);
  const count = `${total} resultado(s)`;
  if (kind === 'words') {
    // A palavra como a pessoa escreveu ("Deus", não "deus"), sem o "*".
    const prefix = /^[^\s*]+\*$/.test(term);
    const what = prefix ? `palavras que começam com “${term.slice(0, -1)}”` : `“${term}”`;
    const shown = `mostrando ${results.length} de ${total} resultado(s)`;
    if (corrected) return { summary: `Não achei “${corrected}”. Procurei ${what} · ${shown}`, count, hint: '' };
    return { summary: `Busca ${place ? `em ${results[0].bookName} ${place.chapter}` : 'na Bíblia'}: ${what} · ${shown}`, count, hint: '' };
  }
  if (kind === 'passage') {
    return { summary: passage.exact ? `“${query}” é uma passagem conhecida:` : 'Esta passagem pode ser a que você procura:', count: '1 passagem', hint: '' };
  }
  if (kind === 'subject') {
    const verses = `${total} versículos`;
    if (found.danger) {
      return {
        summary: 'Você não está sozinho. Se a dor estiver grande demais, procure agora alguém de confiança ou um serviço de apoio emocional. Deus está perto de quem sofre:',
        count: verses, hint: '',
      };
    }
    const missing = /\s/.test(term) ? `Não achei “${term}” na Bíblia. ` : `“${term}” não aparece na ${sigla}. `;
    return { summary: `${found.offered ? '' : missing}Versículos escolhidos sobre ${SUBJECTS[found.subject]}:`, count: verses, hint: '' };
  }
  if (kind === 'similar') return { summary: similarSummary(found, sigla), count: total === 1 ? '1 parecido' : `${total} parecidos`, hint: '' };
  return { summary: `Não achei “${term}” na Bíblia.`, count, hint: 'Tente só as palavras principais da frase ou uma referência, como João 3:16.' };
}

/** A frase em cima dos parecidos: diz se achou, se chegou perto ou se talvez a frase nem esteja na Bíblia. */
function similarSummary({ term, results, level }, sigla) {
  const one = results.length === 1;
  const closest = one ? 'O mais parecido é este:' : 'Os mais parecidos são estes:';
  if (!/\s/.test(term)) {
    const other = results.every(({ quote }) => quote && quote.version === results[0].quote.version) && spokenName(results[0].quote.version);
    return `“${term}” não aparece na ${sigla}. ${other ? `A ${other} usa essa palavra ${one ? 'neste versículo' : 'nestes versículos'}:` : closest}`;
  }
  if (level === 'sure') return `Na ${sigla}, “${term}” está com outras palavras. É ${one ? 'este' : 'um destes'} que você procura?`;
  if (level === 'near') return `Não achei “${term}” com essas palavras. ${closest}`;
  return `Não achei “${term}” na Bíblia, e pode ser que essa frase não esteja nela. ${closest}`;
}
