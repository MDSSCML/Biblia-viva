// A busca pela frase do jeito que a pessoa lembra: o motor (src/verse-finder.mjs), as passagens conhecidas
// (src/known-passages.mjs) e o caminho inteiro, do que ela digita até o que aparece (src/bible-search.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { placeInVersion, readVersionFile, versionOf } from '../src/bible-versions.mjs';
import { createBibleSearch, searchMessages, spokenName } from '../src/bible-search.mjs';
import { KNOWN_PASSAGES, findKnownPassage, knownPassageReference } from '../src/known-passages.mjs';
import { SUBJECTS, soundsInDanger } from '../src/moment-learning.mjs';
import { createVerseFinder, modernSpelling, plainText, rootOf, searchSubject, soundOf, wordDistance } from '../src/verse-finder.mjs';
import { readBpmCorpus } from './usfx-corpus.mjs';
import * as phrases from './fixtures/frases-lembradas.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const app = read('src/app.mjs');
const chosen = JSON.parse(read('data/versiculos-notificacao.json'));
/** Só os nomes que os testes leem. */
const NAMES = { GEN: 'Gênesis', '1KI': '1 Reis', JOB: 'Jó', PSA: 'Salmos', MAT: 'Mateus', LUK: 'Lucas', JHN: 'João', ACT: 'Atos', ROM: 'Romanos', PHP: 'Filipenses', JAS: 'Tiago', '1JN': '1 João', REV: 'Apocalipse' };
const bpm = [...readBpmCorpus()].map(([id, chapters]) => ({
  id, name: NAMES[id] ?? id, chapters: [...chapters].map(([chapter, verses]) => ({ chapter, verses })),
}));
const texts = { BPM: bpm };
for (const id of ['ONBV', 'BLIVRE', 'ARC1911']) texts[id] = readVersionFile(JSON.parse(read(`data/versoes/${id}.json`)), id, bpm);
const verseText = (id, bookId, chapter, number) => texts[id].find((book) => book.id === bookId)?.chapters.find((item) => item.chapter === chapter)?.verses
  .find((verse) => verse.number === number)?.text;

const knownCodes = new Set(chosen.map(({ code }) => code));
/** Busca pronta com as versões pedidas. */
function finderWith(...versions) {
  const finder = createVerseFinder({ isKnown: (key) => knownCodes.has(key) });
  for (const id of versions) for (const step of finder.add(id, texts[id])) assert.equal(step, undefined);
  return finder;
}
const both = finderWith('BPM', 'ARC1911');
const place = ({ bookId, chapter, number }) => `${bookId} ${chapter}:${number}`;
/** "MAT 7:7 LUK 11:9" -> ["MAT 7:7", "LUK 11:9"]. */
const places = (list) => list.split(/ (?=[1-3]?[A-Z]{2,3} )/);

/** Quantas frases saem com o versículo certo em primeiro, até o terceiro e até o oitavo. */
function measure(finder, list) {
  const totals = { first: 0, third: 0, eighth: 0, wrongSure: [], missing: [] };
  for (const [phrase, answer] of list) {
    const results = finder.find(phrase, { limit: 8 });
    const at = results.findIndex((verse) => places(answer).includes(place(verse)));
    if (at === 0) totals.first += 1;
    if (at >= 0 && at < 3) totals.third += 1;
    if (at >= 0) totals.eighth += 1;
    else totals.missing.push(phrase);
    if (at !== 0 && results[0]?.sure) totals.wrongSure.push(`${phrase} → ${place(results[0])}`);
  }
  return totals;
}
const learned = [...phrases.ALMEIDA, ...phrases.ATUAL, ...phrases.PELA_METADE, ...phrases.COM_ERRO, ...phrases.DOIS_VERSICULOS];

test('a medida: o versículo certo vem em primeiro na grande maioria das frases', () => {
  const total = measure(both, learned);
  assert.ok(total.first >= learned.length * 0.96, `em primeiro: ${total.first} de ${learned.length}`);
  assert.ok(total.third >= learned.length * 0.98, `até o terceiro: ${total.third} de ${learned.length}`);
  assert.ok(total.eighth >= learned.length * 0.985, `na lista: ${total.eighth} de ${learned.length}; faltam ${total.missing.join(' | ')}`);
  assert.ok(total.wrongSure.length <= 3, `diz que achou, e errou: ${total.wrongSure.join(' | ')}`);
  // Erro de digitação é o caso mais comum no celular: nenhum pode ficar de fora.
  assert.equal(measure(both, phrases.COM_ERRO).first, phrases.COM_ERRO.length);
});

test('a prova: frases que não serviram para ajustar a busca acertam tanto quanto as outras', () => {
  const total = measure(both, phrases.PROVA);
  assert.ok(total.first >= phrases.PROVA.length * 0.96, `em primeiro: ${total.first} de ${phrases.PROVA.length}`);
  assert.ok(total.eighth >= phrases.PROVA.length * 0.99, `na lista: ${total.eighth}; faltam ${total.missing.join(' | ')}`);
  assert.ok(total.wrongSure.length <= 2, total.wrongSure.join(' | '));
});

test('ditado popular: a busca não diz que achou', () => {
  for (const saying of phrases.NAO_ESTAO) {
    const [first] = both.find(saying, { limit: 1 });
    assert.ok(!first?.sure, `${saying} → ${first && place(first)}`);
  }
});

test('sem a Almeida de 1911 (sem internet na primeira vez), a BPM sozinha ainda acha quase todas', () => {
  const sample = [...learned, ...phrases.PROVA].filter((_, index) => index % 3 === 0);
  const total = measure(finderWith('BPM'), sample);
  assert.ok(total.eighth >= sample.length * 0.9, `na lista: ${total.eighth} de ${sample.length}`);
});

test('grafia de 1911, som e raiz', () => {
  const old = { aquelle: 'aquele', peccado: 'pecado', sancto: 'santo', propheta: 'profeta', christo: 'cristo', egreja: 'igreja', victoria: 'vitoria', commigo: 'comigo', sahiu: 'saiu', pharaoh: 'farao', pae: 'pai', ceos: 'ceus' };
  for (const [word, today] of Object.entries(old)) assert.equal(modernSpelling(word), today, word);
  // Palavra de hoje não muda.
  for (const word of ['amor', 'senhor', 'carro', 'assim', 'terra', 'partiu', 'veio', 'filho', 'chuva', 'ninguem', 'israel']) assert.equal(modernSpelling(word), word);
  for (const [typed, right] of [['fortalese', 'fortalece'], ['abita', 'habita'], ['renovarao', 'renovaram'], ['esperansa', 'esperanza'], ['jezus', 'jesus'], ['xamou', 'chamou'], ['ezpirito', 'espirito']]) {
    assert.equal(soundOf(typed), soundOf(right), `${typed} e ${right}`);
  }
  for (const family of [['esperam', 'esperar', 'esperando', 'esperou', 'esperaram'], ['ama', 'amou', 'amar'], ['caminho', 'caminhos'], ['santo', 'santa', 'santos'], ['pobre', 'pobrezinho'],
    ['multiplicou', 'multiplicação'], ['coração', 'corações'].map(plainText)].map((each) => each.map(plainText))) {
    assert.equal(new Set(family.map(rootOf)).size, 1, family.join(', '));
  }
  assert.notEqual(rootOf('coracao'), rootOf('cores'), 'coração não é "cor" com um fim');
  // Em 1911, "paes" eram os pais; os pães têm til.
  assert.equal(modernSpelling(plainText('paes')), 'pais');
  assert.notEqual(plainText('pães'), plainText('paes'));
  assert.equal(wordDistance('misericordia', 'miseriocordia', 2), 1);
  assert.equal(wordDistance('senhor', 'senhro', 2), 1, 'duas letras invertidas contam uma vez');
  assert.equal(wordDistance('amor', 'temor', 1), 2, 'para de contar depois do limite');
});

test('uma palavra digitada com erro vira a do texto; a certa e a que não existe ficam como estão', () => {
  const right = {
    fortalesa: 'fortaleza', 'oraçao': 'oração', 'salvasão': 'salvação', 'benção': 'bênção', grassa: 'graça', esperansa: 'esperança', profesia: 'profecia', jezus: 'Jesus', izrael: 'Israel',
    ansiedadi: 'ansiedade', nabucodonozor: 'Nabucodonosor', bemaventurados: 'bem aventurados', heterna: 'eterna',
  };
  for (const [typed, expected] of Object.entries(right)) assert.equal(both.correctWord(typed), expected, typed);
  const near = { miseriocordia: 'misericórdia', 'cumunhão': 'comunhão', arrependimeto: 'arrependimento', isarel: 'Israel', dues: 'Deus', senhro: 'Senhor', sabedoira: 'sabedoria' };
  for (const [typed, expected] of Object.entries(near)) {
    assert.equal(both.correctWord(typed), '', `${typed}: só com near`);
    assert.equal(both.correctWord(typed, { near: true }).toLowerCase(), expected.toLowerCase(), typed);
  }
  // Palavras de verdade que a BPM não tem: trocar por outra parecida seria pior do que não achar.
  for (const word of ['depressão', 'inferno', 'computador', 'padrasto', 'vacina', 'cigarro', 'missa', 'avião', 'pastora', 'carnaval', 'assalto', 'castidade', 'gato', 'xyz']) {
    assert.equal(both.correctWord(word, { near: true }), '', word);
  }
});

test('o texto entra aos poucos, e duas versões podem ser montadas ao mesmo tempo', () => {
  const finder = createVerseFinder({ isKnown: (key) => knownCodes.has(key) });
  const one = finder.add('BPM', bpm);
  const two = finder.add('ARC1911', texts.ARC1911);
  let steps = 0;
  let open = 2;
  while (open) {
    open = 0;
    for (const build of [one, two]) if (!build.next().done) open += 1;
    steps += 1;
    // Procurar no meio da montagem não quebra: responde só com o que já está pronto.
    if (steps === 600) assert.deepEqual(finder.find('tudo posso naquele que me fortalece'), []);
  }
  assert.ok(steps > 1189, 'uma pausa por capítulo, no mínimo');
  assert.ok(finder.has('BPM') && finder.has('ARC1911') && !finder.has('ONBV'));
  assert.equal(finder.size, both.size);
  for (const [phrase] of learned.slice(0, 60)) assert.deepEqual(finder.find(phrase), both.find(phrase), phrase);
  // Pedir a mesma versão outra vez não repete os versículos.
  assert.ok(finder.add('BPM', bpm).next().done);
  assert.deepEqual(both.find(''), []);
  assert.deepEqual(both.find('?!'), []);
  assert.deepEqual(createVerseFinder().find('amor'), []);
});

test('só o assunto do pedido', () => {
  const cases = {
    'versículo que fala sobre casamento': 'casamento', 'onde está escrito que Deus é amor?': 'Deus é amor', 'qual é o versículo do filho pródigo': 'filho pródigo',
    'o que a bíblia diz sobre o divórcio': 'divórcio', 'onde está escrito que o amor é paciente': 'o amor é paciente', 'onde está o teu tesouro': 'onde está o teu tesouro', 'eu quero a tua paz': 'eu quero a tua paz', versículo: 'versículo', amor: 'amor',
  };
  for (const [query, expected] of Object.entries(cases)) assert.equal(searchSubject(query), expected, query);
});

test('passagens conhecidas: cada uma existe no texto, e cada nome leva a uma só', () => {
  assert.ok(KNOWN_PASSAGES.length > 280);
  const seen = new Map();
  for (const passage of KNOWN_PASSAGES) {
    const label = `${passage.title} (${knownPassageReference(passage, passage.bookId)})`;
    for (const [chapter, verse] of [[passage.chapter, passage.verse], [passage.lastChapter, passage.lastVerse]]) {
      for (const id of Object.keys(texts)) assert.ok(verseText(id, passage.bookId, chapter, verse), `${label}: ${id} ${chapter}:${verse}`);
    }
    assert.ok(passage.lastChapter > passage.chapter || (passage.lastChapter === passage.chapter && passage.lastVerse > passage.verse), label);
    for (const name of passage.names) {
      assert.ok(name.length > 0 && name.length < 8, `${label}: nome vazio ou comprido demais`);
      const key = name.map(({ spelling }) => spelling).sort().join(' ');
      assert.ok(!seen.has(key), `${label} e ${seen.get(key)} têm o nome "${key}"`);
      seen.set(key, label);
    }
    const found = findKnownPassage(passage.title);
    assert.equal(found?.title, passage.title, label);
    assert.ok(found.alone && found.exact, label);
  }
});

test('passagens conhecidas: do jeito que a pessoa chama', () => {
  const cases = {
    'filho pródigo': 'LUK 15:11', 'a parábola do filho prodigo na bíblia': 'LUK 15:11', 'onde fica a história de Zaqueu?': 'LUK 19:1', 'filho prodijo': 'LUK 15:11',
    'bom samaritano': 'LUK 10:25', samaritana: 'JHN 4:1', 'arca de noe': 'GEN 6:9', 'os 10 mandamentos': 'EXO 20:1', '5 pães e 2 peixes': 'JHN 6:1', '12 discípulos': 'MAT 10:1',
    // A história contada com as próprias palavras.
    'homem que subiu na árvore para ver Jesus': 'LUK 19:1', 'jesus ressuscitou a filha de jairo': 'MRK 5:21', 'elias foi alimentado pelos corvos': '1KI 17:1', 'cego que jesus curou com lama': 'JHN 9:1',
    'sansão perdeu a força quando cortaram o cabelo': 'JDG 13:1', 'quatro amigos desceram o paralítico pelo telhado': 'MRK 2:1', 'rei que mandou cortar a criança no meio': '1KI 3:16',
    'gideão e os 300': 'JDG 7:1', '666': 'REV 13:11', 'moisés abriu o mar': 'EXO 14:1', 'jesus acalmou a tempestade': 'MRK 4:35', natal: 'LUK 2:1', 'sermão da montanha': 'MAT 5:1', cruxificação: 'LUK 23:26',
  };
  for (const [query, expected] of Object.entries(cases)) {
    const found = findKnownPassage(query);
    assert.equal(found && `${found.bookId} ${found.chapter}:${found.verse}`, expected, query);
  }
  for (const query of ['jesus', 'pedro', 'senhor', 'fé', 'o amor é paciente', 'o bom pastor dá a vida pelas ovelhas', 'mulher', '', 'de', 'davi']) assert.equal(findKnownPassage(query), null, query);
  assert.equal(findKnownPassage('davi matou golias com uma pedra').alone, false, 'com outras palavras, pode ser um versículo da história');
  assert.equal(findKnownPassage('a língua é um fogo').exact, false, 'não é "línguas de fogo"');
  assert.equal(knownPassageReference(findKnownPassage('filho pródigo'), 'Lucas'), 'Lucas 15:11–32');
  assert.equal(knownPassageReference(findKnownPassage('arca de noé'), 'Gênesis'), 'Gênesis 6:9 a 9:17');
});

test('o mesmo versículo em outra versão, também onde a numeração muda', () => {
  const at = (from, to, bookId, chapter, number) => {
    const found = placeInVersion(texts[to], { bookId, chapter, number, text: verseText(from, bookId, chapter, number) });
    return found && `${found.chapter}:${found.number}`;
  };
  assert.equal(at('ARC1911', 'BPM', 'PHP', 4, 13), '4:13');
  assert.equal(at('ARC1911', 'BPM', 'ROM', 16, 25), '14:24');
  assert.equal(at('BPM', 'ONBV', 'ROM', 14, 26), '16:27');
  assert.equal(at('ARC1911', 'BPM', 'MAT', 23, 13), '23:14');
  assert.equal(at('ARC1911', 'BPM', '1KI', 22, 53), '22:52');
  assert.equal(at('BPM', 'ONBV', 'MAT', 7, 1), '7:1', 'texto diferente não muda o número');
  assert.equal(at('ARC1911', 'BPM', 'ACT', 8, 37), null, 'a BPM não traz este versículo');
});

/** A busca do app, com os textos de verdade e sem espera. */
function createSearch(sources = {}) {
  const counts = { old: 0 };
  const search = createBibleSearch({
    readBpm: () => bpm, readChosen: () => chosen, pause: async () => {},
    readOld: async () => { counts.old += 1; return texts.ARC1911; },
    ...sources,
  });
  return { ...search, counts, ask: (query, version = 'BPM', limit) => search.search(query, { books: texts[version], version, limit }) };
}
const ready = createSearch();

test('busca: a palavra que está no texto continua como sempre, e nem monta a busca por frase', async () => {
  const search = createSearch({ readBpm: () => assert.fail('não precisava') });
  const found = await search.ask('Senhor é o meu pastor');
  assert.equal(found.kind, 'words');
  assert.deepEqual(found.results.map(place), ['PSA 23:1']);
  const love = await search.ask('amar*');
  assert.equal(love.results.length, 50);
  assert.equal(love.more(50).length, 50);
  assert.match(searchMessages(love).summary, /^Busca na Bíblia: palavras que começam com “amar” · mostrando 50 de \d+ resultado\(s\)$/);
  assert.equal(search.counts.old, 0);
  assert.equal((await search.ask('xyz*')).kind, 'none');
});

test('busca: a frase lembrada mostra o versículo da versão aberta e onde a frase está', async () => {
  const found = await ready.ask('tudo posso naquele que me fortalece');
  assert.equal(found.kind, 'similar');
  assert.equal(found.level, 'sure');
  assert.deepEqual(found.results.map(place), ['PHP 4:13']);
  assert.equal(found.results[0].text, verseText('BPM', 'PHP', 4, 13));
  assert.deepEqual(found.results[0].quote, { version: 'ARC1911', text: 'Posso todas as coisas n’aquelle que me fortalece.' });
  assert.equal(searchMessages(found).summary, 'Na BPM, “tudo posso naquele que me fortalece” está com outras palavras. É este que você procura?');
  // Do versículo comprido, só o pedaço da frase; quando a BPM já diz quase igual, não precisa.
  const [first] = (await ready.ask('não temas porque eu sou contigo')).results;
  assert.equal(first.quote.text, '…não temas, porque eu sou comtigo…');
  assert.equal((await ready.ask('o senhor é o meu pastor e nada me faltara')).results[0].quote, undefined);
  for (const version of ['ONBV', 'BLIVRE', 'ARC1911']) {
    const other = await ready.ask('tudo posso naquele que me fortalece', version);
    assert.equal(other.results[0].text, verseText(version, 'PHP', 4, 13), version);
    assert.equal(Boolean(other.results[0].quote), version !== 'ARC1911', version);
  }
  // Só os que se parecem mesmo: a lista é curta.
  assert.ok((await ready.ask('a resposta calma acaba com a raiva')).results.length < 4);
});

test('busca: cada jeito de pedir', async () => {
  const cases = [
    ['filho pródigo', 'passage', null], ['natal', 'words', null], ['versículo que fala sobre casamento', 'words', 'casamento'], ['miseriocordia', 'words', 'misericórdia'],
    ['salmo 23 senhor', 'words', 'senhor'], ['salmo 91 mil cairão', 'similar', 'mil cairão'], ['Porque Deus amou o mundo (João 3:16)', 'reference', null], ['1 joão', 'reference', null],
    ['apocalipse', 'reference', null], ['deus ajuda quem cedo madruga', 'similar', null], ['asdf qwer', 'none', null], ['dinossauro', 'none', null], ['inferno', 'similar', null],
    ['depressão', 'subject', null], ['estou desempregado', 'subject', null], ['versículo para quem está desempregado', 'subject', 'quem está desempregado'],
  ];
  for (const [query, kind, term] of cases) {
    const found = await ready.ask(query);
    assert.equal(found.kind, kind, query);
    if (term) assert.equal(found.term, term, query);
    assert.equal(found.total >= found.results.length, true, query);
    const { summary, count } = searchMessages(found);
    assert.ok(summary && count, query);
    assert.doesNotMatch(`${summary} ${count}`, /undefined|null|NaN/, query);
  }
  assert.equal((await ready.ask('natal')).passage.title, 'O nascimento de Jesus', 'a passagem aparece em cima do que a palavra achou');
  assert.deepEqual((await ready.ask('salmo 23 senhor')).results.map(place), ['PSA 23:1', 'PSA 23:6'], 'só no capítulo');
  assert.deepEqual((await ready.ask('salmo 91 mil cairão')).results.map(place), ['PSA 91:7']);
  assert.deepEqual((await ready.ask('Porque Deus amou o mundo (João 3:16)')).place, { book: 'JHN', chapter: 3, firstVerse: 16, lastVerse: 16 });
  assert.match(searchMessages(await ready.ask('miseriocordia')).summary, /^Não achei “miseriocordia”\. Procurei “misericórdia” · mostrando 50 de/);
  assert.match(searchMessages(await ready.ask('deus ajuda quem cedo madruga')).summary, /pode ser que essa frase não esteja nela/);
  assert.match(searchMessages(await ready.ask('inferno')).summary, /não aparece na BPM\. A Almeida de 1911 usa essa palavra nestes versículos:$/);
  assert.equal(searchMessages(await ready.ask('filho pródigo')).summary, '“filho pródigo” é uma passagem conhecida:');
});

test('busca: a passagem conhecida aparece no lugar certo', async () => {
  // Contou a história: a passagem e, dela, só os versículos que combinam.
  const told = await ready.ask('anjo soltou pedro da prisão');
  assert.equal(told.kind, 'passage');
  assert.equal(told.passage.title, 'Pedro é solto da prisão');
  assert.ok(told.results.length > 0 && told.results.every((verse) => verse.bookId === 'ACT' && verse.chapter === 12));
  assert.equal(searchMessages(told).summary, 'Esta passagem pode ser a que você procura:');
  assert.equal(place((await ready.ask('zaqueu subiu na árvore')).results[0]), 'LUK 19:5', 'os da passagem vêm antes');
  // Achou a frase em outro lugar: o versículo primeiro, a passagem embaixo.
  const tongue = await ready.ask('a língua é um fogo');
  assert.equal(place(tongue.results[0]), 'JAS 3:6');
  assert.equal(tongue.passageLast, true);
  assert.ok(!(await ready.ask('a fé sem obras é morta')).passageLast, 'o versículo é da passagem: ela fica em cima');
  // A palavra está no texto: o cartão só fica quando é o nome inteiro.
  assert.equal((await ready.ask('um dia para o senhor é como mil anos')).passage, null);
  assert.equal((await ready.ask('eu sou o bom pastor')).passage.title, 'O bom pastor');
});

test('busca: versículo que a versão aberta não traz vem da outra, e abre no que fica antes', async () => {
  const found = await ready.ask('creio que jesus cristo é o filho de deus eunuco');
  const verse = found.results.find((item) => place(item) === 'ACT 8:37');
  assert.equal(verse.version, 'ARC1911');
  assert.equal(verse.openAt, 36);
  assert.equal(verse.text, verseText('ARC1911', 'ACT', 8, 37));
  // Fim de Romanos: a mesma doxologia não aparece duas vezes, e o número é o da versão aberta.
  const doxology = (await ready.ask('ao unico deus sabio seja dada gloria')).results.map(place);
  assert.ok(doxology.includes('ROM 14:26') && !doxology.includes('ROM 16:27'));
  assert.ok((await ready.ask('ao unico deus sabio seja dada gloria', 'ONBV')).results.map(place).includes('ROM 16:27'));
});

test('busca: assunto que a Bíblia não nomeia mostra os versículos escolhidos, do que mais acolhe para os outros', async () => {
  const found = await ready.ask('depressão');
  assert.equal(found.subject, 'tristeza');
  assert.equal(place(found.results[0]), 'PSA 34:18');
  assert.equal(found.results.length, 8);
  assert.equal(found.more(8).length, Math.min(50, found.total - 8));
  assert.equal(new Set([...found.results, ...found.more(8), ...found.more(58)].map(place)).size, found.total, 'nenhum repetido');
  assert.equal(searchMessages(found).summary, '“depressão” não aparece na BPM. Versículos escolhidos sobre Tristeza e consolo:');
  assert.equal((await ready.ask('depressão', 'ONBV')).results[0].text, verseText('ONBV', 'PSA', 34, 18));
  // Quem escreve uma frase recebe os parecidos, com o assunto oferecido embaixo.
  const phrase = await ready.ask('perdi minha mãe');
  assert.equal(phrase.kind, 'similar');
  assert.equal(phrase.offer, 'luto');
  const opened = ready.openSubject(phrase, bpm);
  assert.equal(opened.kind, 'subject');
  assert.equal(searchMessages(opened).summary, `Versículos escolhidos sobre ${SUBJECTS.luto}:`);
  assert.equal((await ready.ask('tudo posso naquele que me fortalece')).offer, undefined, 'achou: não oferece nada');
  for (const subject of Object.keys(SUBJECTS)) assert.ok(ready.openSubject({ query: 'x', term: 'x', version: 'BPM', offer: subject }, bpm).total > 10, subject);
});

test('busca: quem escreve que quer morrer é acolhido, e não recebe versículos com essas palavras', async () => {
  for (const query of ['quero morrer', 'Não quero mais viver', 'estou pensando em me matar', 'suicídio', 'vou tirar minha vida', 'desisti de viver']) {
    assert.ok(soundsInDanger(query), query);
    const found = await ready.ask(query);
    assert.equal(found.kind, 'subject', query);
    assert.equal(found.danger, true, query);
    assert.equal(place(found.results[0]), 'PSA 34:18', query);
    assert.match(searchMessages(found).summary, /^Você não está sozinho\. .*alguém de confiança ou um serviço de apoio emocional/, query);
  }
  for (const query of ['para mim o viver é cristo e o morrer é lucro', 'não morrerei mas viverei', 'os que procuram tirar a minha vida', 'ainda que eu morra', 'morrer']) assert.ok(!soundsInDanger(query), query);
});

test('busca: a Almeida de 1911 é lida uma vez, só quando a palavra não está no texto', async () => {
  const search = createSearch();
  await search.ask('amor');
  assert.equal(search.counts.old, 0);
  await Promise.all([search.ask('tudo posso naquele que me fortalece'), search.ask('mil cairão ao teu lado')]);
  await search.ask('a resposta calma acaba com a raiva');
  assert.equal(search.counts.old, 1);
});

test('busca: sem a Almeida, responde com a BPM e tenta de novo na próxima', async () => {
  let online = false;
  const search = createSearch({ readOld: async () => { if (!online) throw new Error('Sem internet'); return texts.ARC1911; } });
  const alone = await search.ask('tudo posso naquele que me fortalece');
  assert.equal(place(alone.results[0]), 'PHP 4:13');
  assert.equal(alone.results[0].quote, undefined);
  assert.ok(!alone.later);
  online = true;
  assert.equal((await search.ask('tudo posso naquele que me fortalece')).results[0].quote.version, 'ARC1911');
  // Economia de dados: readOld devolve null, sem erro.
  assert.equal(place((await createSearch({ readOld: async () => null }).ask('mil cairão ao teu lado')).results[0]), 'PSA 91:7');
});

test('busca: com a internet lenta, mostra o que já tem e entrega a resposta melhor depois', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let arrive;
  const search = createSearch({ readOld: () => new Promise((resolve) => { arrive = resolve; }) });
  const asked = search.ask('tudo posso naquele que me fortalece');
  while (!arrive) await new Promise((resolve) => { setImmediate(resolve); });
  t.mock.timers.tick(3000);
  const found = await asked;
  assert.equal(found.kind, 'similar');
  assert.ok(found.later instanceof Promise);
  arrive(texts.ARC1911);
  const better = await found.later;
  assert.equal(better.level, 'sure');
  assert.equal(better.results[0].quote.version, 'ARC1911');
});

test('busca: antes de a BPM carregar, não quebra', async () => {
  const search = createSearch({ readBpm: () => [], readChosen: () => null });
  assert.equal(await search.prepare(), false);
  assert.equal((await search.search('tudo posso naquele que me fortalece', { books: [], version: 'BPM' })).kind, 'none');
});

test('app: liga a busca, os cartões e os avisos', () => {
  const html = read('index.html');
  const styles = read('styles.css');
  assert.match(app, /const bibleSearch = createBibleSearch\(\{/);
  assert.match(app, /if \(navigator\.connection\?\.saveData && !\(await isOldVersionSaved\(\)\)\) return null;/);
  assert.match(app, /if \(await bibleSearch\.prepare\(\) && await isOldVersionSaved\(\)\) await bibleSearch\.prepareOld\(\);/);
  assert.match(app, /announce\(searchMessages\(found\)\.summary\);/);
  assert.match(app, /elements\.verseList\[found\.passageLast \? 'append' : 'prepend'\]\(createPassageCard\(found\.passage, found\.kind !== 'passage'\)\);/);
  // Trocou de versão com a busca na tela: refaz a busca inteira na versão nova.
  assert.match(app, /await searchText\(state\.globalSearch\.query, \+\+state\.searchRequestVersion, \{ limit: Math\.max\(50, state\.globalSearch\.results\.length\), move: false \}\);/);
  assert.match(html, /<button id="search-offer" class="text-button search-prefix" type="button" hidden><\/button>/);
  for (const name of ['.passage-card', '.global-result-note']) {
    assert.ok(styles.includes(`\n${name} {`) || styles.includes(`\r\n${name} {`), name);
    assert.ok(styles.includes(`:root[data-theme="dark"] ${name}`), `${name} no modo noturno`);
  }
  // A busca não fala com servidor nenhum nem com a IA.
  for (const path of ['src/bible-search.mjs', 'src/verse-finder.mjs', 'src/known-passages.mjs']) assert.doesNotMatch(read(path), /fetch\(|https?:|gemini|localStorage/i, path);
  assert.equal(versionOf('ARC1911').nome, 'Almeida Revista e Corrigida de 1911');
  assert.equal(spokenName('ARC1911'), 'Almeida de 1911');
});
