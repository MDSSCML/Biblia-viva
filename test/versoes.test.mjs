// Versões da Bíblia (src/bible-versions.mjs e data/versoes/): catálogo, arquivos gerados, créditos,
// e o caminho da versão por backup, marca-texto, favoritos, compartilhamento, IA e servidor local.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  BIBLE_VERSIONS,
  DEFAULT_VERSION,
  VERSION_IDS,
  VERSION_STORAGE_KEY,
  findVersion,
  formatDownloadSize,
  isKnownVersion,
  packVersion,
  readVersionFile,
  resolveVersionId,
  versionField,
  versionFileUrl,
  versionOf,
  versionPromptName,
} from '../src/bible-versions.mjs';
import { CROSS_REF_BOOKS } from '../src/cross-refs.mjs';
import { formatVerseForSharing, validateBackup } from '../src/bible-core.mjs';
import { groupHighlights, makeHighlight, normalizeHighlights, validateHighlights } from '../src/highlights.mjs';
import { applyPreferences, collectPreferences, normalizePreferences } from '../src/preferences.mjs';
import { buildVerseStudyPrompt } from '../src/study-prompt.mjs';
import { buildAskPrompt } from '../src/ask.mjs';
import { createAskHandler, createStudyHandler } from '../src/study-handler.mjs';
import { checkRequest } from '../src/study-server.mjs';
import { runStudy } from '../src/study-ui.mjs';
import { describeTransfer } from '../src/device-transfer.mjs';
import { readBpmCorpus } from './usfx-corpus.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const bpm = readBpmCorpus();
const others = BIBLE_VERSIONS.filter((version) => version.fonte);
/** Arquivos de cada versão, lidos uma vez (cada um tem uns 4 MB). */
const files = new Map(others.map((version) => [version.id, JSON.parse(read(`data/versoes/${version.id}.json`))]));

/** Armazenamento falso (o localStorage do navegador). */
function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
    data,
  };
}

test('catálogo: BPM primeiro, ids únicos, créditos e licenças de cada versão', () => {
  assert.equal(DEFAULT_VERSION, 'BPM');
  assert.equal(BIBLE_VERSIONS[0].id, 'BPM');
  assert.deepEqual(VERSION_IDS, ['BPM', 'ONBV', 'BLIVRE', 'ARC1911']);
  assert.equal(new Set(VERSION_IDS).size, VERSION_IDS.length);
  for (const version of BIBLE_VERSIONS) {
    for (const field of ['sigla', 'nome', 'rotulo', 'resumo', 'credito', 'compartilhar', 'cartao']) {
      assert.ok(typeof version[field] === 'string' && version[field].trim(), `${version.id}.${field}`);
    }
    assert.equal(typeof version.notaIa, 'string', `${version.id}.notaIa`);
    assert.ok(version.licenca.nome, `${version.id}: licença`);
    // O rótulo cabe na linha acima do título (maiúsculas, com a sigla no fim).
    assert.equal(version.rotulo, version.rotulo.toLocaleUpperCase('pt-BR'));
    assert.ok(version.rotulo.endsWith(`· ${version.sigla}`), version.rotulo);
  }
  // Licenças abertas: link da licença e o que a licença pede no crédito.
  const onbv = findVersion('ONBV');
  assert.equal(onbv.licenca.nome, 'CC BY-SA 4.0');
  assert.match(onbv.licenca.url, /creativecommons\.org\/licenses\/by-sa\/4\.0/);
  for (const piece of ['Copyright © 2007, 2010 by Biblica, Inc.', 'CC BY-SA 4.0', 'biblica.com', 'open.bible', 'marca registrada', 'Adaptado']) {
    assert.ok(onbv.credito.includes(piece), `crédito da ONBV: ${piece}`);
  }
  assert.match(onbv.compartilhar, /CC BY-SA 4\.0/);
  assert.match(onbv.cartao, /CC BY-SA 4\.0/);
  const blivre = findVersion('BLIVRE');
  assert.equal(blivre.licenca.url, 'https://creativecommons.org/licenses/by/3.0/br/');
  for (const piece of ['Diego Santos', 'Mario Sérgio', 'Marco Teles', '2018', 'CC BY 3.0 BR', 'espaços']) {
    assert.ok(blivre.credito.includes(piece), `crédito da BLIVRE: ${piece}`);
  }
  assert.equal(findVersion('ARC1911').licenca.url, null);
  // A BPM continua com o crédito de sempre no fim do capítulo.
  assert.equal(findVersion('BPM').credito, 'Leitura de capítulos: bible-api.com · Busca textual: corpus BPM local do eBible.org, domínio público.');
});

test('ids, campo de versão, caminho e tamanho do download', () => {
  assert.equal(VERSION_STORAGE_KEY, 'biblia-viva:versao');
  assert.equal(resolveVersionId('BLIVRE'), 'BLIVRE');
  for (const bad of [null, undefined, '', 'blivre', 'NVI', 'ACF', 42, {}]) {
    assert.equal(resolveVersionId(bad), 'BPM', String(bad));
    assert.equal(isKnownVersion(bad), false, String(bad));
  }
  assert.deepEqual(versionField('BPM'), {});
  assert.deepEqual(versionField(undefined), {});
  assert.deepEqual(versionField('NVI'), {});
  assert.deepEqual(versionField('ONBV'), { version: 'ONBV' });
  assert.equal(versionOf(undefined).id, 'BPM');
  assert.equal(versionOf('XYZ').id, 'BPM');
  assert.equal(versionFileUrl('BPM'), null);
  assert.equal(versionFileUrl('BLIVRE'), './data/versoes/BLIVRE.json');
  assert.equal(versionFileUrl('../segredo'), null);
  assert.equal(formatDownloadSize(1450), '1,4 MB');
  assert.equal(formatDownloadSize(1240), '1,2 MB');
  assert.equal(formatDownloadSize(800), '800 KB');
  assert.equal(formatDownloadSize(0), '');
});

test('arquivos gerados: as 66 obras completas, na ordem da Bíblia, com os capítulos da BPM', () => {
  for (const version of others) {
    const file = files.get(version.id);
    assert.equal(file.formato, 1, version.id);
    assert.equal(file.id, version.id);
    assert.deepEqual(Object.keys(file.livros), [...CROSS_REF_BOOKS], `${version.id}: livros na ordem`);
    const books = readVersionFile(file, version.id);
    let verses = 0;
    for (const book of books) {
      assert.equal(book.chapters.length, bpm.get(book.id).size, `${version.id} ${book.id}: capítulos`);
      for (const chapter of book.chapters) {
        verses += chapter.verses.length;
        assert.ok(chapter.verses.length > 0, `${version.id} ${book.id} ${chapter.chapter}: vazio`);
        for (const verse of chapter.verses) {
          // Nada de marcação do USFX, espaço sobrando ou pontuação colada na palavra seguinte.
          assert.doesNotMatch(verse.text, /[<>\u0000-\u001f]|^\s|\s$| {2}/u, `${version.id} ${book.id} ${chapter.chapter}:${verse.number}`);
          assert.doesNotMatch(verse.text, /\p{L}[.,;:!?]\p{L}/u, `${version.id} ${book.id} ${chapter.chapter}:${verse.number}: pontuação colada`);
        }
      }
    }
    assert.ok(verses > 31_000 && verses < 31_200, `${version.id}: ${verses} versículos`);
    // Só a doxologia de Romanos fica em lugares diferentes (a BPM a tem em 14:24-26).
    const missing = [];
    for (const book of books) {
      for (const chapter of book.chapters) {
        const numbers = new Set(chapter.verses.map((verse) => verse.number));
        for (const verse of bpm.get(book.id).get(chapter.chapter)) {
          if (!numbers.has(verse.number)) missing.push(`${book.id} ${chapter.chapter}:${verse.number}`);
        }
      }
    }
    assert.deepEqual(missing, ['ROM 14:24', 'ROM 14:25', 'ROM 14:26'], version.id);
  }
});

test('arquivos gerados: texto conferido em versículos conhecidos', () => {
  const verseOf = (id, bookId, chapter, number) => readVersionFile(files.get(id), id)
    .find((book) => book.id === bookId).chapters[chapter - 1].verses.find((verse) => verse.number === number)?.text;
  assert.equal(verseOf('BLIVRE', 'GEN', 1, 1), 'No princípio criou Deus os céus e a terra.');
  assert.equal(verseOf('BLIVRE', 'JHN', 3, 16), 'Porque Deus amou ao mundo de tal maneira, que deu o seu Filho unigênito; para que todo aquele que nele crê não pereça, mas tenha a vida eterna.');
  assert.equal(verseOf('ONBV', 'GEN', 1, 1), 'No princípio Deus criou os céus e a terra.');
  assert.equal(verseOf('ONBV', 'PSA', 23, 1), 'O Senhor é o meu pastor. Ele me dá tudo de que preciso!');
  assert.equal(verseOf('ARC1911', 'GEN', 1, 1), 'No principio creou Deus os céus e a terra.');
  assert.match(verseOf('ARC1911', 'JHN', 3, 16), /todo aquelle que n’elle crê/);
  // O espaço posto pelo gerador na Bíblia Livre (a fonte tem "seguinte.O").
  assert.match(verseOf('BLIVRE', 'NUM', 11, 32), /todo o dia seguinte\. O que recolheu/);
  assert.match(verseOf('BLIVRE', 'MAT', 10, 3), /sobrenome Tadeu/);
});

test('readVersionFile usa nomes e ordem do leitor e recusa arquivo estragado ou de outra versão', () => {
  const file = packVersion('BLIVRE', [
    { id: 'GEN', chapters: [{ chapter: 1, verses: [{ number: 1, text: 'Um.' }, { number: 3, text: 'Três.' }] }] },
    { id: 'EXO', chapters: [{ chapter: 1, verses: [{ number: 1, text: 'Êxodo.' }] }] },
  ]);
  assert.deepEqual(file.livros.GEN, [['Um.', '', 'Três.']]);
  const books = readVersionFile(file, 'BLIVRE', [{ id: 'EXO', name: 'Êxodo' }, { id: 'GEN', name: 'Gênesis' }, { id: 'LEV', name: 'Levítico' }]);
  assert.deepEqual(books.map((book) => [book.id, book.name]), [['EXO', 'Êxodo'], ['GEN', 'Gênesis']]);
  // Versículo que a versão não tem ("") não aparece.
  assert.deepEqual(books[1].chapters[0].verses, [{ number: 1, text: 'Um.' }, { number: 3, text: 'Três.' }]);
  assert.throws(() => readVersionFile(file, 'ONBV'), TypeError);
  assert.throws(() => readVersionFile({ ...file, formato: 2 }, 'BLIVRE'), TypeError);
  assert.throws(() => readVersionFile({ ...file, livros: { GEN: [[1, 2]] } }, 'BLIVRE'), TypeError);
  assert.throws(() => readVersionFile({ ...file, livros: { GEN: 'x' } }, 'BLIVRE'), TypeError);
  assert.throws(() => readVersionFile(null, 'BLIVRE'), TypeError);
  assert.throws(() => readVersionFile(file, 'BLIVRE', [{ id: 'REV', name: 'Apocalipse' }]), TypeError);
  // O gerador recusa capítulo pulado ou versículo repetido.
  assert.throws(() => packVersion('X', [{ id: 'GEN', chapters: [{ chapter: 2, verses: [] }] }]), RangeError);
  assert.throws(() => packVersion('X', [{ id: 'GEN', chapters: [{ chapter: 1, verses: [{ number: 2, text: 'a' }, { number: 2, text: 'b' }] }] }]), RangeError);
});

test('compartilhar e cartão dizem a versão do texto (BPM quando não diz)', () => {
  const verse = { bookName: 'João', chapter: 3, number: 16, text: 'Texto.' };
  assert.ok(formatVerseForSharing(verse).endsWith('\n\nBíblia Portuguesa Mundial (BPM)'));
  assert.ok(formatVerseForSharing({ ...verse, version: 'BLIVRE' }).endsWith('\n\nBíblia Livre (BLIVRE)'));
  assert.ok(formatVerseForSharing({ ...verse, version: 'ONBV' }).endsWith('\n\nBiblica® Open Nova Bíblia Viva (ONBV), CC BY-SA 4.0'));
  assert.ok(formatVerseForSharing({ ...verse, version: 'ARC1911' }).endsWith('\n\nAlmeida Revista e Corrigida 1911 (ARC1911)'));
  assert.match(read('src/share-card.mjs'), /versionOf\(verse\.version\)\.cartao/);
});

test('marca-texto guarda a versão, confere e não mistura versões num trecho', () => {
  const base = { bookId: 'JHN', bookName: 'João', chapter: 3, text: 'Texto.' };
  const bpmMark = makeHighlight({ ...base, number: 16 }, 'amarelo', '2026-12-21T10:00:00.000Z');
  assert.equal('version' in bpmMark, false, 'BPM sem o campo (formato de antes)');
  const livre = makeHighlight({ ...base, number: 17, version: 'BLIVRE' }, 'amarelo', '2026-12-21T10:00:00.000Z');
  assert.equal(livre.version, 'BLIVRE');
  const marks = { 'JHN.3.16': bpmMark, 'JHN.3.17': livre };
  assert.deepEqual(normalizeHighlights(marks).highlights, marks);
  assert.deepEqual(validateHighlights(marks), marks);
  assert.throws(() => validateHighlights({ 'JHN.3.16': { ...bpmMark, version: 'NVI' } }), TypeError);
  assert.equal(normalizeHighlights({ 'JHN.3.16': { ...bpmMark, version: 'NVI' } }).dropped, 1);
  // Mesma cor e vizinhos, mas versões diferentes: dois cartões.
  const groups = groupHighlights(marks, { sort: 'biblia' });
  assert.deepEqual(groups.map((group) => [group.number, group.endNumber, group.version]), [[16, 16, 'BPM'], [17, 17, 'BLIVRE']]);
  const same = groupHighlights({ ...marks, 'JHN.3.16': { ...bpmMark, version: 'BLIVRE' } }, { sort: 'biblia' });
  assert.deepEqual(same.map((group) => [group.number, group.endNumber, group.version]), [[16, 17, 'BLIVRE']]);
});

test('backup: favorito com versão do catálogo passa; versão desconhecida recusa', () => {
  const backup = (favorite) => ({
    version: 1,
    exportedAt: '2026-12-21T10:00:00.000Z',
    favorites: [{ key: 'JHN.3.16', bookId: 'JHN', bookName: 'João', chapter: 3, number: 16, text: 'Texto.', ...favorite }],
    notes: {},
    completedDays: [],
    position: null,
  });
  assert.equal(validateBackup(backup({ version: 'ONBV' })).favorites[0].version, 'ONBV');
  assert.equal('version' in validateBackup(backup({})).favorites[0], false);
  assert.throws(() => validateBackup(backup({ version: 'NVI' })), TypeError);
});

test('preferências levam a versão (backup e troca de aparelho)', () => {
  const storage = memoryStorage({ [VERSION_STORAGE_KEY]: 'ARC1911' });
  assert.equal(collectPreferences(storage).version, 'ARC1911');
  assert.equal(collectPreferences(memoryStorage({ [VERSION_STORAGE_KEY]: 'NVI' })).version, undefined);
  assert.equal(normalizePreferences({ version: 'BPM' }).version, 'BPM');
  assert.equal(normalizePreferences({ version: 'X' }).version, undefined);
  const target = memoryStorage();
  assert.deepEqual(applyPreferences(target, { version: 'BLIVRE' }), ['version']);
  assert.equal(target.getItem(VERSION_STORAGE_KEY), 'BLIVRE');
  // O resumo da troca diz a versão escolhida.
  assert.deepEqual(describeTransfer({ preferences: { theme: 'dark', version: 'BLIVRE' } }), ['Tema, tamanho da letra e voz, versão BLIVRE']);
  assert.deepEqual(describeTransfer({ preferences: { theme: 'dark', version: 'BPM' } }), ['Tema, tamanho da letra e voz']);
});

test('pedidos à IA: na BPM, iguais aos de antes; nas outras, dizem a tradução', () => {
  const passage = { reference: 'João 3:16', text: 'Texto.', context: '15 Antes.', links: 'Romanos 5:8 — Prova.' };
  const bpmPrompt = buildVerseStudyPrompt(passage);
  assert.match(bpmPrompt, /O versículo está na tradução Bíblia Portuguesa Mundial \(BPM\)\. Depois dele/);
  assert.match(bpmPrompt, /com o texto da BPM; o texto pode vir cortado/);
  assert.equal(buildVerseStudyPrompt({ ...passage, version: 'BPM' }), bpmPrompt);
  const livre = buildVerseStudyPrompt({ ...passage, version: 'BLIVRE' });
  assert.match(livre, /O versículo está na tradução Bíblia Livre \(BLIVRE\)\. Depois dele/);
  assert.match(livre, /com o texto da BLIVRE; o texto pode vir cortado/);
  assert.match(buildVerseStudyPrompt({ ...passage, version: 'ARC1911' }), /Almeida Revista e Corrigida de 1911 \(ARC1911\), com a grafia da época\. Depois dele/);
  const ask = { reference: 'João 3', text: '16 Texto.', question: 'Por quê?' };
  assert.match(buildAskPrompt(ask), /lendo a Bíblia \(tradução Bíblia Portuguesa Mundial, BPM\) e fez/);
  assert.match(buildAskPrompt({ ...ask, version: 'ONBV' }), /lendo a Bíblia \(tradução Biblica® Open Nova Bíblia Viva, ONBV\) e fez/);
  assert.equal(versionPromptName('ARC1911', 'pergunta'), 'Almeida Revista e Corrigida de 1911, ARC1911, com a grafia da época');
});

test('estudo: a versão vai no pedido (capítulo e versículo), só quando não é a BPM', async () => {
  const sent = [];
  const request = async (data) => { sent.push(data); return { study: 'ok' }; };
  await runStudy({ consent: true, bookName: 'João', chapter: 3, currentVerses: [{ number: 16, text: 'T.' }], version: 'BLIVRE' }, request);
  await runStudy({ consent: true, bookName: 'João', chapter: 3, verse: { number: 16, text: 'T.' }, version: 'ONBV' }, request);
  await runStudy({ consent: true, bookName: 'João', chapter: 3, verse: { number: 16, text: 'T.' } }, request);
  assert.equal(sent[0].version, 'BLIVRE');
  assert.equal(sent[1].version, 'ONBV');
  assert.equal('version' in sent[2], false);
  // O cliente do servidor local manda a versão adiante (ele monta o corpo campo a campo).
  assert.match(read('src/study-client.mjs'), /\.\.\.\(data\.version \? \{ version: data\.version \} : \{\}\)[\s\S]*\.\.\.\(data\.version \? \{ version: data\.version \} : \{\}\)/);
});

test('servidor local: aceita só versão do catálogo no estudo e nas perguntas', async () => {
  const passages = [];
  const study = createStudyHandler({ generateStudy: async (passage) => { passages.push(passage); return 'Estudo.'; } });
  const post = (body) => study({ method: 'POST', path: '/api/study', body });
  assert.equal((await post({ reference: 'João 3:16', text: 'T.', kind: 'verse', version: 'BLIVRE' })).status, 200);
  assert.equal(passages.at(-1).version, 'BLIVRE');
  assert.equal((await post({ reference: 'João 3', text: '16 T.', version: 'ARC1911' })).status, 200);
  assert.equal(passages.at(-1).version, 'ARC1911');
  assert.equal((await post({ reference: 'João 3', text: '16 T.', version: 'NVI' })).status, 400);
  assert.equal((await post({ reference: 'João 3', text: '16 T.', version: 7 })).status, 400);
  const inputs = [];
  const ask = createAskHandler({ generateAnswer: async (input) => { inputs.push(input); return 'Resposta.'; } });
  const question = (body) => ask({ method: 'POST', path: '/api/ask', body: { reference: 'João 3', text: '16 T.', question: 'Por quê?', ...body } });
  assert.equal((await question({ version: 'ONBV' })).status, 200);
  assert.equal(inputs.at(-1).version, 'ONBV');
  assert.equal((await question({})).status, 200);
  assert.equal('version' in inputs.at(-1), false);
  assert.equal((await question({ version: 'ARA' })).status, 400);
});

test('servidor local e service worker: arquivos das versões', () => {
  const headers = { host: 'localhost:4173' };
  const get = (url) => checkRequest({ method: 'GET', url, headers }, 4173);
  for (const version of others) assert.equal(get(`/data/versoes/${version.id}.json`), 200, version.id);
  for (const url of ['/data/versoes/BPM.json', '/data/versoes/NVI.json', '/data/versoes/README.md', '/data/versoes/../../.env', '/data/versoes/blivre.json']) {
    assert.equal(get(url), 404, url);
  }
  for (const version of others) assert.ok(existsSync(new URL(`../data/versoes/${version.id}.json`, import.meta.url)), version.id);
  const sw = read('sw.js');
  assert.match(sw, /url\.pathname\.includes\('\/data\/versoes\/'\)/);
  // Os arquivos das versões não entram na instalação (cada um é guardado quando a pessoa escolhe).
  assert.doesNotMatch(sw, /'\.\/data\/versoes\//);
});

test('app: janela, botão no título, item no painel "Aa", crédito e regras de uso', () => {
  const html = read('index.html');
  const app = read('src/app.mjs');
  for (const id of ['version-open', 'version-setting', 'version-setting-name', 'version-dialog', 'version-list', 'version-message', 'close-version', 'source-caption', 'ask-footnote', 'translation-label']) {
    assert.match(html, new RegExp(`id="${id}"`), id);
  }
  assert.match(html, /<button id="version-open"[^>]*aria-haspopup="dialog"[^>]*aria-controls="version-dialog"/);
  // A linha do título continua sendo o rótulo da versão, dentro do botão.
  assert.match(html, /<button id="version-open"[\s\S]*?<span id="translation-label" class="eyebrow">/);
  // O botão da versão não some no modo simples (quem mais pede a Almeida costuma usar o modo simples).
  assert.doesNotMatch(html.match(/<button id="version-open"[^>]*>/)[0], /data-advanced/);
  assert.match(app, /elements\.translationLabel\.textContent = versionOf\(state\.version\)\.rotulo;/);
  // Modo conversa só na BPM (só ela marca as falas de Jesus).
  assert.match(app, /function findChapterConversation[\s\S]*?if \(state\.version !== DEFAULT_VERSION\) \{\s*return null;/);
  // Temas buscam sempre na BPM; a busca por palavra, na versão escolhida.
  assert.match(app, /searchBibleByTerms\(state\.bpmBooks, topic\.terms/);
  assert.match(app, /bibleSearch\.search\(query, \{ books: state\.searchBooks, version, limit \}\)/);
  // Ao trocar de versão, a conversa com a IA começa de novo (as respostas eram de outro texto).
  assert.match(app, /resetAskForChapter\(`\$\{state\.version\}:\$\{bookId\}:\$\{state\.currentChapter\}`\)/);
  // Módulo novo publicado e guardado para usar sem internet.
  assert.match(read('src/study-server.mjs'), /\['\/src\/bible-versions\.mjs', \['\.\/bible-versions\.mjs'/);
  assert.match(read('sw.js'), /'\.\/src\/bible-versions\.mjs'/);
});
