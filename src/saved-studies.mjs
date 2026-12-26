import { versionField, versionOf } from './bible-versions.mjs';
import { readDbKey, updateDbKey } from './plan-store.mjs';
import {
  cleanSermonChoice, countWords, mistakeLead, readSermonText, renewLead, sermonKind, sermonLabel, spokenMinutes, SERMON_LIMITS,
} from './sermon.mjs';
import { breakParagraphs, quoteVerseWords } from './sermon-speech.mjs';
import { quoteVerse, readStudyPiece, readVerseStudy, splitPhraseParagraphs } from './study-ui.mjs';

/**
 * Estudos do "versículo a fundo" guardados no aparelho.
 *
 * - Cada explicação pronta é guardada sozinha, para abrir de novo sem internet e sem pedir à IA.
 * - Ficam no IndexedDB (banco "biblia-viva", tabela "estado", chave "estudos"), e não no localStorage:
 *   100 textos longos encheriam o espaço dos favoritos e anotações.
 * - Um estudo por versículo e versão: gerar de novo troca o anterior.
 * - A mini pregação (src/sermon.mjs) entra na mesma lista, com o campo `sermon`: uma por versículo, versão,
 *   culto e minutos. Ela nunca toma o lugar do estudo.
 * - Guarda o texto da IA como veio. A tela é montada na hora de abrir, então uma melhoria no jeito de
 *   mostrar vale também para os estudos antigos.
 * - Não vão para servidor nenhum: ficam fora do backup, da troca de aparelho e da cópia na nuvem.
 */

/** Chave no banco do app. */
export const STUDIES_KEY = 'estudos';
/** Quantos estudos ficam guardados; passando disso, os mais antigos saem. */
export const MAX_STUDIES = 100;
/** Maior texto aceito (um estudo tem uns 6 mil caracteres): protege o aparelho de um dado estragado. */
const MAX_STUDY_LENGTH = 60000;
/** Maior versículo aceito. */
const MAX_VERSE_LENGTH = 4000;
/** Começo do endereço dos artigos: um link guardado nunca leva para outro site. */
const WIKI_URL = 'https://pt.wikipedia.org/';

/** Número inteiro a partir de 1? */
const isCount = (value) => Number.isInteger(value) && value >= 1;
/** Texto preenchido e dentro do limite? */
const isText = (value, limit) => typeof value === 'string' && value.trim() !== '' && value.length <= limit;

/**
 * Identificação de um estudo: o versículo e a versão do texto ("JON.3.3:BPM"); na mini pregação, também o
 * culto e os minutos ("JON.3.3:BPM+jovens-10").
 * @param {{bookId?: string, chapter: number, verse?: {number: number}, version?: string, sermon?: {kind: string, minutes: number}}} target Versículo escolhido.
 * @returns {string|null} Identificação, ou null quando não é um versículo (capítulo inteiro).
 */
export function studyId(target) {
  if (!target?.bookId || !target.verse) return null;
  const choice = cleanSermonChoice(target.sermon);
  return `${target.bookId}.${target.chapter}.${target.verse.number}:${versionOf(target.version).id}${choice ? `+${choice.kind}-${choice.minutes}` : ''}`;
}

/**
 * Passagem ligada só com os campos usados na tela; o que não for válido fica de fora.
 * @param {object} ref Referência.
 * @returns {object|null} Referência limpa, ou null.
 */
function cleanRef(ref) {
  if (!ref || !isText(ref.book, 10) || !isCount(ref.chapter) || !isCount(ref.verse)) return null;
  return {
    book: ref.book, chapter: ref.chapter, verse: ref.verse,
    // Fim do trecho; sem ele, é um versículo só.
    endChapter: isCount(ref.endChapter) ? ref.endChapter : ref.chapter,
    endVerse: isCount(ref.endVerse) ? ref.endVerse : ref.verse,
  };
}

/**
 * Dados da mini pregação: culto, minutos, título e a verdade em uma frase.
 * @param {unknown} value Dado guardado.
 * @returns {{kind: string, minutes: number, title: string, truth: string}|null} Dados limpos, ou null.
 */
function cleanSermon(value) {
  const choice = cleanSermonChoice(value);
  if (!choice) return null;
  const text = (field, limit) => (isText(field, limit) ? field.trim() : '');
  return {
    ...choice,
    title: text(value.title, SERMON_LIMITS.field),
    truth: text(value.truth, SERMON_LIMITS.field),
  };
}

/**
 * Confere um estudo lido do aparelho (ou recém-criado) e monta uma cópia limpa.
 * @param {object} value Dado guardado.
 * @returns {object|null} Estudo pronto para usar, ou null quando falta algo essencial.
 */
function cleanStudy(value) {
  if (!value || typeof value !== 'object') return null;
  const { bookId, bookName, chapter, number, text, study, createdAt } = value;
  if (!isText(bookId, 10) || !isText(bookName, 60) || !isCount(chapter) || !isCount(number)) return null;
  if (!isText(text, MAX_VERSE_LENGTH) || !isText(study, MAX_STUDY_LENGTH)) return null;
  if (!Number.isFinite(createdAt) || createdAt <= 0) return null;
  const version = versionOf(value.version).id;
  const sermon = cleanSermon(value.sermon);
  // Pregação com culto ou tempo que o app não conhece: não vira estudo por engano.
  if (value.sermon && !sermon) return null;
  return {
    // A identificação é sempre recalculada: não depende do que estava gravado.
    id: studyId({ bookId, chapter, verse: { number }, version, sermon }),
    bookId, bookName, chapter, number, text,
    version, study, createdAt,
    // Só na mini pregação.
    ...(sermon ? { sermon } : {}),
    refs: Array.isArray(value.refs) ? value.refs.map(cleanRef).filter(Boolean) : [],
    articles: Array.isArray(value.articles)
      ? value.articles
        .filter((article) => isText(article?.title, 200) && isText(article?.url, 600) && article.url.startsWith(WIKI_URL))
        .map(({ title, url }) => ({ title, url }))
      : [],
  };
}

/**
 * Cria o estudo a guardar a partir da resposta da IA.
 * @param {object} data Dados.
 * @param {{bookId: string, bookName: string, chapter: number, verse: {number: number, text: string}, version?: string}} data.target Versículo.
 * @param {string} data.study Texto da IA, como veio.
 * @param {Array<object>} [data.refs] Passagens ligadas que foram no pedido (para o cartão das Ligações).
 * @param {Array<{title: string, url: string}>} [data.articles] Artigos da Wikipédia consultados.
 * @param {{kind: string, minutes: number, title: string, truth: string}} [data.sermon] Dados da mini pregação.
 * @param {number} [data.now] Agora, em milissegundos (trocável nos testes).
 * @returns {object|null} Estudo, ou null quando o versículo veio incompleto.
 */
export function createStudy({ target, study, refs = [], articles = [], sermon, now = Date.now() }) {
  return cleanStudy({
    bookId: target?.bookId,
    bookName: target?.bookName,
    chapter: target?.chapter,
    number: target?.verse?.number,
    text: target?.verse?.text,
    version: target?.version,
    study, refs, articles, sermon,
    createdAt: now,
  });
}

/**
 * Lê a lista guardada: tira o que não é válido, deixa um por versículo e versão (o mais novo),
 * do mais recente para o mais antigo, até MAX_STUDIES.
 * @param {unknown} value Registro do banco ({ version, items }).
 * @returns {Array<object>} Estudos.
 */
export function normalizeStudies(value) {
  const items = Array.isArray(value?.items) ? value.items : [];
  const seen = new Set();
  return items
    .map(cleanStudy)
    .filter(Boolean)
    .sort((a, b) => b.createdAt - a.createdAt)
    .filter((item) => !seen.has(item.id) && seen.add(item.id))
    .slice(0, MAX_STUDIES);
}

/**
 * Procura o estudo de um versículo.
 * @param {Array<object>} studies Estudos.
 * @param {object} target Versículo escolhido (com a versão).
 * @returns {object|null} Estudo guardado ou null.
 */
export function findStudy(studies, target) {
  const id = studyId(target);
  return id ? studies.find((item) => item.id === id) ?? null : null;
}

/**
 * Refaz o alvo da janela do estudo a partir do que está guardado.
 * @param {object} item Estudo.
 * @returns {object} Versículo no formato de openStudy (app.mjs).
 */
export function studyTarget(item) {
  return {
    bookId: item.bookId,
    bookName: item.bookName,
    chapter: item.chapter,
    verse: { number: item.number, text: item.text },
    ...versionField(item.version),
    ...(item.sermon ? { sermon: { kind: item.sermon.kind, minutes: item.sermon.minutes } } : {}),
  };
}

/**
 * Mini pregações guardadas de um versículo, na versão lida, da mais nova para a mais antiga.
 * @param {Array<object>} studies Estudos.
 * @param {object} target Versículo escolhido.
 * @returns {Array<object>} Pregações.
 */
export function findSermons(studies, target) {
  const id = studyId({ ...target, sermon: null });
  return id ? studies.filter((item) => item.sermon && item.id.startsWith(`${id}+`)) : [];
}

/** Referência de um estudo: "Jonas 3:3". */
export const studyReference = (item) => `${item.bookName} ${item.chapter}:${item.number}`;

/** Texto sem acentos e em minúsculas, com os espaços juntos. */
const plain = (text) => String(text ?? '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/\s+/g, ' ')
  .trim();

/**
 * Filtra os estudos por palavras: todas precisam aparecer na referência, no versículo ou na explicação,
 * sem diferenciar acentos nem maiúsculas.
 * @param {Array<object>} studies Estudos.
 * @param {string} query O que a pessoa digitou.
 * @returns {Array<object>} Estudos achados, na mesma ordem.
 */
export function searchStudies(studies, query) {
  const words = plain(query).split(' ').filter(Boolean);
  if (!words.length) return studies;
  return studies.filter((item) => {
    // Na pregação, também o culto e o título: "jovens" acha todas as de jovens.
    const sermon = item.sermon ? `pregação ${sermonKind(item.sermon.kind).label} ${item.sermon.title} ${item.sermon.truth}` : '';
    const content = plain(`${studyReference(item)} ${item.text} ${item.study} ${sermon}`);
    return words.every((word) => content.includes(word));
  });
}

/**
 * Data do estudo no calendário do aparelho: "hoje", "ontem", "24 de dezembro" (com o ano, se for outro).
 * @param {number} createdAt Quando foi feito.
 * @param {Date} [now] Agora (trocável nos testes).
 * @returns {string} Data por extenso, em minúsculas.
 */
export function studyDateLabel(createdAt, now = new Date()) {
  const date = new Date(createdAt);
  // Conta dias do calendário, e não 24 horas: 23h de ontem é "ontem" mesmo à 1h da manhã.
  const day = (value) => Date.UTC(value.getFullYear(), value.getMonth(), value.getDate()) / 86400000;
  const days = day(now) - day(date);
  if (days === 0) return 'hoje';
  if (days === 1) return 'ontem';
  return date.toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'long',
    ...(date.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }),
  });
}

/* ---------- Texto para copiar e enviar ---------- */

/**
 * Lê uma mini pregação guardada, pronta para a tela e para enviar. A que foi guardada quando a IA mandava cada parte num
 * bloco só também sai em parágrafos curtos, com aspas nas palavras do versículo e com a ponte de agora antes do engano. Do
 * que a IA escreveu, só mudam os tropeços conhecidos (SLIPS, em sermon.mjs).
 * @param {object} item Pregação.
 * @returns {{title: string, truth: string, label: string, paragraphs: string[], questions: string[], words: number, minutes: number}}
 *   Título (o da IA, ou o versículo), verdade, culto, texto, perguntas, palavras e minutos de fala de verdade.
 */
export function readSermon(item) {
  const { paragraphs: saved, questions } = readSermonText(item.study);
  const bridge = mistakeLead(studyReference(item), item.sermon.kind);
  const paragraphs = [...breakParagraphs(saved.slice(0, -1)), ...breakParagraphs(saved.slice(-1), { prayer: true })]
    .map((paragraph) => quoteVerseWords(renewLead(paragraph, bridge), item.text));
  const words = countWords(paragraphs.join(' '));
  return {
    title: item.sermon.title || `Mini pregação em ${studyReference(item)}`,
    truth: item.sermon.truth,
    label: sermonLabel(item.sermon),
    paragraphs, questions, words,
    minutes: spokenMinutes(words),
  };
}

/** Partes que entram no resumo, nesta ordem. */
const SUMMARY_TITLES = ['Sentido do versículo', 'Para hoje'];

/**
 * Texto de uma parte do estudo para uma mensagem. No Frase por frase, o trecho fica numa linha e a
 * explicação na de baixo, como na tela.
 * @param {{title: string, text: string, subsections: Array<{title: string, text: string}>}} section Parte.
 * @param {string} verseText Versículo estudado.
 * @returns {string} Texto.
 */
function sectionText(section, verseText) {
  const body = section.title === 'Frase por frase'
    ? splitPhraseParagraphs(section.text).map((paragraph) => {
      const piece = readStudyPiece(paragraph, verseText);
      return piece ? `${piece.excerpt}\n${piece.explanation}` : paragraph;
    }).join('\n\n')
    : section.text;
  return [body, ...section.subsections.map(({ title, text }) => `${title}\n${text}`)]
    .map((part) => part.trim())
    .filter(Boolean)
    .join('\n\n');
}

/**
 * Trecho "Para hoje" (ou, sem ele, o "Sentido do versículo") que vai no cartão de imagem.
 * @param {object} item Estudo.
 * Na mini pregação, vai a verdade em uma frase.
 * @returns {{title: string, text: string}|null} Parte, ou null quando o estudo não tem nenhuma das duas.
 */
export function studyCardSection(item) {
  // Pregação: a verdade em uma frase cabe na imagem; o texto inteiro, não.
  if (item.sermon) return item.sermon.truth ? { title: 'A mensagem', text: item.sermon.truth } : null;
  const sections = readVerseStudy(item.study, item.text);
  for (const title of [...SUMMARY_TITLES].reverse()) {
    const section = sections.find((part) => part.title === title);
    const text = section ? sectionText(section, item.text) : '';
    if (text) return { title, text: text.replace(/\s*\n\s*/g, ' ') };
  }
  return null;
}

/**
 * Texto da mini pregação para copiar ou enviar.
 * @param {object} item Pregação.
 * @param {{kind: 'resumo'|'inteiro', link: string, heading: (text: string) => string}} options Opções de formatStudyText.
 * @returns {string} Texto pronto.
 */
function formatSermonText(item, { kind, link, heading }) {
  const sermon = readSermon(item);
  const parts = [heading(sermon.title), `${heading(studyReference(item))}\n${quoteVerse(item.text)}`];
  if (kind === 'resumo' && sermon.truth) {
    parts.push(sermon.truth);
  } else {
    parts.push(...sermon.paragraphs);
    if (sermon.questions.length) parts.push(`${heading('Para conversar')}\n${sermon.questions.map((question, index) => `${index + 1}. ${question}`).join('\n')}`);
    if (item.articles.length) {
      parts.push(`${item.articles.length === 1 ? 'Artigo da Wikipédia consultado' : 'Artigos da Wikipédia consultados'}: ${item.articles.map(({ title }) => title).join(', ')}.`);
    }
  }
  parts.push(`Texto bíblico: ${versionOf(item.version).compartilhar}.\nMini pregação feita com IA no Bíblia Viva; confira na sua Bíblia.`);
  if (link) parts.push(link);
  return parts.join('\n\n');
}

/**
 * Monta o texto do estudo para copiar ou enviar: versículo, explicação, versão do texto, aviso de que a
 * explicação é da IA e o link do app. Nunca leva anotações da pessoa.
 * @param {object} item Estudo.
 * @param {{kind?: 'resumo'|'inteiro', link?: string, bold?: boolean}} [options] kind: só o resumo ou tudo;
 *   link: endereço no fim; bold: títulos entre asteriscos (negrito nos aplicativos de mensagem).
 * @returns {string} Texto pronto.
 */
export function formatStudyText(item, { kind = 'inteiro', link = '', bold = false } = {}) {
  const heading = (text) => (bold ? `*${text}*` : text);
  if (item.sermon) return formatSermonText(item, { kind, link, heading });
  const sections = readVerseStudy(item.study, item.text);
  // Resumo: só o sentido e a aplicação. Se a IA não deu nenhum dos dois, vai o estudo inteiro.
  const summary = SUMMARY_TITLES
    .map((title) => sections.find((section) => section.title === title))
    .filter(Boolean);
  const chosen = kind === 'resumo' && summary.length ? summary : sections;
  const parts = [`${heading(studyReference(item))}\n${quoteVerse(item.text)}`];
  for (const section of chosen) {
    parts.push(`${heading(section.title)}\n${sectionText(section, item.text)}`);
  }
  if (chosen !== summary && item.articles.length) {
    parts.push(`${item.articles.length === 1 ? 'Artigo da Wikipédia consultado' : 'Artigos da Wikipédia consultados'}: ${item.articles.map(({ title }) => title).join(', ')}.`);
  }
  parts.push(`Texto bíblico: ${versionOf(item.version).compartilhar}.\nExplicação feita com IA no Bíblia Viva; confira na sua Bíblia.`);
  if (link) parts.push(link);
  return parts.join('\n\n');
}

/* ---------- Leitura e gravação no aparelho ---------- */

/**
 * Lê os estudos guardados.
 * @param {{indexedDBImpl?: IDBFactory}} [options] Dependências.
 * @returns {Promise<Array<object>>} Estudos (vazio quando não há ou o navegador não deixa ler).
 */
export async function loadStudies(options) {
  return normalizeStudies(await readDbKey(STUDIES_KEY, options));
}

/**
 * Troca a lista dentro de uma transação só (lê e grava juntos): duas abas gravando ao mesmo tempo não
 * apagam o estudo uma da outra.
 * @param {(items: Array<object>) => Array<object>} change Recebe a lista atual e devolve a nova.
 * @param {{indexedDBImpl?: IDBFactory}} [options] Dependências.
 * @returns {Promise<Array<object>|null>} Lista gravada, ou null se não gravou.
 */
async function changeStudies(change, options) {
  let items = null;
  const saved = await updateDbKey(STUDIES_KEY, (current) => {
    items = normalizeStudies({ items: change(normalizeStudies(current)) });
    return { version: 1, items };
  }, options);
  return saved ? items : null;
}

/**
 * Guarda um estudo (troca o do mesmo versículo e versão).
 * @param {object} item Estudo de createStudy.
 * @param {{indexedDBImpl?: IDBFactory}} [options] Dependências.
 * @returns {Promise<Array<object>|null>} Lista atual, ou null se não deu para guardar.
 */
export function saveStudy(item, options) {
  return changeStudies((items) => [item, ...items.filter(({ id }) => id !== item.id)], options);
}

/**
 * Apaga um estudo.
 * @param {string} id Identificação.
 * @param {{indexedDBImpl?: IDBFactory}} [options] Dependências.
 * @returns {Promise<Array<object>|null>} Lista atual, ou null se não deu para apagar.
 */
export function deleteStudy(id, options) {
  return changeStudies((items) => items.filter((item) => item.id !== id), options);
}
