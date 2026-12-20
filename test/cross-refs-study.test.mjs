// Passagens ligadas no "versículo a fundo": a lista vai da tela até a IA pelos dois caminhos
// (servidor local e Firebase), e o pedido sem lista continua igual ao de antes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildVerseStudyPrompt, MAX_VERSE_LINKS_LENGTH } from '../src/study-prompt.mjs';
import { runStudy } from '../src/study-ui.mjs';
import { createStudyHandler } from '../src/study-handler.mjs';
import { requestStudy } from '../src/study-client.mjs';
import { createFirebaseStudy } from '../src/study-firebase.mjs';
import { formatLinksForStudy } from '../src/cross-refs.mjs';

const links = [
  'Hebreus 11:3: “Pela fé entendemos que o universo foi formado pela palavra de Deus.”',
  'Isaías 45:18: “Pois o SENHOR que criou os céus, o Deus que formou a terra.”',
  'João 1:1–3: “No princípio era o Verbo.”',
].join('\n');

const verse = {
  reference: 'Gênesis 1:1',
  text: 'No princípio, Deus criou os céus e a terra.',
  kind: 'verse',
  context: '1 No princípio, Deus criou os céus e a terra.\n2 A terra era sem forma e vazia.',
};

test('pedido: sem lista, nada muda; com lista, LIGAÇÕES escolhe nela e a lista vai no fim', () => {
  const without = buildVerseStudyPrompt(verse);
  assert.doesNotMatch(without, /passagens ligadas|OpenBible/i);
  // Lista vazia ou só com espaços conta como sem lista.
  assert.equal(buildVerseStudyPrompt({ ...verse, links: '   ' }), without);
  assert.equal(buildVerseStudyPrompt({ ...verse, links: undefined }), without);

  const prompt = buildVerseStudyPrompt({ ...verse, links });
  assert.doesNotMatch(prompt, /undefined/);
  // A regra entra na própria linha de LIGAÇÕES NA BÍBLIA.
  const rule = prompt.split('\n').find((line) => line.startsWith('LIGAÇÕES NA BÍBLIA:'));
  assert.match(rule, /escolha as suas nela/);
  assert.match(rule, /Só use uma passagem de fora da lista se tiver certeza absoluta/);
  // v5: o texto da lista é para conferir, não para copiar (a IA copiou nos testes com Jeremias 29:11).
  assert.match(rule, /Não copie o texto que vem na lista: depois da referência e do travessão, diga com suas palavras o que liga a passagem a este versículo\./);
  // v6: não repetir fica na própria linha das LIGAÇÕES; no Frase por frase, no máximo uma da lista.
  assert.match(rule, /Não repita uma passagem que você já citou no FRASE POR FRASE\.$/);
  assert.match(prompt, /O texto de cada passagem está aqui só para você conferir o que ela diz; nas LIGAÇÕES, não o copie/);
  assert.match(prompt, /No FRASE POR FRASE, cite no máximo uma passagem da lista, e só quando a ideia vier dela; essa passagem não volta nas LIGAÇÕES\./);
  // A lista vem depois do trecho ao redor, inteira, com o aviso de que estar nela não basta.
  assert.ok(prompt.indexOf('Passagens ligadas a este versículo') > prompt.indexOf('Trecho ao redor'));
  assert.ok(prompt.includes(links));
  assert.match(prompt, /OpenBible\.info/);
  assert.match(prompt, /Estar na lista não basta: a passagem precisa dizer, ela mesma, o que você afirma dela/);
  // v4: na regra das palavras, a ideia dita numa passagem ligada vai para a passagem, não para a palavra;
  // e a lista vale também para o Frase por frase.
  const wordRule = prompt.split('\n').find((line) => line.startsWith('- Não atribua a uma palavra mais do que ela diz sozinha.'));
  assert.match(wordRule, /Se essa ideia está dita numa das passagens ligadas \(lista no fim\), atribua-a à passagem, com a referência completa, e não à palavra\.$/);
  assert.match(prompt, /A lista vale também para o FRASE POR FRASE: o que uma palavra do versículo não diz sozinha, mas uma destas passagens diz, vem da passagem/);
  // Tirando o que a lista acrescenta, o pedido é exatamente o de antes.
  const stripped = prompt
    .replace(' Se essa ideia está dita numa das passagens ligadas (lista no fim), atribua-a à passagem, com a referência completa, e não à palavra.', '')
    .replace(/ Veio abaixo uma lista de passagens ligadas[^\n]*/, '')
    .replace(/\n\nPassagens ligadas a este versículo[\s\S]*$/, '');
  assert.equal(stripped, without);
});

test('pedido com lista continua universal: nenhuma regra fala de um livro específico', () => {
  const prompt = buildVerseStudyPrompt({ ...verse, links: 'LISTA' }).replace(verse.context, '').replace(verse.text, '');
  assert.doesNotMatch(prompt, /Miqueias|Belém|Assíria|Jacó|orvalho|leão|Hebreus|Isaías/i);
});

test('runStudy: leva a lista quando há; sem lista, o pedido fica como antes', async () => {
  const calls = [];
  const request = async (data) => { calls.push(data); return { study: 'ok' }; };
  const target = { bookName: 'Gênesis', chapter: 1, verse: { number: 1, text: verse.text }, consent: true };
  await runStudy({ ...target, surrounding: [], links }, request);
  await runStudy({ ...target, surrounding: [], links: '' }, request);
  // Capítulo inteiro nunca leva lista.
  await runStudy({ bookName: 'Gênesis', chapter: 1, consent: true, currentVerses: [{ number: 1, text: 'a' }], links }, request);
  assert.deepEqual(calls, [
    { reference: 'Gênesis 1:1', text: verse.text, kind: 'verse', links },
    { reference: 'Gênesis 1:1', text: verse.text, kind: 'verse' },
    { reference: 'Gênesis 1', text: '1 a' },
  ]);
});

test('servidor: aceita a lista só no versículo, como texto e dentro do limite', async () => {
  const received = [];
  const handler = createStudyHandler({ generateStudy: async (passage) => { received.push(passage); return 'Estudo.'; } });
  const call = (body) => handler({ method: 'POST', path: '/api/study', body });
  assert.equal((await call({ ...verse, links })).status, 200);
  assert.deepEqual(received[0], { ...verse, links });
  assert.equal((await call({ ...verse, links: 'x'.repeat(MAX_VERSE_LINKS_LENGTH) })).status, 200);
  for (const body of [
    { reference: 'Gênesis 1', text: '1 No princípio...', links },
    { ...verse, kind: 'chapter', links },
    { ...verse, links: 'x'.repeat(MAX_VERSE_LINKS_LENGTH + 1) },
    { ...verse, links: '  ' },
    { ...verse, links: ['Hebreus 11:3'] },
  ]) {
    assert.equal((await call(body)).status, 400, JSON.stringify(body).slice(0, 80));
  }
  assert.equal(received.length, 2);
});

test('cliente local e Firebase: a lista chega ao pedido da IA', async () => {
  const bodies = [];
  const transport = async (url, options) => {
    bodies.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ study: 'ok' }) };
  };
  await requestStudy({ ...verse, links }, transport);
  await requestStudy(verse, transport);
  assert.deepEqual(bodies, [{ ...verse, links }, verse]);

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
  const firebaseStudy = createFirebaseStudy({ config, loadSdk: async () => sdk, environment: {}, logger: { error() {} } });
  await firebaseStudy({ ...verse, links });
  assert.equal(prompts[0], buildVerseStudyPrompt({ ...verse, links }));
});

test('15 passagens com textos longos sempre cabem no limite do servidor', () => {
  const items = Array.from({ length: 15 }, (_, index) => ({ label: `Salmos 119:${index + 1}–${index + 9}`, text: 'palavra '.repeat(200) }));
  const list = formatLinksForStudy(items, MAX_VERSE_LINKS_LENGTH);
  assert.equal(list.split('\n').length, 15);
  assert.ok(list.length <= MAX_VERSE_LINKS_LENGTH);
});
