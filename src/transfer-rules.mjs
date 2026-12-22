// Troca de aparelho: regras que o app e o servidor (Cloudflare Worker) precisam combinar.
// Módulo puro, sem tela, rede nem armazenamento; o Worker importa daqui (como faz com group-rules.mjs).
//
// Como a troca funciona (detalhes em src/device-transfer.mjs e notificacoes/src/transfer.mjs):
// 1. O aparelho antigo sorteia um código de 8 letras e números (ex.: K7MP-9QX2).
// 2. Do código saem, por PBKDF2, a chave que embaralha os dados (AES-GCM) e um "id" de 64 caracteres.
// 3. O servidor recebe só o id e os dados embaralhados ("envelope"). O código nunca sai do aparelho.
// 4. O aparelho novo, com o mesmo código, chega ao mesmo id, busca o envelope e desembaralha.
// 5. O envelope vale TRANSFER_TTL_MS e uma vez só; o servidor apaga depois.

/** Quanto tempo um código vale (15 minutos). */
export const TRANSFER_TTL_MS = 15 * 60 * 1000;

/** Letras e números do código: sem 0/O, 1/I/L, que se confundem na leitura. */
export const TRANSFER_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

/** Tamanho do código (8 símbolos de 31 ≈ 40 bits). */
export const TRANSFER_CODE_LENGTH = 8;

/**
 * Maior envelope aceito (caracteres). Um backup bem grande (milhares de marcas e anotações)
 * fica bem abaixo disso depois de compactado.
 */
export const MAX_TRANSFER_CHARS = 1_800_000;

/** O servidor guarda o envelope em pedaços deste tamanho (cada comando do D1 tem limite de 100 KB). */
export const TRANSFER_PART_CHARS = 90_000;

/** Formato do envelope: "1g." ou "1n." (versão 1, compactado ou não), IV e dados em base64url. */
const ENVELOPE = /^1[gn]\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{24,}$/;

/**
 * Diz se o texto é um id de troca (64 letras hexadecimais minúsculas).
 * @param {unknown} value Valor.
 * @returns {boolean} true se válido.
 */
export function isTransferId(value) {
  return typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
}

/**
 * Diz se o texto é o token do aparelho que gerou o código (64 letras hexadecimais minúsculas).
 * @param {unknown} value Valor.
 * @returns {boolean} true se válido.
 */
export function isOwnerToken(value) {
  return typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
}

/**
 * Diz se o texto tem o formato de um envelope e cabe no limite.
 * @param {unknown} value Valor.
 * @returns {boolean} true se válido.
 */
export function isEnvelope(value) {
  return typeof value === 'string' && value.length <= MAX_TRANSFER_CHARS && ENVELOPE.test(value);
}

/**
 * Diz se o texto é um código completo e normalizado (8 símbolos do alfabeto, sem traço).
 * @param {unknown} value Valor.
 * @returns {boolean} true se válido.
 */
export function isTransferCode(value) {
  return typeof value === 'string'
    && value.length === TRANSFER_CODE_LENGTH
    && [...value].every((char) => TRANSFER_ALPHABET.includes(char));
}
