// Aplica as preferências de exibição ANTES de a página aparecer:
// - o tema (claro ou escuro), para não "piscar" claro à noite;
// - o tamanho do texto de leitura (botão "Aa"), para o texto não "pular" ao abrir;
// - o modo simples (data-simple="on"), para a tela não aparecer cheia de botões e depois mudar.
// É um script clássico e síncrono carregado no <head>, antes do CSS: por isso não usa import.
// Chaves, cores e tamanhos precisam continuar iguais aos de src/theme.mjs, src/text-size.mjs e
// src/simple-mode.mjs (há testes conferindo).
(function () {
  var STORAGE_KEY = 'biblia-viva:theme';
  var COLORS = { light: '#f5f2e9', dark: '#121614' };
  var TEXT_SIZE_KEY = 'biblia-viva:text-size';
  var TEXT_SIZES = [90, 100, 115, 130, 150];
  var SIMPLE_MODE_KEY = 'biblia-viva:simple-mode';
  var SIMPLE_MODE_ON = 'on';
  // Preferência do sistema (celular ou computador em modo escuro).
  var prefersDark = Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  var saved = null;
  var savedTextSize = null;
  var savedSimpleMode = null;
  try {
    saved = window.localStorage.getItem(STORAGE_KEY);
    savedTextSize = Number(window.localStorage.getItem(TEXT_SIZE_KEY));
    savedSimpleMode = window.localStorage.getItem(SIMPLE_MODE_KEY);
  } catch (error) {
    // Armazenamento bloqueado (ex.: modo privativo restrito): segue só o sistema.
  }
  // Vale a escolha salva; sem escolha, acompanha o sistema.
  var theme = saved === 'light' || saved === 'dark' ? saved : (prefersDark ? 'dark' : 'light');
  document.documentElement.setAttribute('data-theme', theme);
  // Barra do navegador no celular com a mesma cor do fundo.
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', COLORS[theme]);
  }
  // Tamanho do texto de leitura: só valores conhecidos; sem escolha, o CSS usa o normal (1).
  if (TEXT_SIZES.indexOf(savedTextSize) !== -1 && savedTextSize !== 100) {
    document.documentElement.style.setProperty('--reading-scale', String(savedTextSize / 100));
  }
  // Modo simples: só com a escolha salva "on" (o padrão é o app completo).
  if (savedSimpleMode === SIMPLE_MODE_ON) {
    document.documentElement.setAttribute('data-simple', SIMPLE_MODE_ON);
  }
})();
