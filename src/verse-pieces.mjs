// Divide o versículo nos pedaços do "Frase por frase" (versículo a fundo).
// O app corta e a IA só explica cada pedaço. Quando ela mesma cortava, às vezes pulava o começo (Atos
// 17:18), separava palavras que só fazem sentido juntas ("extremamente grande," sozinho em Jonas 3:3)
// ou começava um pedaço pela vírgula (Isaías 45:1).
//
// Só olha a pontuação e o tamanho: não precisa saber gramática e vale para todas as versões.

/** Uma oração com mais palavras que isto é cortada numa vírgula, se houver uma boa. */
const LONG_PIECE = 16;

/** Pedaço de vírgula com menos palavras que isto não fica sozinho. */
const MIN_COMMA_PIECE = 4;

/** Pedaço com menos palavras que isto se junta ao vizinho, mesmo com ponto. */
const MIN_PIECE = 3;

/** "Pedro lhes respondeu:" sozinho não rende explicação: até este tamanho, fica com o começo da fala. */
const SHORT_INTRO = 6;

/** Muitos pedaços alongam o estudo: acima disto, os menores vizinhos se juntam. */
export const MAX_PIECES = 8;

/** Palavras que costumam abrir uma oração depois da vírgula. */
const CLAUSE_START = /^[“"‘(]*(?:e|mas|porém|contudo|pois|porque|porquanto|que|quem|quando|enquanto|para|a fim|de modo|de sorte|de maneira|como|assim|se|embora|ainda|onde|no qual|na qual|o qual|a qual|os quais|as quais|cuj[oa]s?|nem|ou|até|segundo|conforme|depois|antes|então|portanto|por isso|sem|tendo|sendo)(?![\p{L}])/iu;

/** "digo que, se alguém...": cortar depois desta vírgula deixaria a palavra pendurada. */
const HANGING_END = /(?<![\p{L}])(?:que|e|mas|pois|porque|portanto|se|como|quando|para)[,–—]$/iu;

const countWords = (text) => (text.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? []).length;

/**
 * Aspas de um pedaço: some o par que abraça o pedaço todo e o que ficou sem par (a fala começa ou termina
 * em outro pedaço); uma fala inteira dentro do pedaço fica com aspas simples.
 * @param {string} raw Pedaço.
 * @returns {string} Pedaço pronto para ir entre aspas.
 */
function cleanPiece(raw) {
  // Aspas simples do texto saem; o apóstrofo no meio da palavra ("d’Achab") fica.
  const text = raw.replace(/‘|(?<!\p{L})’|’(?!\p{L})/gu, '').trim();
  const marks = new Map();
  const open = [];
  [...text].forEach((char, index) => {
    if (char === '“') open.push(index);
    else if (char === '”' && open.length) marks.set(open.pop(), index);
  });
  const closers = new Set(marks.values());
  const chars = [...text];
  // Par de fora: o que sobra depois da última aspa é só pontuação.
  const whole = marks.has(0) && !/[\p{L}\p{N}]/u.test(chars.slice(marks.get(0) + 1).join(''));
  const last = marks.get(0);
  return chars.map((char, index) => {
    if (char === '“') return marks.has(index) && !(whole && index === 0) ? '‘' : '';
    if (char === '”') return closers.has(index) && !(whole && index === last) ? '’' : '';
    return char;
  }).join('')
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:!?’])/g, '$1')
    // "beber?;" e "estrangeira’.": sobra da pontuação que vinha depois da fala.
    .replace(/([?!.…])[;,.]+$/, '$1')
    .replace(/’[;.]$/, '’')
    .replace(/^[\s,;.]+/, '')
    .trim();
}

/** Corta uma oração comprida na vírgula mais perto do meio, até ficar curta ou não haver vírgula boa. */
function splitLong(text) {
  const total = countWords(text);
  if (total <= LONG_PIECE) return [text];
  let best = null;
  for (const { index } of text.matchAll(/[,–—](?=\s)/g)) {
    const left = text.slice(0, index + 1);
    const right = text.slice(index + 1).trim();
    const size = countWords(left);
    if (size < MIN_COMMA_PIECE || total - size < MIN_COMMA_PIECE || HANGING_END.test(left)) continue;
    // Vírgula de lista só serve quando a oração é muito comprida.
    const clause = CLAUSE_START.test(right);
    if (!clause && total <= LONG_PIECE * 2) continue;
    const distance = Math.abs(total / 2 - size) + (clause ? 0 : total / 4);
    if (!best || distance < best.distance) best = { left, right, distance };
  }
  return best ? [...splitLong(best.left), ...splitLong(best.right)] : [text];
}

/**
 * Pedaços do versículo, na ordem e sem deixar nenhuma palavra de fora.
 * @param {string} text Versículo.
 * @returns {string[]} De 1 a MAX_PIECES trechos, sem aspas por fora.
 */
export function splitVerse(text) {
  const clean = String(text ?? '').replace(/\s+/g, ' ').replace(/\s+([.,;:!?])/g, '$1').trim();
  if (!clean) return [];
  // 1) Ponto, ponto e vírgula, dois-pontos, exclamação e interrogação, com as aspas que fecham.
  const strong = clean.match(/.+?(?:[.;:!?…]+[”"’)]*[.;,]*(?=\s|$)|$)/gu).map((part) => part.trim()).filter(Boolean);
  // 2) Quem apresenta uma fala curta fica com ela ("Alguns diziam: ...").
  // 3) Orações compridas são cortadas numa vírgula; a apresentação curta vai com a primeira parte da fala.
  const pieces = [];
  let intro = '';
  strong.forEach((part, index) => {
    const next = strong[index + 1];
    const words = countWords(intro) + countWords(part);
    if (next && /:$/.test(part) && (words <= SHORT_INTRO || words + countWords(next) <= LONG_PIECE)) {
      intro = `${intro} ${part}`.trim();
      return;
    }
    const [first, ...rest] = splitLong(part);
    pieces.push(`${intro} ${first}`.trim(), ...rest);
    intro = '';
  });
  // 4) Pedaço pequeno demais se junta ao seguinte (ou ao anterior, se for o último).
  const join = (index) => {
    const next = index + 1 < pieces.length ? index : index - 1;
    pieces.splice(next, 2, `${pieces[next]} ${pieces[next + 1]}`);
  };
  for (let index = 0; index < pieces.length && pieces.length > 1;) {
    if (countWords(pieces[index]) < MIN_PIECE) {
      join(index);
      index = 0;
    } else {
      index += 1;
    }
  }
  while (pieces.length > MAX_PIECES) {
    const sizes = pieces.slice(1).map((piece, index) => countWords(pieces[index]) + countWords(piece));
    const smallest = sizes.indexOf(Math.min(...sizes));
    pieces.splice(smallest, 2, `${pieces[smallest]} ${pieces[smallest + 1]}`);
  }
  return pieces.map(cleanPiece).filter(Boolean);
}
