// Mapa da leitura: quanto da Bíblia a pessoa já leu, livro por livro, e os marcos do caminho.
// Usa o registro de capítulos lidos (src/reading-log.mjs): cada capítulo terminado no leitor,
// lendo ou ouvindo até o fim, conta uma vez, na data em que foi lido pela primeira vez.
// Só regras puras, sem tela e sem armazenamento. Datas são "AAAA-MM-DD" no horário local.

import { chapterKey } from './reading-log.mjs';
import { shiftDay } from './streak.mjs';

/** Primeiro livro do Novo Testamento; os livros antes dele são do Antigo. */
export const NEW_TESTAMENT_FIRST_BOOK = 'MAT';

/** Os quatro Evangelhos. */
export const GOSPEL_BOOKS = Object.freeze(['MAT', 'MRK', 'LUK', 'JHN']);

/**
 * Número com ponto de milhar, como "1.189".
 * @param {number} value Número inteiro.
 * @returns {string} Texto.
 */
export function formatCount(value) {
  return String(Math.trunc(Number(value) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/**
 * Porcentagem lida, sem arredondar para cima: só mostra 100% quando tudo foi lido,
 * e "menos de 1%" quando já há leitura mas ainda não chegou a 1%.
 * @param {number} read Capítulos lidos.
 * @param {number} total Capítulos no total.
 * @returns {string} Texto, como "3%".
 */
export function formatPercent(read, total) {
  if (!total || read <= 0) {
    return '0%';
  }
  if (read >= total) {
    return '100%';
  }
  const percent = Math.floor((read / total) * 100);
  return percent < 1 ? 'menos de 1%' : `${percent}%`;
}

/**
 * "1 capítulo" ou "N capítulos".
 * @param {number} count Quantidade.
 * @returns {string} Texto.
 */
export function chaptersLabel(count) {
  return `${formatCount(count)} ${count === 1 ? 'capítulo' : 'capítulos'}`;
}

/**
 * Resume o registro de leitura para o mapa.
 * @param {{chapters: Record<string, {first: string}>}} log Registro de capítulos lidos.
 * @param {Array<{id: string, name: string, chapters: Array<number|string>}>} books Livros na ordem da Bíblia.
 * @param {string} today Dia atual (AAAA-MM-DD).
 * @returns {{
 *   total: number, read: number, newThisWeek: number, completeBooks: number,
 *   books: Array<{id: string, name: string, testament: 'at'|'nt', total: number, read: number,
 *     complete: boolean, completedOn: string|null, nextChapter: number|null,
 *     chapters: Array<{chapter: number, read: boolean, first: string|null}>}>,
 *   testaments: Array<{id: 'at'|'nt', title: string, total: number, read: number, completeBooks: number, books: number}>
 * }} Resumo.
 */
export function summarizeReadingMap(log, books, today) {
  const records = log?.chapters ?? {};
  const list = Array.isArray(books) ? books : [];
  const ntStart = list.findIndex((book) => book.id === NEW_TESTAMENT_FIRST_BOOK);
  // "Nesta semana" = hoje e os 6 dias anteriores.
  const weekStart = shiftDay(today, -6);
  const summary = { total: 0, read: 0, newThisWeek: 0, completeBooks: 0, books: [], testaments: [] };

  list.forEach((book, position) => {
    const chapters = book.chapters.map((value) => {
      const record = records[chapterKey(book.id, value)] ?? null;
      return { chapter: Number(value), read: Boolean(record), first: record?.first ?? null };
    });
    const readChapters = chapters.filter((item) => item.read);
    const complete = chapters.length > 0 && readChapters.length === chapters.length;
    summary.books.push({
      id: book.id,
      name: book.name || book.id,
      testament: ntStart >= 0 && position >= ntStart ? 'nt' : 'at',
      total: chapters.length,
      read: readChapters.length,
      complete,
      // Livro completo no dia em que o último capítulo que faltava foi lido.
      completedOn: complete ? readChapters.map((item) => item.first).sort().at(-1) : null,
      // Primeiro capítulo ainda não lido (para "Continuar em ...").
      nextChapter: chapters.find((item) => !item.read)?.chapter ?? null,
      chapters,
    });
    summary.total += chapters.length;
    summary.read += readChapters.length;
    summary.newThisWeek += readChapters.filter((item) => item.first >= weekStart && item.first <= today).length;
    if (complete) summary.completeBooks += 1;
  });

  for (const [id, title] of [['at', 'Antigo Testamento'], ['nt', 'Novo Testamento']]) {
    const group = summary.books.filter((book) => book.testament === id);
    summary.testaments.push({
      id,
      title,
      total: group.reduce((sum, book) => sum + book.total, 0),
      read: group.reduce((sum, book) => sum + book.read, 0),
      completeBooks: group.filter((book) => book.complete).length,
      books: group.length,
    });
  }
  return summary;
}

/**
 * Diz se todos os capítulos de um livro já foram lidos.
 * @param {{chapters: Record<string, object>}} log Registro.
 * @param {string} bookId Livro.
 * @param {Array<number|string>} chapters Capítulos do livro.
 * @returns {boolean} true se o livro está completo.
 */
export function isBookComplete(log, bookId, chapters) {
  return Array.isArray(chapters) && chapters.length > 0
    && chapters.every((chapter) => Boolean(log?.chapters?.[chapterKey(bookId, chapter)]));
}

/**
 * "Falta 1 capítulo" ou "Faltam N capítulos".
 * @param {number} count Quantidade.
 * @returns {string} Texto.
 */
function missingLabel(count) {
  return count === 1 ? 'Falta 1 capítulo' : `Faltam ${formatCount(count)} capítulos`;
}

/**
 * Livro começado que está mais perto do fim (menos capítulos faltando), entre os candidatos.
 * @param {Array<object>} books Livros do resumo.
 * @returns {object|null} Livro, ou null se nenhum foi começado.
 */
function closestBook(books) {
  return books
    .filter((book) => book.read > 0 && !book.complete)
    .sort((a, b) => (a.total - a.read) - (b.total - b.read))[0] ?? null;
}

/**
 * Marcos do caminho, do mais perto ao mais longe. Cada um diz se já foi alcançado, quando
 * (data da leitura que completou o marco) e, se não foi, uma dica curta do que falta.
 * @param {ReturnType<typeof summarizeReadingMap>} summary Resumo do mapa.
 * @returns {Array<{id: string, title: string, done: boolean, date: string|null, hint: string}>} Marcos.
 */
export function readingMilestones(summary) {
  const books = summary.books;
  const byId = new Map(books.map((book) => [book.id, book]));
  const firsts = books.flatMap((book) => book.chapters.filter((item) => item.read).map((item) => item.first)).sort();
  const gospels = GOSPEL_BOOKS.map((id) => byId.get(id)).filter(Boolean);
  const newTestament = books.filter((book) => book.testament === 'nt');
  const completedDates = (list) => list.filter((book) => book.complete).map((book) => book.completedOn).sort();
  const groupRead = (list) => list.reduce((sum, book) => sum + book.read, 0);
  const groupTotal = (list) => list.reduce((sum, book) => sum + book.total, 0);
  const countHint = (read, total) => `${formatCount(read)} de ${chaptersLabel(total)}.`;

  // Dica do primeiro livro: o começado mais perto do fim ou, sem nenhum, um livro curto (Jonas).
  const firstBookHint = () => {
    const closest = closestBook(books);
    if (closest) return `${missingLabel(closest.total - closest.read)} para terminar ${closest.name}.`;
    const short = byId.get('JON');
    return short ? `Que tal começar por ${short.name}? São só ${chaptersLabel(short.total)}.` : 'Termine todos os capítulos de um livro.';
  };
  // Dica do primeiro Evangelho: o começado mais perto do fim ou Marcos, o mais curto.
  const gospelHint = () => {
    const closest = closestBook(gospels);
    if (closest) return `${missingLabel(closest.total - closest.read)} para terminar ${closest.name}.`;
    const mark = byId.get('MRK');
    return mark ? `${mark.name} é o Evangelho mais curto: ${chaptersLabel(mark.total)}.` : 'Termine um dos quatro Evangelhos.';
  };

  const gospelsDone = gospels.length === GOSPEL_BOOKS.length && gospels.every((book) => book.complete);
  const newTestamentDone = newTestament.length > 0 && newTestament.every((book) => book.complete);
  const milestones = [
    {
      id: 'primeiro-capitulo',
      title: 'Primeiro capítulo',
      done: summary.read >= 1,
      date: firsts[0] ?? null,
      hint: 'Chegue ao fim de um capítulo no leitor, lendo ou ouvindo.',
    },
    {
      id: 'primeiro-livro',
      title: 'Primeiro livro inteiro',
      done: summary.completeBooks >= 1,
      date: completedDates(books)[0] ?? null,
      hint: firstBookHint(),
    },
    {
      id: 'um-evangelho',
      title: 'Um Evangelho inteiro',
      done: gospels.some((book) => book.complete),
      date: completedDates(gospels)[0] ?? null,
      hint: gospelHint(),
    },
    {
      id: 'quatro-evangelhos',
      title: 'Os 4 Evangelhos',
      done: gospelsDone,
      date: gospelsDone ? completedDates(gospels).at(-1) : null,
      hint: countHint(groupRead(gospels), groupTotal(gospels)),
    },
    {
      id: 'cem-capitulos',
      title: '100 capítulos',
      done: summary.read >= 100,
      date: firsts[99] ?? null,
      hint: countHint(Math.min(summary.read, 100), 100),
    },
    {
      id: 'novo-testamento',
      title: 'Novo Testamento inteiro',
      done: newTestamentDone,
      date: newTestamentDone ? completedDates(newTestament).at(-1) : null,
      hint: countHint(groupRead(newTestament), groupTotal(newTestament)),
    },
    {
      id: 'biblia-inteira',
      title: 'A Bíblia inteira',
      done: summary.total > 0 && summary.read === summary.total,
      date: summary.total > 0 && summary.read === summary.total ? firsts.at(-1) : null,
      hint: countHint(summary.read, summary.total),
    },
  ];
  return milestones;
}
