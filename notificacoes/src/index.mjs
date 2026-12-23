/**
 * Bíblia Viva — servidor de notificações (Cloudflare Worker).
 *
 * O que faz:
 * - POST /inscrever: guarda a inscrição de notificação de um aparelho, com horário e fuso.
 * - POST /cancelar: apaga a inscrição (só com o "auth" do próprio aparelho).
 * - A cada 30 minutos (cron): manda o aviso para quem escolheu aquele horário, no fuso de cada um.
 *   O aviso vai sem conteúdo; o service worker do app mostra o versículo do dia.
 * - POST /grupos/...: grupos de leitura com amigos, guardados no banco D1 (veja src/groups.mjs).
 *   Uma vez por dia (rodada das 06:00 UTC), apaga os grupos parados há 90 dias.
 * - POST /troca/...: troca de aparelho (veja src/transfer.mjs). Guarda por no máximo 15 minutos os
 *   dados já embaralhados no aparelho (o servidor não consegue ler) e apaga ao entregar ou vencer.
 *   Toda rodada do cron também limpa o que venceu.
 * - POST /copia/...: cópia na nuvem ("Proteger meus dados", veja src/backups.mjs), num banco D1
 *   separado (env.COPIAS). Os dados chegam trancados no aparelho (o servidor não consegue ler), uma
 *   cópia por pessoa, sempre por cima. Uma vez por semana apaga as cópias sem uso há 2 anos.
 *
 * O que guarda (no KV, nos metadados de cada chave), e nada mais:
 *   e = endereço de notificação do aparelho, a = "auth" (para conferir o cancelamento),
 *   t = horário "HH:MM", z = fuso, d = dia da inscrição.
 * Sem nome, e-mail, IP ou leitura. Os grupos ficam no D1 (env.GRUPOS), com apelidos e leituras do grupo.
 * A troca de aparelho usa o mesmo D1, só por minutos (com o hash do endereço de internet, contra abuso).
 *
 * Configuração (wrangler.toml e segredos): veja notificacoes/README.md.
 */
import {
  COPY_MAX_BODY,
  COPY_ROUTES,
  copiesHealth,
  handleCopyRequest,
  isCopyCleanupSlot,
  runCopyCleanup,
} from './backups.mjs';
import { GROUP_ROUTES, groupsHealth, handleGroupRequest, isCleanupSlot, runGroupCleanup } from './groups.mjs';
import { dueSubscriptions } from './schedule.mjs';
import {
  TRANSFER_CLEANUP_CRON,
  TRANSFER_MAX_BODY,
  TRANSFER_ROUTES,
  handleTransferRequest,
  runTransferCleanup,
  transfersHealth,
} from './transfer.mjs';
import { parseCancel, parseSubscribe } from './validate.mjs';
import { importVapidKeys, sendPush } from './webpush.mjs';

/** Tamanho máximo do corpo de um pedido (uma inscrição tem menos de 1 KB). */
const MAX_BODY_BYTES = 4096;
/** Prefixo das chaves das inscrições no KV. */
const KEY_PREFIX = 'sub:';
/**
 * Pedidos de saída por rodada (avisos + chamadas ao KV). O plano gratuito permite 50 por execução;
 * fica uma folga. Quem passar do limite fica para a próxima rodada do mesmo horário (no dia seguinte),
 * e a ordem gira a cada dia para não ser sempre a mesma pessoa. No plano pago: MAX_SUBREQUESTS maior.
 */
const DEFAULT_MAX_SUBREQUESTS = 45;
/** Avisos enviados ao mesmo tempo (o Worker abre no máximo 6 conexões simultâneas). */
const CONCURRENCY = 6;

/**
 * Origens que podem chamar o Worker (o site e o servidor local).
 * @param {object} env Variáveis do Worker.
 * @returns {string[]} Origens.
 */
function allowedOrigins(env) {
  return String(env.ALLOWED_ORIGINS || '').split(',').map((origin) => origin.trim()).filter(Boolean);
}

/**
 * Cabeçalhos de CORS só para origens permitidas.
 * @param {string|null} origin Origem do pedido.
 * @param {object} env Variáveis.
 * @returns {Record<string, string>} Cabeçalhos.
 */
function corsHeaders(origin, env) {
  if (!origin || !allowedOrigins(env).includes(origin)) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

/** Resposta JSON com os cabeçalhos de segurança e de CORS. */
function json(status, body, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  });
}

/**
 * Chave do KV de uma inscrição: hash do endereço (o endereço em si fica só nos metadados).
 * @param {string} endpoint Endereço de notificação.
 * @returns {Promise<string>} Chave.
 */
export async function subscriptionKey(endpoint) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint));
  const hex = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${KEY_PREFIX}${hex.slice(0, 40)}`;
}

/** Resposta de readJson quando o corpo passa do limite (a troca avisa a pessoa com outra mensagem). */
const TOO_LARGE = Symbol('grande-demais');

/**
 * Lê o corpo JSON com limite de tamanho.
 * @param {Request} request Pedido.
 * @param {number} [maxBytes] Limite (a troca de aparelho aceita mais; o resto, MAX_BODY_BYTES).
 * @returns {Promise<unknown>} Corpo; undefined se inválido; TOO_LARGE se passar do limite.
 */
async function readJson(request, maxBytes = MAX_BODY_BYTES) {
  if (!String(request.headers.get('Content-Type') || '').toLowerCase().startsWith('application/json')) return undefined;
  // Tamanho declarado grande demais: nem lê.
  if (Number(request.headers.get('Content-Length')) > maxBytes) return TOO_LARGE;
  const text = await request.text();
  if (new TextEncoder().encode(text).length > maxBytes) return TOO_LARGE;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/**
 * Atende os pedidos HTTP (separado do "export default" para os testes).
 * @param {Request} request Pedido.
 * @param {object} env Variáveis e o KV (env.SUBS).
 * @returns {Promise<Response>} Resposta.
 */
export async function handleRequest(request, env) {
  const url = new URL(request.url);
  const origin = request.headers.get('Origin');
  const cors = corsHeaders(origin, env);

  if (request.method === 'GET' && url.pathname === '/') {
    // Página de conferência: abre o endereço do Worker no navegador e veja se as chaves estão certas.
    // Mostra só "ok", "ausente" ou "invalida", nunca a chave.
    let chaveVapid = 'ok';
    try {
      await importVapidKeys({ privateJwk: env.VAPID_PRIVATE_JWK, publicKey: env.VAPID_PUBLIC_KEY });
    } catch {
      chaveVapid = env.VAPID_PRIVATE_JWK ? 'invalida' : 'ausente';
    }
    // grupos, troca e copias: "ok", "ausente" (banco D1 não ligado) ou "sem-tabelas" (falta aplicar a migração).
    return json(200, {
      ok: true,
      servico: 'biblia-viva-notificacoes',
      chaveVapid,
      grupos: await groupsHealth(env),
      troca: await transfersHealth(env),
      copias: await copiesHealth(env),
    });
  }
  const isGroupRoute = GROUP_ROUTES.includes(url.pathname);
  const isTransferRoute = TRANSFER_ROUTES.includes(url.pathname);
  const isCopyRoute = COPY_ROUTES.includes(url.pathname);
  if (!['/inscrever', '/cancelar'].includes(url.pathname) && !isGroupRoute && !isTransferRoute && !isCopyRoute) {
    return json(404, { error: 'Não encontrado.' });
  }
  // Só o próprio app (origens da lista) pode inscrever ou cancelar.
  if (!cors['Access-Control-Allow-Origin']) return json(403, { error: 'Origem não permitida.' });
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (request.method !== 'POST') return json(405, { error: 'Método não permitido.' }, { ...cors, Allow: 'POST, OPTIONS' });

  // Só "/troca/criar" e "/copia/guardar" levam os dados (corpo grande); as outras rotas mandam poucos bytes.
  const bodyLimits = { '/troca/criar': TRANSFER_MAX_BODY, '/copia/guardar': COPY_MAX_BODY };
  const body = await readJson(request, bodyLimits[url.pathname] ?? MAX_BODY_BYTES);
  // Dados grandes demais têm aviso próprio: o app sugere o backup em arquivo.
  if (body === TOO_LARGE && url.pathname === '/troca/criar') {
    return json(413, { error: 'Os dados passam do tamanho da troca. Use Exportar backup.', motivo: 'grande-demais' }, cors);
  }
  if (body === TOO_LARGE && url.pathname === '/copia/guardar') {
    return json(413, { error: 'Seus dados passam do tamanho da cópia na nuvem. Use Exportar backup.', motivo: 'grande-demais' }, cors);
  }
  if (body === undefined || body === TOO_LARGE) return json(400, { error: 'Pedido inválido.' }, cors);

  // Troca de aparelho (mesmo banco D1): as regras ficam em src/transfer.mjs.
  if (isTransferRoute) {
    const result = await handleTransferRequest(url.pathname, body, env, { ip: request.headers.get('CF-Connecting-IP') || '' });
    const headers = result.body.esperar ? { ...cors, 'Retry-After': String(result.body.esperar) } : cors;
    return json(result.status, result.body, headers);
  }

  // Cópia na nuvem (banco D1 próprio, env.COPIAS): as regras ficam em src/backups.mjs.
  if (isCopyRoute) {
    const result = await handleCopyRequest(url.pathname, body, env, { ip: request.headers.get('CF-Connecting-IP') || '' });
    const headers = result.body.esperar ? { ...cors, 'Retry-After': String(result.body.esperar) } : cors;
    return json(result.status, result.body, headers);
  }

  // Grupos de leitura (banco D1): as regras ficam em src/groups.mjs.
  if (isGroupRoute) {
    const result = await handleGroupRequest(url.pathname, body, env);
    return json(result.status, result.body, cors);
  }

  if (url.pathname === '/inscrever') {
    const parsed = parseSubscribe(body);
    if (!parsed.ok) return json(400, { error: parsed.error }, cors);
    const { endpoint, auth, time, timeZone } = parsed.value;
    const key = await subscriptionKey(endpoint);
    const existing = await env.SUBS.getWithMetadata(key);
    // O mesmo endereço com outro "auth" não é o mesmo aparelho: não deixa trocar o horário de outra pessoa.
    if (existing?.metadata && existing.metadata.a !== auth) return json(403, { error: 'Inscrição não confere.' }, cors);
    // Nada mudou (o app confirma a inscrição de tempos em tempos): não gasta uma gravação do KV.
    const same = existing?.metadata;
    if (same && same.e === endpoint && same.t === time && same.z === timeZone) return json(200, { ok: true, time, timeZone }, cors);
    const metadata = { e: endpoint, a: auth, t: time, z: timeZone, d: new Date().toISOString().slice(0, 10) };
    // Os metadados de uma chave do KV vão até 1024 bytes; com folga.
    if (JSON.stringify(metadata).length > 1000) return json(400, { error: 'Inscrição grande demais.' }, cors);
    await env.SUBS.put(key, '1', { metadata });
    return json(200, { ok: true, time, timeZone }, cors);
  }

  const parsed = parseCancel(body);
  if (!parsed.ok) return json(400, { error: parsed.error }, cors);
  const key = await subscriptionKey(parsed.value.endpoint);
  const existing = await env.SUBS.getWithMetadata(key);
  if (existing?.metadata) {
    if (existing.metadata.a !== parsed.value.auth) return json(403, { error: 'Inscrição não confere.' }, cors);
    await env.SUBS.delete(key);
  }
  // Cancelar o que já não existe também é sucesso (o aparelho fica coerente).
  return json(200, { ok: true }, cors);
}

/**
 * Lista todas as inscrições (só nomes e metadados: nenhuma leitura de valor).
 * @param {object} kv Namespace do KV.
 * @returns {Promise<{entries: Array<{name: string, metadata: object}>, calls: number}>} Inscrições e chamadas feitas.
 */
async function listSubscriptions(kv) {
  const entries = [];
  let calls = 0;
  let cursor;
  do {
    const page = await kv.list({ prefix: KEY_PREFIX, cursor });
    calls += 1;
    entries.push(...page.keys);
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return { entries, calls };
}

/**
 * Uma rodada do agendamento: acha quem está na hora e manda os avisos.
 * @param {{env: object, scheduledTime: number, fetchImpl?: typeof fetch, log?: (summary: object) => void}} options Opções.
 * @returns {Promise<{due: number, sent: number, gone: number, failed: number, skipped: number}>} Resumo.
 */
export async function runSchedule({ env, scheduledTime, fetchImpl = fetch, log = (summary) => console.log(JSON.stringify(summary)), reserved = 0 }) {
  const summary = { due: 0, sent: 0, gone: 0, failed: 0, skipped: 0 };
  const listed = await listSubscriptions(env.SUBS);
  const due = dueSubscriptions(listed.entries, scheduledTime);
  summary.due = due.length;
  if (due.length === 0) {
    log({ rodada: new Date(scheduledTime).toISOString(), ...summary });
    return summary;
  }
  const vapid = await importVapidKeys({ privateJwk: env.VAPID_PRIVATE_JWK, publicKey: env.VAPID_PUBLIC_KEY });
  // Orçamento de pedidos desta execução: cada aviso e cada apagar gasta 1 (a listagem já gastou).
  // "reserved": pedidos já gastos nesta execução com outra coisa (a limpeza dos grupos).
  let budget = (Number(env.MAX_SUBREQUESTS) > 0 ? Number(env.MAX_SUBREQUESTS) : DEFAULT_MAX_SUBREQUESTS) - listed.calls - reserved;
  const take = () => {
    if (budget <= 0) return false;
    budget -= 1;
    return true;
  };
  // Gira a fila um passo por dia: se faltar orçamento, quem fica de fora muda a cada dia.
  const offset = Math.floor(scheduledTime / 86400000) % due.length;
  const queue = [...due.slice(offset), ...due.slice(0, offset)];
  const jwtCache = new Map();
  let next = 0;
  let processed = 0;
  // Fila simples com CONCURRENCY envios ao mesmo tempo.
  const worker = async () => {
    while (next < queue.length && take()) {
      const entry = queue[next];
      next += 1;
      processed += 1;
      try {
        const result = await sendPush({
          endpoint: entry.metadata.e, vapid, subject: env.VAPID_SUBJECT, fetchImpl, now: scheduledTime, jwtCache,
        });
        if (result.ok) summary.sent += 1;
        else if (result.gone) {
          // Inscrição vencida (app desinstalado, permissão tirada): apaga, se ainda houver orçamento
          // (senão, apaga numa próxima rodada, quando o aviso voltar a falhar).
          summary.gone += 1;
          if (take()) await env.SUBS.delete(entry.name);
        } else summary.failed += 1;
      } catch {
        summary.failed += 1;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, queue.length) }, worker));
  summary.skipped = queue.length - processed;
  log({ rodada: new Date(scheduledTime).toISOString(), ...summary });
  return summary;
}

/**
 * Limpeza da troca de aparelho numa rodada do cron (1 pedido ao banco). Uma falha só fica no log.
 * @param {object} env Variáveis.
 * @param {number} scheduledTime Horário da rodada.
 * @returns {Promise<void>}
 */
async function cleanTransfers(env, scheduledTime) {
  try {
    const removed = await runTransferCleanup(env.GRUPOS, scheduledTime);
    if (removed.trocas || removed.partes || removed.limites) {
      console.log(JSON.stringify({ limpezaTroca: new Date(scheduledTime).toISOString(), ...removed }));
    }
  } catch (error) {
    // Sem a migração 0002 a limpeza falha calada (a troca também fica desligada).
    if (!/no such table/i.test(String(error?.message))) console.error('Falha na limpeza da troca', error);
  }
}

/**
 * Uma execução do cron:
 * - no cron só de limpeza (TRANSFER_CLEANUP_CRON, opcional), só limpa a troca de aparelho;
 * - nas rodadas de 30 minutos: limpa a troca (1 pedido ao banco), na rodada das 06:00 UTC também
 *   os grupos (1 pedido), aos domingos nessa mesma rodada as cópias na nuvem paradas há 2 anos
 *   (1 pedido), e depois manda os avisos do horário. Uma falha na limpeza não impede os avisos.
 * @param {object} env Variáveis.
 * @param {number} scheduledTime Horário da rodada.
 * @param {string} [cron] Expressão do cron que disparou (vem do controller da Cloudflare).
 * @returns {Promise<object|undefined>} Resumo dos avisos (nada no cron só de limpeza).
 */
export async function runScheduled(env, scheduledTime, cron = '') {
  if (cron === TRANSFER_CLEANUP_CRON) {
    if (env.GRUPOS) await cleanTransfers(env, scheduledTime);
    return undefined;
  }
  let reserved = 0;
  if (env.GRUPOS) {
    reserved += 1;
    await cleanTransfers(env, scheduledTime);
  }
  if (env.GRUPOS && isCleanupSlot(scheduledTime)) {
    reserved += 1;
    try {
      const removed = await runGroupCleanup(env.GRUPOS, scheduledTime);
      console.log(JSON.stringify({ limpezaGrupos: new Date(scheduledTime).toISOString(), ...removed }));
    } catch (error) {
      console.error('Falha na limpeza dos grupos', error);
    }
  }
  if (env.COPIAS && isCopyCleanupSlot(scheduledTime, isCleanupSlot)) {
    reserved += 1;
    try {
      const removed = await runCopyCleanup(env.COPIAS, scheduledTime);
      console.log(JSON.stringify({ limpezaCopias: new Date(scheduledTime).toISOString(), ...removed }));
    } catch (error) {
      // Sem a migração das cópias a faxina falha calada (a cópia também fica desligada).
      if (!/no such table/i.test(String(error?.message))) console.error('Falha na limpeza das cópias', error);
    }
  }
  return runSchedule({ env, scheduledTime, reserved });
}

export default {
  async fetch(request, env) {
    try {
      return await handleRequest(request, env);
    } catch (error) {
      console.error('Falha no pedido', error);
      return json(500, { error: 'Falha no servidor de notificações.' });
    }
  },
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(runScheduled(env, controller.scheduledTime, controller.cron));
  },
};
