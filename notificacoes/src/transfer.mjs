/**
 * Bíblia Viva — troca de aparelho no servidor (Cloudflare Worker + o mesmo banco D1 dos grupos).
 *
 * Rotas (todas POST com JSON, chamadas só pelo app):
 *   /troca/criar     o aparelho antigo guarda os dados embaralhados por 15 minutos
 *   /troca/buscar    o aparelho novo leva os dados (uma vez só: os dados saem na hora)
 *   /troca/situacao  o aparelho antigo pergunta se o novo já recebeu (só com o token dele)
 *   /troca/cancelar  o aparelho antigo apaga o código que gerou
 *
 * O servidor nunca vê o código nem os dados: recebe um "id" tirado do código e um envelope
 * embaralhado (AES-GCM) que só o código abre. Ninguém consegue ler, nem o dono do servidor.
 *
 * O que fica guardado e por quanto tempo:
 * - trocas/trocas_partes: o envelope, até o aparelho novo buscar (sai na hora) ou o código vencer
 *   (15 minutos). Depois de buscado, sobra só uma linha sem dados, para o aparelho antigo mostrar
 *   "recebido", que também sai quando o código vence;
 * - trocas_limites: o hash do endereço de internet com a contagem de códigos errados e gerados,
 *   por 15 minutos, para barrar quem tenta adivinhar códigos.
 * A limpeza roda a cada código novo, a cada rodada do cron (30 minutos) e, se ligada, num cron
 * próprio a cada 5 minutos (TRANSFER_CLEANUP_CRON; veja notificacoes/README.md).
 */
import {
  MAX_TRANSFER_CHARS,
  TRANSFER_PART_CHARS,
  TRANSFER_TTL_MS,
  isEnvelope,
  isOwnerToken,
  isTransferId,
} from '../../src/transfer-rules.mjs';

/** Rotas atendidas por este arquivo. */
export const TRANSFER_ROUTES = Object.freeze(['/troca/criar', '/troca/buscar', '/troca/situacao', '/troca/cancelar']);

/** Maior corpo aceito em /troca/criar (o envelope e uma folga para os outros campos). */
export const TRANSFER_MAX_BODY = MAX_TRANSFER_CHARS + 4096;

/** Cron opcional só de limpeza da troca (a cada 5 minutos). O de 30 minutos também limpa. */
export const TRANSFER_CLEANUP_CRON = '*/5 * * * *';

/** Janela do freio contra tentativas (15 minutos, a vida de um código). */
export const LIMIT_WINDOW_MS = 15 * 60 * 1000;

/** Códigos errados por endereço de internet na janela, antes de pedir para esperar. */
export const MAX_WRONG_CODES = 10;

/** Códigos gerados por endereço de internet na janela, antes de pedir para esperar. */
export const MAX_NEW_CODES = 10;

/** Mensagens para a pessoa (o app mostra o texto que vier). */
const MESSAGES = {
  invalido: 'Pedido inválido.',
  'muitos-codigos': 'Você gerou muitos códigos seguidos. Espere alguns minutos e tente de novo.',
  'muitas-tentativas': 'Muitos códigos errados seguidos. Espere alguns minutos e tente de novo.',
  'nao-encontrado': 'Não encontramos esse código. Confira as letras ou gere outro no aparelho antigo.',
  usado: 'Esse código já foi usado. Gere outro no aparelho antigo.',
  vencido: 'Esse código venceu. Gere outro no aparelho antigo.',
  incompleto: 'Os dados desse código chegaram incompletos ao servidor. Gere outro no aparelho antigo.',
  repetido: 'Esse código já existe. Gere outro.',
  indisponivel: 'A troca de aparelho ainda não foi ligada neste servidor.',
  limite: 'O servidor atingiu o limite de uso de hoje. Tente de novo mais tarde.',
  'grande-demais': 'Os dados passam do tamanho da troca. Use Exportar backup.',
};

/** Erro que vira resposta: status HTTP, motivo (para o app) e, se for o caso, quantos segundos esperar. */
class TransferError extends Error {
  constructor(status, reason, wait = null) {
    super(MESSAGES[reason] ?? MESSAGES.invalido);
    this.status = status;
    this.reason = reason;
    this.wait = wait;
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
 * Confere que o corpo é um objeto só com os campos esperados.
 * @param {unknown} body Corpo.
 * @param {string[]} fields Campos aceitos (todos obrigatórios).
 * @returns {Record<string, unknown>} Corpo conferido.
 */
function expectFields(body, fields) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new TransferError(400, 'invalido');
  const keys = Object.keys(body);
  if (keys.length !== fields.length || !fields.every((field) => keys.includes(field))) {
    throw new TransferError(400, 'invalido');
  }
  return body;
}

/**
 * Comandos da limpeza: apaga trocas vencidas (com os dados), pedaços sem troca e janelas fechadas.
 * @param {object} db Banco D1.
 * @param {number} now Agora (ms).
 * @returns {object[]} Comandos para um batch.
 */
function cleanupStatements(db, now) {
  return [
    db.prepare('DELETE FROM trocas_partes WHERE troca IN (SELECT id FROM trocas WHERE expira <= ?)').bind(now),
    db.prepare('DELETE FROM trocas_partes WHERE troca NOT IN (SELECT id FROM trocas)'),
    db.prepare('DELETE FROM trocas WHERE expira <= ?').bind(now),
    db.prepare('DELETE FROM trocas_limites WHERE fim <= ?').bind(now),
  ];
}

/**
 * Limpeza da troca (cron): um pedido só ao banco.
 * @param {object} db Banco D1.
 * @param {number} now Agora (ms).
 * @returns {Promise<{trocas: number, partes: number, limites: number}>} Quantos registros saíram.
 */
export async function runTransferCleanup(db, now) {
  const results = await db.batch(cleanupStatements(db, now));
  return {
    partes: (results[0]?.meta?.changes ?? 0) + (results[1]?.meta?.changes ?? 0),
    trocas: results[2]?.meta?.changes ?? 0,
    limites: results[3]?.meta?.changes ?? 0,
  };
}

/**
 * Contagem do endereço de internet na janela aberta.
 * @param {object} db Banco.
 * @param {string} ip Hash do endereço.
 * @param {number} now Agora.
 * @returns {Promise<{erros: number, criacoes: number, fim: number}|null>} Contagem, ou null sem janela aberta.
 */
async function readLimits(db, ip, now) {
  return db.prepare('SELECT erros, criacoes, fim FROM trocas_limites WHERE ip = ? AND fim > ?').bind(ip, now).first();
}

/**
 * Soma na contagem do endereço (abre uma janela nova se a anterior já fechou).
 * @param {object} db Banco.
 * @param {string} ip Hash do endereço.
 * @param {number} now Agora.
 * @param {{erros?: number, criacoes?: number}} add Quanto somar.
 * @returns {object} Comando.
 */
function countStatement(db, ip, now, { erros = 0, criacoes = 0 }) {
  return db.prepare(`INSERT INTO trocas_limites (ip, erros, criacoes, fim) VALUES (?1, ?2, ?3, ?4)
    ON CONFLICT(ip) DO UPDATE SET
      erros = CASE WHEN trocas_limites.fim <= ?5 THEN excluded.erros ELSE trocas_limites.erros + excluded.erros END,
      criacoes = CASE WHEN trocas_limites.fim <= ?5 THEN excluded.criacoes ELSE trocas_limites.criacoes + excluded.criacoes END,
      fim = CASE WHEN trocas_limites.fim <= ?5 THEN excluded.fim ELSE trocas_limites.fim END`)
    .bind(ip, erros, criacoes, now + LIMIT_WINDOW_MS, now);
}

/**
 * Segundos até a janela fechar (para "espere X minutos").
 * @param {{fim: number}} limits Contagem.
 * @param {number} now Agora.
 * @returns {number} Segundos (pelo menos 1).
 */
function secondsLeft(limits, now) {
  return Math.max(1, Math.ceil((limits.fim - now) / 1000));
}

/**
 * /troca/criar — guarda o envelope por 15 minutos. Um código novo do mesmo aparelho apaga o anterior.
 * @param {object} db Banco.
 * @param {unknown} body {id, dono, dados}.
 * @param {{ip: string, now: number}} context Hash do endereço e agora.
 * @returns {Promise<{status: number, body: object}>} Resposta.
 */
async function createTransfer(db, body, { ip, now }) {
  const { id, dono, dados } = expectFields(body, ['id', 'dono', 'dados']);
  // Grande demais tem aviso próprio: o app sugere o backup em arquivo.
  if (typeof dados === 'string' && dados.length > MAX_TRANSFER_CHARS) throw new TransferError(413, 'grande-demais');
  if (!isTransferId(id) || !isOwnerToken(dono) || !isEnvelope(dados)) throw new TransferError(400, 'invalido');
  const limits = await readLimits(db, ip, now);
  if (limits && limits.criacoes >= MAX_NEW_CODES) throw new TransferError(429, 'muitos-codigos', secondsLeft(limits, now));

  const owner = await sha256Hex(`troca-dono:${dono}`);
  const parts = [];
  for (let start = 0; start < dados.length; start += TRANSFER_PART_CHARS) {
    parts.push(dados.slice(start, start + TRANSFER_PART_CHARS));
  }
  const expira = now + TRANSFER_TTL_MS;
  try {
    // Tudo numa transação: limpa o que venceu, apaga o código anterior deste aparelho e guarda o novo.
    await db.batch([
      ...cleanupStatements(db, now),
      db.prepare('DELETE FROM trocas_partes WHERE troca IN (SELECT id FROM trocas WHERE dono = ?)').bind(owner),
      db.prepare('DELETE FROM trocas WHERE dono = ?').bind(owner),
      db.prepare('INSERT INTO trocas (id, dono, partes, tamanho, criado, expira) VALUES (?, ?, ?, ?, ?, ?)')
        .bind(id, owner, parts.length, dados.length, now, expira),
      ...parts.map((part, index) => db.prepare('INSERT INTO trocas_partes (troca, ordem, dados) VALUES (?, ?, ?)').bind(id, index, part)),
      countStatement(db, ip, now, { criacoes: 1 }),
    ]);
  } catch (error) {
    // Outro aparelho tem um código ativo que dá o mesmo id (raríssimo): o app sorteia outro.
    if (/UNIQUE|PRIMARY KEY|constraint/i.test(String(error?.message))) throw new TransferError(409, 'repetido');
    throw error;
  }
  return { status: 201, body: { ok: true, expira } };
}

/**
 * /troca/buscar — entrega o envelope uma vez só e apaga os dados na mesma hora.
 * Código errado conta para o freio do endereço de internet.
 * @param {object} db Banco.
 * @param {unknown} body {id}.
 * @param {{ip: string, now: number}} context Hash do endereço e agora.
 * @returns {Promise<{status: number, body: object}>} Resposta.
 */
async function fetchTransfer(db, body, { ip, now }) {
  const { id } = expectFields(body, ['id']);
  if (!isTransferId(id)) throw new TransferError(400, 'invalido');
  const limits = await readLimits(db, ip, now);
  if (limits && limits.erros >= MAX_WRONG_CODES) throw new TransferError(429, 'muitas-tentativas', secondsLeft(limits, now));

  const row = await db.prepare('SELECT partes, expira, recebido FROM trocas WHERE id = ?').bind(id).first();
  if (!row) {
    await countStatement(db, ip, now, { erros: 1 }).run();
    throw new TransferError(404, 'nao-encontrado');
  }
  if (row.recebido !== null && row.recebido !== undefined) throw new TransferError(410, 'usado');
  if (row.expira <= now) {
    await db.batch([
      db.prepare('DELETE FROM trocas_partes WHERE troca = ?').bind(id),
      db.prepare('DELETE FROM trocas WHERE id = ?').bind(id),
    ]);
    throw new TransferError(410, 'vencido');
  }

  const { results } = await db.prepare('SELECT ordem, dados FROM trocas_partes WHERE troca = ? ORDER BY ordem').bind(id).all();
  // Marca como recebido e apaga os dados, numa transação. Só quem marcar primeiro leva os dados.
  const [marked] = await db.batch([
    db.prepare('UPDATE trocas SET recebido = ? WHERE id = ? AND recebido IS NULL').bind(now, id),
    db.prepare('DELETE FROM trocas_partes WHERE troca = ?').bind(id),
  ]);
  if ((marked?.meta?.changes ?? 0) !== 1) throw new TransferError(410, 'usado');
  const complete = results.length === row.partes && results.every((part, index) => part.ordem === index);
  if (!complete) throw new TransferError(410, 'incompleto');
  return { status: 200, body: { dados: results.map((part) => part.dados).join('') } };
}

/**
 * /troca/situacao — o aparelho antigo pergunta como está o código (só com o token dele).
 * @param {object} db Banco.
 * @param {unknown} body {id, dono}.
 * @param {{now: number}} context Agora.
 * @returns {Promise<{status: number, body: object}>} {situacao: aguardando|recebido|vencido|encerrado, expira?}.
 */
async function transferStatus(db, body, { now }) {
  const { id, dono } = expectFields(body, ['id', 'dono']);
  if (!isTransferId(id) || !isOwnerToken(dono)) throw new TransferError(400, 'invalido');
  const owner = await sha256Hex(`troca-dono:${dono}`);
  const row = await db.prepare('SELECT expira, recebido FROM trocas WHERE id = ? AND dono = ?').bind(id, owner).first();
  if (!row) return { status: 200, body: { situacao: 'encerrado' } };
  if (row.recebido !== null && row.recebido !== undefined) return { status: 200, body: { situacao: 'recebido' } };
  if (row.expira <= now) return { status: 200, body: { situacao: 'vencido' } };
  return { status: 200, body: { situacao: 'aguardando', expira: row.expira } };
}

/**
 * /troca/cancelar — apaga na hora o código (e os dados) que este aparelho gerou.
 * @param {object} db Banco.
 * @param {unknown} body {dono}.
 * @returns {Promise<{status: number, body: object}>} {ok, removidos}.
 */
async function cancelTransfer(db, body) {
  const { dono } = expectFields(body, ['dono']);
  if (!isOwnerToken(dono)) throw new TransferError(400, 'invalido');
  const owner = await sha256Hex(`troca-dono:${dono}`);
  const results = await db.batch([
    db.prepare('DELETE FROM trocas_partes WHERE troca IN (SELECT id FROM trocas WHERE dono = ?)').bind(owner),
    db.prepare('DELETE FROM trocas WHERE dono = ?').bind(owner),
  ]);
  return { status: 200, body: { ok: true, removidos: results[1]?.meta?.changes ?? 0 } };
}

const HANDLERS = {
  '/troca/criar': createTransfer,
  '/troca/buscar': fetchTransfer,
  '/troca/situacao': transferStatus,
  '/troca/cancelar': cancelTransfer,
};

/**
 * Atende uma rota da troca. Erros esperados viram {status, body: {error, motivo, esperar?}}.
 * @param {string} path Rota (de TRANSFER_ROUTES).
 * @param {unknown} body Corpo JSON já lido.
 * @param {object} env Variáveis do Worker (env.GRUPOS = banco D1).
 * @param {{ip?: string, now?: number}} [options] Endereço de internet de quem pediu e agora.
 * @returns {Promise<{status: number, body: object}>} Resposta.
 */
export async function handleTransferRequest(path, body, env, { ip = '', now = Date.now() } = {}) {
  const handler = HANDLERS[path];
  if (!handler) return { status: 404, body: { error: 'Não encontrado.', motivo: 'nao-encontrado' } };
  if (!env.GRUPOS) return { status: 503, body: { error: MESSAGES.indisponivel, motivo: 'indisponivel' } };
  try {
    // O endereço de internet só entra como hash, e só para o freio (some em 15 minutos).
    const ipHash = (await sha256Hex(`troca-ip:${ip || 'desconhecido'}`)).slice(0, 32);
    return await handler(env.GRUPOS, body, { ip: ipHash, now });
  } catch (error) {
    if (error instanceof TransferError) {
      return {
        status: error.status,
        body: { error: error.message, motivo: error.reason, ...(error.wait ? { esperar: error.wait } : {}) },
      };
    }
    const message = String(error?.message);
    // Migração ainda não aplicada: avisa como "não ligada".
    if (/no such table/i.test(message)) return { status: 503, body: { error: MESSAGES.indisponivel, motivo: 'indisponivel' } };
    // Limite diário do plano gratuito do D1 (volta à meia-noite UTC).
    if (/limit|exceeded/i.test(message)) return { status: 503, body: { error: MESSAGES.limite, motivo: 'limite' } };
    throw error;
  }
}

/**
 * Situação da troca para a página de conferência do Worker: "ok", "ausente" (sem banco ligado)
 * ou "sem-tabelas" (falta aplicar a migração 0002).
 * @param {object} env Variáveis.
 * @returns {Promise<'ok'|'ausente'|'sem-tabelas'>} Situação.
 */
export async function transfersHealth(env) {
  if (!env.GRUPOS) return 'ausente';
  try {
    await env.GRUPOS.prepare('SELECT COUNT(*) AS total FROM trocas').first();
    return 'ok';
  } catch {
    return 'sem-tabelas';
  }
}
