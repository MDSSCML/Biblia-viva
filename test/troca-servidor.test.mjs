// Testes da troca de aparelho no servidor (notificacoes/src/transfer.mjs) com o D1 falso, que roda
// o mesmo SQL das migrações no SQLite do Node (test/fake-d1.mjs).
import assert from 'node:assert/strict';
import test from 'node:test';

import worker, { handleRequest, runScheduled } from '../notificacoes/src/index.mjs';
import {
  LIMIT_WINDOW_MS,
  MAX_NEW_CODES,
  MAX_WRONG_CODES,
  TRANSFER_CLEANUP_CRON,
  TRANSFER_ROUTES,
  handleTransferRequest,
  runTransferCleanup,
  transfersHealth,
} from '../notificacoes/src/transfer.mjs';
import { MAX_TRANSFER_CHARS, TRANSFER_PART_CHARS, TRANSFER_TTL_MS } from '../src/transfer-rules.mjs';
import { createFakeD1, GROUPS_SCHEMA } from './fake-d1.mjs';

const ORIGIN = 'https://mdsscml.github.io';
const NOW = Date.parse('2026-12-21T23:00:00Z');
const MINUTE = 60_000;

/** Ambiente do Worker com um banco novo. */
function makeEnv(db = createFakeD1()) {
  return { ALLOWED_ORIGINS: ORIGIN, GRUPOS: db };
}

/** Id (64 hexadecimais) diferente para cada número. */
const hex = (seed) => seed.toString(16).padStart(2, '0').repeat(32);

/** Envelope no formato certo, com o tamanho pedido. */
function envelope(size = 200, fill = 'A') {
  const head = `1g.${'b'.repeat(16)}.`;
  return head + fill.repeat(size - head.length);
}

/**
 * Chama uma rota pelo Worker inteiro (CORS, leitura do corpo, endereço de internet).
 * @returns {Promise<{status: number, body: object, headers: Headers}>} Resposta.
 */
async function call(env, path, body, { now = NOW, origin = ORIGIN, ip = '203.0.113.7' } = {}) {
  const realNow = Date.now;
  Date.now = () => now;
  try {
    const text = JSON.stringify(body);
    const response = await handleRequest(new Request(`https://w.example${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin, 'CF-Connecting-IP': ip, 'Content-Length': String(text.length) },
      body: text,
    }), env);
    return { status: response.status, body: await response.json(), headers: response.headers };
  } finally {
    Date.now = realNow;
  }
}

/** Linhas guardadas em uma tabela. */
const rows = (db, table) => db.sqlite.prepare(`SELECT * FROM ${table}`).all();

test('rotas da troca e a migração existem', () => {
  assert.deepEqual(TRANSFER_ROUTES, ['/troca/criar', '/troca/buscar', '/troca/situacao', '/troca/cancelar']);
  const db = createFakeD1();
  for (const table of ['trocas', 'trocas_partes', 'trocas_limites']) {
    assert.deepEqual(rows(db, table), [], table);
  }
});

test('criar, buscar uma vez só e o aparelho antigo vê "recebido"; os dados saem na hora', async () => {
  const env = makeEnv();
  const dados = envelope(500);
  const created = await call(env, '/troca/criar', { id: hex(1), dono: hex(2), dados });
  assert.equal(created.status, 201);
  assert.equal(created.body.expira, NOW + TRANSFER_TTL_MS);
  assert.equal(rows(env.GRUPOS, 'trocas')[0].dono === hex(2), false, 'o token do aparelho fica só como hash');

  const waiting = await call(env, '/troca/situacao', { id: hex(1), dono: hex(2) }, { now: NOW + MINUTE });
  assert.deepEqual(waiting.body, { situacao: 'aguardando', expira: NOW + TRANSFER_TTL_MS });
  // Sem o token certo, não dá para saber nada.
  assert.deepEqual((await call(env, '/troca/situacao', { id: hex(1), dono: hex(3) })).body, { situacao: 'encerrado' });

  const fetched = await call(env, '/troca/buscar', { id: hex(1) }, { now: NOW + 2 * MINUTE, ip: '198.51.100.1' });
  assert.equal(fetched.status, 200);
  assert.equal(fetched.body.dados, dados);
  assert.deepEqual(rows(env.GRUPOS, 'trocas_partes'), [], 'dados apagados assim que entregues');
  assert.equal(rows(env.GRUPOS, 'trocas')[0].recebido, NOW + 2 * MINUTE);

  const again = await call(env, '/troca/buscar', { id: hex(1) }, { now: NOW + 3 * MINUTE });
  assert.equal(again.status, 410);
  assert.equal(again.body.motivo, 'usado');
  assert.deepEqual((await call(env, '/troca/situacao', { id: hex(1), dono: hex(2) })).body, { situacao: 'recebido' });

  // Quando o código vence, até a linha sem dados sai.
  await runTransferCleanup(env.GRUPOS, NOW + TRANSFER_TTL_MS);
  assert.deepEqual(rows(env.GRUPOS, 'trocas'), []);
});

test('dois aparelhos buscando ao mesmo tempo: só um leva os dados', async () => {
  const env = makeEnv();
  await call(env, '/troca/criar', { id: hex(4), dono: hex(5), dados: envelope() });
  const results = await Promise.all([
    handleTransferRequest('/troca/buscar', { id: hex(4) }, env, { ip: 'a', now: NOW }),
    handleTransferRequest('/troca/buscar', { id: hex(4) }, env, { ip: 'b', now: NOW }),
  ]);
  assert.deepEqual(results.map((result) => result.status).sort(), [200, 410]);
});

test('código vencido não entrega nada e é apagado', async () => {
  const env = makeEnv();
  await call(env, '/troca/criar', { id: hex(6), dono: hex(7), dados: envelope() });
  assert.deepEqual((await call(env, '/troca/situacao', { id: hex(6), dono: hex(7) }, { now: NOW + TRANSFER_TTL_MS })).body, { situacao: 'vencido' });
  const late = await call(env, '/troca/buscar', { id: hex(6) }, { now: NOW + TRANSFER_TTL_MS });
  assert.equal(late.status, 410);
  assert.equal(late.body.motivo, 'vencido');
  assert.deepEqual(rows(env.GRUPOS, 'trocas'), []);
  assert.deepEqual(rows(env.GRUPOS, 'trocas_partes'), []);
});

test('código novo do mesmo aparelho apaga o anterior; cancelar apaga na hora', async () => {
  const env = makeEnv();
  await call(env, '/troca/criar', { id: hex(8), dono: hex(9), dados: envelope() });
  await call(env, '/troca/criar', { id: hex(10), dono: hex(9), dados: envelope() });
  assert.deepEqual(rows(env.GRUPOS, 'trocas').map((row) => row.id), [hex(10)]);
  assert.equal((await call(env, '/troca/buscar', { id: hex(8) })).body.motivo, 'nao-encontrado');
  // Outro aparelho não é afetado.
  await call(env, '/troca/criar', { id: hex(11), dono: hex(12), dados: envelope() });
  const cancelled = await call(env, '/troca/cancelar', { dono: hex(9) });
  assert.deepEqual(cancelled.body, { ok: true, removidos: 1 });
  assert.deepEqual(rows(env.GRUPOS, 'trocas').map((row) => row.id), [hex(11)]);
  assert.deepEqual([...new Set(rows(env.GRUPOS, 'trocas_partes').map((row) => row.troca))], [hex(11)]);
});

test('dados grandes vão em pedaços e voltam iguais; acima do limite são recusados', async () => {
  const env = makeEnv();
  const big = envelope(TRANSFER_PART_CHARS * 3 + 1234, 'Z');
  assert.equal((await call(env, '/troca/criar', { id: hex(13), dono: hex(14), dados: big })).status, 201);
  assert.equal(rows(env.GRUPOS, 'trocas_partes').length, 4);
  assert.ok(rows(env.GRUPOS, 'trocas_partes').every((part) => part.dados.length <= TRANSFER_PART_CHARS));
  assert.equal((await call(env, '/troca/buscar', { id: hex(13) })).body.dados, big);

  // Um pouco acima do limite (o Worker lê e recusa) e muito acima (nem chega a ler o corpo inteiro).
  for (const size of [MAX_TRANSFER_CHARS + 10, MAX_TRANSFER_CHARS + 10_000]) {
    const tooBig = await call(env, '/troca/criar', { id: hex(15), dono: hex(16), dados: envelope(size) });
    assert.equal(tooBig.status, 413, String(size));
    assert.equal(tooBig.body.motivo, 'grande-demais');
  }
  assert.equal(rows(env.GRUPOS, 'trocas').length, 1);

  // As outras rotas não levam dados: corpo grande ali é só um pedido inválido (limite de 4 KB).
  for (const path of ['/troca/buscar', '/troca/situacao', '/troca/cancelar']) {
    const padded = await call(env, path, { id: hex(13), dono: hex(14), lixo: 'x'.repeat(5000) });
    assert.equal(padded.status, 400, path);
  }
});

test('confere tudo o que chega', async () => {
  const env = makeEnv();
  const bad = async (path, body) => {
    const result = await call(env, path, body);
    assert.equal(result.status, 400, `${path} ${JSON.stringify(body).slice(0, 80)}`);
  };
  await bad('/troca/criar', { id: hex(1), dono: hex(2) });
  await bad('/troca/criar', { id: hex(1), dono: hex(2), dados: envelope(), extra: 1 });
  await bad('/troca/criar', { id: 'K7MP9QX2', dono: hex(2), dados: envelope() });
  await bad('/troca/criar', { id: hex(0xab).toUpperCase(), dono: hex(2), dados: envelope() });
  await bad('/troca/criar', { id: hex(1), dono: 'x', dados: envelope() });
  await bad('/troca/criar', { id: hex(1), dono: hex(2), dados: 'texto qualquer' });
  await bad('/troca/criar', { id: hex(1), dono: hex(2), dados: `2g.${'b'.repeat(16)}.${'A'.repeat(40)}` });
  await bad('/troca/buscar', { id: hex(1), dono: hex(2) });
  await bad('/troca/buscar', []);
  await bad('/troca/situacao', { id: hex(1) });
  await bad('/troca/cancelar', { dono: 3 });
  assert.deepEqual(rows(env.GRUPOS, 'trocas'), []);
  // Só o próprio app chama.
  assert.equal((await call(env, '/troca/buscar', { id: hex(1) }, { origin: 'https://outro.site' })).status, 403);
});

test('freio: códigos errados demais pedem para esperar, e a janela fecha em 15 minutos', async () => {
  const env = makeEnv();
  for (let attempt = 0; attempt < MAX_WRONG_CODES; attempt += 1) {
    assert.equal((await call(env, '/troca/buscar', { id: hex(100 + attempt) }, { now: NOW + attempt * 1000 })).status, 404);
  }
  const blocked = await call(env, '/troca/buscar', { id: hex(200) }, { now: NOW + 60_000 });
  assert.equal(blocked.status, 429);
  assert.equal(blocked.body.motivo, 'muitas-tentativas');
  assert.equal(blocked.body.esperar, Math.ceil((LIMIT_WINDOW_MS - 60_000) / 1000));
  assert.equal(blocked.headers.get('Retry-After'), String(blocked.body.esperar));
  // Outro endereço de internet continua podendo tentar.
  assert.equal((await call(env, '/troca/buscar', { id: hex(200) }, { now: NOW + 60_000, ip: '198.51.100.9' })).status, 404);
  // O endereço não fica guardado: só o hash, com a contagem.
  const limits = rows(env.GRUPOS, 'trocas_limites');
  assert.ok(limits.every((row) => /^[0-9a-f]{32}$/.test(row.ip) && !row.ip.includes('203.0.113.7')));
  // Janela fechada: pode tentar de novo.
  assert.equal((await call(env, '/troca/buscar', { id: hex(201) }, { now: NOW + LIMIT_WINDOW_MS + 1 })).status, 404);
});

test('freio: códigos gerados demais pedem para esperar', async () => {
  const env = makeEnv();
  for (let index = 0; index < MAX_NEW_CODES; index += 1) {
    assert.equal((await call(env, '/troca/criar', { id: hex(30 + index), dono: hex(60 + index), dados: envelope() })).status, 201);
  }
  const blocked = await call(env, '/troca/criar', { id: hex(40), dono: hex(70), dados: envelope() });
  assert.equal(blocked.status, 429);
  assert.equal(blocked.body.motivo, 'muitos-codigos');
  assert.equal((await call(env, '/troca/criar', { id: hex(40), dono: hex(70), dados: envelope() }, { now: NOW + LIMIT_WINDOW_MS })).status, 201);
});

test('id igual ao de outro aparelho (raríssimo): pede outro código, sem apagar o do outro', async () => {
  const env = makeEnv();
  await call(env, '/troca/criar', { id: hex(50), dono: hex(51), dados: envelope() });
  const clash = await call(env, '/troca/criar', { id: hex(50), dono: hex(52), dados: envelope() });
  assert.equal(clash.status, 409);
  assert.equal(clash.body.motivo, 'repetido');
  assert.equal((await call(env, '/troca/buscar', { id: hex(50) })).status, 200);
});

test('limpeza: no código novo, no cron de 30 minutos e no cron opcional de 5 minutos', async () => {
  const env = makeEnv();
  await call(env, '/troca/criar', { id: hex(80), dono: hex(81), dados: envelope() });
  await call(env, '/troca/buscar', { id: hex(99) });
  // Código novo de outro aparelho depois de vencer o primeiro: a limpeza vai junto.
  await call(env, '/troca/criar', { id: hex(82), dono: hex(83), dados: envelope() }, { now: NOW + TRANSFER_TTL_MS + 1, ip: '198.51.100.2' });
  assert.deepEqual(rows(env.GRUPOS, 'trocas').map((row) => row.id), [hex(82)]);
  assert.equal(rows(env.GRUPOS, 'trocas_limites').length, 1, 'janela antiga do outro endereço já saiu');

  // Cron só de limpeza: não manda avisos (sem KV nem chaves, quebraria se tentasse).
  assert.equal(await runScheduled(env, NOW + 2 * TRANSFER_TTL_MS + 2, TRANSFER_CLEANUP_CRON), undefined);
  for (const table of ['trocas', 'trocas_partes', 'trocas_limites']) {
    assert.deepEqual(rows(env.GRUPOS, table), [], table);
  }

  // Rodada de 30 minutos: limpa a troca e segue para os avisos.
  await call(env, '/troca/criar', { id: hex(84), dono: hex(85), dados: envelope() });
  const kv = { list: async () => ({ keys: [], list_complete: true }), getWithMetadata: async () => ({ value: null, metadata: null }) };
  const logs = [];
  const realLog = console.log;
  console.log = (line) => logs.push(line);
  try {
    await runScheduled({ ...env, SUBS: kv }, NOW + TRANSFER_TTL_MS);
  } finally {
    console.log = realLog;
  }
  assert.deepEqual(rows(env.GRUPOS, 'trocas'), []);
  assert.ok(logs.some((line) => String(line).includes('limpezaTroca')));
  assert.equal(typeof worker.scheduled, 'function');
});

test('sem banco ou sem a migração: avisa que a troca não está ligada', async () => {
  assert.equal((await call({ ALLOWED_ORIGINS: ORIGIN }, '/troca/buscar', { id: hex(1) })).body.motivo, 'indisponivel');
  const noTables = makeEnv(createFakeD1({ schema: GROUPS_SCHEMA }));
  const result = await call(noTables, '/troca/buscar', { id: hex(1) });
  assert.equal(result.status, 503);
  assert.equal(result.body.motivo, 'indisponivel');
  assert.equal(await transfersHealth({}), 'ausente');
  assert.equal(await transfersHealth(noTables), 'sem-tabelas');
  assert.equal(await transfersHealth(makeEnv()), 'ok');
  // A limpeza do cron também não quebra sem a migração.
  await runScheduled(noTables, NOW, TRANSFER_CLEANUP_CRON);
  // Limite diário do D1.
  const limited = makeEnv(createFakeD1({ fail: () => new Error("D1_ERROR: Your account has exceeded D1's free tier daily row read limit.") }));
  assert.equal((await call(limited, '/troca/buscar', { id: hex(1) })).body.motivo, 'limite');
});
