import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/app.mjs', import.meta.url), 'utf8');

/**
 * Lê a declaração da função real para executá-la com elementos e ações falsos.
 * @param {string} source Código-fonte do aplicativo.
 * @returns {string} Declaração completa de renderFavorites.
 */
function extractRenderFavorites(source) {
  const start = source.indexOf('function renderFavorites() {');
  assert.notEqual(start, -1, 'função renderFavorites encontrada');
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let index = open; index < source.length; index += 1) {
    if (source[index] === '{') depth += 1;
    if (source[index] === '}') depth -= 1;
    if (depth === 0) return source.slice(start, index + 1);
  }
  assert.fail('função renderFavorites fechada');
}

/**
 * Prepara uma versão mínima dos elementos, dados e ações usados pelo renderizador.
 * @param {string|null} annotation Anotação salva, ou nulo para versículo sem anotação.
 * @returns {{card: object, calls: Array<object>}} Cartão renderizado e ações capturadas.
 */
function renderFavorite(annotation = null) {
  const favorite = {
    key: 'JHN.3.16',
    bookId: 'JHN',
    bookName: 'João',
    chapter: 3,
    number: 16,
    text: 'Porque Deus amou o mundo.',
  };
  const calls = [];
  const card = createElement();
  const elements = {
    favoriteCount: createElement(),
    favoritesList: createElement(),
  };
  const state = {
    favorites: [favorite],
    notes: annotation ? { [favorite.key]: annotation } : {},
    // Marca-texto: sem marcas, o texto do favorito sai como antes.
    highlights: {},
  };
  const dependencies = {
    document: { createElement },
    elements,
    state,
    // Versão do texto (src/bible-versions.mjs): este favorito é da BPM (sem etiqueta de versão).
    versionField: (id) => (id && id !== 'BPM' ? { version: id } : {}),
    createVersionChip: (id) => Object.assign(createElement(), { className: 'version-chip', textContent: id }),
    renderDailyFavorite() {},
    // Abas da página (favoritos e marcados): fora deste teste.
    renderSavedTabs() {},
    renderVerseText(element, text) { element.textContent = text; },
    createEmptyState: (text) => {
      const empty = createElement();
      empty.textContent = text;
      return empty;
    },
    createTextButton: (label, action) => {
      const button = createElement();
      button.textContent = label;
      button.addEventListener('click', action);
      return button;
    },
    openVerse: (...args) => calls.push({ type: 'open', args }),
    openNoteDialog: (...args) => calls.push({ type: 'note', args }),
    shareVerse: (...args) => calls.push({ type: 'share', args }),
    removeFavorite: (...args) => calls.push({ type: 'remove', args }),
    // Captura a abertura do estudo por IA sem abrir diálogo nem chamar a rede.
    openStudy: (...args) => calls.push({ type: 'study', args }),
  };
  const render = new Function(
    ...Object.keys(dependencies),
    `return (${extractRenderFavorites(app)});`,
  )(...Object.values(dependencies));

  render();
  return { card: elements.favoritesList.children[0] ?? card, favorite, calls };
}

/**
 * Cria um nó DOM falso que guarda a hierarquia e os eventos registrados.
 * @returns {object} Nó elementar para os testes.
 */
function createElement() {
  return {
    children: [],
    listeners: {},
    textContent: '',
    append(...children) { this.children.push(...children); },
    replaceChildren(...children) { this.children = children; },
    addEventListener(name, callback) { this.listeners[name] = callback; },
    click() { this.listeners.click?.(); },
  };
}

/**
 * Localiza um descendente pelo nome da classe.
 * @param {object} node Raiz da busca.
 * @param {string} className Classe procurada.
 * @returns {object|undefined} Nó encontrado.
 */
function findByClass(node, className) {
  if (node.className === className) return node;
  for (const child of node.children) {
    const match = findByClass(child, className);
    if (match) return match;
  }
  return undefined;
}

test('mantém as ações abaixo do versículo quando não há anotação', () => {
  // Prepara um favorito sem anotação e confere a ordem real do DOM renderizado.
  const { card } = renderFavorite();
  assert.deepEqual(card.children.map(({ className }) => className), [
    'saved-card-top',
    'saved-verse',
    'saved-actions',
  ]);
});

test('mantém as ações abaixo do versículo quando há anotação', () => {
  // Prepara um favorito anotado e mantém as ações próximas do texto bíblico.
  const { card } = renderFavorite('Reflexão pessoal.');
  assert.deepEqual(card.children.map(({ className }) => className), [
    'saved-card-top',
    'saved-verse',
    'saved-actions',
    'saved-note',
  ]);
});

test('preserva Anotar, Compartilhar, Estudar com IA e Remover com suas ações', () => {
  // Prepara os dois estados de anotação e dispara os botões com callbacks falsos.
  for (const annotation of [null, 'Reflexão pessoal.']) {
    const { card, favorite, calls } = renderFavorite(annotation);
    const actions = findByClass(card, 'saved-actions');
    const buttons = actions.children;

    // Executa as ações e confere rótulos, destino e dados enviados a cada callback.
    assert.deepEqual(buttons.map(({ textContent }) => textContent), [
      annotation ? 'Editar anotação' : 'Anotar',
      'Compartilhar',
      'Estudar com IA',
      'Remover',
    ]);
    buttons.forEach((button) => button.click());
    assert.deepEqual(calls, [
      { type: 'note', args: [favorite, 'João'] },
      { type: 'share', args: [favorite] },
      // O estudo recebe só a referência e o texto do versículo, nunca a anotação.
      { type: 'study', args: [{ bookId: 'JHN', bookName: 'João', chapter: 3, verse: { number: 16, text: 'Porque Deus amou o mundo.' } }] },
      { type: 'remove', args: ['JHN.3.16'] },
    ]);
  }
});
