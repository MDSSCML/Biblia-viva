// Modo simples: regras puras (sem tocar na página), usadas pelo app e pelos testes.
//
// Para quem quer só o essencial (pais, avós, quem não se dá bem com tecnologia): ler, ouvir,
// buscar, favoritar e marcar. O resto (IA, conversa, passagens ligadas, ofensiva, mapa,
// "Como você está hoje?") some da tela, os botões e menus ficam maiores e as ações de cada
// versículo aparecem ao tocar no versículo, com nome escrito ("Favoritar", "Marcar", "Compartilhar").
//
// Como funciona na página:
// - a tag <html> recebe data-simple="on" (o CSS esconde tudo que tem o atributo data-advanced
//   e aumenta botões e menus; veja a seção "Modo simples" do styles.css);
// - o app.mjs não desenha o que depende do modo (conversa, elos, campo de perguntas).
// Nada é apagado: ao desligar, tudo volta como estava (inclusive a escolha "Texto/Conversa").
//
// IMPORTANTE: src/theme-boot.js repete a chave e o valor "on" (ele aplica o modo antes do CSS,
// para a tela não "piscar" cheia de botões ao abrir). Há teste conferindo que continuam iguais.

/** Chave do navegador onde fica a escolha ("on" = ligado; qualquer outra coisa = desligado). */
export const SIMPLE_MODE_STORAGE_KEY = 'biblia-viva:simple-mode';

/** Valor guardado e valor do atributo data-simple quando o modo está ligado. */
export const SIMPLE_MODE_ON = 'on';

/**
 * Decide se o modo simples está ligado a partir do valor salvo.
 * @param {unknown} saved Valor lido do navegador (pode ser null ou inválido).
 * @returns {boolean} true só quando a pessoa ligou o modo.
 */
export function resolveSimpleMode(saved) {
  return saved === SIMPLE_MODE_ON;
}

/**
 * Valor a guardar no navegador para a escolha.
 * @param {boolean} enabled Modo ligado?
 * @returns {'on'|'off'} Valor salvo.
 */
export function simpleModeValue(enabled) {
  return enabled ? SIMPLE_MODE_ON : 'off';
}
