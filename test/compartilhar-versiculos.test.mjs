// Compartilhar mais de um versículo do mesmo capítulo: as contas (src/share-verses.mjs), o texto (src/bible-core.mjs),
// a imagem (src/share-card.mjs) e a janela (index.html, src/app.mjs e styles.css).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { formatVerseForSharing, formatVerseNumbers } from '../src/bible-core.mjs';
import { readVersionFile } from '../src/bible-versions.mjs';
import { createVerseShareCard } from '../src/share-card.mjs';
import {
  IMAGE_LETTERS, MAX_IMAGE_LETTERS, chosenNumbers, shareHint, shareKind, shareOptions, sharePassage, skippedNumbers, toggleNumber,
} from '../src/share-verses.mjs';
import { readBpmCorpus } from './usfx-corpus.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const corpus = readBpmCorpus();
const john3 = corpus.get('JHN').get(3);
const textOf = (number) => john3.find((verse) => verse.number === number).text;
/** Versículo como a linha da leitura manda. */
const fromReader = (number, extra = {}) => ({ bookId: 'JHN', bookName: 'João', chapter: 3, number, text: textOf(number), ...extra });
/** O que sai ao escolher estes versículos de João 3, a partir de um deles. */
function share(start, chosen, extra) {
  const verse = fromReader(start, extra);
  return sharePassage(verse, shareOptions(verse, john3), chosen);
}

test('começa com o que a pessoa tocou: um versículo, um trecho ou os versículos separados', () => {
  assert.deepEqual(chosenNumbers({ number: 16 }), [16]);
  assert.deepEqual(chosenNumbers({ number: 6, endNumber: 8 }), [6, 7, 8]);
  assert.deepEqual(chosenNumbers({ number: 6, endNumber: 7, verses: [{ number: 6 }, { number: 7 }] }), [6, 7]);
});

test('a fila tem o capítulo inteiro, e o texto que a pessoa já tinha vale mais que o do arquivo', () => {
  assert.deepEqual(shareOptions(fromReader(16), john3).map(({ number }) => number), john3.map(({ number }) => number));

  // Favorito antigo: sai como foi guardado.
  const favorite = fromReader(16, { text: 'Texto guardado há tempos.' });
  const options = shareOptions(favorite, john3);
  assert.equal(options.find(({ number }) => number === 16).text, 'Texto guardado há tempos.');
  assert.equal(options.find(({ number }) => number === 17).text, textOf(17));

  // Trecho num texto só: não dá para saber onde cada versículo começa, então vale o capítulo.
  const joined = fromReader(16, { endNumber: 17, text: `${textOf(16)} ${textOf(17)}` });
  assert.equal(shareOptions(joined, john3).find(({ number }) => number === 16).text, textOf(16));
  assert.deepEqual(shareOptions(joined), []);

  // Sem o capítulo, sobra o próprio versículo; versículo sem texto não entra.
  assert.deepEqual(shareOptions(fromReader(16)).map(({ number }) => number), [16]);
  assert.deepEqual(shareOptions(fromReader(16), [{ number: 15, text: ' ' }, { number: 17, text: 'Dezessete.' }]).map(({ number }) => number), [16, 17]);
});

test('um toque junta, outro tira, e fica sempre pelo menos um', () => {
  assert.deepEqual(toggleNumber([16], 18), [16, 18]);
  assert.deepEqual(toggleNumber([16, 18], 17), [16, 17, 18]);
  assert.deepEqual(toggleNumber([16], 2), [2, 16]);
  assert.deepEqual(toggleNumber([9], 10), [9, 10]);
  assert.deepEqual(toggleNumber([16, 17, 18], 17), [16, 18]);
  const alone = [16];
  assert.equal(toggleNumber(alone, 16), alone);
});

test('diz quais ficaram de fora entre o primeiro e o último', () => {
  const options = shareOptions(fromReader(16), john3);
  assert.deepEqual(skippedNumbers([16, 20], options), [17, 18, 19]);
  assert.deepEqual(skippedNumbers([16, 17, 18], options), []);
  assert.deepEqual(skippedNumbers([16], options), []);
  // Número que a versão não tem (o texto veio no anterior) não conta como falta.
  assert.deepEqual(skippedNumbers([16, 18], options.filter(({ number }) => number !== 17)), []);
});

test('um versículo sozinho sai igual a sempre, sem número', () => {
  assert.equal(formatVerseForSharing(share(16, [16])), `João 3:16\n${textOf(16)}\n\nBíblia Portuguesa Mundial (BPM)`);
  // Juntou o 17 e tirou o 16: o 17 sai como sairia se tivesse sido tocado primeiro.
  assert.equal(formatVerseForSharing(share(16, [17])), formatVerseForSharing(share(17, [17])));
  // O texto arrumado do momento (aspas fechadas) não se perde.
  const moment = { ...fromReader(16), text: '“Texto arrumado.”', verses: [{ number: 16, text: 'Texto arrumado.”' }] };
  assert.equal(sharePassage(moment, shareOptions(moment, john3), [16]).text, '“Texto arrumado.”');
});

test('com mais de um, cada versículo vai numa linha com o número na frente', () => {
  const passage = share(16, [16, 17, 18]);
  assert.equal(passage.endNumber, 18);
  assert.deepEqual(formatVerseForSharing(passage).split('\n'), [
    'João 3:16-18', `¹⁶ ${textOf(16)}`, `¹⁷ ${textOf(17)}`, `¹⁸ ${textOf(18)}`, '', 'Bíblia Portuguesa Mundial (BPM)',
  ]);
  assert.ok(formatVerseForSharing(share(16, [16, 17], { version: 'ONBV' })).endsWith('\n\nBiblica® Open Nova Bíblia Viva (ONBV), CC BY-SA 4.0'));
});

test('versículos que pulam aparecem na referência', () => {
  const passage = share(16, [16, 17, 18, 20]);
  assert.equal(passage.endNumber, undefined);
  assert.equal(formatVerseNumbers(passage), '16-18, 20');
  assert.equal(formatVerseNumbers(share(1, [1, 3, 5])), '1, 3, 5');
  assert.match(formatVerseForSharing(passage), /^João 3:16-18, 20\n¹⁶ [\s\S]*\n²⁰ Pois todo aquele que pratica o mal/);
});

test('o "Versículo do dia" fica enquanto o versículo do dia estiver no trecho', () => {
  const dailySharedAt = new Date(2026, 11, 27, 18, 33);
  assert.match(formatVerseForSharing(share(16, [15, 16], { dailySharedAt })), /^Versículo do dia\n27\/12\/2026 às 18:33\n\nJoão 3:15-16\n¹⁵ /);
  assert.equal(share(16, [15, 17], { dailySharedAt }).dailySharedAt, undefined);
  assert.match(formatVerseForSharing(share(16, [17], { dailySharedAt })), /^João 3:17\n/);
});

test('as aspas de uma fala que começa antes ou continua depois são abertas e fechadas', () => {
  /** Texto corrido de versículos inventados. */
  const quoted = (...lines) => {
    const verses = lines.map((text, index) => ({ number: index + 1, text }));
    const verse = { bookName: 'Teste', chapter: 1, number: 1, text: lines[0] };
    return sharePassage(verse, shareOptions(verse, verses), verses.map(({ number }) => number)).text;
  };
  // João 3:21 fecha a fala de Jesus, que começou lá atrás.
  const passage = share(20, [20, 21]);
  assert.ok(textOf(21).endsWith('”') && !textOf(20).includes('“'));
  assert.match(formatVerseForSharing(passage), /\n²⁰ “Pois todo aquele/);

  assert.equal(quoted('Ele disse: “Venham.', 'Fiquem aqui.'), 'Ele disse: “Venham. Fiquem aqui.”');
  assert.equal(quoted('Não temam.”', 'E foi embora.'), '“Não temam.” E foi embora.');
  assert.equal(quoted('“Diga a eles: ‘Assim diz o Senhor:', 'Voltem.'), '“Diga a eles: ‘Assim diz o Senhor: Voltem.’”');
  // Fala comprida que repete as aspas a cada parágrafo: fecha uma vez só.
  assert.equal(quoted('“Primeiro.', '“Segundo.', '“Terceiro.'), '“Primeiro. “Segundo. “Terceiro.”');
  assert.equal(quoted('Disse: “Diga: ‘Um.', '“ ‘Dois.'), 'Disse: “Diga: ‘Um. “ ‘Dois.’”');
  // A BPM às vezes abre com a aspa reta (') e fecha com a curva (’); apóstrofo não é aspa.
  assert.equal(quoted("Faraó disse: “Digam: 'Façam assim.", 'Venham.’'), "Faraó disse: “Digam: 'Façam assim. Venham.’”");
  assert.equal(quoted("Disse: 'Vamos.", 'Já.'), "Disse: 'Vamos. Já.'");
  assert.equal(quoted('Copo d’água e d\'água.', 'Fim.'), 'Copo d’água e d\'água. Fim.');
  // Aspas trocadas na própria tradução: não acrescenta nada.
  assert.equal(quoted('Um disse: ”Senhor”.', 'Outro.'), 'Um disse: ”Senhor”. Outro.');
});

test('em toda a Bíblia, nas quatro versões, o trecho não perde nem troca nada', () => {
  const versions = [['BPM', [...corpus].map(([id, chapters]) => ({ id, chapters: [...chapters].map(([chapter, verses]) => ({ chapter, verses })) }))]];
  for (const id of ['ONBV', 'BLIVRE', 'ARC1911']) versions.push([id, readVersionFile(JSON.parse(read(`data/versoes/${id}.json`)), id)]);
  for (const [version, books] of versions) {
    let checked = 0;
    for (const { id: bookId, chapters } of books) {
      for (const { chapter, verses } of chapters) {
        for (let index = 1; index < verses.length; index += 1) {
          const pair = [verses[index - 1], verses[index]];
          const verse = { bookId, bookName: bookId, chapter, number: pair[0].number, text: pair[0].text };
          const { text } = sharePassage(verse, shareOptions(verse, pair), pair.map(({ number }) => number));
          const original = pair.map((item) => item.text.trim()).join(' ');
          const place = text.indexOf(original);
          const added = text.slice(0, place) + text.slice(place + original.length);
          assert.ok(place >= 0 && /^[“”‘’']{0,6}$/.test(added), `${version} ${bookId} ${chapter}:${pair[0].number}: ${added}`);
          checked += 1;
        }
      }
    }
    assert.ok(checked > 29000, version);
  }
});

test('sem o texto separado de um trecho, ele sai como veio', () => {
  const joined = { bookName: 'Filipenses', chapter: 4, number: 6, endNumber: 7, text: 'Seis. Sete.' };
  const passage = sharePassage(joined, shareOptions(joined), chosenNumbers(joined));
  assert.equal(formatVerseForSharing(passage), 'Filipenses 4:6-7\nSeis. Sete.\n\nBíblia Portuguesa Mundial (BPM)');
});

test('trecho comprido sugere o texto; um versículo sozinho é sempre imagem', () => {
  const passage = (letters, extra = {}) => ({ number: 1, endNumber: 2, text: 'a'.repeat(letters), ...extra });
  assert.equal(shareKind(passage(IMAGE_LETTERS)), 'image');
  assert.equal(shareKind(passage(IMAGE_LETTERS + 1)), 'long');
  assert.equal(shareKind(passage(MAX_IMAGE_LETTERS + 1)), 'text');
  assert.equal(shareKind(passage(IMAGE_LETTERS + 1, { endNumber: undefined, verses: [{ number: 1 }, { number: 9 }] })), 'long');
  assert.equal(shareKind(passage(IMAGE_LETTERS + 1, { endNumber: undefined })), 'image');
  // Salmo 23 inteiro ainda é imagem; Salmo 91 inteiro, texto.
  for (const [chapter, kind] of [[23, 'image'], [91, 'long'], [119, 'text']]) {
    const verses = corpus.get('PSA').get(chapter);
    const verse = { bookId: 'PSA', bookName: 'Salmos', chapter, number: 1, text: verses[0].text };
    assert.equal(shareKind(sharePassage(verse, shareOptions(verse, verses), verses.map(({ number }) => number))), kind, `Salmo ${chapter}`);
  }
  assert.equal(shareHint(1), 'Toque em outro número para juntar.');
  assert.equal(shareHint(3), '3 versículos juntos. Toque de novo para tirar.');
});

test('recusa versículos separados fora de ordem, repetidos ou sem texto', () => {
  const base = { bookName: 'João', chapter: 3, number: 16, text: 'Texto.' };
  for (const verses of [
    [{ number: 17, text: 'b' }, { number: 16, text: 'a' }], [{ number: 16, text: 'a' }, { number: 16, text: 'a' }],
    [{ number: 16, text: 'a' }, { number: 17, text: ' ' }], [{ number: 0, text: 'a' }, { number: 1, text: 'b' }],
  ]) {
    assert.throws(() => formatVerseForSharing({ ...base, verses }), /dados do versículo não são válidos/);
  }
});

/** Canvas de mentira que mede pela letra pedida e anota tudo o que foi escrito. */
function createCanvas() {
  const drawn = [];
  const sizeOf = (font) => Number(font.match(/([\d.]+)px/)[1]);
  const context = {
    font: '10px x',
    fillStyle: '',
    measureText(text) { return { width: text.length * sizeOf(this.font) * 0.5 }; },
    fillRect() {},
    drawImage() {},
    fillText(text, x, y) { drawn.push({ text, x, y, size: sizeOf(this.font), color: this.fillStyle, width: this.measureText(text).width }); },
  };
  const canvas = { width: 0, height: 0, getContext: () => context, toBlob: (done) => done(new Blob(['png'], { type: 'image/png' })) };
  return { drawn, canvas, options: { documentObject: { createElement: () => canvas }, fileConstructor: File } };
}

test('na imagem, cada versículo tem o número pequeno, mais alto e de outra cor, e nada passa da borda', async () => {
  const { drawn, canvas, options } = createCanvas();
  const { file } = await createVerseShareCard(share(16, [16, 17, 18, 20]), options);
  assert.equal(file.name, 'biblia-viva-joao-3-16-18-e-20.png');
  assert.ok(drawn.some(({ text }) => text === 'João 3:16-18, 20'));

  const numbers = drawn.filter(({ text }) => /^(16|17|18|20)$/.test(text));
  assert.deepEqual(numbers.map(({ text }) => text), ['16', '17', '18', '20']);
  const body = drawn.filter(({ color, y }) => color === '#25342d' && y >= 525);
  for (const number of numbers) {
    // Junto da primeira palavra do versículo, na mesma linha, um pouco acima.
    const next = body.filter((piece) => piece.y > number.y && piece.x > number.x).sort((a, b) => (a.y - b.y) || (a.x - b.x))[0];
    assert.ok(textOf(Number(number.text)).startsWith(next.text.split(' ')[0]), number.text);
    assert.ok(number.size < next.size * 0.6 && next.y - number.y < next.size * 0.5 && next.x > number.x + number.width);
    assert.notEqual(number.color, next.color);
  }
  for (const { x, width } of [...body, ...numbers]) assert.ok(x >= 120 && x + width <= 960.5);
  // Todas as palavras estão lá, na ordem.
  assert.equal(body.map(({ text }) => text).join(' '), [16, 17, 18, 20].map(textOf).join(' '));
  assert.ok(Math.max(...body.map(({ y }) => y)) < canvas.height - 300);
});

test('na imagem de um versículo sozinho não aparece número, e a referência enorme não passa da borda', async () => {
  const single = createCanvas();
  await createVerseShareCard(share(16, [16]), single.options);
  assert.ok(!single.drawn.some(({ text }) => text === '16'));

  const many = createCanvas();
  const verses = corpus.get('PSA').get(119);
  const verse = { bookId: 'PSA', bookName: 'Salmos', chapter: 119, number: 1, text: verses[0].text };
  const odd = verses.map(({ number }) => number).filter((number) => number % 2 && number < 90);
  const { file } = await createVerseShareCard(sharePassage(verse, shareOptions(verse, verses), odd), many.options);
  const reference = many.drawn.find(({ text }) => text.startsWith('Salmos 119:1'));
  assert.ok(reference.text.endsWith('…') && reference.x + reference.width <= 960);
  assert.equal(file.name, 'biblia-viva-salmos-119-1-a-89.png');
});

const html = read('index.html');
const app = read('src/app.mjs');
const styles = read('styles.css');
const dialog = html.match(/<dialog id="share-dialog"[\s\S]*?<\/dialog>/)[0];

test('a janela tem a fila de números, o aviso de trecho comprido e os botões fora da parte que rola', () => {
  const [body, bar] = dialog.split('<div class="share-bar">');
  assert.match(body, /id="share-numbers"[^>]*role="group" aria-labelledby="share-verses-label"/);
  assert.match(body, /id="share-hint"[^>]*role="status"/);
  assert.match(body, /id="share-complete"[^>]*hidden/);
  assert.match(body, /id="share-long"[\s\S]*Ver como imagem/);
  assert.match(body, /<label class="share-label" for="share-text">Texto<\/label>\s*<textarea id="share-text"[^>]*readonly/);
  // Números antes da imagem, para ver o cartão mudar; a foto vem depois dela.
  const order = ['share-numbers', 'share-preview-box', 'share-photo-picker', 'share-text"'].map((id) => body.indexOf(`id="${id}`));
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  for (const id of ['share-image', 'share-text-native', 'download-share-image', 'copy-share-text', 'share-instructions']) {
    assert.ok(bar.includes(`id="${id}"`) && !body.includes(`id="${id}"`), id);
  }
  // O campo de arquivo some só da vista: o teclado e o leitor de tela chegam nele.
  assert.match(body, /<input id="share-photo" class="sr-only" type="file"[^>]*aria-labelledby="share-photo-label"/);
});

test('só o miolo rola, os alvos de toque têm pelo menos 44 pixels e há regras para o noturno e o modo simples', () => {
  const rule = (selector) => styles.slice(styles.indexOf(`\n${selector} {`)).match(/\{[^}]*\}/)[0];
  assert.match(rule('#share-dialog[open]'), /display: flex;[\s\S]*flex-direction: column;/);
  assert.match(rule('.share-body'), /min-height: 0;[\s\S]*overflow-y: auto;/);
  assert.match(rule('.share-number'), /width: 48px;\s*height: 54px;/);
  assert.match(rule('#share-dialog .dialog-actions > button'), /min-height: 44px;/);
  assert.match(rule('.share-verses-foot'), /min-height: 44px;/);
  for (const theme of [':root[data-theme="dark"] .share-number[aria-pressed="true"]', ':root[data-theme="dark"] .share-long', ':root[data-simple="on"] .share-number']) {
    assert.ok(styles.includes(`${theme} {`), theme);
  }
});

test('todo lugar que abre o compartilhar diz de que livro é, para a fila achar o capítulo', () => {
  const calls = [...app.matchAll(/(?<!function )shareVerse\((\{[\s\S]*?\}|[\w.]+)\)/g)].map(([, argument]) => argument);
  assert.equal(calls.length, 7);
  for (const argument of calls) {
    // Versículos montados na hora levam bookId; os guardados (favorito, momento, dia, palavra) já têm.
    if (argument.startsWith('{') && !argument.startsWith('{ ...state.')) assert.match(argument, /\bbookId\b/, argument);
  }
});

test('a imagem que sai é sempre a do trecho escolhido', () => {
  const prepare = app.match(/async function prepareShareCard[\s\S]*?\n\}\n/)[0];
  assert.match(prepare, /state\.shareFile = null;\s*elements\.shareImageButton\.disabled = true;\s*elements\.downloadShareImage\.disabled = true;/);
  assert.match(prepare, /if \(!isCurrent\(\)\) return;/);
  assert.match(prepare, /createVerseShareCard\(share\.passage, \{ photoFile: share\.photo \}\)/);
  assert.match(app, /'\.\/share-verses\.mjs'/);
  assert.match(read('sw.js'), /'\.\/src\/share-verses\.mjs',/);
});
