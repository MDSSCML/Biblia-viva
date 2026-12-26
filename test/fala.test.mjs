// Fluidez da mini pregação (src/sermon-speech.mjs): o que o app conserta no texto da IA. Os casos são de pregações reais.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  breakParagraphs, easeStarts, measureSpeech, plainWords, promisesRelief, speechFaults, SPEECH_FAULTS, SPEECH_SAMPLES, splitSentences,
} from '../src/sermon-speech.mjs';
import { addSermonPart, createDraft, readSections } from '../src/sermon.mjs';

/** Um parágrafo só, com o que já foi escrito antes. */
const ease = (text, options) => easeStarts([text], options)[0];

test('começos de frase: conversa normal fica como está, e só o excesso de ligação é podado', () => {
  // João 3:16, como saiu numa rodada: cinco começos em seis frases.
  assert.equal(
    ease('Para nós, essa realidade muda a forma de olhar para o futuro. Porque a vida dada por Jesus transforma a dor em esperança. Mas essa promessa alcança aquele que decide crer. Assim, saber disso traz paz. Então a gente respira. Por isso ninguém desiste.'),
    'Para nós, essa realidade muda a forma de olhar para o futuro, porque a vida dada por Jesus transforma a dor em esperança. Mas essa promessa alcança aquele que decide crer. Saber disso traz paz. A gente respira. Ninguém desiste.',
  );
  // Numa conversa também se começa assim: uma em cada três ou quatro não é vício.
  const talk = 'Ela apagou a mensagem. Mas não guardou a história. E sabe o que ela fez? Ligou para a amiga. Então as duas conversaram. E riram muito.';
  assert.equal(ease(talk), talk);
  // A "Porque" solta depois de um ponto é só um pedaço de frase: conserta sempre, sozinha ou não.
  assert.equal(ease('Dá uma raiva. Porque foi por meio minuto.'), 'Dá uma raiva, porque foi por meio minuto.');
  assert.equal(ease('De onde vem a força? Porque a vida pede mais do que boa intenção.'), 'De onde vem a força? A vida pede mais do que boa intenção.');
  assert.equal(ease('Uma frase de oito palavras que termina aqui. Porque ele reparte a força dele.', { longest: 12 }), 'Uma frase de oito palavras que termina aqui. Ele reparte a força dele.');

  // Depois de um trecho viciado, o que sai e o que fica.
  const heavy = (text) => ease(`Então ela sai. Então ele fica. Então chove. Então venta. ${text}`).replace('Então ela sai. Ele fica. Chove. Venta. ', '');
  assert.equal(heavy('Por isso ele espera. Assim, a porta fecha.'), 'Ele espera. A porta fecha.');
  assert.equal(heavy('Assim vemos que ele espera. Com isso, a porta fecha.'), 'Vemos que ele espera. A porta fecha.');
  assert.equal(heavy('Assim Deus cuida.'), 'Deus cuida.');
  for (const same of [
    'Por que ele parou? Porque estava cansado.', 'E se ele não vier?', 'E você?', 'Assim como o pai, ele espera.', 'Por isso que ele espera.',
    // Jeito de falar, e "assim" que faz parte da frase.
    'Pois é. Ninguém volta.', 'Assim é a vida.', 'Assim mesmo.', 'Com isso ele não contava.', '“Porque Deus amou o mundo.”', 'Quando chove, ela espera.',
  ]) assert.equal(heavy(same), same);
  // Vários parágrafos: a conta passa de um para o outro, e a emenda não atravessa a linha em branco.
  assert.deepEqual(easeStarts(['Então ela sai. Então ele fica. Então chove.', 'Mas ele volta. Então dorme.']), ['Então ela sai. Ele fica. Chove.', 'Ele volta. Dorme.']);
  assert.deepEqual(easeStarts([]), []);
});

test('palavra de livro vira palavra de conversa, menos a que está na Bíblia', () => {
  assert.equal(plainWords('O semblante dele tinha uma serenidade inabalável.'), 'O rosto dele tinha uma calma firme.');
  assert.equal(plainWords('O Pai celestial precede qualquer esforço no cotidiano.'), 'O Pai do céu vem antes de qualquer esforço no dia a dia.');
  assert.equal(plainWords('Serenidade é rara. A dor alheia pesa.'), 'Calma é rara. A dor dos outros pesa.');
  assert.equal(plainWords('A graça precede o esforço, e as lágrimas precedem a festa.'), 'A graça vem antes do esforço, e as lágrimas vêm antes da festa.');
  // "Alheio a tudo" é outra coisa, e "trajeto cotidiano" não aceita a troca.
  for (const same of ['Ele fica alheio a tudo.', 'O trajeto cotidiano é longo.']) assert.equal(plainWords(same), same);
  assert.equal(plainWords('A mansidão muda a casa.', 'O fruto do Espírito é mansidão.'), 'A mansidão muda a casa.');
});

test('garantia de que a dor vai passar não entra na pregação; dizer que ela pode ficar, sim', () => {
  for (const sentence of [
    'Mas esse fardo pesado se desfaz quando entregamos tudo nas mãos de Deus.',
    'Quando a alma aprende a repousar no Senhor, o medo do amanhã perde toda a sua força de paralisar.',
    'Assim, a ansiedade perde o controle, porque a confiança repousa naquele que sustenta o universo.',
    'O Espírito Santo opera no coração para dissipar todo medo e qualquer angústia.',
    'A dor vai embora quando você ora.', 'Quem confia não desiste, e o medo vai embora.',
  ]) assert.ok(promisesRelief(sentence), sentence);
  for (const sentence of [
    'O medo não some de uma hora para outra.', 'A dor nem sempre vai embora.', 'Ela sente medo e pede ajuda.', 'O peso da sacola machuca a mão dela.',
    'Deus fica perto de quem tem medo.', 'Ele perde o ônibus e fica com medo de chegar tarde.', 'O que ele escreveu não diz que o medo some.',
    // Oração pede, e não garante.
    'Afasta o medo de quem está sozinho em casa.', 'Senhor, dissipa todo medo desta casa.', 'Que ele afaste a tristeza de quem chora.',
    'Às vezes o medo some, e às vezes fica.', 'Será que a dor vai embora um dia?', 'Paulo nunca prometeu que o peso vai embora.',
  ]) assert.ok(!promisesRelief(sentence), sentence);
  const draft = { ...createDraft({ kind: 'domingo', minutes: 10 }), planned: true, done: 3 };
  assert.deepEqual(addSermonPart(draft, 'Muita gente tenta levar tudo. Esse fardo se desfaz quando a gente entrega. Cristo fica perto de quem cai.').paragraphs, ['Muita gente tenta levar tudo. Cristo fica perto de quem cai.']);
});

/** Trecho de uma pregação de Mateus 7:6 que ele achou pior: o personagem é contado de longe, uma ideia por frase. */
const DISTANT = `No pátio da faculdade, a estudante tira o celular do bolso outra vez. Ela toca na tela com firmeza. A garota seleciona o texto do rascunho e apaga cada palavra com tranquilidade. Ela não sente vergonha da fé que carrega no peito. A jovem apenas entende que aquele grupo não é o lugar adequado para essa mensagem.

Em seguida, ela rola a lista de contatos do aplicativo. A garota clica na conversa privada de um colega de turma. Esse amigo fez uma pergunta muito honesta sobre oração alguns dias atrás. A jovem escreve com calma uma mensagem direta para ele. A rotina ao redor continua exatamente igual.`;

/** O mesmo assunto, falado com quem ouve. */
const TALKING = `Onde é que isso aparece na sua semana? Primeiro, no grupo. A conversa está boa, alguém solta uma piada com igreja, e você sente aquele calor no rosto. A gente costuma fazer uma de duas coisas: ri junto, para não ficar de fora, ou entra numa briga que vai até meia-noite e não muda a cabeça de ninguém. Só que existe outro caminho, e ele cabe numa frase. Você não escondeu a pérola e também não jogou.

E tem a hora em que você está no quarto, com a luz apagada, e a piada volta na cabeça. É aí que muita gente começa a achar que a fé vale menos porque riram dela. Não vale menos.`;

test('medida da fala: separa a conversa do que é contado de longe', () => {
  assert.deepEqual(speechFaults(DISTANT, { questions: 4 }), ['choppy', 'same', 'distant', 'questions']);
  assert.deepEqual(speechFaults(TALKING, { questions: 1 }), []);
  assert.deepEqual(speechFaults(TALKING, { questions: 4 }), ['questions']);
  // Criança: frase curta é o que se pediu.
  assert.deepEqual(speechFaults(DISTANT, { short: true }), ['same', 'distant']);
  assert.ok(speechFaults(DISTANT, { questions: 4 }).every((fault) => SPEECH_FAULTS.includes(fault)));
  // Com poucas frases, a conta não diz nada.
  assert.deepEqual(speechFaults('Ela sai. A rua dorme. O dia passa.', { questions: 3 }), []);
  const { words, sentences, average, questions, loose, subject, listener } = measureSpeech('A rua dorme. Você já viu isso? A gente passa, olha e segue.');
  assert.deepEqual([words, sentences, average, questions], [13, 3, 13 / 3, 1]);
  assert.deepEqual([loose, subject, listener].map((share) => Math.round(share * 3)), [2, 1, 2]);
  // "A gente" é conversa, "O que" é pergunta; nenhum dos dois é começar pelo sujeito.
  assert.equal(measureSpeech('A gente sabe. O que ele faz?').subject, 0);
  // Pergunta e pedido direto são conversa, mesmo sem "você".
  assert.equal(measureSpeech('E o que o porco faz com ela? Peça a Deus uma pessoa. Hoje, conte uma coisa boa. Vamos contar juntos.').listener, 1);
  assert.equal(measureSpeech('O porco pede comida. O pastor conta as ovelhas.').listener, 0);
  // A oração fala com Deus: não entra na conta. "Jesus, naquele monte, ..." conta uma coisa, e entra.
  const prayers = ['Senhor, a gente chega cansado hoje. Fica perto de quem espera.', 'Pai amado, obrigado por este dia.', 'Senhor Jesus, eu creio.', 'Senhor, que a tua paz fique nesta casa.', 'Pai, que a gente lembre disso.', 'Tira de nós o medo de falar contigo. Em nome de Jesus, amém.'];
  assert.equal(measureSpeech(prayers.join('\n\n')).sentences, 0);
  for (const told of ['Jesus, naquele monte, falava com a multidão.', 'Deus, que fez o céu, cuida de você.', 'Jesus contou uma história, e todos ouviram.']) assert.equal(measureSpeech(told).sentences, 1, told);
  assert.deepEqual(measureSpeech(''), { words: 0, sentences: 0, average: 0, loose: 0, subject: 0, listener: 0, questions: 0 });
});

/** Parte de uma pregação de Filipenses 4:13 de que ele gostou. Só faltava parágrafo: veio num bloco de 305 palavras. */
const BLOCK = `Pense agora no que isso muda na nossa rotina, no meio da semana, quando a gente enfrenta tanto os dias bons quanto os dias difíceis. No almoço de domingo para comemorar uma promoção, o trabalhador recebe os parabéns com paz, sem apoiar a própria vida no salário novo. Quando a gente recebe uma notícia boa assim, a nossa tendência é achar que agora está tudo garantido, que o dinheiro ou o cargo vão segurar a nossa segurança para sempre, e começar a depender daquilo para se sentir em paz. Mas quando a gente sabe que a força vem de Cristo, dá para agradecer pela conquista sem colocar o coração nela como se ela fosse o alicerce da vida. Na feira do bairro, depois de uma manhã de pouco movimento, a feirante continua arrumando a banca com firmeza. Numa hora dessas, o que costuma vir na cabeça da gente é o desânimo, a vontade de largar tudo mais cedo porque parece que o esforço não valeu a pena. Só que o sustento de Cristo não depende do caixa cheio, então a gente continua fazendo o que precisa ser feito, com dignidade e sem se entregar ao desespero. E sozinho no quarto à noite, quando a saudade de quem partiu aperta, o viúvo ora baixinho e consegue descansar. Na dor da perda, a gente muitas vezes pensa que não vai suportar o silêncio da casa nem atravessar mais uma madrugada inteira. Saber que Cristo está perto e fortalece não apaga a saudade de uma vez, mas permite descansar a cabeça no travesseiro mesmo sentindo falta. Em qual dessas situações você mais se reconhece hoje: na hora em que tudo vai bem demais, na hora em que falta resultado ou na hora em que a dor aperta no silêncio? Em todas elas, Cristo continua sendo a mesma base.`;

/** Outra, do Salmo 121:1: a cena do hospital vem depois de uma pergunta que não espera resposta. */
const SCENES = `A gente sabe como é fácil esquecer disso quando aperta de verdade e correr atrás de quem parece resolver tudo mais rápido. Mas você já reparou que o poder humano sempre tem um limite? No saguão cheio do hospital, você aguarda notícias de alguém querido e nota que a pressa das pessoas ao redor não pode garantir o resultado. A gente observa o movimento dos corredores, escuta o barulho das portas abrindo e fechando, acompanha cada passo de quem passa com um prontuário na mão e percebe que, por mais esforço e boa vontade que exista ali, ninguém tem controle sobre o que vem depois. Nessa hora, lembrar de quem fez o céu e a terra muda onde você coloca o seu apoio: você continua esperando pela notícia, mas sabendo que a sua vida e a de quem você ama estão nas mãos do único guarda que não cochila. E no ônibus parado no trânsito, você recebe uma notícia difícil pelo celular e vê que os planos da semana escaparam do seu controle. O primeiro impulso da gente é ficar agitado, querer sair resolvendo tudo pelo telefone, tentar rearranjar o dia inteiro enquanto o sinal não abre e o motor ronca devagar. Só que o socorro verdadeiro não depende de tudo sair conforme a agenda; ele vem de Deus, que continua firme quando o caminho trava e os nossos planos desmoronam. A mesma coisa acontece tarde da noite. Sozinho no quarto de madrugada, você olha para o teto sem sono e busca um apoio firme para enfrentar o amanhecer. O silêncio aumenta o tamanho das preocupações, e a mente gira sem parar tentando encontrar uma garantia para o dia seguinte. É exatamente nesse escuro que a gente precisa lembrar que Deus não dorme no turno da noite. Ele continua de guarda enquanto você tenta descansar, e a força para encarar a manhã vem dele.`;

test('bloco comprido: vira parágrafos onde o assunto muda, sem mexer em nenhuma palavra', () => {
  const parts = breakParagraphs([BLOCK]);
  assert.equal(parts.join(' '), BLOCK);
  assert.deepEqual(parts.map((part) => part.split(' ').slice(0, 3).join(' ')), ['Pense agora no', 'Quando a gente', 'Na feira do', 'E sozinho no', 'Em qual dessas']);
  assert.deepEqual(breakParagraphs(parts), parts);
  // O que já é curto fica como veio.
  const short = ['Um homem espera. Você já esperou?', 'A gente também.'];
  assert.deepEqual(breakParagraphs(short), short);
  // A resposta não se separa da pergunta, mesmo quando todas as quebras parecem iguais.
  const asked = Array.from({ length: 12 }, (_, index) => `O que muda quando chega o dia número ${index}? Muda o jeito de olhar para a mesa e para quem está nela.`).join(' ');
  assert.ok(breakParagraphs([asked]).length > 2 && breakParagraphs([asked]).every((part) => !part.endsWith('?')));
  // Cada situação abre o seu parágrafo, até depois de uma pergunta que não espera resposta. A do hospital tinha ficado no fim
  // do parágrafo de antes, e a cena saía partida.
  assert.equal(breakParagraphs([SCENES]).join(' '), SCENES);
  assert.deepEqual(breakParagraphs([SCENES]).map((part) => part.split(' ').slice(0, 3).join(' ')), ['A gente sabe', 'No saguão cheio', 'Nessa hora, lembrar', 'E no ônibus', 'A mesma coisa']);
  // Se a pergunta espera resposta, a cena é a resposta e fica com ela. Lista de lugares também não é cena.
  const filler = 'A gente guarda o recibo na gaveta e esquece dele por meses, até precisar. Ninguém escolhe esquecer, e mesmo assim acontece com todo mundo na mesma semana. Quem mora na casa sabe onde fica cada papel, e quem chega de fora precisa perguntar.';
  for (const [question, next] of [['O que muda nessa hora?', 'Na sala de espera, você continua esperando, com o papel na mão e o relógio na parede.'], ['Você sabe quem procura primeiro?', 'No telefone, no banco, no amigo que tem dinheiro guardado e carro na garagem.']]) {
    const parts = breakParagraphs([`${filler} ${filler} ${question} ${next} ${filler}`]);
    assert.ok(parts.length > 1 && parts.some((part) => part.includes(`${question} ${next}`)), question);
  }
  // O parágrafo curto fica como a IA escreveu, menos quando a cena vem colada numa pergunta assim. É o que acerta a pregação
  // que já estava guardada. "No fim", "na oração" e "nos braços do Pai" não são cena, e podem ser a resposta.
  const [asks] = breakParagraphs([SCENES]);
  const goes = (place) => `${place}, você espera em pé, com a sacola no braço, e vai contando os minutos até alguém chamar o seu nome bem baixinho lá do fundo.`;
  for (const place of ['No saguão cheio do hospital', 'E no ônibus parado', 'Na fila do banco', 'Numa sala fria', 'No meio da noite']) assert.deepEqual(breakParagraphs([`${asks} ${goes(place)}`]), [asks, goes(place)], place);
  for (const place of ['No fim', 'No lugar dele', 'No meio disso tudo', 'Na oração', 'Nos braços do Pai', 'Na presença de Deus', 'Na primeira vez']) assert.equal(breakParagraphs([`${asks} ${goes(place)}`]).length, 1, place);
  assert.equal(breakParagraphs([`${filler} ${goes('Na fila do banco')}`]).length, 1);
  assert.equal(breakParagraphs([`Senhor, ${asks} ${goes('No meio da noite')}`], { prayer: true }).length, 1);
  // O que está entre aspas não se divide no meio.
  const quoted = `Está escrito: “${'Tudo o que ele fez foi por amor aos seus. '.repeat(20).trim()}”`;
  assert.deepEqual(breakParagraphs([quoted]), [quoted]);
  // A oração do fim ganha um parágrafo só dela. Contar uma coisa de Deus não é orar.
  const end = 'O rapaz guarda o papel. Diga isso a ele agora, em silêncio. Deus, obrigado por nos amar. Ajuda a gente a confiar. Amém. Vá em paz.';
  assert.deepEqual(breakParagraphs([end], { prayer: true }), ['O rapaz guarda o papel. Diga isso a ele agora, em silêncio.', 'Deus, obrigado por nos amar. Ajuda a gente a confiar. Amém.', 'Vá em paz.']);
  assert.deepEqual(breakParagraphs([end]), [end]);
  const told = 'Ele olha o céu. Deus, que fez tudo isso, cuida dele. Jesus, naquele monte, falava disso. Pai, mãe e filhos se sentam à mesa.';
  assert.deepEqual(breakParagraphs([told], { prayer: true }), [told]);
  // A oração colada no convite também fica fora da medida, e o convite, dentro.
  assert.deepEqual([measureSpeech(end).sentences, measureSpeech(end).listener > 0], [3, true]);
});

test('os exemplos do jeito de falar não entram na pregação, e a verdade é dita uma vez só', () => {
  assert.equal(SPEECH_SAMPLES.length, 2);
  // Os exemplos soam como o que se pede: a IA imita o que vê neles.
  assert.deepEqual(speechFaults(SPEECH_SAMPLES.join('\n'), { questions: 3 }), []);
  for (const sample of SPEECH_SAMPLES) {
    assert.deepEqual(easeStarts([sample]), [sample]);
    assert.ok(splitSentences(sample).some((sentence) => sentence.split(' ').length > 20) && splitSentences(sample).some((sentence) => sentence.split(' ').length < 10));
    assert.match(sample, /\?/);
    assert.doesNotMatch(sample, /Deus|Jesus|Bíblia|igreja|oração|(?<!\p{L})(?:fé|luz|pão|água)(?!\p{L})/iu);
  }
  const draft = { ...createDraft({ kind: 'jovens', minutes: 10 }), planned: true, done: 2, truth: 'Quem caminha com Jesus recebe sustento interior para viver em paz na fartura e na falta.' };
  const copied = `${splitSentences(SPEECH_SAMPLES[0])[3]} Ela fecha o caderno e respira. ${splitSentences(SPEECH_SAMPLES[1])[0]}`;
  assert.deepEqual(addSermonPart(draft, copied).paragraphs, ['Ela fecha o caderno e respira.']);
  // A primeira vez, no passo da verdade, vale; depois ela volta com outras palavras, e sai.
  const first = addSermonPart({ ...draft, done: 1 }, 'Quem caminha com Jesus recebe sustento interior para viver em paz na fartura e na falta. Isso aparece na mesa de casa.');
  assert.match(first.paragraphs[0], /^Quem caminha com Jesus/);
  const later = addSermonPart(first, 'Ela guarda a conta na gaveta. E assim vemos que quem caminha com Jesus recebe sustento interior para viver em paz.');
  assert.equal(later.paragraphs.at(-1), 'Ela guarda a conta na gaveta.');
});

test('texto inteiro: os trechos saem pelo número, com as marcas que a IA costuma pôr', () => {
  assert.deepEqual([...readSections('Claro!\n[1]\nUm.\n\nDois.\n\n**[2]**\nTrês.\n[3] Quatro [veja].')], [[1, 'Um.\n\nDois.'], [2, 'Três.'], [3, 'Quatro [veja].']]);
  assert.deepEqual([...readSections('### [4]:\r\nCinco.')], [[4, 'Cinco.']]);
  assert.equal(readSections('Sem número nenhum.').size, 0);
  assert.equal(readSections(undefined).size, 0);
  // O que o app lê e a IA devolveu junto não aparece duas vezes.
  const spoken = { opening: ['Da prisão, Paulo escreve à igreja de Filipos. Está escrito assim: “Posso tudo em Cristo.”'], truth: [] };
  const draft = { ...createDraft({ kind: 'jovens', minutes: 10 }), planned: true };
  assert.deepEqual(addSermonPart(draft, 'Ela soma as contas do mês. Da prisão, Paulo escreve à igreja de Filipos.', 'Posso tudo em Cristo.', spoken).paragraphs, ['Ela soma as contas do mês.', ...spoken.opening]);
});
