import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

// Contrato proposto: módulo importável sem efeitos, com checkRequest puro.
// Enquanto o módulo não existir, os testes ficam pendentes; ao existir,
// passam a exigir a exportação e o comportamento, sem abrir porta.
const serverUrl = new URL('../src/study-server.mjs', import.meta.url);
const pending = existsSync(serverUrl) ? {} : { todo: 'servidor de estudo ainda não implementado' };
const port = 43123;
const host = `127.0.0.1:${port}`;
const origin = `http://${host}`;
const localhost = `localhost:${port}`;
const localhostOrigin = `http://${localhost}`;

async function check(request) {
  const { checkRequest } = await import(serverUrl);
  assert.equal(typeof checkRequest, 'function', 'checkRequest deve ser exportada');
  return checkRequest(request, port);
}

function api(headers = {}) {
  return {
    method: 'POST',
    url: '/api/study',
    headers: { host, origin, 'content-type': 'application/json', ...headers },
  };
}

test('aceita API local JSON com metadados same-origin ou ausentes', pending, async () => {
  // Prepara duas solicitações legítimas.
  const requests = [api(), api({ 'sec-fetch-site': 'same-origin' })];
  // Executa e confere o status numérico.
  for (const request of requests) assert.equal(await check(request), 200);
});

test('aceita API com host e origem 127.0.0.1 correspondentes', pending, async () => {
  // Prepara uma solicitação com host e origem IPv4 correspondentes.
  const request = api({ host, origin });
  // Executa e confere a aceitação.
  assert.equal(await check(request), 200);
});

test('aceita API com host e origem localhost correspondentes', pending, async () => {
  // Prepara uma solicitação com host e origem localhost correspondentes.
  const request = api({ host: localhost, origin: localhostOrigin });
  // Executa e confere a aceitação.
  assert.equal(await check(request), 200);
});

test('rejeita cruzamentos entre localhost e 127.0.0.1 na API', pending, async () => {
  // Prepara as duas combinações com host e origem diferentes.
  const requests = [
    api({ host: localhost, origin }),
    api({ host, origin: localhostOrigin }),
  ];
  // Executa e confere que ambas são rejeitadas.
  for (const request of requests) assert.equal(await check(request), 403, JSON.stringify(request.headers));
});

test('aceita GET estático com host localhost', pending, async () => {
  // Prepara uma solicitação de arquivo público usando localhost.
  const request = { method: 'GET', url: '/', headers: { host: localhost } };
  // Executa e confere a aceitação.
  assert.equal(await check(request), 200);
});

test('aceita apenas arquivos públicos explicitamente conhecidos', pending, async () => {
  // Prepara pontos públicos existentes e arquivos fora da lista.
  const allowed = ['/', '/index.html', '/styles.css', '/src/app.mjs'];
  const denied = ['/inventado.txt', '/README.md', '/src/study-server.mjs', '/.git/config'];
  // Executa e confere que só os públicos são servidos.
  for (const url of allowed) assert.equal(await check({ method: 'GET', url, headers: { host } }), 200, url);
  for (const url of denied) assert.equal(await check({ method: 'GET', url, headers: { host } }), 404, url);
});

test('serve todos os módulos que o navegador importa a partir do app', pending, async () => {
  // Percorre os imports relativos de app.mjs e dos módulos que ele carrega.
  const seen = new Set();
  const queue = ['/src/app.mjs'];
  while (queue.length > 0) {
    const path = queue.shift();
    if (seen.has(path)) continue;
    seen.add(path);
    const source = readFileSync(new URL(`..${path}`, import.meta.url), 'utf8');
    for (const [, specifier] of source.matchAll(/^\s*import\s[^'"]*['"](\.\.?\/[^'"]+)['"]/gm)) {
      queue.push(new URL(specifier, `http://local${path}`).pathname);
    }
  }
  // Confere que cada módulo é servido; sem isso o app não abre pelo servidor local.
  assert.ok(seen.has('/src/study-firebase.mjs') && seen.has('/src/study-prompt.mjs'));
  for (const path of seen) assert.equal(await check({ method: 'GET', url: path, headers: { host } }), 200, path);
});

test('nega .env e tentativas de traversal também codificadas', pending, async () => {
  // Prepara somente nomes de caminho fictícios; não lê arquivo algum.
  const urls = ['/.env', '/.env.local', '/../.env', '/%2e%2e/.env',
    '/src/%2e%2e/%2e%2e/.env', '/..%2f.env', '/%252e%252e%252f.env'];
  // Executa e confere que nenhum caminho é disponibilizado.
  for (const url of urls) assert.equal(await check({ method: 'GET', url, headers: { host } }), 404, url);
});

test('rejeita host ausente, porta errada e DNS rebinding', pending, async () => {
  // Prepara hosts que não são exatamente o loopback autorizado.
  const hosts = [undefined, 'localhost:43124', '127.0.0.1:43124',
    'atacante.example:43123', '127.0.0.1.atacante.example:43123'];
  // Executa e confere a rejeição inclusive nos recursos estáticos.
  for (const badHost of hosts) {
    assert.equal(await check(api({ host: badHost })), 403, String(badHost));
    assert.equal(await check({ method: 'GET', url: '/', headers: { host: badHost } }), 403, String(badHost));
  }
});

test('rejeita origem externa, ausente, nula ou com porta incorreta na API', pending, async () => {
  // Prepara origens que não coincidem exatamente com o servidor.
  const origins = [undefined, 'null', 'https://127.0.0.1:43123', 'http://127.0.0.1:43124',
    'http://localhost:43124',
    'http://atacante.example', 'http://127.0.0.1.atacante.example:43123'];
  // Executa e confere rejeição antes de qualquer processamento.
  for (const badOrigin of origins) assert.equal(await check(api({ origin: badOrigin })), 403, String(badOrigin));
});

test('nega cabeçalhos usados em CSRF mesmo com host e origem válidos', pending, async () => {
  // Prepara conteúdo não JSON e contextos de navegação não same-origin.
  const headers = [
    { 'content-type': undefined }, { 'content-type': 'text/plain' },
    { 'content-type': 'application/x-www-form-urlencoded' },
    { 'content-type': 'multipart/form-data; boundary=falso' },
    { 'sec-fetch-site': 'cross-site' }, { 'sec-fetch-site': 'same-site' },
    { 'sec-fetch-site': 'none' },
  ];
  // Executa e confere recusa 4xx, sem impor código específico não definido.
  for (const value of headers) {
    const status = await check(api(value));
    assert.ok(Number.isInteger(status) && status >= 400 && status < 500, JSON.stringify(value));
  }
});

test('rejeita métodos não permitidos e rotas desconhecidas', pending, async () => {
  // Prepara métodos inválidos e uma rota de API inexistente.
  const requests = [
    [{ ...api(), method: 'GET' }, 405],
    [{ ...api(), method: 'OPTIONS' }, 405],
    [{ method: 'POST', url: '/index.html', headers: { host } }, 405],
    [{ ...api(), url: '/api/inexistente' }, 404],
  ];
  // Executa e confere os códigos previstos.
  for (const [request, expected] of requests) assert.equal(await check(request), expected);
});
