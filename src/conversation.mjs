// Modo conversa do leitor (seletor "Texto" / "Conversa").
// Mostra capítulos narrativos como uma conversa de celular:
//   - falas de Jesus em balões à esquerda (detectadas pela marcação <wj> da BPM);
//   - falas das outras pessoas em balões à direita;
//   - narração como etiquetas no centro.
// Nenhuma palavra da Bíblia é cortada: a frase que apresenta a fala ("Disse-lhe Jesus:")
// vira o rótulo do balão, e só as aspas que abrem e fecham a fala deixam de aparecer.
//
// Este módulo não mexe na tela: recebe os versículos e devolve os blocos prontos para desenhar.
// Assim as regras podem ser testadas com o texto real da BPM (test/conversation.test.mjs).

/** Chave do navegador onde fica o modo escolhido ("texto" ou "conversa"). */
export const READING_MODE_STORAGE_KEY = 'biblia-viva:reading-mode';

/** Modo padrão: o texto corrido de sempre. */
export const DEFAULT_READING_MODE = 'texto';

/** Modos aceitos. */
export const READING_MODES = Object.freeze(['texto', 'conversa']);

/**
 * Livros de histórias, onde o modo conversa faz sentido.
 * Ficam de fora: leis (Levítico, Deuteronômio), poesia (Salmos, Provérbios...),
 * profetas (as aspas são "O SENHOR diz: ..." de uma pessoa só) e cartas
 * (as aspas são citações do Antigo Testamento, não conversa).
 */
export const CONVERSATION_BOOKS = Object.freeze([
  'GEN', 'EXO', 'NUM', 'JOS', 'JDG', 'RUT', '1SA', '2SA', '1KI', '2KI', '1CH', '2CH',
  'NEH', 'EST', 'DAN', 'JON', 'MAT', 'MRK', 'LUK', 'JHN', 'ACT',
]);

/** Mínimo de falas em balão para o capítulo ter o botão "Conversa". */
export const MIN_SPEECHES = 4;

/** Metade das falas precisa ter até este número de palavras (descarta discursos longos). */
export const MAX_MEDIAN_SPEECH_WORDS = 60;

/**
 * A frase que apresenta a fala sempre vira o rótulo do balão (é ela que diz quem fala).
 * Até este tamanho aparece em negrito; maior, em letra normal, para não pesar na tela.
 */
export const MAX_LABEL_WORDS = 14;

/** Nome mostrado nos balões de Jesus quando a frase da Bíblia não diz o nome (ex.: "Ele lhes disse:"). */
export const JESUS_NAME = 'Jesus';

/** Balão maior que isso é dividido em balões seguidos (sempre entre versículos). */
export const MAX_BUBBLE_WORDS = 70;

/** Narração maior que isso é dividida em blocos seguidos (sempre entre versículos). */
export const MAX_NARRATION_WORDS = 60;

/** Narração até este tamanho aparece como etiqueta centralizada; maior, como bloco de texto. */
export const SHORT_NARRATION_WORDS = 14;

const OPEN_QUOTE = '“';
const CLOSE_QUOTE = '”';

// Fim de frase: ponto, exclamação ou interrogação (com aspas ou parêntese logo depois) seguido de espaço.
const SENTENCE_END = /[.!?…][)\]”’»]*\s+/g;

/**
 * Aceita só um modo salvo válido; qualquer outra coisa volta ao texto corrido.
 * @param {unknown} saved Valor lido do navegador.
 * @returns {'texto'|'conversa'} Modo de leitura.
 */
export function resolveReadingMode(saved) {
  return READING_MODES.includes(saved) ? saved : DEFAULT_READING_MODE;
}

/**
 * Conta palavras (sequências separadas por espaço).
 * @param {string} text Texto.
 * @returns {number} Número de palavras.
 */
export function countWords(text) {
  const trimmed = String(text ?? '').trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

/** Títulos das 22 estrofes do Salmo 119 (letras hebraicas), que no arquivo da BPM vêm grudados no versículo. */
const PSALM_119_HEADINGS = /\s+(?:ÁLEFE?|BETE?|GU?[IÍ]MEL|D[AÁ]LETE?|H[EÊ]|VAU|ZAIN|HETE?|TETE?|IODE?|CAFE?|L[AÂ]MEDE?|MEME?|NUM|S[AÂ]MEQUE|AIM|P[EÊ]|TSADE|COFE|RESHE?|SIN E SHIN|TAU)$/;

/** Vírgula, ponto e outros sinais que nunca têm espaço antes em português (reticências ficam como estão). */
const MARK = '[,.;:!?](?!\\.)';
// \s, e não só o espaço comum: a Bíblia online traz ali uma quebra de linha ("unigênito\n, para que", João 3:16).
const SPACE_BEFORE_MARK = new RegExp(`\\s+(${MARK})(\\p{L})?`, 'gu');
// A aspa que fecha a fala também fica junto da palavra ("o último centavo.”", Lucas 12:59). Entre duas aspas
// de fechar, o espaço é escolha da tradução (ONBV) e fica.
const CLOSING_QUOTE = '[”’](?=\\s*$|[,.;:!?”’])';
const SPACE_BEFORE_QUOTE = new RegExp(`(?<![”’\\s])\\s+(${CLOSING_QUOTE})`, 'gu');
const STARTS_WITH_MARK = new RegExp(`^(?:${MARK}|[”’](?=\\s|$|[,.;:!?”’]))`, 'u');

/**
 * Tira o espaço (ou a quebra de linha) que sobra antes de vírgula, ponto e aspa de fechar. Ele aparece onde havia
 * uma nota de rodapé no arquivo da tradução ("o seu Filho unigênito , para que", João 3:16). Quando ele ficou
 * do lado errado, muda de lugar ("isto ,a casa" na Bíblia Livre vira "isto, a casa"). Nenhuma palavra nem sinal
 * do versículo muda.
 * @param {string} text Texto do versículo.
 * @returns {string} Texto com os espaços no lugar.
 */
export function tidySpaces(text) {
  return String(text ?? '')
    .replace(SPACE_BEFORE_MARK, (_, mark, letter) => (letter ? `${mark} ${letter}` : mark))
    .replace(SPACE_BEFORE_QUOTE, '$1');
}

/**
 * Tira do texto da BPM o que não é Bíblia. O arquivo da tradução (e o da Bíblia online, que vem da mesma
 * fonte) traz, no fim de alguns versículos, sobras do trabalho de tradução: a frase "Aqui está a tradução
 * do texto... formatação USFM:" (Lucas 7:50, Números 13:33, Jeremias 1:19, Lamentações 2:22), marcas "```"
 * e os títulos das estrofes do Salmo 119. Nenhuma palavra do versículo muda.
 * @param {string} text Texto do versículo ou de um pedaço dele.
 * @returns {string} Texto sem as sobras.
 */
export function stripStrayText(text) {
  return tidySpaces(text)
    .replace(/\s*Aqui está a tradução\b[^:]*USFM[^:]*:/g, '')
    .replace(/\s*```(?:usfm)?/g, '')
    .trimEnd()
    .replace(PSALM_119_HEADINGS, '');
}

/**
 * Junta os pedaços de um versículo lidos do XML (com e sem <wj>) do mesmo jeito que o leitor
 * junta o texto: espaços repetidos viram um só e as pontas ficam sem espaço.
 * Garantia: as partes juntas são iguais ao texto do versículo.
 * @param {Array<{text: string, jesus?: boolean}>} rawParts Pedaços na ordem do XML.
 * @returns {Array<{text: string, jesus: boolean}>} Partes limpas.
 */
export function normalizeParts(rawParts) {
  const parts = [];
  for (const raw of rawParts) {
    let text = String(raw.text ?? '').replace(/\s+/g, ' ');
    const jesus = Boolean(raw.jesus);
    const previous = parts.at(-1);
    // Na emenda entre dois pedaços não pode sobrar espaço duplo (nem espaço no começo).
    if ((!previous || previous.text.endsWith(' ')) && text.startsWith(' ')) {
      text = text.slice(1);
    }
    text = tidySpaces(text);
    if (!text) {
      continue;
    }
    // Nota de rodapé entre a palavra e a vírgula: o espaço que ficou no pedaço de antes também sai. Se o
    // pedaço era só o espaço, some, e a fala continua num pedaço só.
    while (STARTS_WITH_MARK.test(text) && parts.at(-1)?.text.endsWith(' ')) {
      parts.at(-1).text = parts.at(-1).text.trimEnd();
      if (parts.at(-1).text) break;
      parts.pop();
    }
    const last = parts.at(-1);
    if (last && last.jesus === jesus) {
      last.text += text;
    } else {
      parts.push({ text, jesus });
    }
  }
  // Tira as sobras e o espaço do fim do versículo (e partes que ficarem vazias).
  while (parts.length) {
    const last = parts.at(-1);
    last.text = stripStrayText(last.text);
    if (last.text) {
      break;
    }
    parts.pop();
  }
  return parts;
}

/**
 * Compara só letras e números: confirma que o texto do arquivo BPM (com as falas de Jesus)
 * tem as mesmas palavras, na mesma ordem, que o capítulo mostrado pela API.
 * Versículos sem nenhuma palavra (ex.: Lucas 17:36, que a BPM traz só como nota de rodapé)
 * são ignorados nos dois lados: não mudam o texto lido.
 * @param {Array<{number: number, text: string}>} corpusVerses Versículos do arquivo local.
 * @param {Array<{number: number, text: string}>} shownVerses Versículos mostrados na tela.
 * @returns {boolean} true quando os dois textos são o mesmo.
 */
export function sameScriptureText(corpusVerses, shownVerses) {
  if (!Array.isArray(corpusVerses) || !Array.isArray(shownVerses)) {
    return false;
  }
  const letters = (text) => String(text ?? '').normalize('NFC').toLocaleLowerCase('pt-BR').replace(/[^\p{L}\p{N}]+/gu, '');
  const withWords = (verses) => verses
    .map((verse) => ({ number: Number(verse.number), letters: letters(verse.text) }))
    .filter((verse) => verse.letters);
  const local = withWords(corpusVerses);
  const shown = withWords(shownVerses);
  return local.length > 0
    && local.length === shown.length
    && local.every((verse, index) => verse.number === shown[index].number && verse.letters === shown[index].letters);
}

/**
 * Diz se o ' é apóstrofo (entre duas letras, como em "d'água") e não aspa.
 * @param {string[]} chars Caracteres do trecho.
 * @param {number} index Posição do '.
 * @returns {boolean} true para apóstrofo.
 */
function isApostrophe(chars, index) {
  const letter = /\p{L}/u;
  return letter.test(chars[index - 1] ?? '') && letter.test(chars[index + 1] ?? '');
}

/**
 * Separa o capítulo em trechos de narração e de fala, seguindo as aspas “ ”.
 * Aspas simples de dentro da fala (‘ ’ ou ' ') continuam dentro do balão.
 * Uma “ dentro de uma fala é a continuação dela em outro parágrafo (convenção da BPM);
 * se a BPM usasse “ ” aninhadas, a conta das aspas não fecharia e o capítulo ficaria
 * em texto corrido — o erro possível é sempre "não mostrar a conversa", nunca mostrar errado.
 * @param {Array<{number: number, text: string, parts?: Array<{text: string, jesus: boolean}>}>} verses Versículos.
 * @returns {{balanced: boolean, segments: Array<{kind: 'narration'|'speech', continuation: boolean, closed?: boolean, fragments: Array<{verse: number, text: string, jesus: boolean}>}>}} Trechos em ordem
 *   (continuation: fala que segue a anterior em outro parágrafo; closed: a fala terminou com ”).
 */
function splitSegments(verses) {
  const segments = [];
  let current = { kind: 'narration', fragments: [], continuation: false };
  let insideSpeech = false;
  let singleQuote = false; // dentro de ‘ ’ (ou ' ') numa fala
  let innerDouble = 0; // “ ” dentro de ‘ ’
  let reopenSingle = false; // próxima aspa simples só reabre a citação de dentro
  let balanced = true;

  // Guarda texto no trecho atual, emendando com o pedaço anterior do mesmo versículo e mesma voz.
  const push = (verse, text, jesus) => {
    if (!text) {
      return;
    }
    const last = current.fragments.at(-1);
    if (last && last.verse === verse && last.jesus === jesus) {
      last.text += text;
    } else {
      current.fragments.push({ verse, text, jesus });
    }
  };
  // Fecha o trecho atual e começa outro.
  const startSegment = (kind, continuation = false) => {
    segments.push(current);
    current = { kind, fragments: [], continuation };
  };

  for (const verse of verses) {
    const parts = verse.parts?.length ? verse.parts : [{ text: verse.text, jesus: false }];
    // Versículos são separados por um espaço, como no texto corrido.
    if (current.fragments.length) {
      push(verse.number, ' ', false);
    }
    for (const part of parts) {
      let buffer = '';
      const chars = [...part.text];
      const isLastPart = part === parts.at(-1);
      chars.forEach((char, index) => {
        // Aspas abrindo sem nada depois, no fim do versículo, são erro de digitação
        // (em João 8:58 a BPM traz “ no lugar de ”): o capítulo fica em texto corrido.
        if (char === OPEN_QUOTE && isLastPart && !chars.slice(index + 1).join('').trim()) {
          balanced = false;
        }
        if (!insideSpeech) {
          if (char === OPEN_QUOTE) {
            push(verse.number, buffer, part.jesus);
            buffer = '';
            startSegment('speech');
            insideSpeech = true;
            return; // as aspas que abrem a fala não aparecem no balão
          }
          if (char === CLOSE_QUOTE) {
            balanced = false; // aspa fechando sem ter aberto: o capítulo não vira conversa
          }
          buffer += char;
          return;
        }

        // Aspa simples que só reabre a citação de dentro num parágrafo novo (veja abaixo).
        if (reopenSingle) {
          reopenSingle = false;
          buffer += char;
          return;
        }
        // Parágrafo novo de uma fala que estava no meio de uma citação de dentro: a BPM reabre
        // as duas aspas juntas (“‘ ou “'). A fala continua num balão seguido e a citação continua aberta.
        if (char === OPEN_QUOTE && singleQuote && (chars[index + 1] === '‘' || chars[index + 1] === "'")) {
          push(verse.number, buffer, part.jesus);
          buffer = '';
          current.closed = false;
          startSegment('speech', true);
          reopenSingle = true;
          return;
        }
        // Dentro da fala: acompanha as citações de dentro (‘ ’ ou ' ') e as de terceiro nível (“ ”).
        if (char === '‘' || (char === "'" && !singleQuote && !isApostrophe(chars, index))) {
          singleQuote = true;
        } else if ((char === '’' || (char === "'" && !isApostrophe(chars, index))) && singleQuote && innerDouble === 0) {
          singleQuote = false;
        } else if (char === OPEN_QUOTE && singleQuote) {
          innerDouble += 1; // “ dentro de ‘ ’: citação de terceiro nível, fica no balão
        } else if (char === CLOSE_QUOTE && innerDouble > 0) {
          innerDouble -= 1;
        } else if (char === OPEN_QUOTE) {
          // Convenção da BPM: fala longa com vários parágrafos reabre as aspas em cada parágrafo
          // sem fechar o anterior. É a mesma pessoa continuando: vira um balão seguido.
          push(verse.number, buffer, part.jesus);
          buffer = '';
          current.closed = false;
          startSegment('speech', true);
          return;
        } else if (char === CLOSE_QUOTE) {
          if (singleQuote) {
            balanced = false; // citação de dentro não fechou: melhor não dividir
          }
          push(verse.number, buffer, part.jesus);
          buffer = '';
          current.closed = true; // a fala terminou com ”
          startSegment('narration');
          insideSpeech = false;
          singleQuote = false;
          innerDouble = 0;
          return; // as aspas que fecham a fala também não aparecem
        }
        buffer += char;
      });
      push(verse.number, buffer, part.jesus);
    }
  }
  // Fala aberta no fim do capítulo: é normal quando o discurso continua no capítulo seguinte
  // (o próximo começa reabrindo as aspas). O teste do corpus confere isso em todos os casos.
  segments.push(current);
  return {
    balanced,
    openAtEnd: insideSpeech,
    segments: segments.filter((segment) => segment.fragments.some((fragment) => fragment.text.trim())),
  };
}

/**
 * Junta os pedaços em um texto só e devolve onde cada pedaço começa nele.
 * @param {Array<{text: string}>} fragments Pedaços.
 * @returns {{text: string, starts: number[]}} Texto e posições.
 */
function joinFragments(fragments) {
  let text = '';
  const starts = [];
  for (const fragment of fragments) {
    starts.push(text.length);
    text += fragment.text;
  }
  return { text, starts };
}

/**
 * Corta a lista de pedaços em uma posição do texto juntado.
 * @param {Array<{verse: number, text: string, jesus: boolean}>} fragments Pedaços.
 * @param {number} offset Posição do corte.
 * @returns {[Array<object>, Array<object>]} Pedaços antes e depois do corte.
 */
function splitFragmentsAt(fragments, offset) {
  const { starts } = joinFragments(fragments);
  const before = [];
  const after = [];
  fragments.forEach((fragment, index) => {
    const start = starts[index];
    const end = start + fragment.text.length;
    if (end <= offset) {
      before.push(fragment);
    } else if (start >= offset) {
      after.push(fragment);
    } else {
      before.push({ ...fragment, text: fragment.text.slice(0, offset - start) });
      after.push({ ...fragment, text: fragment.text.slice(offset - start) });
    }
  });
  return [before, after];
}

/**
 * Texto dos pedaços sem espaços nas pontas.
 * @param {Array<{text: string}>} fragments Pedaços.
 * @returns {string} Texto.
 */
function fragmentsText(fragments) {
  return joinFragments(fragments).text.replace(/\s+/g, ' ').trim();
}

/**
 * Agrupa os pedaços por versículo (um pedaço por versículo, sem espaços sobrando).
 * @param {Array<{verse: number, text: string}>} fragments Pedaços.
 * @returns {Array<{verse: number, text: string}>} Um item por versículo.
 */
function piecesByVerse(fragments) {
  const pieces = [];
  for (const fragment of fragments) {
    const last = pieces.at(-1);
    if (last && last.verse === fragment.verse) {
      last.text += fragment.text;
    } else {
      pieces.push({ verse: fragment.verse, text: fragment.text });
    }
  }
  return pieces
    .map((piece) => ({ verse: piece.verse, text: piece.text.replace(/\s+/g, ' ').trim() }))
    .filter((piece) => piece.text);
}

/**
 * Divide um bloco longo em blocos seguidos, sempre entre versículos.
 * Um versículo sozinho maior que o limite continua inteiro.
 * @param {Array<{verse: number, text: string}>} pieces Um item por versículo.
 * @param {number} maxWords Limite de palavras por bloco.
 * @returns {Array<Array<{verse: number, text: string}>>} Blocos.
 */
function chunkPieces(pieces, maxWords) {
  const chunks = [];
  let chunk = [];
  let words = 0;
  for (const piece of pieces) {
    const pieceWords = countWords(piece.text);
    if (chunk.length && words + pieceWords > maxWords) {
      chunks.push(chunk);
      chunk = [];
      words = 0;
    }
    chunk.push(piece);
    words += pieceWords;
  }
  if (chunk.length) {
    chunks.push(chunk);
  }
  return chunks;
}

/**
 * Monta a conversa do capítulo: falas em balão, rótulos e narração.
 * Uma fala vira balão quando vem depois de dois-pontos (Disse-lhe Jesus: “...”) ou logo depois de
 * outra fala. Palavras soltas entre aspas no meio da narração (Deus chamou à luz “dia”)
 * continuam na narração, com as aspas. Quando a frase segue depois da fala
 * (Disse Deus: “Haja luz”, e houve luz.), a vírgula fica no fim do balão e a narração continua.
 * @param {Array<{number: number, text: string, parts?: Array<{text: string, jesus: boolean}>}>} verses Versículos do capítulo.
 * @returns {{balanced: boolean, openAtEnd: boolean, speeches: Array<{words: number, jesus: boolean}>, blocks: Array<object>}} Conversa montada
 *   (openAtEnd: a última fala continua no próximo capítulo).
 */
export function buildConversation(verses) {
  const { balanced, openAtEnd, segments } = splitSegments(Array.isArray(verses) ? verses : []);
  if (!balanced) {
    return { balanced, openAtEnd, speeches: [], blocks: [] };
  }

  // 1) Decide o que é balão e o que volta para a narração.
  const turns = [];
  for (const segment of segments) {
    const previous = turns.at(-1);
    if (segment.kind === 'narration') {
      let fragments = segment.fragments.map((fragment) => ({ ...fragment }));
      // Frase que continua depois da fala (Disse Deus: “Haja luz”, e houve luz.): a vírgula ou o
      // ponto e vírgula vai para o fim do balão ("Haja luz,") e a narração segue com "e houve luz.".
      // A ordem do texto não muda, e nenhuma etiqueta começa com pontuação.
      const punctuation = joinFragments(fragments).text.match(/^\s*([,;])\s*/);
      if (previous?.kind === 'speech' && punctuation) {
        previous.fragments.at(-1).text += punctuation[1];
        fragments = splitFragmentsAt(fragments, punctuation[0].length)[1];
      }
      if (!fragments.some((fragment) => fragment.text.trim())) {
        continue;
      }
      if (previous?.kind === 'narration') {
        previous.fragments.push(...fragments);
      } else {
        turns.push({ kind: 'narration', fragments });
      }
      continue;
    }
    // A continuação de uma fala (novo parágrafo) segue o que a fala anterior virou.
    const isBubble = segment.continuation
      ? previous?.kind === 'speech'
      : !previous || previous.kind === 'speech' || fragmentsText(previous.fragments).endsWith(':');
    if (isBubble) {
      // Quem fala: Jesus quando a maior parte da fala está marcada com <wj>.
      const letters = (text) => text.replace(/\s+/g, '').length;
      const total = segment.fragments.reduce((sum, fragment) => sum + letters(fragment.text), 0);
      const jesus = segment.fragments.reduce((sum, fragment) => sum + (fragment.jesus ? letters(fragment.text) : 0), 0);
      turns.push({
        kind: 'speech',
        fragments: segment.fragments.map((fragment) => ({ ...fragment })),
        jesus: total > 0 && jesus / total > 0.5,
        continuation: segment.continuation,
      });
      continue;
    }
    // Citação curta no meio da frase: devolve as aspas exatamente como estavam e mantém na narração.
    const quoted = segment.fragments.map((fragment) => ({ ...fragment }));
    quoted[0].text = OPEN_QUOTE + quoted[0].text;
    if (segment.closed) {
      quoted.at(-1).text += CLOSE_QUOTE;
    }
    if (previous?.kind === 'narration') {
      previous.fragments.push(...quoted);
    } else {
      turns.push({ kind: 'narration', fragments: quoted });
    }
  }

  // 2) A frase que apresenta a fala ("A mulher lhe disse:") sai da narração e vira o rótulo do balão,
  //    para todo balão novo dizer quem fala, mesmo quando a frase é longa.
  for (let index = 0; index < turns.length; index += 1) {
    const turn = turns[index];
    const previous = turns[index - 1];
    if (turn.kind !== 'speech' || previous?.kind !== 'narration') {
      continue;
    }
    const { text } = joinFragments(previous.fragments);
    if (!text.trimEnd().endsWith(':')) {
      continue;
    }
    let start = 0;
    for (const match of text.matchAll(SENTENCE_END)) {
      start = match.index + match[0].length;
    }
    const [rest, label] = splitFragmentsAt(previous.fragments, start);
    turn.label = label;
    previous.fragments = rest;
  }

  // 3) Transforma em blocos de tela (divide os longos entre versículos).
  const speeches = [];
  const blocks = [];
  for (const turn of turns) {
    if (turn.kind === 'narration') {
      const pieces = piecesByVerse(turn.fragments);
      for (const chunk of chunkPieces(pieces, MAX_NARRATION_WORDS)) {
        const words = chunk.reduce((sum, piece) => sum + countWords(piece.text), 0);
        blocks.push({ kind: 'narration', size: words <= SHORT_NARRATION_WORDS ? 'short' : 'long', pieces: chunk });
      }
      continue;
    }
    const pieces = piecesByVerse(turn.fragments);
    if (!pieces.length) {
      continue;
    }
    const words = pieces.reduce((sum, piece) => sum + countWords(piece.text), 0);
    if (turn.continuation && speeches.length) {
      speeches.at(-1).words += words; // mesmo discurso, outro parágrafo: conta como uma fala só
    } else {
      speeches.push({ words, jesus: turn.jesus });
    }
    const label = turn.label ? piecesByVerse(turn.label) : null;
    const labelText = label ? label.map((piece) => piece.text).join(' ') : '';
    const startsTurn = !turn.continuation;
    chunkPieces(pieces, MAX_BUBBLE_WORDS).forEach((chunk, chunkIndex) => {
      const first = chunkIndex === 0;
      blocks.push({
        kind: 'speech',
        speaker: turn.jesus ? 'jesus' : 'other',
        // Só o primeiro balão de uma fala leva o rótulo; os seguintes ficam colados nele.
        label: first && label ? label : null,
        labelSize: first && label ? (countWords(labelText) > MAX_LABEL_WORDS ? 'long' : 'short') : null,
        // Falas de Jesus são certas (marcação <wj>): se a frase não diz o nome dele, o balão mostra "Jesus".
        speakerName: first && startsTurn && turn.jesus && !/\bJesus\b/u.test(labelText) ? JESUS_NAME : null,
        pieces: chunk,
        continued: chunkIndex > 0 || Boolean(turn.continuation),
      });
    });
  }

  // 4) O número do versículo aparece só no primeiro pedaço de cada versículo.
  const seen = new Set();
  const markFirst = (pieces) => pieces?.forEach((piece) => {
    piece.startsVerse = !seen.has(piece.verse);
    seen.add(piece.verse);
  });
  for (const block of blocks) {
    markFirst(block.label);
    markFirst(block.pieces);
  }

  return { balanced, openAtEnd, speeches, blocks };
}

/**
 * Mediana de uma lista de números.
 * @param {number[]} values Valores.
 * @returns {number} Mediana (0 para lista vazia).
 */
function median(values) {
  if (!values.length) {
    return 0;
  }
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

/**
 * Decide se o capítulo ganha o botão "Conversa" e devolve os blocos para desenhar.
 * Regras: livro de histórias, aspas fechando direito, pelo menos 4 falas em balão
 * e metade delas com até 60 palavras (assim discursos longos continuam em texto corrido).
 * @param {string} bookId Livro (ex.: "JHN").
 * @param {Array<{number: number, text: string, parts?: Array<object>}>} verses Versículos do arquivo BPM.
 * @returns {{eligible: boolean, reason: string, blocks: Array<object>, speechCount: number, medianWords: number}} Resultado.
 */
export function analyzeChapter(bookId, verses) {
  if (!CONVERSATION_BOOKS.includes(bookId)) {
    return { eligible: false, reason: 'livro', blocks: [], speechCount: 0, medianWords: 0 };
  }
  const { balanced, speeches, blocks } = buildConversation(verses);
  if (!balanced) {
    return { eligible: false, reason: 'aspas', blocks: [], speechCount: 0, medianWords: 0 };
  }
  const medianWords = median(speeches.map((speech) => speech.words));
  const speechCount = speeches.length;
  if (speechCount < MIN_SPEECHES) {
    return { eligible: false, reason: 'poucas-falas', blocks: [], speechCount, medianWords };
  }
  if (medianWords > MAX_MEDIAN_SPEECH_WORDS) {
    return { eligible: false, reason: 'discurso', blocks: [], speechCount, medianWords };
  }
  return { eligible: true, reason: 'ok', blocks, speechCount, medianWords };
}
