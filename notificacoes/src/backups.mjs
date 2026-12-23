/**
 * Bíblia Viva — cópia na nuvem ("Proteger meus dados") no servidor (Cloudflare Worker + banco D1
 * próprio, env.COPIAS = "biblia-viva-copias").
 *
 * Rotas (todas POST com JSON, chamadas só pelo app):
 *   /copia/estado   versão e hora da cópia (o app pergunta se outro aparelho mudou)
 *   /copia/buscar   a cópia trancada (recuperar, ou juntar com a de outro aparelho)
 *   /copia/guardar  grava a cópia por cima (base = versão que o app conhece; 0 = criar)
 *   /copia/apagar   apaga a cópia ("Parar de proteger")
 *
 * O servidor nunca vê a chave nem os dados: recebe um "endereço" de 64 hexadecimais tirado da chave
 * de acesso ou do código de recuperação e o envelope trancado (AES-GCM). Guarda só o hash do endereço,
 * então nem quem lê o banco consegue apagar ou trocar a cópia de alguém.
 *
 * Feito para gastar pouco do plano gratuito do D1 (100 mil linhas gravadas e 5 milhões lidas por dia):
 * - perguntar a versão: 1 pedido, 1 linha lida (e 1 gravada no máximo 1 vez por mês, o "ainda estou aqui");
 * - gravar por cima: 1 pedido, 1 linha gravada (cópias grandes: mais 1 por pedaço);
 * - criar: 2 pedidos (o freio e a criação); buscar: 1 pedido.
 * - faxina: 1 pedido por semana, que varre a tabela (sem índice em "visto", que custaria gravações).
 *
 * Proteções:
 * - uma gravação por minuto por cópia (COPY_MIN_INTERVAL_MS), conferida na própria gravação;
 * - quem gravou por último ganha só se conhecia a versão atual (senão: 409 e o app junta os dados);
 * - criação limitada por endereço de internet (hash, por 1 hora) e recusada perto do limite do banco
 *   (as cópias que já existem continuam sendo gravadas);
 * - cópia sem uso por COPY_RETENTION_DAYS (2 anos) sai na faxina semanal.
 */
import {
  COPY_MAX_CHARS,
  COPY_MIN_INTERVAL_MS,
  COPY_PART_CHARS,
  COPY_RETENTION_MS,
  COPY_SEEN_INTERVAL_MS,
  isCopyAddress,
  isCopyEnvelope,
  isCopyVersion,
} from '../../src/cloud-rules.mjs';

/** Rotas atendidas por este arquivo. */
export const COPY_ROUTES = Object.freeze(['/copia/estado', '/copia/buscar', '/copia/guardar', '/copia/apagar']);

/** Maior corpo aceito em /copia/guardar (o envelope e uma folga para os outros campos). */
export const COPY_MAX_BODY = COPY_MAX_CHARS + 4096;

/** Janela do freio de criação (1 hora). */
export const CREATE_WINDOW_MS = 60 * 60 * 1000;

/**
 * Cópias criadas por endereço de internet na janela. Folgado: no celular muita gente divide o mesmo
 * endereço (CGNAT das operadoras), e cada pessoa cria uma vez só.
 */
export const MAX_CREATIONS = 30;

/** Acima deste tamanho do banco, não cria cópia nova (o plano gratuito vai até 500 MB por banco). */
export const DEFAULT_DB_LIMIT_MB = 450;

/** Mensagens para a pessoa (o app mostra o texto que vier). */
const MESSAGES = {
  invalido: 'Pedido inválido.',
  'sem-copia': 'Não há cópia guardada para esta chave.',
  conflito: 'Outro aparelho mudou a cópia agora há pouco.',
  'cedo-demais': 'A cópia acabou de ser gravada. Espere um minuto.',
  'muitas-copias': 'Muitas cópias criadas desta internet. Espere um pouco e tente de novo.',
  'grande-demais': 'Seus dados passam do tamanho da cópia na nuvem. Use Exportar backup.',
  incompleto: 'A cópia está incompleta no servidor. Grave de novo a partir de um aparelho com os dados.',
  cheio: 'O servidor das cópias está cheio agora. Use Exportar backup e tente de novo outro dia.',
  indisponivel: 'A cópia na nuvem ainda não foi ligada neste servidor.',
  limite: 'O servidor atingiu o limite de uso de hoje. Tente de novo mais tarde.',
};

/** Erro que vira resposta: status HTTP, motivo (para o app) e dados extras (esperar, versao). */
class CopyError extends Error {
  constructor(status, reason, extra = {}) {
    super(MESSAGES[reason] ?? MESSAGES.invalido);
    this.status = status;
    this.reason = reason;
    this.extra = extra;
  }
}

/**
 * SHA-256 em hexadecimal.
 * @param {string} text Texto.
 * @returns {Promise<string>} Hash.
 */
async function sha256Hex(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Marca sorteada para amarrar os pedaços à gravação que os criou (16 hexadecimais).
 * @returns {string} Marca.
 */
function writeMark() {
  return [...crypto.getRandomValues(new Uint8Array(8))].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Confere que o corpo é um objeto só com os campos esperados.
 * @param {unknown} body Corpo.
 * @param {string[]} fields Campos aceitos (todos obrigatórios).
 * @returns {Record<string, unknown>} Corpo conferido.
 */
function expectFields(body, fields) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new CopyError(400, 'invalido');
  const keys = Object.keys(body);
  if (keys.length !== fields.length || !fields.every((field) => keys.includes(field))) throw new CopyError(400, 'invalido');
  return body;
}

/**
 * Id da cópia no banco: hash do endereço (o endereço em si nunca é guardado).
 * @param {unknown} address Endereço vindo do app.
 * @returns {Promise<string>} Id.
 */
async function copyId(address) {
  if (!isCopyAddress(address)) throw new CopyError(400, 'invalido');
  return sha256Hex(`copia:${address}`);
}

/**
 * Corta o envelope em pedaços (o primeiro fica na linha da cópia).
 * @param {string} data Envelope.
 * @returns {string[]} Pedaços.
 */
function splitParts(data) {
  const parts = [];
  for (let start = 0; start < data.length; start += COPY_PART_CHARS) parts.push(data.slice(start, start + COPY_PART_CHARS));
  return parts;
}

/**
 * Comandos que trocam os pedaços extras da cópia, só se a gravação desta vez deu certo
 * (a linha da cópia ficou com a marca desta gravação). Tudo dentro do mesmo batch (transação).
 * @param {object} db Banco.
 * @param {string} id Id da cópia.
 * @param {string} mark Marca desta gravação.
 * @param {string[]} parts Todos os pedaços (o 0 já está na linha da cópia).
 * @returns {object[]} Comandos.
 */
function partStatements(db, id, mark, parts) {
  const mine = 'EXISTS (SELECT 1 FROM copias WHERE id = ?1 AND escrita = ?2)';
  return [
    db.prepare(`DELETE FROM copias_partes WHERE copia = ?1 AND ${mine}`).bind(id, mark),
    ...parts.slice(1).map((part, index) => db.prepare(`INSERT INTO copias_partes (copia, ordem, dados) SELECT ?1, ?3, ?4 WHERE ${mine}`)
      .bind(id, mark, index + 1, part)),
  ];
}

/**
 * Segundos até poder gravar de novo.
 * @param {number} updated Última gravação (ms).
 * @param {number} now Agora (ms).
 * @returns {number} Segundos (pelo menos 1).
 */
function secondsToWrite(updated, now) {
  return Math.max(1, Math.ceil((updated + COPY_MIN_INTERVAL_MS - now) / 1000));
}

/**
 * Marca "ainda estou aqui" (visto) só quando a marca anterior passou de 1 mês: quase nunca grava.
 * @param {object} db Banco.
 * @param {string} id Id.
 * @param {number} seen Visto atual (ms).
 * @param {number} now Agora (ms).
 * @returns {Promise<void>}
 */
async function touchSeen(db, id, seen, now) {
  if (now - seen < COPY_SEEN_INTERVAL_MS) return;
  await db.prepare('UPDATE copias SET visto = ?1 WHERE id = ?2 AND visto < ?1').bind(now, id).run();
}

/**
 * /copia/estado — versão e hora da última gravação.
 * @param {object} db Banco.
 * @param {unknown} body {endereco}.
 * @param {{now: number}} context Agora.
 * @returns {Promise<{status: number, body: object}>} Resposta.
 */
async function copyState(db, body, { now }) {
  const { endereco } = expectFields(body, ['endereco']);
  const id = await copyId(endereco);
  const row = await db.prepare('SELECT versao, atualizado, visto FROM copias WHERE id = ?').bind(id).first();
  if (!row) throw new CopyError(404, 'sem-copia');
  await touchSeen(db, id, row.visto, now);
  return { status: 200, body: { versao: row.versao, atualizado: row.atualizado } };
}

/**
 * /copia/buscar — a cópia inteira (os pedaços lidos na mesma transação: nunca metade de cada gravação).
 * @param {object} db Banco.
 * @param {unknown} body {endereco}.
 * @param {{now: number}} context Agora.
 * @returns {Promise<{status: number, body: object}>} Resposta.
 */
async function fetchCopy(db, body, { now }) {
  const { endereco } = expectFields(body, ['endereco']);
  const id = await copyId(endereco);
  const [main, extra] = await db.batch([
    db.prepare('SELECT versao, partes, tamanho, atualizado, visto, dados FROM copias WHERE id = ?').bind(id),
    db.prepare('SELECT ordem, dados FROM copias_partes WHERE copia = ? ORDER BY ordem').bind(id),
  ]);
  const row = main?.results?.[0];
  if (!row) throw new CopyError(404, 'sem-copia');
  const parts = extra?.results ?? [];
  const complete = parts.length === row.partes - 1 && parts.every((part, index) => part.ordem === index + 1);
  const dados = row.dados + parts.map((part) => part.dados).join('');
  if (!complete || dados.length !== row.tamanho) throw new CopyError(410, 'incompleto');
  await touchSeen(db, id, row.visto, now);
  return { status: 200, body: { versao: row.versao, atualizado: row.atualizado, dados } };
}

/**
 * Explica por que uma gravação não pegou (consulta só nesse caso, que é raro).
 * @param {object} db Banco.
 * @param {string} id Id.
 * @param {number} base Versão que o app conhecia.
 * @param {number} now Agora.
 * @returns {Promise<never>} Sempre lança o erro certo.
 */
async function explainRejectedWrite(db, id, base, now) {
  const row = await db.prepare('SELECT versao, atualizado FROM copias WHERE id = ?').bind(id).first();
  if (!row) throw new CopyError(404, 'sem-copia');
  if (row.versao !== base) throw new CopyError(409, 'conflito', { versao: row.versao });
  throw new CopyError(429, 'cedo-demais', { esperar: secondsToWrite(row.atualizado, now) });
}

/**
 * /copia/guardar — grava por cima (base = versão conhecida) ou cria (base = 0).
 * @param {object} db Banco.
 * @param {unknown} body {endereco, base, dados}.
 * @param {{ip: string, now: number, dbLimitBytes: number}} context Hash do endereço de internet, agora e limite do banco.
 * @returns {Promise<{status: number, body: object}>} Resposta {versao, atualizado}.
 */
async function saveCopy(db, body, { ip, now, dbLimitBytes }) {
  const { endereco, base, dados } = expectFields(body, ['endereco', 'base', 'dados']);
  // Grande demais tem aviso próprio: o app sugere o backup em arquivo.
  if (typeof dados === 'string' && dados.length > COPY_MAX_CHARS) throw new CopyError(413, 'grande-demais');
  if (!isCopyVersion(base) || !isCopyEnvelope(dados)) throw new CopyError(400, 'invalido');
  const id = await copyId(endereco);
  const parts = splitParts(dados);
  const mark = writeMark();

  if (base > 0) {
    // Por cima: só se ninguém gravou depois da versão que o app conhece e já passou 1 minuto.
    const [updated] = await db.batch([
      db.prepare(`UPDATE copias SET versao = versao + 1, partes = ?1, tamanho = ?2, atualizado = ?3, visto = ?3, escrita = ?4, dados = ?5
        WHERE id = ?6 AND versao = ?7 AND atualizado <= ?8`)
        .bind(parts.length, dados.length, now, mark, parts[0], id, base, now - COPY_MIN_INTERVAL_MS),
      ...partStatements(db, id, mark, parts),
    ]);
    if ((updated?.meta?.changes ?? 0) !== 1) await explainRejectedWrite(db, id, base, now);
    return { status: 200, body: { versao: base + 1, atualizado: now } };
  }

  // Criar: freio por endereço de internet e espaço do banco (o tamanho vem junto da consulta do freio).
  const limits = await db.prepare('SELECT criacoes, fim FROM copias_limites WHERE ip = ? AND fim > ?').bind(ip, now).all();
  const current = limits?.results?.[0];
  if (current && current.criacoes >= MAX_CREATIONS) {
    throw new CopyError(429, 'muitas-copias', { esperar: Math.max(1, Math.ceil((current.fim - now) / 1000)) });
  }
  const size = Number(limits?.meta?.size_after);
  if (Number.isFinite(size) && size > dbLimitBytes) throw new CopyError(507, 'cheio');

  const created = 'EXISTS (SELECT 1 FROM copias WHERE id = ?1 AND escrita = ?2)';
  const [inserted] = await db.batch([
    db.prepare(`INSERT INTO copias (id, versao, partes, tamanho, atualizado, visto, escrita, dados)
      VALUES (?1, 1, ?3, ?4, ?5, ?5, ?2, ?6) ON CONFLICT(id) DO NOTHING`)
      .bind(id, mark, parts.length, dados.length, now, parts[0]),
    ...partStatements(db, id, mark, parts),
    // O freio só conta se a cópia foi criada agora (abre uma janela nova se a anterior já fechou).
    db.prepare(`INSERT INTO copias_limites (ip, criacoes, fim) SELECT ?3, 1, ?4 WHERE ${created}
      ON CONFLICT(ip) DO UPDATE SET
        criacoes = CASE WHEN copias_limites.fim <= ?5 THEN 1 ELSE copias_limites.criacoes + 1 END,
        fim = CASE WHEN copias_limites.fim <= ?5 THEN excluded.fim ELSE copias_limites.fim END`)
      .bind(id, mark, ip, now + CREATE_WINDOW_MS, now),
  ]);
  if ((inserted?.meta?.changes ?? 0) !== 1) {
    // Já existe uma cópia neste endereço (outro aparelho com a mesma chave): o app junta os dados.
    const row = await db.prepare('SELECT versao FROM copias WHERE id = ?').bind(id).first();
    throw new CopyError(409, 'conflito', { versao: row?.versao ?? 1 });
  }
  return { status: 201, body: { versao: 1, atualizado: now } };
}

/**
 * /copia/apagar — apaga a cópia e os pedaços na hora ("Parar de proteger").
 * @param {object} db Banco.
 * @param {unknown} body {endereco}.
 * @returns {Promise<{status: number, body: object}>} {ok, removidos}.
 */
async function deleteCopy(db, body) {
  const { endereco } = expectFields(body, ['endereco']);
  const id = await copyId(endereco);
  const results = await db.batch([
    db.prepare('DELETE FROM copias_partes WHERE copia = ?').bind(id),
    db.prepare('DELETE FROM copias WHERE id = ?').bind(id),
  ]);
  return { status: 200, body: { ok: true, removidos: results[1]?.meta?.changes ?? 0 } };
}

const HANDLERS = {
  '/copia/estado': copyState,
  '/copia/buscar': fetchCopy,
  '/copia/guardar': saveCopy,
  '/copia/apagar': deleteCopy,
};

/**
 * Limite do banco em bytes (env.COPIAS_LIMITE_MB muda; no plano pago o banco vai até 10 GB).
 * @param {object} env Variáveis.
 * @returns {number} Bytes.
 */
function dbLimitBytes(env) {
  const mb = Number(env.COPIAS_LIMITE_MB);
  return (Number.isFinite(mb) && mb > 0 ? mb : DEFAULT_DB_LIMIT_MB) * 1024 * 1024;
}

/**
 * Atende uma rota da cópia. Erros esperados viram {status, body: {error, motivo, esperar?, versao?}}.
 * @param {string} path Rota (de COPY_ROUTES).
 * @param {unknown} body Corpo JSON já lido.
 * @param {object} env Variáveis do Worker (env.COPIAS = banco D1 das cópias).
 * @param {{ip?: string, now?: number}} [options] Endereço de internet de quem pediu e agora.
 * @returns {Promise<{status: number, body: object}>} Resposta.
 */
export async function handleCopyRequest(path, body, env, { ip = '', now = Date.now() } = {}) {
  const handler = HANDLERS[path];
  if (!handler) return { status: 404, body: { error: 'Não encontrado.', motivo: 'nao-encontrado' } };
  if (!env.COPIAS) return { status: 503, body: { error: MESSAGES.indisponivel, motivo: 'indisponivel' } };
  try {
    // O endereço de internet só entra como hash, e só para o freio de criação.
    const ipHash = (await sha256Hex(`copia-ip:${ip || 'desconhecido'}`)).slice(0, 32);
    return await handler(env.COPIAS, body, { ip: ipHash, now, dbLimitBytes: dbLimitBytes(env) });
  } catch (error) {
    if (error instanceof CopyError) {
      return { status: error.status, body: { error: error.message, motivo: error.reason, ...error.extra } };
    }
    const message = String(error?.message);
    // Migração ainda não aplicada: avisa como "não ligada".
    if (/no such table/i.test(message)) return { status: 503, body: { error: MESSAGES.indisponivel, motivo: 'indisponivel' } };
    // Banco cheio (passou do tamanho do plano).
    if (/full|SQLITE_FULL/i.test(message)) return { status: 507, body: { error: MESSAGES.cheio, motivo: 'cheio' } };
    if (/too big|SQLITE_TOOBIG/i.test(message)) return { status: 413, body: { error: MESSAGES['grande-demais'], motivo: 'grande-demais' } };
    // Limite diário do plano gratuito do D1 (volta à meia-noite UTC).
    if (/limit|exceeded/i.test(message)) return { status: 503, body: { error: MESSAGES.limite, motivo: 'limite' } };
    throw error;
  }
}

/**
 * Faxina das cópias numa rodada só por semana (domingo, na rodada das 06:00 UTC dos grupos):
 * com 2 anos de prazo, uma semana a mais não muda nada, e a varredura sai 7 vezes mais barata.
 * @param {number} scheduledTime Horário da rodada.
 * @param {(time: number) => boolean} dailySlot Diz se é a rodada diária de limpeza (isCleanupSlot).
 * @returns {boolean} true se é a vez das cópias.
 */
export function isCopyCleanupSlot(scheduledTime, dailySlot) {
  return dailySlot(scheduledTime) && new Date(scheduledTime).getUTCDay() === 0;
}

/**
 * Faxina das cópias (1 pedido ao banco): cópias sem uso há 2 anos (com os pedaços), pedaços sem
 * cópia (não deveria haver) e janelas do freio já fechadas.
 * @param {object} db Banco D1 das cópias.
 * @param {number} now Agora (ms).
 * @returns {Promise<{copias: number, partes: number, limites: number}>} Quantos registros saíram.
 */
export async function runCopyCleanup(db, now) {
  const limit = now - COPY_RETENTION_MS;
  const results = await db.batch([
    db.prepare('DELETE FROM copias_partes WHERE copia IN (SELECT id FROM copias WHERE visto < ?)').bind(limit),
    db.prepare('DELETE FROM copias WHERE visto < ?').bind(limit),
    db.prepare('DELETE FROM copias_partes WHERE copia NOT IN (SELECT id FROM copias)'),
    db.prepare('DELETE FROM copias_limites WHERE fim <= ?').bind(now),
  ]);
  return {
    copias: results[1]?.meta?.changes ?? 0,
    partes: (results[0]?.meta?.changes ?? 0) + (results[2]?.meta?.changes ?? 0),
    limites: results[3]?.meta?.changes ?? 0,
  };
}

/**
 * Situação da cópia na nuvem para a página de conferência do Worker: "ok", "ausente" (sem o banco
 * COPIAS ligado) ou "sem-tabelas" (falta aplicar a migração de notificacoes/migrations-copias).
 * @param {object} env Variáveis.
 * @returns {Promise<'ok'|'ausente'|'sem-tabelas'>} Situação.
 */
export async function copiesHealth(env) {
  if (!env.COPIAS) return 'ausente';
  try {
    // Sem contar linhas (contar varre a tabela inteira): só confere que a tabela existe.
    await env.COPIAS.prepare('SELECT 1 FROM copias LIMIT 1').first();
    return 'ok';
  } catch {
    return 'sem-tabelas';
  }
}
