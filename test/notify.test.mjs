// Notificação diária no app: regras (src/notify.mjs), lista de versículos, service worker e página.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

import {
  DEFAULT_NOTIFY_TIME,
  NOTIFY_RESYNC_DAYS,
  NOTIFY_SNOOZE_DAYS,
  NOTIFY_TIMES,
  base64UrlToBytes,
  formatNotifyTime,
  isNotifyConfigured,
  needsResync,
  normalizeNotifyTime,
  notifySupport,
  parseNotifySettings,
  parseVerseLink,
  pickDailyVerse,
  shouldOfferNotify,
} from '../src/notify.mjs';
import { notifyConfig } from '../src/notify-config.mjs';
import { checkRequest } from '../src/study-server.mjs';
import { endsSentence } from '../src/daily-word.mjs';
import { readBpmCorpus } from './usfx-corpus.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const verses = JSON.parse(read('data/versiculos-notificacao.json'));
// Chave pública de exemplo (ponto P-256 não comprimido: 65 bytes começando com 4).
const SAMPLE_KEY = Buffer.from(new Uint8Array([4, ...new Uint8Array(64).fill(7)])).toString('base64url');

test('horários: lista de 30 em 30 minutos e formato da tela', () => {
  assert.equal(NOTIFY_TIMES.length, 48);
  assert.equal(normalizeNotifyTime('7:00'), '07:00');
  assert.equal(normalizeNotifyTime(' 21:30 '), '21:30');
  assert.equal(normalizeNotifyTime('07:15'), null);
  assert.equal(normalizeNotifyTime('25:00'), null);
  assert.equal(normalizeNotifyTime(null), null);
  assert.equal(formatNotifyTime('07:00'), '7:00');
  assert.equal(formatNotifyTime('21:30'), '21:30');
});

test('a notificação fica escondida até o servidor ser configurado', () => {
  // No GitHub vai vazio; o dono preenche depois de publicar o Worker (notificacoes/README.md).
  assert.equal(isNotifyConfigured(notifyConfig), notifyConfig.workerUrl !== '' && notifyConfig.vapidPublicKey !== '');
  assert.equal(isNotifyConfigured({ workerUrl: '', vapidPublicKey: '' }), false);
  assert.equal(isNotifyConfigured({ workerUrl: 'https://x.workers.dev', vapidPublicKey: SAMPLE_KEY }), true);
  assert.equal(isNotifyConfigured({ workerUrl: 'http://127.0.0.1:8787', vapidPublicKey: SAMPLE_KEY }), true);
  assert.equal(isNotifyConfigured({ workerUrl: 'http://x.workers.dev', vapidPublicKey: SAMPLE_KEY }), false);
  assert.equal(isNotifyConfigured({ workerUrl: 'https://x.workers.dev', vapidPublicKey: 'curta' }), false);
  assert.equal(base64UrlToBytes(SAMPLE_KEY).length, 65);
});

test('o que dá para fazer em cada aparelho', () => {
  const ready = { configured: true, hasServiceWorker: true, hasPushManager: true, hasNotification: true, ios: false, standalone: false, permission: 'default' };
  assert.equal(notifySupport(ready), 'ready');
  assert.equal(notifySupport({ ...ready, configured: false }), 'unconfigured');
  // iPhone e iPad: só com o app na tela de início.
  assert.equal(notifySupport({ ...ready, ios: true, hasPushManager: false }), 'ios-install');
  assert.equal(notifySupport({ ...ready, ios: true, standalone: true }), 'ready');
  assert.equal(notifySupport({ ...ready, hasPushManager: false }), 'unsupported');
  assert.equal(notifySupport({ ...ready, permission: 'denied' }), 'denied');
});

test('configuração guardada: só aceita valores válidos', () => {
  assert.deepEqual(parseNotifySettings(null), { enabled: false, time: DEFAULT_NOTIFY_TIME, endpoint: null, syncedAt: null });
  const saved = parseNotifySettings({ enabled: true, time: '21:30', endpoint: 'https://fcm.googleapis.com/fcm/send/x', syncedAt: '2026-12-18' });
  assert.deepEqual(saved, { enabled: true, time: '21:30', endpoint: 'https://fcm.googleapis.com/fcm/send/x', syncedAt: '2026-12-18' });
  // Ligada sem endereço não vale.
  assert.equal(parseNotifySettings({ enabled: true, time: '21:30' }).enabled, false);
  assert.equal(parseNotifySettings({ enabled: true, endpoint: 'javascript:alert(1)' }).endpoint, null);
  assert.equal(parseNotifySettings({ time: '07:15' }).time, DEFAULT_NOTIFY_TIME);
});

test('confirma a inscrição com o servidor quando o endereço muda ou a cada semana', () => {
  const settings = { enabled: true, endpoint: 'https://a', syncedAt: '2026-12-10' };
  assert.equal(NOTIFY_RESYNC_DAYS, 7);
  assert.equal(needsResync(settings, 'https://a', '2026-12-16'), false);
  assert.equal(needsResync(settings, 'https://a', '2026-12-17'), true);
  assert.equal(needsResync(settings, 'https://b', '2026-12-11'), true);
  assert.equal(needsResync(settings, null, '2026-12-11'), true);
  assert.equal(needsResync({ ...settings, enabled: false }, null, '2027-01-01'), false);
  // Relógio do aparelho voltou no tempo: confirma de novo.
  assert.equal(needsResync(settings, 'https://a', '2026-12-01'), true);
});

test('convite: só para quem já leu, sem o convite de instalar na tela e respeitando o "Agora não"', () => {
  const base = { settings: { enabled: false }, support: 'ready', hasRead: true, installCardVisible: false, now: Date.parse('2026-12-18') };
  assert.equal(shouldOfferNotify(base), true);
  assert.equal(shouldOfferNotify({ ...base, hasRead: false }), false);
  assert.equal(shouldOfferNotify({ ...base, installCardVisible: true }), false);
  assert.equal(shouldOfferNotify({ ...base, settings: { enabled: true } }), false);
  assert.equal(shouldOfferNotify({ ...base, support: 'ios-install' }), false);
  const day = 24 * 60 * 60 * 1000;
  assert.equal(shouldOfferNotify({ ...base, dismissedAt: base.now - (NOTIFY_SNOOZE_DAYS - 1) * day }), false);
  assert.equal(shouldOfferNotify({ ...base, dismissedAt: base.now - (NOTIFY_SNOOZE_DAYS + 1) * day }), true);
});

test('link da notificação: ?versiculo=LIVRO.CAP.VERS', () => {
  assert.deepEqual(parseVerseLink('?versiculo=JHN.3.16'), { bookId: 'JHN', chapter: 3, verse: 16 });
  assert.deepEqual(parseVerseLink('?x=1&versiculo=1CO.13.4'), { bookId: '1CO', chapter: 13, verse: 4 });
  assert.equal(parseVerseLink('?versiculo=jhn.3.16'), null);
  assert.equal(parseVerseLink('?versiculo=JHN.0.16'), null);
  assert.equal(parseVerseLink('?versiculo=JHN.3.16;alert(1)'), null);
  assert.equal(parseVerseLink(''), null);
});

test('versículos do dia: texto exato da BPM, com o trecho em volta, curtos e sem repetir', () => {
  const corpus = readBpmCorpus();
  assert.ok(verses.length >= 365, `${verses.length} versículos: pelo menos um ano sem repetir`);
  assert.equal(new Set(verses.map((verse) => verse.code)).size, verses.length);
  for (const verse of verses) {
    const link = parseVerseLink(`?versiculo=${verse.code}`);
    assert.ok(link, verse.code);
    const original = corpus.get(link.bookId)?.get(link.chapter)?.find((item) => item.number === link.verse);
    assert.ok(original, `${verse.code} existe na BPM`);
    // Frase completa: um versículo ou alguns seguidos, até a frase fechar.
    const chapter = corpus.get(link.bookId).get(link.chapter);
    const end = verse.end ?? link.verse;
    assert.equal(verse.text, chapter.filter(({ number }) => number >= link.verse && number <= end).map(({ text }) => text).join(' '), verse.code);
    assert.ok(endsSentence(verse.text), `${verse.code}: a frase termina`);
    assert.ok(endsSentence(verse.passage.at(-1).text), `${verse.code}: o trecho termina`);
    assert.ok(verse.text.length <= 330, `${verse.code} cabe na notificação`);
    // Trecho do momento: versículos seguidos do mesmo capítulo, com o do dia entre eles.
    assert.ok(verse.passage.some((item) => item.number === link.verse), `${verse.code} está no trecho`);
    verse.passage.forEach((item, index) => {
      assert.equal(item.number, verse.passage[0].number + index, `${verse.code}: versículos seguidos`);
      assert.equal(item.text, chapter.find((line) => line.number === item.number)?.text, `${verse.code}: ${item.number}`);
    });
    assert.match(verse.reference, new RegExp(` ${link.chapter}:${link.verse}${verse.end ? `–${verse.end}` : ''}$`));
  }
});

test('versículo do dia: o mesmo o dia todo e muda no dia seguinte', () => {
  const morning = pickDailyVerse(verses, new Date(2026, 11, 18, 6, 0));
  assert.equal(pickDailyVerse(verses, new Date(2026, 11, 18, 23, 59)), morning);
  assert.notEqual(pickDailyVerse(verses, new Date(2026, 11, 19, 6, 0)), morning);
  assert.equal(pickDailyVerse([], new Date()), null);
});

/** Carrega o sw.js num ambiente falso de service worker. */
function loadServiceWorker({ clients = [], verseList = verses, cached = true } = {}) {
  const listeners = new Map();
  const shown = [];
  const opened = [];
  const scope = 'https://mdsscml.github.io/Biblia-viva/';
  const jsonResponse = () => ({ json: async () => verseList });
  const self = {
    location: new URL('sw.js', scope),
    registration: { scope, showNotification: async (title, options) => { shown.push({ title, options }); } },
    clients: {
      matchAll: async () => clients,
      openWindow: async (url) => { opened.push(url); },
      claim: async () => {},
    },
    addEventListener: (name, callback) => listeners.set(name, callback),
    skipWaiting: async () => {},
  };
  const context = vm.createContext({
    self,
    URL,
    Date,
    Math,
    Promise,
    caches: { open: async () => ({ match: async () => (cached ? jsonResponse() : undefined) }) },
    fetch: async () => (cached ? Promise.reject(new Error('sem rede')) : jsonResponse()),
  });
  vm.runInContext(read('sw.js'), context);
  const dispatch = async (name, event) => {
    const pending = [];
    listeners.get(name)({ ...event, waitUntil: (promise) => pending.push(promise) });
    await Promise.all(pending);
  };
  return { dispatch, shown, opened, context };
}

test('service worker: o aviso vira "Hora da Palavra" com o versículo do dia', async () => {
  const sw = loadServiceWorker();
  await sw.dispatch('push', {});
  assert.equal(sw.shown.length, 1);
  const { title, options } = sw.shown[0];
  const today = pickDailyVerse(verses, new Date());
  assert.equal(title, 'Hora da Palavra');
  assert.equal(options.body, `“${today.text}” ${today.reference}`);
  assert.equal(options.tag, 'leitura-diaria');
  assert.equal(options.data.url, `./?versiculo=${today.code}`);
  assert.equal(options.badge, './assets/icons/badge-96.png');
});

test('service worker: sem a lista guardada, busca na rede; sem nada, mostra o texto padrão', async () => {
  const fromNetwork = loadServiceWorker({ cached: false });
  await fromNetwork.dispatch('push', {});
  assert.match(fromNetwork.shown[0].options.body, /^“/);
  const empty = loadServiceWorker({ verseList: [] });
  await empty.dispatch('push', {});
  assert.equal(empty.shown[0].options.body, 'Um tempo para a Palavra hoje? Toque para abrir a Bíblia Viva.');
  assert.equal(empty.shown[0].options.data.url, './');
});

test('service worker: mesma conta do versículo do dia que o app', () => {
  const sw = loadServiceWorker();
  for (let day = 1; day <= 400; day += 7) {
    const date = new Date(2026, 0, day);
    assert.equal(sw.context.pickDailyVerse(verses, date), pickDailyVerse(verses, date));
  }
});

test('service worker: "Enviar um teste" mostra a mesma notificação', async () => {
  const sw = loadServiceWorker();
  await sw.dispatch('message', { data: { type: 'outra-coisa' } });
  assert.equal(sw.shown.length, 0);
  await sw.dispatch('message', { data: { type: 'notificacao-teste' } });
  assert.equal(sw.shown.length, 1);
});

test('service worker: tocar abre o versículo na janela aberta ou numa nova', async () => {
  const notification = { data: { url: './?versiculo=PSA.23.1' }, closed: false, close() { this.closed = true; } };
  const navigated = [];
  const open = {
    url: 'https://mdsscml.github.io/Biblia-viva/',
    navigate: async (url) => { navigated.push(url); return open; },
    focus: async () => { open.focused = true; },
  };
  const withWindow = loadServiceWorker({ clients: [open] });
  await withWindow.dispatch('notificationclick', { notification });
  assert.equal(notification.closed, true);
  assert.deepEqual(navigated, ['https://mdsscml.github.io/Biblia-viva/?versiculo=PSA.23.1']);
  assert.equal(open.focused, true);
  assert.deepEqual(withWindow.opened, []);

  const withoutWindow = loadServiceWorker({ clients: [{ url: 'https://outro.example/' }] });
  await withoutWindow.dispatch('notificationclick', { notification: { ...notification, close() {} } });
  assert.deepEqual(withoutWindow.opened, ['https://mdsscml.github.io/Biblia-viva/?versiculo=PSA.23.1']);
});

test('página: convite, folha e item da ofensiva; servidor local entrega os arquivos novos', () => {
  const html = read('index.html');
  for (const id of ['notify-card', 'notify-card-open', 'notify-card-dismiss', 'notify-dialog', 'close-notify', 'notify-state',
    'notify-help', 'notify-setup', 'notify-select', 'notify-preview-time', 'notify-save', 'notify-manage', 'notify-test',
    'notify-disable', 'streak-notify', 'streak-notify-text', 'streak-notify-button']) {
    assert.match(html, new RegExp(`id="${id}"`), id);
  }
  // Começam escondidos: o app só mostra com o servidor configurado.
  assert.match(html, /<section id="notify-card"[^>]* hidden>/);
  assert.match(html, /<section id="streak-notify"[^>]* hidden>/);
  for (const time of ['06:00', '07:00', '12:00', '21:00']) assert.match(html, new RegExp(`data-time="${time}"`));
  for (const path of ['/src/notify.mjs', '/src/notify-config.mjs', '/data/versiculos-notificacao.json', '/assets/icons/badge-96.png']) {
    assert.equal(checkRequest({ method: 'GET', url: path, headers: { host: '127.0.0.1:4173' } }, 4173), 200, path);
  }
});
