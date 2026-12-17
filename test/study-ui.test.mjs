import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { searchChapter } from '../src/bible-core.mjs';
import { buildStudyPrompt } from '../src/study-prompt.mjs';

// O contrato da interface de estudo separa o preparo da passagem da comunicação externa.
const uiUrl = new URL('../src/study-ui.mjs', import.meta.url);
const pending = existsSync(uiUrl) ? {} : { todo: 'interface de estudo e contrato runStudy ainda não implementados' };
const scenario = JSON.parse(readFileSync(new URL('./fixtures/estudo-interface.entrada.json', import.meta.url), 'utf8'));
const expected = JSON.parse(readFileSync(new URL('./fixtures/estudo-interface.esperado.json', import.meta.url), 'utf8'));

test('filtro de capítulo preserva a lista completa disponível ao leitor', () => {
  // Prepara um capítulo sintético e registra seu estado inicial.
  const verses = structuredClone(scenario.currentVerses);
  const original = structuredClone(verses);
  // Executa o filtro existente por número.
  const matches = searchChapter(verses, '2');
  // Confere o resultado e que a lista original continua completa.
  assert.deepEqual(matches, scenario.searchMatches);
  assert.deepEqual(verses, original);
});

async function loadUi() {
  const ui = await import(uiUrl);
  const { runStudy } = ui;
  assert.equal(typeof runStudy, 'function', 'runStudy deve ser exportada');
  assert.equal(typeof ui.splitStudySections, 'function', 'splitStudySections deve ser exportada');
  return ui;
}

test('não envia passagem sem consentimento explícito', pending, async () => {
  // Prepara transporte falso e diferentes formas de ausência de consentimento.
  const { runStudy } = await loadUi();
  let calls = 0;
  const request = async () => { calls += 1; return { study: 'falso' }; };
  // Executa cada tentativa e confere que não houve envio.
  for (const consent of [false, undefined, null, 'sim']) {
    assert.equal(await runStudy({ ...scenario, consent }, request), null);
  }
  assert.equal(calls, 0);
});

test('envia referência e capítulo completo apesar do filtro visual', pending, async () => {
  // Prepara replay sintético e transporte falso.
  const { runStudy } = await loadUi();
  const calls = [];
  const response = { study: 'Estudo sintético.' };
  const request = async (data) => { calls.push(data); return response; };
  // Executa com consentimento explícito.
  const result = await runStudy({ ...scenario, consent: true }, request);
  // Confere referência, todos os versículos e resposta.
  assert.deepEqual(calls, [expected]);
  assert.deepEqual(result, response);
});

test('separa o estudo nos títulos padronizados mesmo com Markdown simples', async () => {
  // Prepara um estudo de exemplo com títulos numerados e cercados por Markdown.
  const { splitStudySections } = await loadUi();
  const study = [
    '## 1. CONTEXTO:',
    'A passagem acontece em um momento de dificuldade.',
    '',
    '**SENTIDO DA PASSAGEM**:',
    'O texto aponta para esperança.',
    '',
    '3. LIÇÕES PRINCIPAIS',
    'A confiança sustenta a perseverança.',
    '',
    'APLICAÇÃO PARA HOJE',
    'Pratique a confiança no cotidiano.',
    '',
    'PERGUNTAS PARA REFLEXÃO',
    'O que posso aprender?',
    '',
    'ORAÇÃO',
    'Que eu caminhe com fé.',
  ].join('\n');

  // Confere os títulos limpos, na ordem e com seus respectivos conteúdos.
  assert.deepEqual(splitStudySections(study), [
    { title: 'Contexto', text: 'A passagem acontece em um momento de dificuldade.', subsections: [] },
    { title: 'Sentido da passagem', text: 'O texto aponta para esperança.', subsections: [] },
    { title: 'Lições principais', text: 'A confiança sustenta a perseverança.', subsections: [] },
    { title: 'Aplicação prática', text: 'Pratique a confiança no cotidiano.', subsections: [] },
    { title: 'Perguntas para reflexão', text: 'O que posso aprender?', subsections: [] },
    { title: 'Oração', text: 'Que eu caminhe com fé.', subsections: [] },
  ]);
});

test('preserva o estudo completo quando a resposta não usa os títulos esperados', async () => {
  // Prepara uma resposta legada que não segue o novo formato de seções.
  const { splitStudySections } = await loadUi();
  const study = 'Uma reflexão antiga.\n\nCom duas partes.';

  // Confere que o conteúdo continua íntegro em um único cartão compatível.
  assert.deepEqual(splitStudySections(study), [{ title: 'Estudo', text: study, subsections: [] }]);
  assert.throws(() => splitStudySections('  '), TypeError);
});

test('separa respostas antigas com títulos Markdown e subtítulos internos', async () => {
  // Reproduz o formato da resposta aberta no navegador, com níveis de título diferentes.
  const { splitStudySections } = await loadUi();
  const study = [
    '# Estudo Bíblico: Salmos 46:1',
    '',
    '**Passagem Bíblica:** *"Deus é o nosso refúgio."* (Salmos 46:1)',
    '',
    '---',
    '## 1. Contexto Histórico e Literário',
    'O salmo apresenta Deus como proteção.',
    '',
    '---',
    '## 2. Significado Exegético (Análise das Palavras-Chave)',
    'A imagem do refúgio aponta para segurança.',
    '',
    '---',
    '## 3. Aplicação Prática (Com Cautela e Equilíbrio)',
    'A confiança não elimina as dificuldades.',
    '',
    '### A. Cuidado com a "Teologia da Imunidade"',
    'A fé não é promessa de ausência de sofrimento.',
    '',
    '### B. Prática para o Dia a Dia:',
    'Procure apoio e aja com sabedoria.',
    '',
    '---',
    '## Conclusão',
    'A passagem oferece consolo e esperança.',
  ].join('\n');

  // Confere que títulos e subtítulos viram blocos próprios sem marcas Markdown.
  const sections = splitStudySections(study);
  assert.deepEqual(sections.map(({ title }) => title), [
    'Apresentação',
    'Contexto',
    'Sentido da passagem',
    'Aplicação prática',
    'Conclusão',
  ]);
  assert.deepEqual(sections[0].subsections, []);
  assert.match(sections[0].text, /Passagem Bíblica: "Deus é o nosso refúgio\."/);
  assert.deepEqual(sections[3].subsections, [
    { title: 'Cuidado com a "Teologia da Imunidade"', text: 'A fé não é promessa de ausência de sofrimento.' },
    { title: 'Prática para o Dia a Dia', text: 'Procure apoio e aja com sabedoria.' },
  ]);
  const allCopy = sections.flatMap((section) => [
    section.text,
    ...section.subsections.map((subsection) => subsection.text),
  ]).join('\n');
  assert.doesNotMatch(allCopy, /[*#]|---/);
});

test('solicita estudo cuidadoso com estrutura fixa e instruções de interpretação', () => {
  // Prepara uma passagem simulada e produz o pedido sem acessar a rede.
  const prompt = buildStudyPrompt({ reference: 'Salmos 23', text: 'O Senhor é meu pastor.' });

  // Confere a estrutura pedida e que a passagem continua presente no prompt.
  const titles = [
    'CONTEXTO',
    'SENTIDO DA PASSAGEM',
    'LIÇÕES PRINCIPAIS',
    'APLICAÇÃO PRÁTICA',
    'PERGUNTAS PARA REFLEXÃO',
    'ORAÇÃO',
  ];
  assert.ok(titles.every((title) => prompt.includes(title)));
  assert.ok(titles.every((title, index) => index === 0 || prompt.indexOf(title) > prompt.indexOf(titles[index - 1])));
  assert.ok(prompt.includes('Salmos 23\nO Senhor é meu pastor.'));
  // Público, honestidade e cuidado com o texto continuam pedidos.
  assert.match(prompt, /português do Brasil, para uma pessoa leiga ou um pequeno grupo/);
  assert.match(prompt, /Seja honesto sobre o que é certo, provável ou incerto/);
  assert.match(prompt, /Não invente dados/);
  assert.match(prompt, /autoria, data ou destinatários forem debatidos ou desconhecidos/);
  assert.match(prompt, /o que o texto diz e o que é conclusão nossa/);
  assert.match(prompt, /Se houver leituras diferentes, mostre-as como possibilidades/);
  assert.match(prompt, /duas ou três perguntas abertas, uma por linha/);
  assert.match(prompt, /com gratidão e pedido/);
  assert.match(prompt, /Não sermoneie/);
  // Tom de conversa: prosa corrida, sem frases feitas e sem rótulos que deixam o estudo mecânico.
  assert.match(prompt, /parágrafos corridos/);
  assert.match(prompt, /Evite frases feitas/);
  assert.match(prompt, /sem rótulos como "Ilustração:"/);
  assert.match(prompt, /sem rótulos como "Inferência:"/);
  assert.match(prompt, /sem Markdown e sem números/);
});
