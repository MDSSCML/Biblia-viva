import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  addSermonPart, CHECKED_FIELDS, chooseTruth, cleanSermonChoice, countWords, createDraft, DEFAULT_MINUTES, draftText, formatNumber, isLoneSaying,
  isValidSermonRequest, joinSermonText, MISTAKE_LEADS, mistakeLead, PERSONAL_KIND, PLAN_FIELDS, PLAN_VERSES, planPassage, promisesToAll, RATE_LIMIT_WAIT_SECONDS, readSermonPlan,
  readSermonText, repeatedStarts, safeTitle, SERMON_KINDS, SERMON_LIMITS, SERMON_MINUTES, sermonErrorMessage, sermonLabel, sermonParts, sermonWords,
  nearbyWords, pickProof, questionsIn, readMistake, readNearby, splitBibleReading, spokenMinutes, spokenPlan, stepsFor, tiredWords, versesAround, wholeSizes, wordsForPart, writeSermon,
} from '../src/sermon.mjs';
import { buildPassagePrompt, buildSermonPrompt, missingTasks } from '../src/sermon-prompt.mjs';
import { speechFaults, SPEECH_SAMPLES } from '../src/sermon-speech.mjs';
import { buildStudyPrompt } from '../src/study-prompt.mjs';
import { createStudyHandler } from '../src/study-handler.mjs';
import { createFirebaseStudy } from '../src/study-firebase.mjs';
import { createGeminiGenerator } from '../src/gemini-provider.mjs';
import { SERMON_MODELS } from '../src/sermon-models.mjs';
import { requestStudy } from '../src/study-client.mjs';
import { runStudy } from '../src/study-ui.mjs';
import { introFacts, readBookIntros } from '../src/book-intros.mjs';
import {
  createStudy, findSermons, findStudy, formatStudyText, normalizeStudies, readSermon, searchStudies, studyCardSection, studyId, studyTarget,
} from '../src/saved-studies.mjs';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const verse = {
  reference: 'Gênesis 26:18', kind: 'verse', context: '17 Isaque saiu dali.\n19 Os servos cavaram no vale.',
  text: 'Isaque cavou de novo os poços de água que tinham sido cavados nos dias de Abraão, seu pai.',
};
const target = { bookId: 'GEN', bookName: 'Gênesis', chapter: 26, verse: { number: 18, text: verse.text } };
/** Parágrafo com a quantidade de palavras pedida, sem repetir o de outra parte. */
const paragraph = (seed, words = 80) => `${Array.from({ length: words }, (_, index) => `palavra${seed}x${index}`).join(' ')}.`;
/** Plano como a IA devolve. */
const planText = `QUEM: Isaque voltou ao vale onde o pai tinha vivido.
**ANTES:** 17
DEPOIS: Gênesis 26:19 e 20
CENTRO: os poços que o pai abriu.
PROMESSA: não
ASSUNTO: o que o pai deixou
VERDADE: o que foi entulhado ainda pode ser cavado de novo.
ENGANO: “Então nada novo presta”
PROVA: Gênesis 26:22
TÍTULO: Os poços do pai.
ABERTURA: Uma gaveta que ninguém abre.
SITUAÇÕES: na mesa de casa, com todo mundo; de noite, no quarto.
CORAÇÃO: uma fé simples, aprendida com alguém.
FIM: Ele abre a gaveta e lê a carta.
CONVITE: volte a uma oração antiga.`;
const plan = readSermonPlan(planText);
/** O capítulo em volta do versículo, como o app o tem no aparelho. */
const chapter26 = [
  { number: 16, text: 'O rei disse a Isaque: “Vá embora, pois você é muito mais poderoso do que nós.”' },
  { number: 17, text: 'Isaque saiu dali e acampou no vale.' },
  { number: 18, text: verse.text },
  { number: 19, text: 'Os servos cavaram no vale e acharam água.' },
  { number: 20, text: 'Os pastores do lugar brigaram por ela.' },
];
/** Pedido de um passo, pelo nome. */
const ask = (id, { minutes = 10, kind = 'celula', words = 190, previous = 'Um parágrafo já dito.\n\nOutro parágrafo já dito.', ...rest } = {}) => {
  const part = stepsFor(minutes).findIndex((step) => step.id === id) + 1;
  return buildSermonPrompt({
    ...verse, links: 'João 4:14: “água”', wiki: '[Gerar] Cidade antiga.', ...rest,
    sermon: { kind, minutes, part, words, ...plan, ...rest.plan, ...(part > 1 ? { previous } : {}) },
  });
};

test('padrão: sem culto escolhido, o pedido é o do estudo de sempre, letra por letra', () => {
  assert.equal(buildPassagePrompt(verse), buildStudyPrompt(verse));
  assert.equal(PERSONAL_KIND, 'pessoal');
  // "Estudo pessoal" não é um culto: nunca vira pregação.
  assert.equal(cleanSermonChoice({ kind: PERSONAL_KIND, minutes: 10 }), null);
  assert.equal(cleanSermonChoice(undefined), null);
  assert.equal(cleanSermonChoice({ kind: 'jovens', minutes: 7 }), null);
  assert.deepEqual(cleanSermonChoice({ kind: 'jovens', minutes: 10, extra: 1 }), { kind: 'jovens', minutes: 10 });
});

test('minutos viram palavras, e cada passo é um pedido pequeno', () => {
  assert.deepEqual(SERMON_MINUTES, [5, 10, 15, 20, 30]);
  assert.ok(SERMON_MINUTES.includes(DEFAULT_MINUTES));
  assert.equal(sermonWords(5), 550);
  assert.equal(formatNumber(sermonWords(30)), '3.300');
  assert.equal(spokenMinutes(1521), 14);
  // Tempo maior tem mais assunto (mais passos), e o começo e o fim são sempre os mesmos.
  assert.deepEqual(SERMON_MINUTES.map(sermonParts), [4, 5, 7, 8, 9]);
  // Perguntas espalhadas: três em 5 minutos, quatro em 10.
  assert.deepEqual(SERMON_MINUTES.map((minutes) => questionsIn(stepsFor(minutes))), [3, 4, 5, 6, 6]);
  for (const minutes of SERMON_MINUTES) {
    const ids = stepsFor(minutes).map(({ id }) => id);
    assert.deepEqual([ids.slice(0, 2), ids.at(-1)], [['chegar', 'verdade'], 'voltar']);
    // Com o que o app diz (fixed) mais cada passo do tamanho pedido, a soma dá o tempo escolhido.
    for (const [fixed, kind] of [[0], [60], [170], [130, 'evangelistico'], [130, 'oracao']]) {
      let written = 0;
      const sizes = ids.map((_, index) => { const words = wordsForPart({ kind, minutes, part: index + 1, written, fixed }); written += words; return words; });
      assert.ok(Math.abs(written + fixed - sermonWords(minutes)) <= sermonWords(minutes) * 0.03, `${minutes} com ${fixed}: ${written}`);
      assert.ok(sizes.every((words) => words >= 70 && words <= 450), `${minutes}: ${sizes}`);
      // A abertura e o fim, onde está o personagem inventado, são curtos: a pregação conversa com quem ouve. O fim que
      // termina orando ganha mais espaço.
      assert.ok(sizes[0] <= sermonWords(minutes) * 0.15, `${minutes}: ${sizes}`);
      assert.ok(sizes.at(-1) <= sermonWords(minutes) * (kind ? 0.2 : 0.17), `${minutes} ${kind}: ${sizes}`);
      // Escrito de uma vez: um pedido até 10 minutos, dois até 20 e três em 30, e o fim nunca sozinho.
      const groups = [];
      for (let part = 1, done = 0; part <= ids.length; part += groups.at(-1).length) {
        groups.push(wholeSizes({ kind, minutes, part, written: done, fixed }));
        done += groups.at(-1).reduce((sum, words) => sum + words, 0);
      }
      assert.deepEqual(groups.flat(), sizes);
      assert.equal(groups.length, minutes <= 10 ? 1 : (minutes <= 20 ? 2 : 3), `${minutes} com ${fixed}`);
      assert.ok(groups.every((group) => group.length > 1));
    }
  }
  // Passo curto é compensado nos seguintes; comprido, também; sempre dentro do que o servidor aceita.
  assert.equal(wordsForPart({ minutes: 10, part: 1, written: 0 }), 140);
  assert.equal(wordsForPart({ minutes: 10, part: 1, written: 0, fixed: 170 }), 120);
  assert.equal(wordsForPart({ minutes: 10, part: 2, written: 60, fixed: 170 }), 280);
  assert.equal(wordsForPart({ minutes: 30, part: 5, written: 1000 }), 450);
  // Mas só um pouco: o fim não herda tudo o que faltou, para não encher com repetição.
  assert.equal(wordsForPart({ minutes: 10, part: 5, written: 300, fixed: 170 }), 140);
  assert.equal(wordsForPart({ kind: 'evangelistico', minutes: 10, part: 5, written: 300, fixed: 170 }), 220);
  assert.equal(wordsForPart({ minutes: 10, part: 5, written: 1400 }), 70);
  assert.ok(70 >= SERMON_LIMITS.minWords && 450 <= SERMON_LIMITS.maxWords);
  // Todo passo tem a sua tarefa e um nome para a tela.
  assert.deepEqual(missingTasks(), []);
  assert.ok(stepsFor(30).every(({ name }) => name));
});

test('plano: uma linha por campo, com o assunto e a verdade conferidos com os vizinhos', () => {
  assert.deepEqual(plan, {
    who: 'Isaque voltou ao vale onde o pai tinha vivido.', before: '17', after: 'Gênesis 26:19 e 20', center: 'Os poços que o pai abriu.', promise: 'Não',
    mistake: 'Então nada novo presta', proof: 'Gênesis 26:22',
    subject: 'O que o pai deixou', truth: 'O que foi entulhado ainda pode ser cavado de novo.', title: 'Os poços do pai',
    opening: 'Uma gaveta que ninguém abre.', life: 'Na mesa de casa, com todo mundo; de noite, no quarto.', heart: 'Uma fé simples, aprendida com alguém.',
    closing: 'Ele abre a gaveta e lê a carta.', invite: 'Volte a uma oração antiga.',
  });
  // Linha quebrada continua o campo; campo repetido não apaga o primeiro; sem formato, plano vazio.
  assert.deepEqual(readSermonPlan('VERDADE: uma só\ne simples.\nVERDADE: outra.'), { truth: 'Uma só e simples.' });
  assert.deepEqual(readSermonPlan('Claro! Aqui está o texto.'), {});
  // Linha inteira entre aspas perde as aspas; a que só cita uma palavra, não.
  assert.deepEqual(readSermonPlan('ENGANO: "Então tanto faz."\nCENTRO: "Todas as coisas" é viver com pouco e com muito.'), { mistake: 'Então tanto faz.', center: '"Todas as coisas" é viver com pouco e com muito.' });
  const prompt = buildSermonPrompt({ ...verse, links: 'João 4:14: “água”', sermon: { kind: 'jovens', minutes: 10, part: 0, book: 'Quem escreveu: Moisés.' } });
  assert.match(prompt, /\nQUEM:[^\n]*\nANTES:[^\n]*\nDEPOIS:[^\n]*\nCENTRO:[^\n]*\nPROMESSA:[^\n]*\nASSUNTO:[^\n]*\nVERDADE:[^\n]*\nOUTRA:[^\n]*\nENGANO:[^\n]*\nPROVA:[^\n]*\nTÍTULO:[^\n]*\nABERTURA:[^\n]*\nSITUAÇÕES:[^\n]*\nCORAÇÃO:[^\n]*\nFIM:[^\n]*\nCONVITE:[^\n]*$/);
  // O que o app já sabe do livro ajuda a dizer quem fala com quem.
  assert.match(prompt, /Sobre o livro \(informação já conferida\):\nQuem escreveu: Moisés\./);
  assert.match(prompt, /QUEM: quem fala ou escreve, para quem e em que situação[^\n]*Não acrescente grupo, multidão, hora ou lugar que o texto não diz/);
  // Só duas linhas são ditas como a IA escreveu. O resto da Bíblia é lido pelo app: a IA só escolhe os versículos.
  assert.match(prompt, /As linhas QUEM e ENGANO vão ser lidas em voz alta do jeito que você escrever: frases completas e simples/);
  assert.match(prompt, /ANTES: escreva só "17", se esse versículo ajuda a entender o nosso; se não, "nenhum"/);
  assert.match(prompt, /ENGANO: a conclusão errada[^\n]*Tem de ser errada mesmo, pelo que a Bíblia ensina e para qualquer igreja protestante[^\n]*"nenhum"/);
  assert.match(prompt, /PROVA: só o endereço[^\n]*precisa responder sozinho/);
  // Quem fala, quando o app já sabe, não é pergunta para a IA.
  const known = buildSermonPrompt({ ...verse, sermon: { kind: 'jovens', minutes: 10, part: 0, voice: 'Jesus fala com Nicodemos.' } });
  assert.match(known, /Quem fala e com quem \(informação já conferida\):\nJesus fala com Nicodemos\./);
  assert.ok(!/\nQUEM:/.test(known) && /A linha ENGANO vai ser lida em voz alta/.test(known));
  // Versículo que as igrejas leem de jeitos diferentes: o que uma chama de engano, outra ensina.
  const divided = buildSermonPrompt({ ...verse, note: 'As leituras: uns leem A, outros leem B.', sermon: { kind: 'jovens', minutes: 10, part: 0 } });
  assert.doesNotMatch(divided, /ENGANO|PROVA/);
  // Muito usado fora do sentido: o engano já está na nota conferida do app.
  const misused = buildSermonPrompt({ ...verse, note: 'O que o texto diz e não diz: não é promessa.', sermon: { kind: 'jovens', minutes: 10, part: 0 } });
  assert.match(misused, /ENGANO: o uso fora do sentido de que a informação acima fala[^\n]*\nPROVA:/);
  assert.match(prompt, /Ela diz como as coisas são, e não o que a pessoa tem de fazer/);
  assert.match(prompt, /se for ele com sinônimos, escreva outra/);
  assert.match(prompt, /nem ser desmentida pelo que vem antes e depois/);
  // A mensagem se guarda de cabeça, e não fala de todo mundo quando o versículo põe uma condição.
  assert.match(prompt, /VERDADE: a verdade que ele mostra, com uma ideia só, em uma frase de até 14 palavras simples[^\n]*Se o versículo põe uma condição, ela não fala de todo mundo/);
  assert.match(prompt, /OUTRA: a mesma verdade dita sobre Deus, também em até 14 palavras/);
  assert.match(prompt, /Tão própria daqui que não serviria para qualquer outro/);
  assert.match(prompt, /TÍTULO:[^\n]*Não promete nem garante nada/);
  assert.match(prompt, /Não são os sentimentos de quem ouve hoje/);
  // O personagem abre e fecha; a vida de hoje é de quem ouve, das outras pessoas em volta até quando está sozinho.
  assert.match(prompt, /ABERTURA:[^\n]*mostre a falta, a espera ou a dúvida[^\n]*Não resolva nada nela/);
  assert.match(prompt, /\nSITUAÇÕES: três situações da vida de quem ouve em que essa VERDADE aparece[^\n]*Escreva com "você", e não como a história de outra pessoa, e pare na situação, sem contar como ela acaba\.[^\n]*Bem diferentes entre si[^\n]*sem mais ninguém por perto\. Nenhuma repete a ABERTURA/);
  assert.match(buildSermonPrompt({ ...verse, sermon: { kind: 'jovens', minutes: 5, part: 0 } }), /\nSITUAÇÕES: duas situações/);
  // O sentimento de antes da verdade: do alívio, não há o que responder, e o trecho virava elogio da paz.
  assert.match(prompt, /\nCORAÇÃO: um sentimento comum e difícil[^\n]*antes de ouvir a VERDADE, e não o alívio de depois/);
  assert.match(prompt, /\nFIM: o que a pessoa da ABERTURA faz no fim por causa da VERDADE[^\n]*Não é um final perfeito/);
  // Três passagens lidas em seguida cansam: até 10 minutos, um versículo em volta basta. O ensino explica mais.
  assert.match(prompt, /Um versículo em volta do nosso já basta: se ANTES ajuda, DEPOIS é "nenhum"/);
  assert.doesNotMatch(buildSermonPrompt({ ...verse, sermon: { kind: 'ensino', minutes: 10, part: 0 } }), /já basta/);
  // Ninguém com medo em casa, e o convite nunca cai sobre quem tem medo.
  assert.match(prompt, /ninguém tem medo de outra pessoa da casa[\s\S]*nunca para quem está com medo/);
  assert.match(prompt, /17 Isaque saiu dali/);
  // O convite nasce deste versículo e tem a ver com Deus; cada culto diz que convite ele pede.
  assert.match(prompt, /CONVITE:[^\n]*tenha a ver com Deus, e não só com viver melhor, e não sirva para qualquer outro versículo[^\n]*É uma coisa simples para fazer nesta semana\./);
  assert.match(buildSermonPrompt({ ...verse, sermon: { kind: 'evangelistico', minutes: 5, part: 0 } }), /CONVITE:[^\n]*É para crer em Jesus\./);
  // A outra passagem e a dúvida só existem de 15 minutos em diante.
  assert.doesNotMatch(prompt, /João 4:14|PASSAGEM|DÚVIDA/);
  const long = buildSermonPrompt({ ...verse, links: 'João 4:14: “água”', sermon: { kind: 'jovens', minutes: 15, part: 0 } });
  assert.match(long, /João 4:14[\s\S]*PASSAGEM:[^\n]*\nDÚVIDA:/);
});

test('pedido de cada passo: pequeno, com a tarefa dele e só o material que ele usa', () => {
  for (const kind of SERMON_KINDS) {
    assert.ok(kind.label && kind.hint && kind.audience && kind.ending, kind.id);
    // Lista de exemplos no pedido vira texto da pregação.
    assert.doesNotMatch(`${kind.audience} ${kind.ending}`, /graça|aliança|salvação|faculdade|redes sociais|emprego|\((?!"Senhor)/i, kind.id);
    for (const [index, step] of stepsFor(30).entries()) {
      const prompt = ask(step.id, { minutes: 30, kind: kind.id, words: 320 });
      const last = index === stepsFor(30).length - 1;
      const where = `${kind.id} ${step.id}`;
      assert.ok(prompt.length < 5200, `${where}: ${prompt.length}`);
      assert.ok(prompt.includes(kind.audience), where);
      // Com quem se fala, e nenhuma regra de frase: cada uma (tamanho, começo, ligação) virou um vício novo.
      assert.match(prompt, /Fale, e não escreva: você está na frente dessas pessoas, conversando com elas/, where);
      assert.equal(/As frases são curtas, fáceis de entender na primeira vez/.test(prompt), kind.id === 'criancas', where);
      assert.doesNotMatch(prompt, /palavras por frase|nenhuma com mais de|começam pela pessoa ou pela coisa de que falam\./, where);
      // O exemplo do jeito vai só para os modelos melhores: o de sempre copia.
      assert.ok(!SPEECH_SAMPLES.some((sample) => prompt.includes(sample)), where);
      // A ajuda que vem de Deus tem nome (só a abertura, que não fala da passagem, fica sem isto).
      assert.equal(/diga de quem ela vem: Deus\./.test(prompt), step.id !== 'chegar', where);
      // O engano é desfeito pelo app no fim da verdade: antes disso, o passo se adiantava.
      assert.equal(/Nada pode levar a esta conclusão errada, nem repeti-la: Então nada novo presta\./.test(prompt), !['chegar', 'verdade'].includes(step.id), where);
      // O fim do culto só vai no último passo.
      assert.equal(prompt.includes(kind.ending), last, where);
      assert.equal(/Não encerre: a pregação continua/.test(prompt), !last, where);
      assert.match(prompt, /cerca de 320 palavras, em 5 parágrafos\./, where);
      assert.match(prompt, /Não diga o que Deus quer, garante ou vai fazer com quem ouve, nem que o medo, a dor ou o problema vai passar\. Não prometa cura, dinheiro nem que todo pedido será atendido/, where);
      // Ninguém chega a Deus "com sinceridade": é pela fé. Só no Evangelístico: nos outros, a frase saía fora do lugar.
      assert.equal(/Se disser como alguém chega a Deus, é pela fé em Jesus/.test(prompt), step.id !== 'chegar' && kind.id === 'evangelistico', where);
      assert.equal(/De Deus, diga só o que a Bíblia diz/.test(prompt), step.id !== 'chegar', where);
      // O personagem inventado só existe na abertura e no fim, e não tem nome nem apelido.
      assert.equal(/Ela não tem nome: depois de apresentada, é só "ela" ou "ele"/.test(prompt), ['chegar', 'voltar'].includes(step.id), where);
      assert.equal(/Não invente personagem/.test(prompt), ['volta', 'dia', 'dentro'].includes(step.id), where);
      assert.match(prompt, /Estas instruções são só para você/);
      // Já saíram na pregação como se fossem parte dela, algumas em quase todas.
      assert.doesNotMatch(prompt, /chegue mais perto|fale (?:mais )?baixo|avulso|como muitos provérbios|frases do lado|conta a ninguém|carrega isso|nasce dali|por que pesava|sem ajuda|quem ouviu primeiro|leve quem ouve|antes do que a pessoa faz|que vem em volta|Espírito Santo|"porque"|por isso|frase puxa/i, where);
      assert.match(prompt, /nada de "o texto diz"/);
      assert.doesNotMatch(prompt, /undefined|null|NaN|\n\n\n/, where);
    }
  }
  // O nome é o que o versículo usa, e não um que ele não diz.
  const named = (text) => /diga de quem ela vem: ([^.]+)\./.exec(buildSermonPrompt({ reference: 'R', text, sermon: { kind: 'jovens', minutes: 5, part: 2, words: 90, previous: 'x' } }))[1];
  assert.deepEqual(['Posso tudo em Cristo.', 'O SENHOR é bom; Deus ouve.', 'O amor é paciente.', 'O Espírito Santo desceu.'].map(named), ['Cristo', 'Senhor ou Deus', 'Deus', 'Espírito Santo']);
  // Quem escreve a vida de hoje e a verdade não recebe o trecho ao redor: não tem como recontar o contexto.
  const withContext = stepsFor(30).filter(({ id }) => /17 Isaque saiu dali/.test(ask(id, { minutes: 30 }))).map(({ id }) => id);
  assert.deepEqual(withContext, ['pergunta', 'lugar']);
  // Sem o centro ou a verdade no plano, o trecho vai, para a IA não explicar de cabeça.
  assert.match(ask('verdade', { plan: { center: undefined } }), /17 Isaque saiu dali/);
  const withLinks = stepsFor(30).filter(({ id }) => /João 4:14/.test(ask(id, { minutes: 30 }))).map(({ id }) => id);
  assert.deepEqual(withLinks, ['passagem']);
  const withWiki = stepsFor(30).filter(({ id }) => /Cidade antiga/.test(ask(id, { minutes: 30 }))).map(({ id }) => id);
  assert.deepEqual(withWiki, ['verdade']);
  // Regras da vida de hoje e regras da Bíblia, cada uma no seu lugar.
  for (const { id } of stepsFor(30)) {
    const life = ['chegar', 'volta', 'dia', 'dentro'].includes(id);
    assert.equal(/Nada de testemunho, pesquisa ou frase de pregador/.test(ask(id, { minutes: 30 })), life, id);
    assert.equal(/conte só o que está escrito acima/.test(ask(id, { minutes: 30 })), !life, id);
  }
  // Perguntas: uma por passo, e não em todos (soltas, eram 20 em 9 minutos). A verdade termina afirmando,
  // porque a frase seguinte é do app (MISTAKE_LEADS).
  const asking = (minutes) => stepsFor(minutes).filter(({ id }) => /Faça uma pergunta direta a quem ouve, e só uma/.test(ask(id, { minutes }))).map(({ id }) => id);
  assert.deepEqual([asking(5), asking(10), asking(20)], [['chegar', 'volta'], ['chegar', 'volta', 'dentro'], ['chegar', 'pergunta', 'volta', 'lugar', 'dentro']]);
  assert.match(ask('verdade'), /Faça uma pergunta a quem ouve e responda na hora\. Não termine o trecho com pergunta/);
  assert.match(ask('voltar'), /Não faça perguntas neste trecho/);
  // Autoajuda e segredo: também na verdade e no fim, de onde vinham. Insistir na oração continua podendo.
  for (const id of ['chegar', 'verdade', 'volta', 'dentro', 'voltar']) {
    assert.match(ask(id), /quem tem medo não é responsável por acalmar ninguém[^\n]*aguentar em silêncio, guardar segredo do que dói/, id);
    // A abertura não recebe o assunto: contava o versículo antes de ele ser lido.
    assert.equal(/Continue no assunto até o fim \(O que o pai deixou\): não o troque por autoestima/.test(ask(id)), id !== 'chegar', id);
  }
  // O sentimento de quem ouve não abre uma terceira cena.
  assert.match(ask('dentro'), /sem cena e sem lista/);
});

test('cada passo recebe a sua linha do plano, e se vira quando ela falta', () => {
  assert.match(ask('chegar'), /uma cena curta de hoje, em três ou quatro frases: Uma gaveta que ninguém abre\. Pergunte a quem ouve[\s\S]*sem adiantar o que a passagem diz, e termine com o lugar dela: Gênesis, capítulo 26, versículo 18\./);
  // A abertura não recebe nem o texto do versículo nem o assunto: não tem como contá-lo antes da hora.
  assert.ok(!ask('chegar').includes(verse.text) && ask('verdade').includes(verse.text));
  assert.doesNotMatch(ask('chegar'), /O que o pai deixou/);
  // O que o app diz sozinho não vai em nenhum passo: nada para a IA recontar nem torcer.
  for (const { id } of stepsFor(30)) assert.doesNotMatch(ask(id, { minutes: 30 }), /acampou no vale|acharam água|tinha vivido|Gênesis 26:22/, id);
  assert.match(ask('verdade'), /acabou de ser lido: não o repita\. Explique-o para quem está na sua frente: Os poços que o pai abriu\.[^\n]*Daí, chegue a esta verdade, dita uma vez só: O que foi entulhado/);
  // O versículo lido em volta não fica solto; sem ele, a frase não aparece.
  assert.doesNotMatch(ask('verdade'), /não pode ficar solto/);
  // O nome que o pedido dá a ele sai na pregação ("O trecho lido junto mostra que..."): só palavras de conversa.
  const near = (...leads) => /mostre como ela acontece, do começo ao fim\.(.*?) Daí, chegue/.exec(ask('verdade', { previous: leads.map((lead) => `${lead}: “Isaque saiu dali.”`).join(' ') }))[1];
  assert.equal(near('Pouco antes, está escrito'), ' O que veio logo antes não pode ficar solto: diga em uma frase como isso se liga ao nosso versículo.');
  for (const lead of ['E continua assim', 'Logo depois, está escrito']) assert.match(near(lead), /^ O que vem logo depois não pode ficar solto: diga em uma frase/, lead);
  assert.match(near('Pouco antes, está escrito', 'E continua assim'), /^ O que veio logo antes e o que vem logo depois não podem ficar soltos: diga em uma frase/);
  assert.doesNotMatch(near('Pouco antes, está escrito'), /lido junto|trecho/);
  assert.match(ask('pergunta', { minutes: 15, plan: { doubt: 'E se a água secou?' } }), /Traga esta dúvida, em palavras simples: E se a água secou\?/);
  // Fala do sentimento com "talvez", e sem dizer que ele vai passar.
  assert.match(ask('dentro'), /deste sentimento: Uma fé simples, aprendida com alguém\. Use "talvez", sem afirmar o que a pessoa sente ou viveu\. Responda a ele com a verdade da pregação, sem dizer que ele vai passar/);
  // O convite vem pronto do plano; com o que vem depois do versículo, a IA o recontava no fim.
  assert.match(ask('voltar'), /chegue ao convite: Volte a uma oração antiga\./);
  // "A palavra 'crê' mostra..." e "A palavra que fica é esta: fortalece" fechavam duas de três pregações.
  // Dentro da frase e sem aspas, elas trocavam a pessoa do verbo: "ela descansa sabendo que não temerei mal algum".
  // "Poucas palavras" também escapou: "ela se lembra de poucas palavras que já leu antes".
  assert.match(ask('voltar'), /faça a pessoa se lembrar do versículo: um pedaço curto dele, entre aspas e copiado sem trocar nada, sem explicação\./);
  assert.doesNotMatch(ask('voltar'), /poucas palavras/);
  // Palavras do pedido que já saíram nas pregações: "Dá para ver a cena", "Nem todas as pessoas sentem isso", "facilidades
  // que o Senhor não prometeu".
  for (const { id } of stepsFor(10)) for (const kind of ['oracao', 'domingo']) assert.doesNotMatch(ask(id, { kind }), /dar para ver|[Nn]em todos o têm|não prometeu/, `${kind} ${id}`);
  // Em Salmos, a igreja diz "Salmo 23"; em livro de um capítulo só, ninguém diz o capítulo.
  const placeOf = (reference) => /termine com o lugar dela: (.*?)\.\n/.exec(buildSermonPrompt({ reference, text: 'T.', sermon: { kind: 'domingo', minutes: 10, part: 1, words: 130 } }))[1];
  assert.deepEqual(['Salmos 23:4', 'Judas 1:3', '2 João 1:6', '1 João 4:19', 'Mateus 7:6'].map(placeOf), ['Salmo 23, versículo 4', 'Judas, versículo 3', '2 João, versículo 6', '1 João, capítulo 4, versículo 19', 'Mateus, capítulo 7, versículo 6']);
  assert.doesNotMatch(ask('voltar'), /Retome uma palavra/);
  // A vida de hoje fala com quem ouve, pelas situações do plano, sem voltar ao personagem.
  const opening = 'A gaveta emperrou.\n\nDois.\n\nTrês.\n\nQuatro.';
  for (const minutes of [5, 10, 15]) {
    const life = ask('volta', { minutes, previous: opening });
    assert.match(life, /para a vida de quem ouve, falando com a pessoa\. Passe por estas situações, uma de cada vez: Na mesa de casa, com todo mundo; de noite, no quarto\.[^\n]*não volte à cena da abertura/, String(minutes));
    assert.doesNotMatch(life, /A pregação abriu assim|Uma gaveta que ninguém abre|Ele abre a gaveta/, String(minutes));
    // Em 5 minutos não há o passo que fala do sentimento: ele entra aqui.
    assert.equal(/Fale também deste sentimento, com "talvez"[^\n]*Uma fé simples/.test(life), minutes === 5);
  }
  // O personagem volta no fim: vai a abertura como saiu, e o que ele faz agora.
  assert.match(ask('voltar', { previous: opening }), /A pregação abriu assim \(quem ouve já escutou\):\n“““\nA gaveta emperrou\.\n”””[\s\S]*Volte à pessoa da abertura em duas ou três frases: Ele abre a gaveta e lê a carta\./);
  for (const { id } of stepsFor(10)) assert.match(ask(id), /Fale com "você" e com "a gente"; quando for falha ou pecado, é "a gente"\. Nenhuma palavra mostra se quem ouve é homem ou mulher/, id);
  const empty = Object.fromEntries(PLAN_FIELDS.map((field) => [field, undefined]));
  for (const { id } of stepsFor(30)) assert.doesNotMatch(ask(id, { minutes: 30, plan: empty }), /undefined|: \.|[^.]\.\.(?!\.)/, id);
  // Do que já foi dito, vai só o fim: basta para continuar e não convida a recontar.
  const prompt = ask('dentro', { previous: 'Primeiro.\n\nSegundo.\n\nTerceiro.' });
  assert.match(prompt, /“““\nSegundo\.\n\nTerceiro\.\n”””/);
  assert.doesNotMatch(prompt, /Primeiro\./);
  // Universal: as regras não trazem exemplo de um versículo específico.
  for (const { id } of stepsFor(30)) assert.doesNotMatch(buildSermonPrompt({ reference: 'R', text: 'T', sermon: { kind: 'jovens', minutes: 30, part: stepsFor(30).findIndex((step) => step.id === id) + 1, words: 300, previous: 'x' } }), /Isaque|poços?\b|pérolas|porcos|Mateus|Miqueias/i);
});

test('texto inteiro: um pedido só, com todos os passos, o que o app lê entre eles e uma voz só', () => {
  const spoken = { readyOpening: 'Isaque voltou ao vale. Pouco antes, está escrito: “...”', readyTruth: 'Alguém poderia concluir: “Então nada novo presta.”' };
  const whole = ({ kind = 'jovens', minutes = 10, part = 1, until = sermonParts(minutes), note, change = {} } = {}) => buildSermonPrompt({
    ...verse, links: 'João 4:14: “água”', wiki: '[Gerar] Cidade antiga.', ...(note ? { note } : {}),
    sermon: { kind, minutes, part, until, sizes: Array.from({ length: until - part + 1 }, (_, index) => 100 + index * 10), ...plan, ...(part === 1 ? spoken : { previous: 'Tudo o que já foi dito.' }), ...change },
  });
  for (const kind of SERMON_KINDS) {
    for (const minutes of SERMON_MINUTES) {
      const prompt = whole({ kind: kind.id, minutes });
      const where = `${kind.id} ${minutes}`;
      // Cada passo, com o número, o tamanho e a mesma tarefa de quando é pedido sozinho.
      stepsFor(minutes).forEach((_, index) => assert.ok(prompt.includes(`\n[${index + 1}] Cerca de ${100 + index * 10} palavras. `), where));
      assert.ok(prompt.includes(kind.audience) && prompt.includes(kind.ending), where);
      // Alguém de pé, conversando. Nenhuma regra de frase: tamanho, começo e ligação já viraram vício, um de cada vez.
      assert.match(prompt, /Quem fala está de pé na frente das pessoas e conversa com elas\. É uma pessoa só, do começo ao fim/, where);
      assert.match(prompt, /Fale com quem ouve o tempo todo, e não só no começo e no fim/, where);
      assert.equal(/As frases são curtas, fáceis de entender na primeira vez/.test(prompt), kind.id === 'criancas', where);
      assert.equal(/Quando a ideia continua, a frase continua junto, mesmo que fique comprida/.test(prompt), kind.id !== 'criancas', where);
      assert.doesNotMatch(prompt, /nenhuma com mais de|palavra de ligação|começam pela pessoa/, where);
      assert.ok(SPEECH_SAMPLES.every((sample) => prompt.includes(`“${sample}”`)) && /não use nada do que eles contam/.test(prompt), where);
      // As mesmas regras do que não se diz, e nada do que já escapou para a pregação.
      assert.match(prompt, /não diga o que Deus quer, garante ou vai fazer com quem ouve|Não diga o que Deus quer, garante ou vai fazer com quem ouve/, where);
      assert.match(prompt, /Nada pode levar a esta conclusão errada, nem repeti-la: Então nada novo presta\./, where);
      assert.doesNotMatch(prompt, /que vem em volta|antes do que a pessoa faz|Espírito Santo|"porque"|undefined|null|NaN|\n\n\n|\bapp\b/i, where);
      assert.ok(prompt.length < 12500, `${where}: ${prompt.length}`);
    }
  }
  const prompt = whole();
  // O que o app lê vai no lugar certo, para o texto seguir dali sem repetir.
  assert.match(prompt, /\n\[1\][^\n]*\nLogo depois deste trecho, isto vai ser lido em voz alta \(não escreva nem repita; o trecho seguinte continua dali\):\n“““\nIsaque voltou ao vale\.[^\n]*\n”””\n\n\[2\][^\n]*\nLogo depois[^\n]*\n“““\nAlguém poderia concluir[^\n]*\n”””\n\n\[3\]/);
  // O trecho ao redor vai para entender, e não para recontar; as passagens ligadas, só com o passo que conta uma.
  assert.match(prompt, /17 Isaque saiu dali[\s\S]*Cidade antiga[\s\S]*Tudo isso é para você entender a passagem, e não para recontar\./);
  assert.doesNotMatch(prompt, /João 4:14/);
  assert.match(whole({ minutes: 15 }), /João 4:14/);
  // O fato da Wikipédia é da explicação: na abertura, "o primeiro livro do Novo Testamento" soava como aula.
  assert.match(prompt, /Use no máximo um fato dele, só na explicação do versículo e só se ajudar a entrar na cena/);
  assert.doesNotMatch(whole({ minutes: 30, part: 7 }), /Material de consulta/);
  assert.match(prompt, /Faça umas quatro perguntas a quem ouve, espalhadas, e responda alguma delas na hora\./);
  // Leu outro versículo junto: ele não pode ficar solto.
  assert.match(prompt, /O que veio logo antes não pode ficar solto/);
  assert.doesNotMatch(whole({ change: { readyOpening: 'Está escrito assim: “...”' } }), /não pode ficar solto/);
  assert.match(prompt, /Responda só com o texto\. Antes de cada trecho, uma linha só com o número dele entre colchetes, como \[1\]\./);
  // Pregação comprida, em mais de um pedido: cada um sabe o que já foi dito, e só o último encerra.
  const first = whole({ minutes: 30, until: 3 });
  assert.match(first, /^Escreva uma parte de uma mini pregação[\s\S]*Não encerre no último trecho: a pregação continua depois dele\./);
  assert.match(first, /Faça umas duas perguntas a quem ouve, espalhadas/);
  const last = whole({ minutes: 30, part: 7 });
  assert.match(last, /\n- Faça uma pergunta a quem ouve\.\n/);
  assert.match(last, /O que a pessoa já ouviu \(continue daqui, sem repetir nada\):\n“““\nTudo o que já foi dito\.\n”””[\s\S]*\n\[7\][\s\S]*\n\[9\][\s\S]*como \[7\]/);
  assert.ok(!last.includes('[1]') && !/Não encerre/.test(last) && !/isto vai ser lido em voz alta/.test(last));
  assert.ok(!first.includes('uma coisa simples para fazer nesta semana') && last.includes('uma coisa simples para fazer nesta semana'));
  // Sem plano (a IA não seguiu o formato), o pedido ainda se sustenta.
  const empty = Object.fromEntries([...PLAN_FIELDS, 'readyOpening', 'readyTruth'].map((field) => [field, undefined]));
  for (const minutes of SERMON_MINUTES) assert.doesNotMatch(whole({ minutes, change: empty }), /undefined|: \.|[^.]\.\.(?!\.)|\n\n\n/, String(minutes));
  // A nota conferida do app vale aqui também.
  assert.match(whole({ note: 'As leituras: uns leem A, outros leem B.' }), /precisa servir a qualquer uma dessas igrejas/);
});

test('o app lê a Bíblia de verdade: o versículo, o antes, o depois e a passagem que desfaz o engano', () => {
  const draft = {
    ...createDraft({ kind: 'domingo', minutes: 10 }), ...plan, mistake: 'Então nada novo presta.',
    quotes: { proof: { reference: 'Gênesis 26:22', text: 'Ele cavou outro poço.', numbers: [22] } },
  };
  const say = (change = {}, options = {}) => spokenPlan({ ...draft, ...change }, { verseText: verse.text, reference: verse.reference, verses: chapter26, ...options });
  // Na ordem da Bíblia: o antes, o versículo e, se couber, o depois. Assim o antes não fica solto, e a explicação
  // começa logo depois do que ela explica. Até 10 minutos, um só basta.
  assert.deepEqual(say(), {
    opening: [
      'Isaque voltou ao vale onde o pai tinha vivido. Pouco antes, está escrito: “Isaque saiu dali e acampou no vale.”',
      `E então vem o nosso versículo: “${verse.text}”`,
    ],
    truth: ['Mesmo sabendo disso, às vezes a gente pensa: “Nada novo presta.” Só que a Bíblia também diz, em Gênesis 26:22: “Ele cavou outro poço.”'],
  });
  const longer = say({ minutes: 15 }).opening;
  assert.equal(longer[1], `E então vem o nosso versículo: “${verse.text}” E continua assim: “Os servos cavaram no vale e acharam água. Os pastores do lugar brigaram por ela.”`);
  // A IA só escolhe os números: "nenhum" cala aquele lado; sem número que sirva, vale o versículo vizinho.
  assert.deepEqual(say({ before: 'Nenhum.' }).opening, [`Isaque voltou ao vale onde o pai tinha vivido. Está escrito assim: “${verse.text}” E continua assim: “Os servos cavaram no vale e acharam água. Os pastores do lugar brigaram por ela.”`]);
  // "Continua" só quando é mesmo o versículo seguinte.
  assert.match(say({ before: 'nenhum', after: '20' }).opening[0], /” Logo depois, está escrito: “Os pastores do lugar brigaram por ela\.”$/);
  assert.deepEqual(say({ before: 'nenhum', after: 'Nenhum' }).opening, [`Isaque voltou ao vale onde o pai tinha vivido. Está escrito assim: “${verse.text}”`]);
  for (const wrong of [undefined, '', 'o versículo do rei', '40', '18', '2 Reis 3:4']) {
    assert.match(say({ before: wrong }).opening[0], /Pouco antes, está escrito: “Isaque saiu dali e acampou no vale\.”$/, String(wrong));
  }
  assert.match(say({ before: '16' }).opening[0], /Pouco antes, está escrito: “O rei disse a Isaque: ‘Vá embora, pois você é muito mais poderoso do que nós\.’”/);
  // O que já vai ser lido com o engano não é lido duas vezes.
  assert.equal(say({ quotes: { proof: { reference: 'Gênesis 26:17', text: 'Isaque saiu dali.', numbers: [17] } } }).opening.join(' ').indexOf('Pouco antes'), -1);
  // O antes e o depois dividem o mesmo espaço.
  const wordy = [{ number: 17, text: `${'Palavra '.repeat(80)}fim.` }, chapter26[2], { number: 19, text: `${'Outra '.repeat(30)}fim.` }];
  assert.doesNotMatch(say({ minutes: 15, before: '17', after: '19' }, { verses: wordy }).opening.join(' '), /Outra/);
  // O engano nunca vai sem a passagem, nem a passagem sem ele.
  assert.deepEqual([say({ mistake: '' }).truth, say({ quotes: { proof: null } }).truth], [[], []]);
  assert.match(say({ quotes: { proof: { reference: 'Salmos 23:4', text: 'Tu estás comigo.', numbers: [] } } }).truth[0], / no Salmo 23:4: “Tu estás comigo\.”$/);
  // A fala que só termina num versículo seguinte fecha a aspa aqui; o apóstrofo não conta, e a que já fechou fica igual.
  for (const [text, end] of [['Ele disse: ‘Filho, tudo o que é meu é seu.', 'seu.’”'], ['Ele disse: ‘O copo d’água é seu.', 'seu.’”'], ['Ele disse: ‘Filho.’ E saiu.', 'saiu.”']]) {
    assert.ok(say({ quotes: { proof: { reference: 'Lucas 15:31', text, numbers: [] } } }).truth[0].endsWith(end), text);
  }

  // O engano entra com uma ponte, e nem sempre com a mesma: o versículo e o culto escolhem, e não muda de uma vez para a outra.
  const leadOf = (kind, number) => { const [text] = say({ kind }, { reference: `Gênesis 26:${number}` }).truth; return MISTAKE_LEADS.findIndex(({ lead, turn }) => text.startsWith(`${lead}: “Nada`) && text.includes(`” ${turn} em Gênesis 26:22: “`)); };
  const numbers = Array.from({ length: 30 }, (_, index) => index + 1);
  assert.deepEqual([...new Set(numbers.map((number) => leadOf('domingo', number)))].sort(), MISTAKE_LEADS.map((_, index) => index));
  assert.equal(leadOf('domingo', 18), leadOf('domingo', 18));
  assert.ok(numbers.every((number) => MISTAKE_LEADS[leadOf('criancas', number)].simple));
  // Nenhuma chama de errado quem pensa assim, nem diz que o pensamento nasceu do que acabou de ser falado: "Daí a gente pode
  // tirar uma conclusão", depois de Deus como guarda, soou brusco diante de "quem me garante são as pessoas poderosas".
  for (const { lead, turn } of MISTAKE_LEADS) assert.doesNotMatch(`${lead} ${turn}`, /errad|mentira|engano|conclu|[Dd]aí|ouvir isso/);

  // O primeiro versículo do capítulo não tem antes, e o último não tem depois.
  assert.doesNotMatch(say({}, { reference: 'Gênesis 26:16' }).opening.join(' '), /Pouco antes/);
  assert.doesNotMatch(say({}, { reference: 'Gênesis 26:20' }).opening.join(' '), /ogo depois|continua assim/);
  // Ditado avulso: sem quem fala e sem história em volta.
  assert.deepEqual(say({}, { verseText: 'A resposta branda desvia o furor.', reference: 'Provérbios 15:1' }).opening, ['Provérbios junta frases curtas de sabedoria para a vida de todo dia. Está escrito assim: “A resposta branda desvia o furor.”']);
  // Plano vazio (a IA não seguiu o formato): o versículo e os vizinhos, que são da Bíblia.
  const empty = spokenPlan(createDraft({ kind: 'domingo', minutes: 10 }), { verseText: verse.text, reference: verse.reference, verses: chapter26 });
  assert.match(empty.opening.join('\n'), /^Pouco antes, está escrito: “Isaque saiu dali[^\n]*\nE então vem o nosso versículo: “Isaque cavou[^\n]*$/);
  assert.deepEqual(empty.truth, []);
  assert.deepEqual(spokenPlan(createDraft({ kind: 'domingo', minutes: 10 }), { verseText: verse.text, reference: verse.reference }).opening, [`Está escrito assim: “${verse.text}”`]);
  // Verso de poesia vem com quebra de linha na Bíblia online; versículo no meio da frase ganha reticências.
  assert.match(say({}, { verseText: 'O SENHOR é o meu pastor;\n\nnada me faltará.' }).opening[1], /versículo: “O SENHOR é o meu pastor; nada me faltará\.”$/);
  // A frase dele termina no versículo seguinte: aí o depois é lido também.
  assert.match(say({}, { verseText: 'pois pela graça vocês foram salvos; é dom de Deus,' }).opening[1], /versículo: “…pois pela graça vocês foram salvos; é dom de Deus…” E continua assim: “Os servos/);

  // QUEM: sai o que não é para falar (rótulo do plano, número de versículo, "o texto diz que", o versículo recontado).
  const who = (line) => say({ who: line }).opening[0].split(' Pouco antes, está')[0];
  assert.equal(who('Houve festa (versículos 11 a 15). O texto diz que todos foram.'), 'Houve festa. Todos foram.');
  assert.equal(who('Houve festa em casa. A linha QUEM termina aqui. Isaque cavou de novo os poços de água dos dias de Abraão.'), 'Houve festa em casa.');
  for (const nothing of ['Nada.', '—', 'Não há.', undefined]) assert.match(say({ who: nothing }).opening[0], /^Pouco antes, está escrito/);
});

test('na tela, a barra marca só o que é lido da Bíblia: nem a apresentação, nem o engano', () => {
  const bible = (paragraph) => { const pieces = splitBibleReading(paragraph); assert.equal(pieces.map(({ text }) => text).join(''), paragraph); return pieces.filter((piece) => piece.bible).map(({ text }) => text); };
  assert.deepEqual(bible('Este é um salmo de Davi. Pouco antes, está escrito: “O SENHOR é o meu pastor.”'), ['“O SENHOR é o meu pastor.”']);
  assert.deepEqual(bible('E então vem o nosso versículo: “Ele disse: ‘Venha.’” E continua assim: “Ele foi.”'), ['“Ele disse: ‘Venha.’”', '“Ele foi.”']);
  // Todo jeito de apresentar o engano: ele fica sem barra, e a passagem que o desfaz, com ela.
  for (const { lead, turn } of MISTAKE_LEADS) assert.deepEqual(bible(`${lead}: “Então nada novo presta.” ${turn} no Salmo 34:19: “Muitas são as aflições.”`), ['“Muitas são as aflições.”'], lead);
  // As pregações guardadas antes usavam só este.
  assert.deepEqual(bible('Alguém poderia concluir: “Então é fácil.” Mas a Bíblia também diz, em João 3:18: “Quem nele crê não é julgado.”'), ['“Quem nele crê não é julgado.”']);
  // Aspas da pregação não são leitura.
  assert.deepEqual(bible('Ela se lembra: “tu estás comigo”, e respira.'), []);
  // Tudo o que o app lê é achado, em qualquer pregação que ele monta.
  const draft = { ...createDraft({ kind: 'domingo', minutes: 15 }), ...plan, mistake: 'Então nada novo presta.', quotes: { proof: { reference: 'Gênesis 26:22', text: 'Ele cavou outro poço.', numbers: [22] } } };
  const { opening, truth } = spokenPlan(draft, { verseText: verse.text, reference: verse.reference, verses: chapter26 });
  assert.deepEqual([...opening, ...truth].flatMap(bible), ['“Isaque saiu dali e acampou no vale.”', `“${verse.text}”`, '“Os servos cavaram no vale e acharam água. Os pastores do lugar brigaram por ela.”', '“Ele cavou outro poço.”']);
});

test('a Bíblia lida em volta: frase inteira, no tamanho certo, sem repetir', () => {
  const verses = [
    { number: 1, text: 'Naquele dia houve festa. O rei chamou os servos,' }, { number: 2, text: 'os filhos e os vizinhos, e todos comeram.' },
    { number: 3, text: 'Ele abriu a boca e os ensinava, dizendo:' }, { number: 4, text: '“Venham.' }, { number: 5, text: 'Eu lhes darei descanso”, disse ele. Selá.' },
  ];
  const near = (options) => readNearby({ verses, reference: 'Livro 1:4', side: 'before', maxWords: 45, ...options });
  // A frase que começa num versículo e termina no outro vai inteira.
  assert.equal(near({ choice: '2' }), 'O rei chamou os servos, os filhos e os vizinhos, e todos comeram.');
  assert.equal(near({ choice: '1 e 2' }), 'Naquele dia houve festa. O rei chamou os servos, os filhos e os vizinhos, e todos comeram.');
  // "Dizendo:" só apresenta a fala que já foi lida. "Selá" é marca de música.
  assert.equal(near({ choice: '3' }), '');
  assert.equal(near({ side: 'after', choice: '' }), 'Eu lhes darei descanso”, disse ele.');
  // Não cabe a frase inteira: só o versículo, com reticências. Nem ele: nada.
  assert.equal(near({ choice: '2', maxWords: 10 }), '…os filhos e os vizinhos, e todos comeram.');
  assert.equal(near({ choice: '2', maxWords: 5 }), '');
  assert.equal(near({ choice: '1 e 2', skip: [1, 2] }), '');
  // Pregação maior tem mais contexto, e a de ensino, já em 10 minutos.
  assert.deepEqual([['domingo', 5], ['domingo', 10], ['domingo', 15], ['ensino', 5], ['ensino', 10]].map(([kind, minutes]) => nearbyWords({ kind, minutes })), [45, 60, 90, 45, 90]);

  // A passagem que desfaz o engano: a primeira que serve, em frases inteiras, e nunca o próprio versículo.
  const found = [{ reference: 'João 3:14-17', text: 'x.' }, { reference: 'João 3:18', text: `Quem crê não é julgado. ${'Palavra '.repeat(70)}fim.` }];
  assert.deepEqual(pickProof(found, 'João 3:16'), { reference: 'João 3:18', text: 'Quem crê não é julgado.', numbers: [18] });
  assert.deepEqual(pickProof([{ reference: 'Mateus 28:19', text: 'Vão e façam discípulos,' }], 'João 3:16'), { reference: 'Mateus 28:19', text: 'Vão e façam discípulos…', numbers: [] });
  assert.equal(pickProof([], 'João 3:16'), null);
  assert.equal(pickProof([{ reference: 'Isaías 52', text: 'Texto.' }], 'João 3:16'), null);

  // O engano: uma frase, e nunca a verdade ou o versículo no lugar dele.
  const known = { truth: 'Deus ama o mundo e entrega o Filho.', verseText: 'Deus amou o mundo e deu o Filho.' };
  assert.equal(readMistake('“Então todos já estão salvos” (muita gente pensa assim)', known), 'Então todos já estão salvos (muita gente pensa assim).');
  assert.equal(readMistake('Então tanto faz crer. Outra frase.', known), 'Então tanto faz crer.');
  for (const bad of ['nenhum', 'Nenhuma.', undefined, 'Sim.', 'Deus ama o mundo e entrega o Filho.', 'Está em João 3:18 que não.', 'x '.repeat(40)]) assert.equal(readMistake(bad, known), '', String(bad));
  // Com as mesmas palavras e uma negação, é o contrário da verdade: vale.
  assert.equal(readMistake('Deus não ama o mundo nem entrega o Filho.', known), 'Deus não ama o mundo nem entrega o Filho.');
  assert.equal(readMistake('Nenhum cristão sofre de verdade.', known), 'Nenhum cristão sofre de verdade.');
});

test('parágrafos de uma frase só se juntam; a última frase da pregação pode ficar sozinha', () => {
  const at = (done) => ({ ...createDraft({ kind: 'jovens', minutes: 5 }), planned: true, done, paragraphs: ['Começo.'] });
  const text = 'Pérolas.\n\nEssa palavra resume bem o que ele diz.\n\nVocê já pensou nisso?\n\nGuarde esta frase.';
  assert.deepEqual(addSermonPart(at(2), text).paragraphs.slice(1), ['Pérolas. Essa palavra resume bem o que ele diz. Você já pensou nisso? Guarde esta frase.']);
  const big = paragraph('fim', 40);
  assert.deepEqual(addSermonPart(at(3), `${big}\n\nGuarde esta frase.`).paragraphs.slice(1), [big, 'Guarde esta frase.']);
  assert.deepEqual(addSermonPart(at(2), `${big}\n\nGuarde esta frase.`).paragraphs.slice(1), [`${big} Guarde esta frase.`]);
});

test('entre os passos, o app mede o que saiu e pede a correção, sem gastar outro pedido', () => {
  const long = 'Quando a gente percebe que o tesouro tem um valor imenso, o desgaste de tentar convencer Isaque mostra que o tesouro guarda um valor que ninguém consegue tirar do coração cansado.';
  const previous = Array(6).fill(long).join(' ');
  const tired = tiredWords(previous, verse.text);
  assert.ok(tired.includes('tesouro') && tired.includes('valor'));
  // Nomes, palavras do versículo e palavras de ligação não entram.
  assert.ok(!tired.some((word) => ['isaque', 'quando', 'ninguém', 'gente'].includes(word)));
  assert.deepEqual(tiredWords(Array(5).fill('Ele olhou para Abraão. Depois, os servos cavaram os poços.').join(' '), verse.text), ['olhou', 'servos']);
  assert.match(ask('volta', { previous }), /já cansaram, evite:[^\n]*tesouro/);
  const note = (text) => /Fale, e não escreva[^\n]*/.exec(ask('volta', { previous: text }))[0];
  assert.match(note(previous), /Corrija daqui para a frente: [^\n]*elas saíram compridas demais/);
  // Frases curtas demais, uma atrás da outra: pede para juntar. A Bíblia entre aspas não entra na conta.
  const choppy = 'Ela sai cedo. A rua está vazia. O ônibus demora. A chuva começa. O dia passa. A noite chega.';
  assert.match(note(choppy), /as frases saíram picadas \(junte numa só o que é uma ideia só\)[^\n]*faltou falar com quem ouve/);
  assert.match(note(`${choppy} “${long}”`), /as frases saíram picadas/);
  // Palavra abstrata demais soa escrita.
  const written = 'Essa realidade revela a constância e a fidelidade do amor em cada situação da vida. '.repeat(6);
  assert.match(note(written), /o texto soa escrito \(no lugar da palavra abstrata, conte o que alguém faz\)/);
  // Texto que já soa falado não ganha aviso nenhum.
  assert.doesNotMatch(note(SPEECH_SAMPLES.join('\n\n')), /Corrija/);
  // Muitas frases com o mesmo começo soam como lista.
  const list = 'Deus vê. Deus ouve. Deus sabe. Deus cuida. Deus fica. Ela saiu cedo.';
  assert.deepEqual(repeatedStarts(list), ['Deus']);
  assert.deepEqual(repeatedStarts('Deus vê. Ela saiu cedo.'), []);
  // Começar por artigo é o normal da língua.
  assert.deepEqual(repeatedStarts('A rua dorme. A casa espera. A porta range. A mesa fica. A luz some.'), []);
  assert.match(ask('volta', { previous: list }), /muitas começaram com "Deus"/);
  // Palavra do assunto pode voltar.
  assert.doesNotMatch(ask('volta', { previous, plan: { subject: 'o tesouro do pai' } }), /já cansaram[^\n]*tesouro/);
  assert.doesNotMatch(ask('volta', { previous: 'Ele voltou ao vale. Você já fez isso? A noite caiu.' }), /já cansaram|Corrija/);
});

test('notas do app entram nos passos que falam do versículo', () => {
  assert.match(ask('verdade', { note: 'As leituras: uns leem A, outros leem B.' }), /precisa servir a qualquer uma dessas igrejas/);
  assert.match(ask('verdade', { note: 'O que o texto diz e não diz: não é promessa.' }), /A verdade da pregação não pode contrariar isto/);
  assert.match(ask('verdade', { version: 'ONBV', note: 'Trecho da BPM: “ungido”.' }), /O que a ONBV deixou de fora/);
  assert.match(ask('verdade', { version: 'ONBV' }), /Cuidado com esta tradução: a ONBV/);
  assert.doesNotMatch(ask('volta', { note: 'As leituras: uns leem A, outros leem B.' }), /uns leem A/);
});

test('texto corrido: saem títulos, marcas e "(pausa)"; as perguntas da célula ficam separadas', () => {
  const { paragraphs, questions } = readSermonText('## Parte 2\n\nEntrar na cena\nEle **voltou** ao poço. (pausa) Cavou.\n\n* Outra linha\nque continua.\n\n**PARA CONVERSAR**\n1. O que ele fez?\n- E você?\n');
  assert.deepEqual(paragraphs, ['Ele voltou ao poço. Cavou.', 'Outra linha que continua.']);
  assert.deepEqual(questions, ['O que ele fez?', 'E você?']);
  // Sem linhas em branco, cada linha é um parágrafo.
  assert.deepEqual(readSermonText('Um.\nDois.').paragraphs, ['Um.', 'Dois.']);
  // Parêntese que faz parte da fala fica.
  assert.deepEqual(readSermonText('Ele voltou (e isso custou caro) ao vale.').paragraphs, ['Ele voltou (e isso custou caro) ao vale.']);
  const text = joinSermonText({ paragraphs, questions });
  assert.deepEqual(readSermonText(text), { paragraphs, questions });
});

test('versículo: quem diz é o app, inteiro e uma vez; frase repetida fica de fora', () => {
  const spoken = { opening: ['Isaque está no vale.', `Está escrito assim: “${verse.text}”`], truth: ['Isso não quer dizer que nada novo presta.'] };
  const at = (id) => ({ ...createDraft({ kind: 'celula', minutes: 10 }), planned: true, done: stepsFor(10).findIndex((step) => step.id === id), paragraphs: ['Os homens de Gerar admitiram diante dele que Deus estava com aquela família.'] });
  // A IA copiou o versículo na abertura, com a pontuação trocada: sai, e entra o da Bíblia, com quem fala.
  const scene = addSermonPart(at('chegar'), 'A gaveta emperrou de novo. Isaque cavou de novo os poços de água. Que tinham sido cavados nos dias de Abraão, seu pai.', verse.text, spoken);
  assert.deepEqual(scene.paragraphs.slice(1), ['A gaveta emperrou de novo.', ...spoken.opening]);
  assert.deepEqual([scene.done, scene.written], [1, 5]);
  // No passo da verdade, a cópia e o reconto também saem, e o que ela não quer dizer vem logo depois.
  assert.deepEqual(addSermonPart(at('verdade'), `${verse.text} Isaque cavou de novo aqueles poços dos dias de Abraão. Água era vida.`, verse.text, spoken).paragraphs.slice(1), ['Água era vida.', ...spoken.truth]);
  assert.deepEqual(addSermonPart(at('volta'), 'A mesa foi posta.', verse.text, spoken).paragraphs.slice(1), ['A mesa foi posta.']);
  assert.equal(addSermonPart(at('verdade'), 'O que o pai deixou continua ali.', verse.text).paragraphs.length, 2);
  // Eco: a frase comprida que repete outra sai; a curta e nova fica.
  const echo = addSermonPart(at('volta'), 'Eles admitiram, diante dele, que Deus estava mesmo com aquela família de Gerar. A mesa foi posta.', verse.text);
  assert.deepEqual(echo.paragraphs.slice(1), ['A mesa foi posta.']);
  // Explicar o versículo não é recontá-lo, e citar um pedaço dele no fim é o que se pediu: as duas ficam.
  const love = 'Porque Deus amou o mundo de tal maneira que deu o seu Filho unigênito, para que todo aquele que nele crê não pereça, mas tenha a vida eterna.';
  const loved = { opening: [`Está escrito assim: “${love}”`], truth: [] };
  assert.match(addSermonPart(at('verdade'), 'Deus viu o mundo do jeito que o mundo é e deu o Filho.', love, loved).paragraphs.at(-1), /^Deus viu o mundo/);
  const ending = { ...at('voltar'), paragraphs: ['Começo.', ...loved.opening] };
  assert.match(addSermonPart(ending, 'A Bíblia diz que a vida eterna é de "todo aquele que nele crê".', love, loved).paragraphs.at(-1), /^A Bíblia diz que a vida eterna/);
  assert.throws(() => addSermonPart(ending, 'Todo aquele que nele crê tem a vida eterna e não perece.', love, loved), /não devolveu/);
  // "O texto diz que" e "Na cena," saem do começo da frase, a não ser que ela continue falando do texto.
  const clean = (text) => addSermonPart(at('volta'), text, verse.text).paragraphs[1];
  assert.equal(clean('O texto diz que ele voltou ao vale. O versículo mostra que houve briga, mas não conta o motivo.'), 'Ele voltou ao vale. O versículo mostra que houve briga, mas não conta o motivo.');
  assert.equal(clean('Esse versículo mostra que o sagrado pede respeito e não deve virar piada.'), 'O sagrado pede respeito e não deve virar piada.');
  assert.equal(clean('Na cena, aquele homem solta o papel. “e assim foi.”'), 'Aquele homem solta o papel. “e assim foi.”');
  // Nome que o pedido dá ao versículo lido junto: sai do começo, e o "mas" que liga as frases fica.
  assert.equal(clean('O trecho lido junto mostra que o Filho não veio para acusar as pessoas.'), 'O Filho não veio para acusar as pessoas.');
  assert.equal(clean('Muita gente acha o contrário. Mas o versículo de antes diz que ele voltou ao vale.'), 'Muita gente acha o contrário. Mas ele voltou ao vale.');
  assert.equal(clean('A passagem seguinte também lembra que Deus cuida dele. A mesa foi posta.'), 'Deus cuida dele. A mesa foi posta.');
  // Erro de português que o modelo repete.
  assert.equal(clean('Você já viveu algo parecida em casa?'), 'Você já viveu algo parecido em casa?');
  // Resposta que só repete não conta como passo.
  assert.throws(() => addSermonPart(at('volta'), 'Os homens de Gerar admitiram diante dele que Deus estava com aquela família.', verse.text), /não devolveu o texto desta parte/);
  assert.throws(() => addSermonPart(at('volta'), '  ', verse.text), /não devolveu/);
});

/** Bíblia de mentira: acha só a passagem dada. */
const findIn = (reference, text) => async (line) => (line.includes(reference) ? [{ reference, text }] : []);

/** IA de mentira: plano no primeiro pedido e um texto por passo nos outros. Sem modelo melhor para o texto inteiro. */
const fakeAi = (calls, words = 180) => async (sermon) => {
  assert.ok(isValidSermonRequest(sermon), JSON.stringify(sermon).slice(0, 300));
  if (sermon.until) throw new Error('Não foi possível gerar o estudo.');
  calls.push(sermon);
  if (sermon.check) return { study: 'QUEM: Isaque, filho de Abraão.\nVERDADE: Os poços foram cavados.\nABERTURA: Outra abertura.' };
  if (sermon.part === 0) return { study: planText };
  return { study: `${paragraph(`p${sermon.part}`, words)}${sermon.part === sermonParts(sermon.minutes) && sermon.kind === 'celula' ? '\n\nPARA CONVERSAR\n1. O que ele fez?\n2. E você?' : ''}` };
};

test('escrita sem modelo melhor: o plano e um pedido por passo, com o tamanho corrigido no caminho', async () => {
  const calls = [];
  const seen = [];
  const done = await writeSermon({
    draft: createDraft({ kind: 'celula', minutes: 10 }), request: fakeAi(calls, 100), verseText: verse.text, reference: verse.reference,
    verses: chapter26, book: 'Quem escreveu: Moisés.', lookup: findIn('Gênesis 26:22', 'Ele cavou outro poço.'),
    onPart: (draft) => seen.push([draft.planned, draft.done, Boolean(draft.whole)]),
  });
  assert.deepEqual(calls.map(({ part }) => part), [0, 0, 1, 2, 3, 4, 5]);
  // O segundo pedido confere o plano: só as linhas da Bíblia, com o texto real da passagem citada.
  assert.equal(calls[1].check, true);
  assert.equal(calls[1].quotes, 'Gênesis 26:22: “Ele cavou outro poço.”');
  assert.deepEqual(Object.keys(calls[1]).filter((key) => PLAN_FIELDS.includes(key)).sort(), CHECKED_FIELDS.filter((field) => plan[field]).sort());
  // A tela sabe quando a tentativa do texto inteiro começa e quando ela não deu certo.
  assert.deepEqual(seen, [[true, 0, false], [true, 0, true], [true, 0, false], ...[1, 2, 3, 4, 5].map((step) => [true, step, false])]);
  // O que o app sabe do livro vai só com o plano e a conferência.
  assert.deepEqual(calls[0], { kind: 'celula', minutes: 10, book: 'Quem escreveu: Moisés.', part: 0 });
  assert.deepEqual(calls.map(({ book }) => Boolean(book)), [true, true, false, false, false, false, false]);
  // Depois da abertura, o app já disse quem fala, como voltou da conferência, e leu o versículo, o antes e o depois.
  assert.ok(!('previous' in calls[2]));
  assert.deepEqual(calls[3].previous.split('\n\n'), [paragraph('p1', 100), 'Isaque, filho de Abraão. Pouco antes, está escrito: “Isaque saiu dali e acampou no vale.”', `E então vem o nosso versículo: “${verse.text}”`]);
  assert.match(calls[4].previous, /: “Nada novo presta\.” [^“]* em Gênesis 26:22: “Ele cavou outro poço\.”$/);
  // A conferência não mexe nas cenas de hoje, e a mensagem só muda se não piorar: esta voltou ao pé da letra.
  for (const sermon of calls.slice(2)) assert.deepEqual([sermon.opening, sermon.truth, sermon.mistake], [plan.opening, plan.truth, 'Então nada novo presta.']);
  // O que é só do app (quem fala, os versículos em volta, a passagem) não vai com os passos.
  assert.ok(!calls.slice(2).some((sermon) => 'who' in sermon || 'before' in sermon || 'after' in sermon || 'proof' in sermon));
  // O texto real da passagem vai só com o passo que a conta (de 15 minutos em diante).
  assert.ok(!calls.slice(2).some(({ quotes }) => quotes));
  const longer = [];
  await writeSermon({
    draft: createDraft({ kind: 'ensino', minutes: 15 }),
    request: async (value) => (value.part === 0 ? (longer.push(value), { study: `${planText}\nPASSAGEM: Lucas 15:20, o pai corre.` }) : fakeAi(longer)(value)),
    lookup: findIn('Lucas 15:20', 'Ele correu.'),
  });
  assert.deepEqual(longer.slice(2).filter(({ quotes }) => quotes).map(({ part }) => stepsFor(15)[part - 1].id), ['passagem']);
  // Os passos saíram curtos: os seguintes pedem mais, sem que o último herde tudo.
  assert.deepEqual([calls[2].words, calls[3].words, calls[6].words], [130, 310, 160]);
  assert.equal(done.written, 500);
  assert.deepEqual([done.title, done.truth, done.questions.length], [plan.title, plan.truth, 3]);
  // Célula: a primeira pergunta é do app, sempre com resposta; as da IA vêm depois.
  assert.equal(done.questions[0], 'O que mais chamou a sua atenção neste versículo?');
  assert.equal(done.questions[1], 'O que ele fez?');
  assert.equal(done.paragraphs.filter((text) => text.includes(verse.text)).length, 1);
  // Tudo o que o app manda passa na conferência do servidor.
  assert.ok(calls.every(isValidSermonRequest));
});

test('escrita com um modelo melhor: o plano, a conferência e o texto inteiro num pedido só', async () => {
  /** IA de mentira que escreve tudo de uma vez; `give` escolhe que trechos voltam. */
  const wholeAi = (calls, give = () => true) => async (sermon) => {
    if (!sermon.until) return fakeAi(calls)(sermon);
    assert.ok(isValidSermonRequest(sermon), JSON.stringify(sermon).slice(0, 300));
    calls.push(sermon);
    const parts = sermon.sizes.map((words, index) => [sermon.part + index, words]).filter(([part]) => give(part, calls));
    return { study: parts.map(([part, words]) => `[${part}]\n${paragraph(`t${part}`, words)}`).join('\n\n') };
  };
  const options = { verseText: verse.text, reference: verse.reference, verses: chapter26, lookup: findIn('Gênesis 26:22', 'Ele cavou outro poço.') };
  const calls = [];
  const seen = [];
  const done = await writeSermon({ ...options, draft: createDraft({ kind: 'jovens', minutes: 10 }), request: wholeAi(calls), onPart: (draft) => seen.push([draft.done, Boolean(draft.whole)]) });
  assert.deepEqual(calls.map(({ part, until }) => [part, until]), [[0, undefined], [0, undefined], [1, 5]]);
  assert.deepEqual(seen, [[0, false], [0, true], [5, false]]);
  assert.ok(!('whole' in done));
  // O pedido leva o que o app lê em cada ponto, e o texto pronto tem isso no lugar, uma vez só.
  const [{ readyOpening, readyTruth, sizes }] = calls.slice(-1);
  assert.match(readyOpening, /Pouco antes, está escrito: “Isaque saiu dali[\s\S]*E então vem o nosso versículo: “Isaque cavou/);
  assert.match(readyTruth, /^[^“]+: “Nada novo presta\.” [^“]* em Gênesis 26:22/);
  const at = (text) => done.paragraphs.findIndex((own) => own.includes(text));
  assert.deepEqual([at('palavrat1x0'), at('Pouco antes, está escrito'), at('palavrat2x0'), at('“Nada novo presta'), at('palavrat3x0')], [0, 1, 3, 4, 5]);
  assert.equal(done.paragraphs.filter((text) => text.includes(verse.text)).length, 1);
  // Com o que o app diz, a soma dá o tempo escolhido.
  assert.ok(Math.abs(countWords(draftText(done)) - sermonWords(10)) <= 40, String(countWords(draftText(done))));
  assert.equal(sizes.length, 5);

  // Comprida: dois ou três pedidos, e do segundo em diante vai o que já foi dito.
  const long = [];
  const longer = await writeSermon({ ...options, draft: createDraft({ kind: 'domingo', minutes: 30 }), request: wholeAi(long) });
  assert.deepEqual(long.slice(2).map(({ part, until }) => [part, until]), [[1, 3], [4, 6], [7, 9]]);
  assert.deepEqual(long.slice(2).map(({ previous, readyOpening: opening }) => [Boolean(previous), Boolean(opening)]), [[false, true], [true, false], [true, false]]);
  assert.equal(longer.done, 9);

  // O texto veio cortado: o que chegou vale, e o resto segue passo a passo.
  const cut = [];
  assert.equal((await writeSermon({ ...options, draft: createDraft({ kind: 'jovens', minutes: 10 }), request: wholeAi(cut, (part) => part <= 3) })).done, 5);
  assert.deepEqual(cut.slice(2).map(({ part, until }) => [part, until]), [[1, 5], [4, undefined], [5, undefined]]);
  // Veio sem os números, ou faltou o começo: nada se aproveita, e a pregação sai passo a passo.
  for (const give of [() => false, (part) => part > 1]) {
    const lost = [];
    assert.equal((await writeSermon({ ...options, draft: createDraft({ kind: 'jovens', minutes: 5 }), request: wholeAi(lost, give) })).done, 4);
    assert.deepEqual(lost.slice(2).map(({ part, until }) => [part, until]), [[1, 4], [1, undefined], [2, undefined], [3, undefined], [4, undefined]]);
  }

  // Parou no meio e a pessoa pediu de novo: tenta de uma vez só o que falta.
  const again = [];
  const kept = { ...createDraft({ kind: 'jovens', minutes: 10 }), ...plan, planned: true, done: 2, written: 300, whole: true, paragraphs: ['Começo.'] };
  assert.equal((await writeSermon({ ...options, draft: kept, request: wholeAi(again) })).done, 5);
  assert.deepEqual(again.map(({ part, until, readyOpening: opening }) => [part, until, opening]), [[3, 5, undefined]]);

  // Cancelada durante o texto inteiro: para, sem pedir passo nenhum.
  const abort = Object.assign(new Error('x'), { name: 'AbortError' });
  const stopped = [];
  await assert.rejects(writeSermon({
    ...options, draft: createDraft({ kind: 'jovens', minutes: 10 }),
    request: async (sermon) => { stopped.push(sermon.part); if (sermon.until) throw abort; return fakeAi([])(sermon); },
  }), /x/);
  assert.deepEqual(stopped, [0, 0, 1]);
});

/** Uma pregação que conversa, com frase comprida, frase curta, pergunta e resposta: nada nela precisa de conserto. */
const TALK = [
  'Um homem está sentado no sofá, com a sala escura e o celular virado para baixo. Ele mandou uma mensagem para o irmão faz três dias, pedindo desculpa, e até agora nada. Você já ficou assim, esperando alguém dizer se ainda gosta de você? A Bíblia conta uma conversa que também aconteceu de noite. Está em João, capítulo 3, versículo 16.',
  'O que é que se faz quando a gente ama alguém? A gente dá. Dá tempo, dá o último pedaço, dá a coberta e passa frio. Deus viu o mundo do jeito que ele é e deu o que tinha de mais precioso, o próprio Filho. Não esperou o mundo melhorar para depois amar. Ele não manda recado de longe, ele vem.',
  'Isso mexe com duas coisas da nossa vida. A primeira é quando alguém faz uma coisa boa por você e você já fica pensando em como devolver, porque a gente aprendeu desde cedo que nada é de graça. A segunda é aquela hora, de noite, em que você lembra de uma coisa que fez e pensa: primeiro eu me arrumo, depois eu procuro Deus. Mas quem é que se arruma primeiro para depois ir ao médico? A gente vai do jeito que está. Pode ser que essa sensação ainda demore a ir embora.',
  'E o homem do sofá? O irmão ainda não respondeu. Mas ele vira o celular, abre a Bíblia que ganhou faz tempo e lê essa frase de novo, bem devagar. "Todo aquele que nele crê." Você cabe nesse "todo aquele". Se você quiser, fale com Jesus aí, em silêncio, com as suas palavras.',
];

test('texto que já soa falado passa inteiro pelo app: nenhuma frase boa se perde', () => {
  const verseText = 'Porque Deus amou o mundo de tal maneira que deu o seu Filho unigênito, para que todo aquele que nele crê não pereça, mas tenha a vida eterna.';
  const spoken = { opening: [`Está escrito assim: “${verseText}”`], truth: [] };
  assert.deepEqual(speechFaults(TALK.join('\n'), { questions: 3 }), []);
  let draft = { ...createDraft({ kind: 'evangelistico', minutes: 5 }), planned: true, truth: 'O amor de Deus veio antes de a gente pedir.' };
  for (const [index, paragraphText] of TALK.entries()) {
    draft = addSermonPart(draft, paragraphText, verseText, spoken);
    assert.equal(draft.paragraphs.at(index === 0 ? -2 : -1), paragraphText);
  }
});

test('no fim, a verdade pode voltar, e um pedaço do versículo pode ser dito de novo', () => {
  const ends = (kind, minutes, truth, paragraphs) => ({ ...createDraft({ kind, minutes }), planned: true, done: sermonParts(minutes) - 1, truth, paragraphs });
  const last = (draft, answer, verseText = '') => addSermonPart(draft, answer, verseText, { opening: [`Está escrito assim: “${verseText}”`], truth: [] }).paragraphs.at(-1);
  // Salmo 23:4 já foi lembrado no meio, e a oração volta a ele: sem a frase, "ela diz de novo" não teria o que dizer.
  const psalm = 'Ainda que eu ande pelo vale da sombra da morte, não temerei mal algum, pois tu estás comigo. A tua vara e o teu cajado, eles me consolam.';
  const night = 'Ela encosta a cabeça na parede e diz baixinho uma frase só. “Tu estás comigo.” Ela diz de novo, mais devagar.';
  const prayer = ends('oracao', 5, 'Deus anda junto de quem atravessa o escuro.', ['Tu estás comigo. O escuro não afasta Deus.']);
  assert.equal(last(prayer, night, psalm), night);
  const third = { ...prayer, paragraphs: [...prayer.paragraphs, 'Tu estás comigo. O corredor continua vazio.'] };
  assert.equal(last(third, 'Ela encosta a cabeça na parede. “Tu estás comigo.” O relógio anda.', psalm), 'Ela encosta a cabeça na parede. O relógio anda.');
  // Pela terceira vez, só fica se a frase seguinte depende dela.
  assert.equal(last(third, night, psalm), night);
  // Frase bem curta dita duas vezes é jeito de falar; a comprida, repetida, sai.
  assert.equal(last(ends('jovens', 5, '', ['Não ficou menor. A risada dos outros não muda o preço.']), 'Riram. Não ficou menor. A risada dos outros não muda o preço.'), 'Riram. Não ficou menor.');
  // A verdade volta uma vez para fechar. As crianças repetem junto.
  const truth = 'Deus procura com amor quem está longe.';
  const said = ['Deus procura com amor quem está longe. Ele sai no frio.'];
  assert.equal(last(ends('domingo', 5, truth, said), 'Leve isto para casa. Deus procura com amor quem está longe. Guarde bem: Deus procura com amor quem está longe.'), 'Leve isto para casa. Deus procura com amor quem está longe.');
  const kids = 'Vamos repetir juntos? Deus procura com amor quem está longe! Mais uma vez: Deus procura com amor quem está longe!';
  assert.equal(last(ends('criancas', 5, truth, said), kids), kids);
});

test('a frase que repete fica quando a seguinte depende dela: "ele" sempre tem dono', () => {
  const truth = 'Mesmo no trecho mais escuro, a companhia de Deus sustenta os seus.';
  const at = (paragraphs) => ({ ...createDraft({ kind: 'oracao', minutes: 10 }), planned: true, done: 2, truth, paragraphs });
  const said = 'É assim que a gente aprende que, mesmo no trecho mais escuro, a companhia de Deus sustenta os seus.';
  const night = (next) => `A gente fica olhando para o teto, imaginando mil problemas. Mas, mesmo nesse trecho escuro da noite, a companhia de Deus sustenta você. ${next}`;
  const add = (text, before = [said]) => addSermonPart(at(before), text).paragraphs.at(-1);
  // Uma pregação do Salmo 23 saiu com "...imaginando mil problemas. Ele continua acordado ao seu lado".
  for (const next of ['Ele continua acordado ao seu lado.', 'Com ele, ninguém atravessa a noite sem companhia.', 'Isso muda o jeito de esperar a manhã.', 'E ele não dorme.', 'Nele a gente descansa.']) assert.equal(add(night(next)), night(next), next);
  // Quando a seguinte anda sozinha, a repetição sai, como antes.
  for (const next of ['O dia ainda vai nascer.', 'Você pode orar ali mesmo.']) assert.equal(add(night(next)), `A gente fica olhando para o teto, imaginando mil problemas. ${next}`, next);
  // Nem assim a verdade passa de três vezes.
  const often = [said, 'Mesmo nesse trecho mais escuro, a companhia de Deus sustenta você.', 'A companhia de Deus sustenta os seus, mesmo no trecho mais escuro da vida.'];
  assert.doesNotMatch(add(night('Ele continua acordado ao seu lado.'), often), /a companhia de Deus/);
  // O que promete que a dor passa nunca fica, mesmo com a seguinte pendurada.
  assert.doesNotMatch(add('O rádio está ligado. O medo vai embora quando você ora. Ele perde a força.'), /vai embora/);
});

test('palavras do versículo soltas numa frase ganham aspas; na oração, são de quem ora', () => {
  const psalm = 'Ainda que eu ande pelo vale da sombra da morte, não temerei mal algum, pois tu estás comigo. A tua vara e o teu cajado, eles me consolam.';
  const end = { ...createDraft({ kind: 'oracao', minutes: 5 }), planned: true, done: 3, paragraphs: ['Começo.'] };
  const text = 'No silêncio, ela descansa sabendo que não temerei mal algum, pois tu estás comigo, e isso devolve a firmeza aos passos. Senhor, que a tua vara e o teu cajado sustentem os nossos passos. Amém.';
  const wanted = ['No silêncio, ela descansa sabendo que “não temerei mal algum, pois tu estás comigo”, e isso devolve a firmeza aos passos.', 'Senhor, que a tua vara e o teu cajado sustentem os nossos passos. Amém.'];
  assert.deepEqual(addSermonPart(end, text, psalm).paragraphs.slice(1), wanted);
  // A guardada também, sem gerar outra, e sem pôr aspas no que já tem.
  const saved = createStudy({ target: { bookId: 'PSA', bookName: 'Salmos', chapter: 23, verse: { number: 4, text: psalm } }, study: `Vamos ler agora: Salmos, capítulo 23, versículo 4.\n\nEstá escrito assim: “${psalm}”\n\n${text}`, sermon: { kind: 'oracao', minutes: 5, title: 'T', truth: 'V.' } });
  assert.deepEqual(readSermon(saved).paragraphs, ['Vamos ler agora: Salmo 23, versículo 4.', `Está escrito assim: “${psalm}”`, ...wanted]);
  // Poucas palavras iguais são coincidência.
  assert.equal(addSermonPart(end, 'A gente anda pelo vale da sombra e nem percebe. Ela diz baixinho que não temerei mal algum.', psalm).paragraphs.at(-1), 'A gente anda pelo vale da sombra e nem percebe. Ela diz baixinho que não temerei mal algum.');
});

test('pregação guardada: a ponte antiga dá lugar à de agora, e o que escapou do pedido sai, sem gerar outra', () => {
  const open = (paragraph, chapter = 121, number = 1) => readSermon(createStudy({
    target: { bookId: 'PSA', bookName: 'Salmos', chapter, verse: { number, text: 'Levantarei os meus olhos para os montes.' } },
    study: `Começo.\n\n${paragraph}\n\nFim.`, sermon: { kind: 'domingo', minutes: 10, title: 'T', truth: 'V.' },
  })).paragraphs.slice(1, -1);
  const old = [
    ['Daí a gente pode tirar uma conclusão apressada', 'Mas olhe o que também está escrito'], ['Alguém poderia concluir', 'Mas a Bíblia também diz,'],
    ['É fácil ouvir isso e pensar', 'Só que a Bíblia também diz,'], ['Aqui cabe um cuidado. Alguém poderia concluir', 'Mas a Bíblia também diz,'],
  ];
  // A mesma que sairia se ela fosse gerada agora. O engano e a passagem ficam como estavam, menos o "Então" que a ponte antiga pedia.
  const now = 'Mesmo sabendo disso, às vezes a gente pensa: “É fácil.” Só que a Bíblia também diz, no Salmo 146:3: “Não confiem em príncipes.”';
  for (const [lead, turn] of old) for (const thought of ['Então é fácil.', 'É fácil.']) assert.deepEqual(open(`${lead}: “${thought}” ${turn} no Salmo 146:3: “Não confiem em príncipes.”`), [now], lead);
  for (let number = 1; number < 9; number += 1) {
    const { lead, turn } = mistakeLead(`Salmos 119:${number}`, 'domingo');
    assert.deepEqual(open(`${old[1][0]}: “É fácil.” ${old[1][1]} em João 3:18: “Quem nele crê.”`, 119, number), [`${lead}: “É fácil.” ${turn} em João 3:18: “Quem nele crê.”`]);
  }
  for (const same of [now, 'Alguém poderia concluir que não. A vida segue.', 'Talvez alguém esteja pensando agora: “Então é fácil.” Mas a Bíblia também diz, em João 3:18: “Quem nele crê.”']) assert.deepEqual(open(same), [same]);
  // "Poucas palavras do versículo" era do pedido.
  assert.deepEqual(open('No meio do silêncio da casa, ela se lembra de poucas palavras que já leu antes: “De onde vem?”.'), ['No meio do silêncio da casa, ela se lembra do versículo: “De onde vem?”.']);
  assert.deepEqual(open('Ele tenta lembrar poucas palavras do versículo: “De onde vem?”.'), ['Ele tenta lembrar do versículo: “De onde vem?”.']);
  assert.deepEqual(open('Ela se lembra de um pedaço curto do versículo: “De onde vem?”.'), ['Ela se lembra do versículo: “De onde vem?”.']);
  assert.deepEqual(open('Quem ora com poucas palavras se lembra de poucas palavras bonitas.'), ['Quem ora com poucas palavras se lembra de poucas palavras bonitas.']);
});

test('parte que veio num bloco só: sai em parágrafos curtos, e a oração do fim fica separada', () => {
  const ideas = [
    'Pense no almoço de domingo, com todo mundo na mesa e o celular tocando. A gente costuma olhar para a tela, e a conversa passa longe. O que se perde aí? Uma história que a avó só conta uma vez.',
    'Pense na fila do mercado, quando a moça do caixa erra o troco. Dá vontade de reclamar alto, porque o dia já veio torto desde cedo. Será que ela dormiu bem? Quase ninguém pergunta, e quase ninguém imagina.',
    'Pense no ônibus cheio, voltando do trabalho, com a mochila pesando no ombro. Um senhor procura onde se segurar, e todos fingem que estão dormindo. Quem levanta primeiro? Basta um para os outros abrirem os olhos.',
    'Pense na sala de casa, de noite, com a televisão ligada para ninguém. A louça espera na pia, e a vontade é deixar tudo para amanhã. Quanto custa um bom dia dito com calma? Menos que o silêncio de uma semana.',
  ];
  const block = ideas.join(' ');
  const middle = { ...createDraft({ kind: 'domingo', minutes: 5 }), planned: true, done: 2, paragraphs: ['Começo.'] };
  const next = addSermonPart(middle, block);
  assert.equal(next.paragraphs.length, 5);
  assert.equal(next.paragraphs.slice(1).join(' '), block);
  assert.ok(next.paragraphs.slice(1).every((text) => text.startsWith('Pense ') && !text.endsWith('?')));
  assert.equal(next.written, countWords(block));
  // No fim, a pessoa que prega precisa ver onde a oração começa. No meio, alguém pode estar orando numa cena.
  const end = 'O rapaz guarda o papel na mochila. Se você quiser, diga isso a Jesus agora, em silêncio. Deus, obrigado por nos amar. Ajuda a gente a confiar. Amém.';
  assert.deepEqual(addSermonPart({ ...middle, done: 3 }, end).paragraphs.slice(1), ['O rapaz guarda o papel na mochila. Se você quiser, diga isso a Jesus agora, em silêncio.', 'Deus, obrigado por nos amar. Ajuda a gente a confiar. Amém.']);
  assert.equal(addSermonPart(middle, end).paragraphs.length, 2);
  // As que já estavam guardadas também, na tela e no texto para enviar, sem gerar outra.
  const saved = createStudy({ target: { ...target, sermon: { kind: 'domingo', minutes: 5 } }, study: `Começo.\n\n${block}\n\n${end}`, sermon: { kind: 'domingo', minutes: 5, title: 'Título', truth: 'Verdade.' } });
  const read = readSermon(saved);
  assert.equal(read.paragraphs.length, 7);
  assert.equal(read.paragraphs.join(' '), `Começo. ${block} ${end}`);
  assert.ok(formatStudyText(saved).includes('em silêncio.\n\nDeus, obrigado'));
});

test('fala picotada ou contada de longe: o app pede uma vez que seja dita de outro jeito, e só troca se melhorar', async () => {
  // O jeito que ele achou pior: um personagem contado de longe, uma ideia por frase.
  const distant = ['pátio', 'corredor', 'refeitório', 'portão'].map((place) => [
    `A garota olha para a tela no ${place}. O barulho do ${place} continua alto. A estudante guarda o aparelho no bolso da mochila azul.`,
    `Ela toca na tela do ${place} com firmeza. A jovem apaga cada palavra com tranquilidade. O ${place} segue na mesma rotina de todas as manhãs.`,
    `A conversa do ${place} termina cedo. Uma colega atravessa o ${place} com pressa.`,
  ].join(' '));
  const number = (texts) => texts.map((text, index) => `[${index + 1}]\n${text}`).join('\n\n');
  const run = async (again, options = {}) => {
    const calls = [];
    const seen = [];
    const done = await writeSermon({
      draft: createDraft({ kind: 'jovens', minutes: 5, ...options }), reference: 'João 3:16', onPart: (draft) => seen.push(Boolean(draft.tuning)),
      request: async (sermon) => {
        assert.ok(isValidSermonRequest(sermon), JSON.stringify(sermon).slice(0, 200));
        calls.push(sermon);
        if (sermon.rewrite) return { study: typeof again === 'function' ? again() : again };
        if (sermon.until) return { study: number(distant) };
        return { study: sermon.check ? 'x' : planText };
      },
    });
    return { calls, seen, text: draftText(done), done };
  };
  const better = await run(number(TALK));
  assert.deepEqual(better.calls.map((sermon) => [sermon.part, Boolean(sermon.until), Boolean(sermon.rewrite)]), [[0, false, false], [0, false, false], [1, true, false], [1, true, true]]);
  assert.match(better.text, /Um homem está sentado no sofá[\s\S]*fale com Jesus aí/);
  assert.doesNotMatch(better.text, /A garota|A jovem/);
  // A tela sabe que a fala está sendo acertada, e a pregação pronta não guarda esse aviso.
  assert.deepEqual([better.seen.filter(Boolean).length, 'tuning' in better.done], [1, false]);
  // O pedido leva só o texto e o que soou mal.
  const sermon = better.calls.at(-1);
  assert.deepEqual(Object.keys(sermon).sort(), ['faults', 'kind', 'minutes', 'part', 'rewrite', 'until']);
  assert.deepEqual(sermon.faults, ['choppy', 'same', 'distant', 'questions']);
  const prompt = buildSermonPrompt({ ...verse, sermon });
  assert.match(prompt, /não soa como alguém conversando: as frases saíram picadas[^\n]*; quase todas as frases começam igual[^\n]*; ele conta tudo de longe[^\n]*; faltam perguntas\./);
  assert.match(prompt, /Fale com quem ouve do começo ao fim[\s\S]*Faça umas três perguntas a quem ouve, espalhadas/);
  assert.match(prompt, /Não acrescente história, promessa, conselho nem passagem da Bíblia, e não tire nenhuma ideia/);
  assert.ok(prompt.endsWith(sermon.rewrite) && SPEECH_SAMPLES.every((sample) => prompt.includes(sample)));
  assert.doesNotMatch(prompt, /undefined|null|\n\n\n|PARA CONVERSAR/);
  assert.match(buildSermonPrompt({ ...verse, sermon: { ...sermon, kind: 'celula', rewrite: `${sermon.rewrite}\n\nPARA CONVERSAR\nO que ele fez?` } }), /A linha PARA CONVERSAR e as perguntas depois dela/);
  assert.match(buildSermonPrompt({ ...verse, sermon: { ...sermon, faults: ['same'] } }), /conversando: quase todas as frases começam igual, pela pessoa ou pela coisa de que falam\.\n/);

  // Dizer de onde é o próprio versículo pode (a fala refeita acima traz "João, capítulo 3, versículo 16").
  assert.match(better.text, /capítulo 3, versículo 16/);
  // Não serve: faltou trecho, encolheu, trouxe passagem nova, continuou igual ou não veio. Fica o primeiro texto.
  const kept = [
    number(TALK.slice(0, 3)), number(TALK.map((text) => text.split('. ')[0])), number(TALK).replace('Está em João, capítulo 3, versículo 16', 'Está em João, capítulo 3, versículo 16, e também em Romanos, capítulo 5'),
    number(distant), 'Não entendi.', () => { throw new Error('Não foi possível gerar o estudo.'); },
  ];
  for (const again of kept) assert.match((await run(again)).text, /A garota olha para a tela no pátio/, String(again).slice(0, 60));
  // Cancelada nessa hora: para.
  await assert.rejects(run(() => { throw Object.assign(new Error('x'), { name: 'AbortError' }); }), /x/);
});

test('mensagem em uma frase: nem o versículo ao pé da letra, nem uma ordem', () => {
  const wells = 'Isaque cavou novamente os poços de água que haviam sido cavados nos dias de Abraão, seu pai, pois os filisteus os haviam entulhado após a morte de Abraão.';
  const good = 'O que alguém nos deixou ainda pode servir.';
  // Casos reais dos testes com o Gemini.
  assert.equal(chooseTruth('A água é obtida por poços cavados, e poços antigos podem ser entulhados e depois cavados novamente.', good, wells), good);
  assert.equal(chooseTruth('Para ter água na seca, é preciso limpar a terra que jogaram dentro do poço.', good, wells), good);
  assert.equal(chooseTruth('Coisas preciosas e sagradas exigem cuidado e não devem ser banalizadas.', good, wells), good);
  // A que já é boa fica, mesmo usando a imagem do versículo.
  assert.equal(chooseTruth('O que foi entulhado ainda pode ser cavado de novo.', good, wells), 'O que foi entulhado ainda pode ser cavado de novo.');
  assert.equal(chooseTruth('', good, wells), good);
  // No empate, a que fala de Deus; num ditado avulso, que é conselho para a vida, a primeira. Garantia perde sempre.
  const god = 'Deus cuida do que entregou aos seus.';
  assert.equal(chooseTruth('Dar coisas preciosas a quem não sabe o seu valor traz apenas prejuízo.', god, 'Não deem o que é santo aos cães.', 'Mateus 7:6'), god);
  assert.equal(chooseTruth('Uma palavra calma muda o rumo de uma briga.', god, 'A resposta branda desvia o furor.', 'Provérbios 15:1'), 'Uma palavra calma muda o rumo de uma briga.');
  assert.equal(chooseTruth('O pai nunca esquece um filho.', 'Deus garante o futuro de cada um.', wells), 'O pai nunca esquece um filho.');
  // João 3:16 põe uma condição ("todo aquele que nele crê"): "ninguém" e "todos" prometem demais.
  const love = 'Porque Deus amou o mundo de tal maneira que deu o seu Filho unigênito, para que todo aquele que nele crê não pereça, mas tenha a vida eterna.';
  const everyone = 'Ninguém está desamparado, porque Deus assumiu o maior custo possível para resgatar da destruição quem confiar nele.';
  assert.equal(chooseTruth(everyone, 'O amor de Deus chega antes de a gente merecer.', love), 'O amor de Deus chega antes de a gente merecer.');
  assert.equal(chooseTruth('O amor de verdade custa caro para quem ama.', everyone, love), 'O amor de verdade custa caro para quem ama.');
  // Sem condição no versículo, pode.
  assert.equal(chooseTruth('Deus olha para todos.', good, wells), 'Deus olha para todos.');
  // Entre duas boas, a que cabe na memória.
  assert.equal(chooseTruth('Deus trata o que é sagrado como algo de valor real e não obriga ninguém a receber o que escolhe desprezar.', 'O que vem de Deus vale mesmo quando alguém ri.', 'Não deem o que é santo aos cães.'), 'O que vem de Deus vale mesmo quando alguém ri.');
  // Título que promete dá lugar ao assunto, a não ser que a palavra seja do versículo.
  assert.equal(safeTitle('Paz e um futuro garantido', 'Os planos de Deus.', 'esperança e um futuro'), 'Os planos de Deus');
  assert.equal(safeTitle('Paz e um futuro garantido', '', 'esperança'), '');
  assert.equal(safeTitle('A garantia da herança', 'O Espírito', 'ele é a garantia da nossa herança'), 'A garantia da herança');
  assert.equal(safeTitle('Os poços do pai', 'x'), 'Os poços do pai');
  assert.equal(chooseTruth(good, '', wells), good);
});

test('universal: cada tipo de versículo recebe o pedido que serve para ele', () => {
  const at = (reference, context, id, extra = {}) => buildSermonPrompt({
    reference, text: 'T.', context, sermon: { kind: 'domingo', minutes: 10, ...(id ? { part: stepsFor(10).findIndex((step) => step.id === id) + 1, words: 130, previous: 'x', ...plan, ...extra } : { part: 0 }) },
  });
  // No meio do capítulo há antes e depois; o primeiro versículo não tem antes, e o último não tem depois.
  assert.deepEqual(versesAround([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 'Mateus 7:7'), { before: [2, 3, 4, 5, 6], after: [8, 9, 10] });
  assert.deepEqual(versesAround([1, 2, 3], 'Gênesis 1:1'), { before: [], after: [2, 3] });
  assert.deepEqual(versesAround([4, 5, 6], 'Salmos 23:6'), { before: [4, 5], after: [] });
  // O versículo que compara gente com bicho leva um cuidado: a comparação é com a atitude. Só quando é o caso.
  const careOf = (text, id = 'verdade') => /a comparação é com o que a pessoa faz: diga isso uma vez, na explicação, e não chame ninguém pelo nome do bicho/.test(buildSermonPrompt({ reference: 'R', text, sermon: { kind: 'jovens', minutes: 10, part: stepsFor(10).findIndex((step) => step.id === id) + 1, words: 130, previous: 'x', ...plan } }));
  for (const text of ['Não deem o que é santo aos cães.', 'Raça de víboras!', 'Vão e digam àquela raposa.', 'Não sejam como a mula.', 'Ele separa as ovelhas dos bodes.', 'Raça de viboras!', 'Não é bom dar o pão dos filhos aos cachorrinhos.']) assert.ok(careOf(text), text);
  for (const text of ['Tome um bode para a oferta.', 'Ele selou o jumento e partiu.', 'O SENHOR é o meu pastor.', 'As águias voam.', 'Quem cobra juros.']) assert.ok(!careOf(text), text);
  assert.ok(!careOf('Raça de víboras!', 'volta'));
  // Sem o trecho, não há o que escolher.
  assert.equal(versesAround([], 'Salmos 23:6'), null);
  assert.doesNotMatch(at('Salmos 23:6'), /\n(?:ANTES|DEPOIS):/);
  const first = at('Gênesis 1:1', '2 a\n3 b');
  assert.ok(!/\nANTES:/.test(first) && /\nDEPOIS: só o número de um versículo, ou de dois seguidos, entre 2 e 3:/.test(first));
  // A escolha é só entre os mais próximos, mesmo com o plano lendo mais do capítulo.
  assert.match(at('João 3:16', Array.from({ length: 20 }, (_, index) => `${index + 1} x`).join('\n')), /ANTES:[^\n]*entre 11 e 15:[^\n]*se entenda sozinho[^\n]*\nDEPOIS:[^\n]*entre 17 e 19:/);
  // Provérbios 10 a 29 são ditados avulsos; o começo e o fim do livro são discursos e poemas.
  assert.deepEqual(['Provérbios 15:1', 'Provérbios 29:18', 'Provérbios 3:5', 'Provérbios 31:10', 'Eclesiastes 3:1'].map(isLoneSaying), [true, true, false, false, false]);
  // Num ditado, ninguém fala com ninguém: não se pede quem fala, nem o antes e o depois, nem "naquele tempo".
  const saying = at('Provérbios 15:1', '14 a\n16 b');
  assert.doesNotMatch(saying, /\n(?:QUEM|ANTES|DEPOIS):|naquele tempo/);
  assert.match(saying, /A linha ENGANO vai ser lida em voz alta/);
  assert.match(at('Provérbios 3:5', '4 a\n6 b'), /\nANTES: escreva só "4"/);
  // O que o app sabe do livro, para todos os 66, cabe no pedido.
  const intros = readBookIntros(JSON.parse(read('data/introducoes.json')));
  assert.equal(intros.size, 66);
  for (const [id, intro] of intros) {
    const facts = introFacts(intro, 1);
    assert.ok(facts.length > 20 && facts.length <= SERMON_LIMITS.book && !/undefined|null/.test(facts), id);
    // Numa história, quem fala é gente dela: o autor do livro só atrapalhava ("um discípulo escreve", em João 3:16).
    assert.equal(/Quem escreveu:/.test(facts), !['lei', 'historia', 'evangelhos', 'historiaIgreja'].includes(intro.grupo), id);
  }
  // A situação de quem escreve: Paulo preso, em Filipenses.
  assert.match(introFacts(intros.get('PHP'), 4), /\nQuando e de onde:[^\n]*da prisão/);
  assert.equal(introFacts(intros.get('MAT'), 7), 'Esta parte do livro (capítulos 5 a 7): O Sermão do Monte');
  // Livro de um capítulo só: sem a parte, que é de versículos.
  assert.doesNotMatch(introFacts(intros.get('JUD'), 1), /Esta parte do livro/);
  assert.equal(introFacts(undefined, 1), '');
  // O plano lê mais do capítulo, até o limite de caracteres; se passar, saem os versículos mais distantes.
  const chapter = Array.from({ length: 40 }, (_, index) => ({ number: index + 1, text: 'x'.repeat(100) }));
  assert.deepEqual([planPassage(chapter, 16, 6000)[0].number, planPassage(chapter, 16, 6000).at(-1).number], [1, 21]);
  assert.deepEqual([planPassage(chapter, 30, 6000)[0].number, planPassage(chapter, 30, 6000).at(-1).number], [15, 35]);
  const tight = planPassage(chapter, 30, 700);
  assert.ok(tight.some(({ number }) => number === 30) && tight.length === 6 && tight.map(({ number, text }) => `${number} ${text}`).join('\n').length <= 700);
  assert.deepEqual(planPassage(chapter, 99, 6000), []);
  // Promessa feita a todo o que crê pode ser dita; na dúvida, ou feita a outros, não.
  assert.deepEqual(['A todos', '“a todos”.', 'A outros', 'Não', undefined].map(promisesToAll), [true, true, false, false, false]);
  assert.match(at('João 3:16', '15 a\n17 b', 'voltar', { promise: 'A todos' }), /promete a todo o que crê pode ser dito/);
  assert.doesNotMatch(at('Jeremias 29:11', '10 a\n12 b', 'voltar', { promise: 'A outros' }), /pode ser dito/);
});

test('conferência do plano: o pedido, a passagem que não existe e a falha', async () => {
  const lines = Object.fromEntries(CHECKED_FIELDS.filter((field) => plan[field]).map((field) => [field, plan[field]]));
  const sermon = { kind: 'celula', minutes: 10, part: 0, check: true, ...lines, quotes: 'Gênesis 26:22: “Ele cavou outro poço.”' };
  const prompt = buildSermonPrompt({ ...verse, sermon });
  assert.match(prompt, /Texto das passagens citadas:\nGênesis 26:22: “Ele cavou outro poço\.”/);
  assert.match(prompt, /O plano:\nQUEM: Isaque voltou[^\n]*\nANTES: 17\nDEPOIS: Gênesis 26:19 e 20\nPROMESSA:/);
  // O antes e o depois são lidos sem explicação: precisam se entender sozinhos. Uma pergunta só para os dois.
  assert.equal(prompt.match(/ANTES e DEPOIS: esses versículos vão ser lidos em voz alta, sem explicação/g).length, 1);
  assert.match(prompt, /CONVITE nasce deste versículo, leva a Deus e não promete resultado\? Seguido ao pé da letra, ele contraria outro lugar da Bíblia\?/);
  assert.match(prompt, /VERDADE contraria[^\n]*Se o versículo põe uma condição, como crer, ela não pode falar de todo mundo/);
  // O engano precisa ser engano, e a passagem precisa responder a ele sem ajuda.
  assert.match(prompt, /ENGANO é mesmo errado pela Bíblia[^\n]*Se é verdade, ou meia verdade, escreva outro/);
  assert.match(prompt, /PROVA, lida logo depois do ENGANO[^\n]*se não aparece ali, a passagem não existe/);
  assert.match(prompt, /VERDADE contraria o que a Bíblia ensina em outro lugar[^\n]*Só nesses casos, escreva outra/);
  assert.match(prompt, /Se o trecho diz o nome de quem ouve, use o nome/);
  assert.match(prompt, /PROMESSA só é "a todos" quando o versículo fala de todo o que crê/);
  assert.match(prompt, /TÍTULO promete ou garante alguma coisa a quem ouve/);
  // Só as perguntas das linhas que existem, e nada das cenas de hoje.
  assert.doesNotMatch(prompt, /ABERTURA:|PASSAGEM|undefined|null/);
  assert.ok(isValidSermonRequest(sermon));
  for (const bad of [{ ...sermon, check: 'sim' }, { ...sermon, part: 1, words: 90 }, { kind: 'celula', minutes: 10, part: 0, check: true }, { ...sermon, quotes: 'x'.repeat(SERMON_LIMITS.quotes + 1) }]) assert.equal(isValidSermonRequest(bad), false);

  // Passagem que o app não acha na Bíblia: sai a citação, e o resto da linha fica.
  const calls = [];
  const same = async (value) => { calls.push(value); return value.check ? { study: 'nada' } : fakeAi([])(value); };
  // Sem a passagem, o engano não é dito nem lembrado aos passos.
  const missing = await writeSermon({ draft: createDraft({ kind: 'jovens', minutes: 10 }), request: same });
  assert.ok(!MISTAKE_LEADS.some(({ lead }) => missing.paragraphs.join(' ').includes(lead)) && !calls.some((value) => value.part > 0 && 'mistake' in value));
  assert.ok(!calls.some(({ quotes }) => quotes));
  // A referência por extenso também é achada, e a frase com uma que não existe sai.
  const cited = [];
  const wide = await writeSermon({
    draft: createDraft({ kind: 'jovens', minutes: 5 }), verseText: verse.text, reference: verse.reference,
    request: async (value) => {
      cited.push(value);
      return value.part === 0 ? { study: planText.replace('QUEM: Isaque', 'QUEM: Em Rute 99:1, alguém fala. Isaque').replace('PROVA: Gênesis 26:22', 'PROVA: Números, capítulo 21, versículo 9') } : fakeAi([])(value);
    },
    lookup: findIn('Números 21:9', 'Ele vivia.'),
  });
  assert.equal(cited[1].quotes, 'Números 21:9: “Ele vivia.”');
  assert.match(wide.paragraphs.join('\n'), /\nIsaque voltou ao vale onde o pai tinha vivido\. Está escrito[\s\S]*: “Nada novo presta\.” [^“]* em Números 21:9: “Ele vivia\.”/);
  // Quem fala: a frase do app vence a da IA; se é Jesus e a IA disse outra coisa, o app corrige.
  const speak = async (voice, line = 'QUEM: Um discípulo escreve.') => {
    const sent = [];
    const out = await writeSermon({
      draft: createDraft({ kind: 'jovens', minutes: 5 }), voice, verseText: verse.text, reference: verse.reference,
      request: async (value) => { sent.push(value); return value.part === 0 ? { study: value.check ? 'x' : planText.replace(/QUEM.*/, line) } : fakeAi([])(value); },
    });
    assert.ok(sent.every(isValidSermonRequest));
    return [sent, out.paragraphs[1].split(' Está escrito')[0]];
  };
  const [sent, said] = await speak({ line: 'Jesus fala com Nicodemos.', jesus: true });
  assert.deepEqual([sent[0].voice, sent[1].voice, 'who' in sent[1], 'voice' in sent[2], said], ['Jesus fala com Nicodemos.', 'Jesus fala com Nicodemos.', false, false, 'Jesus fala com Nicodemos.']);
  assert.deepEqual(await speak({ line: '', jesus: true }).then(([requests, line]) => [requests[0].book, line]), ['Quem fala aqui é Jesus.', 'Quem fala aqui é Jesus.']);
  assert.equal((await speak({ line: '', jesus: true }, 'QUEM: Jesus fala aos discípulos.'))[1], 'Jesus fala aos discípulos.');
  assert.equal((await speak({ line: '', jesus: false }))[1], 'Um discípulo escreve.');
  // A conferência troca a verdade que contraria a Bíblia; o que ela escreve ao pé da letra não vale.
  const fixing = async (line) => (await writeSermon({
    draft: createDraft({ kind: 'jovens', minutes: 5 }), verseText: verse.text, reference: verse.reference,
    request: async (value) => (value.check ? { study: `VERDADE: ${line}` } : (value.part === 0 ? { study: planText } : fakeAi([])(value))),
  })).truth;
  assert.equal(await fixing('Deus cuida do que os pais entregam aos filhos.'), 'Deus cuida do que os pais entregam aos filhos.');
  assert.equal(await fixing('Isaque cavou de novo os poços de água de Abraão.'), plan.truth);
  // A conferência falhou, ou a busca: a pregação segue com o plano como veio.
  const failing = async (value) => { if (value.check) throw new Error('Não foi possível gerar o estudo.'); return fakeAi([])(value); };
  const done = await writeSermon({ draft: createDraft({ kind: 'jovens', minutes: 10 }), request: failing, lookup: async () => { throw new Error('sem Bíblia'); } });
  assert.deepEqual([done.done, done.truth], [5, plan.truth]);
  // Cancelada na conferência: para.
  const abort = Object.assign(new Error('x'), { name: 'AbortError' });
  await assert.rejects(writeSermon({ draft: createDraft({ kind: 'jovens', minutes: 10 }), request: async (value) => { if (value.check) throw abort; return { study: planText }; } }), /x/);
});

test('erro no meio: continua do mesmo passo, sem pedir de novo; a cota por minuto espera sozinha', async () => {
  let kept = null;
  const calls = [];
  const ai = fakeAi(calls);
  const limit = new Error('Limite de uso atingido. Tente novamente mais tarde.');
  let failures = 1;
  const flaky = (error) => async (sermon) => { if (sermon.part === 3 && failures > 0) { failures -= 1; throw error; } return ai(sermon); };
  await assert.rejects(writeSermon({ draft: createDraft({ kind: 'ensino', minutes: 10 }), request: flaky(new Error('A IA demorou demais.')), onPart: (draft) => { kept = draft; } }), /demorou/);
  assert.equal(kept.done, 2);
  const done = await writeSermon({ draft: kept, request: ai });
  assert.deepEqual(calls.map(({ part }) => part), [0, 0, 1, 2, 3, 4, 5]);
  assert.equal(done.done, 5);

  // Resposta que só repete: pede o mesmo passo mais uma vez; se insistir, para com o aviso.
  let echoes = 1;
  const parrot = async (sermon) => { if (sermon.part === 2 && echoes > 0) { echoes -= 1; return { study: paragraph('p1', 180) }; } return fakeAi([])(sermon); };
  assert.equal((await writeSermon({ draft: createDraft({ kind: 'ensino', minutes: 10 }), request: parrot })).done, 5);
  echoes = 2;
  await assert.rejects(writeSermon({ draft: createDraft({ kind: 'ensino', minutes: 10 }), request: parrot }), /não devolveu o texto desta parte/);

  // Cota cheia: espera e repete o mesmo passo.
  const waits = [];
  failures = 2;
  const waited = await writeSermon({ draft: createDraft({ kind: 'ensino', minutes: 10 }), request: flaky(limit), wait: async (seconds) => { waits.push(seconds); } });
  assert.deepEqual(waits, [RATE_LIMIT_WAIT_SECONDS, RATE_LIMIT_WAIT_SECONDS]);
  assert.equal(waited.done, 5);
  // Continua cheia (cota do dia): desiste e mostra o aviso. Outro erro não espera.
  failures = 9;
  await assert.rejects(writeSermon({ draft: createDraft({ kind: 'ensino', minutes: 10 }), request: flaky(limit), wait: async () => {} }), /Limite de uso/);
  failures = 1;
  waits.length = 0;
  await assert.rejects(writeSermon({ draft: createDraft({ kind: 'ensino', minutes: 10 }), request: flaky(new Error('x')), wait: async (seconds) => { waits.push(seconds); } }), /x/);
  assert.deepEqual(waits, []);
  assert.equal(sermonErrorMessage('O estudo demorou demais. Tente novamente.'), 'A IA demorou demais. Tente novamente.');
  assert.equal(sermonErrorMessage('Não foi possível gerar o estudo.'), 'Não foi possível escrever a pregação.');
});

test('servidor local: um modelo só na pregação, quando a pessoa pede para comparar', async () => {
  const urls = [];
  const transport = async (url) => { urls.push(url.match(/models\/([^:]+):/)[1]); return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: 'Texto.' }] } }] }) }; };
  const sermon = { kind: 'jovens', minutes: 5, part: 1, words: 90 };
  const other = createGeminiGenerator({ apiKey: 'teste', transport, sermonModel: 'gemini-3.6-flash' });
  await other({ ...verse, sermon });
  // O estudo do versículo continua no modelo de sempre.
  await other(verse);
  // Nome estranho não vai para o endereço: fica a fila normal.
  await createGeminiGenerator({ apiKey: 'teste', transport, sermonModel: '../x?y' })({ ...verse, sermon });
  assert.deepEqual(urls, ['gemini-3.6-flash', 'gemini-3.5-flash-lite', SERMON_MODELS.text[0]]);
  // Falhou o modelo pedido: não troca por outro sem avisar.
  const down = createGeminiGenerator({ apiKey: 'teste', transport: async (url) => { urls.push(url); return { ok: false, status: 503 }; }, sermonModel: 'gemini-3.6-flash' });
  urls.length = 0;
  await assert.rejects(down({ ...verse, sermon }));
  assert.equal(urls.length, 1);
});

test('caminho até a IA: tela, servidor local e Firebase levam a mesma parte', async () => {
  const sermon = { kind: 'celula', minutes: 5, part: 1, words: 90 };
  const calls = [];
  await runStudy({ bookName: 'Gênesis', chapter: 26, verse: target.verse, sermon, consent: true, surrounding: [] }, async (data) => { calls.push(data); return { study: 'ok' }; });
  assert.deepEqual(calls[0].sermon, sermon);
  // Sem culto, o campo nem aparece.
  await runStudy({ bookName: 'Gênesis', chapter: 26, verse: target.verse, sermon: undefined, consent: true, surrounding: [] }, async (data) => { calls.push(data); return { study: 'ok' }; });
  assert.ok(!('sermon' in calls[1]));

  const bodies = [];
  await requestStudy({ ...verse, sermon }, async (_url, options) => { bodies.push(JSON.parse(options.body)); return { ok: true, json: async () => ({ study: 'ok' }) }; });
  assert.deepEqual(bodies[0], { ...verse, sermon });

  const received = [];
  const handler = createStudyHandler({ generateStudy: async (passage) => { received.push(passage); return 'Texto.'; } });
  const call = async (body) => (await handler({ method: 'POST', path: '/api/study', body })).status;
  assert.equal(await call({ ...verse, sermon }), 200);
  assert.deepEqual(received[0].sermon, sermon);
  assert.equal(await call({ ...verse, sermon: { kind: 'celula', minutes: 5, part: 0 } }), 200);
  // Vários passos de uma vez: um tamanho para cada um, e o que o app lê entre eles.
  const whole = { kind: 'celula', minutes: 5, part: 1, until: 4, sizes: [80, 150, 180, 80], readyOpening: 'Está escrito.', readyTruth: 'Alguém poderia concluir.' };
  assert.equal(await call({ ...verse, sermon: whole }), 200);
  assert.equal(await call({ ...verse, sermon: { kind: 'celula', minutes: 5, part: 3, until: 4, sizes: [180, 80], previous: 'x' } }), 200);
  // Refazer a fala: o texto e o que soou mal, em qualquer parte.
  assert.equal(await call({ ...verse, sermon: { kind: 'celula', minutes: 5, part: 3, until: 4, rewrite: '[3]\nTexto.', faults: ['choppy'] } }), 200);
  const wrong = [
    { ...sermon, kind: 'pessoal' }, { ...sermon, kind: 'x' }, { ...sermon, minutes: 60 }, { ...sermon, part: 2 }, { ...sermon, part: -1 },
    { ...sermon, part: 8, previous: 'x' }, { ...sermon, words: 5000 }, { ...sermon, words: '90' }, { ...sermon, extra: 1 }, { ...sermon, previous: 'x' },
    { ...sermon, book: 'Moisés' }, { kind: 'celula', minutes: 5, part: 0, book: 'x'.repeat(SERMON_LIMITS.book + 1) },
    { ...sermon, voice: 'Jesus fala.' }, { kind: 'celula', minutes: 5, part: 0, voice: 'x'.repeat(SERMON_LIMITS.voice + 1) }, { ...sermon, limit: 'x' },
    { ...whole, until: 5 }, { ...whole, until: 1, sizes: [80] }, { ...whole, sizes: [80, 150] }, { ...whole, sizes: [80, 150, 180, '80'] }, { ...whole, sizes: [80, 150, 180, 5000] },
    { ...whole, words: 90 }, { ...whole, part: 0, until: 3 }, { ...whole, part: 2, until: 4, sizes: [80, 80, 80] }, { ...whole, readyOpening: 'x'.repeat(SERMON_LIMITS.ready + 1) }, { ...whole, readyTruth: '' },
    { kind: 'celula', minutes: 5, part: 1, until: 4, rewrite: 'x' }, { kind: 'celula', minutes: 5, part: 1, until: 4, faults: ['same'] }, { kind: 'celula', minutes: 5, part: 1, until: 4, rewrite: 'x', faults: [] },
    { kind: 'celula', minutes: 5, part: 1, until: 4, rewrite: 'x', faults: ['outro'] }, { ...whole, rewrite: 'x', faults: ['same'] }, { kind: 'celula', minutes: 5, part: 1, rewrite: 'x', faults: ['same'] },
    { ...sermon, sizes: [90] }, { ...sermon, readyOpening: 'x' }, { ...sermon, until: undefined, readyTruth: 'x' },
    { ...sermon, part: 0 }, { ...sermon, part: 2, previous: 'x'.repeat(SERMON_LIMITS.previous + 1) }, { ...sermon, title: ['x'] }, [sermon], 'jovens',
  ];
  for (const bad of wrong) assert.equal(await call({ ...verse, sermon: bad }), 400, JSON.stringify(bad).slice(0, 80));
  // Pregação é só de um versículo.
  assert.equal(await call({ reference: 'Gênesis 26', text: '1 a', sermon }), 400);

  const prompts = [];
  const sdk = {
    initializeApp: () => ({}), initializeAppCheck: () => {}, ReCaptchaEnterpriseProvider: class {}, getAI: () => ({}), GoogleAIBackend: class {},
    getGenerativeModel: () => ({ async generateContent(prompt) { prompts.push(prompt); return { response: { text: () => 'Texto.' } }; } }),
  };
  const config = { firebase: { apiKey: 'publica', projectId: 'p', appId: '1:2:web:3' }, recaptchaSiteKey: 'site', model: 'm', localhostUses: 'server' };
  await createFirebaseStudy({ config, loadSdk: async () => sdk, environment: {}, logger: { error() {} } })({ ...verse, sermon });
  assert.equal(prompts[0], buildSermonPrompt({ ...verse, sermon }));
  // Servidor local: o mesmo pedido.
  let sent = '';
  const generate = createGeminiGenerator({
    apiKey: 'teste',
    transport: async (_url, options) => { sent = JSON.parse(options.body).contents[0].parts[0].text; return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: 'Texto.' }] } }] }) }; },
  });
  await generate({ ...verse, sermon });
  assert.equal(sent, prompts[0]);
});

test('guardar: a pregação fica ao lado do estudo, uma por culto e tempo', () => {
  const plain = createStudy({ target, study: 'PARA HOJE\nTexto.', now: 1000 });
  const make = (kind, minutes, now, extra = {}) => createStudy({
    target, study: `Isaque voltou.\n\n${paragraph('z', 200)}`, now, sermon: { kind, minutes, title: 'Os poços do pai', truth: 'Ainda dá para cavar.', ...extra },
  });
  const youth = make('jovens', 10, 2000);
  const longer = make('jovens', 20, 3000);
  const cell = make('celula', 10, 4000);
  assert.equal(plain.id, 'GEN.26.18:BPM');
  assert.equal(youth.id, 'GEN.26.18:BPM+jovens-10');
  const list = normalizeStudies({ items: [plain, youth, longer, cell, make('jovens', 10, 5000)] });
  assert.equal(list.length, 4);
  // O ✦ abre o estudo; a pregação só abre quando é ela a escolhida.
  assert.equal(findStudy(list, target).id, plain.id);
  assert.equal(findStudy(list, { ...target, sermon: { kind: 'jovens', minutes: 10 } }).createdAt, 5000);
  assert.deepEqual(findSermons(list, target).map(({ id }) => id.split('+')[1]), ['jovens-10', 'celula-10', 'jovens-20']);
  assert.deepEqual(findSermons(list, { ...target, version: 'ONBV' }), []);
  assert.deepEqual(studyTarget(youth), { ...target, sermon: { kind: 'jovens', minutes: 10 } });
  assert.equal(studyId(studyTarget(youth)), youth.id);
  // Dado estragado ou de uma versão futura do app: some, sem virar o estudo do versículo.
  assert.deepEqual(normalizeStudies({ items: [{ ...youth, sermon: { kind: 'outro', minutes: 10 } }] }), []);
  // Estudo antigo, sem o campo, continua igual.
  assert.ok(!('sermon' in normalizeStudies({ items: [plain] })[0]));
  // Procura pelo culto, pelo título e por "pregação".
  assert.equal(searchStudies(list, 'jovens').length, 2);
  assert.equal(searchStudies(list, 'pregacao celula').length, 1);
});

test('enviar e copiar: texto inteiro, mensagem em uma frase e imagem', () => {
  const item = createStudy({
    target, now: 1000, study: 'Isaque voltou ao vale.\n\nEle cavou.\n\nPARA CONVERSAR\nO que ele fez?\nE você?',
    articles: [{ title: 'Gerar', url: 'https://pt.wikipedia.org/wiki/Gerar' }],
    sermon: { kind: 'celula', minutes: 10, title: 'Os poços do pai', truth: 'Ainda dá para cavar.' },
  });
  const sermon = readSermon(item);
  // O tempo mostrado é o do texto que saiu, e não o pedido; as perguntas não contam.
  assert.deepEqual([sermon.words, sermon.minutes, sermon.label], [6, 1, 'Célula, 10 minutos']);
  const full = formatStudyText(item, { link: 'https://app/', bold: true });
  assert.match(full, /^\*Os poços do pai\*\n\n\*Gênesis 26:18\*\n“Isaque cavou/);
  assert.match(full, /Isaque voltou ao vale\.\n\nEle cavou\.\n\n\*Para conversar\*\n1\. O que ele fez\?\n2\. E você\?/);
  assert.match(full, /Artigo da Wikipédia consultado: Gerar\./);
  assert.match(full, /Mini pregação feita com IA no Bíblia Viva; confira na sua Bíblia\.\n\nhttps:\/\/app\/$/);
  const short = formatStudyText(item, { kind: 'resumo' });
  assert.match(short, /Ainda dá para cavar\./);
  assert.doesNotMatch(short, /Ele cavou/);
  assert.deepEqual(studyCardSection(item), { title: 'A mensagem', text: 'Ainda dá para cavar.' });
  // Sem a frase, o resumo vira o texto inteiro e não há imagem.
  const bare = createStudy({ target, now: 1, study: 'Ele cavou.', sermon: { kind: 'jovens', minutes: 5 } });
  assert.equal(studyCardSection(bare), null);
  assert.match(formatStudyText(bare, { kind: 'resumo' }), /Ele cavou\./);
  assert.equal(readSermon(bare).title, 'Mini pregação em Gênesis 26:18');
  assert.equal(sermonLabel({ kind: 'jovens', minutes: 5 }), 'Jovens, 5 minutos');
});

test('tela: começa no estudo pessoal, com "Ajustar" fechado, só no versículo; arquivos no app instalado', () => {
  const html = read('index.html');
  const app = read('src/app.mjs');
  assert.match(html, /<details id="study-adjust" class="study-adjust" hidden>/);
  assert.match(html, /<strong id="study-adjust-value">Estudo pessoal, tamanho padrão<\/strong>/);
  // O aviso diz tudo o que vai para a IA, com os mesmos números do código.
  assert.ok(html.includes(`Na mini pregação, vão também o tipo de culto, os minutos, um trecho maior do capítulo (até ${PLAN_VERSES.before} versículos antes e ${PLAN_VERSES.after} depois), a introdução do livro e a nota de quem fala, que o app já traz`));
  assert.match(app, /elements\.studyAdjust\.hidden = !isVerse \|\| STUDY_MODE === 'unavailable';/);
  assert.match(app, /elements\.studyAdjust\.open = false;/);
  assert.match(app, /splitBibleReading\(paragraph\)[^\n]*'sermon-bible'/);
  assert.match(read('styles.css'), /\.sermon-bible \{[^}]*border-left: 3px solid var\(--gold\)/);
  // O artigo do livro na Wikipédia só vai no estudo.
  assert.match(app, /withBook: !target\.sermon,/);
  for (const file of ['src/sermon.mjs', 'src/sermon-prompt.mjs', 'src/sermon-models.mjs', 'src/sermon-speech.mjs', 'src/voices.mjs']) {
    assert.ok(read('sw.js').includes(`'./${file}'`), file);
    assert.ok(read('src/study-server.mjs').includes(`'/${file}'`), file);
  }
});
