// Quem fala com quem: o que o app já sabe da Bíblia e diz na mini pregação sem perguntar à IA.
// Módulo puro, sem tela nem rede.
//
// Por que existe: a IA errava justamente isto. Em Mateus 7:6 ela disse que Jesus falava "aos judeus"; em João 3:16,
// "a um grupo"; e chamou João de "um discípulo que amava Jesus", ao contrário do que está escrito. Nas cartas e
// nos discursos compridos, a resposta é sempre a mesma e está no texto: não há por que sortear. No Salmo 23, sem ver o
// título ("Um Salmo de Davi"), ela disse "quem fala é alguém que confia no Senhor".
//
// Só entra aqui o que está escrito na Bíblia ou na introdução do livro (data/introducoes.json). Onde não há
// linha, a IA responde com o trecho na frente, e a conferência do plano revisa.
// test/vozes.test.mjs confere cada trecho com o texto da Bíblia.

/** Os três amigos: vale a pena avisar, porque frase deles costuma ser citada como se fosse de Deus. */
const friend = (name) => `Quem fala é ${name}, amigo de Jó. No fim do livro, Deus repreende ${name} e os outros dois amigos, porque eles não falaram de Deus o que era certo (Jó 42:7).`;
const JOB = 'Quem fala é Jó, que perdeu os filhos, os bens e a saúde, e responde aos amigos.';
const letterTo = (church) => `Jesus manda esta mensagem à igreja de ${church}, por meio de João.`;

/**
 * Discursos em que quem ouve costuma estar longe do versículo: [livro, começo, fim, frase]. Os de Jesus só valem
 * para versículo com fala dele (marcada no arquivo da BPM): no meio deles, às vezes outra pessoa pergunta.
 */
export const SPEECHES = Object.freeze([
  ['MAT', '5:3', '7:27', 'Jesus está num monte, ensinando os seus discípulos, com uma multidão ouvindo.'],
  ['MAT', '10:5', '10:42', 'Jesus fala aos doze discípulos, antes de enviá-los para pregar.'],
  ['MAT', '13:3', '13:9', 'Jesus está num barco, à beira-mar, e conta parábolas à multidão que ouve da praia.'],
  ['MAT', '13:11', '13:23', 'Os discípulos perguntaram por que Jesus falava por parábolas, e ele responde a eles.'],
  ['MAT', '13:24', '13:33', 'Jesus está num barco, à beira-mar, e conta parábolas à multidão que ouve da praia.'],
  ['MAT', '13:37', '13:52', 'Em casa, já sem a multidão, Jesus fala aos seus discípulos.'],
  ['MAT', '18:3', '18:20', 'Os discípulos perguntaram quem é o maior no Reino dos Céus, e Jesus responde a eles.'],
  ['MAT', '18:22', '18:35', 'Pedro perguntou quantas vezes devia perdoar o irmão, e Jesus responde a ele.'],
  ['MAT', '23:2', '23:36', 'Jesus fala à multidão e aos seus discípulos sobre os escribas e os fariseus.'],
  ['MAT', '24:4', '25:46', 'Jesus está no Monte das Oliveiras com os seus discípulos, que perguntaram sobre a sua vinda e o fim dos tempos.'],
  ['MRK', '13:5', '13:37', 'Jesus está no monte das Oliveiras com Pedro, Tiago, João e André, que perguntaram sobre o que ainda ia acontecer.'],
  ['LUK', '6:20', '6:49', 'Jesus está num lugar plano e fala aos seus discípulos, com muita gente ouvindo.'],
  ['LUK', '12:22', '12:40', 'Jesus fala aos seus discípulos, com uma multidão em volta.'],
  ['LUK', '15:4', '15:32', 'Os fariseus e os escribas criticavam Jesus por receber pecadores, e ele responde com parábolas.'],
  ['JHN', '3:3', '3:21', 'Jesus fala com Nicodemos, um líder dos judeus que foi vê-lo de noite.'],
  ['JHN', '4:7', '4:26', 'Jesus fala com uma mulher de Samaria, à beira de um poço.'],
  ['JHN', '4:32', '4:38', 'Os discípulos insistem para Jesus comer, e ele responde a eles.'],
  ['JHN', '5:19', '5:47', 'Jesus responde aos judeus que queriam matá-lo, porque ele chamava Deus de seu Pai.'],
  ['JHN', '6:26', '6:58', 'Jesus fala com a multidão que foi procurá-lo em Cafarnaum.'],
  ['JHN', '10:1', '10:18', 'Jesus fala a alguns fariseus que estavam com ele.'],
  ['JHN', '10:25', '10:38', 'No templo, os judeus pediram a Jesus que dissesse se era o Cristo, e ele responde a eles.'],
  ['JHN', '13:12', '13:20', 'Depois de lavar os pés dos discípulos, Jesus fala com eles.'],
  ['JHN', '13:31', '16:33', 'Na noite em que seria preso, Jesus fala aos seus discípulos.'],
  ['JHN', '17:1', '17:26', 'Na noite em que seria preso, Jesus ora ao Pai.'],
  ['REV', '2:1', '2:7', letterTo('Éfeso')],
  ['REV', '2:8', '2:11', letterTo('Esmirna')],
  ['REV', '2:12', '2:17', letterTo('Pérgamo')],
  ['REV', '2:18', '2:29', letterTo('Tiatira')],
  ['REV', '3:1', '3:6', letterTo('Sardes')],
  ['REV', '3:7', '3:13', letterTo('Filadélfia')],
  ['REV', '3:14', '3:22', letterTo('Laodiceia')],
  // Jó é uma conversa de 40 capítulos, e o nome de quem fala só aparece no começo de cada resposta.
  ['JOB', '3:1', '3:26', 'Quem fala é Jó, que perdeu os filhos, os bens e a saúde.'],
  ['JOB', '4:1', '5:27', friend('Elifaz')],
  ['JOB', '6:1', '7:21', JOB],
  ['JOB', '8:1', '8:22', friend('Bildade')],
  ['JOB', '9:1', '10:22', JOB],
  ['JOB', '11:1', '11:20', friend('Zofar')],
  ['JOB', '12:1', '14:22', JOB],
  ['JOB', '15:1', '15:35', friend('Elifaz')],
  ['JOB', '16:1', '17:16', JOB],
  ['JOB', '18:1', '18:21', friend('Bildade')],
  ['JOB', '19:1', '19:29', JOB],
  ['JOB', '20:1', '20:29', friend('Zofar')],
  ['JOB', '21:1', '21:34', JOB],
  ['JOB', '22:1', '22:30', friend('Elifaz')],
  ['JOB', '23:1', '24:25', JOB],
  ['JOB', '25:1', '25:6', friend('Bildade')],
  ['JOB', '26:1', '31:40', JOB],
  ['JOB', '32:6', '37:24', 'Quem fala é Eliú, um homem mais novo que ouvia a conversa entre Jó e os três amigos.'],
  ['JOB', '38:1', '40:2', 'Deus responde a Jó do meio do redemoinho.'],
  ['JOB', '40:3', '40:5', 'Quem fala é Jó, depois de ouvir a Deus.'],
  ['JOB', '40:6', '41:34', 'Deus responde a Jó do meio do redemoinho.'],
  ['JOB', '42:1', '42:6', 'Quem fala é Jó, depois de ouvir a Deus.'],
]);

const DAVID = 'Este é um salmo de Davi, que foi rei de Israel.';
const ASAPH = 'Este é um salmo de Asafe, de uma família de cantores do templo.';
const KORAH = 'Este é um salmo dos filhos de Corá, uma família que cantava e servia no templo.';
const PILGRIMS = 'para quem subia a Jerusalém';

/**
 * De quem é cada salmo, conforme o título que ele traz na própria Bíblia ("Um Salmo de Davi, quando fugia de seu filho
 * Absalão"): [frase, salmos]. O título não está nos arquivos que o app lê, por isso fica aqui. Os salmos sem nome no
 * título não estão na lista: neles, a IA responde.
 */
export const PSALMS = Object.freeze([
  // Os que o título situa na vida de Davi.
  ['Este é um salmo de Davi, de quando ele fugia do próprio filho, Absalão.', [3]],
  ['Este é um salmo de Davi, que ele cantou a Deus por causa do que dizia Cuxe, um homem da tribo de Benjamim.', [7]],
  ['Este é um salmo de Davi, do dia em que Deus o livrou de Saul e de todos os seus inimigos.', [18]],
  ['Este é um salmo de Davi, que cuidou de ovelhas antes de ser rei de Israel.', [23]],
  ['Este é um salmo de Davi, de quando ele se fingiu de louco diante de Abimeleque, que o expulsou.', [34]],
  ['Este é um salmo de Davi, de quando o profeta Natã foi procurá-lo, depois do pecado dele com Bate-Seba.', [51]],
  ['Este é um salmo de Davi, de quando Doegue contou ao rei Saul por onde ele tinha passado.', [52]],
  ['Este é um salmo de Davi, de quando contaram ao rei Saul onde ele estava escondido.', [54]],
  ['Este é um salmo de Davi, de quando os filisteus o prenderam na cidade de Gate.', [56]],
  ['Este é um salmo de Davi, de quando ele fugia do rei Saul e estava numa caverna.', [57, 142]],
  ['Este é um salmo de Davi, de quando o rei Saul mandou vigiar a casa dele para matá-lo.', [59]],
  ['Este é um salmo de Davi, de quando ele estava em guerra com os povos vizinhos.', [60]],
  ['Este é um salmo de Davi, de quando ele estava no deserto de Judá.', [63]],
  // Os cânticos das subidas.
  [`Este salmo é um cântico de peregrinação, ${PILGRIMS}.`, [120, 121, 123, 125, 126, 128, 129, 130, 132, 134]],
  [`Este é um salmo de Davi, um cântico de peregrinação ${PILGRIMS}.`, [122, 124, 131, 133]],
  [`Este é um salmo de Salomão, filho de Davi, um cântico de peregrinação ${PILGRIMS}.`, [127]],
  // Só o nome.
  [DAVID, [
    4, 5, 6, 8, 9, 11, 12, 13, 14, 15, 16, 17, 19, 20, 21, 22, 24, 25, 26, 27, 28, 29, 30, 31, 32, 35, 36, 37, 38, 39, 40, 41, 53, 55, 58,
    61, 62, 64, 65, 68, 69, 70, 86, 101, 103, 108, 109, 110, 138, 139, 140, 141, 143, 144, 145,
  ]],
  [KORAH, [42, 44, 45, 46, 47, 48, 49, 84, 85, 87]],
  ['Este é um salmo dos filhos de Corá, escrito por Hemã, o ezraíta.', [88]],
  [ASAPH, [50, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83]],
  ['Este é um salmo de Salomão, filho de Davi e rei de Israel.', [72]],
  ['Este é um salmo de Etã, o ezraíta.', [89]],
  ['Este salmo é uma oração de Moisés, homem de Deus.', [90]],
  ['Este salmo é a oração de alguém aflito e abatido, que leva a sua queixa a Deus.', [102]],
]);

/** Livros escritos por alguém para alguém: a frase vale para o livro inteiro. */
export const LETTERS = Object.freeze({
  ROM: 'Paulo escreve aos cristãos de Roma, que ele ainda não conhecia pessoalmente.',
  '1CO': 'Paulo escreve à igreja de Corinto, que ele tinha fundado alguns anos antes.',
  '2CO': 'Paulo escreve de novo à igreja de Corinto.',
  GAL: 'Paulo escreve às igrejas da Galácia, confundidas por outros mestres depois que ele saiu de lá.',
  EPH: 'Da prisão, Paulo escreve aos cristãos de Éfeso.',
  PHP: 'Da prisão, Paulo escreve à igreja de Filipos, a primeira que ele fundou na Europa.',
  COL: 'Da prisão, Paulo escreve à igreja de Colossos, que ele não conhecia pessoalmente.',
  '1TH': 'Paulo escreve à igreja de Tessalônica, de onde precisou sair às pressas.',
  '2TH': 'Paulo escreve de novo à igreja de Tessalônica.',
  '1TI': 'Paulo escreve a Timóteo, seu companheiro, que cuidava da igreja de Éfeso.',
  '2TI': 'Preso e à espera da morte, Paulo escreve a Timóteo, a quem chama de filho.',
  TIT: 'Paulo escreve a Tito, que ele deixou em Creta para cuidar das igrejas de lá.',
  PHM: 'Da prisão, Paulo escreve a Filemom, um cristão que recebia a igreja em casa.',
  HEB: 'Esta carta foi escrita a cristãos que conheciam bem o Antigo Testamento, e não se sabe quem a escreveu.',
  JAS: 'Tiago escreve a cristãos judeus que viviam espalhados, longe da sua terra.',
  '1PE': 'Pedro escreve a cristãos espalhados, que eram insultados por causa da fé.',
  '2PE': 'Pedro escreve aos cristãos, sabendo que vai morrer em breve.',
  '1JN': 'O apóstolo João, segundo a tradição, escreve a igrejas que chama com carinho de “filhinhos”.',
  '2JN': 'Quem escreve se apresenta como “o presbítero” e fala a uma senhora e aos filhos dela.',
  '3JN': 'Quem escreve se apresenta como “o presbítero” e fala a Gaio, um cristão que recebia bem os irmãos de fora.',
  JUD: 'Judas, irmão de Tiago, e não o que traiu Jesus, escreve aos cristãos.',
  REV: 'João, exilado na ilha de Patmos por causa da fé, conta o que viu e ouviu.',
});

/** Dito quando se sabe que é Jesus, mas não com quem ele fala. */
export const JESUS_SPEAKS = 'Quem fala aqui é Jesus.';

/** "13:31" vira um número que dá para comparar. */
const placeOf = (text) => {
  const [chapter, verse] = text.split(':').map(Number);
  return chapter * 1000 + verse;
};

/**
 * O que o app sabe sobre quem fala num versículo.
 * @param {{bookId?: string, chapter: number, verse: number, jesus?: boolean}} place Versículo; jesus diz se há fala dele no texto.
 * @returns {{line: string, jesus: boolean}} line: frase pronta, ou vazio quando o app não sabe tudo; jesus: é ele quem fala.
 */
export function readVoice({ bookId, chapter, verse, jesus = false }) {
  const place = chapter * 1000 + verse;
  const speech = SPEECHES.find(([id, from, to]) => id === bookId && place >= placeOf(from) && place <= placeOf(to) && (jesus || id === 'JOB'));
  const psalm = bookId === 'PSA' ? PSALMS.find(([, chapters]) => chapters.includes(chapter))?.[0] : undefined;
  return { line: speech?.[3] ?? psalm ?? (Object.hasOwn(LETTERS, bookId ?? '') ? LETTERS[bookId] : ''), jesus: Boolean(jesus) };
}
