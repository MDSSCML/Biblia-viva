// Gera data/versiculos-notificacao.json: os versículos do "Seu momento de hoje" e da notificação diária, com
// o texto exato da BPM (corpus/por-bpm.usfx.xml). A lista, com os temas e as palavras escritas para cada um,
// está em tools/versiculos-do-momento.mjs.
//
// Uso (na pasta do projeto):  node tools/gerar-versiculos-notificacao.mjs
//
// O gerador para com um aviso quando algo está errado: versículo que não existe, frase cortada, tema ou
// assunto desconhecido, texto comprido demais ou versículo repetido.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { endsSentence } from '../src/daily-word.mjs';
import { SUBJECTS } from '../src/moment-learning.mjs';
import { PRAYERS } from '../src/moment-texts.mjs';
import { readBpmCorpus } from '../test/usfx-corpus.mjs';
import { VERSICULOS } from './versiculos-do-momento.mjs';

/** Limite do versículo: cabe na tela do passo "Respire" e na notificação aberta. */
const MAX_VERSICULO = 330;
/** Limite do trecho: uma leitura de cerca de um minuto. */
const MAX_TRECHO = 1300;
/** Limite da frase de contexto: duas linhas no celular. */
const MAX_CONTEXTO = 110;
/** Limite da palavra escrita para o versículo: lida em cerca de quinze segundos. */
const MAX_PALAVRA = 250;

const xml = readFileSync(new URL('../corpus/por-bpm.usfx.xml', import.meta.url), 'utf8');
// Nome do livro como o app mostra (o mesmo <toc level="2"> que o app lê).
const names = new Map([...xml.matchAll(/<book id="([^"]+)">[\s\S]*?<toc level="2">([^<]+)<\/toc>/g)]
  .map((match) => [match[1], match[2].trim()]));
const corpus = readBpmCorpus(xml);

/**
 * O versículo começa uma frase? Vale também depois de dois-pontos ou ponto e vírgula, quando começa com
 * maiúscula ou aspas (a fala que vem depois de "disse:").
 */
function startsSentence(verses, index) {
  const before = verses[index - 1]?.text;
  if (before === undefined || endsSentence(before)) return true;
  return /[:;][”"’'\s]*$/.test(before) && /^[“‘\s]*\p{Lu}/u.test(verses[index].text);
}

/** Confere uma linha da lista e monta o registro com os textos da BPM. */
function montar([reference, first, last, theme, subjects, context, word]) {
  const [code, endText] = reference.split('-');
  const [bookId, chapter, number] = code.split('.');
  const start = Number(number);
  const end = endText ? Number(endText) : start;
  const verses = corpus.get(bookId)?.get(Number(chapter)) ?? [];
  const position = (value) => verses.findIndex((item) => item.number === value);
  if ([start, end, first, last].some((value) => position(value) < 0) || first > start || last < end || end < start) {
    throw new Error(`Versículo ou trecho errado em ${reference}: ${first} a ${last}`);
  }
  for (const [name, from, to] of [['O versículo', start, end], ['O trecho', first, last]]) {
    if (!startsSentence(verses, position(from))) throw new Error(`${name} de ${reference} começa no meio da frase.`);
    if (!endsSentence(verses[position(to)].text)) throw new Error(`${name} de ${reference} termina no meio da frase.`);
  }
  const between = (from, to) => verses.slice(position(from), position(to) + 1).map((item) => ({ number: item.number, text: item.text }));
  const passage = between(first, last);
  const text = between(start, end).map((item) => item.text).join(' ');
  if (!PRAYERS[theme]) throw new Error(`Tema sem oração em ${reference}: ${theme}`);
  const list = subjects.split(' ');
  for (const subject of list) if (!SUBJECTS[subject]) throw new Error(`Assunto desconhecido em ${reference}: ${subject}`);
  const size = passage.reduce((total, item) => total + item.text.length, 0);
  for (const [name, length, limit] of [
    ['versículo', text.length, MAX_VERSICULO], ['trecho', size, MAX_TRECHO], ['contexto', context.length, MAX_CONTEXTO], ['palavra', word.length, MAX_PALAVRA],
  ]) {
    if (length > limit) throw new Error(`${reference}: ${name} com ${length} letras (o limite é ${limit}).`);
  }
  return {
    code,
    ...(end > start ? { end } : {}),
    reference: `${names.get(bookId) ?? bookId} ${Number(chapter)}:${start}${end > start ? `–${end}` : ''}`,
    text,
    theme,
    subjects: list,
    context,
    word,
    passage,
  };
}

/**
 * Ordem dos dias da lista comum: nunca o mesmo tema nem o mesmo livro em dias seguidos (nem do último para o
 * primeiro). Pega sempre do tema com mais versículos sobrando, então os temas ficam espalhados o ano todo. A
 * conta é fixa: a mesma lista dá sempre a mesma ordem.
 */
function ordenar(items) {
  const left = [...items];
  const order = [];
  const book = (item) => item.code.split('.')[0];
  while (left.length) {
    const recent = order.slice(-2);
    const amounts = new Map();
    const books = new Map();
    for (const item of left) {
      amounts.set(item.theme, (amounts.get(item.theme) ?? 0) + 1);
      books.set(book(item), (books.get(book(item)) ?? 0) + 1);
    }
    // O tema pesa mais; dentro dele, o livro com mais versículos sobrando (os Salmos não se juntam no fim).
    const score = (item) => amounts.get(item.theme) + books.get(book(item)) / 1000
      - (recent.at(-1)?.theme === item.theme ? 1000 : 0) - (recent.at(-2)?.theme === item.theme ? 100 : 0)
      - (recent.at(-1) && book(recent.at(-1)) === book(item) ? 1000 : 0) - (recent.at(-2) && book(recent.at(-2)) === book(item) ? 100 : 0);
    let best = 0;
    for (let index = 1; index < left.length; index += 1) if (score(left[index]) > score(left[best])) best = index;
    order.push(...left.splice(best, 1));
  }
  return order;
}

const lista = ordenar(VERSICULOS.map(montar));
if (new Set(lista.map((item) => item.code)).size !== lista.length) throw new Error('Há versículo repetido na lista.');

mkdirSync(new URL('../data/', import.meta.url), { recursive: true });
// Um registro por linha: arquivo menor, e cada mudança aparece sozinha no git.
writeFileSync(
  new URL('../data/versiculos-notificacao.json', import.meta.url),
  `[\r\n${lista.map((item) => `  ${JSON.stringify(item)}`).join(',\r\n')}\r\n]\r\n`,
);
console.log(`${lista.length} versículos em data/versiculos-notificacao.json`);
