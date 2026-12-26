// Quem fala com quem (src/voices.mjs): cada frase do app conferida com o texto da Bíblia que está no projeto.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LETTERS, PSALMS, readVoice, SPEECHES } from '../src/voices.mjs';
import { SERMON_LIMITS } from '../src/sermon.mjs';
import { readBpmCorpus } from './usfx-corpus.mjs';

const corpus = readBpmCorpus();
const verseAt = (id, chapter, number) => corpus.get(id)?.get(chapter)?.find((verse) => verse.number === number);
const textOf = (id, chapter, from, to = from) => corpus.get(id).get(chapter).filter(({ number }) => number >= from && number <= to).map(({ text }) => text).join(' ');
const hasJesus = (verse) => verse.parts.some(({ jesus }) => jesus);
const place = (text) => text.split(':').map(Number);

test('todo trecho existe na Bíblia, sem se cruzar com outro, e a frase cabe no pedido', () => {
  const seen = new Map();
  for (const [id, from, to, line] of SPEECHES) {
    const where = `${id} ${from}-${to}`;
    const [start, end] = [place(from), place(to)];
    assert.ok(verseAt(id, ...start) && verseAt(id, ...end), where);
    assert.ok(start[0] < end[0] || (start[0] === end[0] && start[1] <= end[1]), where);
    // Em Jó fala quem está na frase; nos outros, só Jesus: o trecho começa e termina com fala dele.
    if (id !== 'JOB') assert.ok(hasJesus(verseAt(id, ...start)) && hasJesus(verseAt(id, ...end)), where);
    assert.ok(line.length > 20 && line.length <= SERMON_LIMITS.voice && /[.”]$/.test(line), where);
    for (const [chapter, verses] of corpus.get(id)) {
      for (const { number } of verses) {
        const at = chapter * 1000 + number;
        if (at < start[0] * 1000 + start[1] || at > end[0] * 1000 + end[1]) continue;
        const key = `${id} ${chapter}:${number}`;
        assert.ok(!seen.has(key), `${key} está em ${seen.get(key)} e em ${where}`);
        seen.set(key, where);
      }
    }
  }
});

test('o que cada frase diz de Jesus está escrito no próprio texto', () => {
  const written = [
    ['MAT', 5, 1, 2, /multidões[\s\S]*monte[\s\S]*discípulos[\s\S]*ensinava/], ['MAT', 7, 28, 28, /multidões/],
    ['MAT', 10, 1, 7, /doze discípulos[\s\S]*enviou estes doze[\s\S]*preguem/], ['MAT', 13, 1, 3, /beira-mar[\s\S]*num barco[\s\S]*praia[\s\S]*parábolas/],
    ['MAT', 13, 10, 11, /discípulos[\s\S]*Por que você fala a eles por parábolas/], ['MAT', 13, 34, 34, /às multidões por parábolas/],
    ['MAT', 13, 36, 36, /despediu as multidões e entrou em casa[\s\S]*discípulos/], ['MAT', 18, 1, 1, /discípulos[\s\S]*o maior no Reino dos Céus/],
    ['MAT', 18, 21, 21, /Pedro[\s\S]*quantas vezes devo perdoar meu irmão/], ['MAT', 23, 1, 2, /às multidões e aos seus discípulos[\s\S]*escribas e os fariseus/],
    ['MAT', 24, 3, 3, /Monte das Oliveiras[\s\S]*discípulos[\s\S]*sua vinda e do fim dos tempos/], ['MRK', 13, 3, 4, /monte das Oliveiras[\s\S]*Pedro, Tiago, João e André[\s\S]*quando acontecerão/],
    ['LUK', 6, 17, 20, /lugar plano[\s\S]*multidão[\s\S]*para os seus discípulos/], ['LUK', 12, 1, 1, /multidão/], ['LUK', 12, 22, 22, /aos seus discípulos/],
    ['LUK', 15, 1, 3, /fariseus e os escribas murmuravam[\s\S]*recebe pecadores[\s\S]*parábola/], ['JHN', 3, 1, 2, /Nicodemos, um líder dos judeus[\s\S]*de noite/],
    ['JHN', 4, 6, 7, /poço[\s\S]*mulher de Samaria/], ['JHN', 4, 31, 32, /discípulos insistiam[\s\S]*coma/], ['JHN', 5, 18, 19, /procuravam ainda mais matá-lo[\s\S]*seu próprio Pai/],
    ['JHN', 6, 24, 26, /multidão[\s\S]*Cafarnaum, em busca de Jesus/], ['JHN', 9, 40, 41, /fariseus que estavam com ele/], ['JHN', 10, 23, 25, /no templo[\s\S]*Se você é o Cristo/],
    ['JHN', 13, 12, 12, /terminou de lavar os pés/], ['JHN', 13, 30, 31, /Era noite/], ['JHN', 17, 1, 1, /olhos ao céu[\s\S]*Pai/], ['JHN', 18, 12, 12, /prenderam Jesus|Jesus e o amarraram|amarraram/],
  ];
  for (const [id, chapter, from, to, words] of written) assert.match(textOf(id, chapter, from, to), words, `${id} ${chapter}:${from}`);
  // As sete igrejas: o nome dela está no primeiro versículo de cada mensagem.
  for (const [id, from, , line] of SPEECHES.filter(([book]) => book === 'REV')) {
    assert.ok(textOf(id, ...place(from)).includes(`igreja em ${/igreja de (\p{L}+)/u.exec(line)[1]}`), from);
  }
});

test('Jó: quem responde está no começo de cada fala, e a dos amigos vem com o aviso', () => {
  const blocks = SPEECHES.filter(([id]) => id === 'JOB');
  for (const [, from, , line] of blocks) {
    const name = /Quem fala é (\p{L}+)/u.exec(line)?.[1] ?? 'o SENHOR';
    assert.ok(textOf('JOB', ...place(from)).includes(name), `${from}: ${name}`);
    assert.equal(/\(Jó 42:7\)/.test(line), ['Elifaz', 'Bildade', 'Zofar'].includes(name), from);
  }
  // As falas vão do capítulo 3 ao começo do 42, só com a apresentação de Eliú (32:1-5) no meio.
  const spoken = blocks.reduce((sum, [, from, to]) => {
    const [[a, x], [b, y]] = [place(from), place(to)];
    for (let chapter = a; chapter <= b; chapter += 1) {
      sum += corpus.get('JOB').get(chapter).filter(({ number }) => (chapter > a || number >= x) && (chapter < b || number <= y)).length;
    }
    return sum;
  }, 0);
  const total = [...corpus.get('JOB')].filter(([chapter]) => chapter >= 3).reduce((sum, [, verses]) => sum + verses.length, 0);
  assert.equal(total - spoken, 5 + 11);
  assert.match(textOf('JOB', 42, 7), /Elifaz[\s\S]*seus dois amigos[\s\S]*não falaram de mim o que é reto/);
});

test('cartas: as 21 e o Apocalipse, com quem escreve e para quem', () => {
  const ids = [...corpus.keys()];
  const letters = ids.slice(ids.indexOf('ROM'));
  assert.deepEqual(Object.keys(LETTERS), letters);
  for (const id of letters) {
    assert.ok(LETTERS[id].length <= SERMON_LIMITS.voice, id);
    const start = textOf(id, 1, 1, 3);
    for (const name of ['Paulo', 'Pedro', 'Tiago', 'Judas']) if (LETTERS[id].match(new RegExp(`(?:^|, )${name}(?: escreve|, irmão)`))) assert.ok(start.includes(name), `${id}: ${name}`);
  }
  // Preso, só onde a própria carta diz.
  const jail = { EPH: [3, 1], PHP: [1, 13], COL: [4, 18], '2TI': [2, 9], PHM: [1, 1] };
  assert.deepEqual(letters.filter((id) => /prisão|Preso/.test(LETTERS[id])), Object.keys(jail));
  for (const [id, [chapter, verse]] of Object.entries(jail)) assert.match(textOf(id, chapter, verse), /pris|preso|cadeias|acorrentad/i, id);
});

/** Título de cada salmo, como está no arquivo da Bíblia (o app não o lê). */
function psalmTitles() {
  const xml = readFileSync(new URL('../corpus/por-bpm.usfx.xml', import.meta.url), 'utf8');
  const psalms = xml.slice(xml.indexOf('<book id="PSA"'), xml.indexOf('<book id="PRO"'));
  return new Map([...psalms.matchAll(/<c id="(\d+)" ?\/>([\s\S]*?)<v id="1"/g)].map(([, number, start]) => [
    Number(number), [...start.matchAll(/<d [^>]*>([\s\S]*?)<\/d>/g)].map(([, title]) => title.replace(/<f [\s\S]*?<\/f>|<[^>]+>/g, '')).join(' ').replace(/\s+/g, ' ').trim(),
  ]));
}

test('Salmos: de quem é cada um está no título que a própria Bíblia traz', () => {
  const titles = psalmTitles();
  assert.equal(titles.size, 150);
  assert.equal(titles.get(23), 'Um Salmo de Davi.');
  const authors = ['Davi', 'Asafe', 'filhos de Corá', 'Salomão', 'Moisés', 'Hemã', 'Etã'];
  const lineOf = new Map(PSALMS.flatMap(([line, chapters]) => chapters.map((chapter) => [chapter, line])));
  assert.equal(lineOf.size, PSALMS.reduce((sum, [, chapters]) => sum + chapters.length, 0), 'salmo repetido');
  // Quem diz de quem o salmo é: "De Davi", "Salmo de Davi", "meditação de Davi". "Seu filho Absalão" não conta.
  const owner = (text, name) => new RegExp(`(?<!\\p{L})(?:[Dd]e|[Dd]os|por) ${name}(?!\\p{L})`, 'u').test(text.replace('filho de Davi', ''));
  for (const [chapter, title] of titles) {
    const line = lineOf.get(chapter) ?? '';
    for (const name of authors) assert.equal(owner(line, name), owner(title, name), `Salmo ${chapter}, ${name}: ${title}`);
    // Cântico das subidas, dos degraus ou de peregrinação: a própria Bíblia do app usa os três nomes.
    assert.equal(/peregrinação/.test(line), /Cântico (?:de|dos|das) (?:Subidas|Degraus|Peregrinação|Ascensão)/i.test(title), `Salmo ${chapter}: ${title}`);
    if (line) assert.ok(line.length <= SERMON_LIMITS.voice && /^Este (?:é um salmo d|salmo é )/.test(line) && line.endsWith('.'), String(chapter));
  }
  // O que a frase acrescenta também está no título.
  const told = { 3: /fugia de seu filho Absalão/, 7: /palavras de Cuxe, o benjamita/, 18: /o livrou da mão de todos os seus inimigos e da mão de Saul/, 34: /fingiu estar louco diante de Abimeleque, que o expulsou/, 51: /profeta Natã veio a ele[^.]*Bate-Seba/, 52: /Doegue, o edomita, veio e disse a Saul/, 54: /disseram a Saul: “Davi não está se escondendo/, 56: /filisteus o prenderam em Gate/, 57: /fugiu de Saul, na caverna/, 59: /Saul enviou homens, e eles vigiaram a casa para matá-lo/, 60: /lutou contra Arã[\s\S]*Edom/, 63: /no deserto de Judá/, 102: /Oração do aflito, quando está abatido e derrama a sua queixa/, 142: /na caverna/ };
  for (const [chapter, words] of Object.entries(told)) assert.match(titles.get(Number(chapter)), words, chapter);
  // E o que ela diz de cada autor, na Bíblia.
  const written = [['2SA', 7, 8, /aprisco das ovelhas, de seguir as ovelhas, para ser príncipe sobre o meu povo/], ['2SA', 5, 3, /ungiram Davi rei sobre Israel/], ['2SA', 12, 13, /Davi disse a Natã: “Pequei/], ['1SA', 24, 3, /caverna/], ['EZR', 2, 41, /Os cantores: os filhos de Asafe/], ['2CH', 20, 19, /filhos dos coraítas, levantaram-se para louvar ao SENHOR/], ['1CH', 9, 19, /coraítas, estavam encarregados da obra do serviço/]];
  for (const [id, chapter, verse, words] of written) assert.match(textOf(id, chapter, verse), words, `${id} ${chapter}:${verse}`);
});

test('leitura: só diz o que sabe', () => {
  const voice = (bookId, chapter, verse) => readVoice({ bookId, chapter, verse, jesus: hasJesus(verseAt(bookId, chapter, verse)) });
  assert.deepEqual(voice('JHN', 3, 16), { line: 'Jesus fala com Nicodemos, um líder dos judeus que foi vê-lo de noite.', jesus: true });
  assert.match(voice('MAT', 7, 6).line, /monte[\s\S]*discípulos/);
  assert.match(voice('PHP', 4, 13).line, /^Da prisão, Paulo escreve à igreja de Filipos/);
  assert.match(voice('JOB', 22, 28).line, /Elifaz[\s\S]*não falaram de Deus o que era certo/);
  assert.deepEqual(voice('PSA', 23, 4), { line: 'Este é um salmo de Davi, que cuidou de ovelhas antes de ser rei de Israel.', jesus: false });
  // No meio do discurso, quem pergunta é outra pessoa: o app não diz que é Jesus.
  assert.deepEqual(voice('JHN', 14, 5), { line: '', jesus: false });
  assert.deepEqual(voice('JHN', 3, 9), { line: '', jesus: false });
  // Sabe que é Jesus, mas não com quem ele fala.
  assert.deepEqual(voice('MAT', 16, 24), { line: '', jesus: true });
  // Jesus citado numa carta: quem fala com o leitor é quem escreve.
  assert.deepEqual(voice('2CO', 12, 9), { line: LETTERS['2CO'], jesus: true });
  for (const [id, chapter, verse] of [['GEN', 26, 18], ['PSA', 91, 1], ['JER', 29, 11], ['JOB', 1, 21], ['ACT', 2, 38]]) assert.equal(voice(id, chapter, verse).line, '', id);
  assert.deepEqual(readVoice({ bookId: undefined, chapter: 1, verse: 1 }), { line: '', jesus: false });
});
