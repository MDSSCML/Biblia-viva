// "Como você está hoje?" — conexão emocional.
// Este módulo guarda só a curadoria (referências, frases de acolhimento e orações) e funções puras.
// O texto bíblico NÃO fica aqui: ele é lido do corpus BPM local na hora de abrir a emoção,
// para ser sempre o mesmo texto que o resto do app mostra.
//
// Para não parecer mecânico, cada emoção tem uma lista maior de versículos (12 a 14) e,
// a cada toque, o app sorteia alguns deles como num baralho: nada se repete em seguida e
// todos aparecem antes de o baralho ser embaralhado de novo. Frase e oração também variam.

/** Quantos versículos aparecem em cada abertura da janela. */
export const VERSES_PER_VISIT = 4;

/**
 * Emoções na ordem em que aparecem na tela.
 * - `passages`: lista curada; `verses` é [início] ou [início, fim] para trechos como Fp 4:6-7.
 *   Cada versículo foi conferido no texto da BPM: curto, começa e termina em frase completa
 *   e fala diretamente com aquele sentimento.
 * - `welcomes`: frases curtas de acolhimento (uma é sorteada por abertura).
 * - `prayers`: orações de três linhas, com linguagem neutra em gênero (uma é sorteada por abertura).
 * As cores de cada emoção ficam no CSS (`[data-emotion="..."]`), não aqui.
 */
export const emotions = [
  {
    id: 'ansioso',
    label: 'Ansioso',
    emoji: '😟',
    welcomes: [
      'Respire fundo. Você não precisa carregar tudo sozinho hoje.',
      'Calma. Um passo de cada vez, e Deus segue com você em cada um deles.',
      'Solte um pouco o peso. Nem tudo precisa ser resolvido agora.',
    ],
    passages: [
      { bookId: '1PE', chapter: 5, verses: [7] },
      { bookId: 'PHP', chapter: 4, verses: [6, 7] },
      { bookId: 'MAT', chapter: 6, verses: [34] },
      { bookId: 'PSA', chapter: 94, verses: [19] },
      { bookId: 'JHN', chapter: 14, verses: [27] },
      { bookId: 'PSA', chapter: 55, verses: [22] },
      { bookId: 'ISA', chapter: 26, verses: [3] },
      { bookId: 'PRO', chapter: 12, verses: [25] },
      { bookId: 'PSA', chapter: 46, verses: [10] },
      { bookId: '2TH', chapter: 3, verses: [16] },
      { bookId: 'MAT', chapter: 6, verses: [27] },
      { bookId: 'JHN', chapter: 16, verses: [33] },
      { bookId: 'PSA', chapter: 62, verses: [5] },
    ],
    prayers: [
      [
        'Senhor, entrego em tuas mãos tudo o que pesa no meu coração agora.',
        'Acalma meus pensamentos e me dá a tua paz, que vai além do que eu entendo.',
        'Ajuda-me a viver só o dia de hoje, confiando em ti. Amém.',
      ],
      [
        'Pai, meus pensamentos estão acelerados e meu coração está inquieto.',
        'Coloco diante de ti cada preocupação, uma por uma.',
        'Guarda a minha mente com a tua paz. Amém.',
      ],
      [
        'Senhor, não sei o que vai acontecer, mas sei que tu estás comigo.',
        'Tira de mim a necessidade de controlar tudo.',
        'Ensina-me a descansar na tua presença hoje. Amém.',
      ],
    ],
  },
  {
    id: 'triste',
    label: 'Triste',
    emoji: '😔',
    welcomes: [
      'Tudo bem não estar bem. Deus está perto de quem está com o coração ferido.',
      'Suas lágrimas importam. Fique aqui um pouco, sem pressa.',
      'Mesmo nos dias cinzentos, você não está sozinho.',
    ],
    passages: [
      { bookId: 'PSA', chapter: 34, verses: [18] },
      { bookId: 'MAT', chapter: 5, verses: [4] },
      { bookId: 'PSA', chapter: 147, verses: [3] },
      { bookId: 'LAM', chapter: 3, verses: [22, 23] },
      { bookId: 'PSA', chapter: 73, verses: [26] },
      { bookId: 'PSA', chapter: 42, verses: [11] },
      { bookId: 'PSA', chapter: 56, verses: [8] },
      { bookId: 'PSA', chapter: 126, verses: [5] },
      { bookId: 'ROM', chapter: 15, verses: [13] },
      { bookId: 'PSA', chapter: 40, verses: [1, 2] },
      { bookId: '2CO', chapter: 1, verses: [3, 4] },
      { bookId: 'PSA', chapter: 119, verses: [50] },
      { bookId: 'JHN', chapter: 14, verses: [1] },
    ],
    prayers: [
      [
        'Pai, tu conheces a tristeza que sinto, até a que eu não sei explicar.',
        'Fica perto de mim e cuida das feridas do meu coração.',
        'Renova a minha esperança, um dia de cada vez. Amém.',
      ],
      [
        'Senhor, meu coração está pesado hoje.',
        'Recebe as minhas lágrimas e me consola do teu jeito.',
        'Devolve a alegria que eu perdi pelo caminho. Amém.',
      ],
      [
        'Pai, nem sempre consigo dizer o que sinto, mas tu me entendes.',
        'Abraça o meu coração e me lembra de que tu cuidas de mim.',
        'Que a tua esperança brilhe de novo em mim. Amém.',
      ],
    ],
  },
  {
    id: 'cansado',
    label: 'Cansado',
    emoji: '😫',
    welcomes: [
      'Pare um pouco. Aqui você pode descansar.',
      'Você fez o que pôde hoje. Agora é hora de recuperar as forças.',
      'Respire devagar. Descansar também é um jeito de confiar em Deus.',
    ],
    passages: [
      { bookId: 'MAT', chapter: 11, verses: [28] },
      { bookId: 'MAT', chapter: 11, verses: [29, 30] },
      { bookId: 'ISA', chapter: 40, verses: [29] },
      { bookId: 'ISA', chapter: 40, verses: [30, 31] },
      { bookId: 'PSA', chapter: 23, verses: [2, 3] },
      { bookId: 'PSA', chapter: 4, verses: [8] },
      { bookId: 'GAL', chapter: 6, verses: [9] },
      { bookId: '2CO', chapter: 4, verses: [16] },
      { bookId: 'PSA', chapter: 127, verses: [2] },
      { bookId: 'JER', chapter: 31, verses: [25] },
      { bookId: 'PHP', chapter: 4, verses: [13] },
      { bookId: 'PSA', chapter: 121, verses: [1, 2] },
      { bookId: 'PSA', chapter: 62, verses: [1] },
      { bookId: 'EXO', chapter: 33, verses: [14] },
    ],
    prayers: [
      [
        'Senhor, estou sem forças e preciso de descanso.',
        'Renova o meu corpo e a minha alma, e sustenta-me quando eu fraquejar.',
        'Ensina-me a descansar em ti, sem carregar tudo só. Amém.',
      ],
      [
        'Pai, o dia foi longo e o meu corpo pede descanso.',
        'Renova as minhas forças enquanto eu descanso em ti.',
        'Que amanhã eu acorde com novo ânimo. Amém.',
      ],
      [
        'Senhor, cansei de tentar resolver tudo por conta própria.',
        'Tira dos meus ombros o que não é meu para carregar.',
        'Dá-me o descanso que só tu podes dar. Amém.',
      ],
    ],
  },
  {
    id: 'com-medo',
    label: 'Com medo',
    emoji: '😨',
    welcomes: [
      'Você não está sozinho. Deus está com você neste momento.',
      'Respire. O medo é real, mas não é maior que o cuidado de Deus por você.',
      'Segure firme: há mãos maiores que as suas cuidando de você.',
    ],
    passages: [
      { bookId: 'ISA', chapter: 41, verses: [10] },
      { bookId: 'PSA', chapter: 56, verses: [3] },
      { bookId: 'PSA', chapter: 23, verses: [4] },
      { bookId: 'JOS', chapter: 1, verses: [9] },
      { bookId: '2TI', chapter: 1, verses: [7] },
      { bookId: 'PSA', chapter: 27, verses: [1] },
      { bookId: 'PSA', chapter: 34, verses: [4] },
      { bookId: 'PSA', chapter: 46, verses: [1] },
      { bookId: 'DEU', chapter: 31, verses: [6] },
      { bookId: 'PSA', chapter: 118, verses: [6] },
      { bookId: 'ROM', chapter: 8, verses: [31] },
      { bookId: 'PSA', chapter: 91, verses: [4] },
      { bookId: 'PSA', chapter: 121, verses: [7, 8] },
      { bookId: 'ISA', chapter: 43, verses: [2] },
    ],
    prayers: [
      [
        'Senhor, estou com medo e preciso sentir que estás comigo.',
        'Segura a minha mão e acalma o meu coração.',
        'Coloco a minha confiança em ti, hoje e agora. Amém.',
      ],
      [
        'Pai, tu és a minha luz quando tudo parece escuro.',
        'Fica comigo e não me deixes caminhar com medo.',
        'Eu confio que tu me guardas. Amém.',
      ],
      [
        'Senhor, coloco nas tuas mãos aquilo que me assusta.',
        'Enche o meu coração de coragem e de paz.',
        'Sei que tu estás ao meu lado agora. Amém.',
      ],
    ],
  },
  {
    id: 'grato',
    label: 'Grato',
    emoji: '🙏',
    welcomes: [
      'Que bom! A gratidão é um jeito bonito de enxergar o dia.',
      'Que alegria! Vale a pena parar e reconhecer as coisas boas.',
      'Gratidão faz bem para a alma. Celebre o que Deus fez por você.',
    ],
    passages: [
      { bookId: 'PSA', chapter: 107, verses: [1] },
      { bookId: '1TH', chapter: 5, verses: [18] },
      { bookId: 'PSA', chapter: 118, verses: [24] },
      { bookId: 'JAS', chapter: 1, verses: [17] },
      { bookId: 'PSA', chapter: 9, verses: [1] },
      { bookId: 'PSA', chapter: 100, verses: [4] },
      { bookId: 'PSA', chapter: 34, verses: [1] },
      { bookId: 'PSA', chapter: 28, verses: [7] },
      { bookId: 'PHP', chapter: 4, verses: [4] },
      { bookId: 'PSA', chapter: 126, verses: [3] },
      { bookId: 'COL', chapter: 3, verses: [17] },
      { bookId: 'PSA', chapter: 95, verses: [2] },
    ],
    prayers: [
      [
        'Pai, eu te agradeço por cada coisa boa de hoje, das grandes às pequenas.',
        'Que eu nunca me esqueça de que tudo de bom vem de ti.',
        'Ajuda-me a espalhar essa alegria por onde eu passar. Amém.',
      ],
      [
        'Senhor, o meu coração está cheio de gratidão.',
        'Tu tens sido bom comigo em tantas coisas, até nas que eu não percebo.',
        'Recebe o meu louvor hoje e sempre. Amém.',
      ],
      [
        'Pai, quero te agradecer pela vida, pelas pessoas e pelo pão de cada dia.',
        'Que eu saiba repartir o que recebo de ti.',
        'Toda a honra é tua. Amém.',
      ],
    ],
  },
  {
    id: 'sem-direcao',
    label: 'Sem direção',
    emoji: '🤔',
    welcomes: [
      'Você não precisa ter todas as respostas agora. Comece pelo próximo passo.',
      'Tudo bem não saber o caminho. Deus sabe, e ele guia com paciência.',
      'Respire. Às vezes a direção vem quando a gente para e escuta.',
    ],
    passages: [
      { bookId: 'PRO', chapter: 3, verses: [5, 6] },
      { bookId: 'PSA', chapter: 32, verses: [8] },
      { bookId: 'PSA', chapter: 119, verses: [105] },
      { bookId: 'PSA', chapter: 25, verses: [4] },
      { bookId: 'JAS', chapter: 1, verses: [5] },
      { bookId: 'PRO', chapter: 16, verses: [9] },
      { bookId: 'PSA', chapter: 37, verses: [23] },
      { bookId: 'PSA', chapter: 143, verses: [8] },
      { bookId: 'PSA', chapter: 16, verses: [11] },
      { bookId: 'PRO', chapter: 19, verses: [21] },
      { bookId: 'ISA', chapter: 42, verses: [16] },
      { bookId: 'PSA', chapter: 37, verses: [5, 6] },
      { bookId: 'PSA', chapter: 73, verses: [23, 24] },
    ],
    prayers: [
      [
        'Senhor, não sei bem que caminho seguir agora.',
        'Ilumina as minhas decisões e me dá sabedoria para escolher o que é certo.',
        'Confio que tu vais me guiar, passo a passo. Amém.',
      ],
      [
        'Pai, há muitas dúvidas no meu coração.',
        'Mostra-me o teu caminho e acalma a minha pressa.',
        'Que eu saiba esperar a tua direção. Amém.',
      ],
      [
        'Senhor, entrego a ti os meus planos e as minhas decisões.',
        'Fecha as portas erradas e abre as certas.',
        'Guia os meus passos, um de cada vez. Amém.',
      ],
    ],
  },
  {
    id: 'com-raiva',
    label: 'Com raiva',
    emoji: '😡',
    welcomes: [
      'Respire antes de reagir. Você pode entregar essa raiva a Deus.',
      'Sentir raiva é humano. Dê um tempo antes de falar ou decidir.',
      'Conte até dez, devagar. Deus ouve o que está apertado no seu peito.',
    ],
    passages: [
      { bookId: 'JAS', chapter: 1, verses: [19, 20] },
      { bookId: 'PRO', chapter: 15, verses: [1] },
      { bookId: 'PSA', chapter: 37, verses: [8] },
      { bookId: 'PRO', chapter: 14, verses: [29] },
      { bookId: 'EPH', chapter: 4, verses: [32] },
      { bookId: 'EPH', chapter: 4, verses: [26, 27] },
      { bookId: 'EPH', chapter: 4, verses: [31] },
      { bookId: 'PRO', chapter: 16, verses: [32] },
      { bookId: 'PRO', chapter: 19, verses: [11] },
      { bookId: 'ROM', chapter: 12, verses: [18] },
      { bookId: 'MAT', chapter: 5, verses: [9] },
      { bookId: 'PRO', chapter: 15, verses: [18] },
      { bookId: 'ROM', chapter: 12, verses: [21] },
      { bookId: 'GAL', chapter: 5, verses: [22, 23] },
    ],
    prayers: [
      [
        'Senhor, estou com raiva e não quero ferir ninguém com as minhas palavras.',
        'Acalma o meu coração e me dá paciência para ouvir antes de falar.',
        'Ensina-me a perdoar como tu me perdoas. Amém.',
      ],
      [
        'Pai, tu conheces o que me deixou assim.',
        'Tira de mim a vontade de revidar e me dá um coração manso.',
        'Ajuda-me a buscar a paz, mesmo quando é difícil. Amém.',
      ],
      [
        'Senhor, segura a minha língua e acalma as minhas reações.',
        'Mostra-me o que fazer com esse sentimento sem ferir ninguém.',
        'Enche-me da tua paciência e do teu amor. Amém.',
      ],
    ],
  },
];

/**
 * Procura uma emoção pelo identificador.
 * @param {string} id Identificador da emoção (por exemplo, "ansioso").
 * @returns {object|null} Emoção encontrada ou null.
 */
export function findEmotion(id) {
  return emotions.find((emotion) => emotion.id === id) ?? null;
}

/**
 * Identificador estável de um trecho da curadoria, usado no "baralho" salvo no navegador.
 * @param {{bookId: string, chapter: number, verses: number[]}} passage Trecho curado.
 * @returns {string} Chave como "PHP.4.6-7" ou "1PE.5.7".
 */
export function passageKey(passage) {
  return `${passage.bookId}.${passage.chapter}.${passage.verses.join('-')}`;
}

/**
 * Embaralha uma cópia da lista (Fisher–Yates), sem alterar a original.
 * @template T
 * @param {T[]} items Itens a embaralhar.
 * @param {() => number} [random] Gerador entre 0 (inclusive) e 1 (exclusive); nos testes vem fixo.
 * @returns {T[]} Nova lista embaralhada.
 */
export function shuffle(items, random = Math.random) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

/**
 * Sorteia os versículos de uma abertura como num baralho:
 * - tira as próximas cartas do baralho salvo;
 * - quando o baralho acaba, embaralha a lista inteira de novo e manda para o fim
 *   os versículos que acabaram de aparecer, para nunca repetir em seguida;
 * - cartas que não existem mais na curadoria (lista editada) são descartadas.
 * @param {{passages: Array<object>}} emotion Emoção com a lista curada.
 * @param {{deck?: string[], last?: string[]}} [saved] Estado salvo desta emoção (pode vir vazio ou inválido).
 * @param {() => number} [random] Gerador de números aleatórios.
 * @param {number} [count] Quantos versículos mostrar.
 * @returns {{passages: Array<object>, saved: {deck: string[], last: string[]}}} Trechos sorteados e novo estado.
 */
export function drawPassages(emotion, saved = {}, random = Math.random, count = VERSES_PER_VISIT) {
  const byKey = new Map(emotion.passages.map((passage) => [passageKey(passage), passage]));
  const total = Math.min(count, byKey.size);
  const last = Array.isArray(saved?.last) ? saved.last.filter((key) => byKey.has(key)) : [];
  // Aproveita só cartas válidas e sem duplicatas do baralho salvo.
  let deck = Array.isArray(saved?.deck)
    ? saved.deck.filter((key, index, all) => byKey.has(key) && all.indexOf(key) === index)
    : [];
  const picked = [];

  while (picked.length < total) {
    if (deck.length === 0) {
      // Baralho novo: tudo embaralhado, com o que acabou de aparecer indo para o fim.
      const recent = new Set(last);
      const fresh = shuffle([...byKey.keys()].filter((key) => !picked.includes(key)), random);
      deck = [...fresh.filter((key) => !recent.has(key)), ...fresh.filter((key) => recent.has(key))];
    }
    const next = deck.shift();
    if (!picked.includes(next)) {
      picked.push(next);
    }
  }

  return {
    passages: picked.map((key) => byKey.get(key)),
    saved: { deck, last: picked },
  };
}

/**
 * Sorteia uma posição de uma lista evitando repetir a anterior (para frase e oração).
 * @param {number} length Tamanho da lista.
 * @param {unknown} previous Posição mostrada da última vez (pode ser inválida).
 * @param {() => number} [random] Gerador de números aleatórios.
 * @returns {number} Nova posição.
 */
export function pickVariantIndex(length, previous, random = Math.random) {
  if (length <= 1) {
    return 0;
  }
  if (!Number.isInteger(previous) || previous < 0 || previous >= length) {
    return Math.floor(random() * length);
  }
  // Sorteia entre as outras opções e "pula" a anterior.
  const index = Math.floor(random() * (length - 1));
  return index >= previous ? index + 1 : index;
}

/**
 * Remove aspas que ficaram "soltas" porque o versículo é parte de uma fala maior
 * (ex.: Mateus 11:28 começa com “ e só fecha no versículo 30).
 * Aspas abertas e fechadas no mesmo texto continuam no lugar.
 * @param {string} text Texto do versículo.
 * @returns {string} Texto sem aspas desemparelhadas no início ou no fim.
 */
export function tidyQuotes(text) {
  let result = String(text).trim();
  const count = (char) => [...result].filter((item) => item === char).length;
  // Abre “ no começo sem nenhum ” para fechar: tira a abertura.
  if (result.startsWith('“') && count('”') < count('“')) {
    result = result.slice(1).trimStart();
  }
  // Fecha ” no fim sem nenhum “ para abrir: tira o fechamento.
  if (result.endsWith('”') && count('“') < count('”')) {
    result = result.slice(0, -1).trimEnd();
  }
  return result;
}

/**
 * Monta a referência legível de um trecho: "1 Pedro 5:7" ou "Filipenses 4:6-7".
 * @param {{bookName: string, chapter: number, number: number, endNumber?: number}} passage Trecho.
 * @returns {string} Referência formatada.
 */
export function formatPassageReference(passage) {
  const verses = passage.endNumber && passage.endNumber > passage.number
    ? `${passage.number}-${passage.endNumber}`
    : String(passage.number);
  return `${passage.bookName} ${passage.chapter}:${verses}`;
}

/**
 * Busca no corpus o texto de cada trecho, na ordem recebida.
 * Trechos que não existirem no corpus são ignorados (e avisados no console),
 * para a tela nunca mostrar um versículo vazio.
 * @param {Array<{bookId: string, chapter: number, verses: number[]}>} passages Trechos curados.
 * @param {Array<{id: string, name: string, chapters: Array<{chapter: number, verses: Array<{number: number, text: string}>}>}>} books Corpus já lido.
 * @param {(bookId: string, fallback: string) => string} [getBookName] Nome do livro usado no restante do app.
 * @returns {Array<{bookId: string, bookName: string, chapter: number, number: number, endNumber?: number, verses: Array<{number: number, text: string}>, text: string}>} Trechos prontos para exibir.
 */
export function resolvePassages(passages, books, getBookName = (_, fallback) => fallback) {
  const booksById = new Map(books.map((book) => [book.id, book]));
  const resolved = [];
  for (const passage of passages) {
    const book = booksById.get(passage.bookId);
    const chapter = book?.chapters.find((item) => item.chapter === passage.chapter);
    const [first, last = first] = passage.verses;
    const verses = [];
    for (let number = first; number <= last; number += 1) {
      const verse = chapter?.verses.find((item) => item.number === number);
      if (!verse?.text) {
        verses.length = 0;
        break;
      }
      verses.push({ number, text: verse.text });
    }
    if (verses.length === 0) {
      console.warn(`[mood] Trecho fora do corpus: ${passageKey(passage)}`);
      continue;
    }
    resolved.push({
      bookId: passage.bookId,
      bookName: getBookName(passage.bookId, book.name),
      chapter: passage.chapter,
      number: first,
      // Só existe endNumber quando o trecho tem mais de um versículo.
      ...(last > first ? { endNumber: last } : {}),
      verses,
      // Texto contínuo do trecho, já sem aspas soltas, para mostrar, ouvir e compartilhar.
      text: tidyQuotes(verses.map((verse) => verse.text).join(' ')),
    });
  }
  return resolved;
}

/**
 * Resolve a lista curada inteira de uma emoção (usado nos testes para conferir o corpus).
 * @param {{passages: Array<object>}} emotion Emoção.
 * @param {Array<object>} books Corpus já lido.
 * @param {(bookId: string, fallback: string) => string} [getBookName] Nome do livro.
 * @returns {Array<object>} Trechos prontos para exibir.
 */
export function resolveEmotionPassages(emotion, books, getBookName) {
  return resolvePassages(emotion.passages, books, getBookName);
}

/**
 * Cria a chave de favorito usada pelo app ("LIVRO.capítulo.versículo").
 * @param {string} bookId Livro.
 * @param {number} chapter Capítulo.
 * @param {number} number Versículo.
 * @returns {string} Chave do favorito.
 */
function favoriteKey(bookId, chapter, number) {
  return `${bookId}.${chapter}.${number}`;
}

/**
 * Indica se todos os versículos do trecho já estão nos favoritos.
 * @param {Array<{key: string}>} favorites Favoritos atuais.
 * @param {{bookId: string, chapter: number, verses: Array<{number: number}>}} passage Trecho.
 * @returns {boolean} true quando o trecho inteiro está salvo.
 */
export function isPassageFavorite(favorites, passage) {
  const keys = new Set(favorites.map((item) => item.key));
  return passage.verses.every((verse) => keys.has(favoriteKey(passage.bookId, passage.chapter, verse.number)));
}

/**
 * Liga ou desliga o favorito de um trecho inteiro, sem alterar a lista recebida.
 * Os favoritos continuam guardados versículo a versículo (o mesmo formato do restante do app):
 * - se o trecho inteiro já está salvo, remove todos os versículos dele;
 * - senão, acrescenta no topo os que faltam, na ordem do texto.
 * @param {Array<object>} favorites Favoritos atuais.
 * @param {{bookId: string, bookName: string, chapter: number, verses: Array<{number: number, text: string}>}} passage Trecho.
 * @returns {Array<object>} Nova lista de favoritos.
 */
export function togglePassageFavorites(favorites, passage) {
  const passageKeys = passage.verses.map((verse) => favoriteKey(passage.bookId, passage.chapter, verse.number));
  if (isPassageFavorite(favorites, passage)) {
    const remove = new Set(passageKeys);
    return favorites.filter((item) => !remove.has(item.key));
  }
  const existing = new Set(favorites.map((item) => item.key));
  const added = passage.verses
    .filter((verse) => !existing.has(favoriteKey(passage.bookId, passage.chapter, verse.number)))
    .map((verse) => ({
      key: favoriteKey(passage.bookId, passage.chapter, verse.number),
      bookId: passage.bookId,
      bookName: passage.bookName,
      chapter: passage.chapter,
      number: verse.number,
      text: verse.text,
    }));
  return [...added, ...favorites];
}

/**
 * Prepara o texto falado pela leitura em voz alta.
 * - A referência vira frase ("1 Pedro, capítulo 5, versículo 7."), porque "5:7" é lido de forma estranha.
 * - "SENHOR" em maiúsculas vira "Senhor": algumas vozes soletram palavras em caixa alta.
 * - As aspas saem, porque algumas vozes as pronunciam.
 * @param {{bookName: string, chapter: number, number: number, endNumber?: number, text: string}} passage Trecho.
 * @returns {string} Frase pronta para o sintetizador de voz.
 */
export function toSpokenPassage(passage) {
  const verses = passage.endNumber && passage.endNumber > passage.number
    ? `versículos ${passage.number} a ${passage.endNumber}`
    : `versículo ${passage.number}`;
  const text = passage.text
    .replace(/\bSENHOR\b/g, 'Senhor')
    .replace(/[“”"]/g, '');
  return `${passage.bookName}, capítulo ${passage.chapter}, ${verses}. ${text}`;
}

/**
 * Escolhe a voz em português do Brasil instalada no aparelho, quando houver.
 * Prefere pt-BR; aceita outro português como segunda opção.
 * @param {Array<{lang: string, name: string, localService?: boolean}>} voices Vozes do navegador.
 * @returns {object|null} Voz escolhida ou null (o navegador usa a padrão do idioma).
 */
export function pickPortugueseVoice(voices) {
  const list = Array.isArray(voices) ? voices : [];
  const normalized = (voice) => String(voice.lang || '').replace('_', '-').toLowerCase();
  return list.find((voice) => normalized(voice) === 'pt-br')
    ?? list.find((voice) => normalized(voice).startsWith('pt'))
    ?? null;
}
