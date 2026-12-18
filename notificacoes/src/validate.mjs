/**
 * Validação de tudo o que chega do navegador (nada é confiável por padrão).
 * Funções puras, sem nada da Cloudflare: os testes rodam no Node.
 */

/**
 * Serviços de push conhecidos. O Worker só faz pedidos para esses endereços: impede que alguém
 * use o Worker para chamar um site qualquer (o endpoint vem do navegador).
 * - fcm.googleapis.com: Chrome, Edge no Android, Samsung Internet, Opera.
 * - *.push.services.mozilla.com: Firefox.
 * - web.push.apple.com: Safari e app instalado no iPhone/iPad.
 * - *.notify.windows.com: Edge no Windows.
 */
export const PUSH_HOSTS = Object.freeze([
  /^fcm\.googleapis\.com$/,
  /^(?:[a-z0-9-]+\.)*push\.services\.mozilla\.com$/,
  /^web\.push\.apple\.com$/,
  /^(?:[a-z0-9-]+\.)*notify\.windows\.com$/,
]);

/** Horários possíveis: de 30 em 30 minutos (o agendamento roda nos minutos 00 e 30). */
export const NOTIFY_TIMES = Object.freeze(Array.from({ length: 48 }, (_, index) => {
  const hours = String(Math.floor(index / 2)).padStart(2, '0');
  return `${hours}:${index % 2 ? '30' : '00'}`;
}));

const BASE64URL = /^[A-Za-z0-9_-]+$/;

/**
 * Quantos bytes um texto base64url representa (sem decodificar), ou -1 se não for base64url.
 * @param {unknown} text Texto.
 * @returns {number} Bytes.
 */
export function base64UrlByteLength(text) {
  if (typeof text !== 'string' || text.length === 0 || text.length > 200 || !BASE64URL.test(text)) return -1;
  if (text.length % 4 === 1) return -1;
  return Math.floor((text.length * 3) / 4);
}

/**
 * Horário da lista (de 30 em 30 minutos)?
 * @param {unknown} time Horário "HH:MM".
 * @returns {boolean} true quando vale.
 */
export function isValidTime(time) {
  return typeof time === 'string' && NOTIFY_TIMES.includes(time);
}

/**
 * Fuso horário IANA que o próprio Intl reconhece (ex.: America/Sao_Paulo).
 * @param {unknown} timeZone Fuso.
 * @returns {boolean} true quando vale.
 */
export function isValidTimeZone(timeZone) {
  if (typeof timeZone !== 'string' || timeZone.length === 0 || timeZone.length > 64) return false;
  if (!/^[A-Za-z][A-Za-z0-9_+/-]*$/.test(timeZone)) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
}

/**
 * Endereço de push de um serviço conhecido, em https, sem usuário/senha nem porta.
 * @param {unknown} endpoint Endereço vindo do navegador.
 * @returns {boolean} true quando vale.
 */
export function isAllowedEndpoint(endpoint) {
  if (typeof endpoint !== 'string' || endpoint.length > 600) return false;
  let url;
  try {
    url = new URL(endpoint);
  } catch {
    return false;
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return false;
  return PUSH_HOSTS.some((pattern) => pattern.test(url.hostname));
}

/**
 * Pedido de inscrição: { endpoint, keys: { p256dh, auth }, time, timeZone } (+ expirationTime, ignorado).
 * @param {unknown} body Corpo JSON já lido.
 * @returns {{ok: true, value: {endpoint: string, auth: string, time: string, timeZone: string}}|{ok: false, error: string}} Resultado.
 */
export function parseSubscribe(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { ok: false, error: 'Pedido inválido.' };
  const allowed = ['endpoint', 'keys', 'time', 'timeZone', 'expirationTime'];
  if (Object.keys(body).some((key) => !allowed.includes(key))) return { ok: false, error: 'Pedido inválido.' };
  if (!isAllowedEndpoint(body.endpoint)) return { ok: false, error: 'Serviço de notificação não reconhecido.' };
  const keys = body.keys;
  if (!keys || typeof keys !== 'object' || Array.isArray(keys)) return { ok: false, error: 'Chaves inválidas.' };
  // p256dh: ponto público de 65 bytes; auth: segredo de 16 bytes (padrão das notificações da web).
  if (base64UrlByteLength(keys.p256dh) !== 65 || base64UrlByteLength(keys.auth) !== 16) {
    return { ok: false, error: 'Chaves inválidas.' };
  }
  if (!isValidTime(body.time)) return { ok: false, error: 'Horário inválido.' };
  if (!isValidTimeZone(body.timeZone)) return { ok: false, error: 'Fuso horário inválido.' };
  return { ok: true, value: { endpoint: body.endpoint, auth: keys.auth, time: body.time, timeZone: body.timeZone } };
}

/**
 * Pedido de cancelamento: { endpoint, auth }. O "auth" prova que quem cancela é o próprio aparelho.
 * @param {unknown} body Corpo JSON já lido.
 * @returns {{ok: true, value: {endpoint: string, auth: string}}|{ok: false, error: string}} Resultado.
 */
export function parseCancel(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { ok: false, error: 'Pedido inválido.' };
  if (Object.keys(body).some((key) => !['endpoint', 'auth'].includes(key))) return { ok: false, error: 'Pedido inválido.' };
  if (!isAllowedEndpoint(body.endpoint) || base64UrlByteLength(body.auth) !== 16) {
    return { ok: false, error: 'Pedido inválido.' };
  }
  return { ok: true, value: { endpoint: body.endpoint, auth: body.auth } };
}
