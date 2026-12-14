import test from 'node:test';
import assert from 'node:assert/strict';
import {
  devtoolsGuardConfig,
  installDevtoolsGuard,
  isBlockedShortcut,
  shouldBlockContextMenu,
} from '../src/devtools-guard.mjs';

/**
 * Cria uma página falsa com eventos, temporizador manual e corpo do documento.
 * @param {string} hostname Endereço simulado.
 * @returns {object} Ambiente com registros das ações.
 */
function fakePage(hostname = 'usuario.github.io') {
  const listeners = new Map();
  const created = [];
  const createElement = () => {
    const element = {
      style: {},
      children: [],
      textContent: '',
      setAttribute(name, value) { this[name] = value; },
      append(...items) { this.children.push(...items); },
      addEventListener(name, callback) { this[`on${name}`] = callback; },
    };
    created.push(element);
    return element;
  };
  const body = { children: ['app original'], replaceChildren(...items) { this.children = items; } };
  return {
    listeners,
    created,
    location: { protocol: 'https:', hostname, replaced: null, replace(url) { this.replaced = url; }, reload() {} },
    document: { body, createElement },
    addEventListener(name, callback, capture) { listeners.set(name, { callback, capture }); },
    removeEventListener(name) { listeners.delete(name); },
  };
}

/**
 * Evento falso que registra se o padrão foi impedido.
 * @param {object} fields Teclas e alvo do evento.
 * @returns {object} Evento simulado.
 */
function fakeEvent(fields = {}) {
  return {
    ...fields,
    prevented: false,
    stopped: false,
    preventDefault() { this.prevented = true; },
    stopImmediatePropagation() { this.stopped = true; },
  };
}

/**
 * Temporizador manual: a verificação só roda quando o teste mandar.
 * @returns {object} Funções de intervalo e controle.
 */
function manualTimer() {
  const state = { callback: null, cleared: false };
  return {
    state,
    setIntervalFn: (callback) => { state.callback = callback; return 1; },
    clearIntervalFn: () => { state.cleared = true; },
    tick: () => state.callback?.(),
  };
}

test('bloqueia os atalhos das ferramentas, do código-fonte e de salvar a página', () => {
  // Confere os atalhos do Windows, Linux e Mac.
  const blocked = [
    { key: 'F12', code: 'F12' },
    { ctrlKey: true, shiftKey: true, code: 'KeyI' },
    { ctrlKey: true, shiftKey: true, code: 'KeyJ' },
    { ctrlKey: true, shiftKey: true, code: 'KeyC' },
    { ctrlKey: true, shiftKey: true, code: 'KeyK' },
    { ctrlKey: true, code: 'KeyU' },
    { ctrlKey: true, code: 'KeyS' },
    { metaKey: true, altKey: true, code: 'KeyI' },
    { metaKey: true, altKey: true, code: 'KeyJ' },
    { metaKey: true, altKey: true, code: 'KeyC' },
    { metaKey: true, altKey: true, code: 'KeyU' },
    { metaKey: true, code: 'KeyU' },
  ];
  for (const event of blocked) assert.equal(isBlockedShortcut(event), true, JSON.stringify(event));
});

test('mantém os atalhos comuns de leitura e edição', () => {
  // Copiar, colar, imprimir, buscar, atualizar e digitar continuam livres.
  const allowed = [
    { ctrlKey: true, code: 'KeyC' },
    { ctrlKey: true, code: 'KeyV' },
    { ctrlKey: true, code: 'KeyP' },
    { ctrlKey: true, code: 'KeyF' },
    { key: 'F5', code: 'F5' },
    { code: 'KeyI' },
    { shiftKey: true, code: 'KeyI' },
    { ctrlKey: true, shiftKey: true, code: 'KeyV' },
    null,
  ];
  for (const event of allowed) assert.equal(isBlockedShortcut(event), false, JSON.stringify(event));
});

test('libera o botão direito em campos de texto e bloqueia no resto da página', () => {
  // Prepara um campo de anotação e um texto comum.
  const field = { closest: () => ({ tagName: 'TEXTAREA' }) };
  const text = { closest: () => null };

  // Confere o padrão e as opções da configuração.
  assert.equal(shouldBlockContextMenu(field, devtoolsGuardConfig), false);
  assert.equal(shouldBlockContextMenu(text, devtoolsGuardConfig), true);
  assert.equal(shouldBlockContextMenu(field, { ...devtoolsGuardConfig, blockContextMenuInFields: true }), true);
  assert.equal(shouldBlockContextMenu(text, { ...devtoolsGuardConfig, blockContextMenu: false }), false);
});

test('fica desligada em localhost, fora do navegador e quando desativada', () => {
  // Confere cada motivo sem registrar nenhum evento.
  const local = fakePage('localhost');
  assert.deepEqual(installDevtoolsGuard({ environment: local }), { active: false, reason: 'desligada em localhost' });
  assert.equal(local.listeners.size, 0);
  assert.equal(installDevtoolsGuard({ environment: {} }).active, false);
  assert.equal(installDevtoolsGuard({ environment: fakePage(), config: { ...devtoolsGuardConfig, enabled: false } }).active, false);
});

test('impede F12 e o botão direito no site publicado', () => {
  // Liga a proteção numa página falsa do GitHub Pages.
  const page = fakePage();
  const timer = manualTimer();
  const guard = installDevtoolsGuard({ environment: page, setIntervalFn: timer.setIntervalFn, clearIntervalFn: timer.clearIntervalFn, probe: () => {} });
  const f12 = fakeEvent({ key: 'F12', code: 'F12' });
  const copy = fakeEvent({ ctrlKey: true, code: 'KeyC' });
  const rightClick = fakeEvent({ target: { closest: () => null } });

  // Dispara os eventos nos ouvintes registrados em captura.
  page.listeners.get('keydown').callback(f12);
  page.listeners.get('keydown').callback(copy);
  page.listeners.get('contextmenu').callback(rightClick);

  // Confere o bloqueio, a captura e que copiar continua livre.
  assert.equal(guard.active, true);
  assert.equal(page.listeners.get('keydown').capture, true);
  assert.equal(f12.prevented && f12.stopped, true);
  assert.equal(copy.prevented, false);
  assert.equal(rightClick.prevented, true);
});

test('troca a página por um aviso quando o debugger fica pausado', () => {
  // Simula as ferramentas abertas: a sonda "debugger" segura a página por 500 ms.
  const page = fakePage();
  const timer = manualTimer();
  let clock = 0;
  let paused = false;
  const guard = installDevtoolsGuard({
    environment: page,
    now: () => clock,
    probe: () => { if (paused) clock += 500; },
    setIntervalFn: timer.setIntervalFn,
    clearIntervalFn: timer.clearIntervalFn,
  });

  // Executa uma verificação com as ferramentas fechadas e outra com elas abertas.
  timer.tick();
  assert.equal(guard.isDetected(), false);
  assert.deepEqual(page.document.body.children, ['app original']);
  paused = true;
  timer.tick();

  // Confere o aviso no lugar do app e o fim das verificações.
  assert.equal(guard.isDetected(), true);
  assert.equal(timer.state.cleared, true);
  const [overlay] = page.document.body.children;
  assert.equal(overlay.role, 'alert');
  const texts = page.created.map(({ textContent }) => textContent).join(' ');
  assert.match(texts, /ferramentas do desenvolvedor não estão disponíveis/);
});

test('sai para uma página em branco quando configurado', () => {
  // Usa a reação mais rígida e simula a pausa do debugger.
  const page = fakePage();
  const timer = manualTimer();
  let clock = 0;
  installDevtoolsGuard({
    environment: page,
    config: { ...devtoolsGuardConfig, onDetect: 'blank' },
    now: () => clock,
    probe: () => { clock += 500; },
    setIntervalFn: timer.setIntervalFn,
    clearIntervalFn: timer.clearIntervalFn,
  });

  // Executa e confere o redirecionamento.
  timer.tick();
  assert.equal(page.location.replaced, 'about:blank');
});

test('usa o tamanho da janela só quando ligado e ignora medidas zeradas', () => {
  // Prepara janelas com área da página muito menor que a janela, como com o painel encaixado.
  const sized = (detectBySize, outerWidth) => {
    const page = Object.assign(fakePage(), { outerWidth, innerWidth: 900, outerHeight: 800, innerHeight: 700 });
    const timer = manualTimer();
    const guard = installDevtoolsGuard({
      environment: page,
      config: { ...devtoolsGuardConfig, detectWithDebugger: false, detectBySize },
      setIntervalFn: timer.setIntervalFn,
      clearIntervalFn: timer.clearIntervalFn,
    });
    timer.tick();
    return guard.isDetected();
  };

  // Confere desligado (padrão), ligado e janela sem medidas.
  assert.equal(sized(false, 1400), false);
  assert.equal(sized(true, 1400), true);
  assert.equal(sized(true, 0), false);
});
