import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../src/app.mjs', import.meta.url), 'utf8');

/**
 * Obtém uma função real do aplicativo delimitada pelo próximo bloco documentado.
 * @param {string} name Nome da função.
 * @returns {string} Declaração da função.
 */
function extractFunction(name) {
  const start = source.indexOf(`function ${name}(`);
  const end = source.indexOf('\n/**', start);
  assert.ok(start >= 0 && end > start);
  return source.slice(start, end);
}

/**
 * Cria um nó mínimo com atributos e eventos para exercitar a linha real.
 * @returns {object} Nó simulado.
 */
function createElement() {
  const classes = new Set();
  return {
    children: [],
    attributes: {},
    className: '',
    classList: {
      add(name) { classes.add(name); },
      toggle(name, enabled) { if (enabled) classes.add(name); else classes.delete(name); },
      contains(name) { return classes.has(name); },
    },
    append(...children) { this.children.push(...children); },
    setAttribute(name, value) { this.attributes[name] = value; },
    addEventListener(name, callback) { this[name] = callback; },
  };
}

/**
 * Monta uma linha de tema e usa persistência simulada sem acessar a rede.
 * @param {boolean} persistSuccess Indica se a gravação deve funcionar.
 * @returns {object} Estado, botão e resultado utilizado.
 */
function setup(persistSuccess = true) {
  const state = {
    currentBookId: 'GEN', currentChapter: 1, focusedVerse: null,
    currentVerses: [], globalSearch: null, favorites: [], notes: {},
  };
  const verse = { number: 26, text: 'Texto de teste' };
  const build = new Function(
    'state', 'document', 'persistValue', 'STORAGE_KEYS', 'renderChapter',
    'renderFavorites', 'showStatus', 'openNoteDialog', 'shareVerse', 'openStudy',
    `function makeVerseKey(bookId, chapter, number) { return \`\${bookId}.\${chapter}.\${number}\`; }
     ${extractFunction('toggleFavorite')}
     ${extractFunction('createVerseRow')}
     return createVerseRow;`,
  );
  const createVerseRow = build(
    state, { createElement }, () => persistSuccess, { favorites: 'favorites' },
    () => {}, () => {}, () => {}, () => {}, () => {}, () => {},
  );
  const row = createVerseRow(verse, 'Gênesis', 'GEN', 18);
  return { state, button: row.children[2].children[0] };
}

test('atualiza o coração e a acessibilidade ao favoritar e remover em temas', () => {
  // Prepara um versículo ainda não favoritado.
  const { state, button } = setup();
  assert.equal(button.textContent, '♡');

  // Executa as duas ações no mesmo botão, sem sair do tema.
  button.click();
  assert.equal(state.favorites.length, 1);
  assert.equal(button.textContent, '♥');
  assert.equal(button.attributes['aria-pressed'], 'true');
  assert.equal(button.attributes['aria-label'], 'Remover dos favoritos');
  assert.equal(button.classList.contains('is-saved'), true);

  button.click();
  assert.equal(state.favorites.length, 0);
  assert.equal(button.textContent, '♡');
  assert.equal(button.attributes['aria-pressed'], 'false');
  assert.equal(button.attributes['aria-label'], 'Adicionar aos favoritos');
  assert.equal(button.classList.contains('is-saved'), false);
});

test('não marca o coração se a gravação do favorito falhar', () => {
  // Impede que a interface indique um salvamento que não ocorreu.
  const { state, button } = setup(false);
  button.click();
  assert.equal(state.favorites.length, 0);
  assert.equal(button.textContent, '♡');
  assert.equal(button.attributes['aria-pressed'], 'false');
});
