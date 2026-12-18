/**
 * Notificação diária: regras puras (sem tela, sem navegador).
 *
 * Como funciona: o app inscreve o aparelho no servidor de notificações (Cloudflare Worker) com o
 * horário e o fuso; o servidor manda, na hora, um aviso SEM conteúdo; o service worker (sw.js)
 * mostra "Hora da Palavra" com o versículo do dia (data/versiculos-notificacao.json).
 * Quem toca abre o app no versículo (endereço ?versiculo=LIVRO.CAP.VERS).
 */

export const NOTIFY_STORAGE_KEY = 'biblia-viva:notify';
export const NOTIFY_DISMISS_KEY = 'biblia-viva:notify-dismissed';
/** "Agora não" esconde o convite por este tempo. */
export const NOTIFY_SNOOZE_DAYS = 30;
/** De quanto em quanto tempo o app confirma a inscrição com o servidor (ao abrir). */
export const NOTIFY_RESYNC_DAYS = 7;
export const DEFAULT_NOTIFY_TIME = '07:00';
export const FEATURED_NOTIFY_TIMES = Object.freeze(['06:00', '07:00', '12:00', '21:00']);
/** Horários de 30 em 30 minutos: o servidor roda nos minutos 00 e 30 (mesma lista do Worker). */
export const NOTIFY_TIMES = Object.freeze(Array.from({ length: 48 }, (_, index) => {
  const hours = String(Math.floor(index / 2)).padStart(2, '0');
  return `${hours}:${index % 2 ? '30' : '00'}`;
}));
export const NOTIFICATION_TITLE = 'Hora da Palavra';
export const NOTIFICATION_FALLBACK_BODY = 'Um tempo para a Palavra hoje? Toque para abrir a Bíblia Viva.';

/**
 * Horário válido da lista, "HH:MM".
 * @param {unknown} value Valor.
 * @returns {string|null} Horário ou null.
 */
export function normalizeNotifyTime(value) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(typeof value === 'string' ? value.trim() : '');
  if (!match) return null;
  const time = `${String(Number(match[1])).padStart(2, '0')}:${match[2]}`;
  return NOTIFY_TIMES.includes(time) ? time : null;
}

/**
 * "07:00" → "7:00".
 * @param {string} time Horário.
 * @returns {string} Horário para a tela.
 */
export function formatNotifyTime(time) {
  const [hours, minutes] = time.split(':');
  return `${Number(hours)}:${minutes}`;
}

/**
 * base64url → bytes (a chave pública VAPID que o navegador pede em applicationServerKey).
 * @param {string} text Texto base64url.
 * @returns {Uint8Array} Bytes.
 */
export function base64UrlToBytes(text) {
  const base64 = text.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

/**
 * O servidor de notificações está configurado? (endereço https e chave pública de 65 bytes)
 * No servidor local também aceita http://localhost e http://127.0.0.1 (wrangler dev).
 * @param {{workerUrl?: string, vapidPublicKey?: string}} config Configuração.
 * @returns {boolean} true quando dá para usar.
 */
export function isNotifyConfigured(config) {
  if (!config || typeof config.workerUrl !== 'string' || typeof config.vapidPublicKey !== 'string') return false;
  let url;
  try {
    url = new URL(config.workerUrl);
  } catch {
    return false;
  }
  const local = url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname);
  if (url.protocol !== 'https:' && !local) return false;
  try {
    const key = base64UrlToBytes(config.vapidPublicKey);
    return key.length === 65 && key[0] === 4;
  } catch {
    return false;
  }
}

/**
 * O que dá para fazer neste aparelho.
 * @param {{configured: boolean, hasServiceWorker: boolean, hasPushManager: boolean, hasNotification: boolean,
 *   ios: boolean, standalone: boolean, permission: string}} environment Situação do navegador.
 * @returns {'unconfigured'|'ios-install'|'unsupported'|'denied'|'ready'} Estado.
 *   ios-install: iPhone/iPad só recebe notificação com o app instalado na tela inicial.
 */
export function notifySupport({ configured, hasServiceWorker, hasPushManager, hasNotification, ios, standalone, permission }) {
  if (!configured) return 'unconfigured';
  if (ios && !standalone) return 'ios-install';
  if (!hasServiceWorker || !hasPushManager || !hasNotification) return 'unsupported';
  if (permission === 'denied') return 'denied';
  return 'ready';
}

/**
 * Configuração guardada no aparelho.
 * @param {unknown} raw Valor lido (JSON já interpretado).
 * @returns {{enabled: boolean, time: string, endpoint: string|null, syncedAt: string|null}} Configuração.
 */
export function parseNotifySettings(raw) {
  const settings = { enabled: false, time: DEFAULT_NOTIFY_TIME, endpoint: null, syncedAt: null };
  if (!raw || typeof raw !== 'object') return settings;
  const time = normalizeNotifyTime(raw.time);
  if (time) settings.time = time;
  if (typeof raw.endpoint === 'string' && raw.endpoint.startsWith('https://') && raw.endpoint.length <= 600) settings.endpoint = raw.endpoint;
  if (typeof raw.syncedAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.syncedAt)) settings.syncedAt = raw.syncedAt;
  settings.enabled = raw.enabled === true && Boolean(settings.endpoint);
  return settings;
}

/**
 * Precisa confirmar a inscrição com o servidor? (endereço mudou ou faz uma semana)
 * @param {{enabled: boolean, endpoint: string|null, syncedAt: string|null}} settings Configuração.
 * @param {string|null} currentEndpoint Endereço atual do aparelho (null = sem inscrição).
 * @param {string} today Data "AAAA-MM-DD".
 * @returns {boolean} true para reenviar.
 */
export function needsResync(settings, currentEndpoint, today) {
  if (!settings.enabled) return false;
  if (!currentEndpoint || currentEndpoint !== settings.endpoint || !settings.syncedAt) return true;
  const days = (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${settings.syncedAt}T00:00:00Z`)) / 86400000;
  return !(days >= 0 && days < NOTIFY_RESYNC_DAYS);
}

/**
 * Mostrar o convite na tela inicial? Só para quem já leu um capítulo, com a notificação desligada,
 * aparelho pronto, sem "Agora não" nos últimos 30 dias e sem o convite de instalar na tela.
 * @param {{settings: {enabled: boolean}, support: string, dismissedAt?: number|null, now?: number,
 *   hasRead: boolean, installCardVisible: boolean}} situation Situação.
 * @returns {boolean} true para mostrar.
 */
export function shouldOfferNotify({ settings, support, dismissedAt = null, now = Date.now(), hasRead, installCardVisible }) {
  if (settings.enabled || support !== 'ready' || !hasRead || installCardVisible) return false;
  const snoozed = Number.isFinite(dismissedAt) && now - dismissedAt < NOTIFY_SNOOZE_DAYS * 24 * 60 * 60 * 1000;
  return !snoozed;
}

/**
 * Versículo do dia da notificação: o mesmo para todo mundo no mesmo dia (pela data local).
 * O sw.js usa a mesma conta (há teste conferindo).
 * @param {Array<{code: string, reference: string, text: string}>} list Lista (data/versiculos-notificacao.json).
 * @param {Date} date Dia.
 * @returns {{code: string, reference: string, text: string}|null} Versículo.
 */
export function pickDailyVerse(list, date) {
  if (!Array.isArray(list) || list.length === 0) return null;
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return list[((day % list.length) + list.length) % list.length];
}

/**
 * Lê o versículo do endereço ?versiculo=JHN.3.16 (aberto pela notificação).
 * @param {string} search location.search.
 * @returns {{bookId: string, chapter: number, verse: number}|null} Versículo ou null.
 */
export function parseVerseLink(search) {
  let value;
  try {
    value = new URLSearchParams(search).get('versiculo');
  } catch {
    return null;
  }
  const match = /^([1-3A-Z][A-Z0-9]{2})\.(\d{1,3})\.(\d{1,3})$/.exec(value ?? '');
  if (!match) return null;
  const chapter = Number(match[2]);
  const verse = Number(match[3]);
  return chapter > 0 && verse > 0 ? { bookId: match[1], chapter, verse } : null;
}
