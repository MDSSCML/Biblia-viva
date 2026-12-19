// Testes das regras do "Ouvir capítulo" (src/listen.mjs): velocidades, voz, texto falado e fila.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  DEFAULT_LISTEN_SPEED,
  LISTEN_SPEEDS,
  MAX_SPEECH_CHARS,
  buildListenQueue,
  chooseVoice,
  describeVoice,
  isAndroidDevice,
  listenProgress,
  normalizeListenSettings,
  portugueseVoices,
  speedRate,
  splitForSpeech,
  spokenVerseText,
  stepVerse,
  verseStartIndex,
  voiceId,
} from '../src/listen.mjs';
import { readBpmCorpus } from './usfx-corpus.mjs';

// Vozes como cada navegador entrega (nomes reais de exemplo).
const EDGE = [
  { name: 'Microsoft Maria - Portuguese (Brazil)', lang: 'pt-BR', voiceURI: 'Microsoft Maria - Portuguese (Brazil)', localService: true },
  { name: 'Microsoft Francisca Online (Natural) - Portuguese (Brazil)', lang: 'pt-BR', voiceURI: 'Microsoft Francisca Online (Natural) - Portuguese (Brazil)', localService: false },
  { name: 'Microsoft Duarte Online (Natural) - Portuguese (Portugal)', lang: 'pt-PT', voiceURI: 'Microsoft Duarte Online (Natural) - Portuguese (Portugal)', localService: false },
  { name: 'Microsoft Aria Online (Natural) - English (United States)', lang: 'en-US', voiceURI: 'aria', localService: false },
];
// Chrome no Android: uma "voz" por idioma, com sublinhado no idioma.
const ANDROID = [
  { name: 'português Portugal', lang: 'pt_PT', voiceURI: 'pt-PT-language', localService: true },
  { name: 'português Brasil', lang: 'pt_BR', voiceURI: 'pt-BR-language', localService: true },
  { name: 'English United States', lang: 'en_US', voiceURI: 'en-US-language', localService: true },
];

test('configuração da voz: padrão, valores válidos e lixo descartado', () => {
  assert.deepEqual(normalizeListenSettings(null), { version: 1, speed: 'calma', voice: '', autoNext: true, keepAwake: true });
  assert.deepEqual(
    normalizeListenSettings({ speed: 'rapida', voice: 'Luciana', autoNext: false, keepAwake: false }),
    { version: 1, speed: 'rapida', voice: 'Luciana', autoNext: false, keepAwake: false },
  );
  const odd = normalizeListenSettings({ speed: 'turbo', voice: 42, autoNext: 'sim' });
  assert.equal(odd.speed, DEFAULT_LISTEN_SPEED);
  assert.equal(odd.voice, '');
  assert.equal(odd.autoNext, true);
  assert.equal(normalizeListenSettings({ voice: 'x'.repeat(900) }).voice.length, 300);
  // A velocidade padrão é a mesma voz calma de antes (0,85).
  assert.equal(speedRate('calma'), 0.85);
  assert.equal(speedRate('nada'), 0.85);
  assert.deepEqual(LISTEN_SPEEDS.map((speed) => speed.rate), [0.7, 0.85, 1, 1.2]);
});

test('vozes em português: Brasil primeiro, sem repetir, e a escolha guardada vale', () => {
  const edge = portugueseVoices(EDGE);
  assert.deepEqual(edge.map((voice) => voice.lang), ['pt-BR', 'pt-BR', 'pt-PT']);
  assert.equal(portugueseVoices([...EDGE, EDGE[0]]).length, 3);
  const android = portugueseVoices(ANDROID);
  assert.deepEqual(android.map(voiceId), ['pt-BR-language', 'pt-PT-language']);
  // Sem escolha: a primeira do Brasil. Com escolha que ainda existe: ela. Que sumiu: volta à primeira.
  assert.equal(chooseVoice(EDGE, '').name, EDGE[0].name);
  assert.equal(chooseVoice(EDGE, voiceId(EDGE[1])).name, EDGE[1].name);
  assert.equal(chooseVoice(EDGE, 'voz que não existe mais').name, EDGE[0].name);
  assert.equal(chooseVoice([EDGE[3]], ''), null);
  assert.equal(chooseVoice(null, ''), null);
});

test('nome curto e explicação de cada voz', () => {
  assert.deepEqual(describeVoice(EDGE[0]), { name: 'Maria', detail: 'Brasil · funciona sem internet' });
  assert.deepEqual(describeVoice(EDGE[1]), { name: 'Francisca', detail: 'Brasil · voz natural, precisa de internet' });
  assert.deepEqual(describeVoice(EDGE[2]), { name: 'Duarte', detail: 'Portugal · voz natural, precisa de internet' });
  assert.deepEqual(describeVoice(ANDROID[1]), { name: 'português Brasil', detail: 'Brasil · funciona sem internet' });
  assert.deepEqual(describeVoice({ name: 'Google português do Brasil', lang: 'pt-BR', localService: false }), {
    name: 'Google português do Brasil', detail: 'Brasil · precisa de internet',
  });
  assert.equal(describeVoice({ name: '', lang: 'pt-BR' }).name, 'Voz do aparelho');
  assert.equal(isAndroidDevice('Mozilla/5.0 (Linux; Android 14; SM-A525M) Chrome/131'), true);
  assert.equal(isAndroidDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X)'), false);
});

test('texto falado: SENHOR, aspas e espaços', () => {
  assert.equal(spokenVerseText('  O SENHOR disse: “Faça-se a luz.”  '), 'O Senhor disse: Faça-se a luz.');
  assert.equal(spokenVerseText('«Sim»,  disse ele.'), 'Sim, disse ele.');
  assert.equal(spokenVerseText(null), '');
});

test('versículos longos viram falas curtas, cortadas em frase, vírgula ou espaço', () => {
  assert.deepEqual(splitForSpeech('Curto.'), ['Curto.']);
  assert.deepEqual(splitForSpeech(''), []);
  const two = splitForSpeech('Primeira frase bem comprida aqui. Segunda frase também.', 40);
  assert.deepEqual(two, ['Primeira frase bem comprida aqui.', 'Segunda frase também.']);
  const commas = splitForSpeech('um pedaço com vírgula, outro pedaço com vírgula, mais um pedaço final', 30);
  assert.ok(commas.every((chunk) => chunk.length <= 30), JSON.stringify(commas));
  assert.equal(commas.join(' '), 'um pedaço com vírgula, outro pedaço com vírgula, mais um pedaço final');
  // Em toda a BPM: nenhuma fala passa do limite e nenhuma palavra se perde.
  let longest = 0;
  for (const chapters of readBpmCorpus().values()) {
    for (const verses of chapters.values()) {
      for (const verse of verses) {
        const text = spokenVerseText(verse.text);
        const chunks = splitForSpeech(text);
        longest = Math.max(longest, ...chunks.map((chunk) => chunk.length));
        assert.equal(chunks.join(' '), text);
      }
    }
  }
  assert.ok(longest <= MAX_SPEECH_CHARS, `fala de ${longest} letras`);
});

test('fila do capítulo, pular versículos e progresso', () => {
  // Duas frases que, juntas, passam do limite: viram duas falas do mesmo versículo.
  const long = `${'palavra '.repeat(12).trim()}. ${'outra '.repeat(15).trim()}.`;
  const queue = buildListenQueue([
    { number: 1, text: 'No princípio.' },
    { number: 2, text: long },
    { number: 3, text: 'O SENHOR viu.' },
  ], 'Gênesis', 1);
  assert.deepEqual(queue[0], { verse: 0, text: 'Gênesis, capítulo 1.' });
  assert.deepEqual(queue.map((item) => item.verse), [0, 1, 2, 2, 3]);
  assert.equal(queue.at(-1).text, 'O Senhor viu.');
  assert.equal(verseStartIndex(queue, 2), 2);
  assert.equal(verseStartIndex(queue, 9), -1);
  // Próximo: do nome do capítulo ao versículo 1; do meio do 2 ao 3; no último não há próximo.
  assert.equal(stepVerse(queue, 0, 1), 1);
  assert.equal(stepVerse(queue, 3, 1), 4);
  assert.equal(stepVerse(queue, 4, 1), -1);
  // Anterior: do 3 ao começo do 2; do 1 ao nome do capítulo; no começo fica no começo.
  assert.equal(stepVerse(queue, 4, -1), 2);
  assert.equal(stepVerse(queue, 1, -1), 0);
  assert.equal(stepVerse(queue, 0, -1), 0);
  assert.equal(stepVerse([], 0, 1), -1);
  assert.deepEqual(listenProgress(queue, 0), { verse: 0, last: 3, fraction: 0 });
  assert.deepEqual(listenProgress(queue, 4), { verse: 3, last: 3, fraction: 1 });
  assert.deepEqual(listenProgress([], 0), { verse: 0, last: 0, fraction: 0 });
});

test('Ouvir capítulo: tela, player, janela de voz e arquivos do app', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const app = readFileSync(new URL('../src/app.mjs', import.meta.url), 'utf8');
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const server = readFileSync(new URL('../src/study-server.mjs', import.meta.url), 'utf8');
  for (const id of ['listen-chapter', 'listen-player', 'listen-toggle', 'listen-previous', 'listen-next', 'listen-settings', 'listen-close',
    'voice-dialog', 'voice-speeds', 'voice-list', 'voice-help', 'voice-auto-next', 'voice-keep-awake', 'voice-sample']) {
    assert.match(html, new RegExp(`id="${id}"`), id);
  }
  // O player fica fora do cartão do leitor (o teste da navegação do fim do capítulo lê até o primeiro </section>).
  const afterList = html.split('id="verse-list"')[1].split('</section>')[0];
  assert.doesNotMatch(afterList, /listen-player/);
  // Começa escondido: só aparece com voz no navegador.
  assert.match(html, /<button id="listen-chapter"[^>]*\bhidden\b/);
  // A voz e a velocidade escolhidas valem também para o "Ouvir" das emoções.
  assert.match(app, /function toggleSpeech[\s\S]*?applyListenVoice\(utterance\)/);
  // Ouvir até o fim conta como leitura (ofensiva, plano e mapa).
  assert.match(app, /function countListenedChapter[\s\S]*?completeChapterReading\(/);
  assert.doesNotMatch(app, /listen\w*\.innerHTML/i);
  assert.match(sw, /'\.\/src\/listen\.mjs'/);
  assert.match(server, /'\/src\/listen\.mjs'/);
});
