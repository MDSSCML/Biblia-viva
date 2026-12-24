/**
 * "Palavra do dia": uma passagem por dia sorteada da Bíblia inteira (BPM), sem repetir.
 *
 * - Frase sempre completa. Muitos versículos da Bíblia param no meio da frase (Mateus 26:6 termina em
 *   "na casa de Simão, o leproso,"). Aqui eles são juntados até a frase fechar: Mateus 26:6-7.
 *   Frases com mais de MAX_VERSES versículos (quase sempre listas) ficam fora do sorteio.
 * - Guarda pouco: uma semente, a posição no baralho e a passagem de hoje. O baralho é refeito sempre igual
 *   a partir da semente, então duas abas abertas no mesmo dia chegam à mesma passagem.
 * - É diferente do "Seu momento de hoje", que usa versículos escolhidos um por um.
 * Funções puras; a tela é montada em app.mjs.
 */
import { tidyVerse } from './moment.mjs';

/** Onde fica o sorteio neste aparelho. */
export const DAILY_WORD_KEY = 'biblia-viva:palavra-do-dia';
/** Sorteio da versão anterior do app (guardava a ordem dos 31 mil versículos). */
export const OLD_DAILY_KEY = 'biblia-viva:daily-v2';
/** Uma passagem do sorteio tem no máximo quatro versículos. */
export const MAX_VERSES = 4;

/** Fim de frase: ponto final, interrogação, exclamação ou reticências, com ou sem aspas depois. */
const SENTENCE_END = /[.!?…][”"’'»)\]\s]*$/;

/**
 * O texto termina uma frase?
 * @param {string} text Texto.
 * @returns {boolean} true se a frase fechou.
 */
export function endsSentence(text) {
  return SENTENCE_END.test(String(text ?? ''));
}

/**
 * Divide a Bíblia em passagens de frase completa (de um a MAX_VERSES versículos do mesmo capítulo).
 * @param {Array<{id: string, name: string, chapters: Array<{chapter: number, verses: Array<{number: number, text: string}>}>}>} books Corpus.
 * @returns {Array<{code: string, bookId: string, bookName: string, chapter: number, verses: Array<{number: number, text: string}>}>} Passagens, na ordem da Bíblia.
 */
export function sentencePassages(books) {
  const passages = [];
  for (const book of books) {
    for (const { chapter, verses } of book.chapters) {
      let open = [];
      for (const verse of verses) {
        open.push(verse);
        if (!endsSentence(verse.text)) continue;
        // Começo em minúscula: a frase vem de antes (um capítulo que terminou sem ponto).
        const whole = !/^\p{Ll}/u.test(open[0].text);
        if (whole && open.length <= MAX_VERSES) {
          passages.push({
            code: `${book.id}.${chapter}.${open[0].number}`, bookId: book.id, bookName: book.name, chapter, verses: open,
          });
        }
        open = [];
      }
    }
  }
  return passages;
}

/** Gerador de números em [0, 1) a partir de uma semente (mulberry32): a mesma semente dá sempre a mesma sequência. */
function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(value ^ (value >>> 15), value | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Baralho: as posições de 0 a total - 1 embaralhadas (Fisher–Yates).
 * @param {number} total Quantas passagens.
 * @param {number} seed Semente.
 * @returns {Uint16Array|Uint32Array} Ordem.
 */
export function shuffledDeck(total, seed) {
  const deck = total > 65535 ? new Uint32Array(total) : new Uint16Array(total);
  for (let index = 0; index < total; index += 1) deck[index] = index;
  const random = seededRandom(seed);
  for (let index = total - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [deck[index], deck[other]] = [deck[other], deck[index]];
  }
  return deck;
}

/** Confere o que está guardado. Qualquer coisa estranha: null (o sorteio recomeça). */
function readState(value) {
  const valid = value && typeof value === 'object' && !Array.isArray(value)
    && Number.isInteger(value.seed) && Number.isInteger(value.index) && value.index >= -1
    && /^\d{4}-\d{2}-\d{2}$/.test(value.day) && typeof value.code === 'string';
  if (!valid) return null;
  const used = Array.isArray(value.used) ? value.used.filter((code) => typeof code === 'string') : [];
  return { seed: value.seed, index: value.index, day: value.day, code: value.code, used };
}

/**
 * Aproveita o sorteio da versão anterior: o que já saiu não volta, e a passagem de hoje continua a mesma.
 * @param {unknown} old Valor guardado ({ day, index, order, ... }).
 * @param {Array<{bookId: string, chapter: number, verses: Array<{number: number}>}>} passages Passagens.
 * @param {Array<string>} verseKeys Todos os versículos da Bíblia ("GEN.1.1").
 * @param {number} seed Semente do novo baralho.
 * @returns {object|null} Estado no formato novo, ou null se não der para aproveitar.
 */
export function migrateOldDraw(old, passages, verseKeys, seed) {
  if (!old || typeof old !== 'object' || !Array.isArray(old.order) || !Number.isInteger(old.index)
    || old.index < 0 || old.index >= old.order.length || !/^\d{4}-\d{2}-\d{2}$/.test(old.day)) return null;
  // A versão anterior guardava posições na lista de versículos em ordem alfabética.
  const keys = [...verseKeys].sort();
  const passageOf = new Map();
  for (const { code, bookId, chapter, verses } of passages) {
    for (const { number } of verses) passageOf.set(`${bookId}.${chapter}.${number}`, code);
  }
  const shown = old.order.slice(0, old.index + 1).map((position) => passageOf.get(keys[position]));
  return { seed, index: -1, day: old.day, code: shown.at(-1) ?? '', used: [...new Set(shown.filter(Boolean))] };
}

/**
 * Passagem de hoje. No mesmo dia, sempre a mesma; em outro dia, a próxima do baralho.
 * @param {unknown} saved Estado guardado (ou o de migrateOldDraw).
 * @param {Array<{code: string}>} passages Passagens (sentencePassages).
 * @param {string} today Hoje ("AAAA-MM-DD").
 * @param {() => number} [newSeed] Semente para um baralho novo.
 * @returns {{state: object, passage: object}|null} Estado para guardar e a passagem; null se não há passagens.
 */
export function drawDailyWord(saved, passages, today, newSeed = () => Math.floor(Math.random() * 2 ** 31)) {
  if (passages.length === 0) return null;
  let state = readState(saved) ?? { seed: newSeed(), index: -1, day: '', code: '', used: [] };
  const current = passages.find(({ code }) => code === state.code);
  // Relógio atrasado (hoje antes do dia guardado): mantém a passagem, sem gastar outra.
  if (current && today <= state.day) return { state, passage: current };

  let deck = shuffledDeck(passages.length, state.seed);
  let used = new Set(state.used);
  let index = state.index + 1;
  while (index < deck.length && used.has(passages[deck[index]].code)) index += 1;
  if (index >= deck.length) {
    // Acabou a Bíblia inteira (décadas de uso): começa outro baralho.
    state = { ...state, seed: newSeed() };
    deck = shuffledDeck(passages.length, state.seed);
    used = new Set();
    index = 0;
  }
  const passage = passages[deck[index]];
  return { state: { seed: state.seed, index, day: today, code: passage.code, used: [...used] }, passage };
}

/**
 * Passagem para quando o navegador não deixa guardar nada: a mesma o dia inteiro.
 * @param {Array<object>} passages Passagens.
 * @param {Date} date Dia.
 * @returns {object|null} Passagem.
 */
export function dailyWordWithoutStorage(passages, date) {
  if (passages.length === 0) return null;
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return passages[Math.floor(seededRandom(day)() * passages.length)];
}

/**
 * Passagem no formato dos favoritos, do compartilhar e do estudo.
 * @param {object} passage Passagem (sentencePassages).
 * @returns {{bookId: string, bookName: string, chapter: number, number: number, endNumber?: number, text: string, verses: Array<{number: number, text: string}>}} Trecho.
 */
export function wordVerse({ bookId, bookName, chapter, verses }) {
  const number = verses[0].number;
  const endNumber = verses.at(-1).number;
  return {
    bookId, bookName, chapter, number, ...(endNumber > number ? { endNumber } : {}),
    text: tidyVerse(verses.map(({ text }) => text.trim()).join(' ')),
    verses: verses.map((verse) => ({ number: verse.number, text: verse.text })),
  };
}
