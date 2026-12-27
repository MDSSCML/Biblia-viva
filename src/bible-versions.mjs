// Versões da Bíblia: catálogo, créditos e leitura dos arquivos (regras puras, sem tocar na página).
//
// Só entram aqui versões que podem ser publicadas no site e no repositório: domínio público ou
// licença aberta (Creative Commons). As versões com direitos de editora (ARA, ARC atual, NAA,
// NTLH, NVI, NVT, ACF...) não podem entrar sem autorização por escrito da editora.
//
// De onde vem cada texto:
// - BPM: a Bíblia do app desde o começo (bible-api.com, com o arquivo corpus/por-bpm.usfx.xml
//   para ler sem internet, buscar e montar o modo conversa).
// - As outras: arquivos data/versoes/<ID>.json, gerados por tools/gerar-versoes.mjs a partir dos
//   USFX do projeto seven1m/open-bibles (o mesmo de onde veio a BPM; veja data/versoes/README.md).
//
// Formato de data/versoes/<ID>.json (compacto, para baixar e abrir rápido no celular):
//   { "formato": 1, "id": "BLIVRE", "livros": { "GEN": [ ["v1", "v2", ...], ["v1", ...] ], ... } }
//   Cada livro é uma lista de capítulos (capítulo 1 primeiro); cada capítulo, uma lista de
//   versículos em que a posição é o número - 1. Um versículo que a versão não tem fica "".
//
// Os créditos (credito, licenca, compartilhar) cumprem as licenças: a Bíblia Livre (CC BY) pede a
// menção da obra; a Biblica® Open Nova Bíblia Viva (CC BY-SA) pede o aviso de copyright, a
// licença, de onde vem o original e o aviso de que o texto foi adaptado (sem notas e títulos).

import { tidySpaces } from './conversation.mjs';

/** Versão usada quando nada foi escolhido (e para versículo do dia, emoções, temas e notificação). */
export const DEFAULT_VERSION = 'BPM';

/** Chave do navegador com a versão escolhida (o id do catálogo, ex.: "BLIVRE"). */
export const VERSION_STORAGE_KEY = 'biblia-viva:versao';

/** Formato dos arquivos data/versoes/<ID>.json (mudar o formato exige número novo aqui e no gerador). */
export const VERSION_FILE_FORMAT = 1;

/** Licenças usadas pelas versões (nome curto e endereço do texto da licença). */
const LICENSES = Object.freeze({
  dominioPublico: { nome: 'Domínio público', url: null },
  ccBy3Br: { nome: 'CC BY 3.0 BR', url: 'https://creativecommons.org/licenses/by/3.0/br/' },
  ccBySa4: { nome: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br' },
});

/**
 * Catálogo, na ordem do seletor (da linguagem mais atual para a mais antiga, com a BPM primeiro).
 * - id: o que fica guardado (navegador, backup, favoritos, marcas); nunca mude um id existente.
 * - sigla: aparece no seletor, nos favoritos e no compartilhamento.
 * - rotulo: linha pequena acima do título do capítulo.
 * - resumo: uma linha no seletor, para a pessoa escolher.
 * - credito: aviso completo, no fim do capítulo (exigência das licenças abertas).
 * - compartilhar: última linha do texto compartilhado.
 * - cartao: linha de baixo do cartão (imagem) compartilhado, com a licença quando ela pede.
 * - notaIa: complemento para a IA (estudo e perguntas), quando o texto tem algo a saber.
 * - fonte: arquivo do open-bibles usado pelo gerador, com o hash do Git (blob) para conferir a cópia.
 * - tamanhoKb: tamanho aproximado do download (comprimido), mostrado no seletor.
 */
export const BIBLE_VERSIONS = Object.freeze([
  Object.freeze({
    id: 'BPM',
    sigla: 'BPM',
    nome: 'Bíblia Portuguesa Mundial',
    rotulo: 'BÍBLIA PORTUGUESA MUNDIAL · BPM',
    resumo: 'Português de hoje, direto ao ponto. É a versão padrão do app.',
    licenca: LICENSES.dominioPublico,
    credito: 'Leitura de capítulos: bible-api.com · Busca textual: corpus BPM local do eBible.org, domínio público.',
    compartilhar: 'Bíblia Portuguesa Mundial (BPM)',
    cartao: 'BÍBLIA PORTUGUESA MUNDIAL · BPM',
    notaIa: '',
    livre: false,
    fonte: null,
    tamanhoKb: 0,
  }),
  Object.freeze({
    id: 'ONBV',
    sigla: 'ONBV',
    nome: 'Biblica® Open Nova Bíblia Viva',
    rotulo: 'NOVA BÍBLIA VIVA · ONBV',
    resumo: 'Linguagem bem atual e fácil, com frases curtas.',
    licenca: LICENSES.ccBySa4,
    credito: 'Biblica® Open Nova Bíblia Viva™. Copyright © 2007, 2010 by Biblica, Inc. Licença CC BY-SA 4.0. O original está disponível gratuitamente em biblica.com e open.bible. “Biblica” é uma marca registrada na Oficina de Patentes e Marcas dos Estados Unidos por Biblica, Inc. Usado com permissão. Adaptado para o app: sem notas de rodapé e sem títulos de seção.',
    compartilhar: 'Biblica® Open Nova Bíblia Viva (ONBV), CC BY-SA 4.0',
    cartao: 'BIBLICA® OPEN NOVA BÍBLIA VIVA · ONBV · CC BY-SA 4.0',
    notaIa: '',
    livre: true,
    fonte: Object.freeze({ arquivo: 'por-onbv.usfx.xml', blob: '49f47705b52d7115fc95400c5f8a2a607e88ba4d', bytes: 6304737 }),
    tamanhoKb: 1450,
  }),
  Object.freeze({
    id: 'BLIVRE',
    sigla: 'BLIVRE',
    nome: 'Bíblia Livre',
    rotulo: 'BÍBLIA LIVRE · BLIVRE',
    resumo: 'A tradução de Almeida atualizada, em linguagem clássica.',
    licenca: LICENSES.ccBy3Br,
    credito: 'Bíblia Livre (BLIVRE), © 2018 Diego Santos, Mario Sérgio e Marco Teles, edição de fevereiro de 2018 (Textus Receptus). Licença CC BY 3.0 BR. Texto do eBible.org, adaptado para o app: sem notas de rodapé e sem títulos de seção, e com os espaços que faltavam depois da pontuação.',
    compartilhar: 'Bíblia Livre (BLIVRE)',
    cartao: 'BÍBLIA LIVRE · BLIVRE',
    notaIa: '',
    livre: false,
    fonte: Object.freeze({ arquivo: 'por-blivre.usfx.xml', blob: 'dd44e10c20a710ab20e2acc5ac390d14e1dff1b9', bytes: 5214567 }),
    tamanhoKb: 1240,
  }),
  Object.freeze({
    id: 'ARC1911',
    sigla: 'ARC1911',
    nome: 'Almeida Revista e Corrigida de 1911',
    rotulo: 'ALMEIDA 1911 · ARC1911',
    resumo: 'A edição de Lisboa de 1911, com a grafia da época (“aquelle”, “creou”).',
    licenca: LICENSES.dominioPublico,
    credito: 'Almeida Revista e Corrigida, edição de Lisboa de 1911 (Depósito das Escripturas Sagradas), domínio público, com a grafia original. Transcrição do projeto biblia-arc1911.',
    compartilhar: 'Almeida Revista e Corrigida 1911 (ARC1911)',
    cartao: 'ALMEIDA REVISTA E CORRIGIDA 1911 · ARC1911',
    notaIa: ', com a grafia da época',
    livre: false,
    fonte: Object.freeze({ arquivo: 'por-arc1911.usfx.xml', blob: 'f2834fc8a578bcab0aa0789fff38d45ec907f675', bytes: 7120909 }),
    tamanhoKb: 1230,
  }),
]);

/** Ids válidos (para conferir o que vem do navegador, do backup e do servidor de estudo). */
export const VERSION_IDS = Object.freeze(BIBLE_VERSIONS.map((version) => version.id));

/**
 * Acha uma versão do catálogo.
 * @param {unknown} id Id da versão.
 * @returns {object|null} Versão, ou null se não existir.
 */
export function findVersion(id) {
  return BIBLE_VERSIONS.find((version) => version.id === id) ?? null;
}

/**
 * Diz se o id é de uma versão do catálogo.
 * @param {unknown} id Id da versão.
 * @returns {boolean} true se existe.
 */
export function isKnownVersion(id) {
  return typeof id === 'string' && VERSION_IDS.includes(id);
}

/**
 * Versão a usar a partir de um valor salvo (desconhecido, vazio ou estragado vira a BPM).
 * @param {unknown} saved Valor lido do navegador.
 * @returns {string} Id da versão.
 */
export function resolveVersionId(saved) {
  return isKnownVersion(saved) ? saved : DEFAULT_VERSION;
}

/**
 * Versão de um versículo guardado (favorito, marca): sem o campo, é a BPM (o app só tinha ela).
 * @param {unknown} version Campo "version" do registro.
 * @returns {object} Versão do catálogo.
 */
export function versionOf(version) {
  return findVersion(version) ?? findVersion(DEFAULT_VERSION);
}

/**
 * Campo "version" a gravar num registro: nada para a BPM (o formato antigo continua igual).
 * @param {unknown} id Id da versão.
 * @returns {{version?: string}} Objeto para espalhar no registro.
 */
export function versionField(id) {
  return isKnownVersion(id) && id !== DEFAULT_VERSION ? { version: id } : {};
}

/**
 * Nome da versão para os pedidos à IA ("Bíblia Portuguesa Mundial (BPM)"). Na BPM, fica igual ao
 * texto que os pedidos sempre usaram.
 * @param {unknown} id Id da versão (sem ela, BPM).
 * @param {'citacao'|'pergunta'} [style] citacao: "Nome (SIGLA)"; pergunta: "Nome, SIGLA".
 * @returns {string} Nome.
 */
export function versionPromptName(id, style = 'citacao') {
  const version = versionOf(id);
  const name = style === 'pergunta' ? `${version.nome}, ${version.sigla}` : `${version.nome} (${version.sigla})`;
  return `${name}${version.notaIa}`;
}

/** Palavras com 4 letras ou mais, sem acento, para comparar dois textos do mesmo versículo. */
const wordsOf = (text) => new Set(String(text ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().match(/[a-z]{4,}/g) ?? []);

/**
 * Acha, na BPM, o mesmo versículo que a pessoa lê em outra versão. Em poucos lugares a numeração muda
 * (1 Reis 22:44–53, Mateus 23:13–14): se o versículo vizinho se parece bem mais, não devolve nada, para
 * não comparar textos diferentes.
 * @param {string} text Versículo na versão da pessoa.
 * @param {Array<{number: number, text: string}>|null|undefined} bpmVerses Capítulo na BPM.
 * @param {number} number Número do versículo.
 * @returns {string} Texto da BPM, ou vazio quando não há, é igual ou não corresponde.
 */
export function findSameVerse(text, bpmVerses, number) {
  const at = (wanted) => bpmVerses?.find((verse) => verse.number === wanted)?.text ?? '';
  const same = at(number).trim();
  if (!same || same === String(text ?? '').trim()) return '';
  const words = wordsOf(text);
  if (!words.size) return same;
  /** Parte das palavras do versículo que também está no outro texto (0 a 1). */
  const likeness = (other) => [...wordsOf(other)].filter((word) => words.has(word)).length / words.size;
  const own = likeness(same);
  const near = Math.max(likeness(at(number - 1)), likeness(at(number + 1)));
  return near >= 0.4 && near > own + 0.2 ? '' : same;
}

/** O fim da carta aos Romanos: na BPM fica no capítulo 14; nas outras versões, no 16. */
const MOVED = new Map([[24, 25], [25, 26], [26, 27]].flatMap(([bpm, others]) => [[`ROM.14.${bpm}`, [16, others]], [`ROM.16.${others}`, [14, bpm]]]));
/** Os outros trechos em que a numeração muda de uma versão para outra: ali o versículo pode estar no número vizinho. */
const SHIFTED = [['1KI', 22, 43, 53], ['MAT', 23, 13, 14], ['PHP', 1, 16, 17]];

/**
 * Onde fica, na versão que a pessoa lê, um versículo achado em outra: quase sempre no mesmo número; em poucos lugares, no
 * vizinho ou em outro capítulo.
 * @param {Array<object>} books Livros da versão aberta.
 * @param {{bookId: string, chapter: number, number: number, text: string}} verse Versículo na outra versão.
 * @returns {{chapter: number, number: number, text: string}|null} Lugar e texto na versão aberta, ou null quando ela não traz o versículo.
 */
export function placeInVersion(books, { bookId, chapter, number, text }) {
  const at = (wanted, found) => {
    const verse = books.find((book) => book.id === bookId)?.chapters.find((item) => Number(item.chapter) === wanted)?.verses
      .find((item) => Number(item.number) === found);
    return verse ? { chapter: wanted, number: found, text: verse.text } : null;
  };
  const own = at(chapter, number);
  const moved = MOVED.get(`${bookId}.${chapter}.${number}`);
  if (moved) return own ?? at(...moved);
  if (!SHIFTED.some(([book, inside, first, last]) => book === bookId && inside === chapter && number >= first && number <= last)) return own;
  const words = wordsOf(text);
  /** Quantas palavras do versículo também estão no outro texto. */
  const likeness = (other) => [...wordsOf(other.text)].filter((word) => words.has(word)).length;
  return [own, at(chapter, number - 1), at(chapter, number + 1)].filter(Boolean).sort((x, y) => likeness(y) - likeness(x))[0] ?? null;
}

/**
 * Endereço do arquivo da versão (null para a BPM, que tem caminho próprio).
 * @param {string} id Id da versão.
 * @returns {string|null} Caminho relativo ao app.
 */
export function versionFileUrl(id) {
  const version = findVersion(id);
  return version?.fonte ? `./data/versoes/${version.id}.json` : null;
}

/**
 * Tamanho do download em texto curto ("1,3 MB").
 * @param {number} kb Tamanho em KB.
 * @returns {string} Texto.
 */
export function formatDownloadSize(kb) {
  if (!Number.isFinite(kb) || kb <= 0) return '';
  return kb >= 1000 ? `${(kb / 1000).toFixed(1).replace('.', ',')} MB` : `${Math.round(kb)} KB`;
}

/**
 * Monta o arquivo de uma versão a partir dos livros lidos (usado pelo gerador e pelos testes).
 * @param {string} id Id da versão.
 * @param {Array<{id: string, chapters: Array<{chapter: number, verses: Array<{number: number, text: string}>}>}>} books Livros, na ordem da Bíblia.
 * @returns {{formato: number, id: string, livros: Record<string, string[][]>}} Conteúdo do arquivo.
 */
export function packVersion(id, books) {
  const livros = {};
  for (const book of books) {
    const chapters = [];
    for (const { chapter, verses } of [...book.chapters].sort((a, b) => a.chapter - b.chapter)) {
      if (chapter !== chapters.length + 1) {
        throw new RangeError(`${id} ${book.id}: o capítulo ${chapter} está fora de ordem ou falta um antes dele.`);
      }
      const list = [];
      for (const verse of verses) {
        if (!Number.isInteger(verse.number) || verse.number < 1 || verse.number > 200) {
          throw new RangeError(`${id} ${book.id} ${chapter}: versículo com número inválido.`);
        }
        while (list.length < verse.number - 1) list.push('');
        if (list.length >= verse.number) {
          throw new RangeError(`${id} ${book.id} ${chapter}:${verse.number}: versículo repetido ou fora de ordem.`);
        }
        list.push(verse.text);
      }
      chapters.push(list);
    }
    livros[book.id] = chapters;
  }
  return { formato: VERSION_FILE_FORMAT, id, livros };
}

/**
 * Lê o arquivo de uma versão e devolve os livros no mesmo formato do corpus BPM do app
 * ({id, name, chapters: [{chapter, verses: [{number, text}]}]}), na ordem e com os nomes do leitor.
 * Confere o formato com rigor: um arquivo estragado ou de outra versão é recusado inteiro.
 * @param {unknown} data JSON do arquivo.
 * @param {string} id Versão esperada.
 * @param {Array<{id: string, name: string}>} [bookList] Livros do leitor (ordem e nomes). Sem ela, a ordem do arquivo.
 * @returns {Array<{id: string, name: string, chapters: Array<{chapter: number, verses: Array<{number: number, text: string}>}>}>} Livros.
 * @throws {TypeError} Quando o arquivo não serve.
 */
export function readVersionFile(data, id, bookList = null) {
  if (!data || typeof data !== 'object' || Array.isArray(data) || data.formato !== VERSION_FILE_FORMAT
      || data.id !== id || !data.livros || typeof data.livros !== 'object' || Array.isArray(data.livros)) {
    throw new TypeError(`O arquivo da versão ${id} está incompleto ou é de outro formato.`);
  }
  const order = Array.isArray(bookList) && bookList.length
    ? bookList.filter((book) => Object.hasOwn(data.livros, book.id))
    : Object.keys(data.livros).map((bookId) => ({ id: bookId, name: bookId }));
  if (order.length === 0) {
    throw new TypeError(`O arquivo da versão ${id} não tem nenhum livro do leitor.`);
  }
  return order.map((book) => {
    const chapters = data.livros[book.id];
    if (!Array.isArray(chapters) || chapters.length === 0 || chapters.length > 150) {
      throw new TypeError(`O arquivo da versão ${id} tem um livro inválido (${book.id}).`);
    }
    return {
      id: book.id,
      name: book.name,
      chapters: chapters.map((verses, index) => {
        if (!Array.isArray(verses) || verses.length > 200 || verses.some((text) => typeof text !== 'string')) {
          throw new TypeError(`O arquivo da versão ${id} tem um capítulo inválido (${book.id} ${index + 1}).`);
        }
        return {
          chapter: index + 1,
          // O arquivo guarda o texto como veio; o espaço que sobra antes da vírgula sai aqui, na leitura.
          verses: verses.flatMap((text, position) => (text ? [{ number: position + 1, text: tidySpaces(text) }] : [])),
        };
      }),
    };
  });
}
