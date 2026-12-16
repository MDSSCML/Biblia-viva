// Modo noturno: regras puras do tema (claro ou escuro), sem tocar na página.
// O tema é aplicado na tag <html> como data-theme="light" ou data-theme="dark";
// o CSS escuro fica na seção "Modo noturno" do styles.css.
//
// IMPORTANTE: src/theme-boot.js repete a chave e as cores abaixo (ele roda antes dos módulos,
// para a página não "piscar" clara à noite). Há teste conferindo que os dois continuam iguais.

/** Chave do navegador onde fica a escolha da pessoa ("light" ou "dark"). */
export const THEME_STORAGE_KEY = 'biblia-viva:theme';

/** Cor da barra do navegador no celular (meta theme-color) para cada tema. */
export const THEME_COLORS = Object.freeze({ light: '#f5f2e9', dark: '#121614' });

/**
 * Decide o tema: vale a escolha salva; sem escolha, acompanha o modo escuro do sistema.
 * @param {unknown} saved Valor salvo no navegador (pode ser null ou inválido).
 * @param {boolean} prefersDark Se o sistema está em modo escuro.
 * @returns {'light'|'dark'} Tema a aplicar.
 */
export function resolveTheme(saved, prefersDark) {
  if (saved === 'light' || saved === 'dark') {
    return saved;
  }
  return prefersDark ? 'dark' : 'light';
}

/**
 * Tema oposto ao atual (usado pelo botão lua/sol).
 * @param {unknown} current Tema aplicado agora.
 * @returns {'light'|'dark'} Próximo tema.
 */
export function nextTheme(current) {
  return current === 'dark' ? 'light' : 'dark';
}
