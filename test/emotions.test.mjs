import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  VERSES_PER_VISIT,
  drawPassages,
  emotions,
  findEmotion,
  formatPassageReference,
  isPassageFavorite,
  passageKey,
  pickPortugueseVoice,
  pickVariantIndex,
  resolveEmotionPassages,
  shuffle,
  tidyQuotes,
  togglePassageFavorites,
  toSpokenPassage,
} from '../src/emotions.mjs';
import { formatVerseForSharing, formatVerseNumbers } from '../src/bible-core.mjs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/app.mjs', import.meta.url), 'utf8');
const corpusSource = readFileSync(new URL('../corpus/por-bpm.usfx.xml', import.meta.url), 'utf8');

/**
 * Lê o corpus BPM real no mesmo formato que o app usa (livros > capítulos > versículos).
 * Remove notas e referências cruzadas, como o leitor faz.
 * @returns {Array<{id: string, name: string, chapters: Array<object>}>} Corpus estruturado.
 */
function readCorpusBooks() {
  const books = new Map();
  const versePattern = /<v\b[^>]*\bbcv="([A-Z0-9]+)\.(\d+)\.(\d+)"[^>]*\/>([\s\S]*?)(?=<v\b|<ve\b|$)/g;
  for (const [, bookId, chapterValue, numberValue, rawText] of corpusSource.matchAll(versePattern)) {
    const text = rawText
      .replace(/<(f|x|fig|id|ide|h|toc|rem|s|r|mt)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!text) continue;
    if (!books.has(bookId)) books.set(bookId, { id: bookId, name: bookId, chapters: new Map() });
    const chapters = books.get(bookId).chapters;
    const chapter = Number(chapterValue);
    if (!chapters.has(chapter)) chapters.set(chapter, { chapter, verses: [] });
    chapters.get(chapter).verses.push({ number: Number(numberValue), text });
  }
  return [...books.values()].map((book) => ({ ...book, chapters: [...book.chapters.values()] }));
}

/**
 * Gerador pseudoaleatório previsível (LCG), para os testes de sorteio darem sempre o mesmo resultado.
 * @param {number} seed Semente inicial.
 * @returns {() => number} Função que devolve números entre 0 e 1.
 */
function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 2 ** 32;
  };
}

const corpusBooks = readCorpusBooks();

test('oferece as sete emoções na ordem combinada, com listas grandes, frases e orações variadas', () => {
  // Confere ordem, rótulos e ícones mostrados na tela.
  assert.deepEqual(
    emotions.map(({ emoji, label }) => `${emoji} ${label}`),
    ['😟 Ansioso', '😔 Triste', '😫 Cansado', '😨 Com medo', '🙏 Grato', '🤔 Sem direção', '😡 Com raiva'],
  );
  assert.equal(new Set(emotions.map((emotion) => emotion.id)).size, emotions.length);

  // Cada emoção precisa de variedade suficiente para não parecer mecânica.
  for (const emotion of emotions) {
    assert.ok(emotion.passages.length >= 12, `pelo menos 12 trechos em ${emotion.id}`);
    assert.equal(new Set(emotion.passages.map(passageKey)).size, emotion.passages.length, `sem trecho repetido em ${emotion.id}`);
    assert.ok(emotion.welcomes.length >= 3, `frases de acolhimento em ${emotion.id}`);
    assert.ok(emotion.welcomes.every((text) => text.trim().length > 10));
    assert.ok(emotion.prayers.length >= 3, `orações em ${emotion.id}`);
    for (const prayer of emotion.prayers) {
      assert.equal(prayer.length, 3, `oração de 3 linhas em ${emotion.id}`);
      assert.match(prayer.at(-1), /Amém\.$/);
    }
    assert.equal(findEmotion(emotion.id), emotion);
  }
  assert.equal(findEmotion('inexistente'), null);
});

test('mantém cada versículo em uma só emoção, para cada carinha ter a sua palavra', () => {
  // Junta todas as referências e procura repetidas entre emoções diferentes.
  const owner = new Map();
  for (const emotion of emotions) {
    for (const passage of emotion.passages) {
      const key = passageKey(passage);
      assert.equal(owner.get(key), undefined, `${key} aparece em ${owner.get(key)} e em ${emotion.id}`);
      owner.set(key, emotion.id);
    }
  }
});

test('encontra no corpus BPM real todos os trechos curados, curtos e com aspas equilibradas', () => {
  // Resolve a lista inteira de cada emoção contra o arquivo que o app publica.
  const texts = new Set();
  for (const emotion of emotions) {
    const passages = resolveEmotionPassages(emotion, corpusBooks);
    assert.equal(passages.length, emotion.passages.length, `todos os trechos de ${emotion.id} existem`);
    for (const passage of passages) {
      const reference = formatPassageReference(passage);
      assert.ok(passage.text.length > 20, `texto de ${reference}`);
      // Trechos curtos: nada de passagens longas para quem está fragilizado.
      assert.ok(passage.text.length <= 320, `${reference} continua curto (${passage.text.length})`);
      // Começa com maiúscula ou aspas e termina em pontuação final (frase completa).
      assert.match(passage.text, /^[“A-ZÁÉÍÓÚÂÊÔÃÕÇ]/, `${reference} começa no início da frase`);
      assert.match(passage.text, /[.!?”]$/, `${reference} termina em frase completa`);
      const opens = [...passage.text].filter((char) => char === '“').length;
      const closes = [...passage.text].filter((char) => char === '”').length;
      assert.equal(opens, closes, `${reference} com aspas equilibradas`);
      // Textos idênticos em referências diferentes (ex.: Sl 107:1 e Sl 136:1) só pareceriam repetição.
      assert.ok(!texts.has(passage.text), `${reference} tem o mesmo texto de outro versículo da lista`);
      texts.add(passage.text);
    }
  }
});

test('monta trechos de vários versículos com referência, texto contínuo e nome do leitor', () => {
  // Prepara a emoção "Ansioso", que inclui Filipenses 4:6-7.
  const philippians = resolveEmotionPassages(
    findEmotion('ansioso'),
    corpusBooks,
    (bookId, fallback) => (bookId === 'PHP' ? 'Filipenses' : fallback),
  ).find((passage) => passage.bookId === 'PHP');

  // Confere referência, versículos e junção do texto.
  assert.equal(formatPassageReference(philippians), 'Filipenses 4:6-7');
  assert.deepEqual(philippians.verses.map((verse) => verse.number), [6, 7]);
  assert.equal(philippians.endNumber, 7);
  assert.equal(philippians.text, `${philippians.verses[0].text} ${philippians.verses[1].text}`);
});

test('sorteia versículos sem repetir os da vez anterior e mostra a lista toda antes de recomeçar', () => {
  // Simula muitas aberturas seguidas de cada emoção, sempre com o baralho salvo.
  for (const emotion of emotions) {
    const random = seededRandom(emotion.id.length * 97);
    const poolSize = emotion.passages.length;
    const visitsToSeeAll = Math.ceil(poolSize / VERSES_PER_VISIT);
    let saved = {};
    let previous = [];
    const seen = new Set();
    for (let visit = 0; visit < 40; visit += 1) {
      const draw = drawPassages(emotion, saved, random);
      const keys = draw.passages.map(passageKey);
      // Sempre a quantidade combinada, sem repetição dentro da mesma abertura.
      assert.equal(keys.length, VERSES_PER_VISIT);
      assert.equal(new Set(keys).size, keys.length);
      // Nenhum versículo da abertura anterior volta logo em seguida.
      assert.deepEqual(keys.filter((key) => previous.includes(key)), [], `${emotion.id}, abertura ${visit + 1}`);
      if (visit < visitsToSeeAll) {
        keys.forEach((key) => seen.add(key));
      }
      previous = keys;
      saved = draw.saved;
    }
    // Nas primeiras aberturas, a lista inteira aparece antes de qualquer repetição.
    assert.equal(seen.size, poolSize, `${emotion.id} mostra todos os ${poolSize} trechos`);
  }
});

test('não segue sempre a mesma ordem: duas pessoas veem sorteios diferentes', () => {
  // Mesmo ponto de partida, sementes diferentes: as primeiras aberturas não podem coincidir.
  const emotion = findEmotion('ansioso');
  const first = drawPassages(emotion, {}, seededRandom(1)).passages.map(passageKey);
  const second = drawPassages(emotion, {}, seededRandom(2)).passages.map(passageKey);
  assert.notDeepEqual(first, second);
});

test('ignora baralho salvo inválido ou com versículos que saíram da curadoria', () => {
  const emotion = findEmotion('grato');
  const validKey = passageKey(emotion.passages[0]);
  // Baralho com chave antiga, duplicada e lixo: só a válida é aproveitada, uma vez.
  const draw = drawPassages(emotion, { deck: ['XXX.1.1', validKey, validKey, 42], last: 'lixo' }, seededRandom(3));
  const keys = draw.passages.map(passageKey);
  assert.equal(keys[0], validKey);
  assert.equal(new Set(keys).size, VERSES_PER_VISIT);
  // Estado vazio, nulo ou de outro tipo também funciona.
  for (const saved of [undefined, null, {}, [], 'texto']) {
    assert.equal(drawPassages(emotion, saved, seededRandom(4)).passages.length, VERSES_PER_VISIT);
  }
});

test('varia frase e oração sem repetir a anterior', () => {
  // Com três opções, nunca devolve a mesma posição da vez anterior.
  const random = seededRandom(9);
  let previous = 0;
  for (let round = 0; round < 50; round += 1) {
    const next = pickVariantIndex(3, previous, random);
    assert.ok(next >= 0 && next < 3);
    assert.notEqual(next, previous);
    previous = next;
  }
  // Sem histórico válido, qualquer posição serve; com uma opção, é sempre a primeira.
  assert.ok([0, 1, 2].includes(pickVariantIndex(3, undefined, random)));
  assert.ok([0, 1, 2].includes(pickVariantIndex(3, 7, random)));
  assert.equal(pickVariantIndex(1, 0, random), 0);
});

test('embaralha uma cópia sem perder nem alterar itens', () => {
  const original = [1, 2, 3, 4, 5, 6];
  const result = shuffle(original, seededRandom(5));
  assert.deepEqual(original, [1, 2, 3, 4, 5, 6]);
  assert.deepEqual([...result].sort(), [1, 2, 3, 4, 5, 6]);
});

test('ignora trechos que não existem no corpus em vez de mostrar texto vazio', (t) => {
  // Prepara uma emoção com uma referência válida e outra fora do corpus.
  const warn = t.mock.method(console, 'warn', () => {});
  const emotion = { passages: [{ bookId: 'PSA', chapter: 23, verses: [1] }, { bookId: 'PSA', chapter: 999, verses: [1] }] };

  // Executa e confere que só o trecho existente aparece, com aviso no console.
  const passages = resolveEmotionPassages(emotion, corpusBooks);
  assert.equal(passages.length, 1);
  assert.equal(warn.mock.callCount(), 1);
});

test('remove apenas aspas desemparelhadas no início ou no fim', () => {
  assert.equal(tidyQuotes('“Venham a mim, todos vocês.'), 'Venham a mim, todos vocês.');
  assert.equal(tidyQuotes('Cada dia já tem os seus próprios males.”'), 'Cada dia já tem os seus próprios males.');
  assert.equal(tidyQuotes('Ele disse: “Paz.”'), 'Ele disse: “Paz.”');
  assert.equal(tidyQuotes('“Irem-se, e não pequem.” Não deixem'), '“Irem-se, e não pequem.” Não deixem');
});

test('favorita e remove o trecho inteiro sem alterar a lista original', () => {
  // Prepara um trecho de dois versículos e um favorito já existente de outro livro.
  const passage = {
    bookId: 'PHP', bookName: 'Filipenses', chapter: 4,
    verses: [{ number: 6, text: 'Seis.' }, { number: 7, text: 'Sete.' }],
  };
  const original = [{ key: 'JHN.3.16', bookId: 'JHN', bookName: 'João', chapter: 3, number: 16, text: 'Amor.' }];

  // Salva: os dois versículos entram no topo, na ordem do texto.
  const saved = togglePassageFavorites(original, passage);
  assert.deepEqual(saved.map((item) => item.key), ['PHP.4.6', 'PHP.4.7', 'JHN.3.16']);
  assert.equal(isPassageFavorite(saved, passage), true);
  assert.equal(original.length, 1, 'não altera a lista recebida');

  // Remove: os dois saem e o favorito anterior continua.
  const removed = togglePassageFavorites(saved, passage);
  assert.deepEqual(removed.map((item) => item.key), ['JHN.3.16']);

  // Parcial: com só um versículo salvo, completa o trecho em vez de remover.
  const partial = [{ key: 'PHP.4.7', bookId: 'PHP', bookName: 'Filipenses', chapter: 4, number: 7, text: 'Sete.' }];
  assert.equal(isPassageFavorite(partial, passage), false);
  assert.deepEqual(togglePassageFavorites(partial, passage).map((item) => item.key), ['PHP.4.6', 'PHP.4.7']);
});

test('prepara a leitura em voz alta com referência falada e sem caixa alta em SENHOR', () => {
  const single = { bookName: '1 Pedro', chapter: 5, number: 7, text: 'O SENHOR cuida de vocês.' };
  const range = { bookName: 'Filipenses', chapter: 4, number: 6, endNumber: 7, text: '“Paz.”' };
  assert.equal(toSpokenPassage(single), '1 Pedro, capítulo 5, versículo 7. O Senhor cuida de vocês.');
  assert.equal(toSpokenPassage(range), 'Filipenses, capítulo 4, versículos 6 a 7. Paz.');
});

test('escolhe voz em português do Brasil e aceita outro português como alternativa', () => {
  const brazil = { lang: 'pt-BR', name: 'Brasil' };
  const portugal = { lang: 'pt_PT', name: 'Portugal' };
  const english = { lang: 'en-US', name: 'English' };
  assert.equal(pickPortugueseVoice([english, portugal, brazil]), brazil);
  assert.equal(pickPortugueseVoice([english, portugal]), portugal);
  assert.equal(pickPortugueseVoice([english]), null);
  assert.equal(pickPortugueseVoice(undefined), null);
});

test('compartilha trechos curtos com referência 6-7 e recusa fim de trecho inválido', () => {
  const verse = { bookName: 'Filipenses', chapter: 4, number: 6, endNumber: 7, text: 'Seis. Sete.' };
  assert.equal(formatVerseNumbers(verse), '6-7');
  assert.equal(formatVerseNumbers({ number: 16 }), '16');
  assert.equal(formatVerseForSharing(verse), 'Filipenses 4:6-7\nSeis. Sete.\n\nBíblia Portuguesa Mundial (BPM)');
  for (const endNumber of [6, 5, 6.5, '7']) {
    assert.throws(() => formatVerseForSharing({ ...verse, endNumber }), /dados do versículo não são válidos/);
  }
});

test('mostra a seção na tela inicial e a janela de acolhimento com textos seguros', () => {
  // As carinhas ficam na página "Hoje", depois do momento, e abrem pela linha "Como você está se sentindo?".
  const today = html.match(/<section id="today-view"[\s\S]*?<section id="reader-view"/)?.[0] ?? '';
  assert.match(today, /id="moment-card"[\s\S]*id="today-mood"[^>]*aria-controls="mood-check"[\s\S]*id="mood-check"[^>]*hidden/);
  assert.match(today, /id="mood-grid"[^>]*role="group"/);

  // A janela tem acolhimento, lista, botão de outros versículos e oração.
  const sheet = html.match(/<dialog id="mood-sheet"[\s\S]*?<\/dialog>/)?.[0] ?? '';
  for (const id of ['mood-welcome', 'mood-status', 'mood-verses', 'mood-more', 'mood-prayer-text', 'mood-prayer-listen', 'close-mood']) {
    assert.match(sheet, new RegExp(`id="${id}"`), id);
  }
  assert.match(sheet, /id="mood-verses"[^>]*tabindex="-1"/);

  // Textos vindos do corpus e da curadoria entram como texto puro.
  assert.match(app, /text\.textContent = passage\.text/);
  assert.doesNotMatch(app, /mood\w*\.innerHTML/);
  // O sorteio fica numa chave própria, fora do backup de favoritos e anotações.
  assert.match(app, /const MOOD_STORAGE_KEY = 'biblia-viva:mood-v1';/);
  assert.match(app, /drawPassages\(emotion, state\.moodHistory\[emotion\.id\]\)/);
  // A voz é interrompida ao fechar a janela.
  assert.match(app, /moodSheet\.addEventListener\('close'[\s\S]*?stopSpeaking\(\)/);
});

test('dá cor a cada emoção e vira carrossel com bottom sheet no celular', () => {
  // Cada emoção tem sua paleta no CSS.
  for (const emotion of emotions) {
    assert.match(styles, new RegExp(`\\[data-emotion="${emotion.id}"\\]\\s*\\{[^}]*--mood-bg:`), emotion.id);
  }
  // No celular: rolagem horizontal das emoções e janela presa embaixo, com cantos de cima arredondados.
  const mobileBlocks = [...styles.matchAll(/@media \(max-width: 720px\) \{/g)].map((match) => styles.slice(match.index, match.index + 2500));
  const moodMobile = mobileBlocks.find((block) => block.includes('.mood-grid'));
  assert.ok(moodMobile, 'regras móveis do recurso');
  assert.match(moodMobile, /\.mood-grid\s*\{[^}]*overflow-x:\s*auto;/);
  assert.match(moodMobile, /\.mood-sheet\s*\{[^}]*margin:\s*auto 0 0;[^}]*border-radius:\s*20px 20px 0 0;/s);
  // As animações de entrada respeitam o movimento reduzido.
  assert.match(styles, /@media \(prefers-reduced-motion: no-preference\)\s*\{\s*\.mood-sheet\[open\][\s\S]*?\.mood-verse\s*\{\s*animation:/);
});
