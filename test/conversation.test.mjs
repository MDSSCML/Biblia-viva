import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CONVERSATION_BOOKS,
  DEFAULT_READING_MODE,
  JESUS_NAME,
  MAX_BUBBLE_WORDS,
  MAX_LABEL_WORDS,
  READING_MODE_STORAGE_KEY,
  analyzeChapter,
  buildConversation,
  countWords,
  normalizeParts,
  resolveReadingMode,
  sameScriptureText,
} from '../src/conversation.mjs';
import { readBpmCorpus } from './usfx-corpus.mjs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/app.mjs', import.meta.url), 'utf8');
const server = readFileSync(new URL('../src/study-server.mjs', import.meta.url), 'utf8');

// Corpus BPM real, com as falas de Jesus marcadas (o mesmo arquivo que o app usa).
const books = readBpmCorpus();
const chapter = (bookId, number) => books.get(bookId).get(number);

/**
 * Texto de um bloco (rótulo + balão), na ordem da tela.
 * @param {object} block Bloco da conversa.
 * @returns {string} Texto.
 */
const blockText = (block) => [...(block.label ?? []), ...block.pieces].map((piece) => piece.text).join(' ');

test('modo de leitura: só "texto" ou "conversa"; qualquer outro valor volta ao texto corrido', () => {
  assert.equal(READING_MODE_STORAGE_KEY, 'biblia-viva:reading-mode');
  assert.equal(DEFAULT_READING_MODE, 'texto');
  assert.equal(resolveReadingMode('conversa'), 'conversa');
  assert.equal(resolveReadingMode('texto'), 'texto');
  for (const invalid of [null, undefined, '', 'Conversa', 'chat', 1, {}]) {
    assert.equal(resolveReadingMode(invalid), 'texto');
  }
});

test('partes do versículo: limpa espaços como o leitor e junta pedaços da mesma voz', () => {
  const parts = normalizeParts([
    { text: '  Disse-lhe Jesus:\n ', jesus: false },
    { text: ' “Dê-me ', jesus: true },
    { text: ' de beber.”  ', jesus: true },
    { text: '   ', jesus: false },
  ]);
  assert.deepEqual(parts, [
    { text: 'Disse-lhe Jesus: ', jesus: false },
    { text: '“Dê-me de beber.”', jesus: true },
  ]);
  // Garantia usada pelo app: as partes juntas são o mesmo texto do versículo.
  for (const verses of books.get('JHN').values()) {
    for (const verse of verses) {
      assert.equal(verse.parts.map((part) => part.text).join(''), verse.text, `JHN ${verse.number}`);
    }
  }
});

test('João 4:7–15 vira a conversa aprovada no protótipo', () => {
  const verses = chapter('JHN', 4).filter((verse) => verse.number >= 7 && verse.number <= 15);
  const { blocks } = buildConversation(verses);
  const summary = blocks.map((block) => (block.kind === 'narration'
    ? `narração: ${blockText(block)}`
    : `${block.speaker === 'jesus' ? 'Jesus' : 'outra pessoa'} [${block.label.map((piece) => piece.text).join(' ')}] ${block.pieces.map((piece) => piece.text).join(' ')}`));
  assert.deepEqual(summary, [
    'narração: Nisso, veio uma mulher de Samaria tirar água.',
    'Jesus [Disse-lhe Jesus:] Dê-me de beber.',
    'narração: Pois os seus discípulos tinham ido à cidade para comprar comida.',
    'outra pessoa [A mulher samaritana, então, lhe disse:] Como é que o senhor, sendo judeu, pede de beber a mim, que sou mulher samaritana?',
    'narração: (Pois os judeus não se dão com os samaritanos.)',
    "Jesus [Jesus lhe respondeu:] Se você conhecesse o dom de Deus e quem é o que lhe diz: 'Dê-me de beber', você lhe teria pedido, e ele lhe teria dado água viva.",
    'outra pessoa [A mulher lhe disse:] Senhor, o senhor não tem com que tirar a água, e o poço é fundo. De onde, pois, consegue essa água viva? Por acaso o senhor é maior do que o nosso pai Jacó, que nos deu o poço, do qual ele mesmo bebeu, assim como os seus filhos e o seu gado?',
    'Jesus [Jesus lhe respondeu:] Todo aquele que beber desta água terá sede novamente, mas quem beber da água que eu lhe der nunca mais terá sede; pelo contrário, a água que eu lhe der se tornará nele uma fonte de água a jorrar para a vida eterna.',
    'outra pessoa [A mulher lhe disse:] Senhor, dê-me dessa água, para que eu não tenha mais sede, nem precise vir até aqui para tirá-la.',
  ]);

  // O número de cada versículo aparece uma vez, no primeiro pedaço dele.
  const numbered = blocks.flatMap((block) => [...(block.label ?? []), ...block.pieces])
    .filter((piece) => piece.startsVerse)
    .map((piece) => piece.verse);
  assert.deepEqual(numbered, [7, 8, 9, 10, 11, 12, 13, 14, 15]);
  // Versículos que continuam a mesma fala ficam no mesmo balão (11–12 e 13–14).
  assert.deepEqual(blocks[6].pieces.map((piece) => piece.verse), [11, 12]);
  assert.deepEqual(blocks[7].pieces.map((piece) => piece.verse), [13, 14]);
});

test('nenhuma palavra some: só saem as aspas que abrem e fecham as falas', () => {
  // Também garante que nenhum bloco do corpus começa com vírgula ou ponto e vírgula.
  // Compara tudo menos espaços e aspas duplas, em todos os capítulos que viram conversa.
  const strip = (text) => text.replace(/[“”\s]/g, '');
  let checked = 0;
  for (const bookId of CONVERSATION_BOOKS) {
    for (const [number, verses] of books.get(bookId)) {
      const result = analyzeChapter(bookId, verses);
      if (!result.eligible) continue;
      checked += 1;
      const shown = result.blocks.map(blockText).join(' ');
      assert.equal(strip(shown), strip(verses.map((verse) => verse.text).join(' ')), `${bookId} ${number}`);
      assert.ok(result.blocks.every((block) => !/^[,;]/.test(blockText(block))), `${bookId} ${number}: bloco começando com pontuação`);
    }
  }
  assert.ok(checked > 250, `capítulos conferidos: ${checked}`);
});

test('falas de Jesus vêm da marcação da BPM, inclusive quando ele fala do céu', () => {
  const acts = buildConversation(chapter('ACT', 9)).blocks.filter((block) => block.kind === 'speech');
  const saul = acts.find((block) => blockText(block).includes('Saulo, Saulo'));
  assert.equal(saul.speaker, 'jesus');
  assert.equal(acts.find((block) => blockText(block).includes('Quem és tu, Senhor?')).speaker, 'other');

  // No Antigo Testamento não há falas de Jesus marcadas: tudo fica do lado das outras pessoas.
  for (const bookId of ['GEN', 'RUT', '1SA']) {
    for (const verses of books.get(bookId).values()) {
      assert.ok(buildConversation(verses).blocks.every((block) => block.speaker !== 'jesus'), bookId);
    }
  }
});

test('Gênesis 1: Deus fala desde "Haja luz"; citações curtas continuam na narração', () => {
  const genesis = buildConversation(chapter('GEN', 1)).blocks;
  // Primeira fala do capítulo (1:3): balão com rótulo; a vírgula fica no fim do balão e a frase segue.
  const firstSpeech = genesis.findIndex((block) => block.kind === 'speech');
  const light = genesis[firstSpeech];
  assert.deepEqual(light.label.map((piece) => [piece.verse, piece.text]), [[3, 'Disse Deus:']]);
  assert.deepEqual(light.pieces.map((piece) => piece.text), ['Haja luz,']);
  assert.match(blockText(genesis[firstSpeech + 1]), /^e houve luz\. Deus viu a luz/);
  // Todas as falas de Deus com "Disse Deus:" viram balão (versículos 3, 6, 9, 11, 14, 20, 24, 26 e 29).
  const saidGod = genesis.filter((block) => block.label?.some((piece) => piece.text === 'Disse Deus:'));
  assert.deepEqual(saidGod.map((block) => block.label[0].verse), [3, 6, 9, 11, 14, 20, 24, 26, 29]);
  // Palavras soltas entre aspas (“dia”, “noite”) continuam na narração, com as aspas.
  const day = genesis.find((block) => block.kind === 'narration' && block.pieces.some((piece) => piece.verse === 5));
  assert.match(blockText(day), /Deus chamou à luz “dia”, e às trevas ele chamou “noite”\./);
  // Nenhum bloco começa com vírgula ou ponto e vírgula.
  assert.ok(genesis.every((block) => !/^[,;]/.test(blockText(block))), 'nenhum bloco começa com pontuação');
});

test('citações dentro de citações (três níveis) ficam inteiras no balão', () => {
  const block = buildConversation(chapter('MAT', 26)).blocks
    .find((item) => item.pieces.some((piece) => piece.verse === 18 && piece.text.includes('Mestre')));
  assert.equal(block.speaker, 'jesus');
  assert.deepEqual(block.label.map((piece) => piece.text), ['Ele disse:']);
  assert.equal(block.pieces[0].text, 'Vão à cidade, a um certo homem, e digam-lhe: ‘O Mestre diz: “O meu tempo está próximo. Celebrarei a Páscoa em sua casa com os meus discípulos.”’');
});

test('discurso com vários parágrafos continua em balões seguidos da mesma pessoa', () => {
  // João 10 começa no meio do discurso de Jesus (ele continua do capítulo 9).
  const [first, second] = buildConversation(chapter('JHN', 10)).blocks;
  assert.equal(first.speaker, 'jesus');
  assert.equal(first.label, null);
  assert.equal(second.speaker, 'jesus');
  assert.equal(second.continued, true);

  // Balões longos são divididos entre versículos; só um versículo sozinho pode passar do limite.
  for (const bookId of CONVERSATION_BOOKS) {
    for (const [number, verses] of books.get(bookId)) {
      for (const block of analyzeChapter(bookId, verses).blocks) {
        if (block.kind !== 'speech' || block.pieces.length < 2) continue;
        assert.ok(countWords(block.pieces.map((piece) => piece.text).join(' ')) <= MAX_BUBBLE_WORDS, `${bookId} ${number}`);
      }
    }
  }
});

test('todo balão novo diz quem fala: a frase da Bíblia vira o rótulo, mesmo quando é longa', () => {
  for (const bookId of CONVERSATION_BOOKS) {
    for (const [number, verses] of books.get(bookId)) {
      const { blocks } = analyzeChapter(bookId, verses);
      blocks.forEach((block, index) => {
        if (block.kind !== 'speech') return;
        // Nenhuma narração termina em ":" com o balão logo abaixo sem rótulo.
        const previous = blocks[index - 1];
        if (previous?.kind === 'narration') {
          assert.ok(!blockText(previous).endsWith(':'), `${bookId} ${number}:${block.pieces[0].verse} sem rótulo`);
        }
        if (!block.label) {
          assert.equal(block.labelSize, null);
          return;
        }
        const label = block.label.map((piece) => piece.text).join(' ');
        assert.ok(label.endsWith(':'), `${bookId} ${number}: ${label}`);
        assert.equal(block.labelSize, countWords(label) > MAX_LABEL_WORDS ? 'long' : 'short', `${bookId} ${number}: ${label}`);
      });
    }
  }
  // Exemplo: Gênesis 17:1 tem uma apresentação longa, que agora fica em cima do balão.
  const abram = buildConversation(chapter('GEN', 17)).blocks.find((block) => block.kind === 'speech');
  assert.match(abram.label.map((piece) => piece.text).join(' '), /o SENHOR apareceu a Abrão e lhe disse:$/);
  assert.equal(abram.labelSize, 'long');
  assert.match(abram.pieces[0].text, /^Eu sou o Deus Todo-Poderoso\./);
});

test('balões de Jesus mostram o nome "Jesus" quando a frase da Bíblia não diz o nome', () => {
  assert.equal(JESUS_NAME, 'Jesus');
  let checked = 0;
  for (const bookId of CONVERSATION_BOOKS) {
    for (const [number, verses] of books.get(bookId)) {
      for (const block of analyzeChapter(bookId, verses).blocks) {
        if (block.kind !== 'speech') continue;
        const label = (block.label ?? []).map((piece) => piece.text).join(' ');
        const expected = block.speaker === 'jesus' && !block.continued && !/\bJesus\b/.test(label) ? 'Jesus' : null;
        assert.equal(block.speakerName, expected, `${bookId} ${number}:${block.pieces[0].verse}`);
        checked += expected ? 1 : 0;
      }
    }
  }
  assert.ok(checked > 250, `balões com o nome: ${checked}`);
  // João 4: "Disse-lhe Jesus:" já diz o nome, então não repete.
  const john4 = buildConversation(chapter('JHN', 4)).blocks.filter((block) => block.speaker === 'jesus' && !block.continued);
  assert.equal(john4.find((block) => block.label?.[0].text === 'Disse-lhe Jesus:').speakerName, null);
  // João 10 começa com Jesus falando, sem frase de apresentação: o nome aparece.
  const [john10] = buildConversation(chapter('JHN', 10)).blocks;
  assert.equal(john10.label, null);
  assert.equal(john10.speakerName, 'Jesus');
  // Mateus 4:4: "Mas ele respondeu:" não diz o nome.
  const matthew4 = buildConversation(chapter('MAT', 4)).blocks.find((block) => block.label?.some((piece) => piece.text === 'Mas ele respondeu:'));
  assert.equal(matthew4.speakerName, 'Jesus');
});

test('quais capítulos ganham o botão "Conversa"', () => {
  const eligible = (bookId, number) => analyzeChapter(bookId, chapter(bookId, number)).eligible;
  // Conversas de verdade.
  for (const [bookId, number] of [['JHN', 4], ['RUT', 1], ['GEN', 3], ['ACT', 9], ['MRK', 5], ['1SA', 17]]) {
    assert.ok(eligible(bookId, number), `${bookId} ${number}`);
  }
  // Livros fora da lista: poesia, profetas, cartas, leis.
  assert.equal(analyzeChapter('PSA', chapter('PSA', 23)).reason, 'livro');
  assert.equal(analyzeChapter('ROM', chapter('ROM', 9)).reason, 'livro');
  assert.equal(analyzeChapter('AMO', chapter('AMO', 1)).reason, 'livro');
  assert.equal(analyzeChapter('LEV', chapter('LEV', 1)).reason, 'livro');
  // Sermão do Monte: discurso longo, fica em texto corrido.
  for (const number of [5, 6, 7]) {
    assert.equal(eligible('MAT', number), false, `MAT ${number}`);
  }
  // João 8:58 traz “ no lugar de ” na BPM: o capítulo fica em texto corrido em vez de errar a conversa.
  assert.equal(analyzeChapter('JHN', chapter('JHN', 8)).reason, 'aspas');
  // Lucas 3:8 usa aspas duplas dentro de uma fala: também fica em texto corrido.
  assert.equal(analyzeChapter('LUK', chapter('LUK', 3)).reason, 'aspas');

  // Total no corpus atual (se as regras mudarem de propósito, atualize este número).
  let total = 0;
  for (const [bookId, chapters] of books) {
    for (const verses of chapters.values()) total += analyzeChapter(bookId, verses).eligible ? 1 : 0;
  }
  assert.equal(total, 304);
});

test('fala aberta no fim do capítulo sempre continua no capítulo seguinte', () => {
  // Garante que "fala aberta no fim" é a convenção da BPM, e não aspas esquecidas.
  for (const bookId of CONVERSATION_BOOKS) {
    const numbers = [...books.get(bookId).keys()];
    numbers.forEach((number, index) => {
      const verses = chapter(bookId, number);
      const result = buildConversation(verses);
      if (!result.balanced || !result.openAtEnd) return;
      const next = books.get(bookId).get(numbers[index + 1]);
      assert.ok(next?.[0].text.startsWith('“'), `${bookId} ${number}`);
    });
  }
});

test('a conversa só aparece quando o arquivo BPM tem as mesmas palavras do capítulo na tela', () => {
  const corpus = [{ number: 7, text: 'Disse-lhe Jesus: “Dê-me de beber.”' }];
  assert.ok(sameScriptureText(corpus, [{ number: 7, text: 'Disse-lhe Jesus:\n“Dê-me de beber.”' }]));
  assert.equal(sameScriptureText(corpus, [{ number: 7, text: 'Disse-lhe Jesus: “Dê-me de comer.”' }]), false);
  assert.equal(sameScriptureText(corpus, [{ number: 8, text: 'Disse-lhe Jesus: “Dê-me de beber.”' }]), false);
  assert.equal(sameScriptureText(corpus, []), false);
  assert.equal(sameScriptureText(null, corpus), false);
  // Versículo sem texto (só nota de rodapé na BPM, como Lucas 17:36) não impede a conversa.
  assert.ok(sameScriptureText(
    [{ number: 35, text: 'Haverá duas mulheres.' }, { number: 37, text: 'Onde, Senhor?' }],
    [{ number: 35, text: 'Haverá duas mulheres.' }, { number: 36, text: '' }, { number: 37, text: 'Onde, Senhor?' }],
  ));
});

test('tela: seletor Texto/Conversa, estilos claro e escuro e arquivo liberado no servidor local', () => {
  // Seletor acessível, escondido até o capítulo ter conversa.
  assert.match(html, /id="reading-mode"[^>]*role="group"[^>]*aria-label="Modo de leitura"[^>]*hidden/);
  assert.match(html, /id="reading-mode-text"[^>]*aria-pressed="true"[^>]*>Texto</);
  assert.match(html, /id="reading-mode-chat"[^>]*aria-pressed="false"[^>]*>Conversa</);
  // O app usa o módulo e guarda a escolha.
  assert.match(app, /from '\.\/conversation\.mjs'/);
  assert.match(app, /READING_MODE_STORAGE_KEY/);
  assert.match(app, /analyzeChapter\(/);
  assert.match(app, /sameScriptureText\(/);
  // O leitor do XML guarda as falas de Jesus.
  assert.match(app, /tag === 'wj'/);
  // Balões acompanham o tamanho do texto e têm versão no modo noturno.
  assert.match(styles, /\.chat-bubble[^{]*\{[^}]*calc\([^)]*var\(--reading-scale\)/);
  assert.match(styles, /:root\[data-theme="dark"\] \.chat-bubble/);
  assert.match(styles, /:root\[data-theme="dark"\] \.chat-bubble-jesus/);
  assert.match(styles, /:root\[data-theme="dark"\] \.reading-mode/);
  assert.match(styles, /:root\[data-theme="dark"\] \.chat-name/);
  assert.match(styles, /\.chat-label-long \{/);
  assert.match(app, /block\.speakerName/);
  // Servidor local entrega o módulo novo.
  assert.match(server, /\['\/src\/conversation\.mjs', \['\.\/conversation\.mjs'/);
});
