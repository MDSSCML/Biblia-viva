import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import {
  APP_PUBLIC_URL,
  buildReminderIcs,
  DEFAULT_REMINDER_TIME,
  detectReminderPlatform,
  escapeIcsText,
  FEATURED_REMINDER_TIMES,
  foldIcsLine,
  formatReminderTime,
  googleCalendarUrl,
  localStamp,
  nextReminderStart,
  normalizeReminderTime,
  parseSavedReminder,
  REMINDER_SNOOZE_DAYS,
  REMINDER_TIMES,
  reminderFilePath,
  shouldOfferReminder,
} from '../src/reminder.mjs';
import { checkRequest } from '../src/study-server.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const bytes = (text) => new TextEncoder().encode(text).length;
// Desfaz a dobra do .ics (CRLF + espaço) para ler as propriedades inteiras.
const unfold = (ics) => ics.replace(/\r\n /g, '').split('\r\n').filter(Boolean);

test('horários: de 30 em 30 minutos, atalhos e padrão dentro da lista', () => {
  assert.equal(REMINDER_TIMES.length, 48);
  assert.equal(REMINDER_TIMES[0], '00:00');
  assert.equal(REMINDER_TIMES[15], '07:30');
  assert.equal(REMINDER_TIMES.at(-1), '23:30');
  assert.ok(FEATURED_REMINDER_TIMES.every((time) => REMINDER_TIMES.includes(time)));
  assert.ok(REMINDER_TIMES.includes(DEFAULT_REMINDER_TIME));
  assert.equal(normalizeReminderTime('7:00'), '07:00');
  assert.equal(normalizeReminderTime(' 21:30 '), '21:30');
  for (const bad of ['07:15', '24:00', '7h', '', null, undefined, 700]) {
    assert.equal(normalizeReminderTime(bad), null, String(bad));
  }
  assert.equal(formatReminderTime('07:00'), '7:00');
  assert.equal(formatReminderTime('00:30'), '0:30');
  assert.equal(reminderFilePath('07:00'), './lembretes/lembrete-0700.ics');
});

test('primeiro aviso: hoje se ainda dá tempo, senão amanhã (vira mês e ano)', () => {
  const at = (...parts) => new Date(...parts);
  assert.equal(localStamp(nextReminderStart(at(2026, 11, 18, 6, 0), '07:00')), '20261218T070000');
  // Menos de 2 minutos de folga: já vai para amanhã.
  assert.equal(localStamp(nextReminderStart(at(2026, 11, 18, 6, 59), '07:00')), '20261219T070000');
  assert.equal(localStamp(nextReminderStart(at(2026, 11, 18, 8, 0), '07:00')), '20261219T070000');
  assert.equal(localStamp(nextReminderStart(at(2026, 11, 31, 22, 0), '21:00')), '20270101T210000');
  assert.equal(localStamp(nextReminderStart(at(2026, 1, 28, 23, 50), '00:00')), '20260301T000000');
});

test('Google Agenda: evento de 10 minutos, todo dia, com texto, link do app e fuso', () => {
  const url = new URL(googleCalendarUrl({ time: '07:00', now: new Date(2026, 11, 18, 0, 5), timeZone: 'America/Sao_Paulo' }));
  assert.equal(url.origin + url.pathname, 'https://calendar.google.com/calendar/render');
  assert.equal(url.searchParams.get('action'), 'TEMPLATE');
  assert.equal(url.searchParams.get('text'), 'Hora da Palavra · Bíblia Viva');
  assert.equal(url.searchParams.get('dates'), '20261218T070000/20261218T071000');
  assert.equal(url.searchParams.get('recur'), 'RRULE:FREQ=DAILY');
  assert.equal(url.searchParams.get('ctz'), 'America/Sao_Paulo');
  assert.equal(url.searchParams.get('details'), `Um tempo para a Palavra.\nAbrir a Bíblia Viva: ${APP_PUBLIC_URL}`);
  // Espaços como %20: nenhum "+" no endereço.
  assert.doesNotMatch(url.search, /\+/);
  const late = new URL(googleCalendarUrl({ time: '23:30', now: new Date(2026, 11, 18, 23, 40) }));
  assert.equal(late.searchParams.get('dates'), '20261219T233000/20261219T234000');
  assert.equal(late.searchParams.get('ctz'), null);
});

test('formato .ics: escape e dobra de linhas em 75 bytes sem cortar letra acentuada', () => {
  assert.equal(escapeIcsText('a;b,c\\d\ne'), 'a\\;b\\,c\\\\d\\ne');
  const long = `DESCRIPTION:${'Bíblia Viva · Palavra '.repeat(12)}`;
  const folded = foldIcsLine(long);
  const lines = folded.split('\r\n');
  assert.ok(lines.length > 1);
  assert.ok(lines.every((line) => bytes(line) <= 75), lines.map(bytes).join(','));
  assert.ok(lines.slice(1).every((line) => line.startsWith(' ')));
  assert.equal(folded.replace(/\r\n /g, ''), long);
  assert.equal(foldIcsLine('CURTA:1'), 'CURTA:1');
});

test('arquivo .ics: evento diário de 10 minutos com alerta na hora, válido para agendas', () => {
  const ics = buildReminderIcs('07:00');
  // Só CRLF e nenhuma linha física acima de 75 bytes.
  assert.doesNotMatch(ics.replace(/\r\n/g, ''), /[\r\n]/);
  assert.ok(ics.endsWith('\r\n'));
  assert.ok(ics.split('\r\n').every((line) => bytes(line) <= 75));
  const lines = unfold(ics);
  assert.equal(lines[0], 'BEGIN:VCALENDAR');
  assert.equal(lines.at(-1), 'END:VCALENDAR');
  for (const expected of [
    'VERSION:2.0', 'BEGIN:VEVENT', 'UID:lembrete-0700@mdsscml.github.io', 'DTSTART:20260101T070000',
    'DTEND:20260101T071000', 'RRULE:FREQ=DAILY', 'SUMMARY:Hora da Palavra · Bíblia Viva',
    `DESCRIPTION:Um tempo para a Palavra.\\nAbrir a Bíblia Viva: ${APP_PUBLIC_URL}`, `URL:${APP_PUBLIC_URL}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0S', 'END:VALARM', 'END:VEVENT',
  ]) {
    assert.ok(lines.includes(expected), expected);
  }
  // Abre e fecha cada bloco na ordem certa.
  assert.ok(lines.indexOf('BEGIN:VALARM') > lines.indexOf('BEGIN:VEVENT'));
  assert.ok(lines.indexOf('END:VALARM') < lines.indexOf('END:VEVENT'));
  // Início e fim diferentes (o iPhone recusa evento sem duração), também às 23:30.
  assert.ok(unfold(buildReminderIcs('23:30')).includes('DTEND:20260101T234000'));
  assert.throws(() => buildReminderIcs('07:15'), /Horário inválido/);
});

test('arquivos .ics publicados: um por horário, iguais ao que o código gera, e o Git não converte', () => {
  const folder = new URL('../lembretes/', import.meta.url);
  const files = readdirSync(folder).sort();
  assert.deepEqual(files, REMINDER_TIMES.map((time) => reminderFilePath(time).split('/').pop()).sort());
  const uids = new Set();
  for (const time of REMINDER_TIMES) {
    const file = readFileSync(new URL(reminderFilePath(time).split('/').pop(), folder), 'utf8');
    assert.equal(file, buildReminderIcs(time), `${time}: rode "node tools/gerar-lembretes.mjs"`);
    uids.add(unfold(file).find((line) => line.startsWith('UID:')));
  }
  assert.equal(uids.size, REMINDER_TIMES.length);
  assert.match(read('.gitattributes'), /^\*\.ics -text\r?$/m);
});

test('servidor local: só os 48 arquivos do lembrete, com nome exato', () => {
  const headers = { host: 'localhost:4173' };
  const status = (url) => checkRequest({ method: 'GET', url, headers }, 4173);
  assert.equal(status('/lembretes/lembrete-0700.ics'), 200);
  assert.equal(status('/lembretes/lembrete-2330.ics'), 200);
  for (const denied of ['/lembretes/lembrete-2400.ics', '/lembretes/lembrete-0715.ics', '/lembretes/../.env',
    '/lembretes/lembrete-0700.ics.bak', '/lembretes/sub/lembrete-0700.ics', '/lembretes/']) {
    assert.equal(status(denied), 404, denied);
  }
  assert.equal(checkRequest({ method: 'POST', url: '/lembretes/lembrete-0700.ics', headers }, 4173), 405);
  assert.match(read('src/study-server.mjs'), /'text\/calendar; charset=utf-8'/);
  // O service worker não guarda nem troca os arquivos da agenda.
  assert.match(read('sw.js'), /if \(url\.pathname\.endsWith\('\.ics'\)\) return;/);
});

test('plataforma: iPhone e iPad pelo arquivo, Android pelo Google Agenda, computador pelos dois', () => {
  assert.equal(detectReminderPlatform({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X)' }), 'ios');
  assert.equal(detectReminderPlatform({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', maxTouchPoints: 5 }), 'ios');
  assert.equal(detectReminderPlatform({ userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-A546E)' }), 'android');
  assert.equal(detectReminderPlatform({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }), 'other');
  assert.equal(detectReminderPlatform({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', maxTouchPoints: 0 }), 'other');
});

test('lembrete salvo e quando oferecer: só para quem leu, sem lembrete, sem pausa e sem o outro convite', () => {
  assert.deepEqual(parseSavedReminder({ time: '07:00', savedAt: '2026-12-18' }), { time: '07:00', savedAt: '2026-12-18' });
  for (const bad of [null, 'x', { time: '07:15', savedAt: '2026-12-18' }, { time: '07:00' }, { time: '07:00', savedAt: 'ontem' }]) {
    assert.equal(parseSavedReminder(bad), null, JSON.stringify(bad));
  }
  const now = Date.UTC(2026, 11, 18);
  const day = 24 * 60 * 60 * 1000;
  const base = { saved: null, dismissedAt: null, now, hasRead: true, installCardVisible: false };
  assert.equal(shouldOfferReminder(base), true);
  assert.equal(shouldOfferReminder({ ...base, hasRead: false }), false);
  assert.equal(shouldOfferReminder({ ...base, saved: { time: '07:00', savedAt: '2026-12-18' } }), false);
  assert.equal(shouldOfferReminder({ ...base, installCardVisible: true }), false);
  assert.equal(shouldOfferReminder({ ...base, dismissedAt: now - 3 * day }), false);
  assert.equal(shouldOfferReminder({ ...base, dismissedAt: now - (REMINDER_SNOOZE_DAYS + 1) * day }), true);
});

test('tela: convite, janela em três passos, atalho na ofensiva e links certos para cada aparelho', () => {
  const html = read('index.html');
  const app = read('src/app.mjs');
  assert.match(html, /id="reminder-card"[^>]*hidden/);
  assert.match(html, /<dialog id="reminder-dialog" class="note-dialog mood-sheet reminder-sheet"/);
  for (const id of ['reminder-step-choose', 'reminder-step-confirm', 'reminder-step-done', 'reminder-fallback', 'streak-reminder-button']) {
    assert.match(html, new RegExp(`id="${id}"`), id);
  }
  const chips = [...html.matchAll(/class="reminder-chip" type="button" data-time="(\d\d:\d\d)"/g)].map((match) => match[1]);
  assert.deepEqual(chips, [...FEATURED_REMINDER_TIMES]);
  assert.match(html, /<label for="reminder-select">Outro horário<\/label>/);
  // iPhone: arquivo aberto direto (sem download); os outros baixam o arquivo.
  assert.match(app, /if \(kind === 'file' && state\.reminder\.platform !== 'ios'\) \{\s*link\.setAttribute\('download'/);
  assert.match(app, /setReminderLink\(elements\.reminderPrimary, platform === 'ios' \? 'file' : 'google'\)/);
  // Sem internet: não abre a agenda e explica.
  assert.match(app, /function handleReminderLink\(event\) \{[\s\S]*?navigator\.onLine === false[\s\S]*?event\.preventDefault\(\)/);
  assert.match(app, /localStorage\.setItem\(REMINDER_STORAGE_KEY, JSON\.stringify\(\{ time: state\.reminder\.time, savedAt: dateKey\(new Date\(\)\) \}\)\)/);
});
