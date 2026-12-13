import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const providerUrl = new URL('../src/gemini-provider.mjs', import.meta.url);
const pending = existsSync(providerUrl) ? {} : { todo: 'provedor Gemini ainda não implementado' };
const input = JSON.parse(readFileSync(new URL('./fixtures/provedor-gemini.entrada.json', import.meta.url), 'utf8'));
const expected = JSON.parse(readFileSync(new URL('./fixtures/provedor-gemini.esperado.json', import.meta.url), 'utf8'));
const apiKey = 'chave-ficticia-somente-para-teste';

// Impede que uma implementação que ignore o transporte injetado use fetch real.
globalThis.fetch = async () => { throw new Error('fetch global proibido no teste'); };

async function loadProvider() {
  assert.ok(existsSync(providerUrl), 'módulo do provedor ainda não implementado');
  const module = await import(providerUrl);
  assert.equal(typeof module.createGeminiGenerator, 'function');
  return module.createGeminiGenerator;
}

function response(body, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => body };
}

function genericError(error) {
  assert.ok(error instanceof Error);
  assert.ok(!['RATE_LIMIT', 'NOT_CONFIGURED', 'TIMEOUT'].includes(error.code));
  return true;
}

test('envia a passagem ao GenerateContent e reproduz o texto gravado sem expor a chave', pending, async () => {
  // Prepara passagem, resposta gravada e transporte exclusivamente falso.
  const createGeminiGenerator = await loadProvider();
  const calls = [];
  const transport = async (url, options) => {
    calls.push({ url: String(url), options });
    return response(input.response);
  };
  const generate = createGeminiGenerator({ apiKey, transport, timeoutMs: 1000 });

  // Executa a geração sem rede.
  const result = await generate(input.passage, new AbortController().signal);

  // Confere resultado, destino, corpo JSON e chave somente no cabeçalho autorizado.
  assert.equal(result, expected.text);
  assert.equal(calls.length, 1);
  const { url, options } = calls[0];
  const destination = new URL(url);
  assert.equal(destination.protocol, 'https:');
  assert.equal(destination.hostname, 'generativelanguage.googleapis.com');
  // O 2.5 Flash-Lite não atende projetos novos; o app usa o 3.5 Flash-Lite.
  assert.match(destination.pathname, /\/models\/gemini-3\.5-flash-lite:generateContent$/);
  assert.equal(options.method, 'POST');
  const headers = new Headers(options.headers);
  assert.equal(headers.get('x-goog-api-key'), apiKey);
  assert.match(headers.get('content-type') ?? '', /^application\/json\b/i);
  for (const [name, value] of headers) {
    if (name !== 'x-goog-api-key') assert.ok(!value.includes(apiKey));
  }
  assert.ok(!url.includes(apiKey));
  assert.ok(!url.includes(encodeURIComponent(apiKey)));
  assert.ok(!options.body.includes(apiKey));
  const { headers: ignoredHeaders, ...otherOptions } = options;
  assert.ok(!JSON.stringify(otherOptions).includes(apiKey));
  const body = JSON.parse(options.body);
  const serialized = JSON.stringify(body);
  assert.ok(serialized.includes(input.passage.reference));
  assert.ok(serialized.includes(input.passage.text));
});

test('informa RATE_LIMIT quando o serviço simulado responde 429', pending, async () => {
  // Prepara uma resposta de limitação fictícia.
  const createGeminiGenerator = await loadProvider();
  const generate = createGeminiGenerator({ apiKey, transport: async () => response({}, 429), timeoutMs: 1000 });

  // Executa e confere o código de erro contratado.
  await assert.rejects(() => generate(input.passage), (error) => {
    assert.equal(error.code, 'RATE_LIMIT');
    return true;
  });
});

test('informa NOT_CONFIGURED para chave ausente sem chamar o transporte', pending, async () => {
  // Prepara uma configuração sem chave e um transporte que registra chamadas.
  const createGeminiGenerator = await loadProvider();
  let calls = 0;
  const transport = async () => { calls += 1; return response(input.response); };

  // Executa e confere o erro e a ausência de comunicação.
  await assert.rejects(async () => {
    const generate = createGeminiGenerator({ transport, timeoutMs: 1000 });
    await generate(input.passage);
  }, (error) => {
    assert.equal(error.code, 'NOT_CONFIGURED');
    return true;
  });
  assert.equal(calls, 0);
});

test('informa TIMEOUT quando o transporte simulado demora', pending, async () => {
  // Prepara um transporte lento, mas finito, sem comunicação externa.
  const createGeminiGenerator = await loadProvider();
  const transport = () => new Promise((resolve) => {
    setTimeout(() => resolve(response(input.response)), 200);
  });
  const generate = createGeminiGenerator({ apiKey, transport, timeoutMs: 20 });

  // Executa e confere a classificação de tempo esgotado.
  await assert.rejects(() => generate(input.passage), (error) => {
    assert.equal(error.code, 'TIMEOUT');
    return true;
  });
});

test('rejeita falha HTTP e falha do transporte como erros genéricos', pending, async () => {
  // Prepara duas falhas independentes sem acesso a rede.
  const createGeminiGenerator = await loadProvider();
  const transports = [
    async () => response({}, 500),
    async () => { throw new Error('falha fictícia de transporte'); },
  ];

  // Executa e confere que ambas falham sem códigos especiais.
  for (const transport of transports) {
    const generate = createGeminiGenerator({ apiKey, transport, timeoutMs: 1000 });
    await assert.rejects(() => generate(input.passage), genericError);
  }
});

test('rejeita conteúdo vazio ou resposta malformada como erro genérico', pending, async () => {
  // Prepara respostas vazias, estruturalmente inválidas e JSON inválido.
  const createGeminiGenerator = await loadProvider();
  const transports = [
    async () => response({ candidates: [] }),
    async () => response({ candidates: [{ content: { parts: [{ text: '' }] } }] }),
    async () => response({ unexpected: true }),
    async () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('JSON fictício inválido'); } }),
  ];

  // Executa e confere que nenhuma resposta inválida vira texto válido.
  for (const transport of transports) {
    const generate = createGeminiGenerator({ apiKey, transport, timeoutMs: 1000 });
    await assert.rejects(() => generate(input.passage), genericError);
  }
});
