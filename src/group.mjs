// Grupo de leitura no app: o que fica guardado no aparelho e como a tela lê a resposta do servidor.
// Só regras puras (sem tela, rede ou armazenamento): os testes rodam no Node.
// As regras comuns com o servidor (apelido, convite, dia do grupo) ficam em src/group-rules.mjs.
//
// O que o aparelho guarda (IndexedDB "estado"/"grupo" e cópia no localStorage):
//   servidor: endereço do Worker (o service worker usa para o resumo da notificação);
//   grupo: id, código do convite, nome, plano, título, dias, começo, fuso, rodada, se você criou;
//   membro: seu id, sua chave secreta e seu apelido;
//   pendentes: dias lidos ainda não enviados (sem internet);
//   vistos: "Amém" recebidos que já foram avisados hoje;
//   visao: a última tela do grupo vinda do servidor (para mostrar sem internet);
//   alinhado: a rodada do grupo para a qual o plano deste aparelho já foi preparado
//     (quando o grupo começa outro plano, a tela oferece "Começar junto").

import {
  addDaysKey,
  daysBetweenKeys,
  isDateKey,
  isEntityId,
  isInviteCode,
  isMemberKey,
  isPlanId,
  joinNames,
} from './group-rules.mjs';

/** Versão do que fica guardado. */
export const GROUP_STATE_VERSION = 1;
/** Chave do IndexedDB (mesmo banco e tabela dos planos; o sw.js lê daqui). */
export const GROUP_STATE_KEY = 'grupo';
/** Cópia no localStorage. */
export const GROUP_STORAGE_KEY = 'biblia-viva:grupo-v1';
/** Dias lidos esperando internet: no máximo este tanto (um plano de 1 ano sem internet não cabe, e tudo bem). */
const MAX_PENDING = 60;
/** Tons das bolinhas com a inicial de cada pessoa (classes CSS .group-avatar.is-tone-0 a 5). */
export const GROUP_AVATAR_TONES = 6;

/**
 * Estado vazio (sem grupo).
 * @returns {object} Estado.
 */
export function emptyGroupState() {
  return { version: GROUP_STATE_VERSION, servidor: '', grupo: null, membro: null, pendentes: [], vistos: { data: null, ids: [] }, visao: null, visaoEm: null, alinhado: 0, updatedAt: null };
}

/**
 * Confere o grupo guardado (formato de publicGroup do servidor, sem os campos do dia).
 * @param {unknown} raw Grupo.
 * @returns {object|null} Grupo conferido.
 */
function normalizeGroupInfo(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (!isEntityId(raw.id) || !isInviteCode(raw.codigo) || !isPlanId(raw.plano) || !isDateKey(raw.inicio)) return null;
  if (typeof raw.nome !== 'string' || !raw.nome || typeof raw.titulo !== 'string' || typeof raw.fuso !== 'string') return null;
  if (!Number.isInteger(raw.dias) || raw.dias < 1 || !Number.isInteger(raw.rodada) || raw.rodada < 1) return null;
  return {
    id: raw.id,
    codigo: raw.codigo,
    nome: raw.nome.slice(0, 60),
    plano: raw.plano,
    titulo: raw.titulo.slice(0, 80),
    dias: raw.dias,
    inicio: raw.inicio,
    fuso: raw.fuso.slice(0, 64),
    rodada: raw.rodada,
    aberto: raw.aberto !== false,
    dono: raw.dono === true,
  };
}

/**
 * Confere tudo o que veio do armazenamento. Qualquer peça estranha vira "sem grupo"
 * (melhor do que mandar ao servidor algo quebrado).
 * @param {unknown} raw Estado guardado.
 * @returns {object} Estado conferido.
 */
export function normalizeGroupState(raw) {
  const state = emptyGroupState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return state;
  const grupo = normalizeGroupInfo(raw.grupo);
  const membro = raw.membro && typeof raw.membro === 'object' ? raw.membro : null;
  const validMember = membro && isEntityId(membro.id) && isMemberKey(membro.chave) && typeof membro.apelido === 'string';
  if (!grupo || !validMember) return { ...state, updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : null };
  state.servidor = typeof raw.servidor === 'string' ? raw.servidor.slice(0, 300) : '';
  state.grupo = grupo;
  state.membro = { id: membro.id, chave: membro.chave, apelido: membro.apelido.slice(0, 40) };
  state.pendentes = (Array.isArray(raw.pendentes) ? raw.pendentes : [])
    .filter((item) => item && Number.isInteger(item.dia) && item.dia >= 1 && Number.isInteger(item.rodada))
    .map((item) => ({ rodada: item.rodada, dia: item.dia }))
    .slice(-MAX_PENDING);
  const vistos = raw.vistos && typeof raw.vistos === 'object' ? raw.vistos : {};
  state.vistos = {
    data: isDateKey(vistos.data) ? vistos.data : null,
    ids: Array.isArray(vistos.ids) ? vistos.ids.filter(isEntityId).slice(0, 40) : [],
  };
  // A última tela do grupo só vale se for deste grupo.
  state.visao = raw.visao && typeof raw.visao === 'object' && raw.visao.grupo?.id === grupo.id ? raw.visao : null;
  state.visaoEm = state.visao && typeof raw.visaoEm === 'string' ? raw.visaoEm : null;
  state.alinhado = Number.isInteger(raw.alinhado) && raw.alinhado >= 0 ? raw.alinhado : 0;
  state.updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : null;
  return state;
}

/**
 * Troca os dados do grupo (resposta de /grupos/plano, por exemplo), mantendo o resto.
 * @param {object} state Estado.
 * @param {object} grupo Grupo vindo do servidor.
 * @returns {object} Estado novo (o mesmo, se o grupo veio estranho).
 */
export function withGroupInfo(state, grupo) {
  const info = normalizeGroupInfo(grupo);
  if (!isInGroup(state) || !info || info.id !== state.grupo.id) return state;
  return { ...state, grupo: info };
}

/**
 * O grupo está num plano (ou rodada) que este aparelho ainda não preparou?
 * @param {object} state Estado.
 * @returns {boolean} true quando a tela deve oferecer "Começar junto".
 */
export function needsPlanSync(state) {
  return isInGroup(state) && state.alinhado < state.grupo.rodada;
}

/**
 * Cópia para o backup: só o que serve para voltar ao grupo em outro aparelho (sem a tela guardada).
 * @param {object} state Estado.
 * @returns {object|null} Grupo para o backup, ou null sem grupo.
 */
export function groupBackup(state) {
  if (!isInGroup(state)) return null;
  return { version: GROUP_STATE_VERSION, servidor: state.servidor, grupo: state.grupo, membro: state.membro, alinhado: state.alinhado };
}

/**
 * Está num grupo?
 * @param {object} state Estado.
 * @returns {boolean} true se há grupo e membro.
 */
export function isInGroup(state) {
  return Boolean(state?.grupo && state?.membro);
}

/**
 * Credenciais para as rotas do servidor que pedem acesso.
 * @param {object} state Estado.
 * @returns {{grupo: string, membro: string, chave: string}} Credenciais.
 */
export function groupCredentials(state) {
  return { grupo: state.grupo.id, membro: state.membro.id, chave: state.membro.chave };
}

/**
 * Estado depois de criar ou entrar (resposta de /grupos/criar ou /grupos/entrar).
 * @param {string} server Endereço do Worker.
 * @param {{grupo: object, membro: object}} response Resposta.
 * @returns {object} Estado novo.
 */
export function joinedGroupState(server, response) {
  return normalizeGroupState({ ...emptyGroupState(), servidor: server, grupo: response.grupo, membro: response.membro });
}

/**
 * Atualiza o estado com a tela do grupo (/grupos/ver): nome, plano, rodada, se você é quem cuida do grupo...
 * @param {object} state Estado.
 * @param {object} view Resposta de /grupos/ver.
 * @param {string} at Quando chegou (ISO).
 * @returns {object} Estado novo.
 */
export function applyGroupView(state, view, at) {
  const grupo = normalizeGroupInfo(view?.grupo);
  if (!isInGroup(state) || !grupo || grupo.id !== state.grupo.id) return state;
  const me = Array.isArray(view.membros) ? view.membros.find((member) => member.voce) : null;
  return {
    ...state,
    grupo,
    membro: me ? { ...state.membro, apelido: me.apelido } : state.membro,
    visao: view,
    visaoEm: at,
  };
}

/**
 * Guarda um dia lido para mandar ao grupo (agora ou quando a internet voltar).
 * @param {object} state Estado.
 * @param {number} day Dia do plano.
 * @returns {object} Estado novo.
 */
export function queueGroupReading(state, day) {
  if (!isInGroup(state) || !Number.isInteger(day) || day < 1) return state;
  const item = { rodada: state.grupo.rodada, dia: day };
  if (state.pendentes.some((pending) => pending.rodada === item.rodada && pending.dia === item.dia)) return state;
  return { ...state, pendentes: [...state.pendentes, item].slice(-MAX_PENDING) };
}

/**
 * Tira da fila os dias já enviados (ou que não valem mais, de outra rodada).
 * @param {object} state Estado.
 * @param {Array<{rodada: number, dia: number}>} done Enviados.
 * @returns {object} Estado novo.
 */
export function dropGroupReadings(state, done) {
  const key = (item) => `${item.rodada}:${item.dia}`;
  const sent = new Set(done.map(key));
  return { ...state, pendentes: state.pendentes.filter((item) => !sent.has(key(item))) };
}

/**
 * Inicial do apelido para a bolinha (a primeira letra, em maiúscula).
 * @param {string} nickname Apelido.
 * @returns {string} Inicial.
 */
export function avatarInitial(nickname) {
  const letter = Array.from(String(nickname ?? '').trim()).find((char) => /\p{L}|\p{N}/u.test(char));
  return (letter ?? '?').toLocaleUpperCase('pt-BR');
}

/**
 * Tom da bolinha de uma pessoa: sempre o mesmo para o mesmo membro.
 * @param {string} id Membro.
 * @returns {number} Tom de 0 a GROUP_AVATAR_TONES - 1.
 */
export function avatarTone(id) {
  let hash = 0;
  for (const char of String(id)) hash = (hash * 31 + char.charCodeAt(0)) % 9973;
  return hash % GROUP_AVATAR_TONES;
}

/**
 * Quantos leram hoje e o texto curto ("3 de 5 já leram hoje").
 * @param {object} view Tela do grupo.
 * @returns {{read: number, total: number, text: string}} Resumo.
 */
export function groupTodaySummary(view) {
  const members = Array.isArray(view?.membros) ? view.membros : [];
  const read = members.filter((member) => member.hoje).length;
  const total = members.length;
  const text = read === 0 ? 'Ninguém leu ainda hoje'
    : read === total ? (total === 1 ? 'Você já leu hoje' : `Todos os ${total} já leram hoje`)
      : `${read} de ${total} já ${read === 1 ? 'leu' : 'leram'} hoje`;
  return { read, total, text };
}

/**
 * Linhas da lista "Hoje no grupo": quem leu hoje primeiro (pela hora), depois quem ainda não leu,
 * e você por último se ainda não leu. Ninguém aparece como atrasado.
 * @param {object} view Tela do grupo (/grupos/ver).
 * @param {(iso: string) => string} formatTime Hora local ("7:12").
 * @returns {Array<object>} Linhas para desenhar.
 */
export function groupMemberRows(view, formatTime) {
  const group = view.grupo;
  const amens = view.amens ?? {};
  const mine = new Set(view.meusAmens ?? []);
  const rows = (view.membros ?? []).map((member, order) => {
    let status;
    if (group.fase === 'antes') status = member.dono ? 'Criou o grupo' : 'Está no grupo';
    else if (group.fase === 'terminado') status = `Leu ${member.ultimoDia} de ${group.dias} dias`;
    else if (member.hoje) status = member.hoje.dia === group.dia ? `Leu às ${formatTime(member.hoje.em)}` : `Leu o Dia ${member.hoje.dia} hoje`;
    else status = member.voce ? 'A leitura de hoje está esperando' : 'Ainda não leu hoje';
    return {
      id: member.id,
      apelido: member.apelido,
      initial: avatarInitial(member.apelido),
      tone: avatarTone(member.id),
      self: member.voce === true,
      owner: member.dono === true,
      read: Boolean(member.hoje),
      status,
      // "Amém" só para quem já leu hoje, e não para si mesmo.
      canAmen: Boolean(member.hoje) && !member.voce && group.fase === 'lendo',
      amenCount: amens[member.id] ?? 0,
      amenMine: mine.has(member.id),
      order,
      at: member.hoje?.em ?? '',
    };
  });
  return rows.sort((a, b) => {
    const rank = (row) => (row.read ? 0 : row.self ? 2 : 1);
    return rank(a) - rank(b) || (a.read && b.read ? a.at.localeCompare(b.at) : a.order - b.order);
  });
}

/**
 * Quem disse "Amém" pela sua leitura hoje e ainda não foi avisado.
 * @param {object} state Estado.
 * @param {object} view Tela do grupo.
 * @returns {{ids: string[], names: string[]}} Novos.
 */
export function unseenAmens(state, view) {
  const today = view?.grupo?.hoje;
  const seen = state.vistos.data === today ? new Set(state.vistos.ids) : new Set();
  const names = new Map((view?.membros ?? []).map((member) => [member.id, member.apelido]));
  const ids = (view?.recebidos ?? []).filter((id) => !seen.has(id) && names.has(id));
  return { ids, names: ids.map((id) => names.get(id)) };
}

/**
 * Marca os "Amém" de hoje como avisados.
 * @param {object} state Estado.
 * @param {string} today Data do grupo.
 * @param {string[]} ids Quem disse.
 * @returns {object} Estado novo.
 */
export function markAmensSeen(state, today, ids) {
  const previous = state.vistos.data === today ? state.vistos.ids : [];
  return { ...state, vistos: { data: today, ids: [...new Set([...previous, ...ids])].slice(0, 40) } };
}

/**
 * Aviso dos "Amém" recebidos ("Bia e Dona Lúcia disseram Amém pela sua leitura").
 * @param {string[]} names Apelidos.
 * @returns {string} Texto.
 */
export function amenMessage(names) {
  return `${joinNames(names)} ${names.length === 1 ? 'disse' : 'disseram'} Amém pela sua leitura`;
}

/**
 * Opções de começo do grupo: hoje, amanhã e a próxima segunda-feira (sem repetir datas).
 * @param {string} today Hoje.
 * @returns {Array<{id: string, label: string, date: string}>} Opções.
 */
export function groupStartChoices(today) {
  const [year, month, day] = today.split('-').map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  // Próxima segunda: nunca hoje nem amanhã (aí vira a da semana seguinte).
  let ahead = (8 - weekday) % 7 || 7;
  if (ahead === 1) ahead = 8;
  return [
    { id: 'hoje', label: 'Hoje', date: today },
    { id: 'amanha', label: 'Amanhã', date: addDaysKey(today, 1) },
    { id: 'segunda', label: 'Segunda', date: addDaysKey(today, ahead) },
  ];
}

/**
 * "hoje", "amanhã" ou a data por extenso (formatada por quem chama).
 * @param {string} start Começo.
 * @param {string} today Hoje.
 * @param {(key: string) => string} formatDate Data por extenso.
 * @returns {string} Texto.
 */
export function startLabel(start, today, formatDate) {
  const days = daysBetweenKeys(today, start);
  if (days === 0) return 'hoje';
  if (days === 1) return 'amanhã';
  return formatDate(start);
}

/**
 * Mensagem do convite pelo WhatsApp.
 * @param {{nome: string, titulo: string, dias: number, minutos: number, quando: string, link: string}} info Dados.
 * @returns {string} Mensagem.
 */
export function groupInviteMessage({ nome, titulo, dias, minutos, quando, link }) {
  const start = quando === 'hoje' ? ', a partir de hoje'
    : quando === 'amanhã' ? ', a partir de amanhã'
      : quando ? `, a partir de ${quando}` : '';
  return `Vamos ler ${titulo} juntos no grupo ${nome}? São ${dias} dias, uns ${minutos} minutos por dia${start}. Entre aqui: ${link}`;
}

/**
 * Linha do grupo na notificação do dia ("Bia e Ana já leram hoje."), ou '' quando não acrescenta nada.
 * Regra repetida em sw.js (groupLineFor); há teste comparando as duas.
 * @param {{leramHoje: string[], voceLeu: boolean, fase: string}} summary Resposta de /grupos/resumo.
 * @returns {string} Linha.
 */
export function groupNotificationLine(summary) {
  if (!summary || summary.fase !== 'lendo' || summary.voceLeu || !Array.isArray(summary.leramHoje) || !summary.leramHoje.length) return '';
  return `${joinNames(summary.leramHoje)} já ${summary.leramHoje.length === 1 ? 'leu' : 'leram'} hoje.`;
}
