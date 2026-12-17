import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildStudyPrompt,
  buildVerseStudyPrompt,
  MAX_VERSE_CONTEXT_LENGTH,
  VERSE_CONTEXT_RADIUS,
} from '../src/study-prompt.mjs';
import { runStudy, splitStudySections } from '../src/study-ui.mjs';
import { createStudyHandler } from '../src/study-handler.mjs';
import { requestStudy } from '../src/study-client.mjs';
import { createGeminiGenerator } from '../src/gemini-provider.mjs';
import { createFirebaseStudy } from '../src/study-firebase.mjs';
import { readBpmCorpus } from './usfx-corpus.mjs';

// Versículo de exemplo (Jonas 4:2) com o trecho ao redor, como o app monta.
const verse = {
  reference: 'Jonas 4:2',
  text: 'Ele orou ao SENHOR e disse: “Por favor, SENHOR...”',
  kind: 'verse',
  context: '1 Mas isso desagradou profundamente a Jonas, e ele ficou irado.\n2 Ele orou ao SENHOR...\n3 Agora, SENHOR, tire a minha vida.',
};

test('versículo a fundo: o pedido explica frase por frase, sem inventar, com o trecho ao redor', () => {
  const prompt = buildVerseStudyPrompt(verse);
  // Partes na ordem certa.
  const titles = ['CONTEXTO', 'FRASE POR FRASE', 'SENTIDO DO VERSÍCULO', 'LIGAÇÕES NA BÍBLIA', 'PARA HOJE'];
  assert.ok(titles.every((title, index) => index === 0 || prompt.indexOf(title) > prompt.indexOf(titles[index - 1])));
  // Regras contra invenção.
  assert.match(prompt, /Não invente nada/);
  assert.match(prompt, /Só cite uma palavra em hebraico, aramaico ou grego quando tiver certeza/);
  assert.match(prompt, /Não acrescente detalhes só para enriquecer/);
  assert.match(prompt, /Referências: só passagens que você tem certeza de que existem/);
  // Mais informação: o livro, o momento, o mundo do texto, as palavras e as ligações.
  assert.match(prompt, /rica em informação/);
  assert.match(prompt, /O livro: que tipo de texto é/);
  assert.match(prompt, /O mundo do texto: pessoas, lugares, povos, costumes/);
  assert.match(prompt, /normalmente entre 400 e 800 palavras/);
  assert.match(prompt, /Não encha linguiça/);
  assert.match(prompt, /Não cite frases de estudiosos, pregadores ou livros/);
  assert.match(prompt, /Se não tiver certeza de nenhuma, deixe esta parte de fora/);
  assert.match(prompt, /sem escolher um lado/);
  // Tom natural e o formato do "frase por frase".
  assert.match(prompt, /Evite frases feitas/);
  assert.match(prompt, /começa com o trecho exato do versículo entre aspas curvas/);
  // Versículo e trecho ao redor no fim, separados.
  assert.match(prompt, /Versículo para explicar:\nJonas 4:2\nEle orou ao SENHOR/);
  assert.match(prompt, /Trecho ao redor, do mesmo capítulo \(só para situar; explique apenas o versículo acima\):\n1 Mas isso desagradou/);
});

test('versículo sem trecho ao redor: o pedido avisa a IA para não adivinhar', () => {
  const prompt = buildVerseStudyPrompt({ reference: 'Jonas 4:2', text: 'Ele orou ao SENHOR.' });
  assert.match(prompt, /Trecho ao redor: não disponível/);
  assert.doesNotMatch(prompt, /undefined/);
});

test('buildStudyPrompt escolhe o pedido: capítulo usa o estudo de sempre, versículo usa o "a fundo"', () => {
  assert.equal(buildStudyPrompt(verse), buildVerseStudyPrompt(verse));
  const chapter = buildStudyPrompt({ reference: 'Jonas 4', text: '1 Mas isso...' });
  assert.match(chapter, /PERGUNTAS PARA REFLEXÃO/);
  assert.doesNotMatch(chapter, /FRASE POR FRASE/);
});

test('runStudy: versículo leva o tipo e o trecho ao redor numerado; sem trecho, vai sem context', async () => {
  const calls = [];
  const request = async (data) => { calls.push(data); return { study: 'ok' }; };
  const target = { bookName: 'Jonas', chapter: 4, verse: { number: 2, text: 'Ele orou.' } };
  await runStudy({ ...target, consent: true, surrounding: [{ number: 1, text: 'A.' }, { number: 2, text: 'Ele orou.' }] }, request);
  await runStudy({ ...target, consent: true, surrounding: [] }, request);
  assert.deepEqual(calls, [
    { reference: 'Jonas 4:2', text: 'Ele orou.', kind: 'verse', context: '1 A.\n2 Ele orou.' },
    { reference: 'Jonas 4:2', text: 'Ele orou.', kind: 'verse' },
  ]);
});

test('servidor: aceita versículo com trecho ao redor e recusa campos fora do contrato', async () => {
  const received = [];
  const handler = createStudyHandler({ generateStudy: async (passage) => { received.push(passage); return 'Estudo.'; } });
  const call = (body) => handler({ method: 'POST', path: '/api/study', body });
  assert.equal((await call(verse)).status, 200);
  assert.deepEqual(received[0], verse);
  // Capítulo continua igual: só referência e texto chegam à IA.
  assert.equal((await call({ reference: 'Jonas 4', text: '1 Mas...' })).status, 200);
  assert.deepEqual(received[1], { reference: 'Jonas 4', text: '1 Mas...' });
  for (const body of [
    { ...verse, kind: 'livro' },
    { ...verse, kind: 'chapter' },
    { reference: 'Jonas 4', text: '1 Mas...', context: 'trecho' },
    { ...verse, context: 'x'.repeat(MAX_VERSE_CONTEXT_LENGTH + 1) },
    { ...verse, context: '   ' },
    { ...verse, extra: 'não' },
  ]) {
    assert.equal((await call(body)).status, 400, JSON.stringify(body).slice(0, 60));
  }
  assert.equal(received.length, 2);
});

test('cliente local: capítulo manda só referência e texto; versículo manda também tipo e trecho', async () => {
  const bodies = [];
  const transport = async (url, options) => {
    bodies.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ study: 'ok' }) };
  };
  await requestStudy({ reference: 'Jonas 4', text: '1 Mas...' }, transport);
  await requestStudy(verse, transport);
  assert.deepEqual(bodies, [{ reference: 'Jonas 4', text: '1 Mas...' }, verse]);
});

test('Gemini pelo servidor: versículo usa o pedido "a fundo"', async () => {
  const sent = [];
  const transport = async (url, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: 'Estudo.' }] } }] }) };
  };
  const generate = createGeminiGenerator({ apiKey: 'chave-ficticia', transport, timeoutMs: 1000 });
  await generate(verse);
  assert.equal(sent[0].contents[0].parts[0].text, buildVerseStudyPrompt(verse));
});

test('cartões do versículo: os títulos novos são reconhecidos', () => {
  const study = [
    'CONTEXTO', 'Jonas fala com Deus depois que Nínive foi poupada.', '',
    'FRASE POR FRASE', '“Ele orou ao SENHOR” — Jonas não foge mais.', '', '“e disse” — O que vem é uma queixa.', '',
    'SENTIDO DO VERSÍCULO', 'Jonas sabia como Deus é.', '',
    'LIGAÇÕES NA BÍBLIA', 'Êxodo 34:6 descreve Deus com as mesmas qualidades.', '',
    'PARA HOJE', 'Você pode contar a Deus o que sente.',
  ].join('\n');
  assert.deepEqual(splitStudySections(study).map(({ title }) => title),
    ['Contexto', 'Frase por frase', 'Sentido do versículo', 'Ligações na Bíblia', 'Para hoje']);
});

test('trecho ao redor (±5 versículos) cabe no limite do servidor em toda a Bíblia', () => {
  let longest = 0;
  for (const chapters of readBpmCorpus().values()) {
    for (const verses of chapters.values()) {
      verses.forEach((_, index) => {
        const window = verses.slice(Math.max(0, index - VERSE_CONTEXT_RADIUS), index + VERSE_CONTEXT_RADIUS + 1);
        longest = Math.max(longest, window.map((item) => `${item.number} ${item.text}`).join('\n').length);
      });
    }
  }
  assert.ok(longest > 0 && longest <= MAX_VERSE_CONTEXT_LENGTH, `maior trecho: ${longest}`);
});

test('tela: janela, destaque do trecho citado e ✦ com o livro', () => {
  const app = readFileSync(new URL('../src/app.mjs', import.meta.url), 'utf8');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.match(html, /id="study-intro"/);
  assert.match(html, /até 5 versículos antes e depois/);
  assert.match(app, /openStudy\(\{ bookId, bookName, chapter, verse/);
  assert.match(app, /'Versículo a fundo'/);
  assert.match(app, /quotes: section\.title === 'Frase por frase'/);
  assert.match(css, /\.study-quote \{/);
  assert.match(css, /:root\[data-theme="dark"\] \.study-quote/);
});

test('Firebase (site publicado): versículo usa o pedido "a fundo"; capítulo, o de sempre', async () => {
  const prompts = [];
  const sdk = {
    initializeApp: () => ({}),
    initializeAppCheck: () => {},
    ReCaptchaEnterpriseProvider: class {},
    getAI: () => ({}),
    GoogleAIBackend: class {},
    getGenerativeModel: () => ({
      async generateContent(prompt) {
        prompts.push(prompt);
        return { response: { text: () => 'Estudo.' } };
      },
    }),
  };
  const config = {
    firebase: { apiKey: 'publica', projectId: 'p', appId: '1:2:web:3' },
    recaptchaSiteKey: 'site', model: 'gemini-3.5-flash-lite', localhostUses: 'server',
  };
  const requestStudy = createFirebaseStudy({ config, loadSdk: async () => sdk, environment: {}, logger: { error() {} } });
  await requestStudy(verse);
  await requestStudy({ reference: 'Jonas 4', text: '1 Mas...' });
  assert.equal(prompts[0], buildVerseStudyPrompt(verse));
  assert.equal(prompts[1], buildStudyPrompt({ reference: 'Jonas 4', text: '1 Mas...' }));
});
