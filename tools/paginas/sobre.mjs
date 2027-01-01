// Página "Quem criou e contato" (sobre/): quem fez o aplicativo, por que fez e para onde escrever.
// Para trocar o e-mail, o nome ou um texto: mude aqui e rode  node tools/gerar-paginas.mjs
//
// O link para ela fica no fim de toda tela do aplicativo (index.html, .main-footer-author) e no rodapé de todas as
// páginas do site (modelo.mjs).

/** Nome de quem criou, como aparece na página, nos rodapés e nos dados para o Google. */
export const CRIADOR = 'Márcio Trovão';

/**
 * E-mail em duas partes, de propósito: o projeto é público, e assim o endereço inteiro não fica escrito em nenhum
 * arquivo. Robôs que juntam e-mails para spam têm mais trabalho. O gerador junta as partes com o "@".
 */
export const EMAIL = { antes: 'mc872684', depois: 'gmail.com' };

/** Nome do link nos rodapés; é também o nome da parte da página em que está o e-mail. */
export const LINK_CONTATO = 'Contato e sugestões';

// - nome: último passo do caminho, no alto da página. titulo: título grande. busca e descricao: para o Google.
// - Nos textos, [palavras](endereço) vira link.
export const SOBRE = {
  nome: 'Quem criou e contato',
  titulo: 'Quem criou o aplicativo Bíblia Viva',
  busca: 'Quem criou o aplicativo Bíblia Viva e contato',
  descricao: 'Quem fez o aplicativo Bíblia Viva, por que ele existe e o e-mail para contato. Mande a sua sugestão, a sua dúvida ou o aviso de um erro para quem criou.',
  foto: 'luz-na-mata',
  // Curto de propósito: no celular, o e-mail, que vem logo depois, aparece na primeira tela.
  quem: 'Sou formado em Sistemas de Informação e fiz a Bíblia Viva no intuito de facilitar o entendimento da Bíblia.',
  contato: 'Tem uma ideia, uma dúvida ou achou um erro? Escreva para mim:',
  // Cada botão abre o e-mail da pessoa com o assunto pronto; o de erro leva também as perguntas que ajudam a achar o problema.
  mensagens: [
    { botao: 'Mandar uma sugestão', assunto: 'Sugestão para a Bíblia Viva' },
    {
      botao: 'Avisar de um erro',
      assunto: 'Erro na Bíblia Viva',
      perguntas: ['Onde aconteceu (livro e capítulo, ou nome da tela):', 'O que apareceu:', 'O que eu esperava ver:', 'Meu celular ou computador:'],
    },
  ],
  aplicativo: {
    titulo: 'O aplicativo',
    texto: 'Para facilitar o entendimento, a Bíblia Viva [explica as palavras difíceis](../palavras/), [apresenta cada livro](../livros/) antes da leitura e tem [devocionais](../devocional/) para o que você está vivendo. É grátis, sem anúncio e sem cadastro.',
  },
  erro: {
    titulo: 'Ao avisar de um erro',
    abertura: 'Estas informações ajudam a achar o problema:',
    itens: [
      'onde aconteceu: o livro e o capítulo, ou o nome da tela',
      'o que apareceu e o que você esperava ver',
      'qual é o seu celular ou computador',
    ],
    // O código de recuperação abre a cópia na nuvem ("Proteger meus dados"): ninguém deve mandar por e-mail.
    final: 'Uma foto da tela também ajuda. Só não mande o seu código de recuperação: quem tem esse código pode ver as suas anotações.',
  },
};
