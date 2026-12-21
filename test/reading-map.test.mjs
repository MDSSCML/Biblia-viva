// Testes do mapa da leitura (src/reading-map.mjs): totais, livros, semana e marcos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  chaptersLabel,
  formatCount,
  formatPercent,
  isBookComplete,
  readingMilestones,
  summarizeReadingMap,
} from '../src/reading-map.mjs';
import { createReadingLog, markChapterRead } from '../src/reading-log.mjs';
import { readBpmCorpus } from './usfx-corpus.mjs';

// Livros reais da BPM, na ordem da Bíblia, com os capítulos de cada um.
const corpus = readBpmCorpus();
const NAMES = { GEN: 'Gênesis', JON: 'Jonas', MAT: 'Mateus', MRK: 'Marcos', LUK: 'Lucas', JHN: 'João', RUT: 'Rute' };
const BOOKS = [...corpus.entries()].map(([id, chapters]) => ({ id, name: NAMES[id] ?? id, chapters: [...chapters.keys()] }));
const TODAY = '2026-12-19';

/**
 * Registro com os capítulos lidos nas datas indicadas.
 * @param {Array<[string, number, string]>} entries [livro, capítulo, data].
 * @returns {object} Registro.
 */
function logWith(entries) {
  let log = createReadingLog();
  for (const [bookId, chapter, day] of entries) {
    log = markChapterRead(log, bookId, chapter, day).log;
  }
  return log;
}

/**
 * Todos os capítulos de um livro, lidos no mesmo dia.
 * @param {string} bookId Livro.
 * @param {string} day Data.
 * @returns {Array<[string, number, string]>} Entradas para logWith.
 */
function wholeBook(bookId, day) {
  return [...corpus.get(bookId).keys()].map((chapter) => [bookId, chapter, day]);
}

test('números e porcentagens do mapa', () => {
  assert.equal(formatCount(1189), '1.189');
  assert.equal(formatCount(31098), '31.098');
  assert.equal(formatCount(37), '37');
  assert.equal(formatPercent(0, 1189), '0%');
  assert.equal(formatPercent(5, 1189), 'menos de 1%');
  assert.equal(formatPercent(37, 1189), '3%');
  // Nunca arredonda para 100% antes de terminar.
  assert.equal(formatPercent(1188, 1189), '99%');
  assert.equal(formatPercent(1189, 1189), '100%');
  assert.equal(chaptersLabel(1), '1 capítulo');
  assert.equal(chaptersLabel(1189), '1.189 capítulos');
});

test('mapa vazio: 66 livros, 1.189 capítulos, nada lido', () => {
  const summary = summarizeReadingMap(createReadingLog(), BOOKS, TODAY);
  assert.equal(summary.books.length, 66);
  assert.equal(summary.total, 1189);
  assert.equal(summary.read, 0);
  assert.deepEqual(summary.testaments.map((group) => [group.id, group.books, group.total]), [['at', 39, 929], ['nt', 27, 260]]);
  assert.equal(summary.books[0].nextChapter, 1);
  const milestones = readingMilestones(summary);
  assert.ok(milestones.every((item) => !item.done && item.date === null));
  assert.equal(milestones[1].hint, 'Que tal começar por Jonas? São só 4 capítulos.');
  assert.equal(milestones[2].hint, 'Marcos é o Evangelho mais curto: 16 capítulos.');
  assert.equal(milestones[3].hint, '0 de 89 capítulos.');
  assert.equal(milestones.at(-1).hint, '0 de 1.189 capítulos.');
});

test('livros, testamentos, semana e capítulo para continuar', () => {
  const log = logWith([
    ...wholeBook('JON', '2026-11-02'),
    ['GEN', 1, '2026-12-10'],
    ['GEN', 2, '2026-12-14'],
    ['GEN', 2, '2026-12-18'],
    ['MRK', 1, '2026-12-19'],
    // Registro de capítulo que não existe nos livros: ignorado.
    ['GEN', 99, '2026-12-19'],
  ]);
  const summary = summarizeReadingMap(log, BOOKS, TODAY);
  assert.equal(summary.read, 7);
  assert.equal(summary.completeBooks, 1);
  // Nesta semana (13 a 19): Gênesis 2 (primeira leitura dia 14) e Marcos 1. Reler não conta.
  assert.equal(summary.newThisWeek, 2);
  const genesis = summary.books.find((book) => book.id === 'GEN');
  assert.deepEqual([genesis.read, genesis.total, genesis.complete, genesis.nextChapter], [2, 50, false, 3]);
  assert.deepEqual(genesis.chapters.slice(0, 3), [
    { chapter: 1, read: true, first: '2026-12-10' },
    { chapter: 2, read: true, first: '2026-12-14' },
    { chapter: 3, read: false, first: null },
  ]);
  const jonah = summary.books.find((book) => book.id === 'JON');
  assert.deepEqual([jonah.complete, jonah.completedOn, jonah.nextChapter, jonah.testament], [true, '2026-11-02', null, 'at']);
  assert.equal(summary.books.find((book) => book.id === 'MRK').testament, 'nt');
  assert.deepEqual(summary.testaments.map((group) => [group.read, group.completeBooks]), [[6, 1], [1, 0]]);
  assert.equal(isBookComplete(log, 'JON', corpus.get('JON').keys().toArray()), true);
  assert.equal(isBookComplete(log, 'GEN', corpus.get('GEN').keys().toArray()), false);
  assert.equal(isBookComplete(log, 'GEN', []), false);
});

test('marcos: datas de quando foram alcançados e dicas do que falta', () => {
  const log = logWith([
    ['GEN', 1, '2026-10-01'],
    ...wholeBook('MRK', '2026-10-20'),
    ['MRK', 16, '2026-10-25'],
    ['LUK', 1, '2026-11-01'],
    ['LUK', 2, '2026-11-02'],
  ]);
  const milestones = readingMilestones(summarizeReadingMap(log, BOOKS, TODAY));
  const byId = Object.fromEntries(milestones.map((item) => [item.id, item]));
  assert.deepEqual(milestones.map((item) => item.id), [
    'primeiro-capitulo', 'primeiro-livro', 'um-evangelho', 'quatro-evangelhos', 'cem-capitulos', 'novo-testamento', 'biblia-inteira',
  ]);
  assert.deepEqual([byId['primeiro-capitulo'].done, byId['primeiro-capitulo'].date], [true, '2026-10-01']);
  // Marcos terminou no dia 20 (reler o 16 no dia 25 não muda a data).
  assert.deepEqual([byId['primeiro-livro'].done, byId['primeiro-livro'].date], [true, '2026-10-20']);
  assert.deepEqual([byId['um-evangelho'].done, byId['um-evangelho'].date], [true, '2026-10-20']);
  assert.equal(byId['quatro-evangelhos'].done, false);
  assert.equal(byId['quatro-evangelhos'].hint, '18 de 89 capítulos.');
  assert.equal(byId['cem-capitulos'].hint, '19 de 100 capítulos.');
  assert.equal(byId['novo-testamento'].hint, '18 de 260 capítulos.');

  // Dica do primeiro livro aponta o livro começado mais perto do fim.
  const started = readingMilestones(summarizeReadingMap(logWith([['RUT', 1, TODAY], ['RUT', 2, TODAY], ['GEN', 1, TODAY]]), BOOKS, TODAY));
  assert.equal(started[1].hint, 'Faltam 2 capítulos para terminar Rute.');
  const almost = readingMilestones(summarizeReadingMap(logWith(wholeBook('JHN', TODAY).slice(0, -1)), BOOKS, TODAY));
  assert.equal(almost[2].hint, 'Falta 1 capítulo para terminar João.');

  // 100 capítulos: a data é a da centésima leitura nova.
  const hundred = [...wholeBook('GEN', '2026-09-01'), ...wholeBook('EXO', '2026-09-02'), ...wholeBook('LEV', '2026-09-03')];
  const big = readingMilestones(summarizeReadingMap(logWith(hundred), BOOKS, TODAY));
  assert.deepEqual([big[4].done, big[4].date], [true, '2026-09-03']);
});

test('Bíblia inteira e Novo Testamento completos', () => {
  const all = BOOKS.flatMap((book) => book.chapters.map((chapter) => [book.id, chapter, book.id === 'REV' ? '2027-01-05' : '2026-12-01']));
  const summary = summarizeReadingMap(logWith(all), BOOKS, '2027-01-06');
  assert.equal(formatPercent(summary.read, summary.total), '100%');
  const milestones = readingMilestones(summary);
  assert.ok(milestones.every((item) => item.done));
  assert.equal(milestones.find((item) => item.id === 'novo-testamento').date, '2027-01-05');
  assert.equal(milestones.find((item) => item.id === 'biblia-inteira').date, '2027-01-05');
});

test('mapa da leitura: tela, janela do livro e arquivos do app', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const app = readFileSync(new URL('../src/app.mjs', import.meta.url), 'utf8');
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const server = readFileSync(new URL('../src/study-server.mjs', import.meta.url), 'utf8');
  // data-advanced: o mapa some no modo simples (src/simple-mode.mjs).
  assert.match(html, /<button class="nav-item" type="button" data-view="progress" data-advanced>/);
  for (const id of ['progress-view', 'map-summary', 'map-total', 'map-milestones', 'map-books', 'map-book-dialog', 'map-book-chapters', 'map-book-continue', 'streak-map']) {
    assert.match(html, new RegExp(`id="${id}"`), id);
  }
  assert.match(app, /if \(view === 'progress'\) \{\s*renderReadingMap\(\);/);
  assert.doesNotMatch(app, /map\w*\.innerHTML/i);
  assert.match(sw, /'\.\/src\/reading-map\.mjs'/);
  assert.match(server, /'\/src\/reading-map\.mjs'/);
});
