// Introdução dos livros da Bíblia: leitura e regras dos dados de data/introducoes.json.
// Módulo puro, sem tela, rede nem armazenamento (o app.mjs busca o arquivo e desenha a janela).
//
// Cada livro em data/introducoes.json tem:
//   id         código do livro ("GEN")
//   grupo      uma das chaves de INTRO_GROUPS ("lei", "evangelhos"...)
//   frase      o livro numa frase (aparece no cartão do capítulo 1 e no alto da janela)
//   autor      quem escreveu: o que o texto diz, o que é tradição e onde há dúvida
//   epoca      quando foi escrito e quando os fatos acontecem
//   destino    para quem foi escrito
//   contexto   o que estava acontecendo
//   resumo     do que trata (lista de parágrafos)
//   divisao    lista de [trecho, título]; juntos, os trechos cobrem o livro inteiro, sem buraco
//              e sem repetir. Formatos: "1-11", "16", "12:1-25:18" e "2:18-32"
//   versiculos três versículos para guardar ("GEN.1.1"); o texto vem da versão que a pessoa lê
//   dica       como ler bem este livro
//   ligacao    como ele se liga ao restante da Bíblia
// As referências dentro dos textos ("Mateus 4:4") viram botões que mostram o versículo.
// test/introducoes.test.mjs confere tudo isso com o texto da Bíblia.
import { findBookByName } from './bible-core.mjs';

/** Grupos de livros, na ordem da Bíblia, com o nome mostrado no alto da janela. */
export const INTRO_GROUPS = Object.freeze({
  lei: 'Lei',
  historia: 'História de Israel',
  poesia: 'Poesia e sabedoria',
  profetasMaiores: 'Profetas maiores',
  profetasMenores: 'Profetas menores',
  evangelhos: 'Evangelhos',
  historiaIgreja: 'História da igreja',
  cartasPaulo: 'Cartas de Paulo',
  cartasGerais: 'Cartas gerais',
  profecia: 'Profecia',
});

/** Velocidade usada na estimativa do tempo de leitura (a mesma dos planos, tools/gerar-planos.mjs). */
const WORDS_PER_MINUTE = 200;

/** Quantos versículos, no máximo, a prévia de uma referência mostra dentro da janela. */
export const INTRO_PREVIEW_VERSES = 5;

/** Campos de texto obrigatórios de cada livro. */
const TEXT_FIELDS = ['frase', 'autor', 'epoca', 'destino', 'contexto', 'dica', 'ligacao'];

/** Referência dentro de um texto: "Mateus 4:1-11", "1 Coríntios 5:7", "Isaías 52:13–53:12". */
const TEXT_REFERENCE = /(?<![\p{L}\d])((?:[1-3] )?\p{Lu}\p{Ll}+) (\d{1,3}):(\d{1,3})(?:[-–](?:(\d{1,3}):)?(\d{1,3}))?(?!\d)/gu;

/**
 * Lê um trecho da divisão do livro.
 * @param {string} range "1-11", "16", "12:1-25:18" ou "2:18-32".
 * @returns {{chapter: number, verse: number|null, endChapter: number, endVerse: number|null}|null}
 *   Começo e fim; verse/endVerse null quando o trecho usa capítulos inteiros. null se não der para ler.
 */
export function parseIntroRange(range) {
  const text = String(range ?? '');
  const chapters = /^(\d{1,3})(?:-(\d{1,3}))?$/.exec(text);
  if (chapters) {
    const chapter = Number(chapters[1]);
    const endChapter = Number(chapters[2] ?? chapters[1]);
    return chapter >= 1 && endChapter >= chapter ? { chapter, verse: null, endChapter, endVerse: null } : null;
  }
  const verses = /^(\d{1,3}):(\d{1,3})-(?:(\d{1,3}):)?(\d{1,3})$/.exec(text);
  if (!verses) return null;
  const chapter = Number(verses[1]);
  const verse = Number(verses[2]);
  const endChapter = Number(verses[3] ?? verses[1]);
  const endVerse = Number(verses[4]);
  const ordered = endChapter > chapter || (endChapter === chapter && endVerse >= verse);
  return chapter >= 1 && verse >= 1 && ordered ? { chapter, verse, endChapter, endVerse } : null;
}

/**
 * Nome do trecho para a tela. Em livro de um capítulo só, fala em versículos.
 * @param {ReturnType<typeof parseIntroRange>} range Trecho lido.
 * @param {number} chapterCount Capítulos do livro.
 * @returns {string} "Capítulos 1 a 11", "Capítulo 16", "12:1 a 25:18" ou "Versículos 1 a 14".
 */
export function introRangeLabel(range, chapterCount) {
  if (range.verse === null) {
    return range.chapter === range.endChapter ? `Capítulo ${range.chapter}` : `Capítulos ${range.chapter} a ${range.endChapter}`;
  }
  if (chapterCount === 1) return `Versículos ${range.verse} a ${range.endVerse}`;
  const end = range.endChapter === range.chapter ? range.endVerse : `${range.endChapter}:${range.endVerse}`;
  return `${range.chapter}:${range.verse} a ${end}`;
}

/**
 * Confere e organiza o arquivo de introduções. Livro com dado faltando fica de fora (o app esconde o
 * botão dele), para um erro num livro não derrubar os outros.
 * @param {unknown} data Conteúdo de data/introducoes.json.
 * @returns {Map<string, object>} Introdução de cada livro, na ordem do arquivo.
 */
export function readBookIntros(data) {
  if (!data || typeof data !== 'object' || data.formato !== 1 || !Array.isArray(data.livros)) {
    throw new TypeError('O arquivo das introduções não está no formato esperado.');
  }
  const intros = new Map();
  const isText = (value) => typeof value === 'string' && value.trim() !== '';
  for (const book of data.livros) {
    if (!isText(book?.id) || !Object.hasOwn(INTRO_GROUPS, book.grupo) || !TEXT_FIELDS.every((field) => isText(book[field]))) continue;
    if (!Array.isArray(book.resumo) || !book.resumo.length || !book.resumo.every(isText)) continue;
    if (!Array.isArray(book.divisao) || !Array.isArray(book.versiculos)) continue;
    const sections = book.divisao.map((item) => ({ range: parseIntroRange(item?.[0]), title: item?.[1] }));
    if (!sections.length || !sections.every((section) => section.range && isText(section.title))) continue;
    const verses = book.versiculos.map(parseIntroVerse);
    if (!verses.length || verses.includes(null)) continue;
    intros.set(book.id, { ...book, sections, verses });
  }
  return intros;
}

/**
 * Lê uma referência de versículo dos dados ("GEN.1.1").
 * @param {string} ref Referência.
 * @returns {{bookId: string, chapter: number, verse: number}|null} Partes, ou null.
 */
export function parseIntroVerse(ref) {
  const match = /^([1-3A-Z]{3})\.(\d{1,3})\.(\d{1,3})$/.exec(String(ref ?? ''));
  return match ? { bookId: match[1], chapter: Number(match[2]), verse: Number(match[3]) } : null;
}

/**
 * Qual parte da divisão tem o capítulo aberto (para o "Você está aqui"). Quando um capítulo é dividido
 * entre duas partes, vale a primeira.
 * @param {Array<{range: object}>} sections Partes do livro.
 * @param {number} chapter Capítulo aberto.
 * @returns {number} Posição da parte, ou -1.
 */
export function introSectionAt(sections, chapter) {
  return sections.findIndex(({ range }) => chapter >= range.chapter && chapter <= range.endChapter);
}

/**
 * Livros que contam uma história: quem fala é gente da história, e não quem escreveu o livro. Com o autor junto,
 * a IA dizia que João 3:16 era "um discípulo que amava Jesus" escrevendo, e não Jesus falando.
 */
const NARRATIVE_GROUPS = new Set(['lei', 'historia', 'evangelhos', 'historiaIgreja']);

/**
 * O que o app sabe do livro, em poucas linhas, para a IA situar o versículo na mini pregação. Nas histórias, só a
 * parte do livro; nos outros, também quem escreveu, para quem e em que situação (Paulo preso, em Filipenses).
 * @param {{grupo: string, autor: string, destino: string, epoca: string, contexto: string, sections: Array<{range: object, title: string}>}|undefined} intro Introdução do livro (readBookIntros).
 * @param {number} chapter Capítulo do versículo.
 * @returns {string} Uma informação por linha, ou vazio sem a introdução.
 */
export function introFacts(intro, chapter) {
  if (!intro) return '';
  const chapterCount = intro.sections.at(-1)?.range.endChapter ?? 1;
  const section = intro.sections[introSectionAt(intro.sections, chapter)];
  return [
    ...(NARRATIVE_GROUPS.has(intro.grupo) ? [] : [
      `Quem escreveu: ${intro.autor}`,
      `Para quem: ${intro.destino}`,
      `Quando e de onde: ${intro.epoca}`,
      `O que estava acontecendo: ${intro.contexto}`,
    ]),
    // Livro de um capítulo só: as partes são de versículos, e não dá para saber em qual está.
    ...(section && chapterCount > 1 ? [`Esta parte do livro (${introRangeLabel(section.range, chapterCount).toLocaleLowerCase('pt-BR')}): ${section.title}`] : []),
  ].join('\n');
}

/**
 * Tempo de leitura do livro inteiro, arredondado para não parecer mais exato do que é.
 * @param {number} words Palavras do livro.
 * @returns {string} "2 min", "45 min", "1 h 5 min", "3 h" ou "" (sem palavras).
 */
export function introReadingTime(words) {
  if (!Number.isFinite(words) || words <= 0) return '';
  const minutes = Math.max(1, Math.round(words / WORDS_PER_MINUTE));
  if (minutes < 10) return `${minutes} min`;
  // De 5 em 5 minutos; livros de mais de duas horas, de meia em meia hora.
  const rounded = minutes < 120 ? Math.round(minutes / 5) * 5 : Math.round(minutes / 30) * 30;
  if (rounded < 60) return `${rounded} min`;
  const hours = Math.floor(rounded / 60);
  const rest = rounded % 60;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

/**
 * Conta as palavras de um livro do corpus.
 * @param {{chapters: Array<{verses: Array<{text: string}>}>}|undefined} book Livro.
 * @returns {number} Palavras.
 */
export function countBookWords(book) {
  let total = 0;
  for (const chapter of book?.chapters ?? []) {
    for (const verse of chapter.verses ?? []) total += String(verse.text ?? '').split(/\s+/).filter(Boolean).length;
  }
  return total;
}

/**
 * Separa um texto da introdução em pedaços comuns e referências bíblicas.
 * @param {string} text Texto.
 * @param {Array<{id: string, name: string}>} books Livros do app (nomes da tela).
 * @returns {Array<{type: 'text', text: string}|{type: 'ref', text: string, bookId: string, chapter: number,
 *   verse: number, endChapter: number, endVerse: number}>} Pedaços, na ordem do texto.
 */
export function splitIntroText(text, books) {
  const pieces = [];
  let last = 0;
  for (const match of text.matchAll(TEXT_REFERENCE)) {
    // Mesmo leitor de nomes da busca. Palavra que não é livro fica como texto comum.
    const bookId = findBookByName(match[1], books);
    if (!bookId) continue;
    if (match.index > last) pieces.push({ type: 'text', text: text.slice(last, match.index) });
    const chapter = Number(match[2]);
    const verse = Number(match[3]);
    pieces.push({
      type: 'ref',
      text: match[0],
      bookId,
      chapter,
      verse,
      endChapter: match[4] ? Number(match[4]) : chapter,
      endVerse: match[5] ? Number(match[5]) : verse,
    });
    last = match.index + match[0].length;
  }
  if (last < text.length) pieces.push({ type: 'text', text: text.slice(last) });
  return pieces;
}

/**
 * Versículos de uma referência, do texto já carregado no aparelho.
 * @param {Array<{id: string, chapters: Array<{chapter: number, verses: Array<{number: number, text: string}>}>}>} books Bíblia.
 * @param {{bookId: string, chapter: number, verse: number, endChapter?: number, endVerse?: number}} ref Referência.
 * @param {number} [limit] Quantos versículos, no máximo.
 * @returns {{verses: Array<{chapter: number, number: number, text: string, parts?: Array<object>}>, more: boolean}} Versículos (com as falas de Jesus marcadas, quando há) e se ficaram outros de fora.
 */
export function introPassage(books, ref, limit = INTRO_PREVIEW_VERSES) {
  const endChapter = ref.endChapter ?? ref.chapter;
  const endVerse = ref.endVerse ?? ref.verse;
  const found = [];
  const book = Array.isArray(books) ? books.find((item) => item.id === ref.bookId) : null;
  for (const chapter of book?.chapters ?? []) {
    const number = Number(chapter.chapter);
    if (number < ref.chapter || number > endChapter) continue;
    for (const verse of chapter.verses ?? []) {
      const position = Number(verse.number);
      if (number === ref.chapter && position < ref.verse) continue;
      if (number === endChapter && position > endVerse) continue;
      found.push({ chapter: number, number: position, text: verse.text, ...(verse.parts ? { parts: verse.parts } : {}) });
      // Um a mais que o limite basta para saber que há mais.
      if (found.length > limit) return { verses: found.slice(0, limit), more: true };
    }
  }
  return { verses: found, more: false };
}

/**
 * Livro anterior e próximo, na ordem da Bíblia, entre os que têm introdução.
 * @param {Array<{id: string, name: string}>} books Livros do app.
 * @param {Map<string, object>} intros Introduções.
 * @param {string} bookId Livro aberto.
 * @returns {{previous: {id: string, name: string}|null, next: {id: string, name: string}|null}} Vizinhos.
 */
export function introNeighbors(books, intros, bookId) {
  const list = books.filter((book) => intros.has(book.id));
  const index = list.findIndex((book) => book.id === bookId);
  return { previous: index > 0 ? list[index - 1] : null, next: index >= 0 ? list[index + 1] ?? null : null };
}
