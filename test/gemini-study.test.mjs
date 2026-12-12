import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

// Contrato provisório, a confirmar antes da implementação:
// - study-handler.mjs exporta createStudyHandler({ generateStudy }); o handler
//   recebe { method, path, body } e devolve { status, body } sem abrir servidor.
// - study-client.mjs exporta requestStudy(dados, fetchFalso) e devolve { study }.
// Ambos devem ser importáveis sem efeitos de rede, servidor ou leitura de .env.
// Os testes deixam de ser TODO automaticamente quando o respectivo arquivo existir.
const backendUrl = new URL('../src/study-handler.mjs', import.meta.url);
const frontendUrl = new URL('../src/study-client.mjs', import.meta.url);
const backendPending = existsSync(backendUrl) ? {} : { todo: 'backend Gemini ainda não implementado; contrato provisório' };
const frontendPending = existsSync(frontendUrl) ? {} : { todo: 'cliente Gemini ainda não implementado; contrato provisório' };
const input = JSON.parse(readFileSync(new URL('./fixtures/estudo-gemini.entrada.json', import.meta.url), 'utf8'));
const expected = JSON.parse(readFileSync(new URL('./fixtures/estudo-gemini.esperado.json', import.meta.url), 'utf8'));

async function loadBackend() {
  assert.ok(existsSync(backendUrl), 'módulo backend ainda não implementado');
  return import(backendUrl);
}

async function loadFrontend() {
  assert.ok(existsSync(frontendUrl), 'módulo frontend ainda não implementado');
  return import(frontendUrl);
}

test('backend reproduz o estudo fornecido pelo Gemini falso', backendPending, async () => {
  // Prepara um provedor isolado e um cenário sintético gravado.
  const { createStudyHandler } = await loadBackend();
  const calls = [];
  const handler = createStudyHandler({ generateStudy: async (data) => {
    calls.push(data);
    return expected.study;
  } });

  // Executa a rota lógica, sem abrir porta nem acessar a rede.
  const result = await handler({ method: 'POST', path: '/api/study', body: input });

  // Confere o resultado gravado e a passagem enviada ao provedor falso.
  assert.deepEqual(result, { status: 200, body: expected });
  assert.deepEqual(calls, [input]);
});

test('backend rejeita entrada ausente ou em branco sem consultar o provedor', backendPending, async () => {
  // Prepara entradas inválidas e um provedor que registra chamadas.
  const { createStudyHandler } = await loadBackend();
  let calls = 0;
  const handler = createStudyHandler({ generateStudy: async () => { calls += 1; return expected.study; } });
  const invalid = [null, {}, { ...input, reference: '  ' }, { ...input, text: '' }, { ...input, text: 42 }];

  // Executa e confere cada rejeição.
  for (const body of invalid) {
    const result = await handler({ method: 'POST', path: '/api/study', body });
    assert.equal(result.status, 400);
    assert.notEqual(result.body?.study, expected.study);
  }
  assert.equal(calls, 0);
});

test('backend rejeita método não permitido sem consultar o provedor', backendPending, async () => {
  // Prepara uma requisição GET e um provedor falso.
  const { createStudyHandler } = await loadBackend();
  let calls = 0;
  const handler = createStudyHandler({ generateStudy: async () => { calls += 1; return expected.study; } });

  // Executa o método não permitido.
  const result = await handler({ method: 'GET', path: '/api/study', body: input });

  // Confere a resposta e a ausência de chamada ao provedor.
  assert.equal(result.status, 405);
  assert.equal(calls, 0);
});

test('backend trata falha do provedor sem expor detalhes sensíveis', backendPending, async () => {
  // Prepara uma falha fictícia que contém um segredo de teste.
  const { createStudyHandler } = await loadBackend();
  const secret = 'segredo-ficticio-nao-divulgar';
  const handler = createStudyHandler({ generateStudy: async () => { throw new Error(secret); } });

  // Executa a solicitação com o provedor indisponível.
  const result = await handler({ method: 'POST', path: '/api/study', body: input });

  // Confere erro de gateway e resposta sem a mensagem interna.
  assert.equal(result.status, 502);
  assert.doesNotMatch(JSON.stringify(result.body), new RegExp(secret));
  assert.notEqual(result.body?.study, expected.study);
});

test('frontend envia a passagem à rota local e reproduz o estudo recebido', frontendPending, async () => {
  // Prepara resposta gravada e transporte falso que nunca usa rede.
  const { requestStudy } = await loadFrontend();
  const calls = [];
  const fakeFetch = async (url, options) => {
    calls.push({ url, options });
    return { ok: true, status: 200, json: async () => expected };
  };

  // Executa a solicitação com o transporte injetado.
  const result = await requestStudy(input, fakeFetch);

  // Confere a resposta, o destino relativo e o corpo enviado.
  assert.deepEqual(result, expected);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, '/api/study');
  assert.equal(calls[0].options.method, 'POST');
  assert.deepEqual(JSON.parse(calls[0].options.body), input);
});

test('frontend informa erro quando a rota local falha sem revelar detalhes internos', frontendPending, async () => {
  // Prepara resposta de erro fictícia com detalhe interno.
  const { requestStudy } = await loadFrontend();
  const secret = 'detalhe-interno-ficticio';
  const fakeFetch = async () => ({
    ok: false, status: 502, json: async () => ({ error: secret }),
  });

  // Executa a solicitação e confere a rejeição segura.
  await assert.rejects(requestStudy(input, fakeFetch), (error) => {
    assert.ok(error instanceof Error);
    assert.doesNotMatch(error.message, new RegExp(secret));
    return true;
  });
});

test('frontend rejeita resposta sem estudo e falha de transporte', frontendPending, async () => {
  // Prepara resposta incompleta e falha de transporte inteiramente falsas.
  const { requestStudy } = await loadFrontend();
  const malformed = async () => ({ ok: true, status: 200, json: async () => ({}) });
  const unavailable = async () => { throw new Error('servidor local indisponível'); };

  // Executa e confere que nenhuma falha é confundida com estudo válido.
  await assert.rejects(requestStudy(input, malformed));
  await assert.rejects(requestStudy(input, unavailable));
});
