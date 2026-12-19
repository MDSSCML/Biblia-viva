// Planos de leitura: dados (data/planos.json conferido com a BPM), regras (src/plans.mjs) e
// armazenamento (src/plan-store.mjs, com um IndexedDB falso).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import {
  LEGACY_PLAN_ID,
  PLAN_GROUPS,
  addDays,
  completeDay,
  daysBetween,
  easterDate,
  emptyPlanState,
  idealStart,
  isPlanAvailable,
  leavePlan,
  markPlanReading,
  migrateLegacyProgress,
  newestPlanState,
  normalizePlanState,
  nthSunday,
  parsePlanLink,
  planInviteLink,
  planInviteMessage,
  planNotification,
  planStatus,
  readingContext,
  restartPlan,
  seasonWindow,
  startPlan,
  yearPlanHighlight,
} from '../src/plans.mjs';
import {
  PLAN_DB_NAME,
  PLAN_DB_STORE,
  PLAN_DB_VERSION,
  PLAN_STATE_KEY,
  PLAN_STORAGE_KEY,
  readPlanDb,
  readPlanMirror,
  writePlanState,
} from '../src/plan-store.mjs';
import { createBackup, validateBackup } from '../src/bible-core.mjs';
import { formatPlanDate, formatPlanDayMonth } from '../src/plan-card.mjs';
import { fakeIndexedDB } from './fake-indexeddb.mjs';
import { readBpmCorpus } from './usfx-corpus.mjs';

const data = JSON.parse(readFileSync(new URL('../data/planos.json', import.meta.url), 'utf8'));
const plans = data.plans;
const plan = (id) => plans.find((item) => item.id === id);

function memoryStorage() {
  const map = new Map();
  return { map, getItem: (key) => (map.has(key) ? map.get(key) : null), setItem: (key, value) => map.set(key, String(value)) };
}

test('planos: cada leitura existe na BPM, sem capítulo pulado ou repetido, e os minutos batem', () => {
  const corpus = readBpmCorpus();
  const wordsOf = (reference) => {
    const [bookId, chapter] = reference.split('.');
    return corpus.get(bookId).get(Number(chapter)).reduce((sum, verse) => sum + verse.text.split(/\s+/).filter(Boolean).length, 0);
  };
  const allChapters = (books) => books.flatMap((bookId) => [...corpus.get(bookId).keys()].sort((a, b) => a - b).map((chapter) => `${bookId}.${chapter}`));
  const ids = new Set();
  for (const item of plans) {
    assert.match(item.id, /^[a-z0-9-]+$/);
    assert.ok(!ids.has(item.id), `id repetido: ${item.id}`);
    ids.add(item.id);
    assert.ok(PLAN_GROUPS.some((group) => group.id === item.group), `${item.id}: grupo`);
    assert.ok(item.title && item.description && item.summary && item.eyebrow && item.short, `${item.id}: textos`);
    for (const day of item.days) {
      assert.ok(day.readings.length > 0);
      for (const reference of day.readings) assert.ok(wordsOf(reference) > 0, `${item.id}: ${reference}`);
      const minutes = Math.max(1, Math.round(day.readings.reduce((sum, ref) => sum + wordsOf(ref), 0) / data.wordsPerMinute));
      assert.equal(day.minutes, minutes, `${item.id}: minutos de ${day.label}`);
      assert.ok(day.label.length > 0);
    }
    assert.equal(item.chapters, item.days.reduce((sum, day) => sum + day.readings.length, 0));
  }
  // Livros inteiros, em ordem, sem pular nem repetir.
  const flat = (id) => plan(id).days.flatMap((day) => day.readings);
  assert.deepEqual(flat('salmos-30'), allChapters(['PSA']));
  assert.deepEqual(flat('proverbios-31'), allChapters(['PRO']));
  assert.deepEqual(flat('marcos-16'), allChapters(['MRK']));
  assert.deepEqual(flat('biblia-1-ano'), allChapters([...corpus.keys()]));
  assert.equal(flat('biblia-1-ano').length, 1189);
  assert.equal(plan('biblia-1-ano').days.length, 365);
  assert.equal(flat('nt-90').length, 260);
  assert.equal(flat('nt-90')[0], 'MAT.1');
  assert.equal(flat('nt-90').at(-1), 'REV.22');
  // O plano antigo continua igual (quem tinha progresso nele não perde nada).
  assert.deepEqual(flat(LEGACY_PLAN_ID), ['JHN.1', 'JHN.3', 'PSA.23', 'ISA.40', 'JOS.1', '1CO.13', 'ROM.8']);
  assert.equal(plan(LEGACY_PLAN_ID).title, 'Sete dias de esperança');
  // Dias equilibrados: nenhum dia de livro inteiro passa muito da média.
  for (const id of ['salmos-30', 'nt-90', 'biblia-1-ano']) {
    for (const day of plan(id).days) assert.ok(day.minutes <= plan(id).minutesPerDay * 2.2, `${id}: ${day.label} longo demais`);
  }
  assert.equal(plan('marcos-16').days[3].about, 'Parábolas e a tempestade acalmada');
});

test('estado: confere o que vem do armazenamento e descarta o que não confere', () => {
  assert.deepEqual(normalizePlanState(null, plans), emptyPlanState());
  assert.deepEqual(normalizePlanState('lixo', plans), emptyPlanState());
  const state = normalizePlanState({
    activeId: 'marcos-16',
    notifyMode: 'verse',
    updatedAt: '2026-12-18T10:00:00.000Z',
    progress: {
      'marcos-16': { done: 99, lastDoneDate: '2026-12-17', startedAt: '2026-12-10', partial: ['X'] },
      'salmos-30': { done: 0, partial: ['PSA.1', 'PSA.1', 'PSA.99', 'PSA.3'] },
      'nao-existe': { done: 1 },
    },
    finished: [{ id: 'marcos-16', date: '2026-12-17' }, { id: 'nao-existe', date: '2026-12-17' }, { id: 'nt-90', date: 'ontem' }],
  }, plans);
  assert.equal(state.activeId, 'marcos-16');
  assert.equal(state.notifyMode, 'verse');
  assert.equal(state.progress['marcos-16'].done, 16);
  assert.deepEqual(state.progress['salmos-30'].partial, ['PSA.1', 'PSA.3']);
  assert.equal(state.progress['nao-existe'], undefined);
  assert.deepEqual(state.finished, [{ id: 'marcos-16', date: '2026-12-17' }]);
  // Plano ativo sem andamento não vale.
  assert.equal(normalizePlanState({ activeId: 'nt-90', progress: {} }, plans).activeId, null);
  assert.equal(normalizePlanState({ notifyMode: 'outro' }, plans).notifyMode, 'plan');
});

test('progresso do plano antigo vira o andamento de "Sete dias de esperança"', () => {
  const migrated = migrateLegacyProgress(emptyPlanState(), [3, 1, 9, 'x'], plans, '2026-12-18');
  assert.equal(migrated.activeId, LEGACY_PLAN_ID);
  assert.equal(migrated.progress[LEGACY_PLAN_ID].done, 2);
  const complete = migrateLegacyProgress(emptyPlanState(), [1, 2, 3, 4, 5, 6, 7], plans, '2026-12-18');
  assert.equal(complete.activeId, null);
  assert.deepEqual(complete.finished, [{ id: LEGACY_PLAN_ID, date: '2026-12-18' }]);
  // Nada a levar, ou já existe andamento novo: não mexe.
  const empty = emptyPlanState();
  assert.equal(migrateLegacyProgress(empty, [], plans, '2026-12-18'), empty);
  assert.equal(migrateLegacyProgress(migrated, [1, 2, 3], plans, '2026-12-18'), migrated);
});

test('começar, retomar, recomeçar, marcar para o futuro e sair do plano', () => {
  let state = startPlan(emptyPlanState(), plans, 'marcos-16', '2026-12-18');
  assert.equal(state.activeId, 'marcos-16');
  assert.deepEqual(state.progress['marcos-16'], { done: 0, lastDoneDate: null, startedAt: '2026-12-18', startsOn: null, partial: [] });
  state = completeDay(state, plans, '2026-12-18').state;
  // Troca de plano e volta: o andamento de Marcos continua.
  state = startPlan(state, plans, 'salmos-30', '2026-12-19');
  state = startPlan(state, plans, 'marcos-16', '2026-12-20');
  assert.equal(state.progress['marcos-16'].done, 1);
  state = restartPlan(state, plans, 'marcos-16', '2026-12-20');
  assert.equal(state.progress['marcos-16'].done, 0);
  // Bíblia no Ano Novo: começa em 1º de janeiro.
  state = startPlan(state, plans, 'biblia-1-ano', '2026-12-18', { startsOn: '2027-01-01' });
  const waiting = planStatus(state, plans, '2026-12-18');
  assert.equal(waiting.mood, 'waiting');
  assert.equal(waiting.daysUntilStart, 14);
  assert.equal(completeDay(state, plans, '2026-12-18').completedDay, null);
  assert.equal(planStatus(state, plans, '2027-01-01').mood, 'start');
  assert.equal(planStatus(state, plans, '2027-01-01').day.label, 'Gênesis 1–3');
  // Data no passado não agenda.
  assert.equal(startPlan(emptyPlanState(), plans, 'nt-90', '2026-12-18', { startsOn: '2026-01-01' }).progress['nt-90'].startsOn, null);
  assert.equal(leavePlan(state).activeId, null);
  assert.equal(startPlan(emptyPlanState(), plans, 'nao-existe', '2026-12-18').activeId, null);
});

test('situação do dia: sempre sem culpa, por sequência e não por data', () => {
  let state = startPlan(emptyPlanState(), plans, 'marcos-16', '2026-12-10');
  assert.equal(planStatus(state, plans, '2026-12-10').mood, 'start');
  state = completeDay(state, plans, '2026-12-10').state;
  const today = planStatus(state, plans, '2026-12-10');
  assert.equal(today.mood, 'today-done');
  assert.equal(today.dayNumber, 2);
  assert.equal(planStatus(state, plans, '2026-12-11').mood, 'today');
  // Sumiu 5 dias: continua do Dia 2, com boas-vindas.
  const back = planStatus(state, plans, '2026-12-15');
  assert.equal(back.mood, 'welcome-back');
  assert.equal(back.dayNumber, 2);
  assert.equal(back.daysAway, 5);
  assert.equal(daysBetween('2026-12-31', '2027-01-01'), 1);
  assert.equal(planStatus(emptyPlanState(), plans, '2026-12-15'), null);
});

test('capítulos lidos: dia com vários capítulos conclui sozinho no último; o plano termina no último dia', () => {
  let state = startPlan(emptyPlanState(), plans, 'salmos-30', '2026-12-18');
  const day1 = plan('salmos-30').days[0].readings;
  assert.ok(day1.length > 1);
  let result = markPlanReading(state, plans, 'PSA.50', '2026-12-18');
  assert.equal(result.changed, false);
  for (const reference of day1.slice(0, -1)) {
    result = markPlanReading(state, plans, reference, '2026-12-18');
    assert.equal(result.completedDay, null);
    state = result.state;
  }
  const context = readingContext(state, plans, day1.at(-1), '2026-12-18');
  assert.equal(context.dayNumber, 1);
  assert.equal(context.nextReading, null);
  assert.equal(context.read.length, day1.length - 1);
  assert.equal(readingContext(state, plans, day1[0], '2026-12-18').nextReading, day1.at(-1));
  result = markPlanReading(state, plans, day1.at(-1), '2026-12-18');
  assert.equal(result.completedDay, 1);
  state = result.state;
  assert.deepEqual(state.progress['salmos-30'].partial, []);
  // Reaberto no mesmo dia: aparece como concluído, com o dia seguinte de "amanhã".
  const reopened = readingContext(state, plans, day1[0], '2026-12-18');
  assert.equal(reopened.done, true);
  assert.equal(reopened.tomorrow, plan('salmos-30').days[1]);
  assert.equal(readingContext(state, plans, day1[0], '2026-12-19'), null);

  // Último dia termina o plano.
  let short = startPlan(emptyPlanState(), plans, 'ansiedade-7', '2026-12-01');
  for (let day = 1; day <= 6; day += 1) short = completeDay(short, plans, `2026-12-0${day}`).state;
  const last = markPlanReading(short, plans, 'PSA.121', '2026-12-07');
  assert.equal(last.completedDay, 7);
  assert.equal(last.finishedPlan, true);
  assert.deepEqual(last.state.finished.at(-1), { id: 'ansiedade-7', date: '2026-12-07' });
  assert.equal(planStatus(last.state, plans, '2026-12-08').mood, 'finished');
});

test('notificação: leitura do plano só quando ainda não leu hoje; senão, versículo do dia', () => {
  let state = startPlan(emptyPlanState(), plans, 'marcos-16', '2026-12-18');
  assert.deepEqual(planNotification(state, plans, '2026-12-18'), {
    title: 'Dia 1 de 16 · Marcos em 16 dias',
    body: 'Marcos 1 · 4 min. João Batista, o batismo e os primeiros discípulos.',
    url: './?leitura=marcos-16',
  });
  state = completeDay(state, plans, '2026-12-18').state;
  assert.equal(planNotification(state, plans, '2026-12-18'), null);
  assert.equal(planNotification(state, plans, '2026-12-19').title, 'Dia 2 de 16 · Marcos em 16 dias');
  assert.equal(planNotification({ ...state, notifyMode: 'verse' }, plans, '2026-12-19'), null);
  // Sem tema (Salmos): só trecho e minutos.
  const psalms = startPlan(emptyPlanState(), plans, 'salmos-30', '2026-12-18');
  assert.match(planNotification(psalms, plans, '2026-12-18').body, /^Salmos 1–7 · \d+ min\.$/);
  // Esperando o Ano Novo, ou plano terminado: versículo.
  const year = startPlan(emptyPlanState(), plans, 'biblia-1-ano', '2026-12-18', { startsOn: '2027-01-01' });
  assert.equal(planNotification(year, plans, '2026-12-31'), null);
  assert.ok(planNotification(year, plans, '2027-01-01'));
  assert.equal(planNotification(emptyPlanState(), plans, '2026-12-18'), null);
});

test('catálogo: plano de época, destaque de Ano Novo, link e mensagem do convite', () => {
  const christmas = plan('natal-7');
  assert.equal(isPlanAvailable(christmas, '2026-12-18'), true);
  assert.equal(isPlanAvailable(christmas, '2027-03-10'), false);
  assert.equal(isPlanAvailable(christmas, '2027-03-10', startPlan(emptyPlanState(), plans, 'natal-7', '2026-12-30')), true);
  assert.equal(isPlanAvailable(plan('marcos-16'), '2027-03-10'), true);
  assert.deepEqual(yearPlanHighlight('2026-12-18'), { year: 2027, startsOn: '2027-01-01' });
  assert.deepEqual(yearPlanHighlight('2027-01-15'), { year: 2027, startsOn: null });
  assert.equal(yearPlanHighlight('2027-02-01'), null);

  const link = planInviteLink('https://mdsscml.github.io/Biblia-viva/?versiculo=JHN.3.16#topo', 'marcos-16');
  assert.equal(link, 'https://mdsscml.github.io/Biblia-viva/?plano=marcos-16');
  assert.equal(planInviteMessage(plan('marcos-16'), link), `Vamos ler juntos? Marcos em 16 dias: 16 dias, uns 4 minutos por dia. Começa aqui: ${link}`);
  assert.deepEqual(parsePlanLink('?plano=marcos-16', plans), { kind: 'invite', planId: 'marcos-16' });
  assert.deepEqual(parsePlanLink('?x=1&leitura=nt-90', plans), { kind: 'reading', planId: 'nt-90' });
  assert.equal(parsePlanLink('?plano=nao-existe', plans), null);
  assert.equal(parsePlanLink('?plano=<script>', plans), null);
  assert.equal(parsePlanLink('', plans), null);
});

test('armazenamento: IndexedDB e localStorage juntos; vale a cópia mais nova', async () => {
  const db = fakeIndexedDB();
  const storage = memoryStorage();
  const state = { ...startPlan(emptyPlanState(), plans, 'marcos-16', '2026-12-18'), updatedAt: '2026-12-18T10:00:00.000Z' };
  assert.deepEqual(await writePlanState(state, { indexedDBImpl: db, storage }), { db: true, storage: true });
  assert.deepEqual(await readPlanDb({ indexedDBImpl: db }), state);
  assert.deepEqual(readPlanMirror(storage), state);
  assert.ok(db.stores.get(PLAN_DB_STORE).has(PLAN_STATE_KEY));
  assert.ok(storage.map.has(PLAN_STORAGE_KEY));
  assert.equal(PLAN_DB_NAME, 'biblia-viva');
  assert.equal(PLAN_DB_VERSION, 1);

  // Sem IndexedDB (navegador antigo, aba anônima): grava só no localStorage, sem erro.
  assert.deepEqual(await writePlanState(state, { indexedDBImpl: undefined, storage }), { db: false, storage: true });
  assert.equal(await readPlanDb({ indexedDBImpl: undefined }), null);
  const broken = { open() { throw new Error('bloqueado'); } };
  assert.equal(await readPlanDb({ indexedDBImpl: broken }), null);
  // localStorage cheio: grava só no IndexedDB.
  const full = { getItem: () => null, setItem() { throw new Error('QuotaExceededError'); } };
  assert.deepEqual(await writePlanState(state, { indexedDBImpl: fakeIndexedDB(), storage: full }), { db: true, storage: false });
  assert.equal(readPlanMirror({ getItem: () => '{quebrado' }), null);

  const older = { ...state, updatedAt: '2026-12-17T10:00:00.000Z' };
  assert.equal(newestPlanState(older, state).source, 'storage');
  assert.equal(newestPlanState(state, older).source, 'db');
  assert.equal(newestPlanState(null, state).source, 'storage');
  assert.equal(newestPlanState(state, null).source, 'db');
  assert.deepEqual(newestPlanState(null, null), { value: null, source: null });
});

test('backup: leva os planos; backup antigo (sem planos) continua valendo', () => {
  const plansState = startPlan(emptyPlanState(), plans, 'marcos-16', '2026-12-18');
  const backup = createBackup({ favorites: [], notes: {}, completedDays: [1, 2], position: null, plans: plansState }, '2026-12-18T10:00:00.000Z');
  const checked = validateBackup(JSON.parse(JSON.stringify(backup)));
  assert.deepEqual(normalizePlanState(checked.plans, plans), plansState);
  assert.deepEqual(checked.completedDays, [1, 2]);
  const old = validateBackup({ version: 1, exportedAt: '2026-01-01T00:00:00.000Z', favorites: [], notes: {}, completedDays: [1], position: null });
  assert.equal('plans' in old, false);
  assert.equal('plans' in validateBackup({ ...backup, plans: ['lixo'] }), false);
});

test('cartão de conclusão: data por extenso', () => {
  assert.equal(formatPlanDate('2026-12-18'), '18 de dezembro de 2026');
  assert.equal(formatPlanDate('2027-01-01'), '1º de janeiro de 2027');
});

test('datas que mudam todo ano: Páscoa e segundo domingo do mês', () => {
  assert.deepEqual([2024, 2025, 2026, 2027, 2028, 2030].map(easterDate), ['2024-03-31', '2025-04-20', '2026-04-05', '2027-03-28', '2028-04-16', '2030-04-21']);
  assert.equal(nthSunday(2026, 5, 2), '2026-05-10');
  assert.equal(nthSunday(2027, 5, 2), '2027-05-09');
  assert.equal(nthSunday(2026, 8, 2), '2026-08-09');
  assert.equal(nthSunday(2027, 8, 2), '2027-08-08');
  assert.equal(addDays('2027-03-28', -46), '2027-02-10');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
});

test('planos de época: aparecem perto da data e terminam junto com ela', () => {
  const easter = easterDate(2027);
  const cases = [
    // [plano, primeiro dia no catálogo, último dia no catálogo, começo ideal, último dia de leitura]
    ['quaresma-40', '2027-02-03', '2027-03-20', '2027-02-10', addDays(easter, -7)],
    ['semana-santa-8', '2027-03-14', '2027-03-28', '2027-03-21', easter],
    ['pentecostes-7', '2027-05-03', '2027-05-16', '2027-05-10', addDays(easter, 49)],
    ['maes-7', '2027-04-26', '2027-05-09', '2027-05-03', '2027-05-09'],
    ['pais-7', '2027-07-26', '2027-08-08', '2027-08-02', '2027-08-08'],
    ['natal-7', '2027-12-01', '2027-12-31', '2027-12-18', '2027-12-24'],
  ];
  for (const [id, from, to, start, lastDay] of cases) {
    const item = plan(id);
    assert.equal(item.group, 'epoca', id);
    assert.equal(isPlanAvailable(item, addDays(from, -1)), false, `${id}: antes`);
    assert.equal(isPlanAvailable(item, from), true, `${id}: primeiro dia`);
    assert.equal(isPlanAvailable(item, to), true, `${id}: último dia`);
    assert.equal(isPlanAvailable(item, addDays(to, 1)), false, `${id}: depois`);
    const window = seasonWindow(item, from);
    assert.equal(window.start, start, `${id}: começo ideal`);
    // Começando no dia ideal, o último dia do plano cai na data certa.
    assert.equal(addDays(start, item.days.length - 1), lastDay, `${id}: último dia`);
    assert.deepEqual(idealStart(item, from), { date: start, name: item.season.startName ?? null });
    assert.equal(idealStart(item, start), null, `${id}: no dia ideal, começa hoje`);
  }
  assert.equal(seasonWindow(plan('quaresma-40'), '2027-02-03').anchorName, 'Páscoa');
  assert.equal(plan('quaresma-40').season.startName, 'Quarta-feira de Cinzas');
  assert.equal(plan('semana-santa-8').season.startName, 'Domingo de Ramos');
  // Fora da época, a janela é a do ano seguinte (ainda não ativa).
  const next = seasonWindow(plan('natal-7'), '2027-01-05');
  assert.equal(next.from, '2027-12-01');
  assert.equal(next.active, false);
  // Quem já começou continua vendo o plano depois da época.
  const started = startPlan(emptyPlanState(), plans, 'semana-santa-8', '2027-03-21');
  assert.equal(isPlanAvailable(plan('semana-santa-8'), '2027-04-10', started), true);
  // Planos que não são de época aparecem sempre.
  assert.equal(seasonWindow(plan('marcos-16'), '2027-04-10'), null);
  assert.equal(formatPlanDayMonth('2027-03-21'), '21 de março');
  assert.equal(formatPlanDayMonth('2027-01-01'), '1º de janeiro');
});

test('plano de época marcado para o dia ideal: espera e depois começa no Dia 1', () => {
  const state = startPlan(emptyPlanState(), plans, 'semana-santa-8', '2027-03-15', { startsOn: '2027-03-21' });
  assert.equal(planStatus(state, plans, '2027-03-15').mood, 'waiting');
  assert.equal(planNotification(state, plans, '2027-03-20'), null);
  assert.deepEqual(planNotification(state, plans, '2027-03-21'), {
    title: 'Dia 1 de 8 · Semana Santa em 8 dias',
    body: 'Lucas 19 · 4 min. A entrada em Jerusalém.',
    url: './?leitura=semana-santa-8',
  });
});
