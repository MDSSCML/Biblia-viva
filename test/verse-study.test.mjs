import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildStudyPrompt,
  buildVerseStudyPrompt,
  MAX_VERSE_CONTEXT_LENGTH,
  VERSE_CONTEXT_RADIUS,
} from '../src/study-prompt.mjs';
import { readStudyPiece, runStudy, splitStudySections } from '../src/study-ui.mjs';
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
  assert.match(prompt, /começa com o pedaço, igual ao da lista, entre aspas curvas/);
  // Versículo e trecho ao redor no fim, separados.
  assert.match(prompt, /Versículo para explicar:\nJonas 4:2\nEle orou ao SENHOR/);
  assert.match(prompt, /Trecho ao redor, do mesmo capítulo \(só para situar; explique apenas o versículo acima\):\n1 Mas isso desagradou/);
});

test('versículo a fundo: o fio da explicação liga as partes, sem tirar nada do pedido', () => {
  const prompt = buildVerseStudyPrompt(verse);
  // O bloco novo fica entre o "Como escrever" e a lista das partes.
  const block = prompt.indexOf('O fio da explicação:');
  assert.ok(block > prompt.indexOf('Como escrever:'));
  assert.ok(block < prompt.indexOf('Organize a explicação nestas partes'));
  // A pergunta universal e o avanço de parágrafo a parágrafo.
  assert.match(prompt, /pergunte-se o que este versículo faz no lugar onde está/);
  assert.match(prompt, /Não anuncie o fio com uma frase pronta/);
  assert.match(prompt, /Cada parágrafo começa de onde o anterior parou e dá um passo adiante/);
  assert.match(prompt, /Nada se repete/);
  // Travas: imagem só do próprio texto, sem forçar fio, pergunta só quando nasce do texto.
  assert.match(prompt, /prefira explorá-la a trazer uma de fora/);
  assert.match(prompt, /Se nenhum fio for seguro, explique as partes com clareza, sem inventar ligação/);
  assert.match(prompt, /depender pouco do contexto, como muitos provérbios/);
  // Acréscimos nas partes.
  assert.match(prompt, /Mostre o que cada pedaço acrescenta ao anterior \(causa, contraste, consequência, sequência\)/);
  assert.match(prompt, /numa lista ou genealogia, a lógica é a própria ordem dos nomes/);
  assert.match(prompt, /Não repita o frase por frase: mostre o movimento do versículo inteiro/);
  assert.match(prompt, /Pode terminar com uma pergunta aberta, se ela nascer do texto; senão, a frase basta/);
  assert.match(prompt, /como em muitas genealogias, listas e leis rituais, não force: uma frase basta, só com o que o texto mostra/);
  // O que já existia continua: comparações do dia a dia e aplicação sem cobrança.
  assert.match(prompt, /Use comparações do dia a dia quando ajudarem/);
  assert.match(prompt, /As comparações do dia a dia continuam valendo, curtas e sem esticar/);
  assert.match(prompt, /PARA HOJE: um parágrafo de quatro a seis frases, falando com a pessoa \("você"\), sem cobrança e sem moralismo/);
  // Regra universal: nada de um versículo específico (os exemplos da conversa não entram no pedido).
  assert.doesNotMatch(prompt, /Colossenses|Levítico|degrau/);
  // O estudo do capítulo não muda.
  assert.doesNotMatch(buildStudyPrompt({ reference: 'Jonas 4', text: '1 Mas isso...' }), /O fio da explicação/);
});

test('versículo a fundo: o olhar da explicação junta profundidade e linguagem simples, para qualquer passagem', () => {
  const prompt = buildVerseStudyPrompt(verse);
  // O bloco fica depois do fio e antes da lista das partes.
  const block = prompt.indexOf('O olhar da explicação:');
  assert.ok(block > prompt.indexOf('O fio da explicação:'));
  assert.ok(block < prompt.indexOf('Organize a explicação nestas partes'));
  // As duas vozes juntas: pensar fundo, falar simples, sem tom solene.
  assert.match(prompt, /Pense como quem estudou este texto a vida inteira e fale como quem conversa à mesa/);
  assert.match(prompt, /Pense fundo e fale simples/);
  assert.match(prompt, /não de tom solene/);
  // Escolher as lentes que o versículo pede, para não virar checklist.
  assert.match(prompt, /use só as uma ou duas que este versículo mais pedir/);
  assert.match(prompt, /Não transforme a explicação numa lista de cuidados/);
  // As lentes.
  for (const lens of ['Deus no centro:', 'O passo no trecho:', 'Primeiro a época:', 'A imagem no mundo dela:', 'Duas verdades juntas:', 'A coisa e o uso:', 'O que o texto não autoriza:', 'Citações:', 'Peso com esperança:']) {
    assert.ok(prompt.indexOf(lens) > block, lens);
  }
  // Duas checagens obrigatórias antes das lentes (no teste com o Gemini, as lentes de correção opcionais eram puladas).
  assert.match(prompt, /Antes de escrever, faça duas checagens/);
  assert.ok(prompt.indexOf('- A quem foi dito:') > block && prompt.indexOf('- A quem foi dito:') < prompt.indexOf('Deus no centro:'));
  assert.ok(prompt.indexOf('- Como se traduz:') > block && prompt.indexOf('- Como se traduz:') < prompt.indexOf('Deus no centro:'));
  assert.match(prompt, /não viram garantia pessoal automática/);
  assert.match(prompt, /sem desprezo por quem o lê assim/);
  // Contra o excesso de confiança: palavra não diz mais do que diz; referência diz o que se afirma dela.
  assert.match(prompt, /Não atribua a uma palavra mais do que ela diz sozinha/);
  assert.match(prompt, /Evite "literalmente", "sempre", "nunca" e "exclusivamente"/);
  assert.match(prompt, /se a ideia está num versículo vizinho, cite o vizinho/);
  assert.match(prompt, /Não prometa à pessoa o que o texto prometeu a outro povo ou em outra situação/);
  assert.match(prompt, /"Em resumo"/);
  // Ajustes finais, tirados da comparação com o pedido antigo em quatro tipos de texto.
  assert.match(prompt, /De onde uma palavra vem, só quando isso for bem estabelecido/);
  assert.match(prompt, /as seções ou divisões de um livro: só os bem estabelecidos/);
  assert.match(prompt, /No máximo uma comparação por parte/);
  assert.match(prompt, /sem afirmar mais do que você acabou de explicar/);
  assert.match(prompt, /registra o cumprimento de uma promessa ou profecia deste versículo, essa é a ligação mais valiosa/);
  assert.match(prompt, /Cada uma começa com a referência completa \(livro capítulo:versículo\), nunca só o nome do livro ou do autor/);
  assert.match(prompt, /Não passe de seis frases, contando a pergunta/);
  // Travas: nada atribuído a Deus sem o texto, ligação com Cristo só quando a Bíblia a faz, sem inventar esperança.
  assert.match(prompt, /Não atribua a Deus o que o texto não atribui/);
  assert.match(prompt, /só quando a própria Bíblia faz a ligação/);
  assert.match(prompt, /Se a Bíblia não faz a ligação, não force/);
  assert.match(prompt, /e você tiver certeza disso, mostre a diferença/);
  assert.match(prompt, /Se o trecho não oferecer, não invente/);
  assert.match(prompt, /Só quando o risco for real/);
  // Nas partes: assunto do trecho, frase final com peso, de onde vem e para onde vai, aplicação que olha o coração.
  assert.match(prompt, /o que vem logo depois e qual é o assunto maior do trecho/);
  assert.match(prompt, /Feche esta parte com a verdade que a cena ou a afirmação do versículo mostra: uma só/);
  assert.match(prompt, /de onde o versículo vem \(o que ele retoma de textos mais antigos\) e para onde vai/);
  assert.match(prompt, /A aplicação nasce do que Deus faz no texto/);
  assert.match(prompt, /consola quem sofre e alerta quem está seguro demais/);
  // Universal: nada do comentário de Miqueias que serviu de modelo.
  assert.doesNotMatch(prompt, /Miqueias|Belém|Assíria|Jacó|orvalho|leão/i);
  // O estudo do capítulo não muda.
  assert.doesNotMatch(buildStudyPrompt({ reference: 'Jonas 4', text: '1 Mas isso...' }), /O olhar da explicação/);
});

test('versículo a fundo: a abertura vai da verdade do versículo até a pessoa, com as travas', () => {
  const prompt = buildVerseStudyPrompt(verse);
  const lineOf = (title) => prompt.split('\n').find((line) => line.startsWith(`${title}:`));
  const meaning = lineOf('SENTIDO DO VERSÍCULO');
  const today = lineOf('PARA HOJE');
  // A ponte: uma verdade só, no fim do SENTIDO; promessa feita a outro povo não vira promessa para todos.
  assert.match(meaning, /que caiba na vida de qualquer pessoa sem deixar de ser deste versículo/);
  assert.match(meaning, /essa verdade é o que ele mostra sobre Deus, e não a promessa ou a ordem em si\.$/);
  // A abertura: começa na ponte, chega cada vez mais perto da pessoa e volta à cena.
  assert.match(today, /Comece da verdade que fechou o SENTIDO DO VERSÍCULO/);
  assert.match(today, /abra essa verdade em círculos, do que está em volta da pessoa até o que está dentro dela/);
  assert.match(today, /Todos os exemplos falam da mesma verdade, e o fim volta à cena ou à imagem do versículo/);
  // As travas: nada acrescentado ao texto, imagem própria marcada, sem os vizinhos e sem promessa indevida.
  assert.match(today, /Não acrescente nada ao que o texto conta: o que for imagem sua vem como "talvez" ou "é como"/);
  assert.match(today, /sai deste versículo, não dos vizinhos, nem das imagens deles/);
  assert.match(today, /Não prometa à pessoa o que o texto prometeu a outro povo/);
  assert.match(today, /não force: uma frase basta/);
  // O limite antigo, de duas frases, não ficou em lugar nenhum da parte (senão a IA recebe duas ordens).
  assert.doesNotMatch(today, /duas frases/);
  // Universal: os exemplos da conversa que deu origem à mudança não entram no pedido.
  assert.doesNotMatch(prompt, /Isaque|poços?\b|entulh|pérolas|porcos/i);
});

test('versículo sem trecho ao redor: o pedido avisa a IA para não adivinhar', () => {
  const prompt = buildVerseStudyPrompt({ reference: 'Jonas 4:2', text: 'Ele orou ao SENHOR.' });
  assert.match(prompt, /Trecho ao redor: não disponível/);
  assert.doesNotMatch(prompt, /undefined/);
});

test('versículo a fundo: o contexto descreve a situação de quando o texto foi dito, não o que veio depois', () => {
  const prompt = buildVerseStudyPrompt(verse);
  const context = prompt.split('\n').find((line) => line.startsWith('CONTEXTO:'));
  assert.match(context, /Descreva a situação como estava quando o texto foi dito ou escrito: o que aconteceu depois \(uma derrota, uma destruição, uma volta\) não entra como se já tivesse acontecido\./);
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

test('pedido: palavra original deste versículo, fato de fora sem pôr na boca do texto e autoria curta', () => {
  const prompt = buildVerseStudyPrompt({ reference: 'Atos 17:18', text: 'Alguns filósofos conversavam com ele.' });
  assert.match(prompt, /certeza de que ela está neste versículo \(e não num vizinho\)/);
  assert.match(prompt, /valem só para o que está escrito no versículo ou no trecho ao redor/);
  assert.match(prompt, /diga só o que era mesmo daquele grupo/);
  assert.match(prompt, /nunca como a medida exata/);
  assert.match(prompt, /O debate sobre autoria ou data só entra quando muda o sentido deste versículo/);
  // O pedido não pode voltar a pedir o debate em todo versículo.
  assert.doesNotMatch(prompt, /com o debate quando houver|e o que se debate sobre isso/);
});

test('Frase por frase: fala dentro do versículo não corta o trecho', () => {
  const acts = 'A reação destes foi: “O que este tagarela está tentando dizer?”; ou: “Ele está fazendo propaganda de alguma religião estrangeira”.';
  const cases = [
    // Casos vistos nas respostas de João 4:9 e Atos 17:18 (ONBV).
    ['““Como o Senhor, sendo um judeu, pede água para beber?”” — Ela destaca.', '“Como o Senhor, sendo um judeu, pede água para beber?”', 'Ela destaca.'],
    ['““Como o Senhor, sendo um judeu,” — A fala.', '“Como o Senhor, sendo um judeu,”', 'A fala.'],
    ['““O que este tagarela está tentando dizer?”;” — A palavra.', '“O que este tagarela está tentando dizer?”', 'A palavra.'],
    ['“ou: “Ele está fazendo propaganda de alguma religião estrangeira”.” — A acusação.', '“ou: ‘Ele está fazendo propaganda de alguma religião estrangeira’”', 'A acusação.'],
    ['ou: “Ele está fazendo propaganda de alguma religião estrangeira”. — A segunda.', '“ou: ‘Ele está fazendo propaganda de alguma religião estrangeira’”', 'A segunda.'],
    ['“(Ela disse isso porque os judeus não se dão com os samaritanos.)” — O texto.', '“(Ela disse isso porque os judeus não se dão com os samaritanos.)”', 'O texto.'],
    ['“Ele disse: “Vai” e saiu” — Uma ordem.', '“Ele disse: ‘Vai’ e saiu”', 'Uma ordem.'],
    // O que já funcionava continua igual, também com aspas na explicação.
    ['“No princípio” — O começo de “tudo” — mesmo.', '“No princípio”', 'O começo de “tudo” — mesmo.'],
    ['“e foi para Nínive.” O destino.', '“e foi para Nínive.”', 'O destino.'],
    ['"No princípio": o começo.', '“No princípio”', 'o começo.'],
    ['” diz o SENHOR,” — Quem fala.', '“diz o SENHOR,”', 'Quem fala.'],
  ];
  for (const [raw, excerpt, explanation] of cases) assert.deepEqual(readStudyPiece(raw, acts), { excerpt, explanation }, raw);
  // Texto comum com aspas não vira trecho.
  assert.equal(readStudyPiece('A palavra grega “logos” — razão — aparece aqui.', acts), null);
  assert.equal(readStudyPiece('Sem aspas nenhuma.', acts), null);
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
