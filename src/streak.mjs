// Ofensiva sem culpa: dias seguidos de leitura, no estilo Duolingo, com congelamento.
// Só regras puras (sem tela e sem armazenamento), para serem testadas com datas fixas.
//
// Como funciona:
// - Um dia conta quando a pessoa lê (o app decide o que é "ler": fim de capítulo ou dia do plano).
// - Congelamento: se um ou mais dias passam sem leitura, congelamentos guardados cobrem esses dias
//   automaticamente e a ofensiva continua. Dia congelado segura a sequência, mas não soma.
// - A pessoa começa com 1 congelamento e ganha mais 1 a cada 7 dias de leitura (guarda no máximo 2).
// - Sem culpa: se faltar congelamento para cobrir a ausência, a ofensiva recomeça SEM gastar
//   os congelamentos guardados (eles ficam para a próxima) e a melhor marca nunca se perde.
//
// Datas são chaves "AAAA-MM-DD" no horário local do aparelho (o dia vira à meia-noite local).

/** Congelamentos com que toda pessoa começa. */
export const FREEZES_AT_START = 1;
/** Máximo de congelamentos guardados ao mesmo tempo. */
export const MAX_FREEZES = 2;
/** A cada quantos dias de leitura seguidos a pessoa ganha um congelamento. */
export const DAYS_PER_FREEZE = 7;
/** Quantos dias de histórico guardar (a janela mostra a última semana). */
export const HISTORY_DAYS = 35;

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Chave do dia no horário local do aparelho.
 * @param {Date} date Data.
 * @returns {string} Dia no formato AAAA-MM-DD.
 */
export function dateKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * Soma (ou subtrai) dias de calendário a uma chave de data, atravessando meses e anos.
 * @param {string} key Dia AAAA-MM-DD.
 * @param {number} amount Quantidade de dias (negativo volta no tempo).
 * @returns {string} Novo dia AAAA-MM-DD.
 */
export function shiftDay(key, amount) {
  const [year, month, day] = key.split('-').map(Number);
  // Meio-dia evita qualquer efeito de horário de verão na troca de data.
  return dateKey(new Date(year, month - 1, day + amount, 12));
}

/**
 * Estado inicial de quem nunca leu.
 * @returns {{version: 1, current: number, best: number, lastActive: string|null, freezes: number, history: Record<string, 'read'|'frozen'>}} Estado novo.
 */
export function createStreak() {
  return { version: 1, current: 0, best: 0, lastActive: null, freezes: FREEZES_AT_START, history: {} };
}

/**
 * Aceita só um estado salvo válido; qualquer coisa estranha vira um estado novo (ou é corrigida).
 * @param {unknown} raw Valor lido do navegador.
 * @returns {ReturnType<typeof createStreak>} Estado seguro para usar.
 */
export function normalizeStreak(raw) {
  if (!raw || typeof raw !== 'object' || raw.version !== 1) {
    return createStreak();
  }
  const whole = (value, max) => (Number.isInteger(value) && value >= 0 && value <= max ? value : null);
  const lastActive = typeof raw.lastActive === 'string' && DATE_KEY.test(raw.lastActive) ? raw.lastActive : null;
  // Sem último dia ativo, não existe sequência em andamento.
  const current = lastActive ? (whole(raw.current, 100000) ?? 0) : 0;
  const history = {};
  if (raw.history && typeof raw.history === 'object' && !Array.isArray(raw.history)) {
    for (const [day, status] of Object.entries(raw.history)) {
      if (DATE_KEY.test(day) && (status === 'read' || status === 'frozen')) {
        history[day] = status;
      }
    }
  }
  return {
    version: 1,
    current,
    best: Math.max(whole(raw.best, 100000) ?? 0, current),
    lastActive,
    freezes: whole(raw.freezes, MAX_FREEZES) ?? FREEZES_AT_START,
    history,
  };
}

/**
 * Remove do histórico os dias mais antigos que a janela guardada.
 * @param {ReturnType<typeof createStreak>} state Estado (alterado no lugar).
 * @param {string} today Dia atual.
 * @returns {ReturnType<typeof createStreak>} O mesmo estado.
 */
function pruneHistory(state, today) {
  const oldest = shiftDay(today, -(HISTORY_DAYS - 1));
  for (const day of Object.keys(state.history)) {
    if (day < oldest) {
      delete state.history[day];
    }
  }
  return state;
}

/**
 * Cobre os dias sem leitura entre o último dia ativo e ontem.
 * - Se houver congelamentos para TODOS esses dias, usa um por dia e a ofensiva continua.
 * - Se não houver, a ofensiva recomeça e os congelamentos ficam guardados (nada é desperdiçado).
 * Não altera o estado recebido.
 * @param {ReturnType<typeof createStreak>} state Estado atual.
 * @param {string} today Dia atual (AAAA-MM-DD).
 * @returns {{state: ReturnType<typeof createStreak>, frozenDays: string[], restarted: boolean, previous: number}} Novo estado e o que aconteceu.
 */
export function settleStreak(state, today) {
  const next = normalizeStreak(structuredClone(state));
  const yesterday = shiftDay(today, -1);
  // Nada a cobrir: sem sequência, já ativa ontem/hoje, ou relógio voltou no tempo.
  if (!next.lastActive || next.lastActive >= yesterday) {
    return { state: pruneHistory(next, today), frozenDays: [], restarted: false, previous: next.current };
  }
  const missed = [];
  for (let day = shiftDay(next.lastActive, 1); day <= yesterday; day = shiftDay(day, 1)) {
    missed.push(day);
  }
  const previous = next.current;
  if (missed.length <= next.freezes) {
    // Congelamentos cobrem a ausência inteira.
    for (const day of missed) {
      next.history[day] = 'frozen';
    }
    next.freezes -= missed.length;
    next.lastActive = yesterday;
    return { state: pruneHistory(next, today), frozenDays: missed, restarted: false, previous };
  }
  // Ausência maior que os congelamentos: recomeça, sem gastar nenhum.
  next.current = 0;
  next.lastActive = null;
  return { state: pruneHistory(next, today), frozenDays: [], restarted: previous > 0, previous };
}

/**
 * Registra a leitura de hoje (contar duas vezes no mesmo dia não muda nada).
 * Antes, cobre os dias perdidos com congelamentos, se houver.
 * @param {ReturnType<typeof createStreak>} state Estado atual.
 * @param {string} today Dia atual (AAAA-MM-DD).
 * @returns {{state: ReturnType<typeof createStreak>, counted: boolean, earnedFreeze: boolean, frozenDays: string[]}} Novo estado e o que aconteceu.
 */
export function registerReading(state, today) {
  const settled = settleStreak(state, today);
  const next = settled.state;
  const unchanged = { state: next, counted: false, earnedFreeze: false, frozenDays: settled.frozenDays };
  // Já contou hoje, ou o relógio do aparelho voltou para antes do último dia ativo.
  if (next.history[today] === 'read' || (next.lastActive && next.lastActive > today)) {
    return unchanged;
  }
  next.history[today] = 'read';
  // Depois de settleStreak, lastActive é ontem (sequência viva) ou null (começando agora).
  next.current = next.lastActive ? next.current + 1 : 1;
  next.lastActive = today;
  next.best = Math.max(next.best, next.current);
  // A cada 7 dias de leitura na sequência, ganha um congelamento (até o máximo).
  const earnedFreeze = next.current % DAYS_PER_FREEZE === 0 && next.freezes < MAX_FREEZES;
  if (earnedFreeze) {
    next.freezes += 1;
  }
  return { state: next, counted: true, earnedFreeze, frozenDays: settled.frozenDays };
}

const WEEKDAY_INITIALS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const WEEKDAY_NAMES = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];

/**
 * Resumo para a tela: dias seguidos, melhor marca, congelamentos e a última semana.
 * Use com um estado já passado por settleStreak no dia de hoje.
 * @param {ReturnType<typeof createStreak>} state Estado.
 * @param {string} today Dia atual (AAAA-MM-DD).
 * @returns {{current: number, best: number, freezes: number, readToday: boolean, daysToNextFreeze: number|null, week: Array<{day: string, initial: string, name: string, status: 'read'|'frozen'|'today'|'none', isToday: boolean}>}} Resumo.
 */
export function summarizeStreak(state, today) {
  const alive = state.lastActive === today || state.lastActive === shiftDay(today, -1);
  const current = alive ? state.current : 0;
  const week = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = shiftDay(today, -offset);
    const [year, month, date] = day.split('-').map(Number);
    const weekday = new Date(year, month - 1, date, 12).getDay();
    week.push({
      day,
      initial: WEEKDAY_INITIALS[weekday],
      name: WEEKDAY_NAMES[weekday],
      // "today" = hoje ainda sem leitura; "none" = dia sem leitura (mostrado de forma neutra).
      status: state.history[day] ?? (offset === 0 ? 'today' : 'none'),
      isToday: offset === 0,
    });
  }
  return {
    current,
    best: state.best,
    freezes: state.freezes,
    readToday: state.history[today] === 'read',
    // Quantos dias de leitura faltam para ganhar o próximo congelamento (null se já está no máximo).
    daysToNextFreeze: state.freezes >= MAX_FREEZES ? null : DAYS_PER_FREEZE - (current % DAYS_PER_FREEZE),
    week,
  };
}
