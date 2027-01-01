/**
 * Planos de leitura: regras puras (sem tela nem armazenamento), usadas pelo app e pelos testes.
 *
 * Os planos em si (dias, capítulos, minutos) vêm de data/planos.json, gerado por
 * tools/gerar-planos.mjs a partir da BPM. Aqui fica o andamento da pessoa:
 * - o plano anda por SEQUÊNCIA, não por data: quem para três dias continua do dia seguinte ao último lido,
 *   sem "atrasado";
 * - um dia termina quando todos os capítulos dele foram lidos até o fim no leitor, ou com "Concluir o dia";
 * - "já leu hoje" = um dia do plano foi concluído hoje (data local do aparelho). É isso que decide se a
 *   notificação traz a leitura do plano ou o versículo do dia (sw.js repete essa regra; há teste).
 *
 * Estado guardado (IndexedDB, com cópia no localStorage; veja src/plan-store.mjs):
 * {
 *   version: 1,
 *   activeId: 'marcos-16' | null,            // plano em andamento
 *   progress: { [planId]: {                   // andamento de cada plano já começado (trocar de plano não perde nada)
 *     done: 3,                                // dias concluídos (o próximo é done + 1)
 *     lastDoneDate: '2026-12-18' | null,      // dia em que o último dia do plano foi concluído
 *     startedAt: '2026-12-15',                // quando começou
 *     startsOn: '2027-01-01' | null,          // começo marcado para o futuro (Bíblia no Ano Novo)
 *     partial: ['PSA.3'] ,                    // capítulos já lidos do próximo dia (dias com vários capítulos)
 *   } },
 *   finished: [{ id, date }],                 // planos terminados (mais recentes por último)
 *   notifyMode: 'plan' | 'verse',             // o que a notificação diária traz
 *   updatedAt: '2026-12-18T21:00:00.000Z',    // para escolher a cópia mais nova entre IndexedDB e localStorage
 * }
 */

/** Versão do estado guardado. */
export const PLAN_STATE_VERSION = 1;
/** O que a notificação pode trazer: a leitura do plano (quando houver) ou sempre o versículo do dia. */
export const NOTIFY_MODES = Object.freeze(['plan', 'verse']);
/** Grupos do catálogo, na ordem da tela. */
export const PLAN_GROUPS = Object.freeze([
  // Planos de época (Quaresma, Semana Santa, Pentecostes, Dia das Mães e dos Pais, Natal): só aparecem perto da data.
  { id: 'epoca', eyebrow: 'PARA ESTA ÉPOCA', title: 'Datas especiais' },
  { id: 'comecar', eyebrow: 'PARA COMEÇAR', title: 'Curtos, para criar o hábito' },
  { id: 'momento', eyebrow: 'PARA O SEU MOMENTO', title: 'Uma semana com um tema' },
  { id: 'longe', eyebrow: 'PARA IR MAIS LONGE', title: 'Para quem já tem o hábito' },
]);
/** Plano antigo "Sete dias de esperança": o progresso de antes (lista de dias) vira o andamento dele. */
export const LEGACY_PLAN_ID = 'esperanca-7';
/** Plano da Bíblia em 1 ano (o destaque de fim de ano usa ele). */
export const YEAR_PLAN_ID = 'biblia-1-ano';
/** Página de cada plano no site (planos/<nome>.html), com a lista dos dias e a folha em PDF para imprimir. */
export const PLAN_PAGES = Object.freeze({
  'biblia-1-ano': 'biblia-em-1-ano',
  'nt-90': 'novo-testamento-em-90-dias',
  'salmos-30': 'salmos-em-30-dias',
  'proverbios-31': 'proverbios-em-31-dias',
  'marcos-16': 'marcos-em-16-dias',
  'quaresma-40': 'quaresma-em-40-dias',
  'semana-santa-8': 'semana-santa-em-8-dias',
  'pentecostes-7': 'pentecostes-em-7-dias',
  'maes-7': 'dia-das-maes-em-7-dias',
  'pais-7': 'dia-dos-pais-em-7-dias',
  'natal-7': 'natal-em-7-dias',
  'ansiedade-7': 'ansiedade-em-7-dias',
  'esperanca-7': 'esperanca-em-7-dias',
});
/**
 * Link para a folha em PDF de um plano: abre a página dele no site, no ponto em que se baixa.
 * @param {string} planId Plano.
 * @returns {string} Endereço a partir da página do app. Plano sem página: a lista de todos.
 */
export function planPrintLink(planId) {
  return `./planos/${Object.hasOwn(PLAN_PAGES, planId) ? `${PLAN_PAGES[planId]}.html` : ''}#imprimir`;
}
/** Planos terminados guardados (os mais antigos saem). */
const MAX_FINISHED = 50;

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const REFERENCE = /^[1-3A-Z][A-Z0-9]{2}\.\d{1,3}$/;
const PLAN_ID = /^[a-z0-9-]{1,40}$/;

/**
 * Estado de quem nunca abriu um plano.
 * @returns {object} Estado novo.
 */
export function emptyPlanState() {
  return { version: PLAN_STATE_VERSION, activeId: null, progress: {}, finished: [], notifyMode: 'plan', updatedAt: null };
}

/**
 * Procura um plano pelo id.
 * @param {Array<object>} plans Planos de data/planos.json.
 * @param {string|null|undefined} id Id do plano.
 * @returns {object|null} Plano ou null.
 */
export function findPlan(plans, id) {
  return Array.isArray(plans) ? plans.find((plan) => plan.id === id) ?? null : null;
}

/**
 * Diferença em dias de calendário entre duas datas AAAA-MM-DD (b - a).
 * @param {string} a Data inicial.
 * @param {string} b Data final.
 * @returns {number} Dias (negativo se b vem antes).
 */
export function daysBetween(a, b) {
  const toUtc = (key) => {
    const [year, month, day] = key.split('-').map(Number);
    return Date.UTC(year, month - 1, day);
  };
  return Math.round((toUtc(b) - toUtc(a)) / 86400000);
}

/**
 * Confere e limpa um estado lido do armazenamento (ou de um backup). Nunca lança erro:
 * o que não confere é descartado, e o resto continua valendo.
 * @param {unknown} raw Valor lido.
 * @param {Array<object>} plans Planos conhecidos.
 * @returns {object} Estado válido.
 */
export function normalizePlanState(raw, plans) {
  const state = emptyPlanState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return state;
  if (NOTIFY_MODES.includes(raw.notifyMode)) state.notifyMode = raw.notifyMode;
  if (typeof raw.updatedAt === 'string' && Number.isFinite(Date.parse(raw.updatedAt))) state.updatedAt = raw.updatedAt;
  const progress = raw.progress && typeof raw.progress === 'object' && !Array.isArray(raw.progress) ? raw.progress : {};
  for (const [id, entry] of Object.entries(progress)) {
    const plan = findPlan(plans, id);
    if (!plan || !entry || typeof entry !== 'object') continue;
    const done = Number.isInteger(entry.done) ? Math.min(Math.max(entry.done, 0), plan.days.length) : 0;
    const nextReadings = plan.days[done]?.readings ?? [];
    state.progress[id] = {
      done,
      lastDoneDate: DATE.test(entry.lastDoneDate ?? '') ? entry.lastDoneDate : null,
      startedAt: DATE.test(entry.startedAt ?? '') ? entry.startedAt : null,
      startsOn: DATE.test(entry.startsOn ?? '') ? entry.startsOn : null,
      // Só capítulos que pertencem mesmo ao próximo dia, sem repetir.
      partial: Array.isArray(entry.partial)
        ? [...new Set(entry.partial.filter((ref) => typeof ref === 'string' && REFERENCE.test(ref) && nextReadings.includes(ref)))]
        : [],
    };
  }
  if (typeof raw.activeId === 'string' && state.progress[raw.activeId]) state.activeId = raw.activeId;
  if (Array.isArray(raw.finished)) {
    state.finished = raw.finished
      .filter((item) => item && PLAN_ID.test(item.id ?? '') && findPlan(plans, item.id) && DATE.test(item.date ?? ''))
      .map((item) => ({ id: item.id, date: item.date }))
      .slice(-MAX_FINISHED);
  }
  return state;
}

/**
 * Leva o progresso do plano antigo (lista de dias concluídos, 1 a 7) para o plano "Sete dias de esperança".
 * Só quando ainda não há nada guardado do jeito novo.
 * @param {object} state Estado atual (normalizado).
 * @param {unknown} completedDays Lista antiga.
 * @param {Array<object>} plans Planos.
 * @param {string} today Dia de hoje (AAAA-MM-DD).
 * @returns {object} Estado (o mesmo, se não houver o que levar).
 */
export function migrateLegacyProgress(state, completedDays, plans, today) {
  const plan = findPlan(plans, LEGACY_PLAN_ID);
  if (!plan || state.progress[LEGACY_PLAN_ID] || !Array.isArray(completedDays)) return state;
  const valid = new Set(completedDays.filter((day) => Number.isInteger(day) && day >= 1 && day <= plan.days.length));
  if (valid.size === 0) return state;
  const done = Math.min(valid.size, plan.days.length);
  const next = structuredClone(state);
  next.progress[LEGACY_PLAN_ID] = { done, lastDoneDate: null, startedAt: today, startsOn: null, partial: [] };
  if (done >= plan.days.length) {
    next.finished.push({ id: LEGACY_PLAN_ID, date: today });
  } else if (!next.activeId) {
    next.activeId = LEGACY_PLAN_ID;
  }
  return next;
}

/**
 * Começa (ou retoma) um plano e o torna o plano ativo. O andamento de outros planos fica guardado.
 * Um plano já terminado recomeça do Dia 1.
 * @param {object} state Estado.
 * @param {Array<object>} plans Planos.
 * @param {string} planId Plano.
 * @param {string} today Hoje (AAAA-MM-DD).
 * @param {{startsOn?: string|null}} [options] Começo marcado para o futuro.
 * @returns {object} Novo estado.
 */
export function startPlan(state, plans, planId, today, { startsOn = null } = {}) {
  const plan = findPlan(plans, planId);
  if (!plan) return state;
  const next = structuredClone(state);
  const current = next.progress[planId];
  const scheduled = startsOn && DATE.test(startsOn) && daysBetween(today, startsOn) > 0 ? startsOn : null;
  if (!current || current.done >= plan.days.length || scheduled) {
    next.progress[planId] = { done: 0, lastDoneDate: null, startedAt: scheduled ?? today, startsOn: scheduled, partial: [] };
  }
  next.activeId = planId;
  return next;
}

/**
 * Recomeça um plano do Dia 1 (e o deixa ativo).
 * @param {object} state Estado.
 * @param {Array<object>} plans Planos.
 * @param {string} planId Plano.
 * @param {string} today Hoje.
 * @returns {object} Novo estado.
 */
export function restartPlan(state, plans, planId, today) {
  if (!findPlan(plans, planId)) return state;
  const next = structuredClone(state);
  next.progress[planId] = { done: 0, lastDoneDate: null, startedAt: today, startsOn: null, partial: [] };
  next.activeId = planId;
  return next;
}

/**
 * Para de seguir o plano ativo (o andamento continua guardado para retomar depois).
 * @param {object} state Estado.
 * @returns {object} Novo estado.
 */
export function leavePlan(state) {
  const next = structuredClone(state);
  next.activeId = null;
  return next;
}

/**
 * Situação do plano ativo hoje: o que mostrar na tela inicial, no catálogo e na notificação.
 * @param {object} state Estado.
 * @param {Array<object>} plans Planos.
 * @param {string} today Hoje (AAAA-MM-DD).
 * @returns {null|{plan: object, progress: object, dayNumber: number|null, day: object|null, doneToday: boolean,
 *   waiting: boolean, daysUntilStart: number, daysAway: number|null, finished: boolean, mood: string}} Situação ou null.
 */
export function planStatus(state, plans, today) {
  const plan = findPlan(plans, state?.activeId);
  const progress = plan ? state.progress[plan.id] : null;
  if (!plan || !progress) return null;
  const finished = progress.done >= plan.days.length;
  const waiting = Boolean(progress.startsOn) && daysBetween(today, progress.startsOn) > 0;
  const dayNumber = finished ? null : progress.done + 1;
  const doneToday = progress.lastDoneDate === today;
  // Dias desde a última leitura do plano (null: ainda não leu nenhum dia).
  const daysAway = progress.lastDoneDate ? daysBetween(progress.lastDoneDate, today) : null;
  // Tom da mensagem, sempre sem culpa:
  // waiting: começa no futuro | finished | today-done: já leu hoje | start: ainda no Dia 1
  // welcome-back: voltou depois de 2+ dias | today: leitura de hoje.
  let mood = 'today';
  if (waiting) mood = 'waiting';
  else if (finished) mood = 'finished';
  else if (doneToday) mood = 'today-done';
  else if (progress.done === 0) mood = 'start';
  else if (daysAway !== null && daysAway >= 2) mood = 'welcome-back';
  return {
    plan,
    progress,
    dayNumber,
    day: dayNumber ? plan.days[dayNumber - 1] : null,
    doneToday,
    waiting,
    daysUntilStart: waiting ? daysBetween(today, progress.startsOn) : 0,
    daysAway,
    finished,
    mood,
  };
}

/**
 * Conclui o próximo dia do plano ativo (botão "Concluir o dia" ou último capítulo do dia lido).
 * @param {object} state Estado.
 * @param {Array<object>} plans Planos.
 * @param {string} today Hoje.
 * @returns {{state: object, completedDay: number|null, finishedPlan: boolean}} Resultado.
 */
export function completeDay(state, plans, today) {
  const status = planStatus(state, plans, today);
  if (!status || status.finished || status.waiting) return { state, completedDay: null, finishedPlan: false };
  const next = structuredClone(state);
  const progress = next.progress[status.plan.id];
  progress.done += 1;
  progress.lastDoneDate = today;
  progress.partial = [];
  const finishedPlan = progress.done >= status.plan.days.length;
  if (finishedPlan) {
    next.finished = [...next.finished, { id: status.plan.id, date: today }].slice(-MAX_FINISHED);
  }
  return { state: next, completedDay: status.dayNumber, finishedPlan };
}

/**
 * Registra um capítulo lido até o fim no leitor. Se ele é do próximo dia do plano ativo, entra no
 * andamento do dia; quando todos os capítulos do dia foram lidos, o dia é concluído sozinho.
 * Capítulo de outro dia (adiantado ou repetido) não muda nada.
 * @param {object} state Estado.
 * @param {Array<object>} plans Planos.
 * @param {string} reference Capítulo ("PSA.23").
 * @param {string} today Hoje.
 * @returns {{state: object, changed: boolean, completedDay: number|null, finishedPlan: boolean}} Resultado.
 */
export function markPlanReading(state, plans, reference, today) {
  const status = planStatus(state, plans, today);
  if (!status || status.finished || status.waiting || !status.day.readings.includes(reference)) {
    return { state, changed: false, completedDay: null, finishedPlan: false };
  }
  const partial = new Set([...status.progress.partial, reference]);
  if (status.day.readings.every((ref) => partial.has(ref))) {
    return { ...completeDay(state, plans, today), changed: true };
  }
  const next = structuredClone(state);
  next.progress[status.plan.id].partial = status.day.readings.filter((ref) => partial.has(ref));
  return { state: next, changed: true, completedDay: null, finishedPlan: false };
}

/**
 * O capítulo aberto no leitor faz parte do plano? Serve para mostrar a barra do plano e o
 * cartão "Fim da leitura de hoje". Vale para o próximo dia e para o dia concluído hoje
 * (quem termina e continua no capítulo vê o dia como concluído).
 * @param {object} state Estado.
 * @param {Array<object>} plans Planos.
 * @param {string} reference Capítulo aberto ("MRK.4").
 * @param {string} today Hoje.
 * @returns {null|{plan: object, dayNumber: number, day: object, index: number, total: number, done: boolean,
 *   read: string[], nextReading: string|null, tomorrow: object|null}} Contexto ou null.
 */
export function readingContext(state, plans, reference, today) {
  const status = planStatus(state, plans, today);
  if (!status || status.waiting) return null;
  const { plan, progress } = status;
  // Dia concluído hoje, aberto de novo: mostra como concluído.
  const todayDay = status.doneToday ? plan.days[progress.done - 1] : null;
  if (todayDay && todayDay.readings.includes(reference) && (!status.day || !status.day.readings.includes(reference))) {
    return {
      plan,
      dayNumber: progress.done,
      day: todayDay,
      index: todayDay.readings.indexOf(reference),
      total: todayDay.readings.length,
      done: true,
      read: [...todayDay.readings],
      nextReading: null,
      tomorrow: status.day,
    };
  }
  if (!status.day || !status.day.readings.includes(reference)) return null;
  const index = status.day.readings.indexOf(reference);
  const read = progress.partial;
  const nextReading = status.day.readings.find((ref) => ref !== reference && !read.includes(ref)) ?? null;
  return {
    plan,
    dayNumber: status.dayNumber,
    day: status.day,
    index,
    total: status.day.readings.length,
    done: false,
    read: [...read],
    nextReading,
    tomorrow: plan.days[status.dayNumber] ?? null,
  };
}

/**
 * Notificação do plano para hoje, ou null para usar o versículo do dia.
 * Regra (a mesma de sw.js): só com a escolha "Leitura do plano", plano ativo já começado e não
 * terminado, e nenhum dia concluído hoje.
 * @param {object} state Estado.
 * @param {Array<object>} plans Planos.
 * @param {string} today Hoje.
 * @returns {null|{title: string, body: string, url: string}} Notificação.
 */
export function planNotification(state, plans, today) {
  if (!state || state.notifyMode !== 'plan') return null;
  const status = planStatus(state, plans, today);
  if (!status || status.finished || status.waiting || status.doneToday) return null;
  const { plan, day, dayNumber } = status;
  return {
    title: `Dia ${dayNumber} de ${plan.days.length} · ${plan.title}`,
    body: `${day.label} · ${day.minutes} min.${day.about ? ` ${day.about}.` : ''}`,
    url: `./?leitura=${plan.id}`,
  };
}

/**
 * Data AAAA-MM-DD a partir de ano, mês e dia (meio-dia, para não sofrer com horário de verão).
 * @param {number} year Ano.
 * @param {number} month Mês (1 a 12).
 * @param {number} day Dia.
 * @returns {string} Data.
 */
function makeDate(year, month, day) {
  const date = new Date(Date.UTC(year, month - 1, day, 12));
  return date.toISOString().slice(0, 10);
}

/**
 * Soma dias a uma data AAAA-MM-DD.
 * @param {string} key Data.
 * @param {number} amount Dias (negativo volta).
 * @returns {string} Nova data.
 */
export function addDays(key, amount) {
  const [year, month, day] = key.split('-').map(Number);
  return makeDate(year, month, day + amount);
}

/**
 * Domingo de Páscoa (calendário gregoriano, cálculo de Meeus/Jones/Butcher).
 * @param {number} year Ano.
 * @returns {string} Data AAAA-MM-DD.
 */
export function easterDate(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return makeDate(year, month, day);
}

/**
 * N-ésimo domingo de um mês (Dia das Mães: 2º domingo de maio; Dia dos Pais: 2º domingo de agosto).
 * @param {number} year Ano.
 * @param {number} month Mês (1 a 12).
 * @param {number} n Qual domingo (1 = primeiro).
 * @returns {string} Data AAAA-MM-DD.
 */
export function nthSunday(year, month, n) {
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1, 12)).getUTCDay();
  const firstSunday = 1 + ((7 - firstWeekday) % 7);
  return makeDate(year, month, firstSunday + 7 * (n - 1));
}

/** Datas que servem de âncora para os planos de época, com o nome usado na tela. */
export const SEASON_ANCHORS = Object.freeze({
  pascoa: { name: 'Páscoa', date: (year) => easterDate(year) },
  maes: { name: 'Dia das Mães', date: (year) => nthSunday(year, 5, 2) },
  pais: { name: 'Dia dos Pais', date: (year) => nthSunday(year, 8, 2) },
  natal: { name: 'Natal', date: (year) => makeDate(year, 12, 25) },
});

/**
 * Janela de um plano de época que vale para hoje: a deste ano, se hoje está dentro dela; senão, a próxima.
 * season = { anchor, from, to, start, startName }: dias em relação à data âncora (from/to: quando aparece
 * no catálogo; start: o dia ideal para começar, para terminar junto com a data).
 * @param {object} plan Plano.
 * @param {string} today Hoje.
 * @returns {null|{from: string, to: string, start: string, anchor: string, anchorName: string, active: boolean}} Janela.
 */
export function seasonWindow(plan, today) {
  const season = plan?.season;
  const anchor = season && SEASON_ANCHORS[season.anchor];
  if (!anchor) return null;
  const year = Number(today.slice(0, 4));
  for (const candidate of [year - 1, year, year + 1]) {
    const date = anchor.date(candidate);
    const from = addDays(date, season.from);
    const to = addDays(date, season.to);
    if (today <= to) {
      return {
        from,
        to,
        start: addDays(date, season.start ?? season.from),
        anchor: date,
        anchorName: anchor.name,
        active: today >= from,
      };
    }
  }
  return null;
}

/**
 * O plano aparece no catálogo hoje? Planos de época só na época; fora dela, só para quem já começou.
 * @param {object} plan Plano.
 * @param {string} today Hoje.
 * @param {object} [state] Estado (quem já começou sempre vê).
 * @returns {boolean} true se aparece.
 */
export function isPlanAvailable(plan, today, state = null) {
  if (state?.progress?.[plan.id]) return true;
  if (!plan.season) return true;
  return Boolean(seasonWindow(plan, today)?.active);
}

/**
 * Dia ideal para começar um plano de época, se ainda está por vir (para terminar junto com a data).
 * @param {object} plan Plano.
 * @param {string} today Hoje.
 * @returns {null|{date: string, name: string|null}} Começo ideal no futuro, ou null (já dá para começar hoje).
 */
export function idealStart(plan, today) {
  const season = seasonWindow(plan, today);
  if (!season || season.start <= today) return null;
  return { date: season.start, name: plan.season.startName ?? null };
}

/**
 * Datas de um plano que valem hoje, para a página dele no site e para a folha de imprimir.
 * - Bíblia em 1 ano: de 1º de janeiro a 31 de dezembro. Em dezembro já vale o ano seguinte, como no destaque abaixo. No
 *   ano bissexto, 29 de fevereiro fica livre: assim, cada data tem a mesma leitura todo ano.
 * - Planos de época: a próxima vez que a época acontece. No dia seguinte ao fim dela, já vale a do ano que vem.
 * @param {object} plan Plano.
 * @param {string} today Hoje.
 * @returns {null|{year: number, dates: string[], until: string}} dates: a data de cada dia do plano; until: último dia
 *   em que elas valem. null = plano sem data, que começa em qualquer dia.
 */
export function planCalendar(plan, today) {
  const year = Number(today.slice(0, 4));
  const total = plan.days.length;
  if (plan.id === YEAR_PLAN_ID) {
    const shown = today.slice(5, 7) === '12' ? year + 1 : year;
    const dates = Array.from({ length: total + 1 }, (_, index) => addDays(`${shown}-01-01`, index))
      .filter((date) => date !== `${shown}-02-29`).slice(0, total);
    return { year: shown, dates, until: `${shown}-11-30` };
  }
  const anchor = SEASON_ANCHORS[plan.season?.anchor];
  if (!anchor) return null;
  const starts = [year, year + 1].map((candidate) => ({ candidate, start: addDays(anchor.date(candidate), plan.season.start) }));
  const { candidate, start } = starts.find((item) => today <= addDays(item.start, total - 1)) ?? starts[1];
  const dates = Array.from({ length: total }, (_, index) => addDays(start, index));
  return { year: candidate, dates, until: dates[total - 1] };
}

/**
 * Destaque de fim de ano: em dezembro, "Bíblia em <ano seguinte>" começando em 1º de janeiro;
 * em janeiro, "Bíblia em <ano>" para começar já. Fora disso, nada.
 * @param {string} today Hoje.
 * @returns {null|{year: number, startsOn: string|null}} Destaque (startsOn null = começa hoje).
 */
export function yearPlanHighlight(today) {
  const year = Number(today.slice(0, 4));
  const month = today.slice(5, 7);
  if (month === '12') return { year: year + 1, startsOn: `${year + 1}-01-01` };
  if (month === '01') return { year, startsOn: null };
  return null;
}

/**
 * Link para convidar alguém para um plano (abre a página do plano com o convite).
 * @param {string} base Endereço do app (ex.: https://mdsscml.github.io/Biblia-viva/).
 * @param {string} planId Plano.
 * @returns {string} Link.
 */
export function planInviteLink(base, planId) {
  const url = new URL(base);
  url.search = '';
  url.hash = '';
  url.searchParams.set('plano', planId);
  return url.href;
}

/**
 * Texto do convite (WhatsApp e compartilhar).
 * @param {object} plan Plano.
 * @param {string} link Link do convite.
 * @returns {string} Mensagem.
 */
export function planInviteMessage(plan, link) {
  return `Vamos ler juntos? ${plan.title}: ${plan.days.length} dias, uns ${plan.minutesPerDay} minutos por dia. Começa aqui: ${link}`;
}

/**
 * Lê os links do plano no endereço: ?plano=ID (convite, abre a página do plano) e
 * ?leitura=ID (notificação, abre a leitura de hoje).
 * @param {string} search location.search.
 * @param {Array<object>} plans Planos.
 * @returns {null|{kind: 'invite'|'reading', planId: string}} Link ou null.
 */
export function parsePlanLink(search, plans) {
  const params = new URLSearchParams(search ?? '');
  for (const [key, kind] of [['leitura', 'reading'], ['plano', 'invite']]) {
    const id = params.get(key);
    if (id && PLAN_ID.test(id) && findPlan(plans, id)) return { kind, planId: id };
  }
  return null;
}

/**
 * Escolhe a cópia mais nova entre o IndexedDB e o localStorage (as duas são gravadas juntas;
 * se uma falhou ou foi apagada, vale a outra).
 * @param {object|null} fromDb Estado do IndexedDB.
 * @param {object|null} fromStorage Estado do localStorage.
 * @returns {{value: object|null, source: 'db'|'storage'|null}} A mais nova.
 */
export function newestPlanState(fromDb, fromStorage) {
  const time = (value) => (value && typeof value.updatedAt === 'string' ? Date.parse(value.updatedAt) || 0 : -1);
  if (!fromDb && !fromStorage) return { value: null, source: null };
  if (!fromStorage) return { value: fromDb, source: 'db' };
  if (!fromDb) return { value: fromStorage, source: 'storage' };
  return time(fromStorage) > time(fromDb) ? { value: fromStorage, source: 'storage' } : { value: fromDb, source: 'db' };
}
