// Palavras difíceis e medidas: regras puras (sem tocar na página), usadas pelo app e pelos testes.
//
// O que faz:
// - acha no texto do versículo as palavras do glossário (src/glossary-data.mjs), com as grafias das
//   quatro versões e as regras de cada palavra ("bato" só é medida com quantidade antes, etc.);
// - lê a quantidade escrita antes da medida, por extenso ou em algarismos ("trezentos côvados",
//   "dois côvados e meio", "duas ou três metretas") e converte para as medidas de hoje;
// - escolhe quais palavras sublinhar no capítulo: cada palavra só na primeira vez do capítulo (para a
//   leitura não ficar poluída), e as medidas com quantidade, uma vez em cada versículo;
// - procura na lista ("Palavras difíceis e medidas") sem diferença de acentos.
//
// Na página, o app.mjs transforma as palavras achadas em botões sublinhados que abrem a explicação.

import { GLOSSARY_CATEGORIES, GLOSSARY_ENTRIES } from './glossary-data.mjs';

export { GLOSSARY_CATEGORIES, GLOSSARY_ENTRIES };

/** Chave do navegador da chave "Palavras difíceis" do painel "Aa" ("off" = desligada). */
export const GLOSSARY_STORAGE_KEY = 'biblia-viva:palavras';

/**
 * Decide se as palavras difíceis aparecem sublinhadas: ligado, a não ser que a pessoa tenha desligado.
 * @param {unknown} saved Valor guardado no navegador.
 * @returns {boolean} true quando ligado.
 */
export function resolveGlossaryEnabled(saved) {
  return saved !== 'off';
}

/**
 * Valor a guardar no navegador para a escolha.
 * @param {boolean} enabled Ligado?
 * @returns {'on'|'off'} Valor salvo.
 */
export function glossaryValue(enabled) {
  return enabled ? 'on' : 'off';
}

const ENTRY_BY_ID = new Map(GLOSSARY_ENTRIES.map((entry) => [entry.id, entry]));
const CATEGORY_BY_ID = new Map(GLOSSARY_CATEGORIES.map((category) => [category.id, category]));

/**
 * Acha um verbete pelo id.
 * @param {string} id Id do verbete.
 * @returns {object|null} Verbete, ou null.
 */
export function findGlossaryEntry(id) {
  return ENTRY_BY_ID.get(id) ?? null;
}

/**
 * Grupo do verbete (nome e rótulo).
 * @param {{categoria: string}} entry Verbete.
 * @returns {{id: string, nome: string, rotulo: string}} Grupo.
 */
export function glossaryCategoryOf(entry) {
  return CATEGORY_BY_ID.get(entry?.categoria) ?? GLOSSARY_CATEGORIES[0];
}

/* ===================== Números por extenso ===================== */

/** Valor das palavras de número, com as grafias antigas da Almeida de 1911 ("dous", "cincoenta"). */
const NUMBER_WORDS = new Map(Object.entries({
  um: 1, uma: 1, dois: 2, duas: 2, dous: 2, três: 3, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7,
  oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, catorze: 14, quatorze: 14, quinze: 15,
  dezesseis: 16, dezasseis: 16, dezeseis: 16, dezessete: 17, dezassete: 17, dezesete: 17, dezoito: 18,
  dezenove: 19, dezanove: 19, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, cinqüenta: 50,
  cincoenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90, cem: 100, cento: 100,
  duzentos: 200, duzentas: 200, trezentos: 300, trezentas: 300, quatrocentos: 400, quatrocentas: 400,
  quinhentos: 500, quinhentas: 500, seiscentos: 600, seiscentas: 600, setecentos: 700, setecentas: 700,
  oitocentos: 800, oitocentas: 800, novecentos: 900, novecentas: 900, mil: 1000, milhão: 1e6, milhões: 1e6,
}));

/** Algarismos: "300", "1.000" ou "1000". */
const DIGITS = /^(?:\d{1,3}(?:\.\d{3})+|\d+)$/;

/**
 * Converte um número escrito por extenso (já separado em palavras) em valor.
 * Exemplos: ["cento", "e", "vinte"] → 120; ["dois", "mil", "e", "quinhentos"] → 2500.
 * @param {string[]} tokens Palavras, em minúsculas.
 * @returns {number|null} Valor, ou null se alguma palavra não for número.
 */
export function parsePortugueseNumber(tokens) {
  let total = 0;
  let current = 0;
  let seen = false;
  for (const token of tokens) {
    if (token === 'e') continue;
    if (DIGITS.test(token)) {
      current += Number(token.replace(/\./g, ''));
      seen = true;
      continue;
    }
    const value = NUMBER_WORDS.get(token);
    if (value === undefined) return null;
    seen = true;
    if (value >= 1000) {
      current = (current || 1) * value;
      total += current;
      current = 0;
    } else {
      current += value;
    }
  }
  return seen ? total + current : null;
}

/**
 * Palavra é parte de um número (ou "e"/"ou" entre números)?
 * @param {string} token Palavra em minúsculas.
 * @returns {boolean} true quando é número ou ligação.
 */
function isNumberToken(token) {
  return NUMBER_WORDS.has(token) || DIGITS.test(token);
}

/**
 * Lê a quantidade escrita logo antes de uma medida (e o "e meio" logo depois).
 * "trezentos côvados" → 300; "dois côvados e meio" → 2,5; "meio côvado" → 0,5;
 * "duas ou três metretas" → de 2 a 3; "a quarta parte d’um cabo" → 1.
 * @param {string} text Texto do versículo.
 * @param {number} start Onde a medida começa.
 * @param {number} end Onde a medida termina.
 * @returns {{start: number, end: number, value: number, low?: number}|null} Quantidade e o trecho dela, ou null.
 */
export function readQuantity(text, start, end) {
  // Palavras antes da medida, da mais próxima para a mais distante. Só palavras separadas por espaço:
  // pontuação grudada ("trinta,") faz a palavra não ser número, e a leitura para ali.
  const tokens = [];
  let position = start;
  while (tokens.length < 12) {
    let tokenEnd = position;
    while (tokenEnd > 0 && /\s/.test(text[tokenEnd - 1])) tokenEnd -= 1;
    if (tokenEnd === position) break; // começo do texto, ou medida grudada em outra coisa
    let tokenStart = tokenEnd;
    while (tokenStart > 0 && !/\s/.test(text[tokenStart - 1])) tokenStart -= 1;
    if (tokenStart === tokenEnd) break;
    tokens.push({ text: text.slice(tokenStart, tokenEnd).toLowerCase(), start: tokenStart });
    position = tokenStart;
  }

  const kept = [];
  let half = false;
  for (const [index, token] of tokens.entries()) {
    // "meio côvado", "meio homer": meia unidade.
    if (index === 0 && (token.text === 'meio' || token.text === 'meia')) {
      half = true;
      kept.push(token);
      break;
    }
    // Grafia de 1911: "d’um cabo" (de um cabo).
    const contracted = /^d[’'](um|uma)$/.exec(token.text);
    if (contracted && index === 0) {
      kept.push({ text: contracted[1], start: token.start + 2 });
      break;
    }
    // Número, ou "e"/"ou" entre números ("cento e vinte", "duas ou três").
    if (isNumberToken(token.text) || ((token.text === 'e' || token.text === 'ou') && kept.length)) {
      kept.push(token);
      continue;
    }
    break;
  }
  // Ligações soltas na ponta ("... côvados e cinco côvados" → só "cinco").
  while (kept.length && (kept.at(-1).text === 'e' || kept.at(-1).text === 'ou')) kept.pop();

  let value = null;
  let low;
  if (half) {
    value = 0.5;
  } else if (kept.length) {
    const words = kept.map((token) => token.text).reverse();
    const split = words.indexOf('ou');
    if (split > 0) {
      low = parsePortugueseNumber(words.slice(0, split)) ?? undefined;
      value = parsePortugueseNumber(words.slice(split + 1));
      if (low === undefined) value = null;
    } else {
      value = parsePortugueseNumber(words);
    }
  }

  // "côvado e meio", "dois côvados e meio".
  const after = /^\s+e\s+(?:meio|meia)(?![\p{L}\p{N}])/u.exec(text.slice(end));
  if (after) {
    if (half) return null;
    value = (value ?? 1) + 0.5;
    if (low !== undefined) low += 0.5;
  }
  if (value === null || !(value > 0)) return null;
  const quantity = {
    start: kept.length ? kept.at(-1).start : start,
    end: end + (after ? after[0].length : 0),
    value,
  };
  if (low !== undefined && low > 0 && low < value) quantity.low = low;
  return quantity;
}

/* ===================== Achar as palavras no texto ===================== */

/**
 * Minúsculas sem mudar o tamanho do texto (as posições continuam valendo no texto original).
 * @param {string} text Texto.
 * @returns {string} Texto em minúsculas.
 */
function lowerSameLength(text) {
  const lower = text.toLowerCase();
  if (lower.length === text.length) return lower;
  return Array.from(text, (char) => {
    const small = char.toLowerCase();
    return small.length === char.length ? small : char;
  }).join('');
}

/**
 * Escapa um texto para usar numa expressão regular (espaços aceitam um ou mais espaços; o apóstrofo
 * aceita ’ e ').
 * @param {string} text Forma da palavra.
 * @returns {string} Pedaço da expressão.
 */
function formPattern(text) {
  return text
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\s+/g, '\\s+')
    .replace(/[’']/g, "['’]");
}

/**
 * Monta o localizador das palavras: uma expressão só, com as formas mais longas primeiro
 * ("hora sexta" antes de "sexta"), e as regras de cada forma.
 * @param {Array<object>} entries Verbetes.
 * @returns {{pattern: RegExp, candidates: Map<string, Array<{entry: object, form: object}>>}} Localizador.
 */
function buildMatcher(entries) {
  const candidates = new Map();
  for (const entry of entries) {
    for (const raw of entry.formas) {
      const form = typeof raw === 'string' ? { texto: raw } : raw;
      const key = form.texto.toLowerCase().replace(/\s+/g, ' ').replace(/'/g, '’');
      if (!candidates.has(key)) candidates.set(key, []);
      candidates.get(key).push({ entry, form });
    }
  }
  const keys = [...candidates.keys()].sort((a, b) => b.length - a.length);
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}])(?:${keys.map(formPattern).join('|')})(?![\\p{L}\\p{N}])`, 'gu');
  return { pattern, candidates };
}

let defaultMatcher = null;

/**
 * Confere as regras de uma forma (livro, versículo, maiúscula, quantidade).
 * @param {object} form Forma.
 * @param {string} original Trecho como está no texto.
 * @param {{bookId?: string, chapter?: number, verse?: number}} context Onde está o texto.
 * @param {() => object|null} quantity Lê a quantidade (só quando precisa).
 * @returns {boolean} true quando a forma vale aqui.
 */
function formApplies(form, original, context, quantity) {
  const bookId = context.bookId ?? null;
  if (form.livros && !form.livros.includes(bookId)) return false;
  if (form.foraDe && (!bookId || form.foraDe.includes(bookId))) return false;
  const verseRef = `${bookId}.${context.chapter}.${context.verse}`;
  if (form.versiculos && !form.versiculos.includes(verseRef)) return false;
  if (form.exceto && form.exceto.includes(verseRef)) return false;
  const first = original[0];
  const upper = first !== first.toLowerCase();
  if (form.maiuscula && !upper) return false;
  if (form.minuscula && upper) return false;
  if (form.pedeNumero && !quantity()) return false;
  return true;
}

/**
 * Acha as palavras do glossário num texto.
 * @param {string} text Texto (um versículo ou um pedaço dele).
 * @param {{bookId?: string, chapter?: number, verse?: number}} [context] Onde está o texto (as regras
 *   de livro e de versículo dependem disso).
 * @param {Array<object>} [entries] Verbetes (o padrão é o glossário inteiro).
 * @returns {Array<{start: number, end: number, text: string, entry: object, form: object,
 *   quantity: object|null, detail: string|null}>} Palavras achadas, na ordem do texto.
 *   detail: a conta pronta para "Neste versículo" ("trezentos côvados ≈ 135 m"), quando há.
 */
export function findGlossaryTerms(text, context = {}, entries = null) {
  if (typeof text !== 'string' || !text) return [];
  const matcher = entries ? buildMatcher(entries) : (defaultMatcher ??= buildMatcher(GLOSSARY_ENTRIES));
  const lower = lowerSameLength(text);
  const found = [];
  matcher.pattern.lastIndex = 0;
  for (const match of lower.matchAll(matcher.pattern)) {
    const start = match.index;
    const end = start + match[0].length;
    const original = text.slice(start, end);
    const key = match[0].replace(/\s+/g, ' ').replace(/'/g, '’');
    let cached;
    const quantity = () => (cached === undefined ? (cached = readQuantity(text, start, end)) : cached);
    const hit = (matcher.candidates.get(key) ?? []).find(({ form }) => formApplies(form, original, context, quantity));
    if (!hit) continue;
    const rule = measureRule(hit.entry, context.bookId);
    const amount = rule ? quantity() : null;
    found.push({
      start,
      end,
      text: original,
      entry: hit.entry,
      form: hit.form,
      quantity: amount,
      detail: hit.form.neste ?? (amount ? describeQuantity(text, amount, rule) : null),
    });
  }
  return found;
}

/* ===================== Medidas ===================== */

/**
 * Regra de conversão de um verbete para um livro (a primeira que vale).
 * @param {object} entry Verbete.
 * @param {string|null|undefined} bookId Livro do versículo.
 * @returns {{tipo: string, valor: number, equivale: string, rotulo?: string}|null} Regra, ou null.
 */
export function measureRule(entry, bookId) {
  if (!Array.isArray(entry?.medida)) return null;
  return entry.medida.find((rule) => !rule.livros || rule.livros.includes(bookId)) ?? null;
}

/**
 * Número no jeito brasileiro: 1.250 e 2,5. Uma casa depois da vírgula abaixo de 100; inteiro acima.
 * @param {number} value Número.
 * @returns {string} Número escrito.
 */
export function formatNumber(value) {
  const rounded = value < 100 ? Math.round(value * 10) / 10 : Math.round(value);
  const [whole, fraction] = String(rounded).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return fraction ? `${grouped},${fraction}` : grouped;
}

/**
 * Quantidade grande por extenso: 60 milhões, 200 mil, 4.400.
 * @param {number} value Número.
 * @returns {{text: string, million: boolean}} Texto e se pede "de" depois ("60 milhões de dias").
 */
function formatCount(value) {
  if (value >= 1e6) {
    const millions = value / 1e6;
    const text = formatNumber(millions);
    return { text: `${text} ${millions < 2 ? 'milhão' : 'milhões'}`, million: true };
  }
  if (value >= 1e4) return { text: `${formatNumber(value / 1000)} mil`, million: false };
  return { text: formatNumber(value), million: false };
}

/**
 * Unidade de hoje para um valor, escolhida pelo tamanho (cm, m, km; g, kg, toneladas; ml, litros).
 * @param {'comprimento'|'peso'|'volume'} type Tipo da medida.
 * @param {number} value Valor na unidade base (metro, grama, litro).
 * @returns {{factor: number, unit: string}} Divisor e nome da unidade.
 */
function unitFor(type, value) {
  if (type === 'comprimento') {
    if (value < 1) return { factor: 0.01, unit: 'cm' };
    if (value < 1000) return { factor: 1, unit: 'm' };
    return { factor: 1000, unit: 'km' };
  }
  if (type === 'peso') {
    if (value < 1000) return { factor: 1, unit: 'g' };
    if (value < 1e6) return { factor: 1000, unit: 'kg' };
    return { factor: 1e6, unit: 'toneladas' };
  }
  if (value < 1) return { factor: 0.001, unit: 'ml' };
  return { factor: 1, unit: value < 2 ? 'litro' : 'litros' };
}

/**
 * Escreve um valor de medida na unidade de hoje ("135 m", "34 kg", "220 litros").
 * @param {'comprimento'|'peso'|'volume'|'dinheiro'} type Tipo.
 * @param {number} value Valor na unidade base (dinheiro: dias de trabalho).
 * @param {number} [low] Começo de uma faixa ("80 a 120 litros").
 * @returns {string} Valor escrito.
 */
export function formatMeasure(type, value, low) {
  if (type === 'dinheiro') return formatWages(value, low);
  const { factor, unit } = unitFor(type, value);
  const amount = (number) => {
    const scaled = number / factor;
    if (scaled >= 1e6) return `${formatCount(scaled).text} de`;
    return formatNumber(scaled);
  };
  const plural = unit === 'litro' && low !== undefined ? 'litros' : unit;
  return low !== undefined ? `${amount(low)} a ${amount(value)} ${plural}` : `${amount(value)} ${unit}`;
}

/**
 * Dinheiro em dias de trabalho, com meses ou anos quando a conta é grande.
 * "200 dias de trabalho, uns 8 meses"; abaixo de um dia, a fração ("1/64 de um dia de trabalho").
 * @param {number} days Dias de trabalho.
 * @param {number} [low] Começo de uma faixa.
 * @returns {string} Valor escrito.
 */
function formatWages(days, low) {
  if (days < 1 && low === undefined) {
    // As moedas pequenas são frações de 1/128 do denário (o lepto é a menor).
    const parts = Math.round(days * 128);
    if (parts <= 0) return 'quase nada';
    const divisor = gcd(parts, 128);
    return `${parts / divisor}/${128 / divisor} do pagamento de um dia de trabalho`;
  }
  const count = formatCount(days);
  const range = low !== undefined ? `${formatCount(low).text} a ` : '';
  const noun = days === 1 && low === undefined ? 'dia' : 'dias';
  let text = `${range}${count.text}${count.million ? ' de' : ''} ${noun} de trabalho`;
  if (days >= 300) {
    const years = days / 300;
    const written = formatCount(years);
    text += `, uns ${written.text}${written.million ? ' de' : ''} ${years < 2 ? 'ano' : 'anos'}`;
  } else if (days >= 40) {
    const months = Math.round(days / 25);
    text += `, uns ${months} meses`;
  }
  return text;
}

/**
 * Máximo divisor comum.
 * @param {number} a Número.
 * @param {number} b Número.
 * @returns {number} MDC.
 */
function gcd(a, b) {
  return b ? gcd(b, a % b) : a;
}

/**
 * Conta de "Neste versículo": o trecho com a quantidade e o valor de hoje.
 * @param {string} text Texto do versículo.
 * @param {{start: number, end: number, value: number, low?: number}} quantity Quantidade lida.
 * @param {{tipo: string, valor: number}} rule Regra da medida.
 * @returns {string} Ex.: "trezentos côvados ≈ 135 m".
 */
function describeQuantity(text, quantity, rule) {
  const phrase = text.slice(quantity.start, quantity.end).replace(/\s+/g, ' ');
  const low = quantity.low !== undefined ? quantity.low * rule.valor : undefined;
  return `${phrase} ≈ ${formatMeasure(rule.tipo, quantity.value * rule.valor, low)}`;
}

/**
 * Contas de "Neste versículo" de um verbete: todas as vezes que ele aparece no versículo.
 * @param {string} entryId Verbete.
 * @param {string} text Texto inteiro do versículo.
 * @param {{bookId?: string, chapter?: number, verse?: number}} context Onde está o versículo.
 * @returns {string[]} Linhas, sem repetição.
 */
export function glossaryVerseDetails(entryId, text, context = {}) {
  const lines = findGlossaryTerms(text, context)
    .filter((match) => match.entry.id === entryId && match.detail)
    .map((match) => match.detail);
  return [...new Set(lines)];
}

/* ===================== Quais palavras sublinhar ===================== */

/**
 * Escolhe as palavras a sublinhar num capítulo, na ordem da leitura: cada verbete na primeira vez
 * do capítulo. Medidas e horas voltam a aparecer num versículo seguinte quando ele traz uma conta
 * nova ("dez côvados" depois de "trezentos côvados"), mas não para repetir a mesma conta
 * ("um denário" de novo). Em cada versículo, uma vez só: a explicação mostra todas as contas dele.
 * @param {Array<{text: string, verse: number}>} units Pedaços do capítulo, na ordem (versículos, ou
 *   os pedaços dos balões no modo conversa).
 * @param {{bookId?: string, chapter?: number}} context Livro e capítulo.
 * @returns {Array<Array<object>>} Para cada pedaço, as palavras a sublinhar (como findGlossaryTerms).
 */
export function selectGlossaryLinks(units, context = {}) {
  const inChapter = new Set();
  const inVerse = new Map();
  const shownDetails = new Map();
  return units.map((unit) => {
    const seen = inVerse.get(unit.verse) ?? new Set();
    inVerse.set(unit.verse, seen);
    return findGlossaryTerms(unit.text, { ...context, verse: unit.verse }).filter((match) => {
      const id = match.entry.id;
      const details = shownDetails.get(id) ?? new Set();
      shownDetails.set(id, details);
      const fresh = Boolean(match.detail) && !details.has(match.detail);
      if (match.detail) details.add(match.detail);
      if (seen.has(id)) return false;
      if (!inChapter.has(id) || fresh) {
        inChapter.add(id);
        seen.add(id);
        return true;
      }
      return false;
    });
  });
}

/* ===================== Lista e busca ===================== */

/**
 * Texto comparável: minúsculo, sem acentos e com as grafias antigas aproximadas.
 * @param {string} text Texto.
 * @returns {string} Texto simplificado.
 */
export function plainGlossaryText(text) {
  return String(text ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

/**
 * Verbetes da lista: de um grupo (ou todos) e que combinam com o que a pessoa digitou. Primeiro os
 * que têm a palavra no nome; depois os que só falam dela na explicação. Em ordem alfabética.
 * @param {string} [query] Texto digitado.
 * @param {string|null} [categoryId] Grupo, ou null para todos.
 * @returns {Array<object>} Verbetes.
 */
export function searchGlossary(query = '', categoryId = null) {
  const wanted = plainGlossaryText(query);
  const pool = GLOSSARY_ENTRIES.filter((entry) => !categoryId || entry.categoria === categoryId);
  const byName = (a, b) => plainGlossaryText(a.termo).localeCompare(plainGlossaryText(b.termo), 'pt');
  if (!wanted) return [...pool].sort(byName);
  const names = [];
  const texts = [];
  for (const entry of pool) {
    const forms = entry.formas.map((form) => (typeof form === 'string' ? form : form.texto));
    if ([entry.termo, ...forms].some((name) => plainGlossaryText(name).includes(wanted))) names.push(entry);
    else if (plainGlossaryText(`${entry.resumo} ${entry.nota ?? ''}`).includes(wanted)) texts.push(entry);
  }
  return [...names.sort(byName), ...texts.sort(byName)];
}

/**
 * Formas de um verbete para a busca na Bíblia: a que a pessoa tocou (no singular, quando o verbete
 * tem essa forma) e as outras, sem repetição. O app tenta uma por uma até achar resultado na versão.
 * @param {object} entry Verbete.
 * @param {string} [tapped] Palavra tocada no texto.
 * @param {(word: string) => string[]} [pluralsOf] Formas que a busca aceita para uma palavra (wordForms).
 * @returns {string[]} Palavras para buscar, da melhor para a pior.
 */
export function glossarySearchWords(entry, tapped = '', pluralsOf = (word) => [word]) {
  const forms = entry.formas.map((form) => (typeof form === 'string' ? form : form.texto));
  const words = [];
  const seen = (word) => words.includes(word);
  const typed = tapped.toLowerCase().replace(/\s+/g, ' ').trim();
  if (typed) {
    // A forma do verbete que a busca já acha a partir dela ("côvado" acha "côvados").
    const base = forms
      .filter((form) => form === typed || pluralsOf(form).includes(typed))
      .sort((a, b) => a.length - b.length)[0];
    words.push(base ?? typed);
  }
  for (const form of forms) if (!seen(form)) words.push(form);
  return words;
}

/**
 * Equivalências de um verbete para mostrar na explicação (sem versículo: todas as regras).
 * @param {object} entry Verbete.
 * @param {string|null} [bookId] Livro do versículo aberto (mostra a regra dele primeiro).
 * @returns {Array<{rotulo: string|null, texto: string}>} Linhas.
 */
export function glossaryEquivalences(entry, bookId = null) {
  if (Array.isArray(entry.medida)) {
    const rule = bookId ? measureRule(entry, bookId) : null;
    if (rule) return [{ rotulo: null, texto: rule.equivale }];
    return entry.medida.map((item) => ({ rotulo: entry.medida.length > 1 ? item.rotulo ?? null : null, texto: item.equivale }));
  }
  return entry.equivale ? [{ rotulo: null, texto: entry.equivale }] : [];
}

/**
 * Lê uma referência do glossário ('GEN.6.15').
 * @param {string} ref Referência.
 * @returns {{bookId: string, chapter: number, verse: number}|null} Partes, ou null.
 */
export function parseGlossaryRef(ref) {
  const match = /^([1-3]?[A-Z]{2,3})\.(\d+)\.(\d+)$/.exec(String(ref ?? ''));
  return match ? { bookId: match[1], chapter: Number(match[2]), verse: Number(match[3]) } : null;
}
