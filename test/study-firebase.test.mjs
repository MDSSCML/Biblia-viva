import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  createFirebaseStudy,
  FIREBASE_SDK_VERSION,
  isFirebaseStudyConfigured,
  selectStudyMode,
} from '../src/study-firebase.mjs';
import { buildStudyPrompt } from '../src/study-prompt.mjs';
import { firebaseStudyConfig } from '../src/firebase-config.mjs';

// Impede que qualquer caminho do módulo use a rede de verdade durante os testes.
globalThis.fetch = async () => { throw new Error('fetch global proibido no teste'); };

const passage = { reference: 'João 3:16', text: 'Porque Deus amou o mundo.' };

/**
 * Configuração completa e fictícia, no mesmo formato do firebase-config.mjs.
 * @param {object} overrides Campos a substituir.
 * @returns {object} Configuração de teste.
 */
function configFor(overrides = {}) {
  return {
    firebase: { apiKey: 'chave-publica-ficticia', projectId: 'projeto-teste', appId: '1:123:web:abc' },
    recaptchaSiteKey: 'site-key-ficticia',
    model: 'gemini-3.5-flash-lite',
    localhostUses: 'server',
    ...overrides,
  };
}

/**
 * Cria um SDK falso que registra a ordem das chamadas e responde com o texto pedido.
 * @param {{text?: string, error?: unknown, loadFailures?: number}} options Comportamento simulado.
 * @returns {{loadSdk: Function, calls: Array<object>, loads: () => number}} SDK falso e registros.
 */
function fakeSdk({ text = 'Estudo fictício.', error = null, loadFailures = 0 } = {}) {
  const calls = [];
  let loads = 0;
  class ReCaptchaEnterpriseProvider { constructor(siteKey) { this.siteKey = siteKey; } }
  class GoogleAIBackend {}
  const sdk = {
    initializeApp: (options, name) => {
      const app = { name };
      calls.push({ type: 'initializeApp', options, name, app });
      return app;
    },
    initializeAppCheck: (app, options) => { calls.push({ type: 'initializeAppCheck', app, options }); },
    ReCaptchaEnterpriseProvider,
    getAI: (app, options) => { calls.push({ type: 'getAI', app, options }); return { app }; },
    getGenerativeModel: (ai, params, requestOptions) => {
      calls.push({ type: 'getGenerativeModel', ai, params, requestOptions });
      return {
        async generateContent(prompt, options) {
          calls.push({ type: 'generateContent', prompt, options });
          if (error) throw error;
          return { response: { text: () => text } };
        },
      };
    },
    GoogleAIBackend,
  };
  return {
    calls,
    loads: () => loads,
    loadSdk: async () => {
      loads += 1;
      if (loads <= loadFailures) throw new Error('CDN fictício indisponível');
      return sdk;
    },
  };
}

/**
 * Registro falso para conferir o que o dono do site veria no console.
 * @returns {{error: Function, entries: Array<unknown[]>}} Registro e entradas capturadas.
 */
function fakeLogger() {
  const entries = [];
  return { entries, error: (...args) => entries.push(args) };
}

test('reconhece o firebase-config.mjs vazio como não configurado', () => {
  // Confere os espaços reservados do arquivo entregue e os campos obrigatórios.
  assert.equal(typeof firebaseStudyConfig.model, 'string');
  assert.equal(isFirebaseStudyConfigured(configFor()), true);
  for (const broken of [
    configFor({ recaptchaSiteKey: '' }),
    configFor({ model: ' ' }),
    configFor({ firebase: { apiKey: 'x', projectId: '', appId: 'y' } }),
    configFor({ firebase: null }),
    null,
  ]) {
    assert.equal(isFirebaseStudyConfigured(broken), false);
  }
});

test('escolhe Firebase no site publicado e o servidor local em localhost', () => {
  // Confere as combinações de configuração e endereço da página.
  const empty = configFor({ firebase: { apiKey: '', projectId: '', appId: '' } });
  assert.equal(selectStudyMode(empty, 'localhost'), 'server');
  assert.equal(selectStudyMode(empty, 'usuario.github.io'), 'unavailable');
  assert.equal(selectStudyMode(empty, undefined), 'unavailable');
  assert.equal(selectStudyMode(configFor(), 'localhost'), 'server');
  assert.equal(selectStudyMode(configFor(), '127.0.0.1'), 'server');
  assert.equal(selectStudyMode(configFor({ localhostUses: 'firebase' }), 'localhost'), 'firebase');
  assert.equal(selectStudyMode(configFor(), 'usuario.github.io'), 'firebase');
});

test('carrega o SDK só no primeiro estudo e reaproveita a mesma inicialização', async () => {
  // Prepara o estudo com SDK falso, sem nenhuma chamada no momento da criação.
  const sdk = fakeSdk();
  const config = configFor();
  const requestStudy = createFirebaseStudy({ config, loadSdk: sdk.loadSdk, environment: { location: { hostname: 'usuario.github.io' } } });
  assert.equal(sdk.loads(), 0);

  // Executa dois estudos seguidos.
  const first = await requestStudy(passage);
  const second = await requestStudy(passage);

  // Confere resultado, carregamento único e ordem: App Check antes do getAI.
  assert.deepEqual(first, { study: 'Estudo fictício.' });
  assert.deepEqual(second, { study: 'Estudo fictício.' });
  assert.equal(sdk.loads(), 1);
  assert.deepEqual(sdk.calls.map(({ type }) => type), [
    'initializeApp', 'initializeAppCheck', 'getAI', 'getGenerativeModel', 'generateContent', 'generateContent',
  ]);
  const [initApp, appCheck, ai, model, generate] = sdk.calls;
  assert.deepEqual(initApp.options, config.firebase);
  assert.equal(initApp.name, 'biblia-viva-estudo');
  assert.equal(appCheck.app, initApp.app);
  assert.equal(ai.app, initApp.app);
  assert.equal(appCheck.options.provider.siteKey, 'site-key-ficticia');
  assert.equal(appCheck.options.isTokenAutoRefreshEnabled, true);
  assert.equal(ai.options.backend.constructor.name, 'GoogleAIBackend');
  assert.deepEqual(model.params, { model: 'gemini-3.5-flash-lite' });
  assert.equal(model.requestOptions.timeout, 45000);
  assert.equal(generate.prompt, buildStudyPrompt(passage));
});

test('envia somente a referência e o texto da passagem', async () => {
  // Prepara uma passagem com campos extras que nunca devem sair do navegador.
  const sdk = fakeSdk();
  const requestStudy = createFirebaseStudy({ config: configFor(), loadSdk: sdk.loadSdk, environment: {} });
  await requestStudy({ ...passage, note: 'anotação pessoal secreta', favorites: ['JHN.3.16'] });

  // Confere o texto enviado ao modelo.
  const { prompt } = sdk.calls.find(({ type }) => type === 'generateContent');
  assert.ok(prompt.includes(passage.reference));
  assert.ok(prompt.includes(passage.text));
  assert.doesNotMatch(prompt, /anotação pessoal secreta|JHN\.3\.16/);
});

test('liga o token de depuração do App Check só em localhost', async () => {
  // Prepara dois ambientes: o computador local e o site publicado.
  const local = { location: { hostname: 'localhost' } };
  const published = { location: { hostname: 'usuario.github.io' } };
  for (const environment of [local, published]) {
    const sdk = fakeSdk();
    await createFirebaseStudy({ config: configFor(), loadSdk: sdk.loadSdk, environment })(passage);
  }

  // Confere que o site publicado depende só do reCAPTCHA.
  assert.equal(local.FIREBASE_APPCHECK_DEBUG_TOKEN, true);
  assert.equal(published.FIREBASE_APPCHECK_DEBUG_TOKEN, undefined);
});

test('recusa o estudo sem configuração e sem carregar o SDK', async () => {
  // Prepara uma configuração vazia, como no arquivo entregue.
  const sdk = fakeSdk();
  const requestStudy = createFirebaseStudy({ config: configFor({ recaptchaSiteKey: '' }), loadSdk: sdk.loadSdk });

  // Executa e confere a mensagem e a ausência de carregamento.
  await assert.rejects(requestStudy(passage), /não está configurado/);
  assert.equal(sdk.loads(), 0);
});

test('traduz falhas do Firebase em mensagens sem detalhes internos', async () => {
  // Prepara falhas no formato do AIError do SDK, com um segredo fictício na mensagem original.
  const secret = 'detalhe-interno-ficticio';
  const aiError = (code, status) => Object.assign(new Error(`${secret} ${code}`), { code, customErrorData: status ? { status } : undefined });
  const cases = [
    [aiError('fetch-error', 429), /Limite de uso/],
    [aiError('fetch-error', 403), /verificação de segurança/],
    [aiError('api-not-enabled'), /não foi ativado no projeto Firebase/],
    [aiError('fetch-error', 500), /^Não foi possível gerar o estudo\.$/],
    [new DOMException('Timeout has expired.', 'AbortError'), /demorou demais/],
  ];

  for (const [error, expected] of cases) {
    const logger = fakeLogger();
    const requestStudy = createFirebaseStudy({ config: configFor(), loadSdk: fakeSdk({ error }).loadSdk, environment: {}, logger });

    // Executa e confere mensagem amigável, sem o segredo, e o registro técnico para o dono do site.
    await assert.rejects(requestStudy(passage), (result) => {
      assert.match(result.message, expected);
      assert.doesNotMatch(result.message, new RegExp(secret));
      return true;
    });
    assert.equal(logger.entries.length, 1);
    assert.equal(logger.entries[0][1], error);
  }
});

test('mantém o cancelamento como AbortError e sem registro de erro', async () => {
  // Prepara um cancelamento antes do envio e outro durante o pedido.
  const logger = fakeLogger();
  const before = new AbortController();
  before.abort();
  const during = new AbortController();
  const sdk = fakeSdk();
  const requestStudy = createFirebaseStudy({ config: configFor(), loadSdk: sdk.loadSdk, environment: {}, logger });
  const slow = createFirebaseStudy({
    config: configFor(),
    environment: {},
    logger,
    loadSdk: async () => ({
      ...(await sdk.loadSdk()),
      getGenerativeModel: () => ({
        generateContent: (_prompt, { signal }) => new Promise((_resolve, reject) => {
          signal.addEventListener('abort', () => reject(new DOMException('Abortado.', 'AbortError')));
        }),
      }),
    }),
  });

  // Executa os dois cenários.
  await assert.rejects(requestStudy(passage, before.signal), { name: 'AbortError' });
  const pending = slow(passage, during.signal);
  setTimeout(() => during.abort(), 5);
  await assert.rejects(pending, { name: 'AbortError' });

  // Confere que cancelar não aparece como falha no console.
  assert.equal(logger.entries.length, 0);
});

test('permite tentar de novo quando o SDK não carrega', async () => {
  // Prepara um CDN que falha na primeira tentativa e funciona na segunda.
  const sdk = fakeSdk({ loadFailures: 1 });
  const requestStudy = createFirebaseStudy({ config: configFor(), loadSdk: sdk.loadSdk, environment: {}, logger: fakeLogger() });

  // Executa as duas tentativas.
  await assert.rejects(requestStudy(passage), /Verifique sua conexão/);
  assert.deepEqual(await requestStudy(passage), { study: 'Estudo fictício.' });

  // Confere as duas cargas e uma única inicialização do Firebase.
  assert.equal(sdk.loads(), 2);
  assert.equal(sdk.calls.filter(({ type }) => type === 'initializeApp').length, 1);
});

test('rejeita resposta vazia como erro', async () => {
  // Prepara uma resposta sem texto e outra cujo texto não pode ser lido.
  const empty = createFirebaseStudy({ config: configFor(), loadSdk: fakeSdk({ text: '  ' }).loadSdk, environment: {}, logger: fakeLogger() });
  const sdk = fakeSdk();
  const blocked = createFirebaseStudy({
    config: configFor(),
    environment: {},
    logger: fakeLogger(),
    loadSdk: async () => ({
      ...(await sdk.loadSdk()),
      getGenerativeModel: () => ({
        generateContent: async () => ({ response: { text: () => { throw new Error('resposta bloqueada'); } } }),
      }),
    }),
  });

  // Executa e confere que nenhuma das duas vira estudo válido.
  await assert.rejects(empty(passage), /não devolveu um estudo/);
  await assert.rejects(blocked(passage), /não devolveu um estudo/);
});

test('usa a mesma versão do SDK nos três módulos do CDN', () => {
  // Confere no código que nenhum módulo aponta para outra versão do Firebase.
  const source = readFileSync(new URL('../src/study-firebase.mjs', import.meta.url), 'utf8');
  assert.match(FIREBASE_SDK_VERSION, /^\d+\.\d+\.\d+$/);
  for (const name of ['firebase-app.js', 'firebase-app-check.js', 'firebase-ai.js']) {
    assert.ok(source.includes(`\${SDK_BASE_URL}/${name}`), name);
  }
  assert.doesNotMatch(source, /gstatic\.com\/firebasejs\/\d/);
});
