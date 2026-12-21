// Busca em toda a Bíblia: palavra inteira (com plural), acentos, "*" e nomes de livros nas referências.
// Os casos vêm do texto real da BPM: antes, "amor" achava "amorreus", "fé" achava "fez" e "Deus"
// achava "judeus"; "Salmo 23", "Jo 3:16" e "1Co 13" não abriam o capítulo certo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readBpmCorpus } from './usfx-corpus.mjs';
import { findBookByName, parseWordQuery, prepareBibleSearch, searchBible, searchChapter, wordForms } from '../src/bible-core.mjs';
import { readLeadingReference } from '../src/cross-refs.mjs';

const names = ['Gênesis', 'Êxodo', 'Levítico', 'Números', 'Deuteronômio', 'Josué', 'Juízes', 'Rute', '1 Samuel', '2 Samuel',
  '1 Reis', '2 Reis', '1 Crônicas', '2 Crônicas', 'Esdras', 'Neemias', 'Ester', 'Jó', 'Salmos', 'Provérbios', 'Eclesiastes',
  'Cantares de Salomão', 'Isaías', 'Jeremias', 'Lamentações', 'Ezequiel', 'Daniel', 'Oseias', 'Joel', 'Amós', 'Obadias',
  'Jonas', 'Miqueias', 'Naum', 'Habacuque', 'Sofonias', 'Ageu', 'Zacarias', 'Malaquias', 'Mateus', 'Marcos', 'Lucas', 'João',
  'Atos', 'Romanos', '1 Coríntios', '2 Coríntios', 'Gálatas', 'Efésios', 'Filipenses', 'Colossenses', '1 Tessalonicenses',
  '2 Tessalonicenses', '1 Timóteo', '2 Timóteo', 'Tito', 'Filemom', 'Hebreus', 'Tiago', '1 Pedro', '2 Pedro', '1 João',
  '2 João', '3 João', 'Judas', 'Apocalipse'];
const ids = ('GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN '
  + 'HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT '
  + 'PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV').split(' ');
const bookList = names.map((name, index) => ({ id: ids[index], name }));

// Corpus real, no formato que o app usa na busca.
const corpus = [...readBpmCorpus()].map(([id, chapters]) => ({
  id, name: names[ids.indexOf(id)], chapters: [...chapters].map(([chapter, verses]) => ({ chapter, verses })),
}));
prepareBibleSearch(corpus);
const all = (query) => searchBible(corpus, query, { limit: 100000 });
const has = (result, reference) => result.results.some((verse) => `${verse.bookId} ${verse.chapter}:${verse.number}` === reference);

test('plural pelas regras do português, com o acento que o plural ganha', () => {
  const cases = {
    amor: ['amor', 'amores'], céu: ['céu', 'céus'], ceu: ['ceu', 'ceus'], pecado: ['pecado', 'pecados'], rei: ['rei', 'reis'],
    homem: ['homem', 'homens'], luz: ['luz', 'luzes'], mulher: ['mulher', 'mulheres'], animal: ['animal', 'animais'],
    fiel: ['fiel', 'fiéis'], sol: ['sol', 'sóis'], agradável: ['agradável', 'agradáveis'], juiz: ['juiz', 'juízes'],
    // Terminadas em "s" não ganham plural ("Deus" não puxa "deuses"); exceções conferidas no texto.
    deus: ['deus'], jesus: ['jesus'], mão: ['mão', 'mãos'], pão: ['pão', 'pães'], mal: ['mal', 'males'], fez: ['fez'], '23': ['23'],
  };
  for (const [word, forms] of Object.entries(cases)) assert.deepEqual(wordForms(word), forms, word);
  for (const form of ['corações', 'capitães', 'irmãos']) {
    const base = form === 'corações' ? 'coração' : form === 'capitães' ? 'capitão' : 'irmão';
    assert.ok(wordForms(base).includes(form), `${base} → ${form}`);
  }
});

test('palavra inteira: "amor" não acha "amorreus" nem "clamor"; "fé" não acha "fez" nem "profeta"', () => {
  const amor = parseWordQuery('amor');
  assert.equal(amor.test('Por amor deles.'), true);
  assert.equal(amor.test('Os seus amores.'), true);
  assert.equal(amor.test('Os amorreus e os heteus.'), false);
  assert.equal(amor.test('Ouvi o clamor do povo.'), false);
  const fe = parseWordQuery('fé', new Set(['fé']));
  assert.equal(fe.test('O justo viverá pela fé.'), true);
  assert.equal(fe.test('Ele fez o profeta.'), false);
  // Caixa, pontuação, aspas e hífen não contam; a expressão precisa estar junta e na ordem.
  assert.equal(parseWordQuery('“AMOR DE Deus!”').test('Esse é o amor de Deus.'), true);
  assert.equal(parseWordQuery('amor de Deus').test('Deus é amor, de verdade.'), false);
  assert.equal(parseWordQuery('Mispate').test('chegaram a En-Mispate'), true);
  assert.equal(parseWordQuery('  ?! '), null);
  assert.equal(parseWordQuery('*'), null);
});

test('acentos: digitada com acento, só aquela; sem acento, a forma exata se ela existe no texto', () => {
  const vocabulary = new Set(['ira', 'irá', 'céu', 'pais', 'país']);
  // "ira" existe assim no texto: não acha "irá".
  assert.equal(parseWordQuery('ira', vocabulary).test('a ira do Senhor'), true);
  assert.equal(parseWordQuery('ira', vocabulary).test('ele irá embora'), false);
  // Com acento, só a forma acentuada.
  assert.equal(parseWordQuery('irá', vocabulary).test('ele irá embora'), true);
  assert.equal(parseWordQuery('irá', vocabulary).test('a ira do Senhor'), false);
  // "ceu" não existe sem acento: acha "céu" e "céus".
  assert.equal(parseWordQuery('ceu', vocabulary).test('No princípio, Deus criou os céus'), true);
  assert.equal(parseWordQuery('ceu', vocabulary).words[0].exact, false);
  assert.equal(parseWordQuery('pais', vocabulary).test('o seu país'), false);
});

test('"*" no fim acha as palavras que começam com ela', () => {
  const query = parseWordQuery('amar*');
  assert.deepEqual(query.words, [{ text: 'amar', prefix: true, exact: false }]);
  assert.equal(query.test('Amarás o Senhor, o seu Deus.'), true);
  assert.equal(query.test('Eles amaram as trevas.'), true);
  assert.equal(query.test('Samaria e Tamar'), false);
});

test('texto real da BPM: resultados certos e sem os pedaços de palavra', () => {
  const amor = all('amor');
  assert.ok(amor.results.every((verse) => /\bamor(es)?\b/i.test(verse.text)), 'todo resultado tem "amor" ou "amores"');
  assert.ok(amor.results.every((verse) => !/amorreu/i.test(verse.text) || /\bamor(es)?\b/i.test(verse.text)));
  assert.ok(amor.total > 300 && amor.total < 400, `amor: ${amor.total}`);
  const fe = all('fé');
  assert.ok(fe.total > 200 && fe.total < 300, `fé: ${fe.total} (antes, 4.596 com "fez" e "profeta")`);
  const god = all('Deus');
  // "DEUS" e "deus" contam (caixa não importa); "judeus" e "deuses" sozinhos, não.
  assert.ok(god.results.every((verse) => /(^|[^\p{L}])deus([^\p{L}]|$)/iu.test(verse.text)), 'sem "judeus" e "deuses" sozinhos');
  assert.ok(has(all('céu'), 'GEN 1:1'), '"céu" acha "céus" (Gênesis 1:1)');
  assert.ok(has(all('ceu'), 'GEN 1:1'), 'sem acento também');
  assert.ok(all('ira').results.every((verse) => /(^|[^\p{L}])iras?([^\p{L}]|$)/iu.test(verse.text)), '"ira" não acha "irá"');
  assert.ok(has(all('amar*'), 'DEU 6:5'), '"amar*" acha "Amarás" (Deuteronômio 6:5)');
  assert.ok(!has(all('amar'), 'DEU 6:5'), '"amar" sozinho é só a palavra inteira');
  assert.deepEqual(all('Senhor é o meu pastor').results.map((verse) => `${verse.bookId} ${verse.chapter}:${verse.number}`), ['PSA 23:1']);
  assert.ok(has(all('pão'), 'MAT 6:11'), '"pão" acha o pão nosso de cada dia');
});

test('busca no capítulo usa a mesma regra de palavra inteira', () => {
  const verses = [
    { number: 1, text: 'Os amorreus vieram.' },
    { number: 2, text: 'O amor é paciente.' },
  ];
  assert.deepEqual(searchChapter(verses, 'amor').map((verse) => verse.number), [2]);
});

test('livros: nome, sem acento, sem espaço, ordinal, romano, abreviação, outro nome e começo do nome', () => {
  const cases = {
    'Salmos': 'PSA', 'Salmo': 'PSA', 'Sl': 'PSA', 'Sl.': 'PSA', 'Jo': 'JHN', 'jo': 'JHN', 'Jó': 'JOB', 'João': 'JHN',
    'joao': 'JHN', '1 Coríntios': '1CO', '1Coríntios': '1CO', 'I Coríntios': '1CO', '1ª Coríntios': '1CO', '1Co': '1CO',
    'II Reis': '2KI', '3 jo': '3JN', 'III João': '3JN', 'Gn': 'GEN', 'gên': 'GEN', 'Apoc': 'REV', 'Cantares': 'SNG',
    'Cântico dos Cânticos': 'SNG', 'Atos dos Apóstolos': 'ACT', 'Mt': 'MAT', 'Fp': 'PHP', 'Fm': 'PHM', 'Tg': 'JAS',
    'Mar': 'MRK', 'Jud': 'JUD', 'Ecl': 'ECC',
  };
  for (const [name, id] of Object.entries(cases)) assert.equal(findBookByName(name, bookList), id, name);
  // Ambíguo ("Fil": Filipenses ou Filemom), curto demais ou palavra comum: não vira livro.
  for (const name of ['Fil', 'Ju', 'Deus', 'amor', 'Hinos', '2', '']) assert.equal(findBookByName(name, bookList), null, name);
  // Só livros que existem na lista do app.
  assert.equal(findBookByName('Sl', [{ id: 'GEN', name: 'Gênesis' }]), null);
});

test('estudo: as ligações da IA também aceitam abreviações e outros nomes', () => {
  assert.equal(readLeadingReference('Sl 33:11 — Os planos de Deus permanecem.', bookList).book, 'PSA');
  assert.equal(readLeadingReference('1Co 13:4 — O amor.', bookList).book, '1CO');
  assert.equal(readLeadingReference('Isso lembra Hebreus 11:3 — x', bookList), null);
});

test('app: referência aceita ".", "," e o nome colado ao número; livro de um capítulo; botão do "*"', () => {
  const app = readFileSync(new URL('../src/app.mjs', import.meta.url), 'utf8');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(app, /query\.trim\(\)\.match\(\/\^\(\.\+\?\)\\s\*\(\\d\{1,3\}\)\(\?:\\s\*\[:\.,\]\\s\*/);
  assert.match(app, /const book = findBookByName\(match\[1\], state\.books\);/);
  assert.match(app, /if \(chapters\.length === 1 && reference\.firstVerse === null && reference\.chapter > 1\) \{/);
  assert.match(html, /<button id="search-prefix" class="text-button search-prefix" type="button" hidden><\/button>/);
  assert.match(app, /Incluir palavras que começam com “\$\{typed\}”/);
  assert.match(app, /elements\.searchInput\.value = `\$\{state\.globalSearch\.term\.replace\(/);
  assert.match(app, /setTimeout\(\(\) => prepareBibleSearch\(state\.searchBooks\), 1500\);/);
  // O resultado vai para o alto da tela, logo abaixo do menu fixo (celular) e do título do capítulo.
  assert.match(app, /const target = state\.globalSearch \? elements\.searchSummary : elements\.verseList;\s+scrollBelowStickyHeader\(target\);/);
  assert.match(app, /const top = target\.getBoundingClientRect\(\)\.top \+ window\.scrollY - menu - heading - 12;/);
});
