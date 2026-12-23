// Testes da cópia na nuvem no servidor (notificacoes/src/backups.mjs) com o D1 falso, que roda o
// mesmo SQL da migração (notificacoes/migrations-copias/) no SQLite do Node (test/fake-d1.mjs).
// Conferem também o gasto do D1: pedidos ao banco e linhas gravadas em cada operação.
import assert from 'node:assert/strict';
import test from 'node:test';

import {
  COPY_ROUTES,
  CREATE_WINDOW_MS,
  MAX_CREATIONS,
  copiesHealth,
  handleCopyRequest,
  isCopyCleanupSlot,
  runCopyCleanup,
} from '../notificacoes/src/backups.mjs';
import { isCleanupSlot } from '../notificacoes/src/groups.mjs';
import { handleRequest, runScheduled } from '../notificacoes/src/index.mjs';
import {
  COPY_MAX_CHARS,
  COPY_PART_CHARS,
  COPY_RETENTION_MS,
  COPY_SEEN_INTERVAL_MS,
  isCopyAddress,
  isCopyEnvelope,
} from '../src/cloud-rules.mjs';
import { COPY_MIGRATIONS, createFakeD1 } from './fake-d1.mjs';

const ORIGIN = 'https://mdsscml.github.io';
const NOW = Date.parse('2026-12-21T23:00:00Z');
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** Banco das cópias novo (só as tabelas das cópias, como o banco separado na Cloudflare). */
const newDb = (options = {}) => createFakeD1({ schema: COPY_MIGRATIONS, ...options });

/** Ambiente do Worker com o banco das cópias. */
function makeEnv(db = newDb()) {
  return { ALLOWED_ORIGINS: ORIGIN, COPIAS: db };
}

/** Endereço (64 hexadecimais) diferente para cada número. */
const address = (seed) => seed.toString(16).padStart(2, '0').repeat(32);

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

/** Linhas gravadas pelo SQLite desde a última chamada (o que o D1 cobra como "rows written"). */
function writesSince(db, fn) {
  const before = db.sqlite.prepare('SELECT total_changes() AS total').get().total;
  return fn().then((result) => ({ result, writes: db.sqlite.prepare('SELECT total_changes() AS total').get().total - before }));
}

test('as regras do endereço e do envelope recusam o que não tem o formato certo', () => {
  assert.equal(isCopyAddress(address(1)), true);
  assert.equal(isCopyAddress(address(0xab).toUpperCase()), false);
  assert.equal(isCopyAddress(address(1).slice(1)), false);
  assert.equal(isCopyEnvelope(envelope()), true);
  assert.equal(isCopyEnvelope(envelope(COPY_MAX_CHARS)), true);
  assert.equal(isCopyEnvelope(envelope(COPY_MAX_CHARS + 1)), false);
  assert.equal(isCopyEnvelope('2g.abc.def'), false);
  assert.deepEqual([...COPY_ROUTES], ['/copia/estado', '/copia/buscar', '/copia/guardar', '/copia/apagar']);
});

test('criar, perguntar a versão, buscar e gravar por cima: o servidor guarda só o hash do endereço', async () => {
  const db = newDb();
  const env = makeEnv(db);
  const endereco = address(1);

  const created = await call(env, '/copia/guardar', { endereco, base: 0, dados: envelope(300, 'A') });
  assert.equal(created.status, 201);
  assert.deepEqual(created.body, { versao: 1, atualizado: NOW });
  const [row] = rows(db, 'copias');
  assert.notEqual(row.id, endereco, 'o endereço não fica guardado');
  assert.match(row.id, /^[0-9a-f]{64}$/);
  assert.equal(row.versao, 1);
  assert.equal(row.visto, NOW);
  assert.equal(JSON.stringify(rows(db, 'copias')).includes(endereco), false);

  const state = await call(env, '/copia/estado', { endereco }, { now: NOW + MINUTE });
  assert.equal(state.status, 200);
  assert.deepEqual(state.body, { versao: 1, atualizado: NOW });

  const fetched = await call(env, '/copia/buscar', { endereco }, { now: NOW + MINUTE });
  assert.deepEqual(fetched.body, { versao: 1, atualizado: NOW, dados: envelope(300, 'A') });

  const updated = await call(env, '/copia/guardar', { endereco, base: 1, dados: envelope(400, 'B') }, { now: NOW + 2 * MINUTE });
  assert.equal(updated.status, 200);
  assert.deepEqual(updated.body, { versao: 2, atualizado: NOW + 2 * MINUTE });
  assert.equal(rows(db, 'copias').length, 1, 'uma linha por pessoa, sempre por cima');
  assert.equal((await call(env, '/copia/buscar', { endereco }, { now: NOW + 3 * MINUTE })).body.dados, envelope(400, 'B'));
  // Outro endereço não vê nada.
  assert.equal((await call(env, '/copia/estado', { endereco: address(2) })).status, 404);
  assert.equal((await call(env, '/copia/estado', { endereco: address(2) })).body.motivo, 'sem-copia');
});

test('gasto do D1: gravar por cima é 1 pedido e 1 linha; perguntar a versão é 1 pedido sem gravar', async () => {
  const db = newDb();
  const env = makeEnv(db);
  const endereco = address(3);
  db.stats.calls = 0;
  await call(env, '/copia/guardar', { endereco, base: 0, dados: envelope() });
  assert.equal(db.stats.calls, 2, 'criar: o freio (com o tamanho do banco) e a criação');

  db.stats.calls = 0;
  const update = await writesSince(db, () => call(env, '/copia/guardar', { endereco, base: 1, dados: envelope(250) }, { now: NOW + 2 * MINUTE }));
  assert.equal(update.result.status, 200);
  assert.equal(db.stats.calls, 1, 'gravar por cima: 1 pedido');
  assert.equal(update.writes, 1, 'gravar por cima: 1 linha');

  db.stats.calls = 0;
  const check = await writesSince(db, () => call(env, '/copia/estado', { endereco }, { now: NOW + 10 * DAY }));
  assert.equal(check.result.status, 200);
  assert.equal(db.stats.calls, 1, 'perguntar: 1 pedido');
  assert.equal(check.writes, 0, 'perguntar não grava (o "ainda estou aqui" só passa de 1 mês)');

  db.stats.calls = 0;
  await call(env, '/copia/buscar', { endereco }, { now: NOW + 11 * DAY });
  assert.equal(db.stats.calls, 1, 'buscar: 1 pedido (cópia e pedaços na mesma transação)');
});

test('"ainda estou aqui": abrir o app depois de 1 mês renova o prazo de 2 anos, uma vez por mês', async () => {
  const db = newDb();
  const env = makeEnv(db);
  const endereco = address(4);
  await call(env, '/copia/guardar', { endereco, base: 0, dados: envelope() });

  const later = NOW + COPY_SEEN_INTERVAL_MS + DAY;
  const first = await writesSince(db, () => call(env, '/copia/estado', { endereco }, { now: later }));
  assert.equal(first.writes, 1);
  assert.equal(rows(db, 'copias')[0].visto, later);
  const again = await writesSince(db, () => call(env, '/copia/estado', { endereco }, { now: later + DAY }));
  assert.equal(again.writes, 0, 'no mesmo mês não grava de novo');
  // A versão e a hora da gravação não mudam com o "visto".
  assert.deepEqual(again.result.body, { versao: 1, atualizado: NOW });
  // Recuperar também conta como uso.
  const fetchedLater = NOW + 3 * COPY_SEEN_INTERVAL_MS;
  await call(env, '/copia/buscar', { endereco }, { now: fetchedLater });
  assert.equal(rows(db, 'copias')[0].visto, fetchedLater);
});

test('dois aparelhos: quem grava sem conhecer a versão atual recebe "conflito" com a versão nova', async () => {
  const db = newDb();
  const env = makeEnv(db);
  const endereco = address(5);
  await call(env, '/copia/guardar', { endereco, base: 0, dados: envelope(200, 'A') });
  // Aparelho 1 grava a versão 2.
  assert.equal((await call(env, '/copia/guardar', { endereco, base: 1, dados: envelope(200, 'B') }, { now: NOW + 2 * MINUTE })).status, 200);
  // Aparelho 2 ainda achava que era a 1: não passa por cima, fica sabendo da versão 2.
  const stale = await call(env, '/copia/guardar', { endereco, base: 1, dados: envelope(200, 'C') }, { now: NOW + 4 * MINUTE });
  assert.equal(stale.status, 409);
  assert.equal(stale.body.motivo, 'conflito');
  assert.equal(stale.body.versao, 2);
  assert.equal((await call(env, '/copia/buscar', { endereco }, { now: NOW + 4 * MINUTE })).body.dados, envelope(200, 'B'));
  // Criar de novo no mesmo endereço (outro aparelho com a mesma chave): também é conflito, sem apagar nada.
  const recreate = await call(env, '/copia/guardar', { endereco, base: 0, dados: envelope(200, 'D') }, { now: NOW + 5 * MINUTE });
  assert.equal(recreate.status, 409);
  assert.equal(recreate.body.versao, 2);
  assert.equal(rows(db, 'copias_limites')[0].criacoes, 1, 'a tentativa que não criou nada não conta no freio');
});

test('uma gravação por minuto por cópia: antes disso, "cedo-demais" com os segundos de espera', async () => {
  const env = makeEnv();
  const endereco = address(6);
  await call(env, '/copia/guardar', { endereco, base: 0, dados: envelope() });
  const early = await call(env, '/copia/guardar', { endereco, base: 1, dados: envelope(220) }, { now: NOW + 20_000 });
  assert.equal(early.status, 429);
  assert.equal(early.body.motivo, 'cedo-demais');
  assert.equal(early.body.esperar, 40);
  assert.equal(early.headers.get('Retry-After'), '40');
  assert.equal((await call(env, '/copia/guardar', { endereco, base: 1, dados: envelope(220) }, { now: NOW + MINUTE })).status, 200);
});

test('cópia apagada em outro aparelho: gravar por cima responde "sem-copia" (não cria de novo sozinho)', async () => {
  const db = newDb();
  const env = makeEnv(db);
  const endereco = address(7);
  await call(env, '/copia/guardar', { endereco, base: 0, dados: envelope(COPY_PART_CHARS * 2 + 10) });
  const removed = await call(env, '/copia/apagar', { endereco });
  assert.deepEqual(removed.body, { ok: true, removidos: 1 });
  assert.equal(rows(db, 'copias').length, 0);
  assert.equal(rows(db, 'copias_partes').length, 0, 'os pedaços saem juntos');
  const update = await call(env, '/copia/guardar', { endereco, base: 1, dados: envelope() }, { now: NOW + 2 * MINUTE });
  assert.equal(update.status, 404);
  assert.equal(update.body.motivo, 'sem-copia');
  assert.equal(rows(db, 'copias').length, 0);
  // Apagar o que não existe também dá certo (o aparelho fica coerente).
  assert.deepEqual((await call(env, '/copia/apagar', { endereco })).body, { ok: true, removidos: 0 });
});

test('cópia grande vai em pedaços (cada comando do D1 vai até 100 KB) e volta inteira', async () => {
  const db = newDb();
  const env = makeEnv(db);
  const endereco = address(8);
  const big = envelope(COPY_PART_CHARS * 2 + 1234, 'G');
  assert.equal((await call(env, '/copia/guardar', { endereco, base: 0, dados: big })).status, 201);
  assert.equal(rows(db, 'copias')[0].partes, 3);
  assert.deepEqual(rows(db, 'copias_partes').map((part) => part.ordem), [1, 2]);
  for (const part of rows(db, 'copias_partes')) assert.ok(part.dados.length <= COPY_PART_CHARS);
  assert.equal((await call(env, '/copia/buscar', { endereco })).body.dados, big);

  // Gravar uma cópia pequena por cima apaga os pedaços que sobraram da grande.
  assert.equal((await call(env, '/copia/guardar', { endereco, base: 1, dados: envelope(500, 'S') }, { now: NOW + MINUTE })).status, 200);
  assert.equal(rows(db, 'copias_partes').length, 0);
  assert.equal((await call(env, '/copia/buscar', { endereco }, { now: NOW + MINUTE })).body.dados, envelope(500, 'S'));

  // Grande de novo, e uma gravação recusada (versão velha) não mexe nos pedaços da cópia guardada.
  const big2 = envelope(COPY_PART_CHARS + 77, 'H');
  assert.equal((await call(env, '/copia/guardar', { endereco, base: 2, dados: big2 }, { now: NOW + 2 * MINUTE })).status, 200);
  const rejected = await call(env, '/copia/guardar', { endereco, base: 2, dados: envelope(COPY_PART_CHARS * 3, 'X') }, { now: NOW + 4 * MINUTE });
  assert.equal(rejected.status, 409);
  assert.equal((await call(env, '/copia/buscar', { endereco }, { now: NOW + 4 * MINUTE })).body.dados, big2);
  // Recusada por ser cedo demais também não mexe.
  const tooSoon = await call(env, '/copia/guardar', { endereco, base: 3, dados: envelope(COPY_PART_CHARS * 3, 'Y') }, { now: NOW + 2 * MINUTE + 1000 });
  assert.equal(tooSoon.status, 429);
  assert.equal((await call(env, '/copia/buscar', { endereco }, { now: NOW + 4 * MINUTE })).body.dados, big2);
});

test('pedaço faltando: buscar responde "incompleto" em vez de entregar metade', async () => {
  const db = newDb();
  const env = makeEnv(db);
  const endereco = address(9);
  await call(env, '/copia/guardar', { endereco, base: 0, dados: envelope(COPY_PART_CHARS + 50) });
  db.sqlite.exec('DELETE FROM copias_partes');
  const fetched = await call(env, '/copia/buscar', { endereco });
  assert.equal(fetched.status, 410);
  assert.equal(fetched.body.motivo, 'incompleto');
});

test('pedidos fora do formato, grandes demais ou de outra origem são recusados', async () => {
  const env = makeEnv();
  const endereco = address(10);
  for (const body of [
    { endereco: 'curto', base: 0, dados: envelope() },
    { endereco, base: -1, dados: envelope() },
    { endereco, base: 1.5, dados: envelope() },
    { endereco, base: 0, dados: 'texto solto' },
    { endereco, base: 0 },
    { endereco, base: 0, dados: envelope(), extra: 1 },
  ]) {
    const response = await call(env, '/copia/guardar', body);
    assert.equal(response.status, 400, JSON.stringify(body).slice(0, 80));
    assert.equal(response.body.motivo, 'invalido');
  }
  const big = await call(env, '/copia/guardar', { endereco, base: 0, dados: envelope(COPY_MAX_CHARS + 10) });
  assert.equal(big.status, 413);
  assert.equal(big.body.motivo, 'grande-demais');
  const foreign = await call(env, '/copia/estado', { endereco }, { origin: 'https://outro.example' });
  assert.equal(foreign.status, 403);
  // Rotas pequenas não aceitam corpo grande.
  const huge = await call(env, '/copia/estado', { endereco, lixo: 'x'.repeat(5000) });
  assert.equal(huge.status, 400);
});

test('freio de criação por endereço de internet, contado só quando a cópia é criada, e a janela de 1 hora', async () => {
  const db = newDb();
  const env = makeEnv(db);
  for (let index = 0; index < MAX_CREATIONS; index += 1) {
    assert.equal((await call(env, '/copia/guardar', { endereco: address(100 + index), base: 0, dados: envelope() })).status, 201);
  }
  const blocked = await call(env, '/copia/guardar', { endereco: address(200), base: 0, dados: envelope() }, { now: NOW + MINUTE });
  assert.equal(blocked.status, 429);
  assert.equal(blocked.body.motivo, 'muitas-copias');
  assert.equal(blocked.body.esperar, (CREATE_WINDOW_MS - MINUTE) / 1000);
  // Outra internet cria normalmente; quem já tem cópia continua gravando.
  assert.equal((await call(env, '/copia/guardar', { endereco: address(201), base: 0, dados: envelope() }, { ip: '198.51.100.9' })).status, 201);
  assert.equal((await call(env, '/copia/guardar', { endereco: address(100), base: 1, dados: envelope(210) }, { now: NOW + 2 * MINUTE })).status, 200);
  // Depois de 1 hora, a janela recomeça.
  assert.equal((await call(env, '/copia/guardar', { endereco: address(200), base: 0, dados: envelope() }, { now: NOW + CREATE_WINDOW_MS })).status, 201);
  const limits = rows(db, 'copias_limites');
  assert.equal(limits.length, 2);
  assert.ok(limits.every((row) => /^[0-9a-f]{32}$/.test(row.ip)), 'só o hash do endereço de internet');
  assert.equal(JSON.stringify(limits).includes('203.0.113.7'), false);
});

test('banco perto do limite: não cria cópia nova, mas quem já tem continua gravando', async () => {
  let size = 10 * 1024 * 1024;
  const db = newDb({ sizeAfter: () => size });
  const env = { ...makeEnv(db), COPIAS_LIMITE_MB: '100' };
  const endereco = address(11);
  assert.equal((await call(env, '/copia/guardar', { endereco, base: 0, dados: envelope() })).status, 201);
  size = 101 * 1024 * 1024;
  const full = await call(env, '/copia/guardar', { endereco: address(12), base: 0, dados: envelope() });
  assert.equal(full.status, 507);
  assert.equal(full.body.motivo, 'cheio');
  assert.equal((await call(env, '/copia/guardar', { endereco, base: 1, dados: envelope(260) }, { now: NOW + MINUTE })).status, 200);
});

test('erros do banco viram avisos claros: sem banco, sem tabelas, banco cheio e limite do dia', async () => {
  const endereco = address(13);
  const noDb = await call({ ALLOWED_ORIGINS: ORIGIN }, '/copia/estado', { endereco });
  assert.equal(noDb.status, 503);
  assert.equal(noDb.body.motivo, 'indisponivel');
  const noTables = await call(makeEnv(createFakeD1({ schema: '' })), '/copia/estado', { endereco });
  assert.equal(noTables.body.motivo, 'indisponivel');
  const full = await call(makeEnv(newDb({ fail: (sql) => (/UPDATE copias/.test(sql) ? new Error('D1_ERROR: database or disk is full: SQLITE_FULL') : null) })),
    '/copia/guardar', { endereco, base: 1, dados: envelope() });
  assert.equal(full.status, 507);
  assert.equal(full.body.motivo, 'cheio');
  const daily = await call(makeEnv(newDb({ fail: () => new Error('D1 rows read limit exceeded') })), '/copia/estado', { endereco });
  assert.equal(daily.status, 503);
  assert.equal(daily.body.motivo, 'limite');
  assert.equal((await handleCopyRequest('/copia/outra', {}, makeEnv())).status, 404);
});

test('faxina: só aos domingos na rodada das 06:00 UTC; apaga cópias sem uso há 2 anos com os pedaços', async () => {
  const sunday = Date.parse('2026-12-27T06:00:00Z');
  assert.equal(isCopyCleanupSlot(sunday, isCleanupSlot), true);
  assert.equal(isCopyCleanupSlot(sunday + 30 * MINUTE, isCleanupSlot), false);
  assert.equal(isCopyCleanupSlot(Date.parse('2026-12-28T06:00:00Z'), isCleanupSlot), false);

  const db = newDb();
  const env = makeEnv(db);
  const old = NOW - COPY_RETENTION_MS - DAY;
  await call(env, '/copia/guardar', { endereco: address(20), base: 0, dados: envelope(COPY_PART_CHARS + 10) }, { now: old });
  await call(env, '/copia/guardar', { endereco: address(21), base: 0, dados: envelope() }, { now: old, ip: '198.51.100.1' });
  // A 21 foi usada depois (o app abriu): fica.
  await call(env, '/copia/estado', { endereco: address(21) }, { now: NOW - DAY });
  await call(env, '/copia/guardar', { endereco: address(22), base: 0, dados: envelope() }, { now: NOW - DAY, ip: '198.51.100.2' });

  const removed = await runCopyCleanup(db, NOW);
  assert.deepEqual(removed, { copias: 1, partes: 1, limites: 3 });
  assert.equal((await call(env, '/copia/estado', { endereco: address(20) })).status, 404);
  assert.equal((await call(env, '/copia/estado', { endereco: address(21) })).status, 200);
  assert.equal((await call(env, '/copia/estado', { endereco: address(22) })).status, 200);
  assert.equal(rows(db, 'copias_partes').length, 0);
});

test('o cron chama a faxina das cópias no domingo e conta o pedido no orçamento dos avisos', async () => {
  const sunday = Date.parse('2026-12-27T06:00:00Z');
  const db = newDb();
  const kvCalls = [];
  const env = {
    COPIAS: db,
    SUBS: {
      async list() {
        kvCalls.push('list');
        return { keys: [], list_complete: true };
      },
    },
  };
  await call(makeEnv(db), '/copia/guardar', { endereco: address(30), base: 0, dados: envelope() }, { now: sunday - COPY_RETENTION_MS - DAY });
  const logs = [];
  const realLog = console.log;
  console.log = (line) => logs.push(line);
  try {
    await runScheduled(env, sunday, '*/30 * * * *');
    await runScheduled(env, sunday + DAY, '*/30 * * * *');
  } finally {
    console.log = realLog;
  }
  assert.equal(rows(db, 'copias').length, 0);
  assert.equal(logs.filter((line) => String(line).includes('limpezaCopias')).length, 1, 'só no domingo');
  assert.equal(kvCalls.length, 2, 'os avisos rodaram nas duas rodadas');
});

test('página de conferência mostra a situação da cópia: ok, ausente ou sem-tabelas', async () => {
  assert.equal(await copiesHealth({}), 'ausente');
  assert.equal(await copiesHealth({ COPIAS: newDb() }), 'ok');
  assert.equal(await copiesHealth({ COPIAS: createFakeD1({ schema: '' }) }), 'sem-tabelas');
});
