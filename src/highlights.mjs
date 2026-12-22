// Marca-texto: regras puras (sem tela nem armazenamento), usadas pelo app e pelos testes.
//
// Cada versículo marcado guarda a cor e o necessário para aparecer na lista "Marcados"
// sem abrir o capítulo (nome do livro e texto, como os favoritos):
//   highlights = {
//     'JHN.3.16': { color: 'amarelo', bookId: 'JHN', bookName: 'João', chapter: 3, number: 16,
//                   text: 'Porque Deus amou…', at: '2026-12-20T23:10:00.000Z' },
//   }
// A chave é a mesma dos favoritos e das anotações ("LIVRO.capítulo.versículo").
// Marcado lendo outra versão (src/bible-versions.mjs), o registro ganha "version" (ex.: 'BLIVRE'),
// e o texto guardado é o daquela versão. Sem "version", é a BPM (como antes das versões).
// O app guarda isso junto com favoritos e anotações (chave "biblia-viva:data"), e o backup leva junto.
//
// Na lista, versículos vizinhos do mesmo capítulo, da mesma cor e da mesma versão viram um cartão só
// ("João 3:16-17"), que é como a pessoa pensa no trecho que marcou.

import { DEFAULT_VERSION, isKnownVersion, versionField } from './bible-versions.mjs';

/**
 * Cores do marca-texto, na ordem em que aparecem na paleta.
 * O id fica guardado no aparelho e no backup: não mude um id que já existe (mude só o nome).
 * As cores de verdade ficam no styles.css (variáveis --mark-<id>, com versão para o modo noturno).
 */
export const HIGHLIGHT_COLORS = Object.freeze([
  Object.freeze({ id: 'amarelo', label: 'Amarelo' }),
  Object.freeze({ id: 'verde', label: 'Verde' }),
  Object.freeze({ id: 'azul', label: 'Azul' }),
  Object.freeze({ id: 'rosa', label: 'Rosa' }),
  Object.freeze({ id: 'lilas', label: 'Lilás' }),
]);

/** Maior texto aceito de um versículo marcado (o maior versículo da BPM tem bem menos que isso). */
export const MAX_HIGHLIGHT_TEXT = 2000;

/** Mais marcações do que versículos na Bíblia (31.102) só pode ser arquivo estragado. */
export const MAX_HIGHLIGHTS = 32000;

/** Ordens da lista "Marcados". */
export const HIGHLIGHT_SORTS = Object.freeze(['recentes', 'biblia']);

// Mesmo formato de chave dos favoritos e anotações.
const KEY_PATTERN = /^([A-Za-z0-9]+)\.(\d+)\.(\d+)$/;

/**
 * Diz se o id é de uma cor da paleta.
 * @param {unknown} id Id da cor.
 * @returns {boolean} true para uma cor conhecida.
 */
export function isHighlightColor(id) {
  return HIGHLIGHT_COLORS.some((color) => color.id === id);
}

/**
 * Nome da cor para a tela e para leitores de tela ("Amarelo").
 * @param {string} id Id da cor.
 * @returns {string} Nome, ou o próprio id se a cor não existir.
 */
export function highlightLabel(id) {
  return HIGHLIGHT_COLORS.find((color) => color.id === id)?.label ?? String(id);
}

/**
 * Chave do versículo ("JHN.3.16"), igual à de favoritos e anotações.
 * @param {string} bookId Livro.
 * @param {number} chapter Capítulo.
 * @param {number} number Versículo.
 * @returns {string} Chave.
 */
export function highlightKey(bookId, chapter, number) {
  return `${bookId}.${chapter}.${number}`;
}

/**
 * Monta a marcação de um versículo, já conferida.
 * @param {{bookId: string, bookName: string, chapter: number, number: number, text: string, version?: string}} verse Versículo
 *   (version: versão em que o texto foi lido; sem ela, BPM).
 * @param {string} color Id da cor.
 * @param {string} [at] Data/hora da marcação (ISO). Padrão: agora.
 * @returns {{color: string, bookId: string, bookName: string, chapter: number, number: number, text: string, at: string, version?: string}} Marcação.
 */
export function makeHighlight(verse, color, at = new Date().toISOString()) {
  const entry = {
    color,
    bookId: verse?.bookId,
    bookName: typeof verse?.bookName === 'string' && verse.bookName.trim() ? verse.bookName.trim() : verse?.bookId,
    chapter: verse?.chapter,
    number: verse?.number,
    // O texto vai cortado no limite: um versículo nunca chega perto, mas o app não quebra se chegar.
    text: typeof verse?.text === 'string' ? verse.text.slice(0, MAX_HIGHLIGHT_TEXT) : '',
    at,
    // Só para outra versão (a BPM fica sem o campo, como antes).
    ...versionField(verse?.version),
  };
  if (!checkEntry(highlightKey(entry.bookId, entry.chapter, entry.number), entry)) {
    throw new TypeError('Versículo ou cor inválidos para o marca-texto.');
  }
  return entry;
}

/**
 * Marca (ou troca a cor de) um versículo, sem mudar o objeto recebido.
 * @param {Record<string, object>} highlights Marcações atuais.
 * @param {object} entry Marcação de makeHighlight.
 * @returns {Record<string, object>} Novas marcações.
 */
export function setHighlight(highlights, entry) {
  return { ...highlights, [highlightKey(entry.bookId, entry.chapter, entry.number)]: { ...entry } };
}

/**
 * Tira a marca de um versículo, sem mudar o objeto recebido.
 * @param {Record<string, object>} highlights Marcações atuais.
 * @param {string} key Chave do versículo.
 * @returns {Record<string, object>} Novas marcações.
 */
export function removeHighlight(highlights, key) {
  const next = { ...highlights };
  delete next[key];
  return next;
}

/**
 * Confere uma marcação (formato, cor, chave batendo com livro/capítulo/versículo e data).
 * @param {string} key Chave onde a marcação está guardada.
 * @param {unknown} entry Marcação.
 * @param {(bookId: string) => boolean} [validBook] Regra extra para o livro (livros conhecidos).
 * @returns {boolean} true se está tudo certo.
 */
function checkEntry(key, entry, validBook = () => true) {
  const match = typeof key === 'string' ? key.match(KEY_PATTERN) : null;
  return Boolean(match)
    && Boolean(entry) && typeof entry === 'object' && !Array.isArray(entry)
    && isHighlightColor(entry.color)
    && entry.bookId === match[1] && validBook(entry.bookId)
    && Number.isInteger(entry.chapter) && entry.chapter >= 1 && entry.chapter <= 150 && entry.chapter === Number(match[2])
    && Number.isInteger(entry.number) && entry.number >= 1 && entry.number <= 200 && entry.number === Number(match[3])
    && typeof entry.bookName === 'string' && entry.bookName.length > 0 && entry.bookName.length <= 80
    && typeof entry.text === 'string' && entry.text.length <= MAX_HIGHLIGHT_TEXT
    && typeof entry.at === 'string' && Number.isFinite(Date.parse(entry.at))
    // Versão: opcional; quando vem, precisa ser uma do catálogo.
    && (entry.version === undefined || isKnownVersion(entry.version));
}

/**
 * Copia só os campos conhecidos (nada a mais vai para o armazenamento).
 * @param {object} entry Marcação já conferida.
 * @returns {object} Cópia limpa.
 */
function cleanEntry(entry) {
  const { color, bookId, bookName, chapter, number, text, at, version } = entry;
  return { color, bookId, bookName, chapter, number, text, at, ...versionField(version) };
}

/**
 * Lê as marcações guardadas no aparelho de forma tolerante: o que estiver estragado é descartado
 * (o resto continua), para um item ruim não apagar todas as marcas da pessoa.
 * @param {unknown} value Valor lido do armazenamento.
 * @returns {{highlights: Record<string, object>, dropped: number}} Marcações válidas e quantas saíram.
 */
export function normalizeHighlights(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { highlights: {}, dropped: 0 };
  }
  const highlights = {};
  let dropped = 0;
  for (const [key, entry] of Object.entries(value)) {
    if (Object.keys(highlights).length < MAX_HIGHLIGHTS && checkEntry(key, entry)) {
      highlights[key] = cleanEntry(entry);
    } else {
      dropped += 1;
    }
  }
  return { highlights, dropped };
}

/**
 * Confere as marcações de um backup com rigor: qualquer item inválido recusa o arquivo inteiro
 * (como acontece com favoritos e anotações), para a importação nunca gravar dados pela metade.
 * @param {unknown} value Campo "highlights" do backup.
 * @param {string[]|null} [availableBookIds] Livros conhecidos, quando já carregados.
 * @returns {Record<string, object>} Marcações limpas.
 * @throws {TypeError} Quando o formato ou algum item é inválido.
 */
export function validateHighlights(value, availableBookIds = null) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError('O backup contém marcações inválidas.');
  }
  const entries = Object.entries(value);
  if (entries.length > MAX_HIGHLIGHTS) {
    throw new TypeError('O backup contém marcações demais.');
  }
  const validBook = (bookId) => !availableBookIds || availableBookIds.includes(bookId);
  const highlights = {};
  for (const [key, entry] of entries) {
    if (!checkEntry(key, entry, validBook)) {
      throw new TypeError('O backup contém uma marcação inválida.');
    }
    highlights[key] = cleanEntry(entry);
  }
  return highlights;
}

/**
 * Quantos versículos há marcados de cada cor.
 * @param {Record<string, {color: string}>} highlights Marcações.
 * @returns {Record<string, number>} Contagem por id de cor (todas as cores, mesmo com zero).
 */
export function countByColor(highlights) {
  const counts = Object.fromEntries(HIGHLIGHT_COLORS.map((color) => [color.id, 0]));
  for (const entry of Object.values(highlights ?? {})) {
    if (entry && entry.color in counts) counts[entry.color] += 1;
  }
  return counts;
}

/**
 * Monta os cartões da lista "Marcados": filtra pela cor, junta versículos vizinhos do mesmo
 * capítulo, da mesma cor e da mesma versão num trecho só e ordena.
 * @param {Record<string, object>} highlights Marcações.
 * @param {{bookOrder?: string[], color?: string|null, sort?: 'recentes'|'biblia'}} [options]
 *   bookOrder: ids dos livros na ordem da Bíblia (livro fora da lista vai para o fim);
 *   color: só essa cor (null/'todas' = todas); sort: mais recentes primeiro ou ordem da Bíblia.
 * @returns {Array<{key: string, keys: string[], color: string, bookId: string, bookName: string, chapter: number, number: number, endNumber: number, verses: Array<{number: number, text: string}>, text: string, at: string, version: string}>} Cartões
 *   (version: id da versão do texto; 'BPM' quando a marcação não diz).
 */
export function groupHighlights(highlights, { bookOrder = [], color = null, sort = 'recentes' } = {}) {
  const position = new Map(bookOrder.map((bookId, index) => [bookId, index]));
  const bookRank = (bookId) => position.get(bookId) ?? Number.MAX_SAFE_INTEGER;
  // Ordem da Bíblia: livro, capítulo, versículo (livros desconhecidos no fim, em ordem alfabética).
  const byBible = (a, b) => bookRank(a.bookId) - bookRank(b.bookId)
    || a.bookId.localeCompare(b.bookId)
    || a.chapter - b.chapter
    || a.number - b.number;
  const wanted = color && color !== 'todas' ? color : null;
  const entries = Object.values(highlights ?? {})
    .filter((entry) => entry && (!wanted || entry.color === wanted))
    .sort(byBible);

  const groups = [];
  for (const entry of entries) {
    const last = groups.at(-1);
    const key = highlightKey(entry.bookId, entry.chapter, entry.number);
    const version = entry.version ?? DEFAULT_VERSION;
    // Trecho só junta vizinhos da mesma versão: o texto do cartão nunca mistura duas traduções.
    if (last && last.bookId === entry.bookId && last.chapter === entry.chapter
        && last.color === entry.color && last.version === version && last.endNumber + 1 === entry.number) {
      // Vizinho do mesmo trecho: estende o cartão.
      last.keys.push(key);
      last.endNumber = entry.number;
      last.verses.push({ number: entry.number, text: entry.text });
      if (entry.at > last.at) last.at = entry.at;
      continue;
    }
    groups.push({
      key,
      keys: [key],
      color: entry.color,
      bookId: entry.bookId,
      bookName: entry.bookName,
      chapter: entry.chapter,
      number: entry.number,
      endNumber: entry.number,
      verses: [{ number: entry.number, text: entry.text }],
      at: entry.at,
      version,
    });
  }
  for (const group of groups) {
    // Texto do trecho inteiro, para compartilhar ("João 3:16-17" com os dois versículos).
    group.text = group.verses.map((verse) => verse.text.trim()).join(' ');
  }
  if (sort === 'recentes') {
    // Mais recente primeiro; empate (mesmo instante) fica na ordem da Bíblia.
    groups.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0) || byBible(a, b));
  }
  return groups;
}

/**
 * Referência de um cartão ("João 3:16" ou "João 3:16-17").
 * @param {{bookName: string, chapter: number, number: number, endNumber: number}} group Cartão.
 * @returns {string} Referência.
 */
export function highlightReference(group) {
  const verses = group.endNumber > group.number ? `${group.number}-${group.endNumber}` : String(group.number);
  return `${group.bookName} ${group.chapter}:${verses}`;
}
