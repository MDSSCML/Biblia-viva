/**
 * Normaliza texto para que buscas não dependam de acentos, caixa ou espaços.
 * @param {string} text Texto original.
 * @returns {string} Texto em minúsculas, sem diacríticos e com espaços uniformes.
 */
export function normalizeText(text) {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export const bibleTopics = [
  { id: 'amor', label: 'Amor', terms: ['amor', 'amar', 'ama', 'amou', 'amado', 'amados'] },
  { id: 'forca', label: 'Força', terms: ['força', 'forte', 'fortaleza', 'fortalecer', 'fortalece', 'poder'] },
  { id: 'cura', label: 'Cura', terms: ['cura', 'curar', 'curou', 'curado', 'sarar', 'sarou', 'saúde'] },
  { id: 'ansiedade', label: 'Ansiedade', terms: ['ansiedade', 'ansioso', 'ansiosa', 'ansiosos', 'ansiosas', 'preocupação', 'preocupações', 'preocupado', 'preocupados', 'preocupada', 'preocupadas', 'inquietação', 'inquieto'] },
  { id: 'tempos-dificeis', label: 'Tempos difíceis', terms: ['tribulação', 'aflição', 'angústia', 'sofrimento', 'provação', 'adversidade', 'dificuldade'] },
  { id: 'raiva', label: 'Raiva', terms: ['raiva', 'raivoso', 'raivosa', 'raivosos', 'raivosas', 'ira', 'irar', 'irado', 'irada', 'irados', 'iradas', 'irem se', 'irai vos', 'furor', 'fúria', 'furioso', 'furiosa', 'furiosos', 'furiosas', 'cólera', 'irritação', 'irritado', 'irritada', 'irritados', 'irritadas', 'zangado', 'zangada', 'zangados', 'zangadas', 'indignação', 'indignado', 'indignada', 'indignados', 'indignadas'], distinguishAccents: true },
  { id: 'vida', label: 'Vida', terms: ['vida', 'viver', 'vive', 'vivo', 'viva', 'vivem', 'vivendo'] },
  { id: 'fe', label: 'Fé', terms: ['fé', 'crer', 'creu', 'crê', 'creia', 'confiança', 'confiar', 'confia'] },
  { id: 'jesus', label: 'Jesus', terms: ['Jesus', 'Cristo', 'Messias', 'Salvador'] },
  { id: 'deus', label: 'Deus', terms: ['Deus', 'Senhor', 'Altíssimo', 'Criador'] },
  { id: 'a-biblia', label: 'A Bíblia', terms: ['Escritura', 'Escrituras', 'Palavra de Deus', 'Palavra do Senhor', 'Lei do Senhor'] },
  { id: 'dez-mandamentos', label: 'Os Dez Mandamentos', terms: ['outros deuses', 'imagem alguma', 'ídolo', 'prostrará diante deles', 'mau uso do nome', 'sábado', 'trabalhará seis dias', 'não matarás', 'você não matará', 'não adulterarás', 'não cometerá adultério', 'não furtarás', 'não furtará', 'dará falso testemunho', 'não cobiçarás', 'não cobiçará a casa', 'honre o seu pai'] },
  { id: 'amando-a-deus', label: 'Amando a Deus', terms: ['amarás o Senhor', 'amarás ao Senhor', 'amará o Senhor', 'ama o Senhor', 'ame o Senhor', 'ame ao Senhor', 'amar a Deus', 'amor a Deus', 'guardar os meus mandamentos'] },
  { id: 'amizade', label: 'Amizade', terms: ['amigo', 'amiga', 'amizade', 'companheiro', 'companheira'] },
  { id: 'morte', label: 'Morte', terms: ['morte', 'morrer', 'morreu', 'morto', 'mortos', 'sepultura'] },
  { id: 'familia', label: 'Família', terms: ['família', 'pai', 'mãe', 'filho', 'filha', 'filhos', 'irmão', 'irmã'] },
  { id: 'casamento', label: 'Casamento', terms: ['casamento', 'casar', 'casou', 'marido', 'esposa', 'esposo', 'uma só carne', 'noivo', 'noiva'] },
];

/**
 * Filtra os versos do capítulo atual por texto ou número do versículo.
 * @param {Array<{number: number, text: string}>} verses Versos carregados.
 * @param {string} query Texto digitado na busca.
 * @returns {Array<{number: number, text: string}>} Versos que correspondem à busca.
 */
export function searchChapter(verses, query) {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery || !Array.isArray(verses)) {
    return [];
  }

  if (/^\d+$/.test(normalizedQuery)) {
    return verses.filter((verse) => String(verse.number) === normalizedQuery);
  }

  return verses.filter((verse) => normalizeText(verse.text).includes(normalizedQuery));
}

/**
 * Busca texto em todos os livros de um corpus local mantendo referências completas.
 * @param {Array<{id: string, name: string, chapters: Array<{chapter: number, verses: Array<{number: number, text: string}>}>}>} books Livros disponíveis na tradução.
 * @param {string} query Texto procurado.
 * @param {{offset?: number, limit?: number}} options Janela de resultados.
 * @returns {{total: number, results: Array<object>}} Contagem total e página de resultados.
 */
export function searchBible(books, query, { offset = 0, limit = 50 } = {}) {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery || !Array.isArray(books)) {
    return { total: 0, results: [] };
  }
  const matches = collectBibleMatches(
    books,
    [normalizedQuery],
    (text, terms) => terms.some((term) => text.includes(term)),
  );
  return paginateBibleMatches(matches, { offset, limit });
}

/**
 * Busca versos que contenham qualquer termo, sem repetir correspondências do mesmo verso.
 * @param {Array<{id: string, name: string, chapters: Array<{chapter: number, verses: Array<{number: number, text: string}>}>}>} books Livros disponíveis na tradução.
 * @param {string[]} terms Palavras ou expressões relacionadas.
 * @param {{offset?: number, limit?: number, distinguishAccents?: boolean}} options Janela e distinção de acentos.
 * @returns {{total: number, results: Array<object>}} Contagem sem duplicatas e página de resultados.
 */
export function searchBibleByTerms(books, terms, { offset = 0, limit = 50, distinguishAccents = false } = {}) {
  if (!Array.isArray(terms) || terms.some((term) => typeof term !== 'string')) {
    throw new TypeError('Os termos da busca precisam ser uma lista de textos.');
  }
  const normalizeTerm = distinguishAccents
    ? (text) => text.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim()
    : normalizeText;
  const normalizedTerms = [...new Set(terms.map(normalizeTerm).filter(Boolean))];
  if (normalizedTerms.length === 0 || !Array.isArray(books)) {
    return { total: 0, results: [] };
  }
  const nonWordCharacters = distinguishAccents ? /[^\p{L}\p{N}]+/gu : /[^a-z0-9]+/g;
  const matches = collectBibleMatches(books, normalizedTerms, (text, terms, originalText) => {
    const searchText = distinguishAccents ? normalizeTerm(originalText) : text;
    const words = ` ${searchText.replace(nonWordCharacters, ' ').trim()} `;
    return terms.some((term) => {
      const phrase = term.replace(nonWordCharacters, ' ').trim();
      return phrase && words.includes(` ${phrase} `);
    });
  });
  return paginateBibleMatches(matches, { offset, limit });
}

/**
 * Coleta cada verso uma vez, mesmo quando ele corresponde a mais de um termo.
 * @param {Array<object>} books Corpus em ordem canônica.
 * @param {string[]} terms Termos normalizados.
 * @param {(text: string, terms: string[], originalText: string) => boolean} matchTerms Regra de correspondência escolhida pela busca.
 * @returns {Array<object>} Versos que correspondem à busca.
 */
function collectBibleMatches(books, terms, matchTerms) {
  const matches = [];
  for (const book of books) {
    if (!book || typeof book.id !== 'string' || typeof book.name !== 'string' || !Array.isArray(book.chapters)) {
      continue;
    }
    for (const chapter of book.chapters) {
      if (!chapter || !Array.isArray(chapter.verses)) {
        continue;
      }
      for (const verse of chapter.verses) {
        const normalizedVerse = verse ? normalizeText(verse.text) : '';
        if (normalizedVerse && matchTerms(normalizedVerse, terms, verse.text)) {
          matches.push({
            bookId: book.id,
            bookName: book.name,
            chapter: Number(chapter.chapter),
            number: Number(verse.number),
            text: verse.text,
          });
        }
      }
    }
  }
  return matches;
}

/**
 * Aplica offset e limite sem alterar a contagem total das correspondências.
 * @param {Array<object>} matches Versos na ordem canônica.
 * @param {{offset?: number, limit?: number}} options Janela de resultados.
 * @returns {{total: number, results: Array<object>}} Total e página selecionada.
 */
function paginateBibleMatches(matches, { offset = 0, limit = 50 } = {}) {
  // A interface pede páginas pequenas para não criar centenas de nós DOM de uma vez.
  const safeOffset = Number.isFinite(offset) ? Math.max(0, Math.floor(offset)) : 0;
  const safeLimit = Number.isFinite(limit) ? Math.max(0, Math.floor(limit)) : 50;
  return { total: matches.length, results: matches.slice(safeOffset, safeOffset + safeLimit) };
}

/**
 * Formata um versículo completo para compartilhar fora do aplicativo.
 * @param {{bookName: string, chapter: number, number: number, text: string}} verse Dados do versículo.
 * @returns {string} Referência, texto e nome da tradução.
 */
export function formatVerseForSharing(verse) {
  if (!verse || typeof verse.bookName !== 'string' || !verse.bookName.trim()
      || !Number.isInteger(verse.chapter) || verse.chapter < 1
      || !Number.isInteger(verse.number) || verse.number < 1
      || typeof verse.text !== 'string' || !verse.text.trim()) {
    throw new TypeError('Os dados do versículo não são válidos para compartilhamento.');
  }

  return `${verse.bookName.trim()} ${verse.chapter}:${verse.number}\n${verse.text.trim()}\n\nBíblia Portuguesa Mundial (BPM)`;
}

/**
 * Usa o compartilhamento nativo, a cópia para a área de transferência ou informa que só há texto manual.
 * @param {string} text Texto formatado para compartilhar.
 * @param {{share?: (text: string) => Promise<void>, copy?: (text: string) => Promise<void>}} actions Ações da plataforma.
 * @returns {Promise<'shared'|'copied'|'manual'>} Caminho usado para compartilhar.
 */
export async function shareVerseText(text, { share, copy } = {}) {
  return shareVerseContent(text, null, { share, copy });
}

/**
 * Prioriza enviar o cartão PNG e usa texto como alternativa em plataformas sem anexos.
 * @param {string} text Texto formatado do versículo.
 * @param {Blob|File|null} image Imagem pronta para compartilhamento, se houver.
 * @param {{shareImage?: (image: Blob|File) => Promise<void>, share?: (text: string) => Promise<void>, copy?: (text: string) => Promise<void>}} actions Ações disponíveis na plataforma.
 * @returns {Promise<'image-shared'|'shared'|'copied'|'manual'>} Caminho usado para compartilhar.
 */
export async function shareVerseContent(text, image, { shareImage, share, copy } = {}) {
  if (typeof text !== 'string' || !text.trim()) {
    throw new TypeError('O texto do versículo está vazio.');
  }
  if (image !== null && image !== undefined && typeof image !== 'object') {
    throw new TypeError('A imagem do versículo não é válida.');
  }
  if (shareImage !== undefined && typeof shareImage !== 'function') {
    throw new TypeError('A ação de compartilhamento de imagem não é válida.');
  }
  if (share !== undefined && typeof share !== 'function') {
    throw new TypeError('A ação de compartilhamento não é válida.');
  }
  if (copy !== undefined && typeof copy !== 'function') {
    throw new TypeError('A ação de cópia não é válida.');
  }

  if (image && shareImage) {
    await shareImage(image);
    return 'image-shared';
  }
  if (share) {
    await share(text);
    return 'shared';
  }
  if (copy) {
    await copy(text);
    return 'copied';
  }
  return 'manual';
}

/**
 * Valida e normaliza os dados de um backup, sem alterar o armazenamento.
 * @param {unknown} value Conteúdo JSON importado.
 * @param {string[]|null} availableBookIds Livros conhecidos, quando já carregados.
 * @returns {{favorites: Array<object>, notes: Record<string, string>, completedDays: number[], position: {bookId: string, chapter: number}|null}}
 */
export function validateBackup(value, availableBookIds = null) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || value.version !== 1) {
    throw new TypeError('O arquivo não é um backup Bíblia Viva compatível.');
  }
  if (typeof value.exportedAt !== 'string' || !Number.isFinite(Date.parse(value.exportedAt))) {
    throw new TypeError('O backup não contém uma data de exportação válida.');
  }

  const { favorites, notes, completedDays, position } = value;
  if (!Array.isArray(favorites) || !notes || typeof notes !== 'object' || Array.isArray(notes)
      || !Array.isArray(completedDays)) {
    throw new TypeError('O backup contém coleções inválidas.');
  }

  const validBookId = (bookId) => typeof bookId === 'string' && /^[A-Za-z0-9]+$/.test(bookId)
    && (!availableBookIds || availableBookIds.includes(bookId));
  const validVerseKey = (key) => typeof key === 'string'
    && /^[A-Za-z0-9]+\.\d+\.\d+$/.test(key)
    && validBookId(key.split('.')[0]);
  const favoriteKeys = new Set();
  const checkedFavorites = favorites.map((favorite) => {
    if (!favorite || typeof favorite !== 'object' || Array.isArray(favorite)
        || !validBookId(favorite.bookId)
        || !Number.isInteger(favorite.chapter) || favorite.chapter < 1 || favorite.chapter > 150
        || !Number.isInteger(favorite.number) || favorite.number < 1 || favorite.number > 200
        || favorite.key !== `${favorite.bookId}.${favorite.chapter}.${favorite.number}`
        || favoriteKeys.has(favorite.key)
        || typeof favorite.bookName !== 'string' || typeof favorite.text !== 'string') {
      throw new TypeError('O backup contém um favorito inválido.');
    }
    favoriteKeys.add(favorite.key);
    return { ...favorite };
  });

  const checkedNotes = {};
  for (const [key, text] of Object.entries(notes)) {
    if (!validVerseKey(key) || typeof text !== 'string' || text.length > 2000) {
      throw new TypeError('O backup contém uma anotação inválida.');
    }
    checkedNotes[key] = text;
  }

  const checkedDays = [...new Set(completedDays)];
  if (checkedDays.length !== completedDays.length
      || checkedDays.some((day) => !Number.isInteger(day) || day < 1 || day > 7)) {
    throw new TypeError('O backup contém progresso de leitura inválido.');
  }

  let checkedPosition = null;
  if (position !== null) {
    if (!position || typeof position !== 'object' || Array.isArray(position)
        || !validBookId(position.bookId)
        || !Number.isInteger(position.chapter) || position.chapter < 1 || position.chapter > 150) {
      throw new TypeError('O backup contém uma posição de leitura inválida.');
    }
    checkedPosition = { bookId: position.bookId, chapter: position.chapter };
  }

  return {
    favorites: checkedFavorites,
    notes: checkedNotes,
    completedDays: [...checkedDays].sort((a, b) => a - b),
    position: checkedPosition,
  };
}

/**
 * Cria uma representação de backup independente do estado mutável da aplicação.
 * @param {{favorites: Array<object>, notes: Record<string, string>, completedDays: number[], position: object|null}} data Dados locais.
 * @param {string} exportedAt Data/hora do backup.
 * @returns {object} Objeto pronto para serialização JSON.
 */
export function createBackup(data, exportedAt = new Date().toISOString()) {
  return {
    version: 1,
    exportedAt,
    favorites: data.favorites.map((item) => ({ ...item })),
    notes: { ...data.notes },
    completedDays: [...data.completedDays],
    position: data.position ? { ...data.position } : null,
  };
}

/**
 * Substitui um snapshot com uma única gravação, evitando atualizações parciais.
 * @param {{setItem: Function}} storage Armazenamento compatível com Storage.
 * @param {string} key Chave canônica do estado local.
 * @param {object} snapshot Dados completos a persistir.
 * @returns {void}
 */
export function persistSnapshot(storage, key, snapshot) {
  storage.setItem(key, JSON.stringify(snapshot));
}
