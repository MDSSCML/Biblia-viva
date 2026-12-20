/**
 * Passagens ligadas (referências cruzadas): leitura dos arquivos data/referencias/<LIVRO>.json,
 * rótulos em português e a lista que vai para a IA no "versículo a fundo".
 *
 * De onde vêm os dados: base aberta da OpenBible.info (licença CC BY), que parte do Treasury of
 * Scripture Knowledge (domínio público). tools/gerar-referencias.mjs filtra a base (pontuação >= 3,
 * no máximo 15 por versículo) e confere cada referência com o texto da BPM.
 *
 * Formato de uma referência nos arquivos (códigos de livro do app, hífen comum):
 *   "HEB 11:3"       um versículo
 *   "JHN 1:1-3"      trecho dentro do capítulo
 *   "GEN 1:1-2:3"    trecho que passa de um capítulo para outro
 * Na tela, o trecho usa travessão curto: "João 1:1–3".
 *
 * Este módulo não toca na tela nem no armazenamento: app.mjs chama, e os testes rodam no Node.
 */

/** Os 66 livros na ordem da Bíblia (os 39 primeiros são o Antigo Testamento). */
export const CROSS_REF_BOOKS = Object.freeze(('GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH '
  + 'EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK '
  + 'JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV').split(' '));

/** Quantos livros são do Antigo Testamento (Gênesis a Malaquias). */
const OLD_TESTAMENT_BOOKS = 39;

/** No máximo quantas passagens ligadas cada versículo guarda (o gerador corta nesse número). */
export const MAX_CROSS_REFS = 15;

/** Quantas passagens o painel mostra antes do "Ver mais". */
export const CROSS_REFS_PREVIEW = 6;

/** Crédito exigido pela licença CC BY; aparece no painel e no estudo. */
export const CROSS_REF_CREDIT = 'Ligações: OpenBible.info, a partir do Treasury of Scripture Knowledge (licença CC BY).';

/** Pasta dos arquivos, relativa à página (funciona no GitHub Pages e no servidor local). */
export const CROSS_REF_BASE_URL = './data/referencias/';

const BOOK_INDEX = new Map(CROSS_REF_BOOKS.map((book, index) => [book, index]));

// Livro (3 caracteres), capítulo:versículo e, opcional, -versículo ou -capítulo:versículo.
const REF_PATTERN = /^([1-3A-Z][A-Z0-9]{2}) (\d{1,3}):(\d{1,3})(?:-(?:(\d{1,3}):)?(\d{1,3}))?$/;

/**
 * Monta a referência no formato dos arquivos.
 * @param {{book: string, chapter: number, verse: number, endChapter?: number, endVerse?: number}} ref Referência.
 * @returns {string} Ex.: "JHN 1:1-3".
 */
export function formatCrossRef({ book, chapter, verse, endChapter = chapter, endVerse = verse }) {
  const start = `${book} ${chapter}:${verse}`;
  if (endChapter === chapter && endVerse === verse) return start;
  return endChapter === chapter ? `${start}-${endVerse}` : `${start}-${endChapter}:${endVerse}`;
}

/**
 * Lê uma referência dos arquivos. Devolve null se o formato ou o livro não forem válidos,
 * ou se o fim do trecho vier antes do começo.
 * @param {string} ref Ex.: "GEN 1:1-2:3".
 * @returns {{book: string, chapter: number, verse: number, endChapter: number, endVerse: number}|null} Partes.
 */
export function parseCrossRef(ref) {
  const match = typeof ref === 'string' ? REF_PATTERN.exec(ref) : null;
  if (!match || !BOOK_INDEX.has(match[1])) return null;
  const chapter = Number(match[2]);
  const verse = Number(match[3]);
  const endChapter = match[4] ? Number(match[4]) : chapter;
  const endVerse = match[5] ? Number(match[5]) : verse;
  if (chapter < 1 || verse < 1 || endChapter < chapter || (endChapter === chapter && endVerse < verse)) return null;
  return { book: match[1], chapter, verse, endChapter, endVerse };
}

/**
 * Diz se o livro é do Antigo Testamento.
 * @param {string} book Código do livro (ex.: "GEN").
 * @returns {boolean} true de Gênesis a Malaquias.
 */
export function isOldTestament(book) {
  const index = BOOK_INDEX.get(book);
  return index !== undefined && index < OLD_TESTAMENT_BOOKS;
}

/**
 * Rótulo da referência em português, com travessão curto nos trechos.
 * @param {{book: string, chapter: number, verse: number, endChapter: number, endVerse: number}} ref Referência lida.
 * @param {string} bookName Nome do livro na tela (ex.: "João").
 * @returns {string} Ex.: "João 1:1–3" ou "Gênesis 1:1–2:3".
 */
export function crossRefLabel(ref, bookName) {
  const start = `${bookName} ${ref.chapter}:${ref.verse}`;
  if (ref.endChapter === ref.chapter && ref.endVerse === ref.verse) return start;
  return ref.endChapter === ref.chapter
    ? `${start}–${ref.endVerse}`
    : `${start}–${ref.endChapter}:${ref.endVerse}`;
}

/**
 * Quantos versículos o trecho tem.
 * @param {{chapter: number, verse: number, endChapter: number, endVerse: number}} ref Referência lida.
 * @param {(chapter: number) => number} [chapterLength] Quantos versículos tem um capítulo do livro
 *   (só é preciso quando o trecho passa de um capítulo para outro).
 * @returns {number} 1 para um versículo só.
 */
export function crossRefVerseCount(ref, chapterLength) {
  if (ref.endChapter === ref.chapter) return ref.endVerse - ref.verse + 1;
  if (typeof chapterLength !== 'function') return 0;
  let count = chapterLength(ref.chapter) - ref.verse + 1;
  for (let chapter = ref.chapter + 1; chapter < ref.endChapter; chapter += 1) {
    count += chapterLength(chapter);
  }
  return count + ref.endVerse;
}

/**
 * Conta as passagens por testamento (para os filtros do painel).
 * @param {Array<{book: string}>} refs Referências lidas.
 * @returns {{all: number, old: number, new: number}} Totais.
 */
export function countByTestament(refs) {
  const old = refs.filter((ref) => isOldTestament(ref.book)).length;
  return { all: refs.length, old, new: refs.length - old };
}

/**
 * Filtra as passagens pelo testamento escolhido no painel.
 * @param {Array<{book: string}>} refs Referências lidas.
 * @param {'all'|'old'|'new'} filter Filtro.
 * @returns {Array<{book: string}>} As que passam no filtro, na mesma ordem (mais fortes primeiro).
 */
export function filterByTestament(refs, filter) {
  if (filter === 'old') return refs.filter((ref) => isOldTestament(ref.book));
  if (filter === 'new') return refs.filter((ref) => !isOldTestament(ref.book));
  return refs;
}

/**
 * Cria o leitor dos arquivos de ligações, com uma cópia na memória por livro.
 * Uma falha (sem internet e sem cópia no aparelho) não fica guardada: tenta de novo na próxima vez.
 * @param {{fetchJson: (url: string) => Promise<unknown>, baseUrl?: string}} options Como buscar o JSON.
 * @returns {{forVerse: Function, forBook: Function}} Leitor.
 */
export function createCrossRefStore({ fetchJson, baseUrl = CROSS_REF_BASE_URL }) {
  const books = new Map();

  /**
   * Todas as ligações de um livro, já conferidas.
   * @param {string} book Código do livro.
   * @returns {Promise<Map<string, Array<object>>>} "capítulo:versículo" -> referências lidas.
   */
  function forBook(book) {
    if (!BOOK_INDEX.has(book)) return Promise.resolve(new Map());
    if (!books.has(book)) {
      const loading = Promise.resolve()
        .then(() => fetchJson(`${baseUrl}${book}.json`))
        .then((data) => readBookFile(data, book))
        .catch((error) => {
          books.delete(book);
          throw error;
        });
      books.set(book, loading);
    }
    return books.get(book);
  }

  /**
   * As passagens ligadas a um versículo, das mais fortes para as mais fracas.
   * @param {string} book Código do livro.
   * @param {number} chapter Capítulo.
   * @param {number} verse Versículo.
   * @returns {Promise<Array<object>>} Referências lidas (vazio quando não há ligação).
   */
  async function forVerse(book, chapter, verse) {
    const links = await forBook(book);
    return links.get(`${chapter}:${verse}`) ?? [];
  }

  return { forBook, forVerse };
}

/**
 * Confere o conteúdo de data/referencias/<LIVRO>.json e devolve só o que for válido.
 * @param {unknown} data JSON lido.
 * @param {string} book Livro esperado.
 * @returns {Map<string, Array<object>>} "capítulo:versículo" -> referências lidas.
 */
export function readBookFile(data, book) {
  const links = data && typeof data === 'object' && !Array.isArray(data) ? data.ligacoes : null;
  if (!links || typeof links !== 'object' || Array.isArray(links) || data.livro !== book) {
    throw new Error('Arquivo de passagens ligadas inválido.');
  }
  const result = new Map();
  for (const [key, refs] of Object.entries(links)) {
    if (!/^\d{1,3}:\d{1,3}$/.test(key) || !Array.isArray(refs)) continue;
    const parsed = refs.map(parseCrossRef).filter(Boolean).slice(0, MAX_CROSS_REFS);
    if (parsed.length) result.set(key, parsed);
  }
  return result;
}

/**
 * Outros nomes que a IA costuma usar para alguns livros (sem acentos, em minúsculas).
 * Os nomes da tela entram sozinhos, pela lista de livros do app.
 */
const BOOK_ALIASES = new Map([
  ['salmo', 'PSA'], ['cantico dos canticos', 'SNG'], ['canticos', 'SNG'], ['cantares', 'SNG'],
  ['cantares de salomao', 'SNG'], ['atos dos apostolos', 'ACT'], ['filemon', 'PHM'], ['apocalipse de joao', 'REV'],
]);

/**
 * Deixa o nome de um livro comparável: sem acentos, minúsculo, "1ª"/"I" viram "1" e espaços simples.
 * @param {string} name Nome escrito.
 * @returns {string} Nome normalizado (ex.: "1 corintios").
 */
function normalizeBookName(name) {
  return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR')
    .replace(/^(iii|ii|i)\s+(?=[a-z])/, (roman) => `${roman.trim().length} `)
    .replace(/^([1-3])\s*[ªº°]?\s*/, '$1 ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Lê a referência no começo de um parágrafo do estudo ("Hebreus 11:3 — Gênesis diz que...").
 * O pedido manda cada ligação começar assim; parágrafo em outro formato devolve null.
 * @param {string} paragraph Parágrafo do estudo.
 * @param {Array<{id: string, name: string}>} books Livros do app (nome da tela de cada código).
 * @returns {{book: string, chapter: number, verse: number, endChapter: number, endVerse: number, text: string, rest: string}|null}
 *   Referência lida, o texto dela como a IA escreveu e o resto do parágrafo (depois do travessão).
 */
export function readLeadingReference(paragraph, books) {
  const match = /^\*{0,2}\s*((?:[1-3]\s*[ªº°]?\s*|(?:I{1,3})\s+)?\p{L}[\p{L} ]*?)\s+(\d{1,3}):(\d{1,3})(?:\s*[–-]\s*(?:(\d{1,3}):)?(\d{1,3}))?\s*\*{0,2}\s*[—–-]\s*([\s\S]*)$/u
    .exec(typeof paragraph === 'string' ? paragraph.trim() : '');
  if (!match) return null;
  const name = normalizeBookName(match[1]);
  const book = books.find((item) => normalizeBookName(item.name) === name)?.id ?? BOOK_ALIASES.get(name);
  if (!book || !BOOK_INDEX.has(book)) return null;
  const chapter = Number(match[2]);
  const verse = Number(match[3]);
  const endChapter = match[4] ? Number(match[4]) : chapter;
  const endVerse = match[5] ? Number(match[5]) : verse;
  if (chapter < 1 || verse < 1 || endChapter < chapter || (endChapter === chapter && endVerse < verse)) return null;
  const end = match[5] ? `–${match[4] ? `${match[4]}:` : ''}${match[5]}` : '';
  return {
    book, chapter, verse, endChapter, endVerse,
    text: `${match[1].trim()} ${chapter}:${verse}${end}`,
    rest: match[6].trim(),
  };
}

/**
 * Diz se duas referências do mesmo livro se cruzam (um versículo dentro de um trecho conta).
 * @param {{book: string, chapter: number, verse: number, endChapter: number, endVerse: number}} a Primeira.
 * @param {{book: string, chapter: number, verse: number, endChapter: number, endVerse: number}} b Segunda.
 * @returns {boolean} true quando têm ao menos um versículo em comum.
 */
export function crossRefsOverlap(a, b) {
  if (a.book !== b.book) return false;
  const position = (chapter, verse) => chapter * 1000 + verse;
  return position(a.chapter, a.verse) <= position(b.endChapter, b.endVerse)
    && position(b.chapter, b.verse) <= position(a.endChapter, a.endVerse);
}

/**
 * Diz se um versículo está dentro da referência (para destacar o trecho aberto no leitor).
 * @param {{book: string, chapter: number, verse: number, endChapter: number, endVerse: number}} ref Referência.
 * @param {string} book Livro do versículo.
 * @param {number} chapter Capítulo do versículo.
 * @param {number} verse Número do versículo.
 * @returns {boolean} true quando o versículo faz parte do trecho.
 */
export function crossRefIncludes(ref, book, chapter, verse) {
  return crossRefsOverlap(ref, { book, chapter, verse, endChapter: chapter, endVerse: verse });
}

/** Quantos caracteres do texto de cada passagem vão para a IA (o resto é cortado com "…"). */
export const MAX_LINK_TEXT_LENGTH = 260;

/**
 * Monta a lista de passagens ligadas que vai para a IA: uma por linha, 'Referência: “texto”'.
 * O texto vai entre aspas, e não depois de um travessão, de propósito: "Referência — ..." é o formato
 * que a IA deve escrever nas Ligações, e com a lista no mesmo formato ela copiava o texto (v5).
 * O texto de cada uma é cortado para o pedido não crescer demais.
 * @param {Array<{label: string, text: string}>} items Passagens, das mais fortes para as mais fracas.
 * @param {number} maxLength Tamanho máximo da lista inteira.
 * @returns {string} Lista pronta (vazia quando não há passagens).
 */
export function formatLinksForStudy(items, maxLength) {
  const lines = [];
  let size = 0;
  for (const item of items) {
    const text = String(item.text ?? '').replace(/\s+/g, ' ').trim();
    const short = text.length > MAX_LINK_TEXT_LENGTH
      ? `${text.slice(0, MAX_LINK_TEXT_LENGTH).replace(/\s+\S*$/, '')}…`
      : text;
    const line = short ? `${item.label}: “${short}”` : item.label;
    if (size + line.length + 1 > maxLength) break;
    lines.push(line);
    size += line.length + 1;
  }
  return lines.join('\n');
}
