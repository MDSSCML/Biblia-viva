import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createBackup,
  normalizeText,
  persistSnapshot,
  searchBible,
  searchChapter,
  validateBackup,
} from '../src/bible-core.mjs';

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

test('busca global retorna resultados vazios para consulta vazia ou corpus ausente', () => {
  // Prepara uma consulta composta por espaços e a ausência de livros.
  const emptyQuery = searchBible([{ id: 'GEN', name: 'Gênesis', chapters: [] }], '   ');
  const emptyCorpus = searchBible([], 'palavra');

  // Confere que não há exceção nem resultados inventados.
  assert.deepEqual(emptyQuery, { total: 0, results: [] });
  assert.deepEqual(emptyCorpus, { total: 0, results: [] });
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
