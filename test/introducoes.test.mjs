// Introdução dos livros: o conteúdo de data/introducoes.json conferido com o texto da Bíblia (divisão
// sem buraco, versículos e referências que existem nas quatro versões) e as regras de src/book-intros.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { findBookByName } from '../src/bible-core.mjs';
import {
  INTRO_GROUPS,
  countBookWords,
  introNeighbors,
  introPassage,
  introRangeLabel,
  introReadingTime,
  introSectionAt,
  parseIntroRange,
  parseIntroVerse,
  readBookIntros,
  splitIntroText,
} from '../src/book-intros.mjs';
import { readBpmCorpus } from './usfx-corpus.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const raw = JSON.parse(read('data/introducoes.json'));
const intros = readBookIntros(raw);

/** Nomes dos livros como aparecem no app (toc de nível 2 do arquivo BPM). */
const BOOKS = [...read('corpus/por-bpm.usfx.xml').matchAll(/<book id="(\w+)">[\s\S]*?<toc level="2">([^<]+)<\/toc>/g)]
  .map(([, id, name]) => ({ id, name: name.trim() }));

/** BPM no formato que o app usa: livros → capítulos → versículos. */
const BPM = [...readBpmCorpus()].map(([id, chapters]) => ({
  id,
  chapters: [...chapters].map(([chapter, verses]) => ({ chapter: Number(chapter), verses: verses.map(({ number, text }) => ({ number, text })) })),
}));

/** As outras versões no mesmo formato. */
const OTHERS = ['ONBV', 'BLIVRE', 'ARC1911'].map((version) => ({
  version,
  books: Object.entries(JSON.parse(read(`data/versoes/${version}.json`)).livros).map(([id, chapters]) => ({
    id,
    chapters: chapters.map((verses, index) => ({
      chapter: index + 1,
      verses: verses.map((text, position) => ({ number: position + 1, text })).filter((verse) => verse.text),
    })),
  })),
}));

/** Todos os textos de um livro, com o nome do campo (para a mensagem de erro). */
const textsOf = (intro) => [
  ...['frase', 'autor', 'epoca', 'destino', 'contexto', 'dica', 'ligacao'].map((field) => [field, intro[field]]),
  ...intro.resumo.map((text, index) => [`resumo ${index + 1}`, text]),
  ...intro.divisao.map(([range, title]) => [`divisao ${range}`, title]),
];

/** Último versículo de um capítulo da BPM. */
const lastVerse = (bookId, chapter) => BPM.find((book) => book.id === bookId).chapters.find((item) => item.chapter === chapter)?.verses.at(-1).number;

test('há introdução dos 66 livros, na ordem da Bíblia, todas aceitas pela conferência', () => {
  assert.equal(BOOKS.length, 66);
  assert.deepEqual(raw.livros.map((book) => book.id), BPM.map((book) => book.id));
  assert.equal(intros.size, 66);
  // Todos os grupos são usados e cada um fica num bloco só (a ordem da Bíblia não pula de grupo).
  const order = raw.livros.map((book) => book.grupo).filter((group, index, list) => group !== list[index - 1]);
  assert.deepEqual(order, Object.keys(INTRO_GROUPS));
});

test('a divisão cobre o livro inteiro: sem buraco, sem repetir, do primeiro ao último versículo', () => {
  for (const [id, intro] of intros) {
    const count = BPM.find((book) => book.id === id).chapters.length;
    let expected = { chapter: 1, verse: 1 };
    for (const { range, title } of intro.sections) {
      const where = `${id} "${title}"`;
      assert.deepEqual({ chapter: range.chapter, verse: range.verse ?? 1 }, expected, `${where}: começa onde a parte anterior terminou`);
      const chapterEnd = lastVerse(id, range.endChapter);
      assert.ok(chapterEnd, `${where}: capítulo ${range.endChapter} existe`);
      const end = range.endVerse ?? chapterEnd;
      assert.ok(end <= chapterEnd, `${where}: versículo ${range.endChapter}:${end} existe`);
      expected = end === chapterEnd ? { chapter: range.endChapter + 1, verse: 1 } : { chapter: range.endChapter, verse: end + 1 };
    }
    assert.deepEqual(expected, { chapter: count + 1, verse: 1 }, `${id}: a última parte vai até o fim do livro`);
  }
});

test('os versículos para guardar são três, do próprio livro, e existem nas quatro versões', () => {
  for (const [id, intro] of intros) {
    assert.equal(intro.verses.length, 3, id);
    assert.equal(new Set(intro.versiculos).size, 3, `${id}: sem repetir`);
    for (const ref of intro.verses) {
      assert.equal(ref.bookId, id);
      for (const { version, books } of [{ version: 'BPM', books: BPM }, ...OTHERS]) {
        assert.equal(introPassage(books, ref).verses.length, 1, `${id} ${ref.chapter}:${ref.verse} na ${version}`);
      }
    }
  }
});

test('toda referência citada nos textos é reconhecida e existe nas quatro versões', () => {
  let total = 0;
  for (const [id, intro] of intros) {
    for (const [field, text] of textsOf(intro)) {
      const pieces = splitIntroText(text, BOOKS);
      assert.equal(pieces.map((piece) => piece.text).join(''), text, `${id} ${field}: nada se perde`);
      const refs = pieces.filter((piece) => piece.type === 'ref');
      // Nenhum "número:número" pode ficar fora de um botão (nome de livro escrito errado, por exemplo).
      const loose = pieces.filter((piece) => piece.type === 'text' && /\d:\d/.test(piece.text));
      assert.deepEqual(loose, [], `${id} ${field}: referência que o app não reconhece`);
      for (const ref of refs) {
        total += 1;
        for (const { version, books } of [{ version: 'BPM', books: BPM }, ...OTHERS]) {
          const first = introPassage(books, { bookId: ref.bookId, chapter: ref.chapter, verse: ref.verse });
          const last = introPassage(books, { bookId: ref.bookId, chapter: ref.endChapter, verse: ref.endVerse });
          assert.equal(first.verses.length, 1, `${id} ${field}: ${ref.text} na ${version}`);
          assert.equal(last.verses.length, 1, `${id} ${field}: fim de ${ref.text} na ${version}`);
        }
      }
      // Capítulos citados sem versículo ("Gênesis 4", "Esdras 5 e 6") também precisam existir.
      for (const [, name, chapter] of text.matchAll(/((?:[1-3] )?\p{Lu}\p{Ll}+) (\d{1,3})(?![\d:])/gu)) {
        const book = findBookByName(name, BOOKS);
        if (book) assert.ok(lastVerse(book, Number(chapter)), `${id} ${field}: ${name} ${chapter}`);
      }
    }
  }
  assert.ok(total > 200, `${total} referências conferidas`);
});

test('os textos têm tamanho de leitura rápida, aspas certas e nenhum resto de edição', () => {
  for (const [id, intro] of intros) {
    assert.ok(intro.frase.length <= 125, `${id}: a frase cabe no cartão (${intro.frase.length})`);
    const words = textsOf(intro).map(([, text]) => text).join(' ').split(/\s+/).length;
    assert.ok(words >= 180 && words <= 430, `${id}: ${words} palavras`);
    for (const [field, text] of textsOf(intro)) {
      assert.equal(text, text.trim(), `${id} ${field}: sem espaço sobrando`);
      assert.doesNotMatch(text, / {2}|"|\bTODO\b|\.\.|,,| ,| \./, `${id} ${field}`);
      assert.equal((text.match(/“/g) ?? []).length, (text.match(/”/g) ?? []).length, `${id} ${field}: aspas em par`);
      // Título da divisão não leva ponto final; os outros textos terminam com pontuação.
      if (field.startsWith('divisao')) assert.doesNotMatch(text, /\.$/, `${id} ${field}`);
      else assert.match(text, /[.!?”)]$/, `${id} ${field}`);
    }
  }
});

test('trechos: leitura, nomes na tela e "Você está aqui"', () => {
  assert.deepEqual(parseIntroRange('1-11'), { chapter: 1, verse: null, endChapter: 11, endVerse: null });
  assert.deepEqual(parseIntroRange('16'), { chapter: 16, verse: null, endChapter: 16, endVerse: null });
  assert.deepEqual(parseIntroRange('12:1-25:18'), { chapter: 12, verse: 1, endChapter: 25, endVerse: 18 });
  assert.deepEqual(parseIntroRange('2:18-32'), { chapter: 2, verse: 18, endChapter: 2, endVerse: 32 });
  for (const wrong of ['', '0', '5-2', '3:9-2', '3:9', 'x', null]) assert.equal(parseIntroRange(wrong), null, String(wrong));

  const label = (range, chapters = 50) => introRangeLabel(parseIntroRange(range), chapters);
  assert.equal(label('1-11'), 'Capítulos 1 a 11');
  assert.equal(label('16'), 'Capítulo 16');
  assert.equal(label('12:1-25:18'), '12:1 a 25:18');
  assert.equal(label('2:18-32'), '2:18 a 32');
  assert.equal(label('1:1-14', 1), 'Versículos 1 a 14');

  const { sections } = intros.get('GEN');
  assert.equal(introSectionAt(sections, 1), 0);
  assert.equal(introSectionAt(sections, 25), 1, 'capítulo dividido: vale a primeira parte');
  assert.equal(introSectionAt(sections, 50), 3);
  assert.equal(introSectionAt(sections, 99), -1);
});

test('tempo de leitura, vizinhos e prévia da passagem', () => {
  assert.equal(introReadingTime(0), '');
  assert.equal(introReadingTime(NaN), '');
  assert.equal(introReadingTime(80), '1 min');
  assert.equal(introReadingTime(442), '2 min');
  assert.equal(introReadingTime(9041), '45 min');
  assert.equal(introReadingTime(13024), '1 h 5 min');
  assert.equal(introReadingTime(11900), '1 h');
  assert.equal(introReadingTime(34806), '3 h');
  assert.equal(introReadingTime(39722), '3 h 30 min');
  assert.ok(countBookWords(BPM.find((book) => book.id === 'PHM')) > 300);
  assert.equal(countBookWords(undefined), 0);

  const around = (id) => introNeighbors(BOOKS, intros, id);
  assert.equal(around('GEN').previous, null);
  assert.equal(around('GEN').next.id, 'EXO');
  assert.equal(around('MAT').previous.id, 'MAL');
  assert.equal(around('REV').next, null);
  assert.deepEqual(around('XXX'), { previous: null, next: null });

  // Passagem que atravessa o capítulo (Isaías 52:13–53:12) e o corte em 5 versículos.
  const [piece] = splitIntroText('Isaías 52:13–53:12', BOOKS);
  assert.deepEqual([piece.chapter, piece.verse, piece.endChapter, piece.endVerse], [52, 13, 53, 12]);
  const preview = introPassage(BPM, piece);
  assert.deepEqual(preview.verses.map((verse) => `${verse.chapter}:${verse.number}`), ['52:13', '52:14', '52:15', '53:1', '53:2']);
  assert.equal(preview.more, true);
  assert.equal(introPassage(BPM, { bookId: 'GEN', chapter: 1, verse: 1 }).more, false);
  assert.deepEqual(introPassage([], { bookId: 'GEN', chapter: 1, verse: 1 }), { verses: [], more: false });
  assert.deepEqual(parseIntroVerse('1CO.13.4'), { bookId: '1CO', chapter: 13, verse: 4 });
  assert.equal(parseIntroVerse('João 3:16'), null);
});

test('arquivo estragado: formato errado é recusado; livro com defeito sai sem derrubar os outros', () => {
  assert.throws(() => readBookIntros(null), TypeError);
  assert.throws(() => readBookIntros({ formato: 2, livros: [] }), TypeError);
  const [genesis, exodus] = raw.livros;
  const broken = [
    { ...genesis, autor: '' },
    { ...genesis, grupo: 'outro' },
    { ...genesis, resumo: [] },
    { ...genesis, divisao: [['1-', 'x']] },
    { ...genesis, versiculos: ['Gn 1'] },
  ];
  for (const book of broken) assert.deepEqual([...readBookIntros({ formato: 1, livros: [book, exodus] }).keys()], ['EXO']);
});
