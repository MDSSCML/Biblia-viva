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

/** Parte secreta "d" de uma chave P-256 em base64url: sempre 43 caracteres. */
const PRIVATE_D = /^[A-Za-z0-9_-]{43}$/;
/** Chave pública P-256 não comprimida em base64url: sempre 87 caracteres. */
const PUBLIC_KEY = /^[A-Za-z0-9_-]{87}$/;
/**
 * Mensagens de erro: NUNCA incluem o texto do segredo (os registros ficam no painel da Cloudflare).
 * Por isso o JSON.parse fica dentro de try/catch: a mensagem original dele pode mostrar um pedaço do texto.
 */
export const VAPID_ERRORS = Object.freeze({
  missingPrivate: 'Falta a chave VAPID privada. Rode "npx wrangler secret put VAPID_PRIVATE_JWK" e cole a chave privada.',
  badPrivate: 'Chave VAPID privada ilegível. Rode "npx wrangler secret put VAPID_PRIVATE_JWK" e cole de novo: a linha {"kty":"EC",...} inteira ou só o valor de "d" (43 caracteres).',
  badPublic: 'Chave VAPID pública inválida no wrangler.toml (VAPID_PUBLIC_KEY): deve ter 87 caracteres e começar com B.',
  mismatch: 'A chave VAPID privada não é par da pública (VAPID_PUBLIC_KEY). Use as duas geradas juntas.',
});

/**
 * Tira do segredo a parte que importa ("d"), aceitando os jeitos comuns de colar:
 * - a linha inteira {"kty":"EC","crv":"P-256","d":"...","x":"...","y":"..."};
 * - a mesma linha sem o { do começo ou o } do fim (aconteceu ao colar no terminal);
 * - entre aspas simples (como no .dev.vars);
 * - só o valor de "d" (43 caracteres), com ou sem aspas.
 * @param {unknown} secret Valor do segredo VAPID_PRIVATE_JWK (texto) ou um objeto JWK.
 * @returns {string|null} O "d" em base64url, ou null se não der para ler.
 */
export function readPrivateD(secret) {
  if (secret && typeof secret === 'object') return PRIVATE_D.test(secret.d ?? '') ? secret.d : null;
  if (typeof secret !== 'string') return null;
  // Tira espaços, quebras de linha e aspas em volta.
  let text = secret.trim().replace(/^'([\s\S]*)'$/, '$1').trim();
  const bare = text.replace(/^"([^"]*)"$/, '$1');
  if (PRIVATE_D.test(bare)) return bare;
  // Linha JSON, completando o { ou o } que faltar.
  if (!text.startsWith('{')) text = `{${text}`;
  if (!text.endsWith('}')) text = `${text}}`;
  let jwk;
  try {
    jwk = JSON.parse(text);
  } catch {
    return null;
  }
  return jwk && typeof jwk.d === 'string' && PRIVATE_D.test(jwk.d) ? jwk.d : null;
}

/**
 * Lê as chaves VAPID: a privada (segredo) e a pública (wrangler.toml).
 * O x e o y da chave saem da pública; depois assina e confere um texto de teste para ter certeza
 * de que as duas são do mesmo par (senão os serviços de push recusariam tudo, sem erro claro).
 * @param {{privateJwk: unknown, publicKey: string}} keys Segredo VAPID_PRIVATE_JWK e chave pública base64url.
 * @returns {Promise<{privateKey: CryptoKey, publicKey: string}>} Chaves prontas para assinar.
 */
export async function importVapidKeys({ privateJwk, publicKey }) {
  const publicText = typeof publicKey === 'string' ? publicKey.trim() : '';
  if (!PUBLIC_KEY.test(publicText)) throw new Error(VAPID_ERRORS.badPublic);
  const raw = base64UrlDecode(publicText);
  if (raw.length !== 65 || raw[0] !== 4) throw new Error(VAPID_ERRORS.badPublic);
  if (privateJwk === undefined || privateJwk === null || privateJwk === '') throw new Error(VAPID_ERRORS.missingPrivate);
  const d = readPrivateD(privateJwk);
  if (!d) throw new Error(VAPID_ERRORS.badPrivate);

  const curve = { name: 'ECDSA', namedCurve: 'P-256' };
  let privateKey;
  try {
    privateKey = await crypto.subtle.importKey(
      'jwk',
      { kty: 'EC', crv: 'P-256', d, x: base64UrlEncode(raw.slice(1, 33)), y: base64UrlEncode(raw.slice(33)), ext: true },
      curve,
      false,
      ['sign'],
    );
  } catch {
    // Alguns ambientes já recusam aqui quando o "d" não é do mesmo par.
    throw new Error(VAPID_ERRORS.mismatch);
  }
  // Teste do par: assina com a privada e confere com a pública.
  const verifyKey = await crypto.subtle.importKey('raw', raw, curve, false, ['verify']);
  const probe = new TextEncoder().encode('biblia-viva-notificacoes');
  const algorithm = { name: 'ECDSA', hash: 'SHA-256' };
  const signature = await crypto.subtle.sign(algorithm, privateKey, probe);
  if (!(await crypto.subtle.verify(algorithm, verifyKey, signature, probe))) throw new Error(VAPID_ERRORS.mismatch);
  return { privateKey, publicKey: publicText };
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
