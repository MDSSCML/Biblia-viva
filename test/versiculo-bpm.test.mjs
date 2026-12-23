// Versículo a fundo: notas prontas do app, pedaços do Frase por frase e ligações sem repetição.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BIBLE_VERSIONS, findSameVerse } from '../src/bible-versions.mjs';
import { buildVerseStudyPrompt, MAX_VERSE_NOTE_LENGTH } from '../src/study-prompt.mjs';
import { MAX_PIECES, splitVerse } from '../src/verse-pieces.mjs';
import { findVerseNote, formatVerseNote, VERSE_NOTES, WORD_NOTES } from '../src/bpm-notes.mjs';
import { READING_NOTES } from '../src/reading-notes.mjs';
import { chooseWikiTopics, parseWikiScope } from '../src/wiki.mjs';
import { dropRepeatedLinks, restoreVerseSections, runStudy, splitStudySections } from '../src/study-ui.mjs';
import { requestStudy } from '../src/study-client.mjs';
import { buildAskPrompt } from '../src/ask.mjs';
import { createStudyHandler } from '../src/study-handler.mjs';
import { createFirebaseStudy } from '../src/study-firebase.mjs';
import { readBpmCorpus } from './usfx-corpus.mjs';

const corpus = readBpmCorpus();
const booksOf = (id) => JSON.parse(readFileSync(new URL(`../data/versoes/${id}.json`, import.meta.url), 'utf8')).livros;
const onbv = booksOf('ONBV');
const booksLoaded = new Map();
const booksCache = (id) => booksLoaded.get(id) ?? booksLoaded.set(id, booksOf(id)).get(id);
const bpmOf = (bookId, chapter, verse) => corpus.get(bookId).get(chapter).find((item) => item.number === verse).text;
const same = (books, bookId, chapter, verse) => findSameVerse(books[bookId][chapter - 1][verse - 1], corpus.get(bookId).get(chapter), verse);

const isaiah = { reference: 'Isaías 45:1', text: onbv.ISA[44][0], kind: 'verse', version: 'ONBV',
  note: formatVerseNote(findVerseNote({ bookId: 'ISA', chapter: 45, verse: 1, text: onbv.ISA[44][0], bpm: bpmOf('ISA', 45, 1) })),
};
/** Nota para quem lê a BPM. */
const bpmNoteOf = (bookId, chapter, verse) => findVerseNote({ bookId, chapter, verse, text: bpmOf(bookId, chapter, verse) });
/** Nota de um versículo da ONBV. */
const noteOf = (bookId, chapter, verse) => findVerseNote({ bookId, chapter, verse, text: onbv[bookId][chapter - 1][verse - 1], bpm: same(onbv, bookId, chapter, verse) });

test('acha o mesmo versículo, mesmo com tradução bem livre', () => {
  assert.match(same(onbv, 'ISA', 45, 1), /ungido/);
  assert.match(same(onbv, 'PSA', 23, 1), /nada me faltará/);
  assert.match(same(onbv, 'JON', 3, 3), /de três dias de caminhada/);
  // Igual, sem capítulo ou sem versículo: nada a comparar.
  const psalm = corpus.get('PSA').get(23);
  assert.equal(findSameVerse(psalm[0].text, psalm, 1), '');
  assert.equal(findSameVerse('Texto', null, 1), '');
  assert.equal(findSameVerse('Texto', psalm, 99), '');
});

test('numeração diferente entre as versões: não compara textos trocados', () => {
  assert.equal(same(booksOf('ARC1911'), '1KI', 22, 44), '');
  assert.equal(same(booksOf('BLIVRE'), 'MAT', 23, 13), '');
});

test('nas três versões inteiras, quase todo versículo é achado na BPM', () => {
  for (const { id } of BIBLE_VERSIONS.filter((version) => version.fonte)) {
    let total = 0;
    let found = 0;
    const books = booksOf(id);
    for (const [bookId, chapters] of corpus) {
      for (const [chapter, verses] of chapters) {
        (books[bookId]?.[chapter - 1] ?? []).forEach((text, index) => {
          if (!text) return;
          total += 1;
          if (findSameVerse(text, verses, index + 1)) found += 1;
        });
      }
    }
    assert.ok(found / total > 0.99, `${id}: ${found} de ${total}`);
  }
});

test('nota: o app acha o que importa e fica quieto no resto', () => {
  assert.match(noteOf('ISA', 45, 1).trecho, /ao seu ungido, a Ciro/);
  assert.match(noteOf('ISA', 45, 1).nota, /óleo.*Messias.*rei persa/);
  assert.equal(noteOf('PSA', 23, 1).trecho, 'nada me faltará');
  assert.match(noteOf('JON', 3, 3).nota, /Não dá para ter certeza/);
  assert.match(noteOf('ECC', 1, 2).nota, /vapor/);
  // Nada importante de fora: nenhuma nota.
  assert.equal(noteOf('ACT', 17, 18), null);
  assert.equal(noteOf('JHN', 3, 16), null);
  // Só na BPM: a nota conta o que faltou. No próprio texto: a nota explica a palavra.
  assert.equal(noteOf('ISA', 45, 1).falta, true);
  assert.equal(bpmNoteOf('ISA', 45, 1).falta, false);
  assert.match(bpmNoteOf('JON', 3, 3).nota, /Não dá para ter certeza/);
  assert.match(bpmNoteOf('PSA', 136, 1).nota, /hesed/);
  // Mesma palavra em outro sentido: o braço do ceifeiro, o pavor que cai sobre os reinos.
  assert.equal(bpmNoteOf('ISA', 17, 5), null);
  assert.equal(bpmNoteOf('2CH', 20, 29), null);
  // Frase que falta por causa dos manuscritos, e não da tradução.
  assert.equal(noteOf('LUK', 9, 56), null);
  assert.equal(noteOf('ROM', 8, 1), null);
  assert.equal(findVerseNote({ chapter: 1, verse: 1, text: 'ungido' }), null);
  assert.equal(findVerseNote({ bookId: 'ISA', chapter: 45, verse: 1, text: 'a' }), null);
  assert.equal(formatVerseNote(null), '');
});

test('listas: cada trecho está na BPM, cada palavra acha versículo e as notas são exceção nas quatro versões', () => {
  for (const [ref, trecho, nota] of VERSE_NOTES) {
    const [bookId, place] = ref.split(' ');
    const [chapter, verse] = place.split(':').map(Number);
    assert.ok(bpmOf(bookId, chapter, verse).includes(trecho), `${ref}: "${trecho}" não está na BPM`);
    assert.equal(noteOf(bookId, chapter, verse).nota, nota, ref);
    assert.equal(bpmNoteOf(bookId, chapter, verse).nota, nota, ref);
  }
  for (const { id, fonte } of BIBLE_VERSIONS) {
    const books = fonte ? booksOf(id) : null;
    const used = new Set();
    let total = 0;
    for (const [bookId, chapters] of corpus) {
      for (const [chapter, verses] of chapters) {
        for (const { number, text: bpm } of verses) {
          const text = books ? books[bookId][chapter - 1][number - 1] : bpm;
          if (!text) continue;
          const note = findVerseNote({ bookId, chapter, verse: number, text, bpm: books ? findSameVerse(text, verses, number) : '' });
          if (!note) continue;
          total += 1;
          assert.ok(formatVerseNote(note).length <= MAX_VERSE_NOTE_LENGTH, `${id} ${bookId} ${chapter}:${number}`);
          WORD_NOTES.forEach((word, index) => { if (note.nota.startsWith(word.nota)) used.add(index); });
        }
      }
    }
    if (!books) WORD_NOTES.forEach((word, index) => assert.ok(used.has(index), `sem versículo: ${word.nota.slice(0, 40)}`));
    // Se passar muito disso, alguma palavra ficou larga demais.
    assert.ok(total > 800 && total < 1600, `${id}: ${total} versículos com nota`);
  }
});

test('pedido: a nota diz se falta na tradução ou se explica o próprio texto', () => {
  const missing = buildVerseStudyPrompt(isaiah);
  assert.ok(missing.includes(isaiah.note));
  assert.match(missing, /O que a ONBV deixou de fora neste versículo/);
  assert.match(missing, /Isto precisa aparecer na explicação/);
  assert.match(missing, /Não faça nenhuma outra comparação entre traduções/);
  // Não vai o versículo inteiro da BPM: a IA escolhia a diferença errada.
  assert.ok(!missing.includes('despojar os reis de suas armaduras'));
  assert.match(buildVerseStudyPrompt({ ...isaiah, version: 'ARC1911' }), /O que a ARC1911 diz de outro jeito neste versículo/);

  const without = buildVerseStudyPrompt({ ...isaiah, note: undefined });
  assert.match(without, /a ONBV conta o texto com liberdade[^\n]*não compare traduções na explicação\./);
  assert.doesNotMatch(without, /BPM/);

  // Quem lê a BPM: a palavra é explicada, sem falar em tradução.
  const jonah = { reference: 'Jonas 3:3', text: bpmOf('JON', 3, 3), kind: 'verse' };
  const own = buildVerseStudyPrompt({ ...jonah, note: formatVerseNote(bpmNoteOf('JON', 3, 3)) });
  assert.match(own, /Sobre um trecho deste versículo[^\n]*\nTrecho do versículo: “de três dias de caminhada”/);
  assert.match(own, /onde a nota fala em dúvida ou em mais de uma leitura, mantenha a dúvida/);
  assert.doesNotMatch(own, /Trecho da BPM|conta o texto com liberdade|entre traduções/);
  assert.doesNotMatch(buildVerseStudyPrompt(jonah), /Sobre um trecho deste versículo/);
  assert.deepEqual(BIBLE_VERSIONS.filter((version) => version.livre).map((version) => version.id), ['ONBV']);
  for (const version of BIBLE_VERSIONS) assert.equal(typeof version.livre, 'boolean', version.id);
});

/** Cada versículo de uma nota de leitura, com o trecho da BPM que o confirma. */
const readingVerses = ([passagens, , trechos]) => {
  const verses = parseWikiScope(passagens).flatMap(({ bookId, from, verses: [first, last] }) => (
    Array.from({ length: last - first + 1 }, (_, index) => [bookId, from, first + index])));
  const parts = trechos.split(' | ');
  assert.equal(parts.length, verses.length, passagens);
  return verses.map((verse, index) => [...verse, parts[index]]);
};

test('leituras das igrejas: cada nota no versículo certo, bem formada e na frente das outras', () => {
  const seen = new Set();
  for (const note of READING_NOTES) {
    const [passagens, tipo, , nota] = note;
    assert.ok(['leituras', 'uso'].includes(tipo), passagens);
    assert.ok(nota.length >= 150 && nota.length <= 800 && nota.endsWith('.') && !/\n/.test(nota), passagens);
    for (const [bookId, chapter, verse, trecho] of readingVerses(note)) {
      const where = `${bookId} ${chapter}:${verse}`;
      assert.ok(!seen.has(where), `${where} em duas notas`);
      seen.add(where);
      assert.ok(bpmOf(bookId, chapter, verse).includes(trecho), `${where}: "${trecho}" não está na BPM`);
      // A mesma nota nas quatro versões, com a nota de leitura na frente das de palavra.
      for (const { id, fonte } of BIBLE_VERSIONS) {
        const text = fonte ? booksCache(id)[bookId][chapter - 1][verse - 1] : bpmOf(bookId, chapter, verse);
        if (text) assert.equal(findVerseNote({ bookId, chapter, verse, text }).nota, nota, `${id} ${where}`);
      }
    }
  }
  assert.ok(seen.size > 100);
});

test('leituras das igrejas: só protestantes, e nenhuma nota toma partido', () => {
  for (const [passagens, tipo, , nota] of READING_NOTES) {
    // Escolha do dono do app: não citar nem comparar com outras tradições.
    assert.doesNotMatch(nota, /cat[óo]lic|ortodox|\bpapa\b|\bpadres?\b|Jeová|Vaticano/i, passagens);
    assert.doesNotMatch(nota, /leitura (?:certa|correta|errada|verdadeira|melhor)|heresia|seita|erram|estão errad|na verdade|infelizmente|falsa doutrina/i, passagens);
    // Quem lê de um jeito ou de outro encontra o que une.
    if (tipo === 'leituras') assert.match(nota, /Em comum: /, passagens);
  }
  // Onde o mau uso machuca, a nota diz com clareza.
  const noteAt = (bookId, chapter, verse) => bpmNoteOf(bookId, chapter, verse).nota;
  assert.match(noteAt('EPH', 5, 22), /não autoriza violência/);
  assert.match(noteAt('PRO', 13, 24), /não autoriza machucar/);
  assert.match(noteAt('MAT', 5, 29), /Não é uma ordem para ferir o corpo/);
  assert.match(noteAt('JAS', 5, 15), /não manda trocar o médico pela oração/);
  assert.match(noteAt('GEN', 9, 25), /não autoriza isso/);
  assert.match(noteAt('MRK', 16, 18), /não é ordem para se arriscar/);
});

test('pedido: leituras lado a lado; mau uso sem bronca; nada muda nos outros versículos', () => {
  const promptOf = (bookId, chapter, verse) => buildVerseStudyPrompt({
    reference: 'X 1:1', text: bpmOf(bookId, chapter, verse), note: formatVerseNote(bpmNoteOf(bookId, chapter, verse)),
  });
  const beast = promptOf('REV', 13, 18);
  assert.match(beast, /As igrejas protestantes leem este versículo de jeitos diferentes/);
  assert.match(beast, /Nero.*616.*ainda virão.*símbolo/);
  assert.match(beast, /Não diga nem sugira qual é a certa/);
  assert.match(beast, /a aplicação precisa servir a qualquer uma delas/);
  assert.match(beast, /e só ali, uma vez/);
  assert.match(beast, /não copie as frases acima/);
  const judge = promptOf('MAT', 7, 1);
  assert.match(judge, /costuma ser usado fora do sentido/);
  assert.match(judge, /sem bronca em quem usa assim/);
  assert.doesNotMatch(promptOf('ACT', 17, 18), /(?:jeitos diferentes|fora do sentido) \(informação já conferida/);
});

test('pedaços: cortes certos nos versículos que a IA cortava mal', () => {
  assert.deepEqual(splitVerse(bpmOf('JON', 3, 3)), [
    'Então Jonas se levantou e foi a Nínive, de acordo com a palavra do SENHOR.',
    'Ora, Nínive era uma cidade extremamente grande, de três dias de caminhada.',
  ]);
  assert.deepEqual(splitVerse(bpmOf('PSA', 23, 1)), ['O SENHOR é o meu pastor;', 'nada me faltará.']);
  assert.deepEqual(splitVerse(onbv.PSA[22][0]), ['O Senhor é o meu pastor.', 'Ele me dá tudo de que preciso!']);
  assert.deepEqual(splitVerse(onbv.ACT[16][17]), [
    'Paulo teve também um debate com alguns dos filósofos epicureus e estoicos.',
    'A reação destes, quando ele falou de Jesus e da sua ressurreição, foi:',
    'O que este tagarela está tentando dizer?',
    'ou: ‘Ele está fazendo propaganda de alguma religião estrangeira’',
  ]);
  assert.deepEqual(splitVerse(onbv.JHN[3][8])[1], 'Como o Senhor, sendo um judeu, pede a mim, uma samaritana, água para beber?');
  // Quem apresenta a fala vai com o começo dela, e nenhum pedaço termina pendurado num "que,".
  assert.deepEqual(splitVerse(bpmOf('ACT', 2, 38)), [
    'Pedro lhes respondeu: Arrependam-se, e cada um de vocês seja batizado em nome de Jesus Cristo para o perdão dos pecados,',
    'e receberão o dom do Espírito Santo.',
  ]);
  assert.deepEqual(splitVerse(bpmOf('JHN', 3, 5)), [
    'Jesus respondeu: Em verdade, em verdade lhe digo que, se alguém não nascer da água e do Espírito, não pode entrar no Reino de Deus.',
  ]);
  assert.deepEqual(splitVerse('Jesus chorou.'), ['Jesus chorou.']);
  assert.deepEqual(splitVerse(''), []);
  assert.deepEqual(splitVerse(undefined), []);
});

test('pedaços: nas quatro versões inteiras, nenhuma palavra se perde nem muda de lugar', () => {
  const letters = (text) => text.replace(/[^\p{L}\p{N}]+/gu, '');
  for (const { id, fonte } of BIBLE_VERSIONS) {
    const books = fonte ? booksOf(id) : null;
    for (const [bookId, chapters] of corpus) {
      for (const [chapter, verses] of chapters) {
        const texts = books ? books[bookId][chapter - 1] : verses.map((verse) => verse.text);
        texts.forEach((text, index) => {
          if (!text) return;
          const pieces = splitVerse(text);
          const where = `${id} ${bookId} ${chapter}:${index + 1}`;
          assert.equal(letters(pieces.join('')), letters(text), where);
          assert.ok(pieces.length >= 1 && pieces.length <= MAX_PIECES, where);
          // Sem aspas duplas (o pedido põe as dele) e sem começar por vírgula.
          assert.ok(pieces.every((piece) => !/[“”]/.test(piece) && !/^[,;.\s]/.test(piece)), where);
        });
      }
    }
  }
});

test('pedido: os pedaços vão prontos e a IA só explica', () => {
  const prompt = buildVerseStudyPrompt({ reference: 'Jonas 3:3', text: bpmOf('JON', 3, 3) });
  assert.match(prompt, /já divididos, para a parte com o título FRASE POR FRASE \(são 2\):\n“Então Jonas se levantou e foi a Nínive, de acordo com a palavra do SENHOR\.”\n“Ora, Nínive/);
  assert.match(prompt, /Não junte, não corte, não pule e não mude nenhum/);
  assert.match(buildVerseStudyPrompt({ reference: 'João 11:35', text: 'Jesus chorou.' }), /já divididos, para a parte com o título FRASE POR FRASE \(um só\):\n“Jesus chorou\.”/);
});

test('título esquecido: o app recria o Frase por frase que ficou colado no Contexto', () => {
  const verse = bpmOf('MAT', 16, 18);
  const pieces = splitVerse(verse).map((piece) => `“${piece}” — Explicação.`);
  const context = 'Mateus abre o Novo Testamento.\n\nPedro acabou de dizer que Jesus é “o Cristo”.';
  const titles = (study) => restoreVerseSections(splitStudySections(study), verse).map((section) => section.title);
  // Caso visto em Mateus 16:18, com o título do Contexto e também sem ele.
  const broken = `CONTEXTO\n${context}\n\n${pieces.join('\n\n')}\n\nSENTIDO DO VERSÍCULO\nJesus edifica.`;
  const expected = ['Contexto', 'Frase por frase', 'Sentido do versículo'];
  assert.deepEqual(titles(broken), expected);
  assert.deepEqual(titles(broken.replace('CONTEXTO\n', '')), expected);
  const [first, second] = restoreVerseSections(splitStudySections(broken), verse);
  assert.equal(first.text, context);
  assert.equal(second.text, pieces.join('\n\n'));
  // Com o título no lugar, nada muda.
  const good = broken.replace('\n\n“Eu também', '\n\nFRASE POR FRASE\n“Eu também');
  assert.deepEqual(restoreVerseSections(splitStudySections(good), verse), splitStudySections(good));
  // Palavra ou citação de fora do versículo no começo de uma linha não vira pedaço.
  const quoted = 'CONTEXTO\n“Pedro” — o nome quer dizer pedra.\n\n“Tu és o Cristo”, disse Pedro.\n\nSENTIDO DO VERSÍCULO\nTexto.';
  assert.deepEqual(titles(quoted), ['Contexto', 'Sentido do versículo']);
  assert.deepEqual(restoreVerseSections(splitStudySections(broken), ''), splitStudySections(broken));
});

test('ligações: passagem já citada no Frase por frase não aparece de novo', () => {
  const links = 'João 8:48 — O rótulo.\n\nLucas 10:33 — O samaritano.\n\nJoão 4:27\nOs discípulos.';
  assert.equal(dropRepeatedLinks(links, 'Como se vê em João 8:48.').trim(), 'Lucas 10:33 — O samaritano.\n\nJoão 4:27\nOs discípulos.');
  // Parecida não é igual.
  for (const phrase of ['João 8:4 e João 8:481', '1 João 8:48', 'João 8:48-50', '']) assert.equal(dropRepeatedLinks(links, phrase), links, phrase);
  assert.doesNotMatch(dropRepeatedLinks('Isaías 41:8–10 — Uma.\nSalmos 73:23 — Outra.', 'veja Isaías 41:8-10.'), /Isaías/);
  assert.match(dropRepeatedLinks('João 4:9 — Uma.\n1 João 4:9 — Outra.', 'como em 1 João 4:9'), /^João 4:9 — Uma\./);
  // Se todas se repetem, a parte não fica vazia.
  assert.equal(dropRepeatedLinks('João 8:48 — O rótulo.', 'João 8:48'), 'João 8:48 — O rótulo.');
});

test('Wikipédia: os nomes também são procurados no texto da BPM', () => {
  const arc = booksOf('ARC1911');
  const place = { bookId: 'JON', chapter: 1, verse: 3, text: 'E Jonas fugiu para longe.' };
  assert.deepEqual(chooseWikiTopics(place).map((item) => item.titles[0]), ['Livro de Jonas', 'Jonas']);
  assert.ok(chooseWikiTopics({ ...place, bpm: bpmOf('JON', 1, 3) }).some((item) => item.titles[0] === 'Jafa'));
  // Grafia de 1911 ("Pharaó"): sozinha não leva a artigo; com a BPM, leva.
  const old = { bookId: 'GEN', chapter: 41, verse: 1, text: arc.GEN[40][0] };
  assert.ok(!chooseWikiTopics(old).some((item) => item.titles[0] === 'Faraó'));
  assert.ok(chooseWikiTopics({ ...old, bpm: bpmOf('GEN', 41, 1) }).some((item) => item.titles[0] === 'Faraó'));
});

test('caminho até a IA: tela, servidor local e Firebase', async () => {
  const calls = [];
  const request = async (data) => { calls.push(data); return { study: 'ok' }; };
  const target = { bookName: 'Isaías', chapter: 45, verse: { number: 1, text: isaiah.text }, consent: true, surrounding: [] };
  await runStudy({ ...target, version: 'ONBV', note: isaiah.note }, request);
  await runStudy({ ...target, version: 'BPM', note: isaiah.note }, request);
  await runStudy({ ...target, version: 'ONBV', note: '' }, request);
  assert.equal(calls[0].note, isaiah.note);
  // Quem lê a BPM também recebe nota.
  assert.ok(calls[1].note === isaiah.note && !('version' in calls[1]) && !('note' in calls[2]));

  const bodies = [];
  await requestStudy(isaiah, async (url, options) => { bodies.push(JSON.parse(options.body)); return { ok: true, json: async () => ({ study: 'ok' }) }; });
  assert.deepEqual(bodies[0], isaiah);

  const received = [];
  const handler = createStudyHandler({ generateStudy: async (passage) => { received.push(passage); return 'Estudo.'; } });
  const call = async (body) => (await handler({ method: 'POST', path: '/api/study', body })).status;
  assert.equal(await call(isaiah), 200);
  assert.equal(received[0].note, isaiah.note);
  for (const wrong of [{ ...isaiah, note: ' ' }, { ...isaiah, note: ['x'] }, { ...isaiah, note: 'x'.repeat(MAX_VERSE_NOTE_LENGTH + 1) },
    { reference: 'Isaías 45', text: '1 a', version: 'ONBV', note: 'x' }]) assert.equal(await call(wrong), 400);

  const prompts = [];
  const sdk = {
    initializeApp: () => ({}), initializeAppCheck: () => {}, ReCaptchaEnterpriseProvider: class {}, getAI: () => ({}), GoogleAIBackend: class {},
    getGenerativeModel: () => ({ async generateContent(prompt) { prompts.push(prompt); return { response: { text: () => 'Estudo.' } }; } }),
  };
  const config = {
    firebase: { apiKey: 'publica', projectId: 'p', appId: '1:2:web:3' }, recaptchaSiteKey: 'site', model: 'gemini-3.5-flash-lite', localhostUses: 'server',
  };
  await createFirebaseStudy({ config, loadSdk: async () => sdk, environment: {}, logger: { error() {} } })(isaiah);
  assert.equal(prompts[0], buildVerseStudyPrompt(isaiah));
});

test('app: sem o arquivo da BPM, ou com ele demorando, o estudo segue sem a comparação', async () => {
  const app = readFileSync(new URL('../src/app.mjs', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const source = /async function findStudyBpm\(target\) \{[\s\S]*?\n\}/.exec(app)[0];
  const build = (getLocalCorpus) => new Function('getLocalCorpus', 'findSameVerse', 'DEFAULT_VERSION', 'STUDY_BPM_TIMEOUT_MS', 'console',
    `return ${source}`)(getLocalCorpus, findSameVerse, 'BPM', 20, { warn() {} });
  const target = { bookId: 'ISA', chapter: 45, version: 'ONBV', verse: { number: 1, text: isaiah.text } };
  const books = [{ id: 'ISA', chapters: [{ chapter: 45, verses: corpus.get('ISA').get(45) }] }];
  assert.equal(await build(async () => books)(target), bpmOf('ISA', 45, 1));
  assert.equal(await build(async () => { throw new Error('sem arquivo'); })(target), '');
  assert.equal(await build(() => new Promise(() => {}))(target), '');
  assert.equal(await build(async () => [])(target), '');
  // Quem lê a BPM nem abre o arquivo.
  let opened = 0;
  assert.equal(await build(async () => { opened += 1; return books; })({ ...target, version: undefined }), '');
  assert.equal(opened, 0);
});

test('Pergunte sobre o capítulo: leituras protestantes; outra tradição só se a pessoa perguntar', () => {
  const prompt = buildAskPrompt({ reference: 'Atos 2', text: '38 Pedro lhes respondeu', question: 'O que é o batismo?', history: [] });
  assert.match(prompt, /as igrejas protestantes discordam, apresente as leituras principais entre elas, sem escolher um lado/);
  assert.match(prompt, /a não ser que a pessoa pergunte sobre uma delas; nesse caso, responda com respeito/);
  assert.doesNotMatch(prompt, /igrejas cristãs/);
});
