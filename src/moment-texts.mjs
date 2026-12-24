/**
 * Textos do "Seu momento de hoje", por tema do versículo: o convite para respirar, a pergunta, a oração
 * e a bênção do final. As regras de escolha estão em src/moment.mjs; a palavra de cada versículo fica em
 * tools/versiculos-do-momento.mjs (e vai para data/versiculos-notificacao.json).
 *
 * Cuidados ao mexer:
 * - Linguagem que serve para qualquer pessoa: nada de "cansado", "sozinha", "teu filho".
 * - Nenhuma promessa de que tudo vai dar certo. A Bíblia não promete isso, e quem sofre percebe.
 * - Só leituras protestantes. Há teste conferindo os temas, os tamanhos e a linguagem.
 */

/** Passo "Respire": uma frase antes do versículo (três por tema). */
export const BREATHS = {
  descanso: ['Solte os ombros. Você pode parar um pouco aqui.', 'Respire fundo. Nada precisa ser resolvido agora.', 'Deixe o corpo pesar na cadeira e leia devagar.'],
  coragem: ['Respire fundo. Você não vai enfrentar este dia sem Deus.', 'Ponha os pés no chão, respire e leia devagar.', 'Se há medo hoje, ele pode vir junto. Respire.'],
  confianca: ['Abra as mãos, respire e leia devagar.', 'Respire fundo. Deus já estava neste dia antes de você acordar.', 'Por um minuto, solte o que você não controla.'],
  direcao: ['Pare um instante antes do próximo passo.', 'Respire fundo. A resposta não precisa vir inteira hoje.', 'Baixe o volume de tudo em volta e leia devagar.'],
  gratidao: ['Respire fundo. Este ar também é presente.', 'Pense numa coisa boa de ontem e leia devagar.', 'Olhe em volta por um segundo. Agora leia.'],
  amor: ['Respire fundo. Alguém ama você neste exato momento.', 'Pense em um rosto querido e leia devagar.', 'Chegue mais perto. Isto foi escrito com amor.'],
  perdao: ['Respire. Aqui você não precisa se defender.', 'Venha do jeito que está. Leia devagar.', 'Solte o ar devagar. Deus não está de braços cruzados.'],
  esperanca: ['Respire fundo. O dia ainda não terminou de ser escrito.', 'Mesmo com o coração pesado, leia devagar.', 'Fique um pouco. Há uma palavra para esta hora.'],
  palavra: ['Respire fundo. Deus ainda fala.', 'Leia como quem abre uma carta esperada.', 'Faça silêncio por um instante e escute.'],
  oracao: ['Respire fundo. Você já está na presença de Deus.', 'Feche os olhos por um segundo. Agora leia.', 'Ninguém está com pressa aqui. Leia devagar.'],
  servir: ['Olhe para as suas mãos, respire e leia.', 'Respire fundo. O pouco de hoje também conta.', 'Antes de cuidar de todo mundo, receba esta palavra.'],
  graca: ['Respire fundo. Aqui não há nada para pagar.', 'Venha de mãos vazias. Leia devagar.', 'Você não precisa merecer este minuto.'],
};

/** Passo "Pense": uma pergunta que cabe em qualquer versículo do tema (cinco por tema). */
export const QUESTIONS = {
  descanso: [
    { question: 'Que peso você pode deixar com Deus agora?', hint: 'Diga o nome dele. Escrever ajuda a soltar.' },
    { question: 'O que tem tirado o seu descanso?', hint: 'Pode ser uma pessoa, uma conta ou um pensamento que volta.' },
    { question: 'Como seria descansar em Deus hoje, na prática?', hint: 'Dez minutos sem o celular, dormir mais cedo, dizer um não.' },
    { question: 'O que você anda carregando que não é seu?', hint: 'Às vezes a gente segura o que só Deus pode segurar.' },
    { question: 'Quando foi a última vez que o seu coração sossegou?', hint: 'Lembre onde você estava e quem estava por perto.' },
  ],
  coragem: [
    { question: 'Do que você tem medo hoje?', hint: 'Escreva sem enfeitar. Deus não se assusta com isso.' },
    { question: 'Qual é o próximo passo, só o próximo?', hint: 'Não precisa ser grande. Precisa caber em hoje.' },
    { question: 'O que você faria se tivesse certeza de que Deus vai junto?', hint: 'Escreva a primeira resposta que vier.' },
    { question: 'Quem perto de você também está com medo?', hint: 'Uma frase sua pode chegar na hora certa.' },
    { question: 'Que dia difícil você já atravessou com Deus?', hint: 'Quem esteve com você naquele dia está com você neste.' },
  ],
  confianca: [
    { question: 'O que é mais difícil entregar a Deus agora?', hint: 'Escreva com sinceridade. Ele já sabe e quer ouvir de você.' },
    { question: 'Onde você já viu o cuidado de Deus?', hint: 'Lembre um dia, um lugar, uma pessoa que ele mandou.' },
    { question: 'O que você não consegue controlar nesta semana?', hint: 'Escreva e termine a frase assim: Senhor, isto é teu.' },
    { question: 'Que dúvida você gostaria de contar a Deus?', hint: 'Dúvida contada a Deus também é fé.' },
    { question: 'De qual frase desse trecho você mais precisa hoje?', hint: 'Copie com as suas palavras e leve com você.' },
  ],
  direcao: [
    { question: 'Que decisão está pesando em você?', hint: 'Escreva em uma linha. No papel ela costuma ficar menor.' },
    { question: 'O que você já sabe que é certo e ainda não fez?', hint: 'Talvez o próximo passo esteja aí.' },
    { question: 'Com quem você pode conversar sobre isso?', hint: 'Pense em alguém de confiança, que ore com você.' },
    { question: 'O que tem falado mais alto do que Deus nestes dias?', hint: 'A pressa, a opinião dos outros, o medo de errar.' },
    { question: 'O que muda no seu dia por causa dessas palavras?', hint: 'Pense em uma situação de hoje, e não na vida inteira.' },
  ],
  gratidao: [
    { question: 'Por que você quer agradecer hoje?', hint: 'Uma coisa concreta: um rosto, um prato, uma notícia.' },
    { question: 'Que coisa boa quase passou sem você perceber?', hint: 'Volte ao dia de ontem e procure com calma.' },
    { question: 'Quem fez bem a você e ainda não sabe?', hint: 'Escreva o nome. Quem sabe hoje você conta.' },
    { question: 'O que ainda é bom, mesmo num tempo difícil?', hint: 'Agradecer não apaga a dor. As duas podem estar aqui.' },
    { question: 'De onde Deus já trouxe você?', hint: 'Olhe para trás um pouco, até onde a memória alcança.' },
  ],
  amor: [
    { question: 'De quem você se lembrou enquanto lia?', hint: 'Talvez essa pessoa precise de uma oração ou de uma mensagem sua.' },
    { question: 'Onde você precisa sentir o amor de Deus hoje?', hint: 'Escreva como quem mostra onde dói.' },
    { question: 'Que gesto pequeno de amor cabe no seu dia?', hint: 'Uma ligação, um café, dez minutos sem pressa.' },
    { question: 'Quem tem sido difícil de amar?', hint: 'Você não precisa resolver tudo hoje. Pode começar orando.' },
    { question: 'Quem amou você quando você mais precisou?', hint: 'Agradeça a Deus por essa pessoa, pelo nome.' },
  ],
  perdao: [
    { question: 'O que você quer contar a Deus sem esconder nada?', hint: 'Só vocês dois vão ler. Pode ser direto.' },
    { question: 'Que culpa você ainda carrega, mesmo já tendo pedido perdão?', hint: 'Escreva ao lado dela: Deus já me perdoou.' },
    { question: 'Há uma mágoa que ainda dói?', hint: 'Diga a Deus o que aconteceu. Perdoar pode levar tempo.' },
    { question: 'O que mudaria em você se acreditasse de verdade neste perdão?', hint: 'Pense no jeito como você fala consigo.' },
    { question: 'A quem você precisa pedir desculpas?', hint: 'Se for seguro e possível, uma frase simples já começa.' },
  ],
  esperanca: [
    { question: 'O que você está esperando de Deus?', hint: 'Escreva como quem conta a um amigo.' },
    { question: 'O que mais tem doído por dentro?', hint: 'Você pode dizer a Deus com todas as letras.' },
    { question: 'Onde você já viu a luz voltar?', hint: 'Lembre um tempo escuro que passou.' },
    { question: 'Que frase desse trecho você quer guardar para a próxima noite difícil?', hint: 'Escreva aqui. Ela vai estar à sua espera.' },
    { question: 'De quem é a falta que você sente hoje?', hint: 'Pode ser uma pessoa, um tempo, um lugar. Conte a Deus.' },
  ],
  palavra: [
    { question: 'Que frase desse trecho ficou com você?', hint: 'Pare um instante nela. Escreva o que ela diz para o seu dia.' },
    { question: 'O que esse trecho mostra sobre Deus?', hint: 'Pode ser algo pequeno: um cuidado, uma promessa, um jeito de agir.' },
    { question: 'O que você pode praticar ainda hoje?', hint: 'Uma coisa só, do tamanho do seu dia.' },
    { question: 'O que aqui é difícil de entender ou de viver?', hint: 'Tudo bem. Escreva a pergunta e leve a Deus.' },
    { question: 'Qual versículo já segurou você num dia ruim?', hint: 'Escreva o que lembrar, mesmo que não seja exato.' },
  ],
  oracao: [
    { question: 'O que você quer dizer a Deus agora?', hint: 'Escreva com as suas palavras. Uma frase só já serve.' },
    { question: 'Por quem você quer orar hoje?', hint: 'Escreva os nomes. Deus conhece cada história.' },
    { question: 'O que você ainda não teve coragem de pedir?', hint: 'Peça. Ele escuta até o que a gente fala baixo.' },
    { question: 'O que atrapalha a sua conversa com Deus?', hint: 'A pressa, a vergonha, o sono, a mágoa. Conte isso a ele.' },
    { question: 'Se Deus perguntasse “o que você quer que eu faça?”, o que você diria?', hint: 'Responda com todas as letras.' },
  ],
  servir: [
    { question: 'Quem precisa de você hoje?', hint: 'Escreva um nome só e um gesto possível.' },
    { question: 'O que Deus já pôs nas suas mãos?', hint: 'Um dom, um tempo, um ouvido, uma panela, um volante.' },
    { question: 'Que trabalho seu ninguém vê?', hint: 'Deus vê. Conte a ele como tem sido.' },
    { question: 'O que cansa você quando cuida dos outros?', hint: 'Quem cuida também precisa de cuidado. Pode dizer.' },
    { question: 'Que bem você vem adiando?', hint: 'Escolha uma parte pequena e faça ainda hoje.' },
  ],
  graca: [
    { question: 'O que você ainda tenta merecer de Deus?', hint: 'Escreva e lembre: ele já deu de presente.' },
    { question: 'O que muda em saber que Deus amou você primeiro?', hint: 'Pense em como você começou este dia.' },
    { question: 'Que parte da sua história você entrega a Jesus hoje?', hint: 'Pode ser justamente a que você prefere não contar.' },
    { question: 'Quem precisa ouvir que Deus recebe do jeito que está?', hint: 'Escreva o nome e ore por essa pessoa.' },
    { question: 'O que você quer dizer a Jesus agora?', hint: 'Um agradecimento, um pedido, um sim. Do seu jeito.' },
  ],
};

/** Passo "Ore": seis orações por tema, quatro linhas cada. A última termina em "Amém." */
export const PRAYERS = {
  descanso: [
    ['Senhor, eu chego com o corpo e a mente no limite.', 'Tu viste cada coisa que eu segurei sem contar a ninguém.', 'Recebe o peso que eu não aguento mais.', 'Hoje eu quero descansar em ti. Amém.'],
    ['Pai, a minha cabeça não para.', 'Ela repete as contas, as conversas, o que pode dar errado.', 'Fala mais alto do que esse barulho.', 'Que eu durma e acorde na tua paz. Amém.'],
    ['Jesus, tu também sentiste cansaço e sentaste à beira de um poço.', 'Tu sabes como é.', 'Senta-te comigo um pouco agora.', 'E dá-me o descanso que só tu tens. Amém.'],
    ['Deus, eu tento segurar tudo, e as minhas mãos doem.', 'O mundo não é meu para carregar. É teu.', 'Eu abro os dedos, um por um.', 'Fica com o que eu soltei. Amém.'],
    ['Senhor, há dias em que eu nem sei o que me cansa.', 'Tu sabes, porque me conheces por dentro.', 'Cuida do lugar que eu não sei explicar.', 'E me ensina a parar sem culpa. Amém.'],
    ['Pai, como uma criança no colo, eu só quero ficar.', 'Sem pedir, sem explicar, sem correr.', 'Que o meu coração aprenda o ritmo do teu.', 'E que eu me lembre: tu cuidas de mim. Amém.'],
  ],
  coragem: [
    ['Senhor, tu sabes do que eu tenho medo hoje.', 'Eu não contei a quase ninguém, mas conto a ti.', 'Fica comigo quando eu precisar dar o próximo passo.', 'A minha força vem de ti. Amém.'],
    ['Pai, há coisas maiores do que eu neste dia.', 'As minhas pernas tremem, e mesmo assim eu quero ir.', 'Vai à minha frente e fica às minhas costas.', 'Eu não vou sem ti. Amém.'],
    ['Jesus, tu entraste no barco e o vento obedeceu.', 'Entra também na minha tempestade.', 'Se ela não parar agora, segura a minha mão no meio dela.', 'Contigo eu atravesso. Amém.'],
    ['Deus, eu já caí e tenho medo de cair de novo.', 'Lembra-me de que a tua mão chega antes do chão.', 'Dá-me coragem para tentar outra vez.', 'Eu me levanto no teu nome. Amém.'],
    ['Senhor, há uma conversa, uma notícia, uma porta que eu temo.', 'Prepara o meu coração antes que ela chegue.', 'Põe palavras na minha boca e firmeza nos meus pés.', 'Tu estás lá primeiro do que eu. Amém.'],
    ['Pai, cansei de fingir que está tudo bem.', 'Hoje eu tremo na tua frente, sem vergonha.', 'Troca o meu medo pela tua presença, aos poucos.', 'E que eu ajude alguém que também treme. Amém.'],
  ],
  confianca: [
    ['Pai, eu não vejo o caminho inteiro.', 'Queria ver, e isso me tira o sono.', 'Mas tu vês, e estás comigo neste pedaço.', 'Ajuda-me a confiar em ti antes de entender. Amém.'],
    ['Senhor, eu ponho nas tuas mãos o que eu não controlo.', 'A minha casa, a minha saúde, as pessoas que eu amo.', 'Se eu pegar de volta daqui a pouco, recebe outra vez.', 'Tu não te cansas de mim. Amém.'],
    ['Deus, a minha fé hoje está pequena.', 'É o que eu tenho, e eu trago a ti.', 'Cuida dela como quem protege uma chama do vento.', 'Eu creio. Ajuda a minha falta de fé. Amém.'],
    ['Senhor, já me prometeram muita coisa e não cumpriram.', 'Por isso às vezes eu desconfio até de ti.', 'Tem paciência com o meu coração machucado.', 'E mostra-me, de novo, que tu ficas. Amém.'],
    ['Pai, tu me sustentaste em dias que eu achei que não passariam.', 'Eu me lembro deles agora.', 'O mesmo cuidado de antes, eu te peço para hoje.', 'E descanso no que tu já fizeste. Amém.'],
    ['Deus, o que falta nesta casa, tu sabes pelo nome.', 'Eu entrego a ti a preocupação de amanhã.', 'Dá-nos o pão de hoje e a paz para comê-lo.', 'Eu confio em ti. Amém.'],
  ],
  direcao: [
    ['Senhor, eu tenho decisões para tomar e não quero errar.', 'Acalma a minha pressa e o medo da opinião dos outros.', 'Mostra-me o passo de hoje, só o de hoje.', 'E eu vou, contigo. Amém.'],
    ['Pai, há tantas vozes dizendo o que eu devo fazer.', 'Eu quero reconhecer a tua no meio delas.', 'Dá-me sabedoria e gente boa por perto.', 'Guia os meus pés, um de cada vez. Amém.'],
    ['Deus, algumas portas se fecharam, e doeu.', 'Eu ainda não entendo o porquê.', 'Cura o que ficou e abre os meus olhos para o que há adiante.', 'O meu caminho está nas tuas mãos. Amém.'],
    ['Senhor, eu me afastei do caminho que eu conhecia.', 'Tu não gritaste comigo. Chamaste o meu nome.', 'Eu quero voltar.', 'Anda ao meu lado até eu aprender de novo. Amém.'],
    ['Pai, sonda-me e conhece o meu coração.', 'Mostra-me o que eu escondo até de mim.', 'Tira o que me leva para longe de ti.', 'E guia-me com os teus olhos sobre mim. Amém.'],
    ['Deus, os meus dias passam depressa.', 'Eu não quero gastar a vida no que não importa.', 'Ensina-me a escolher bem as pessoas, as palavras e o tempo.', 'Que este dia valha a pena diante de ti. Amém.'],
  ],
  gratidao: [
    ['Pai, eu acordei, e isso já é presente teu.', 'Eu te agradeço pelo ar, pela luz e por quem eu amo.', 'Perdoa os dias em que eu nem percebi.', 'Hoje eu quero perceber. Amém.'],
    ['Senhor, quando olho para trás, eu vejo a tua mão.', 'Houve noites em que eu achei que não chegaria até aqui.', 'E eu cheguei, porque tu me trouxeste.', 'Eu te agradeço com o coração inteiro. Amém.'],
    ['Deus, há alegria e há saudade neste mesmo coração.', 'Eu trago as duas para ti.', 'Lembra-me de que tu és bom também nos dias misturados.', 'Recebe o meu louvor, mesmo baixinho. Amém.'],
    ['Pai, eu te agradeço pelas pessoas que tu puseste no meu caminho.', 'Por quem ficou, por quem me ensinou, por quem me fez rir.', 'Abençoa cada uma delas agora.', 'E faz de mim um presente para alguém. Amém.'],
    ['Senhor, tu me deste mais do que eu pedi e diferente do que eu pedi.', 'Eu nem sempre entendi na hora.', 'Hoje eu agradeço até pelo que ainda não entendo.', 'O teu amor não falhou nem um dia. Amém.'],
    ['Deus, este dia saiu das tuas mãos.', 'Que eu não passe por ele correndo.', 'Mostra-me uma alegria escondida e me dá tempo para ela.', 'A minha vida é tua, e eu te louvo. Amém.'],
  ],
  amor: [
    ['Senhor, tu me amaste primeiro, antes de eu saber o teu nome.', 'Deixa esse amor chegar onde me feriram.', 'E depois passa por mim até alguém que precisa.', 'Ensina-me a amar como tu amas. Amém.'],
    ['Pai, tu conheces cada rosto da minha casa.', 'Tu sabes o que falamos e o que calamos.', 'Põe ternura onde ficou frio.', 'E faz a paz começar por mim. Amém.'],
    ['Jesus, tu te ajoelhaste para lavar pés cansados.', 'Tira de mim a pressa e a indiferença.', 'Mostra-me quem está sofrendo calado perto de mim.', 'E dá-me coragem de chegar perto. Amém.'],
    ['Deus, às vezes a solidão pesa mais à noite.', 'Lembra-me de que tu estás aqui, e não só no céu.', 'Traz para perto gente que faça bem.', 'E que eu também seja companhia para alguém. Amém.'],
    ['Senhor, há uma pessoa que eu acho difícil amar.', 'Tu sabes o motivo, e eu não preciso fingir.', 'Começa em mim o que eu não consigo começar.', 'E guarda o meu coração enquanto isso. Amém.'],
    ['Pai, eu te agradeço por quem me amou nos meus dias ruins.', 'Naquele abraço, tu também estavas.', 'Que alguém possa dizer isso de mim um dia.', 'O teu amor é a minha casa. Amém.'],
  ],
  perdao: [
    ['Pai, eu errei, e tu sabes onde.', 'Eu não quero mais me esconder nem inventar desculpas.', 'Lava o meu coração e me ajuda a recomeçar.', 'Eu recebo o teu perdão. Amém.'],
    ['Senhor, eu já te pedi perdão por isto tantas vezes.', 'E continuo me condenando à noite.', 'Faz a tua voz ser mais forte do que a minha acusação.', 'Se tu me perdoaste, eu solto a pedra. Amém.'],
    ['Deus, há uma ferida que alguém deixou em mim.', 'Tu viste o que aconteceu. Nada daquilo foi pequeno para ti.', 'Cura primeiro. Depois me ensina a perdoar, no teu tempo.', 'E guarda-me em segurança. Amém.'],
    ['Pai, eu voltei com a roupa suja da estrada.', 'Eu tinha um discurso pronto, e já o esqueci.', 'Só sei que quero estar em casa contigo.', 'Abraça-me. Amém.'],
    ['Senhor, cria em mim um coração puro.', 'Não um remendo, um coração novo.', 'Devolve-me a alegria que eu perdi pelo caminho.', 'E usa a minha história para acolher alguém. Amém.'],
    ['Jesus, tu pediste perdão até por quem te feria.', 'Eu ainda não consigo, e te digo a verdade.', 'Segura a minha mão neste caminho comprido.', 'Que a amargura não more em mim. Amém.'],
  ],
  esperanca: [
    ['Senhor, há dias em que é difícil esperar.', 'Eu olho para o céu, e ele parece quieto.', 'Fica perto de mim enquanto a resposta não vem.', 'E acende de novo uma luz pequena aqui dentro. Amém.'],
    ['Pai, tu conheces as lágrimas que ninguém viu.', 'Recolhe cada uma, como prometeste.', 'Não me peças pressa. Só não me deixes.', 'Eu espero em ti. Amém.'],
    ['Jesus, há uma cadeira vazia na minha vida.', 'A saudade chega sem avisar.', 'Tu também choraste diante de um túmulo. Tu entendes.', 'Fica comigo na saudade, até o dia sem lágrimas. Amém.'],
    ['Senhor, este lugar dentro de mim está seco.', 'Sopra sobre ele a tua vida.', 'Mesmo que comece pequeno, mesmo que demore.', 'Tu fazes caminhos no deserto. Amém.'],
    ['Pai, o meu futuro me assusta mais do que eu conto.', 'Mas tu já estás nele, com a mesma bondade de ontem.', 'Ajuda-me a viver só o dia de hoje.', 'Amanhã a tua misericórdia será nova outra vez. Amém.'],
    ['Jesus, eu não entendo tudo o que aconteceu.', 'Guardo contigo as perguntas que ficaram sem resposta.', 'E seguro esta certeza: tu vives.', 'Por isso eu ainda espero. Amém.'],
  ],
  palavra: [
    ['Senhor, fala comigo pela tua Palavra.', 'Há dias em que eu leio e nada parece acontecer.', 'Rega assim mesmo a raiz que eu não vejo.', 'E acende a tua luz no meu caminho. Amém.'],
    ['Pai, tantas palavras passam por mim num dia só.', 'Que a tua fique.', 'Quando eu não entender, dá-me paciência.', 'Quando eu entender, dá-me coragem para viver. Amém.'],
    ['Jesus, para onde eu iria?', 'Só tu tens palavras de vida eterna.', 'Guarda uma delas no meu coração hoje.', 'E traz de volta à memória quando eu mais precisar. Amém.'],
    ['Deus, a tua Palavra chega onde ninguém chega.', 'Se ela tocar numa ferida, toca com cuidado.', 'Se ela me corrigir, segura a minha mão.', 'Eu quero ser quem tu dizes que eu sou. Amém.'],
    ['Senhor, eu te agradeço por quem me ensinou a Bíblia.', 'Pelas vozes que leram para mim, pelos livros marcados.', 'Que essa herança não pare em mim.', 'Fala, porque eu quero ouvir. Amém.'],
    ['Pai, tira de mim a leitura apressada.', 'Eu quero ficar um pouco mais nesta página.', 'Que uma frase de hoje vire uma atitude minha.', 'E que alguém veja a tua luz por causa disso. Amém.'],
  ],
  oracao: [
    ['Pai, tu me ouves antes de eu terminar a frase.', 'Recebe os meus pedidos, os grandes e os que parecem bobos.', 'Tu nunca achaste pequena uma dor minha.', 'Dá-me paz enquanto espero. Amém.'],
    ['Senhor, eu nem sei por onde começar.', 'Então eu fico em silêncio, e tu lês o meu coração.', 'O teu Espírito diz o que eu não consigo dizer.', 'Que bom que tu estás aqui. Amém.'],
    ['Deus, eu trago pelo nome quem precisa de ti hoje.', 'Entra naquela casa, naquele quarto, naquele pensamento.', 'Faz o que eu não posso fazer.', 'E cuida também de mim. Amém.'],
    ['Pai, faz tempo que a gente não conversa assim.', 'Eu me distraí, e senti a tua falta sem saber que era isso.', 'Eu te agradeço porque a porta continuou aberta.', 'Fica comigo hoje. Amém.'],
    ['Senhor, eu já te pedi isto muitas vezes.', 'Tu não me mandaste calar, e por isso eu peço de novo.', 'Se a resposta for espera, dá-me força para esperar.', 'Se for não, dá-me o teu colo. Amém.'],
    ['Jesus, tu também oraste de madrugada, com o rosto no chão.', 'Tu sabes o que é querer que algo passe.', 'Eu te conto o meu desejo e te entrego a minha vontade.', 'Seja feita a tua, e fica bem perto. Amém.'],
  ],
  servir: [
    ['Senhor, usa as minhas mãos hoje.', 'Elas são comuns, e às vezes estão cansadas.', 'Que o meu trabalho seja feito para ti, mesmo sem aplauso.', 'Tu vês, e isso me basta. Amém.'],
    ['Jesus, tu vieste para servir.', 'Tira de mim a vontade de aparecer.', 'Mostra-me uma pessoa só, e o que ela precisa.', 'E que eu não passe direto por ela. Amém.'],
    ['Pai, eu cuido de tanta gente e às vezes me esqueço de mim.', 'Enche de novo o que eu esvaziei.', 'Ensina-me a dar sem me perder.', 'E descansa o meu coração em ti. Amém.'],
    ['Deus, o que eu tenho parece pouco.', 'Tu já fizeste muito com cinco pães.', 'Recebe o meu tempo, a minha escuta e o meu jeito.', 'E multiplica onde eu não alcanço. Amém.'],
    ['Senhor, há dias em que fazer o bem cansa.', 'Eu planto e não vejo nada nascer.', 'Lembra-me de que o crescimento é teu.', 'E não me deixes desistir de amar. Amém.'],
    ['Pai, faz de mim uma boa notícia para alguém.', 'Na fila, no trabalho, na mesa de casa.', 'Que a minha voz chegue mansa e na hora certa.', 'E que vejam a ti no que eu faço. Amém.'],
  ],
  graca: [
    ['Deus, eu não mereci, e mesmo assim tu me amaste.', 'Eu paro de fazer contas contigo agora.', 'Recebo de mãos vazias o que tu me dás.', 'Que a minha vida seja um agradecimento. Amém.'],
    ['Jesus, tu deste a vida por mim.', 'Por mim, com esta história e este nome.', 'Eu entrego a ti o meu passado e o meu futuro.', 'Faz tudo novo em mim. Amém.'],
    ['Pai, eu passo tanto tempo tentando provar o meu valor.', 'Para os outros, para mim, até para ti.', 'Lembra-me de que eu já tenho lugar na tua casa.', 'Eu quero entrar e ficar. Amém.'],
    ['Senhor, há uma parte da minha história que eu não conto.', 'Tu a conheces e não foste embora.', 'Entra também ali, com a tua luz mansa.', 'E transforma em graça o que era vergonha. Amém.'],
    ['Jesus, eu tenho sede de alguma coisa que não sei explicar.', 'Já procurei em tantos lugares.', 'Hoje eu venho a ti.', 'Enche-me da vida que só tu tens. Amém.'],
    ['Pai, o teu amor me encontrou longe e me trouxe para perto.', 'Que eu nunca me acostume com isso.', 'Quando eu julgar alguém, lembra-me de onde eu vim.', 'E que a tua graça passe por mim. Amém.'],
  ],
};

/** Passo "Amém": a bênção para levar para o resto do dia (três por tema). */
export const BLESSINGS = {
  descanso: ['Vá devagar. Deus cuida do que você deixou com ele.', 'Que hoje o seu coração tenha onde deitar.', 'O descanso de Deus vai com você, também no meio da correria.'],
  coragem: ['Vá. Deus já está lá na frente.', 'Que o seu próximo passo seja firme, mesmo com medo.', 'Você sai daqui com Deus ao seu lado.'],
  confianca: ['O que você entregou está em boas mãos.', 'Quando a preocupação voltar, lembre a quem você já contou.', 'Vá em paz. Deus não perdeu nenhum detalhe seu.'],
  direcao: ['Que Deus ilumine o próximo passo.', 'Vá com calma. Quem guia você conhece o caminho.', 'Que hoje a voz de Deus seja mais clara do que a pressa.'],
  gratidao: ['Que você encontre hoje mais um motivo para agradecer.', 'Leve essa gratidão para a próxima pessoa que encontrar.', 'Que a alegria de Deus alcance você até a noite.'],
  amor: ['Vá com esta certeza: Deus ama você.', 'Que alguém sinta esse amor por meio de você hoje.', 'O amor de Deus chegou aqui antes e vai sair daqui com você.'],
  perdao: ['Pode levantar a cabeça. Deus não guarda o que já perdoou.', 'Vá em paz. O dia começa de novo daqui.', 'Que hoje você trate o seu coração como Deus trata.'],
  esperanca: ['A noite não tem a última palavra. Vá em paz.', 'Deus fica com você também na parte que ainda dói.', 'Que uma luz pequena acompanhe você até amanhã.'],
  palavra: ['Leve uma frase com você. Ela vai fazer companhia.', 'Que esta Palavra trabalhe em você durante o dia.', 'O que Deus plantou hoje continua crescendo.'],
  oracao: ['A conversa não termina aqui. Fale com ele durante o dia.', 'Deus ouviu. Vá em paz.', 'O que você disse baixinho chegou lá.'],
  servir: ['Vá. O bem que você faz não passa em branco diante de Deus.', 'Que hoje as suas mãos sejam resposta para alguém.', 'Deus vê o que ninguém agradece.'],
  graca: ['Você não precisa pagar por este amor. Só viver com ele.', 'Vá de mãos abertas. A graça de Deus basta para hoje.', 'Que você se lembre o dia inteiro: Deus amou você primeiro.'],
};
