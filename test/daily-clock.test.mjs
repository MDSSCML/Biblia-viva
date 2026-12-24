import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pickDailyVerse } from '../src/notify.mjs';

/** Lista real de versículos do dia. */
const dailyVerses = JSON.parse(readFileSync(new URL('../data/versiculos-notificacao.json', import.meta.url), 'utf8'));

/**
 * Cria um elemento mínimo para a inicialização e o cartão do app.
 * @returns {object} Elemento com texto, filhos e eventos.
 */
function createElement() {
  let text = '';
  return {
    children: [],
    dataset: {},
    style: {},
    classList: { toggle() {} },
    get textContent() { return text + this.children.map((child) => child.textContent).join(''); },
    set textContent(value) { text = String(value); this.children = []; },
    append(...children) { this.children.push(...children); },
    replaceChildren(...children) { text = ''; this.children = children; },
    setAttribute(name, value) { this[name] = String(value); },
    addEventListener() {},
  };
}

/**
 * Monta o cartão a partir do HTML real, preservando seus elementos e texto visível.
 * @param {string} html Documento do aplicativo.
 * @returns {{card: object, elements: Map<string, object>}} Cartão e elementos por id.
 */
function createDocumentParts(html) {
  const elements = new Map();
  for (const match of html.matchAll(/\bid="([^"]+)"/g)) {
    elements.set(`#${match[1]}`, createElement());
  }
  const start = html.indexOf('<section id="moment-card"');
  const end = html.indexOf('</section>', start);
  assert.ok(start >= 0 && end > start, 'cartão diário existente');
  const markup = html.slice(start, end + '</section>'.length);
  const card = createElement();
  const stack = [card];
  for (const token of markup.match(/<[^>]+>|[^<]+/g).slice(1, -1)) {
    if (token.startsWith('</')) {
      stack.pop();
    } else if (token.startsWith('<')) {
      const id = token.match(/\bid="([^"]+)"/)?.[1];
      const child = id ? elements.get(`#${id}`) : createElement();
      stack.at(-1).append(child);
      if (!token.endsWith('/>')) stack.push(child);
    } else {
      const child = createElement();
      child.textContent = token;
      stack.at(-1).append(child);
    }
  }
  return { card, elements };
}

/**
 * Cria uma representação XML falsa com dois versículos.
 * @returns {object} Documento aceito pelo parser de corpus do app.
 */
function createCorpusDocument() {
  const references = [
    { bookId: 'JHN', bookName: 'João', chapter: 3, number: 16 },
    { bookId: 'GEN', bookName: 'Gênesis', chapter: 1, number: 1 },
  ];
  const books = new Map();
  for (const verse of references) {
    if (!books.has(verse.bookId)) books.set(verse.bookId, []);
    books.get(verse.bookId).push(verse);
  }
  const xmlBooks = [...books].map(([id, verses]) => {
    const idElement = { tagName: 'id', getAttribute: () => id };
    const childNodes = [idElement];
    for (const verse of verses) {
      childNodes.push(
        { nodeType: 1, tagName: 'c', getAttribute: () => String(verse.chapter) },
        { nodeType: 1, tagName: 'v', getAttribute: () => String(verse.number) },
        { nodeType: 3, nodeValue: `Texto de teste ${id} ${verse.chapter}:${verse.number}` },
      );
    }
    return {
      children: [idElement],
      childNodes,
      querySelector: () => ({ textContent: verses[0].bookName }),
    };
  });
  return {
    querySelector: () => null,
    querySelectorAll: (selector) => selector === 'book' ? xmlBooks : [],
  };
}

/**
 * Inicializa o módulo real com relógio, DOM, armazenamento e rede simulados.
 * @param {import('node:test').TestContext} t Contexto para restaurar globais.
 * @param {object} options Opções do cenário de carregamento.
 * @param {boolean} options.listaIndisponivel Simula erro ao carregar a lista de versículos do dia.
 * @param {boolean} options.testarCabecalho Carrega uma instância separada para testar o layout.
 * @param {boolean} options.semObservador Simula navegador sem ResizeObserver.
 * @returns {Promise<object>} Controles do relógio e acesso ao cartão.
 */
async function startApp(t, { listaIndisponivel = false, testarCabecalho = false, semObservador = false } = {}) {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const { card, elements } = createDocumentParts(html);
  const storage = new Map();
  const timers = new Map();
  const events = new Map();
  const cssProperties = new Map();
  const sidebar = { height: 100, getBoundingClientRect() { return { height: this.height }; } };
  const heading = { height: 80, getBoundingClientRect() { return { height: this.height }; } };
  const observed = [];
  let resizeCallback;
  const RealDate = globalThis.Date;
  let currentTime = new RealDate(2026, 11, 31, 23, 58, 59, 950).getTime();
  let nextTimer = 0;
  class ClockDate extends RealDate {
    constructor(...args) { super(...(args.length ? args : [currentTime])); }
    static now() { return currentTime; }
  }
  const fakeWindow = {
    setTimeout(callback, delay) {
      const id = ++nextTimer;
      timers.set(id, { callback, due: currentTime + delay });
      return id;
    },
    clearTimeout(id) { timers.delete(id); },
    addEventListener(name, callback) { events.set(name, callback); },
    ResizeObserver: class {
      constructor(callback) { resizeCallback = callback; }
      observe(element) { observed.push(element); }
    },
  };
  if (semObservador) delete fakeWindow.ResizeObserver;
  const replacements = {
    Date: ClockDate,
    window: fakeWindow,
    document: {
      querySelector: (selector) => {
        if (selector === '.sidebar') return sidebar;
        if (selector === '.chapter-heading') return heading;
        return elements.get(selector) ?? createElement();
      },
      querySelectorAll: () => [],
      createElement,
      addEventListener() {},
      documentElement: { style: { setProperty: (name, value) => cssProperties.set(name, value) }, dataset: {} },
    },
    navigator: { locks: { request: async (_key, callback) => callback() } },
    localStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
    },
    Node: { ELEMENT_NODE: 1, TEXT_NODE: 3 },
    DOMParser: class { parseFromString() { return createCorpusDocument(); } },
    fetch: async (url) => {
      if (url === './corpus/por-bpm.usfx.xml') {
        return { ok: true, text: async () => 'corpus falso' };
      }
      if (url === './data/versiculos-notificacao.json' && !listaIndisponivel) {
        return { ok: true, json: async () => dailyVerses };
      }
      return { ok: false, status: 503 };
    },
  };
  for (const [name, value] of Object.entries(replacements)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
    t.after(() => previous
      ? Object.defineProperty(globalThis, name, previous)
      : delete globalThis[name]);
  }
  t.mock.method(console, 'error', () => {});
  const warning = t.mock.method(console, 'warn', () => {});

  const moduleUrl = listaIndisponivel ? '../src/app.mjs?lista-indisponivel'
    : semObservador ? '../src/app.mjs?sem-observador'
      : testarCabecalho ? '../src/app.mjs?cabecalho' : '../src/app.mjs';
  await import(moduleUrl);
  await new Promise((resolve) => setImmediate(resolve));
  if (!listaIndisponivel) {
    assert.ok(elements.get('#daily-verse-reference').textContent, 'passagem diária inicializada');
  }

  return {
    card,
    elements,
    sidebar,
    heading,
    observed,
    cssProperties,
    warning,
    resize() { resizeCallback(); },
    resizeWindow() { events.get('resize')(); },
    setTime(date) { currentTime = date.getTime(); },
    async advanceTo(date) {
      const target = date.getTime();
      assert.ok(target >= currentTime, 'o relógio não retrocede durante o avanço');
      let executions = 0;
      while (true) {
        const next = [...timers.entries()]
          .filter(([, timer]) => timer.due <= target)
          .sort((a, b) => a[1].due - b[1].due)[0];
        if (!next) break;
        assert.ok(++executions <= 100, 'temporizadores não devem entrar em ciclo');
        const [id, timer] = next;
        timers.delete(id);
        currentTime = timer.due;
        await timer.callback();
      }
      currentTime = target;
    },
    async focus() { await events.get('focus')(); },
    date: (...args) => new RealDate(...args),
  };
}

test('ajusta a posição do cabeçalho quando a navegação ou o título mudam de altura', async (t) => {
  // Prepara medidas simuladas dos dois elementos reais observados pelo aplicativo.
  const app = await startApp(t, { testarCabecalho: true });

  // Executa uma mudança de altura, como ao ampliar o texto ou mudar de tela.
  assert.deepEqual(app.observed, [app.sidebar, app.heading]);
  assert.equal(app.cssProperties.get('--sidebar-height'), '100px');
  assert.equal(app.cssProperties.get('--chapter-heading-height'), '80px');
  app.sidebar.height = 140.5;
  app.heading.height = 105;
  app.resize();

  // Confere se as distâncias usam as novas medidas.
  assert.equal(app.cssProperties.get('--sidebar-height'), '140.5px');
  assert.equal(app.cssProperties.get('--chapter-heading-height'), '105px');
});

test('atualiza as alturas ao redimensionar mesmo sem ResizeObserver', async (t) => {
  // Prepara um navegador que não oferece observação automática dos elementos.
  const app = await startApp(t, { semObservador: true });

  // Executa uma mudança de tamanho de janela.
  app.sidebar.height = 120;
  app.resizeWindow();

  // Confere o aviso e a atualização alternativa.
  assert.equal(app.warning.mock.callCount(), 1);
  assert.equal(app.cssProperties.get('--sidebar-height'), '120px');
});

test('integra o relógio ao cartão diário sem acessar rede', async (t) => {
  // Prepara o app real com dependências falsas e o horário local controlado.
  const app = await startApp(t);
  const dateElement = app.elements.get('#daily-verse-date');
  const reference = app.elements.get('#daily-verse-reference');
  const initialReference = reference.textContent;

  // Executa verificações periódicas e uma retomada após a virada do ano.
  const initial = { card: app.card.textContent, date: dateElement.textContent, machine: dateElement.dateTime };
  await app.advanceTo(app.date(2026, 11, 31, 23, 59, 0, 50));
  const nextMinute = { card: app.card.textContent, date: dateElement.textContent, reference: reference.textContent };
  await app.advanceTo(app.date(2027, 0, 1, 0, 0, 0, 50));
  const midnight = { card: app.card.textContent, date: dateElement.textContent, machine: dateElement.dateTime, reference: reference.textContent };
  app.setTime(app.date(2027, 0, 1, 9, 5));
  await app.focus();
  const resumed = { card: app.card.textContent, date: dateElement.textContent, reference: reference.textContent };

  // Confere a passagem diária e a atualização do horário.
  await t.test('preserva a data e a passagem no mesmo dia e avança na virada', () => {
    assert.equal(initial.date, 'Quinta-feira, 31 de dezembro');
    assert.match(initialReference, new RegExp(`^${pickDailyVerse(dailyVerses, app.date(2026, 11, 31)).reference} `), 'o mesmo versículo da notificação');
    assert.match(initial.machine, /^2026-12-31(?:$|T)/);
    assert.match(nextMinute.date, /31 de dezembro/);
    assert.equal(nextMinute.reference, initialReference);
    assert.match(midnight.date, /^Sexta-feira, 1 de janeiro$/);
    assert.match(midnight.machine, /^2027-01-01(?:$|T)/);
    assert.notEqual(midnight.reference, initialReference);
    assert.equal(resumed.reference, midnight.reference);
  });

  await t.test('mostra a hora local inicial no cartão', () => {
    assert.match(initial.card, /(?<!\d)23:58(?!\d)/);
  });
  await t.test('atualiza a hora ao passar o minuto sem alterar a data', () => {
    assert.match(nextMinute.card, /(?<!\d)23:59(?!\d)/);
    assert.match(nextMinute.date, /31 de dezembro/);
  });
  await t.test('mostra meia-noite e preserva a nova data', () => {
    assert.match(midnight.card, /(?<!\d)00:00(?!\d)/);
    assert.match(midnight.date, /^Sexta-feira, 1 de janeiro$/);
  });
  await t.test('atualiza a hora local ao recuperar o foco', () => {
    assert.match(resumed.card, /(?<!\d)09:05(?!\d)/);
    assert.match(resumed.date, /^Sexta-feira, 1 de janeiro$/);
  });
});

test('mantém data e relógio atualizados quando a lista de versículos falha ao carregar', async (t) => {
  // Prepara uma falha simulada da lista, sem permitir requisições reais.
  const app = await startApp(t, { listaIndisponivel: true });
  const dateElement = app.elements.get('#daily-verse-date');
  const message = app.elements.get('#moment-intro');
  const initialCard = app.card.textContent;

  // Executa o temporizador na virada do minuto seguinte.
  await app.advanceTo(app.date(2026, 11, 31, 23, 59, 0, 50));
  const nextCard = app.card.textContent;

  // Confere o aviso, o botão desligado e data/hora visíveis antes e depois do avanço.
  assert.match(message.textContent, /Não foi possível abrir o momento agora/);
  assert.equal(app.elements.get('#moment-start').disabled, true);
  assert.match(initialCard, /31 de dezembro/);
  assert.match(initialCard, /(?<!\d)23:58(?!\d)/);
  assert.match(nextCard, /31 de dezembro/);
  assert.match(nextCard, /(?<!\d)23:59(?!\d)/);
  assert.match(dateElement.dateTime, /^2026-12-31(?:$|T)/);
});
