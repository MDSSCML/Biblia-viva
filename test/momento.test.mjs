import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  MOMENT_STEPS, greeting, momentTexts, momentVerse, moveStep, passageReference, readMoment, tidyVerse,
} from '../src/moment.mjs';
import { BLESSINGS, BREATHS, PRAYERS, QUESTIONS } from '../src/moment-texts.mjs';
import { SUBJECTS } from '../src/moment-learning.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const html = read('index.html');
const app = read('src/app.mjs');
const styles = read('styles.css');
const verses = JSON.parse(read('data/versiculos-notificacao.json'));
const book = (item) => item.code.split('.')[0];

// Palavras que marcam se quem lê é homem ou mulher, quando ditas sobre a própria pessoa.
const GENDERED = /\b(?:você (?:está|é|foi|fica|anda|se sente|estava|já foi)|eu (?:estou|sou|ando|me sinto)|(?:estou|sou|sinto-me)) (?:tão |muito |mais )?(?:cansad|sozinh|perdid|amad|perdoad|preocupad|ansios|quiet|calm|abandonad|esquecid|escolhid|chamad|pront|segur|salv|vist|ouvid|bem-vind)[oa]\b|\bobrigad[oa]\b|\bteu filho\b|\btua filha\b/i;

test('lista: todo versículo tem tema, assuntos, contexto curto, uma palavra e um trecho de cerca de um minuto', () => {
  const words = new Set();
  for (const item of verses) {
    assert.ok(Object.hasOwn(PRAYERS, item.theme), `${item.code}: ${item.theme}`);
    assert.ok(item.subjects.length >= 1 && item.subjects.every((subject) => Object.hasOwn(SUBJECTS, subject)), item.code);
    assert.match(item.context, /^[A-ZÀ-Ú“].{10,109}[.?]$/, item.code);
    assert.ok(item.word.length >= 70 && item.word.length <= 250, `${item.code}: palavra com ${item.word.length} letras`);
    assert.match(item.word, /[.?!”]$/, item.code);
    assert.ok(!words.has(item.word), `${item.code}: palavra repetida`);
    words.add(item.word);
    const count = item.passage.reduce((total, { text }) => total + text.split(/\s+/).length, 0);
    assert.ok(count >= 10 && count <= 240, `${item.code}: ${count} palavras`);
    // Só leituras protestantes, linguagem que serve para qualquer pessoa e nenhuma sobra de tradução.
    assert.doesNotMatch(`${item.context} ${item.word}`, /católic|ortodox|padroeir|\bsanto antônio\b|nossa senhora|\breze\b/i, item.code);
    assert.doesNotMatch(item.word, GENDERED, item.code);
    assert.doesNotMatch(item.passage.map(({ text }) => text).join(' '), /diretor de música|USFM|```| (?:BETE|NUM|TAU)\b/, item.code);
  }
  // Nenhum tema fica sem versículo, e todo assunto tem opções para um mês inteiro.
  assert.deepEqual([...new Set(verses.map((item) => item.theme))].sort(), Object.keys(PRAYERS).sort());
  for (const subject of Object.keys(SUBJECTS)) {
    assert.ok(verses.filter((item) => item.subjects.includes(subject)).length >= 15, `poucos versículos: ${subject}`);
  }
});

test('ordem da lista comum: tema e livro mudam de um dia para o outro, também na volta da lista', () => {
  verses.forEach((item, index) => {
    const next = verses[(index + 1) % verses.length];
    assert.notEqual(item.theme, next.theme, `${item.code} e ${next.code}`);
    assert.notEqual(book(item), book(next), `${item.code} e ${next.code}`);
  });
});

test('textos por tema: quantidades, linguagem e nenhuma repetição', () => {
  const themes = Object.keys(PRAYERS);
  assert.equal(themes.length, 12);
  for (const [name, texts, amount] of [['respire', BREATHS, 3], ['pergunta', QUESTIONS, 5], ['oração', PRAYERS, 6], ['bênção', BLESSINGS, 3]]) {
    assert.deepEqual(Object.keys(texts), themes, name);
    for (const theme of themes) assert.equal(texts[theme].length, amount, `${name}: ${theme}`);
  }
  const all = new Set();
  for (const [theme, prayers] of Object.entries(PRAYERS)) {
    for (const lines of prayers) {
      assert.equal(lines.length, 4, theme);
      assert.match(lines[3], / Amém\.$|^Abraça-me\. Amém\.$/, theme);
      assert.equal(lines.join(' ').match(/Amém/g).length, 1, theme);
      assert.ok(lines.join(' ').length <= 260, `${theme}: oração comprida`);
      assert.doesNotMatch(lines.join(' '), GENDERED, theme);
      all.add(lines.join(' '));
    }
  }
  assert.equal(all.size, 72);
  for (const text of [...Object.values(BREATHS), ...Object.values(BLESSINGS)].flat()) assert.doesNotMatch(text, GENDERED);
  for (const { question, hint } of Object.values(QUESTIONS).flat()) {
    assert.match(question, /\?$/);
    assert.doesNotMatch(`${question} ${hint}`, GENDERED);
  }
});

test('cada vez que o tema volta, a pergunta e a oração são outras', () => {
  const combinations = new Set();
  for (let turn = 0; turn < 30; turn += 1) {
    const now = momentTexts('amor', turn);
    const next = momentTexts('amor', turn + 1);
    assert.notEqual(now.question, next.question);
    assert.notEqual(now.prayer, next.prayer);
    assert.notEqual(now.breath, next.breath);
    assert.notEqual(now.blessing, next.blessing);
    combinations.add(`${now.question}|${now.prayer.join(' ')}`);
  }
  assert.equal(combinations.size, 30);
  assert.deepEqual(momentTexts('toString', 2), momentTexts('confianca', 2));
});

test('cumprimento pela hora e passos na ordem', () => {
  const at = (hour, minute = 0) => greeting(new Date(2027, 0, 1, hour, minute));
  assert.deepEqual([at(4, 59), at(5), at(11, 59), at(12), at(17, 59), at(18), at(0)],
    ['Boa noite', 'Bom dia', 'Bom dia', 'Boa tarde', 'Boa tarde', 'Boa noite', 'Boa noite']);
  assert.equal(moveStep('respire', 1), 'leia');
  assert.equal(moveStep('respire', -1), 'respire');
  assert.equal(moveStep('amem', 1), 'amem');
  assert.equal(moveStep('ore', -1), 'pense');
});

test('andamento: só vale para o mesmo dia e o mesmo versículo', () => {
  const saved = { day: '2027-01-01', code: 'PHP.4.13', step: 'ore', done: false };
  assert.deepEqual(readMoment(saved, '2027-01-01', 'PHP.4.13'), saved);
  assert.deepEqual(readMoment(saved, '2027-01-02', 'PHP.4.13'), { day: '2027-01-02', code: 'PHP.4.13', step: 'respire', done: false });
  assert.equal(readMoment({ ...saved, done: true }, '2027-01-01', 'JHN.3.16').done, false);
  for (const value of [null, 'x', [], { ...saved, step: 'outro', done: 'sim' }]) {
    assert.deepEqual(readMoment(value, '2027-01-01', 'PHP.4.13'), { ...saved, step: 'respire' });
  }
});

test('texto na tela: referência do trecho, aspas fechadas e nenhuma palavra mudada', () => {
  assert.equal(passageReference({ reference: '1 João 4:19', passage: [{ number: 16 }, { number: 21 }] }), '1 João 4:16–21');
  assert.equal(passageReference({ reference: 'Filipenses 4:6–7', passage: [{ number: 4 }, { number: 9 }] }), 'Filipenses 4:4–9');
  assert.equal(passageReference({ reference: 'João 3:16', passage: [{ number: 16 }] }), 'João 3:16');
  assert.equal(tidyVerse('“Venham a mim , todos'), '“Venham a mim, todos”');
  assert.equal(tidyVerse('Orem: “‘Pai nosso'), 'Orem: “‘Pai nosso’”');
  assert.equal(tidyVerse('eu estou com vocês.” Amém.'), '“eu estou com vocês.” Amém.');
  assert.equal(tidyVerse('uma gota d’água'), 'uma gota d’água');
  const letters = (text) => text.replace(/[“”‘’\s]/g, '');
  for (const item of verses) assert.equal(letters(tidyVerse(item.text)), letters(item.text), item.code);
  const single = verses.find(({ code }) => code === '1JN.4.19');
  assert.deepEqual(momentVerse(single), {
    bookId: '1JN', bookName: '1 João', chapter: 4, number: 19, text: 'Nós o amamos, porque ele nos amou primeiro.',
    verses: [{ number: 19, text: 'Nós o amamos, porque ele nos amou primeiro.' }],
  });
  // Frase que vai até o versículo seguinte: vem inteira, com cada versículo separado para favoritar.
  const pair = momentVerse(verses.find(({ code }) => code === 'PHP.4.6'));
  assert.equal(pair.bookName, 'Filipenses');
  assert.equal(pair.endNumber, 7);
  assert.deepEqual(pair.verses.map(({ number }) => number), [6, 7]);
  assert.equal(pair.text, pair.verses.map(({ text }) => text).join(' '));
});

test('página: Hoje é a primeira, com um convite só, e o leitor começa pelo leitor', () => {
  assert.match(html, /<html lang="pt-BR" data-view="today">/);
  assert.match(html, /<button class="nav-item is-active" type="button" data-view="today">/);
  assert.match(html, /<section id="today-view" class="view is-visible"/);
  assert.match(html, /<section id="reader-view" class="view"[^>]*hidden>\s*<h1 id="reader-heading" class="sr-only">/);
  assert.match(app, /activeView: 'today',/);
  assert.match(styles, /:root\[data-view="today"\] \.topbar \{\s*display: none;/);
  // A janela tem os cinco passos, nesta ordem, cada um com o seu título (recebe o foco).
  const dialog = html.match(/<dialog id="moment-dialog"[\s\S]*?<\/dialog>/)[0];
  const steps = [...dialog.matchAll(/<section class="moment-step" data-step="(\w+)"[^>]*>([\s\S]*?)<\/section>/g)];
  assert.deepEqual(steps.map((match) => match[1]), MOMENT_STEPS);
  for (const [, step, content] of steps) assert.match(content, /<h2[^>]*tabindex="-1"/, step);
  assert.equal(dialog.match(/id="moment-progress"[\s\S]*?<\/div>/)[0].match(/<span>/g).length, MOMENT_STEPS.length);
  // Link de versículo e leitura do plano pela notificação continuam abrindo no leitor.
  assert.match(app, /versiculo\|leitura\)=\/\.test\([^\n]*activateView\('reader'\)/);
});

test('app: o momento não usa IA, não marca capítulo e não perde a anotação', () => {
  const code = app.slice(app.indexOf('function getMomentProgress('), app.indexOf('function openViewFromMenu('));
  assert.ok(code.length > 3000);
  assert.doesNotMatch(code, /innerHTML|requestStudy|requestAnswer|markChapterRead|completeChapterReading/);
  // Fechar de qualquer jeito guarda o que foi escrito; trocar de aplicativo também.
  assert.match(code, /momentDialog\.addEventListener\('close', \(\) => \{\s*stopSpeaking\(\);\s*saveMomentNote\(\);/);
  assert.match(app, /if \(document\.hidden && elements\.momentDialog\.open\) saveMomentNote\(\);/);
});
