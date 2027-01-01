/**
 * Compartilhar mais de um versículo do mesmo capítulo: quais foram escolhidos, como o trecho fica e quando ele é
 * comprido demais para virar imagem. Funções puras; a janela é montada em app.mjs (shareVerse), o texto sai de
 * formatVerseForSharing (bible-core.mjs) e a imagem, de createVerseShareCard (share-card.mjs).
 *
 * - Um versículo sozinho sai igual a sempre.
 * - Com mais de um, cada versículo leva o número na frente. As aspas de uma fala que começa antes do trecho ou
 *   continua depois dele são abertas e fechadas; nenhuma palavra muda.
 */

/**
 * Até este tanto de letras a imagem continua boa de ler (uns cinco ou seis versículos): não passa de uns 1.600 pixels de
 * altura, e daí para cima os aplicativos de mensagem costumam encolher a imagem. Passou disso, a janela sugere o texto.
 */
export const IMAGE_LETTERS = 640;
/** Acima disto a imagem nem é oferecida: teria mais de 7 mil pixels de altura, e há celular que não consegue criar. */
export const MAX_IMAGE_LETTERS = 5000;

/**
 * @typedef {{bookId?: string, bookName: string, chapter: number, number: number, endNumber?: number, text: string,
 *   verses?: Array<{number: number, text: string}>, version?: string, dailySharedAt?: Date}} SharedVerse
 *   Versículo ou trecho aberto para compartilhar. `verses` traz cada versículo separado, quando quem abriu tem.
 */

/**
 * Números que o compartilhar já traz: um versículo só ou um trecho ("6-7").
 * @param {SharedVerse} verse Versículo ou trecho.
 * @returns {number[]} Números, em ordem.
 */
export function chosenNumbers(verse) {
  if (Array.isArray(verse.verses) && verse.verses.length) return verse.verses.map(({ number }) => number);
  const last = Number.isInteger(verse.endNumber) && verse.endNumber > verse.number ? verse.endNumber : verse.number;
  return Array.from({ length: last - verse.number + 1 }, (_, index) => verse.number + index);
}

/**
 * Versículos que podem ir juntos. O texto que o compartilhar já trazia vale mais que o do capítulo: um favorito
 * antigo sai como a pessoa guardou.
 * @param {SharedVerse} verse Versículo ou trecho aberto.
 * @param {Array<{number: number, text: string}>} [chapterVerses] Versículos do capítulo, na mesma versão.
 * @returns {Array<{number: number, text: string}>} Versículos, em ordem.
 */
export function shareOptions(verse, chapterVerses = []) {
  let own = [];
  if (Array.isArray(verse.verses) && verse.verses.length) own = verse.verses;
  // De um trecho que veio num texto só não dá para saber onde cada versículo começa: vale o capítulo.
  else if (chosenNumbers(verse).length === 1) own = [{ number: verse.number, text: verse.text }];
  const byNumber = new Map([...chapterVerses, ...own].map(({ number, text }) => [number, String(text ?? '').trim()]));
  return [...byNumber]
    .filter(([, text]) => text)
    .sort(([first], [second]) => first - second)
    .map(([number, text]) => ({ number, text }));
}

/**
 * Põe ou tira um versículo. Fica sempre pelo menos um.
 * @param {number[]} chosen Números escolhidos, em ordem.
 * @param {number} number Número tocado.
 * @returns {number[]} Números escolhidos, em ordem.
 */
export function toggleNumber(chosen, number) {
  if (!chosen.includes(number)) return [...chosen, number].sort((first, second) => first - second);
  return chosen.length > 1 ? chosen.filter((item) => item !== number) : chosen;
}

/**
 * Versículos que ficaram de fora entre o primeiro e o último escolhidos (16 e 20: faltam 17, 18 e 19).
 * @param {number[]} chosen Números escolhidos, em ordem.
 * @param {Array<{number: number}>} options Versículos que podem ir juntos.
 * @returns {number[]} Números que faltam.
 */
export function skippedNumbers(chosen, options) {
  return options
    .map(({ number }) => number)
    .filter((number) => number > chosen[0] && number < chosen.at(-1) && !chosen.includes(number));
}

/** A aspa que fecha cada uma, e a que abre. */
const CLOSING = { '“': '”', '‘': '’' };
const OPENING = { '”': '“', '’': '‘' };

/** Aspa reta (') em volta de uma fala vira curva, só para a conta: a BPM às vezes abre com ' e fecha com ’. */
function curlQuotes(text) {
  return text
    .replace(/(?<=^|[\s“‘(—–-])'(?=[\p{L}\p{N}“‘])/gu, '‘')
    .replace(/(?<=[\p{L}\p{N}.,;:!?…”’)])'(?=$|[\s.,;:!?…”’)—–-])/gu, '’');
}

/**
 * Aspas que faltam no trecho, quando a fala começa antes dele ou continua depois.
 * @param {string[]} texts Texto de cada versículo, em ordem.
 * @returns {{before: string, after: string}} Aspas para abrir antes do primeiro e fechar depois do último.
 */
export function missingQuotes(texts) {
  // Aspas abertas que ainda não fecharam, da de fora para a de dentro.
  const open = [];
  let before = '';
  for (const text of texts.map(curlQuotes)) {
    for (const { 0: found, index } of text.matchAll(/[“‘](?:\s*[“‘])*|’(?!\p{L})|”/gu)) {
      const quote = OPENING[found];
      if (quote) {
        // Fecha: a última aberta igual (e o que ficou esquecido dentro dela) ou uma que abriu antes do trecho.
        const place = open.lastIndexOf(quote);
        if (place >= 0) open.length = place;
        else before = quote + before;
        continue;
      }
      // Abre. Uma fala comprida repete as aspas no começo de cada parágrafo: no começo de uma frase, as que já
      // estão abertas não contam de novo.
      const quotes = found.replace(/\s/g, '');
      let known = 0;
      if (/(?:^|[.!?…”’)]\s+)$/.test(text.slice(Math.max(0, index - 6), index))) {
        while (known < quotes.length && open[known] === quotes[known]) known += 1;
      }
      open.push(...quotes.slice(known));
    }
  }
  const after = open.reverse().map((quote) => CLOSING[quote]).join('');
  // Aspa repetida ("””") é sinal de que a tradução trocou alguma de lugar: melhor não acrescentar nada.
  if (/(.)\1/.test(before) || /(.)\1/.test(after)) return { before: '', after: '' };
  // Onde o texto usa a aspa reta, a que entra também é reta.
  const straight = texts.some((text) => curlQuotes(text) !== text);
  const inStyle = (quotes) => (straight ? quotes.replace(/[‘’]/g, "'") : quotes);
  return { before: inStyle(before), after: inStyle(after) };
}

/**
 * Monta o que vai ser compartilhado, no formato de formatVerseForSharing e createVerseShareCard.
 * @param {SharedVerse} verse Versículo ou trecho aberto.
 * @param {Array<{number: number, text: string}>} options Versículos que podem ir juntos (shareOptions).
 * @param {number[]} chosen Números escolhidos, em ordem.
 * @returns {SharedVerse} Versículo sozinho (sem `verses`) ou trecho (com `verses` e o texto corrido em `text`).
 */
export function sharePassage(verse, options, chosen) {
  const original = chosenNumbers(verse);
  const texts = new Map(options.map(({ number, text }) => [number, text]));
  // Sem o texto separado (o capítulo não abriu), sai como veio.
  if (chosen.some((number) => !texts.has(number))) return { ...verse };

  const { endNumber, verses, dailySharedAt, ...rest } = verse;
  // "Versículo do dia", com data e hora, vale enquanto o versículo do dia estiver entre os escolhidos.
  const base = dailySharedAt && original.every((number) => chosen.includes(number)) ? { ...rest, dailySharedAt } : rest;

  if (chosen.length === 1) {
    const [number] = chosen;
    return original.length === 1 && original[0] === number ? base : { ...base, number, text: texts.get(number) };
  }

  const { before, after } = missingQuotes(chosen.map((number) => texts.get(number)));
  const lines = chosen.map((number, index) => ({
    number,
    text: `${index === 0 ? before : ''}${texts.get(number)}${index === chosen.length - 1 ? after : ''}`,
  }));
  const [first, last] = [chosen[0], chosen.at(-1)];
  return {
    ...base,
    number: first,
    ...(last - first === chosen.length - 1 ? { endNumber: last } : {}),
    verses: lines,
    text: lines.map(({ text }) => text).join(' '),
  };
}

/**
 * Como o trecho deve sair. Um versículo sozinho é sempre imagem, como antes.
 * @param {SharedVerse} passage Resultado de sharePassage.
 * @returns {'image'|'long'|'text'} image: a imagem serve; long: melhor em texto, mas dá para ver a imagem; text: só texto.
 */
export function shareKind(passage) {
  const single = !passage.endNumber && !(passage.verses?.length > 1);
  if (single || passage.text.length <= IMAGE_LETTERS) return 'image';
  return passage.text.length <= MAX_IMAGE_LETTERS ? 'long' : 'text';
}

/**
 * Frase embaixo da fila de números.
 * @param {number} count Quantos versículos estão escolhidos.
 * @returns {string} Frase.
 */
export function shareHint(count) {
  return count > 1 ? `${count} versículos juntos. Toque de novo para tirar.` : 'Toque em outro número para juntar.';
}
