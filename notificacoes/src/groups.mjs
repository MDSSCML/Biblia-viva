/**
 * Bíblia Viva — grupos de leitura no servidor (Cloudflare Worker + banco D1 "GRUPOS").
 *
 * Rotas (todas POST com JSON, chamadas só pelo app):
 *   /grupos/criar     cria o grupo e o primeiro membro (quem criou)
 *   /grupos/convite   mostra o convite: nome, plano, quem já está (sem dados de acesso)
 *   /grupos/entrar    entra pelo código do convite, com um apelido
 *   /grupos/ver       tela do grupo: membros, quem leu hoje, "Amém" e os últimos dias
 *   /grupos/ler       marca um dia do plano como lido
 *   /grupos/amem      diz (ou desfaz) "Amém" para quem já leu hoje
 *   /grupos/apelido   troca o próprio apelido
 *   /grupos/convites  abre ou fecha o convite (só quem criou)
 *   /grupos/remover   tira alguém do grupo (só quem criou)
 *   /grupos/sair      sai do grupo (o último a sair apaga o grupo)
 *   /grupos/plano     escolhe o próximo plano depois do fim (só quem criou)
 *   /grupos/resumo    resumo curto para a notificação do dia
 *
 * Acesso: cada membro recebe uma chave secreta aleatória ao criar ou entrar. O app guarda a chave;
 * o banco guarda só o hash dela (SHA-256). Sem conta, e-mail ou telefone.
 * As regras de apelido, nome, convite e "dia do grupo" vêm de src/group-rules.mjs (as mesmas do app).
 */
import {
  GROUP_HISTORY_DAYS,
  GROUP_IDLE_DAYS,
  GROUP_MAX_MEMBERS,
  GROUP_START_MAX_AHEAD,
  INVITE_ALPHABET,
  INVITE_LENGTH,
  addDaysKey,
  cleanText,
  dateInZone,
  daysBetweenKeys,
  groupDay,
  groupPhase,
  isDateKey,
  isEntityId,
  isInviteCode,
  isMemberKey,
  isPlanId,
  nicknameKey,
  normalizeInviteCode,
  validateGroupName,
  validateNickname,
} from '../../src/group-rules.mjs';
import { isValidTimeZone } from './validate.mjs';

/** Rotas atendidas por este arquivo. */
export const GROUP_ROUTES = Object.freeze([
  '/grupos/criar', '/grupos/convite', '/grupos/entrar', '/grupos/ver', '/grupos/ler', '/grupos/amem',
  '/grupos/apelido', '/grupos/convites', '/grupos/remover', '/grupos/sair', '/grupos/plano', '/grupos/resumo',
]);

/** Maior plano aceito, em dias (a Bíblia em 1 ano tem 365). */
const MAX_PLAN_DAYS = 400;
/** Tamanho máximo do título do plano guardado no grupo. */
const MAX_PLAN_TITLE = 60;
/** "Amém" mais antigos que isso são apagados na limpeza diária (só valem para o dia). */
const AMEN_KEEP_DAYS = 30;

/** Erro que vira resposta: status HTTP, motivo (para o app) e mensagem (para a pessoa). */
export class GroupError extends Error {
  constructor(status, reason, message) {
    super(message);
    this.status = status;
    this.reason = reason;
  }
}

/**
 * Interrompe o pedido com uma resposta de erro.
 * @param {number} status Status HTTP.
 * @param {string} reason Motivo curto, que o app entende.
 * @param {string} message Mensagem para a pessoa.
 * @returns {never}
 */
function fail(status, reason, message) {
  throw new GroupError(status, reason, message);
}

/** Pedido mal formado (o app nunca manda isso; vem de outro lugar). */
const INVALID = () => fail(400, 'invalido', 'Pedido inválido.');

/**
 * Confere que o corpo é um objeto só com os campos esperados.
 * @param {unknown} body Corpo JSON.
 * @param {string[]} allowed Campos aceitos.
 * @returns {object} O próprio corpo.
 */
function expectBody(body, allowed) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) INVALID();
  if (Object.keys(body).some((key) => !allowed.includes(key))) INVALID();
  return body;
}

/**
 * Bytes aleatórios em base64url (identificadores e chaves).
 * @param {number} size Quantidade de bytes.
 * @returns {string} Texto base64url sem "=".
 */
function randomBase64Url(size) {
  const bytes = crypto.getRandomValues(new Uint8Array(size));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Código do convite: 8 letras de INVITE_ALPHABET, sorteadas sem viés.
 * @returns {string} Código.
 */
export function randomInviteCode() {
  const size = INVITE_ALPHABET.length;
  // Descarta bytes acima do maior múltiplo de 31 abaixo de 256, para todas as letras terem a mesma chance.
  const limit = 256 - (256 % size);
  let code = '';
  while (code.length < INVITE_LENGTH) {
    for (const byte of crypto.getRandomValues(new Uint8Array(16))) {
      if (byte < limit && code.length < INVITE_LENGTH) code += INVITE_ALPHABET[byte % size];
    }
  }
  return code;
}

/**
 * Hash SHA-256 (hexadecimal) da chave de um membro.
 * @param {string} key Chave.
 * @returns {Promise<string>} Hash.
 */
export async function hashMemberKey(key) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Compara dois hashes sem parar no primeiro caractere diferente (não deixa medir o tempo).
 * @param {string} a Hash.
 * @param {string} b Hash.
 * @returns {boolean} true se iguais.
 */
function sameHash(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let index = 0; index < a.length; index += 1) diff |= a.charCodeAt(index) ^ b.charCodeAt(index);
  return diff === 0;
}

/**
 * Erro de chave repetida no banco (código do convite ou apelido).
 * @param {unknown} error Erro do D1.
 * @returns {boolean} true se for UNIQUE.
 */
function isUniqueError(error) {
  return /UNIQUE/i.test(String(error?.message ?? error));
}

/**
 * Dados do plano vindos do app (criar e próximo plano): id, título, dias e começo.
 * @param {object} body Corpo.
 * @param {string} today Hoje no fuso do grupo.
 * @returns {{plano: string, titulo: string, dias: number, inicio: string}} Plano conferido.
 */
function readPlanFields(body, today) {
  const titulo = cleanText(body.titulo);
  if (!isPlanId(body.plano) || !titulo || Array.from(titulo).length > MAX_PLAN_TITLE) INVALID();
  if (!Number.isInteger(body.dias) || body.dias < 1 || body.dias > MAX_PLAN_DAYS) INVALID();
  if (!isDateKey(body.inicio)) INVALID();
  const ahead = daysBetweenKeys(today, body.inicio);
  if (ahead < 0 || ahead > GROUP_START_MAX_AHEAD) {
    fail(400, 'inicio', `O grupo pode começar de hoje até ${GROUP_START_MAX_AHEAD} dias à frente.`);
  }
  return { plano: body.plano, titulo, dias: body.dias, inicio: body.inicio };
}

/**
 * Grupo como o app recebe (sem nada interno).
 * @param {object} row Linha de "grupos".
 * @param {string} memberId Quem está pedindo.
 * @param {string} today Hoje no fuso do grupo.
 * @returns {object} Grupo.
 */
function publicGroup(row, memberId, today) {
  return {
    id: row.id,
    codigo: row.codigo,
    nome: row.nome,
    plano: row.plano,
    titulo: row.titulo,
    dias: row.dias,
    inicio: row.inicio,
    fuso: row.fuso,
    rodada: row.rodada,
    aberto: row.aberto === 1,
    dono: row.dono === memberId,
    hoje: today,
    dia: groupDay(row.inicio, today),
    fase: groupPhase(row, today),
  };
}

/**
 * Confere a chave de quem pede e traz o grupo e o membro.
 * @param {object} db Banco D1.
 * @param {object} body Corpo com grupo, membro e chave.
 * @returns {Promise<{group: object, member: object}>} Grupo e membro.
 */
async function authenticate(db, body) {
  if (!isEntityId(body.grupo) || !isEntityId(body.membro) || !isMemberKey(body.chave)) INVALID();
  const row = await db.prepare(
    `SELECT m.id AS membro_id, m.apelido AS membro_apelido, m.chave AS membro_hash, g.*
       FROM membros m JOIN grupos g ON g.id = m.grupo
      WHERE m.id = ? AND m.grupo = ?`,
  ).bind(body.membro, body.grupo).first();
  if (!row || !sameHash(row.membro_hash, await hashMemberKey(body.chave))) {
    fail(401, 'sem-acesso', 'Você não faz mais parte deste grupo.');
  }
  return { group: row, member: { id: row.membro_id, apelido: row.membro_apelido } };
}

/**
 * Só quem criou (ou herdou) o grupo.
 * @param {object} group Grupo.
 * @param {object} member Membro.
 * @returns {void}
 */
function requireOwner(group, member) {
  if (group.dono !== member.id) fail(403, 'so-dono', 'Só quem criou o grupo pode fazer isso.');
}

/**
 * Marca o grupo como ativo hoje (no máximo uma gravação por dia).
 * @param {object} db Banco.
 * @param {string} groupId Grupo.
 * @param {string} today Hoje.
 * @returns {object} Comando para o batch.
 */
function touchGroup(db, groupId, today) {
  return db.prepare('UPDATE grupos SET ativo = ? WHERE id = ? AND ativo < ?').bind(today, groupId, today);
}

// ---------------------------------------------------------------------------
// Rotas
// ---------------------------------------------------------------------------

/** Cria o grupo e o primeiro membro. */
async function createGroup(db, body, now) {
  expectBody(body, ['nome', 'plano', 'titulo', 'dias', 'inicio', 'fuso', 'apelido']);
  if (!isValidTimeZone(body.fuso)) INVALID();
  const name = validateGroupName(body.nome);
  if (!name.ok) fail(400, 'nome', name.error);
  const nickname = validateNickname(body.apelido);
  if (!nickname.ok) fail(400, 'apelido', nickname.error);
  const today = dateInZone(now, body.fuso);
  const plan = readPlanFields(body, today);
  const groupId = randomBase64Url(12);
  const memberId = randomBase64Url(12);
  const key = randomBase64Url(32);
  const hash = await hashMemberKey(key);
  const at = new Date(now).toISOString();
  // Código repetido (raríssimo): sorteia outro.
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const code = randomInviteCode();
    try {
      await db.batch([
        db.prepare(
          `INSERT INTO grupos (id, codigo, nome, plano, titulo, dias, inicio, fuso, rodada, dono, aberto, criado, ativo)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, 1, ?, ?)`,
        ).bind(groupId, code, name.value, plan.plano, plan.titulo, plan.dias, plan.inicio, body.fuso, memberId, at, today),
        db.prepare(
          `INSERT INTO membros (id, grupo, apelido, apelido_busca, chave, entrou, ultimo_dia)
           VALUES (?, ?, ?, ?, ?, ?, 0)`,
        ).bind(memberId, groupId, nickname.value, nicknameKey(nickname.value), hash, at),
      ]);
      const row = {
        id: groupId, codigo: code, nome: name.value, ...plan, fuso: body.fuso, rodada: 1, dono: memberId, aberto: 1,
      };
      return { status: 201, body: { grupo: publicGroup(row, memberId, today), membro: { id: memberId, chave: key, apelido: nickname.value } } };
    } catch (error) {
      if (!isUniqueError(error)) throw error;
    }
  }
  return fail(503, 'indisponivel', 'Não foi possível criar o grupo agora. Tente de novo.');
}

/**
 * Lê o convite pelo código (grupo e apelidos dos membros).
 * @param {object} db Banco.
 * @param {string} code Código.
 * @returns {Promise<{group: object, nicknames: string[]}|null>} Convite ou null.
 */
async function loadInvite(db, code) {
  const { results } = await db.prepare(
    `SELECT g.*, m.apelido AS membro_apelido, m.apelido_busca AS membro_busca
       FROM grupos g LEFT JOIN membros m ON m.grupo = g.id
      WHERE g.codigo = ? ORDER BY m.entrou`,
  ).bind(code).all();
  if (!results.length) return null;
  return {
    group: results[0],
    nicknames: results.filter((row) => row.membro_apelido).map((row) => row.membro_apelido),
    keys: results.filter((row) => row.membro_busca).map((row) => row.membro_busca),
  };
}

/** Mostra o convite (sem o identificador do grupo nem nada de acesso). */
async function showInvite(db, body, now) {
  expectBody(body, ['codigo']);
  const code = normalizeInviteCode(body.codigo);
  if (!isInviteCode(code)) INVALID();
  const invite = await loadInvite(db, code);
  if (!invite) fail(404, 'nao-encontrado', 'Convite não encontrado. Confira o link com quem convidou você.');
  const { group, nicknames } = invite;
  const today = dateInZone(now, group.fuso);
  return {
    status: 200,
    body: {
      nome: group.nome,
      plano: group.plano,
      titulo: group.titulo,
      dias: group.dias,
      inicio: group.inicio,
      hoje: today,
      dia: groupDay(group.inicio, today),
      fase: groupPhase(group, today),
      aberto: group.aberto === 1,
      cheio: nicknames.length >= GROUP_MAX_MEMBERS,
      total: nicknames.length,
      membros: nicknames,
    },
  };
}

/** Entra no grupo pelo convite. */
async function joinGroup(db, body, now) {
  expectBody(body, ['codigo', 'apelido']);
  const code = normalizeInviteCode(body.codigo);
  if (!isInviteCode(code)) INVALID();
  const nickname = validateNickname(body.apelido);
  if (!nickname.ok) fail(400, 'apelido', nickname.error);
  const invite = await loadInvite(db, code);
  if (!invite) fail(404, 'nao-encontrado', 'Convite não encontrado. Confira o link com quem convidou você.');
  const { group } = invite;
  if (group.aberto !== 1) fail(403, 'convites-fechados', 'Este grupo não está aceitando pessoas novas agora.');
  if (invite.nicknames.length >= GROUP_MAX_MEMBERS) fail(409, 'grupo-cheio', `Este grupo já tem ${GROUP_MAX_MEMBERS} pessoas.`);
  const searchKey = nicknameKey(nickname.value);
  if (invite.keys.includes(searchKey)) fail(409, 'apelido-em-uso', 'Já tem alguém com esse apelido no grupo. Escolha outro.');
  const today = dateInZone(now, group.fuso);
  const memberId = randomBase64Url(12);
  const key = randomBase64Url(32);
  const at = new Date(now).toISOString();
  let inserted;
  try {
    // O limite de pessoas vai dentro do próprio INSERT: dois pedidos ao mesmo tempo não passam de 30.
    [inserted] = await db.batch([
      db.prepare(
        `INSERT INTO membros (id, grupo, apelido, apelido_busca, chave, entrou, ultimo_dia)
         SELECT ?, ?, ?, ?, ?, ?, 0 WHERE (SELECT COUNT(*) FROM membros WHERE grupo = ?) < ?`,
      ).bind(memberId, group.id, nickname.value, searchKey, await hashMemberKey(key), at, group.id, GROUP_MAX_MEMBERS),
      touchGroup(db, group.id, today),
    ]);
  } catch (error) {
    if (isUniqueError(error)) fail(409, 'apelido-em-uso', 'Já tem alguém com esse apelido no grupo. Escolha outro.');
    throw error;
  }
  if (!inserted?.meta?.changes) fail(409, 'grupo-cheio', `Este grupo já tem ${GROUP_MAX_MEMBERS} pessoas.`);
  return { status: 201, body: { grupo: publicGroup(group, memberId, today), membro: { id: memberId, chave: key, apelido: nickname.value } } };
}

/** Tela do grupo: membros, leituras de hoje, "Amém" e os últimos dias. */
async function viewGroup(db, body, now) {
  expectBody(body, ['grupo', 'membro', 'chave']);
  const { group, member } = await authenticate(db, body);
  const today = dateInZone(now, group.fuso);
  const day = groupDay(group.inicio, today);
  // "Os dias até aqui": até 7 dias, terminando no dia de hoje (ou no último dia do plano).
  const lastDay = Math.min(Math.max(day, 0), group.dias);
  const firstDay = Math.max(1, lastDay - GROUP_HISTORY_DAYS + 1);
  const [members, readings, amens, history] = await db.batch([
    db.prepare('SELECT id, apelido, ultimo_dia FROM membros WHERE grupo = ? ORDER BY entrou').bind(group.id),
    db.prepare('SELECT membro, dia, em FROM leituras WHERE grupo = ? AND data = ? AND rodada = ?').bind(group.id, today, group.rodada),
    db.prepare('SELECT de, para FROM amens WHERE grupo = ? AND data = ?').bind(group.id, today),
    db.prepare(
      'SELECT dia, COUNT(*) AS leram FROM leituras WHERE grupo = ? AND rodada = ? AND dia BETWEEN ? AND ? GROUP BY dia',
    ).bind(group.id, group.rodada, firstDay, lastDay),
    touchGroup(db, group.id, today),
  ]);
  // Leitura de hoje de cada membro: o maior dia lido hoje e a hora mais recente.
  const todayByMember = new Map();
  for (const row of readings.results) {
    const current = todayByMember.get(row.membro);
    if (!current || row.dia > current.dia) todayByMember.set(row.membro, { dia: row.dia, em: row.em });
  }
  const amenCount = {};
  const mine = [];
  const received = [];
  for (const row of amens.results) {
    amenCount[row.para] = (amenCount[row.para] ?? 0) + 1;
    if (row.de === member.id) mine.push(row.para);
    if (row.para === member.id) received.push(row.de);
  }
  const counts = new Map(history.results.map((row) => [row.dia, row.leram]));
  const days = [];
  for (let value = firstDay; lastDay >= 1 && value <= lastDay; value += 1) days.push({ dia: value, leram: counts.get(value) ?? 0 });
  return {
    status: 200,
    body: {
      grupo: publicGroup(group, member.id, today),
      voce: member.id,
      membros: members.results.map((row) => ({
        id: row.id,
        apelido: row.apelido,
        dono: row.id === group.dono,
        voce: row.id === member.id,
        ultimoDia: row.ultimo_dia,
        hoje: todayByMember.get(row.id) ?? null,
      })),
      amens: amenCount,
      meusAmens: mine,
      recebidos: received,
      dias: days,
    },
  };
}

/** Marca um dia do plano como lido (pode repetir: o mesmo dia não conta duas vezes). */
async function markReading(db, body, now) {
  expectBody(body, ['grupo', 'membro', 'chave', 'rodada', 'dia']);
  const { group, member } = await authenticate(db, body);
  if (body.rodada !== group.rodada) fail(409, 'outra-rodada', 'O grupo começou outro plano. Atualize a tela do grupo.');
  if (!Number.isInteger(body.dia) || body.dia < 1 || body.dia > group.dias) INVALID();
  const today = dateInZone(now, group.fuso);
  await db.batch([
    db.prepare('INSERT OR IGNORE INTO leituras (grupo, rodada, membro, dia, em, data) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(group.id, group.rodada, member.id, body.dia, new Date(now).toISOString(), today),
    db.prepare('UPDATE membros SET ultimo_dia = MAX(ultimo_dia, ?) WHERE id = ?').bind(body.dia, member.id),
    touchGroup(db, group.id, today),
  ]);
  return { status: 200, body: { ok: true, dia: body.dia, hoje: today } };
}

/** Diz ou desfaz "Amém" para quem já leu hoje. */
async function sayAmen(db, body, now) {
  expectBody(body, ['grupo', 'membro', 'chave', 'para', 'desfazer']);
  const { group, member } = await authenticate(db, body);
  if (!isEntityId(body.para) || body.para === member.id) INVALID();
  if (body.desfazer !== undefined && typeof body.desfazer !== 'boolean') INVALID();
  const today = dateInZone(now, group.fuso);
  const target = await db.prepare(
    `SELECT 1 AS ok FROM membros m
      WHERE m.id = ? AND m.grupo = ?
        AND EXISTS (SELECT 1 FROM leituras l WHERE l.grupo = m.grupo AND l.membro = m.id AND l.data = ?)`,
  ).bind(body.para, group.id, today).first();
  if (!target) fail(409, 'sem-leitura', 'Dá para dizer Amém só para quem já leu hoje.');
  const change = body.desfazer
    ? db.prepare('DELETE FROM amens WHERE grupo = ? AND data = ? AND de = ? AND para = ?').bind(group.id, today, member.id, body.para)
    : db.prepare('INSERT OR IGNORE INTO amens (grupo, data, de, para, em) VALUES (?, ?, ?, ?, ?)')
      .bind(group.id, today, member.id, body.para, new Date(now).toISOString());
  const [, count] = await db.batch([
    change,
    db.prepare('SELECT COUNT(*) AS total FROM amens WHERE grupo = ? AND data = ? AND para = ?').bind(group.id, today, body.para),
  ]);
  return { status: 200, body: { ok: true, para: body.para, total: count.results[0]?.total ?? 0, seu: !body.desfazer } };
}

/** Troca o próprio apelido. */
async function renameMember(db, body) {
  expectBody(body, ['grupo', 'membro', 'chave', 'apelido']);
  const { member } = await authenticate(db, body);
  const nickname = validateNickname(body.apelido);
  if (!nickname.ok) fail(400, 'apelido', nickname.error);
  try {
    await db.prepare('UPDATE membros SET apelido = ?, apelido_busca = ? WHERE id = ?')
      .bind(nickname.value, nicknameKey(nickname.value), member.id).run();
  } catch (error) {
    if (isUniqueError(error)) fail(409, 'apelido-em-uso', 'Já tem alguém com esse apelido no grupo. Escolha outro.');
    throw error;
  }
  return { status: 200, body: { ok: true, apelido: nickname.value } };
}

/** Abre ou fecha o convite (só quem criou). */
async function setInvites(db, body) {
  expectBody(body, ['grupo', 'membro', 'chave', 'aberto']);
  const { group, member } = await authenticate(db, body);
  requireOwner(group, member);
  if (typeof body.aberto !== 'boolean') INVALID();
  await db.prepare('UPDATE grupos SET aberto = ? WHERE id = ?').bind(body.aberto ? 1 : 0, group.id).run();
  return { status: 200, body: { ok: true, aberto: body.aberto } };
}

/**
 * Comandos que apagam um membro e tudo dele no grupo.
 * @param {object} db Banco.
 * @param {string} groupId Grupo.
 * @param {string} memberId Membro.
 * @returns {object[]} Comandos para o batch.
 */
function deleteMemberStatements(db, groupId, memberId) {
  return [
    db.prepare('DELETE FROM amens WHERE grupo = ? AND (de = ? OR para = ?)').bind(groupId, memberId, memberId),
    db.prepare('DELETE FROM leituras WHERE grupo = ? AND membro = ?').bind(groupId, memberId),
    db.prepare('DELETE FROM membros WHERE id = ? AND grupo = ?').bind(memberId, groupId),
  ];
}

/** Tira alguém do grupo (só quem criou; não vale tirar a si mesmo: para isso existe "sair"). */
async function removeMember(db, body) {
  expectBody(body, ['grupo', 'membro', 'chave', 'alvo']);
  const { group, member } = await authenticate(db, body);
  requireOwner(group, member);
  if (!isEntityId(body.alvo) || body.alvo === member.id) INVALID();
  const target = await db.prepare('SELECT id FROM membros WHERE id = ? AND grupo = ?').bind(body.alvo, group.id).first();
  if (!target) fail(404, 'nao-encontrado', 'Essa pessoa já não está no grupo.');
  await db.batch(deleteMemberStatements(db, group.id, body.alvo));
  return { status: 200, body: { ok: true } };
}

/** Sai do grupo. Quem criou passa o grupo para quem entrou primeiro; o último a sair apaga o grupo. */
async function leaveGroup(db, body) {
  expectBody(body, ['grupo', 'membro', 'chave']);
  const { group, member } = await authenticate(db, body);
  const heir = await db.prepare('SELECT id FROM membros WHERE grupo = ? AND id <> ? ORDER BY entrou LIMIT 1')
    .bind(group.id, member.id).first();
  if (!heir) {
    await db.batch([
      db.prepare('DELETE FROM amens WHERE grupo = ?').bind(group.id),
      db.prepare('DELETE FROM leituras WHERE grupo = ?').bind(group.id),
      db.prepare('DELETE FROM membros WHERE grupo = ?').bind(group.id),
      db.prepare('DELETE FROM grupos WHERE id = ?').bind(group.id),
    ]);
    return { status: 200, body: { ok: true, grupoApagado: true } };
  }
  const statements = deleteMemberStatements(db, group.id, member.id);
  if (group.dono === member.id) statements.push(db.prepare('UPDATE grupos SET dono = ? WHERE id = ?').bind(heir.id, group.id));
  await db.batch(statements);
  return { status: 200, body: { ok: true, grupoApagado: false } };
}

/** Próximo plano do grupo (só quem criou; antes do começo ou depois do fim do plano atual). */
async function nextPlan(db, body, now) {
  expectBody(body, ['grupo', 'membro', 'chave', 'plano', 'titulo', 'dias', 'inicio']);
  const { group, member } = await authenticate(db, body);
  requireOwner(group, member);
  const today = dateInZone(now, group.fuso);
  if (groupPhase(group, today) === 'lendo') fail(409, 'plano-em-andamento', 'O grupo ainda está no meio do plano. Dá para trocar quando ele terminar.');
  const plan = readPlanFields(body, today);
  await db.batch([
    db.prepare('UPDATE grupos SET plano = ?, titulo = ?, dias = ?, inicio = ?, rodada = rodada + 1, ativo = ? WHERE id = ?')
      .bind(plan.plano, plan.titulo, plan.dias, plan.inicio, today, group.id),
    db.prepare('UPDATE membros SET ultimo_dia = 0 WHERE grupo = ?').bind(group.id),
  ]);
  const updated = { ...group, ...plan, rodada: group.rodada + 1 };
  return { status: 200, body: { grupo: publicGroup(updated, member.id, today) } };
}

/** Resumo curto para a notificação: quem já leu hoje. */
async function groupSummary(db, body, now) {
  expectBody(body, ['grupo', 'membro', 'chave']);
  const { group, member } = await authenticate(db, body);
  const today = dateInZone(now, group.fuso);
  const [members, readings] = await db.batch([
    db.prepare('SELECT id, apelido FROM membros WHERE grupo = ? ORDER BY entrou').bind(group.id),
    db.prepare('SELECT DISTINCT membro FROM leituras WHERE grupo = ? AND data = ? AND rodada = ?').bind(group.id, today, group.rodada),
  ]);
  const readers = new Set(readings.results.map((row) => row.membro));
  return {
    status: 200,
    body: {
      nome: group.nome,
      plano: group.plano,
      rodada: group.rodada,
      dia: groupDay(group.inicio, today),
      dias: group.dias,
      fase: groupPhase(group, today),
      total: members.results.length,
      voceLeu: readers.has(member.id),
      leramHoje: members.results.filter((row) => row.id !== member.id && readers.has(row.id)).map((row) => row.apelido),
    },
  };
}

const HANDLERS = {
  '/grupos/criar': createGroup,
  '/grupos/convite': showInvite,
  '/grupos/entrar': joinGroup,
  '/grupos/ver': viewGroup,
  '/grupos/ler': markReading,
  '/grupos/amem': sayAmen,
  '/grupos/apelido': renameMember,
  '/grupos/convites': setInvites,
  '/grupos/remover': removeMember,
  '/grupos/sair': leaveGroup,
  '/grupos/plano': nextPlan,
  '/grupos/resumo': groupSummary,
};

/**
 * Atende uma rota de grupo. Erros esperados viram {status, body: {error, motivo}}.
 * @param {string} path Rota (de GROUP_ROUTES).
 * @param {unknown} body Corpo JSON já lido.
 * @param {object} env Variáveis do Worker (env.GRUPOS = banco D1).
 * @param {number} [now] Agora (trocável nos testes).
 * @returns {Promise<{status: number, body: object}>} Resposta.
 */
export async function handleGroupRequest(path, body, env, now = Date.now()) {
  const handler = HANDLERS[path];
  if (!handler) return { status: 404, body: { error: 'Não encontrado.', motivo: 'nao-encontrado' } };
  if (!env.GRUPOS) {
    return { status: 503, body: { error: 'Os grupos de leitura ainda não foram ligados neste servidor.', motivo: 'indisponivel' } };
  }
  try {
    return await handler(env.GRUPOS, body, now);
  } catch (error) {
    if (error instanceof GroupError) return { status: error.status, body: { error: error.message, motivo: error.reason } };
    // Limite diário do plano gratuito do D1: avisa sem assustar (volta à meia-noite UTC).
    if (/limit|exceeded/i.test(String(error?.message))) {
      return { status: 503, body: { error: 'O grupo atingiu o limite de uso de hoje do servidor. Tente de novo mais tarde.', motivo: 'limite' } };
    }
    throw error;
  }
}

/**
 * Situação dos grupos para a página de conferência do Worker: "ok", "ausente" (sem banco ligado)
 * ou "sem-tabelas" (banco ligado, mas a migração ainda não foi aplicada).
 * @param {object} env Variáveis.
 * @returns {Promise<'ok'|'ausente'|'sem-tabelas'>} Situação.
 */
export async function groupsHealth(env) {
  if (!env.GRUPOS) return 'ausente';
  try {
    await env.GRUPOS.prepare('SELECT COUNT(*) AS total FROM grupos').first();
    return 'ok';
  } catch {
    return 'sem-tabelas';
  }
}

/**
 * A limpeza roda uma vez por dia, na rodada das 06:00 UTC (03:00 em Brasília).
 * @param {number} scheduledTime Horário da rodada.
 * @returns {boolean} true na rodada da limpeza.
 */
export function isCleanupSlot(scheduledTime) {
  const date = new Date(scheduledTime);
  return date.getUTCHours() === 6 && date.getUTCMinutes() < 30;
}

/**
 * Limpeza diária: apaga grupos parados há 90 dias (com membros, leituras e "Amém") e os "Amém"
 * com mais de 30 dias. Um só pedido ao banco (batch).
 * @param {object} db Banco D1.
 * @param {number} now Agora.
 * @returns {Promise<{grupos: number, amens: number}>} Quantos registros saíram.
 */
export async function runGroupCleanup(db, now) {
  const today = new Date(now).toISOString().slice(0, 10);
  const idle = addDaysKey(today, -GROUP_IDLE_DAYS);
  const amenLimit = addDaysKey(today, -AMEN_KEEP_DAYS);
  const stale = 'SELECT id FROM grupos WHERE ativo < ?';
  const results = await db.batch([
    db.prepare('DELETE FROM amens WHERE data < ?').bind(amenLimit),
    db.prepare(`DELETE FROM amens WHERE grupo IN (${stale})`).bind(idle),
    db.prepare(`DELETE FROM leituras WHERE grupo IN (${stale})`).bind(idle),
    db.prepare(`DELETE FROM membros WHERE grupo IN (${stale})`).bind(idle),
    db.prepare('DELETE FROM grupos WHERE ativo < ?').bind(idle),
  ]);
  return { grupos: results[4]?.meta?.changes ?? 0, amens: (results[0]?.meta?.changes ?? 0) + (results[1]?.meta?.changes ?? 0) };
}
