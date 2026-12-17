import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ASK_CONSENT_STORAGE_KEY,
  ASK_ENABLED_STORAGE_KEY,
  FIXED_QUESTIONS,
  MAX_HISTORY_ANSWER_LENGTH,
  MAX_HISTORY_TURNS,
  MAX_QUESTION_LENGTH,
  answerToPlainText,
  buildAskHistory,
  buildAskPrompt,
  normalizeQuestion,
  parseAskAnswer,
  pickSuggestions,
  resolveAskEnabled,
  splitReferences,
} from '../src/ask.mjs';
import { createAskHandler } from '../src/study-handler.mjs';
import { checkRequest } from '../src/study-server.mjs';
import { createGeminiGenerator } from '../src/gemini-provider.mjs';
import { requestAnswer } from '../src/study-client.mjs';
import { createFirebaseStudy } from '../src/study-firebase.mjs';

// Nenhum teste usa a rede de verdade.
globalThis.fetch = async () => { throw new Error('fetch global proibido no teste'); };

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/app.mjs', import.meta.url), 'utf8');

// Pedido de exemplo: Jonas 4, só com o capítulo aberto.
const chapter = {
  reference: 'Jonas 4',
  text: '1 Mas isso desagradou profundamente a Jonas, e ele ficou irado.\n2 Ele orou ao SENHOR e disse: “Por favor, SENHOR...”',
};

// Resposta no formato pedido à IA.
const sampleAnswer = `NO TEXTO
Jonas ficou irado porque Deus perdoou Nínive [4:1]. Ele mesmo explica que fugiu por isso [4:2].

CONTEXTO
Nínive era uma grande cidade da Assíria, inimiga de Israel.

SUGESTÕES
- Quem eram os ninivitas?
- Por que a trepadeira?
- O que isso significa hoje?
- Uma quarta sugestão que sobra?`;

test('chave liga/desliga e consentimento: chaves do navegador e padrão ligado', () => {
  assert.equal(ASK_ENABLED_STORAGE_KEY, 'biblia-viva:ask-enabled');
  assert.equal(ASK_CONSENT_STORAGE_KEY, 'biblia-viva:ask-consent');
  assert.equal(resolveAskEnabled(null), true);
  assert.equal(resolveAskEnabled('on'), true);
  assert.equal(resolveAskEnabled('qualquer coisa'), true);
  assert.equal(resolveAskEnabled('off'), false);
});

test('perguntas fixas: as mesmas em todo capítulo', () => {
  assert.deepEqual([...FIXED_QUESTIONS], [
    'Explique este capítulo em poucas palavras',
    'Quem são as pessoas aqui?',
    'O que isso significa hoje?',
  ]);
  assert.ok(Object.isFrozen(FIXED_QUESTIONS));
});

test('pergunta: espaços limpos e tamanho máximo', () => {
  assert.equal(normalizeQuestion('  Por que   ele\nficou bravo?  '), 'Por que ele ficou bravo?');
  assert.equal(normalizeQuestion(''), '');
  assert.equal(normalizeQuestion(null), '');
  assert.equal(normalizeQuestion('a'.repeat(500)).length, MAX_QUESTION_LENGTH);
});

test('histórico: só as duas últimas perguntas, com a resposta resumida', () => {
  const turns = [
    { question: 'Primeira?', answerText: 'Resposta 1' },
    { question: 'Segunda?', answerText: 'Resposta 2' },
    { question: 'Sem resposta (deu erro)', answerText: '' },
    { question: 'Terceira?', answerText: 'x'.repeat(2000) },
  ];
  const history = buildAskHistory(turns);
  assert.equal(history.length, MAX_HISTORY_TURNS);
  assert.deepEqual(history.map((turn) => turn.question), ['Segunda?', 'Terceira?']);
  assert.equal(history[1].answer.length, MAX_HISTORY_ANSWER_LENGTH);
  assert.ok(history[1].answer.endsWith('…'));
  assert.deepEqual(buildAskHistory(null), []);
});

test('pedido guiado: leva só o capítulo aberto, a pergunta e a conversa recente', () => {
  const prompt = buildAskPrompt({ ...chapter, question: 'Por que ele ficou tão bravo?' });
  assert.match(prompt, /Capítulo aberto: Jonas 4\n1 Mas isso desagradou/);
  assert.match(prompt, /Pergunta da pessoa: Por que ele ficou tão bravo\?$/);
  // Regras da IA guiada.
  assert.match(prompt, /Baseie a resposta no capítulo abaixo/);
  assert.match(prompt, /Não invente fatos/);
  assert.match(prompt, /sem escolher um lado/);
  assert.match(prompt, /no máximo 120 palavras/);
  assert.match(prompt, /\[4:2\] ou \[4:1-3\]/);
  assert.match(prompt, /NO TEXTO[\s\S]*CONTEXTO[\s\S]*PARA PENSAR[\s\S]*SUGESTÕES/);
  // Tom natural: sem elogio à pergunta, pergunta simples sem títulos e correção de premissa errada.
  assert.match(prompt, /explicando a um amigo/);
  assert.match(prompt, /nada de "Ótima pergunta"/);
  assert.match(prompt, /Pergunta simples: responda em 2 a 4 frases corridas, sem nenhum título/);
  assert.match(prompt, /Se a pergunta afirmar algo que o texto não diz, corrija com gentileza/);
  assert.doesNotMatch(prompt, /Conversa até aqui/);

  const withHistory = buildAskPrompt({ ...chapter, question: 'E por quê?', history: [{ question: 'Quem é Jonas?', answer: 'Um profeta.' }] });
  assert.match(withHistory, /Conversa até aqui \(use só para entender a pergunta nova\):\nPergunta: Quem é Jonas\?\nResposta: Um profeta\./);
});

test('resposta: seções, versículos citados e até 3 sugestões', () => {
  const answer = parseAskAnswer(sampleAnswer);
  assert.deepEqual(answer.sections.map((section) => section.title), ['No texto', 'Contexto']);
  const [first] = answer.sections[0].paragraphs;
  assert.deepEqual(first, [
    { type: 'text', text: 'Jonas ficou irado porque Deus perdoou Nínive ' },
    { type: 'ref', label: '4:1', chapter: 4, verse: 1, end: null },
    { type: 'text', text: '. Ele mesmo explica que fugiu por isso ' },
    { type: 'ref', label: '4:2', chapter: 4, verse: 2, end: null },
    { type: 'text', text: '.' },
  ]);
  assert.deepEqual(answer.suggestions, ['Quem eram os ninivitas?', 'Por que a trepadeira?', 'O que isso significa hoje?']);
  assert.equal(answerToPlainText(answer), 'No texto: Jonas ficou irado porque Deus perdoou Nínive [4:1]. Ele mesmo explica que fugiu por isso [4:2]. Contexto: Nínive era uma grande cidade da Assíria, inimiga de Israel.');
});

test('resposta fora do formato: Markdown, título na mesma linha, sem títulos', () => {
  const messy = parseAskAnswer('**NO TEXTO:** Ele ficou irado [4:1-3].\n\n## Para pensar\n* Perdoar é difícil.\n\nSugestões:\n1. Quem era Jonas\n2. "Onde fica Nínive?"');
  assert.deepEqual(messy.sections.map((section) => section.title), ['No texto', 'Para pensar']);
  assert.deepEqual(messy.sections[0].paragraphs[0][1], { type: 'ref', label: '4:1-3', chapter: 4, verse: 1, end: 3 });
  assert.equal(messy.sections[1].paragraphs[0][0].text, '• Perdoar é difícil.');
  assert.deepEqual(messy.suggestions, ['Quem era Jonas?', 'Onde fica Nínive?']);

  const plain = parseAskAnswer('Jonas ficou irado porque Deus perdoou a cidade.');
  assert.deepEqual(plain.sections.map((section) => section.title), [null]);
  assert.deepEqual(plain.suggestions, []);
  assert.deepEqual(parseAskAnswer('').sections, []);
});

test('versículos citados: só o formato [capítulo:versículo]; HTML fica como texto', () => {
  assert.deepEqual(splitReferences('Veja [4:2] e [Jonas 1] <b>ok</b>'), [
    { type: 'text', text: 'Veja ' },
    { type: 'ref', label: '4:2', chapter: 4, verse: 2, end: null },
    { type: 'text', text: ' e [Jonas 1] <b>ok</b>' },
  ]);
  // Intervalo invertido vira versículo único.
  assert.equal(splitReferences('[4:5-2]')[0].end, null);
});

test('sugestões na tela: as da IA; sem elas, as fixas sem repetir a pergunta feita', () => {
  assert.deepEqual(pickSuggestions(['Quem eram os ninivitas?'], []), ['Quem eram os ninivitas?']);
  assert.deepEqual(pickSuggestions([], []), [...FIXED_QUESTIONS]);
  assert.deepEqual(pickSuggestions([], ['O que isso significa hoje?']), FIXED_QUESTIONS.slice(0, 2));
  assert.deepEqual(pickSuggestions(['Quem são as pessoas aqui?'], ['quem são as pessoas aqui?']), FIXED_QUESTIONS.filter((q) => q !== 'Quem são as pessoas aqui?'));
});

test('servidor local: /api/ask valida tudo antes de chamar a IA', async () => {
  const calls = [];
  const handler = createAskHandler({ generateAnswer: async (input) => { calls.push(input); return sampleAnswer; } });
  const body = { ...chapter, question: 'Por que ele ficou bravo?', history: [{ question: 'Quem é Jonas?', answer: 'Um profeta.' }] };
  const ok = await handler({ method: 'POST', path: '/api/ask', body });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.answer, sampleAnswer);
  assert.deepEqual(calls[0], body);

  const invalid = [
    { ...body, extra: 'favoritos' },
    { ...body, question: '' },
    { ...body, question: 'a'.repeat(MAX_QUESTION_LENGTH + 1) },
    { ...body, history: [{ question: 'a?', answer: 'b' }, { question: 'c?', answer: 'd' }, { question: 'e?', answer: 'f' }] },
    { ...body, history: [{ question: 'a?', answer: 'b', anotacao: 'x' }] },
    { ...body, history: [{ question: 'a?', answer: 'x'.repeat(MAX_HISTORY_ANSWER_LENGTH + 1) }] },
    { ...body, text: '' },
    null,
  ];
  for (const item of invalid) {
    assert.equal((await handler({ method: 'POST', path: '/api/ask', body: item })).status, 400, JSON.stringify(item)?.slice(0, 80));
  }
  assert.equal(calls.length, 1);
  assert.equal((await handler({ method: 'GET', path: '/api/ask', body })).status, 405);
  assert.equal((await handler({ method: 'POST', path: '/api/outra', body })).status, 404);
});

test('servidor local: erros da IA viram mensagens sem detalhes internos', async () => {
  const fail = (code) => createAskHandler({ generateAnswer: async () => { throw Object.assign(new Error('segredo-interno'), { code }); } });
  const body = { ...chapter, question: 'Por quê?' };
  const cases = [['RATE_LIMIT', 429], ['NOT_CONFIGURED', 503], ['TIMEOUT', 504], [undefined, 502]];
  for (const [code, status] of cases) {
    const result = await fail(code)({ method: 'POST', path: '/api/ask', body });
    assert.equal(result.status, status);
    assert.doesNotMatch(result.body.error, /segredo/);
  }
});

test('servidor local: /api/ask tem as mesmas proteções de origem de /api/study', () => {
  const port = 43123;
  const host = `127.0.0.1:${port}`;
  const request = (overrides = {}) => ({
    method: 'POST', url: '/api/ask', headers: { host, origin: `http://${host}`, 'content-type': 'application/json' }, ...overrides,
  });
  assert.equal(checkRequest(request(), port), 200);
  assert.equal(checkRequest(request({ method: 'GET' }), port), 405);
  assert.equal(checkRequest(request({ headers: { host, origin: 'https://outro.site', 'content-type': 'application/json' } }), port), 403);
  assert.equal(checkRequest(request({ headers: { host, origin: `http://${host}`, 'content-type': 'text/plain' } }), port), 403);
});

test('Gemini no servidor: usa o pedido da pergunta quando pedido', async () => {
  const sent = [];
  const transport = async (url, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: sampleAnswer }] } }] }) };
  };
  const generate = createGeminiGenerator({ apiKey: 'chave-ficticia', transport, timeoutMs: 1000, buildPrompt: buildAskPrompt });
  const input = { ...chapter, question: 'Por quê?', history: [] };
  assert.equal(await generate(input), sampleAnswer);
  assert.equal(sent[0].contents[0].parts[0].text, buildAskPrompt(input));
});

test('cliente local: envia só capítulo, pergunta e histórico para /api/ask', async () => {
  const calls = [];
  const transport = async (url, options) => {
    calls.push({ url, body: JSON.parse(options.body) });
    return { ok: true, json: async () => ({ answer: sampleAnswer }) };
  };
  const input = { ...chapter, question: 'Por quê?', history: [], favoritos: ['não deve ir'] };
  assert.deepEqual(await requestAnswer(input, transport), { answer: sampleAnswer });
  assert.equal(calls[0].url, '/api/ask');
  assert.deepEqual(Object.keys(calls[0].body), ['reference', 'text', 'question', 'history']);

  const failing = async () => ({ ok: false, status: 429 });
  await assert.rejects(requestAnswer(input, failing), /Limite de uso/);
});

test('Firebase: a pergunta reaproveita a mesma inicialização do estudo', async () => {
  let loads = 0;
  const prompts = [];
  const sdk = {
    initializeApp: () => ({}),
    initializeAppCheck: () => {},
    ReCaptchaEnterpriseProvider: class {},
    getAI: () => ({}),
    GoogleAIBackend: class {},
    getGenerativeModel: () => ({
      async generateContent(prompt) {
        prompts.push(prompt);
        return { response: { text: () => sampleAnswer } };
      },
    }),
  };
  const config = {
    firebase: { apiKey: 'publica', projectId: 'p', appId: '1:2:web:3' },
    recaptchaSiteKey: 'site', model: 'gemini-3.5-flash-lite', localhostUses: 'server',
  };
  const requestStudy = createFirebaseStudy({ config, loadSdk: async () => { loads += 1; return sdk; }, environment: {}, logger: { error() {} } });
  const input = { ...chapter, question: 'Por quê?', history: [] };
  assert.deepEqual(await requestStudy.ask(input), { answer: sampleAnswer });
  await requestStudy({ reference: 'Jonas 4', text: chapter.text });
  assert.equal(loads, 1, 'o SDK do Firebase carrega uma vez só');
  assert.equal(prompts[0], buildAskPrompt(input));

  // Mensagens de erro falam de "responder", não de "estudo".
  const failing = createFirebaseStudy({
    config,
    loadSdk: async () => ({ ...sdk, getGenerativeModel: () => ({ async generateContent() { throw Object.assign(new Error('x'), { customErrorData: { status: 500 } }); } }) }),
    environment: {},
    logger: { error() {} },
  });
  await assert.rejects(failing.ask(input), /^Error: Não foi possível responder agora\.$/);
});

test('tela: chave liga/desliga, campo de pergunta e painel com perguntas fixas', () => {
  // Chave acessível, ao lado do "Estudar capítulo com IA".
  assert.match(html, /<button id="ask-switch"[^>]*role="switch"[^>]*aria-checked="true"/);
  assert.match(html, /class="ai-tools"[\s\S]*id="study-chapter"[\s\S]*id="ask-switch"/);
  // Campo fixo embaixo da leitura e painel por cima do texto.
  assert.match(html, /id="ask-dock"[^>]*hidden/);
  assert.match(html, /<dialog id="ask-dialog"[^>]*aria-labelledby="ask-title"/);
  assert.match(html, /<form id="ask-form"[\s\S]*<input id="ask-input"[^>]*maxlength="300"/);
  assert.match(html, /<label class="sr-only" for="ask-input">/);
  // O app usa o módulo, as perguntas fixas, a chave e o consentimento.
  assert.match(app, /from '\.\/ask\.mjs'/);
  assert.match(app, /pickSuggestions\(/);
  assert.match(app, /ASK_ENABLED_STORAGE_KEY/);
  assert.match(app, /ASK_CONSENT_STORAGE_KEY/);
  assert.match(app, /requestFirebaseStudy\.ask\(/);
  assert.match(app, /requestLocalAnswer\(/);
  // Estilos: campo fixo, chave, modo noturno e tamanho do texto.
  assert.match(styles, /\.ask-dock \{[^}]*position: sticky/);
  assert.match(styles, /\.ask-switch\[aria-checked="true"\]/);
  assert.match(styles, /:root\[data-theme="dark"\] \.ask-dock/);
  assert.match(styles, /:root\[data-theme="dark"\] \.ask-switch/);
  assert.match(styles, /\.ask-answer[^{]*\{[^}]*var\(--reading-scale\)/);
});
