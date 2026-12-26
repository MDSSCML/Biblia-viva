import { buildPassagePrompt } from './sermon-prompt.mjs';
import { buildAskPrompt } from './ask.mjs';
import { askSermonModels, createModelQueue, restReason, sermonTimeout } from './sermon-models.mjs';

// Versão fixa do SDK no CDN do Firebase. Os três módulos precisam ser da MESMA versão,
// porque o firebase-ai.js e o firebase-app-check.js importam o firebase-app.js desta pasta.
export const FIREBASE_SDK_VERSION = '13.5.0';
const SDK_BASE_URL = `https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}`;

// Mesmo limite do servidor local: depois disso o pedido é cancelado e a pessoa pode tentar de novo.
const STUDY_TIMEOUT_MS = 45000;

// Nome próprio para a instância do Firebase, para não colidir com outro uso futuro do SDK.
const FIREBASE_APP_NAME = 'biblia-viva-estudo';

const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

/** Erro com mensagem já pronta para a pessoa usuária (sem detalhes internos). */
class StudyError extends Error {}

// Mensagens que mudam entre o estudo e "Pergunte sobre o capítulo".
const STUDY_MESSAGES = {
  timeout: 'O estudo demorou demais. Tente novamente.',
  generic: 'Não foi possível gerar o estudo.',
  empty: 'O serviço não devolveu um estudo. Tente novamente.',
  notConfigured: 'O estudo por IA não está configurado neste site.',
};
const ASK_MESSAGES = {
  timeout: 'A resposta demorou demais. Tente novamente.',
  generic: 'Não foi possível responder agora.',
  empty: 'O serviço não devolveu uma resposta. Tente novamente.',
  notConfigured: 'As perguntas com IA não estão configuradas neste site.',
};

/**
 * Indica se o endereço é o computador local.
 * @param {string|undefined} hostname Nome do host da página.
 * @returns {boolean} Verdadeiro para localhost e loopback.
 */
export function isLocalHostname(hostname) {
  return LOCAL_HOSTNAMES.has(String(hostname ?? '').toLowerCase());
}

/**
 * Confere se o firebase-config.mjs já foi preenchido com os campos obrigatórios.
 * @param {object} config Configuração exportada por firebase-config.mjs.
 * @returns {boolean} Verdadeiro quando o Firebase pode ser usado.
 */
export function isFirebaseStudyConfigured(config) {
  const filled = (value) => typeof value === 'string' && value.trim() !== '';
  const firebase = config?.firebase;
  return Boolean(firebase && typeof firebase === 'object')
    && ['apiKey', 'projectId', 'appId'].every((field) => filled(firebase[field]))
    && filled(config.recaptchaSiteKey)
    && filled(config.model);
}

/**
 * Decide qual caminho o estudo por IA usa nesta página.
 * - 'firebase': Firebase AI Logic direto do navegador (GitHub Pages e outros hosts estáticos);
 * - 'server': servidor Node local com o .env (só existe em localhost);
 * - 'unavailable': site publicado sem o Firebase configurado.
 * @param {object} config Configuração exportada por firebase-config.mjs.
 * @param {string|undefined} hostname Nome do host da página.
 * @returns {'firebase'|'server'|'unavailable'} Caminho escolhido.
 */
export function selectStudyMode(config, hostname) {
  const local = isLocalHostname(hostname);
  if (!isFirebaseStudyConfigured(config)) {
    return local ? 'server' : 'unavailable';
  }
  if (local && config.localhostUses !== 'firebase') {
    return 'server';
  }
  return 'firebase';
}

/**
 * Baixa os três módulos do SDK do CDN do Firebase. Só é chamada quando alguém gera um estudo,
 * então quem apenas lê a Bíblia não carrega o Firebase nem o reCAPTCHA.
 * @returns {Promise<object>} Funções e classes do SDK usadas pelo estudo.
 */
export async function loadFirebaseSdk() {
  const [appModule, appCheckModule, aiModule] = await Promise.all([
    import(`${SDK_BASE_URL}/firebase-app.js`),
    import(`${SDK_BASE_URL}/firebase-app-check.js`),
    import(`${SDK_BASE_URL}/firebase-ai.js`),
  ]);
  return {
    initializeApp: appModule.initializeApp,
    initializeAppCheck: appCheckModule.initializeAppCheck,
    ReCaptchaEnterpriseProvider: appCheckModule.ReCaptchaEnterpriseProvider,
    getAI: aiModule.getAI,
    getGenerativeModel: aiModule.getGenerativeModel,
    GoogleAIBackend: aiModule.GoogleAIBackend,
  };
}

/** Um sinal só, que avisa quando qualquer um dos dois avisar (AbortSignal.any ainda não existe em todo navegador). */
function anySignal(first, second) {
  if (!first || !second) return first ?? second;
  const controller = new AbortController();
  for (const source of [first, second]) {
    if (source.aborted) controller.abort();
    else source.addEventListener('abort', () => controller.abort(), { once: true });
  }
  return controller.signal;
}

/**
 * Cria o erro de cancelamento no formato que a interface já reconhece.
 * @returns {DOMException} Erro com nome AbortError.
 */
function abortError() {
  return new DOMException('Estudo cancelado.', 'AbortError');
}

/**
 * Converte falhas do SDK em mensagens para a pessoa usuária, sem expor detalhes internos.
 * @param {unknown} error Falha original.
 * @param {AbortSignal|undefined} signal Sinal de cancelamento da interface.
 * @param {object} [messages] Textos do estudo (padrão) ou da pergunta.
 * @returns {Error} Erro com mensagem amigável, ou AbortError quando a pessoa cancelou.
 */
function toStudyError(error, signal, messages = STUDY_MESSAGES) {
  if (signal?.aborted) {
    return abortError();
  }
  // Sem cancelamento da pessoa, um AbortError do SDK significa tempo esgotado.
  if (error?.name === 'AbortError') {
    return new StudyError(messages.timeout);
  }
  const status = error?.customErrorData?.status;
  if (status === 429) {
    return new StudyError('Limite de uso atingido. Tente novamente mais tarde.');
  }
  if (error?.code === 'api-not-enabled') {
    return new StudyError('O estudo por IA ainda não foi ativado no projeto Firebase deste site.');
  }
  if (status === 401 || status === 403) {
    return new StudyError('O pedido foi recusado pela verificação de segurança do site. Atualize a página e tente novamente.');
  }
  return new StudyError(messages.generic);
}

/**
 * Cria a função de estudo pelo Firebase AI Logic. A chave do Gemini nunca chega ao navegador:
 * o Firebase a usa do lado do Google, e o App Check (reCAPTCHA Enterprise) confirma que o
 * pedido veio deste site.
 * @param {object} options Dependências, substituíveis nos testes.
 * @param {object} options.config Configuração exportada por firebase-config.mjs.
 * @param {() => Promise<object>} [options.loadSdk] Carregador do SDK.
 * @param {object} [options.environment] Objeto global (window/self) da página.
 * @param {{error: Function}} [options.logger] Registro técnico para o dono do site.
 * @param {number} [options.timeoutMs] Tempo máximo de cada pedido.
 * @param {ReturnType<typeof createModelQueue>} [options.queue] Fila de modelos da mini pregação.
 * @returns {(passage: {reference: string, text: string}, signal?: AbortSignal) => Promise<{study: string}>}
 */
export function createFirebaseStudy({
  config,
  loadSdk = loadFirebaseSdk,
  environment = globalThis,
  logger = console,
  timeoutMs = STUDY_TIMEOUT_MS,
  queue = createModelQueue(),
}) {
  let modelPromise = null;
  // Um objeto do SDK por modelo e nível de raciocínio, criado na primeira vez.
  const models = new Map();

  // Inicializa o Firebase uma única vez, no primeiro estudo.
  async function initialize() {
    let sdk;
    try {
      sdk = await loadSdk();
    } catch (error) {
      // Sem internet ou CDN bloqueado: libera uma nova tentativa no próximo clique.
      modelPromise = null;
      logger.error('[study] Não foi possível carregar o SDK do Firebase.', error);
      throw new StudyError('Não foi possível carregar o serviço de estudo. Verifique sua conexão e tente novamente.');
    }
    // No computador local o reCAPTCHA não vale (localhost não deve estar nos domínios da chave);
    // o App Check usa um token de depuração, que precisa ser cadastrado no console do Firebase.
    if (isLocalHostname(environment.location?.hostname)) {
      environment.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
    }
    const app = sdk.initializeApp(config.firebase, FIREBASE_APP_NAME);
    sdk.initializeAppCheck(app, {
      provider: new sdk.ReCaptchaEnterpriseProvider(config.recaptchaSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
    const ai = sdk.getAI(app, { backend: new sdk.GoogleAIBackend() });
    return {
      /** Modelo de sempre (sem parâmetros), ou outro, com o tempo da pregação. */
      get({ model = config.model, thinking = '', timeout = timeoutMs } = {}) {
        const key = `${model} ${thinking} ${timeout}`;
        if (!models.has(key)) {
          models.set(key, sdk.getGenerativeModel(ai, {
            model, ...(thinking ? { generationConfig: { thinkingConfig: { thinkingLevel: thinking } } } : {}),
          }, { timeout }));
        }
        return models.get(key);
      },
    };
  }

  /**
   * Núcleo comum: envia um pedido pronto ao modelo e devolve o texto da resposta.
   * @param {string} prompt Pedido montado (estudo ou pergunta).
   * @param {AbortSignal|undefined} signal Cancelamento.
   * @param {object} messages Textos de erro do estudo ou da pergunta.
   * @param {{model?: string, thinking?: string, timeout?: number, stop?: AbortSignal}} [choice] Modelo da pregação; sem ele, o de sempre. stop: outro modelo já respondeu.
   * @returns {Promise<string>} Texto devolvido pela IA.
   */
  async function generate(prompt, signal, messages, choice = {}) {
    if (!isFirebaseStudyConfigured(config)) {
      throw new StudyError(messages.notConfigured);
    }
    if (signal?.aborted) {
      throw abortError();
    }
    let result;
    try {
      if (!modelPromise) {
        modelPromise = initialize();
      }
      const sdkModels = await modelPromise;
      if (signal?.aborted) {
        throw abortError();
      }
      const { stop, ...own } = choice;
      const send = (thinking) => sdkModels.get({ ...own, thinking }).generateContent(prompt, { signal: anySignal(signal, stop), timeout: choice.timeout ?? timeoutMs });
      try {
        result = await send(choice.thinking);
      } catch (error) {
        // Se um dia o Google mudar o nome do ajuste de raciocínio, o pedido vai sem ele em vez de falhar.
        if (!choice.thinking || error?.customErrorData?.status !== 400) throw error;
        result = await send('');
      }
    } catch (error) {
      // Mensagens já preparadas (como a de falha ao carregar o SDK) seguem como estão.
      if (error instanceof StudyError) {
        throw error;
      }
      if (!signal?.aborted && !choice.stop?.aborted) {
        // O dono do site vê o motivo técnico no console do navegador (F12).
        logger.error('[study] Falha no pedido à IA pelo Firebase.', error);
      }
      const friendly = toStudyError(error, signal, messages);
      // Motivo para a fila de modelos da pregação tentar o próximo. Cancelado, ou sem a IA ativada, não adianta.
      if (friendly instanceof StudyError && error?.code !== 'api-not-enabled') {
        // Sem cancelamento da pessoa, um AbortError do SDK significa tempo esgotado.
        friendly.rest = error?.name === 'AbortError' ? 'slow'
          : restReason(error?.customErrorData?.status, JSON.stringify(error?.customErrorData?.errorDetails ?? ''));
      }
      throw friendly;
    }

    let text = '';
    try {
      text = result?.response?.text?.() ?? '';
    } catch (error) {
      // Resposta bloqueada ou sem texto: o SDK pode lançar erro ao ler o texto.
      logger.error('[study] O Firebase devolveu uma resposta sem texto.', error);
    }
    if (typeof text !== 'string' || !text.trim()) {
      throw Object.assign(new StudyError(messages.empty), { rest: 'busy' });
    }
    return text.trim();
  }

  // Estudo da passagem: só a referência e o texto entram no pedido; anotações e favoritos ficam de fora.
  // Num versículo (kind 'verse'), entra também o trecho ao redor, e buildStudyPrompt usa o pedido
  // "versículo a fundo", com as passagens ligadas (referências cruzadas) quando houver.
  // Com o campo sermon, o pedido é o de uma parte da mini pregação (src/sermon-prompt.mjs).
  // A pregação põe antes os modelos melhores do nível gratuito (src/sermon-models.mjs).
  const requestStudy = async ({ reference, text, kind, context, links, wiki, note, version, sermon }, signal) => {
    const prompt = buildPassagePrompt({
      reference, text, kind, context, links, wiki, note, version, ...(sermon ? { sermon } : {}),
    });
    if (!sermon) return { study: await generate(prompt, signal, STUDY_MESSAGES) };
    const timeout = Math.max(timeoutMs, sermonTimeout(sermon));
    return {
      study: await askSermonModels({
        // O texto inteiro de uma vez é só para os modelos melhores.
        queue, sermon, base: sermon.until ? '' : config.model,
        call: ({ model, thinking, stop }) => generate(prompt, signal, STUDY_MESSAGES, { model, thinking, timeout, stop }),
      }),
    };
  };

  // "Pergunte sobre o capítulo": mesmo modelo e mesma verificação do App Check, sem iniciar o
  // Firebase de novo. Vai só o capítulo aberto, a pergunta e as duas últimas perguntas.
  requestStudy.ask = async ({ reference, text, question, history = [], version }, signal) => ({
    answer: await generate(buildAskPrompt({ reference, text, question, history, version }), signal, ASK_MESSAGES),
  });

  return requestStudy;
}
