import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import { canUseLocalCopy, connectionNotice, localBibleResponse } from '../src/offline-bible.mjs';
import { INSTALL_SNOOZE_DAYS, installOffer, isIosDevice } from '../src/install.mjs';
import { checkRequest } from '../src/study-server.mjs';
import { readBpmCorpus } from './usfx-corpus.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const exists = (path) => existsSync(new URL(`../${path}`, import.meta.url));

// Corpus real no formato do app ({id, name, chapters: [{chapter, verses}]}).
const corpus = [...readBpmCorpus()].map(([id, chapters]) => ({
  id,
  name: `Livro ${id}`,
  chapters: [...chapters].map(([chapter, verses]) => ({ chapter, verses })),
}));

test('sem internet: livros, capítulos e versículos saem do arquivo BPM no formato da bible-api', () => {
  const list = localBibleResponse(corpus);
  assert.equal(list.books.length, 66);
  assert.deepEqual(list.books[0], { id: 'GEN', name: 'Livro GEN' });
  assert.equal(localBibleResponse(corpus, 'GEN').chapters.length, 50);
  assert.deepEqual(localBibleResponse(corpus, 'PSA').chapters.at(-1), { book_id: 'PSA', book: 'Livro PSA', chapter: 150 });
  const john = localBibleResponse(corpus, 'JHN', 3);
  const original = corpus.find((book) => book.id === 'JHN').chapters.find((item) => item.chapter === 3).verses;
  assert.equal(john.verses.length, original.length);
  assert.deepEqual(john.verses[15], { book_id: 'JHN', book: 'Livro JHN', chapter: 3, verse: 16, text: original[15].text });
  // O número do capítulo pode chegar como texto (vem do seletor).
  assert.equal(localBibleResponse(corpus, 'JHN', '3').verses.length, original.length);
  // Trecho que não existe: null (o app mostra o erro).
  assert.equal(localBibleResponse(corpus, 'XYZ'), null);
  assert.equal(localBibleResponse(corpus, 'JHN', 99), null);
  assert.equal(localBibleResponse([], null), null);
});

test('quando vale ler do aparelho: rede, demora, limite e servidor fora do ar; 404 não', () => {
  assert.equal(canUseLocalCopy({ offline: true }), true);
  assert.equal(canUseLocalCopy({ status: 503 }), true);
  assert.equal(canUseLocalCopy({ status: 500 }), true);
  assert.equal(canUseLocalCopy({ status: 429 }), true);
  assert.equal(canUseLocalCopy({ status: 404 }), false);
  assert.equal(canUseLocalCopy(new Error('outro')), false);
  assert.equal(canUseLocalCopy(null), false);
});

test('aviso de conexão: some online; explica sem internet e com a Bíblia online fora do ar', () => {
  assert.deepEqual(connectionNotice({ online: true, source: 'online' }), { label: 'Leitura online', banner: '', offline: false });
  const offline = connectionNotice({ online: false, source: 'local' });
  assert.equal(offline.label, 'Sem internet');
  assert.match(offline.banner, /a leitura continua com a Bíblia guardada no aparelho/i);
  assert.match(offline.banner, /IA voltam quando a conexão voltar/);
  const down = connectionNotice({ online: true, source: 'local' });
  assert.equal(down.label, 'Lendo do aparelho');
  assert.match(down.banner, /A Bíblia online não respondeu agora/);
});

test('instalar: botão onde o navegador deixa, instruções no iPhone, nada quando já instalado', () => {
  const now = Date.UTC(2026, 11, 17);
  const day = 24 * 60 * 60 * 1000;
  assert.deepEqual(installOffer({ standalone: false, ios: false, canPrompt: true, now }), { mode: 'prompt', showCard: true });
  assert.deepEqual(installOffer({ standalone: false, ios: true, canPrompt: false, now }), { mode: 'ios', showCard: true });
  assert.deepEqual(installOffer({ standalone: false, ios: false, canPrompt: false, now }), { mode: null, showCard: false });
  assert.deepEqual(installOffer({ standalone: true, ios: true, canPrompt: true, now }), { mode: null, showCard: false });
  // "Agora não": o cartão some por 30 dias, mas o item do menu continua.
  assert.deepEqual(installOffer({ standalone: false, ios: false, canPrompt: true, dismissedAt: now - 2 * day, now }), { mode: 'prompt', showCard: false });
  assert.deepEqual(installOffer({ standalone: false, ios: false, canPrompt: true, dismissedAt: now - (INSTALL_SNOOZE_DAYS + 1) * day, now }), { mode: 'prompt', showCard: true });
  assert.equal(isIosDevice({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)' }), true);
  assert.equal(isIosDevice({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', maxTouchPoints: 5 }), true);
  assert.equal(isIosDevice({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', maxTouchPoints: 0 }), false);
  assert.equal(isIosDevice({ userAgent: 'Mozilla/5.0 (Linux; Android 14)' }), false);
});

test('service worker: guarda exatamente os arquivos que o servidor publica, e todos existem', () => {
  const sw = read('sw.js');
  const server = read('src/study-server.mjs');
  const published = [...server.matchAll(/\['(\/[^']*)', \['/g)].map((match) => match[1]);
  const listed = [...sw.slice(sw.indexOf('const APP_FILES'), sw.indexOf('];', sw.indexOf('const APP_FILES'))).matchAll(/'(\.\/[^']*)'/g)]
    .map((match) => match[1]);
  const toPublic = (file) => (file === './' ? '/' : file.slice(1));
  assert.deepEqual([...listed].map(toPublic).sort(), [...published].sort());
  for (const file of listed.filter((item) => item !== './')) {
    assert.ok(exists(file.slice(2)), `arquivo ausente: ${file}`);
  }
  // Estratégias: código pela rede primeiro; Bíblia e imagens pela cópia primeiro; nada fora do site nem da IA.
  assert.match(sw, /url\.origin !== self\.location\.origin \|\| url\.pathname\.includes\('\/api\/'\)/);
  assert.match(sw, /request\.method !== 'GET'/);
  assert.match(sw, /\/corpus\/por-bpm\.usfx\.xml/);
  assert.match(sw, /isLongLived\(url\) \? cacheFirst\(event\) : networkFirst\(request\)/);
  assert.match(sw, /const CACHE_PREFIX = 'biblia-viva-'/);
});

test('service worker: a página do app tem uma cópia só, a mais nova, com qualquer parâmetro no endereço', async () => {
  const scope = 'https://exemplo.com/Biblia-viva/';
  const full = (key) => new URL(typeof key === 'string' ? key : key.url, scope).href;
  const copies = new Map();
  const cache = {
    addAll: async () => {},
    keys: async () => [...copies.keys()].map((url) => ({ url })),
    delete: async (request) => copies.delete(full(request)),
    put: async (request, response) => { copies.delete(full(request)); copies.set(full(request), response); },
    // Como no navegador: sem olhar os parâmetros, vale a primeira cópia que foi guardada.
    match: async (request, { ignoreSearch = false } = {}) => {
      const clean = (url) => (ignoreSearch ? url.split('?')[0] : url);
      return copies.get([...copies.keys()].find((url) => clean(url) === clean(full(request))));
    },
  };
  let online = true;
  let version = 'antiga';
  const listeners = new Map();
  const context = vm.createContext({
    self: { location: new URL('sw.js', scope), registration: { scope }, clients: { claim: async () => {} }, addEventListener: (name, callback) => listeners.set(name, callback) },
    URL, Date, Math, Promise, setTimeout, clearTimeout,
    Response: { redirect: (url, code) => ({ url, code }) },
    caches: { open: async () => cache, keys: async () => ['biblia-viva-v1'], delete: async () => true },
    fetch: async () => {
      if (!online) throw new Error('sem rede');
      return { ok: true, type: 'basic', version, clone() { return this; } };
    },
  });
  vm.runInContext(read('sw.js'), context);
  const visit = (path) => {
    let answer;
    listeners.get('fetch')({ request: { method: 'GET', mode: 'navigate', url: new URL(path, scope).href }, respondWith: (value) => { answer = value; }, waitUntil() {} });
    return answer;
  };
  // Cópias de antes desta regra, uma por link aberto.
  for (const path of ['?devocional=jesus-chorou', './', '?versiculo=JHN.3.16', 'livros/rute.html']) copies.set(full(path), { version: 'esquecida' });
  let done;
  listeners.get('activate')({ waitUntil: (promise) => { done = promise; } });
  await done;
  assert.deepEqual([...copies.keys()], [scope, `${scope}livros/rute.html`], 'as páginas com parâmetro saem; as para ler ficam');

  await visit('?devocional=jesus-chorou');
  version = 'nova';
  await visit('?versiculo=JHN.3.16');
  assert.equal([...copies.keys()].filter((url) => url.startsWith(`${scope}?`) || url === scope).length, 1);
  online = false;
  for (const path of ['', 'index.html', '?devocional=jesus-chorou', '?plano=salmos-30']) assert.equal((await visit(path)).version, 'nova', path);
});

test('servidor local publica o service worker, o manifesto e os ícones com o tipo certo', () => {
  const headers = { host: 'localhost:4173' };
  for (const path of ['/sw.js', '/manifest.webmanifest', '/assets/icons/icon-512.png', '/src/offline-bible.mjs', '/src/install.mjs']) {
    assert.equal(checkRequest({ method: 'GET', url: path, headers }, 4173), 200, path);
  }
  const server = read('src/study-server.mjs');
  assert.match(server, /\['\/sw\.js', \['\.\.\/sw\.js', 'text\/javascript; charset=utf-8'\]\]/);
  assert.match(server, /\['\/manifest\.webmanifest', \['\.\.\/manifest\.webmanifest', 'application\/manifest\+json; charset=utf-8'\]\]/);
});

test('manifesto: instalável (nome, início, tela cheia) e ícones nos tamanhos certos', () => {
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.name, 'Bíblia Viva');
  assert.equal(manifest.short_name, 'Bíblia Viva');
  assert.equal(manifest.lang, 'pt-BR');
  // Caminhos relativos: funciona no GitHub Pages (/Biblia-viva/) e no servidor local (/).
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.display, 'standalone');
  const pngSize = (file) => {
    const bytes = readFileSync(new URL(`../${file}`, import.meta.url));
    assert.equal(bytes.toString('ascii', 1, 4), 'PNG', file);
    return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
  };
  for (const icon of manifest.icons) {
    const [width, height] = pngSize(icon.src);
    assert.equal(`${width}x${height}`, icon.sizes, icon.src);
  }
  assert.ok(manifest.icons.some((icon) => icon.sizes === '192x192' && icon.purpose === 'any'));
  assert.ok(manifest.icons.some((icon) => icon.sizes === '512x512' && icon.purpose === 'any'));
  assert.ok(manifest.icons.some((icon) => icon.sizes === '512x512' && icon.purpose === 'maskable'));
  assert.deepEqual(pngSize('assets/icons/apple-touch-icon.png'), [180, 180]);
  assert.deepEqual(pngSize('assets/icons/favicon-32.png'), [32, 32]);
});

test('página e app: manifesto, ícones, cartão de instalar, aviso de conexão e leitura com cópia local', () => {
  const html = read('index.html');
  const app = read('src/app.mjs');
  assert.match(html, /<link rel="manifest" href="\.\/manifest\.webmanifest">/);
  assert.match(html, /<link rel="apple-touch-icon" href="\.\/assets\/icons\/apple-touch-icon\.png">/);
  assert.match(html, /id="install-card"[^>]*hidden/);
  assert.match(html, /id="install-nav"[^>]*hidden/);
  assert.match(html, /id="connection-banner"[^>]*hidden/);
  // O item do menu não pode ter a classe nav-item (ela troca de tela ao clicar).
  assert.doesNotMatch(html, /id="install-nav" class="[^"]*\bnav-item\b/);
  assert.match(app, /navigator\.serviceWorker\.register\('\.\/sw\.js'\)/);
  assert.match(app, /addEventListener\('beforeinstallprompt'/);
  assert.match(app, /addEventListener\('appinstalled'/);
  assert.match(app, /addEventListener\('offline', renderConnection\)/);
  // Os três pedidos de texto bíblico passam pela função que cai na cópia local.
  assert.equal((app.match(/await requestBible\(/g) ?? []).length, 3);
  assert.equal((app.match(/requestJson\(`\$\{API_BASE\}/g) ?? []).length, 1);
  assert.match(app, /if \(navigator\.onLine === false\) \{\s*elements\.studyStatus\.textContent = OFFLINE_AI_MESSAGE;/);
});
