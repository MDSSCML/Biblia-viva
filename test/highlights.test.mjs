import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  HIGHLIGHT_COLORS,
  MAX_HIGHLIGHT_TEXT,
  countByColor,
  groupHighlights,
  highlightKey,
  highlightLabel,
  highlightReference,
  isHighlightColor,
  makeHighlight,
  normalizeHighlights,
  removeHighlight,
  setHighlight,
  validateHighlights,
} from '../src/highlights.mjs';
import { createBackup, validateBackup } from '../src/bible-core.mjs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/app.mjs', import.meta.url), 'utf8');
const server = readFileSync(new URL('../src/study-server.mjs', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');

/**
 * Versículo de exemplo para marcar.
 * @param {number} number Versículo.
 * @param {object} [extra] Campos a trocar.
 * @returns {object} Versículo.
 */
function verse(number, extra = {}) {
  return { bookId: 'JHN', bookName: 'João', chapter: 3, number, text: `Texto ${number}.`, ...extra };
}

/**
 * Marca vários versículos de uma vez.
 * @param {Array<[object, string, string]>} items Versículo, cor e data.
 * @returns {Record<string, object>} Marcações.
 */
function marked(items) {
  return items.reduce((map, [item, color, at]) => setHighlight(map, makeHighlight(item, color, at)), {});
}

test('cinco cores com nome, ids estáveis e chave igual à dos favoritos', () => {
  assert.deepEqual(HIGHLIGHT_COLORS.map((color) => `${color.id}:${color.label}`),
    ['amarelo:Amarelo', 'verde:Verde', 'azul:Azul', 'rosa:Rosa', 'lilas:Lilás']);
  assert.equal(isHighlightColor('verde'), true);
  for (const bad of ['Verde', 'vermelho', '', null, undefined, 3]) {
    assert.equal(isHighlightColor(bad), false, String(bad));
  }
  assert.equal(highlightLabel('lilas'), 'Lilás');
  assert.equal(highlightKey('JHN', 3, 16), 'JHN.3.16');
  // Cada cor tem fundo, borda e texto no CSS, nos dois temas.
  for (const { id } of HIGHLIGHT_COLORS) {
    for (const suffix of ['', '-strong', '-ink']) {
      assert.match(styles, new RegExp(`:root \\{[\\s\\S]*?--mark-${id}${suffix}:`), `${id}${suffix} claro`);
      assert.match(styles, new RegExp(`:root\\[data-theme="dark"\\] \\{[\\s\\S]*?--mark-${id}${suffix}:`), `${id}${suffix} escuro`);
    }
    assert.match(styles, new RegExp(`\\[data-mark="${id}"\\] \\{`), id);
  }
});

test('marca, troca a cor e tira sem mudar o objeto recebido', () => {
  const at = '2026-12-20T10:00:00.000Z';
  const first = setHighlight({}, makeHighlight(verse(16), 'amarelo', at));
  assert.deepEqual(first, {
    'JHN.3.16': { color: 'amarelo', bookId: 'JHN', bookName: 'João', chapter: 3, number: 16, text: 'Texto 16.', at },
  });
  const changed = setHighlight(first, makeHighlight(verse(16), 'azul', at));
  assert.equal(changed['JHN.3.16'].color, 'azul');
  assert.equal(first['JHN.3.16'].color, 'amarelo', 'original intacto');
  const removed = removeHighlight(changed, 'JHN.3.16');
  assert.deepEqual(removed, {});
  assert.equal(changed['JHN.3.16'].color, 'azul', 'original intacto');
  // Nome vazio cai no id do livro; texto enorme é cortado no limite.
  const long = makeHighlight(verse(1, { bookName: ' ', text: 'x'.repeat(MAX_HIGHLIGHT_TEXT + 50) }), 'verde', at);
  assert.equal(long.bookName, 'JHN');
  assert.equal(long.text.length, MAX_HIGHLIGHT_TEXT);
});

test('recusa versículo ou cor inválidos ao marcar', () => {
  for (const [item, color] of [
    [verse(16), 'neon'],
    [verse(0), 'amarelo'],
    [verse(201), 'amarelo'],
    [verse(16, { chapter: 151 }), 'amarelo'],
    [verse(16, { bookId: 'J.N' }), 'amarelo'],
    [{ ...verse(16), number: '16' }, 'amarelo'],
    [null, 'amarelo'],
  ]) {
    assert.throws(() => makeHighlight(item, color, '2026-12-20T10:00:00.000Z'), TypeError);
  }
  assert.throws(() => makeHighlight(verse(16), 'amarelo', 'ontem'), TypeError);
});

test('leitura do aparelho é tolerante: o item estragado sai, o resto fica', () => {
  const good = makeHighlight(verse(16), 'amarelo', '2026-12-20T10:00:00.000Z');
  const { highlights, dropped } = normalizeHighlights({
    'JHN.3.16': { ...good, extra: 'não guardar' },
    'JHN.3.17': { ...good },                // chave não bate com o versículo
    'JHN.3.18': { ...good, number: 18, color: 'neon' },
    'GEN.1.1': 'texto',
  });
  assert.deepEqual(Object.keys(highlights), ['JHN.3.16']);
  assert.equal('extra' in highlights['JHN.3.16'], false, 'só os campos conhecidos');
  assert.equal(dropped, 3);
  for (const empty of [null, undefined, [], 'x', 3]) {
    assert.deepEqual(normalizeHighlights(empty), { highlights: {}, dropped: 0 });
  }
});

test('backup é rigoroso: um item inválido recusa tudo; livro desconhecido também', () => {
  const good = { 'JHN.3.16': makeHighlight(verse(16), 'amarelo', '2026-12-20T10:00:00.000Z') };
  assert.deepEqual(validateHighlights(good, ['JHN']), good);
  assert.throws(() => validateHighlights(good, ['GEN']), /marcação inválida/);
  assert.throws(() => validateHighlights({ ...good, 'JHN.3.17': good['JHN.3.16'] }), /marcação inválida/);
  for (const bad of [null, [], 'x']) {
    assert.throws(() => validateHighlights(bad), /marcações inválidas/);
  }
});

test('backup: sai com as marcas, volta igual e backup antigo continua aceito', () => {
  const highlights = marked([[verse(16), 'rosa', '2026-12-20T10:00:00.000Z']]);
  const backup = createBackup({ favorites: [], notes: {}, completedDays: [], position: null, highlights }, '2026-12-20T12:00:00.000Z');
  assert.deepEqual(backup.highlights, highlights);
  assert.notEqual(backup.highlights, highlights, 'cópia, não o mesmo objeto');
  const restored = validateBackup(JSON.parse(JSON.stringify(backup)), ['JHN']);
  assert.deepEqual(restored.highlights, highlights);
  // Backup de antes do marca-texto: sem o campo, e quem importa mantém as marcas atuais.
  const old = createBackup({ favorites: [], notes: {}, completedDays: [], position: null }, '2026-12-20T12:00:00.000Z');
  assert.equal('highlights' in old, false);
  assert.equal('highlights' in validateBackup(old), false);
  // Marcação inválida no backup recusa o arquivo inteiro.
  const broken = JSON.parse(JSON.stringify(backup));
  broken.highlights['JHN.3.16'].color = 'neon';
  assert.throws(() => validateBackup(broken), /marcação inválida/);
});

test('lista: junta vizinhos do mesmo capítulo e cor, filtra e ordena', () => {
  const highlights = marked([
    [verse(16), 'amarelo', '2026-12-01T10:00:00.000Z'],
    [verse(17), 'amarelo', '2026-12-01T10:00:09.000Z'],
    [verse(18), 'azul', '2026-12-01T10:00:10.000Z'],      // vizinho, mas outra cor
    [verse(20), 'amarelo', '2026-12-02T10:00:00.000Z'],   // mesma cor, mas não é vizinho
    [verse(1, { bookId: 'GEN', bookName: 'Gênesis', chapter: 1 }), 'verde', '2026-11-01T10:00:00.000Z'],
    [verse(1, { chapter: 4 }), 'amarelo', '2026-11-05T10:00:00.000Z'],
  ]);
  const order = ['GEN', 'PSA', 'JHN'];
  const bible = groupHighlights(highlights, { bookOrder: order, sort: 'biblia' });
  assert.deepEqual(bible.map(highlightReference), ['Gênesis 1:1', 'João 3:16-17', 'João 3:18', 'João 3:20', 'João 4:1']);
  const passage = bible[1];
  assert.deepEqual(passage.keys, ['JHN.3.16', 'JHN.3.17']);
  assert.equal(passage.text, 'Texto 16. Texto 17.');
  assert.equal(passage.at, '2026-12-01T10:00:09.000Z', 'o trecho vale pela marcação mais nova');
  const recent = groupHighlights(highlights, { bookOrder: order });
  assert.deepEqual(recent.map(highlightReference), ['João 3:20', 'João 3:18', 'João 3:16-17', 'João 4:1', 'Gênesis 1:1']);
  const yellow = groupHighlights(highlights, { bookOrder: order, color: 'amarelo', sort: 'biblia' });
  assert.deepEqual(yellow.map(highlightReference), ['João 3:16-17', 'João 3:20', 'João 4:1']);
  assert.deepEqual(groupHighlights(highlights, { color: 'todas' }).length, 5);
  assert.deepEqual(groupHighlights({}), []);
  // Livro fora da ordem conhecida vai para o fim.
  assert.equal(highlightReference(groupHighlights(highlights, { bookOrder: ['JHN'], sort: 'biblia' }).at(-1)), 'Gênesis 1:1');
});

test('conta por cor, com zero nas cores sem uso', () => {
  const highlights = marked([
    [verse(1), 'amarelo', '2026-12-01T10:00:00.000Z'],
    [verse(2), 'amarelo', '2026-12-01T10:00:00.000Z'],
    [verse(3), 'lilas', '2026-12-01T10:00:00.000Z'],
  ]);
  assert.deepEqual(countByColor(highlights), { amarelo: 2, verde: 0, azul: 0, rosa: 0, lilas: 1 });
  assert.deepEqual(countByColor(undefined), { amarelo: 0, verde: 0, azul: 0, rosa: 0, lilas: 0 });
});

test('app: marca guardada junto com favoritos, sem apagar ao salvar outra coisa', () => {
  // Todo salvamento leva as marcas (só fica de fora quando não há nenhuma).
  assert.match(app, /\.\.\.\(Object\.keys\(state\.highlights\)\.length > 0 \? \{ highlights: state\.highlights \} : \{\}\),\s*\[STORAGE_FIELDS\[key\]\]: value,/);
  assert.match(app, /\[STORAGE_KEYS\.highlights\]: 'highlights'/);
  // Importar: backup antigo (sem marcas) mantém as atuais.
  assert.match(app, /const highlights = backup\.highlights \?\? state\.highlights;/);
  assert.match(app, /\.\.\.\(Object\.keys\(highlights\)\.length > 0 \? \{ highlights \} : \{\}\),\s*\}\);/);
  // Exportar (e a troca de aparelho, que usa o mesmo backup) leva as marcas.
  assert.match(app, /function buildLocalBackup\(\) \{[\s\S]*?highlights: state\.highlights,[\s\S]*?\}\);\r?\n\}/);
  // O texto marcado entra com textContent dentro de <mark> (nada vira HTML).
  assert.match(app, /const mark = document\.createElement\('mark'\);\s*mark\.className = 'verse-mark';/);
  assert.doesNotMatch(app.slice(app.indexOf('function renderVerseText('), app.indexOf('function createHighlightButton(')), /innerHTML/);
});

test('página: abas, filtros, lista e aviso para leitor de tela; arquivos do app', () => {
  for (const id of ['saved-tab-favorites', 'saved-tab-highlights', 'favorites-panel', 'highlights-panel',
    'highlight-filters', 'highlight-sort', 'highlights-summary', 'highlights-list', 'highlights-more', 'live-announcer']) {
    assert.match(html, new RegExp(`id="${id}"`), id);
  }
  assert.match(html, /<button id="saved-tab-favorites"[^>]*aria-pressed="true"[^>]*aria-controls="favorites-panel"/);
  assert.match(html, /<button id="saved-tab-highlights"[^>]*aria-pressed="false"[^>]*aria-controls="highlights-panel"/);
  assert.match(html, /<p id="live-announcer" class="sr-only" role="status" aria-live="polite"><\/p>/);
  assert.match(html, /<option value="recentes">Mais recentes<\/option>\s*<option value="biblia">Ordem da Bíblia<\/option>/);
  // Cor atual na paleta não depende só da cor (anel e sinal de certo).
  assert.match(styles, /\.highlight-swatch\[aria-pressed="true"\]::after \{\s*content: "✓";/);
  assert.match(server, /'\/src\/highlights\.mjs'/);
  assert.match(sw, /'\.\/src\/highlights\.mjs'/);
});
