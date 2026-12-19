// Grupo de leitura no app: regras puras (src/group.mjs e src/group-rules.mjs), conversa com o
// servidor (src/group-api.mjs), armazenamento (src/group-store.mjs), backup e a linha do grupo
// na notificação do sw.js.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

import { createBackup, validateBackup } from '../src/bible-core.mjs';
import {
  GROUP_STATE_KEY,
  amenMessage,
  applyGroupView,
  avatarInitial,
  avatarTone,
  dropGroupReadings,
  emptyGroupState,
  groupBackup,
  groupInviteMessage,
  groupMemberRows,
  groupNotificationLine,
  groupStartChoices,
  groupTodaySummary,
  isInGroup,
  joinedGroupState,
  markAmensSeen,
  needsPlanSync,
  normalizeGroupState,
  queueGroupReading,
  startLabel,
  unseenAmens,
  withGroupInfo,
} from '../src/group.mjs';
import { GroupApiError, createGroupApi, isGroupServer } from '../src/group-api.mjs';
import { newestGroupState, readGroupDb, readGroupMirror, writeGroupState } from '../src/group-store.mjs';
import {
  groupInviteLink,
  joinNames,
  parseGroupLink,
  validateGroupName,
  validateNickname,
} from '../src/group-rules.mjs';
import { startPlan, emptyPlanState } from '../src/plans.mjs';
import { writePlanState } from '../src/plan-store.mjs';
import { dateKey } from '../src/streak.mjs';
import { fakeIndexedDB } from './fake-indexeddb.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

// Identificadores no formato do servidor (16 caracteres) e chave do membro (43).
const GROUP_ID = 'G'.repeat(16);
const ME = 'a'.repeat(16);
const BIA = 'b'.repeat(16);
const ANA = 'c'.repeat(16);
const CARLOS = 'd'.repeat(16);
const KEY = 'k'.repeat(43);

/** Grupo como o servidor devolve. */
function serverGroup(extra = {}) {
  return {
    id: GROUP_ID, codigo: 'K7P2M9QX', nome: 'Célula da quinta', plano: 'marcos-16', titulo: 'Marcos em 16 dias',
    dias: 16, inicio: '2026-12-17', fuso: 'America/Sao_Paulo', rodada: 1, aberto: true, dono: true,
    hoje: '2026-12-19', dia: 3, fase: 'lendo', ...extra,
  };
}

/** Estado de quem acabou de criar o grupo. */
function joined() {
  return joinedGroupState('https://notificacoes.exemplo.workers.dev', {
    grupo: serverGroup(),
    membro: { id: ME, chave: KEY, apelido: 'João' },
  });
}

/** Tela do grupo como /grupos/ver devolve. */
function serverView(extra = {}) {
  return {
    grupo: serverGroup(),
    voce: ME,
    membros: [
      { id: ME, apelido: 'João', dono: true, voce: true, ultimoDia: 2, hoje: null },
      { id: BIA, apelido: 'Bia', dono: false, voce: false, ultimoDia: 3, hoje: { dia: 3, em: '2026-12-19T09:40:00.000Z' } },
      { id: ANA, apelido: 'Ana', dono: false, voce: false, ultimoDia: 3, hoje: { dia: 3, em: '2026-12-19T09:12:00.000Z' } },
      { id: CARLOS, apelido: 'Carlos', dono: false, voce: false, ultimoDia: 1, hoje: null },
    ],
    amens: { [BIA]: 2 },
    meusAmens: [BIA],
    recebidos: [],
    dias: [{ dia: 1, leram: 4 }, { dia: 2, leram: 3 }, { dia: 3, leram: 2 }],
    ...extra,
  };
}

test('estado: confere o que vem do armazenamento e descarta o que não confere', () => {
  assert.deepEqual(normalizeGroupState(null), emptyGroupState());
  assert.equal(isInGroup(normalizeGroupState({ grupo: serverGroup(), membro: { id: ME, chave: 'curta', apelido: 'João' } })), false);
  assert.equal(isInGroup(normalizeGroupState({ grupo: { ...serverGroup(), id: 'x' }, membro: { id: ME, chave: KEY, apelido: 'João' } })), false);

  const state = joined();
  assert.equal(isInGroup(state), true);
  // Do grupo, guarda só o que não muda de um dia para o outro.
  assert.equal('hoje' in state.grupo, false);
  assert.equal(state.grupo.dono, true);
  assert.equal(state.alinhado, 0);
  assert.equal(needsPlanSync(state), true);
  assert.equal(needsPlanSync({ ...state, alinhado: 1 }), false);

  // Ida e volta pelo armazenamento sem perder nada.
  const stored = JSON.parse(JSON.stringify({ ...state, alinhado: 1, pendentes: [{ rodada: 1, dia: 2 }, { rodada: 1, dia: 'x' }] }));
  const again = normalizeGroupState(stored);
  assert.deepEqual(again.pendentes, [{ rodada: 1, dia: 2 }]);
  assert.equal(again.alinhado, 1);
  // A tela guardada de outro grupo não vale.
  assert.equal(normalizeGroupState({ ...stored, visao: { grupo: { id: 'outro' } } }).visao, null);
});

test('tela do grupo: nome, rodada e apelido vêm do servidor; plano novo pede "Começar junto"', () => {
  const state = { ...joined(), alinhado: 1 };
  const view = serverView({ grupo: serverGroup({ nome: 'Célula de quinta', aberto: false }) });
  view.membros[0].apelido = 'Joãozinho';
  const next = applyGroupView(state, view, '2026-12-19T10:00:00.000Z');
  assert.equal(next.grupo.nome, 'Célula de quinta');
  assert.equal(next.grupo.aberto, false);
  assert.equal(next.membro.apelido, 'Joãozinho');
  assert.equal(next.membro.chave, KEY);
  assert.equal(next.visaoEm, '2026-12-19T10:00:00.000Z');
  // Tela de outro grupo é ignorada.
  assert.equal(applyGroupView(state, serverView({ grupo: serverGroup({ id: 'H'.repeat(16) }) }), 'x'), state);

  // Quem criou escolheu o próximo plano: rodada 2, e este aparelho ainda não preparou.
  const nextPlan = withGroupInfo(next, serverGroup({ plano: 'salmos-30', titulo: 'Salmos em 30 dias', dias: 30, rodada: 2, inicio: '2027-01-04' }));
  assert.equal(nextPlan.grupo.plano, 'salmos-30');
  assert.equal(needsPlanSync(nextPlan), true);
});

test('fila de leituras: guarda sem repetir, por rodada, e tira só o que foi enviado', () => {
  let state = { ...joined(), alinhado: 1 };
  state = queueGroupReading(state, 3);
  state = queueGroupReading(state, 3);
  state = queueGroupReading(state, 4);
  assert.deepEqual(state.pendentes, [{ rodada: 1, dia: 3 }, { rodada: 1, dia: 4 }]);
  assert.equal(queueGroupReading(emptyGroupState(), 1).pendentes.length, 0);
  state = dropGroupReadings(state, [{ rodada: 1, dia: 3 }]);
  assert.deepEqual(state.pendentes, [{ rodada: 1, dia: 4 }]);
});

test('hoje no grupo: quem leu primeiro, pela hora; você por último; ninguém aparece como atrasado', () => {
  const view = serverView();
  const time = (iso) => iso.slice(11, 16);
  const rows = groupMemberRows(view, time);
  assert.deepEqual(rows.map((row) => row.apelido), ['Ana', 'Bia', 'Carlos', 'João']);
  assert.equal(rows[0].status, 'Leu às 09:12');
  assert.equal(rows[2].status, 'Ainda não leu hoje');
  assert.equal(rows[3].status, 'A leitura de hoje está esperando');
  // "Amém" só para quem já leu, e nunca para si mesmo.
  assert.deepEqual(rows.map((row) => row.canAmen), [true, true, false, false]);
  assert.equal(rows[1].amenCount, 2);
  assert.equal(rows[1].amenMine, true);
  // Quem leu outro dia do plano hoje (no seu ritmo).
  view.membros[3].hoje = { dia: 1, em: '2026-12-19T11:00:00.000Z' };
  assert.equal(groupMemberRows(view, time).find((row) => row.apelido === 'Carlos').status, 'Leu o Dia 1 hoje');
  // Nenhum texto fala em atraso.
  for (const row of groupMemberRows(view, time)) assert.doesNotMatch(row.status, /atras/i);

  assert.deepEqual(groupTodaySummary(serverView()), { read: 2, total: 4, text: '2 de 4 já leram hoje' });
  assert.equal(groupTodaySummary({ membros: [] }).text, 'Ninguém leu ainda hoje');
  assert.equal(groupTodaySummary(null).total, 0);

  // Antes do começo e depois do fim.
  const before = serverView({ grupo: serverGroup({ fase: 'antes' }) });
  assert.equal(groupMemberRows(before, time).find((row) => row.self).status, 'Criou o grupo');
  const after = serverView({ grupo: serverGroup({ fase: 'terminado' }) });
  assert.equal(groupMemberRows(after, time).find((row) => row.apelido === 'Carlos').status, 'Leu 1 de 16 dias');
  assert.equal(groupMemberRows(after, time).some((row) => row.canAmen), false);
});

test('Amém recebido: avisa uma vez por pessoa e por dia', () => {
  let state = { ...joined(), alinhado: 1 };
  const view = serverView({ recebidos: [BIA, ANA, 'z'.repeat(16)] });
  const fresh = unseenAmens(state, view);
  assert.deepEqual(fresh.names, ['Bia', 'Ana']);
  assert.equal(amenMessage(fresh.names), 'Bia e Ana disseram Amém pela sua leitura');
  assert.equal(amenMessage(['Bia']), 'Bia disse Amém pela sua leitura');
  state = markAmensSeen(state, view.grupo.hoje, fresh.ids);
  assert.deepEqual(unseenAmens(state, view).ids, []);
  // No dia seguinte, a lista começa de novo.
  const tomorrow = serverView({ grupo: serverGroup({ hoje: '2026-12-20' }), recebidos: [BIA] });
  assert.deepEqual(unseenAmens(state, tomorrow).names, ['Bia']);
});

test('começo, convite e textos', () => {
  // Sábado: hoje, amanhã (domingo) e a segunda seguinte.
  assert.deepEqual(groupStartChoices('2026-12-19').map((choice) => choice.date), ['2026-12-19', '2026-12-20', '2026-12-21']);
  // Domingo: a segunda é amanhã, então a opção vira a segunda da outra semana.
  assert.deepEqual(groupStartChoices('2026-12-20').map((choice) => choice.date), ['2026-12-20', '2026-12-21', '2026-12-28']);
  assert.equal(startLabel('2026-12-20', '2026-12-19', () => 'x'), 'amanhã');
  assert.equal(startLabel('2026-12-25', '2026-12-19', () => '25 de dezembro'), '25 de dezembro');

  const link = groupInviteLink('https://mdsscml.github.io/Biblia-viva/', 'K7P2M9QX');
  assert.equal(link, 'https://mdsscml.github.io/Biblia-viva/?grupo=K7P2M9QX');
  assert.equal(parseGroupLink('?grupo=k7p2-m9qx'), 'K7P2M9QX');
  assert.equal(parseGroupLink('?grupo=curto'), null);
  assert.equal(parseGroupLink(''), null);
  assert.equal(
    groupInviteMessage({ nome: 'Célula da quinta', titulo: 'Marcos em 16 dias', dias: 16, minutos: 4, quando: 'amanhã', link }),
    `Vamos ler Marcos em 16 dias juntos no grupo Célula da quinta? São 16 dias, uns 4 minutos por dia, a partir de amanhã. Entre aqui: ${link}`,
  );
  assert.equal(joinNames(['Ana', 'Bia', 'Lúcia', 'Carlos', 'Rute']), 'Ana, Bia, Lúcia e mais 2');

  assert.equal(avatarInitial('  ébano'), 'É');
  assert.equal(avatarInitial('🙂 Rute'), 'R');
  assert.equal(avatarTone(BIA), avatarTone(BIA));
  assert.ok(avatarTone(BIA) >= 0 && avatarTone(BIA) < 6);

  assert.equal(validateNickname('  João  ').value, 'João');
  assert.equal(validateNickname('zap 21999998888').ok, false);
  assert.equal(validateNickname('www.site.com').ok, false);
  assert.equal(validateGroupName('Célula da quinta (jovens)').ok, true);
  assert.equal(validateGroupName('A').ok, false);
});

test('notificação: linha de quem já leu, só durante o plano e se você ainda não leu', () => {
  assert.equal(groupNotificationLine({ fase: 'lendo', voceLeu: false, leramHoje: ['Bia', 'Ana'] }), 'Bia e Ana já leram hoje.');
  assert.equal(groupNotificationLine({ fase: 'lendo', voceLeu: false, leramHoje: ['Bia'] }), 'Bia já leu hoje.');
  assert.equal(groupNotificationLine({ fase: 'lendo', voceLeu: true, leramHoje: ['Bia'] }), '');
  assert.equal(groupNotificationLine({ fase: 'antes', voceLeu: false, leramHoje: ['Bia'] }), '');
  assert.equal(groupNotificationLine({ fase: 'lendo', voceLeu: false, leramHoje: [] }), '');
  assert.equal(groupNotificationLine(null), '');
});

test('servidor: POST com JSON, sem cookies; erros viram GroupApiError com o motivo', async () => {
  assert.equal(isGroupServer('https://x.workers.dev'), true);
  assert.equal(isGroupServer('http://127.0.0.1:8787'), true);
  assert.equal(isGroupServer('http://exemplo.com'), false);
  assert.equal(isGroupServer(''), false);

  const calls = [];
  const api = createGroupApi({
    baseUrl: 'https://x.workers.dev/',
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      if (url.endsWith('/grupos/entrar')) return { ok: false, status: 409, json: async () => ({ error: 'Já tem alguém com esse apelido no grupo.', motivo: 'apelido-em-uso' }) };
      if (url.endsWith('/grupos/ver')) return { ok: false, status: 502, json: async () => { throw new SyntaxError('html'); } };
      if (url.endsWith('/grupos/sair')) throw new TypeError('Failed to fetch');
      return { ok: true, status: 200, json: async () => ({ nome: 'Célula' }) };
    },
  });
  assert.deepEqual(await api.convite({ codigo: 'K7P2M9QX' }), { nome: 'Célula' });
  assert.equal(calls[0].url, 'https://x.workers.dev/grupos/convite');
  assert.equal(calls[0].options.method, 'POST');
  assert.equal(calls[0].options.credentials, 'omit');
  assert.equal(calls[0].options.body, '{"codigo":"K7P2M9QX"}');

  await assert.rejects(api.entrar({ codigo: 'K7P2M9QX', apelido: 'Ana' }), (error) => error instanceof GroupApiError && error.status === 409 && error.motivo === 'apelido-em-uso');
  await assert.rejects(api.ver({}), (error) => error.motivo === 'indisponivel');
  await assert.rejects(api.sair({}), (error) => error.motivo === 'rede' && /internet/.test(error.message));
});

test('armazenamento: IndexedDB e localStorage; vale a cópia mais nova; sair apaga as duas', async () => {
  const db = fakeIndexedDB();
  const storage = new Map();
  const local = { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: (key) => storage.delete(key) };
  const state = { ...joined(), alinhado: 1, updatedAt: '2026-12-19T10:00:00.000Z' };
  const saved = await writeGroupState(state, { indexedDBImpl: db, storage: local });
  assert.deepEqual(saved, { db: true, storage: true });
  assert.deepEqual(await readGroupDb({ indexedDBImpl: db }), state);
  assert.deepEqual(readGroupMirror(local), state);
  // O plano continua na mesma tabela, em outra chave.
  await writePlanState({ ...emptyPlanState(), updatedAt: 'x' }, { indexedDBImpl: db, storage: null });
  assert.deepEqual(await readGroupDb({ indexedDBImpl: db }), state);

  const newer = { ...state, updatedAt: '2026-12-19T11:00:00.000Z' };
  assert.equal(newestGroupState(state, newer), newer);
  assert.equal(newestGroupState(null, newer), newer);
  assert.equal(newestGroupState(state, null), state);

  await writeGroupState(null, { indexedDBImpl: db, storage: local });
  assert.equal(await readGroupDb({ indexedDBImpl: db }), null);
  assert.equal(readGroupMirror(local), null);
  // Sem IndexedDB: fica só no localStorage.
  assert.deepEqual(await writeGroupState(state, { indexedDBImpl: undefined, storage: local }), { db: false, storage: true });
  assert.equal(readGroupMirror({ getItem: () => '{quebrado' }), null);
});

test('backup: leva o grupo (sem a tela guardada nem a fila); backup antigo continua valendo', () => {
  const state = { ...joined(), alinhado: 1, pendentes: [{ rodada: 1, dia: 2 }], visao: serverView(), visaoEm: 'x' };
  const copy = groupBackup(state);
  assert.equal(copy.visao, undefined);
  assert.equal(copy.pendentes, undefined);
  assert.equal(groupBackup(emptyGroupState()), null);
  const backup = createBackup({ favorites: [], notes: {}, completedDays: [], position: null, group: copy }, '2026-12-19T10:00:00.000Z');
  const checked = validateBackup(JSON.parse(JSON.stringify(backup)));
  assert.equal(isInGroup(normalizeGroupState(checked.group)), true);
  assert.equal(normalizeGroupState(checked.group).membro.chave, KEY);
  assert.equal('group' in validateBackup({ ...backup, group: ['lixo'] }), false);
  assert.equal('group' in createBackup({ favorites: [], notes: {}, completedDays: [], position: null, group: null }), false);
});

/** Carrega o sw.js num ambiente falso, com IndexedDB e um fetch dado. */
function loadServiceWorker(indexedDB, fetchImpl) {
  const listeners = new Map();
  const shown = [];
  const scope = 'https://mdsscml.github.io/Biblia-viva/';
  const plansData = JSON.parse(read('data/planos.json'));
  const files = { './data/planos.json': plansData, './data/versiculos-notificacao.json': JSON.parse(read('data/versiculos-notificacao.json')) };
  const self = {
    location: new URL('sw.js', scope),
    registration: { scope, showNotification: async (title, options) => { shown.push({ title, options }); } },
    clients: { matchAll: async () => [], openWindow: async () => {}, claim: async () => {} },
    addEventListener: (name, callback) => listeners.set(name, callback),
    skipWaiting: async () => {},
  };
  const context = vm.createContext({
    self, URL, Date, Math, Promise, Array, Number, String, setTimeout, clearTimeout, indexedDB,
    caches: { open: async () => ({ match: async (url) => (files[url] ? { json: async () => files[url] } : undefined) }) },
    fetch: fetchImpl,
  });
  vm.runInContext(read('sw.js'), context);
  const dispatch = async (name, event = {}) => {
    const pending = [];
    listeners.get(name)({ ...event, waitUntil: (promise) => pending.push(promise) });
    await Promise.all(pending);
  };
  return { dispatch, shown, context };
}

test('sw.js: a regra da linha do grupo é a mesma do app', () => {
  const sw = loadServiceWorker(undefined, async () => { throw new Error('sem rede'); });
  const names = ['Ana', 'Bia', 'Lúcia', 'Carlos', 'Rute'];
  for (const fase of ['antes', 'lendo', 'terminado']) {
    for (const voceLeu of [true, false]) {
      for (let count = 0; count <= names.length; count += 1) {
        const summary = { fase, voceLeu, leramHoje: names.slice(0, count) };
        assert.equal(sw.context.groupLineFor(summary), groupNotificationLine(summary), JSON.stringify(summary));
      }
    }
  }
  assert.equal(sw.context.groupLineFor(null), '');
  // Mesma chave do IndexedDB que o app usa.
  assert.equal(read('sw.js').match(/const GROUP_STATE_KEY = '([^']+)';/)[1], GROUP_STATE_KEY);
});

test('sw.js: com o plano do grupo, a notificação traz o grupo e quem já leu hoje', async () => {
  const today = dateKey(new Date());
  const plans = JSON.parse(read('data/planos.json')).plans;
  const db = fakeIndexedDB();
  await writePlanState({ ...startPlan(emptyPlanState(), plans, 'marcos-16', today), updatedAt: 'x' }, { indexedDBImpl: db, storage: null });
  await writeGroupState({ ...joined(), alinhado: 1, updatedAt: 'x' }, { indexedDBImpl: db, storage: null });

  const requests = [];
  const summary = { nome: 'Célula da quinta', plano: 'marcos-16', rodada: 1, dia: 3, dias: 16, fase: 'lendo', total: 4, voceLeu: false, leramHoje: ['Bia', 'Ana'] };
  const sw = loadServiceWorker(db, async (url, options) => {
    requests.push({ url, body: JSON.parse(options.body), credentials: options.credentials });
    return { ok: true, json: async () => summary };
  });
  await sw.dispatch('push');
  assert.equal(requests[0].url, 'https://notificacoes.exemplo.workers.dev/grupos/resumo');
  assert.deepEqual(requests[0].body, { grupo: GROUP_ID, membro: ME, chave: KEY });
  assert.equal(requests[0].credentials, 'omit');
  assert.equal(sw.shown[0].title, 'Dia 1 de 16 · Célula da quinta');
  assert.equal(sw.shown[0].options.body, 'Marcos 1 · 4 min. João Batista, o batismo e os primeiros discípulos. Bia e Ana já leram hoje.');
  assert.equal(sw.shown[0].options.data.url, './?leitura=marcos-16');

  // Sem internet (ou servidor fora do ar): a notificação do plano sai igual, sem o grupo.
  const offline = loadServiceWorker(db, async () => { throw new TypeError('Failed to fetch'); });
  await offline.dispatch('push');
  assert.equal(offline.shown[0].title, 'Dia 1 de 16 · Marcos em 16 dias');
  assert.equal(offline.shown[0].options.body, 'Marcos 1 · 4 min. João Batista, o batismo e os primeiros discípulos.');

  // Grupo com outro plano (ou plano novo ainda não começado junto): nem pergunta ao servidor.
  const other = fakeIndexedDB();
  await writePlanState({ ...startPlan(emptyPlanState(), plans, 'marcos-16', today), updatedAt: 'x' }, { indexedDBImpl: other, storage: null });
  await writeGroupState({ ...joined(), alinhado: 0, updatedAt: 'x' }, { indexedDBImpl: other, storage: null });
  let asked = false;
  const unaligned = loadServiceWorker(other, async () => { asked = true; return { ok: true, json: async () => summary }; });
  await unaligned.dispatch('push');
  assert.equal(asked, false);
  assert.equal(unaligned.shown[0].title, 'Dia 1 de 16 · Marcos em 16 dias');
});
