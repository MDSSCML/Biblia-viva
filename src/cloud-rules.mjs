// Cópia na nuvem: regras que o app e o servidor (Cloudflare Worker) precisam combinar.
// Módulo puro, sem tela, rede nem armazenamento; o Worker importa daqui (como faz com transfer-rules.mjs).
//
// Como a cópia funciona (detalhes em src/cloud-backup.mjs e notificacoes/src/backups.mjs):
// 1. A pessoa protege os dados com a chave de acesso do celular (digital, rosto ou PIN) ou com um
//    código de 16 letras. Da chave (extensão PRF do WebAuthn) ou do código sai um segredo de 32 bytes.
// 2. Do segredo saem, por HKDF, o "endereço" da cópia (64 hexadecimais) e o cadeado (AES-GCM).
// 3. O app manda só o endereço e os dados já trancados ("envelope"). O servidor guarda o hash do
//    endereço, uma linha por pessoa, sempre por cima da anterior.
// 4. Para recuperar, a mesma chave (ou o mesmo código) dá o mesmo endereço e o mesmo cadeado.
// 5. A cópia que fica COPY_RETENTION_MS sem uso (sem abrir o app) é apagada na faxina diária.

/** Maior envelope aceito (caracteres). Um backup bem grande fica bem abaixo disso, compactado. */
export const COPY_MAX_CHARS = 900_000;

/**
 * O servidor guarda o envelope em pedaços deste tamanho (cada comando do D1 tem limite de 100 KB).
 * Quase todas as cópias cabem num pedaço só, que fica na própria linha da cópia (1 gravação).
 */
export const COPY_PART_CHARS = 90_000;

/** Menor intervalo entre duas gravações da mesma cópia no servidor (freio contra abuso). */
export const COPY_MIN_INTERVAL_MS = 60 * 1000;

/** De quanto em quanto tempo, no máximo, o servidor atualiza o "visto por último" sem gravar dados. */
export const COPY_SEEN_INTERVAL_MS = 30 * 24 * 60 * 60 * 1000;

/** Quanto tempo uma cópia sem uso fica guardada (2 anos). */
export const COPY_RETENTION_DAYS = 730;

/** O mesmo prazo em milissegundos. */
export const COPY_RETENTION_MS = COPY_RETENTION_DAYS * 24 * 60 * 60 * 1000;

/** Formato do envelope (o mesmo da troca de aparelho): "1g." ou "1n.", IV e dados em base64url. */
const ENVELOPE = /^1[gn]\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{24,}$/;

/**
 * Diz se o texto é um endereço de cópia (64 letras hexadecimais minúsculas).
 * @param {unknown} value Valor.
 * @returns {boolean} true se válido.
 */
export function isCopyAddress(value) {
  return typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
}

/**
 * Diz se o texto tem o formato de um envelope de cópia e cabe no limite.
 * @param {unknown} value Valor.
 * @returns {boolean} true se válido.
 */
export function isCopyEnvelope(value) {
  return typeof value === 'string' && value.length <= COPY_MAX_CHARS && ENVELOPE.test(value);
}

/**
 * Diz se o valor é uma versão de cópia (0 = ainda não existe no servidor).
 * @param {unknown} value Valor.
 * @returns {boolean} true se válido.
 */
export function isCopyVersion(value) {
  return Number.isSafeInteger(value) && value >= 0;
}
