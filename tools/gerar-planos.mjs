// Gera data/planos.json: os planos de leitura do app, com as leituras de cada dia e o tempo
// estimado, tudo calculado a partir do texto da BPM (corpus/por-bpm.usfx.xml do projeto).
//
// Uso (na pasta do projeto):  node tools/gerar-planos.mjs
// Para mudar um plano, edite PLANOS abaixo e rode de novo. O teste test/plans.test.mjs confere
// se o arquivo bate com o corpus (capítulos existentes, nenhum pulado ou repetido, minutos certos).
//
// Como os dias são montados:
// - "capitulos": a lista exata de capítulos de cada dia (um item por dia; vários capítulos num dia
//   viram uma lista).
// - "livros" + "dias": todos os capítulos desses livros, em ordem, divididos em N dias de tamanho
//   parecido pelo número de palavras (nunca corta um capítulo no meio). Assim um dia com um salmo
//   enorme não vira um dia de 20 minutos ao lado de outro de 2.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { readBpmCorpus } from '../test/usfx-corpus.mjs';

/** Velocidade de leitura usada na estimativa (palavras por minuto, leitura tranquila em silêncio). */
const PALAVRAS_POR_MINUTO = 200;

const NOVO_TESTAMENTO = ['MAT', 'MRK', 'LUK', 'JHN', 'ACT', 'ROM', '1CO', '2CO', 'GAL', 'EPH', 'PHP', 'COL', '1TH', '2TH',
  '1TI', '2TI', 'TIT', 'PHM', 'HEB', 'JAS', '1PE', '2PE', '1JN', '2JN', '3JN', 'JUD', 'REV'];

/**
 * Os planos, na ordem em que aparecem no app. "grupo": comecar | momento | longe.
 * "icone" e "cor" escolhem o desenho do cartão (veja PLAN_ICONS em src/app.mjs).
 * "temporada" (MM-DD a MM-DD) esconde o plano do catálogo fora dessa época (quem já começou continua).
 */
const PLANOS = [
  {
    id: 'marcos-16',
    titulo: 'Marcos em 16 dias',
    curto: 'Marcos',
    grupo: 'comecar',
    icone: 'livro',
    cor: 'verde',
    rotulo: 'Evangelho · um capítulo por dia',
    resumo: 'Um capítulo por dia',
    descricao: 'O evangelho mais curto, e o mais rápido no ritmo: Jesus ensina, cura, acalma a tempestade e caminha até a cruz e o túmulo vazio.',
    capitulos: Array.from({ length: 16 }, (_, index) => [`MRK.${index + 1}`]),
    temas: [
      'João Batista, o batismo e os primeiros discípulos',
      'O paralítico descido pelo telhado',
      'Jesus escolhe os doze',
      'Parábolas e a tempestade acalmada',
      'A filha de Jairo e a mulher que tocou no manto',
      'Cinco mil alimentados',
      'O puro e o impuro; a mulher siro-fenícia',
      'A confissão de Pedro e o primeiro anúncio da cruz',
      'A transfiguração',
      'O jovem rico e o cego Bartimeu',
      'A entrada em Jerusalém',
      'O maior mandamento',
      'O discurso sobre o fim',
      'A ceia e o Getsêmani',
      'A crucificação',
      'O túmulo vazio',
    ],
  },
  {
    id: 'salmos-30',
    titulo: 'Salmos em 30 dias',
    curto: 'Salmos',
    grupo: 'comecar',
    icone: 'musica',
    cor: 'dourado',
    rotulo: 'Poesia · os 150 salmos',
    resumo: 'Os 150 salmos',
    descricao: 'O livro de orações da Bíblia: louvor, lamento, confiança e gratidão. Os 150 salmos em 30 dias, em porções de tamanho parecido.',
    livros: ['PSA'],
    dias: 30,
  },
  {
    id: 'proverbios-31',
    titulo: 'Provérbios em 31 dias',
    curto: 'Provérbios',
    grupo: 'comecar',
    icone: 'lampada',
    cor: 'azul',
    rotulo: 'Sabedoria · um capítulo por dia',
    resumo: 'Um capítulo por dia',
    descricao: 'Conselhos curtos para a vida de todo dia. São 31 capítulos, um para cada dia do mês.',
    capitulos: Array.from({ length: 31 }, (_, index) => [`PRO.${index + 1}`]),
  },
  {
    id: 'ansiedade-7',
    titulo: 'Ansiedade em 7 dias',
    curto: 'Ansiedade',
    grupo: 'momento',
    icone: 'vento',
    cor: 'lilas',
    rotulo: 'Tema · sete textos curtos',
    resumo: 'Sete textos curtos',
    descricao: 'Sete textos para dias pesados: o pastor que cuida, o convite a não viver pelo amanhã e a paz que guarda o coração.',
    capitulos: [['PSA.23'], ['MAT.6'], ['PHP.4'], ['PSA.46'], ['ISA.41'], ['1PE.5'], ['PSA.121']],
    temas: [
      'O Senhor é o meu pastor',
      'Não vivam preocupados com o amanhã',
      'Orar em vez de se angustiar',
      'Deus é o nosso refúgio',
      'Não tenha medo, eu estou com você',
      'Entreguem a ele toda a ansiedade',
      'De onde vem o meu socorro',
    ],
  },
  {
    id: 'esperanca-7',
    titulo: 'Sete dias de esperança',
    curto: 'Esperança',
    grupo: 'momento',
    icone: 'sol',
    cor: 'verde',
    rotulo: 'Tema · sete capítulos',
    resumo: 'Sete capítulos de esperança',
    descricao: 'Uma jornada curta para criar espaço para a leitura diária.',
    capitulos: [['JHN.1'], ['JHN.3'], ['PSA.23'], ['ISA.40'], ['JOS.1'], ['1CO.13'], ['ROM.8']],
    temas: [
      'Um novo começo',
      'O amor que transforma',
      'Uma oração de confiança',
      'A paz em meio à espera',
      'Coragem para seguir',
      'O caminho do amor',
      'Uma nova esperança',
    ],
  },
  {
    id: 'natal-7',
    titulo: 'Natal em 7 dias',
    curto: 'Natal',
    grupo: 'momento',
    icone: 'estrela',
    cor: 'rosa',
    rotulo: 'Tema · a história do Natal',
    resumo: 'A história do Natal',
    descricao: 'A história do Natal em sete dias: das promessas dos profetas ao nascimento em Belém, aos magos do Oriente e ao Verbo que se fez carne.',
    capitulos: [['ISA.9'], ['MIC.5'], ['LUK.1'], ['MAT.1'], ['LUK.2'], ['MAT.2'], ['JHN.1']],
    temas: [
      'A promessa: um menino nos nasceu',
      'Belém nas palavras do profeta',
      'O anjo anuncia a Maria',
      'José e o nome de Jesus',
      'O nascimento em Belém',
      'Os magos do Oriente',
      'O Verbo se fez carne',
    ],
    temporada: { de: '12-01', ate: '12-31' },
  },
  {
    id: 'nt-90',
    titulo: 'Novo Testamento em 90 dias',
    curto: 'Novo Testamento',
    grupo: 'longe',
    icone: 'caminho',
    cor: 'verde',
    rotulo: 'Do nascimento de Jesus ao Apocalipse',
    resumo: '260 capítulos',
    descricao: 'Do nascimento de Jesus ao Apocalipse: os 27 livros do Novo Testamento em três meses, na ordem da Bíblia.',
    livros: NOVO_TESTAMENTO,
    dias: 90,
  },
  {
    id: 'biblia-1-ano',
    titulo: 'Bíblia em 1 ano',
    curto: 'Bíblia em 1 ano',
    grupo: 'longe',
    icone: 'calendario',
    cor: 'dourado',
    rotulo: 'De Gênesis a Apocalipse',
    resumo: 'Comece em qualquer dia',
    descricao: 'De Gênesis a Apocalipse, na ordem da Bíblia: os 1.189 capítulos em 365 dias.',
    livros: null, // todos os livros, na ordem do corpus
    dias: 365,
  },
];

const xml = readFileSync(new URL('../corpus/por-bpm.usfx.xml', import.meta.url), 'utf8');
// Nome do livro como o app mostra (o mesmo <toc level="2"> que o app lê).
const names = new Map([...xml.matchAll(/<book id="([^"]+)">[\s\S]*?<toc level="2">([^<]+)<\/toc>/g)]
  .map((match) => [match[1], match[2].trim()]));
const corpus = readBpmCorpus(xml);

/** Palavras de um capítulo ("PSA.23"). */
function wordsOf(reference) {
  const [bookId, chapter] = reference.split('.');
  const verses = corpus.get(bookId)?.get(Number(chapter));
  if (!verses) throw new Error(`Capítulo não encontrado na BPM: ${reference}`);
  return verses.reduce((total, verse) => total + verse.text.split(/\s+/).filter(Boolean).length, 0);
}

/** Todos os capítulos dos livros dados, em ordem ("GEN.1", "GEN.2"...). */
function chaptersOf(books) {
  const list = books ?? [...corpus.keys()];
  return list.flatMap((bookId) => [...corpus.get(bookId).keys()].sort((a, b) => a - b).map((chapter) => `${bookId}.${chapter}`));
}

/**
 * Divide capítulos em "days" dias seguidos, de tamanho parecido em palavras.
 * Cada fronteira vai para o fim de capítulo mais perto da fração ideal do total.
 */
function balance(references, days) {
  const words = references.map(wordsOf);
  const total = words.reduce((a, b) => a + b, 0);
  const cumulative = [];
  words.reduce((sum, value, index) => (cumulative[index] = sum + value), 0);
  const result = [];
  let start = 0;
  for (let day = 1; day <= days; day += 1) {
    if (day === days) {
      result.push(references.slice(start));
      break;
    }
    const target = (total * day) / days;
    // Fim do dia: entre start e o máximo que ainda deixa um capítulo para cada dia restante.
    const last = references.length - (days - day) - 1;
    let end = start;
    let best = Infinity;
    for (let index = start; index <= last; index += 1) {
      const distance = Math.abs(cumulative[index] - target);
      if (distance < best) {
        best = distance;
        end = index;
      }
      if (cumulative[index] > target) break;
    }
    result.push(references.slice(start, end + 1));
    start = end + 1;
  }
  return result;
}

/** "Salmos 1–5", "Mateus 28 e Marcos 1": nome do trecho de um dia. */
function labelOf(references) {
  const groups = [];
  for (const reference of references) {
    const [bookId, chapter] = reference.split('.');
    const last = groups.at(-1);
    if (last && last.bookId === bookId && last.to === Number(chapter) - 1) last.to = Number(chapter);
    else groups.push({ bookId, from: Number(chapter), to: Number(chapter) });
  }
  const parts = groups.map(({ bookId, from, to }) => `${names.get(bookId) ?? bookId} ${from === to ? from : `${from}–${to}`}`);
  return parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} e ${parts.at(-1)}`;
}

const minutesOf = (references) => Math.max(1, Math.round(references.reduce((sum, ref) => sum + wordsOf(ref), 0) / PALAVRAS_POR_MINUTO));

const plans = PLANOS.map((plan) => {
  const groups = plan.capitulos ?? balance(chaptersOf(plan.livros), plan.dias);
  if (plan.temas && plan.temas.length !== groups.length) throw new Error(`${plan.id}: temas e dias não batem`);
  const days = groups.map((readings, index) => ({
    readings,
    label: labelOf(readings),
    minutes: minutesOf(readings),
    ...(plan.temas ? { about: plan.temas[index] } : {}),
  }));
  const chapters = days.reduce((sum, day) => sum + day.readings.length, 0);
  const totalMinutes = days.reduce((sum, day) => sum + day.minutes, 0);
  return {
    id: plan.id,
    title: plan.titulo,
    short: plan.curto,
    group: plan.grupo,
    icon: plan.icone,
    tint: plan.cor,
    eyebrow: plan.rotulo,
    summary: plan.resumo,
    description: plan.descricao,
    ...(plan.temporada ? { season: { from: plan.temporada.de, to: plan.temporada.ate } } : {}),
    chapters,
    minutesPerDay: Math.max(1, Math.round(totalMinutes / days.length)),
    totalMinutes,
    days,
  };
});

mkdirSync(new URL('../data/', import.meta.url), { recursive: true });
const json = `${JSON.stringify({ version: 1, wordsPerMinute: PALAVRAS_POR_MINUTO, plans }, null, 1)}\n`;
writeFileSync(new URL('../data/planos.json', import.meta.url), json.replace(/\n/g, '\r\n'));
for (const plan of plans) {
  const minutes = plan.days.map((day) => day.minutes);
  console.log(`${plan.id.padEnd(14)} ${String(plan.days.length).padStart(3)} dias, ${String(plan.chapters).padStart(4)} capítulos, ~${plan.minutesPerDay} min/dia (de ${Math.min(...minutes)} a ${Math.max(...minutes)})`);
}
