// Tamanho do texto de leitura (botão "Aa" do leitor).
// Muda só o texto bíblico e os textos de leitura (leitor, busca, temas, favoritos, emoções,
// oração, estudo e anotação); menus, botões e o layout continuam iguais.
// O CSS multiplica esses tamanhos pela variável --reading-scale (1 = tamanho normal).
//
// IMPORTANTE: src/theme-boot.js repete a chave e os valores permitidos (ele aplica o tamanho
// antes do CSS, para o texto não "pular" ao abrir). Há teste conferindo que continuam iguais.

/** Chave do navegador onde fica o tamanho escolhido (porcentagem, ex.: "115"). */
export const TEXT_SIZE_STORAGE_KEY = 'biblia-viva:text-size';

/** Tamanho padrão, em porcentagem. */
export const DEFAULT_TEXT_SIZE = 100;

/**
 * Níveis disponíveis, do menor para o maior. O máximo (150%) foi escolhido para o texto
 * continuar confortável em telas de celular estreitas, sem palavras quebradas no meio.
 */
export const TEXT_SIZES = Object.freeze([
  Object.freeze({ value: 90, label: 'Pequeno' }),
  Object.freeze({ value: 100, label: 'Normal' }),
  Object.freeze({ value: 115, label: 'Grande' }),
  Object.freeze({ value: 130, label: 'Maior' }),
  Object.freeze({ value: 150, label: 'Muito grande' }),
]);

/**
 * Aceita só um tamanho salvo válido; qualquer outra coisa volta ao normal.
 * @param {unknown} saved Valor lido do navegador (texto ou número).
 * @returns {number} Tamanho em porcentagem.
 */
export function resolveTextSize(saved) {
  const value = Number(saved);
  return TEXT_SIZES.some((size) => size.value === value) ? value : DEFAULT_TEXT_SIZE;
}

/**
 * Próximo tamanho para cima (+1) ou para baixo (-1), parando nos limites.
 * @param {number} current Tamanho atual.
 * @param {1|-1} direction Direção.
 * @returns {number} Novo tamanho.
 */
export function stepTextSize(current, direction) {
  const index = TEXT_SIZES.findIndex((size) => size.value === resolveTextSize(current));
  const next = Math.min(TEXT_SIZES.length - 1, Math.max(0, index + direction));
  return TEXT_SIZES[next].value;
}

/**
 * Dados para a tela: nome do nível, posição, limites e o fator do CSS.
 * @param {number} value Tamanho em porcentagem.
 * @returns {{value: number, label: string, index: number, isSmallest: boolean, isLargest: boolean, isDefault: boolean, scale: string}} Descrição do nível.
 */
export function describeTextSize(value) {
  const resolved = resolveTextSize(value);
  const index = TEXT_SIZES.findIndex((size) => size.value === resolved);
  return {
    value: resolved,
    label: TEXT_SIZES[index].label,
    index,
    isSmallest: index === 0,
    isLargest: index === TEXT_SIZES.length - 1,
    isDefault: resolved === DEFAULT_TEXT_SIZE,
    // Fator usado no CSS (ex.: "1.15"), em texto para setProperty.
    scale: String(resolved / 100),
  };
}
