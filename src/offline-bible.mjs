/**
 * Leitura sem internet: monta, a partir do arquivo BPM guardado no aparelho, as mesmas
 * respostas que a bible-api daria (lista de livros, capítulos de um livro, versículos de um capítulo).
 * Funções puras; o app usa quando a Bíblia online não responde (sem internet, demora ou fora do ar).
 */

/**
 * Resposta no formato da bible-api, feita com o corpus local.
 * @param {Array<{id: string, name: string, chapters: Array<{chapter: number, verses: Array<{number: number, text: string}>}>}>} books Corpus BPM já lido.
 * @param {string|null} [bookId] Livro (sem ele, devolve a lista de livros).
 * @param {number|null} [chapter] Capítulo (sem ele, devolve os capítulos do livro).
 * @returns {object|null} { books } | { chapters } | { verses }, ou null quando o trecho não existe na cópia local.
 */
export function localBibleResponse(books, bookId = null, chapter = null) {
  if (!Array.isArray(books) || books.length === 0) return null;
  if (!bookId) {
    return { books: books.map(({ id, name }) => ({ id, name })) };
  }
  const book = books.find((item) => item.id === bookId);
  if (!book) return null;
  if (chapter === null || chapter === undefined) {
    return { chapters: book.chapters.map((item) => ({ book_id: book.id, book: book.name, chapter: item.chapter })) };
  }
  const found = book.chapters.find((item) => item.chapter === Number(chapter));
  if (!found) return null;
  return {
    verses: found.verses.map((verse) => ({
      book_id: book.id,
      book: book.name,
      chapter: found.chapter,
      verse: verse.number,
      text: verse.text,
    })),
  };
}

/**
 * Aviso de conexão mostrado no topo da tela.
 * @param {{online: boolean, source: 'online'|'local'}} state online: navigator.onLine; source: de onde veio o último texto.
 * @returns {{label: string, banner: string, offline: boolean}} Texto curto (barra de cima), aviso (vazio = esconder) e se está sem conexão.
 */
export function connectionNotice({ online, source }) {
  if (!online) {
    return {
      label: 'Sem internet',
      banner: 'Sem internet. A leitura continua com a Bíblia guardada no aparelho; o estudo e as perguntas com IA voltam quando a conexão voltar.',
      offline: true,
    };
  }
  if (source === 'local') {
    return {
      label: 'Lendo do aparelho',
      banner: 'A Bíblia online não respondeu agora. Você está lendo a cópia guardada no aparelho.',
      offline: true,
    };
  }
  return { label: 'Leitura online', banner: '', offline: false };
}

/**
 * Diz se uma falha ao falar com a Bíblia online justifica usar a cópia do aparelho:
 * sem rede, demora demais, limite de pedidos (429) ou servidor fora do ar (5xx).
 * Um 404 (trecho que não existe) não: aí o erro é real.
 * @param {{offline?: boolean, status?: number}} failure Marcas que requestJson põe no erro.
 * @returns {boolean} true quando vale ler do aparelho.
 */
export function canUseLocalCopy(failure) {
  if (!failure) return false;
  if (failure.offline === true) return true;
  return failure.status === 429 || (Number(failure.status) >= 500 && Number(failure.status) <= 599);
}
