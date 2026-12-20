// Passagens ligadas (referências cruzadas): o módulo src/cross-refs.mjs e os arquivos de
// data/referencias, conferidos versículo por versículo com o texto da BPM.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { readBpmCorpus } from './usfx-corpus.mjs';
import {
  CROSS_REF_BOOKS, CROSS_REF_CREDIT, MAX_CROSS_REFS, countByTestament, createCrossRefStore,
  crossRefIncludes, crossRefLabel, crossRefsOverlap, crossRefVerseCount, filterByTestament, formatCrossRef,
  formatLinksForStudy, isOldTestament, parseCrossRef, readBookFile, readLeadingReference,
} from '../src/cross-refs.mjs';

const folder = new URL('../data/referencias/', import.meta.url);
const readJson = (name) => JSON.parse(readFileSync(new URL(name, folder), 'utf8'));

test('referência: lê e escreve um versículo, um trecho e um trecho entre capítulos', () => {
  assert.deepEqual(parseCrossRef('HEB 11:3'), { book: 'HEB', chapter: 11, verse: 3, endChapter: 11, endVerse: 3 });
  assert.deepEqual(parseCrossRef('JHN 1:1-3'), { book: 'JHN', chapter: 1, verse: 1, endChapter: 1, endVerse: 3 });
  assert.deepEqual(parseCrossRef('GEN 1:31-2:3'), { book: 'GEN', chapter: 1, verse: 31, endChapter: 2, endVerse: 3 });
  for (const ref of ['HEB 11:3', 'JHN 1:1-3', 'GEN 1:31-2:3', '1JN 1:5']) {
    assert.equal(formatCrossRef(parseCrossRef(ref)), ref);
  }
  // Livro desconhecido, formato estranho ou trecho invertido não passam.
  for (const ref of ['XYZ 1:1', 'GEN 1', 'GEN 0:1', 'GEN 1:5-3', 'GEN 2:1-1:3', 'gen 1:1', ' GEN 1:1', null, 42]) {
    assert.equal(parseCrossRef(ref), null, String(ref));
  }
});

test('referência: rótulo em português com travessão curto e contagem de versículos', () => {
  assert.equal(crossRefLabel(parseCrossRef('HEB 11:3'), 'Hebreus'), 'Hebreus 11:3');
  assert.equal(crossRefLabel(parseCrossRef('JHN 1:1-3'), 'João'), 'João 1:1–3');
  assert.equal(crossRefLabel(parseCrossRef('GEN 1:31-2:3'), 'Gênesis'), 'Gênesis 1:31–2:3');
  assert.equal(crossRefVerseCount(parseCrossRef('HEB 11:3')), 1);
  assert.equal(crossRefVerseCount(parseCrossRef('JHN 1:1-3')), 3);
  // Gênesis 1 tem 31 versículos: 1:31 até 2:3 são 4.
  assert.equal(crossRefVerseCount(parseCrossRef('GEN 1:31-2:3'), (chapter) => (chapter === 1 ? 31 : 25)), 4);
  assert.equal(crossRefVerseCount(parseCrossRef('GEN 1:31-2:3')), 0);
});

test('testamentos: Gênesis a Malaquias são do Antigo; filtros mantêm a ordem', () => {
  assert.equal(CROSS_REF_BOOKS.length, 66);
  assert.equal(isOldTestament('GEN'), true);
  assert.equal(isOldTestament('MAL'), true);
  assert.equal(isOldTestament('MAT'), false);
  assert.equal(isOldTestament('REV'), false);
  assert.equal(isOldTestament('XYZ'), false);
  const refs = ['HEB 11:3', 'ISA 45:18', 'JHN 1:1-3', 'JOB 38:4'].map(parseCrossRef);
  assert.deepEqual(countByTestament(refs), { all: 4, old: 2, new: 2 });
  assert.deepEqual(filterByTestament(refs, 'old').map(formatCrossRef), ['ISA 45:18', 'JOB 38:4']);
  assert.deepEqual(filterByTestament(refs, 'new').map(formatCrossRef), ['HEB 11:3', 'JHN 1:1-3']);
  assert.equal(filterByTestament(refs, 'all'), refs);
});

test('leitor: busca um livro uma vez, confere o arquivo e tenta de novo depois de uma falha', async () => {
  const urls = [];
  let fail = true;
  const store = createCrossRefStore({
    fetchJson: async (url) => {
      urls.push(url);
      if (url.endsWith('EXO.json') && fail) {
        fail = false;
        throw new Error('sem internet');
      }
      return {
        versao: 1,
        livro: url.match(/(\w+)\.json$/)[1],
        ligacoes: { '1:1': ['HEB 11:3', 'lixo', 'JHN 1:1-3'], 'x:1': ['HEB 1:1'], '2:1': 'não é lista' },
      };
    },
  });
  assert.deepEqual((await store.forVerse('GEN', 1, 1)).map(formatCrossRef), ['HEB 11:3', 'JHN 1:1-3']);
  assert.deepEqual(await store.forVerse('GEN', 1, 2), []);
  assert.deepEqual(await store.forVerse('GEN', 2, 1), []);
  assert.deepEqual(urls, ['./data/referencias/GEN.json']);
  // Livro fora da lista: nem tenta buscar.
  assert.deepEqual(await store.forVerse('XYZ', 1, 1), []);
  await assert.rejects(store.forVerse('EXO', 1, 1), /sem internet/);
  assert.equal((await store.forVerse('EXO', 1, 1)).length, 2);
  assert.equal(urls.filter((url) => url.endsWith('EXO.json')).length, 2);
  // Arquivo de outro livro ou sem "ligacoes" é recusado.
  assert.throws(() => readBookFile({ livro: 'EXO', ligacoes: {} }, 'GEN'), /inválido/);
  assert.throws(() => readBookFile({ livro: 'GEN' }, 'GEN'), /inválido/);
});

test('lista para a IA: uma passagem por linha, texto cortado e tamanho total respeitado', () => {
  const long = 'palavra '.repeat(80).trim();
  const list = formatLinksForStudy([
    { label: 'Hebreus 11:3', text: 'Pela fé entendemos que o universo foi formado pela palavra de Deus.' },
    { label: 'João 1:1–3', text: long },
  ], 6000);
  const [first, second] = list.split('\n');
  // Texto entre aspas, sem o travessão que a IA usa nas Ligações (senão ela copia o formato e o texto).
  assert.equal(first, 'Hebreus 11:3: “Pela fé entendemos que o universo foi formado pela palavra de Deus.”');
  assert.ok(second.startsWith('João 1:1–3: “palavra palavra'));
  assert.ok(second.endsWith('palavra…”'));
  assert.ok(second.length < 300);
  // Com pouco espaço, fica só o que cabe inteiro.
  assert.equal(formatLinksForStudy([{ label: 'Hebreus 11:3', text: 'abc' }, { label: 'Jó 38:4', text: 'def' }], 22), 'Hebreus 11:3: “abc”');
  assert.equal(formatLinksForStudy([], 6000), '');
  assert.match(CROSS_REF_CREDIT, /OpenBible\.info.*CC BY/);
});

test('estudo: lê a referência no começo de cada ligação, com os nomes que a IA usa', () => {
  const books = [
    { id: 'HEB', name: 'Hebreus' }, { id: 'JHN', name: 'João' }, { id: '1CO', name: '1 Coríntios' },
    { id: 'PSA', name: 'Salmos' }, { id: 'SNG', name: 'Cantares de Salomão' }, { id: 'ISA', name: 'Isaías' },
  ];
  const read = (paragraph) => readLeadingReference(paragraph, books);
  assert.deepEqual(read('Hebreus 11:3 — Gênesis diz que Deus criou.'), {
    book: 'HEB', chapter: 11, verse: 3, endChapter: 11, endVerse: 3, text: 'Hebreus 11:3', rest: 'Gênesis diz que Deus criou.',
  });
  assert.equal(read('**João 1:1–3** — João abre o evangelho.').text, 'João 1:1–3');
  assert.equal(read('João 1:1-3 – João abre.').endVerse, 3);
  assert.deepEqual([read('João 1:5–2:3 — luz').endChapter, read('João 1:5–2:3 — luz').endVerse], [2, 3]);
  // Variações de nome: ordinal, romano, singular e o nome tradicional de Cantares.
  for (const paragraph of ['1ª Coríntios 13:4 — amor', 'I Coríntios 13:4 — amor', '1Coríntios 13:4 — amor', '1 corintios 13:4 — amor']) {
    assert.equal(read(paragraph)?.book, '1CO', paragraph);
  }
  assert.equal(read('Salmo 23:1 — pastor').book, 'PSA');
  assert.equal(read('Cântico dos Cânticos 2:1 — flor').book, 'SNG');
  // Sem versículo, sem travessão, livro desconhecido ou trecho invertido: não vira link.
  for (const paragraph of ['Hebreus 11 — capítulo', 'Hebreus 11:3 diz que', 'Hinos 1:1 — x', 'João 1:5–2 — x', 'Isso lembra Hebreus 11:3 — x', '', null]) {
    assert.equal(read(paragraph), null, String(paragraph));
  }
});

test('trechos: cruzamento entre referências e versículo dentro do trecho aberto', () => {
  const john = parseCrossRef('JHN 1:1-3');
  assert.equal(crossRefsOverlap(john, parseCrossRef('JHN 1:3')), true);
  assert.equal(crossRefsOverlap(john, parseCrossRef('JHN 1:4')), false);
  assert.equal(crossRefsOverlap(john, parseCrossRef('MAT 1:2')), false);
  assert.equal(crossRefsOverlap(parseCrossRef('GEN 1:31-2:3'), parseCrossRef('GEN 2:1')), true);
  assert.equal(crossRefIncludes(parseCrossRef('GEN 1:31-2:3'), 'GEN', 2, 3), true);
  assert.equal(crossRefIncludes(parseCrossRef('GEN 1:31-2:3'), 'GEN', 2, 4), false);
  assert.equal(crossRefIncludes(parseCrossRef('GEN 1:31-2:3'), 'GEN', 1, 30), false);
  assert.equal(crossRefIncludes(john, 'JHN', 1, 2), true);
});

test('dados: um arquivo por livro, e toda ligação existe na BPM', () => {
  const corpus = readBpmCorpus();
  const files = readdirSync(folder).filter((name) => name.endsWith('.json')).sort();
  assert.deepEqual(files, [...CROSS_REF_BOOKS].map((book) => `${book}.json`).sort());
  const exists = (book, chapter, verse) => Boolean(corpus.get(book)?.get(chapter)?.some((item) => item.number === verse));
  let total = 0;
  let verses = 0;
  for (const book of CROSS_REF_BOOKS) {
    const raw = readFileSync(new URL(`${book}.json`, folder), 'utf8');
    assert.ok(raw.includes('\r\n'), `${book}.json deve usar CRLF`);
    const data = readJson(`${book}.json`);
    assert.equal(data.livro, book);
    assert.equal(data.versao, 1);
    assert.match(data.fonte, /OpenBible\.info \(CC BY\)/);
    for (const [key, refs] of Object.entries(data.ligacoes)) {
      const [chapter, verse] = key.split(':').map(Number);
      assert.ok(exists(book, chapter, verse), `${book} ${key} não existe na BPM`);
      assert.ok(Array.isArray(refs) && refs.length >= 1 && refs.length <= MAX_CROSS_REFS, `${book} ${key}`);
      assert.equal(new Set(refs).size, refs.length, `${book} ${key} repetida`);
      for (const ref of refs) {
        const parsed = parseCrossRef(ref);
        assert.ok(parsed, `${book} ${key}: ${ref}`);
        assert.ok(exists(parsed.book, parsed.chapter, parsed.verse), `${ref} não existe na BPM`);
        assert.ok(exists(parsed.book, parsed.endChapter, parsed.endVerse), `${ref} termina fora da BPM`);
        assert.notEqual(formatCrossRef({ book, chapter, verse }), ref, `${book} ${key} aponta para si mesmo`);
      }
      total += refs.length;
      verses += 1;
    }
  }
  // Pontuação >= 3 e no máximo 15 por versículo: cerca de 100 mil ligações em 24 mil versículos.
  assert.ok(total > 90000 && total < 120000, `total ${total}`);
  assert.ok(verses > 20000, `versículos ${verses}`);
});

test('dados: Gênesis 1:1 e Salmos 23:1 começam pelas ligações mais fortes', () => {
  const genesis = readJson('GEN.json').ligacoes['1:1'];
  assert.equal(genesis.length, 15);
  assert.deepEqual(genesis.slice(0, 4), ['HEB 11:3', 'ISA 45:18', 'JHN 1:1-3', 'JOB 38:4']);
  const psalm = readJson('PSA.json').ligacoes['23:1'];
  assert.ok(psalm.includes('JHN 10:11'));
  assert.ok(psalm.includes('ISA 40:11'));
});

test('dados: o crédito da licença acompanha os arquivos', () => {
  const readme = readFileSync(new URL('LEIA-ME.md', folder), 'utf8');
  assert.match(readme, /openbible\.info\/labs\/cross-references/);
  assert.match(readme, /CC BY/);
  assert.match(readme, /Treasury of Scripture Knowledge/);
  assert.match(readme, /filtrada e adaptada/);
});
