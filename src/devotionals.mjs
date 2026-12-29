/**
 * Devocionais: textos para ler com calma, com uma passagem da Bíblia, uma direção e uma oração.
 *
 * Aqui ficam só as regras, sem tela e sem armazenamento: o que já foi lido, o que está guardado, a direção
 * escolhida, o link, a mensagem para enviar e a ordem da leitura em voz alta. A tela é de src/app.mjs, e os
 * textos, as fotos e os versículos vêm prontos de data/devocionais.json (tools/gerar-devocionais.mjs).
 *
 * Nada aqui usa IA nem internet, e o que a pessoa escolheu ("O que você está vivendo?") não sai do aparelho
 * nem entra no aprendizado do "Seu momento de hoje".
 */
import { splitForSpeech, spokenVerseText } from './listen.mjs';

/** Arquivo com os devocionais. */
export const DEVOTIONALS_URL = './data/devocionais.json';
/** Chave do navegador com o andamento da pessoa. */
export const DEVOTIONALS_STORAGE_KEY = 'biblia-viva:devocionais';
/** Teto do que é guardado, para um dado estragado não crescer sem fim. */
const MAX_ENTRIES = 1000;

/** Endereço (id) de um devocional: letras minúsculas sem acento e hífen. */
const ID_PATTERN = /^[a-z]+(?:-[a-z]+)*$/;
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Diz se um valor pode ser o endereço de um devocional.
 * @param {unknown} value Valor.
 * @returns {boolean} true se pode.
 */
export function isDevotionalId(value) {
  return typeof value === 'string' && value.length <= 40 && ID_PATTERN.test(value);
}

/**
 * Caminho de uma foto do app.
 * @param {string} name Nome da foto (tools/fotos.mjs).
 * @param {'grande'|'mini'} [size] A de tela inteira ou a dos cartões, que vem na instalação.
 * @returns {string} Caminho a partir da página do app.
 */
export function photoPath(name, size = 'grande') {
  return `./assets/fotos/${size === 'mini' ? 'mini/' : ''}${name}.webp`;
}

/**
 * Confere o arquivo dos devocionais. Só passa o que dá para mostrar inteiro.
 * @param {unknown} data Conteúdo de data/devocionais.json.
 * @returns {{situations: Array<{id: string, name: string}>, photos: Record<string, object>, items: Array<object>}} Devocionais.
 */
export function readDevotionals(data) {
  const situations = Array.isArray(data?.situations) ? data.situations.filter((item) => item?.id && item?.name) : [];
  const items = Array.isArray(data?.items) ? data.items.filter((item) => isDevotionalId(item?.id)
    && situations.some(({ id }) => id === item.situation)
    && [item.passage, item.text, item.step, item.prayer].every((part) => Array.isArray(part) && part.length > 0)) : [];
  if (items.length === 0) throw new TypeError('O arquivo dos devocionais não traz nenhum texto.');
  return { situations, photos: data.photos ?? {}, items };
}

/* ---------- O que a pessoa leu, guardou e escolheu ---------- */

/**
 * Estado de quem ainda não abriu os devocionais.
 * @returns {{version: 1, updatedAt: string|null, opened: boolean, read: Record<string, string>, saved: string[], step: object|null}} Estado.
 */
export function emptyDevotionalState() {
  return { version: 1, updatedAt: null, opened: false, read: {}, saved: [], step: null };
}

/**
 * Aceita só um estado válido; o que vier estranho fica de fora.
 * - read: dia da última leitura de cada devocional;
 * - saved: guardados, do mais novo para o mais antigo;
 * - step: a direção que está na página "Hoje" (com o texto, para aparecer sem abrir o arquivo).
 * @param {unknown} raw Valor lido do navegador ou de um backup.
 * @returns {ReturnType<typeof emptyDevotionalState>} Estado seguro.
 */
export function normalizeDevotionals(raw) {
  const state = emptyDevotionalState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return state;
  if (typeof raw.updatedAt === 'string' && Number.isFinite(Date.parse(raw.updatedAt))) state.updatedAt = raw.updatedAt;
  state.opened = raw.opened === true;
  if (raw.read && typeof raw.read === 'object' && !Array.isArray(raw.read)) {
    state.read = Object.fromEntries(Object.entries(raw.read)
      .filter(([id, day]) => isDevotionalId(id) && DAY_PATTERN.test(String(day)))
      .slice(0, MAX_ENTRIES));
  }
  if (Array.isArray(raw.saved)) state.saved = [...new Set(raw.saved.filter(isDevotionalId))].slice(0, MAX_ENTRIES);
  const { step } = raw;
  if (step && isDevotionalId(step.id) && DAY_PATTERN.test(String(step.day))
      && [step.title, step.text].every((text) => typeof text === 'string' && text.trim() && text.length <= 120)) {
    state.step = { id: step.id, title: step.title, text: step.text, day: step.day };
  }
  return state;
}

/** Devolve o estado mudado, com a hora da mudança (serve para juntar dois aparelhos). */
const change = (state, fields, now) => ({ ...state, ...fields, updatedAt: now.toISOString() });

/** A pessoa abriu a página dos devocionais: o aviso "Novo" sai da página "Hoje". */
export function openDevotionals(state, now = new Date()) {
  return state.opened ? state : change(state, { opened: true }, now);
}

/** Leitura terminada ("Amém"): guarda o dia. */
export function markDevotionalRead(state, id, day, now = new Date()) {
  return change(state, { read: { ...state.read, [id]: day } }, now);
}

/** Guarda o devocional ou tira dos guardados. O guardado por último fica em primeiro. */
export function toggleSavedDevotional(state, id, now = new Date()) {
  const saved = state.saved.includes(id) ? state.saved.filter((item) => item !== id) : [id, ...state.saved];
  return change(state, { saved }, now);
}

/** "Quero fazer isto": a direção vai para a página "Hoje" (uma por vez, a última escolhida). */
export function chooseStep(state, { id, title, stepShort }, day, now = new Date()) {
  return change(state, { step: { id, title, text: stepShort, day } }, now);
}

/** Direção feita ou retirada: a página "Hoje" volta ao normal. */
export function clearStep(state, now = new Date()) {
  return state.step ? change(state, { step: null }, now) : state;
}

/**
 * Junta o estado de dois aparelhos: lidos e guardados somam (no mesmo devocional, vale a leitura mais nova);
 * a direção é a do aparelho mexido por último, porque "já fiz" também é uma escolha.
 * @param {object|undefined} local Estado deste aparelho.
 * @param {object|undefined} remote Estado do outro.
 * @returns {ReturnType<typeof emptyDevotionalState>} Estado junto.
 */
export function mergeDevotionals(local, remote) {
  const mine = normalizeDevotionals(local);
  const other = normalizeDevotionals(remote);
  const newest = (other.updatedAt ?? '') > (mine.updatedAt ?? '') ? other : mine;
  const read = { ...other.read };
  for (const [id, day] of Object.entries(mine.read)) if (!read[id] || day > read[id]) read[id] = day;
  return {
    ...newest,
    opened: mine.opened || other.opened,
    read,
    saved: [...new Set([...mine.saved, ...other.saved])],
  };
}

/**
 * Linha do resumo da troca de aparelho: "Devocionais: 3 lidos e 1 guardado".
 * @param {object|undefined} state Estado do backup.
 * @returns {string|null} Linha, ou null se não há nada.
 */
export function describeDevotionals(state) {
  const { read, saved } = normalizeDevotionals(state);
  const total = Object.keys(read).length;
  const parts = [
    total ? `${total} ${total === 1 ? 'lido' : 'lidos'}` : '',
    saved.length ? `${saved.length} ${saved.length === 1 ? 'guardado' : 'guardados'}` : '',
  ].filter(Boolean);
  return parts.length ? `Devocionais: ${parts.join(' e ')}` : null;
}

/* ---------- Listas da página ---------- */

/**
 * Qual devocional abrir numa situação: o primeiro que ela ainda não leu ou, já lidos todos, o lido há mais tempo.
 * @param {Array<object>} items Devocionais.
 * @param {object} state Estado.
 * @param {string} situation Situação.
 * @returns {object|null} Devocional.
 */
export function nextDevotional(items, state, situation) {
  const list = items.filter((item) => item.situation === situation);
  return list.find(({ id }) => !state.read[id])
    ?? [...list].sort((a, b) => state.read[a.id].localeCompare(state.read[b.id]))[0]
    ?? null;
}

/**
 * Cartões de "O que você está vivendo?": um por situação que tem texto escrito.
 * @param {{situations: Array<object>, items: Array<object>}} data Devocionais.
 * @param {object} state Estado.
 * @returns {Array<{id: string, name: string, photo: string, read: boolean}>} Cartões (read: já leu todos dela).
 */
export function situationCards({ situations, items }, state) {
  return situations.flatMap(({ id, name }) => {
    const list = items.filter((item) => item.situation === id);
    return list.length ? [{ id, name, photo: list[0].photo, read: list.every((item) => Boolean(state.read[item.id])) }] : [];
  });
}

/**
 * Lista "Pela Bíblia": os devocionais na ordem dos livros, separados por Testamento.
 * @param {Array<object>} items Devocionais (o arquivo já vem na ordem da Bíblia).
 * @returns {Array<{name: string, items: Array<object>}>} Testamentos que têm algum devocional.
 */
export function devotionalsByTestament(items) {
  return [['at', 'Antigo Testamento'], ['nt', 'Novo Testamento']]
    .map(([testament, name]) => ({ name, items: items.filter((item) => item.testament === testament) }))
    .filter((group) => group.items.length > 0);
}

/**
 * Versículos que aparecem antes do texto.
 * @param {{shown: Array<[number, number]>}} item Devocional.
 * @param {Array<{number: number, text: string}>} passage Versículos da passagem, na versão aberta.
 * @param {boolean} whole true para a passagem inteira.
 * @returns {Array<{number: number, text: string}>} Versículos.
 */
export function shownVerses(item, passage, whole = false) {
  return whole ? passage : passage.filter(({ number }) => item.shown.some(([from, to]) => number >= from && number <= to));
}

/** A passagem já aparece inteira? Então o botão "Ler a passagem inteira" não faz falta. */
export function showsWholePassage(item) {
  return item.shown.length === 1 && item.shown[0][0] === item.start && item.shown[0][1] === item.end;
}

/* ---------- Link e mensagem ---------- */

/**
 * Lê o link de um devocional (?devocional=ENDEREÇO).
 * @param {string} search Parte da busca do endereço.
 * @returns {string|null} Endereço do devocional, ou null se não for um link desses.
 */
export function parseDevotionalLink(search) {
  const id = new URLSearchParams(search).get('devocional');
  return isDevotionalId(id) ? id : null;
}

/**
 * Link para enviar. Abre uma página pequena com a foto e o título na prévia, que leva ao devocional no app.
 * @param {string} base Endereço do app (ex.: https://mdsscml.github.io/Biblia-viva/).
 * @param {string} id Devocional.
 * @returns {string} Link.
 */
export function devotionalLink(base, id) {
  return new URL(`devocional/${id}.html`, base).href;
}

/**
 * Mensagem para enviar: título, passagem, o começo do texto e o link.
 * @param {object} item Devocional.
 * @param {string} link Link do devocional.
 * @param {{bold?: boolean}} [options] bold: título entre asteriscos (negrito nos aplicativos de mensagem).
 * @returns {string} Mensagem.
 */
export function devotionalMessage(item, link, { bold = false } = {}) {
  return [`${bold ? `*${item.title}*` : item.title}\n${item.reference}`, item.text[0], `Leia inteiro na Bíblia Viva:\n${link}`].join('\n\n');
}

/* ---------- Leitura em voz alta ---------- */

/** Livros numerados que se falam no masculino ("Primeiro Reis"); as cartas são "Primeira", "Segunda". */
const MASCULINE_BOOKS = /^[12](?:SA|KI|CH)$/;

/**
 * Referência como se fala: "Primeiro Reis 19, versículos 1 a 18".
 * @param {object} item Devocional.
 * @returns {string} Referência.
 */
export function spokenReference({ bookId, bookName, chapter, start, end, reference }) {
  const ordinals = MASCULINE_BOOKS.test(bookId) ? ['Primeiro', 'Segundo'] : ['Primeira', 'Segunda', 'Terceira'];
  const place = `${bookName.replace(/^([123]) /, (_, number) => `${ordinals[number - 1]} `)} ${chapter}`;
  if (!reference.includes(':')) return place;
  return start === end ? `${place}, versículo ${start}` : `${place}, versículos ${start} a ${end}`;
}

/**
 * Fila de falas do devocional, na ordem da tela. Falas curtas não param no meio (veja src/listen.mjs), e o
 * nome de cada parte ("texto-2") é o que a tela usa para destacar o parágrafo que está sendo lido.
 * @param {object} item Devocional.
 * @param {Array<{number: number, text: string}>} verses Versículos que estão na tela.
 * @returns {Array<{part: string, text: string}>} Falas.
 */
export function devotionalSpeech(item, verses) {
  const parts = [
    ['titulo', `${item.title}${/[.?!]$/.test(item.title) ? '' : '.'}`],
    ['titulo', `${spokenReference(item)}.`],
    ...verses.map(({ number, text }) => [`verso-${number}`, text]),
    ...item.text.map((text, index) => [`texto-${index}`, text]),
    ['direcao', 'Uma direção.'],
    ...item.step.map((text, index) => [`direcao-${index}`, text]),
    ['oracao', 'Ore com estas palavras, ou com as suas.'],
    ...item.prayer.map((text, index) => [`oracao-${index}`, text]),
  ];
  // spokenVerseText tira as aspas e o "SENHOR" em maiúsculas, que algumas vozes soletram.
  return parts.flatMap(([part, text]) => splitForSpeech(spokenVerseText(text)).map((piece) => ({ part, text: piece })));
}
