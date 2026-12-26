// Apoio da Wikipédia no "versículo a fundo".
// O app acha no versículo os nomes de src/wiki-topics.mjs, busca os resumos dos artigos na Wikipédia em
// português e os manda junto no pedido ao Gemini, que usa só os fatos (lugar, época, costume). Sem
// artigo, sem internet ou com a Wikipédia fora do ar, o estudo segue exatamente como sem ela.
//
// Regras de uso da Wikipédia que este módulo segue:
// - um pedido só por estudo, com até 20 títulos, direto do aparelho da pessoa (sem chave e sem passar
//   pelo servidor do projeto). O limite para navegadores é de 200 pedidos por minuto;
// - nenhum cabeçalho próprio: o navegador se identifica sozinho, e um cabeçalho a mais dobraria os
//   pedidos (consulta prévia de CORS);
// - os resumos ficam guardados no aparelho por 30 dias, para não pedir de novo;
// - a tela mostra os artigos com link e a licença (CC BY-SA 4.0 pede o crédito).
import { WIKI_BOOKS, WIKI_TOPICS } from './wiki-topics.mjs';

/** Endereço da API da Wikipédia em português. */
export const WIKI_API = 'https://pt.wikipedia.org/w/api.php';

/** Chave do navegador com os resumos guardados. */
export const WIKI_CACHE_KEY = 'biblia-viva:wikipedia';

/** Quantos artigos, no máximo, acompanham um versículo. */
export const WIKI_MAX_ARTICLES = 3;

/** Artigos de apoio (livro, pessoas, trecho ao redor) só entram até este total: material demais alonga o estudo. */
export const WIKI_USUAL_ARTICLES = 2;

/** Tamanho máximo de cada resumo enviado à IA (caracteres). */
export const WIKI_MAX_EXTRACT = 900;

/** Tempo máximo esperando a Wikipédia: o estudo não pode ficar parado por causa dela. */
export const WIKI_TIMEOUT_MS = 4000;

/** Por quanto tempo um resumo guardado vale (30 dias) e quantos ficam guardados. */
export const WIKI_CACHE_MS = 30 * 24 * 60 * 60 * 1000;
export const WIKI_CACHE_LIMIT = 80;

/**
 * O artigo precisa falar do mundo da Bíblia: a própria Bíblia, a Antiguidade ou as terras onde ela se
 * passa. Um homônimo (uma cidade brasileira, uma banda, um filme) não passa por aqui.
 */
const RELEVANT = /b[íi]bli|testamento|israel|hebr|juda[íi]|jude[ui]|evangelh|ap[óo]stol|profet|crist[ãi]|jesus|\ba\.\s?C\.|antiguidade|mesopot|imp[ée]rio romano|fen[íi]ci|palestina|cisjord[âa]nia|l[íi]bano|s[íi]ria|turquia|anat[óo]lia|[áa]sia menor|gr[ée]cia antiga|antigo egito/i;

/** Começo típico de página de desambiguação ("X pode referir-se a:"). */
const DISAMBIGUATION = /pode(?:m)?\s+(?:se\s+)?(?:referir|significar)|pode(?:m)?\s+referir-se|desambigua/i;

/**
 * Lê uma lista de passagens ("MAT 1-2; MRK 1:4-9; LUK").
 * @param {string|undefined} text Lista.
 * @returns {Array<{bookId: string, from: number, to: number, verses: [number, number]|null}>|null} Passagens, ou null sem lista.
 */
export function parseWikiScope(text) {
  if (!text) return null;
  return text.split(';').map((part) => {
    const match = /^([1-3A-Z]{3})(?: (\d+)(?:-(\d+))?(?::(\d+)(?:-(\d+))?)?)?$/.exec(part.trim());
    if (!match) throw new TypeError(`Passagem inválida na lista da Wikipédia: ${part}`);
    const from = Number(match[2] ?? 1);
    return {
      bookId: match[1],
      from,
      to: match[2] ? Number(match[3] ?? match[2]) : Infinity,
      verses: match[4] ? [Number(match[4]), Number(match[5] ?? match[4])] : null,
    };
  });
}

/**
 * Diz se o versículo está numa das passagens.
 * @param {ReturnType<typeof parseWikiScope>} scope Passagens.
 * @param {{bookId: string, chapter: number, verse: number}} place Versículo.
 * @returns {boolean} true se estiver.
 */
export function inScope(scope, { bookId, chapter, verse }) {
  return scope.some((item) => item.bookId === bookId && chapter >= item.from && chapter <= item.to
    && (!item.verses || (verse >= item.verses[0] && verse <= item.verses[1])));
}

/** Lista pronta para consulta: formas → artigos possíveis, na ordem do arquivo. */
const TOPICS_BY_FORM = new Map();
for (const [titles, forms, weight, where = {}] of WIKI_TOPICS) {
  const topic = { titles: titles.split('|'), weight, only: parseWikiScope(where.so), except: parseWikiScope(where.fora) };
  // ", o Batista" faz parte do nome: a vírgula seguida de artigo não separa formas.
  for (const form of forms.split(/, (?!o )/)) {
    if (!TOPICS_BY_FORM.has(form)) TOPICS_BY_FORM.set(form, []);
    TOPICS_BY_FORM.get(form).push(topic);
  }
}

/** Uma busca só, com as formas mais longas primeiro ("Maria Madalena" antes de "Maria"). */
const FORMS = new RegExp(`(?<![\\p{L}\\p{N}-])(?:${[...TOPICS_BY_FORM.keys()]
  .sort((a, b) => b.length - a.length)
  .map((form) => form.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  .join('|')})(?![\\p{L}\\p{N}-])`, 'gu');

/**
 * Acha os assuntos de um texto, na ordem de importância (peso) e depois na ordem em que aparecem.
 * @param {string} text Texto bíblico.
 * @param {{bookId: string, chapter: number, verse: number}} place Onde o texto está.
 * @returns {Array<{titles: string[], weight: number, form: string}>} Assuntos, sem repetir artigo.
 */
export function findWikiTopics(text, place) {
  const found = new Map();
  for (const [form] of String(text ?? '').matchAll(FORMS)) {
    const topic = TOPICS_BY_FORM.get(form)
      .find((item) => (!item.only || inScope(item.only, place)) && !(item.except && inScope(item.except, place)));
    if (topic && !found.has(topic.titles[0])) found.set(topic.titles[0], { titles: topic.titles, weight: topic.weight, form });
  }
  // sort é estável: no mesmo peso, continua a ordem do texto.
  return [...found.values()].sort((a, b) => b.weight - a.weight);
}

/**
 * Escolhe os assuntos de um versículo. Primeiro, os lugares, povos, reis e costumes que estão nele (até
 * três). Só quando ele não tem nenhum entra o artigo do livro, que fala mais de autoria e data do que do
 * versículo. Se ainda houver só um, completa com uma pessoa do versículo ou com um lugar, povo ou
 * costume do trecho ao redor, do mais perto para o mais longe. Nomes muito conhecidos (peso 1) por último.
 * @param {{bookId?: string, chapter: number, verse: number, text: string, bpm?: string, surrounding?: Array<{number: number, text: string}>, withBook?: boolean}} input Versículo, o mesmo na BPM e trecho. withBook: false deixa o artigo do livro de fora (mini pregação: "primeiro livro do Novo Testamento, muito ligado ao judaísmo" foi parar na abertura de uma).
 * @returns {Array<{titles: string[]}>} Até WIKI_MAX_ARTICLES assuntos (cada um com os títulos a tentar).
 */
export function chooseWikiTopics({ bookId, chapter, verse, text, bpm = '', surrounding = [], withBook = true }) {
  if (!bookId) return [];
  const place = { bookId, chapter, verse };
  // Também os nomes do versículo na BPM: a ONBV troca alguns e a Almeida de 1911 usa outra grafia.
  const own = findWikiTopics(`${text}\n${bpm}`, place);
  const nearby = surrounding.filter((item) => item.number !== verse)
    .sort((a, b) => Math.abs(a.number - verse) - Math.abs(b.number - verse))
    .flatMap((item) => findWikiTopics(item.text, { ...place, verse: item.number }));
  const book = withBook && WIKI_BOOKS[bookId] ? [{ titles: WIKI_BOOKS[bookId].split('|'), weight: 2 }] : [];
  const strong = own.filter((item) => item.weight === 3);
  const ordered = [
    ...strong,
    ...(strong.length ? [] : book),
    ...own.filter((item) => item.weight === 2),
    ...nearby.filter((item) => item.weight === 3),
    ...own.filter((item) => item.weight === 1),
  ];
  const chosen = [];
  for (const topic of ordered) {
    if (chosen.length === WIKI_MAX_ARTICLES || (chosen.length >= WIKI_USUAL_ARTICLES && !strong.includes(topic))) break;
    // Dois nomes podem levar ao mesmo artigo ("Segundo Templo" é também a reserva do Templo de Herodes).
    if (!chosen.some((item) => item.titles.some((title) => topic.titles.includes(title)))) chosen.push({ titles: topic.titles });
  }
  return chosen;
}

/**
 * Limpa e corta um resumo no fim de uma frase.
 * @param {unknown} extract Texto puro da Wikipédia.
 * @param {number} [limit] Tamanho máximo.
 * @returns {string} Resumo.
 */
export function cleanWikiExtract(extract, limit = WIKI_MAX_EXTRACT) {
  const text = String(extract ?? '')
    // Caracteres invisíveis e de controle, notas "[1]" e parênteses vazios que sobram das pronúncias.
    .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]+/g, ' ')
    .replace(/\[(?:\d+|carece de fontes[^\]]*)\]/gi, '')
    .replace(/\(\s*[;,:]*\s*\)/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,;:])/g, '$1')
    .trim();
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit);
  // Fim de frase: ponto seguido de espaço e maiúscula, sem parar em "a.C." nem em "séc.".
  let end = -1;
  for (const match of cut.matchAll(/(?<!\b(?:a|d|séc|c|ca|cap|Sr|St)|\.[A-Z])[.!?](?=\s+[\p{Lu}“"])/gu)) end = match.index + 1;
  return end > limit * 0.4 ? cut.slice(0, end) : `${cut.slice(0, cut.lastIndexOf(' ')).trim()}…`;
}

/**
 * Diz se uma página serve: existe, não é desambiguação e fala do mundo da Bíblia.
 * @param {object|undefined} page Página da API (formatversion=2).
 * @returns {boolean} true se servir.
 */
export function isUsefulWikiPage(page) {
  if (!page || page.missing || page.invalid || typeof page.extract !== 'string') return false;
  if (page.pageprops && 'disambiguation' in page.pageprops) return false;
  const extract = page.extract.trim();
  return extract.length >= 80 && !DISAMBIGUATION.test(extract.slice(0, 160)) && RELEVANT.test(extract);
}

/**
 * Endereço do pedido: o resumo inicial de vários artigos de uma vez, em texto puro.
 * @param {string[]} titles Títulos (até 20).
 * @returns {string} Endereço.
 */
export function wikiRequestUrl(titles) {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    formatversion: '2',
    // origin=* libera a leitura por qualquer site (CORS), sem cookies.
    origin: '*',
    redirects: '1',
    prop: 'extracts|pageprops',
    exintro: '1',
    explaintext: '1',
    exlimit: 'max',
    ppprop: 'disambiguation',
    titles: titles.join('|'),
  });
  return `${WIKI_API}?${params}`;
}

/**
 * Lê a resposta da API: título pedido → página, seguindo as normalizações e os redirecionamentos.
 * @param {unknown} data Resposta.
 * @param {string[]} titles Títulos pedidos.
 * @returns {Map<string, {title: string, extract: string}|null>} Artigo pronto por título (null = não serve).
 */
export function readWikiResponse(data, titles) {
  const query = data?.query ?? {};
  const next = new Map([...(query.normalized ?? []), ...(query.redirects ?? [])].map(({ from, to }) => [from, to]));
  const pages = new Map((query.pages ?? []).map((page) => [page.title, page]));
  return new Map(titles.map((title) => {
    let current = title;
    // No máximo três passos (normalização e dois redirecionamentos): nunca fica dando voltas.
    for (let step = 0; step < 3 && next.has(current); step += 1) current = next.get(current);
    const page = pages.get(current);
    return [title, isUsefulWikiPage(page) ? { title: page.title, extract: cleanWikiExtract(page.extract) } : null];
  }));
}

/**
 * Página do artigo, para o link da tela.
 * @param {string} title Título.
 * @returns {string} Endereço.
 */
export function wikiPageUrl(title) {
  return `https://pt.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`;
}

/**
 * Texto dos artigos para o pedido à IA, um por linha: "[Jafa] resumo".
 * @param {Array<{title: string, extract: string}>} articles Artigos.
 * @returns {string} Texto (vazio sem artigos).
 */
export function formatWikiArticles(articles) {
  return articles.map(({ title, extract }) => `[${title}] ${extract}`).join('\n');
}

/**
 * Cria quem busca os artigos, com memória no aparelho. Nunca lança erro: sem resposta, devolve [].
 * @param {{fetchImpl?: typeof fetch, storage?: Storage|null, now?: () => number, timeoutMs?: number}} [options] Dependências.
 * @returns {{forVerse: (input: object, signal?: AbortSignal) => Promise<Array<{title: string, extract: string, url: string}>>}} Busca.
 */
export function createWikiStore({
  fetchImpl = (...args) => globalThis.fetch(...args),
  storage = null,
  now = () => Date.now(),
  timeoutMs = WIKI_TIMEOUT_MS,
} = {}) {
  /** Resumos guardados que ainda valem: título pedido → {em, artigo}. */
  const readCache = () => {
    try {
      const saved = JSON.parse(storage?.getItem(WIKI_CACHE_KEY) || '{}');
      return new Map(Object.entries(saved).filter(([, item]) => item && now() - item.em < WIKI_CACHE_MS && now() >= item.em
        && (item.artigo === null || (typeof item.artigo?.title === 'string' && typeof item.artigo?.extract === 'string'))));
    } catch {
      return new Map();
    }
  };
  const writeCache = (cache) => {
    try {
      // Só os mais recentes ficam guardados.
      const items = [...cache].sort((a, b) => b[1].em - a[1].em).slice(0, WIKI_CACHE_LIMIT);
      storage?.setItem(WIKI_CACHE_KEY, JSON.stringify(Object.fromEntries(items)));
    } catch {
      // Sem espaço ou sem armazenamento: só não guarda.
    }
  };

  /**
   * Artigos de um versículo.
   * @param {object} input Veja chooseWikiTopics.
   * @param {AbortSignal} [signal] Cancelamento (a pessoa fechou o estudo).
   * @returns {Promise<Array<{title: string, extract: string, url: string}>>} Até WIKI_MAX_ARTICLES artigos.
   */
  async function forVerse(input, signal) {
    const topics = chooseWikiTopics(input);
    if (!topics.length) return [];
    const cache = readCache();
    const missing = [...new Set(topics.flatMap((topic) => topic.titles))].filter((title) => !cache.has(title)).slice(0, 20);
    if (missing.length) {
      const controller = new AbortController();
      const stop = () => controller.abort();
      const timer = setTimeout(stop, timeoutMs);
      signal?.addEventListener('abort', stop, { once: true });
      if (signal?.aborted) stop();
      try {
        const response = await fetchImpl(wikiRequestUrl(missing), { signal: controller.signal, credentials: 'omit', referrerPolicy: 'strict-origin-when-cross-origin' });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        if (data?.error || !data?.query) throw new Error(data?.error?.code || 'resposta vazia');
        for (const [title, article] of readWikiResponse(data, missing)) cache.set(title, { em: now(), artigo: article });
        writeCache(cache);
      } catch (error) {
        // Segue com o que estiver guardado (ou sem nada).
        console.info('[wikipédia] Sem os artigos agora; o estudo segue sem eles.', error?.message);
      } finally {
        clearTimeout(timer);
        signal?.removeEventListener('abort', stop);
      }
    }
    const articles = [];
    for (const topic of topics) {
      const article = topic.titles.map((title) => cache.get(title)?.artigo).find(Boolean);
      // Dois assuntos podem acabar no mesmo artigo por redirecionamento.
      if (article && !articles.some((item) => item.title === article.title)) articles.push({ ...article, url: wikiPageUrl(article.title) });
    }
    return articles;
  }

  return { forVerse };
}
