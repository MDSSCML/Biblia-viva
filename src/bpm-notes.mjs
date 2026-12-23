// Notas prontas para o "versículo a fundo": o que quer dizer uma palavra de peso ou um trecho conhecido.
//
// Quem escolhe é o app, com as duas listas abaixo, e não a IA. Vai no máximo uma nota por versículo, com a
// explicação já escrita e conferida:
// - a palavra está no texto que a pessoa lê: a nota explica a palavra (na BPM, "três dias de caminhada");
// - a palavra está na BPM, mas a tradução lida a deixou de fora: a nota conta isso (na ONBV, Isaías 45:1
//   diz "o homem escolhido por Deus" onde a BPM guarda "ungido");
// - as igrejas leem o versículo de jeitos diferentes, ou ele é muito usado fora do sentido: a nota vem de
//   src/reading-notes.mjs e passa na frente das outras, porque ali um erro pesa mais.
// Antes, a IA recebia o versículo inteiro da BPM para comparar: comentava qualquer diferença e deixava
// passar a principal.
//
// Ao mexer nas listas:
// - escreva só o que é bem estabelecido; onde as igrejas ou os estudiosos divergem, diga isso;
// - o teste (test/versiculo-bpm.test.mjs) confere se cada trecho está mesmo na BPM e falta na ONBV, e se
//   cada palavra ainda acha algum versículo.
import { READING_NOTES } from './reading-notes.mjs';
import { MISSING_NOTE_START, READINGS_NOTE_START, USE_NOTE_START } from './study-prompt.mjs';
import { inScope, parseWikiScope } from './wiki.mjs';

const HESED = 'traduz uma palavra hebraica (hesed) que junta amor e lealdade: o amor de quem assumiu um compromisso e não volta atrás. Em português ela aparece como misericórdia, bondade, benignidade ou amor leal, e nenhuma dessas palavras diz tudo.';

/** Notas de um versículo só: [referência, trecho exato da BPM, explicação]. */
export const VERSE_NOTES = Object.freeze([
  ['GEN 1:2', 'pairava', 'o verbo hebraico é raro; em Deuteronômio 32:11 ele descreve a águia que paira sobre os filhotes. A imagem é de presença e cuidado sobre as águas, não só de movimento.'],
  ['GEN 2:24', 'uma só carne', '“carne”, na Bíblia hebraica, também é parentesco (“osso dos meus ossos e carne da minha carne”, no versículo anterior). Os dois passam a ser uma família nova, unidos na vida inteira, e não só no corpo.'],
  ['GEN 15:6', 'lhe creditou isso como justiça', 'é linguagem de conta: Deus pôs a confiança de Abrão na conta dele como justiça. Paulo parte desta frase em Romanos 4 e em Gálatas 3:6.'],
  ['EXO 34:6', 'abundante em bondade', `“bondade” ${HESED}`],
  ['DEU 6:4', 'O SENHOR é único', 'a frase hebraica é muito curta e se traduz de mais de um jeito: “o SENHOR é um”, “o SENHOR é único” ou “somente o SENHOR”. Em todos, Israel não divide a adoração com nenhum outro deus.'],
  ['PSA 23:1', 'nada me faltará', 'a frase é curta e fala pela falta que não vai existir. É a confiança de quem tem um pastor assim, e não a promessa de receber tudo o que se deseja.'],
  ['PSA 23:4', 'vale da sombra da morte', 'os estudiosos discutem a palavra hebraica: pode ser “sombra da morte” ou “escuridão profunda”. Por isso a frase serve tanto para a morte quanto para qualquer trecho muito escuro da vida.'],
  ['PSA 23:6', 'casa do SENHOR', '“a casa do SENHOR” é o lugar onde Deus era adorado. A imagem é a de quem deixa de ser visita e passa a morar perto dele.'],
  ['PSA 51:10', 'espírito reto', 'a palavra traduzida por “reto” também quer dizer “firme”. O pedido é por um interior que não volte a vacilar, e não só por pensamentos limpos.'],
  ['PSA 127:2', 'ele dá sono aos seus amados', 'o hebraico permite duas leituras: Deus dá o próprio sono, como descanso, ou dá o necessário enquanto a pessoa dorme.'],
  ['PRO 4:23', 'as fontes da vida', 'a imagem é de uma nascente: o que brota no coração corre para tudo o que a pessoa faz. Na Bíblia, coração é o lugar de pensar e decidir, não só de sentir.'],
  ['PRO 22:6', 'no caminho em que deve andar', 'ao pé da letra, o hebraico diz algo como “segundo o caminho dele”, e discute-se se é o caminho certo ou o jeito próprio da criança. E é um provérbio: mostra como a vida costuma ser, não dá garantia.'],
  ['PRO 29:18', 'revelação', 'a palavra é a que se usa para a visão dada por Deus aos profetas. O versículo fala da falta de orientação vinda de Deus, e não de falta de planos ou metas, como às vezes é citado.'],
  ['JER 29:11', 'pensamentos de paz', '“paz” traduz shalom, que é mais do que falta de guerra: é a vida inteira em ordem, com segurança e bem-estar. A promessa foi feita aos exilados na Babilônia.'],
  ['LAM 3:22', 'das bondades do SENHOR', `“bondades” ${HESED}`],
  ['JON 3:3', 'de três dias de caminhada', 'o texto original diz só isto, sem explicar para que eram os três dias. Pode ser o tempo de cruzar a cidade com os arredores, de dar a volta nela ou de percorrê-la pregando, ou um jeito de dizer que era enorme. Não dá para ter certeza.'],
  ['MIC 6:8', 'amar a misericórdia', `“misericórdia” ${HESED}`],
  ['HAB 2:4', 'viverá pela sua fé', 'a palavra hebraica (emunah) junta fé e fidelidade: confiar em Deus e continuar firme nele. O Novo Testamento cita esta frase em Romanos 1:17, Gálatas 3:11 e Hebreus 10:38.'],
  ['MAT 5:3', 'pobres em espírito', 'são os que reconhecem diante de Deus que não têm com que se garantir. É mais do que modéstia, e não tem a ver com pouca inteligência.'],
  ['JHN 1:14', 'se fez carne', '“carne” é o ser humano de verdade, com corpo, cansaço e morte. A palavra é forte de propósito: Jesus não apenas pareceu humano.'],
  ['ROM 3:25', 'sacrifício expiatório', 'a palavra grega (hilasterion) é a mesma que a Bíblia grega usa para a tampa da arca, onde se aspergia o sangue no Dia da Expiação (Levítico 16). As igrejas dão pesos diferentes a isso: o pecado apagado, a ira de Deus afastada, ou os dois.'],
  ['ROM 12:1', 'culto espiritual', 'a palavra grega (logikos) também pode ser traduzida por “racional” ou “que faz sentido”: entregar a vida inteira é a resposta coerente a tudo o que Deus fez.'],
  ['2CO 5:17', 'nova criação', 'a palavra lembra o começo de Gênesis. Pode ser lida como “essa pessoa é uma nova criação” ou como “há uma nova criação”: maior do que uma mudança interior.'],
  ['PHP 4:13', 'Posso todas as coisas', 'nos versículos anteriores, Paulo fala de saber viver com fartura e com falta: “todas as coisas” são essas situações, e não qualquer conquista.'],
  ['COL 1:15', 'o primogênito de toda a criação', '“primogênito” era o filho com a posição de honra e a herança, e a Bíblia também usa a palavra como título (Salmos 89:27). A maioria dos cristãos lê aqui a posição de Jesus acima de tudo o que existe, e não que ele tenha sido criado; o versículo seguinte diz que tudo foi criado por meio dele.'],
  ['2TI 3:16', 'soprada por Deus', 'é uma palavra grega só (theopneustos), que junta “Deus” e “sopro”. A imagem é a da voz que sai com o fôlego de quem fala.'],
  ['REV 3:20', 'cearei com ele', 'a ceia era a refeição principal, no fim do dia, feita com calma. Comer junto era sinal de amizade e aceitação.'],
]);

/**
 * Palavras que levam a mesma nota em vários versículos, da mais para a menos importante.
 * bpm: como aparece na BPM. tem: se a outra versão já diz isso, não há o que contar.
 * so/fora: passagens em que vale (mesmo formato de src/wiki-topics.mjs).
 */
export const WORD_NOTES = Object.freeze([
  {
    bpm: /\b(?:o|ao|do|seu|meu|teu) ungido\b/i, tem: /ungi|messias|cristo/i,
    so: 'LEV; 1SA; 2SA; 1CH; 2CH; PSA; ISA; LAM; HAB',
    nota: '“ungido” é quem recebia óleo derramado sobre a cabeça ao ser separado por Deus para uma tarefa, como os reis e os sacerdotes. É a palavra hebraica de onde vem “Messias” (em grego, “Cristo”).',
    // Em Isaías, o ungido de 45:1 é um rei estrangeiro.
    extra: { ISA: ' Aqui, de forma surpreendente, ela é dita de um rei persa, que nem conhecia o Deus de Israel; não quer dizer que ele seja o Messias prometido.' },
  },
  {
    bpm: /\bprimogênito\b/i, tem: /primogênit/i, so: 'COL 1:16-18; ROM 8; REV 1',
    nota: '“primogênito” era o filho com a posição de honra e a herança. A Bíblia também usa a palavra como título de quem está acima dos outros (Salmos 89:27).',
  },
  {
    bpm: /\bpropiciação\b|\bexpiação\b|\bsacrifício expiatório\b/i, tem: /propicia|expia/i,
    nota: 'a expiação é o que trata do pecado e abre de novo o caminho até Deus. Em Levítico isso acontecia pelo sangue do sacrifício, que representava a vida (Levítico 17:11).',
  },
  {
    bpm: /\bFilho do [Hh]omem\b/, tem: /filho do homem/i, so: 'MAT; MRK; LUK; JHN',
    // Lucas 9:56: a frase só está em parte dos manuscritos; não foi a tradução que mudou.
    fora: 'LUK 9:56-56',
    nota: '“Filho do Homem” é o jeito como Jesus mais fala de si mesmo. Pode querer dizer apenas “ser humano”, mas lembra a figura de Daniel 7:13–14, que recebe de Deus um reino sem fim.',
  },
  {
    bpm: /\bo Verbo\b/, tem: /verbo/i, so: 'JHN 1',
    nota: '“Verbo” e “Palavra” traduzem o mesmo termo grego, logos. João começa como Gênesis, em que Deus cria falando: Jesus é a Palavra pela qual Deus cria e se mostra.',
  },
  {
    bpm: /\bSeol\b/, tem: /seol/i,
    nota: '“Seol” é o mundo dos mortos no Antigo Testamento, para onde todos vão, bons e maus. Não é o mesmo que inferno.',
  },
  {
    bpm: /\balma vivente\b|\bminha alma\b/i, tem: /alma/i, so: 'GEN 2; PSA; LAM; JOB; ISA; JER',
    nota: '“alma” traduz a palavra hebraica nefesh, que é a pessoa inteira, viva, com fôlego, fome e desejo, e não só uma parte invisível dela.',
  },
  { bpm: /\bamor leal\b/i, tem: /amor leal|aliança/i, nota: `“amor leal” ${HESED}` },
  {
    bpm: /(?<!arca da )\baliança\b/i, tem: /alianç|aliad|pacto/i,
    nota: '“aliança” é um compromisso solene, firmado com juramento e muitas vezes com um sacrifício. Entre Deus e o povo, é um laço de fidelidade, mais do que um contrato.',
  },
  {
    bpm: /\btoda (?:a )?carne\b/i, tem: /carne/i,
    nota: '“toda carne” é um jeito hebraico de dizer todos os seres vivos ou toda a humanidade, lembrando que são frágeis e passam.',
  },
  {
    bpm: /\b(?:a|da|na|à) carne\b/i, tem: /carne|carna/i, so: 'ROM 7:5-6; ROM 8:4-13; GAL 5:13-26; GAL 6:8-8',
    nota: 'aqui “carne” não é o corpo, como se ele fosse mau. É a vida humana voltada para si mesma, vivida sem o Espírito de Deus.',
  },
  {
    bpm: /\bredentor\b|\bredenção\b|\bredimi(?:u|do|da|dos|das|rá|r)?\b/i, tem: /redim|redenç|redentor|resgat/i,
    nota: 'redimir é resgatar pagando um preço ou assumindo um dever, como se fazia para libertar um escravo ou recuperar a terra da família. É salvar assumindo o custo.',
  },
  {
    bpm: /\bjustifica(?:do|da|dos|das|ção|r)?\b/i, tem: /justific|just[oa]s?\b/i, so: 'ROM 3:20-31; ROM 4-5; ROM 8; GAL 2-3; GAL 5; 1CO 6; TIT 3; LUK 18',
    nota: '“justificado” é palavra de tribunal: quer dizer declarado justo pelo juiz.',
  },
  {
    bpm: /\barrepend(?:am-se|ei-vos|a-se|imento|er-se|eram|erem)\b/i, tem: /arrepend/i, so: 'MAT; MRK; LUK; ACT; REV; 2CO; 2PE',
    nota: 'arrepender-se, no Novo Testamento, é mudar de mente e de rumo. É mais do que sentir remorso.',
  },
  {
    bpm: /\btemor d[oe] (?:SENHOR|Deus)\b(?! (?:caiu|veio))|\btem(?:e|em|er|am|a) (?:ao|a) (?:SENHOR|Deus)\b/, tem: /\btem(?:or|e|er|em|ei|iam|ia|am|a|endo|eu|eram|entes?)\b|terror|medo/i,
    nota: 'temer a Deus é reverência: levar a sério quem ele é e viver de acordo. Não é pavor de quem quer fugir.',
  },
  {
    bpm: /\bvaidade\b/i, tem: /vaidade|sopro|vapor/i, so: 'ECC',
    nota: '“vaidade” traduz a palavra hebraica hevel, que é vapor, sopro: algo que existe, mas passa logo e não se consegue segurar. Não é o orgulho com a aparência.',
  },
  {
    bpm: /\bbem-aventurad[oa]s?\b/i, tem: /bem-aventurad/i, so: 'PSA; PRO; ISA; MAT; LUK; JHN; ROM; JAS; REV',
    nota: '“bem-aventurado” é mais do que estar contente: é a boa situação de quem está no caminho que Deus aprova, mesmo quando por fora não parece.',
  },
  {
    bpm: /\bchifres?\b/i, tem: /chifre/i, so: 'PSA 75; PSA 89; PSA 92; PSA 112; PSA 132; PSA 148; 1SA 2; JOB 16; LAM 2; LUK 1; JER 48',
    nota: 'o chifre é imagem de força, tirada do animal que o ergue: levantar o chifre é dar força e honra; quebrá-lo ou pô-lo no pó é perder as duas.',
  },
  {
    bpm: /\bjugo\b/i, tem: /jugo|canga/i, fora: '1SA 6; DEU 21; NUM 19',
    nota: 'o jugo é a peça de madeira que prendia dois animais para puxar carga. Na Bíblia, é imagem de domínio e de peso imposto por alguém.',
  },
  {
    bpm: /\b(?:cin[gj]|fortale)[^.;:]*\blombos\b|\blombos\b[^.;:]*\bcin[gj]/i, tem: /lombos|cintura/i,
    so: 'PRO; NAM 2:1-1; JOB 38; JOB 40; 1KI 18; 2KI 4; 2KI 9; JER 1; EXO 12',
    nota: 'cingir ou fortalecer os lombos era prender a roupa comprida na cintura para trabalhar, correr ou lutar. É imagem de estar pronto.',
  },
  {
    bpm: /\bbraço do SENHOR\b|\b(?:seu|teu|meu) (?:santo |forte |poderoso )?braço\b/i, tem: /braço/i, so: 'EXO; DEU; PSA; ISA; LUK 1',
    // Ali o braço é o do ceifeiro, o do ferreiro e o do pastor que carrega o cordeiro.
    fora: 'ISA 17; ISA 44; ISA 40:11-11',
    nota: 'o “braço” é imagem da força de Deus em ação, a mesma linguagem da saída do Egito.',
  },
]);

/** Notas de versículo prontas para consulta. */
const NOTES_BY_VERSE = new Map(VERSE_NOTES.map(([ref, trecho, nota]) => [ref, { trecho, nota }]));

/** Notas de leitura e de mau uso, com as passagens lidas uma vez. */
const READINGS = READING_NOTES.map(([passagens, tipo, , nota]) => ({ scope: parseWikiScope(passagens), tipo, nota }));

/** Passagens das palavras, lidas uma vez. */
const WORDS = WORD_NOTES.map((item) => ({ ...item, only: parseWikiScope(item.so), except: parseWikiScope(item.fora) }));

/** Oração em que a palavra está, para a IA achar o pedaço certo (até uns 90 caracteres). */
function clauseAround(text, index, length) {
  const before = text.slice(0, index).split(/[.;:!?“”‘’"]/).at(-1);
  const after = text.slice(index + length).split(/[.;:!?“”‘’"]/)[0];
  const left = before.split(' ').slice(-7).join(' ');
  const right = after.split(' ').slice(0, 7).join(' ');
  return `${left}${text.slice(index, index + length)}${right}`.replace(/^[\s,]+|[\s,]+$/g, '');
}

/**
 * Nota do versículo, se houver. Vale para todas as versões.
 * @param {{bookId?: string, chapter: number, verse: number, text: string, bpm?: string}} input Versículo na versão lida e, em outra versão, na BPM.
 * @returns {{nota: string, tipo?: 'leituras'|'uso', trecho?: string, falta?: boolean}|null} No máximo uma nota; falta = o trecho só está na BPM.
 */
export function findVerseNote({ bookId, chapter, verse, text, bpm = '' }) {
  if (!bookId || !text) return null;
  const reading = READINGS.find((item) => inScope(item.scope, { bookId, chapter, verse }));
  if (reading) return { tipo: reading.tipo, nota: reading.nota };
  const own = NOTES_BY_VERSE.get(`${bookId} ${chapter}:${verse}`);
  if (own && text.includes(own.trecho)) return { ...own, falta: false };
  if (own && bpm.includes(own.trecho)) return { ...own, falta: true };
  const place = { bookId, chapter, verse };
  for (const word of WORDS) {
    if ((word.only && !inScope(word.only, place)) || (word.except && inScope(word.except, place))) continue;
    const here = word.bpm.exec(text);
    // Fora do texto lido, só conta se ele também não diz a mesma coisa com outra palavra.
    const match = here ?? (word.tem.test(text) ? null : word.bpm.exec(bpm));
    if (!match) continue;
    return {
      trecho: clauseAround(here ? text : bpm, match.index, match[0].length),
      nota: word.nota + (word.extra?.[bookId] ?? ''),
      falta: !here,
    };
  }
  return null;
}

/**
 * Texto da nota para o pedido à IA.
 * @param {ReturnType<typeof findVerseNote>} note Nota.
 * @returns {string} Duas linhas, ou vazio.
 */
export function formatVerseNote(note) {
  if (!note) return '';
  if (note.tipo) return `${note.tipo === 'uso' ? USE_NOTE_START : READINGS_NOTE_START} ${note.nota}`;
  return `${note.falta ? MISSING_NOTE_START : 'Trecho do versículo:'} “${note.trecho}”\nO que quer dizer: ${note.nota}`;
}
