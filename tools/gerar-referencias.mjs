// Gera data/referencias/<LIVRO>.json: as passagens ligadas a cada versículo (referências cruzadas),
// a partir da base aberta da OpenBible.info, conferidas com o texto da BPM do projeto.
//
// Fonte: https://www.openbible.info/labs/cross-references/ (baixe o zip e extraia cross_references.txt).
// Licença: Creative Commons Attribution (CC BY), com crédito à OpenBible.info. A base parte do
// Treasury of Scripture Knowledge (domínio público), com pontuação dada pela comunidade.
//
// Uso (na pasta do projeto):  node tools/gerar-referencias.mjs caminho/para/cross_references.txt
//
// O que este script faz com a base (é isto que o crédito chama de "adaptada"):
// - troca os nomes dos livros em inglês (Gen, Exod...) pelos códigos do app (GEN, EXO...);
// - descarta ligações para versículos que não existem na BPM (a numeração é a mesma das Bíblias
//   em inglês, então são poucas) e ligações de um versículo para ele mesmo;
// - fica só com as de pontuação >= PONTUACAO_MINIMA, no máximo MAXIMO_POR_VERSICULO por versículo,
//   da mais forte para a mais fraca;
// - um trecho que passa de um livro para outro fica só com o primeiro versículo.
// O teste test/cross-refs.test.mjs confere os arquivos gerados contra a BPM.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { readBpmCorpus } from '../test/usfx-corpus.mjs';
import { CROSS_REF_BOOKS, formatCrossRef } from '../src/cross-refs.mjs';

/** Pontuação mínima (votos da comunidade da OpenBible) para uma ligação entrar no app. */
const PONTUACAO_MINIMA = 3;
/** Quantas ligações, no máximo, cada versículo guarda (as mais fortes). */
const MAXIMO_POR_VERSICULO = 15;

/** Nomes dos livros na base da OpenBible, na mesma ordem de CROSS_REF_BOOKS (ordem da Bíblia). */
const NOMES_OPENBIBLE = ('Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps '
  + 'Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal Matt Mark Luke '
  + 'John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1John 2John '
  + '3John Jude Rev').split(' ');
const LIVRO_DO_NOME = new Map(NOMES_OPENBIBLE.map((nome, indice) => [nome, CROSS_REF_BOOKS[indice]]));

const origem = process.argv[2];
if (!origem) {
  console.error('Uso: node tools/gerar-referencias.mjs caminho/para/cross_references.txt');
  process.exit(1);
}

// Texto da BPM: só para saber quais versículos existem.
const corpus = readBpmCorpus();
const existe = (livro, capitulo, versiculo) => Boolean(corpus.get(livro)?.get(capitulo)?.some((item) => item.number === versiculo));

/**
 * Lê uma referência da OpenBible ("Gen.1.1").
 * @param {string} texto Referência.
 * @returns {{book: string, chapter: number, verse: number}|null} Versículo, ou null se o livro não for conhecido.
 */
function lerVersiculo(texto) {
  const partes = /^(\w+)\.(\d+)\.(\d+)$/.exec(texto ?? '');
  const livro = partes && LIVRO_DO_NOME.get(partes[1]);
  return livro ? { book: livro, chapter: Number(partes[2]), verse: Number(partes[3]) } : null;
}

const porVersiculo = new Map();
const contagem = { linhas: 0, semLivro: 0, inexistentes: 0, fracas: 0, mesmas: 0, cortadasEntreLivros: 0, repetidas: 0 };

for (const linha of readFileSync(origem, 'utf8').split(/\r?\n/)) {
  if (!linha.trim() || linha.startsWith('From Verse')) continue;
  contagem.linhas += 1;
  const [de, para, votos] = linha.split('\t');
  const inicio = lerVersiculo(de);
  const [primeiro, ultimo] = (para ?? '').split('-');
  const alvo = lerVersiculo(primeiro);
  let fim = ultimo ? lerVersiculo(ultimo) : null;
  if (!inicio || !alvo || (ultimo && !fim)) {
    contagem.semLivro += 1;
    continue;
  }
  if (Number(votos) < PONTUACAO_MINIMA) {
    contagem.fracas += 1;
    continue;
  }
  if (fim && fim.book !== alvo.book) {
    // Trecho que atravessa livros: fica só o primeiro versículo.
    contagem.cortadasEntreLivros += 1;
    fim = null;
  }
  if (!existe(inicio.book, inicio.chapter, inicio.verse) || !existe(alvo.book, alvo.chapter, alvo.verse)
      || (fim && !existe(fim.book, fim.chapter, fim.verse))) {
    contagem.inexistentes += 1;
    continue;
  }
  if (fim && (fim.chapter < alvo.chapter || (fim.chapter === alvo.chapter && fim.verse <= alvo.verse))) {
    // Trecho invertido ou de um versículo só: vira só o primeiro versículo.
    fim = null;
  }
  if (!fim && alvo.book === inicio.book && alvo.chapter === inicio.chapter && alvo.verse === inicio.verse) {
    contagem.mesmas += 1;
    continue;
  }
  const ref = formatCrossRef({
    book: alvo.book, chapter: alvo.chapter, verse: alvo.verse,
    endChapter: fim ? fim.chapter : alvo.chapter, endVerse: fim ? fim.verse : alvo.verse,
  });
  const chave = `${inicio.book}|${inicio.chapter}:${inicio.verse}`;
  if (!porVersiculo.has(chave)) porVersiculo.set(chave, new Map());
  const lista = porVersiculo.get(chave);
  if (lista.has(ref)) {
    contagem.repetidas += 1;
    lista.set(ref, Math.max(lista.get(ref), Number(votos)));
  } else {
    lista.set(ref, Number(votos));
  }
}

// Ordem estável: mais votos primeiro; empate, ordem da Bíblia.
const ordemDaBiblia = (ref) => {
  const [livro, resto] = ref.split(' ');
  const [capitulo, versiculo] = resto.split(/[:-]/).map(Number);
  return CROSS_REF_BOOKS.indexOf(livro) * 1e6 + capitulo * 1e3 + versiculo;
};

const arquivos = new Map(CROSS_REF_BOOKS.map((livro) => [livro, []]));
let total = 0;
for (const [chave, lista] of porVersiculo) {
  const [livro, ref] = chave.split('|');
  const escolhidas = [...lista].sort((a, b) => b[1] - a[1] || ordemDaBiblia(a[0]) - ordemDaBiblia(b[0]))
    .slice(0, MAXIMO_POR_VERSICULO).map(([alvo]) => alvo);
  arquivos.get(livro).push([ref, escolhidas]);
  total += escolhidas.length;
}

const pasta = new URL('../data/referencias/', import.meta.url);
mkdirSync(pasta, { recursive: true });
let bytes = 0;
for (const [livro, entradas] of arquivos) {
  entradas.sort((a, b) => {
    const [ca, va] = a[0].split(':').map(Number);
    const [cb, vb] = b[0].split(':').map(Number);
    return ca - cb || va - vb;
  });
  // Um versículo por linha: o arquivo continua pequeno e as mudanças ficam fáceis de ver no Git.
  const linhas = entradas.map(([ref, alvos]) => `  ${JSON.stringify(ref)}: ${JSON.stringify(alvos)}`);
  const conteudo = `{\r\n "versao": 1,\r\n "livro": "${livro}",\r\n "fonte": "OpenBible.info (CC BY), a partir do Treasury of Scripture Knowledge",\r\n "ligacoes": {\r\n${linhas.join(',\r\n')}\r\n }\r\n}\r\n`;
  writeFileSync(new URL(`${livro}.json`, pasta), conteudo);
  bytes += Buffer.byteLength(conteudo);
}

console.log(`Linhas lidas: ${contagem.linhas}`);
console.log(`Descartadas: ${contagem.fracas} com pontuação < ${PONTUACAO_MINIMA}, ${contagem.inexistentes} fora da BPM, `
  + `${contagem.mesmas} para o próprio versículo, ${contagem.semLivro} ilegíveis, ${contagem.repetidas} repetidas.`);
console.log(`Trechos entre livros reduzidos ao primeiro versículo: ${contagem.cortadasEntreLivros}.`);
console.log(`Gravado: ${total} ligações em ${porVersiculo.size} versículos, ${arquivos.size} arquivos, ${(bytes / 1e6).toFixed(2)} MB.`);
