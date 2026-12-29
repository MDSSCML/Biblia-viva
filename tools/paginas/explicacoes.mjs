// Explicações curtas dos versículos que entram nas páginas de tema (versiculos/) e ainda não estavam em
// data/versiculos-notificacao.json. Quando o versículo já está lá, a página usa a explicação de lá, a mesma do app.
//
// Cada linha: 'LIVRO.capítulo.versículo' (ou trecho, 'PHP.4.6-7'): [contexto, explicação].
// - contexto: uma frase que situa a cena (quem fala, para quem, quando). Só o que o texto bíblico ou o livro contam.
// - explicação: 18 a 45 palavras, falando com quem lê. Sem ponto e vírgula, travessão ou reticências.
//
// Regras (o gerador confere o que dá para conferir):
// 1. A explicação nasce do próprio texto. Quando o versículo costuma ser usado fora do contexto, diga o sentido
//    certo com delicadeza (ex.: Salmos 46:5 fala da cidade de Deus).
// 2. Leitura protestante. Onde as igrejas protestantes divergem (Ceia, batismo, dons, fim dos tempos), não tome partido.
// 3. Nada de mandar a pessoa procurar serviço, site ou telefone.
// 4. Sem palavra que só sirva para homem ou só para mulher ao falar com quem lê.
export const EXPLICACOES = {
  /* ===================== Gratidão ===================== */
  'PSA.107.1': ['Abertura do salmo de quem foi resgatado.', 'O salmo conta quatro histórias de gente em apuros: perdidos no deserto, presos, doentes, marinheiros na tempestade. Todos clamaram, e todos tiveram o que agradecer. Qual delas parece com a sua?'],
  'COL.3.17': ['Paulo fala do dia a dia da igreja em Colossos.', 'Cabe tudo neste versículo: a palavra e a ação, o trabalho e a casa. Gratidão não é só a oração antes da comida. É um jeito de fazer as coisas comuns.'],

  /* ===================== Aniversário ===================== */
  'PSA.20.4': ['O povo ora pelo rei antes de uma batalha.', 'É uma oração de uns pelos outros. Quem ora assim deseja o bem de verdade e deixa a resposta com Deus. Escreva este versículo num cartão e ponha o nome da pessoa.'],
  'PSA.91.16': ['Deus fala de quem o ama e confia nele.', 'Cada aniversário é mais um ano recebido de presente. O salmo termina com vida longa e com algo maior que os anos: ver de perto a salvação de Deus.'],
  'PRO.9.11': ['A Sabedoria, como se fosse uma pessoa, convida todos para a sua mesa.', 'Em Provérbios, viver com sabedoria faz bem à vida, dia após dia. É um bom desejo para quem faz anos: mais dias, e dias mais cheios de sentido.'],

  /* ===================== Abertura de culto ===================== */
  'PSA.122.1': ['Canto de quem subia a Jerusalém para as festas.', 'A alegria começou no convite. Muita gente está na igreja hoje porque um dia alguém disse: vamos. Comece agradecendo a Deus por quem chamou você.'],
  'PSA.100.2': ['Um salmo para entrar na presença de Deus com gratidão.', 'Servir com alegria não é fingir que está tudo bem. É lembrar quem Deus é e cantar por isso. O cansaço da semana pode entrar junto e achar descanso.'],
  'PSA.34.3': ['Davi chama outras pessoas para louvar com ele.', '“Comigo” e “juntos”. Davi não quis louvar sem companhia. Este versículo cabe bem no começo do culto, quando cada um chega de um canto e o louvor vira uma voz só.'],
  'JHN.4.24': ['Jesus conversa com a mulher samaritana junto ao poço.', 'Ela perguntou qual era o lugar certo para adorar. Jesus falou do coração de quem adora. Deus procura gente sincera, neste prédio ou fora dele.'],

  /* ===================== Santa Ceia ===================== */
  '1CO.11.23-26': ['Paulo conta à igreja de Corinto o que recebeu do Senhor.', 'É uma das passagens mais lidas na hora da Ceia. Ela olha para trás, para a cruz, e para a frente, para o dia em que Jesus vem. Entre uma coisa e outra, a igreja se reúne à mesa e agradece.'],
  'LUK.22.15-16': ['Jesus está à mesa com os discípulos, na noite antes da cruz.', 'Ele sabia o que vinha depois e, mesmo assim, queria muito estar ali. Antes de você desejar a mesa do Senhor, o Senhor já desejava a sua companhia.'],
  'LUK.22.19': ['Na mesma ceia, Jesus reparte o pão.', '“Por vocês.” O pão foi partido e passou de mão em mão. Ao receber o seu pedaço, lembre que a entrega de Jesus teve endereço, e que você está nele.'],
  'MAT.26.27-28': ['Jesus passa o cálice aos discípulos.', 'Remissão é uma palavra antiga para perdão. Quem bebe do cálice se lembra de um perdão que custou caro e foi dado de graça.'],
  '1CO.11.28': ['Paulo corrige a igreja, que envergonhava os mais pobres na hora da Ceia.', 'Examinar-se não é procurar motivo para ficar de fora. Paulo diz para se examinar e então comer. Antes da mesa, acerte o que precisa ser acertado com Deus e com o irmão.'],
  '1CO.10.16-17': ['Paulo explica o que acontece quando a igreja reparte o pão.', 'Um só pão, muitas pessoas, um só corpo. A Ceia une você a Cristo e também a quem está sentado ao lado. Olhe em volta antes de comer.'],
  '1CO.5.7': ['Paulo usa a festa da Páscoa para falar de Jesus.', 'Na noite em que Israel saiu do Egito, o sangue de um cordeiro protegeu as casas. Paulo diz que Cristo é a nossa Páscoa. Por isso a mesa fala de libertação.'],
  'LUK.24.30-31': ['Na casa de Emaús, no domingo da ressurreição.', 'Os dois andaram quilômetros com Jesus sem saber quem era. Reconheceram na hora de partir o pão. Que hoje, à mesa, os seus olhos também se abram.'],
  'REV.19.9': ['João vê a festa do fim de todas as coisas.', 'A Ceia de hoje é pequena: um pedaço de pão, um gole. Ela aponta para outra mesa, onde não haverá despedida. O convite já foi feito.'],

  /* ===================== Amor, casamento ===================== */
  'ROM.8.38-39': ['Paulo termina o capítulo 8 com a sua maior certeza.', 'Paulo procura alguma coisa capaz de separar você do amor de Deus: a morte, a vida, o presente, o futuro. Percorre a lista inteira e não encontra nada.'],
  'GEN.2.24': ['O comentário de Gênesis sobre o primeiro casal.', 'Deixar, unir, ser uma só carne. São três passos, e o primeiro já custa. O casal começa uma casa nova sem precisar apagar a antiga.'],
  'ECC.4.12': ['O autor de Eclesiastes fala do valor da companhia.', 'Dois aguentam melhor o que derrubaria um. Muitos casais leem a terceira dobra como Deus no meio dos dois. O texto fala de companhia, e a imagem serve bem: com ele, o laço fica mais firme.'],
  'SNG.2.16': ['A amada fala, no Cântico dos Cânticos.', 'Pertencer um ao outro, por vontade própria. O amor aqui não prende nem manda. É uma entrega que vem dos dois lados.'],
  'EPH.5.25-27': ['Paulo fala aos maridos da igreja de Éfeso.', 'A medida do amor do marido é a cruz: entregar-se. Paulo escreveu isso num tempo em que quase tudo se cobrava da esposa. Amar assim é cuidar primeiro.'],
  'COL.3.14': ['Paulo descreve a roupa de quem é de Cristo.', 'Antes ele falou de bondade, humildade e paciência. O amor vem por cima e segura tudo no lugar. Numa casa é assim também: sem ele, as outras peças se soltam.'],
  'PRO.18.22': ['Um provérbio sobre encontrar com quem viver.', 'O provérbio chama o casamento de favor do Senhor. Vale para os dois. Hoje, diga a quem vive com você que essa presença é um presente.'],
  'MRK.10.9': ['Jesus responde a uma pergunta sobre o divórcio.', 'Jesus volta ao começo, ao que Deus quis para o casal. Unir é obra dele. Cuidar do que ele uniu é tarefa de todo dia, feita a dois.'],

  /* ===================== Filhos, família ===================== */
  'PSA.127.3': ['Um salmo sobre a casa que Deus constrói.', 'Herança é algo que se recebe e de que se cuida. O filho é de Deus antes de ser seu. Isso tira um peso e dá outro, mais bonito: o de cuidar do que é dele.'],
  'DEU.6.6-7': ['Moisés ensina as famílias antes de entrarem na terra prometida.', 'Em casa, no caminho, ao deitar, ao levantar. A fé passa aos filhos nas conversas de todo dia, mais do que em discursos. Comece por uma frase hoje, à mesa.'],
  'PRO.20.7': ['Um provérbio sobre o exemplo dentro de casa.', 'Os filhos esquecem muitos conselhos e lembram como você viveu. Andar com honestidade quando ninguém está olhando também é deixar herança.'],
  '3JN.1.4': ['João escreve ao amigo Gaio.', 'João chama de filhos as pessoas que ajudou na fé. Quem já orou por alguém entende essa alegria. Continue orando pelos seus, mesmo que a notícia boa ainda demore.'],
  'ISA.54.13': ['Deus promete um novo começo a Jerusalém.', 'É uma promessa para uma cidade ferida, e nela os filhos não foram esquecidos. Você ensina o que pode. O próprio Senhor também é professor deles.'],
  'PSA.128.3': ['Um cântico sobre a casa de quem teme ao Senhor.', 'O broto de oliveira cresce devagar e pode viver séculos. Em volta da mesa há gente que ainda está crescendo. Paciência com o broto.'],
  'EPH.6.1-3': ['Paulo fala aos filhos e, logo depois, aos pais.', 'Paulo lembra aos filhos um dos Dez Mandamentos, o primeiro que vem com promessa. Na frase seguinte, pede aos pais que não irritem os filhos. O respeito anda nos dois sentidos.'],
  'PRO.24.3-4': ['Um provérbio que compara a família a uma construção.', 'Parede se levanta com tijolo. Lar se levanta com sabedoria, conversa e paciência. As riquezas mais bonitas de uma casa não se compram.'],
  '1TI.5.8': ['Paulo orienta Timóteo sobre o cuidado com as viúvas da igreja.', 'É uma frase dura, e tem endereço: quem podia cuidar dos seus e não cuidava. A fé aparece primeiro dentro de casa, no prato, na visita, na paciência.'],
  'PRO.15.17': ['Um provérbio sobre a mesa de casa.', 'Verdura com amor vale mais do que churrasco com ódio. O cardápio importa menos do que o clima em volta da mesa. Como foi o clima na sua, da última vez?'],
  'COL.3.12-13': ['Paulo ensina como os irmãos devem se tratar.', 'Suportar e perdoar, os dois na mesma frase. Viver junto pede as duas coisas, quase todo dia. A medida não é o outro merecer. É como Cristo perdoou você.'],
  'PSA.68.6': ['Davi louva a Deus, que cuida de quem ficou só.', 'Família nem sempre é a de sangue. Deus também faz casa para quem não tem uma: numa igreja, numa amizade, numa mesa com lugar sobrando. Talvez na sua.'],

  /* ===================== Fé, cura, oração ===================== */
  'HEB.11.6': ['O capítulo que lembra os heróis da fé.', 'São duas coisas: crer que Deus existe e crer que ele recebe bem quem o busca. A segunda às vezes é a mais difícil. Aproxime-se. Ele não está de costas.'],
  '2CO.5.6-7': ['Paulo fala da vida que ainda não se vê.', 'Andar por fé é dar o passo com a luz que se tem. Os olhos mostram só um pedaço do caminho, e Deus conhece o resto.'],
  'MAT.17.20': ['Os discípulos não conseguiram ajudar um menino e perguntam por quê.', 'O grão de mostarda era o menor tamanho que alguém podia imaginar. Jesus não pediu uma fé enorme. Pediu uma fé viva, posta no Deus que move montes.'],
  'PSA.103.2-5': ['Davi lista os cuidados de Deus para não esquecer nenhum.', 'Perdão e cura aparecem lado a lado. Deus se importa com a alma e com o corpo. Davi não conta como nem quando a cura vem. Diz de quem ela vem.'],
  'JER.17.14': ['Jeremias ora num tempo de perseguição.', 'É uma oração curta, para quem já não tem forças para uma comprida. Repita devagar. Se for por outra pessoa, ponha o nome dela no lugar.'],
  'JAS.5.14-15': ['Tiago ensina a igreja a cuidar dos doentes.', 'Quem está doente não precisa orar sem companhia. Tiago manda chamar a igreja para perto. Naquele tempo, o óleo também servia para tratar feridas. E quem levanta a pessoa é o Senhor.'],
  'PSA.30.2': ['Davi agradece depois de um tempo de dor.', 'Ele clamou, foi curado e voltou para contar. Se você já atravessou uma doença, lembre o dia em que a noite acabou. Agradecer também ajuda quem ainda espera.'],
  'MAT.8.16-17': ['Jesus passa a tarde e a noite curando doentes em Cafarnaum.', 'Mateus conta aquela noite e se lembra do profeta Isaías. Jesus não olhou a dor de longe. Chegou perto, pôs a mão e tomou sobre si.'],
  '1TH.5.17': ['Paulo termina a carta com conselhos curtos.', 'Orar sem cessar não é passar o dia de joelhos. É deixar a conversa aberta: no ônibus, na pia, no trabalho. Uma frase já mantém a conversa.'],
  'JAS.5.16': ['Tiago fala da oração de uns pelos outros.', 'Logo depois Tiago lembra Elias, gente como a gente, que orou e foi ouvido. Não é preciso ser um gigante da fé. É preciso orar, e orar também por alguém.'],

  /* ===================== Amizade ===================== */
  'JHN.15.13': ['Jesus fala aos discípulos na noite antes da cruz.', 'Ele disse isso e, no dia seguinte, fez. Poucas amizades pedem a vida inteira de uma vez. Quase todas pedem um pedaço dela: uma tarde, uma escuta, uma carona.'],
  'PRO.27.9': ['Um provérbio sobre conselho de amigo.', 'O conselho sincero é comparado a perfume: fica no ar depois que a pessoa vai embora. Que frase de um amigo ainda acompanha você?'],
  'PRO.27.6': ['Um provérbio sobre verdade e elogio.', 'Amigo de verdade às vezes machuca, porque prefere perder o aplauso a perder você. Nem todo elogio é carinho. Nem toda correção é ataque.'],
  '1SA.18.1': ['Davi acabou de vencer Golias e conhece Jônatas, o filho do rei.', 'Jônatas era o herdeiro do trono e podia ver em Davi um rival. Viu um irmão. Amizade boa se alegra com o brilho do outro.'],
  'PRO.13.20': ['Um provérbio sobre as companhias.', 'A gente vai ficando parecido com quem anda perto. Vale olhar para as próprias companhias e perguntar também: quem anda comigo fica melhor?'],

  /* ===================== Espírito Santo ===================== */
  'JHN.14.16-17': ['Jesus prepara os discípulos para a sua partida.', '“Outro Consolador”: alguém que faria por eles o que Jesus fazia ao lado. A palavra fala de quem é chamado para ficar perto e ajudar. E ele fica para sempre.'],
  'JHN.14.26': ['Na mesma conversa, Jesus explica o que o Espírito fará.', 'Ele ensina e faz lembrar. Por isso vale guardar a Palavra no coração. No dia difícil, o Espírito traz de volta o versículo certo.'],
  'EPH.5.18-21': ['Paulo compara duas coisas que tomam conta de uma pessoa.', 'O vinho em excesso tira o controle. O Espírito dá direção. No grego, o verbo fala de algo que continua: deixem-se encher, hoje e de novo amanhã.'],
  '1CO.6.19-20': ['Paulo corrige cristãos de Corinto que tratavam mal o próprio corpo.', 'Templo era o lugar onde Deus morava. Paulo usa essa palavra para o seu corpo, com as marcas e os cansaços que ele tem. Trate com respeito a casa do Espírito.'],
  'LUK.11.13': ['Jesus ensina os discípulos a orar.', 'Um pai comum já sabe dar coisa boa ao filho, e Deus é melhor do que qualquer pai. O presente que Jesus põe no alto da lista é o próprio Espírito. Peça.'],
  'ACT.2.4': ['Dia de Pentecostes, com os discípulos reunidos em Jerusalém.', 'Gente de muitos países ouviu, cada um na sua língua, falar das grandezas de Deus. O Espírito encheu a casa, e a mensagem saiu para a rua.'],
  'ROM.8.14': ['Paulo fala da vida guiada pelo Espírito.', 'Ser guiado é caminhar com alguém que conhece a estrada. Paulo liga isso a uma palavra de família. Quem guia você também recebe você em casa.'],
  'JOL.2.28': ['Joel anuncia o que Pedro vai lembrar no dia de Pentecostes.', 'Filhos e filhas, velhos e jovens. O Espírito não ficou guardado para poucos. A promessa já incluía gente que quase ninguém costumava ouvir.'],

  /* ===================== Batismo ===================== */
  'ROM.6.4': ['Paulo explica à igreja de Roma o sentido do batismo.', 'O batismo conta uma história com água: a vida velha ficou no túmulo, e uma vida nova começou. Volte a essa história sempre que a vida velha chamar você pelo nome.'],
  'ACT.2.38': ['Pedro prega no dia de Pentecostes, e a multidão pergunta o que fazer.', 'A resposta foi simples: mudar de rumo, ser batizado, receber o perdão e o Espírito. Naquele dia, umas três mil pessoas disseram sim.'],
  'MRK.16.16': ['Jesus envia os discípulos a todo o mundo.', 'A fé vem primeiro, e o batismo vem junto, como resposta. Repare no fim da frase: o que deixa alguém de fora é não crer.'],
  'GAL.3.27': ['Paulo fala de quem é filho de Deus pela fé.', 'Vestir Cristo é passar a ser visto com a roupa dele. Logo depois Paulo diz que as divisões caem: judeu ou grego, escravo ou livre, homem ou mulher. Todos são um.'],
  '1CO.12.13': ['Paulo fala de uma igreja feita de gente muito diferente.', 'Judeu, grego, escravo, livre: um só Espírito para todos. Quem é de Cristo não segue só. Entra num corpo, com muitos irmãos diferentes.'],
  'ACT.8.36': ['Um alto funcionário da Etiópia lê Isaías na estrada, e Filipe explica.', 'Ele tinha acabado de entender quem era Jesus e não quis esperar. “O que me impede?” É uma boa pergunta para quem adia essa decisão.'],
  'MAT.3.16-17': ['O batismo de Jesus no rio Jordão.', 'Os Evangelhos ainda não tinham contado nenhum milagre dele quando a voz disse “meu Filho amado”. O amor do Pai veio antes das obras. Com você também é assim.'],
  'ACT.22.16': ['Paulo conta o que Ananias lhe disse em Damasco.', 'Paulo estava havia três dias sem ver e sem comer. Ananias não ficou lembrando o passado dele. Disse: levante-se. Existe um depois para quem invoca o nome do Senhor.'],

  /* ===================== A volta de Jesus ===================== */
  'ACT.1.10-11': ['Os discípulos acabam de ver Jesus subir ao céu.', 'Eles olhavam para cima, parados. Os mensageiros lembraram a promessa: o mesmo Jesus volta. E, até lá, havia uma cidade inteira esperando ouvir falar dele.'],
  'JHN.14.3': ['Jesus consola os discípulos na véspera da cruz.', 'A volta de Jesus é mais do que um acontecimento no céu. É um reencontro. Ele volta para buscar gente, porque quer companhia.'],
  '1TH.4.16-17': ['Paulo consola quem perdeu irmãos na fé.', 'Paulo não escreveu isto para assustar. Escreveu para gente de luto. A frase mais importante está no fim: estaremos com o Senhor para sempre. Ele pede que a igreja se console com essas palavras.'],
  'MAT.24.36': ['Jesus responde quando será o fim.', 'Muita gente já marcou data, e todas as datas passaram. Jesus disse que só o Pai sabe. Quem ama espera sem calendário e vive bem o dia de hoje.'],
  'MAT.24.42': ['Jesus pede que os discípulos fiquem atentos.', 'Vigiar não é viver com medo. É como esperar alguém querido que avisou que vem e não disse a hora: a casa fica arrumada, e a luz, acesa.'],
  'REV.22.20': ['Uma das últimas linhas da Bíblia.', 'A Bíblia quase termina com esta conversa: Jesus diz que vem, e a igreja responde “vem”. É uma oração curta para os dias em que o mundo pesa.'],
  'TIT.2.11-14': ['Paulo orienta Tito sobre a vida da igreja em Creta.', 'Paulo chama a volta de Jesus de bendita esperança. Em volta deste versículo, fala de viver com equilíbrio e fazer o bem. Quem espera por ele cuida do agora.'],
  'PHP.3.20-21': ['Paulo escreve a uma cidade orgulhosa de ser romana.', 'Filipos era uma colônia de Roma, longe da capital, e vivia pelas leis dela. Os cristãos vivem aqui do mesmo jeito: com os costumes do céu, esperando quem vem de lá.'],
  'HEB.9.27-28': ['O autor compara Jesus com os sacrifícios do templo.', 'Na primeira vez ele veio carregar pecados. Na segunda, vem buscar quem o espera. A parte da culpa já foi resolvida na cruz.'],
  '1CO.15.51-52': ['Paulo fala da ressurreição.', 'Num abrir e fechar de olhos. O corpo cansado, doente ou sepultado de quem é de Cristo vai ser transformado. O desgaste não terá a última palavra.'],
  'LUK.21.28': ['Jesus fala dos sinais e do medo das nações.', 'Jesus descreve um mundo com medo e diz aos seus o contrário: levantem a cabeça. Para quem é dele, o que se aproxima é a libertação.'],

  /* ===================== Evangelizar ===================== */
  'ROM.3.23': ['Paulo põe todas as pessoas no mesmo lugar diante de Deus.', 'Começar por aqui tira o ar de superioridade. Quem conta o Evangelho também está dentro do “todos”. A conversa fica de igual para igual.'],
  'ROM.10.9': ['Paulo resume como se recebe a salvação.', 'Boca e coração juntos: dizer que Jesus é o Senhor e crer que ele vive. Não há prova para passar nem preço para pagar antes.'],
  'EPH.2.8-9': ['Paulo lembra aos efésios de onde veio a salvação.', 'Dom quer dizer presente. Muita gente acha que precisa melhorar primeiro para depois chegar a Deus. Este versículo desfaz esse nó.'],
  'ACT.4.12': ['Pedro fala diante das autoridades que o prenderam.', 'Um pescador diante dos poderosos, sem medo. Pedro não falou de si nem de uma religião. Falou de um nome: Jesus.'],
  'MRK.16.15': ['Jesus envia os onze discípulos.', 'O mundo todo começa no portão de casa. Conte em poucas palavras o que Jesus fez por você, com respeito e sem discutir. O resto é com ele.'],

  /* ===================== Paz ===================== */
  'ISA.26.3': ['Um cântico de confiança do povo de Judá.', 'No hebraico, “perfeita paz” é a palavra paz dita duas vezes: shalom, shalom. Ela guarda quem apoia a mente em Deus. Quando o pensamento escapar, traga de volta, sem se culpar.'],
  'PHP.4.7': ['Paulo escreve da prisão.', 'Guardar, aqui, é verbo de soldado: a paz fica de sentinela na porta do coração. E ela excede o entendimento. Não espere entender tudo para sossegar.'],
  'COL.3.15': ['Paulo fala da convivência na igreja.', 'No grego, “domine” lembra o juiz que decide o lance numa competição. Na dúvida entre responder e calar, deixe a paz apitar.'],
  'PSA.29.11': ['O fim de um salmo que descreve uma grande tempestade.', 'O salmo inteiro é trovão, vento e cedros quebrados. E termina assim, com força e paz para o povo. Quem manda na tempestade abençoa quem está debaixo dela.'],

  /* ===================== Mulher ===================== */
  'PRO.31.30': ['O fim do poema sobre a mulher virtuosa.', 'O poema não despreza a beleza. Diz que ela passa e que há algo que fica. O valor de uma mulher não está no espelho nem na opinião dos outros.'],
  'PRO.31.26': ['O poema fala das palavras dela.', 'Sabedoria e bondade na mesma boca. Dá para dizer a verdade sem ferir. Lembre uma mulher que ensinou você assim, e agradeça por ela.'],
  'PRO.31.10': ['O começo do poema que fecha o livro de Provérbios.', 'No hebraico, “virtuosa” é uma palavra usada para gente forte e valente. O poema mostra uma mulher de coragem, que trabalha, decide, reparte e sorri para o futuro.'],
  'PSA.46.5': ['O salmo fala da cidade de Deus, no meio do tumulto das nações.', '“Ela”, aqui, é a cidade onde Deus mora. Muitas mulheres guardam esta frase para si, e a razão do salmo vale para elas também: quem tem Deus perto não é abalada.'],
  'LUK.1.45': ['Isabel recebe a visita de Maria.', 'É uma mulher fortalecendo a outra. Isabel viu a fé de Maria e disse isso em voz alta. Qual mulher precisa ouvir uma palavra assim hoje?'],
  '1PE.3.3-4': ['Pedro escreve a mulheres cristãs, algumas com maridos que não criam.', 'Pedro não proíbe o cabelo arrumado. Mostra qual beleza não envelhece. Espírito tranquilo não é calar diante de tudo. É uma força que não precisa gritar.'],

  /* ===================== Luto ===================== */
  'PSA.23.4': ['Davi chega ao trecho mais escuro do caminho.', 'Até aqui Davi falava sobre Deus: “Ele me guia”. No vale, passa a falar com Deus: “tu estás comigo”. É no escuro que a conversa fica mais próxima.'],
  'PSA.116.15': ['O salmista agradece por ter escapado da morte.', 'Preciosa quer dizer que custa caro, que não passa sem ser notada. Deus não trata a morte de quem é dele como um número. Ele sabe quem você perdeu.'],
  'JHN.14.2-3': ['Jesus conforta os discípulos antes de partir.', 'Jesus falou do céu como se fala de casa: com lugar preparado e alguém esperando. Quem partiu com ele não foi para um lugar estranho.'],

  /* ===================== Como você está hoje ===================== */
  '1PE.5.7': ['Pedro escreve a cristãos que sofriam perseguição.', '“Todas”, até as que parecem bobas. Lançar é tirar de cima de si e pôr em outro. Deus não segura o que você entrega por obrigação. Segura porque cuida.'],
  'MAT.6.34': ['Jesus fala no monte sobre comida, roupa e futuro.', 'Jesus não promete dias sem problema. Pede que você não pague hoje a conta de amanhã. Qual é o cuidado que é só de hoje? Fique com esse.'],
  'MAT.6.27': ['Jesus faz uma pergunta no Sermão do Monte.', 'A preocupação cansa e não muda o relógio. Jesus não está dando bronca. Está tirando da sua mão um trabalho que nunca deu resultado.'],
  'MAT.11.29-30': ['Jesus convida quem está sobrecarregado.', 'Jugo era a peça de madeira que unia dois animais para puxar juntos. Jesus não põe mais uma carga nas suas costas. Ele entra no jugo ao seu lado.'],
  'ISA.40.29': ['Deus consola um povo que se achava esquecido.', 'Deus dá força justamente a quem não tem nenhuma. Não é prêmio para quem aguentou firme. Chegar sem forças já é ter o que levar a ele.'],
  'PSA.23.2-3': ['Davi, que foi pastor, descreve o cuidado de Deus.', 'A ovelha só se deita quando se sente segura, e o pastor cuida disso antes. Descansar, aqui, é confiar que alguém está olhando por você.'],
  'PSA.127.2': ['Um salmo sobre trabalhar sem Deus e com Deus.', 'Não é elogio à preguiça. É um recado para quem acha que tudo depende de dormir menos. O sono também é um presente de Deus. Receba.'],
  'JER.31.25': ['Deus promete trazer o seu povo de volta para casa.', 'Saciar a alma é mais do que dar uma noite de sono. É encher de novo o que foi se esvaziando aos poucos. Deus fala como quem já começou.'],
  'PSA.62.1': ['Davi fala de Deus enquanto outros tentam derrubá-lo.', 'O celular distrai, o sofá ajuda, mas a alma descansa em outro lugar. Fique dois minutos em silêncio com ele.'],
  'DEU.31.6': ['Moisés se despede do povo antes da terra prometida.', 'A coragem que Moisés pede não vem de ser grande. Vem da companhia: é o Senhor quem vai com vocês. Ele não deixa e não abandona.'],
  'PSA.118.6': ['O salmista agradece depois de um grande aperto.', 'Faça a pergunta dele em voz alta: o que pode fazer alguém de carne e osso, se Deus está do meu lado? O medo encolhe quando ouve a resposta.'],
  'PSA.91.4': ['O salmo compara Deus a uma ave que protege os filhotes.', 'Não é uma armadura de ferro. São penas. A proteção de Deus tem calor. Quando o medo vier, pense nesse lugar pequeno e quente, debaixo das asas dele.'],
  'PSA.121.7-8': ['Um cântico de quem está na estrada.', 'A porta de casa, o ônibus, a volta à noite. A saída e a entrada estão no salmo, e nenhum pedaço do dia ficou sem guarda.'],
  'ROM.8.31': ['Paulo chega ao ponto mais alto da carta aos Romanos.', 'Paulo não diz que ninguém está contra. Diz que isso não decide a história. Quem deu o próprio Filho está do seu lado.'],
  'ISA.42.16': ['Deus promete guiar o povo de volta do exílio.', 'Quem não enxerga o caminho aprende a segurar a mão de quem guia. Deus não pede que você veja a estrada toda. Promete não soltar.'],
  'PSA.73.23-24': ['Asafe quase desistiu ao ver os maus indo bem.', 'Ele tinha pensado em largar tudo. Quando olhou de novo, percebeu que a mão de Deus não tinha saído da sua. O conselho vem de quem já está de mão dada.'],
  'PSA.37.8': ['Davi aconselha quem vê o injusto se dar bem.', 'A raiva antiga vai mudando a gente por dentro. “Deixe” e “abandone” são verbos de mão aberta. Solte antes que ela escolha por você.'],
  'PRO.14.29': ['Um provérbio sobre pavio curto.', 'Ser lento para a ira não é deixar de sentir. É ganhar tempo entre o que fizeram e o que você vai fazer. Esse tempo já salvou muita coisa boa.'],
  'EPH.4.31': ['Paulo fala da vida nova em Cristo.', 'Paulo põe na mesma lista a amargura guardada e o grito que escapa. As duas machucam. O versículo seguinte mostra o que colocar no lugar: bondade, compaixão e perdão.'],
  'PRO.19.11': ['Um provérbio sobre passar por cima de uma ofensa.', 'Responder na hora parece força. O provérbio chama de glória o contrário: deixar passar. Nem toda provocação merece o seu dia.'],
  'PRO.15.18': ['Um provérbio sobre brigas, em casa e fora dela.', 'Numa discussão, sempre dá para ser água ou gasolina. Quem baixa a voz primeiro quase sempre muda o rumo da conversa.'],
  'ROM.12.21': ['Paulo ensina a não pagar o mal com o mal.', 'Quem devolve a ofensa fica parecido com quem ofendeu. Vencer, aqui, é continuar sendo quem Deus fez você ser. Um gesto de bem já quebra a corrente.'],
};
