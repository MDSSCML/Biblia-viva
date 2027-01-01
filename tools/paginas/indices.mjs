// Páginas de entrada de cada parte do site (livros/, versiculos/, passagens/, devocional/, planos/, palavras/ e
// versiculo-do-dia/): título, descrição e abertura. As listas são montadas pelo gerador.
//
// - pasta: a pasta da parte. O endereço da página de entrada é a própria pasta (livros/).
// - nome: como a parte aparece no rodapé e no caminho de cada página; curto: no topo, em telas largas.
// - titulo, busca, descricao, foto e abertura: iguais aos de temas.mjs. {ano} vira o ano certo (veja planos.mjs).

export const INDICES = {
  versiculos: {
    nome: 'Versículos por tema',
    curto: 'Versículos',
    titulo: 'Versículos da Bíblia por tema',
    busca: 'Versículos da Bíblia por tema, com explicação',
    descricao: 'Versículos da Bíblia para cada momento: gratidão, amor, família, ansiedade, cura, aniversário, abertura de culto e mais, cada um com uma explicação curta.',
    foto: 'campo',
    abertura: ['Escolha o que você está vivendo, ou a ocasião em que vai usar o versículo. Cada página traz o texto da Bíblia, uma explicação curta de cada versículo e uma oração.'],
  },
  passagens: {
    nome: 'Passagens mais procuradas',
    curto: 'Passagens',
    titulo: 'As passagens mais procuradas da Bíblia, com explicação',
    busca: 'Passagens da Bíblia mais procuradas, explicadas',
    descricao: 'Salmo 91, Salmo 23, Salmo 121, os 10 Mandamentos, João 3:16, Jeremias 29:11 e outras passagens mais procuradas da Bíblia, com o texto e explicação simples.',
    foto: 'vale',
    abertura: ['São os textos que mais gente procura. Aqui eles aparecem inteiros, com uma explicação simples de cada parte, respostas para as dúvidas mais comuns e uma oração.'],
  },
  devocional: {
    nome: 'Devocionais',
    curto: 'Devocionais',
    titulo: 'Devocionais para ler com calma',
    busca: 'Devocional de hoje: textos com versículo e oração',
    descricao: 'Devocionais para ler hoje em quatro minutos, um para cada situação: medo, luto, solidão, recomeço, perdão, cansaço, gratidão. Com texto da Bíblia e oração.',
    foto: 'duna',
    abertura: ['Cada devocional entra numa história da Bíblia e fala com uma situação da vida. A leitura leva uns quatro minutos e termina com um passo simples para o dia e uma oração.'],
  },
  livros: {
    nome: 'Livros da Bíblia',
    curto: 'Livros',
    titulo: 'Livros da Bíblia em ordem: os 66 livros',
    busca: 'Livros da Bíblia em ordem: lista dos 66 livros',
    descricao: 'Os 66 livros da Bíblia em ordem, de Gênesis a Apocalipse, com número de capítulos, resumo e quem escreveu cada um. Tem também a lista dos livros por letra.',
    foto: 'areia-e-estrelas',
    abertura: ['A Bíblia usada pelas igrejas evangélicas tem 66 livros: 39 no Antigo Testamento e 27 no Novo. Toque num livro para ver quem escreveu, quando, para quem, um resumo e como ele é dividido.'],
  },
  planos: {
    nome: 'Planos de leitura',
    curto: 'Planos',
    titulo: 'Planos de leitura da Bíblia',
    busca: 'Planos de leitura da Bíblia {ano}, para imprimir',
    descricao: 'Planos de leitura da Bíblia {ano} em PDF: em 1 ano, em 3 meses, em 30 dias ou em uma semana. Baixe, imprima e marque cada dia, ou siga grátis no aplicativo.',
    foto: 'estrada',
    abertura: ['Escolha pelo tempo que você tem, e não pelo que acha que deveria ter. Um plano curto terminado anima mais do que um plano longo abandonado em fevereiro.'],
  },
  palavras: {
    nome: 'Dicionário bíblico',
    curto: 'Dicionário',
    titulo: 'Dicionário bíblico: palavras difíceis e medidas',
    busca: 'Dicionário bíblico: palavras difíceis e medidas',
    descricao: 'Palavras difíceis e medidas da Bíblia explicadas em linguagem simples, de A a Z: côvado, talento, fariseu, holocausto, joio, iniquidade, Selá e muitas outras.',
    foto: 'clareira',
    abertura: ['O que é um côvado? Quem eram os fariseus? Quanto valia um talento? Aqui estão as palavras da Bíblia que quase ninguém usa mais, cada uma em poucas linhas.'],
  },
  'versiculo-do-dia': {
    nome: 'Versículo do dia',
    curto: 'Versículo do dia',
    titulo: 'Versículo do dia, com reflexão',
    busca: 'Versículo do dia de hoje, com reflexão',
    descricao: 'O versículo do dia de hoje, com uma reflexão curta para ler e compartilhar, e a lista completa com um versículo da Bíblia para cada dia de {ano}.',
    foto: 'sol-na-montanha',
    abertura: ['Um versículo da Bíblia por dia, com uma reflexão curta. É o mesmo versículo do aviso diário do aplicativo.'],
  },
};
