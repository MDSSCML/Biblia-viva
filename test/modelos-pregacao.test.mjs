// Modelos do Gemini da mini pregação (src/sermon-models.mjs) nos dois caminhos: servidor local e Firebase.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  askSermonModels, BASE_THINKING, createModelQueue, PATIENCE_MS, REST_REASONS, restReason, SERMON_MODELS, SERMON_TIMEOUT_MS, sermonTimeout,
} from '../src/sermon-models.mjs';
import { createGeminiGenerator } from '../src/gemini-provider.mjs';
import { createFirebaseStudy } from '../src/study-firebase.mjs';
import { firebaseStudyConfig } from '../src/firebase-config.mjs';

const BASE = 'gemini-3.5-flash-lite';
const planOf = { kind: 'jovens', minutes: 10, part: 0 };
const stepOf = { kind: 'jovens', minutes: 10, part: 1, words: 90 };
const wholeOf = { kind: 'jovens', minutes: 10, part: 1, until: 5, sizes: [90, 90, 90, 90, 90] };
const verse = { reference: 'João 3:16', text: 'Porque Deus amou o mundo.', kind: 'verse' };
const dayQuota = JSON.stringify({ error: { details: [{ violations: [{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier' }] }] } });

test('fila: cada tipo de pedido na sua ordem, e quem falhou descansa conforme o motivo', () => {
  let clock = 0;
  const queue = createModelQueue({ now: () => clock });
  assert.deepEqual(queue.order(planOf), [...SERMON_MODELS.plan]);
  assert.deepEqual(queue.order({ ...planOf, check: true }), [...SERMON_MODELS.check]);
  assert.deepEqual(queue.order(stepOf), [...SERMON_MODELS.text]);
  // Os mesmos modelos nas três listas, e o de sempre em nenhuma: ele é o último recurso.
  assert.deepEqual([...SERMON_MODELS.check].sort(), [...SERMON_MODELS.plan].sort());
  assert.deepEqual([...SERMON_MODELS.text].sort(), [...SERMON_MODELS.plan].sort());
  // Quem confere o plano não é quem o fez.
  assert.notEqual(SERMON_MODELS.check[0], SERMON_MODELS.plan[0]);
  assert.ok(!SERMON_MODELS.plan.includes(BASE) && firebaseStudyConfig.model === BASE);
  const [first, second, third, fourth] = SERMON_MODELS.text;
  queue.rest(first, 'minute');
  queue.rest(second, 'day');
  queue.rest(third, 'missing');
  queue.rest(fourth, 'busy');
  assert.deepEqual(queue.order(stepOf), []);
  // O texto inteiro chama também quem só estava lento ou fora do ar; quem não tem cota, não.
  assert.deepEqual(queue.order(wholeOf), [fourth]);
  clock = 61 * 1000;
  assert.deepEqual(queue.order(stepOf), [first]);
  assert.deepEqual(queue.order(wholeOf), [first, fourth]);
  clock = 61 * 60 * 1000;
  assert.deepEqual(queue.order(stepOf), [first, second, fourth]);
  // Nome que não existe mais não volta.
  clock = 1e12;
  assert.deepEqual(queue.order(stepOf), [first, second, fourth]);
  assert.deepEqual([[429, ''], [429, dayQuota], [404], [400], [403], [503], [undefined]].map(([status, detail]) => restReason(status, detail)), ['minute', 'day', 'missing', 'missing', 'refused', 'busy', 'busy']);
});

/** Pedidos que terminam quando o teste manda, e um relógio que só anda quando o teste manda. */
function stage() {
  const calls = [];
  let next = null;
  let clock = 0;
  return {
    calls,
    now: () => clock,
    call: ({ model, thinking, stop }) => new Promise((resolve, reject) => calls.push({ model, thinking, stop, resolve, fail: (rest) => reject(Object.assign(new Error(`${model} falhou`), rest ? { rest } : {})) })),
    later: (run, ms) => { next = { run, ms }; return () => { next = null; }; },
    /** A paciência acabou. */
    tick() { const { run, ms } = next; next = null; clock += ms; run(); return ms; },
    waiting: () => Boolean(next),
    names: () => calls.map(({ model }) => model),
  };
}
const settle = () => new Promise((resolve) => { setImmediate(resolve); });

test('corrida: quem demora ganha companhia, vale a primeira resposta e os outros param', async () => {
  const [first, second, third] = SERMON_MODELS.plan;
  const at = stage();
  const used = [];
  const queue = createModelQueue();
  const options = { queue, base: BASE, call: at.call, later: at.later, now: at.now, onUsed: (item) => used.push(item) };
  const answer = askSermonModels({ ...options, sermon: planOf });
  assert.deepEqual(at.names(), [first]);
  assert.equal(at.tick(), PATIENCE_MS.plan);
  assert.deepEqual(at.names(), [first, second]);
  // O segundo falha: o terceiro entra na hora, sem esperar, e o primeiro continua correndo.
  at.calls[1].fail('busy');
  await settle();
  assert.deepEqual(at.names(), [first, second, third]);
  at.calls[2].resolve('Do terceiro.');
  assert.equal(await answer, 'Do terceiro.');
  assert.ok(at.calls[0].stop.aborted && !at.waiting());
  assert.deepEqual([used[0].model, used[0].skipped], [third, [{ model: second, reason: 'busy' }, { model: first, reason: 'slow' }]]);
  assert.equal(used[0].seconds, PATIENCE_MS.plan / 1000);
  // Resposta que chega depois não muda nada, e quem ficou para trás descansa.
  at.calls[0].resolve('Tarde.');
  await settle();
  assert.equal(used.length, 1);
  assert.deepEqual(queue.order(planOf), SERMON_MODELS.plan.slice(2));

  // O primeiro responde logo depois de o segundo entrar: o segundo para, mas não fica marcado como lento.
  const next = stage();
  const fresh = createModelQueue();
  const quick = askSermonModels({ ...options, queue: fresh, call: next.call, later: next.later, now: next.now, sermon: planOf });
  next.tick();
  next.calls[0].resolve('Do primeiro.');
  assert.equal(await quick, 'Do primeiro.');
  assert.ok(next.calls[1].stop.aborted);
  assert.deepEqual(used[1].skipped, []);
  assert.deepEqual(fresh.order(planOf), [...SERMON_MODELS.plan]);
});

test('corrida: o tempo de espera cabe no do navegador, e o texto inteiro tem mais tempo', () => {
  const longest = (kind, sermon, models) => (models - 1) * PATIENCE_MS[kind] + sermonTimeout(sermon);
  const all = SERMON_MODELS.plan.length;
  // O texto inteiro não tem o modelo de sempre no fim; os outros pedidos têm.
  for (const total of [longest('plan', planOf, all + 1), longest('check', { ...planOf, check: true }, all + 1), longest('text', stepOf, all + 1), longest('whole', wholeOf, all)]) {
    assert.ok(total < 290000, String(total));
  }
  assert.ok(sermonTimeout(wholeOf) > sermonTimeout(stepOf));
});

test('corrida: o de sempre entra por último, raciocinando mais, e é o erro dele que sobe', async () => {
  const at = stage();
  const seen = [];
  const empty = { order: () => [], rest: () => {} };
  const options = { queue: createModelQueue(), base: BASE, call: at.call, later: at.later, onUsed: (item) => seen.push(item) };
  const answer = askSermonModels({ ...options, sermon: planOf });
  for (const model of SERMON_MODELS.plan) { assert.equal(at.calls.at(-1).model, model); at.calls.at(-1).fail('busy'); await settle(); }
  assert.deepEqual([at.calls.at(-1).model, at.calls.at(-1).thinking], [BASE, BASE_THINKING.plan]);
  at.calls.at(-1).fail('minute');
  // Ninguém respondeu: a janela do servidor sabe o motivo de cada um.
  await assert.rejects(answer, new RegExp(`${BASE} falhou`));
  assert.deepEqual([seen.length, seen[0].model, seen[0].skipped.length], [1, '', SERMON_MODELS.plan.length + 1]);
  assert.ok(['minute', 'day', 'busy', 'slow', 'refused', 'missing'].every((reason) => REST_REASONS[reason]));
  // O texto inteiro não vai para o de sempre: sem modelo melhor, falha logo, e a pregação segue passo a passo.
  await assert.rejects(askSermonModels({ ...options, queue: empty, base: '', sermon: wholeOf }), { rest: 'busy' });
  // Cancelado, ou erro que não é do modelo: para tudo na hora.
  const other = stage();
  const cancelled = askSermonModels({ ...options, queue: createModelQueue(), call: other.call, later: other.later, sermon: stepOf });
  assert.equal(other.tick(), PATIENCE_MS.text);
  other.calls[0].fail();
  await assert.rejects(cancelled, /falhou/);
  assert.ok(other.calls[1].stop.aborted && !other.waiting());
  assert.equal(other.calls.length, 2);
});

/** Transporte de mentira: o número da resposta de cada modelo (200 por padrão). */
function fakeTransport(statuses = {}, detail = '') {
  const calls = [];
  const transport = async (url, options) => {
    const model = /models\/([^:]+):/.exec(url)[1];
    const thinking = JSON.parse(options.body).generationConfig?.thinkingConfig?.thinkingLevel ?? '';
    calls.push(`${model}${thinking ? ` ${thinking}` : ''}`);
    const status = typeof statuses[model] === 'function' ? statuses[model](thinking) : statuses[model] ?? 200;
    return { ok: status === 200, status, text: async () => detail, json: async () => ({ candidates: [{ content: { parts: [{ text: 'pensando', thought: true }, { text: `De ${model}.` }] } }] }) };
  };
  return { calls, transport };
}

test('servidor local: os melhores primeiro, e a volta sozinha ao de sempre quando a cota acaba', async () => {
  const [best] = SERMON_MODELS.plan;
  const log = [];
  const good = fakeTransport();
  const generate = createGeminiGenerator({ apiKey: 'teste', transport: good.transport, onSermonModel: ({ model, sermon }) => log.push([sermon.part, model]) });
  assert.equal(await generate({ ...verse, sermon: planOf }), `De ${best}.`);
  await generate({ ...verse, sermon: stepOf });
  assert.deepEqual(good.calls, [SERMON_MODELS.plan[0], `${SERMON_MODELS.text[0]} MEDIUM`]);
  assert.deepEqual(log, [[0, SERMON_MODELS.plan[0]], [1, SERMON_MODELS.text[0]]]);
  // O estudo do versículo não passa pela fila nem muda de raciocínio.
  await generate(verse);
  assert.equal(good.calls.at(-1), BASE);

  // Cota do dia: tenta cada um uma vez e, no pedido seguinte, vai direto ao de sempre.
  const empty = fakeTransport(Object.fromEntries(SERMON_MODELS.plan.map((model) => [model, 429])), dayQuota);
  const tired = createGeminiGenerator({ apiKey: 'teste', transport: empty.transport });
  assert.equal(await tired({ ...verse, sermon: planOf }), `De ${BASE}.`);
  await tired({ ...verse, sermon: stepOf });
  assert.deepEqual(empty.calls, [...SERMON_MODELS.plan, `${BASE} HIGH`, `${BASE} MEDIUM`]);
  // Nem para o texto inteiro ele chama quem não tem cota, nem põe o de sempre no lugar.
  await assert.rejects(tired({ ...verse, sermon: wholeOf }));
  assert.equal(empty.calls.length, SERMON_MODELS.plan.length + 2);
  // Todos cheios, até o de sempre: sobe o aviso de cota, que a tela sabe esperar.
  const full = fakeTransport(Object.fromEntries([...SERMON_MODELS.plan, BASE].map((model) => [model, 429])));
  await assert.rejects(createGeminiGenerator({ apiKey: 'teste', transport: full.transport })({ ...verse, sermon: planOf }), { code: 'RATE_LIMIT' });
  // O ajuste de raciocínio deixou de existir: o pedido vai sem ele.
  const renamed = fakeTransport({ ...Object.fromEntries(SERMON_MODELS.plan.map((model) => [model, 404])), [BASE]: (thinking) => (thinking ? 400 : 200) });
  assert.equal(await createGeminiGenerator({ apiKey: 'teste', transport: renamed.transport })({ ...verse, sermon: planOf }), `De ${BASE}.`);
  assert.deepEqual(renamed.calls.slice(-2), [`${BASE} HIGH`, BASE]);
});

test('servidor local: modelo lento cede a vez, e cancelar para tudo', async () => {
  const calls = [];
  // O primeiro nunca responde: com o relógio de mentira, o tempo dele acaba logo.
  const realTimeout = globalThis.setTimeout;
  const limits = [];
  globalThis.setTimeout = (fn, ms, ...rest) => { limits.push(ms); return realTimeout(fn, 5, ...rest); };
  try {
    const generate = createGeminiGenerator({
      apiKey: 'teste',
      transport: async (url) => {
        calls.push(url);
        if (calls.length === 1) return new Promise(() => {});
        return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: 'Texto.' }] } }] }) };
      },
    });
    assert.equal(await generate({ ...verse, sermon: planOf }), 'Texto.');
    assert.equal(calls.length, 2);
    // A paciência chama o segundo; o limite de cada pedido é bem maior.
    assert.equal(limits[0], PATIENCE_MS.plan);
    assert.ok(limits.includes(SERMON_TIMEOUT_MS.one));
  } finally {
    globalThis.setTimeout = realTimeout;
  }
  const controller = new AbortController();
  calls.length = 0;
  const pending = createGeminiGenerator({ apiKey: 'teste', transport: (url) => { calls.push(url); return new Promise(() => {}); } })({ ...verse, sermon: planOf }, controller.signal);
  controller.abort();
  await assert.rejects(pending, { code: 'CANCELLED' });
  assert.equal(calls.length, 1);
});

test('Firebase: a mesma fila, com um objeto do SDK por modelo', async () => {
  const calls = [];
  const created = [];
  let errors = {};
  const sdk = {
    initializeApp: () => ({}), initializeAppCheck: () => {}, ReCaptchaEnterpriseProvider: class {}, getAI: () => ({}), GoogleAIBackend: class {},
    getGenerativeModel: (_ai, params, options) => {
      created.push([params.model, params.generationConfig?.thinkingConfig?.thinkingLevel ?? '', options.timeout]);
      return {
        async generateContent(_prompt, { timeout }) {
          calls.push([params.model, timeout]);
          if (errors[params.model]) throw errors[params.model];
          return { response: { text: () => `De ${params.model}.` } };
        },
      };
    },
  };
  const config = { firebase: { apiKey: 'publica', projectId: 'p', appId: '1:2:web:3' }, recaptchaSiteKey: 'site', model: BASE, localhostUses: 'server' };
  const make = () => createFirebaseStudy({ config, loadSdk: async () => sdk, environment: {}, logger: { error() {} } });
  const aiError = (status, errorDetails) => Object.assign(new Error('interno'), { code: 'fetch-error', customErrorData: { status, errorDetails } });
  const study = make();
  assert.deepEqual(await study({ ...verse, sermon: planOf }), { study: `De ${SERMON_MODELS.plan[0]}.` });
  await study({ ...verse, sermon: stepOf });
  await study({ ...verse, sermon: { ...stepOf, part: 2, previous: 'x' } });
  assert.deepEqual(calls.map(([model]) => model), [SERMON_MODELS.plan[0], SERMON_MODELS.text[0], SERMON_MODELS.text[0]]);
  assert.equal(created.length, 2);
  assert.ok(calls.every(([, timeout]) => timeout === SERMON_TIMEOUT_MS.one));
  await study({ ...verse, sermon: wholeOf });
  assert.deepEqual(calls.at(-1), [SERMON_MODELS.text[0], SERMON_TIMEOUT_MS.whole]);
  // O estudo e a pergunta continuam no modelo de sempre, com o tempo de sempre.
  await study(verse);
  await study.ask({ reference: 'João 3', text: '1 a', question: 'Quem?' });
  assert.deepEqual(calls.slice(-2), [[BASE, 45000], [BASE, 45000]]);

  // Cota do dia num, erro noutro, recusa no terceiro e nome antigo no quarto: responde o de sempre, com mais raciocínio.
  const [first, second, third, fourth] = SERMON_MODELS.plan;
  errors = { [first]: aiError(429, [{ violations: [{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier' }] }]), [second]: aiError(503), [third]: aiError(403), [fourth]: aiError(404) };
  calls.length = 0;
  created.length = 0;
  const tired = make();
  assert.deepEqual(await tired({ ...verse, sermon: planOf }), { study: `De ${BASE}.` });
  assert.deepEqual(calls.map(([model]) => model), [first, second, third, fourth, BASE]);
  assert.deepEqual(created.at(-1), [BASE, 'HIGH', SERMON_TIMEOUT_MS.one]);
  await tired({ ...verse, sermon: stepOf });
  assert.equal(calls.length, 6);
  // O texto inteiro só insiste com quem estava fora do ar, e não chama o de sempre.
  await assert.rejects(tired({ ...verse, sermon: wholeOf }));
  assert.deepEqual(calls.slice(6).map(([model]) => model), [second]);
  // Todos recusados: sobe a mensagem que a pessoa entende.
  errors[BASE] = aiError(403);
  await assert.rejects(make()({ ...verse, sermon: planOf }), /verificação de segurança/);
});
