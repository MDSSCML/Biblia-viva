// O momento aprende com o que a pessoa procura: regras (src/moment-learning.mjs), privacidade, tela e a
// notificação do sw.js, que lê a mesma agenda.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import {
  AGENDA_DB_KEY, AGENDA_DAYS, DAILY_LIMIT, EMOTION_SUBJECTS, HALF_LIFE_DAYS, LEARNING_KEY, SIGNAL, SUBJECTS, TOPIC_SUBJECTS,
  addSignal, emptyLearning, forgetSubject, momentFor, normalizeLearning, notificationAgenda, planAgenda, setLearning,
  strongSubjects, subjectsInText, themeTurn,
} from '../src/moment-learning.mjs';
import { emotions } from '../src/emotions.mjs';
import { bibleTopics, createBackup } from '../src/bible-core.mjs';
import { pickDailyVerse } from '../src/notify.mjs';
import { writeDbKey } from '../src/plan-store.mjs';
import { dateKey } from '../src/streak.mjs';
import { fakeIndexedDB } from './fake-indexeddb.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const list = JSON.parse(read('data/versiculos-notificacao.json'));
const app = read('src/app.mjs');
const html = read('index.html');
const byCode = new Map(list.map((item) => [item.code, item]));
const day = (offset) => new Date(Date.UTC(2027, 0, 1 + offset)).toISOString().slice(0, 10);
const noon = (offset) => new Date(`${day(offset)}T12:00:00`);
/** Guarda e lê de novo, como o navegador faz. */
const saved = (state) => normalizeLearning(JSON.parse(JSON.stringify(state)));

test('assuntos: carinhas e temas do app têm assunto, e a busca é entendida com e sem acento', () => {
  assert.deepEqual(Object.keys(EMOTION_SUBJECTS).sort(), emotions.map(({ id }) => id).sort());
  assert.deepEqual(Object.keys(TOPIC_SUBJECTS).sort(), bibleTopics.map(({ id }) => id).sort());
  for (const subject of [...Object.values(EMOTION_SUBJECTS), ...Object.values(TOPIC_SUBJECTS)].flat()) assert.ok(SUBJECTS[subject], subject);
  const cases = {
    ansiedade: ['ansiedade'], ANSIOSO: ['ansiedade'], 'não consigo dormir': ['ansiedade'], 'medo da morte': ['medo', 'luto'],
    'perdi meu pai': ['luto', 'familia'], 'perdi o emprego': ['sustento'], 'cancer': ['doenca'], 'câncer': ['doenca'],
    'meus filhos': ['familia'], 'Filho do Homem': ['salvacao'], 'pai nosso': ['oracao'], 'temor do Senhor': [], 'quero me matar': ['tristeza'],
    'dívidas': ['sustento'], 'Davi e Golias': [], Sara: [], conversa: [], medida: [], '': [],
  };
  for (const [text, expected] of Object.entries(cases)) assert.deepEqual(subjectsInText(text), expected, text);
  assert.equal(subjectsInText('ansiedade medo tristeza raiva').length, 3);
  assert.deepEqual(subjectsInText(null), []);
});

test('pontuação: soma por dia com limite, cai com o tempo e ignora assunto desconhecido', () => {
  let state = addSignal(emptyLearning(), ['medo', 'inventado'], SIGNAL.search, day(0));
  assert.deepEqual(Object.keys(state.scores), ['medo']);
  for (let time = 0; time < 10; time += 1) state = addSignal(state, ['medo'], SIGNAL.search, day(0));
  assert.equal(state.scores.medo.value, DAILY_LIMIT);
  assert.equal(strongSubjects(state, day(HALF_LIFE_DAYS))[0].score, DAILY_LIMIT / 2);
  assert.deepEqual(strongSubjects(state, day(HALF_LIFE_DAYS * 4)), []);
  // Procurar de novo depois soma ao que restou.
  state = addSignal(state, ['medo'], 2, day(HALF_LIFE_DAYS));
  assert.equal(state.scores.medo.value, DAILY_LIMIT / 2 + 2);
});

test('sem nada aprendido (ou desligado), vale a lista comum, igual para todos', () => {
  const state = emptyLearning();
  assert.equal(planAgenda(state, list, day(0)), state);
  for (let offset = 0; offset < 30; offset += 1) {
    assert.deepEqual(momentFor(state, list, day(offset)), { item: pickDailyVerse(list, noon(offset)), mine: false });
  }
  const off = { ...addSignal(emptyLearning(), ['medo'], 3, day(0)), on: false };
  assert.equal(planAgenda(off, list, day(0)), off);
});

test('o versículo de hoje não muda no meio do dia, nem a oração e a pergunta', () => {
  const before = emptyLearning();
  const today = momentFor(before, list, day(0)).item;
  const turn = themeTurn(before, list, today, day(0));
  let state = saved(planAgenda(addSignal(before, ['luto'], 3, day(0)), list, day(0)));
  assert.equal(momentFor(state, list, day(0)).item, today);
  assert.equal(themeTurn(state, list, today, day(0)), turn);
  // Mais sinais, desligar e apagar: hoje continua igual.
  state = saved(planAgenda(addSignal(state, ['raiva'], 3, day(0)), list, day(0)));
  for (const next of [state, setLearning(state, false, day(0)), forgetSubject(state, null, day(0))]) {
    assert.equal(momentFor(next, list, day(0)).item, today);
    assert.equal(themeTurn(next, list, today, day(0)), turn);
  }
});

test('a partir do dia seguinte: até dois em cada três dias dos assuntos da pessoa', () => {
  const state = saved(planAgenda(addSignal(addSignal(emptyLearning(), ['ansiedade'], 2, day(0)), ['luto'], 3, day(0)), list, day(0)));
  const days = Array.from({ length: AGENDA_DAYS }, (_, index) => momentFor(state, list, day(index + 1)));
  assert.equal(days[0].mine, true, 'já no dia seguinte');
  for (const { item, mine } of days) if (mine) assert.ok(item.subjects.includes('ansiedade') || item.subjects.includes('luto'), item.code);
  const mine = days.filter((entry) => entry.mine);
  assert.ok(mine.length >= AGENDA_DAYS * 0.6 && mine.length <= AGENDA_DAYS * 0.7, `${mine.length} dias`);
  for (let index = 2; index < days.length; index += 1) assert.ok(!(days[index].mine && days[index - 1].mine && days[index - 2].mine), 'nunca três seguidos');
  // O assunto mais forte aparece mais, mas o outro também aparece.
  const count = (subject) => mine.filter(({ item }) => item.subjects[0] === subject).length;
  assert.ok(count('luto') > count('ansiedade') && count('ansiedade') >= 5, `${count('luto')} e ${count('ansiedade')}`);
  // Tema e livro mudam de um dia para o outro, e nada se repete.
  for (let index = 1; index < days.length; index += 1) {
    assert.notEqual(days[index].item.theme, days[index - 1].item.theme);
    assert.notEqual(days[index].item.code.split('.')[0], days[index - 1].item.code.split('.')[0]);
  }
  assert.equal(new Set(days.map(({ item }) => item.code)).size, days.length);
});

test('dois anos de uso: nada volta antes de um ano, e o assunto antigo vai saindo', () => {
  let state = emptyLearning();
  const shown = [];
  for (let offset = 0; offset < 730; offset += 1) {
    if (offset < 60 && offset % 7 === 0) state = addSignal(state, ['ansiedade'], SIGNAL.search, day(offset));
    state = saved(planAgenda(state, list, day(offset)));
    shown.push(momentFor(state, list, day(offset)));
  }
  const last = new Map();
  shown.forEach(({ item }, index) => {
    if (last.has(item.code)) assert.ok(index - last.get(item.code) > 365, `${item.code} voltou em ${index - last.get(item.code)} dias`);
    last.set(item.code, index);
  });
  const early = shown.slice(0, 60).filter(({ mine }) => mine).length;
  assert.ok(early >= 25, `${early} dos primeiros 60 dias`);
  assert.equal(shown.slice(180).filter(({ mine }) => mine).length, 0);
  assert.ok(JSON.stringify(state).length < 25000);
});

test('ficou semanas sem abrir: a agenda já marcada continua valendo', () => {
  const state = saved(planAgenda(addSignal(emptyLearning(), ['familia'], 3, day(0)), list, day(0)));
  const expected = momentFor(state, list, day(20)).item;
  assert.equal(momentFor(saved(planAgenda(state, list, day(20))), list, day(20)).item, expected);
});

test('tirar um assunto, apagar tudo e desligar', () => {
  let state = addSignal(addSignal(emptyLearning(), ['medo'], 3, day(0)), ['raiva'], 3, day(0));
  state = saved(planAgenda(state, list, day(0)));
  const without = planAgenda(forgetSubject(state, 'raiva', day(0)), list, day(0));
  assert.deepEqual(Object.keys(without.scores), ['medo']);
  for (let offset = 1; offset < 30; offset += 1) {
    const { item, mine } = momentFor(without, list, day(offset));
    if (mine) assert.ok(item.subjects.includes('medo'));
  }
  const cleared = forgetSubject(state, null, day(0));
  assert.deepEqual([cleared.scores, cleared.seen, Object.keys(cleared.agenda), cleared.on], [{}, {}, [day(0)], true]);
  const off = setLearning(state, false, day(0));
  assert.deepEqual(Object.keys(off.agenda), [day(0)]);
  assert.deepEqual(momentFor(off, list, day(1)), { item: pickDailyVerse(list, noon(1)), mine: false });
});

test('dados estranhos no navegador não quebram nada', () => {
  for (const value of [null, 'x', 5, [], { scores: 'a', seen: [], agenda: null }, { scores: { medo: { value: 'x', day: day(0) }, outro: { value: 3, day: day(0) } } }]) {
    assert.deepEqual(normalizeLearning(value), emptyLearning());
  }
  const state = normalizeLearning({ on: false, scores: { medo: { value: 2, day: '2027-13-45' } }, agenda: { hoje: { code: 'x' }, [day(0)]: { code: 'NAO.1.1', mine: true } } });
  assert.equal(state.on, false);
  assert.deepEqual(state.scores, {});
  // Versículo que saiu da lista em uma versão nova: vale a lista comum.
  assert.deepEqual(momentFor(state, list, day(0)), { item: pickDailyVerse(list, noon(0)), mine: false });
  assert.equal(planAgenda(emptyLearning(), [], day(0)).agenda[day(0)], undefined);
});

test('privacidade: guarda só o assunto, neste aparelho, e a notificação não sabe qual é', () => {
  const state = planAgenda(addSignal(emptyLearning(), subjectsInText('quero ajuda com a ansiedade do meu filho'), 2, day(0)), list, day(0));
  assert.doesNotMatch(JSON.stringify(state), /quero|ajuda|filho/);
  const agenda = notificationAgenda(state);
  assert.deepEqual(Object.keys(agenda), ['dias']);
  assert.doesNotMatch(JSON.stringify(agenda), new RegExp(Object.keys(SUBJECTS).join('|')));
  assert.equal(agenda.dias[day(3)], state.agenda[day(3)].code);
  // Fora da cópia, da troca de aparelho, da nuvem, do grupo e da IA.
  const others = ['src/device-transfer.mjs', 'src/cloud-backup.mjs', 'src/preferences.mjs', 'src/group.mjs', 'src/group-api.mjs', 'src/study-prompt.mjs', 'src/ask.mjs', 'src/study-client.mjs', 'src/study-firebase.mjs'];
  for (const file of others) assert.doesNotMatch(read(file), /moment-learning|momento-assuntos/, file);
  assert.equal(typeof createBackup, 'function');
  assert.equal(app.split('LEARNING_KEY').length - 1, 3, 'importa, lê e grava: mais nada usa o que foi aprendido');
  assert.equal(LEARNING_KEY, 'biblia-viva:momento-assuntos');
  assert.doesNotMatch(read('src/moment-learning.mjs'), /fetch\(|document\.cookie/);
});

test('app: busca, tema, carinha e favorito contam; pergunta à IA e anotação, não', () => {
  const body = (name, next) => app.slice(app.indexOf(`function ${name}(`), app.indexOf(next, app.indexOf(`function ${name}(`)));
  assert.match(body('selectBibleTopic', '\n}'), /learnFrom\(TOPIC_SUBJECTS\[topic\.id\], SIGNAL\.topic\)/);
  assert.match(body('openMoodSheet', '\n}'), /learnFrom\(EMOTION_SUBJECTS\[emotion\.id\], SIGNAL\.emotion\)/);
  assert.match(body('runSearch', '\n}'), /learnFromSearch\(query\)/);
  assert.match(body('toggleFavorite', '\n}'), /if \(existingIndex < 0\) learnFromFavorite\(/);
  assert.equal(app.match(/\blearnFrom(?:Search|Favorite)?\(/g).length, 10);
  assert.doesNotMatch(body('storeNote', '\n}'), /learn/);
  // A janela explica, desliga e apaga.
  const dialog = html.match(/<dialog id="learn-dialog"[\s\S]*?<\/dialog>/)[0];
  assert.match(dialog, /role="switch"/);
  assert.match(dialog, /Fica só neste aparelho/);
  assert.match(dialog, /Apagar o que ele aprendeu/);
  assert.match(html, /id="moment-why"[^>]*aria-controls="learn-dialog"/);
});

test('service worker: a notificação mostra o versículo que o app marcou para hoje', async () => {
  const today = dateKey(new Date());
  const common = pickDailyVerse(list, new Date());
  const other = list.find((item) => item !== common && item.end);
  /** Dispara o aviso com uma agenda guardada e devolve a notificação. */
  const notify = async (agenda) => {
    const indexedDBImpl = fakeIndexedDB();
    if (agenda) await writeDbKey(AGENDA_DB_KEY, agenda, { indexedDBImpl });
    const listeners = new Map();
    const shown = [];
    const scope = 'https://mdsscml.github.io/Biblia-viva/';
    const context = vm.createContext({
      self: {
        location: new URL('sw.js', scope),
        registration: { scope, showNotification: async (title, options) => { shown.push(options); } },
        clients: { matchAll: async () => [], openWindow: async () => {}, claim: async () => {} },
        addEventListener: (name, callback) => listeners.set(name, callback), skipWaiting: async () => {},
      },
      URL, Date, Math, Promise, setTimeout, clearTimeout, indexedDB: indexedDBImpl,
      caches: { open: async () => ({ match: async () => ({ json: async () => list }) }) }, fetch: async () => { throw new Error('sem rede'); },
    });
    vm.runInContext(read('sw.js'), context);
    const pending = [];
    listeners.get('push')({ waitUntil: (promise) => pending.push(promise) });
    await Promise.all(pending);
    return shown[0];
  };
  const planned = await notify({ dias: { [today]: other.code } });
  assert.equal(planned.body, `“${other.text}” ${other.reference}`);
  assert.equal(planned.data.url, `./?versiculo=${other.code}`);
  // Sem agenda, com agenda de outros dias ou com versículo que não existe mais: a lista comum.
  for (const agenda of [null, { dias: {} }, { dias: { '2020-01-01': other.code } }, { dias: { [today]: 'NAO.1.1' } }, { outra: 1 }]) {
    assert.equal((await notify(agenda)).body, `“${common.text}” ${common.reference}`);
  }
  // A agenda do app dá o mesmo versículo dos dois lados.
  const state = planAgenda(addSignal(emptyLearning(), ['medo'], 3, today), list, today);
  assert.equal((await notify(notificationAgenda(state))).body, `“${momentFor(state, list, today).item.text}” ${momentFor(state, list, today).item.reference}`);
  assert.ok(byCode.has(notificationAgenda(state).dias[today]));
});
