// Páginas "Palavras difíceis e medidas" (palavras/): uma para cada grupo do glossário do app.
// As explicações das palavras são as do app (src/glossary-data.mjs). Aqui ficam só o título, a abertura, as
// perguntas e as palavras a mais, que aparecem na página e não no leitor do app.
//
// Os títulos e as perguntas saíram do que as pessoas digitam na busca do Google no Brasil ("quanto vale um talento
// na Bíblia", "na Bíblia o que significa iniquidade"). Consulta de 29/12/2026.
//
// Campos:
// - grupo: id do grupo em GLOSSARY_CATEGORIES.
// - id: endereço da página (palavras/<id>.html). Não mude depois de publicado.
// - titulo, busca, descricao, foto: iguais aos de temas.mjs.
// - abertura: um parágrafo.
// - perguntas: [pergunta, resposta]. As contas usam os valores do glossário (o teste confere).
// - extras: palavras só da página: { id, termo, resumo, ler }.

export const PALAVRAS = [
  {
    grupo: 'comprimento',
    id: 'medidas-de-comprimento',
    titulo: 'Medidas de comprimento da Bíblia em metros',
    busca: 'Quanto mede um côvado? Medidas da Bíblia em metros',
    descricao: 'Quanto mede um côvado, um palmo, um estádio e uma milha da Bíblia em metros, com exemplos: a arca de Noé, a altura de Golias e o caminho de um sábado.',
    foto: 'estrada',
    abertura: ['As pessoas mediam com o que tinham à mão, e muitas vezes era a própria mão: o palmo, os dedos, o antebraço. Por isso as medidas mudavam um pouco de um lugar para outro, e os valores abaixo são aproximados.'],
    perguntas: [
      ['Quanto mede um côvado em metros?', 'Cerca de 45 centímetros, do cotovelo até a ponta do dedo médio. Para converter, multiplique o número de côvados por 0,45.'],
      ['Qual era o tamanho da arca de Noé em metros?', 'Gênesis 6:15 fala em 300 côvados de comprimento, 50 de largura e 30 de altura. Dá cerca de 135 metros de comprimento, 22,5 de largura e 13,5 de altura.'],
      ['Qual era a altura de Golias?', '1 Samuel 17:4 fala em seis côvados e um palmo, perto de 2,90 metros. Alguns manuscritos muito antigos trazem quatro côvados e um palmo, perto de 2 metros.'],
    ],
  },
  {
    grupo: 'volume',
    id: 'medidas-de-volume',
    titulo: 'Medidas de volume da Bíblia em litros',
    busca: 'Medidas da Bíblia em litros: efa, ômer, bato e him',
    descricao: 'Quanto é um efa, um ômer, um bato, um him e uma metreta em litros, com exemplos da Bíblia: o maná do deserto, as talhas de Caná e a cevada de Rute.',
    foto: 'plantacao',
    abertura: ['Para vender trigo, azeite e vinho, cada povo tinha as suas vasilhas. As contas abaixo são aproximadas e ajudam a imaginar a cena: quanto maná cabia em cada tenda, quanto vinho havia em Caná.'],
    perguntas: [
      ['Quanto é um efa em litros?', 'Cerca de 22 litros, o tamanho de um balde grande. Um efa tem dez ômeres.'],
      ['Quanto maná cada pessoa recolhia?', 'Um ômer por dia, cerca de 2,2 litros (Êxodo 16:16). No sexto dia, o dobro, para descansar no sábado (Êxodo 16:22).'],
      ['Quanto vinho havia nas talhas de Caná?', 'João 2:6 fala de seis talhas de pedra, com duas ou três metretas cada uma. São uns 80 a 120 litros por talha, perto de 470 a 700 litros ao todo.'],
    ],
  },
  {
    grupo: 'dinheiro',
    id: 'dinheiro-e-pesos',
    titulo: 'Dinheiro e pesos da Bíblia: quanto valia cada um',
    busca: 'Quanto vale um talento na Bíblia? E um denário?',
    descricao: 'Quanto vale um talento, um denário, um siclo, um estáter e um quadrante na Bíblia, em dias de trabalho e em gramas, com exemplos das parábolas de Jesus.',
    foto: 'duna',
    abertura: ['Antes das moedas, a prata e o ouro eram pesados. Por isso a mesma palavra às vezes é peso e às vezes é dinheiro. Para entender quanto valia, o melhor caminho é comparar com o trabalho: um denário era o pagamento de um dia no campo (Mateus 20:2).'],
    perguntas: [
      ['Quanto vale um talento na Bíblia?', 'Nas parábolas de Jesus, uns 6.000 denários, o pagamento de cerca de vinte anos de trabalho. Como peso, no Antigo Testamento, um talento tinha cerca de 34 quilos.'],
      ['Quanto é um talento em reais?', 'Não existe um câmbio exato. Para ter uma ideia, pense em quanto um trabalhador ganha hoje por dia e multiplique por 6.000. Com uma diária de 100 reais, dá 600 mil reais.'],
      ['Quanto valem 100 denários?', 'Cem dias de trabalho, mais de três meses de pagamento. É a dívida menor da parábola de Mateus 18:23-35. A outra, de dez mil talentos, ninguém conseguiria pagar.'],
      ['Quanto vale um siclo?', 'Como peso, cerca de 11,4 gramas. Era a principal medida para pesar prata e ouro na hora de pagar.'],
    ],
  },
  {
    grupo: 'tempo',
    id: 'horas-e-festas',
    titulo: 'Horas e festas da Bíblia',
    busca: 'Festas da Bíblia: Páscoa, Pentecostes e outras',
    descricao: 'O que eram a Páscoa, o Pentecostes, a Festa dos Tabernáculos, o Purim e o Dia da Expiação, e como se contavam as horas e as vigílias da noite na Bíblia.',
    foto: 'estrelas',
    abertura: ['O calendário de Israel contava uma história. Cada festa lembrava alguma coisa que Deus tinha feito. E o dia era medido pelo sol, sem relógio na parede.'],
    perguntas: [
      ['Hora terceira, sexta e nona: que horas eram?', 'A hora terceira era perto das nove da manhã, a sexta era perto do meio-dia e a nona era perto das três da tarde. O dia era contado a partir do nascer do sol, por volta das seis.'],
      ['O que se comemorava na Páscoa da Bíblia?', 'A saída de Israel do Egito, na noite em que as casas marcadas com o sangue do cordeiro foram poupadas (Êxodo 12:13). Jesus morreu e ressuscitou na semana da Páscoa.'],
    ],
  },
  {
    grupo: 'culto',
    id: 'culto-e-templo',
    titulo: 'Palavras do culto e do templo na Bíblia',
    busca: 'Arca da aliança, éfode e outras palavras do templo',
    descricao: 'O que eram a arca da aliança, o éfode, o holocausto, o dízimo, o maná e a circuncisão: palavras do culto e do templo explicadas em linguagem simples.',
    foto: 'luz-na-mata',
    abertura: ['Muita palavra difícil da Bíblia vem do tabernáculo e do templo, os lugares onde Israel se encontrava com Deus. Sabendo o que era cada coisa, livros como Êxodo, Levítico e Hebreus ficam bem mais claros.'],
    perguntas: [
      ['O que significa circuncisão na Bíblia?', 'É a retirada da pele do prepúcio, feita nos meninos aos oito dias de vida, como sinal da aliança de Deus com Abraão (Gênesis 17:10-12). Paulo ensina que o que vale diante de Deus é a do coração (Romanos 2:29).'],
      ['O que havia dentro da arca da aliança?', 'As tábuas dos Dez Mandamentos. Hebreus 9:4 lembra também o vaso com maná e a vara de Arão. Ela ficava no Lugar Santíssimo e era o sinal da presença de Deus no meio do povo.'],
    ],
  },
  {
    grupo: 'pessoas',
    id: 'pessoas-e-grupos',
    titulo: 'Pessoas e grupos da Bíblia',
    busca: 'Fariseus, saduceus e publicanos: quem eram?',
    descricao: 'Quem eram os fariseus, os saduceus, os escribas, os publicanos, os samaritanos e os gentios da Bíblia, e o que faziam um centurião, um bispo e um diácono.',
    foto: 'nilo',
    abertura: ['Fariseu, publicano, centurião. Os Evangelhos citam esses nomes sem explicar, porque todo mundo da época sabia. Quando a gente descobre quem era cada um, as conversas de Jesus ganham outro peso.'],
    perguntas: [
      ['Qual é a diferença entre fariseus e saduceus?', 'Os fariseus seguiam com rigor a lei e as tradições dos antigos e criam na ressurreição. Os saduceus eram ligados às famílias dos sacerdotes e não criam nela (Atos 23:8).'],
      ['Por que o povo não gostava dos publicanos?', 'Porque eles cobravam impostos para os romanos, e muitos cobravam mais do que deviam. Jesus chamou um deles, Mateus, para andar com ele (Mateus 9:9).'],
    ],
  },
  {
    grupo: 'fe',
    id: 'palavras-da-fe',
    titulo: 'Palavras da fé explicadas',
    busca: 'Iniquidade, graça e anátema: o que significam?',
    descricao: 'O que significam iniquidade, graça, misericórdia, anátema, redenção, justificação, hosana e aleluia na Bíblia, em linguagem simples e com um versículo.',
    foto: 'clareira',
    abertura: ['Algumas palavras a gente ouve na igreja a vida inteira e nunca pergunta o que querem dizer. Aqui elas aparecem em poucas linhas, cada uma com um versículo para ver a palavra em uso.'],
    perguntas: [
      ['O que significa iniquidade na Bíblia?', 'É a maldade que entorta a vida: o que é torto, injusto, contrário à vontade de Deus. Às vezes a palavra fala do ato, às vezes da culpa que fica depois dele. Isaías diz que Deus pôs sobre o seu Servo a iniquidade de todos nós (Isaías 53:6).'],
      ['O que significa graça na Bíblia?', 'É o favor que ninguém merece e que Deus dá assim mesmo. A salvação é pela graça, por meio da fé: chega como presente, e não como pagamento (Efésios 2:8-9).'],
      ['O que significa anátema?', 'É alguém ou algo amaldiçoado, entregue ao juízo de Deus. Paulo usa a palavra para falar de quem anuncia outro evangelho (Gálatas 1:8-9).'],
    ],
    extras: [
      { id: 'iniquidade', termo: 'Iniquidade', resumo: 'A maldade que entorta a vida: o que é torto, injusto, contrário à vontade de Deus. Pode ser o ato ou a culpa que fica depois dele.', ler: 'ISA.53.6' },
      { id: 'graca', termo: 'Graça', resumo: 'O favor que ninguém merece e que Deus dá assim mesmo. Presente, e não pagamento.', ler: 'EPH.2.8' },
      { id: 'misericordia', termo: 'Misericórdia', resumo: 'O coração que se comove com a dor do outro e faz alguma coisa. Deus não trata os seus conforme os erros deles.', ler: 'LAM.3.22' },
      { id: 'arrependimento', termo: 'Arrependimento', resumo: 'Mudar de rumo. É mais do que sentir remorso: é dar meia-volta e andar na direção de Deus.', ler: 'ACT.3.19' },
      { id: 'evangelho', termo: 'Evangelho', resumo: 'Boa notícia: a mensagem de que Deus salva por meio de Jesus. É também o nome dos quatro livros que contam a vida dele.', ler: 'MRK.1.1' },
    ],
  },
  {
    grupo: 'costumes',
    id: 'vida-e-costumes',
    titulo: 'Vida e costumes no tempo da Bíblia',
    busca: 'Vida e costumes na Bíblia: joio, jugo e candeia',
    descricao: 'O que eram joio, jugo, eira, lagar, odre, cisterna, atalaia, candeia, nardo e alforje: palavras da vida no tempo da Bíblia, explicadas de um jeito simples.',
    foto: 'capim-dourado',
    abertura: ['Jesus falava de lavoura, de lamparina, de odre velho e de pedra de moinho porque era o que havia em volta. Entender os objetos ajuda a entender a parábola.'],
    perguntas: [
      ['O que é o joio?', 'Uma erva daninha muito parecida com o trigo enquanto cresce. Só dá para separar na hora da colheita. Por isso, na parábola, o dono da plantação manda esperar (Mateus 13:24-30).'],
      ['O que quer dizer tomar o jugo de Jesus?', 'Jugo era a peça de madeira que unia dois animais para puxar juntos. Jesus chama quem está cansado para andar com ele e aprender dele, e diz que o seu jugo é suave (Mateus 11:29-30).'],
    ],
  },
];
