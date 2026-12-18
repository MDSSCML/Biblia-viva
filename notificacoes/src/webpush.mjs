/**
 * Envio de notificação pelo padrão da web (Web Push), SEM conteúdo:
 * o aviso só "acorda" o service worker do app, que monta o texto (o versículo do dia) no aparelho.
 * Sem conteúdo não há criptografia da mensagem, só a assinatura VAPID (RFC 8292): pouco
 * processamento, o que cabe no plano gratuito da Cloudflare.
 * Usa só APIs da web (fetch, crypto.subtle): roda no Worker e nos testes do Node.
 */

/** Por quanto tempo o serviço de push guarda o aviso se o celular estiver desligado (2 horas). */
export const PUSH_TTL_SECONDS = 7200;
/** Validade da assinatura VAPID: 1 hora (a Apple aceita no máximo isso; o padrão aceita até 24 h). */
export const VAPID_TTL_SECONDS = 3600;
/** "Assunto" do aviso: um novo substitui o anterior que ainda não foi entregue. */
export const PUSH_TOPIC = 'leitura-diaria';

/**
 * Bytes → base64url (sem "=").
 * @param {Uint8Array|ArrayBuffer} input Bytes.
 * @returns {string} Texto.
 */
export function base64UrlEncode(input) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * base64url → bytes.
 * @param {string} text Texto.
 * @returns {Uint8Array} Bytes.
 */
export function base64UrlDecode(text) {
  const base64 = text.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

/**
 * Lê as chaves VAPID dos segredos do Worker.
 * @param {{privateJwk: string|object, publicKey: string}} keys JWK privada (texto ou objeto) e chave pública base64url.
 * @returns {Promise<{privateKey: CryptoKey, publicKey: string}>} Chaves prontas para assinar.
 */
export async function importVapidKeys({ privateJwk, publicKey }) {
  const jwk = typeof privateJwk === 'string' ? JSON.parse(privateJwk) : privateJwk;
  if (!jwk || jwk.kty !== 'EC' || jwk.crv !== 'P-256' || !jwk.d) throw new Error('Chave VAPID privada inválida.');
  const raw = base64UrlDecode(publicKey);
  // A chave pública precisa ser a mesma da privada (x e y do mesmo ponto).
  if (raw.length !== 65 || raw[0] !== 4 || base64UrlEncode(raw.slice(1, 33)) !== jwk.x || base64UrlEncode(raw.slice(33)) !== jwk.y) {
    throw new Error('A chave VAPID pública não combina com a privada.');
  }
  const privateKey = await crypto.subtle.importKey(
    'jwk',
    { kty: 'EC', crv: 'P-256', d: jwk.d, x: jwk.x, y: jwk.y, ext: true },
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign'],
  );
  return { privateKey, publicKey };
}

/**
 * Token VAPID (JWT ES256) para um serviço de push.
 * @param {{privateKey: CryptoKey, audience: string, subject: string, now?: number}} options aud = origem do serviço; sub = contato (https: ou mailto:).
 * @returns {Promise<string>} JWT.
 */
export async function createVapidJwt({ privateKey, audience, subject, now = Date.now() }) {
  const encoder = new TextEncoder();
  const header = base64UrlEncode(encoder.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const claims = base64UrlEncode(encoder.encode(JSON.stringify({
    aud: audience,
    exp: Math.floor(now / 1000) + VAPID_TTL_SECONDS,
    sub: subject,
  })));
  const unsigned = `${header}.${claims}`;
  // ECDSA do WebCrypto já devolve a assinatura no formato do JWT (r||s, 64 bytes).
  const signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, privateKey, encoder.encode(unsigned));
  return `${unsigned}.${base64UrlEncode(signature)}`;
}

/**
 * Manda um aviso sem conteúdo para uma inscrição.
 * @param {{endpoint: string, vapid: {privateKey: CryptoKey, publicKey: string}, subject: string,
 *   fetchImpl?: typeof fetch, now?: number, jwtCache?: Map<string, string>}} options Opções.
 *   jwtCache: um token por serviço (fcm, apple...) na rodada, em vez de um por pessoa.
 * @returns {Promise<{status: number, gone: boolean, ok: boolean}>} gone: a inscrição não existe mais (404/410).
 */
export async function sendPush({ endpoint, vapid, subject, fetchImpl = fetch, now = Date.now(), jwtCache = new Map() }) {
  const audience = new URL(endpoint).origin;
  if (!jwtCache.has(audience)) {
    jwtCache.set(audience, await createVapidJwt({ privateKey: vapid.privateKey, audience, subject, now }));
  }
  const response = await fetchImpl(endpoint, {
    method: 'POST',
    headers: {
      TTL: String(PUSH_TTL_SECONDS),
      Urgency: 'high',
      Topic: PUSH_TOPIC,
      Authorization: `vapid t=${jwtCache.get(audience)}, k=${vapid.publicKey}`,
    },
    body: new Uint8Array(0),
  });
  return { status: response.status, ok: response.status >= 200 && response.status < 300, gone: response.status === 404 || response.status === 410 };
}
