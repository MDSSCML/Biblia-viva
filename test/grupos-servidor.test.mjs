// Testes dos grupos de leitura no servidor (notificacoes/src/groups.mjs) com um D1 falso
// que roda o mesmo SQL da migração no SQLite do Node (test/fake-d1.mjs).
import assert from 'node:assert/strict';
import test from 'node:test';

import worker, { handleRequest, runScheduled } from '../notificacoes/src/index.mjs';
import { GROUP_ROUTES, hashMemberKey, isCleanupSlot, randomInviteCode, runGroupCleanup } from '../notificacoes/src/groups.mjs';
import { INVITE_ALPHABET, isEntityId, isInviteCode, isMemberKey } from '../src/group-rules.mjs';
import { createFakeD1 } from './fake-d1.mjs';

const ORIGIN = 'https://mdsscml.github.io';
const ZONE = 'America/Sao_Paulo';
// Sábado, 19 de dezembro de 2026, 10:00 em Brasília.
const NOW = Date.parse('2026-12-19T13:00:00Z');
const DAY = 86400000;

/** Ambiente do Worker com um banco novo. */
function makeEnv(db = createFakeD1()) {
  return { ALLOWED_ORIGINS: ORIGIN, GRUPOS: db };
}

/**
 * Chama uma rota pelo Worker inteiro (CORS, leitura do corpo e grupos).
 * @returns {Promise<{status: number, body: object}>} Resposta.
 */
async function call(env, path, body, { now = NOW, origin = ORIGIN } = {}) {
  const realNow = Date.now;
  Date.now = () => now;
  try {
    const response = await handleRequest(new Request(`https://w.example${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin },
      body: JSON.stringify(body),
    }), env);
    return { status: response.status, body: await response.json(), headers: response.headers };
  } finally {
    Date.now = realNow;
  }
}

/** Dados de um grupo novo de Marcos começando amanhã. */
function newGroup(overrides = {}) {
  return { nome: 'Célula da quinta', plano: 'marcos-16', titulo: 'Marcos em 16 dias', dias: 16, inicio: '2026-12-20', fuso: ZONE, apelido: 'Ana', ...overrides };
}

/** Credenciais de um membro para as rotas que pedem acesso. */
const auth = (created) => ({ grupo: created.grupo.id, membro: created.membro.id, chave: created.membro.chave });

/** Cria um grupo e põe mais gente nele. */
async function groupWith(env, names = [], overrides = {}) {
  const owner = (await call(env, '/grupos/criar', newGroup(overrides))).body;
  const members = [];
  for (const apelido of names) {
    members.push((await call(env, '/grupos/entrar', { codigo: owner.grupo.codigo, apelido })).body);
  }
  return { owner, members };
}

test('criar grupo: confere tudo o que chega e devolve chave e convite', async () => {
  const env = makeEnv();
  const bad = async (overrides, motivo) => {
    const result = await call(env, '/grupos/criar', newGroup(overrides));
    assert.equal(result.status, 400, JSON.stringify(overrides));
    assert.equal(result.body.motivo, motivo, JSON.stringify(overrides));
  };
  await bad({ nome: ' ' }, 'nome');
  await bad({ nome: 'Grupo www.site.com' }, 'nome');
  await bad({ apelido: 'Ana http://x' }, 'apelido');
  await bad({ apelido: '21 99999-8888' }, 'apelido');
  await bad({ apelido: 'a'.repeat(21) }, 'apelido');
  await bad({ plano: 'Marcos 16' }, 'invalido');
  await bad({ dias: 0 }, 'invalido');
  await bad({ fuso: 'Lua/Base' }, 'invalido');
  await bad({ inicio: '2026-12-18' }, 'inicio');
  await bad({ inicio: '2027-01-30' }, 'inicio');
  await bad({ extra: 1 }, 'invalido');

  const result = await call(env, '/grupos/criar', newGroup({ nome: '  Célula   da quinta ', apelido: ' Ana ' }));
  assert.equal(result.status, 201);
  const { grupo, membro } = result.body;
  assert.ok(isEntityId(grupo.id) && isEntityId(membro.id) && isMemberKey(membro.chave));
  assert.ok(isInviteCode(grupo.codigo));
  assert.deepEqual(
    { nome: grupo.nome, apelido: membro.apelido, dono: grupo.dono, dia: grupo.dia, fase: grupo.fase, hoje: grupo.hoje, rodada: grupo.rodada, aberto: grupo.aberto },
    { nome: 'Célula da quinta', apelido: 'Ana', dono: true, dia: 0, fase: 'antes', hoje: '2026-12-19', rodada: 1, aberto: true },
  );
  // O banco guarda só o hash da chave, nunca a chave.
  const stored = env.GRUPOS.sqlite.prepare('SELECT chave FROM membros WHERE id = ?').get(membro.id);
  assert.equal(stored.chave, await hashMemberKey(membro.chave));
  assert.notEqual(stored.chave, membro.chave);
  // CORS: só o app.
  const other = await call(env, '/grupos/criar', newGroup(), { origin: 'https://site-estranho.example' });
  assert.equal(other.status, 403);
  assert.ok(GROUP_ROUTES.every((route) => route.startsWith('/grupos/')));
});

test('convite e entrada: apelido repetido, convite fechado e grupo cheio', async () => {
  const env = makeEnv();
  const { owner } = await groupWith(env);
  const code = owner.grupo.codigo;

  const invite = await call(env, '/grupos/convite', { codigo: `${code.slice(0, 4).toLowerCase()}-${code.slice(4)}` });
  assert.equal(invite.status, 200);
  assert.deepEqual(invite.body.membros, ['Ana']);
  assert.equal(invite.body.titulo, 'Marcos em 16 dias');
  // O convite não entrega nada de acesso: nem o id do grupo, nem chaves.
  assert.equal(JSON.stringify(invite.body).includes(owner.grupo.id), false);
  assert.equal((await call(env, '/grupos/convite', { codigo: 'ABCDEFGH' })).status, 404);
  assert.equal((await call(env, '/grupos/convite', { codigo: 'curto' })).status, 400);

  const joined = await call(env, '/grupos/entrar', { codigo: code, apelido: 'Bia' });
  assert.equal(joined.status, 201);
  assert.equal(joined.body.grupo.id, owner.grupo.id);
  assert.equal(joined.body.grupo.dono, false);
  const repeated = await call(env, '/grupos/entrar', { codigo: code, apelido: 'bIA' });
  assert.deepEqual([repeated.status, repeated.body.motivo], [409, 'apelido-em-uso']);

  // Quem criou fecha o convite; quem não criou não pode.
  assert.equal((await call(env, '/grupos/convites', { ...auth(joined.body), aberto: false })).body.motivo, 'so-dono');
  assert.equal((await call(env, '/grupos/convites', { ...auth(owner), aberto: false })).status, 200);
  const closed = await call(env, '/grupos/entrar', { codigo: code, apelido: 'Carlos' });
  assert.deepEqual([closed.status, closed.body.motivo], [403, 'convites-fechados']);
  assert.equal((await call(env, '/grupos/convite', { codigo: code })).body.aberto, false);
  await call(env, '/grupos/convites', { ...auth(owner), aberto: true });

  // Até 30 pessoas.
  for (let index = 3; index <= 30; index += 1) {
    assert.equal((await call(env, '/grupos/entrar', { codigo: code, apelido: `Pessoa ${index}` })).status, 201);
  }
  const full = await call(env, '/grupos/entrar', { codigo: code, apelido: 'Pessoa 31' });
  assert.deepEqual([full.status, full.body.motivo], [409, 'grupo-cheio']);
  assert.equal((await call(env, '/grupos/convite', { codigo: code })).body.cheio, true);
});

test('acesso: chave errada, chave de outro grupo e pedidos com campos estranhos', async () => {
  const env = makeEnv();
  const { owner } = await groupWith(env);
  const other = (await call(env, '/grupos/criar', newGroup({ nome: 'Outro grupo' }))).body;
  const wrongKey = await call(env, '/grupos/ver', { ...auth(owner), chave: other.membro.chave });
  assert.deepEqual([wrongKey.status, wrongKey.body.motivo], [401, 'sem-acesso']);
  const mixed = await call(env, '/grupos/ver', { grupo: owner.grupo.id, membro: other.membro.id, chave: other.membro.chave });
  assert.equal(mixed.status, 401);
  assert.equal((await call(env, '/grupos/ver', { ...auth(owner), extra: true })).status, 400);
  assert.equal((await call(env, '/grupos/ver', { ...auth(owner), chave: "x' OR 1=1 --" })).status, 400);
  assert.equal((await call(env, '/grupos/ver', auth(owner))).status, 200);
});

test('leituras, "hoje" no fuso do grupo, Amém e os últimos dias', async () => {
  const env = makeEnv();
  const { owner, members: [bia, carlos] } = await groupWith(env, ['Bia', 'Carlos'], { inicio: '2026-12-19' });
  const read = (member, dia, now = NOW) => call(env, '/grupos/ler', { ...auth(member), rodada: 1, dia }, { now });

  assert.equal((await read(owner, 0)).status, 400);
  assert.equal((await read(owner, 17)).status, 400);
  assert.equal((await call(env, '/grupos/ler', { ...auth(owner), rodada: 2, dia: 1 })).body.motivo, 'outra-rodada');
  assert.deepEqual((await read(owner, 1)).body, { ok: true, dia: 1, hoje: '2026-12-19' });
  // Repetir não duplica.
  await read(owner, 1);
  // 23:30 em Brasília (02:30 UTC do dia seguinte): ainda é dia 19 para o grupo.
  assert.equal((await read(bia, 1, Date.parse('2026-12-20T02:30:00Z'))).body.hoje, '2026-12-19');

  // Amém: não para si, não para quem não leu, e só uma vez por pessoa.
  assert.equal((await call(env, '/grupos/amem', { ...auth(bia), para: bia.membro.id })).status, 400);
  assert.equal((await call(env, '/grupos/amem', { ...auth(bia), para: carlos.membro.id })).body.motivo, 'sem-leitura');
  assert.deepEqual((await call(env, '/grupos/amem', { ...auth(bia), para: owner.membro.id })).body, { ok: true, para: owner.membro.id, total: 1, seu: true });
  assert.equal((await call(env, '/grupos/amem', { ...auth(bia), para: owner.membro.id })).body.total, 1);
  assert.equal((await call(env, '/grupos/amem', { ...auth(carlos), para: owner.membro.id })).body.total, 2);
  assert.equal((await call(env, '/grupos/amem', { ...auth(carlos), para: owner.membro.id, desfazer: true })).body.total, 1);

  const view = (await call(env, '/grupos/ver', auth(owner))).body;
  assert.deepEqual(view.membros.map((member) => [member.apelido, member.dono, member.voce, member.hoje?.dia ?? null, member.ultimoDia]), [
    ['Ana', true, true, 1, 1],
    ['Bia', false, false, 1, 1],
    ['Carlos', false, false, null, 0],
  ]);
  assert.deepEqual(view.amens, { [owner.membro.id]: 1 });
  assert.deepEqual(view.recebidos, [bia.membro.id]);
  assert.deepEqual(view.meusAmens, []);
  assert.deepEqual(view.dias, [{ dia: 1, leram: 2 }]);
  assert.equal(view.grupo.fase, 'lendo');

  // Três dias depois: "Os dias até aqui" mostra do dia 1 ao 4, com zeros onde ninguém leu.
  const later = NOW + 3 * DAY;
  await read(bia, 2, later);
  const after = (await call(env, '/grupos/ver', auth(owner), { now: later })).body;
  assert.equal(after.grupo.dia, 4);
  assert.deepEqual(after.dias, [{ dia: 1, leram: 2 }, { dia: 2, leram: 1 }, { dia: 3, leram: 0 }, { dia: 4, leram: 0 }]);
  // Quem leu hoje é por data do grupo, não pelo número do dia (Bia leu o Dia 2 hoje).
  assert.deepEqual(after.membros.map((member) => member.hoje?.dia ?? null), [null, 2, null]);
  // Amém de ontem não aparece hoje.
  assert.deepEqual(after.amens, {});

  // Resumo para a notificação (de quem pede, sem o próprio nome).
  const summary = (await call(env, '/grupos/resumo', auth(carlos), { now: later })).body;
  assert.deepEqual(summary, { nome: 'Célula da quinta', plano: 'marcos-16', rodada: 1, dia: 4, dias: 16, fase: 'lendo', total: 3, voceLeu: false, leramHoje: ['Bia'] });

  // Cada pedido gasta poucos acessos ao banco (o plano gratuito permite 50 por pedido).
  env.GRUPOS.stats.calls = 0;
  await call(env, '/grupos/ver', auth(owner), { now: later });
  assert.ok(env.GRUPOS.stats.calls <= 2, `ver usou ${env.GRUPOS.stats.calls} pedidos`);
});

test('apelido, remover, sair e o grupo passando para outra pessoa', async () => {
  const env = makeEnv();
  const { owner, members: [bia, carlos] } = await groupWith(env, ['Bia', 'Carlos'], { inicio: '2026-12-19' });
  assert.equal((await call(env, '/grupos/apelido', { ...auth(bia), apelido: 'carlos' })).body.motivo, 'apelido-em-uso');
  assert.deepEqual((await call(env, '/grupos/apelido', { ...auth(bia), apelido: 'Bia Souza' })).body, { ok: true, apelido: 'Bia Souza' });

  // Só quem criou remove; ninguém remove a si mesmo por essa rota.
  assert.equal((await call(env, '/grupos/remover', { ...auth(bia), alvo: carlos.membro.id })).body.motivo, 'so-dono');
  assert.equal((await call(env, '/grupos/remover', { ...auth(owner), alvo: owner.membro.id })).status, 400);
  await call(env, '/grupos/ler', { ...auth(carlos), rodada: 1, dia: 1 });
  assert.equal((await call(env, '/grupos/remover', { ...auth(owner), alvo: carlos.membro.id })).status, 200);
  assert.equal((await call(env, '/grupos/ver', auth(carlos))).status, 401);
  assert.equal(env.GRUPOS.sqlite.prepare('SELECT COUNT(*) AS n FROM leituras WHERE membro = ?').get(carlos.membro.id).n, 0);

  // Quem criou sai: o grupo passa para quem entrou primeiro.
  assert.deepEqual((await call(env, '/grupos/sair', auth(owner))).body, { ok: true, grupoApagado: false });
  assert.equal((await call(env, '/grupos/ver', auth(bia))).body.grupo.dono, true);
  // O último a sair apaga o grupo inteiro.
  assert.deepEqual((await call(env, '/grupos/sair', auth(bia))).body, { ok: true, grupoApagado: true });
  assert.equal((await call(env, '/grupos/convite', { codigo: owner.grupo.codigo })).status, 404);
  for (const table of ['grupos', 'membros', 'leituras', 'amens']) {
    assert.equal(env.GRUPOS.sqlite.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n, 0, table);
  }
});

test('próximo plano: só depois do fim, com nova rodada', async () => {
  const env = makeEnv();
  const { owner, members: [bia] } = await groupWith(env, ['Bia'], { inicio: '2026-12-19', dias: 3 });
  const next = { ...auth(owner), plano: 'salmos-30', titulo: 'Salmos em 30 dias', dias: 30, inicio: '2026-12-22' };
  assert.equal((await call(env, '/grupos/plano', next)).body.motivo, 'plano-em-andamento');
  await call(env, '/grupos/ler', { ...auth(bia), rodada: 1, dia: 3 });
  const end = NOW + 3 * DAY;
  assert.equal((await call(env, '/grupos/plano', { ...next, ...auth(bia) }, { now: end })).body.motivo, 'so-dono');
  const changed = await call(env, '/grupos/plano', next, { now: end });
  assert.equal(changed.status, 200);
  assert.deepEqual([changed.body.grupo.plano, changed.body.grupo.rodada, changed.body.grupo.dia], ['salmos-30', 2, 1]);
  // Leitura da rodada anterior não vale mais; o andamento de cada um recomeça.
  assert.equal((await call(env, '/grupos/ler', { ...auth(bia), rodada: 1, dia: 1 }, { now: end })).body.motivo, 'outra-rodada');
  const view = (await call(env, '/grupos/ver', auth(bia), { now: end })).body;
  assert.deepEqual(view.membros.map((member) => member.ultimoDia), [0, 0]);
});

test('limpeza diária: grupos parados há 90 dias e Amém antigos', async () => {
  const db = createFakeD1();
  const env = makeEnv(db);
  const { owner } = await groupWith(env, ['Bia'], { inicio: '2026-12-19' });
  const fresh = (await call(env, '/grupos/criar', newGroup({ nome: 'Grupo ativo', inicio: '2026-12-19' }))).body;
  await call(env, '/grupos/ler', { ...auth(owner), rodada: 1, dia: 1 });
  // O primeiro grupo ficou parado: último movimento há 91 dias.
  db.sqlite.prepare('UPDATE grupos SET ativo = ? WHERE id = ?').run('2026-09-19', owner.grupo.id);
  db.sqlite.prepare("INSERT INTO amens (grupo, data, de, para, em) VALUES (?, '2026-11-01', 'a', 'b', 'x')").run(fresh.grupo.id);
  assert.equal(isCleanupSlot(Date.parse('2026-12-19T06:00:00Z')), true);
  assert.equal(isCleanupSlot(Date.parse('2026-12-19T06:30:00Z')), false);
  assert.equal(isCleanupSlot(Date.parse('2026-12-19T09:00:00Z')), false);
  const removed = await runGroupCleanup(db, NOW);
  assert.deepEqual(removed, { grupos: 1, amens: 1 });
  assert.equal((await call(env, '/grupos/ver', auth(owner))).status, 401);
  assert.equal((await call(env, '/grupos/ver', auth(fresh))).status, 200);
  assert.equal(db.sqlite.prepare('SELECT COUNT(*) AS n FROM leituras').get().n, 0);

  // No cron, a limpeza roda na rodada das 06:00 UTC e gasta 1 pedido do orçamento dos avisos.
  const logs = [];
  const realLog = console.log;
  console.log = (line) => logs.push(line);
  try {
    await runScheduled({ ...env, SUBS: { list: async () => ({ keys: [], list_complete: true }) } }, Date.parse('2026-12-19T06:00:00Z'));
  } finally {
    console.log = realLog;
  }
  assert.ok(logs.some((line) => String(line).includes('limpezaGrupos')));
});

test('sem banco ligado, com limite do D1 e na página de conferência', async () => {
  const noDb = await call({ ALLOWED_ORIGINS: ORIGIN }, '/grupos/criar', newGroup());
  assert.deepEqual([noDb.status, noDb.body.motivo], [503, 'indisponivel']);
  const limited = createFakeD1({ fail: () => new Error("D1_ERROR: Your account has exceeded D1's free tier daily row read limit.") });
  const limit = await call(makeEnv(limited), '/grupos/convite', { codigo: 'ABCDEFGH' });
  assert.deepEqual([limit.status, limit.body.motivo], [503, 'limite']);

  const health = async (env) => (await (await worker.fetch(new Request('https://w.example/'), env)).json()).grupos;
  assert.equal(await health({}), 'ausente');
  assert.equal(await health({ GRUPOS: createFakeD1() }), 'ok');
  assert.equal(await health({ GRUPOS: createFakeD1({ schema: '' }) }), 'sem-tabelas');
});

test('código do convite: 8 letras do alfabeto sem letras parecidas', () => {
  const seen = new Set();
  for (let index = 0; index < 500; index += 1) {
    const code = randomInviteCode();
    assert.ok(isInviteCode(code), code);
    seen.add(code);
  }
  assert.equal(seen.size, 500);
  for (const letter of '01ILO') assert.equal(INVITE_ALPHABET.includes(letter), false);
});
