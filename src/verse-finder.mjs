// Acha o versículo do jeito que a pessoa lembra ("tudo posso naquele que me fortalece"), mesmo quando as palavras não
// são as da versão aberta. Roda inteiro no aparelho: sem IA, sem servidor e sem mandar nada para fora. Regras puras, sem
// tela. Só entra quando a busca por palavra (src/bible-core.mjs) não acha nada.
//
// Como funciona:
// 1. A Almeida de 1911 passa para a grafia de hoje (modernSpelling: "aquelle", "sancto"). O erro de digitação é achado pelo
//    som (soundOf: "fortalese", "abita") e as flexões, pela raiz (rootOf: "esperam", "esperar").
// 2. Palavra rara pesa mais que palavra comum: "fortalece" diz muito, "que" quase nada.
// 3. Os versículos com mais peso em comum passam por uma segunda conta (rank), que olha também a ordem das palavras.
//
// A medida está em test/busca-lembrada.test.mjs: mexeu aqui, rode o teste e veja se ela não acerta menos.

/** Quantas palavras da busca são lidas: ninguém lembra mais que isso, e um texto colado inteiro não trava o celular. */
const MAX_WORDS = 40;
/** Quantos versículos passam pela segunda conta. */
const SHORTLIST = 120;
/** Palavra que aparece em mais trechos que esta parte não escolhe candidato: "que", "não", "de". */
const TOO_COMMON = 0.1;
/** Com menos trechos que isto, a palavra é rara demais para ser a que a pessoa quis digitar ("missa" não é "Mizá"). */
const RARE = 5;
/**
 * Quanto vale uma palavra do versículo: igual, na grafia antiga, com o mesmo som, da mesma raiz, de sentido parecido ou com
 * uma ou duas letras trocadas. otherWord: mesmo som, mas a pessoa digitou outra palavra que existe ("seus" e "céus").
 */
const LIKE = { same: 1, spelling: 0.98, sound: 0.92, otherWord: 0.6, root: 0.72, sense: 0.6, typo: 0.8, typos: 0.66 };
/** Peso de cada parte da nota: palavras achadas, ordem delas e quanto do versículo elas cobrem. */
const SCORE = { words: 0.62, order: 0.3, focus: 0.08 };
/** Pular uma palavra custa: da busca (parte do peso dela) e do versículo. */
const GAP = { asked: 0.35, verse: 0.05 };
/** Empurrão do versículo muito conhecido, quando a disputa é apertada. */
const KNOWN_BONUS = 0.05;
/** A partir daqui o app diz que achou. Ditado popular ("Deus ajuda quem cedo madruga") fica abaixo. */
const SURE = { words: 0.8, order: 0.75 };

const MARKS = /[\u0300-\u036f]/g;
const PLURAL_OF_BREAD = /(?<![\p{L}\p{M}])(p)a\u0303e(?=s(?![\p{L}\p{M}]))/giu;
const LONE_LETTER = /[bcdfghjklmnpqrstvwxyz]/;
/** Números que a pessoa digita e a Bíblia escreve por extenso: "70 vezes 7". */
const NUMBERS = { 1: 'um', 2: 'dois', 3: 'três', 4: 'quatro', 5: 'cinco', 6: 'seis', 7: 'sete', 8: 'oito', 9: 'nove', 10: 'dez', 12: 'doze', 30: 'trinta', 40: 'quarenta', 50: 'cinquenta', 70: 'setenta', 100: 'cem', 300: 'trezentos', 1000: 'mil' };
/** Abreviações de quem digita com pressa, e "paes", que sem o til seria a grafia antiga de "pais". */
const SHORT = { q: 'que', pq: 'porque', vc: 'você', vcs: 'vocês', tb: 'também', n: 'não', p: 'para', pra: 'para', c: 'com', d: 'de', nois: 'nós', paes: 'pães' };

/**
 * Texto em minúsculas e sem acentos. "Pães" vira "paens": sem o til, ficaria igual a "paes", que em 1911 era "pais".
 * @param {unknown} text Texto.
 * @returns {string} Texto simples.
 */
export const plainText = (text) => String(text ?? '').normalize('NFD').replace(PLURAL_OF_BREAD, '$1aen').replace(MARKS, '').toLowerCase();

/**
 * Número e abreviação por extenso, como a Bíblia escreve: "70" vira "setenta", "vc" vira "voce".
 * @param {string} word Palavra digitada, sem acento.
 * @returns {string} Palavra, sem acento.
 */
export const spelledOut = (word) => plainText(NUMBERS[word] ?? SHORT[word] ?? word);

/** "n’aquelle", "d’elle": a contração de 1911 vira uma palavra só; nas outras ("d’Israel"), a letra solta sai. */
const CONTRACTION = /(?<![a-z])([nd])[’'](?=aqu|ell?[ea]|est|ess|ist|iss|um|outr|alg|ond)/g;

/** Palavras de um texto, sem acento. Uma consoante sozinha é resto de contração ("d’Israel", "t’o") e não conta. */
const wordsIn = (text) => (plainText(text).replace(CONTRACTION, '$1').match(/[a-z0-9]+/g) ?? []).filter((word) => word.length > 1 || !LONE_LETTER.test(word));

/** Da grafia de 1911 para a de hoje. A ordem importa. */
const OLD_SPELLING = [
  [/([aeiou])h(?=[aeiou]|$)/g, '$1'], [/chr/g, 'cr'], [/ph/g, 'f'], [/([trk])h/g, '$1'], [/y/g, 'i'], [/k/g, 'c'], [/w/g, 'v'], [/([bcdfgjlmnptvx])\1+/g, '$1'], [/[cp]t/g, 't'], [/mn/g, 'n'], [/m(?=[cdfgjlqrstv])/g, 'n'],
  [/ae(?=s?$)/, 'ai'], [/oe(?=s?$)/, 'oi'], [/eo(?=s?$)/, 'eu'], [/eiu$/, 'eio'], [/oi(?=r)/, 'ou'], [/ou(?=s)/, 'oi'], [/z$/, 's'],
  [/^(?:egrej|edad|quasi|logar|herv)/, (start) => ({ egrej: 'igrej', edad: 'idad', quasi: 'quase', logar: 'lugar', herv: 'erv' })[start]], [/^simil/, 'semel'],
];

/** Letras que se trocam ao digitar ou ao ditar. A ordem importa. */
const SAME_SOUND = [
  [/^h/, ''], [/[sx]c(?=[ei])|c(?=[ei])|ss|z/g, 's'], [/qu(?=[ei])/g, 'c'], [/g(?=[ei])/g, 'j'], [/gu(?=[ei])/g, 'g'], [/ch/g, 'x'], [/rr/g, 'r'], [/m(?=[bp])/g, 'n'], [/n$/, 'm'],
  [/i(?=s?$)/, 'e'], [/u(?=s?$)/, 'o'], [/([ao])l$/, '$1o'], [/am$/, 'ao'],
];

/** A palavra tem algum sinal de grafia antiga? A maioria não tem, e nem passa pelas regras. */
const LOOKS_OLD = /[aeiou]h(?:[aeiou]|$)|ph|[trk]h|chr|[ykw]|([bcdfgjlmnptvx])\1|[cp]t|mn|m[cdfgjlqrstv]|[aeo][eo]s?$|eiu$|oir|ous|z$|^(?:egrej|edad|quasi|logar|herv|simil)/;
/** E alguma letra que se troca pelo som? */
const CAN_SWAP = /^h|c[eih]|ss|z|qu[ei]|gu?[ei]|rr|m[bp]|n$|[iu]s?$|[ao]l$|am$/;

const apply = (rules, word) => rules.reduce((text, [from, to]) => text.replace(from, to), word);

/**
 * A palavra na grafia de hoje: "aquelle" vira "aquele", "peccado" vira "pecado", "sancto" vira "santo".
 * @param {string} word Palavra sem acento, em minúsculas.
 * @returns {string} Palavra.
 */
export const modernSpelling = (word) => (LOOKS_OLD.test(word) ? apply(OLD_SPELLING, word) : word);

/**
 * Som da palavra, para o erro de digitação: "fortalese" e "fortalece", "renovaram" e "renovarão", "abita" e "habita".
 * @param {string} word Palavra na grafia de hoje.
 * @returns {string} Som.
 */
export const soundOf = (word) => (CAN_SWAP.test(word) ? apply(SAME_SOUND, word) : word);

/** "esperansa", "grassa", "salvasão": quem não lembra do cedilha escreve com s. Troca só o último. */
const withCedilla = (word) => word.replace(/s{1,2}(?=[aou](?!.*s[aou]))/, 'c');

/**
 * Fins de verbo, plural e gênero. Sobram pelo menos três letras (menos em amar, orar e voar), e vale o fim mais comprido que
 * couber. Coração e os verbos com radical terminado em r seriam cortados demais ("cor|ação", "esp|era"): ficam escritos aqui.
 */
const ENDING = new RegExp(`^(${'corac desesper esper prepar declar consider separ prosper retir suspir respir persever compar toler admir adquir desampar repar super numer'
  .split(' ').join('|')}|am|vo|or(?!a$)|.{3,}?)(?:${('ariamos eriamos iriamos assemos essemos issemos aremos eremos iremos avamos armos ermos irmos ardes erdes irdes astes estes istes '
  + 'areis ereis ireis aveis asseis esseis isseis ariam eriam iriam assem essem issem aram eram iram avam ando endo indo ados adas idos idas ado ada ido ida avao ava '
  + 'imentos amentos imento amento acoes acao icoes icao ezas eza [aeo]?zinh[ao]s? arei erei irei aras eras iras arao erao irao ara era ira aria eria iria asse esse isse amos emos imos iao ias ia ar er ir ou eu iu ei ai ais eis is as oes es os ao am em a e o')
  .split(' ').join('|')})$`);

/**
 * Raiz da palavra: "esperam", "esperar" e "esperando" ficam iguais.
 * @param {string} word Palavra na grafia de hoje.
 * @returns {string} Raiz.
 */
export const rootOf = (word) => ENDING.exec(word)?.[1] ?? word;

/**
 * Palavras que as traduções trocam entre si. Vale menos que a palavra certa: serve para "a resposta calma" chegar a
 * "a resposta branda". Uma linha por ideia; as flexões entram sozinhas, pela raiz.
 */
const SENSES = [
  'memória lembrar recordar', 'refúgio abrigo esconderijo fortaleza amparo proteção', 'aflição tribulação angústia sofrimento dificuldade problema', 'raiva ira furor indignação cólera',
  'calma branda mansa suave delicada', 'presente dádiva herança dom galardão', 'permitido lícito', 'convém proveitoso', 'feliz felicidade bem-aventurado abençoado', 'mau ímpio perverso', 'honrar respeitar',
  'orgulho soberba arrogância altivez', 'queda ruína destruição', 'lutar pelejar guerrear batalhar', 'criança menino', 'joia rubi', 'sono dormir', 'entender compreender', 'força vigor poder',
  'alegria gozo júbilo', 'alegrar regozijar', 'louvar bendizer engrandecer exaltar', 'guardar proteger', 'medo temor', 'escuro trevas escuridão', 'plano pensamento projeto', 'pedir clamar rogar suplicar',
  'curar sarar', 'ferida pisadura chaga', 'vara ramo', 'amor caridade', 'paciente sofredor longânimo', 'bondoso benigno misericordioso', 'povo gente pessoa', 'morar habitar viver', 'caminho vereda estrada',
  'inimigo adversário', 'rosto face', 'servo escravo', 'vestir revestir', 'achar encontrar', 'buscar procurar', 'agradecer gratidão graças', 'começo princípio início', 'pranto choro lamento',
  'ansioso preocupar inquieto', 'cansado sobrecarregado oprimido', 'casa família', 'fardo carga peso', 'pecado transgressão iniquidade erro', 'crer acreditar confiar', 'coragem ânimo corajoso esforçado', 'tempestade tormenta redemoinho turbilhão',
  'dinheiro riqueza', 'pobre necessitado', 'ensinar educar instruir', 'barco navio', 'bater ferir', 'lâmpada candeia', 'construtor edificador', 'construir edificar', 'rejeitar reprovar', 'colher ceifar',
  'profecia visão revelação', 'túmulo sepulcro', 'reinar governar dominar', 'anunciar pregar proclamar declarar manifestar', 'parar cessar', 'dar oferecer', 'voar subir', 'castigar corrigir disciplinar', 'verdadeiro certo', 'depressa logo', 'tudo todo', 'pão pães',
];

/** Fim que se escreve colado por engano: "responderte", "aquietaivos", "deleitate". */
const STUCK = /^(.{3,})(te|se|me|vos|nos|lhe|lhes)$/;

/**
 * Distância entre duas palavras em letras trocadas, a mais ou a menos (duas letras invertidas contam uma vez).
 * @param {string} a Palavra.
 * @param {string} b Palavra.
 * @param {number} most Acima disto a conta para.
 * @returns {number} Distância, ou most + 1.
 */
export function wordDistance(a, b, most) {
  if (Math.abs(a.length - b.length) > most) return most + 1;
  let before = null;
  let last = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    let least = i;
    for (let j = 1; j <= b.length; j += 1) {
      let cost = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (before && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cost = Math.min(cost, before[j - 2] + 1);
      row.push(cost);
      if (cost < least) least = cost;
    }
    if (least > most) return most + 1;
    before = last;
    last = row;
  }
  return last[b.length];
}

/** Acrescenta um valor à lista de uma chave. */
const addTo = (map, key, value) => {
  const list = map.get(key);
  if (list) list.push(value);
  else map.set(key, [value]);
};

/**
 * Prepara a busca. O texto entra aos poucos (add é um gerador: para depois de cada capítulo), para a tela não travar.
 * @param {{isKnown?: (key: string) => boolean}} [options] isKnown: diz se o versículo ("PSA.23.1") é muito conhecido; na disputa
 *   apertada, ele vem antes.
 * @returns {{add: Function, find: Function, compare: Function, correctWord: Function, has: Function, size: number}} Busca.
 */
export function createVerseFinder({ isKnown = () => false } = {}) {
  const ids = new Map(); // palavra -> número dela
  const words = [];
  const spread = []; // em quantos trechos cada palavra aparece
  const bySpelling = new Map();
  const bySound = new Map();
  const byRoot = new Map();
  const bySense = new Map();
  const parts = []; // um por versão: { version, refs, texts, starts, stream, from, list }
  let total = 0; // trechos de todas as versões
  // Palavras já vistas, achadas por duas contas feitas letra a letra (h1 e h2), sem recortar o texto: cada versão tem 750 mil
  // palavras, quase todas repetidas, e no celular simples isso é boa parte da espera.
  const slots = new Uint32Array(1 << 17); // lugar (pela conta h1) -> número da palavra + 1
  const first = new Int32Array(1 << 16); // número da palavra -> h1
  const second = new Int32Array(1 << 16); // número da palavra -> h2

  /** Número de uma palavra, criado na primeira vez que ela aparece. */
  const wordId = (word) => {
    let id = ids.get(word);
    if (id === undefined) {
      id = words.length;
      // Os números cabem em 16 bits (metade da memória). As quatro versões juntas têm 44 mil palavras diferentes.
      if (id > 0xffff) throw new RangeError('Palavras demais para a busca.');
      ids.set(word, id);
      words.push(word);
      spread.push(0);
      const modern = modernSpelling(word);
      addTo(bySpelling, modern, id);
      addTo(bySound, soundOf(modern), id);
      addTo(byRoot, rootOf(modern), id);
    }
    return id;
  };

  /**
   * Põe o texto de uma versão na busca, um capítulo por vez.
   * @param {string} version Id da versão.
   * @param {Array<{id: string, chapters: Array<{chapter: number, verses: Array<{number: number, text: string}>}>}>} books Livros.
   * @yields {void} Depois de cada capítulo.
   */
  function* add(version, books) {
    if (parts.some((part) => part.version === version)) return;
    const refs = [];
    const texts = [];
    const starts = [0];
    let stream = new Uint16Array(1 << 20);
    let size = 0;
    /** Guarda no trecho a palavra que está entre duas posições do texto. */
    const keep = (text, start, end, h1, h2) => {
      if (size === stream.length) {
        const bigger = new Uint16Array(size * 2);
        bigger.set(stream);
        stream = bigger;
      }
      let slot = h1 & (slots.length - 1);
      let id = slots[slot] - 1;
      while (id >= 0 && (first[id] !== h1 || second[id] !== h2)) {
        slot = (slot + 1) & (slots.length - 1);
        id = slots[slot] - 1;
      }
      if (id < 0) {
        id = wordId(text.slice(start, end));
        first[id] = h1;
        second[id] = h2;
        slots[slot] = id + 1;
      }
      stream[size] = id;
      size += 1;
    };
    for (const book of books) {
      for (const { chapter, verses } of book.chapters) {
        for (const verse of verses) {
          refs.push([book.id, chapter, verse.number]);
          texts.push(verse.text);
        }
        // O capítulo inteiro de uma vez, letra por letra: bem mais rápido no celular do que versículo por versículo.
        const text = `${plainText(verses.map((verse) => String(verse.text).replaceAll('\n', ' ')).join('\n')).replace(CONTRACTION, '$1')}\n`;
        let start = -1;
        let h1 = 0;
        let h2 = 0;
        for (let at = 0; at < text.length; at += 1) {
          const code = text.charCodeAt(at);
          if ((code > 96 && code < 123) || (code > 47 && code < 58)) {
            if (start < 0) {
              start = at;
              h1 = 0x811c9dc5 | 0;
              h2 = 5381;
            }
            h1 = Math.imul(h1 ^ code, 0x01000193);
            h2 = (Math.imul(h2, 33) + code) | 0;
            continue;
          }
          // A mesma regra de wordsIn, sem criar uma lista por versículo.
          if (start >= 0 && (at - start > 1 || !LONE_LETTER.test(text[start]))) keep(text, start, at, h1, h2);
          start = -1;
          if (code === 10) starts.push(size);
        }
        yield;
      }
    }
    // Lista de trechos de cada palavra, uma atrás da outra: as da palavra n vão de from[n] a from[n + 1].
    // Duas passadas pelo texto: a primeira conta, a segunda preenche. A palavra repetida no trecho vale uma vez.
    const known = words.length; // outra versão pode acrescentar palavras nas pausas daqui para baixo
    const from = new Uint32Array(known + 1);
    const seen = new Int32Array(known);
    const eachWord = (visit) => {
      seen.fill(-1);
      for (let place = 0; place < refs.length; place += 1) {
        for (let at = starts[place]; at < starts[place + 1]; at += 1) {
          const id = stream[at];
          if (seen[id] !== place) {
            seen[id] = place;
            visit(id, place);
          }
        }
      }
    };
    eachWord((id) => { from[id + 1] += 1; });
    const counts = from.slice(1);
    yield;
    for (let id = 0; id < known; id += 1) from[id + 1] += from[id];
    const next = from.slice();
    const list = new Uint16Array(from[known]);
    eachWord((id, place) => {
      list[next[id]] = place;
      next[id] += 1;
    });
    yield;
    // Só agora a versão entra na busca, de uma vez: quem procurar no meio da montagem não vê conta pela metade.
    counts.forEach((count, id) => { spread[id] += count; });
    parts.push({ version, refs, texts, starts: Uint32Array.from(starts), stream: stream.slice(0, size), from, list });
    total += refs.length;
    if (!bySense.size) SENSES.forEach((line, sense) => {
      for (const word of plainText(line).split(' ')) for (const piece of word.split('-')) addTo(bySense, rootOf(modernSpelling(piece)), sense);
    });
  }

  /** Peso de uma palavra pela raridade dela. */
  const weightOf = (count) => Math.log(1 + total / (count + 1));

  /**
   * Palavras do texto que valem por uma palavra da busca.
   * @param {string} word Palavra digitada (sem acento).
   * @param {boolean} guess Aceita também a de som ou de letras parecidas (erro de digitação).
   * @returns {Map<number, number>} Número da palavra -> quanto vale (0 a 1).
   */
  function likeWords(word, guess) {
    const found = new Map();
    const put = (id, value) => { if ((found.get(id) ?? 0) < value) found.set(id, value); };
    const modern = modernSpelling(word);
    const exists = bySpelling.has(modern);
    const root = rootOf(modern);
    // Sozinha, uma raiz de três letras junta palavras que não têm nada a ver ("gato" e "Gate").
    if (guess || root.length > 3) for (const id of byRoot.get(root) ?? []) put(id, LIKE.root);
    if (guess) for (const id of bySound.get(soundOf(modern)) ?? []) put(id, exists ? LIKE.otherWord : LIKE.sound);
    if (guess && !exists) for (const id of bySpelling.get(withCedilla(modern)) ?? []) put(id, LIKE.sound);
    for (const id of bySpelling.get(modern) ?? []) put(id, LIKE.spelling);
    if (ids.has(word)) put(ids.get(word), LIKE.same);
    for (const sense of bySense.get(root) ?? []) {
      for (const other of plainText(SENSES[sense]).split(/[ -]/)) for (const id of byRoot.get(rootOf(modernSpelling(other))) ?? []) put(id, LIKE.sense);
    }
    if (!found.size && guess) for (const [id, distance] of closeWords(soundOf(modern))) put(id, distance === 1 ? LIKE.typo : LIKE.typos);
    return found;
  }

  /**
   * Palavras do texto a uma ou duas letras de distância (duas só nas compridas).
   * @param {string} sound Som procurado.
   * @param {number} [most] Distância máxima.
   * @returns {Array<[number, number]>} [número da palavra, distância], só as mais próximas.
   */
  function closeWords(sound, most = sound.length >= 8 ? 2 : 1) {
    if (sound.length < 5) return [];
    let close = [];
    for (const [other, list] of bySound) {
      const distance = wordDistance(sound, other, most);
      if (distance > most) continue;
      if (distance < most) close = [];
      most = distance;
      for (const id of list) close.push([id, distance]);
    }
    return close;
  }

  /** Em quantos trechos a palavra aparece, em qualquer grafia. */
  const usesOf = (word) => (bySpelling.get(modernSpelling(word)) ?? []).reduce((sum, id) => sum + spread[id], 0);

  /**
   * Divide uma palavra em duas que existem: "bemaventurados" vira "bem" e "aventurados".
   * @param {string} word Palavra digitada, sem acento.
   * @returns {string[]} As duas, ou a própria, quando não há como dividir.
   */
  function splitWord(word) {
    let best = null;
    for (let at = 3; at <= word.length - 4; at += 1) {
      const pieces = [word.slice(0, at), word.slice(at)];
      const uses = Math.min(...pieces.map(usesOf));
      if (uses >= RARE && uses > (best?.uses ?? 0)) best = { pieces, uses };
    }
    return best?.pieces ?? [word];
  }

  /** Separa a palavra que não existe e veio colada em outra: "responderte" vira "responder" e "te". */
  function unglue(word) {
    const known = (each) => bySound.has(soundOf(modernSpelling(each)));
    if (known(word) || bySpelling.has(withCedilla(modernSpelling(word)))) return [word];
    const stuck = STUCK.exec(word);
    return stuck && known(stuck[1]) ? [stuck[1], stuck[2]] : splitWord(word);
  }

  /** Palavras da busca, por extenso e sem as coladas. */
  const readWords = (query) => (plainText(query).match(/[a-z0-9]+/g) ?? []).slice(0, MAX_WORDS).flatMap((written) => unglue(spelledOut(written)));

  let last = null; // a última busca lida: find e compare usam a mesma

  /**
   * Lê a busca: as palavras, o peso de cada uma e que palavras do texto valem por ela.
   * @param {string} query O que a pessoa digitou.
   * @returns {{matches: Array<Map<number, number>>, asked: number[], weights: number[], weight: number, like: Array<Array<[number, number]>|undefined>}|null}
   *   asked: a ordem em que as palavras foram digitadas. like: por número de palavra do texto. null quando não há o que procurar.
   */
  function readSearch(query) {
    if (last?.query === query && last.parts === parts.length) return last.search;
    const typed = readWords(query);
    const unique = [...new Set(typed)];
    let search = null;
    if (unique.length && total) {
      // Numa busca de uma palavra só, a parecida seria outra palavra: quem conserta o erro de digitação é correctWord.
      const matches = unique.map((word) => likeWords(word, unique.length > 1));
      const weights = matches.map((found) => {
        // A raridade é a da palavra digitada; sem ela no texto, a das formas mais próximas.
        const closest = Math.max(0, ...found.values());
        const own = [...found].filter(([, worth]) => worth >= Math.min(closest, LIKE.spelling));
        return weightOf(own.reduce((sum, [id]) => sum + spread[id], 0));
      });
      const asked = typed.map((word) => unique.indexOf(word));
      search = { matches, asked, weights, weight: asked.reduce((sum, index) => sum + weights[index], 0), like: [] };
      matches.forEach((found, index) => { for (const [id, worth] of found) (search.like[id] ??= []).push([index, worth]); });
    }
    last = { query, parts: parts.length, search };
    return search;
  }

  /**
   * Segunda conta de um texto: quanto da busca está nele, se vem na mesma ordem e quanto dele a busca cobre.
   * @param {ArrayLike<number>} verse Números das palavras do texto.
   * @param {object} search Busca lida (readSearch).
   * @returns {{words: number, order: number, focus: number}} Cada parte, de 0 a 1.
   */
  function rank(verse, { asked, weights, weight, like }) {
    const best = new Float32Array(weights.length);
    let whole = 0;
    let covered = 0;
    for (const id of verse) {
      const value = weightOf(spread[id] ?? 0);
      whole += value;
      if (!like[id]) continue;
      covered += value;
      for (const [index, worth] of like[id]) if (worth > best[index]) best[index] = worth;
    }
    let found = 0;
    for (const index of asked) found += best[index] * weights[index];
    // Alinhamento: a melhor sequência de palavras da busca que aparece no texto na mesma ordem.
    let before = new Float32Array(verse.length + 1);
    let top = 0;
    for (const index of asked) {
      const row = new Float32Array(verse.length + 1);
      for (let at = 0; at < verse.length; at += 1) {
        let value = Math.max(0, before[at + 1] - GAP.asked * weights[index], row[at] - GAP.verse);
        for (const [other, worth] of like[verse[at]] ?? []) if (other === index) value = Math.max(value, before[at] + weights[index] * worth);
        row[at + 1] = value;
        if (value > top) top = value;
      }
      before = row;
    }
    return { words: found / weight, order: Math.min(1, top / weight), focus: whole ? covered / whole : 0 };
  }

  /** Junta as três partes numa nota só. */
  const scoreOf = ({ words: found, order, focus }) => SCORE.words * found + SCORE.order * order + SCORE.focus * focus;

  /**
   * Quanto um texto qualquer (o versículo em outra versão) se parece com a busca, na mesma conta dos resultados.
   * @param {string} query O que a pessoa digitou.
   * @param {string} text Texto.
   * @returns {number} Nota, de 0 a 1.
   */
  function compare(query, text) {
    const search = readSearch(query);
    // Palavra que não está em nenhuma versão montada fica com o número -1: não vale por nenhuma da busca.
    return search ? scoreOf(rank(wordsIn(text).map((word) => ids.get(word) ?? -1), search)) : 0;
  }

  /**
   * Procura os versículos mais parecidos com o que a pessoa lembra.
   * @param {string} query O que ela digitou.
   * @param {{limit?: number}} [options] limit: quantos devolver.
   * @returns {Array<{bookId: string, chapter: number, number: number, version: string, text: string, score: number, sure: boolean}>}
   *   Do mais parecido para o menos. version e text: onde o app achou. sure: dá para perguntar "é este?".
   */
  function find(query, { limit = 8 } = {}) {
    const search = readSearch(query);
    if (!search) return [];
    const { matches, weights } = search;
    // Primeira conta: só as palavras que distinguem um versículo do outro escolhem os candidatos.
    const all = matches.map((_, index) => index);
    const rare = all.filter((index) => [...matches[index].keys()].some((id) => spread[id] <= total * TOO_COMMON));
    const candidates = [];
    parts.forEach((part) => {
      const sums = new Float32Array(part.refs.length);
      for (const index of rare.length ? rare : all) {
        const best = new Map();
        for (const [id, worth] of matches[index]) {
          if (rare.length && spread[id] > total * TOO_COMMON) continue;
          // Palavra que só apareceu numa versão montada depois não tem lista nesta.
          if (id + 1 >= part.from.length) continue;
          for (let at = part.from[id]; at < part.from[id + 1]; at += 1) if ((best.get(part.list[at]) ?? 0) < worth) best.set(part.list[at], worth);
        }
        for (const [place, worth] of best) sums[place] += worth * weights[index];
      }
      sums.forEach((sum, place) => { if (sum) candidates.push([sum, part, place]); });
    });
    candidates.sort((a, b) => b[0] - a[0]);

    const results = new Map();
    for (const [, part, place] of candidates.slice(0, SHORTLIST)) {
      const like = rank(part.stream.subarray(part.starts[place], part.starts[place + 1]), search);
      const [bookId, chapter, number] = part.refs[place];
      const key = `${bookId}.${chapter}.${number}`;
      const score = scoreOf(like) + (isKnown(key) ? KNOWN_BONUS : 0);
      // O mesmo versículo nas duas versões: fica a que mais se parece com o que foi digitado.
      if ((results.get(key)?.score ?? 0) < score) {
        results.set(key, { bookId, chapter, number, version: part.version, text: part.texts[place], score, sure: like.words >= SURE.words && like.order >= SURE.order });
      }
    }
    return [...results.values()].sort((a, b) => b.score - a.score).slice(0, limit);
  }

  /**
   * A palavra certa para uma que a busca por palavra não achou: "oraçao" vira "oração", "fortalesa" vira "fortaleza",
   * "miseriocordia" vira "misericórdia".
   * @param {string} word Palavra digitada.
   * @param {{near?: boolean}} [options] near: aceita também uma letra trocada, a mais ou a menos. Sem isso, só a mesma palavra
   *   escrita de outro jeito.
   * @returns {string} Palavra como está no texto, ou vazio.
   */
  function correctWord(word, { near = false } = {}) {
    const typed = plainText(word).replace(/[^a-z0-9]/g, '');
    const modern = modernSpelling(typed);
    const [part] = parts;
    if (!part || typed.length < 4) return '';
    /** A mais usada da lista, se aparece bastante: os nomes de pessoas raros ("Mizá") só atrapalham. */
    const choose = (list, least) => list.map((id) => ({ id, uses: (part.from[id + 1] ?? 0) - (part.from[id] ?? 0) }))
      .filter(({ uses }) => uses >= least)
      .sort((x, y) => y.uses - x.uses)
      .map(({ id, uses }) => ({ written: asWritten(part, id), uses }))
      .find(({ written, uses }) => uses >= RARE || written === written.toLowerCase())?.written ?? '';
    const itself = choose(bySpelling.get(modern) ?? [], 1);
    if (itself) return itself;
    // "avião" e "haviam" têm o mesmo som para a busca por frase, mas aqui são palavras diferentes.
    const same = (bySound.get(soundOf(modern)) ?? []).filter((id) => words[id].endsWith('am') === typed.endsWith('am'));
    const cedilla = (bySpelling.get(withCedilla(modern)) ?? []).filter((id) => asWritten(part, id).includes('ç'));
    const right = choose([...same, ...cedilla], 1);
    if (right) return right;
    const pieces = splitWord(typed);
    if (pieces.length > 1) return pieces.map((piece) => correctWord(piece) || piece).join(' ');
    // Palavra que existe em outra versão montada ("inferno", na de 1911) está certa: não é erro de digitação.
    if (!near || bySpelling.has(modern)) return '';
    // Duas letras invertidas numa palavra curta: "dues", "senhro".
    const swapped = [...typed].slice(1).map((letter, at) => typed.slice(0, at) + letter + typed[at] + typed.slice(at + 2));
    const turned = choose(swapped.flatMap((each) => bySpelling.get(each) ?? []), 50);
    if (turned || typed.length < 6) return turned;
    // Com outro começo ou outro fim quase sempre é outra palavra, e não um erro: "depressão" não é "depressa".
    const most = typed.length >= 9 ? 2 : 1;
    return choose(closeWords(soundOf(modern), 1).map(([id]) => id).filter((id) => {
      const other = modernSpelling(words[id]);
      return other[0] === modern[0] && other.at(-1) === modern.at(-1) && wordDistance(modern, other, most) <= most;
    }), 3);
  }

  /** Como a Bíblia escreve a palavra: com os acentos, e com maiúscula só quando é nome. */
  function asWritten(part, id) {
    const forms = [];
    for (let at = part.from[id]; at < part.from[id + 1] && forms.length < 20; at += 1) {
      forms.push(...(part.texts[part.list[at]].match(/[\p{L}\p{M}\d]+/gu) ?? []).filter((form) => plainText(form) === words[id]));
    }
    // Tudo em maiúsculas ("SENHOR") é destaque da edição, e não o jeito de escrever.
    return forms.find((form) => form === form.toLowerCase()) ?? forms.find((form) => form !== form.toUpperCase()) ?? forms[0] ?? words[id];
  }

  return { add, find, compare, correctWord, has: (version) => parts.some((part) => part.version === version), get size() { return total; } };
}

/** Palavras de quem pede como numa conversa, antes do que procura: "qual é o versículo que fala sobre casamento". */
const ASKING = new Set(('qual quais e o a os as um uma onde esta estao fica em no na que quero queria procuro procurar achar me mostre mostra cade tem existe algum alguma '
  + 'aquele aquela versiculo versiculos passagem passagens texto trecho parte biblia da do de fala falam falando diz dizem dizia conta escrito sobre para pra assim').split(' '));
/** Sem uma destas, o começo é da frase, e não do pedido: "onde está o teu tesouro". */
const ASKED_FOR = /^(?:versiculos?|passage(?:m|ns)|trecho|texto|biblia|escrito|fala[mr]?|diz(?:em)?)$/;

/**
 * Só o que a pessoa procura: "onde está escrito que Deus é amor" vira "Deus é amor".
 * @param {string} query O que ela digitou.
 * @returns {string} O assunto, ou a busca inteira quando não há pedido na frente.
 */
export function searchSubject(query) {
  const typed = String(query ?? '').trim().split(/\s+/);
  const plain = typed.map((word) => plainText(word).replace(/[^a-z0-9]/g, ''));
  let from = 0;
  while (from < plain.length && ASKING.has(plain[from])) from += 1;
  const asked = plain.slice(0, from).some((word) => ASKED_FOR.test(word));
  // O artigo é da frase procurada ("o amor é paciente"), menos quando sobra uma palavra só ("o divórcio").
  if (plain.length - from > 1 && /^(?:o|a|os|as|um|uma)$/.test(plain[from - 1])) from -= 1;
  return asked && from < typed.length ? typed.slice(from).join(' ').replace(/[?!.]+$/, '') : String(query ?? '').trim();
}
