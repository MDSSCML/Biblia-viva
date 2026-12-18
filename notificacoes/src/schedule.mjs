/**
 * Quem recebe a notificação em cada rodada do agendamento (de 30 em 30 minutos).
 * Funções puras: os testes rodam no Node.
 */

/** Formatadores por fuso, reaproveitados durante a rodada (criar um custa tempo de CPU). */
function formatterFor(timeZone, cache) {
  if (!cache.has(timeZone)) {
    cache.set(timeZone, new Intl.DateTimeFormat('en-GB', {
      timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }));
  }
  return cache.get(timeZone);
}

/**
 * Faixa de 30 minutos, na hora local do fuso, em que cai um instante.
 * Ex.: 10:00 UTC em America/Sao_Paulo → "07:00"; 10:00 UTC em Asia/Kathmandu (+5:45) → "15:30".
 * Cada faixa local de 30 minutos recebe exatamente uma rodada, em qualquer fuso de 15 em 15 minutos.
 * @param {number} instant Instante (ms).
 * @param {string} timeZone Fuso IANA.
 * @param {Map<string, Intl.DateTimeFormat>} [cache] Formatadores já criados.
 * @returns {string|null} "HH:MM" (minuto 00 ou 30), ou null se o fuso não funcionar.
 */
export function localSlot(instant, timeZone, cache = new Map()) {
  try {
    const parts = formatterFor(timeZone, cache).formatToParts(new Date(instant));
    const hour = parts.find((part) => part.type === 'hour')?.value;
    const minute = Number(parts.find((part) => part.type === 'minute')?.value);
    if (!hour || !Number.isFinite(minute)) return null;
    return `${hour}:${minute < 30 ? '00' : '30'}`;
  } catch {
    return null;
  }
}

/**
 * Inscrições que devem receber a notificação nesta rodada.
 * Usa o horário AGENDADO da rodada (não o real): se a Cloudflare atrasar alguns segundos,
 * ninguém recebe duas vezes nem fica sem.
 * @param {Array<{name: string, metadata?: {t?: string, z?: string}}>} entries Chaves do KV com metadados.
 * @param {number} scheduledTime Horário agendado da rodada (ms).
 * @returns {Array<{name: string, metadata: object}>} Inscrições na hora.
 */
export function dueSubscriptions(entries, scheduledTime) {
  const formatters = new Map();
  const slots = new Map();
  return entries.filter((entry) => {
    const zone = entry.metadata?.z;
    if (typeof zone !== 'string' || typeof entry.metadata?.t !== 'string') return false;
    // Um cálculo por fuso, não por pessoa (quase todos usam o mesmo).
    if (!slots.has(zone)) slots.set(zone, localSlot(scheduledTime, zone, formatters));
    return slots.get(zone) === entry.metadata.t;
  });
}
