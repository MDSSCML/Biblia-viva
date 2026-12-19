// Notificação com plano de leitura: o sw.js lê o andamento no IndexedDB (gravado por src/plan-store.mjs)
// e mostra o dia do plano, ou o versículo do dia quando a pessoa já leu hoje (ou escolheu o versículo).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

import { completeDay, emptyPlanState, planNotification, startPlan } from '../src/plans.mjs';
import { writePlanState } from '../src/plan-store.mjs';
import { dateKey, shiftDay } from '../src/streak.mjs';
import { fakeIndexedDB } from './fake-indexeddb.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const plansData = JSON.parse(read('data/planos.json'));
const plans = plansData.plans;
const verses = JSON.parse(read('data/versiculos-notificacao.json'));

/** Carrega o sw.js num ambiente falso, com o IndexedDB dado (ou nenhum). */
function loadServiceWorker(indexedDB) {
  const listeners = new Map();
  const shown = [];
  const scope = 'https://mdsscml.github.io/Biblia-viva/';
  const files = { './data/planos.json': plansData, './data/versiculos-notificacao.json': verses };
  const self = {
    location: new URL('sw.js', scope),
    registration: { scope, showNotification: async (title, options) => { shown.push({ title, options }); } },
    clients: { matchAll: async () => [], openWindow: async () => {}, claim: async () => {} },
    addEventListener: (name, callback) => listeners.set(name, callback),
    skipWaiting: async () => {},
  };
  const context = vm.createContext({
    self,
    URL,
    Date,
    Math,
    Promise,
    Array,
    Number,
    String,
    setTimeout,
    clearTimeout,
    ...(indexedDB ? { indexedDB } : {}),
    caches: { open: async () => ({ match: async (url) => (files[url] ? { json: async () => files[url] } : undefined) }) },
    fetch: async () => Promise.reject(new Error('sem rede')),
  });
  vm.runInContext(read('sw.js'), context);
  const dispatch = async (name, event = {}) => {
    const pending = [];
    listeners.get(name)({ ...event, waitUntil: (promise) => pending.push(promise) });
    await Promise.all(pending);
  };
  return { dispatch, shown, context };
}

/** IndexedDB com o estado gravado pelo próprio app (mesmo banco, tabela e chave). */
async function dbWith(state) {
  const db = fakeIndexedDB();
  const saved = await writePlanState({ ...state, updatedAt: new Date().toISOString() }, { indexedDBImpl: db, storage: null });
  assert.equal(saved.db, true);
  return db;
}

const today = dateKey(new Date());

test('com plano e sem ler hoje: a notificação traz o dia do plano e abre a leitura', async () => {
  const state = startPlan(emptyPlanState(), plans, 'marcos-16', today);
  const sw = loadServiceWorker(await dbWith(state));
  await sw.dispatch('push');
  assert.equal(sw.shown.length, 1);
  assert.equal(sw.shown[0].title, 'Dia 1 de 16 · Marcos em 16 dias');
  assert.equal(sw.shown[0].options.body, 'Marcos 1 · 4 min. João Batista, o batismo e os primeiros discípulos.');
  assert.equal(sw.shown[0].options.data.url, './?leitura=marcos-16');
  assert.equal(sw.shown[0].options.tag, 'leitura-diaria');
  // "Enviar um teste" mostra a mesma coisa.
  await sw.dispatch('message', { data: { type: 'notificacao-teste' } });
  assert.equal(sw.shown[1].title, sw.shown[0].title);
});

test('já leu o dia hoje, escolheu o versículo, plano esperando ou sem IndexedDB: versículo do dia', async () => {
  const started = startPlan(emptyPlanState(), plans, 'marcos-16', shiftDay(today, -3));
  const cases = {
    'leu hoje': await dbWith(completeDay(started, plans, today).state),
    'escolheu o versículo': await dbWith({ ...started, notifyMode: 'verse' }),
    'plano marcado para depois': await dbWith(startPlan(emptyPlanState(), plans, 'biblia-1-ano', today, { startsOn: shiftDay(today, 5) })),
    'sem plano': await dbWith(emptyPlanState()),
    'IndexedDB vazio': fakeIndexedDB(),
    'sem IndexedDB': null,
  };
  for (const [name, db] of Object.entries(cases)) {
    const sw = loadServiceWorker(db);
    await sw.dispatch('push');
    assert.equal(sw.shown[0].title, 'Hora da Palavra', name);
    assert.match(sw.shown[0].options.data.url, /^\.\/\?versiculo=/, name);
  }
});

test('IndexedDB que trava ou falha não impede a notificação', async () => {
  const broken = { open() { throw new Error('bloqueado'); } };
  const sw = loadServiceWorker(broken);
  await sw.dispatch('push');
  assert.equal(sw.shown[0].title, 'Hora da Palavra');
});

test('sw.js e src/plans.mjs decidem igual (mesma regra em dois lugares)', async () => {
  const sw = loadServiceWorker(null);
  const days = [-3, -1, 0, 1, 20];
  let checked = 0;
  for (const plan of plans) {
    for (const done of [0, 1, plan.days.length - 1, plan.days.length]) {
      for (const lastDone of [null, ...days.map((offset) => shiftDay(today, offset))]) {
        for (const startsOn of [null, shiftDay(today, 2), shiftDay(today, -2)]) {
          for (const notifyMode of ['plan', 'verse']) {
            const state = {
              ...emptyPlanState(),
              activeId: plan.id,
              notifyMode,
              progress: { [plan.id]: { done, lastDoneDate: lastDone, startedAt: today, startsOn, partial: [] } },
            };
            const expected = planNotification(state, plans, today);
            const actual = sw.context.planNotificationFor(state, plans, today);
            assert.deepEqual(actual ? { ...actual } : null, expected, `${plan.id} ${done} ${lastDone} ${startsOn} ${notifyMode}`);
            checked += 1;
          }
        }
      }
    }
  }
  assert.ok(checked > 1000);
});

test('sw.js usa o mesmo banco, tabela e chave do app', () => {
  const sw = read('sw.js');
  const store = read('src/plan-store.mjs');
  for (const name of ['PLAN_DB_NAME', 'PLAN_DB_VERSION', 'PLAN_DB_STORE', 'PLAN_STATE_KEY']) {
    const inStore = store.match(new RegExp(`export const ${name} = ([^;]+);`))?.[1];
    const inSw = sw.match(new RegExp(`const ${name} = ([^;]+);`))?.[1];
    assert.ok(inStore && inSw, name);
    assert.equal(inSw, inStore, name);
  }
});
