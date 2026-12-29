// Troca de aparelho: código, embaralhamento dos dados e conversa com o servidor.
// Sem tela e sem armazenamento (o app.mjs cuida disso); usa só a Web Crypto e a compactação do
// navegador, que também existem no Node (os testes rodam este arquivo de verdade).
//
// Caminho dos dados:
//   aparelho antigo: backup completo → JSON → gzip → AES-GCM (chave do código) → envelope → servidor
//   aparelho novo:   código → mesma chave e mesmo id → busca o envelope → abre → confere → aplica
// O código (8 símbolos) nunca vai para o servidor. Dele saem, por PBKDF2 (200 mil rodadas, para
// tentar códigos às cegas ficar caro), 64 bytes: os 32 primeiros viram a chave AES-GCM e os 32
// últimos viram o "id" com que o servidor guarda o envelope. Sem o código, ninguém abre os dados.
import { DEFAULT_VERSION, versionOf } from './bible-versions.mjs';
import { describeDevotionals } from './devotionals.mjs';
import {
  MAX_TRANSFER_CHARS,
  TRANSFER_ALPHABET,
  TRANSFER_CODE_LENGTH,
  isEnvelope,
  isTransferCode,
} from './transfer-rules.mjs';

/** Rodadas do PBKDF2 (≈ 0,1 s no computador; até ~1 s num celular simples, uma vez por troca). */
export const TRANSFER_PBKDF2_ITERATIONS = 200_000;

/** Sal fixo do PBKDF2 e dado extra do AES-GCM: amarram a chave a este app e a esta versão. */
const SALT = 'biblia-viva:troca:v1';
const ADDITIONAL_DATA = 'biblia-viva:troca:v1';

/** Maior tamanho dos dados depois de abrir o gzip (proteção contra arquivo "bomba"). */
export const MAX_OPENED_BYTES = 40 * 1024 * 1024;

/** Tempo máximo esperando o servidor. */
const TIMEOUT_MS = 20000;

/** Erro da troca, com o motivo (para a tela escolher a mensagem) e quanto esperar, se for o caso. */
export class TransferError extends Error {
  constructor(message, { motivo = 'erro', status = 0, esperar = null } = {}) {
    super(message);
    this.name = 'TransferError';
    this.motivo = motivo;
    this.status = status;
    this.esperar = esperar;
  }
}

/**
 * Sorteia um código com o gerador seguro do navegador, sem viés (descarta bytes fora do múltiplo).
 * @param {(array: Uint8Array) => Uint8Array} [randomValues] Gerador (trocável nos testes).
 * @returns {string} Código de 8 símbolos, sem traço.
 */
export function generateTransferCode(randomValues = (array) => crypto.getRandomValues(array)) {
  const size = TRANSFER_ALPHABET.length;
  const limit = 256 - (256 % size);
  let code = '';
  while (code.length < TRANSFER_CODE_LENGTH) {
    for (const byte of randomValues(new Uint8Array(16))) {
      if (byte < limit && code.length < TRANSFER_CODE_LENGTH) code += TRANSFER_ALPHABET[byte % size];
    }
  }
  return code;
}

/**
 * Código para mostrar: "K7MP-9QX2".
 * @param {string} code Código normalizado.
 * @returns {string} Código com traço no meio.
 */
export function formatTransferCode(code) {
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

/**
 * Lê o que a pessoa digitou: maiúsculas, sem espaços, traços ou pontos.
 * @param {unknown} input Texto digitado.
 * @returns {{ok: true, code: string}|{ok: false, motivo: 'vazio'|'curto'|'longo'|'letra', letras?: string[]}} Resultado.
 */
export function normalizeTransferCode(input) {
  const clean = String(input ?? '').toUpperCase().replace(/[\s.\-–—_]/g, '');
  if (!clean) return { ok: false, motivo: 'vazio' };
  const wrong = [...new Set([...clean].filter((char) => !TRANSFER_ALPHABET.includes(char)))];
  if (wrong.length) return { ok: false, motivo: 'letra', letras: wrong };
  if (clean.length < TRANSFER_CODE_LENGTH) return { ok: false, motivo: 'curto' };
  if (clean.length > TRANSFER_CODE_LENGTH) return { ok: false, motivo: 'longo' };
  return { ok: true, code: clean };
}

/**
 * Mensagem para o que a pessoa digitou errado (formato), antes de ir ao servidor.
 * @param {{motivo: string, letras?: string[]}} result Resultado de normalizeTransferCode.
 * @returns {string} Mensagem.
 */
export function codeFormatMessage(result) {
  if (result.motivo === 'vazio') return 'Digite o código que aparece no aparelho antigo.';
  if (result.motivo === 'curto') return 'O código tem 8 letras e números. Confira se faltou algum.';
  if (result.motivo === 'longo') return 'O código tem só 8 letras e números. Confira se sobrou algum.';
  const confusing = result.letras?.some((char) => '0O1IL'.includes(char));
  return confusing
    ? 'O código não usa O, 0, I, 1 nem L. Confira as letras no aparelho antigo.'
    : 'O código tem só letras e números. Confira o que foi digitado.';
}

/**
 * Token aleatório do aparelho que gera o código (para trocar, cancelar e ver a situação).
 * @returns {string} 64 letras hexadecimais.
 */
export function generateOwnerToken() {
  return [...crypto.getRandomValues(new Uint8Array(32))].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Tira do código a chave que embaralha e o id que o servidor usa.
 * @param {string} code Código normalizado.
 * @param {{iterations?: number}} [options] Rodadas do PBKDF2 (os testes usam menos).
 * @returns {Promise<{id: string, key: CryptoKey}>} Id (64 hexadecimais) e chave AES-GCM.
 */
export async function deriveTransferKeys(code, { iterations = TRANSFER_PBKDF2_ITERATIONS } = {}) {
  if (!isTransferCode(code)) throw new TransferError('Código inválido.', { motivo: 'invalido' });
  const encoder = new TextEncoder();
  const base = await crypto.subtle.importKey('raw', encoder.encode(code), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(SALT), iterations },
    base,
    512,
  ));
  const key = await crypto.subtle.importKey('raw', bits.slice(0, 32), { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
  const id = [...bits.slice(32)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  return { id, key };
}

/**
 * Bytes em base64url (sem "="). Também usado pela cópia na nuvem (src/cloud-backup.mjs).
 * @param {Uint8Array} bytes Bytes.
 * @returns {string} Texto.
 */
export function toBase64Url(bytes) {
  let binary = '';
  for (let start = 0; start < bytes.length; start += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(start, start + 0x8000));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * base64url em bytes.
 * @param {string} text Texto.
 * @returns {Uint8Array} Bytes.
 */
export function fromBase64Url(text) {
  const base64 = text.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4));
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

/**
 * Passa os bytes por um CompressionStream/DecompressionStream, com limite de tamanho na saída.
 * @param {Uint8Array} bytes Entrada.
 * @param {TransformStream} transform Compactação ou descompactação.
 * @param {number} limit Maior saída aceita.
 * @returns {Promise<Uint8Array>} Saída.
 */
async function pipeBytes(bytes, transform, limit) {
  const reader = new Blob([bytes]).stream().pipeThrough(transform).getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > limit) {
      await reader.cancel();
      throw new TransferError('Os dados recebidos são grandes demais.', { motivo: 'corrompido' });
    }
    chunks.push(value);
  }
  const output = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    output.set(chunk, offset);
    offset += chunk.length;
  }
  return output;
}

/**
 * Tranca dados num envelope: JSON → gzip (quando o navegador tem) → AES-GCM. Usado pela troca de
 * aparelho e pela cópia na nuvem, cada uma com o seu "dado extra" (amarra o envelope ao uso).
 * @param {unknown} data Dados (o backup completo).
 * @param {CryptoKey} key Chave AES-GCM.
 * @param {{additionalData: string, maxChars: number, tooLarge: string, compress?: boolean}} options
 *   additionalData: amarra o envelope ao uso; maxChars: maior envelope aceito; tooLarge: mensagem se passar;
 *   compress: false força sem gzip (navegador antigo; testes).
 * @returns {Promise<string>} Envelope "1g.<iv>.<dados>" (ou "1n." sem gzip).
 */
export async function sealEnvelope(data, key, { additionalData, maxChars, tooLarge, compress = typeof CompressionStream === 'function' }) {
  const json = new TextEncoder().encode(JSON.stringify(data));
  const plain = compress ? await pipeBytes(json, new CompressionStream('gzip'), Number.MAX_SAFE_INTEGER) : json;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const sealed = new Uint8Array(await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(additionalData) },
    key,
    plain,
  ));
  const envelope = `1${compress ? 'g' : 'n'}.${toBase64Url(iv)}.${toBase64Url(sealed)}`;
  if (envelope.length > maxChars) throw new TransferError(tooLarge, { motivo: 'grande-demais' });
  return envelope;
}

/**
 * Abre um envelope (o contrário de sealEnvelope). Erros saem como TransferError com o motivo
 * "corrompido" (chave errada ou dados alterados) ou "navegador" (sem descompactação).
 * @param {string} envelope Envelope.
 * @param {CryptoKey} key Chave AES-GCM.
 * @param {{additionalData: string, valid: (envelope: string) => boolean, wrongKey: string}} options
 *   additionalData: o mesmo do selamento; valid: confere o formato; wrongKey: mensagem para chave errada.
 * @returns {Promise<unknown>} Dados.
 */
export async function openEnvelope(envelope, key, { additionalData, valid, wrongKey }) {
  if (!valid(envelope)) throw new TransferError('Os dados recebidos vieram estragados.', { motivo: 'corrompido' });
  const [format, ivText, sealedText] = envelope.split('.');
  let plain;
  try {
    plain = new Uint8Array(await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: fromBase64Url(ivText), additionalData: new TextEncoder().encode(additionalData) },
      key,
      fromBase64Url(sealedText),
    ));
  } catch {
    // Chave diferente da que trancou, ou dados alterados no caminho.
    throw new TransferError(wrongKey, { motivo: 'corrompido' });
  }
  if (format === '1g') {
    if (typeof DecompressionStream !== 'function') {
      throw new TransferError('Este navegador é antigo demais para receber os dados. Atualize o navegador.', { motivo: 'navegador' });
    }
    try {
      plain = await pipeBytes(plain, new DecompressionStream('gzip'), MAX_OPENED_BYTES);
    } catch (error) {
      if (error instanceof TransferError) throw error;
      throw new TransferError('Os dados recebidos vieram estragados.', { motivo: 'corrompido' });
    }
  }
  try {
    return JSON.parse(new TextDecoder().decode(plain));
  } catch {
    throw new TransferError('Os dados recebidos vieram estragados.', { motivo: 'corrompido' });
  }
}

/**
 * Embaralha os dados para a viagem: JSON → gzip (quando o navegador tem) → AES-GCM.
 * @param {unknown} data Dados (o backup completo).
 * @param {CryptoKey} key Chave de deriveTransferKeys.
 * @param {{compress?: boolean}} [options] compress: false força sem gzip (navegador antigo; testes).
 * @returns {Promise<string>} Envelope "1g.<iv>.<dados>" (ou "1n." sem gzip).
 */
export function sealTransfer(data, key, { compress = typeof CompressionStream === 'function' } = {}) {
  return sealEnvelope(data, key, {
    additionalData: ADDITIONAL_DATA,
    maxChars: MAX_TRANSFER_CHARS,
    tooLarge: 'Seus dados passam do tamanho da troca. Use “Exportar backup” e “Importar backup”.',
    compress,
  });
}

/**
 * Abre o envelope com a chave do código (o contrário de sealTransfer).
 * @param {string} envelope Envelope vindo do servidor.
 * @param {CryptoKey} key Chave de deriveTransferKeys.
 * @returns {Promise<unknown>} Dados.
 */
export function openTransfer(envelope, key) {
  return openEnvelope(envelope, key, {
    additionalData: ADDITIONAL_DATA,
    valid: isEnvelope,
    wrongKey: 'Não deu para abrir os dados com esse código.',
  });
}

/**
 * Cria o cliente das rotas /troca/... do servidor (o mesmo Worker das notificações e dos grupos).
 * @param {{baseUrl: string, fetchImpl?: typeof fetch, timeoutMs?: number}} options Endereço e dependências.
 * @returns {{criar: Function, buscar: Function, situacao: Function, cancelar: Function}} Uma função por rota.
 */
export function createTransferApi({ baseUrl, fetchImpl = globalThis.fetch, timeoutMs = TIMEOUT_MS }) {
  const base = String(baseUrl).replace(/\/+$/, '');

  /**
   * Faz uma chamada; erro do servidor vira TransferError com o motivo dele.
   * @param {string} route Rota (sem /troca/).
   * @param {object} body Corpo.
   * @returns {Promise<object>} Resposta.
   */
  async function call(route, body) {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    let response;
    try {
      response = await fetchImpl(`${base}/troca/${route}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller?.signal,
        credentials: 'omit',
        cache: 'no-store',
      });
    } catch {
      throw new TransferError('Sem conexão com o servidor. Confira a internet e tente de novo.', { motivo: 'rede' });
    } finally {
      if (timer) clearTimeout(timer);
    }
    let data = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }
    if (!response.ok) {
      throw new TransferError(data?.error || 'O servidor não respondeu direito. Tente de novo.', {
        status: response.status,
        motivo: data?.motivo || (response.status >= 500 ? 'indisponivel' : 'invalido'),
        esperar: Number.isFinite(data?.esperar) ? data.esperar : null,
      });
    }
    return data ?? {};
  }

  return {
    criar: (body) => call('criar', body),
    buscar: (body) => call('buscar', body),
    situacao: (body) => call('situacao', body),
    cancelar: (body) => call('cancelar', body),
  };
}

/**
 * "15 minutos" / "1 minuto" / "40 segundos" a partir de segundos.
 * @param {number} seconds Segundos.
 * @returns {string} Tempo por extenso, para "espere X".
 */
export function describeWait(seconds) {
  const value = Math.max(1, Math.ceil(Number(seconds) || 0));
  if (value < 60) return `${value} ${value === 1 ? 'segundo' : 'segundos'}`;
  const minutes = Math.ceil(value / 60);
  return `${minutes} ${minutes === 1 ? 'minuto' : 'minutos'}`;
}

/**
 * Tempo que falta no formato do relógio ("14:05").
 * @param {number} ms Milissegundos (negativo vira 0:00).
 * @returns {string} Minutos e segundos.
 */
export function formatCountdown(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/**
 * Resumo do que vai (ou chega) numa troca, para a pessoa conferir antes de confirmar.
 * @param {object} backup Backup já conferido por validateBackup.
 * @param {{planTitle?: (id: string) => string|null}} [options] Nome do plano pelo id.
 * @returns {string[]} Linhas ("12 favoritos", "Ofensiva de 5 dias"...). Só o que existe.
 */
export function describeTransfer(backup, { planTitle = () => null } = {}) {
  const lines = [];
  const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;
  if (backup.favorites?.length) lines.push(plural(backup.favorites.length, 'favorito', 'favoritos'));
  const marks = Object.keys(backup.highlights ?? {}).length;
  if (marks) lines.push(plural(marks, 'versículo marcado', 'versículos marcados'));
  const notes = Object.keys(backup.notes ?? {}).length;
  if (notes) lines.push(plural(notes, 'anotação', 'anotações'));
  const plans = backup.plans && typeof backup.plans.progress === 'object' ? backup.plans.progress : {};
  const active = backup.plans?.activeId ? planTitle(backup.plans.activeId) : null;
  const planCount = Object.keys(plans ?? {}).length;
  if (active) lines.push(`Plano “${active}”${planCount > 1 ? ` e mais ${planCount - 1}` : ''}`);
  else if (planCount) lines.push(plural(planCount, 'plano de leitura', 'planos de leitura'));
  if (backup.streak?.current > 0) lines.push(`Ofensiva de ${plural(backup.streak.current, 'dia', 'dias')}`);
  const chapters = Object.keys(backup.readingLog?.chapters ?? {}).length;
  if (chapters) lines.push(plural(chapters, 'capítulo lido', 'capítulos lidos'));
  const devotionals = describeDevotionals(backup.devotionals);
  if (devotionals) lines.push(devotionals);
  if (backup.group?.grupo?.nome) lines.push(`Grupo “${backup.group.grupo.nome}”`);
  if (backup.preferences && Object.keys(backup.preferences).some((key) => key !== 'notifyTime')) {
    // Com outra versão da Bíblia escolhida, ela aparece pelo nome (é o que a pessoa mais nota).
    const version = backup.preferences.version && backup.preferences.version !== DEFAULT_VERSION
      ? `, versão ${versionOf(backup.preferences.version).sigla}` : '';
    lines.push(`Tema, tamanho da letra e voz${version}`);
  }
  if (backup.position) lines.push('O ponto onde você parou a leitura');
  return lines;
}
