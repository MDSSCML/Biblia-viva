// Páginas dos devocionais (devocional/): o título que aparece no Google, a descrição e as páginas ligadas.
// Os textos são os do app (data/devocionais.json, escritos em tools/devocionais.mjs).
// O endereço de cada página é o mesmo do link que o app já envia: devocional/<id>.html.

export const DEVOCIONAIS_BUSCA = {
  'levante-se-e-coma': {
    busca: 'Levante-se e coma: devocional para quem cansou',
    descricao: 'Devocional sobre Elias em 1 Reis 19, para quem está sem forças: uma leitura de quatro minutos, com o texto da Bíblia, um passo simples para hoje e oração.',
    veja: { temas: ['cansaco', 'forca'], passagens: ['salmo-70', 'isaias-41-10'], planos: ['esperanca-7'] },
  },
  'jesus-dormia-no-barco': {
    busca: 'Jesus dormia no barco: devocional para o medo',
    descricao: 'Devocional sobre a tempestade acalmada, em Marcos 4, para quem está com medo: uma leitura curta, com o texto da Bíblia, um passo simples para hoje e oração.',
    veja: { temas: ['medo', 'ansiedade'], passagens: ['salmo-46', 'salmo-91'], planos: ['ansiedade-7'] },
  },
  'jesus-chorou': {
    busca: 'Jesus chorou: devocional para quem perdeu alguém',
    descricao: 'Devocional sobre João 11, para quem está de luto: Jesus diante do túmulo de um amigo. Leitura curta, com o texto da Bíblia, um passo simples e oração.',
    veja: { temas: ['luto', 'tristeza'], passagens: ['salmo-23'], planos: ['esperanca-7'] },
  },
  'brasas-na-praia': {
    busca: 'Brasas na praia: devocional para recomeçar',
    descricao: 'Devocional sobre Pedro e Jesus na praia, em João 21, para quem errou e quer recomeçar: leitura curta, com o texto da Bíblia, um passo para hoje e oração.',
    veja: { temas: ['esperanca', 'batismo'], passagens: ['galatas-2-20'], planos: ['marcos-16'] },
  },
  'o-caminho-mais-comprido': {
    busca: 'O caminho mais comprido: devocional sobre direção',
    descricao: 'Devocional sobre Êxodo 13, para quem precisa tomar uma decisão e não vê o caminho: leitura curta, com o texto da Bíblia, um passo para hoje e oração.',
    veja: { temas: ['direcao', 'fe'], passagens: ['jeremias-29-11', 'josue-1-9'], planos: ['proverbios-31'] },
  },
  'o-poco-que-ela-nao-via': {
    busca: 'O poço que ela não via: devocional para a solidão',
    descricao: 'Devocional sobre Hagar no deserto, em Gênesis 21, para quem se sente só: leitura curta, com o texto da Bíblia, um passo simples para hoje e uma oração.',
    veja: { temas: ['mulher', 'tristeza'], passagens: ['salmo-139'], planos: ['maes-7'] },
  },
  'uma-oracao-sem-voz': {
    busca: 'Uma oração sem voz: devocional para quem espera',
    descricao: 'Devocional sobre a oração de Ana, em 1 Samuel 1, para quem espera uma resposta de Deus: leitura curta, com o texto da Bíblia, um passo para hoje e oração.',
    veja: { temas: ['oracao', 'esperanca'], passagens: ['salmo-27', 'jeremias-29-11'], planos: ['salmos-30'] },
  },
  'jose-chorou-alto': {
    busca: 'José chorou alto: devocional sobre perdão',
    descricao: 'Devocional sobre José e os irmãos, em Gênesis 45, para quem precisa perdoar: leitura curta, com o texto da Bíblia, um passo simples para hoje e oração.',
    veja: { temas: ['raiva', 'familia'], passagens: ['salmo-7'], planos: ['pais-7'] },
  },
  'marta-marta': {
    busca: 'Marta, Marta: devocional para dias de correria',
    descricao: 'Devocional sobre Marta e Maria, em Lucas 10, para quem cuida de tudo e não para: leitura curta, com o texto da Bíblia, um passo simples para hoje e oração.',
    veja: { temas: ['cansaco', 'ansiedade'], passagens: ['mateus-6-33', 'salmo-46'], planos: ['ansiedade-7'] },
  },
  'quando-ainda-estava-longe': {
    busca: 'Quando ainda estava longe: devocional para voltar',
    descricao: 'Devocional sobre o pai que correu ao encontro do filho, em Lucas 15, para quem se afastou de Deus: leitura curta, com o texto da Bíblia e uma oração.',
    veja: { temas: ['amor', 'evangelizar'], passagens: ['joao-3-16'], planos: ['pais-7'] },
  },
  'o-que-voce-tem-em-casa': {
    busca: 'O que você tem em casa: devocional sobre sustento',
    descricao: 'Devocional sobre a viúva e o azeite, em 2 Reis 4, para quem está com as contas apertadas: leitura curta, com o texto da Bíblia, um passo e uma oração.',
    veja: { temas: ['fe', 'ansiedade'], passagens: ['mateus-6-33'], planos: ['esperanca-7'] },
  },
  'nao-esqueca-nenhum': {
    busca: 'Não esqueça nenhum: devocional de gratidão',
    descricao: 'Devocional sobre o Salmo 103, para agradecer a Deus sem esquecer nenhum cuidado: leitura curta, com o texto da Bíblia, um passo simples e uma oração.',
    veja: { temas: ['gratidao', 'aniversario'], passagens: ['salmo-139'], planos: ['salmos-30'] },
  },
  // Segunda leva (01/01/2027).
  'seguraram-as-maos-dele': {
    busca: 'Seguraram as mãos dele: devocional para o cansaço',
    descricao: 'Devocional sobre Moisés, Arão e Hur, em Êxodo 17, para quem segura tudo e está sem forças: leitura curta, com o texto da Bíblia, um passo para hoje e oração.',
    veja: { temas: ['cansaco', 'forca'], passagens: ['salmo-121', 'isaias-41-10'], planos: ['esperanca-7'] },
  },
  'com-a-porta-trancada': {
    busca: 'Com a porta trancada: devocional para o medo',
    descricao: 'Devocional sobre João 20, quando Jesus entra com a porta trancada, para quem está com medo: leitura curta, com o texto da Bíblia, um passo e uma oração.',
    veja: { temas: ['medo', 'paz'], passagens: ['salmo-91', 'salmo-27'], planos: ['ansiedade-7'] },
  },
  'nos-esperavamos': {
    busca: 'Nós esperávamos: devocional para o luto',
    descricao: 'Devocional sobre o caminho de Emaús, em Lucas 24, para quem perdeu alguém: leitura curta, com o texto da Bíblia, um passo simples para hoje e uma oração.',
    veja: { temas: ['luto', 'esperanca'], passagens: ['salmo-23'], planos: ['semana-santa-8'] },
  },
  'pela-segunda-vez': {
    busca: 'Pela segunda vez: devocional sobre Jonas',
    descricao: 'Devocional sobre Jonas 3, quando Deus chama de novo quem fugiu, para quem errou e quer recomeçar: leitura curta, com o texto da Bíblia, um passo e oração.',
    veja: { temas: ['esperanca', 'evangelizar'], passagens: ['galatas-2-20'], planos: ['quaresma-40'] },
  },
  'duas-portas-fechadas': {
    busca: 'Duas portas fechadas: devocional para decidir',
    descricao: 'Devocional sobre Paulo em Trôade, em Atos 16, para quem não sabe que caminho tomar: leitura curta, com o texto da Bíblia, um passo para hoje e oração.',
    veja: { temas: ['direcao', 'espirito-santo'], passagens: ['romanos-12-2', 'jeremias-29-11'], planos: ['pentecostes-7'] },
  },
  'traga-a-capa': {
    busca: 'Traga a capa: devocional para quem se sente só',
    descricao: 'Devocional sobre a última carta de Paulo, em 2 Timóteo 4, para quem se sente só: leitura curta, com o texto da Bíblia, um passo simples para hoje e oração.',
    veja: { temas: ['amizade', 'tristeza'], passagens: ['salmo-139', 'salmo-23'], planos: ['esperanca-7'] },
  },
  'dois-anos-inteiros': {
    busca: 'Dois anos inteiros: devocional sobre esperar',
    descricao: 'Devocional sobre José esquecido na prisão, em Gênesis 40, para quem espera há muito tempo: leitura curta, com o texto da Bíblia, um passo e uma oração.',
    veja: { temas: ['esperanca', 'fe'], passagens: ['salmo-27', 'jeremias-29-11'], planos: ['salmos-30'] },
  },
  'receba-como-se-fosse-eu': {
    busca: 'Receba como se fosse eu: devocional sobre perdoar',
    descricao: 'Devocional sobre a carta a Filemom, para quem precisa perdoar e ainda não consegue: leitura curta, com o texto da Bíblia, um passo para hoje e oração.',
    veja: { temas: ['raiva', 'amizade'], passagens: ['romanos-12-2'], planos: ['nt-90'] },
  },
  'acabou-o-vinho': {
    busca: 'Acabou o vinho: devocional para o lar',
    descricao: 'Devocional sobre as bodas de Caná, em João 2, para a casa que precisa de paz e alegria: leitura curta, com o texto da Bíblia, um passo para hoje e oração.',
    veja: { temas: ['casamento', 'familia'], passagens: ['mateus-6-33'], planos: ['maes-7'] },
  },
  'ele-bate-na-porta': {
    busca: 'Ele bate na porta: devocional para quem esfriou',
    descricao: 'Devocional sobre Apocalipse 3, quando Jesus está à porta e bate, para quem esfriou na fé: leitura curta, com o texto da Bíblia, um passo e uma oração.',
    veja: { temas: ['fe', 'volta-de-jesus'], passagens: ['joao-3-16', 'galatas-2-20'], planos: ['marcos-16'] },
  },
  'pao-para-um-dia-so': {
    busca: 'Pão para um dia só: devocional sobre o maná',
    descricao: 'Devocional sobre o maná no deserto, em Êxodo 16, para quem está com as contas apertadas: leitura curta, com o texto da Bíblia, um passo e uma oração.',
    veja: { temas: ['fe', 'ansiedade'], passagens: ['mateus-6-33'], planos: ['ansiedade-7'] },
  },
  'so-um-voltou': {
    busca: 'Só um voltou: devocional sobre os dez leprosos',
    descricao: 'Devocional sobre Lucas 17, quando um dos dez leprosos volta para agradecer: leitura curta, com o texto da Bíblia, um passo simples para hoje e uma oração.',
    veja: { temas: ['gratidao', 'cura'], passagens: ['salmo-139'], planos: ['salmos-30'] },
  },
};
