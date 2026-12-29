// Cópia na nuvem: código de recuperação, chaves, tranca dos dados, junção de dois aparelhos e a
// conversa com o servidor. Sem tela e sem armazenamento (o app.mjs cuida disso); usa só a Web Crypto
// e a compactação do navegador, que também existem no Node (os testes rodam este arquivo de verdade).
// A parte da chave de acesso (WebAuthn) fica em src/cloud-passkey.mjs.
//
// Caminho dos dados:
//   proteger:  chave de acesso (PRF) ou código → segredo de 32 bytes → HKDF → endereço + cadeado
//   copiar:    backup completo → JSON → gzip → AES-GCM (cadeado) → envelope → servidor (por cima)
//   recuperar: mesma chave ou mesmo código → mesmo endereço e cadeado → busca → abre → confere → aplica
// O segredo, o código e o cadeado nunca saem do aparelho. O servidor recebe o endereço (e guarda só o
// hash dele) e o envelope trancado: não consegue ler nada.
import { COPY_MAX_CHARS, isCopyEnvelope } from './cloud-rules.mjs';
import { TransferError, openEnvelope, sealEnvelope } from './device-transfer.mjs';
import { mergeDevotionals } from './devotionals.mjs';
import { TRANSFER_ALPHABET } from './transfer-rules.mjs';

/** Chave do navegador com o estado da proteção (endereço, versão, quando copiou...). */
export const CLOUD_STORAGE_KEY = 'biblia-viva:copia';

/** Chave do IndexedDB (banco "biblia-viva") com o cadeado, guardado sem poder ser copiado. */
export const CLOUD_KEY_DB_KEY = 'copia-cadeado';

/** Chave do navegador com a data em que a pessoa tocou "Agora não" no aviso da cópia. */
export const CLOUD_CARD_KEY = 'biblia-viva:copia-aviso';

/** Com o app aberto, confere de quanto em quanto tempo se algo mudou e precisa ir para a nuvem. */
export const CLOUD_SYNC_INTERVAL_MS = 10 * 60 * 1000;

/** De quanto em quanto tempo, no máximo, o app pergunta se o outro aparelho mudou a cópia. */
export const CLOUD_CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;

/** Depois de "Agora não", o aviso para proteger os dados volta só depois deste tempo. */
export const CLOUD_NUDGE_SNOOZE_MS = 30 * 24 * 60 * 60 * 1000;

/** Envelopes até este tamanho vão com "keepalive" (chegam mesmo com o app sendo fechado). */
export const CLOUD_KEEPALIVE_MAX_CHARS = 60_000;

/** Tamanho do código de recuperação: 15 símbolos sorteados (≈ 74 bits) e 1 de conferência. */
export const RECOVERY_CODE_LENGTH = 16;

/** Dado extra do AES-GCM e sal do HKDF: amarram a cópia a este app e a esta versão do formato. */
const ADDITIONAL_DATA = 'biblia-viva:copia:v1';
const HKDF_SALT = 'biblia-viva:copia:v1';

/** Tempo máximo esperando o servidor. */
const TIMEOUT_MS = 20000;

/** Erro da cópia, com o motivo (para a tela escolher a mensagem) e o que o servidor contou. */
export class CloudError extends Error {
  constructor(message, { motivo = 'erro', status = 0, esperar = null, versao = null } = {}) {
    super(message);
    this.name = 'CloudError';
    this.motivo = motivo;
    this.status = status;
    this.esperar = esperar;
    this.versao = versao;
  }
}

/* ===================== Código de recuperação ===================== */

/**
 * Símbolo de conferência do código: soma ponderada módulo 31 (o tamanho do alfabeto, primo).
 * Pega qualquer letra trocada e quase toda troca de lugar entre vizinhas.
 * @param {string} body Os 15 símbolos sorteados.
 * @returns {string} Símbolo de conferência.
 */
function checkSymbol(body) {
  const size = TRANSFER_ALPHABET.length;
  let sum = 0;
  [...body].forEach((char, index) => {
    sum += TRANSFER_ALPHABET.indexOf(char) * (index + 1);
  });
  return TRANSFER_ALPHABET[sum % size];
}

/**
 * Sorteia um código de recuperação com o gerador seguro, sem viés (descarta bytes fora do múltiplo).
 * Usa o mesmo alfabeto da troca de aparelho (sem 0/O, 1/I/L).
 * @param {(array: Uint8Array) => Uint8Array} [randomValues] Gerador (trocável nos testes).
 * @returns {string} Código de 16 símbolos, sem traço.
 */
export function generateRecoveryCode(randomValues = (array) => crypto.getRandomValues(array)) {
  const size = TRANSFER_ALPHABET.length;
  const limit = 256 - (256 % size);
  let body = '';
  while (body.length < RECOVERY_CODE_LENGTH - 1) {
    for (const byte of randomValues(new Uint8Array(32))) {
      if (byte < limit && body.length < RECOVERY_CODE_LENGTH - 1) body += TRANSFER_ALPHABET[byte % size];
    }
  }
  return body + checkSymbol(body);
}

/**
 * Código com traço a cada 4 símbolos ("K7MP-9QX2-ABCD-EFG3").
 * @param {string} code Código sem traço.
 * @returns {string} Código para mostrar.
 */
export function formatRecoveryCode(code) {
  return String(code).match(/.{1,4}/g)?.join('-') ?? '';
}

/**
 * Limpa o que a pessoa digitou e confere o código.
 * @param {unknown} input Texto digitado.
 * @returns {{ok: true, code: string}|{ok: false, motivo: 'vazio'|'curto'|'longo'|'letra'|'conferencia', letras?: string}} Resultado.
 */
export function normalizeRecoveryCode(input) {
  const clean = String(input ?? '').toUpperCase().replace(/[\s.\-–—_]/g, '');
  if (!clean) return { ok: false, motivo: 'vazio' };
  const wrong = [...new Set([...clean].filter((char) => !TRANSFER_ALPHABET.includes(char)))];
  if (wrong.length) return { ok: false, motivo: 'letra', letras: wrong.join(' ') };
  if (clean.length < RECOVERY_CODE_LENGTH) return { ok: false, motivo: 'curto' };
  if (clean.length > RECOVERY_CODE_LENGTH) return { ok: false, motivo: 'longo' };
  if (checkSymbol(clean.slice(0, -1)) !== clean.at(-1)) return { ok: false, motivo: 'conferencia' };
  return { ok: true, code: clean };
}

/**
 * Mensagem para o código digitado errado.
 * @param {{motivo: string, letras?: string}} result Resultado de normalizeRecoveryCode.
 * @returns {string} Mensagem.
 */
export function recoveryCodeMessage(result) {
  if (result.motivo === 'vazio') return 'Digite o código de recuperação.';
  if (result.motivo === 'letra') return `O código não usa ${result.letras}. Confira: ele não tem O, 0, I, 1 nem L.`;
  if (result.motivo === 'curto') return 'Faltam letras: o código tem 16 letras e números.';
  if (result.motivo === 'longo') return 'Sobram letras: o código tem 16 letras e números.';
  return 'Alguma letra está trocada. Confira o código com calma.';
}

/**
 * Segredo de 32 bytes tirado do código (o código já é longo e sorteado: não precisa de PBKDF2).
 * @param {string} code Código normalizado.
 * @returns {Promise<Uint8Array>} Segredo.
 */
export async function secretFromCode(code) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`biblia-viva:copia:codigo:v1:${code}`));
  return new Uint8Array(digest);
}

/* ===================== Chaves e tranca ===================== */

/**
 * Tira do segredo (da chave de acesso ou do código) o endereço da cópia e o material do cadeado.
 * @param {Uint8Array} secret Segredo de 32 bytes.
 * @returns {Promise<{endereco: string, keyBytes: Uint8Array}>} Endereço (64 hexadecimais) e cadeado (32 bytes).
 */
export async function deriveCloudKeys(secret) {
  if (!(secret instanceof Uint8Array) || secret.length < 32) throw new CloudError('Segredo inválido.', { motivo: 'invalido' });
  const encoder = new TextEncoder();
  const base = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits']);
  const derive = async (info) => new Uint8Array(await crypto.subtle.deriveBits(
    { name: 'HKDF', hash: 'SHA-256', salt: encoder.encode(HKDF_SALT), info: encoder.encode(info) },
    base,
    256,
  ));
  const address = await derive('biblia-viva:copia:endereco');
  const keyBytes = await derive('biblia-viva:copia:cadeado');
  return { endereco: [...address].map((byte) => byte.toString(16).padStart(2, '0')).join(''), keyBytes };
}

/**
 * Transforma o material do cadeado numa chave AES-GCM que não pode ser copiada para fora.
 * @param {Uint8Array} keyBytes 32 bytes.
 * @returns {Promise<CryptoKey>} Chave.
 */
export function importCloudKey(keyBytes) {
  return crypto.subtle.importKey('raw', keyBytes, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

/**
 * Tranca o backup para a nuvem: JSON → gzip → AES-GCM.
 * @param {object} backup Backup completo.
 * @param {CryptoKey} key Cadeado.
 * @param {{compress?: boolean}} [options] compress: false força sem gzip (testes).
 * @returns {Promise<string>} Envelope.
 */
export async function sealCloudCopy(backup, key, options = {}) {
  try {
    return await sealEnvelope(backup, key, {
      additionalData: ADDITIONAL_DATA,
      maxChars: COPY_MAX_CHARS,
      tooLarge: 'Seus dados passam do tamanho da cópia na nuvem. Use “Exportar backup” para guardar um arquivo.',
      ...options,
    });
  } catch (error) {
    if (error instanceof TransferError) throw new CloudError(error.message, { motivo: error.motivo });
    throw error;
  }
}

/**
 * Abre a cópia trazida da nuvem (o contrário de sealCloudCopy).
 * @param {string} envelope Envelope.
 * @param {CryptoKey} key Cadeado.
 * @returns {Promise<unknown>} Backup (ainda sem conferir).
 */
export async function openCloudCopy(envelope, key) {
  try {
    return await openEnvelope(envelope, key, {
      additionalData: ADDITIONAL_DATA,
      valid: isCopyEnvelope,
      wrongKey: 'Não deu para abrir a cópia com essa chave.',
    });
  } catch (error) {
    if (error instanceof TransferError) throw new CloudError(error.message, { motivo: error.motivo });
    throw error;
  }
}

/* ===================== Saber se algo mudou ===================== */

/**
 * JSON com as chaves em ordem: o mesmo conteúdo dá sempre o mesmo texto.
 * @param {unknown} value Valor.
 * @returns {string} JSON.
 */
export function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().filter((key) => value[key] !== undefined)
      .map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value ?? null);
}

/**
 * Impressão digital do conteúdo do backup (sem a data de exportação): muda só quando os dados mudam.
 * @param {object} backup Backup.
 * @returns {Promise<string>} SHA-256 em hexadecimal.
 */
export async function copyFingerprint(backup) {
  const { exportedAt: _ignored, ...content } = backup ?? {};
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonicalJson(content)));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Diz se o backup tem algo da pessoa (favorito, anotação, marca, plano, leitura, ofensiva ou grupo).
 * Preferências e a posição de leitura sozinhas não contam.
 * @param {object} backup Backup conferido.
 * @returns {boolean} true se houver dados.
 */
export function hasUserData(backup) {
  if (!backup) return false;
  const count = (value) => (value && typeof value === 'object' ? Object.keys(value).length : 0);
  return (backup.favorites?.length ?? 0) > 0
    || count(backup.notes) > 0
    || count(backup.highlights) > 0
    || count(backup.readingLog?.chapters) > 0
    || count(backup.plans?.progress) > 0
    || count(backup.streak?.history) > 0
    || (backup.streak?.current ?? 0) > 0
    || Boolean(backup.group);
}

/**
 * Quanto a pessoa já tem guardado (para decidir se vale lembrar de proteger).
 * @param {object} backup Backup conferido.
 * @returns {number} Favoritos + anotações + marcas + capítulos lidos.
 */
export function userDataWeight(backup) {
  if (!backup) return 0;
  const count = (value) => (value && typeof value === 'object' ? Object.keys(value).length : 0);
  return (backup.favorites?.length ?? 0) + count(backup.notes) + count(backup.highlights) + count(backup.readingLog?.chapters);
}

/* ===================== Junção de dois aparelhos ===================== */

/**
 * Junta os dados deste aparelho com os da nuvem, quando os dois mudaram desde a última cópia
 * (dois aparelhos com a mesma proteção) ou ao recuperar num aparelho que já tinha dados.
 * Nada some: favoritos, anotações, marcas, capítulos lidos, devocionais e dias da ofensiva somam; no mesmo item,
 * vale o deste aparelho. Duas anotações diferentes no mesmo versículo ficam as duas, uma embaixo da
 * outra (se couberem). Planos: vale o mexido por último. Posição, grupo e preferências: os deste aparelho.
 * Um item apagado num aparelho e mantido no outro volta (sem registro de apagados, não dá para saber).
 * @param {object} local Backup conferido deste aparelho (validateBackup).
 * @param {object} remote Backup conferido da nuvem (validateBackup).
 * @returns {object} Backup conferido com os dois.
 */
export function mergeBackups(local, remote) {
  const favorites = [...local.favorites];
  const favoriteKeys = new Set(favorites.map((item) => item.key));
  for (const item of remote.favorites) {
    if (!favoriteKeys.has(item.key)) favorites.push({ ...item });
  }

  const notes = { ...remote.notes };
  for (const [key, text] of Object.entries(local.notes)) {
    const other = notes[key];
    const joined = other && other !== text && !text.includes(other) && !other.includes(text) ? `${text}\n\n${other}` : null;
    notes[key] = joined && joined.length <= 2000 ? joined : text;
  }

  const merged = {
    favorites,
    notes,
    completedDays: [...new Set([...local.completedDays, ...remote.completedDays])].sort((a, b) => a - b),
    position: local.position ?? remote.position ?? null,
  };

  // Planos: o que foi mexido por último (os dois guardam a hora da última mudança).
  if (local.plans || remote.plans) {
    const localTime = Date.parse(local.plans?.updatedAt ?? '') || 0;
    const remoteTime = Date.parse(remote.plans?.updatedAt ?? '') || 0;
    merged.plans = local.plans && localTime >= remoteTime ? local.plans : remote.plans ?? local.plans;
  }
  if (local.group || remote.group) merged.group = local.group ?? remote.group;
  if (local.highlights || remote.highlights) merged.highlights = { ...(remote.highlights ?? {}), ...(local.highlights ?? {}) };

  // Ofensiva: dias de leitura somados ("lido" ganha de "protegido"); a sequência é a do aparelho
  // que leu por último; o recorde é o maior dos dois.
  if (local.streak && remote.streak) {
    const history = { ...remote.streak.history };
    for (const [day, status] of Object.entries(local.streak.history)) {
      history[day] = history[day] === 'read' || status === 'read' ? 'read' : status;
    }
    const newest = (remote.streak.lastActive ?? '') > (local.streak.lastActive ?? '') ? remote.streak : local.streak;
    merged.streak = { ...newest, history, best: Math.max(local.streak.best, remote.streak.best, newest.current) };
  } else if (local.streak || remote.streak) {
    merged.streak = local.streak ?? remote.streak;
  }

  // Capítulos lidos: todos; no mesmo capítulo, a primeira leitura mais antiga e a última mais nova.
  if (local.readingLog && remote.readingLog) {
    const chapters = { ...remote.readingLog.chapters };
    for (const [key, entry] of Object.entries(local.readingLog.chapters)) {
      const other = chapters[key];
      chapters[key] = other ? {
        first: other.first < entry.first ? other.first : entry.first,
        last: other.last > entry.last ? other.last : entry.last,
        days: Math.max(other.days, entry.days),
      } : entry;
    }
    merged.readingLog = { version: 1, chapters };
  } else if (local.readingLog || remote.readingLog) {
    merged.readingLog = local.readingLog ?? remote.readingLog;
  }

  if (local.devotionals || remote.devotionals) merged.devotionals = mergeDevotionals(local.devotionals, remote.devotionals);
  if (local.preferences || remote.preferences) merged.preferences = { ...(remote.preferences ?? {}), ...(local.preferences ?? {}) };
  return merged;
}

/* ===================== Estado guardado no aparelho ===================== */

/**
 * Estado vazio (sem proteção).
 * @returns {object} Estado.
 */
export function emptyCloudState() {
  return {
    versao: 1,
    metodo: null,
    endereco: null,
    credencial: null,
    codigo: null,
    chave: null,
    base: 0,
    hash: null,
    adotar: false,
    enviadoEm: null,
    conferidoEm: null,
    ativadoEm: null,
    aviso: null,
  };
}

/**
 * Confere o estado guardado (nunca lança erro; o que não confere volta ao vazio).
 * - metodo: 'chave' (chave de acesso) ou 'codigo'; endereco: da cópia; credencial: id da chave de acesso;
 * - codigo: o código de recuperação (para mostrar de novo); chave: o cadeado em base64url, só quando o
 *   IndexedDB não funciona; base: versão da nuvem que este aparelho conhece; hash: impressão digital
 *   do que foi para a nuvem; adotar: depois de trazer a cópia, a próxima impressão vira a base;
 * - enviadoEm/conferidoEm/ativadoEm: datas (ms); aviso: mensagem para mostrar na janela.
 * @param {unknown} raw Valor lido.
 * @returns {object} Estado.
 */
export function normalizeCloudState(raw) {
  const empty = emptyCloudState();
  if (!raw || typeof raw !== 'object' || raw.versao !== 1) return empty;
  const time = (value) => (Number.isSafeInteger(value) && value > 0 ? value : null);
  const text = (value, pattern) => (typeof value === 'string' && pattern.test(value) ? value : null);
  const metodo = raw.metodo === 'chave' || raw.metodo === 'codigo' ? raw.metodo : null;
  const endereco = text(raw.endereco, /^[0-9a-f]{64}$/);
  const aviso = typeof raw.aviso === 'string' && raw.aviso.length <= 300 ? raw.aviso : null;
  if (!metodo || !endereco) return { ...empty, aviso };
  return {
    versao: 1,
    metodo,
    endereco,
    credencial: text(raw.credencial, /^[A-Za-z0-9_-]{8,1400}$/),
    codigo: metodo === 'codigo' ? normalizeRecoveryCode(raw.codigo).code ?? null : null,
    chave: text(raw.chave, /^[A-Za-z0-9_-]{43}$/),
    base: Number.isSafeInteger(raw.base) && raw.base >= 0 ? raw.base : 0,
    hash: text(raw.hash, /^[0-9a-f]{64}$/),
    adotar: raw.adotar === true,
    enviadoEm: time(raw.enviadoEm),
    conferidoEm: time(raw.conferidoEm),
    ativadoEm: time(raw.ativadoEm),
    aviso,
  };
}

/**
 * Diz se está na hora de perguntar à nuvem se o outro aparelho mudou a cópia.
 * @param {object} state Estado.
 * @param {number} now Agora (ms).
 * @returns {boolean} true se sim.
 */
export function shouldCheckRemote(state, now) {
  if (!state?.endereco) return false;
  return !state.conferidoEm || now - state.conferidoEm >= CLOUD_CHECK_INTERVAL_MS || now < state.conferidoEm;
}

/**
 * Decide se manda a cópia agora.
 * @param {{state: object, fingerprint: string, now: number, reason: 'agora'|'saindo'|'relogio'|'internet'}} options
 *   agora: a pessoa pediu ou acabou de proteger (manda mesmo sem mudança); saindo: o app está sendo
 *   fechado (manda se mudou); relogio: conferência de 10 em 10 minutos; internet: a conexão voltou.
 * @returns {boolean} true se deve mandar.
 */
export function shouldSendCopy({ state, fingerprint, now, reason }) {
  if (!state?.endereco) return false;
  if (reason === 'agora') return true;
  if (fingerprint === state.hash) return false;
  // O servidor recusa duas gravações seguidas em menos de 1 minuto; fora isso, manda.
  return !state.enviadoEm || now - state.enviadoEm >= 60 * 1000 || now < state.enviadoEm;
}

/**
 * "agora há pouco", "há 5 minutos", "há 3 horas", "ontem", "há 4 dias", "em 12/03/2026".
 * @param {number|null} time Quando (ms).
 * @param {number} now Agora (ms).
 * @returns {string} Texto.
 */
export function describeCopyAge(time, now) {
  if (!time) return 'ainda não';
  const minutes = Math.floor((now - time) / 60000);
  if (minutes < 2) return 'agora há pouco';
  if (minutes < 60) return `há ${minutes} minutos`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours === 1 ? 'há 1 hora' : `há ${hours} horas`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'ontem';
  if (days < 30) return `há ${days} dias`;
  const date = new Date(time);
  return `em ${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
}

/* ===================== Conversa com o servidor ===================== */

/**
 * Cria o cliente das rotas /copia/... do servidor (o mesmo Worker das notificações e dos grupos).
 * @param {{baseUrl: string, fetchImpl?: typeof fetch, timeoutMs?: number}} options Endereço e dependências.
 * @returns {{estado: Function, buscar: Function, guardar: Function, apagar: Function}} Uma função por rota.
 */
export function createCloudApi({ baseUrl, fetchImpl = globalThis.fetch, timeoutMs = TIMEOUT_MS }) {
  const base = String(baseUrl).replace(/\/+$/, '');

  /**
   * Faz uma chamada; erro do servidor vira CloudError com o motivo dele.
   * @param {string} route Rota (sem /copia/).
   * @param {object} body Corpo.
   * @param {{keepalive?: boolean}} [options] keepalive: o pedido continua mesmo com o app fechando.
   * @returns {Promise<object>} Resposta.
   */
  async function call(route, body, { keepalive = false } = {}) {
    const controller = typeof AbortController === 'function' && !keepalive ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    let response;
    try {
      response = await fetchImpl(`${base}/copia/${route}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller?.signal,
        credentials: 'omit',
        cache: 'no-store',
        ...(keepalive ? { keepalive: true } : {}),
      });
    } catch {
      throw new CloudError('Sem conexão com o servidor. Confira a internet e tente de novo.', { motivo: 'rede' });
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
      throw new CloudError(data?.error || 'O servidor não respondeu direito. Tente de novo.', {
        status: response.status,
        motivo: data?.motivo || (response.status >= 500 ? 'indisponivel' : 'invalido'),
        esperar: Number.isFinite(data?.esperar) ? data.esperar : null,
        versao: Number.isSafeInteger(data?.versao) ? data.versao : null,
      });
    }
    return data ?? {};
  }

  return {
    estado: (body) => call('estado', body),
    buscar: (body) => call('buscar', body),
    guardar: (body, options) => call('guardar', body, options),
    apagar: (body) => call('apagar', body),
  };
}
