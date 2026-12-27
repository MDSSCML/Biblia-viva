// Palavra do dia (src/daily-word.mjs) e a limpeza das sobras de tradução no texto da BPM (stripStrayText).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  MAX_VERSES, dailyWordWithoutStorage, drawDailyWord, endsSentence, migrateOldDraw, sentencePassages, shuffledDeck, wordVerse,
} from '../src/daily-word.mjs';
import { normalizeParts, stripStrayText, tidySpaces } from '../src/conversation.mjs';
import { formatVerseForSharing } from '../src/bible-core.mjs';
import { readBpmCorpus } from './usfx-corpus.mjs';

const app = readFileSync(new URL('../src/app.mjs', import.meta.url), 'utf8');
const corpus = readBpmCorpus();
// O mesmo formato que o app monta em loadSearchCorpus.
const books = [...corpus].map(([id, chapters]) => ({
  id, name: id, chapters: [...chapters].map(([chapter, verses]) => ({ chapter, verses: verses.map(({ number, text }) => ({ number, text })) })),
}));
const passages = sentencePassages(books);
const byCode = new Map(passages.map((passage) => [passage.code, passage]));
const day = (offset) => new Date(Date.UTC(2027, 0, 1 + offset)).toISOString().slice(0, 10);

test('texto da BPM: nenhuma sobra de tradução em versículo nenhum', () => {
  for (const [bookId, chapters] of corpus) {
    for (const [chapter, verses] of chapters) {
      for (const { number, text, parts } of verses) {
        assert.doesNotMatch(text, /USFM|```|Aqui está a tradução| [A-ZÁÂÊÉÍ]{2,}(?: E SHIN)?$/, `${bookId} ${chapter}:${number}`);
        assert.equal(parts.map((part) => part.text).join(''), text);
      }
    }
  }
  const verse = (bookId, chapter, number) => corpus.get(bookId).get(chapter).find((item) => item.number === number).text;
  assert.equal(verse('LUK', 7, 50), 'Ele disse à mulher: “A sua fé a salvou. Vá em paz.”');
  assert.match(verse('PSA', 119, 104), /por isso odeio todo caminho falso\.$/);
  assert.match(verse('PSA', 98, 9), /e os povos com equidade\.$/);
  // Não mexe no que é Bíblia, mesmo parecido.
  assert.equal(stripStrayText('Aqui está a sabedoria. Aquele que tem entendimento calcule'), 'Aqui está a sabedoria. Aquele que tem entendimento calcule');
  assert.match(verse('REV', 13, 18), /^Aqui está a sabedoria/);
  assert.equal(stripStrayText('Eu sou o SENHOR'), 'Eu sou o SENHOR');
  assert.deepEqual(normalizeParts([{ text: '“Vá em paz.”', jesus: true }, { text: ' ```usfm ' }]), [{ text: '“Vá em paz.”', jesus: true }]);
  // O leitor aplica a mesma limpeza no texto que vem da internet.
  assert.match(app, /text: stripStrayText\(verse\.text\),/);
});

test('espaço antes da vírgula e da aspa: some no arquivo do aparelho e no texto da Bíblia online', () => {
  const clean = 'o seu Filho unigênito, para que todo aquele que nele crê não pereça';
  // O que a bible-api devolve em João 3:16 traz uma quebra de linha antes da vírgula, e não um espaço comum.
  for (const gap of [' ', '\n', '\u00a0', ' \n ']) {
    assert.equal(stripStrayText(`o seu Filho unigênito${gap}, para que todo aquele que nele crê não pereça`), clean, JSON.stringify(gap));
  }
  assert.equal(tidySpaces('isto ,a casa'), 'isto, a casa');
  assert.equal(tidySpaces('o último centavo. ”'), 'o último centavo.”');
  assert.equal(tidySpaces('‘Sou eu ’, e, ‘O tempo está próximo.’'), '‘Sou eu’, e, ‘O tempo está próximo.’');
  // Ficam: a quebra de linha da poesia, as reticências, a aspa que abre e o espaço entre duas aspas de fechar.
  for (const text of ['O SENHOR é o meu pastor;\n\nnada me faltará.', 'e disse ... nada', 'Ele disse: ‘Vá.’', 'é a minha irmã’ ”.']) assert.equal(tidySpaces(text), text);
  // Nenhum versículo do aparelho sobra com o espaço solto.
  for (const [bookId, chapters] of corpus) {
    for (const [chapter, verses] of chapters) {
      for (const { number, text } of verses) assert.doesNotMatch(text, /\s[,.;:!?](?!\.)|(?<![”’])\s[”’](?=$|[,.;:!?])/, `${bookId} ${chapter}:${number}`);
    }
  }
});

test('passagens: frase sempre completa, do mesmo capítulo e com no máximo quatro versículos', () => {
  assert.ok(passages.length > 24000, `${passages.length} passagens`);
  assert.equal(byCode.size, passages.length);
  for (const { code, verses } of passages) {
    assert.ok(verses.length >= 1 && verses.length <= MAX_VERSES, code);
    assert.ok(endsSentence(verses.at(-1).text), `${code}: termina a frase`);
    assert.doesNotMatch(verses[0].text, /^\p{Ll}/u, `${code}: começa a frase`);
    assert.doesNotMatch(verses.at(-1).text, /[,:;]$/, code);
  }
  // Os exemplos que motivaram a mudança.
  assert.deepEqual(byCode.get('MAT.26.6').verses.map(({ number }) => number), [6, 7]);
  assert.deepEqual(byCode.get('NUM.3.44').verses.map(({ number }) => number), [44, 45]);
  assert.equal(byCode.has('MAT.26.7'), false);
  assert.equal(byCode.get('LUK.6.36').verses.length, 1);
});

test('sorteio: a mesma o dia todo, outra no dia seguinte e nenhuma repetida', () => {
  let state = null;
  const shown = [];
  for (let offset = 0; offset < 400; offset += 1) {
    const first = drawDailyWord(state, passages, day(offset), () => 12345);
    const again = drawDailyWord(first.state, passages, day(offset), () => 999);
    assert.equal(again.passage, first.passage);
    assert.deepEqual(again.state, first.state);
    shown.push(first.passage.code);
    // Passa pelo navegador como texto.
    state = JSON.parse(JSON.stringify(first.state));
  }
  assert.equal(new Set(shown).size, 400);
  assert.ok(JSON.stringify(state).length < 200, 'guarda pouca coisa');
  // Vem da Bíblia inteira, e não de um pedaço.
  assert.ok(new Set(shown.map((code) => code.split('.')[0])).size > 40);
  // Duas abas que viram o dia ao mesmo tempo chegam à mesma passagem.
  assert.equal(drawDailyWord(state, passages, day(400), () => 1).passage, drawDailyWord(state, passages, day(400), () => 2).passage);
  // Relógio atrasado: não gasta outra passagem.
  assert.equal(drawDailyWord(state, passages, day(100)).passage.code, state.code);
});

test('sorteio: dados estranhos recomeçam, e o fim do baralho começa outro', () => {
  for (const value of [null, 'x', [], {}, { seed: 1, index: 'a', day: '2027-01-01', code: 'JHN.3.16' }, { seed: 1, index: 0, day: 'ontem', code: 'x' }]) {
    const { state, passage } = drawDailyWord(value, passages, day(0), () => 7);
    assert.equal(state.seed, 7);
    assert.equal(state.index, 0);
    assert.ok(passage.verses.length);
  }
  const few = passages.slice(0, 3);
  let state = drawDailyWord(null, few, day(0), () => 5).state;
  const codes = [state.code];
  for (let offset = 1; offset < 7; offset += 1) {
    state = drawDailyWord(state, few, day(offset), () => 5 + offset).state;
    codes.push(state.code);
  }
  assert.equal(new Set(codes.slice(0, 3)).size, 3);
  assert.equal(new Set(codes.slice(3, 6)).size, 3);
  assert.equal(drawDailyWord(null, [], day(0)), null);
  assert.deepEqual([...shuffledDeck(500, 3)].sort((a, b) => a - b), Array.from({ length: 500 }, (_, index) => index));
});

test('quem já usava o sorteio antigo: a passagem de hoje continua e as que saíram não voltam', () => {
  const keys = books.flatMap(({ id, chapters }) => chapters.flatMap(({ chapter, verses }) => verses.map(({ number }) => `${id}.${chapter}.${number}`)));
  const sorted = [...keys].sort();
  const old = { version: 1, day: day(10), index: 3, order: ['PSA.23.1', 'MAT.26.7', 'JHN.11.35', 'LUK.6.36', 'GEN.1.1'].map((key) => sorted.indexOf(key)) };
  const migrated = migrateOldDraw(old, passages, keys, 77);
  assert.deepEqual(migrated.used, ['PSA.23.1', 'MAT.26.6', 'JHN.11.35', 'LUK.6.36']);
  const today = drawDailyWord(migrated, passages, day(10));
  assert.equal(today.passage.code, 'LUK.6.36');
  let state = today.state;
  for (let offset = 11; offset < 200; offset += 1) {
    const next = drawDailyWord(state, passages, day(offset));
    assert.ok(!migrated.used.includes(next.passage.code));
    state = next.state;
  }
  for (const value of [null, 'x', { order: [] }, { order: [1], index: 5, day: day(0) }]) assert.equal(migrateOldDraw(value, passages, keys, 1), null);
  // A lista antiga só sai do aparelho depois de guardar o sorteio novo.
  const code = app.slice(app.indexOf('function updateDailyWord('), app.indexOf('function migrateOldWord('));
  assert.ok(code.indexOf('localStorage.setItem(DAILY_WORD_KEY') < code.indexOf('localStorage.removeItem(OLD_DAILY_KEY)'));
});

test('sem lugar para guardar: a mesma passagem o dia inteiro', () => {
  const morning = dailyWordWithoutStorage(passages, new Date(2027, 2, 5, 6));
  assert.equal(dailyWordWithoutStorage(passages, new Date(2027, 2, 5, 23, 59)), morning);
  assert.notEqual(dailyWordWithoutStorage(passages, new Date(2027, 2, 6, 6)), morning);
  assert.equal(dailyWordWithoutStorage([], new Date()), null);
});

test('formato do trecho: serve para favoritar, compartilhar e estudar', () => {
  const verse = wordVerse(byCode.get('MAT.26.6'));
  assert.equal(verse.number, 6);
  assert.equal(verse.endNumber, 7);
  assert.equal(verse.verses.length, 2);
  assert.match(verse.text, /^Estando Jesus em Betânia, na casa de Simão, o leproso, aproximou-se dele uma mulher/);
  // Trecho com mais de um versículo: cada um vai numa linha, com o número na frente.
  assert.match(formatVerseForSharing({ ...verse, bookName: 'Mateus' }), /^Mateus 26:6-7\n⁶ Estando Jesus[^\n]*\n⁷ aproximou-se dele/);
  assert.equal(wordVerse(byCode.get('JHN.11.35')).endNumber, undefined);
});
