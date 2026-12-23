// Cópia na nuvem: a chave de acesso do celular (passkey, WebAuthn) com a extensão PRF.
// A chave de acesso fica no gerenciador de senhas do aparelho (Google, iCloud, Samsung...) e é aberta
// com a digital, o rosto ou o PIN da tela. A extensão PRF devolve um segredo de 32 bytes que só sai
// daquela chave: com ele, src/cloud-backup.mjs tira o endereço da cópia e o cadeado dos dados.
// Não há conta, e-mail nem senha; o servidor nem fica sabendo da chave (não há verificação no servidor:
// quem abre a cópia é o próprio segredo).
//
// Por que um "user.id" fixo: criar de novo neste site substitui a chave antiga no gerenciador, em vez
// de juntar várias chaves "Bíblia Viva" que confundiriam a pessoa na hora de recuperar.
import { CloudError } from './cloud-backup.mjs';
import { fromBase64Url, toBase64Url } from './device-transfer.mjs';

/** Nome que aparece no gerenciador de senhas. */
const RP_NAME = 'Bíblia Viva';

/** Identificador fixo da pessoa na chave (não identifica ninguém: é igual para todo mundo). */
const USER_ID = new TextEncoder().encode('biblia-viva:copia:v1');

/** Quanto tempo o navegador espera a pessoa usar a digital ou o rosto. */
const TIMEOUT_MS = 120000;

/**
 * Sal fixo da extensão PRF: o mesmo sal sempre dá o mesmo segredo para a mesma chave.
 * @returns {Promise<Uint8Array>} 32 bytes.
 */
async function prfSalt() {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('biblia-viva/copia/prf/v1')));
}

/**
 * Diz se dá para oferecer a chave de acesso neste navegador. Sem certeza (navegadores que não contam
 * o que sabem fazer), oferece: se a chave não tiver PRF, o app avisa e oferece o código.
 * @param {{win?: object}} [options] Janela (trocável nos testes).
 * @returns {Promise<{ok: boolean, prf: boolean|null, platform: boolean|null}>}
 *   ok: dá para tentar; prf: o navegador disse que tem PRF (null = não disse); platform: há digital/rosto/PIN no aparelho.
 */
export async function passkeySupport({ win = globalThis } = {}) {
  const PublicKeyCredential = win.PublicKeyCredential;
  if (!PublicKeyCredential || !win.isSecureContext || !win.navigator?.credentials?.create) return { ok: false, prf: false, platform: false };
  let prf = null;
  let platform = null;
  try {
    const capabilities = typeof PublicKeyCredential.getClientCapabilities === 'function'
      ? await PublicKeyCredential.getClientCapabilities()
      : null;
    if (capabilities && 'extension:prf' in capabilities) prf = Boolean(capabilities['extension:prf']);
    if (capabilities && 'userVerifyingPlatformAuthenticator' in capabilities) platform = Boolean(capabilities.userVerifyingPlatformAuthenticator);
  } catch {
    prf = null;
  }
  if (platform === null && typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function') {
    try {
      platform = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    } catch {
      platform = null;
    }
  }
  return { ok: prf !== false, prf, platform };
}

/**
 * Bytes de um resultado do navegador (ArrayBuffer ou visão).
 * @param {unknown} value Valor.
 * @returns {Uint8Array|null} Bytes.
 */
function bytesOf(value) {
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  if (ArrayBuffer.isView(value)) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  return null;
}

/**
 * Erro do navegador em CloudError com mensagem para a pessoa.
 * @param {unknown} error Erro.
 * @returns {CloudError} Erro.
 */
function passkeyError(error) {
  if (error instanceof CloudError) return error;
  const name = error?.name;
  if (name === 'NotAllowedError' || name === 'AbortError') {
    return new CloudError('A chave de acesso não foi usada (cancelada ou o tempo acabou). Tente de novo.', { motivo: 'cancelado' });
  }
  if (name === 'InvalidStateError') {
    return new CloudError('Este aparelho já tem uma chave da Bíblia Viva. Use “Recuperar meus dados”.', { motivo: 'existe' });
  }
  if (name === 'SecurityError') {
    return new CloudError('A chave de acesso só funciona no endereço oficial do app (https).', { motivo: 'inseguro' });
  }
  return new CloudError('Este aparelho não conseguiu usar a chave de acesso. Use o código de recuperação.', { motivo: 'sem-suporte' });
}

/**
 * Pede o segredo PRF de uma chave existente (abre a digital, o rosto ou o PIN).
 * @param {{credentials: CredentialsContainer, salt: Uint8Array, credentialId?: Uint8Array|null}} options
 *   credentialId: só esta chave (logo depois de criar); sem ele, a pessoa escolhe a chave da Bíblia Viva.
 * @returns {Promise<{credencial: string, secret: Uint8Array}>} Id da chave e segredo.
 */
async function evaluatePrf({ credentials, salt, credentialId = null }) {
  const credential = await credentials.get({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      timeout: TIMEOUT_MS,
      userVerification: 'required',
      ...(credentialId ? { allowCredentials: [{ type: 'public-key', id: credentialId }] } : {}),
      extensions: { prf: { eval: { first: salt } } },
    },
  });
  if (!credential) throw new CloudError('A chave de acesso não foi usada. Tente de novo.', { motivo: 'cancelado' });
  const secret = bytesOf(credential.getClientExtensionResults?.()?.prf?.results?.first);
  if (!secret || secret.length < 32) {
    throw new CloudError('Esta chave de acesso não guarda segredo para a cópia. Use o código de recuperação.', { motivo: 'sem-prf' });
  }
  return { credencial: toBase64Url(bytesOf(credential.rawId)), secret: new Uint8Array(secret) };
}

/**
 * Cria a chave de acesso da cópia e devolve o segredo dela.
 * Alguns aparelhos já devolvem o segredo ao criar; os outros pedem a digital de novo (uma segunda vez).
 * Chave criada sem PRF (gerenciador antigo): avisa o navegador que ela não serve (quando ele deixa) e
 * lança "sem-prf", para o app oferecer o código.
 * @param {{credentials?: CredentialsContainer, rpId?: string, win?: object}} [options] Dependências (testes).
 * @returns {Promise<{credencial: string, secret: Uint8Array}>} Id da chave (base64url) e segredo.
 */
export async function createPasskeySecret({ credentials = globalThis.navigator?.credentials, rpId = globalThis.location?.hostname, win = globalThis } = {}) {
  const salt = await prfSalt();
  let credential;
  try {
    credential = await credentials.create({
      publicKey: {
        rp: { name: RP_NAME },
        user: { id: USER_ID, name: 'Bíblia Viva', displayName: 'Cópia dos dados' },
        challenge: crypto.getRandomValues(new Uint8Array(32)),
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { residentKey: 'required', requireResidentKey: true, userVerification: 'required' },
        timeout: TIMEOUT_MS,
        attestation: 'none',
        hints: ['client-device'],
        extensions: { prf: { eval: { first: salt } } },
      },
    });
  } catch (error) {
    throw passkeyError(error);
  }
  if (!credential) throw new CloudError('A chave de acesso não foi criada. Tente de novo.', { motivo: 'cancelado' });
  const rawId = bytesOf(credential.rawId);
  const prf = credential.getClientExtensionResults?.()?.prf;
  if (prf?.enabled === false) {
    // A chave ficou no gerenciador sem servir para nada: pede para o navegador tirar (quando ele deixa).
    try {
      await win.PublicKeyCredential?.signalUnknownCredential?.({ rpId, credentialId: toBase64Url(rawId) });
    } catch {
      // Sem esse recurso: a chave sem uso fica lá, sem atrapalhar.
    }
    throw new CloudError('O gerenciador de senhas deste aparelho não guarda o segredo da cópia. Use o código de recuperação.', { motivo: 'sem-prf' });
  }
  const now = bytesOf(prf?.results?.first);
  if (now && now.length >= 32) return { credencial: toBase64Url(rawId), secret: new Uint8Array(now) };
  try {
    return await evaluatePrf({ credentials, salt, credentialId: rawId });
  } catch (error) {
    throw passkeyError(error);
  }
}

/**
 * Pede o segredo da chave de acesso já criada (recuperar, ou reabrir neste aparelho).
 * @param {{credentials?: CredentialsContainer, credencial?: string|null}} [options]
 *   credencial: id guardado neste aparelho (sem ele, a pessoa escolhe a chave da Bíblia Viva).
 * @returns {Promise<{credencial: string, secret: Uint8Array}>} Id da chave e segredo.
 */
export async function getPasskeySecret({ credentials = globalThis.navigator?.credentials, credencial = null } = {}) {
  try {
    return await evaluatePrf({ credentials, salt: await prfSalt(), credentialId: credencial ? fromBase64Url(credencial) : null });
  } catch (error) {
    throw passkeyError(error);
  }
}
