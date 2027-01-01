/**
 * Devocionais: textos para ler com calma, com uma passagem da Bíblia, uma direção e uma oração.
 *
 * Aqui ficam só as regras, sem tela e sem armazenamento: o que já foi lido, o que está guardado, a direção
 * escolhida, qual é o próximo, o link, a mensagem para enviar e a ordem da leitura em voz alta. A tela é de
 * src/app.mjs, e os textos, as fotos e os versículos vêm prontos de data/devocionais.json
 * (tools/gerar-devocionais.mjs).
 *
 * Os textos entram em levas ("round" no arquivo), cada uma com um para cada momento da vida. Os cartões mostram uma
 * leva de cada vez: enquanto falta algum, eles continuam os mesmos; lida a leva inteira, todos mudam juntos.
 *
 * Nada aqui usa IA nem internet, e o que a pessoa escolheu ("O que você está vivendo?") não sai do aparelho
 * nem entra no aprendizado do "Seu momento de hoje".
 */
import { splitForSpeech, spokenVerseText } from './listen.mjs';
import { missingQuotes } from './share-verses.mjs';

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

/**
 * Leitura terminada ("Amém"): guarda o dia. A ordem da lista é a da leitura, com a mais nova no fim: no mesmo dia, é
 * ela que diz qual foi a última.
 */
export function markDevotionalRead(state, id, day, now = new Date()) {
  const read = Object.fromEntries(Object.entries(state.read).filter(([other]) => other !== id));
  return change(state, { read: { ...read, [id]: day } }, now);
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

/* ---------- A leva aberta e o próximo ---------- */

/** Leva de um devocional: 1 é a primeira (o arquivo antigo, sem o número, também). */
const roundOf = ({ round = 1 }) => round;

/**
 * Leva que está nos cartões: a primeira que ainda tem texto por ler. A seguinte só entra quando esta termina.
 * @param {Array<object>} items Devocionais.
 * @param {object} state Estado.
 * @returns {number|null} Leva, ou null para quem já leu todos os textos que existem.
 */
function openRound(items, state) {
  const unread = items.filter(({ id }) => !state.read[id]).map(roundOf);
  return unread.length ? Math.min(...unread) : null;
}

/**
 * Devocionais lidos, do mais antigo para o mais novo.
 * @param {object} state Estado.
 * @returns {string[]} Endereços.
 */
function readingOrder(state) {
  // A ordenação mantém a ordem guardada quando o dia é o mesmo.
  return Object.entries(state.read).sort(([, a], [, b]) => a.localeCompare(b)).map(([id]) => id);
}

/** Entre estes devocionais, o que foi lido há mais tempo (null se nenhum foi lido). */
function readLongestAgo(items, state) {
  const id = readingOrder(state).find((done) => items.some((item) => item.id === done));
  return items.find((item) => item.id === id) ?? null;
}

/**
 * Leva o aviso "Novo"? Só o que entrou depois que a pessoa terminou uma leva, enquanto ela não lê. Quem está na
 * primeira não vê nenhum, porque para ela todos são.
 * @param {Array<object>} items Devocionais.
 * @param {object} state Estado.
 * @param {object} item Devocional.
 * @returns {boolean} true se é novo para esta pessoa.
 */
export function isNewDevotional(items, state, item) {
  return !state.read[item.id] && roundOf(item) > 1 && roundOf(item) === openRound(items, state);
}

/**
 * O próximo texto, para depois do "Amém" e para a página "Hoje": um da leva aberta que ainda falta ler. Primeiro, o do
 * mesmo momento (quando a leva acabou de mudar); depois, o de um momento parecido ("near", no arquivo); depois, o de
 * qualquer outro, com os marcados "last" (o luto) por último. Lidos todos, volta o que foi lido há mais tempo.
 * @param {{situations: Array<object>, items: Array<object>}} data Devocionais.
 * @param {object} state Estado.
 * @param {string} [id] Devocional de onde a pessoa vem. Sem ele, o último que ela leu.
 * @returns {object|null} Devocional, ou null se não há outro.
 */
export function followingDevotional({ situations, items }, state, id = readingOrder(state).at(-1)) {
  const others = items.filter((item) => item.id !== id);
  const round = openRound(others, state);
  const missing = others.filter((item) => roundOf(item) === round && !state.read[item.id]);
  const current = items.find((item) => item.id === id)?.situation;
  const near = situations.find((situation) => situation.id === current)?.near ?? [];
  const rest = [...situations].sort((a, b) => Number(Boolean(a.last)) - Number(Boolean(b.last))).map((situation) => situation.id);
  for (const situation of new Set([current, ...near, ...rest])) {
    const next = missing.find((item) => item.situation === situation);
    if (next) return next;
  }
  return readLongestAgo(others, state);
}

/**
 * O que aparece depois do "Amém":
 * - "next": o próximo texto, no cartão grande;
 * - "round": a pessoa acabou de terminar a leva, e os cartões já são outros (com as fotos dos novos);
 * - "all": leu todos os que existem; vem o que foi lido há mais tempo.
 * @param {{situations: Array<object>, items: Array<object>}} data Devocionais.
 * @param {object} before Estado de antes do "Amém" (reler um texto não termina nada de novo).
 * @param {object} state Estado depois dele.
 * @param {string} id Devocional lido.
 * @returns {{kind: 'next'|'round'|'all', title: string, text: string, action: string, next: object|null, photos: string[]}} O que mostrar.
 */
export function afterDevotional(data, before, state, id) {
  const { items } = data;
  const next = followingDevotional(data, state, id);
  const round = openRound(items, state);
  const finished = round !== openRound(items, before);

  if (finished && round === null) {
    return {
      kind: 'all', title: `Você leu os ${items.length} devocionais.`, text: 'Palavra boa a gente ouve de novo. Este é o que você leu há mais tempo:', action: 'Escolher outro', next, photos: [],
    };
  }
  if (finished) {
    const fresh = situationCards(data, state).map((card) => card.next);
    return {
      kind: 'round',
      title: `Você leu os ${items.filter((item) => roundOf(item) < round).length} devocionais.`,
      text: `Outros ${fresh.length} acabaram de entrar, um para cada momento.`,
      action: `Ver os ${fresh.length} novos`,
      next,
      photos: fresh.map(({ photo }) => photo),
    };
  }
  return { kind: 'next', title: round === null ? 'Para ler de novo, quando você quiser' : 'Seu próximo, quando você quiser', text: '', action: 'Escolher outro', next, photos: [] };
}

/* ---------- Listas da página ---------- */

/**
 * Cartões de "O que você está vivendo?": os da leva aberta, um por situação. Quem já leu todos os textos vê em cada um
 * o que leu há mais tempo daquele momento.
 * @param {{situations: Array<object>, items: Array<object>}} data Devocionais.
 * @param {object} state Estado.
 * @returns {Array<{id: string, name: string, next: object, isNew: boolean, read: boolean}>} Cartões (next: o texto que
 *   abre; isNew: entrou com a leva nova; read: a pessoa já leu este).
 */
export function situationCards({ situations, items }, state) {
  const round = openRound(items, state);
  return situations.flatMap(({ id, name }) => {
    const list = items.filter((item) => item.situation === id).sort((a, b) => roundOf(a) - roundOf(b));
    const next = round === null ? readLongestAgo(list, state) : list.filter((item) => roundOf(item) <= round).at(-1) ?? list[0];
    return next ? [{ id, name, next, isNew: isNewDevotional(items, state, next), read: Boolean(state.read[next.id]) }] : [];
  });
}

/**
 * Textos da lista "Pela Bíblia": os das levas que já entraram para esta pessoa e os que ela leu por um link.
 * @param {Array<object>} items Devocionais.
 * @param {object} state Estado.
 * @returns {Array<object>} Devocionais, na mesma ordem.
 */
export function shownDevotionals(items, state) {
  const round = openRound(items, state) ?? Infinity;
  return items.filter((item) => roundOf(item) <= round || Boolean(state.read[item.id]));
}

/**
 * Frase embaixo do título da página: diz em que ponto a pessoa está e o que acontece quando ela terminar.
 * @param {{situations: Array<object>, items: Array<object>}} data Devocionais.
 * @param {object} state Estado.
 * @param {string} [tab] Aba aberta ("momento", "biblia" ou "guardados").
 * @returns {string} Frase.
 */
export function devotionalIntro({ items }, state, tab = 'momento') {
  const welcome = 'Um texto para ler com calma, uma direção e uma oração.';
  const isRead = ({ id }) => Boolean(state.read[id]);
  if (tab === 'biblia') {
    const shown = shownDevotionals(items, state);
    const read = shown.filter(isRead).length;
    if (read === 0) return welcome;
    return read === shown.length ? `Você já leu os ${read}.` : `Você leu ${read} de ${shown.length}.`;
  }
  if (tab !== 'momento') return welcome;
  const round = openRound(items, state);
  if (round === null) return 'Você já leu todos. Toque em um cartão para ler de novo.';
  const size = (number) => items.filter((item) => roundOf(item) === number).length;
  const read = items.filter((item) => roundOf(item) === round && isRead(item)).length;
  if (read === 0) return round === 1 ? welcome : `Entraram ${size(round)} novos. Os que você já leu estão em Pela Bíblia.`;
  const count = `Você leu ${read} dos ${size(round)}${round === 1 ? '' : ' novos'}.`;
  if (size(round + 1) > 0) return `${count} Quando terminar, entram outros ${size(round + 1)}.`;
  return round === 1 ? count : `${count} Os anteriores estão em Pela Bíblia.`;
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
 * Versículos que aparecem antes do texto. No trecho, uma fala que começa antes dele ou continua depois fica com as
 * aspas em pares, como no compartilhar.
 * @param {{shown: Array<[number, number]>}} item Devocional.
 * @param {Array<{number: number, text: string}>} passage Versículos da passagem, na versão aberta.
 * @param {boolean} whole true para a passagem inteira.
 * @returns {Array<{number: number, text: string}>} Versículos.
 */
export function shownVerses(item, passage, whole = false) {
  if (whole) return passage;
  return item.shown.flatMap(([from, to]) => {
    const part = passage.filter(({ number }) => number >= from && number <= to);
    const { before, after } = missingQuotes(part.map(({ text }) => text));
    return part.map((verse, index) => ({
      ...verse, text: `${index === 0 ? before : ''}${verse.text}${index === part.length - 1 ? after : ''}`,
    }));
  });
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
