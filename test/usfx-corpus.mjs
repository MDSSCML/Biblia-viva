// Leitor do arquivo BPM (USFX) para os testes, sem navegador.
// Faz o mesmo que loadSearchCorpus em src/app.mjs: ignora notas, referências e títulos,
// junta o texto de cada versículo e guarda quais pedaços são falas de Jesus (<wj>).
// Não termina em .test.mjs de propósito: é um ajudante, não um teste.

import { readFileSync } from 'node:fs';
import { normalizeParts } from '../src/conversation.mjs';

// Elementos cujo texto não faz parte do versículo (os mesmos ignorados pelo app).
const IGNORED = /<(f|x|fig|id|ide|h|toc|rem|s|r|mt)\b[^>]*?(?:\/>|>[\s\S]*?<\/\1>)/g;
// Peças do XML que importam para montar os versículos.
const TOKEN = /<book id="([^"]+)">|<c id="([^"]+)"\s*\/>|<v id="([^"]+)"[^>]*\/>|<ve\s*\/>|<wj\b[^>]*>|<\/wj>|<[^>]+>|[^<]+/g;

/**
 * Troca as entidades XML básicas pelo caractere (o DOMParser do navegador faz o mesmo).
 * @param {string} text Texto do XML.
 * @returns {string} Texto decodificado.
 */
function decodeEntities(text) {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

/**
 * Lê o corpus inteiro: livros > capítulos > versículos (texto e partes com/sem Jesus).
 * @param {string} [source] Conteúdo do XML (por padrão, o arquivo do projeto).
 * @returns {Map<string, Map<number, Array<{number: number, text: string, parts: Array<{text: string, jesus: boolean}>}>>>} Livros.
 */
export function readBpmCorpus(source = readFileSync(new URL('../corpus/por-bpm.usfx.xml', import.meta.url), 'utf8')) {
  const books = new Map();
  let chapters = null;
  let verses = null;
  let verse = null;
  let jesusDepth = 0;

  // Fecha o versículo aberto, limpando os espaços como o app faz.
  const finishVerse = () => {
    if (verse) {
      const parts = normalizeParts(verse.rawParts);
      const text = parts.map((part) => part.text).join('');
      if (text) {
        // Palavras do jeito que os planos de leitura sempre contaram: a vírgula ou a aspa solta que a nota de
        // rodapé deixava (" ,") valia uma. Mudar a conta mudaria os dias dos planos de quem já começou.
        const raw = verse.rawParts.map((part) => part.text).join('').replace(/\s+/g, ' ');
        const loose = (raw.match(/(?<=\S) (?:[,.;:!?](?!\.)|(?<![”’] )[”’](?=\s*$|[,.;:!?”’]))/g) ?? []).length;
        verses.push({ number: verse.number, text, parts, words: text.split(/\s+/).filter(Boolean).length + loose });
      }
    }
    verse = null;
  };

  for (const match of source.replace(IGNORED, ' ').matchAll(TOKEN)) {
    const [token, bookId, chapterId, verseId] = match;
    if (bookId) {
      finishVerse();
      chapters = new Map();
      books.set(bookId, chapters);
    } else if (chapterId) {
      finishVerse();
      verses = [];
      chapters.set(Number(chapterId), verses);
    } else if (verseId) {
      finishVerse();
      const number = Number.parseInt(verseId, 10);
      verse = verses && Number.isInteger(number) ? { number, rawParts: [] } : null;
    } else if (/^<ve\s*\/>$/.test(token)) {
      finishVerse();
    } else if (token.startsWith('<wj')) {
      jesusDepth += 1;
    } else if (token === '</wj>') {
      jesusDepth = Math.max(0, jesusDepth - 1);
    } else if (!token.startsWith('<') && verse) {
      verse.rawParts.push({ text: decodeEntities(token), jesus: jesusDepth > 0 });
    }
  }
  finishVerse();
  return books;
}
