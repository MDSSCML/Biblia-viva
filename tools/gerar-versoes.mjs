// Gera data/versoes/<ID>.json: o texto das versões da Bíblia (além da BPM) no formato compacto que
// o app lê (veja src/bible-versions.mjs). Só versões de domínio público ou com licença aberta.
//
// Fonte: os USFX do projeto seven1m/open-bibles, no mesmo commit fixado do corpus da BPM
// (3c3298f0e12b14f279c3080851e07745d8403d0a; veja corpus/README.md e data/versoes/README.md).
// Baixe os arquivos listados em "fonte" no catálogo (por-onbv.usfx.xml, por-blivre.usfx.xml,
// por-arc1911.usfx.xml) para uma pasta e rode, na pasta do projeto:
//
//   node tools/gerar-versoes.mjs caminho/da/pasta
//
// O que o script faz com cada arquivo (é isto que os créditos chamam de "adaptado"):
// - confere o hash do Git (blob) com o do catálogo: arquivo diferente para tudo, sem gravar nada;
// - lê os versículos do mesmo jeito que o app lê a BPM (test/usfx-corpus.mjs): tira notas de rodapé,
//   referências, títulos de seção e de livro, e junta o texto de cada versículo;
// - fica só com os 66 livros do leitor, na ordem da Bíblia;
// - põe o espaço que falta depois da pontuação entre duas palavras ("seguinte.O" → "seguinte. O",
//   "nome,diz" → "nome, diz") e entre duas palavras coladas ("sobrenomeTadeu"). Na cópia fixada,
//   isso só acontece na Bíblia Livre (cerca de 330 lugares, erros de digitação da exportação);
//   nenhuma letra é trocada;
// - confere com a BPM: os mesmos livros e capítulos; mostra os versículos que só uma das duas tem.
// O teste test/versoes.test.mjs confere os arquivos gerados.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { readBpmCorpus } from '../test/usfx-corpus.mjs';
import { CROSS_REF_BOOKS } from '../src/cross-refs.mjs';
import { BIBLE_VERSIONS, packVersion } from '../src/bible-versions.mjs';

const pastaFonte = process.argv[2];
if (!pastaFonte) {
  console.error('Uso: node tools/gerar-versoes.mjs caminho/da/pasta/com/os/usfx');
  process.exit(1);
}

/**
 * Hash do Git de um arquivo (o mesmo que "git hash-object"), para conferir a cópia baixada.
 * @param {Buffer} bytes Conteúdo.
 * @returns {string} SHA-1 em hexadecimal.
 */
function gitBlobHash(bytes) {
  return createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
}

/**
 * Põe os espaços que faltam (só espaços: nenhuma letra ou pontuação muda).
 * @param {string} text Texto do versículo.
 * @returns {string} Texto com os espaços.
 */
function fixSpacing(text) {
  return text
    .replace(/(\p{L})([.,;:!?])(?=\p{L}|\()/gu, '$1$2 ')
    .replace(/(\p{Ll})(?=\p{Lu}\p{Ll})/gu, '$1 ');
}

/**
 * Livros do USFX lido, na ordem da Bíblia, no formato de packVersion.
 * @param {Map<string, Map<number, Array<{number: number, text: string}>>>} corpus Saída de readBpmCorpus.
 * @returns {Array<{id: string, chapters: Array<{chapter: number, verses: Array<{number: number, text: string}>}>}>} Livros.
 */
function canonicalBooks(corpus) {
  return CROSS_REF_BOOKS.filter((id) => corpus.has(id)).map((id) => ({
    id,
    chapters: [...corpus.get(id)].map(([chapter, verses]) => ({
      chapter,
      verses: verses.map(({ number, text }) => ({ number, text: fixSpacing(text) })),
    })),
  }));
}

const bpm = readBpmCorpus();
const pastaSaida = new URL('../data/versoes/', import.meta.url);
mkdirSync(pastaSaida, { recursive: true });
let problemas = 0;

for (const version of BIBLE_VERSIONS.filter((item) => item.fonte)) {
  const caminho = join(pastaFonte, version.fonte.arquivo);
  const bytes = readFileSync(caminho);
  const hash = gitBlobHash(bytes);
  if (hash !== version.fonte.blob) {
    console.error(`${version.id}: ${caminho} não é a cópia fixada (hash ${hash}, esperado ${version.fonte.blob}). Nada foi gravado.`);
    problemas += 1;
    continue;
  }
  const books = canonicalBooks(readBpmCorpus(bytes.toString('utf8')));

  // Conferência com a BPM: os mesmos livros e capítulos; versículos diferentes só são mostrados.
  const faltamLivros = CROSS_REF_BOOKS.filter((id) => !books.some((book) => book.id === id));
  const capitulosDiferentes = books.filter((book) => bpm.get(book.id)?.size !== book.chapters.length).map((book) => book.id);
  const soNaBpm = [];
  const soNaVersao = [];
  let versiculos = 0;
  for (const book of books) {
    for (const { chapter, verses } of book.chapters) {
      versiculos += verses.length;
      const daVersao = new Set(verses.map((verse) => verse.number));
      const daBpm = new Set((bpm.get(book.id)?.get(chapter) ?? []).map((verse) => verse.number));
      for (const number of daBpm) if (!daVersao.has(number)) soNaBpm.push(`${book.id} ${chapter}:${number}`);
      for (const number of daVersao) if (!daBpm.has(number)) soNaVersao.push(`${book.id} ${chapter}:${number}`);
      for (const verse of verses) {
        if (/[<>\u0000-\u001f]/.test(verse.text)) {
          console.error(`${version.id} ${book.id} ${chapter}:${verse.number}: sobrou marcação no texto: ${verse.text.slice(0, 80)}`);
          problemas += 1;
        }
      }
    }
  }
  if (faltamLivros.length || capitulosDiferentes.length) {
    console.error(`${version.id}: livros faltando [${faltamLivros.join(' ')}], capítulos diferentes da BPM [${capitulosDiferentes.join(' ')}]. Nada foi gravado.`);
    problemas += 1;
    continue;
  }

  const json = JSON.stringify(packVersion(version.id, books));
  writeFileSync(new URL(`${version.id}.json`, pastaSaida), `${json}\r\n`);
  const kb = (size) => Math.round(size / 1000);
  console.log(`${version.id}: ${books.length} livros, ${versiculos} versículos, ${kb(json.length)} KB (${kb(gzipSync(json).length)} KB comprimido).`);
  console.log(`  só na BPM (${soNaBpm.length}): ${soNaBpm.join(', ') || '-'}`);
  console.log(`  só nesta versão (${soNaVersao.length}): ${soNaVersao.join(', ') || '-'}`);
}

if (problemas) {
  process.exitCode = 1;
}
