import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fakeIndexedDB } from './fake-indexeddb.mjs';
import { readDbKey, writeDbKey } from '../src/plan-store.mjs';
import {
  MAX_STUDIES, STUDIES_KEY, createStudy, deleteStudy, findStudy, formatStudyText, loadStudies, normalizeStudies,
  saveStudy, searchStudies, studyCardSection, studyDateLabel, studyId, studyTarget,
} from '../src/saved-studies.mjs';
import { createStudyShareCard } from '../src/share-card.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const app = read('src/app.mjs');
const html = read('index.html');
const styles = read('styles.css');

const VERSE = 'Então Jonas se levantou e foi a Nínive. Ora, Nínive era uma cidade extremamente grande.';
const STUDY = `CONTEXTO
Depois do peixe, a palavra veio de novo.

FRASE POR FRASE
“Então Jonas se levantou e foi a Nínive.” — Agora ele obedece, ao contrário de Jonas 1:3.

“Ora, Nínive era uma cidade extremamente grande.” — A tarefa era enorme.

SENTIDO DO VERSÍCULO
Uma **ponte** entre a fuga e a pregação.

LIGAÇÕES NA BÍBLIA
Jonas 1:3 — A fuga.
Mateus 12:41 — Jesus lembra os ninivitas.

PARA HOJE
Deus dá outra chance.`;
const target = (number = 3, extra = {}) => ({ bookId: 'JON', bookName: 'Jonas', chapter: 3, verse: { number, text: VERSE }, ...extra });
const make = (number = 3, now = 1000, extra = {}) => createStudy({ target: target(number, extra), study: STUDY, now });

test('guarda um estudo por versículo e versão e só aceita versículo', () => {
  assert.equal(studyId(target()), 'JON.3.3:BPM');
  assert.equal(studyId(target(3, { version: 'ONBV' })), 'JON.3.3:ONBV');
  // Capítulo inteiro não entra nos estudos guardados.
  assert.equal(studyId({ bookName: 'Jonas', chapter: 3, currentVerses: [] }), null);
  assert.equal(createStudy({ target: { bookName: 'Jonas', chapter: 3 }, study: STUDY }), null);
  assert.equal(createStudy({ target: target(), study: '   ' }), null);
  const list = [make(), make(3, 2000, { version: 'ONBV' })];
  assert.equal(findStudy(list, target()).version, 'BPM');
  assert.equal(findStudy(list, target(3, { version: 'ONBV' })).createdAt, 2000);
  assert.equal(findStudy(list, target(4)), null);
  // Reabrir devolve o mesmo alvo da janela (a BPM vai sem o campo version, como no resto do app).
  assert.deepEqual(studyTarget(list[0]), target());
  assert.deepEqual(studyTarget(list[1]), target(3, { version: 'ONBV' }));
});

test('dado estragado no aparelho não derruba a lista nem leva para outro site', () => {
  for (const value of [null, undefined, 'x', {}, { items: 'x' }]) assert.deepEqual(normalizeStudies(value), []);
  const good = make();
  const items = [null, 7, { ...good, study: '' }, { ...good, chapter: 0 }, { ...good, createdAt: 'ontem' }, { ...good, text: 'x'.repeat(5000) }, good];
  assert.deepEqual(normalizeStudies({ items }), [good]);
  const study = createStudy({
    target: target(), study: STUDY, now: 5,
    refs: [{ book: 'MAT', chapter: 12, verse: 41 }, { book: 'JON', chapter: 1, verse: 1, endChapter: 1, endVerse: 3 }, { book: 'MAT' }],
    articles: [{ title: 'Nínive', url: 'https://pt.wikipedia.org/wiki/N%C3%ADnive' }, { title: 'Outro', url: 'https://exemplo.com/' }, { title: 'Script', url: 'javascript:alert(1)' }],
  });
  assert.deepEqual(study.refs, [
    { book: 'MAT', chapter: 12, verse: 41, endChapter: 12, endVerse: 41 },
    { book: 'JON', chapter: 1, verse: 1, endChapter: 1, endVerse: 3 },
  ]);
  assert.deepEqual(study.articles.map(({ title }) => title), ['Nínive']);
});

test('grava, troca o antigo, apaga, devolve na ordem e respeita o limite', async () => {
  const indexedDBImpl = fakeIndexedDB();
  const options = { indexedDBImpl };
  assert.deepEqual(await loadStudies(options), []);
  await saveStudy(make(1, 1000), options);
  await saveStudy(make(2, 2000), options);
  const renewed = await saveStudy(make(1, 3000), options);
  assert.deepEqual(renewed.map(({ number, createdAt }) => [number, createdAt]), [[1, 3000], [2, 2000]]);
  assert.deepEqual(await loadStudies(options), renewed);
  // Apagar e desfazer: volta para o lugar da data.
  const [first, second] = renewed;
  assert.deepEqual((await deleteStudy(second.id, options)).map(({ number }) => number), [1]);
  assert.deepEqual(await saveStudy(second, options), [first, second]);
  // Não mexe no que os planos e o grupo guardam no mesmo banco.
  await writeDbKey('planos', { a: 1 }, options);
  for (let number = 10; number < 10 + MAX_STUDIES; number += 1) await saveStudy(make(number, 10000 + number), options);
  const full = await loadStudies(options);
  assert.equal(full.length, MAX_STUDIES);
  assert.equal(full[0].number, 9 + MAX_STUDIES);
  assert.equal(findStudy(full, target(2)), null, 'o mais antigo saiu');
  assert.deepEqual(await readDbKey('planos', options), { a: 1 });
  assert.equal((await readDbKey(STUDIES_KEY, options)).version, 1);
});

test('sem armazenamento a gravação avisa com null; ler e gravar ficam na mesma transação', async () => {
  assert.equal(await saveStudy(make(), { indexedDBImpl: undefined }), null);
  assert.deepEqual(await loadStudies({ indexedDBImpl: undefined }), []);
  // O navegador põe as transações em fila: com uma só, duas abas gravando juntas não se apagam.
  assert.match(read('src/plan-store.mjs'), /export async function updateDbKey[\s\S]*?const request = store\.get\(key\);[\s\S]*?store\.put\(/);
});

test('procura sem acento e mostra a data pelo calendário', () => {
  const list = [make(), createStudy({ target: { bookId: 'ACT', bookName: 'Atos', chapter: 2, verse: { number: 38, text: 'Arrependam-se.' } }, study: 'PARA HOJE\nO batismo.', now: 9 })];
  assert.deepEqual(searchStudies(list, 'ninive JONAS').map(({ bookId }) => bookId), ['JON']);
  assert.deepEqual(searchStudies(list, 'Atos 2:38').map(({ bookId }) => bookId), ['ACT']);
  assert.deepEqual(searchStudies(list, 'batismo').map(({ bookId }) => bookId), ['ACT']);
  assert.equal(searchStudies(list, ' ').length, 2);
  assert.equal(searchStudies(list, 'jonas batismo').length, 0);
  const now = new Date(2026, 11, 24, 1, 0);
  assert.equal(studyDateLabel(new Date(2026, 11, 24, 0, 5).getTime(), now), 'hoje');
  assert.equal(studyDateLabel(new Date(2026, 11, 23, 23, 50).getTime(), now), 'ontem');
  assert.equal(studyDateLabel(new Date(2026, 11, 20).getTime(), now), '20 de dezembro');
  assert.equal(studyDateLabel(new Date(2025, 0, 2).getTime(), now), '2 de janeiro de 2025');
});

test('texto para enviar: resumo, inteiro, aviso da IA, versão e link', () => {
  const item = createStudy({ target: target(3, { version: 'ONBV' }), study: STUDY, now: 1, articles: [{ title: 'Nínive', url: 'https://pt.wikipedia.org/wiki/N' }] });
  const link = 'https://exemplo.org/?versiculo=JON.3.3';
  const summary = formatStudyText(item, { kind: 'resumo', link, bold: true });
  assert.ok(summary.startsWith(`*Jonas 3:3*\n“${VERSE}”\n\n*Sentido do versículo*\nUma ponte entre`), summary);
  assert.match(summary, /\*Para hoje\*\nDeus dá outra chance\./);
  assert.match(summary, /Texto bíblico: Biblica® Open Nova Bíblia Viva \(ONBV\), CC BY-SA 4\.0\.\nExplicação feita com IA no Bíblia Viva; confira na sua Bíblia\./);
  assert.ok(summary.endsWith(link));
  assert.doesNotMatch(summary, /Contexto|Wikipédia/);
  const full = formatStudyText(item, { link });
  for (const title of ['Contexto', 'Frase por frase', 'Sentido do versículo', 'Ligações na Bíblia', 'Para hoje']) assert.match(full, new RegExp(`\\n${title}\\n`), title);
  assert.doesNotMatch(full, /\*/);
  assert.match(full, /“Então Jonas se levantou e foi a Nínive\.”\nAgora ele obedece/);
  assert.match(full, /Artigo da Wikipédia consultado: Nínive\./);
  // Como na tela: ligação já citada no Frase por frase não volta.
  assert.doesNotMatch(full, /Jonas 1:3 —/);
  // Sem as duas partes do resumo, vai o que houver.
  const odd = createStudy({ target: target(), study: 'Um texto sem partes.', now: 1 });
  assert.match(formatStudyText(odd, { kind: 'resumo' }), /Um texto sem partes\./);
  assert.equal(studyCardSection(odd), null);
  assert.deepEqual(studyCardSection(item), { title: 'Para hoje', text: 'Deus dá outra chance.' });
  // Fala dentro do versículo: aspas simples por dentro.
  const speech = createStudy({ target: { bookId: 'ACT', bookName: 'Atos', chapter: 2, verse: { number: 38, text: 'Pedro respondeu: “Arrependam-se.”' } }, study: STUDY, now: 1 });
  assert.match(formatStudyText(speech), /“Pedro respondeu: ‘Arrependam-se\.’”/);
});

test('cartão de imagem: escreve o versículo e a parte inteiros e cresce com texto longo', async () => {
  const draw = async (text, note) => {
    const written = [];
    const context = {
      set font(value) { this.size = Number(/(\d+)px/.exec(value)[1]); },
      measureText(value) { return { width: value.length * this.size * 0.5 }; },
      fillRect() {},
      fillText(value) { written.push(value); },
    };
    const canvas = { getContext: () => context, toBlob: (done) => done({ size: 1 }) };
    class FakeFile { constructor(parts, name) { this.name = name; } }
    const { file } = await createStudyShareCard(
      { bookName: '1 Crônicas', chapter: 1, number: 2, text, section: { title: 'Para hoje', text: note } },
      { documentObject: { createElement: () => canvas }, fileConstructor: FakeFile },
    );
    return { file, canvas, content: written.join(' ') };
  };
  const short = await draw(VERSE, 'Deus dá outra chance.');
  assert.equal(short.file.name, 'biblia-viva-estudo-1-cronicas-1-2.png');
  assert.equal(short.canvas.height, 1350);
  for (const part of [VERSE, 'Para hoje', 'Deus dá outra chance.', '1 Crônicas 1:2', 'BÍBLIA PORTUGUESA MUNDIAL · BPM', 'Explicação feita com IA']) assert.ok(short.content.includes(part), part);
  const longVerse = 'palavra '.repeat(120).trim();
  const long = await draw(longVerse, longVerse);
  assert.ok(long.canvas.height > 1350);
  assert.equal(long.content.split('palavra').length - 1, 240, 'nenhuma palavra cortada');
  await assert.rejects(createStudyShareCard({ bookName: 'Jonas', chapter: 3, number: 3, text: VERSE, section: null }), TypeError);
});

test('página e app: aba, barra, janela de envio e o que não muda', () => {
  for (const id of ['saved-tab-studies', 'studies-panel', 'studies-search', 'studies-list', 'studies-note', 'study-bar',
    'send-study', 'copy-study', 'study-share-dialog', 'study-share-send', 'study-share-text']) {
    assert.match(html, new RegExp(`id="${id}"`), id);
  }
  // No modo simples não há IA: a aba some.
  assert.match(html, /<button id="saved-tab-studies"[^>]*data-advanced>/);
  assert.match(app, /if \(state\.savedTab === 'estudos'\) setSavedTab\('favoritos'\);/);
  // A página avisa que os estudos não vão nas cópias, e o app não os põe no backup.
  assert.match(html, /Eles não vão no backup, na troca de aparelho nem na cópia na nuvem\./);
  const backup = app.slice(app.indexOf('function buildLocalBackup('), app.indexOf('function buildLocalBackup(') + 2500);
  assert.doesNotMatch(backup, /state\.studies/);
  // Gerar de novo sempre passa pelo formulário, com a autorização desmarcada.
  assert.match(app, /function startNewStudy\(\) \{[\s\S]*?studyConsent\.checked = false;/);
  // Só o versículo a fundo é guardado; o estudo do capítulo segue como era.
  assert.match(app, /const item = target\.verse \? createStudy\(\{/);
  assert.match(styles, /\.study-dialog\.is-reading \.study-consent-card/);
  // O texto da IA nunca vira HTML.
  assert.doesNotMatch(app.slice(app.indexOf('function renderStudies('), app.indexOf('async function restoreStudy(')), /innerHTML/);
});
