// Conversa do app com o servidor dos grupos (o mesmo Worker das notificações, rotas /grupos/...).
// Cada função manda um POST com JSON e devolve a resposta do servidor.
// Erros viram GroupApiError com "motivo": o do servidor (apelido-em-uso, sem-acesso...) ou
// "rede" (sem internet ou servidor fora do ar), para a tela escolher a mensagem.

/** Tempo máximo esperando o servidor. */
const TIMEOUT_MS = 12000;

/** Erro de uma chamada ao servidor dos grupos. */
export class GroupApiError extends Error {
  constructor(message, { status = 0, motivo = 'rede' } = {}) {
    super(message);
    this.name = 'GroupApiError';
    this.status = status;
    this.motivo = motivo;
  }
}

/**
 * Endereço do servidor dos grupos válido? (https, ou http só no próprio computador, para testes)
 * @param {unknown} url Endereço do Worker.
 * @returns {boolean} true quando dá para usar.
 */
export function isGroupServer(url) {
  if (typeof url !== 'string' || !url) return false;
  try {
    const parsed = new URL(url);
    const local = parsed.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(parsed.hostname);
    return parsed.protocol === 'https:' || local;
  } catch {
    return false;
  }
}

/**
 * Cria o cliente do servidor dos grupos.
 * @param {{baseUrl: string, fetchImpl?: typeof fetch, timeoutMs?: number}} options Endereço e dependências.
 * @returns {Record<string, (body: object) => Promise<object>>} Uma função por rota.
 */
export function createGroupApi({ baseUrl, fetchImpl = globalThis.fetch, timeoutMs = TIMEOUT_MS }) {
  const base = String(baseUrl).replace(/\/+$/, '');

  /**
   * Faz uma chamada.
   * @param {string} route Rota (sem /grupos/).
   * @param {object} body Corpo.
   * @returns {Promise<object>} Resposta.
   */
  async function call(route, body) {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    let response;
    try {
      response = await fetchImpl(`${base}/grupos/${route}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller?.signal,
        // Nada de cookies: o acesso é só pela chave do membro.
        credentials: 'omit',
        cache: 'no-store',
      });
    } catch {
      throw new GroupApiError('Sem conexão com o servidor do grupo. Confira a internet e tente de novo.');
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
      throw new GroupApiError(data?.error || 'O servidor do grupo não respondeu direito. Tente de novo.', {
        status: response.status,
        motivo: data?.motivo || (response.status >= 500 ? 'indisponivel' : 'invalido'),
      });
    }
    return data ?? {};
  }

  const routes = ['criar', 'convite', 'entrar', 'ver', 'ler', 'amem', 'apelido', 'convites', 'remover', 'sair', 'plano', 'resumo'];
  return Object.fromEntries(routes.map((route) => [route, (body) => call(route, body)]));
}
