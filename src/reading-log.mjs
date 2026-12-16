// Registro dos capítulos lidos (parte da ofensiva).
// Guarda, para cada capítulo terminado no leitor, o primeiro e o último dia de leitura.
// Serve para:
// - avisar, com delicadeza, que a pessoa já leu o capítulo que abriu;
// - a ofensiva contar só capítulos novos (reler um capítulo de outro dia não conta de novo);
// - sugerir o próximo capítulo ainda não lido.
// Só regras puras, sem tela e sem armazenamento. Datas são "AAAA-MM-DD" no horário local.

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;
const CHAPTER_KEY = /^[A-Z0-9]{3}\.\d{1,3}$/;
const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/**
 * Registro vazio de quem ainda não terminou nenhum capítulo.
 * @returns {{version: 1, chapters: Record<string, {first: string, last: string, days: number}>}} Registro novo.
 */
export function createReadingLog() {
  return { version: 1, chapters: {} };
}

/**
 * Chave de um capítulo no registro, como "GEN.1" ou "PSA.23".
 * @param {string} bookId Livro.
 * @param {number|string} chapter Capítulo.
 * @returns {string} Chave.
 */
export function chapterKey(bookId, chapter) {
  return `${bookId}.${Number(chapter)}`;
}

/**
 * Aceita só um registro salvo válido; entradas estranhas são descartadas.
 * @param {unknown} raw Valor lido do navegador.
 * @returns {ReturnType<typeof createReadingLog>} Registro seguro para usar.
 */
export function normalizeReadingLog(raw) {
  const log = createReadingLog();
  if (!raw || typeof raw !== 'object' || raw.version !== 1 || !raw.chapters || typeof raw.chapters !== 'object') {
    return log;
  }
  for (const [key, entry] of Object.entries(raw.chapters)) {
    if (!CHAPTER_KEY.test(key) || !entry || !DATE_KEY.test(entry.first) || !DATE_KEY.test(entry.last) || entry.first > entry.last) {
      continue;
    }
    const days = Number.isInteger(entry.days) && entry.days >= 1 ? entry.days : 1;
    log.chapters[key] = { first: entry.first, last: entry.last, days };
  }
  return log;
}

/**
 * Leitura registrada de um capítulo, ou null se ainda não foi terminado.
 * @param {ReturnType<typeof createReadingLog>} log Registro.
 * @param {string} bookId Livro.
 * @param {number|string} chapter Capítulo.
 * @returns {{first: string, last: string, days: number}|null} Registro do capítulo.
 */
export function getChapterRecord(log, bookId, chapter) {
  return log.chapters[chapterKey(bookId, chapter)] ?? null;
}

/**
 * Registra que o capítulo foi terminado hoje, sem alterar o registro recebido.
 * `countsForStreak` diz se essa leitura vale para a ofensiva: só vale capítulo novo,
 * ou seja, nunca lido antes ou lido pela primeira vez hoje mesmo.
 * @param {ReturnType<typeof createReadingLog>} log Registro atual.
 * @param {string} bookId Livro.
 * @param {number|string} chapter Capítulo.
 * @param {string} today Dia atual (AAAA-MM-DD).
 * @returns {{log: ReturnType<typeof createReadingLog>, previous: {first: string, last: string, days: number}|null, countsForStreak: boolean}} Resultado.
 */
export function markChapterRead(log, bookId, chapter, today) {
  const next = normalizeReadingLog(structuredClone(log));
  const key = chapterKey(bookId, chapter);
  const previous = next.chapters[key] ?? null;
  next.chapters[key] = previous
    ? {
      first: previous.first,
      last: today > previous.last ? today : previous.last,
      // Conta dias diferentes de leitura (reler no mesmo dia não soma).
      days: previous.days + (today > previous.last ? 1 : 0),
    }
    : { first: today, last: today, days: 1 };
  return { log: next, previous, countsForStreak: !previous || previous.first >= today };
}

/**
 * Descreve quando foi a leitura, para a frase do aviso.
 * @param {string} day Dia da leitura (AAAA-MM-DD).
 * @param {string} today Dia atual (AAAA-MM-DD).
 * @returns {string} "hoje", "ontem", "em 15 de dezembro" ou "em 15 de dezembro de 2025".
 */
export function describeReadDay(day, today) {
  if (day === today) {
    return 'hoje';
  }
  const [year, month, date] = day.split('-').map(Number);
  const [todayYear, todayMonth, todayDate] = today.split('-').map(Number);
  const yesterday = new Date(todayYear, todayMonth - 1, todayDate - 1, 12);
  if (yesterday.getFullYear() === year && yesterday.getMonth() === month - 1 && yesterday.getDate() === date) {
    return 'ontem';
  }
  return `em ${date} de ${MONTHS[month - 1]}${year === todayYear ? '' : ` de ${year}`}`;
}

/**
 * Procura, a partir do capítulo atual, o próximo capítulo que a pessoa ainda não leu,
 * seguindo a ordem da Bíblia e voltando ao começo se preciso. Devolve null se leu tudo.
 * @param {ReturnType<typeof createReadingLog>} log Registro.
 * @param {Array<{id: string, chapters: Array<number|string>}>} books Livros na ordem de leitura, com seus capítulos.
 * @param {string} bookId Livro atual.
 * @param {number|string} chapter Capítulo atual.
 * @returns {{bookId: string, chapter: number}|null} Próximo capítulo não lido.
 */
export function findNextUnreadChapter(log, books, bookId, chapter) {
  const sequence = books.flatMap((book) => book.chapters.map((item) => ({ bookId: book.id, chapter: Number(item) })));
  if (sequence.length === 0) {
    return null;
  }
  const start = sequence.findIndex((item) => item.bookId === bookId && item.chapter === Number(chapter));
  for (let step = 1; step <= sequence.length; step += 1) {
    // Se o capítulo atual não estiver na lista (start = -1), começa do primeiro.
    const candidate = sequence[(start + step) % sequence.length];
    if (!log.chapters[chapterKey(candidate.bookId, candidate.chapter)]) {
      return candidate;
    }
  }
  return null;
}
