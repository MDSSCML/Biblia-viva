import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  bibleTopics,
  advanceDailyVerse,
  advanceDailyVerseWithLock,
  createBackup,
  dailyVerseReferences,
  formatVerseForSharing,
  normalizeText,
  persistSnapshot,
  prepareDailyCorpus,
  selectDailyVerse,
  searchBible,
  searchBibleByTerms,
  searchChapter,
  shareVerseContent,
  shareVerseText,
  validateBackup,
} from '../src/bible-core.mjs';
import { createVerseShareCard, validateVersePhoto } from '../src/share-card.mjs';

test('seleciona por dia local e muda em dias consecutivos inclusive na virada do ano', () => {
  // Prepara passagens distintas e horários do mesmo dia local.
  const verses = [{ number: 1, text: 'Primeiro' }, { number: 2, text: 'Segundo' }, { number: 3, text: 'Terceiro' }];
  const morning = new Date(2026, 11, 31, 8);
  const evening = new Date(2026, 11, 31, 23, 59);
  const tomorrow = new Date(2027, 0, 1, 0, 1);

  // Executa a seleção antes e depois da virada.
  const first = selectDailyVerse(verses, morning);
  const sameDay = selectDailyVerse(verses, evening);
  const next = selectDailyVerse(verses, tomorrow);

  // Confere estabilidade durante o dia, troca diária e erro explícito.
  assert.deepEqual(first, sameDay);
  assert.notDeepEqual(first, next);
  assert.notDeepEqual(selectDailyVerse(verses, new Date(2024, 1, 29)), selectDailyVerse(verses, new Date(2024, 2, 1)));
  assert.notDeepEqual(selectDailyVerse(verses, new Date(2026, 2, 8, 1)), selectDailyVerse(verses, new Date(2026, 2, 9, 1)));
  assert.throws(() => selectDailyVerse([], morning), /versículos/);
  assert.throws(() => selectDailyVerse(verses, new Date(NaN)), /data/i);
});

const corpusSource = readFileSync(new URL('../corpus/por-bpm.usfx.xml', import.meta.url), 'utf8');
const corpusBooks = readCorpusBooks();

function dailyStorage() {
  let value = null;
  return {
    getItem: () => value,
    setItem: (_, next) => { value = next; },
  };
}

function smallDailyCorpus() {
  // Mantém as referências antigas e três opções novas para alcançar o fim rapidamente.
  return prepareDailyCorpus([
    ...dailyVerseReferences.map((verse) => ({ ...verse, text: 'Texto antigo.' })),
    ...[1, 2, 3].map((number) => ({ bookId: 'GEN', bookName: 'Gênesis', chapter: 1, number, text: `Texto ${number}.` })),
  ]);
}

test('migra a passagem exibida e esgota as novas referências sem repetir as antigas', () => {
  // Prepara um corpus pequeno, armazenamento isolado e datas consecutivas.
  const corpus = smallDailyCorpus();
  const storage = dailyStorage();
  const start = new Date(2026, 11, 31, 12);
  const legacyKeys = new Set(dailyVerseReferences.map((item) => `${item.bookId}.${item.chapter}.${item.number}`));
  const keyOf = (item) => `${item.bookId}.${item.chapter}.${item.number}`;

  // Executa a migração, uma releitura no mesmo dia e os dias seguintes.
  const first = advanceDailyVerse(storage, 'daily', corpus, start, () => 0);
  const same = advanceDailyVerse(storage, 'daily', corpus, new Date(2026, 11, 31, 23), () => 0.9);
  const next = [1, 2, 3].map((day) => advanceDailyVerse(storage, 'daily', corpus, new Date(2027, 0, day), () => 0));
  const exhausted = advanceDailyVerse(storage, 'daily', corpus, new Date(2027, 0, 4));

  // Confere migração, estabilidade, exclusão das 12 antigas e esgotamento persistente.
  assert.equal(keyOf(first.verse), keyOf(selectDailyVerse(dailyVerseReferences, start)));
  assert.deepEqual(same, first);
  assert.equal(new Set(next.map(({ verse }) => keyOf(verse))).size, 3);
  assert.ok(next.every(({ verse }) => !legacyKeys.has(keyOf(verse))));
  assert.deepEqual(exhausted, { verse: null, exhausted: true });
  assert.deepEqual(advanceDailyVerse(storage, 'daily', corpus, new Date(2027, 0, 4)), exhausted);
  assert.throws(() => advanceDailyVerse(storage, 'daily', corpus, new Date(2027, 0, 3)), /retrocedeu/);
});

test('mantém a ordem aleatória entre sessões e usa somente uma passagem ao voltar após dias ausentes', () => {
  // Prepara dois dispositivos com sorteios diferentes.
  const corpus = smallDailyCorpus();
  const a = dailyStorage();
  const b = dailyStorage();
  const date = new Date(2024, 1, 28);
  advanceDailyVerse(a, 'daily', corpus, date, () => 0);
  advanceDailyVerse(b, 'daily', corpus, date, () => 0.999);

  // Executa avanços no dia bissexto e depois de um intervalo sem acesso.
  const firstA = advanceDailyVerse(a, 'daily', corpus, new Date(2024, 1, 29));
  const firstB = advanceDailyVerse(b, 'daily', corpus, new Date(2024, 1, 29));
  const resumed = advanceDailyVerse(a, 'daily', corpus, new Date(2024, 2, 10));

  // Confere ordens diferentes, permanência no dia e apenas um avanço por acesso.
  assert.notDeepEqual(firstA, firstB);
  assert.deepEqual(advanceDailyVerse(a, 'daily', corpus, new Date(2024, 2, 10, 23)), resumed);
  assert.notDeepEqual(firstA, resumed);
  assert.equal(JSON.parse(a.getItem('daily')).index, 2);
});

test('recusa estado corrompido, versão incompatível e corpus alterado sem substituí-los', () => {
  // Prepara um estado válido e variações inválidas.
  const corpus = smallDailyCorpus();
  const storage = dailyStorage();
  const date = new Date(2026, 0, 1);
  advanceDailyVerse(storage, 'daily', corpus, date, () => 0);
  const valid = storage.getItem('daily');
  const altered = JSON.parse(valid);
  altered.index = 2;
  const future = JSON.parse(valid);
  future.version = 2;
  const changedCorpus = prepareDailyCorpus([
    ...dailyVerseReferences.map((verse) => ({ ...verse, text: 'Texto antigo.' })),
    { bookId: 'EXO', bookName: 'Êxodo', chapter: 1, number: 1, text: 'Outro.' },
  ]);

  // Executa e confere que nenhuma falha recria ou sobrescreve o histórico.
  for (const invalid of ['{', JSON.stringify(altered), JSON.stringify(future)]) {
    storage.setItem('daily', invalid);
    assert.throws(() => advanceDailyVerse(storage, 'daily', corpus, date), /corrompido/);
    assert.equal(storage.getItem('daily'), invalid);
  }
  storage.setItem('daily', valid);
  assert.throws(() => advanceDailyVerse(storage, 'daily', changedCorpus, date), /incompatível/);
  assert.equal(storage.getItem('daily'), valid);
});

test('não exibe passagem quando leitura, gravação ou confirmação do armazenamento falha', () => {
  // Prepara armazenamento indisponível e que descarta a gravação.
  const corpus = smallDailyCorpus();
  const date = new Date(2026, 0, 1);
  const readFailure = { getItem() { throw new Error('leitura bloqueada'); } };
  const writeFailure = { getItem: () => null, setItem() { throw new Error('gravação bloqueada'); } };
  const noPersist = { getItem: () => null, setItem() {} };

  // Executa e confere a propagação explícita das falhas.
  assert.throws(() => advanceDailyVerse(readFailure, 'daily', corpus, date), /leitura bloqueada/);
  assert.throws(() => advanceDailyVerse(writeFailure, 'daily', corpus, date), /gravação bloqueada/);
  assert.throws(() => advanceDailyVerse(noPersist, 'daily', corpus, date), /confirmar/);
  assert.throws(() => advanceDailyVerse(dailyStorage(), 'daily', corpus, new Date(NaN)), /Data local/);
});

test('serializa solicitações de abas simuladas e rejeita ausência de Web Locks', async () => {
  // Prepara um bloqueio falso FIFO e armazenamento compartilhado.
  const corpus = smallDailyCorpus();
  const storage = dailyStorage();
  let queue = Promise.resolve();
  const locks = { request: (_, action) => {
    const request = queue.then(action);
    queue = request.catch(() => {});
    return request;
  } };
  const date = () => new Date(2026, 0, 1);

  // Executa solicitações simultâneas e uma tentativa sem bloqueio.
  const [a, b] = await Promise.all([
    advanceDailyVerseWithLock(locks, () => storage, 'daily', corpus, date),
    advanceDailyVerseWithLock(locks, () => storage, 'daily', corpus, date),
  ]);

  // Confere que as duas abas recebem o mesmo resultado persistido.
  assert.deepEqual(a.result, b.result);
  assert.equal(JSON.parse(storage.getItem('daily')).index, 0);
  await assert.rejects(advanceDailyVerseWithLock(null, () => storage, 'daily', corpus, date), /Web Locks/);
});

test('prepara o corpus inteiro e impede referências duplicadas ou ausentes', () => {
  // Prepara todas as referências reais lidas do arquivo local.
  const verses = corpusBooks.flatMap((book) => book.chapters.flatMap((chapter) => chapter.verses.map((verse) => ({
    bookId: book.id, bookName: book.name, chapter: chapter.chapter, ...verse,
  }))));

  // Executa a indexação integral e confere os casos inválidos.
  const corpus = prepareDailyCorpus(verses);
  assert.equal(corpus.keys.length, verses.length);
  assert.ok(corpus.keys.length > 30000);
  assert.throws(() => prepareDailyCorpus([...verses, verses[0]]), /duplicada/);
  assert.throws(() => prepareDailyCorpus(verses.filter((verse) => verse.bookId !== 'JHN')), /anteriores/);
});

test('encontra no corpus BPM todas as passagens escolhidas para o versículo diário', () => {
  // Prepara as referências usadas pelo cartão e sua lista de identificadores únicos.
  const keys = dailyVerseReferences.map(({ bookId, chapter, number }) => `${bookId}.${chapter}.${number}`);

  // Confere cada passagem diretamente no corpus local.
  assert.ok(keys.length > 1);
  assert.equal(new Set(keys).size, keys.length);
  for (const reference of dailyVerseReferences) {
    const book = corpusBooks.find(({ id }) => id === reference.bookId);
    const chapter = book?.chapters.find((item) => item.chapter === reference.chapter);
    const verse = chapter?.verses.find((item) => item.number === reference.number);
    assert.ok(verse?.text, `${reference.bookName} ${reference.chapter}:${reference.number}`);
  }
});

/**
 * Lê os versículos do corpus BPM para testar os termos contra os dados reais usados pelo app.
 * @returns {Array<object>} Corpus organizado por livro, capítulo e versículo.
 */
function readCorpusBooks() {
  const booksById = new Map();
  const versePattern = /<v\b[^>]*\bbcv="([A-Z0-9]+)\.(\d+)\.(\d+)"[^>]*\/>([\s\S]*?)(?=<v\b|<ve\b|$)/g;
  for (const match of corpusSource.matchAll(versePattern)) {
    const [, bookId, chapterValue, numberValue, rawText] = match;
    const text = rawText
      .replace(/<(f|x|fig|id|ide|h|toc|rem|s|r|mt)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/\s+/g, ' ')
      .trim();
    if (!text) {
      continue;
    }

    if (!booksById.has(bookId)) {
      booksById.set(bookId, { id: bookId, name: bookId, chapters: new Map() });
    }
    const book = booksById.get(bookId);
    const chapterNumber = Number(chapterValue);
    if (!book.chapters.has(chapterNumber)) {
      book.chapters.set(chapterNumber, { chapter: chapterNumber, verses: [] });
    }
    book.chapters.get(chapterNumber).verses.push({
      number: Number(numberValue),
      text,
    });
  }

  return [...booksById.values()].map((book) => ({
    ...book,
    chapters: [...book.chapters.values()],
  }));
}

/**
 * Cria APIs mínimas de Canvas e File para testar a arte sem abrir um navegador.
 * @param {{blob?: Blob|null, contextAvailable?: boolean}} options Respostas simuladas das APIs.
 * @returns {{documentObject: Document, fileConstructor: typeof File, drawnTexts: string[], drawnTextDetails: object[], drawnImages: unknown[][], canvas: HTMLCanvasElement}} Dependências falsas e desenhos registrados.
 */
function createCanvasTestEnvironment({ blob = new Blob(['png'], { type: 'image/png' }), contextAvailable = true } = {}) {
  const drawnTexts = [];
  const drawnTextDetails = [];
  const drawnImages = [];
  const drawnArcs = [];
  const context = contextAvailable
    ? {
      font: '',
      fillStyle: '',
      textAlign: '',
      measureText: (text) => ({ width: text.length * 10 }),
      fillRect: () => {},
      beginPath: () => {},
      arc: (...args) => drawnArcs.push(args),
      fill: () => {},
      fillText(text, x, y) {
        drawnTexts.push(text);
        drawnTextDetails.push({ text, x, y, font: this.font });
      },
      drawImage: (...args) => drawnImages.push(args),
    }
    : null;
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => context,
    toBlob: (callback) => callback(blob),
  };
  class TestFile {
    constructor(parts, name, options) {
      this.parts = parts;
      this.name = name;
      this.type = options.type;
    }
  }
  return {
    documentObject: { createElement: () => canvas },
    fileConstructor: TestFile,
    drawnTexts,
    drawnTextDetails,
    drawnImages,
    drawnArcs,
    canvas,
  };
}

test('normaliza acentos e diferenças entre maiúsculas e minúsculas', () => {
  // Prepara um texto com acentos e caixa mista.
  const text = '  JESÚS, São João!  ';

  // Executa a normalização.
  const result = normalizeText(text);

  // Confere o texto sem acentos e em minúsculas.
  assert.equal(result, 'jesus, sao joao!');
});

test('reduz espaços repetidos e trata tabulações como espaços', () => {
  // Prepara um texto com espaços, tabulação e quebras de linha.
  const text = '  No\tprincípio \n era   o Verbo.  ';

  // Executa a normalização.
  const result = normalizeText(text);

  // Confere que os espaços foram aparados e reduzidos a um.
  assert.equal(result, 'no principio era o verbo.');
});

test('normaliza texto vazio sem produzir conteúdo', () => {
  // Prepara uma entrada vazia.
  const text = '';

  // Executa a normalização.
  const result = normalizeText(text);

  // Confere que continua vazia.
  assert.equal(result, '');
});

test('encontra versos por trecho textual sem diferenciar acentos ou caixa', () => {
  // Prepara versos de exemplo e uma consulta sem acento.
  const verses = [
    { number: 1, text: 'No princípio criou Deus os céus e a terra.' },
    { number: 2, text: 'E a terra era sem forma e vazia.' },
    { number: 3, text: 'Disse Deus: Haja luz; e houve luz.' },
  ];
  const query = 'DEUS: haja LUZ';

  // Executa a busca.
  const result = searchChapter(verses, query);

  // Confere que somente o verso correspondente foi retornado.
  assert.deepEqual(result, [verses[2]]);
});

test('encontra um verso pelo número', () => {
  // Prepara versos sem números em seus textos e consulta o número do verso.
  const verses = [
    { number: 1, text: 'No princípio criou o céu.' },
    { number: 2, text: 'A terra estava vazia.' },
    { number: 3, text: 'A luz apareceu.' },
  ];
  const query = '2';

  // Executa a busca.
  const result = searchChapter(verses, query);

  // Confere que o verso de número 2 foi retornado.
  assert.deepEqual(result, [verses[1]]);
});

test('retorna lista vazia quando a consulta está vazia ou contém apenas espaços', () => {
  // Prepara versos e duas consultas vazias.
  const verses = [{ number: 1, text: 'No princípio.' }];

  // Executa a busca para ambas as consultas.
  const emptyResult = searchChapter(verses, '');
  const spacesResult = searchChapter(verses, '   \t ');

  // Confere que nenhuma consulta vazia retorna resultados.
  assert.deepEqual(emptyResult, []);
  assert.deepEqual(spacesResult, []);
});

test('retorna lista vazia quando não há versos', () => {
  // Prepara uma lista vazia de versos e uma consulta válida.
  const verses = [];

  // Executa a busca sem dados.
  const result = searchChapter(verses, 'princípio');

  // Confere que a busca não falha e não encontra resultados.
  assert.deepEqual(result, []);
});

test('busca em todos os livros sem diferenciar acentos ou caixa e retorna referências', () => {
  // Prepara um corpus sintético que representa mais de um livro e capítulo.
  const books = [
    {
      id: 'GEN',
      name: 'Gênesis',
      chapters: [
        { chapter: 1, verses: [{ number: 1, text: 'No princípio criou Deus.' }] },
        { chapter: 2, verses: [{ number: 1, text: 'Deus descansou no sétimo dia.' }] },
      ],
    },
    {
      id: 'JHN',
      name: 'João',
      chapters: [{ chapter: 1, verses: [{ number: 1, text: 'No PRINCÍPIO era o Verbo.' }] }],
    },
  ];

  // Executa a busca global com consulta sem acento.
  const result = searchBible(books, 'principio');

  // Confere ocorrências de livros distintos e suas referências completas.
  assert.equal(result.total, 2);
  assert.deepEqual(result.results.map(({ bookId, bookName, chapter, number }) => (
    { bookId, bookName, chapter, number }
  )), [
    { bookId: 'GEN', bookName: 'Gênesis', chapter: 1, number: 1 },
    { bookId: 'JHN', bookName: 'João', chapter: 1, number: 1 },
  ]);
});

test('pagina resultados globais sem alterar a contagem total', () => {
  // Prepara cinco ocorrências em uma ordem determinística.
  const books = [{
    id: 'PSA',
    name: 'Salmos',
    chapters: [{
      chapter: 1,
      verses: Array.from({ length: 5 }, (_, index) => ({
        number: index + 1,
        text: 'A esperança permanece.',
      })),
    }],
  }];

  // Executa duas páginas pequenas para simular carregar mais.
  const firstPage = searchBible(books, 'esperança', { offset: 0, limit: 2 });
  const secondPage = searchBible(books, 'esperança', { offset: 2, limit: 2 });

  // Confere tamanho, contagem comum e continuidade sem repetição.
  assert.equal(firstPage.total, 5);
  assert.equal(secondPage.total, 5);
  assert.deepEqual(firstPage.results.map((verse) => verse.number), [1, 2]);
  assert.deepEqual(secondPage.results.map((verse) => verse.number), [3, 4]);
});

test('busca por vários termos sem duplicar versos e mantém a paginação completa', () => {
  // Prepara um corpus com versos que correspondem a um ou mais termos.
  const books = [{
    id: 'GEN',
    name: 'Gênesis',
    chapters: [{
      chapter: 1,
      verses: [
        { number: 1, text: 'O amor e a fé permanecem.' },
        { number: 2, text: 'O amor traz esperança.' },
        { number: 3, text: 'A fé nos fortalece.' },
        { number: 4, text: 'A felicidade permanece.' },
      ],
    }],
  }];

  // Busca termos repetidos e com variação de caixa em duas páginas.
  const firstPage = searchBibleByTerms(books, ['AMOR', 'fé', 'amor'], { offset: 0, limit: 2 });
  const secondPage = searchBibleByTerms(books, ['amor', 'FÉ'], { offset: 2, limit: 2 });

  // Confere total sem duplicatas, ordem estável e continuidade entre páginas.
  assert.equal(firstPage.total, 3);
  assert.equal(secondPage.total, 3);
  assert.deepEqual(firstPage.results.map((verse) => verse.number), [1, 2]);
  assert.deepEqual(secondPage.results.map((verse) => verse.number), [3]);
  assert.deepEqual(searchBibleByTerms(books, []), { total: 0, results: [] });
  assert.throws(() => searchBibleByTerms(books, 'amor'), /lista de textos/);
});

test('distingue ira de irá ao buscar o tema Raiva no corpus e em todas as páginas', () => {
  // Prepara o tema, um verbo de movimento e palavras relacionadas à raiva.
  const topic = bibleTopics.find(({ id }) => id === 'raiva');
  assert.ok(topic);
  const books = [{
    id: 'TEST',
    name: 'Teste',
    chapters: [{
      chapter: 1,
      verses: [
        { number: 1, text: 'Ele irá em paz.' },
        { number: 2, text: 'A sua IRA se acendeu.' },
        { number: 3, text: 'A raiva aumenta.' },
        { number: 4, text: 'Evite a co\u0301lera e o furor.' },
        { number: 5, text: 'O viajante irá embora cheio de ira.' },
      ],
    }],
  }];

  // Executa duas páginas e uma busca em todo o corpus com a regra do tema.
  const options = { distinguishAccents: topic.distinguishAccents };
  const first = searchBibleByTerms(books, topic.terms, { ...options, offset: 0, limit: 2 });
  const second = searchBibleByTerms(books, topic.terms, { ...options, offset: 2, limit: 2 });
  const corpus = searchBibleByTerms(corpusBooks, topic.terms, { ...options, limit: 100000 });
  const references = new Set(corpus.results.map(({ bookId, chapter, number }) => (
    `${bookId} ${chapter}:${number}`
  )));

  // Confere que o verbo isolado é excluído sem perder ira, raiva, cólera e furor.
  assert.equal(first.total, 4);
  assert.deepEqual(first.results.map(({ number }) => number), [2, 3]);
  assert.deepEqual(second.results.map(({ number }) => number), [4, 5]);
  assert.deepEqual(searchBibleByTerms(books, ['colera']).results.map(({ number }) => number), [4]);
  assert.equal(references.has('GEN 15:15'), false);
  assert.equal(references.has('GEN 27:45'), true);
  assert.equal(references.has('PRO 15:1'), true);
  assert.equal(references.has('GEN 4:5'), true);
  assert.equal(references.has('GEN 27:44'), true);
  assert.equal(references.has('1SA 18:8'), true);
  assert.equal(references.has('EPH 4:26'), true);
  assert.equal(references.has('JAS 1:19'), true);
});

test('encontra todos os mandamentos de Êxodo 20 no texto BPM', () => {
  // Prepara o tema e consulta o corpus BPM completo.
  const topic = bibleTopics.find(({ id }) => id === 'dez-mandamentos');

  // Executa a busca com os termos associados ao tema em todos os livros.
  assert.ok(topic);
  const result = searchBibleByTerms(corpusBooks, topic.terms, { limit: 100000 });
  const exodusNumbers = result.results
    .filter(({ bookId, chapter }) => bookId === 'EXO' && chapter === 20)
    .map(({ number }) => number)
    .sort((left, right) => left - right);

  // Confere os mandamentos e não inclui a explicação do versículo 6.
  assert.deepEqual(exodusNumbers, [3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]);
});

test('encontra exemplos centrais de outros temas no texto BPM', () => {
  // Prepara referências esperadas a partir de passagens centrais da tradução.
  const examples = [
    { topicId: 'amor', reference: '1JN 4:8' },
    { topicId: 'forca', reference: 'PSA 28:7' },
    { topicId: 'cura', reference: 'EXO 15:26' },
    { topicId: 'ansiedade', reference: 'PHP 4:6' },
    { topicId: 'ansiedade', reference: '1PE 5:7' },
    { topicId: 'tempos-dificeis', reference: 'EXO 3:7' },
    { topicId: 'raiva', reference: 'PRO 15:1' },
    { topicId: 'fe', reference: 'ROM 1:17' },
    { topicId: 'a-biblia', reference: '2TI 3:16' },
    { topicId: 'amizade', reference: 'PRO 17:17' },
    { topicId: 'casamento', reference: 'GEN 2:24' },
    { topicId: 'amando-a-deus', reference: 'DEU 6:5' },
    { topicId: 'amando-a-deus', reference: 'MAT 22:37' },
  ];

  // Busca cada tema no corpus completo apenas uma vez.
  const resultsByTopic = new Map();
  for (const example of examples) {
    const topic = bibleTopics.find(({ id }) => id === example.topicId);
    assert.ok(topic, `Tema ausente: ${example.topicId}`);
    if (!resultsByTopic.has(example.topicId)) {
      const result = searchBibleByTerms(corpusBooks, topic.terms, { limit: 100000 });
      resultsByTopic.set(example.topicId, new Set(result.results.map(({ bookId, chapter, number }) => (
        `${bookId} ${chapter}:${number}`
      ))));
    }

    // Confere que cada passagem central está presente no resultado completo do tema.
    assert.ok(resultsByTopic.get(example.topicId).has(example.reference),
      `${example.topicId} não encontrou ${example.reference}`);
  }
});

test('não associa Gênesis 4:26 aos Dez Mandamentos', () => {
  // Prepara os resultados do tema usando todos os versículos do corpus BPM.
  const topic = bibleTopics.find(({ id }) => id === 'dez-mandamentos');

  // Executa a busca integral e verifica as referências que antes eram falsos positivos.
  assert.ok(topic);
  const result = searchBibleByTerms(corpusBooks, topic.terms, { limit: 100000 });
  const references = new Set(result.results.map(({ bookId, chapter, number }) => (
    `${bookId} ${chapter}:${number}`
  )));
  assert.equal(references.has('GEN 4:26'), false);
  assert.equal(references.has('GEN 26:5'), false);
  assert.equal(references.has('1KI 1:51'), false);
});

test('busca global retorna resultados vazios para consulta vazia ou corpus ausente', () => {
  // Prepara uma consulta composta por espaços e a ausência de livros.
  const emptyQuery = searchBible([{ id: 'GEN', name: 'Gênesis', chapters: [] }], '   ');
  const emptyCorpus = searchBible([], 'palavra');

  // Confere que não há exceção nem resultados inventados.
  assert.deepEqual(emptyQuery, { total: 0, results: [] });
  assert.deepEqual(emptyCorpus, { total: 0, results: [] });
});

test('formata o texto compartilhado com referência e tradução', () => {
  // Prepara um versículo com espaços extras.
  const verse = {
    bookName: '  João ',
    chapter: 3,
    number: 16,
    text: '  Porque Deus amou o mundo.  ',
  };

  // Formata o texto que será enviado ao menu de compartilhamento ou copiado.
  const result = formatVerseForSharing(verse);

  // Confere referência, texto e identificação da tradução.
  assert.equal(result, 'João 3:16\nPorque Deus amou o mundo.\n\nBíblia Portuguesa Mundial (BPM)');
});

test('inclui data e hora locais no texto do versículo diário', () => {
  // Usa um instante local com minutos que precisam de zero à esquerda.
  const verse = {
    bookName: 'João', chapter: 3, number: 16, text: 'Texto.',
    dailySharedAt: new Date(2026, 11, 11, 9, 5),
  };

  const result = formatVerseForSharing(verse);

  assert.equal(result, 'Versículo do dia\n11/12/2026 às 09:05\n\nJoão 3:16\nTexto.\n\nBíblia Portuguesa Mundial (BPM)');
  assert.throws(() => formatVerseForSharing({ ...verse, dailySharedAt: new Date(NaN) }), /data/i);
});

test('rejeita dados incompletos ao formatar um versículo para compartilhar', () => {
  // Prepara dados de referência e texto inválidos.
  const invalidVerses = [
    { bookName: 'João', chapter: 0, number: 16, text: 'Texto.' },
    { bookName: 'João', chapter: 3, number: 0, text: 'Texto.' },
    { bookName: 'João', chapter: 3, number: 16, text: '  ' },
  ];

  // Confere que nenhum conteúdo sem referência válida pode ser compartilhado.
  for (const verse of invalidVerses) {
    assert.throws(() => formatVerseForSharing(verse), /dados do versículo não são válidos/);
  }
});

test('usa o compartilhamento nativo antes da cópia quando ambos estão disponíveis', async () => {
  // Prepara ações simuladas para os dois recursos do dispositivo.
  const calls = [];

  // Executa o compartilhamento com ambas as opções disponíveis.
  const result = await shareVerseText('João 3:16\nTexto.', {
    share: async (text) => calls.push(['share', text]),
    copy: async (text) => calls.push(['copy', text]),
  });

  // Confere que o menu nativo foi escolhido e a área de transferência não foi usada.
  assert.equal(result, 'shared');
  assert.deepEqual(calls, [['share', 'João 3:16\nTexto.']]);
});

test('copia o texto quando o compartilhamento nativo não está disponível', async () => {
  // Prepara uma ação de cópia simulada.
  const copied = [];

  // Executa o fallback para a área de transferência.
  const result = await shareVerseText('João 3:16\nTexto.', {
    copy: async (text) => copied.push(text),
  });

  // Confere o resultado e o texto copiado.
  assert.equal(result, 'copied');
  assert.deepEqual(copied, ['João 3:16\nTexto.']);
});

test('retorna o modo manual se nenhum recurso de compartilhamento estiver disponível', async () => {
  // Executa sem APIs do dispositivo.
  const result = await shareVerseText('João 3:16\nTexto.');

  // Confere que a interface pode oferecer o texto para cópia manual.
  assert.equal(result, 'manual');
});

test('propaga falhas da ação de compartilhamento sem simular sucesso', async () => {
  // Prepara uma falha da plataforma para não indicar sucesso indevido.
  const failure = new Error('compartilhamento indisponível');

  // Confere que o erro continua disponível para a interface comunicar a falha.
  await assert.rejects(
    shareVerseText('João 3:16\nTexto.', { copy: async () => { throw failure; } }),
    failure,
  );
});

test('compartilha somente a imagem quando a ação de imagem está disponível', async () => {
  // Prepara um arquivo e ações simuladas para imagem, texto e cópia.
  const image = { name: 'versiculo.png' };
  const calls = [];

  // Executa o envio com todas as alternativas, verificando os argumentos da ação escolhida.
  const result = await shareVerseContent('João 3:16\nTexto.', image, {
    shareImage: async (file, ...extra) => calls.push(['image', file, ...extra]),
    share: async (text) => calls.push(['text', text]),
    copy: async (text) => calls.push(['copy', text]),
  });

  // Confere que a imagem é a única carga útil e que texto/cópia não são enviados junto.
  assert.equal(result, 'image-shared');
  assert.deepEqual(calls, [['image', image]]);
});

test('usa o compartilhamento de texto quando a plataforma não aceita anexar a imagem', async () => {
  // Prepara ações simuladas sem suporte para compartilhar arquivos.
  const calls = [];

  // Executa com imagem disponível, mas sem ação de envio de imagem.
  const result = await shareVerseContent('João 3:16\nTexto.', { name: 'versiculo.png' }, {
    share: async (text) => calls.push(text),
  });

  // Confere que o fallback envia o texto sem alegar que a imagem foi anexada.
  assert.equal(result, 'shared');
  assert.deepEqual(calls, ['João 3:16\nTexto.']);
});

test('gera um PNG com o texto integral e uma altura adequada a versículos longos', async () => {
  // Prepara um verso longo e APIs falsas que registram o texto desenhado.
  const words = Array.from({ length: 400 }, () => 'esperança');
  const verse = { bookName: 'Salmos', chapter: 119, number: 105, text: words.join(' ') };
  const environment = createCanvasTestEnvironment();

  // Gera o cartão sem rede ou dependência de navegador.
  const { blob, file } = await createVerseShareCard(verse, environment);
  const drawnVerse = environment.drawnTexts.filter((line) => line.startsWith('esperança')).join(' ').split(/\s+/);

  // Confere formato, referência no nome e preservação de cada palavra do texto.
  assert.equal(blob.type, 'image/png');
  assert.equal(file.name, 'biblia-viva-salmos-119-105.png');
  assert.ok(environment.canvas.height > 1350);
  assert.deepEqual(drawnVerse, words);
});

test('gera o cartão padrão sem os círculos decorativos no cabeçalho', async () => {
  // Prepara um versículo e um Canvas falso que registra círculos desenhados.
  const verse = { bookName: 'João', chapter: 3, number: 16, text: 'Porque Deus amou o mundo.' };
  const environment = createCanvasTestEnvironment();

  // Gera o cartão padrão, sem foto.
  await createVerseShareCard(verse, environment);

  // Confere que o cabeçalho não contém círculos ou pontos decorativos.
  assert.deepEqual(environment.drawnArcs, []);
  assert.ok(!environment.drawnTexts.includes('Versículo do dia'));
});

test('inclui data e hora do versículo diário no PNG com e sem foto', async () => {
  // Usa a mesma data local nas duas variações do cartão.
  const verse = {
    bookName: 'João', chapter: 3, number: 16, text: 'Texto.',
    dailySharedAt: new Date(2026, 11, 11, 9, 5),
  };
  for (const withPhoto of [false, true]) {
    const environment = createCanvasTestEnvironment();
    const options = withPhoto
      ? {
          ...environment,
          photoFile: { type: 'image/png', size: 1024 },
          imageBitmapConstructor: async () => ({ width: 100, height: 100, close() {} }),
        }
      : environment;

    await createVerseShareCard(verse, options);

    assert.ok(environment.drawnTexts.includes('Versículo do dia'));
    assert.ok(environment.drawnTexts.includes('11/12/2026 às 09:05'));
  }
});

test('destaca título e horário do versículo diário sem cortar conteúdo', async () => {
  // Prepara passagens curtas e longas, com e sem foto.
  for (const text of ['Texto.', Array.from({ length: 400 }, () => 'esperança').join(' ')]) {
    for (const withPhoto of [false, true]) {
      const verse = {
        bookName: 'João', chapter: 3, number: 16, text,
        dailySharedAt: new Date(2026, 11, 11, 9, 5),
      };
      const environment = createCanvasTestEnvironment();
      const options = withPhoto
        ? {
            ...environment,
            photoFile: { type: 'image/png', size: 1024 },
            imageBitmapConstructor: async () => ({ width: 100, height: 100, close() {} }),
          }
        : environment;

      // Gera o cartão com as APIs de desenho simuladas.
      await createVerseShareCard(verse, options);

      // Confere destaque, ordem de leitura e espaço até o fim do cartão.
      const title = environment.drawnTextDetails.find((item) => item.text === 'Versículo do dia');
      const time = environment.drawnTextDetails.find((item) => item.text === '11/12/2026 às 09:05');
      const footer = environment.drawnTextDetails.find((item) => item.text === 'BÍBLIA PORTUGUESA MUNDIAL · BPM');
      const verseLines = environment.drawnTextDetails.filter((item) => item.text === 'Texto.' || item.text.startsWith('esperança'));
      assert.ok(title && time && footer && verseLines.length);
      assert.deepEqual(verseLines.map((item) => item.text).join(' ').split(/\s+/), text.split(/\s+/));
      assert.ok(Number.parseInt(title.font.match(/(\d+)px/)[1], 10) >= 40);
      assert.ok(Number.parseInt(time.font.match(/(\d+)px/)[1], 10) >= 40);
      assert.ok(title.y - 40 > verseLines.at(-1).y);
      assert.ok(time.y - 40 > title.y);
      assert.ok(footer.y - 20 > time.y);
      assert.ok(footer.y < environment.canvas.height - 52);
    }
  }
});

test('informa falha quando Canvas não está disponível ou não produz um PNG', async () => {
  // Prepara ambientes simulados sem contexto de desenho ou sem imagem resultante.
  const unavailableCanvas = createCanvasTestEnvironment({ contextAvailable: false });
  const emptyPng = createCanvasTestEnvironment({ blob: null });
  const verse = { bookName: 'João', chapter: 3, number: 16, text: 'Porque Deus amou o mundo.' };

  // Executa a geração em cada estado de falha.
  const missingContext = createVerseShareCard(verse, unavailableCanvas);
  const missingPng = createVerseShareCard(verse, emptyPng);

  // Confere que nenhuma falha é convertida em imagem de sucesso.
  await assert.rejects(missingContext, /não foi possível preparar a imagem/i);
  await assert.rejects(missingPng, /não foi possível gerar a imagem/i);
});

test('informa falha quando o navegador não consegue abrir a foto selecionada', async () => {
  // Prepara um arquivo válido e uma plataforma simulada sem decodificador de imagem.
  const photoFile = { type: 'image/png', size: 1024 };
  const verse = { bookName: 'João', chapter: 3, number: 16, text: 'Porque Deus amou o mundo.' };
  const environment = createCanvasTestEnvironment();

  // Tenta gerar o cartão sem uma API capaz de decodificar a foto.
  const result = createVerseShareCard(verse, {
    ...environment,
    photoFile,
    imageBitmapConstructor: null,
  });

  // Confere que a falha é explícita em vez de gerar um cartão sem a foto selecionada.
  await assert.rejects(result, /não permite abrir a foto selecionada/i);
});

test('inclui a foto escolhida no cartão sem deformar e sinaliza no nome do PNG', async () => {
  // Prepara uma foto JPEG e um bitmap falso com proporção diferente da faixa do cartão.
  const photoFile = { type: 'image/jpeg', size: 2048, name: 'minha-foto.jpg' };
  const verse = { bookName: 'Salmos', chapter: 23, number: 1, text: 'O Senhor é o meu pastor.' };
  const environment = createCanvasTestEnvironment();
  let photoWasClosed = false;
  const bitmap = {
    width: 1600,
    height: 900,
    close: () => { photoWasClosed = true; },
  };

  // Gera o cartão com APIs de imagem simuladas e sem ler ou enviar arquivos reais.
  const { file } = await createVerseShareCard(verse, {
    ...environment,
    photoFile,
    imageBitmapConstructor: async (selectedPhoto) => {
      assert.equal(selectedPhoto, photoFile);
      return bitmap;
    },
  });

  // Confere o recorte central, o uso da foto e a liberação do bitmap.
  assert.equal(file.name, 'biblia-viva-salmos-23-1-com-foto.png');
  assert.equal(environment.drawnImages.length, 1);
  assert.equal(environment.drawnImages[0][0], bitmap);
  assert.equal(environment.drawnImages[0][5], 52);
  assert.equal(environment.drawnImages[0][6], 52);
  assert.equal(environment.drawnImages[0][7], 976);
  assert.equal(environment.drawnImages[0][8], 360);
  assert.ok(environment.drawnImages[0][3] > environment.drawnImages[0][4]);
  assert.ok(Math.abs(
    (environment.drawnImages[0][3] / environment.drawnImages[0][4]) - (976 / 360),
  ) < 0.0001);
  assert.equal(photoWasClosed, true);
});

test('rejeita foto fora dos formatos aceitos ou acima de 10 MB', () => {
  // Prepara arquivos simulados incompatíveis com o limite do cartão.
  const unsupportedPhoto = { type: 'image/svg+xml', size: 1024 };
  const oversizedPhoto = { type: 'image/png', size: 10 * 1024 * 1024 + 1 };

  // Confere que a validação para antes de decodificar uma imagem inválida.
  assert.throws(() => validateVersePhoto(unsupportedPhoto), /JPEG, PNG ou WebP/);
  assert.throws(() => validateVersePhoto(oversizedPhoto), /no máximo 10 MB/);
});

test('cria e valida um backup completo com posição de leitura', () => {
  // Prepara os dados locais que devem sobreviver à exportação e importação.
  const data = {
    favorites: [{
      key: 'JHN.3.16',
      bookId: 'JHN',
      bookName: 'João',
      chapter: 3,
      number: 16,
      text: 'Porque Deus amou o mundo.',
    }],
    notes: { 'JHN.3.16': 'Lembrar desta promessa.' },
    completedDays: [3, 1],
    position: { bookId: 'JHN', chapter: 3 },
  };

  // Executa a exportação e valida o formato como se fosse reimportado.
  const backup = createBackup(data, '2026-12-06T12:00:00.000Z');
  const result = validateBackup(backup, ['JHN', 'PSA']);

  // Confere versão, cópia independente e normalização do progresso.
  assert.equal(backup.version, 1);
  assert.equal(backup.exportedAt, '2026-12-06T12:00:00.000Z');
  assert.deepEqual(result, { ...data, completedDays: [1, 3] });
  assert.notStrictEqual(backup.favorites, data.favorites);
});

test('rejeita backup inválido ou referência a livro não disponível', () => {
  // Prepara um backup com favoritos válidos, mas posição em livro desconhecido.
  const backup = createBackup({
    favorites: [],
    notes: {},
    completedDays: [],
    position: { bookId: 'XXX', chapter: 1 },
  });

  // Executa a validação contra a lista de livros conhecida.
  // Confere que conteúdo incompatível é recusado antes de persistir.
  assert.throws(() => validateBackup(backup, ['JHN']), /posição de leitura inválida/);
  assert.throws(() => validateBackup({ ...backup, completedDays: [8] }), /progresso de leitura inválido/);
  assert.throws(() => validateBackup({ ...backup, exportedAt: 'data inválida' }), /data de exportação válida/);
});

test('não altera o snapshot anterior quando a gravação substituta falha', () => {
  // Prepara armazenamento simulado com dados existentes e escrita que falha antes de gravar.
  const existingValue = '{"version":1,"favorites":[{"key":"JHN.1.1"}]}';
  const storage = {
    value: existingValue,
    setItem() {
      throw new Error('armazenamento indisponível');
    },
  };
  const replacement = { version: 1, favorites: [], notes: {}, completedDays: [], position: null };

  // Executa a gravação única que representa a substituição do backup.
  assert.throws(() => persistSnapshot(storage, 'biblia-viva:data', replacement), /armazenamento indisponível/);

  // Confere que os dados preexistentes continuam intactos.
  assert.equal(storage.value, existingValue);
});
