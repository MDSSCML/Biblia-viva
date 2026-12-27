// Passagens que as pessoas procuram pelo nome: "filho pródigo", "bom samaritano", "arca de Noé". Quase nenhum desses nomes
// está escrito no texto da Bíblia, e a busca por palavra não acha nada. Regras puras, sem tela e sem internet.
//
// Para pôr uma passagem nova: uma linha em PASSAGES, na ordem da Bíblia, com os nomes separados por "|" (o primeiro é o que
// aparece na tela) e onde ela fica ("LUK 15:11-32"; de um capítulo a outro, "GEN 1:1-2:3"). Não precisa repetir o nome com
// outro plural, outro tempo do verbo ou número em algarismo. O teste confere cada uma com o texto da Bíblia.
import { modernSpelling, plainText, rootOf, soundOf, spelledOut, wordDistance } from './verse-finder.mjs';

const PASSAGES = [
  // Antigo Testamento
  ['A criação do mundo|criação|sete dias da criação', 'GEN 1:1-2:3'],
  ['Adão e Eva no jardim do Éden|adão eva|adão|eva|jardim éden', 'GEN 2:4-25'],
  ['O pecado de Adão e Eva|fruto proibido|queda do homem|pecado original|serpente eva', 'GEN 3:1-24'],
  ['Caim e Abel', 'GEN 4:1-16'],
  ['Enoque andou com Deus|enoque', 'GEN 5:21-24'],
  ['Os gigantes antes do dilúvio|gigantes|nefilins', 'GEN 6:1-8'],
  ['A arca de Noé|noé|dilúvio', 'GEN 6:9-9:17'],
  ['O arco-íris e a aliança com Noé|arco-íris', 'GEN 9:8-17'],
  ['A torre de Babel|babel', 'GEN 11:1-9'],
  ['O chamado de Abraão|chamado abrão', 'GEN 12:1-9'],
  ['Abraão e Ló se separam|abraão ló', 'GEN 13:1-18'],
  ['Abraão e Melquisedeque|melquisedeque', 'GEN 14:17-24'],
  ['A aliança de Deus com Abraão', 'GEN 15:1-21'],
  ['A visita dos três homens a Abraão|sara riu|três anjos abraão', 'GEN 18:1-15'],
  ['Abraão pede por Sodoma|abraão intercede sodoma', 'GEN 18:16-33'],
  ['Sodoma e Gomorra|destruição de sodoma|sodoma', 'GEN 19:1-29'],
  ['A mulher de Ló|estátua de sal|mulher virou estátua de sal|ló sal', 'GEN 19:15-26'],
  ['O nascimento de Isaque', 'GEN 21:1-7'],
  ['Agar e Ismael no deserto|agar|hagar|ismael', 'GEN 21:8-21'],
  ['O sacrifício de Isaque|abraão isaque|abraão sacrifica filho', 'GEN 22:1-19'],
  ['Isaque e Rebeca|rebeca|casamento de isaque', 'GEN 24:1-67'],
  ['Esaú vende o direito de primogênito|esaú jacó|prato de lentilhas|venda da primogenitura', 'GEN 25:19-34'],
  ['Jacó engana Isaque|bênção de isaque|jacó engana o pai', 'GEN 27:1-40'],
  ['A escada de Jacó|sonho de jacó', 'GEN 28:10-22'],
  ['Jacó e Raquel|raquel e lia', 'GEN 29:1-30'],
  ['Jacó luta com o anjo|luta de jacó', 'GEN 32:22-32'],
  ['José vendido pelos irmãos|túnica de josé|josé irmãos|josé do egito|túnica colorida|sonhos de josé', 'GEN 37:1-36'],
  ['Judá e Tamar', 'GEN 38:1-30'],
  ['José e a mulher de Potifar', 'GEN 39:1-23'],
  ['José e os sonhos do faraó|sonho do faraó|vacas gordas e vacas magras|sete vacas|josé interpreta sonhos', 'GEN 41:1-40'],
  ['José perdoa os irmãos|perdão de josé', 'GEN 45:1-15'],
  ['Moisés no cesto|nascimento de moisés|moisés bebê', 'EXO 2:1-10'],
  ['A sarça ardente|sarça|chamado de moisés', 'EXO 3:1-15'],
  ['As dez pragas do Egito|dez pragas', 'EXO 7:14-12:30'],
  ['A primeira Páscoa|cordeiro pascal|páscoa judeus', 'EXO 12:1-28'],
  ['A coluna de nuvem e de fogo|coluna de fogo|coluna de nuvem', 'EXO 13:17-22'],
  ['A travessia do mar Vermelho|mar vermelho|abertura do mar|moisés abre o mar', 'EXO 14:1-31'],
  ['O cântico de Moisés|miriã|cântico de miriã', 'EXO 15:1-21'],
  ['O maná no deserto|maná', 'EXO 16:1-36'],
  ['A água que saiu da rocha|água da rocha|moisés bate na rocha|moisés água pedra', 'EXO 17:1-7'],
  ['Os dez mandamentos', 'EXO 20:1-17'],
  ['A arca da aliança|arca do concerto', 'EXO 25:10-22'],
  ['O tabernáculo', 'EXO 26:1-37'],
  ['O bezerro de ouro', 'EXO 32:1-35'],
  ['A bênção sacerdotal|bênção de arão', 'NUM 6:22-27'],
  ['Os doze espias|doze espiões', 'NUM 13:1-33'],
  ['A serpente de bronze', 'NUM 21:4-9'],
  ['A jumenta de Balaão|jumenta que falou|balaão|burro que falou|mula que falou', 'NUM 22:21-35'],
  ['A morte de Moisés|moisés terra prometida', 'DEU 34:1-12'],
  ['Raabe e os espias|raabe', 'JOS 2:1-24'],
  ['A travessia do rio Jordão|jordão se abriu|josué jordão', 'JOS 3:1-17'],
  ['As muralhas de Jericó|muros de jericó|queda de jericó', 'JOS 6:1-27'],
  ['O sol parou para Josué', 'JOS 10:12-14'],
  ['Débora e Baraque|débora', 'JDG 4:1-24'],
  ['O cântico de Débora', 'JDG 5:1-31'],
  ['O chamado de Gideão|gideão|gideão e a lã|porção de lã', 'JDG 6:11-40'],
  ['Gideão e os trezentos homens|gideão trezentos', 'JDG 7:1-25'],
  ['A filha de Jefté|jefté', 'JDG 11:29-40'],
  ['A história de Sansão|força de sansão|cabelo de sansão', 'JDG 13:1-16:31'],
  ['O nascimento de Sansão', 'JDG 13:1-25'],
  ['Sansão e Dalila|dalila', 'JDG 16:4-31'],
  ['Rute e Noemi', 'RUT 1:1-22'],
  ['Rute e Boaz', 'RUT 2:1-23'],
  ['Ana pede um filho a Deus|oração de ana', '1SA 1:1-28'],
  ['O chamado de Samuel|samuel menino', '1SA 3:1-21'],
  ['Davi é escolhido rei|unção de davi|davi ungido', '1SA 16:1-13'],
  ['Davi toca harpa para Saul|harpa de davi', '1SA 16:14-23'],
  ['Davi e Golias|golias|gigante golias', '1SA 17:1-58'],
  ['A amizade de Davi e Jônatas', '1SA 18:1-4'],
  ['Davi poupa a vida de Saul|davi saul caverna', '1SA 24:1-22'],
  ['Davi e Abigail|abigail', '1SA 25:2-42'],
  ['A médium de En-Dor|feiticeira de endor|bruxa de endor|saul feiticeira', '1SA 28:3-25'],
  ['Davi dança diante da arca|davi dançou', '2SA 6:12-23'],
  ['Davi e Mefibosete|mefibosete', '2SA 9:1-13'],
  ['Davi e Bate-Seba|pecado de davi|davi urias|bate-seba', '2SA 11:1-27'],
  ['A morte de Absalão|absalão', '2SA 18:1-33'],
  ['Salomão pede sabedoria|sabedoria de salomão', '1KI 3:5-15'],
  ['O julgamento de Salomão|salomão duas mães|justiça de salomão|cortar a criança ao meio|dividir a criança', '1KI 3:16-28'],
  ['O templo de Salomão|salomão constrói templo', '1KI 6:1-38'],
  ['A rainha de Sabá', '1KI 10:1-13'],
  ['Elias e os corvos', '1KI 17:1-7'],
  ['A viúva de Sarepta|elias viúva', '1KI 17:8-24'],
  ['Elias e os profetas de Baal|monte carmelo|profetas de baal|elias fogo céu', '1KI 18:20-40'],
  ['Elias e a chuva|elias orou chuva|nuvem do tamanho da mão', '1KI 18:41-46'],
  ['Elias na caverna|elias debaixo do zimbro', '1KI 19:1-18'],
  ['A vinha de Nabote|nabote', '1KI 21:1-29'],
  ['Elias sobe ao céu|carro de fogo|carruagem de fogo|arrebatamento de elias', '2KI 2:1-14'],
  ['Eliseu e as ursas|eliseu careca', '2KI 2:23-25'],
  ['O azeite da viúva|eliseu viúva', '2KI 4:1-7'],
  ['A mulher sunamita|sunamita', '2KI 4:8-37'],
  ['A cura de Naamã|naamã', '2KI 5:1-19'],
  ['A cobiça de Geazi|geazi', '2KI 5:20-27'],
  ['O machado que flutuou', '2KI 6:1-7'],
  ['A morte de Jezabel|jezabel', '2KI 9:30-37'],
  ['A doença de Ezequias|cura de ezequias|ezequias quinze anos', '2KI 20:1-11'],
  ['Josias e o livro da Lei|josias', '2KI 22:1-20'],
  ['A queda de Jerusalém|cativeiro da babilônia|exílio da babilônia', '2KI 25:1-21'],
  ['A oração de Jabez|jabez', '1CH 4:9-10'],
  ['Josafá vence com louvor|josafá', '2CH 20:1-30'],
  ['Neemias e os muros de Jerusalém|neemias muros|muros de jerusalém', 'NEH 2:1-20'],
  ['Ester diante do rei|rainha ester|ester rei', 'EST 4:1-5:8'],
  ['A queda de Hamã|hamã|mordecai|mardoqueu', 'EST 7:1-10'],
  ['O sofrimento de Jó|jó|provação de jó|paciência de jó|jó perdeu tudo', 'JOB 1:1-2:13'],
  ['Deus responde a Jó', 'JOB 38:1-41'],
  ['A restauração de Jó|jó recebeu em dobro', 'JOB 42:7-17'],
  ['O salmo do bom pastor|salmo do pastor', 'PSA 23:1-6'],
  ['A mulher virtuosa', 'PRO 31:10-31'],
  ['Tempo para tudo', 'ECC 3:1-8'],
  ['O chamado de Isaías|visão de isaías', 'ISA 6:1-13'],
  ['O servo sofredor', 'ISA 52:13-53:12'],
  ['A casa do oleiro|vaso do oleiro', 'JER 18:1-10'],
  ['A visão de Ezequiel|rodas de ezequiel', 'EZK 1:1-28'],
  ['O vale de ossos secos|vale dos ossos', 'EZK 37:1-14'],
  ['Daniel e a comida do rei|daniel legumes', 'DAN 1:8-21'],
  ['O sonho de Nabucodonosor|sonho da estátua|estátua de nabucodonosor', 'DAN 2:31-45'],
  ['Os três jovens na fornalha|fornalha ardente|fornalha de fogo|sadraque mesaque abede-nego|três amigos na fornalha|três homens na fornalha', 'DAN 3:1-30'],
  ['A escrita na parede|mão que escreveu na parede|festa de belsazar', 'DAN 5:1-31'],
  ['Daniel na cova dos leões|cova dos leões|daniel na cova|daniel leões', 'DAN 6:1-28'],
  ['Os quatro animais de Daniel|quatro bestas de daniel', 'DAN 7:1-28'],
  ['As setenta semanas de Daniel|setenta semanas', 'DAN 9:20-27'],
  ['Oseias e Gômer|gômer', 'HOS 1:1-11'],
  ['Jonas e o grande peixe|jonas baleia|jonas peixe|baleia|jonas', 'JON 1:1-2:10'],
  // Novo Testamento
  ['A genealogia de Jesus|árvore genealógica de jesus', 'MAT 1:1-17'],
  ['José, marido de Maria, sonha com o anjo|josé marido de maria', 'MAT 1:18-25'],
  ['A visita dos magos|reis magos|magos do oriente|estrela de belém', 'MAT 2:1-12'],
  ['A fuga para o Egito|jesus no egito|herodes matou crianças|matança dos inocentes', 'MAT 2:13-23'],
  ['João Batista no deserto|joão batista pregando', 'MAT 3:1-12'],
  ['O batismo de Jesus|jesus batizado', 'MAT 3:13-17'],
  ['A tentação de Jesus|jesus no deserto|jesus tentado', 'MAT 4:1-11'],
  ['O chamado dos primeiros discípulos|pescadores de homens', 'MAT 4:18-22'],
  ['O sermão do monte|sermão da montanha', 'MAT 5:1-7:29'],
  ['As bem-aventuranças', 'MAT 5:1-12'],
  ['O sal da terra e a luz do mundo|sal da terra', 'MAT 5:13-16'],
  ['O pai-nosso|oração que jesus ensinou', 'MAT 6:9-13'],
  ['Os lírios do campo e as aves do céu|lírios do campo|aves do céu', 'MAT 6:25-34'],
  ['O cisco e a trave|argueiro|trave no olho', 'MAT 7:1-5'],
  ['A porta estreita|porta larga', 'MAT 7:13-14'],
  ['Os falsos profetas|lobos em pele de ovelha|lobo pele cordeiro', 'MAT 7:15-20'],
  ['A casa na rocha e a casa na areia|casa na rocha|casa na areia|dois construtores', 'MAT 7:24-27'],
  ['Jesus cura um leproso|leproso', 'MAT 8:1-4'],
  ['O centurião que teve fé|centurião', 'MAT 8:5-13'],
  ['Os doze apóstolos|doze discípulos|nomes dos discípulos|nomes dos apóstolos', 'MAT 10:1-4'],
  ['A parábola do semeador', 'MAT 13:1-23'],
  ['O joio e o trigo', 'MAT 13:24-30'],
  ['O grão de mostarda|semente de mostarda', 'MAT 13:31-32'],
  ['O tesouro escondido e a pérola|tesouro escondido|pérola de grande valor', 'MAT 13:44-46'],
  ['Jesus anda sobre as águas|jesus andou sobre o mar|pedro andou sobre as águas', 'MAT 14:22-33'],
  ['A mulher cananeia|siro-fenícia|cananeia', 'MAT 15:21-28'],
  ['A transfiguração de Jesus|transfiguração', 'MAT 17:1-13'],
  ['A moeda na boca do peixe', 'MAT 17:24-27'],
  ['O servo que não perdoou|credor incompassivo|servo impiedoso', 'MAT 18:21-35'],
  ['O jovem rico|fundo da agulha|camelo agulha', 'MAT 19:16-30'],
  ['Os trabalhadores da vinha', 'MAT 20:1-16'],
  ['A entrada de Jesus em Jerusalém|domingo de ramos|entrada triunfal', 'MAT 21:1-11'],
  ['Jesus expulsa os vendedores do templo|vendilhões do templo|purificação do templo|cambistas', 'MAT 21:12-17'],
  ['A figueira que secou|figueira seca|figueira amaldiçoada', 'MAT 21:18-22'],
  ['Os lavradores maus|vinhateiros homicidas', 'MAT 21:33-46'],
  ['A festa de casamento do rei|parábola das bodas|veste nupcial', 'MAT 22:1-14'],
  ['O imposto de César|dai a césar|moeda de césar', 'MAT 22:15-22'],
  ['O grande mandamento|maior mandamento', 'MAT 22:34-40'],
  ['Os sinais do fim dos tempos|fim dos tempos|sinais da vinda de jesus|sinais do fim|volta de jesus|segunda vinda de jesus', 'MAT 24:1-31'],
  ['As dez virgens|virgens prudentes|virgens', 'MAT 25:1-13'],
  ['A parábola dos talentos', 'MAT 25:14-30'],
  ['As ovelhas e os bodes', 'MAT 25:31-46'],
  ['Judas trai Jesus por trinta moedas|trinta moedas', 'MAT 26:14-16'],
  ['A santa ceia|última ceia|ceia do senhor', 'MAT 26:17-30'],
  ['Jesus no Getsêmani|getsêmani|jesus no horto', 'MAT 26:36-46'],
  ['A traição de Judas|judas traiu jesus|beijo de judas', 'MAT 26:47-56'],
  ['A morte de Judas|judas se enforcou', 'MAT 27:3-10'],
  ['Jesus diante de Pilatos|pilatos|pilatos lavou as mãos|barrabás', 'MAT 27:11-26'],
  ['A coroa de espinhos', 'MAT 27:27-31'],
  ['O sepultamento de Jesus|josé de arimateia', 'MAT 27:57-61'],
  ['A ressurreição de Jesus|jesus ressuscitou|túmulo vazio', 'MAT 28:1-10'],
  ['A grande comissão', 'MAT 28:16-20'],
  ['A sogra de Pedro', 'MRK 1:29-34'],
  ['O paralítico descido pelo telhado|paralítico telhado|paralítico de cafarnaum|paralítico quatro amigos', 'MRK 2:1-12'],
  ['O homem da mão atrofiada|mão mirrada|mão seca|mão ressequida', 'MRK 3:1-6'],
  ['Jesus acalma a tempestade|tempestade acalmada|jesus tempestade|jesus dormia no barco', 'MRK 4:35-41'],
  ['O homem dominado por Legião|gadareno|endemoninhado gadareno|geraseno|demônios nos porcos|porcos no mar', 'MRK 5:1-20'],
  ['A filha de Jairo|jairo', 'MRK 5:21-43'],
  ['A mulher do fluxo de sangue|mulher tocou manto|hemorragia|mulher tocou na roupa de jesus', 'MRK 5:25-34'],
  ['A morte de João Batista|cabeça de joão batista', 'MRK 6:14-29'],
  ['Jesus cura um surdo|surdo e gago|surdo e mudo', 'MRK 7:31-37'],
  ['Jesus e as crianças|jesus abençoa crianças', 'MRK 10:13-16'],
  ['O cego Bartimeu|bartimeu|cego de jericó|jesus cura cego', 'MRK 10:46-52'],
  ['A oferta da viúva|viúva pobre|duas moedas', 'MRK 12:41-44'],
  ['Zacarias e o anjo|zacarias mudo', 'LUK 1:5-25'],
  ['O anúncio do anjo a Maria|anunciação|anjo gabriel maria', 'LUK 1:26-38'],
  ['Maria visita Isabel|isabel', 'LUK 1:39-45'],
  ['O cântico de Maria|magnificat', 'LUK 1:46-55'],
  ['O nascimento de João Batista', 'LUK 1:57-80'],
  ['O nascimento de Jesus|natal|nasceu jesus|jesus na manjedoura', 'LUK 2:1-20'],
  ['Os pastores de Belém|pastores e os anjos', 'LUK 2:8-20'],
  ['Simeão e Ana no templo|simeão|ana profetisa', 'LUK 2:25-38'],
  ['Jesus no templo aos doze anos|jesus doze anos|jesus menino templo', 'LUK 2:41-52'],
  ['A pesca maravilhosa', 'LUK 5:1-11'],
  ['O filho da viúva de Naim|viúva de naim', 'LUK 7:11-17'],
  ['A mulher que ungiu os pés de Jesus|vaso de alabastro|mulher pecadora|lavou os pés de jesus com lágrimas', 'LUK 7:36-50'],
  ['O bom samaritano|samaritano', 'LUK 10:25-37'],
  ['Marta e Maria|maria melhor parte', 'LUK 10:38-42'],
  ['O amigo da meia-noite|amigo importuno', 'LUK 11:5-8'],
  ['O rico insensato|rico tolo|rico do celeiro', 'LUK 12:13-21'],
  ['A figueira sem frutos|figueira estéril', 'LUK 13:6-9'],
  ['A mulher encurvada', 'LUK 13:10-17'],
  ['O grande banquete|parábola do banquete', 'LUK 14:15-24'],
  ['A ovelha perdida|cem ovelhas|noventa nove ovelhas|99 ovelhas', 'LUK 15:1-7'],
  ['A moeda perdida|dracma perdida', 'LUK 15:8-10'],
  ['O filho pródigo|pródigo', 'LUK 15:11-32'],
  ['O administrador desonesto|mordomo infiel|administrador infiel', 'LUK 16:1-13'],
  ['O rico e Lázaro', 'LUK 16:19-31'],
  ['Os dez leprosos', 'LUK 17:11-19'],
  ['A viúva e o juiz|juiz iníquo|viúva persistente', 'LUK 18:1-8'],
  ['O fariseu e o publicano', 'LUK 18:9-14'],
  ['Zaqueu|homem que subiu na árvore|zaqueu árvore', 'LUK 19:1-10'],
  ['Pedro nega Jesus|negação de pedro', 'LUK 22:54-62'],
  ['A crucificação de Jesus|crucificação|morte de jesus|jesus na cruz|calvário|gólgota', 'LUK 23:26-49'],
  ['O ladrão na cruz|bom ladrão|ladrão arrependido', 'LUK 23:39-43'],
  ['No caminho de Emaús|emaús|discípulos de emaús', 'LUK 24:13-35'],
  ['As bodas de Caná|casamento em caná|água em vinho|água vira vinho|primeiro milagre de jesus', 'JHN 2:1-11'],
  ['Nicodemos|novo nascimento', 'JHN 3:1-21'],
  ['A mulher samaritana|samaritana', 'JHN 4:1-42'],
  ['O paralítico de Betesda|tanque de betesda', 'JHN 5:1-15'],
  ['A multiplicação dos pães|cinco pães dois peixes|pães e peixes', 'JHN 6:1-15'],
  ['A mulher adúltera|adúltera|primeira pedra|atire a primeira pedra|mulher apedrejada', 'JHN 8:1-11'],
  ['O cego de nascença|cego de siloé|cego lama|cego lodo|cego cuspe', 'JHN 9:1-41'],
  ['O bom pastor', 'JHN 10:1-18'],
  ['A ressurreição de Lázaro|lázaro ressuscitou', 'JHN 11:1-44'],
  ['Maria unge os pés de Jesus|maria perfume jesus|nardo puro', 'JHN 12:1-8'],
  ['Jesus lava os pés dos discípulos|lava pés', 'JHN 13:1-17'],
  ['A videira verdadeira|videira ramos', 'JHN 15:1-17'],
  ['A oração de Jesus pelos discípulos|oração sacerdotal', 'JHN 17:1-26'],
  ['Maria Madalena vê Jesus ressuscitado|maria madalena', 'JHN 20:11-18'],
  ['A dúvida de Tomé|tomé duvidou|incredulidade de tomé', 'JHN 20:24-29'],
  ['Jesus e Pedro na praia|pedro tu me amas', 'JHN 21:15-19'],
  ['A ascensão de Jesus|ascensão|jesus subiu ao céu', 'ACT 1:6-11'],
  ['O dia de Pentecostes|pentecostes|descida do espírito santo|línguas de fogo|derramamento do espírito santo', 'ACT 2:1-13'],
  ['A vida dos primeiros cristãos|igreja primitiva|primeira igreja', 'ACT 2:42-47'],
  ['O coxo da porta Formosa|porta formosa|cura do coxo', 'ACT 3:1-10'],
  ['Ananias e Safira', 'ACT 5:1-11'],
  ['A escolha dos sete diáconos|sete diáconos', 'ACT 6:1-7'],
  ['A morte de Estêvão|apedrejamento de estêvão|estêvão apedrejado', 'ACT 7:54-60'],
  ['Simão, o mágico|simão mago', 'ACT 8:9-25'],
  ['Filipe e o etíope|eunuco etíope|eunuco', 'ACT 8:26-40'],
  ['A conversão de Paulo|conversão de saulo|caminho de damasco|estrada de damasco', 'ACT 9:1-19'],
  ['Dorcas volta à vida|dorcas|tabita', 'ACT 9:36-43'],
  ['Pedro e Cornélio|cornélio', 'ACT 10:1-48'],
  ['Pedro é solto da prisão|pedro prisão anjo', 'ACT 12:1-17'],
  ['O concílio de Jerusalém', 'ACT 15:1-29'],
  ['Lídia, a vendedora de púrpura|lídia|vendedora de púrpura', 'ACT 16:11-15'],
  ['Paulo e Silas na prisão|paulo silas|carcereiro de filipos', 'ACT 16:16-40'],
  ['Paulo em Atenas|deus desconhecido|areópago', 'ACT 17:16-34'],
  ['Os filhos de Ceva|sete filhos de ceva', 'ACT 19:11-20'],
  ['Êutico cai da janela|êutico|jovem que caiu da janela', 'ACT 20:7-12'],
  ['O naufrágio de Paulo|naufrágio|paulo naufragou', 'ACT 27:1-44'],
  ['Paulo e a víbora', 'ACT 28:1-6'],
  ['A ceia do Senhor na carta aos Coríntios|ceia em coríntios', '1CO 11:23-34'],
  ['Os dons do Espírito|dons espirituais', '1CO 12:1-11'],
  ['O corpo e seus membros|corpo de cristo membros', '1CO 12:12-31'],
  ['O capítulo do amor|hino ao amor|poema do amor', '1CO 13:1-13'],
  ['A ressurreição dos mortos', '1CO 15:12-58'],
  ['O espinho na carne', '2CO 12:7-10'],
  ['As obras da carne', 'GAL 5:19-21'],
  ['O fruto do Espírito', 'GAL 5:22-23'],
  ['Os dons ministeriais|cinco ministérios', 'EPH 4:11-16'],
  ['Marido e mulher|deveres dos maridos e das esposas|maridos amem esposas', 'EPH 5:22-33'],
  ['A armadura de Deus|armadura do cristão', 'EPH 6:10-18'],
  ['A humildade de Cristo', 'PHP 2:5-11'],
  ['O arrebatamento da igreja|arrebatamento', '1TH 4:13-18'],
  ['Os requisitos para bispos e diáconos|qualificações do bispo', '1TI 3:1-13'],
  ['Os heróis da fé|galeria da fé', 'HEB 11:1-40'],
  ['A fé e as obras|fé sem obras', 'JAS 2:14-26'],
  ['O domínio da língua|poder da língua', 'JAS 3:1-12'],
  ['As sete igrejas do Apocalipse|sete igrejas', 'REV 2:1-3:22'],
  ['O livro dos sete selos|livro selado', 'REV 5:1-14'],
  ['Os quatro cavaleiros do Apocalipse|cavaleiros do apocalipse|quatro cavaleiros', 'REV 6:1-8'],
  ['As sete trombetas', 'REV 8:6-9:21'],
  ['A mulher e o dragão|dragão vermelho', 'REV 12:1-17'],
  ['O número da besta|marca da besta|666', 'REV 13:11-18'],
  ['As sete taças da ira|sete taças', 'REV 16:1-21'],
  ['O Armagedom|batalha do armagedom', 'REV 16:12-16'],
  ['As bodas do Cordeiro|ceia das bodas', 'REV 19:6-10'],
  ['Os mil anos|milênio|reino de mil anos', 'REV 20:1-6'],
  ['O juízo final|grande trono branco|trono branco', 'REV 20:11-15'],
  ['A nova Jerusalém|novo céu nova terra', 'REV 21:1-27'],
];

/** Palavras que cercam o nome e não mudam a passagem: "onde fica a história do filho pródigo na Bíblia". */
const AROUND = new Set(('a o as os um uma de do da dos das em no na nos nas e com para pra por pelo pela que qual quem onde ao aos se sobre quando como aquele aquela aqueles aquelas '
  + 'esta foi era tem tinha fica quero queria procuro procurar achar ler lendo leitura historia historias parabola parabolas passagem passagens texto trecho parte capitulo versiculo '
  + 'versiculos biblia biblica biblico livro milagre conta contar fala fale falar diz dizer').split(' '));
/** Uma letra trocada só vale em palavra com pelo menos este tanto de letras. */
const LONG_WORD = 6;

/** As palavras que contam num nome, sem repetir: como se escreve hoje, o som e a raiz de cada uma. */
const readName = (text) => {
  const words = (plainText(text).match(/[a-z0-9]+/g) ?? []).map(spelledOut).filter((word) => !AROUND.has(word)).map(modernSpelling);
  return [...new Set(words)].map((spelling) => ({ spelling, sound: soundOf(spelling), root: rootOf(spelling) }));
};

/** Quanto a palavra digitada parece a do nome: 3, é ela; 2, o som é o mesmo; 1, é da mesma raiz ou tem uma letra trocada; 0, é outra. */
function likeness(typed, wanted) {
  if (typed.spelling === wanted.spelling) return 3;
  if (typed.sound === wanted.sound) return 2;
  return typed.root === wanted.root || (wanted.sound.length >= LONG_WORD && wordDistance(typed.sound, wanted.sound, 1) === 1) ? 1 : 0;
}

/** Lê "GEN 1:1-2:3" ou "LUK 15:11-32". */
function readPlace(place) {
  const [, bookId, chapter, verse, lastChapter, lastVerse] = /^(\S+) (\d+):(\d+)-(?:(\d+):)?(\d+)$/.exec(place);
  return { bookId, chapter: Number(chapter), verse: Number(verse), lastChapter: Number(lastChapter ?? chapter), lastVerse: Number(lastVerse) };
}

/** Todas, com os nomes já lidos. */
export const KNOWN_PASSAGES = Object.freeze(PASSAGES.map(([names, place]) => {
  const all = names.split('|');
  return Object.freeze({ title: all[0], names: Object.freeze(all.map(readName)), ...readPlace(place) });
}));

/** Em quantas passagens cada raiz aparece: "Jairo" diz mais do que "Jesus". */
const USES = new Map();
for (const { names } of KNOWN_PASSAGES) for (const root of new Set(names.flat().map((word) => word.root))) USES.set(root, (USES.get(root) ?? 0) + 1);

/**
 * Acha a passagem que a pessoa chamou pelo nome.
 * @param {string} query O que ela digitou.
 * @returns {{title: string, bookId: string, chapter: number, verse: number, lastChapter: number, lastVerse: number, alone: boolean, exact: boolean}|null}
 *   Passagem. alone: ela digitou só o nome (com outras palavras, pode estar atrás de um versículo da história). exact: e com as
 *   mesmas palavras ("a língua é um fogo" não é "línguas de fogo").
 */
export function findKnownPassage(query) {
  const typed = readName(query);
  if (!typed.length || typed.length > 7) return null;
  let best = null;
  for (const passage of KNOWN_PASSAGES) {
    for (const name of passage.names) {
      // Nome de uma palavra só ("Pentecostes") precisa vir sozinho. Os outros aceitam duas palavras a mais, ou três, se têm uma
      // palavra que é quase só deles ("Jairo", "telhado").
      const extra = typed.length - name.length;
      if (extra < 0 || extra > (name.length < 2 ? 0 : name.some(({ root }) => USES.get(root) < 3) ? 3 : 2)) continue;
      const likes = name.map((wanted) => Math.max(...typed.map((word) => likeness(word, wanted))));
      if (likes.includes(0)) continue;
      const like = likes.reduce((sum, each) => sum + each, 0) / (name.length * 3);
      const exact = extra === 0 && like === 1;
      // Valem as palavras que mais dizem ("Jairo"), menos as que sobraram; no empate, a mais parecida ("samaritana" não é "samaritano").
      const score = (exact ? 1 : 0) + name.reduce((sum, { root }) => sum + 1 / USES.get(root), 0) - extra * 0.2 + like * 0.01;
      if (score > (best?.score ?? -Infinity)) best = { passage, score, extra, exact };
    }
  }
  if (!best) return null;
  const { title, bookId, chapter, verse, lastChapter, lastVerse } = best.passage;
  return { title, bookId, chapter, verse, lastChapter, lastVerse, alone: best.extra === 0, exact: best.exact };
}

/**
 * A referência por extenso: "Lucas 15:11–32" ou "Gênesis 1:1 a 2:3".
 * @param {object} passage Passagem.
 * @param {string} bookName Nome do livro.
 * @returns {string} Referência.
 */
export function knownPassageReference({ chapter, verse, lastChapter, lastVerse }, bookName) {
  return lastChapter === chapter ? `${bookName} ${chapter}:${verse}–${lastVerse}` : `${bookName} ${chapter}:${verse} a ${lastChapter}:${lastVerse}`;
}
