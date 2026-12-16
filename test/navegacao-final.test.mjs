import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const afterList = html.split('id="verse-list"')[1]?.split('</section>')[0] ?? '';
const pending = /<button\b/i.test(afterList)
  ? false
  : 'A navegação ao final da lista ainda não existe no HTML.';
let instance = 0;

/**
 * Cria um elemento falso com os eventos e operações usados pelo leitor.
 * @returns {object} Elemento isolado.
 */
function element() {
  const events = new Map();
  return {
    children: [], style: {}, dataset: {}, attributes: {}, disabled: false,
    classList: { add() {}, toggle() {}, remove() {} },
    append(...children) { this.children.push(...children); },
    replaceChildren(...children) { this.children = children; },
    setAttribute(name, value) { this.attributes[name] = String(value); },
    removeAttribute(name) { delete this.attributes[name]; },
    addEventListener(name, callback) { events.set(name, callback); },
    click() { if (!this.disabled) events.get('click')?.({ preventDefault() {} }); },
    querySelectorAll() { return []; },
    getBoundingClientRect() { return { height: 0 }; },
  };
}

/**
 * Identifica um botão pelo nome acessível no trecho após a lista real.
 * @param {RegExp} name Padrão do nome ou texto.
 * @returns {string} Seletor do botão.
 */
function bottomSelector(name) {
  for (const match of afterList.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi)) {
    const attributes = match[1];
    const label = attributes.match(/aria-label\s*=\s*["']([^"']+)["']/i)?.[1] ?? match[2];
    const id = attributes.match(/\bid\s*=\s*["']([^"']+)["']/i)?.[1];
    if (name.test(label) && id) return `#${id}`;
  }
  assert.fail(`Botão inferior acessível não encontrado: ${name}`);
}

/**
 * Aguarda as tarefas assíncronas já resolvidas sem iniciar temporizadores reais.
 * @returns {Promise<void>} Fim do turno de eventos.
 */
async function settle() {
  await new Promise((resolve) => setImmediate(resolve));
}

/**
 * Inicializa o módulo real com DOM, armazenamento e HTTP inteiramente falsos.
 * @param {import('node:test').TestContext} t Contexto para restaurar globais.
 * @returns {Promise<object>} Controles do cenário.
 */
async function start(t) {
  const nodes = new Map();
  for (const match of html.matchAll(/\bid="([^"]+)"/g)) nodes.set(`#${match[1]}`, element());
  const get = (selector) => {
    if (!nodes.has(selector)) nodes.set(selector, element());
    return nodes.get(selector);
  };
  const saved = {
    version: 1,
    favorites: [{ key: 'GEN.1.1', bookId: 'GEN', bookName: 'Gênesis', chapter: 1, number: 1, text: 'Um' }],
    notes: { 'GEN.1.1': 'Nota preservada' },
    completedDays: [2],
    position: { bookId: 'GEN', chapter: 1 },
  };
  const storage = new Map([['biblia-viva:data', JSON.stringify(saved)]]);
  const requests = [];
  const scrolls = [];
  get('.reader-toolbar').scrollIntoView = (options) => scrolls.push({ target: 'toolbar', options });
  let deferred = null;
  let failure = false;
  const response = (data) => ({ ok: true, json: async () => data });
  const replacements = {
    document: {
      querySelector: get,
      querySelectorAll: () => [],
      createElement: element,
      addEventListener() {},
      documentElement: { style: { setProperty() {} }, dataset: {}, scrollTop: 0 },
      body: { scrollTop: 0 },
    },
    window: {
      addEventListener() {},
      setTimeout() { return 1; },
      clearTimeout() {},
      scrollTo(...args) { scrolls.push(args); },
      ResizeObserver: class { observe() {} },
    },
    navigator: {},
    localStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
    },
    fetch: async (url) => {
      requests.push(String(url));
      if (url === './corpus/por-bpm.usfx.xml') return { ok: false, status: 503 };
      if (url === 'https://bible-api.com/data/bpm') {
        return response({ books: [{ id: 'GEN', name: 'Gênesis' }] });
      }
      if (url === 'https://bible-api.com/data/bpm/GEN') {
        return response({ chapters: [{ chapter: 1 }, { chapter: 2 }, { chapter: 3 }] });
      }
      const chapter = String(url).match(/^https:\/\/bible-api\.com\/data\/bpm\/GEN\/([123])$/)?.[1];
      assert.ok(chapter, `Requisição inesperada bloqueada: ${url}`);
      if (deferred) await deferred.promise;
      if (failure) return { ok: false, status: 503 };
      return response({ verses: [{ book: 'Gênesis', verse: 1, text: `Texto ${chapter}` }] });
    },
  };
  for (const [name, value] of Object.entries(replacements)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
    t.after(() => original
      ? Object.defineProperty(globalThis, name, original)
      : delete globalThis[name]);
  }
  t.mock.method(console, 'error', () => {});
  await import(`../src/app.mjs?navegacao-final=${++instance}`);
  await settle();
  assert.equal(get('#chapter-title').textContent, 'Gênesis 1');
  return {
    get, saved, requests, scrolls,
    snapshot: () => JSON.parse(storage.get('biblia-viva:data')),
    hold() {
      let release;
      const promise = new Promise((resolve) => { release = resolve; });
      deferred = { promise, release };
    },
    release() { const current = deferred; deferred = null; current.release(); },
    fail() { failure = true; },
  };
}

/**
 * Compara os estados dos dois pares de botões de navegação.
 * @param {object} app Cenário inicializado.
 * @param {boolean} previous Estado desativado de anterior.
 * @param {boolean} next Estado desativado de próximo.
 * @returns {void}
 */
function checkButtons(app, previous, next) {
  assert.equal(app.get('#previous-chapter').disabled, previous);
  assert.equal(app.get('#next-chapter').disabled, next);
  assert.equal(app.get(bottomSelector(/anterior/i)).disabled, previous);
  assert.equal(app.get(bottomSelector(/pr[oó]ximo/i)).disabled, next);
}

test('navega pelo topo e preserva favoritos, notas e progresso', async (t) => {
  // Prepara um leitor com posição e dados locais gravados.
  const app = await start(t);
  // Executa a navegação existente, com fonte falsa.
  app.get('#next-chapter').click();
  await settle();
  // Confere capítulo e snapshot sem alterar os outros dados.
  assert.equal(app.get('#chapter-title').textContent, 'Gênesis 2');
  assert.deepEqual(app.snapshot(), { ...app.saved, position: { bookId: 'GEN', chapter: 2 } });
  assert.deepEqual(app.scrolls, []);
});

test('setas inferiores levam ao seletor de livro após carregar o capítulo', async (t) => {
  // Prepara um capítulo com vizinhos disponíveis e transporte simulado.
  const app = await start(t);
  app.get('#next-chapter-bottom').click();
  await settle();
  assert.equal(app.get('#chapter-title').textContent, 'Gênesis 2');
  assert.deepEqual(app.scrolls, [{ target: 'toolbar', options: { behavior: 'auto', block: 'start' } }]);

  // Confere o mesmo destino na volta ao capítulo anterior.
  app.get('#previous-chapter-bottom').click();
  await settle();
  assert.equal(app.get('#chapter-title').textContent, 'Gênesis 1');
  assert.equal(app.scrolls.length, 2);
  assert.deepEqual(app.scrolls[1], app.scrolls[0]);
});

test('sincroniza limites e navegação entre botões inferiores e superiores', { todo: pending }, async (t) => {
  // Prepara o primeiro capítulo de três.
  const app = await start(t);
  checkButtons(app, true, false);
  const before = app.requests.length;
  // Executa cliques no limite, embaixo e em cima.
  app.get(bottomSelector(/anterior/i)).click();
  await settle();
  assert.equal(app.requests.length, before);
  app.get(bottomSelector(/pr[oó]ximo/i)).click();
  await settle();
  assert.equal(app.get('#chapter-title').textContent, 'Gênesis 2');
  checkButtons(app, false, false);
  app.get('#next-chapter').click();
  await settle();
  // Confere último capítulo e retorno pelo botão inferior.
  assert.equal(app.get('#chapter-title').textContent, 'Gênesis 3');
  checkButtons(app, false, true);
  app.get(bottomSelector(/anterior/i)).click();
  await settle();
  assert.equal(app.get('#chapter-title').textContent, 'Gênesis 2');
  checkButtons(app, false, false);
  assert.deepEqual(app.snapshot(), { ...app.saved, position: { bookId: 'GEN', chapter: 2 } });
});

test('desativa ambos os pares durante o carregamento e evita clique duplicado', { todo: pending }, async (t) => {
  // Prepara uma resposta pendente e inicia a navegação inferior.
  const app = await start(t);
  const next = app.get(bottomSelector(/pr[oó]ximo/i));
  app.hold();
  next.click();
  await settle();
  // Executa outro clique enquanto a resposta está retida.
  checkButtons(app, true, true);
  const count = app.requests.length;
  next.click();
  app.get('#next-chapter').click();
  await settle();
  assert.equal(app.requests.length, count);
  app.release();
  await settle();
  // Confere a recuperação dos controles ao concluir.
  assert.equal(app.get('#chapter-title').textContent, 'Gênesis 2');
  checkButtons(app, false, false);
});

test('mantém posição e sincronização após erro de carregamento', { todo: pending }, async (t) => {
  // Prepara uma falha HTTP simulada sem acesso à rede.
  const app = await start(t);
  app.fail();
  // Executa a navegação inferior que falha.
  app.get(bottomSelector(/pr[oó]ximo/i)).click();
  await settle();
  // Confere erro acessível, controles e dados anteriores.
  assert.match(app.get('#status-message').textContent, /erro/i);
  checkButtons(app, true, false);
  assert.deepEqual(app.snapshot(), app.saved);
  assert.deepEqual(app.scrolls, []);
});

test('botão subir retorna ao topo sem mudar o capítulo nem os dados locais', { todo: pending }, async (t) => {
  // Prepara uma leitura com dados locais e a rolagem simulada.
  const app = await start(t);
  const before = app.snapshot();
  const count = app.requests.length;
  // Executa o botão ao final da lista.
  app.get(bottomSelector(/subir|topo/i)).click();
  // Confere rolagem para o início sem efeitos na leitura.
  assert.ok(app.scrolls.some((args) => args[0] === 0 && args[1] === 0
    || args[0]?.top === 0), 'solicita rolagem ao topo');
  assert.equal(app.get('#chapter-title').textContent, 'Gênesis 1');
  assert.deepEqual(app.snapshot(), before);
  assert.equal(app.requests.length, count);
});
