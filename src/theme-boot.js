// Aplica o tema (claro ou escuro) ANTES de a página aparecer, para não "piscar" claro à noite.
// É um script clássico e síncrono carregado no <head>, antes do CSS: por isso não usa import.
// A chave e as cores precisam continuar iguais às de src/theme.mjs (há teste conferindo).
(function () {
  var STORAGE_KEY = 'biblia-viva:theme';
  var COLORS = { light: '#f5f2e9', dark: '#121614' };
  // Preferência do sistema (celular ou computador em modo escuro).
  var prefersDark = Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  var saved = null;
  try {
    saved = window.localStorage.getItem(STORAGE_KEY);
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
})();
