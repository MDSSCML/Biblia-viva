// Devocionais: textos, versículos, fotos, páginas de link, regras, telas, servidor local, service worker e backup.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import vm from 'node:vm';
import { createBackup, validateBackup } from '../src/bible-core.mjs';
import { mergeBackups } from '../src/cloud-backup.mjs';
import { describeTransfer } from '../src/device-transfer.mjs';
import {
  afterDevotional,
  chooseStep,
  clearStep,
  describeDevotionals,
  devotionalIntro,
  devotionalLink,
  devotionalMessage,
  devotionalSpeech,
  devotionalsByTestament,
  emptyDevotionalState,
  followingDevotional,
  isDevotionalId,
  isNewDevotional,
  markDevotionalRead,
  mergeDevotionals,
  normalizeDevotionals,
  openDevotionals,
  parseDevotionalLink,
  photoPath,
  readDevotionals,
  shownDevotionals,
  shownVerses,
  showsWholePassage,
  situationCards,
  spokenReference,
  toggleSavedDevotional,
} from '../src/devotionals.mjs';
import { MAX_SPEECH_CHARS } from '../src/listen.mjs';
import { FALLBACK_PHOTO, MOMENT_PHOTOS } from '../src/moment.mjs';
import { PRAYERS } from '../src/moment-texts.mjs';
import { missingQuotes } from '../src/share-verses.mjs';
import { checkRequest } from '../src/study-server.mjs';
import { DEVOCIONAIS, SITUACOES } from '../tools/devocionais.mjs';
import { FOTOS } from '../tools/fotos.mjs';
import { readBpmCorpus } from './usfx-corpus.mjs';

const file = (path) => new URL(`../${path}`, import.meta.url);
const read = (path) => readFileSync(file(path), 'utf8').replace(/\r\n/g, '\n');
const raw = JSON.parse(read('data/devocionais.json'));
const data = readDevotionals(raw);
const html = read('index.html');
const app = read('src/app.mjs');
const styles = read('styles.css');
const item = (id) => data.items.find((entry) => entry.id === id);
/** Texto como aparece no HTML das páginas (tools/paginas/modelo.mjs). */
const escapeHtml = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Largura e altura de um WebP (VP8 com perdas, o formato em que as fotos foram gravadas). */
function webpSize(path) {
  const bytes = readFileSync(file(path));
  assert.equal(bytes.toString('ascii', 0, 4) + bytes.toString('ascii', 8, 16), 'RIFFWEBPVP8 ', path);
  return [bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff];
}

/** Largura e altura de um JPG (primeiro quadro SOF). */
function jpgSize(path) {
  const bytes = readFileSync(file(path));
  assert.equal(bytes.readUInt16BE(0), 0xffd8, path);
  let at = 2;
  while (at < bytes.length) {
    const marker = bytes[at + 1];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return [bytes.readUInt16BE(at + 7), bytes.readUInt16BE(at + 5)];
    at += 2 + bytes.readUInt16BE(at + 2);
  }
  throw new Error(`JPG sem tamanho: ${path}`);
}

/* ---------- Conteúdo ---------- */

test('devocionais: cada leva tem um para cada situação, com os versículos exatos da BPM', () => {
  const corpus = readBpmCorpus(readFileSync(file('corpus/por-bpm.usfx.xml'), 'utf8'));
  assert.equal(data.items.length, raw.items.length, 'nenhum texto descartado na leitura');
  assert.equal(data.items.length, 24);
  assert.deepEqual(data.situations, SITUACOES.map(({ id, nome, perto, porUltimo }) => ({ id, name: nome, near: perto, ...(porUltimo ? { last: true } : {}) })));
  assert.deepEqual(situationCards(data, emptyDevotionalState()).map(({ id }) => id), SITUACOES.map(({ id }) => id));
  for (const round of [1, 2]) {
    assert.deepEqual(data.items.filter((entry) => entry.round === round).map(({ situation }) => situation).sort(), SITUACOES.map(({ id }) => id).sort(), `leva ${round}`);
  }
  // O luto só é sugerido quando a pessoa o escolhe, ou quando não sobra outro.
  assert.deepEqual(data.situations.filter(({ last }) => last).map(({ id }) => id), ['luto']);
  assert.ok(data.situations.every(({ near }) => !near.includes('luto')));
  for (const entry of data.items) {
    const verses = corpus.get(entry.bookId).get(entry.chapter).filter(({ number }) => number >= entry.start && number <= entry.end);
    assert.deepEqual(entry.passage, verses.map(({ number, text }) => ({ number, text })), entry.id);
    assert.equal(entry.passage.length, entry.end - entry.start + 1, entry.id);
    assert.ok(shownVerses(entry, entry.passage).length > 0, entry.id);
    assert.ok(entry.minutes >= 3 && entry.minutes <= 4, `${entry.id}: ${entry.minutes} min`);
  }
});

test('devocionais: a numeração da passagem é a mesma nas outras versões do app', () => {
  for (const version of ['ONBV', 'BLIVRE', 'ARC1911']) {
    const { livros } = JSON.parse(read(`data/versoes/${version}.json`));
    for (const entry of data.items) {
      const verses = livros[entry.bookId][entry.chapter - 1];
      for (let number = entry.start; number <= entry.end; number += 1) {
        assert.ok(verses[number - 1]?.trim(), `${version} ${entry.id} ${number}`);
      }
    }
  }
});

test('devocionais: o arquivo do app acompanha os textos de tools/devocionais.mjs', () => {
  assert.equal(DEVOCIONAIS.length, data.items.length);
  for (const source of DEVOCIONAIS) {
    const entry = item(source.id);
    const round = DEVOCIONAIS.filter(({ situacao }) => situacao === source.situacao).indexOf(source) + 1;
    assert.deepEqual(
      [entry.title, entry.situation, entry.round, entry.text, entry.step, entry.stepShort, entry.prayer, entry.photo, entry.prayerPhoto],
      [source.titulo, source.situacao, round, source.texto, source.direcao, source.direcaoCurta, source.oracao, source.foto, source.fotoOracao],
      `${source.id}: rode node tools/gerar-devocionais.mjs`,
    );
  }
});

test('devocionais: nenhuma frase de fora (serviço, site ou telefone) e nada que suponha quem lê', () => {
  const outside = /m[ée]dic|psic[óo]log|psiqui|terap|hospital|profission|cl[íi]nic|procure ajuda|telefone|disque|cvv|https?:|www\./i;
  // Fala com qualquer pessoa: o texto não supõe homem ou mulher quando diz "você" ou "eu" na oração.
  const gendered = /\b(?:você|eu) (?:está|estou|se sente|me sinto|ficou|fiquei) (?:muito |tão )?(?:sozinh|cansad|perdid|abandonad)[oa]\b|\bobrigad[oa]\b/i;
  for (const entry of data.items) {
    const own = [entry.title, entry.stepShort, ...entry.text, ...entry.step, ...entry.prayer].join('\n');
    assert.doesNotMatch(own, outside, entry.id);
    assert.doesNotMatch(own, /[—–;…]|\.\.\./, entry.id);
    // Marta reclama na primeira pessoa; a frase é dela, não de quem lê.
    assert.doesNotMatch(own.replace('eu estou cansada e ninguém está vendo', ''), gendered, entry.id);
    assert.match(entry.prayer.at(-1), /Amém\.$/, entry.id);
    assert.ok(entry.stepShort.length <= 46, entry.id);
  }
});

test('devocionais: cada texto começa e termina do seu jeito', () => {
  // Três primeiras palavras do texto, a oração inteira e a direção: nada se repete de um para o outro.
  for (const pick of [
    (entry) => entry.text[0].split(' ').slice(0, 3).join(' '),
    (entry) => entry.text.at(-1).split(/(?<=[.?!]) /).at(-1),
    (entry) => entry.step.join(' '),
    (entry) => entry.stepShort,
    (entry) => entry.prayer.join(' '),
  ]) {
    const all = data.items.map(pick);
    assert.equal(new Set(all).size, all.length, all.filter((text, index) => all.indexOf(text) !== index).join(' | '));
  }
});

/* ---------- Fotos e páginas de link ---------- */

test('fotos: tamanho certo, leves, com autor e licença; a que pede crédito à vista fica fora do momento', () => {
  assert.deepEqual(Object.keys(data.photos), Object.keys(FOTOS));
  const covers = new Set(data.items.map(({ photo }) => photo));
  assert.equal(covers.size, data.items.length, 'cada devocional tem a sua foto');
  assert.equal(new Set(data.items.flatMap(({ photo, prayerPhoto }) => [photo, prayerPhoto])).size, data.items.length * 2, 'nem a foto da oração se repete');
  for (const [name, photo] of Object.entries(data.photos)) {
    assert.deepEqual(webpSize(photoPath(name).slice(2)), [1200, 800], name);
    assert.ok(statSync(file(photoPath(name))).size < 170_000, `${name} pesada demais`);
    assert.match(photo.url, /^https:\/\//, name);
    assert.ok(['CC0', 'Domínio público', 'Licença Unsplash', 'CC BY-SA 4.0'].includes(photo.license), name);
    if (/^CC BY/.test(photo.license)) assert.ok(photo.author && photo.licenseUrl, `${name}: a licença pede autor e link`);
  }
  let small = 0;
  for (const name of covers) {
    assert.deepEqual(webpSize(photoPath(name, 'mini').slice(2)), [480, 320], name);
    small += statSync(file(photoPath(name, 'mini'))).size;
    assert.deepEqual(jpgSize(`assets/fotos/link/${name}.jpg`), [1200, 630], name);
    assert.ok(statSync(file(`assets/fotos/link/${name}.jpg`)).size < 300_000, `${name}: a prévia do WhatsApp não abre foto pesada`);
  }
  assert.ok(small / covers.size < 15_000, 'as miniaturas entram na instalação: precisam ser leves');
  // Nenhuma foto sobrando na pasta.
  assert.deepEqual(readdirSync(file('assets/fotos')).filter((name) => name.endsWith('.webp')).sort(), Object.keys(data.photos).map((name) => `${name}.webp`).sort());
  // "Seu momento de hoje": duas fotos por tema, sem repetir a do cartão entre os temas.
  assert.deepEqual(Object.keys(MOMENT_PHOTOS).sort(), Object.keys(PRAYERS).sort());
  for (const [theme, photos] of Object.entries(MOMENT_PHOTOS)) {
    assert.equal(new Set(photos).size, 2, theme);
    for (const name of photos) assert.ok(data.photos[name] && !/^CC BY/.test(data.photos[name].license), `${theme}: ${name}`);
  }
  assert.equal(new Set(Object.values(MOMENT_PHOTOS).map(([first]) => first)).size, Object.keys(MOMENT_PHOTOS).length);
  assert.ok(existsSync(file(FALLBACK_PHOTO)));
});

test('página do link: foto e título na prévia, o texto inteiro para ler e um botão que abre o devocional no app', () => {
  const pages = readdirSync(file('devocional'));
  assert.deepEqual(pages.sort(), ['index.html', ...data.items.map(({ id }) => `${id}.html`)].sort());
  const site = html.match(/<meta property="og:url" content="([^"]+)">/)[1];
  for (const entry of data.items) {
    const page = read(`devocional/${entry.id}.html`);
    assert.ok(page.includes(`<meta property="og:title" content="${entry.title}">`), entry.id);
    assert.ok(page.includes(`<meta property="og:image" content="${site}assets/fotos/link/${entry.photo}.jpg">`), entry.id);
    assert.ok(page.includes(`<meta property="og:url" content="${devotionalLink(site, entry.id)}">`), entry.id);
    // O Google só mostra a página se ela tiver o texto e não mandar a pessoa embora sozinha.
    assert.doesNotMatch(page, /location\.(replace|href|assign)|http-equiv="refresh"/, entry.id);
    for (const paragraph of [...entry.text, ...entry.step, ...entry.prayer]) assert.ok(page.includes(escapeHtml(paragraph)), `${entry.id}: ${paragraph}`);
    assert.ok(page.includes(`href="../?devocional=${entry.id}" rel="nofollow">Abrir no aplicativo</a>`), entry.id);
    assert.match(page, /<meta property="og:description" content="[^"]{60,}">/, entry.id);
    const { author, license } = data.photos[entry.photo];
    assert.ok(page.includes(`>${author ?? 'Acervo Budgie Backgrounds'}</a> (`) && page.includes(license), `${entry.id}: crédito da foto`);
  }
});

/* ---------- Regras ---------- */

test('andamento: lê, guarda e escolhe sem mexer no estado anterior', () => {
  const now = new Date('2026-12-28T12:00:00.000Z');
  const empty = emptyDevotionalState();
  const opened = openDevotionals(empty, now);
  assert.equal(opened.opened, true);
  assert.equal(openDevotionals(opened, now), opened, 'já aberto: nada muda, nada é gravado');
  const done = markDevotionalRead(opened, 'jesus-chorou', '2026-12-28', now);
  assert.deepEqual(done.read, { 'jesus-chorou': '2026-12-28' });
  assert.deepEqual(empty, emptyDevotionalState());
  // A lista guarda a ordem da leitura, com a mais nova no fim, mesmo quando a pessoa relê no mesmo dia.
  const again = ['marta-marta', 'jesus-chorou'].reduce((state, id) => markDevotionalRead(state, id, '2026-12-28', now), done);
  assert.deepEqual(Object.keys(again.read), ['marta-marta', 'jesus-chorou']);
  const saved = toggleSavedDevotional(toggleSavedDevotional(done, 'jesus-chorou', now), 'marta-marta', now);
  assert.deepEqual(saved.saved, ['marta-marta', 'jesus-chorou'], 'o último guardado vem primeiro');
  assert.deepEqual(toggleSavedDevotional(saved, 'marta-marta', now).saved, ['jesus-chorou']);
  const chosen = chooseStep(saved, item('marta-marta'), '2026-12-28', now);
  assert.deepEqual(chosen.step, { id: 'marta-marta', title: 'Marta, Marta', text: item('marta-marta').stepShort, day: '2026-12-28' });
  assert.equal(clearStep(chosen, now).step, null);
  assert.equal(clearStep(empty, now), empty);
  assert.deepEqual(normalizeDevotionals(JSON.parse(JSON.stringify(chosen))), chosen, 'gravado e lido de volta, igual');
});

test('andamento: dado estragado fica de fora e nunca derruba a página', () => {
  for (const value of [null, 3, 'x', [], { read: 'x', saved: 'y', step: 7 }]) assert.deepEqual(normalizeDevotionals(value), emptyDevotionalState());
  const state = normalizeDevotionals({
    updatedAt: 'ontem', opened: 'sim', read: { 'jesus-chorou': '2026-12-28', '../x': '2026-12-28', 'marta-marta': 'hoje' },
    saved: ['jesus-chorou', 'jesus-chorou', '<b>', 5], step: { id: 'marta-marta', title: 'x'.repeat(500), text: 'y', day: '2026-12-28' },
  });
  assert.deepEqual(state, { ...emptyDevotionalState(), read: { 'jesus-chorou': '2026-12-28' }, saved: ['jesus-chorou'] });
  assert.equal(isDevotionalId('levante-se-e-coma'), true);
  for (const id of ['', 'Jesus-chorou', 'a--b', '-a', 'a-', '../a', 'a.html', 'x'.repeat(41), null]) assert.equal(isDevotionalId(id), false, String(id));
  assert.throws(() => readDevotionals({}), /não traz nenhum texto/);
  assert.throws(() => readDevotionals(null), /não traz nenhum texto/);
});

/** Estado de quem leu estes, um por dia, nesta ordem. */
const readState = (ids) => ({ ...emptyDevotionalState(), opened: true, read: Object.fromEntries(ids.map((id, index) => [id, `2027-01-${String(index + 1).padStart(2, '0')}`])) });
/** Devocionais de uma leva, na ordem da tela. */
const roundIds = (round) => SITUACOES.map(({ id }) => data.items.find((entry) => entry.situation === id && entry.round === round).id);

test('cartões: os 12 ficam os mesmos até a pessoa ler todos, e então mudam juntos', () => {
  const ids = (state) => situationCards(data, state).map(({ next }) => next.id);
  // Quem está chegando: a primeira leva, sem nenhum aviso.
  const fresh = situationCards(data, emptyDevotionalState());
  assert.deepEqual(fresh.map(({ next }) => next.id), roundIds(1));
  assert.ok(fresh.every(({ isNew, read }) => !isNew && !read));
  assert.equal(devotionalIntro(data, emptyDevotionalState()), 'Um texto para ler com calma, uma direção e uma oração.');
  // A cada leitura, só o "Lido" aparece; nenhum cartão muda antes do último.
  for (let total = 1; total < 12; total += 1) {
    const state = readState(roundIds(1).slice(0, total));
    assert.deepEqual(ids(state), roundIds(1), `${total} lidos`);
    assert.deepEqual(situationCards(data, state).map(({ read, isNew }) => [read, isNew]), roundIds(1).map((_, index) => [index < total, false]));
    assert.equal(devotionalIntro(data, state), `Você leu ${total} dos 12. Quando terminar, entram outros 12.`);
  }
  // Leu o último: os 12 mudam de uma vez, todos "Novo".
  const first = readState(roundIds(1));
  assert.deepEqual(situationCards(data, first).map(({ next, isNew, read }) => [next.id, isNew, read]), roundIds(2).map((id) => [id, true, false]));
  assert.equal(devotionalIntro(data, first), 'Entraram 12 novos. Os que você já leu estão em Pela Bíblia.');
  // Nos novos é igual: o lido ganha "Lido", e os outros continuam ali.
  const some = readState([...roundIds(1), ...roundIds(2).slice(0, 3)]);
  assert.deepEqual(ids(some), roundIds(2));
  assert.deepEqual(situationCards(data, some).map(({ read, isNew }) => [read, isNew]), roundIds(2).map((_, index) => [index < 3, index >= 3]));
  assert.equal(devotionalIntro(data, some), 'Você leu 3 dos 12 novos. Os anteriores estão em Pela Bíblia.');
  // Com uma terceira leva no arquivo, a conta continua.
  const third = { ...data, items: [...data.items, ...roundIds(1).map((id) => ({ ...item(id), id: `outro-${id}`.slice(0, 40), round: 3 }))] };
  assert.equal(devotionalIntro(third, some), 'Você leu 3 dos 12 novos. Quando terminar, entram outros 12.');
  // Leu todos: volta, em cada momento, o que foi lido há mais tempo, com "Lido".
  const all = readState([...roundIds(1), ...roundIds(2)]);
  assert.deepEqual(ids(all), roundIds(1));
  assert.ok(situationCards(data, all).every(({ read, isNew }) => read && !isNew));
  assert.equal(devotionalIntro(data, all), 'Você já leu todos. Toque em um cartão para ler de novo.');
  // Arquivo antigo, sem o número da leva: continua abrindo.
  const old = { ...data, items: data.items.filter(({ round }) => round === 1).map(({ round, ...entry }) => entry) };
  assert.equal(situationCards(old, readState(['jesus-chorou'])).find(({ id }) => id === 'luto').read, true);
  assert.equal(devotionalIntro(old, readState(['jesus-chorou'])), 'Você leu 1 dos 12.');
});

test('próximo: um dos 12 que ainda falta, parecido com o que a pessoa leu, e o luto só por último', () => {
  const next = (ids, from) => followingDevotional(data, readState(ids), from)?.id;
  assert.equal(next(['jesus-dormia-no-barco']), 'o-poco-que-ela-nao-via', 'sem dizer de onde vem, vale o último lido');
  assert.equal(next(['jesus-dormia-no-barco', 'o-poco-que-ela-nao-via']), 'levante-se-e-coma');
  assert.equal(next(['marta-marta', 'jesus-dormia-no-barco'], 'marta-marta'), 'jose-chorou-alto');
  // No mesmo dia, vale a ordem da leitura.
  const sameDay = ['marta-marta', 'jesus-dormia-no-barco'].reduce((state, id) => markDevotionalRead(state, id, '2027-01-01'), emptyDevotionalState());
  assert.equal(followingDevotional(data, sameDay).id, 'o-poco-que-ela-nao-via');
  // Terminou os 12: o próximo é o novo do mesmo momento.
  assert.equal(next([...roundIds(1).slice(0, -1).reverse(), roundIds(1).at(-1)]), 'so-um-voltou');
  // Veio por um link de um texto que ainda não entrou: o próximo sai dos 12 dela.
  assert.equal(next(['traga-a-capa']), 'o-poco-que-ela-nao-via');
  // Seguindo sempre o próximo, a pessoa lê os 12 primeiros, depois os 12 novos, sem repetir; o luto fecha cada leva.
  let state = emptyDevotionalState();
  let id = 'jesus-dormia-no-barco';
  const path = [];
  while (!state.read[id]) {
    state = markDevotionalRead(state, id, '2027-01-01');
    path.push(id);
    id = followingDevotional(data, state, id).id;
  }
  assert.deepEqual(path.map((done) => item(done).round), [...Array(12).fill(1), ...Array(12).fill(2)]);
  assert.equal(item(path[11]).situation, 'luto');
  assert.equal(id, path[0], 'lidos todos, volta o lido há mais tempo');
  // Um texto só no arquivo: não há próximo.
  assert.equal(followingDevotional({ ...data, items: [item('jesus-chorou')] }, readState(['jesus-chorou'])), null);
});

test('depois do "Amém": o próximo; os 12 novos para quem terminou os 12; o mais antigo para quem leu todos', () => {
  const amen = (ids, id) => {
    const before = readState(ids);
    return afterDevotional(data, before, markDevotionalRead(before, id, '2027-02-01'), id);
  };
  const common = amen([], 'jesus-dormia-no-barco');
  assert.deepEqual([common.kind, common.title, common.text, common.next.id, common.action], ['next', 'Seu próximo, quando você quiser', '', 'o-poco-que-ela-nao-via', 'Escolher outro']);
  // Até o décimo primeiro, nada de novo entra.
  const first = roundIds(1);
  first.slice(0, -1).forEach((id, index) => assert.equal(amen(first.slice(0, index), id).kind, 'next', id));

  const last = first.at(-1);
  const round = amen(first.slice(0, -1), last);
  assert.deepEqual([round.kind, round.title, round.text, round.action], ['round', 'Você leu os 12 devocionais.', 'Outros 12 acabaram de entrar, um para cada momento.', 'Ver os 12 novos']);
  assert.deepEqual(round.photos, roundIds(2).map((id) => item(id).photo));
  // Reler o mesmo texto não termina nada outra vez.
  assert.equal(amen(first, last).kind, 'next');
  // Leu alguns dos novos por um link, antes da hora: não adianta nem atrapalha a troca.
  assert.equal(amen(first.slice(0, 5), 'traga-a-capa').kind, 'next');
  const linked = amen([...first.slice(0, -1), 'traga-a-capa'], last);
  assert.deepEqual([linked.kind, linked.title, linked.photos.length], ['round', 'Você leu os 12 devocionais.', 12]);

  const every = [...first, ...roundIds(2)];
  const done = amen(every.slice(0, -1), every.at(-1));
  assert.deepEqual([done.kind, done.title, done.next.id, done.action], ['all', 'Você leu os 24 devocionais.', every[0], 'Escolher outro']);
  const again = amen(every, every[0]);
  assert.deepEqual([again.kind, again.title, again.next.id], ['next', 'Para ler de novo, quando você quiser', every[1]]);
});

test('lista "Pela Bíblia": na ordem dos livros, por Testamento, e o trecho de cada texto', () => {
  // Os novos só aparecem na lista quando entram, a não ser o que a pessoa já leu por um link.
  const titles = (state) => shownDevotionals(data.items, state).map(({ id }) => id);
  assert.deepEqual(titles(emptyDevotionalState()).sort(), roundIds(1).sort());
  assert.equal(titles(readState(roundIds(1).slice(0, 11))).length, 12);
  assert.equal(titles(readState(['traga-a-capa'])).length, 13);
  assert.equal(titles(readState(roundIds(1))).length, 24);
  assert.equal(devotionalIntro(data, readState(['jesus-chorou']), 'biblia'), 'Você leu 1 de 12.');
  assert.equal(devotionalIntro(data, readState(roundIds(1)), 'biblia'), 'Você leu 12 de 24.');
  assert.equal(devotionalIntro(data, readState(data.items.map(({ id }) => id)), 'biblia'), 'Você já leu os 24.');
  assert.deepEqual(data.items.filter((entry) => isNewDevotional(data.items, readState(['jesus-chorou']), entry)), []);
  assert.equal(data.items.filter((entry) => isNewDevotional(data.items, readState(roundIds(1)), entry)).length, 12);

  const [old, recent] = devotionalsByTestament(data.items);
  assert.deepEqual([old.name, recent.name], ['Antigo Testamento', 'Novo Testamento']);
  assert.equal(old.items.length + recent.items.length, data.items.length);
  assert.deepEqual(old.items.map(({ reference }) => reference), [
    'Gênesis 21:8–21', 'Gênesis 40:14–23', 'Gênesis 45:1–15', 'Êxodo 13:17–22', 'Êxodo 16:13–24', 'Êxodo 17:8–15', '1 Samuel 1:1–20', '1 Reis 19:1–18', '2 Reis 4:1–7', 'Salmos 103', 'Jonas 3',
  ]);
  assert.equal(showsWholePassage(item('marta-marta')), true);
  assert.equal(showsWholePassage(item('brasas-na-praia')), false);
  assert.deepEqual(shownVerses(item('jose-chorou-alto'), item('jose-chorou-alto').passage).map(({ number }) => number), [2, 3, 4, 5, 15]);
  assert.equal(shownVerses(item('jose-chorou-alto'), item('jose-chorou-alto').passage, true).length, 15);
  // Fala que começa antes do trecho ou continua depois: nenhuma aspa fica faltando, e a passagem inteira não muda.
  for (const entry of data.items) {
    for (const range of entry.shown) {
      const texts = shownVerses({ ...entry, shown: [range] }, entry.passage).map((verse) => verse.text);
      assert.deepEqual(missingQuotes(texts), { before: '', after: '' }, `${entry.id} ${range}`);
    }
    assert.deepEqual(shownVerses(entry, entry.passage, true), entry.passage, entry.id);
  }
  assert.match(shownVerses(item('com-a-porta-trancada'), item('com-a-porta-trancada').passage)[3].text, /“Recebam o Espírito Santo!”$/);
});

test('link e mensagem: abrem o mesmo texto, e link estragado não abre nada', () => {
  assert.equal(devotionalLink('https://mdsscml.github.io/Biblia-viva/', 'jesus-chorou'), 'https://mdsscml.github.io/Biblia-viva/devocional/jesus-chorou.html');
  assert.equal(devotionalLink('http://localhost:4173/index.html', 'jesus-chorou'), 'http://localhost:4173/devocional/jesus-chorou.html');
  assert.equal(parseDevotionalLink('?devocional=jesus-chorou'), 'jesus-chorou');
  for (const search of ['', '?devocional=', '?devocional=../../x', '?versiculo=JHN.3.16', '?devocional=%3Cb%3E']) assert.equal(parseDevotionalLink(search), null, search);
  const entry = item('brasas-na-praia');
  const text = devotionalMessage(entry, 'https://exemplo.com/x', { bold: true });
  assert.match(text, /^\*Brasas na praia\*\nJoão 21:1–19\n\nTem cheiro que leva/);
  assert.match(text, /Leia inteiro na Bíblia Viva:\nhttps:\/\/exemplo\.com\/x$/);
  assert.match(devotionalMessage(entry, 'https://exemplo.com/x'), /^Brasas na praia\n/);
});

test('leitura em voz alta: falas curtas, na ordem da tela, cada uma com a parte que destaca', () => {
  for (const entry of data.items) {
    const verses = shownVerses(entry, entry.passage);
    const queue = devotionalSpeech(entry, verses);
    assert.ok(queue.every(({ text }) => text.length > 0 && text.length <= MAX_SPEECH_CHARS), entry.id);
    assert.ok(queue.every(({ text }) => !/SENHOR|[“”]/.test(text)), `${entry.id}: aspas e SENHOR atrapalham a voz`);
    const parts = [...new Set(queue.map(({ part }) => part))];
    assert.deepEqual(parts, [
      'titulo', ...verses.map(({ number }) => `verso-${number}`), ...entry.text.map((_, index) => `texto-${index}`),
      'direcao', ...entry.step.map((_, index) => `direcao-${index}`), 'oracao', ...entry.prayer.map((_, index) => `oracao-${index}`),
    ], entry.id);
    // Nada do texto se perde ao cortar.
    const spoken = queue.filter(({ part }) => part.startsWith('texto-')).map(({ text }) => text).join(' ');
    assert.equal(spoken, entry.text.join(' ').replace(/[“”]/g, ''), entry.id);
  }
  assert.equal(spokenReference(item('levante-se-e-coma')), 'Primeiro Reis 19, versículos 1 a 18');
  assert.equal(spokenReference(item('nao-esqueca-nenhum')), 'Salmos 103');
  assert.equal(spokenReference({ bookId: '1CO', bookName: '1 Coríntios', chapter: 13, start: 4, end: 4, reference: '1 Coríntios 13:4' }), 'Primeira Coríntios 13, versículo 4');
});

/* ---------- Telas ---------- */

test('telas: menu, linha em Hoje, página, janela e direção, sem IA e sem HTML solto', () => {
  assert.match(html, /<button class="nav-item" type="button" data-view="devotional">/);
  assert.match(html, /<section id="devotional-view" class="view" aria-labelledby="devotional-heading" hidden>/);
  // A direção fica antes do convite do dia e nasce escondida; a linha dos devocionais é a primeira dos atalhos.
  assert.ok(html.indexOf('id="devotional-now"') < html.indexOf('id="moment-card"'));
  assert.match(html, /<section id="devotional-now"[^>]*hidden>/);
  assert.match(html, /<div class="today-links">\s*(?:<!--[\s\S]*?-->\s*)?<button id="today-devotional"/);
  // Nada disso é "avançado": continua no modo simples.
  const block = html.slice(html.indexOf('<dialog id="devotional-dialog"'), html.indexOf('</dialog>', html.indexOf('<dialog id="devotional-dialog"')));
  assert.doesNotMatch(block, /data-advanced/);
  for (const id of ['close', 'pause', 'save', 'listen', 'whole', 'step-choose', 'amen', 'send', 'chapter', 'others']) assert.match(block, new RegExp(`<button id="devotional-${id}"`), id);
  assert.match(block, /<h2 id="devotional-title"[^>]*tabindex="-1"/);
  // Depois do "Amém", o próximo texto vem antes de enviar; as fotos dos novos são enfeite para o leitor de tela.
  const after = ['devotional-after-title', 'devotional-mosaic', 'devotional-next"', 'devotional-others', 'devotional-send"', 'devotional-chapter'].map((id) => block.indexOf(`id="${id}`));
  assert.ok(after.every((at, index) => at > (after[index - 1] ?? 0)), after.join(' '));
  assert.match(block, /<div id="devotional-mosaic" class="devotional-mosaic" aria-hidden="true" hidden>/);

  const code = app.slice(app.indexOf('/* ---------- Devocionais ----------'), app.indexOf(' * Lê um valor local e sinaliza dados inválidos'));
  assert.ok(code.length > 10_000);
  assert.doesNotMatch(code, /innerHTML|insertAdjacentHTML|requestStudy|requestAnswer|markChapterRead|completeChapterReading|learnFrom/);
  assert.match(code, /registerStreakReading\(\{ quiet: true \}\)/);
  // Fechar de qualquer jeito cala a voz.
  assert.match(code, /devotionalDialog\.addEventListener\('close', \(\) => \{\s*const \{ open \} = state\.devotional;\s*stopDevotionalVoice\(\);/);
  // O próximo abre por cima do que está aberto: a voz do anterior para antes.
  assert.match(code, /async function openDevotional\(id\) \{[\s\S]*?stopDevotionalVoice\(\);\s*changeDevotionals\(\(mine\) => openDevotionals\(mine\)\);\s*const open = /);
  // O arquivo dos textos só é lido quando faz falta, nunca na abertura do app. Para mostrar o próximo na página
  // "Hoje", só para quem já leu algum, e com o aparelho parado.
  assert.doesNotMatch(app.slice(app.indexOf('\ninitializeStickyReader();')), /loadDevotionals|DEVOTIONALS_URL/);
  assert.match(code, /const reader = Object\.keys\(mine\.read\)\.length > 0;/);
  assert.match(code, /if \(reader\) preloadDevotionals\(\);/);
  assert.equal((app.match(/preloadDevotionals\(\)/g) ?? []).length, 2, 'a função e um só lugar que chama');
  assert.match(code, /requestIdleCallback/);
});

test('visual: texto acompanha o tamanho da letra, tema escuro próprio e fotos por variável', () => {
  const block = styles.slice(styles.indexOf('   Devocionais (regras em src/devotionals.mjs)'));
  for (const selector of ['.devotional-passage p {', '.devotional-text p {', '.devotional-text p:first-child {', '.devotional-step-text p {', '.devotional-prayer-text p {', '.devotional-now-text {']) {
    const rule = block.slice(block.indexOf(selector), block.indexOf('}', block.indexOf(selector)));
    assert.match(rule, /font-size: calc\([^;]*var\(--reading-scale\)\)/, selector);
  }
  for (const name of ['paper', 'ink', 'heading', 'soft', 'line', 'tint', 'link', 'number', 'spoken']) {
    assert.equal((block.match(new RegExp(`--devotional-${name}:`, 'g')) ?? []).length, 2, `--devotional-${name} no claro e no escuro`);
  }
  assert.match(styles, /:root\[data-view="devotional"\] \.topbar \{\s*display: none;/);
  assert.match(block, /prefers-reduced-motion: reduce\) \{[\s\S]*?\.devotional-after \{\s*animation: none;/);
  // Nenhuma foto fixa no CSS: todas entram por setPhoto, que tem a reserva para quando falta internet.
  assert.doesNotMatch(styles, /url\("assets\//);
  assert.equal((styles.match(/var\(--moment-photo, none\)/g) ?? []).length, 4);
});

/* ---------- Servidor local e service worker ---------- */

test('servidor local: fotos e páginas de devocional com nome conhecido; nenhum outro caminho', () => {
  const status = (url) => checkRequest({ method: 'GET', url, headers: { host: 'localhost:4173' } }, 4173);
  for (const url of ['/assets/fotos/barcos.webp', '/assets/fotos/mini/barcos.webp', '/assets/fotos/link/barcos.jpg', '/devocional/brasas-na-praia.html', '/devocional/brasas-na-praia.html?x=1', '/devocional/', '/data/devocionais.json']) assert.equal(status(url), 200, url);
  for (const url of ['/assets/fotos/LEIA-ME.md', '/assets/fotos/../../.env', '/assets/fotos/barcos.jpg', '/assets/fotos/link/barcos.webp', '/devocional', '/devocional/..%2f.env', '/devocional/.html', '/tools/devocionais.mjs', '/devocional/a/b.html']) assert.equal(status(url), 404, url);
});

test('service worker: link de devocional abre o texto no app, com ou sem internet', () => {
  const listeners = new Map();
  const scope = 'https://exemplo.com/Biblia-viva/';
  const context = vm.createContext({
    self: { location: new URL('sw.js', scope), registration: { scope }, clients: {}, addEventListener: (name, callback) => listeners.set(name, callback) },
    URL, Date, Math, Promise, setTimeout, clearTimeout,
    Response: { redirect: (url, code) => ({ url, code }) },
    caches: { open: async () => ({ match: async () => undefined, put: async () => {} }) },
    fetch: async () => { throw new Error('sem rede'); },
  });
  vm.runInContext(read('sw.js'), context);
  const visit = (path, mode = 'navigate') => {
    let answer;
    listeners.get('fetch')({ request: { method: 'GET', mode, url: new URL(path, scope).href }, respondWith: (value) => { answer = value; }, waitUntil() {} });
    return answer;
  };
  assert.deepEqual({ ...visit('devocional/jesus-chorou.html') }, { url: `${scope}?devocional=jesus-chorou`, code: 302 });
  // A lista, página de outra pasta, nome estranho ou pedido que não é abrir página: segue o caminho normal.
  for (const [path, mode] of [['devocional/', 'navigate'], ['devocional/index.html', 'navigate'], ['devocional/Jesus.html', 'navigate'], ['outra/devocional/jesus-chorou.html', 'navigate'], ['devocional/jesus-chorou.html', 'no-cors']]) {
    const answer = visit(path, mode);
    assert.equal(typeof answer?.then, 'function', path);
    answer.catch(() => {});
  }
});

/* ---------- Backup, troca de aparelho e nuvem ---------- */

test('backup: leva lidos, guardados e a direção; de um aparelho para o outro, soma', () => {
  const base = { favorites: [], notes: {}, completedDays: [], position: null };
  const mine = { ...emptyDevotionalState(), updatedAt: '2026-12-28T10:00:00.000Z', opened: true, read: { 'jesus-chorou': '2026-12-28' }, saved: ['jesus-chorou'], step: null };
  const other = {
    ...emptyDevotionalState(), updatedAt: '2026-12-20T10:00:00.000Z', read: { 'jesus-chorou': '2026-12-01', 'marta-marta': '2026-12-20' }, saved: ['marta-marta'],
    step: { id: 'marta-marta', title: 'Marta, Marta', text: 'Escutar', day: '2026-12-20' },
  };
  const backup = validateBackup(JSON.parse(JSON.stringify(createBackup({ ...base, devotionals: mine }))));
  assert.deepEqual(backup.devotionals, mine);
  assert.equal('devotionals' in createBackup({ ...base, devotionals: null }), false, 'quem nunca usou não leva nada');
  assert.equal('devotionals' in validateBackup(createBackup(base)), false, 'backup antigo continua valendo');
  assert.throws(() => validateBackup({ ...createBackup(base), devotionals: ['x'] }), /devocionais inválidos/);
  const merged = mergeBackups(backup, validateBackup(createBackup({ ...base, devotionals: other })));
  assert.deepEqual(merged.devotionals.read, { 'jesus-chorou': '2026-12-28', 'marta-marta': '2026-12-20' });
  assert.deepEqual(merged.devotionals.saved, ['jesus-chorou', 'marta-marta']);
  assert.equal(merged.devotionals.step, null, 'a direção já feita no aparelho mexido por último não volta');
  assert.deepEqual(mergeDevotionals(other, mine).step, null);
  assert.deepEqual(mergeDevotionals(undefined, other), other);
  assert.equal(describeDevotionals(merged.devotionals), 'Devocionais: 2 lidos e 2 guardados');
  assert.equal(describeDevotionals(mine), 'Devocionais: 1 lido e 1 guardado');
  assert.equal(describeDevotionals(undefined), null);
  assert.ok(describeTransfer(merged).includes('Devocionais: 2 lidos e 2 guardados'));
});
