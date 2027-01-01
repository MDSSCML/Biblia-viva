// Páginas dos planos de leitura (planos/): endereço, título e abertura de cada um.
// Os dias e as leituras são os do app (data/planos.json), e a folha em PDF é desenhada por folhas/folha.mjs.
//
// {ano}: não escreva o ano nos textos. O gerador põe no lugar o ano certo de cada plano (planCalendar, em
// src/plans.mjs), e, quando o ano vira, a própria página troca sozinha (folhas/ano.mjs).
//
// Campos: id (endereço, não mude depois de publicado), titulo, busca, descricao, foto, abertura e veja, como em
// temas.mjs, e datas: 'ano' (de 1º de janeiro a 31 de dezembro) ou 'epoca' (a partir do dia certo daquela época).

export const PLANOS = {
  'biblia-1-ano': {
    id: 'biblia-em-1-ano',
    titulo: 'Plano de leitura bíblica {ano}: a Bíblia em 1 ano',
    busca: 'Plano de leitura da Bíblia {ano}: PDF para imprimir',
    descricao: 'Baixe grátis o plano de leitura da Bíblia {ano} em PDF para imprimir: uma folha, frente e verso, com quadradinhos. A Bíblia inteira em 1 ano, dia a dia.',
    foto: 'sol-na-montanha',
    datas: 'ano',
    abertura: [
      'De Gênesis a Apocalipse, na ordem da Bíblia, em 365 dias. Cada dia pede uns dez minutos. Se perder um dia, não volte correndo: leia o de hoje e recupere o outro quando der.',
      'Você pode imprimir a lista e marcar os quadradinhos, ou seguir pelo aplicativo, que guarda onde você parou.',
    ],
    veja: { devocionais: ['o-caminho-mais-comprido'], planos: ['nt-90', 'marcos-16'], temas: ['fe'], passagens: ['josue-1-9'] },
  },
  'nt-90': {
    id: 'novo-testamento-em-90-dias',
    titulo: 'Plano de leitura em 3 meses: o Novo Testamento em 90 dias',
    busca: 'Plano de leitura em 3 meses: Novo Testamento',
    descricao: 'Plano de leitura bíblica em 3 meses: os 27 livros do Novo Testamento em 90 dias, do nascimento de Jesus ao Apocalipse, com uma folha em PDF para imprimir.',
    foto: 'estrada',
    abertura: [
      'Do nascimento de Jesus ao Apocalipse, em três meses. São uns nove minutos por dia, e no fim você terá lido os 27 livros do Novo Testamento.',
      'Comece no dia que quiser. A lista vale para qualquer mês do ano.',
    ],
    veja: { devocionais: ['brasas-na-praia'], planos: ['marcos-16', 'biblia-1-ano'], temas: ['volta-de-jesus'], passagens: ['romanos-12-2', 'galatas-2-20'] },
  },
  'salmos-30': {
    id: 'salmos-em-30-dias',
    titulo: 'Plano de leitura: os 150 Salmos em 30 dias',
    busca: 'Plano de leitura: os 150 Salmos em 30 dias',
    descricao: 'Plano para ler os 150 Salmos em 30 dias, em porções de tamanho parecido, uns sete minutos por dia. Com uma folha em PDF para imprimir.',
    foto: 'estrelas',
    abertura: [
      'Os Salmos são o livro de orações da Bíblia. Há louvor, reclamação, medo, saudade e gratidão, às vezes na mesma página. Em trinta dias dá para passar por todos.',
      'Um jeito bom de ler: escolha uma frase do dia e repita como oração.',
    ],
    veja: { devocionais: ['nao-esqueca-nenhum'], planos: ['proverbios-31'], temas: ['oracao', 'gratidao'], passagens: ['salmo-91', 'salmo-23', 'salmo-121'] },
  },
  'proverbios-31': {
    id: 'proverbios-em-31-dias',
    titulo: 'Plano de leitura: Provérbios em 31 dias',
    busca: 'Plano de leitura: Provérbios em 31 dias',
    descricao: 'Um capítulo de Provérbios por dia, durante um mês: conselhos curtos sobre trabalho, amizade, dinheiro e família. Dois minutos por dia, com PDF para imprimir.',
    foto: 'janela',
    abertura: [
      'Provérbios tem 31 capítulos, um para cada dia do mês. É só olhar o calendário: no dia 5, leia o capítulo 5.',
      'São dois minutos por dia. Muita gente repete o plano todos os meses e sempre acha um conselho que não tinha visto.',
    ],
    veja: { devocionais: ['o-caminho-mais-comprido'], planos: ['salmos-30'], temas: ['amizade', 'raiva', 'familia'], passagens: ['dez-mandamentos'] },
  },
  'marcos-16': {
    id: 'marcos-em-16-dias',
    titulo: 'Por onde começar a ler a Bíblia: Marcos em 16 dias',
    busca: 'Por onde começar a ler a Bíblia: Marcos em 16 dias',
    descricao: 'Vai ler a Bíblia pela primeira vez? Comece por Marcos, o Evangelho mais curto: um capítulo por dia, uns quatro minutos, com a folha em PDF para imprimir.',
    foto: 'lago-parado',
    abertura: [
      'Para quem nunca leu a Bíblia, Marcos é um bom começo. É o Evangelho mais curto e o mais rápido no ritmo: Jesus ensina, cura, acalma a tempestade e caminha até a cruz e o túmulo vazio.',
      'Leia um capítulo por dia. Se uma parte ficar confusa, siga em frente. Muita coisa se explica no capítulo seguinte.',
    ],
    veja: { devocionais: ['jesus-dormia-no-barco'], planos: ['nt-90', 'biblia-1-ano'], temas: ['evangelizar', 'fe'], passagens: ['joao-3-16'] },
  },
  'quaresma-40': {
    id: 'quaresma-em-40-dias',
    titulo: 'Quaresma {ano}: leitura da Bíblia em 40 dias',
    busca: 'Quaresma {ano}: leitura da Bíblia em 40 dias',
    descricao: 'Plano de leitura da Bíblia para a Quaresma de {ano}: 40 dias, um capítulo por dia, do deserto ao caminho da cruz, desde a Quarta-feira de Cinzas. Com PDF.',
    foto: 'duna',
    datas: 'epoca',
    abertura: [
      'Quarenta dias de leitura antes da Páscoa: o deserto, o arrependimento, a oração, o caminho da cruz e o amor que vai até o fim. É um capítulo por dia, uns três minutos.',
      'As igrejas protestantes vivem este tempo de jeitos diferentes, e algumas nem o marcam no calendário. O plano serve para qualquer pessoa que queira chegar à Páscoa com a Bíblia aberta.',
    ],
    veja: { devocionais: ['levante-se-e-coma', 'ele-bate-na-porta'], planos: ['semana-santa-8'], temas: ['santa-ceia'], passagens: ['salmo-91', 'galatas-2-20'] },
  },
  'semana-santa-8': {
    id: 'semana-santa-em-8-dias',
    titulo: 'Semana Santa {ano}: leitura da Bíblia em 8 dias',
    busca: 'Semana Santa {ano}: leitura bíblica em 8 dias',
    descricao: 'Leitura da Bíblia para a Semana Santa de {ano}, do Domingo de Ramos à Páscoa: um capítulo por dia sobre a última semana de Jesus em Jerusalém.',
    foto: 'vale',
    datas: 'epoca',
    abertura: [
      'Um capítulo para cada dia da última semana de Jesus em Jerusalém: a entrada na cidade, o templo, a ceia, a cruz, o silêncio do sábado e o túmulo vazio.',
      'Se puder, leia com alguém. São uns quatro minutos por dia.',
    ],
    veja: { devocionais: ['brasas-na-praia', 'nos-esperavamos'], planos: ['quaresma-40', 'marcos-16'], temas: ['santa-ceia', 'amor'], passagens: ['joao-3-16'] },
  },
  'pentecostes-7': {
    id: 'pentecostes-em-7-dias',
    titulo: 'Pentecostes {ano}: leitura da Bíblia em 7 dias',
    busca: 'Pentecostes {ano}: leitura bíblica em 7 dias',
    descricao: 'Sete dias de leitura da Bíblia até o Pentecostes de {ano}: a promessa do Espírito Santo, das palavras dos profetas às de Jesus, até Atos 2.',
    foto: 'nuvens-no-mar',
    datas: 'epoca',
    abertura: [
      'Pentecostes lembra o dia em que o Espírito Santo desceu sobre os discípulos, cinquenta dias depois da Páscoa. Este plano segue a promessa desde os profetas até Atos 2.',
      'São sete capítulos, uns quatro minutos por dia, e o último cai no domingo de Pentecostes.',
    ],
    veja: { devocionais: ['o-caminho-mais-comprido', 'duas-portas-fechadas'], planos: ['nt-90'], temas: ['espirito-santo', 'batismo'], passagens: ['romanos-12-2'] },
  },
  'maes-7': {
    id: 'dia-das-maes-em-7-dias',
    titulo: 'Dia das Mães: 7 histórias de mães na Bíblia',
    busca: 'Dia das Mães: 7 histórias de mães na Bíblia',
    descricao: 'Sete histórias de mães na Bíblia para ler na semana do Dia das Mães: Sara e Agar, a mãe de Moisés, Ana, Noemi, a mulher de Provérbios 31, Maria e Isabel.',
    foto: 'nao-me-esquecas',
    datas: 'epoca',
    abertura: [
      'Mães que esperaram, que esconderam um bebê no rio, que perderam, que oraram sem voz. A Bíblia conta a história delas sem enfeitar.',
      'São sete dias, uns três minutos por dia. O último cai no Dia das Mães.',
    ],
    veja: { devocionais: ['uma-oracao-sem-voz', 'o-poco-que-ela-nao-via'], planos: ['pais-7'], temas: ['mulher', 'filhos'], passagens: ['salmo-139'] },
  },
  'pais-7': {
    id: 'dia-dos-pais-em-7-dias',
    titulo: 'Dia dos Pais: 7 textos sobre pais na Bíblia',
    busca: 'Dia dos Pais: 7 textos sobre pais na Bíblia',
    descricao: 'Sete textos sobre pais na Bíblia para a semana do Dia dos Pais: Abraão, Jacó, Davi, José de Nazaré, o pai do filho que volta e Deus como Pai.',
    foto: 'campo',
    datas: 'epoca',
    abertura: [
      'Abraão, Jacó, Davi, José de Nazaré e o pai que correu ao encontro do filho. Alguns acertaram, outros erraram muito, e a Bíblia conta as duas coisas.',
      'São sete dias, uns três minutos por dia. O último, no Dia dos Pais, fala de Deus como Pai.',
    ],
    veja: { devocionais: ['quando-ainda-estava-longe', 'jose-chorou-alto'], planos: ['maes-7'], temas: ['filhos', 'familia'], passagens: ['josue-1-9'] },
  },
  'natal-7': {
    id: 'natal-em-7-dias',
    titulo: 'Natal na Bíblia: o nascimento de Jesus em 7 dias',
    busca: 'Natal na Bíblia: o nascimento de Jesus em 7 dias',
    descricao: 'A história do Natal na Bíblia em sete dias: as promessas dos profetas, o anjo e Maria, o nascimento em Belém, os magos e o Verbo que se fez carne.',
    foto: 'areia-e-estrelas',
    datas: 'epoca',
    abertura: [
      'Onde está o nascimento de Jesus na Bíblia? Em Lucas 2 e em Mateus 1 e 2. Este plano começa antes, nas promessas dos profetas, e termina com João, que conta quem era aquele menino.',
      'São sete capítulos, uns quatro minutos por dia. Bom para ler em família, perto do Natal ou em qualquer época.',
    ],
    veja: { devocionais: ['nao-esqueca-nenhum'], planos: ['marcos-16'], temas: ['familia', 'esperanca'], passagens: ['joao-3-16'] },
  },
  'ansiedade-7': {
    id: 'ansiedade-em-7-dias',
    titulo: 'Plano de leitura para a ansiedade: 7 dias',
    busca: 'Plano de leitura para a ansiedade: 7 dias',
    descricao: 'Plano de leitura da Bíblia para dias de ansiedade: sete textos curtos, do Salmo 23 ao Salmo 121, um por dia, uns dois minutos cada, para ler com calma.',
    foto: 'mar-calmo',
    abertura: [
      'Sete textos para dias pesados: o pastor que cuida, o convite a não viver pelo amanhã e a paz que guarda o coração.',
      'Leia sempre no mesmo horário, se conseguir. Dois minutos bastam.',
    ],
    veja: { devocionais: ['jesus-dormia-no-barco', 'marta-marta', 'com-a-porta-trancada'], planos: ['esperanca-7'], temas: ['ansiedade', 'paz'], passagens: ['salmo-23', 'salmo-46'] },
  },
  'esperanca-7': {
    id: 'esperanca-em-7-dias',
    titulo: 'Plano de leitura: sete dias de esperança',
    busca: 'Plano de leitura: sete dias de esperança',
    descricao: 'Um plano curto para voltar a ler a Bíblia: sete dias de esperança, um capítulo por dia, de João 1 a Romanos 8, uns três minutos cada, com PDF para imprimir.',
    foto: 'cachoeira',
    abertura: [
      'Uma semana para criar espaço na rotina e voltar a ler a Bíblia. São sete capítulos conhecidos, um por dia, que falam de começo, coragem, amor e esperança.',
      'Se um dia ficar para trás, siga do ponto em que parou.',
    ],
    veja: { devocionais: ['brasas-na-praia', 'uma-oracao-sem-voz', 'dois-anos-inteiros'], planos: ['ansiedade-7', 'marcos-16'], temas: ['esperanca', 'forca'], passagens: ['jeremias-29-11', 'josue-1-9'] },
  },
};
