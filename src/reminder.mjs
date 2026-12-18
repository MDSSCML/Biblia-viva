/**
 * Lembrete diário pela agenda do celular (sem servidor e sem cadastro).
 *
 * O app não manda notificação: ele cria um evento repetido todo dia na agenda da pessoa,
 * e quem avisa é a agenda, mesmo com o app fechado e sem internet.
 * - Android e computador: abre o Google Agenda com o evento preenchido (link com a repetição diária).
 * - iPhone: abre um arquivo .ics FIXO do site (lembretes/lembrete-HHMM.ics). O Calendário do iPhone
 *   aceita melhor um arquivo de verdade, servido como text/calendar, do que um gerado na hora.
 *   Por isso os horários andam de 30 em 30 minutos: há um arquivo para cada um (48 no total),
 *   gerados por tools/gerar-lembretes.mjs com buildReminderIcs (há teste conferindo).
 *
 * Funções puras; quem mexe na tela é o app.mjs.
 */

/** Endereço público do app, que vai no evento (o link que abre a Bíblia Viva). */
export const APP_PUBLIC_URL = 'https://mdsscml.github.io/Biblia-viva/';
export const REMINDER_TITLE = 'Hora da Palavra · Bíblia Viva';
export const REMINDER_DURATION_MINUTES = 10;
export const REMINDER_STORAGE_KEY = 'biblia-viva:reminder';
export const REMINDER_DISMISS_KEY = 'biblia-viva:reminder-dismissed';
/** "Agora não" esconde o convite por este tempo. */
export const REMINDER_SNOOZE_DAYS = 30;
export const DEFAULT_REMINDER_TIME = '07:00';
/** Atalhos mostrados como botões; os outros horários ficam na lista "Outro horário". */
export const FEATURED_REMINDER_TIMES = Object.freeze(['06:00', '07:00', '12:00', '21:00']);
/** Todos os horários possíveis: de 30 em 30 minutos (um arquivo .ics para cada). */
export const REMINDER_TIMES = Object.freeze(Array.from({ length: 48 }, (_, index) => {
  const hours = String(Math.floor(index / 2)).padStart(2, '0');
  return `${hours}:${index % 2 ? '30' : '00'}`;
}));

/** Pasta dos arquivos .ics fixos e data do primeiro dia do evento neles. */
export const REMINDER_FOLDER = 'lembretes';
const STATIC_FIRST_DAY = '20260101';
const STATIC_STAMP = '20260101T000000Z';

const pad = (value) => String(value).padStart(2, '0');

/**
 * Horário válido da lista (de 30 em 30 minutos), no formato "HH:MM".
 * @param {unknown} value Valor recebido (da tela ou do armazenamento).
 * @returns {string|null} Horário ou null quando não é um dos horários possíveis.
 */
export function normalizeReminderTime(value) {
  const text = typeof value === 'string' ? value.trim() : '';
  const match = /^(\d{1,2}):(\d{2})$/.exec(text);
  if (!match) return null;
  const time = `${pad(Number(match[1]))}:${match[2]}`;
  return REMINDER_TIMES.includes(time) ? time : null;
}

/**
 * Horário para ler na tela: "07:00" vira "7:00".
 * @param {string} time Horário "HH:MM".
 * @returns {string} Horário sem o zero à esquerda.
 */
export function formatReminderTime(time) {
  const [hours, minutes] = time.split(':');
  return `${Number(hours)}:${minutes}`;
}

/**
 * Caminho do arquivo .ics fixo de um horário, relativo à página.
 * @param {string} time Horário "HH:MM".
 * @returns {string} Ex.: "./lembretes/lembrete-0700.ics".
 */
export function reminderFilePath(time) {
  return `./${REMINDER_FOLDER}/lembrete-${time.replace(':', '')}.ics`;
}

/**
 * Primeiro aviso: hoje, se o horário ainda não passou (com 2 minutos de folga); senão, amanhã.
 * @param {Date} now Agora (hora local).
 * @param {string} time Horário "HH:MM".
 * @returns {Date} Início do primeiro evento, na hora local.
 */
export function nextReminderStart(now, time) {
  const [hours, minutes] = time.split(':').map(Number);
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes, 0, 0);
  if (start.getTime() - now.getTime() < 2 * 60 * 1000) {
    start.setDate(start.getDate() + 1);
  }
  return start;
}

/**
 * Data e hora local "flutuante" do padrão de agendas: "20261218T070000" (sem fuso: vale a hora do celular).
 * @param {Date} date Data.
 * @returns {string} Carimbo.
 */
export function localStamp(date) {
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}T${pad(date.getHours())}${pad(date.getMinutes())}00`;
}

/** Texto do evento (o mesmo no Google Agenda e no arquivo .ics). */
function reminderDetails(appUrl) {
  return `Um tempo para a Palavra.\nAbrir a Bíblia Viva: ${appUrl}`;
}

/**
 * Link que abre o Google Agenda com o evento preenchido, repetindo todo dia.
 * @param {{time: string, now: Date, timeZone?: string, appUrl?: string}} options Horário, agora e fuso do aparelho.
 * @returns {string} Endereço https://calendar.google.com/...
 */
export function googleCalendarUrl({ time, now, timeZone, appUrl = APP_PUBLIC_URL }) {
  const start = nextReminderStart(now, time);
  const end = new Date(start.getTime() + REMINDER_DURATION_MINUTES * 60 * 1000);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: REMINDER_TITLE,
    dates: `${localStamp(start)}/${localStamp(end)}`,
    details: reminderDetails(appUrl),
    recur: 'RRULE:FREQ=DAILY',
  });
  // Fuso do aparelho: o evento fica na hora certa mesmo se a agenda estiver em outro fuso.
  if (timeZone) params.set('ctz', timeZone);
  // Espaços como %20 (e não +), que todo leitor de link entende do mesmo jeito.
  return `https://calendar.google.com/calendar/render?${params.toString().replace(/\+/g, '%20')}`;
}

/**
 * Escapa um texto para o formato .ics (barra, vírgula, ponto e vírgula e quebras de linha).
 * @param {string} text Texto.
 * @returns {string} Texto escapado.
 */
export function escapeIcsText(text) {
  return String(text)
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/**
 * Dobra uma linha em pedaços de no máximo 75 bytes (UTF-8), como pede o padrão das agendas.
 * As continuações começam com um espaço. Nunca corta uma letra acentuada no meio.
 * @param {string} line Linha.
 * @returns {string} Linha dobrada, com CRLF entre os pedaços.
 */
export function foldIcsLine(line) {
  const encoder = new TextEncoder();
  const parts = [];
  let current = '';
  let size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    // A primeira linha tem 75 bytes; as seguintes, 74 (o espaço inicial conta).
    const limit = parts.length === 0 ? 75 : 74;
    if (size + bytes > limit) {
      parts.push(current);
      current = '';
      size = 0;
    }
    current += char;
    size += bytes;
  }
  parts.push(current);
  return parts.join('\r\n ');
}

/**
 * Arquivo .ics fixo de um horário: evento de 10 minutos, todo dia, com alerta na hora.
 * Hora "flutuante" (sem fuso): toca às 7:00 onde a pessoa estiver.
 * @param {string} time Horário "HH:MM" (um de REMINDER_TIMES).
 * @param {{appUrl?: string}} [options] Endereço do app no evento.
 * @returns {string} Conteúdo do arquivo, com CRLF.
 */
export function buildReminderIcs(time, { appUrl = APP_PUBLIC_URL } = {}) {
  const valid = normalizeReminderTime(time);
  if (!valid) throw new Error(`Horário inválido para o lembrete: ${time}`);
  const [hours, minutes] = valid.split(':').map(Number);
  const year = Number(STATIC_FIRST_DAY.slice(0, 4));
  const month = Number(STATIC_FIRST_DAY.slice(4, 6)) - 1;
  const day = Number(STATIC_FIRST_DAY.slice(6, 8));
  const start = new Date(year, month, day, hours, minutes);
  const end = new Date(start.getTime() + REMINDER_DURATION_MINUTES * 60 * 1000);
  const host = new URL(appUrl).hostname;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Biblia Viva//Lembrete diario//PT-BR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    // UID fixo por horário: adicionar o mesmo arquivo duas vezes não duplica o evento.
    `UID:lembrete-${valid.replace(':', '')}@${host}`,
    `DTSTAMP:${STATIC_STAMP}`,
    `DTSTART:${localStamp(start)}`,
    `DTEND:${localStamp(end)}`,
    'RRULE:FREQ=DAILY',
    `SUMMARY:${escapeIcsText(REMINDER_TITLE)}`,
    `DESCRIPTION:${escapeIcsText(reminderDetails(appUrl))}`,
    `URL:${appUrl}`,
    'TRANSP:TRANSPARENT',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(REMINDER_TITLE)}`,
    'TRIGGER:PT0S',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return `${lines.map(foldIcsLine).join('\r\n')}\r\n`;
}

/**
 * Qual caminho usar: iPhone/iPad (arquivo .ics), Android (Google Agenda) ou computador (os dois).
 * @param {{userAgent?: string, maxTouchPoints?: number}} navigatorLike Dados do navegador.
 * @returns {'ios'|'android'|'other'} Plataforma.
 */
export function detectReminderPlatform({ userAgent = '', maxTouchPoints = 0 } = {}) {
  if (/iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)) return 'ios';
  if (/Android/i.test(userAgent)) return 'android';
  return 'other';
}

/**
 * Lembrete guardado no aparelho depois que a pessoa confirmou que salvou na agenda.
 * @param {unknown} raw Valor lido do armazenamento (JSON já interpretado).
 * @returns {{time: string, savedAt: string}|null} Lembrete ou null.
 */
export function parseSavedReminder(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const time = normalizeReminderTime(raw.time);
  const savedAt = typeof raw.savedAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.savedAt) ? raw.savedAt : null;
  return time && savedAt ? { time, savedAt } : null;
}

/**
 * Mostrar o convite na tela inicial? Só para quem já leu algum capítulo, ainda não criou o
 * lembrete, não tocou em "Agora não" nos últimos 30 dias e não está vendo o convite de instalar.
 * @param {{saved: object|null, dismissedAt?: number|null, now?: number, hasRead: boolean, installCardVisible: boolean}} situation Situação.
 * @returns {boolean} true para mostrar.
 */
export function shouldOfferReminder({ saved, dismissedAt = null, now = Date.now(), hasRead, installCardVisible }) {
  if (saved || !hasRead || installCardVisible) return false;
  const snoozed = Number.isFinite(dismissedAt) && now - dismissedAt < REMINDER_SNOOZE_DAYS * 24 * 60 * 60 * 1000;
  return !snoozed;
}
