// Aplica as preferências de exibição ANTES de a página aparecer:
// - o tema (claro ou escuro), para não "piscar" claro à noite;
// - o tamanho do texto de leitura (botão "Aa"), para o texto não "pular" ao abrir.
// É um script clássico e síncrono carregado no <head>, antes do CSS: por isso não usa import.
// Chaves, cores e tamanhos precisam continuar iguais aos de src/theme.mjs e src/text-size.mjs
// (há testes conferindo).
(function () {
  var STORAGE_KEY = 'biblia-viva:theme';
  var COLORS = { light: '#f5f2e9', dark: '#121614' };
  var TEXT_SIZE_KEY = 'biblia-viva:text-size';
  var TEXT_SIZES = [90, 100, 115, 130, 150];
  // Preferência do sistema (celular ou computador em modo escuro).
  var prefersDark = Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  var saved = null;
  var savedTextSize = null;
  try {
    saved = window.localStorage.getItem(STORAGE_KEY);
    savedTextSize = Number(window.localStorage.getItem(TEXT_SIZE_KEY));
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
})();
