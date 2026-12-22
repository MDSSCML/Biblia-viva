// Marca-texto: a conferência das marcações de um backup fica no módulo delas.
import { validateHighlights } from './highlights.mjs';
// Ofensiva, capítulos lidos e preferências também vão no backup (e na troca de aparelho).
import { isKnownVersion, versionOf } from './bible-versions.mjs';
import { normalizePreferences } from './preferences.mjs';
import { normalizeReadingLog } from './reading-log.mjs';
import { normalizeStreak } from './streak.mjs';

/**
 * Normaliza texto para que buscas não dependam de acentos, caixa ou espaços.
 * @param {string} text Texto original.
 * @returns {string} Texto em minúsculas, sem diacríticos e com espaços uniformes.
 */
export function normalizeText(text) {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export const dailyVerseReferences = [
  { bookId: 'PSA', bookName: 'Salmos', chapter: 23, number: 1 },
  { bookId: 'JHN', bookName: 'João', chapter: 3, number: 16 },
  { bookId: 'PRO', bookName: 'Provérbios', chapter: 3, number: 5 },
  { bookId: 'PHP', bookName: 'Filipenses', chapter: 4, number: 13 },
  { bookId: 'JOS', bookName: 'Josué', chapter: 1, number: 9 },
  { bookId: 'PSA', bookName: 'Salmos', chapter: 46, number: 1 },
  { bookId: 'ISA', bookName: 'Isaías', chapter: 41, number: 10 },
  { bookId: 'MAT', bookName: 'Mateus', chapter: 11, number: 28 },
  { bookId: 'ROM', bookName: 'Romanos', chapter: 8, number: 28 },
  { bookId: 'PSA', bookName: 'Salmos', chapter: 121, number: 1 },
  { bookId: '1CO', bookName: '1 Coríntios', chapter: 13, number: 4 },
  { bookId: 'ROM', bookName: 'Romanos', chapter: 15, number: 13 },
];

/**
 * Seleciona uma passagem estável para cada data civil local.
 * @param {Array<object>} verses Passagens disponíveis para a seleção.
 * @param {Date} date Instante usado para obter a data local.
 * @returns {object} Passagem correspondente ao dia.
 */
export function selectDailyVerse(verses, date) {
  if (!Array.isArray(verses) || verses.length === 0) {
    throw new TypeError('Não há versículos disponíveis para a seleção diária.');
  }
  if (!(date instanceof Date) || !Number.isFinite(date.getTime())) {
    throw new TypeError('A data do versículo diário é inválida.');
  }
  const civilDate = new Date(0);
  civilDate.setUTCHours(0, 0, 0, 0);
  civilDate.setUTCFullYear(date.getFullYear(), date.getMonth(), date.getDate());
  const ordinal = Math.floor(civilDate.getTime() / 86400000);
  return verses[((ordinal % verses.length) + verses.length) % verses.length];
}

const DAILY_VERSION = 1;

function dailyKey(verse) {
  return `${verse.bookId}.${verse.chapter}.${verse.number}`;
}

// Detecta alterações acidentais sem guardar o texto completo do corpus.
function dailyChecksum(value) {
  let hash = 2166136261;
  for (const character of value) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  }
  return (hash >>> 0).toString(16);
}

function dailyDate(date) {
  if (!(date instanceof Date) || !Number.isFinite(date.getTime())) {
    throw new Error('Data local inválida para o versículo diário.');
  }
  const year = date.getFullYear();
  if (year < 1 || year > 9999) {
    throw new Error('Data local inválida para o versículo diário.');
  }
  return `${String(year).padStart(4, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/**
 * Prepara índices compactos e estáveis para as referências do corpus completo.
 * @param {Array<object>} verses Versículos disponíveis localmente.
 * @returns {object} Índice para seleção e validação.
 */
export function prepareDailyCorpus(verses) {
  if (!Array.isArray(verses) || verses.length === 0) {
    throw new Error('Corpus diário vazio.');
  }
  const byKey = new Map();
  for (const verse of verses) {
    if (!verse || !/^[A-Z0-9]+$/.test(verse.bookId)
        || !Number.isInteger(verse.chapter) || verse.chapter < 1
        || !Number.isInteger(verse.number) || verse.number < 1
        || typeof verse.text !== 'string' || !verse.text.trim()
        || typeof verse.bookName !== 'string' || !verse.bookName.trim()) {
      throw new Error('Referência inválida no corpus diário.');
    }
    const key = dailyKey(verse);
    if (byKey.has(key)) {
      throw new Error(`Referência duplicada no corpus diário: ${key}.`);
    }
    byKey.set(key, verse);
  }
  const keys = [...byKey.keys()].sort();
  const indexes = new Map(keys.map((key, index) => [key, index]));
  const legacy = dailyVerseReferences.map((verse) => indexes.get(dailyKey(verse)));
  if (legacy.some((index) => index === undefined) || new Set(legacy).size !== legacy.length) {
    throw new Error('O corpus não contém todas as referências diárias anteriores.');
  }
  return { keys, indexes, legacy, byKey, fingerprint: dailyChecksum(JSON.stringify(keys)) };
}

function sealDailyState(state) {
  const { version, fingerprint, day, index, order, exhausted } = state;
  const payload = { version, fingerprint, day, index, order, exhausted };
  return { ...payload, checksum: dailyChecksum(JSON.stringify(payload)) };
}

function validateDailyState(state, corpus) {
  if (!state || typeof state !== 'object' || Array.isArray(state)
      || Object.keys(state).sort().join(',') !== 'checksum,day,exhausted,fingerprint,index,order,version'
      || state.version !== DAILY_VERSION || state.fingerprint !== corpus.fingerprint
      || typeof state.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(state.day)
      || !Number.isInteger(state.index) || !Array.isArray(state.order) || typeof state.exhausted !== 'boolean'
      || state.order.length !== corpus.keys.length - corpus.legacy.length + 1
      || state.index < 0 || state.index >= state.order.length
      || (state.exhausted && state.index !== state.order.length - 1)
      || state.checksum !== sealDailyState(state).checksum) {
    throw new Error('Estado diário incompatível ou corrompido.');
  }
  const [year, month, day] = state.day.split('-').map(Number);
  const parsedDate = new Date(0);
  parsedDate.setUTCFullYear(year, month - 1, day);
  if (year < 1 || parsedDate.getUTCFullYear() !== year || parsedDate.getUTCMonth() !== month - 1 || parsedDate.getUTCDate() !== day) {
    throw new Error('Data inválida no estado diário.');
  }
  const legacy = new Set(corpus.legacy);
  const seen = new Set();
  for (let i = 0; i < state.order.length; i += 1) {
    const value = state.order[i];
    if (!Number.isInteger(value) || value < 0 || value >= corpus.keys.length
        || seen.has(value) || (i === 0 ? !legacy.has(value) : legacy.has(value))) {
      throw new Error('Ordem diária incompatível ou corrompida.');
    }
    seen.add(value);
  }
}

/**
 * Lê e atualiza o ciclo diário em uma seção exclusiva entre abas.
 * @param {Storage} storage Armazenamento local acessível.
 * @param {string} key Chave exclusiva deste recurso.
 * @param {object} corpus Índice preparado do corpus.
 * @param {Date} date Data civil local.
 * @param {Function} random Fonte de números em [0, 1).
 * @returns {{verse: object|null, exhausted: boolean}} Resultado persistido.
 */
export function advanceDailyVerse(storage, key, corpus, date, random = Math.random) {
  const today = dailyDate(date);
  const raw = storage.getItem(key);
  let saved;
  if (raw === null) {
    const oldVerse = selectDailyVerse(dailyVerseReferences, date);
    const first = corpus.indexes.get(dailyKey(oldVerse));
    const legacy = new Set(corpus.legacy);
    const order = corpus.keys.map((_, index) => index).filter((index) => !legacy.has(index));
    for (let i = order.length - 1; i > 0; i -= 1) {
      const sample = random();
      if (!Number.isFinite(sample) || sample < 0 || sample >= 1) {
        throw new Error('Fonte aleatória inválida.');
      }
      const j = Math.floor(sample * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    saved = sealDailyState({ version: DAILY_VERSION, fingerprint: corpus.fingerprint, day: today, index: 0, order: [first, ...order], exhausted: false });
  } else {
    try {
      saved = JSON.parse(raw);
      validateDailyState(saved, corpus);
    } catch (error) {
      throw new Error('Estado diário incompatível ou corrompido.', { cause: error });
    }
    if (today < saved.day) {
      throw new Error('A data local retrocedeu. Corrija o relógio para continuar sem repetição.');
    }
    if (today > saved.day) {
      const exhausted = saved.exhausted || saved.index === saved.order.length - 1;
      saved = sealDailyState({ ...saved, day: today, index: exhausted ? saved.index : saved.index + 1, exhausted });
    } else {
      return { verse: saved.exhausted ? null : corpus.byKey.get(corpus.keys[saved.order[saved.index]]), exhausted: saved.exhausted };
    }
  }
  // Só exibe a passagem após confirmar que o armazenamento aceitou a gravação.
  const serialized = JSON.stringify(saved);
  storage.setItem(key, serialized);
  if (storage.getItem(key) !== serialized) {
    throw new Error('Não foi possível confirmar o armazenamento diário.');
  }
  return { verse: saved.exhausted ? null : corpus.byKey.get(corpus.keys[saved.order[saved.index]]), exhausted: saved.exhausted };
}

/**
 * Serializa leitura e gravação do ciclo entre abas da mesma origem.
 * @returns {Promise<{result: object, now: Date}>} Resultado e instante obtido dentro do bloqueio.
 */
export async function advanceDailyVerseWithLock(locks, getStorage, key, corpus, clock = () => new Date()) {
  if (!locks || typeof locks.request !== 'function') {
    throw new Error('O navegador não oferece proteção entre abas (Web Locks).');
  }
  return locks.request(key, () => {
    const now = clock();
    return { result: advanceDailyVerse(getStorage(), key, corpus, now), now };
  });
}

export const bibleTopics = [
  { id: 'amor', label: 'Amor', terms: ['amor', 'amar', 'ama', 'amou', 'amado', 'amados'] },
  { id: 'forca', label: 'Força', terms: ['força', 'forte', 'fortaleza', 'fortalecer', 'fortalece', 'poder'] },
  { id: 'cura', label: 'Cura', terms: ['cura', 'curar', 'curou', 'curado', 'sarar', 'sarou', 'saúde'] },
  { id: 'ansiedade', label: 'Ansiedade', terms: ['ansiedade', 'ansioso', 'ansiosa', 'ansiosos', 'ansiosas', 'preocupação', 'preocupações', 'preocupado', 'preocupados', 'preocupada', 'preocupadas', 'inquietação', 'inquieto'] },
  { id: 'tempos-dificeis', label: 'Tempos difíceis', terms: ['tribulação', 'aflição', 'angústia', 'sofrimento', 'provação', 'adversidade', 'dificuldade'] },
  { id: 'raiva', label: 'Raiva', terms: ['raiva', 'raivoso', 'raivosa', 'raivosos', 'raivosas', 'ira', 'irar', 'irado', 'irada', 'irados', 'iradas', 'irem se', 'irai vos', 'furor', 'fúria', 'furioso', 'furiosa', 'furiosos', 'furiosas', 'cólera', 'irritação', 'irritado', 'irritada', 'irritados', 'irritadas', 'zangado', 'zangada', 'zangados', 'zangadas', 'indignação', 'indignado', 'indignada', 'indignados', 'indignadas'], distinguishAccents: true },
  { id: 'vida', label: 'Vida', terms: ['vida', 'viver', 'vive', 'vivo', 'viva', 'vivem', 'vivendo'] },
  { id: 'fe', label: 'Fé', terms: ['fé', 'crer', 'creu', 'crê', 'creia', 'confiança', 'confiar', 'confia'] },
  { id: 'jesus', label: 'Jesus', terms: ['Jesus', 'Cristo', 'Messias', 'Salvador'] },
  { id: 'deus', label: 'Deus', terms: ['Deus', 'Senhor', 'Altíssimo', 'Criador'] },
  { id: 'a-biblia', label: 'A Bíblia', terms: ['Escritura', 'Escrituras', 'Palavra de Deus', 'Palavra do Senhor', 'Lei do Senhor'] },
  { id: 'dez-mandamentos', label: 'Os Dez Mandamentos', terms: ['outros deuses', 'imagem alguma', 'ídolo', 'prostrará diante deles', 'mau uso do nome', 'sábado', 'trabalhará seis dias', 'não matarás', 'você não matará', 'não adulterarás', 'não cometerá adultério', 'não furtarás', 'não furtará', 'dará falso testemunho', 'não cobiçarás', 'não cobiçará a casa', 'honre o seu pai'] },
  { id: 'amando-a-deus', label: 'Amando a Deus', terms: ['amarás o Senhor', 'amarás ao Senhor', 'amará o Senhor', 'ama o Senhor', 'ame o Senhor', 'ame ao Senhor', 'amar a Deus', 'amor a Deus', 'guardar os meus mandamentos'] },
  { id: 'amizade', label: 'Amizade', terms: ['amigo', 'amiga', 'amizade', 'companheiro', 'companheira'] },
  { id: 'morte', label: 'Morte', terms: ['morte', 'morrer', 'morreu', 'morto', 'mortos', 'sepultura'] },
  { id: 'familia', label: 'Família', terms: ['família', 'pai', 'mãe', 'filho', 'filha', 'filhos', 'irmão', 'irmã'] },
  { id: 'casamento', label: 'Casamento', terms: ['casamento', 'casar', 'casou', 'marido', 'esposa', 'esposo', 'uma só carne', 'noivo', 'noiva'] },
];

/* ---------- Busca por palavra inteira ---------- */

/** Acentos e til (marcas que a normalização NFD separa da letra). */
const DIACRITICS = /[\u0300-\u036f]/g;

/**
 * Tira os acentos de uma palavra já em minúsculas ("coração" → "coracao").
 * @param {string} word Palavra.
 * @returns {string} Palavra sem acentos.
 */
function stripAccents(word) {
  return word.normalize('NFD').replace(DIACRITICS, '');
}

/**
 * Separa um texto em palavras minúsculas, com os acentos (o hífen e a pontuação separam).
 * @param {string} text Texto.
 * @param {boolean} [keepStar] Mantém o "*" do fim das palavras da busca.
 * @returns {string[]} Palavras.
 */
function splitWords(text, keepStar = false) {
  // Letras do português (latim com acentos) e números. É a mesma divisão de \p{L}\p{N} no texto
  // da BPM (conferido), e três vezes mais rápida no celular.
  const separator = keepStar ? /[^0-9a-zà-öø-ÿ*]+/ : /[^0-9a-zà-öø-ÿ]+/;
  return String(text ?? '').toLowerCase().normalize('NFC').split(separator).filter(Boolean);
}

/**
 * Plurais que as regras abaixo errariam, conferidos no texto da BPM: "mão" daria "mães", "pão"
 * daria "pões", "mal" daria "mais", "fez" daria "fezes" e "el" (de nomes como El-Betel) daria "eis".
 */
const IRREGULAR_PLURALS = new Map([
  ['mão', ['mãos']], ['mao', ['maos']], ['pão', ['pães']], ['pao', ['paes']],
  ['mal', ['males']], ['fez', []], ['el', []],
]);

/**
 * Formas que uma palavra da busca aceita: ela mesma e o plural, pelas regras comuns do português.
 * Funciona com ou sem acentos e põe o acento que o plural ganha (fiel → fiéis, juiz → juízes).
 * Palavra terminada em "s" não ganha plural: "Deus" não puxa "deuses".
 * Exemplos: amor → amores; céu → céus; homem → homens; coração → corações; fiel → fiéis.
 * @param {string} word Palavra em minúsculas (com ou sem acentos).
 * @returns {string[]} Formas aceitas, sem repetição.
 */
export function wordForms(word) {
  if (IRREGULAR_PLURALS.has(word)) return [word, ...IRREGULAR_PLURALS.get(word)];
  const forms = [word];
  if (word.length < 2 || /s$/.test(word) || /^\d+$/.test(word)) return forms;
  const accented = stripAccents(word) !== word;
  if (/[ãa]o$/.test(word)) {
    // coração → corações, capitão → capitães, irmão → irmãos.
    const stem = word.slice(0, -2);
    const a = word.at(-2);
    forms.push(`${stem}${a === 'ã' ? 'õ' : 'o'}es`, `${stem}${a}es`, `${word}s`);
  } else if (/m$/.test(word)) {
    // homem → homens, jardim → jardins.
    forms.push(`${word.slice(0, -1)}ns`);
  } else if (/[eo]l$/.test(word)) {
    // fiel → fiéis, sol → sóis; com acento antes, o plural não ganha outro: agradável → agradáveis.
    const vowel = word.at(-2);
    const marked = accented ? vowel : (vowel === 'e' ? 'é' : 'ó');
    forms.push(`${word.slice(0, -2)}${marked}is`);
  } else if (/[au]l$/.test(word)) {
    // animal → animais, azul → azuis.
    forms.push(`${word.slice(0, -1)}is`);
  } else if (/[aeiou]iz$/.test(word)) {
    // juiz → juízes, raiz → raízes (o i ganha acento).
    forms.push(`${word.slice(0, -2)}${accented ? 'i' : 'í'}zes`);
  } else if (/[rz]$/.test(word)) {
    // amor → amores, luz → luzes, mulher → mulheres.
    forms.push(`${word}es`);
  } else if (/[aeiouáéíóúâêôãõ]$/.test(word)) {
    // pecado → pecados, céu → céus, rei → reis.
    forms.push(`${word}s`);
  }
  return [...new Set(forms)];
}

/**
 * Monta antes, sem pressa, o que a primeira busca precisaria montar (a lista de palavras do texto).
 * @param {Array<object>} books Livros do corpus.
 * @returns {void}
 */
export function prepareBibleSearch(books) {
  if (Array.isArray(books)) vocabularyOf(books);
}

/** Palavras de cada lista de versículos (com acentos), guardadas para não refazer a cada busca. */
const vocabularies = new WeakMap();

/**
 * Todas as palavras de um corpus, com acentos, para saber se uma palavra digitada sem acento
 * existe assim no texto ("ira") ou só com acento ("céu" digitado "ceu").
 * @param {Array<object>} books Livros do corpus (ou uma lista de versículos).
 * @returns {Set<string>} Palavras.
 */
function vocabularyOf(books) {
  if (!vocabularies.has(books)) {
    // Junta todo o texto e separa uma vez só: bem mais rápido que versículo por versículo.
    const texts = [];
    for (const item of books) {
      if (Array.isArray(item?.chapters)) {
        for (const chapter of item.chapters) for (const verse of chapter?.verses ?? []) texts.push(verse?.text ?? '');
      } else {
        texts.push(item?.text ?? '');
      }
    }
    vocabularies.set(books, new Set(splitWords(texts.join(' '))));
  }
  return vocabularies.get(books);
}

/**
 * Lê o que a pessoa digitou para a busca por palavra. Cada palavra vale inteira, com o plural:
 * "amor" acha "amor" e "amores", mas não "amorreus" nem "clamor".
 * - Acentos: palavra digitada com acento vale só com aquele acento ("irá"). Sem acento, vale do
 *   jeito que foi escrita, se ela existe assim no texto ("ira" não acha "irá"); se só existe com
 *   acento, acha a forma acentuada ("ceu" acha "céu").
 * - "*" no fim vale para as palavras que começam com ela ("amar*" acha "amarás", "amaram").
 * - Caixa, pontuação, aspas e hífen não contam.
 * @param {string} query Texto digitado.
 * @param {Set<string>} [vocabulary] Palavras do texto (sem ela, palavra sem acento acha as acentuadas).
 * @returns {{words: Array<{text: string, prefix: boolean, exact: boolean}>, test: (text: string) => boolean}|null}
 *   Palavras lidas e a regra para um versículo, ou null quando não sobra palavra.
 */
export function parseWordQuery(query, vocabulary = new Set()) {
  const words = splitWords(query, true)
    .map((token) => ({ text: token.replace(/\*/g, ''), prefix: /\*$/.test(token) }))
    .filter((word) => word.text);
  if (!words.length) return null;
  // Pedaço que toda forma aceita contém (sem acento): descarta na hora o versículo que não o tem,
  // antes de separar as palavras, que é a parte cara da busca.
  const hints = [];
  const rules = words.map((word) => {
    if (word.prefix) {
      const stem = stripAccents(word.text);
      word.exact = false;
      hints.push(stem);
      return (accentedWord, plainWord) => plainWord.startsWith(stem);
    }
    word.exact = stripAccents(word.text) !== word.text || vocabulary.has(word.text);
    const plainForms = wordForms(stripAccents(word.text)).map(stripAccents);
    hints.push(plainForms.reduce((common, form) => {
      let size = 0;
      while (size < common.length && common[size] === form[size]) size += 1;
      return common.slice(0, size);
    }));
    if (word.exact) {
      const forms = new Set(wordForms(word.text));
      return (accentedWord) => forms.has(accentedWord);
    }
    const forms = new Set(plainForms);
    return (accentedWord, plainWord) => forms.has(plainWord);
  });
  /**
   * @param {string} text Texto do versículo.
   * @param {string} [normalized] O mesmo texto já sem acentos e em minúsculas (normalizeText), se houver.
   * @returns {boolean} true quando as palavras aparecem juntas e na ordem.
   */
  const test = (text, normalized = normalizeText(text)) => {
    if (!hints.every((hint) => normalized.includes(hint))) return false;
    const accented = splitWords(text);
    const plain = accented.map(stripAccents);
    // As palavras precisam aparecer juntas e na ordem (expressões como "amor de Deus").
    for (let start = 0; start + rules.length <= accented.length; start += 1) {
      if (rules.every((rule, offset) => rule(accented[start + offset], plain[start + offset]))) return true;
    }
    return false;
  };
  return { words, test };
}

/* ---------- Nomes dos livros na busca por referência ---------- */

/**
 * Abreviações comuns no Brasil (as das Bíblias de estudo) e outros nomes dos livros, sem acentos.
 * "Jo" é João; Jó, com acento, é achado pelo nome (veja findBookByName).
 */
const BOOK_SHORT_NAMES = new Map(Object.entries({
  gn: 'GEN', ex: 'EXO', lv: 'LEV', nm: 'NUM', dt: 'DEU', js: 'JOS', jz: 'JDG', rt: 'RUT',
  '1 sm': '1SA', '2 sm': '2SA', '1 rs': '1KI', '2 rs': '2KI', '1 cr': '1CH', '2 cr': '2CH',
  ed: 'EZR', ne: 'NEH', et: 'EST', sl: 'PSA', pv: 'PRO', ec: 'ECC', ct: 'SNG', is: 'ISA',
  jr: 'JER', lm: 'LAM', ez: 'EZK', dn: 'DAN', os: 'HOS', jl: 'JOL', am: 'AMO', ob: 'OBA',
  jn: 'JON', mq: 'MIC', na: 'NAM', hc: 'HAB', sf: 'ZEP', ag: 'HAG', zc: 'ZEC', ml: 'MAL',
  mt: 'MAT', mc: 'MRK', lc: 'LUK', jo: 'JHN', at: 'ACT', rm: 'ROM', '1 co': '1CO', '2 co': '2CO',
  gl: 'GAL', ef: 'EPH', fp: 'PHP', cl: 'COL', '1 ts': '1TH', '2 ts': '2TH', '1 tm': '1TI',
  '2 tm': '2TI', tt: 'TIT', fm: 'PHM', hb: 'HEB', tg: 'JAS', '1 pe': '1PE', '2 pe': '2PE',
  '1 jo': '1JN', '2 jo': '2JN', '3 jo': '3JN', jd: 'JUD', ap: 'REV',
  // Nomes que mudam de uma tradução para outra, ou no singular.
  salmo: 'PSA', cantares: 'SNG', 'cantares de salomao': 'SNG', 'cantico dos canticos': 'SNG',
  canticos: 'SNG', atos: 'ACT', 'atos dos apostolos': 'ACT', filemon: 'PHM', 'apocalipse de joao': 'REV',
}));

/**
 * Deixa o nome de um livro comparável: minúsculo, "1ª", "I" e "1Coríntios" viram "1 coríntios",
 * ponto final e espaços repetidos saem. Mantém os acentos (para separar "Jó" de "Jo").
 * @param {string} name Nome escrito.
 * @returns {string} Nome arrumado.
 */
function bookKey(name) {
  return String(name ?? '').toLowerCase().normalize('NFC')
    .replace(/\.+$/, '')
    .replace(/^(iii|ii|i)\s+(?=\p{L})/u, (roman) => `${roman.trim().length} `)
    .replace(/^([1-3])\s*[ªº°]?\s*(?=\p{L})/u, '$1 ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Acha o livro pelo nome do jeito que a pessoa costuma escrever: o nome da lista ("1 Coríntios"),
 * sem acentos ("joao"), sem espaço ("1Coríntios"), com ordinal ou romano ("1ª", "I Coríntios"),
 * pela abreviação ("Sl", "Jo", "1Co"), por outro nome ("Salmo", "Cântico dos Cânticos") ou pelo
 * começo do nome, com 3 letras ou mais, quando só um livro começa assim ("Gên", "Apoc").
 * @param {string} name Nome escrito.
 * @param {Array<{id: string, name: string}>} books Livros do app.
 * @returns {string|null} Código do livro, ou null.
 */
export function findBookByName(name, books) {
  const list = Array.isArray(books) ? books.filter((book) => book && typeof book.id === 'string' && typeof book.name === 'string') : [];
  const key = bookKey(name);
  if (!key || !list.length) return null;
  const plain = stripAccents(key);
  const has = (id) => list.some((book) => book.id === id);
  // 1. O nome como está, com acentos: "Jó" é Jó, "João" é João.
  const exact = list.find((book) => bookKey(book.name) === key);
  if (exact) return exact.id;
  // 2. Abreviação ou outro nome ("jo" é João, mesmo que "Jó" sem acento também seja "jo").
  const short = BOOK_SHORT_NAMES.get(plain);
  if (short && has(short)) return short;
  // 3. O nome sem acentos ("genesis", "1 corintios").
  const loose = list.find((book) => stripAccents(bookKey(book.name)) === plain);
  if (loose) return loose.id;
  // 4. O começo do nome, se só um livro começa assim e há pelo menos 3 letras.
  if (plain.replace(/[^a-z]/g, '').length >= 3) {
    const starts = list.filter((book) => stripAccents(bookKey(book.name)).startsWith(plain));
    if (starts.length === 1) return starts[0].id;
  }
  return null;
}

/**
 * Filtra os versos do capítulo atual por texto ou número do versículo.
 * @param {Array<{number: number, text: string}>} verses Versos carregados.
 * @param {string} query Texto digitado na busca.
 * @returns {Array<{number: number, text: string}>} Versos que correspondem à busca.
 */
export function searchChapter(verses, query) {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery || !Array.isArray(verses)) {
    return [];
  }

  if (/^\d+$/.test(normalizedQuery)) {
    return verses.filter((verse) => String(verse.number) === normalizedQuery);
  }

  // Palavra inteira, como na busca em toda a Bíblia ("amor" não acha "amorreus").
  const parsed = parseWordQuery(query, vocabularyOf(verses));
  return parsed ? verses.filter((verse) => parsed.test(verse.text)) : [];
}

/**
 * Busca palavras inteiras (e o plural) em todos os livros de um corpus local, com referências completas.
 * Uma palavra terminada em "*" vale para todas as que começam com ela (veja parseWordQuery).
 * @param {Array<{id: string, name: string, chapters: Array<{chapter: number, verses: Array<{number: number, text: string}>}>}>} books Livros disponíveis na tradução.
 * @param {string} query Texto procurado.
 * @param {{offset?: number, limit?: number}} options Janela de resultados.
 * @returns {{total: number, results: Array<object>}} Contagem total e página de resultados.
 */
export function searchBible(books, query, { offset = 0, limit = 50 } = {}) {
  // Palavra inteira (e o plural), sem caixa nem pontuação, com a regra de acentos de parseWordQuery.
  // Antes era pedaço de palavra: "amor" achava "amorreus" e "clamor", "fé" achava "fez" e
  // "profeta", "Deus" achava "judeus".
  if (!Array.isArray(books)) {
    return { total: 0, results: [] };
  }
  const parsed = parseWordQuery(query, vocabularyOf(books));
  if (!parsed) {
    return { total: 0, results: [] };
  }
  const matches = collectBibleMatches(books, [], (text, terms, originalText) => parsed.test(originalText, text));
  return paginateBibleMatches(matches, { offset, limit });
}

/**
 * Busca versos que contenham qualquer termo, sem repetir correspondências do mesmo verso.
 * @param {Array<{id: string, name: string, chapters: Array<{chapter: number, verses: Array<{number: number, text: string}>}>}>} books Livros disponíveis na tradução.
 * @param {string[]} terms Palavras ou expressões relacionadas.
 * @param {{offset?: number, limit?: number, distinguishAccents?: boolean}} options Janela e distinção de acentos.
 * @returns {{total: number, results: Array<object>}} Contagem sem duplicatas e página de resultados.
 */
export function searchBibleByTerms(books, terms, { offset = 0, limit = 50, distinguishAccents = false } = {}) {
  if (!Array.isArray(terms) || terms.some((term) => typeof term !== 'string')) {
    throw new TypeError('Os termos da busca precisam ser uma lista de textos.');
  }
  const normalizeTerm = distinguishAccents
    ? (text) => text.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim()
    : normalizeText;
  const normalizedTerms = [...new Set(terms.map(normalizeTerm).filter(Boolean))];
  if (normalizedTerms.length === 0 || !Array.isArray(books)) {
    return { total: 0, results: [] };
  }
  const nonWordCharacters = distinguishAccents ? /[^\p{L}\p{N}]+/gu : /[^a-z0-9]+/g;
  const matches = collectBibleMatches(books, normalizedTerms, (text, terms, originalText) => {
    const searchText = distinguishAccents ? normalizeTerm(originalText) : text;
    const words = ` ${searchText.replace(nonWordCharacters, ' ').trim()} `;
    return terms.some((term) => {
      const phrase = term.replace(nonWordCharacters, ' ').trim();
      return phrase && words.includes(` ${phrase} `);
    });
  });
  return paginateBibleMatches(matches, { offset, limit });
}

/**
 * Coleta cada verso uma vez, mesmo quando ele corresponde a mais de um termo.
 * @param {Array<object>} books Corpus em ordem canônica.
 * @param {string[]} terms Termos normalizados.
 * @param {(text: string, terms: string[], originalText: string) => boolean} matchTerms Regra de correspondência escolhida pela busca.
 * @returns {Array<object>} Versos que correspondem à busca.
 */
function collectBibleMatches(books, terms, matchTerms) {
  const matches = [];
  for (const book of books) {
    if (!book || typeof book.id !== 'string' || typeof book.name !== 'string' || !Array.isArray(book.chapters)) {
      continue;
    }
    for (const chapter of book.chapters) {
      if (!chapter || !Array.isArray(chapter.verses)) {
        continue;
      }
      for (const verse of chapter.verses) {
        const normalizedVerse = verse ? normalizeText(verse.text) : '';
        if (normalizedVerse && matchTerms(normalizedVerse, terms, verse.text)) {
          matches.push({
            bookId: book.id,
            bookName: book.name,
            chapter: Number(chapter.chapter),
            number: Number(verse.number),
            text: verse.text,
          });
        }
      }
    }
  }
  return matches;
}

/**
 * Aplica offset e limite sem alterar a contagem total das correspondências.
 * @param {Array<object>} matches Versos na ordem canônica.
 * @param {{offset?: number, limit?: number}} options Janela de resultados.
 * @returns {{total: number, results: Array<object>}} Total e página selecionada.
 */
function paginateBibleMatches(matches, { offset = 0, limit = 50 } = {}) {
  // A interface pede páginas pequenas para não criar centenas de nós DOM de uma vez.
  const safeOffset = Number.isFinite(offset) ? Math.max(0, Math.floor(offset)) : 0;
  const safeLimit = Number.isFinite(limit) ? Math.max(0, Math.floor(limit)) : 50;
  return { total: matches.length, results: matches.slice(safeOffset, safeOffset + safeLimit) };
}

/**
 * Formata o instante local associado ao compartilhamento diário.
 * @param {Date|undefined} date Instante de abertura do compartilhamento.
 * @returns {string|null} Data e hora locais, ou null para versículos comuns.
 */
export function formatDailyShareTime(date) {
  if (date === undefined) {
    return null;
  }
  if (!(date instanceof Date) || !Number.isFinite(date.getTime())) {
    throw new TypeError('A data do compartilhamento é inválida.');
  }
  const twoDigits = (value) => String(value).padStart(2, '0');
  return `${twoDigits(date.getDate())}/${twoDigits(date.getMonth() + 1)}/${date.getFullYear()} às ${twoDigits(date.getHours())}:${twoDigits(date.getMinutes())}`;
}

/**
 * Devolve a parte dos versículos da referência: "16" para um versículo ou "6-7" para um trecho.
 * O trecho só é usado quando `endNumber` é um inteiro maior que `number`.
 * @param {{number: number, endNumber?: number}} verse Versículo ou trecho.
 * @returns {string} Número(s) do versículo.
 */
export function formatVerseNumbers(verse) {
  return Number.isInteger(verse.endNumber) && verse.endNumber > verse.number
    ? `${verse.number}-${verse.endNumber}`
    : String(verse.number);
}

/**
 * Formata um versículo completo (ou um trecho curto, com `endNumber`) para compartilhar fora do aplicativo.
 * A última linha é o nome da versão (com a licença, quando ela pede): a BPM quando `version` não vem.
 * @param {{bookName: string, chapter: number, number: number, endNumber?: number, text: string, dailySharedAt?: Date, version?: string}} verse Dados do versículo.
 * @returns {string} Referência, texto e nome da tradução.
 */
export function formatVerseForSharing(verse) {
  if (!verse || typeof verse.bookName !== 'string' || !verse.bookName.trim()
      || !Number.isInteger(verse.chapter) || verse.chapter < 1
      || !Number.isInteger(verse.number) || verse.number < 1
      // endNumber é opcional, mas quando vier precisa fechar um trecho válido (ex.: 6-7).
      || (verse.endNumber !== undefined
        && (!Number.isInteger(verse.endNumber) || verse.endNumber <= verse.number))
      || typeof verse.text !== 'string' || !verse.text.trim()) {
    throw new TypeError('Os dados do versículo não são válidos para compartilhamento.');
  }

  const dailyTime = formatDailyShareTime(verse.dailySharedAt);
  const heading = dailyTime ? `Versículo do dia\n${dailyTime}\n\n` : '';
  return `${heading}${verse.bookName.trim()} ${verse.chapter}:${formatVerseNumbers(verse)}\n${verse.text.trim()}\n\n${versionOf(verse.version).compartilhar}`;
}

/**
 * Usa o compartilhamento nativo, a cópia para a área de transferência ou informa que só há texto manual.
 * @param {string} text Texto formatado para compartilhar.
 * @param {{share?: (text: string) => Promise<void>, copy?: (text: string) => Promise<void>}} actions Ações da plataforma.
 * @returns {Promise<'shared'|'copied'|'manual'>} Caminho usado para compartilhar.
 */
export async function shareVerseText(text, { share, copy } = {}) {
  return shareVerseContent(text, null, { share, copy });
}

/**
 * Prioriza enviar o cartão PNG e usa texto como alternativa em plataformas sem anexos.
 * @param {string} text Texto formatado do versículo.
 * @param {Blob|File|null} image Imagem pronta para compartilhamento, se houver.
 * @param {{shareImage?: (image: Blob|File) => Promise<void>, share?: (text: string) => Promise<void>, copy?: (text: string) => Promise<void>}} actions Ações disponíveis na plataforma.
 * @returns {Promise<'image-shared'|'shared'|'copied'|'manual'>} Caminho usado para compartilhar.
 */
export async function shareVerseContent(text, image, { shareImage, share, copy } = {}) {
  if (typeof text !== 'string' || !text.trim()) {
    throw new TypeError('O texto do versículo está vazio.');
  }
  if (image !== null && image !== undefined && typeof image !== 'object') {
    throw new TypeError('A imagem do versículo não é válida.');
  }
  if (shareImage !== undefined && typeof shareImage !== 'function') {
    throw new TypeError('A ação de compartilhamento de imagem não é válida.');
  }
  if (share !== undefined && typeof share !== 'function') {
    throw new TypeError('A ação de compartilhamento não é válida.');
  }
  if (copy !== undefined && typeof copy !== 'function') {
    throw new TypeError('A ação de cópia não é válida.');
  }

  if (image && shareImage) {
    await shareImage(image);
    return 'image-shared';
  }
  if (share) {
    await share(text);
    return 'shared';
  }
  if (copy) {
    await copy(text);
    return 'copied';
  }
  return 'manual';
}

/**
 * Valida e normaliza os dados de um backup, sem alterar o armazenamento.
 * @param {unknown} value Conteúdo JSON importado.
 * @param {string[]|null} availableBookIds Livros conhecidos, quando já carregados.
 * @returns {{favorites: Array<object>, notes: Record<string, string>, completedDays: number[], position: {bookId: string, chapter: number}|null, highlights?: Record<string, object>, streak?: object, readingLog?: object, preferences?: object}}
 *   highlights, streak, readingLog e preferences só vêm quando o backup tem (backups antigos não têm;
 *   quem importa mantém o que já existe no aparelho).
 */
export function validateBackup(value, availableBookIds = null) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || value.version !== 1) {
    throw new TypeError('O arquivo não é um backup Bíblia Viva compatível.');
  }
  if (typeof value.exportedAt !== 'string' || !Number.isFinite(Date.parse(value.exportedAt))) {
    throw new TypeError('O backup não contém uma data de exportação válida.');
  }

  const { favorites, notes, completedDays, position } = value;
  if (!Array.isArray(favorites) || !notes || typeof notes !== 'object' || Array.isArray(notes)
      || !Array.isArray(completedDays)) {
    throw new TypeError('O backup contém coleções inválidas.');
  }

  const validBookId = (bookId) => typeof bookId === 'string' && /^[A-Za-z0-9]+$/.test(bookId)
    && (!availableBookIds || availableBookIds.includes(bookId));
  const validVerseKey = (key) => typeof key === 'string'
    && /^[A-Za-z0-9]+\.\d+\.\d+$/.test(key)
    && validBookId(key.split('.')[0]);
  const favoriteKeys = new Set();
  const checkedFavorites = favorites.map((favorite) => {
    if (!favorite || typeof favorite !== 'object' || Array.isArray(favorite)
        || !validBookId(favorite.bookId)
        || !Number.isInteger(favorite.chapter) || favorite.chapter < 1 || favorite.chapter > 150
        || !Number.isInteger(favorite.number) || favorite.number < 1 || favorite.number > 200
        || favorite.key !== `${favorite.bookId}.${favorite.chapter}.${favorite.number}`
        || favoriteKeys.has(favorite.key)
        || typeof favorite.bookName !== 'string' || typeof favorite.text !== 'string'
        // Versão do texto guardado (favoritado lendo outra versão): opcional, mas do catálogo.
        || (favorite.version !== undefined && !isKnownVersion(favorite.version))) {
      throw new TypeError('O backup contém um favorito inválido.');
    }
    favoriteKeys.add(favorite.key);
    return { ...favorite };
  });

  const checkedNotes = {};
  for (const [key, text] of Object.entries(notes)) {
    if (!validVerseKey(key) || typeof text !== 'string' || text.length > 2000) {
      throw new TypeError('O backup contém uma anotação inválida.');
    }
    checkedNotes[key] = text;
  }

  const checkedDays = [...new Set(completedDays)];
  if (checkedDays.length !== completedDays.length
      || checkedDays.some((day) => !Number.isInteger(day) || day < 1 || day > 7)) {
    throw new TypeError('O backup contém progresso de leitura inválido.');
  }

  let checkedPosition = null;
  if (position !== null) {
    if (!position || typeof position !== 'object' || Array.isArray(position)
        || !validBookId(position.bookId)
        || !Number.isInteger(position.chapter) || position.chapter < 1 || position.chapter > 150) {
      throw new TypeError('O backup contém uma posição de leitura inválida.');
    }
    checkedPosition = { bookId: position.bookId, chapter: position.chapter };
  }

  return {
    favorites: checkedFavorites,
    notes: checkedNotes,
    completedDays: [...checkedDays].sort((a, b) => a - b),
    position: checkedPosition,
    // Planos de leitura (backups novos). A conferência detalhada é de src/plans.mjs (normalizePlanState).
    ...(value.plans && typeof value.plans === 'object' && !Array.isArray(value.plans) ? { plans: value.plans } : {}),
    // Grupo de leitura (backups novos). A conferência detalhada é de src/group.mjs (normalizeGroupState).
    ...(value.group && typeof value.group === 'object' && !Array.isArray(value.group) ? { group: value.group } : {}),
    // Marca-texto (backups novos): conferido aqui mesmo, com rigor; um item inválido recusa o arquivo.
    ...(value.highlights !== undefined ? { highlights: validateHighlights(value.highlights, availableBookIds) } : {}),
    // Ofensiva e capítulos lidos (backups novos): formato errado recusa; itens estranhos são descartados.
    ...(value.streak !== undefined ? { streak: checkVersioned(value.streak, normalizeStreak, 'O backup contém uma ofensiva inválida.') } : {}),
    ...(value.readingLog !== undefined ? {
      readingLog: onlyKnownBooks(
        checkVersioned(value.readingLog, normalizeReadingLog, 'O backup contém capítulos lidos inválidos.'),
        availableBookIds,
      ),
    } : {}),
    // Preferências (tema, letra, modo simples, conversa, voz): valor inválido só fica de fora.
    ...(value.preferences !== undefined ? { preferences: checkPreferences(value.preferences) } : {}),
  };
}

/**
 * Confere um bloco com "version: 1" (ofensiva, capítulos lidos) e passa pelo normalizador dele.
 * @param {unknown} value Bloco do backup.
 * @param {(raw: unknown) => object} normalize Normalizador do módulo.
 * @param {string} message Mensagem se o formato não servir.
 * @returns {object} Bloco normalizado.
 */
function checkVersioned(value, normalize, message) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || value.version !== 1) throw new TypeError(message);
  return normalize(value);
}

/**
 * Tira do registro de capítulos lidos os livros que este app não conhece.
 * @param {{version: 1, chapters: Record<string, object>}} log Registro normalizado.
 * @param {string[]|null} availableBookIds Livros conhecidos (null = não conferir).
 * @returns {{version: 1, chapters: Record<string, object>}} Registro.
 */
function onlyKnownBooks(log, availableBookIds) {
  if (!availableBookIds) return log;
  const chapters = Object.fromEntries(Object.entries(log.chapters).filter(([key]) => availableBookIds.includes(key.split('.')[0])));
  return { ...log, chapters };
}

/**
 * Confere as preferências do backup (precisa ser um objeto; o conteúdo é filtrado).
 * @param {unknown} value Preferências.
 * @returns {object} Preferências válidas.
 */
function checkPreferences(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError('O backup contém preferências inválidas.');
  return normalizePreferences(value);
}

/**
 * Cria uma representação de backup independente do estado mutável da aplicação.
 * @param {{favorites: Array<object>, notes: Record<string, string>, completedDays: number[], position: object|null, highlights?: Record<string, object>, streak?: object, readingLog?: object, preferences?: object}} data Dados locais.
 * @param {string} exportedAt Data/hora do backup.
 * @returns {object} Objeto pronto para serialização JSON.
 */
export function createBackup(data, exportedAt = new Date().toISOString()) {
  return {
    version: 1,
    exportedAt,
    favorites: data.favorites.map((item) => ({ ...item })),
    notes: { ...data.notes },
    completedDays: [...data.completedDays],
    position: data.position ? { ...data.position } : null,
    ...(data.plans ? { plans: JSON.parse(JSON.stringify(data.plans)) } : {}),
    ...(data.group ? { group: JSON.parse(JSON.stringify(data.group)) } : {}),
    // Marca-texto: sai sempre que o app manda (mesmo vazio, para a importação saber que "não há marcas").
    ...(data.highlights ? { highlights: JSON.parse(JSON.stringify(data.highlights)) } : {}),
    // Ofensiva, capítulos lidos (mapa da leitura) e preferências do aparelho.
    ...(data.streak ? { streak: JSON.parse(JSON.stringify(data.streak)) } : {}),
    ...(data.readingLog ? { readingLog: JSON.parse(JSON.stringify(data.readingLog)) } : {}),
    ...(data.preferences ? { preferences: { ...data.preferences } } : {}),
  };
}

/**
 * Substitui um snapshot com uma única gravação, evitando atualizações parciais.
 * @param {{setItem: Function}} storage Armazenamento compatível com Storage.
 * @param {string} key Chave canônica do estado local.
 * @param {object} snapshot Dados completos a persistir.
 * @returns {void}
 */
export function persistSnapshot(storage, key, snapshot) {
  storage.setItem(key, JSON.stringify(snapshot));
}
