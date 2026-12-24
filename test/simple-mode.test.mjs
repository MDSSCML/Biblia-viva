import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { SIMPLE_MODE_ON, SIMPLE_MODE_STORAGE_KEY, resolveSimpleMode, simpleModeValue } from '../src/simple-mode.mjs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/app.mjs', import.meta.url), 'utf8');
const boot = readFileSync(new URL('../src/theme-boot.js', import.meta.url), 'utf8');
const server = readFileSync(new URL('../src/study-server.mjs', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');

/**
 * Roda src/theme-boot.js com um valor salvo e devolve os atributos que ele pôs no <html>.
 * @param {string|null} saved Valor salvo do modo simples.
 * @param {{storageFails?: boolean}} [options] Simula armazenamento bloqueado.
 * @returns {Record<string, string>} Atributos aplicados.
 */
function bootAttributes(saved, { storageFails = false } = {}) {
  const attributes = {};
  const window = {
    matchMedia: () => ({ matches: false }),
    localStorage: {
      getItem(key) {
        if (storageFails) throw new Error('bloqueado');
        return key === SIMPLE_MODE_STORAGE_KEY ? saved : null;
      },
    },
  };
  const document = {
    documentElement: { setAttribute: (name, value) => { attributes[name] = value; }, style: { setProperty() {} } },
    querySelector: () => null,
  };
  vm.runInNewContext(boot, { window, document });
  return attributes;
}

/**
 * Tag de abertura do elemento com este id ou seletor simples no HTML.
 * @param {RegExp} pattern Começo da tag.
 * @returns {string} Tag inteira.
 */
function tag(pattern) {
  const match = html.match(new RegExp(`${pattern.source}[^>]*>`));
  assert.ok(match, `tag encontrada: ${pattern}`);
  return match[0];
}

test('liga só com a escolha "on"; o padrão é o app completo', () => {
  assert.equal(SIMPLE_MODE_STORAGE_KEY, 'biblia-viva:simple-mode');
  assert.equal(resolveSimpleMode('on'), true);
  for (const value of [null, undefined, 'off', 'ON', 'true', '1', '', 1, true]) {
    assert.equal(resolveSimpleMode(value), false, String(value));
  }
  assert.equal(simpleModeValue(true), 'on');
  assert.equal(simpleModeValue(false), 'off');
});

test('aplica o modo antes do CSS (sem piscar) e não quebra com armazenamento bloqueado', () => {
  assert.equal(bootAttributes('on')['data-simple'], 'on');
  assert.equal(bootAttributes('off')['data-simple'], undefined);
  assert.equal(bootAttributes(null)['data-simple'], undefined);
  assert.equal(bootAttributes('on', { storageFails: true })['data-simple'], undefined);
  // A chave e o valor do script de abertura continuam iguais aos do módulo.
  assert.match(boot, new RegExp(`var SIMPLE_MODE_KEY = '${SIMPLE_MODE_STORAGE_KEY}';`));
  assert.match(boot, new RegExp(`var SIMPLE_MODE_ON = '${SIMPLE_MODE_ON}';`));
  // O script de abertura vem antes do CSS.
  assert.ok(html.indexOf('src/theme-boot.js') < html.indexOf('styles.css'));
});

test('o que some no modo simples está marcado no HTML e o CSS esconde', () => {
  assert.match(styles, /:root\[data-simple="on"\] \[data-advanced\],\s*:root\[data-simple="on"\] \.is-advanced \{\s*display: none !important;/);
  for (const pattern of [
    /<button id="streak-button"/, /<button id="daily-study"/, /<section id="mood-check"/, /<button id="today-mood"/, /<div class="ai-tools"/,
    /<div id="ask-dock"/, /<div id="reading-mode"/, /<p id="plan-day-end-deep"/, /<div id="streak-toast"/,
    /<button class="nav-item" type="button" data-view="progress"/,
  ]) {
    assert.match(tag(pattern), /\sdata-advanced[\s>]/, pattern.source);
  }
  // O essencial nunca é marcado como avançado.
  for (const pattern of [/<button id="daily-favorite"/, /<button id="daily-share"/, /<button id="listen-chapter"/,
    /<button id="text-size-toggle"/, /<form[^>]*search/, /<button class="nav-item[^"]*" type="button" data-view="favorites"/,
    /<button class="nav-item[^"]*" type="button" data-view="plan"/, /<button id="export-backup"/]) {
    assert.doesNotMatch(tag(pattern), /data-advanced/, pattern.source);
  }
  // Estudar com IA na lista de favoritos (criado pelo app) também some.
  assert.match(app, /studyButton\.className = 'text-button is-advanced';/);
});

test('chave no painel "Aa", botão no rodapé e dica do leitor', () => {
  assert.match(tag(/<button id="simple-mode-switch"/), /role="switch"[^>]*aria-checked="false"[^>]*aria-describedby="simple-mode-help"/);
  const panel = html.slice(html.indexOf('<div id="text-size-panel"'), html.indexOf('<div class="chapter-arrows"'));
  assert.match(panel, /id="simple-mode-switch"/, 'a chave fica no painel "Aa"');
  assert.match(tag(/<button id="simple-mode-footer"/), /aria-pressed="false"/);
  assert.match(tag(/<p class="simple-hint"/), /data-simple-only/);
  assert.ok(html.indexOf('class="simple-hint"') < html.indexOf('id="verse-list"'), 'dica antes da lista');
  assert.match(styles, /:root:not\(\[data-simple="on"\]\) \[data-simple-only\] \{\s*display: none !important;/);
});

test('app: guarda, aplica no <html>, redesenha sem perder o lugar e acompanha outras abas', () => {
  assert.match(app, /localStorage\.setItem\(SIMPLE_MODE_STORAGE_KEY, simpleModeValue\(enabled\)\)/);
  assert.match(app, /document\.documentElement\.dataset\.simple = SIMPLE_MODE_ON;/);
  assert.match(app, /keepReadingPosition\(\(\) => \{\s*applySimpleMode\(enabled\);/);
  assert.match(app, /event\.key !== SIMPLE_MODE_STORAGE_KEY && event\.key !== null/);
  // Aplica a escolha antes do primeiro desenho do leitor.
  assert.ok(app.indexOf('\ninitializeSimpleMode();') < app.indexOf('\ninitializeApp()'));
});

test('app: no modo simples não há conversa, elos, campo de perguntas nem dica dos elos', () => {
  assert.match(app, /const conversation = state\.searchMatches \|\| state\.simpleMode \? null : state\.conversation;/);
  assert.match(app, /function syncCrossRefs\(\) \{\s*\/\/[^\n]*\n\s*if \(state\.simpleMode\) return;/);
  assert.match(app, /state\.crossRefHintShown \|\| state\.simpleMode/);
  assert.match(app, /isAskAvailable\(\) && state\.ask\.enabled && !state\.simpleMode/);
  // Linha do versículo: três ações com nome, abertas ao tocar; o número vira botão.
  const row = app.slice(app.indexOf('function createVerseRow('), app.indexOf('function setActionContent('));
  assert.match(row, /actions\.append\(favoriteButton, highlightButton, shareButton\);/);
  assert.match(row, /number\.setAttribute\('aria-expanded', String\(open\)\);/);
  assert.match(row, /number\.setAttribute\('aria-controls', actions\.id\);/);
  assert.match(row, /window\.getSelection\?\.\(\)\.toString\(\)\.trim\(\)/, 'selecionar texto não abre as ações');
});

test('servidor e service worker entregam o módulo', () => {
  assert.match(server, /'\/src\/simple-mode\.mjs'/);
  assert.match(sw, /'\.\/src\/simple-mode\.mjs'/);
});
