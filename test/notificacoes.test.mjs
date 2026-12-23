// Testes do servidor de notificações (notificacoes/, Cloudflare Worker) rodando no Node.
// O mesmo código também foi conferido no workerd com "wrangler dev" (veja notificacoes/README.md).
import assert from 'node:assert/strict';
import test from 'node:test';

import { NOTIFY_TIMES as APP_TIMES } from '../src/notify.mjs';
import worker, { handleRequest, runSchedule, subscriptionKey } from '../notificacoes/src/index.mjs';
import { dueSubscriptions, localSlot } from '../notificacoes/src/schedule.mjs';
import { NOTIFY_TIMES, isAllowedEndpoint, isValidTimeZone, parseCancel, parseSubscribe } from '../notificacoes/src/validate.mjs';
import { VAPID_ERRORS, base64UrlDecode, base64UrlEncode, createVapidJwt, importVapidKeys, readPrivateD, sendPush } from '../notificacoes/src/webpush.mjs';

const ORIGIN = 'https://mdsscml.github.io';
const FCM = 'https://fcm.googleapis.com/fcm/send/';

/** Par de chaves VAPID como o gerador entrega (pública base64url e privada JWK em JSON). */
async function vapidPair() {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
  const publicKey = base64UrlEncode(await crypto.subtle.exportKey('raw', pair.publicKey));
  return { publicKey, privateJwk: JSON.stringify({ kty: 'EC', crv: 'P-256', d: jwk.d, x: jwk.x, y: jwk.y }) };
}

const random = (size) => base64UrlEncode(crypto.getRandomValues(new Uint8Array(size)));
const p256dh = () => base64UrlEncode(new Uint8Array([4, ...crypto.getRandomValues(new Uint8Array(64))]));

/** KV falso com a mesma interface usada pelo Worker. */
function fakeKv() {
  const data = new Map();
  const calls = { put: 0, delete: 0, list: 0, get: 0 };
  return {
    data,
    calls,
    async getWithMetadata(key) {
      calls.get += 1;
      const item = data.get(key);
      return item ? { value: item.value, metadata: item.metadata } : { value: null, metadata: null };
    },
    async put(key, value, { metadata } = {}) {
      calls.put += 1;
      data.set(key, { value, metadata });
    },
    async delete(key) {
      calls.delete += 1;
      data.delete(key);
    },
    async list({ prefix = '', cursor } = {}) {
      calls.list += 1;
      // Páginas de 2 para exercitar o cursor.
      const keys = [...data.keys()].filter((key) => key.startsWith(prefix)).sort();
      const start = cursor ? Number(cursor) : 0;
      const page = keys.slice(start, start + 2).map((name) => ({ name, metadata: data.get(name).metadata }));
      const done = start + 2 >= keys.length;
      return { keys: page, list_complete: done, cursor: done ? undefined : String(start + 2) };
    },
  };
}

async function env(overrides = {}) {
  const keys = await vapidPair();
  return {
    SUBS: fakeKv(),
    ALLOWED_ORIGINS: `${ORIGIN}, http://localhost:4173`,
    VAPID_PUBLIC_KEY: keys.publicKey,
    VAPID_PRIVATE_JWK: keys.privateJwk,
    VAPID_SUBJECT: 'https://mdsscml.github.io/Biblia-viva/',
    ...overrides,
  };
}

function post(path, body, { origin = ORIGIN, type = 'application/json' } = {}) {
  return new Request(`https://w.example${path}`, {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': type },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

function subscription(endpoint = `${FCM}${random(20)}`, extra = {}) {
  return { endpoint, keys: { p256dh: p256dh(), auth: random(16) }, time: '07:00', timeZone: 'America/Sao_Paulo', ...extra };
}

test('servidor e app usam os mesmos horários (de 30 em 30 minutos)', () => {
  assert.deepEqual([...NOTIFY_TIMES], [...APP_TIMES]);
  assert.equal(NOTIFY_TIMES.length, 48);
  assert.equal(NOTIFY_TIMES[0], '00:00');
  assert.equal(NOTIFY_TIMES[15], '07:30');
});

test('só aceita endereços dos serviços de push conhecidos, em https', () => {
  for (const url of [
    'https://fcm.googleapis.com/fcm/send/abc',
    'https://updates.push.services.mozilla.com/wpush/v2/abc',
    'https://web.push.apple.com/QGx',
    'https://wns2-par02p.notify.windows.com/w/?token=abc',
  ]) assert.equal(isAllowedEndpoint(url), true, url);
  for (const url of [
    'http://fcm.googleapis.com/fcm/send/abc',
    'https://fcm.googleapis.com:8443/x',
    'https://user:pass@fcm.googleapis.com/x',
    'https://fcm.googleapis.com.evil.example/x',
    'https://evil.example/fcm.googleapis.com',
    'https://localhost/x',
    'https://169.254.169.254/latest',
    `https://fcm.googleapis.com/${'a'.repeat(700)}`,
    42,
  ]) assert.equal(isAllowedEndpoint(url), false, String(url));
});

test('valida o pedido de inscrição: chaves, horário, fuso e campos extras', () => {
  const good = subscription();
  assert.equal(parseSubscribe(good).ok, true);
  assert.equal(parseSubscribe({ ...good, expirationTime: null }).ok, true);
  assert.equal(parseSubscribe({ ...good, nome: 'x' }).ok, false);
  assert.equal(parseSubscribe({ ...good, time: '07:15' }).ok, false);
  assert.equal(parseSubscribe({ ...good, time: '24:00' }).ok, false);
  assert.equal(parseSubscribe({ ...good, timeZone: 'Marte/Base' }).ok, false);
  assert.equal(parseSubscribe({ ...good, keys: { ...good.keys, auth: random(15) } }).ok, false);
  assert.equal(parseSubscribe({ ...good, keys: { ...good.keys, p256dh: random(64) } }).ok, false);
  assert.equal(parseSubscribe([]).ok, false);
  assert.equal(parseSubscribe(null).ok, false);
  assert.equal(isValidTimeZone('Asia/Kathmandu'), true);
  assert.equal(isValidTimeZone(''), false);
  assert.equal(parseCancel({ endpoint: good.endpoint, auth: good.keys.auth }).ok, true);
  assert.equal(parseCancel({ endpoint: good.endpoint, auth: 'x' }).ok, false);
});

test('acha o horário local de cada fuso, arredondado para :00 ou :30', () => {
  const instant = Date.parse('2026-12-18T10:36:00Z');
  assert.equal(localSlot(instant, 'America/Sao_Paulo'), '07:30');
  assert.equal(localSlot(instant, 'Europe/Lisbon'), '10:30');
  // Nepal é UTC+5:45: 16:21 vira 16:00.
  assert.equal(localSlot(instant, 'Asia/Kathmandu'), '16:00');
  assert.equal(localSlot(Date.parse('2026-12-18T03:00:00Z'), 'America/Sao_Paulo'), '00:00');
  // Fuso estranho (não deveria existir no KV): ninguém fica "na hora".
  assert.equal(localSlot(instant, 'Marte/Base'), null);
});

test('seleciona só quem está na hora, no fuso de cada um', () => {
  const entries = [
    { name: 'a', metadata: { e: 'x', t: '07:30', z: 'America/Sao_Paulo' } },
    { name: 'b', metadata: { e: 'x', t: '07:00', z: 'America/Sao_Paulo' } },
    { name: 'c', metadata: { e: 'x', t: '10:30', z: 'Europe/Lisbon' } },
    { name: 'd', metadata: { e: 'x', t: '07:30', z: 'Marte/Base' } },
    { name: 'e', metadata: null },
  ];
  assert.deepEqual(dueSubscriptions(entries, Date.parse('2026-12-18T10:30:05Z')).map((entry) => entry.name), ['a', 'c']);
});

test('assina o token VAPID (ES256) que os serviços de push conferem', async () => {
  const keys = await vapidPair();
  const vapid = await importVapidKeys(keys);
  const now = Date.parse('2026-12-18T10:30:00Z');
  const jwt = await createVapidJwt({ privateKey: vapid.privateKey, audience: 'https://fcm.googleapis.com', subject: 'https://mdsscml.github.io/Biblia-viva/', now });
  const [header, claims, signature] = jwt.split('.');
  assert.deepEqual(JSON.parse(new TextDecoder().decode(base64UrlDecode(header))), { typ: 'JWT', alg: 'ES256' });
  assert.deepEqual(JSON.parse(new TextDecoder().decode(base64UrlDecode(claims))), {
    aud: 'https://fcm.googleapis.com', exp: now / 1000 + 3600, sub: 'https://mdsscml.github.io/Biblia-viva/',
  });
  const publicKey = await crypto.subtle.importKey('raw', base64UrlDecode(keys.publicKey), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  assert.equal(base64UrlDecode(signature).length, 64);
  assert.equal(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, publicKey, base64UrlDecode(signature), new TextEncoder().encode(`${header}.${claims}`)), true);
});

test('aceita a chave privada colada de vários jeitos', async () => {
  const keys = await vapidPair();
  const { d } = JSON.parse(keys.privateJwk);
  const pasted = [
    keys.privateJwk, // linha inteira
    keys.privateJwk.slice(1), // sem o { do começo (o erro "position 5" do painel)
    keys.privateJwk.slice(0, -1), // sem o } do fim
    keys.privateJwk.slice(1, -1), // sem os dois
    `'${keys.privateJwk}'`, // entre aspas simples, como no .dev.vars
    `  ${keys.privateJwk}\r\n`, // com espaços e quebra de linha
    d, // só o "d" (formato novo do gerador)
    `"${d}"`, // o "d" entre aspas
    `"d":"${d}"`, // só o pedaço do "d"
    JSON.parse(keys.privateJwk), // objeto
  ];
  for (const privateJwk of pasted) {
    assert.equal(readPrivateD(privateJwk), d);
    const vapid = await importVapidKeys({ privateJwk, publicKey: ` ${keys.publicKey} ` });
    assert.equal(vapid.publicKey, keys.publicKey);
  }
});

test('recusa chave errada com mensagem clara e sem mostrar o segredo', async () => {
  const one = await vapidPair();
  const other = await vapidPair();
  const { d } = JSON.parse(one.privateJwk);
  const noLeak = (expected) => (error) => {
    assert.equal(error.message, expected);
    assert.equal(error.message.includes(d.slice(0, 8)), false);
    return true;
  };
  // Par trocado: assina, mas a assinatura não confere com a pública.
  await assert.rejects(importVapidKeys({ privateJwk: one.privateJwk, publicKey: other.publicKey }), noLeak(VAPID_ERRORS.mismatch));
  await assert.rejects(importVapidKeys({ privateJwk: d, publicKey: other.publicKey }), noLeak(VAPID_ERRORS.mismatch));
  // Ilegível: pedaço do "d", texto qualquer, JSON quebrado.
  for (const privateJwk of [d.slice(0, 40), `não é json ${d}`, `{"kty":"EC","d":"${d}`.slice(0, 30), '{"kty":"EC"}']) {
    await assert.rejects(importVapidKeys({ privateJwk, publicKey: one.publicKey }), noLeak(VAPID_ERRORS.badPrivate));
  }
  await assert.rejects(importVapidKeys({ privateJwk: undefined, publicKey: one.publicKey }), noLeak(VAPID_ERRORS.missingPrivate));
  await assert.rejects(importVapidKeys({ privateJwk: d, publicKey: 'COLE_AQUI_A_CHAVE_PUBLICA' }), noLeak(VAPID_ERRORS.badPublic));
});

test('o endereço do Worker mostra se a chave está certa, sem mostrar a chave', async () => {
  const config = await env();
  const check = async (overrides) => (await handleRequest(new Request('https://w.example/'), { ...config, ...overrides })).json();
  // grupos, troca e copias: 'ausente' enquanto o banco D1 não estiver ligado (veja test/grupos-servidor.test.mjs
  // e test/troca-servidor.test.mjs).
  assert.deepEqual(await check({}), { ok: true, servico: 'biblia-viva-notificacoes', chaveVapid: 'ok', grupos: 'ausente', troca: 'ausente', copias: 'ausente' });
  assert.equal((await check({ VAPID_PRIVATE_JWK: config.VAPID_PRIVATE_JWK.slice(1) })).chaveVapid, 'ok');
  assert.equal((await check({ VAPID_PRIVATE_JWK: 'quebrada' })).chaveVapid, 'invalida');
  assert.equal((await check({ VAPID_PRIVATE_JWK: undefined })).chaveVapid, 'ausente');
});

test('rodada com chave errada falha com a mensagem clara (aparece em Erros no painel)', async () => {
  const config = await env();
  await handleRequest(post('/inscrever', subscription()), config);
  const broken = { ...config, VAPID_PRIVATE_JWK: 'quebrada' };
  await assert.rejects(
    runSchedule({ env: broken, scheduledTime: Date.parse('2026-12-18T10:00:00Z'), fetchImpl: async () => assert.fail('não devia enviar'), log: () => {} }),
    { message: VAPID_ERRORS.badPrivate },
  );
});

test('manda o aviso sem conteúdo, com TTL, urgência e um token por serviço', async () => {
  const vapid = await importVapidKeys(await vapidPair());
  const sent = [];
  const fetchImpl = async (url, init) => {
    sent.push({ url, init });
    return new Response(null, { status: url.endsWith('gone') ? 410 : 201 });
  };
  const jwtCache = new Map();
  const ok = await sendPush({ endpoint: `${FCM}a`, vapid, subject: 'mailto:x@example.com', fetchImpl, jwtCache });
  const gone = await sendPush({ endpoint: `${FCM}gone`, vapid, subject: 'mailto:x@example.com', fetchImpl, jwtCache });
  assert.deepEqual(ok, { status: 201, ok: true, gone: false });
  assert.deepEqual(gone, { status: 410, ok: false, gone: true });
  assert.equal(jwtCache.size, 1);
  const { headers, body, method } = sent[0].init;
  assert.equal(method, 'POST');
  assert.equal(body.length, 0);
  assert.equal(headers.TTL, '7200');
  assert.equal(headers.Urgency, 'high');
  assert.equal(headers.Topic, 'leitura-diaria');
  assert.match(headers.Authorization, new RegExp(`^vapid t=[\\w-]+\\.[\\w-]+\\.[\\w-]+, k=${vapid.publicKey}$`));
  assert.equal(sent[1].init.headers.Authorization, headers.Authorization);
});

test('inscreve, muda o horário, confere o dono e cancela', async () => {
  const config = await env();
  const sub = subscription();
  let response = await handleRequest(post('/inscrever', sub), config);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), ORIGIN);
  const key = await subscriptionKey(sub.endpoint);
  assert.match(key, /^sub:[0-9a-f]{40}$/);
  const stored = config.SUBS.data.get(key);
  assert.deepEqual(Object.keys(stored.metadata).sort(), ['a', 'd', 'e', 't', 'z']);
  assert.equal(stored.metadata.t, '07:00');
  // Guarda só o necessário: nada da chave p256dh.
  assert.equal(JSON.stringify(stored).includes(sub.keys.p256dh), false);

  // Confirmação sem mudança: não grava de novo (economiza gravações do KV).
  response = await handleRequest(post('/inscrever', sub), config);
  assert.equal(response.status, 200);
  assert.equal(config.SUBS.calls.put, 1);

  response = await handleRequest(post('/inscrever', { ...sub, time: '21:30' }), config);
  assert.equal(response.status, 200);
  assert.equal(config.SUBS.data.get(key).metadata.t, '21:30');
  assert.equal(config.SUBS.calls.put, 2);

  // Outro "auth" para o mesmo endereço: não deixa mexer.
  response = await handleRequest(post('/inscrever', { ...sub, keys: { ...sub.keys, auth: random(16) } }), config);
  assert.equal(response.status, 403);
  response = await handleRequest(post('/cancelar', { endpoint: sub.endpoint, auth: random(16) }), config);
  assert.equal(response.status, 403);
  assert.equal(config.SUBS.data.size, 1);

  response = await handleRequest(post('/cancelar', { endpoint: sub.endpoint, auth: sub.keys.auth }), config);
  assert.equal(response.status, 200);
  assert.equal(config.SUBS.data.size, 0);
  // Cancelar de novo: continua ok.
  response = await handleRequest(post('/cancelar', { endpoint: sub.endpoint, auth: sub.keys.auth }), config);
  assert.equal(response.status, 200);
});

test('recusa origem estranha, método errado, corpo grande ou que não é JSON', async () => {
  const config = await env();
  const health = await handleRequest(new Request('https://w.example/'), config);
  assert.equal(health.status, 200);
  assert.equal((await handleRequest(post('/inscrever', subscription(), { origin: 'https://evil.example' }), config)).status, 403);
  assert.equal((await handleRequest(new Request('https://w.example/inscrever', { method: 'POST', body: '{}' }), config)).status, 403);
  const preflight = await handleRequest(new Request('https://w.example/inscrever', { method: 'OPTIONS', headers: { Origin: ORIGIN } }), config);
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('Access-Control-Allow-Headers'), 'Content-Type');
  assert.equal((await handleRequest(new Request('https://w.example/inscrever', { headers: { Origin: ORIGIN } }), config)).status, 405);
  assert.equal((await handleRequest(post('/inscrever', subscription(), { type: 'text/plain' }), config)).status, 400);
  assert.equal((await handleRequest(post('/inscrever', '{quebrado'), config)).status, 400);
  assert.equal((await handleRequest(post('/inscrever', `{"x":"${'a'.repeat(5000)}"}`), config)).status, 400);
  assert.equal((await handleRequest(post('/outra', {}), config)).status, 404);
  assert.equal(config.SUBS.data.size, 0);
});

test('a rodada manda para quem está na hora e apaga inscrição vencida', async () => {
  const config = await env();
  const subs = [subscription(`${FCM}ok1`), subscription(`${FCM}gone1`), subscription(`${FCM}erro1`), subscription(`${FCM}tarde`, { time: '21:00' })];
  for (const sub of subs) await handleRequest(post('/inscrever', sub), config);
  const sent = [];
  const fetchImpl = async (url) => {
    sent.push(url);
    if (url.endsWith('gone1')) return new Response(null, { status: 410 });
    if (url.endsWith('erro1')) return new Response(null, { status: 500 });
    return new Response(null, { status: 201 });
  };
  const logs = [];
  const summary = await runSchedule({ env: config, scheduledTime: Date.parse('2026-12-18T10:00:00Z'), fetchImpl, log: (entry) => logs.push(entry) });
  assert.deepEqual(summary, { due: 3, sent: 1, gone: 1, failed: 1, skipped: 0 });
  assert.equal(sent.length, 3);
  assert.equal(sent.some((url) => url.endsWith('tarde')), false);
  assert.equal(config.SUBS.data.size, 3);
  assert.equal(logs.length, 1);
  assert.equal(logs[0].rodada, '2026-12-18T10:00:00.000Z');
});

test('a rodada respeita o limite de pedidos e gira a fila a cada dia', async () => {
  const config = await env({ MAX_SUBREQUESTS: '6' });
  for (let index = 0; index < 8; index += 1) await handleRequest(post('/inscrever', subscription(`${FCM}p${index}`)), config);
  const run = async (day) => {
    const sent = [];
    const summary = await runSchedule({
      env: config,
      scheduledTime: Date.parse(`2026-12-${day}T10:00:00Z`),
      fetchImpl: async (url) => { sent.push(url); return new Response(null, { status: 201 }); },
      log: () => {},
    });
    return { summary, sent };
  };
  const first = await run('18');
  // 8 inscrições em páginas de 2 = 4 listagens; sobram 2 pedidos para avisos.
  assert.deepEqual(first.summary, { due: 8, sent: 2, gone: 0, failed: 0, skipped: 6 });
  const second = await run('19');
  assert.equal(second.sent.length, 2);
  assert.notDeepEqual(second.sent, first.sent);
});

test('sem ninguém na hora, a rodada nem lê a chave privada', async () => {
  const config = await env({ VAPID_PRIVATE_JWK: 'inválida' });
  await handleRequest(post('/inscrever', subscription()), config);
  const summary = await runSchedule({ env: config, scheduledTime: Date.parse('2026-12-18T15:00:00Z'), fetchImpl: async () => assert.fail('não devia enviar'), log: () => {} });
  assert.equal(summary.due, 0);
});

test('o Worker exporta fetch e scheduled; erro inesperado vira 500 sem detalhes', async () => {
  assert.equal(typeof worker.fetch, 'function');
  assert.equal(typeof worker.scheduled, 'function');
  const broken = await worker.fetch(post('/inscrever', subscription()), { ALLOWED_ORIGINS: ORIGIN, SUBS: null });
  assert.equal(broken.status, 500);
  assert.deepEqual(await broken.json(), { error: 'Falha no servidor de notificações.' });
  let waited;
  await worker.scheduled({ scheduledTime: Date.parse('2026-12-18T15:00:00Z') }, await env(), { waitUntil: (promise) => { waited = promise; } });
  assert.ok(waited instanceof Promise);
  await waited;
});
