import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DAYS_PER_FREEZE,
  FREEZES_AT_START,
  HISTORY_DAYS,
  MAX_FREEZES,
  createStreak,
  dateKey,
  normalizeStreak,
  registerReading,
  settleStreak,
  shiftDay,
  summarizeStreak,
} from '../src/streak.mjs';

/**
 * Simula a pessoa lendo em vários dias, na ordem, a partir de um estado.
 * @param {string[]} days Dias de leitura (AAAA-MM-DD).
 * @param {object} [state] Estado inicial.
 * @returns {object} Estado final.
 */
function readOn(days, state = createStreak()) {
  for (const day of days) {
    state = registerReading(state, day).state;
  }
  return state;
}

/**
 * Lista de dias seguidos a partir de um início.
 * @param {string} start Primeiro dia.
 * @param {number} count Quantidade de dias.
 * @returns {string[]} Dias consecutivos.
 */
function consecutive(start, count) {
  return Array.from({ length: count }, (_, index) => shiftDay(start, index));
}

test('usa o dia local e atravessa meses, anos e anos bissextos', () => {
  assert.equal(dateKey(new Date(2026, 11, 15, 23, 59)), '2026-12-15');
  assert.equal(dateKey(new Date(2026, 0, 5, 0, 1)), '2026-01-05');
  assert.equal(shiftDay('2026-12-31', 1), '2027-01-01');
  assert.equal(shiftDay('2027-01-01', -1), '2026-12-31');
  assert.equal(shiftDay('2028-02-28', 1), '2028-02-29');
  assert.equal(shiftDay('2026-03-01', -1), '2026-02-28');
});

test('conta dias seguidos e não conta duas vezes no mesmo dia', () => {
  let state = createStreak();
  const first = registerReading(state, '2026-12-01');
  assert.equal(first.counted, true);
  assert.equal(first.state.current, 1);
  // Ler de novo no mesmo dia não muda nada.
  const again = registerReading(first.state, '2026-12-01');
  assert.equal(again.counted, false);
  assert.equal(again.state.current, 1);
  state = readOn(['2026-12-02', '2026-12-03'], again.state);
  assert.equal(state.current, 3);
  assert.equal(state.best, 3);
  assert.equal(summarizeStreak(state, '2026-12-03').readToday, true);
});

test('mantém a ofensiva viva até o fim do dia seguinte, mesmo sem ler ainda', () => {
  const state = readOn(['2026-12-01', '2026-12-02']);
  // Dia 3, antes de ler: a sequência continua valendo e hoje aparece pendente.
  const settled = settleStreak(state, '2026-12-03');
  assert.deepEqual(settled.frozenDays, []);
  const summary = summarizeStreak(settled.state, '2026-12-03');
  assert.equal(summary.current, 2);
  assert.equal(summary.readToday, false);
  assert.equal(summary.week.at(-1).status, 'today');
});

test('usa um congelamento sozinho quando a pessoa perde um dia', () => {
  const state = readOn(['2026-12-01', '2026-12-02', '2026-12-03']);
  assert.equal(state.freezes, FREEZES_AT_START);
  // Não leu no dia 4; volta no dia 5.
  const result = registerReading(state, '2026-12-05');
  assert.deepEqual(result.frozenDays, ['2026-12-04']);
  assert.equal(result.state.freezes, FREEZES_AT_START - 1);
  // O dia congelado segura a sequência, mas não soma: 3 lidos + hoje = 4.
  assert.equal(result.state.current, 4);
  assert.equal(result.state.history['2026-12-04'], 'frozen');
  const week = summarizeStreak(result.state, '2026-12-05').week.map((item) => item.status);
  assert.deepEqual(week.slice(-5), ['read', 'read', 'read', 'frozen', 'read']);
});

test('aplica o congelamento já ao abrir o app, antes de ler', () => {
  const state = readOn(['2026-12-01', '2026-12-02']);
  // Abriu no dia 4 sem ter lido no dia 3: o congelamento cobre o dia 3 e a ofensiva segue viva.
  const settled = settleStreak(state, '2026-12-04');
  assert.deepEqual(settled.frozenDays, ['2026-12-03']);
  assert.equal(summarizeStreak(settled.state, '2026-12-04').current, 2);
});

test('ganha um congelamento a cada 7 dias de leitura, guardando no máximo 2', () => {
  // Começa com 1; aos 7 dias ganha o segundo; aos 14 já está no máximo e não ganha mais.
  let state = createStreak();
  const earned = [];
  for (const day of consecutive('2026-11-01', 14)) {
    const result = registerReading(state, day);
    if (result.earnedFreeze) earned.push(result.state.current);
    state = result.state;
  }
  assert.deepEqual(earned, [DAYS_PER_FREEZE]);
  assert.equal(state.freezes, MAX_FREEZES);
  assert.equal(summarizeStreak(state, '2026-11-14').daysToNextFreeze, null);
  // Usou um congelamento; na próxima marca de 7 dias ganha de novo.
  state = registerReading(state, '2026-11-16').state; // cobre o dia 15
  assert.equal(state.freezes, MAX_FREEZES - 1);
  assert.equal(state.current, 15);
  assert.equal(summarizeStreak(state, '2026-11-16').daysToNextFreeze, 6);
  const at21 = readOn(consecutive('2026-11-17', 6), state);
  assert.equal(at21.current, 21);
  assert.equal(at21.freezes, MAX_FREEZES);
});

test('cobre vários dias seguidos se houver congelamentos para todos', () => {
  // 7 dias lidos = 2 congelamentos; perde dois dias e volta.
  const state = readOn(consecutive('2026-11-01', 7));
  assert.equal(state.freezes, 2);
  const result = registerReading(state, '2026-11-10');
  assert.deepEqual(result.frozenDays, ['2026-11-08', '2026-11-09']);
  assert.equal(result.state.freezes, 0);
  assert.equal(result.state.current, 8);
});

test('recomeça sem culpa: não gasta congelamentos à toa e guarda a melhor marca', () => {
  // 5 dias lidos e 1 congelamento; some por 3 dias (mais do que dá para cobrir).
  const state = readOn(consecutive('2026-12-01', 5));
  const settled = settleStreak(state, '2026-12-09');
  assert.equal(settled.restarted, true);
  assert.equal(settled.previous, 5);
  assert.deepEqual(settled.frozenDays, []);
  // O congelamento não foi desperdiçado numa sequência que ia recomeçar de qualquer jeito.
  assert.equal(settled.state.freezes, FREEZES_AT_START);
  assert.equal(summarizeStreak(settled.state, '2026-12-09').current, 0);
  // Volta a ler: começa do 1, com a melhor marca preservada.
  const back = registerReading(settled.state, '2026-12-09').state;
  assert.equal(back.current, 1);
  assert.equal(back.best, 5);
});

test('ignora o relógio do aparelho voltando no tempo', () => {
  const state = readOn(['2026-12-10', '2026-12-11']);
  const result = registerReading(state, '2026-12-05');
  assert.equal(result.counted, false);
  assert.equal(result.state.current, 2);
  assert.equal(result.state.lastActive, '2026-12-11');
});

test('mostra a última semana com dias da semana em português', () => {
  // 15/12/2026 é uma terça-feira.
  const state = readOn(['2026-12-13', '2026-12-14']);
  const { week } = summarizeStreak(state, '2026-12-15');
  assert.equal(week.length, 7);
  assert.deepEqual(week.map((item) => item.initial), ['Q', 'Q', 'S', 'S', 'D', 'S', 'T']);
  assert.equal(week.at(-1).name, 'terça-feira');
  assert.equal(week.at(-1).isToday, true);
  assert.deepEqual(week.map((item) => item.status), ['none', 'none', 'none', 'none', 'read', 'read', 'today']);
});

test('guarda só as últimas semanas de histórico', () => {
  const state = readOn(consecutive('2026-01-01', 60));
  const days = Object.keys(state.history);
  assert.equal(days.length, HISTORY_DAYS);
  assert.equal(days.sort()[0], shiftDay('2026-03-01', -(HISTORY_DAYS - 1)));
  assert.equal(state.current, 60);
});

test('aceita só estado salvo válido e corrige o resto', () => {
  for (const raw of [null, undefined, 'texto', 42, [], { version: 2 }]) {
    assert.deepEqual(normalizeStreak(raw), createStreak());
  }
  const fixed = normalizeStreak({
    version: 1,
    current: 4,
    best: 2,
    lastActive: '2026-12-10',
    freezes: 9,
    history: { '2026-12-10': 'read', 'ontem': 'read', '2026-12-09': 'talvez' },
  });
  // Melhor marca nunca fica menor que a atual; congelamentos fora do limite voltam ao padrão.
  assert.equal(fixed.best, 4);
  assert.equal(fixed.freezes, FREEZES_AT_START);
  assert.deepEqual(fixed.history, { '2026-12-10': 'read' });
  // Sem último dia ativo, não há sequência em andamento.
  assert.equal(normalizeStreak({ version: 1, current: 8, lastActive: 'x' }).current, 0);
});

test('não altera o estado recebido', () => {
  const state = readOn(['2026-12-01']);
  const snapshot = structuredClone(state);
  registerReading(state, '2026-12-03');
  settleStreak(state, '2026-12-09');
  assert.deepEqual(state, snapshot);
});

test('mostra o contador na tela inicial e a janela de detalhes com textos seguros', async () => {
  const { readFileSync } = await import('node:fs');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const app = readFileSync(new URL('../src/app.mjs', import.meta.url), 'utf8');
  const styles = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const server = readFileSync(new URL('../src/study-server.mjs', import.meta.url), 'utf8');

  // Contador ao lado do cumprimento, na página "Hoje", e janela com semana e congelamentos.
  const welcome = html.match(/<div class="welcome-row today-heading-row">[\s\S]*?<\/button>/)?.[0] ?? '';
  assert.match(welcome, /id="streak-button"[^>]*aria-haspopup="dialog"/);
  assert.doesNotMatch(html, /daily-mark/);
  const dialog = html.match(/<dialog id="streak-dialog"[\s\S]*?<\/dialog>/)?.[0] ?? '';
  for (const id of ['streak-dialog-count', 'streak-message', 'streak-week', 'streak-freeze-count', 'streak-freeze-text', 'streak-best', 'close-streak']) {
    assert.match(dialog, new RegExp(`id="${id}"`), id);
  }
  assert.match(html, /id="streak-toast"[^>]*role="status"/);

  // Conta no fim do capítulo (com tempo mínimo) e ao concluir um dia do plano; nunca usa innerHTML.
  assert.match(app, /const MIN_CHAPTER_READ_MS = 15000;/);
  assert.match(app, /renderChapter\(\);\s*startChapterReading\(\);/);
  assert.match(app, /if \(result\.completedDay\) \{\s*\/\/[^\n]*\n\s*registerStreakReading\(\);/);
  assert.match(app, /const STREAK_STORAGE_KEY = 'biblia-viva:streak-v1';/);
  assert.doesNotMatch(app, /streak\w*\.innerHTML/i);
  assert.match(server, /'\/src\/streak\.mjs'/);

  // Ícones por máscara e versão escura de cada parte principal.
  assert.match(styles, /\.streak-day\.is-read \.streak-day-mark::before\s*\{[^}]*mask:/);
  for (const selector of ['.streak-badge', '.streak-day-mark', '.streak-freeze-card', '.streak-toast']) {
    assert.ok(styles.includes(`:root[data-theme="dark"] ${selector} {`), `tema escuro: ${selector}`);
  }
});
