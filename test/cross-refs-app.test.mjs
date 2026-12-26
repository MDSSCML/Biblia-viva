// Passagens ligadas no app: página (painel, barra de volta, crédito), servidor local, service worker,
// estilos dos dois temas e as ligações em app.mjs. O comportamento na tela foi conferido também
// no navegador (Playwright), em celular, computador e modo noturno.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { checkRequest, createRequestListener } from '../src/study-server.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const html = read('index.html');
const app = read('src/app.mjs');
const css = read('styles.css');
const sw = read('sw.js');

test('página: painel das passagens ligadas, com filtros, lista, estudo e crédito da licença', () => {
  const dialog = html.slice(html.indexOf('<dialog id="links-dialog"'), html.indexOf('</dialog>', html.indexOf('<dialog id="links-dialog"')));
  assert.match(dialog, /class="note-dialog mood-sheet links-sheet"/);
  for (const id of ['links-reference', 'links-title', 'close-links', 'links-verse', 'links-summary', 'links-filters', 'links-list', 'links-more', 'links-study', 'links-study-button']) {
    assert.match(dialog, new RegExp(`id="${id}"`), id);
  }
  assert.match(dialog, /Passagens ligadas/);
  assert.match(dialog, /Por que essas passagens se ligam\?/);
  // Crédito exigido pela CC BY: fonte, origem e licença, com links.
  assert.match(dialog, /href="https:\/\/www\.openbible\.info\/labs\/cross-references\/"/);
  assert.match(dialog, /Treasury of Scripture Knowledge/);
  assert.match(dialog, /href="https:\/\/creativecommons\.org\/licenses\/by\/4\.0\/[^"]*"[^>]*>CC BY</);
  assert.match(dialog, /rel="noopener noreferrer"/);
});

test('página: barra de volta dentro do título do capítulo (acompanha a rolagem)', () => {
  const heading = html.slice(html.indexOf('<div class="chapter-heading">'), html.indexOf('<!-- Modo de leitura'));
  assert.match(heading, /<nav id="cross-ref-bar" class="cross-ref-bar" aria-label="Voltar ao versículo de origem" hidden>/);
  for (const id of ['cross-ref-back', 'cross-ref-back-label', 'cross-ref-list', 'cross-ref-close', 'cross-ref-position', 'cross-ref-next', 'cross-ref-next-label']) {
    assert.match(heading, new RegExp(`id="${id}"`), id);
  }
  // A privacidade do estudo avisa que o texto das passagens ligadas vai junto.
  assert.match(html, /, o texto das passagens bíblicas ligadas a ele, uma nota sobre alguma palavra dele, quando há, e resumos da Wikipédia/);
});

test('app: elo só no leitor e na conversa; buscas, temas e favoritos sem elo', () => {
  const calls = [...app.matchAll(/createVerseRow\(([^;]*?)\)/g)].map((match) => match[1]);
  const withRefs = calls.filter((args) => args.includes('crossRefs: true'));
  assert.equal(withRefs.length, 2, 'leitor e barra da conversa');
  assert.match(app, /elements\.verseList\.append\(createVerseRow\(verse, bookName, state\.currentBookId, state\.currentChapter, \{\s+crossRefs: true,/);
  assert.match(app, /if \(options\.crossRefs\) \{\s+actions\.append\(createCrossRefButton\(/);
  // As ligações do livro só são buscadas com a Bíblia do aparelho pronta (o texto vem dela).
  assert.match(app, /if \(!bookId \|\| state\.crossRefBooks\.has\(bookId\) \|\| !state\.localCorpusReady\) return;/);
  // Dica "NOVO" uma vez por aparelho.
  assert.match(app, /const CROSS_REF_HINT_KEY = 'biblia-viva:ligacoes-dica-v1';/);
  // O estudo leva a lista e o cartão diz de onde vieram as passagens.
  assert.match(app, /const \[links, wiki\] = target\.verse\s+\? await Promise\.all\(\[findStudyLinks\(target\), findStudyWiki\(target, surrounding, bpm, controller\.signal\)\]\)/);
  assert.match(app, /runStudy\(\{ \.\.\.target, surrounding, links, wiki, note, sermon, consent: true \}/);
  assert.match(app, /Escolhidas entre as \$\{total\} passagens ligadas/);
  assert.match(app, /Com apoio das \$\{total\} passagens ligadas/);
});

test('estilos: elo invisível sem ligação, barra no título, folha e modo noturno', () => {
  assert.match(css, /\.verse-link-action:not\(\.is-ready\) \{\s+visibility: hidden;/);
  assert.match(css, /\.chapter-heading:has\(> \.cross-ref-bar:not\(\[hidden\]\)\) \{\s+flex-wrap: wrap;/);
  assert.match(css, /\.cross-ref-bar\[hidden\],/);
  assert.match(css, /\.verse-row\.is-linked-start \.verse-text::before \{\s+content: attr\(data-link-tag\);/);
  for (const selector of ['.cross-ref-bar', '.links-filter[aria-pressed="true"]', '.links-study', '.verse-row.is-linked', '.study-link-badge', '.cross-ref-hint']) {
    assert.ok(css.includes(`:root[data-theme="dark"] ${selector}`), `modo noturno: ${selector}`);
  }
  // Conversa no celular estreito: cinco botões numa segunda linha.
  assert.match(css, /@media \(max-width: 480px\) \{\s+\.chat-actions \{\s+display: grid;/);
});

test('service worker: guarda as ligações livro por livro, cópia primeiro', () => {
  assert.match(sw, /'\.\/src\/cross-refs\.mjs',/);
  assert.match(sw, /url\.pathname\.includes\('\/data\/referencias\/'\)/);
  // Os 66 arquivos não entram na instalação.
  assert.doesNotMatch(sw, /'\.\/data\/referencias\//);
});

test('servidor local: publica só os 66 arquivos de ligações, pelo código do livro', async () => {
  const headers = { host: 'localhost:4173' };
  const status = (url, method = 'GET') => checkRequest({ method, url, headers }, 4173);
  for (const url of ['/data/referencias/GEN.json', '/data/referencias/1SA.json', '/data/referencias/REV.json?v=2']) {
    assert.equal(status(url), 200, url);
  }
  assert.equal(status('/data/referencias/GEN.json', 'POST'), 405);
  for (const url of ['/data/referencias/XYZ.json', '/data/referencias/gen.json', '/data/referencias/../sw.js',
    '/data/referencias/LEIA-ME.md', '/data/referencias/', '/data/referencias/GEN.json/x', '/data/referencias/%2e%2e/sw.js']) {
    assert.equal(status(url), 404, url);
  }

  // O arquivo chega inteiro e como JSON.
  const server = createServer(createRequestListener({ port: 0, generateStudy: async () => 'x' }));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    const listener = createRequestListener({ port, generateStudy: async () => 'x' });
    server.removeAllListeners('request');
    server.on('request', listener);
    const response = await fetch(`http://127.0.0.1:${port}/data/referencias/GEN.json`);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /^application\/json/);
    const data = await response.json();
    assert.equal(data.livro, 'GEN');
    assert.equal(data.ligacoes['1:1'][0], 'HEB 11:3');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
