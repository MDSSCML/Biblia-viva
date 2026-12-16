import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  chapterKey,
  createReadingLog,
  describeReadDay,
  findNextUnreadChapter,
  getChapterRecord,
  markChapterRead,
  normalizeReadingLog,
} from '../src/reading-log.mjs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/app.mjs', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
const server = readFileSync(new URL('../src/study-server.mjs', import.meta.url), 'utf8');

test('registra o capítulo terminado com primeiro e último dia de leitura', () => {
  const first = markChapterRead(createReadingLog(), 'GEN', 1, '2026-12-15');
  assert.equal(first.previous, null);
  assert.equal(first.countsForStreak, true);
  assert.deepEqual(getChapterRecord(first.log, 'GEN', 1), { first: '2026-12-15', last: '2026-12-15', days: 1 });
  assert.equal(getChapterRecord(first.log, 'GEN', 2), null);
  assert.equal(chapterKey('PSA', '23'), 'PSA.23');
});

test('só conta para a ofensiva capítulo novo: reler no outro dia não conta de novo', () => {
  let log = markChapterRead(createReadingLog(), 'JHN', 3, '2026-12-15').log;
  // Reler no mesmo dia continua valendo (a ofensiva já ignora a segunda contagem do dia).
  const sameDay = markChapterRead(log, 'JHN', 3, '2026-12-15');
  assert.equal(sameDay.countsForStreak, true);
  assert.equal(getChapterRecord(sameDay.log, 'JHN', 3).days, 1);
  // No dia seguinte, o mesmo capítulo não conta, mas fica registrado como relido.
  const nextDay = markChapterRead(sameDay.log, 'JHN', 3, '2026-12-16');
  assert.equal(nextDay.countsForStreak, false);
  assert.deepEqual(nextDay.previous, { first: '2026-12-15', last: '2026-12-15', days: 1 });
  assert.deepEqual(getChapterRecord(nextDay.log, 'JHN', 3), { first: '2026-12-15', last: '2026-12-16', days: 2 });
  // O registro recebido não muda.
  log = sameDay.log;
  assert.equal(getChapterRecord(log, 'JHN', 3).last, '2026-12-15');
});

test('descreve a data da leitura como hoje, ontem ou dia do mês', () => {
  assert.equal(describeReadDay('2026-12-16', '2026-12-16'), 'hoje');
  assert.equal(describeReadDay('2026-12-15', '2026-12-16'), 'ontem');
  assert.equal(describeReadDay('2026-12-31', '2027-01-01'), 'ontem');
  assert.equal(describeReadDay('2026-12-02', '2026-12-16'), 'em 2 de dezembro');
  assert.equal(describeReadDay('2025-03-09', '2026-12-16'), 'em 9 de março de 2025');
});

test('sugere o próximo capítulo não lido, passando para o livro seguinte e voltando ao começo', () => {
  const books = [
    { id: 'GEN', chapters: [1, 2, 3] },
    { id: 'EXO', chapters: ['1', '2'] },
  ];
  let log = createReadingLog();
  for (const [bookId, chapter] of [['GEN', 1], ['GEN', 2], ['GEN', 3]]) {
    log = markChapterRead(log, bookId, chapter, '2026-12-15').log;
  }
  // Gênesis inteiro lido: o próximo é Êxodo 1.
  assert.deepEqual(findNextUnreadChapter(log, books, 'GEN', 1), { bookId: 'EXO', chapter: 1 });
  // Do fim da lista volta ao começo e pula os já lidos.
  log = markChapterRead(log, 'EXO', 1, '2026-12-15').log;
  assert.deepEqual(findNextUnreadChapter(log, books, 'EXO', 1), { bookId: 'EXO', chapter: 2 });
  log = markChapterRead(log, 'EXO', 2, '2026-12-15').log;
  assert.equal(findNextUnreadChapter(log, books, 'EXO', 2), null, 'leu tudo');
  // Capítulo atual fora da lista: começa do primeiro não lido.
  assert.deepEqual(findNextUnreadChapter(createReadingLog(), books, 'XXX', 9), { bookId: 'GEN', chapter: 1 });
  assert.equal(findNextUnreadChapter(createReadingLog(), [], 'GEN', 1), null);
});

test('aceita só registro salvo válido', () => {
  for (const raw of [null, 'texto', [], { version: 2, chapters: {} }, { version: 1 }]) {
    assert.deepEqual(normalizeReadingLog(raw), createReadingLog());
  }
  const log = normalizeReadingLog({
    version: 1,
    chapters: {
      'GEN.1': { first: '2026-12-01', last: '2026-12-03', days: 2 },
      'GEN.2': { first: '2026-12-01', last: '2026-12-01' },
      'gen.3': { first: '2026-12-01', last: '2026-12-01', days: 1 },
      'GEN.4': { first: '2026-12-05', last: '2026-12-01', days: 1 },
      'GEN.5': 'lido',
    },
  });
  assert.deepEqual(Object.keys(log.chapters), ['GEN.1', 'GEN.2']);
  assert.equal(log.chapters['GEN.2'].days, 1);
});

test('mostra o aviso no leitor, marca os capítulos lidos e só conta capítulo novo', () => {
  // Faixa de aviso logo abaixo do título do capítulo, anunciada a leitores de tela.
  const reader = html.match(/<div class="chapter-heading">[\s\S]*?<div id="verse-list"/)?.[0] ?? '';
  assert.match(reader, /<div id="read-notice" class="read-notice" role="status"[^>]*hidden>/);
  for (const id of ['read-notice-title', 'read-notice-text', 'read-notice-next']) {
    assert.match(reader, new RegExp(`id="${id}"`), id);
  }
  // A ofensiva explica a regra nova.
  assert.match(html, /capítulos já lidos em outro dia não contam de novo/);

  // Leitura terminada: registra o capítulo e só conta a ofensiva se for capítulo novo.
  assert.match(app, /const READING_LOG_STORAGE_KEY = 'biblia-viva:reading-log-v1';/);
  assert.match(app, /if \(!marked\.countsForStreak\) \{\s*return;\s*\}\s*registerStreakReading\(\);/);
  // Seletor de capítulos com ✓ nos já lidos; textos entram como texto puro.
  assert.match(app, /option\.textContent = isChapterRead\(bookId, chapter\.chapter\) \? `\$\{chapter\.chapter\} ✓` : String\(chapter\.chapter\);/);
  assert.doesNotMatch(app, /readNotice\w*\.innerHTML/);
  assert.match(server, /'\/src\/reading-log\.mjs'/);

  // Animação só para quem não pediu movimento reduzido, e versão escura.
  assert.match(styles, /@media \(prefers-reduced-motion: no-preference\)\s*\{\s*\.read-notice\.is-entering/);
  assert.ok(styles.includes(':root[data-theme="dark"] .read-notice {'));
});
