// Grupo de leitura: regras puras usadas pelos DOIS lados, o app (src/) e o servidor
// (notificacoes/src/groups.mjs importa este arquivo). Assim apelido, nome do grupo, código
// do convite e o "dia do grupo" seguem a mesma regra no celular e na Cloudflare.
// Sem tela, sem rede e sem armazenamento: dá para testar tudo no Node.

/** Máximo de pessoas num grupo. */
export const GROUP_MAX_MEMBERS = 30;
/** Tamanho máximo do apelido (em letras). */
export const NICKNAME_MAX = 20;
/** Tamanho mínimo e máximo do nome do grupo (em letras). */
export const GROUP_NAME_MIN = 2;
export const GROUP_NAME_MAX = 40;
/** Letras do código do convite: sem 0/O, 1/I/L, para ninguém confundir ao digitar. */
export const INVITE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
/** Tamanho do código do convite (31^8: mais de 850 bilhões de combinações). */
export const INVITE_LENGTH = 8;
/** Grupo sem nenhuma leitura nem visita por este tempo é apagado pelo servidor. */
export const GROUP_IDLE_DAYS = 90;
/** Até quantos dias à frente o grupo pode marcar o começo. */
export const GROUP_START_MAX_AHEAD = 30;
/** Quantos dias aparecem em "Os dias até aqui". */
export const GROUP_HISTORY_DAYS = 7;

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const BASE64URL_ID = /^[A-Za-z0-9_-]{16}$/;
const BASE64URL_KEY = /^[A-Za-z0-9_-]{43}$/;
const PLAN_ID = /^[a-z0-9][a-z0-9-]{0,39}$/;
// Caracteres invisíveis e de controle (inclusive os que invertem a direção do texto).
const INVISIBLE = /[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g;

/**
 * Limpa um texto digitado: tira caracteres invisíveis, junta espaços e corta as pontas.
 * @param {unknown} value Texto.
 * @returns {string} Texto limpo.
 */
export function cleanText(value) {
  return String(value ?? '').normalize('NFC').replace(INVISIBLE, '').replace(/\s+/g, ' ').trim();
}

/**
 * Quantas letras um texto tem (emoji e acentos contam como uma).
 * @param {string} text Texto.
 * @returns {number} Quantidade.
 */
function letterCount(text) {
  return Array.from(text).length;
}

/**
 * Coisas que não podem aparecer num apelido nem no nome do grupo: links, e-mails e telefones.
 * Os nomes ficam visíveis para o grupo inteiro e para quem recebe o convite.
 * @param {string} text Texto limpo.
 * @returns {string|null} Motivo, ou null se está tudo certo.
 */
function contactProblem(text) {
  if (/https?:|www\.|\.(com|net|org|br|me|ly|io)\b/i.test(text)) return 'Sem links, por favor.';
  if (text.includes('@')) return 'Sem e-mail ou @, por favor.';
  if ((text.match(/\d/g) ?? []).length > 6) return 'Sem números de telefone, por favor.';
  return null;
}

/**
 * Confere o apelido: de 1 a 20 letras, com pelo menos uma letra, sem links nem contatos.
 * @param {unknown} value Apelido digitado.
 * @returns {{ok: true, value: string}|{ok: false, error: string}} Resultado.
 */
export function validateNickname(value) {
  const text = cleanText(value);
  if (!text) return { ok: false, error: 'Escreva um apelido.' };
  if (letterCount(text) > NICKNAME_MAX) return { ok: false, error: `O apelido pode ter até ${NICKNAME_MAX} letras.` };
  if (!/^[\p{L}\p{M}\p{N} .'’-]+$/u.test(text)) return { ok: false, error: 'Use só letras, números, espaço, ponto, hífen ou apóstrofo.' };
  if (!/\p{L}/u.test(text)) return { ok: false, error: 'O apelido precisa ter pelo menos uma letra.' };
  const problem = contactProblem(text);
  return problem ? { ok: false, error: problem } : { ok: true, value: text };
}

/**
 * Confere o nome do grupo: de 2 a 40 letras, com pelo menos uma letra, sem links nem contatos.
 * @param {unknown} value Nome digitado.
 * @returns {{ok: true, value: string}|{ok: false, error: string}} Resultado.
 */
export function validateGroupName(value) {
  const text = cleanText(value);
  if (letterCount(text) < GROUP_NAME_MIN) return { ok: false, error: 'Dê um nome ao grupo.' };
  if (letterCount(text) > GROUP_NAME_MAX) return { ok: false, error: `O nome pode ter até ${GROUP_NAME_MAX} letras.` };
  if (!/^[\p{L}\p{M}\p{N} .,'’()&!?:ºª°-]+$/u.test(text)) return { ok: false, error: 'Use letras, números e pontuação simples no nome.' };
  if (!/\p{L}/u.test(text)) return { ok: false, error: 'O nome precisa ter pelo menos uma letra.' };
  const problem = contactProblem(text);
  return problem ? { ok: false, error: problem } : { ok: true, value: text };
}

/**
 * Apelido para comparar (dois membros não podem ter o mesmo, nem com maiúsculas diferentes).
 * @param {string} nickname Apelido já validado.
 * @returns {string} Forma de comparação.
 */
export function nicknameKey(nickname) {
  return cleanText(nickname).toLocaleLowerCase('pt-BR');
}

/**
 * Código do convite como a pessoa digitou ou colou (minúsculas, espaços e hífens são aceitos).
 * @param {unknown} value Texto.
 * @returns {string} Código em maiúsculas, sem espaços nem hífens.
 */
export function normalizeInviteCode(value) {
  return String(value ?? '').toUpperCase().replace(/[\s-]/g, '');
}

/**
 * É um código de convite válido?
 * @param {unknown} value Código já normalizado.
 * @returns {boolean} true se tem 8 letras do alfabeto do convite.
 */
export function isInviteCode(value) {
  return typeof value === 'string' && value.length === INVITE_LENGTH
    && [...value].every((letter) => INVITE_ALPHABET.includes(letter));
}

/**
 * Identificador de grupo ou de membro: 16 caracteres base64url (12 bytes aleatórios).
 * @param {unknown} value Identificador.
 * @returns {boolean} true se tem o formato.
 */
export function isEntityId(value) {
  return typeof value === 'string' && BASE64URL_ID.test(value);
}

/**
 * Chave secreta de um membro: 43 caracteres base64url (32 bytes aleatórios).
 * @param {unknown} value Chave.
 * @returns {boolean} true se tem o formato.
 */
export function isMemberKey(value) {
  return typeof value === 'string' && BASE64URL_KEY.test(value);
}

/**
 * Identificador de plano (o mesmo de data/planos.json).
 * @param {unknown} value Identificador.
 * @returns {boolean} true se tem o formato.
 */
export function isPlanId(value) {
  return typeof value === 'string' && PLAN_ID.test(value);
}

/**
 * Data AAAA-MM-DD que existe no calendário.
 * @param {unknown} value Data.
 * @returns {boolean} true se é válida.
 */
export function isDateKey(value) {
  if (typeof value !== 'string' || !DATE.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/**
 * Dias de uma data a outra (as duas AAAA-MM-DD).
 * @param {string} from Data inicial.
 * @param {string} to Data final.
 * @returns {number} Diferença em dias (negativa se "to" vem antes).
 */
export function daysBetweenKeys(from, to) {
  const toUtc = (key) => {
    const [year, month, day] = key.split('-').map(Number);
    return Date.UTC(year, month - 1, day);
  };
  return Math.round((toUtc(to) - toUtc(from)) / 86400000);
}

/**
 * Soma dias a uma data AAAA-MM-DD.
 * @param {string} key Data.
 * @param {number} amount Dias.
 * @returns {string} Nova data.
 */
export function addDaysKey(key, amount) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + amount)).toISOString().slice(0, 10);
}

/**
 * Data de um instante num fuso horário (o "hoje" do grupo é o do fuso de quem criou).
 * @param {number} instant Milissegundos (Date.now()).
 * @param {string} timeZone Fuso IANA (America/Sao_Paulo).
 * @returns {string} Data AAAA-MM-DD.
 */
export function dateInZone(instant, timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(new Date(instant));
  const value = (type) => parts.find((part) => part.type === type)?.value;
  return `${value('year')}-${value('month')}-${value('day')}`;
}

/**
 * Em que dia do plano o grupo está: 1 no dia do começo, 2 no dia seguinte...
 * Antes do começo dá zero ou menos; depois do fim, mais que o total de dias.
 * @param {string} start Começo do grupo (AAAA-MM-DD).
 * @param {string} today Hoje no fuso do grupo.
 * @returns {number} Dia do grupo.
 */
export function groupDay(start, today) {
  return daysBetweenKeys(start, today) + 1;
}

/**
 * Fase do grupo: antes do começo, lendo o plano ou com o plano terminado.
 * @param {{inicio: string, dias: number}} group Grupo.
 * @param {string} today Hoje no fuso do grupo.
 * @returns {'antes'|'lendo'|'terminado'} Fase.
 */
export function groupPhase(group, today) {
  const day = groupDay(group.inicio, today);
  if (day < 1) return 'antes';
  return day > group.dias ? 'terminado' : 'lendo';
}

/**
 * Link do convite do grupo.
 * @param {string} base Endereço do app, sem parâmetros.
 * @param {string} code Código do convite.
 * @returns {string} Link.
 */
export function groupInviteLink(base, code) {
  return `${base}?grupo=${encodeURIComponent(code)}`;
}

/**
 * Código do convite no endereço (?grupo=K7P2M9QX), ou null.
 * @param {string} search location.search.
 * @returns {string|null} Código.
 */
export function parseGroupLink(search) {
  let raw = null;
  try {
    raw = new URLSearchParams(search).get('grupo');
  } catch {
    return null;
  }
  const code = normalizeInviteCode(raw);
  return isInviteCode(code) ? code : null;
}

/**
 * Junta nomes do jeito que se fala: "Ana", "Ana e Bia", "Ana, Bia e Lúcia", "Ana, Bia, Lúcia e mais 2".
 * @param {string[]} names Nomes.
 * @param {number} [max] Quantos nomes mostrar antes de "e mais N".
 * @returns {string} Texto.
 */
export function joinNames(names, max = 3) {
  const list = names.filter(Boolean);
  if (list.length <= 1) return list[0] ?? '';
  if (list.length <= max) return `${list.slice(0, -1).join(', ')} e ${list.at(-1)}`;
  return `${list.slice(0, max).join(', ')} e mais ${list.length - max}`;
}
