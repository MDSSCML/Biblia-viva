// Palavras difíceis e medidas: dados do glossário, leitura de números por extenso, conversões,
// regras de cada palavra conferidas nas quatro versões, escolha do que sublinhar, lista e preferência.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readBpmCorpus } from './usfx-corpus.mjs';
import { wordForms } from '../src/bible-core.mjs';
import {
  GLOSSARY_CATEGORIES,
  GLOSSARY_ENTRIES,
  GLOSSARY_STORAGE_KEY,
  findGlossaryEntry,
  findGlossaryTerms,
  formatMeasure,
  formatNumber,
  glossaryEquivalences,
  glossarySearchWords,
  glossaryValue,
  glossaryVerseDetails,
  measureRule,
  parseGlossaryRef,
  parsePortugueseNumber,
  readQuantity,
  resolveGlossaryEnabled,
  searchGlossary,
  selectGlossaryLinks,
} from '../src/glossary.mjs';
import { applyPreferences, collectPreferences, normalizePreferences } from '../src/preferences.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

// As quatro versões, versículo por versículo: { ref: 'GEN.6.15', bookId, chapter, verse, text }.
const VERSIONS = (() => {
  const all = { BPM: [] };
  for (const [bookId, chapters] of readBpmCorpus()) {
    for (const [chapter, verses] of chapters) {
      for (const verse of verses) all.BPM.push({ ref: `${bookId}.${chapter}.${verse.number}`, bookId, chapter, verse: verse.number, text: verse.text });
    }
  }
  for (const id of ['ONBV', 'BLIVRE', 'ARC1911']) {
    const data = JSON.parse(read(`data/versoes/${id}.json`));
    all[id] = [];
    for (const [bookId, chapters] of Object.entries(data.livros)) {
      chapters.forEach((verses, index) => verses.forEach((text, position) => {
        if (text) all[id].push({ ref: `${bookId}.${index + 1}.${position + 1}`, bookId, chapter: index + 1, verse: position + 1, text });
      }));
    }
  }
  return all;
})();

/**
 * Texto de um versículo numa versão.
 * @param {string} version Versão.
 * @param {string} ref Referência ('GEN.6.15').
 * @returns {{bookId: string, chapter: number, verse: number, text: string}} Versículo.
 */
function verseOf(version, ref) {
  const found = VERSIONS[version].find((item) => item.ref === ref);
  assert.ok(found, `${version} ${ref} existe`);
  return found;
}

/**
 * Palavras achadas num versículo de uma versão: "id[texto]{conta}".
 * @param {string} version Versão.
 * @param {string} ref Referência.
 * @returns {string[]} Achados.
 */
function termsIn(version, ref) {
  const verse = verseOf(version, ref);
  return findGlossaryTerms(verse.text, verse).map((match) => `${match.entry.id}[${match.text}]${match.detail ? `{${match.detail}}` : ''}`);
}

test('dados: ids únicos, grupos, ligações, referências e medidas completas', () => {
  const ids = GLOSSARY_ENTRIES.map((entry) => entry.id);
  assert.equal(new Set(ids).size, ids.length, 'ids únicos');
  assert.ok(GLOSSARY_ENTRIES.length >= 120, `glossário com ${GLOSSARY_ENTRIES.length} palavras`);
  const categories = new Set(GLOSSARY_CATEGORIES.map((category) => category.id));
  const books = new Set(VERSIONS.BPM.map((verse) => verse.bookId));
  for (const entry of GLOSSARY_ENTRIES) {
    assert.ok(categories.has(entry.categoria), `${entry.id}: grupo`);
    assert.ok(entry.termo && /[.!?)]$/.test(entry.resumo), `${entry.id}: nome e explicação terminada em ponto`);
    assert.ok(entry.resumo.length <= 330, `${entry.id}: explicação curta (${entry.resumo.length})`);
    assert.ok(entry.formas.length > 0, `${entry.id}: formas`);
    for (const id of entry.veja ?? []) assert.ok(findGlossaryEntry(id), `${entry.id}: "veja" ${id} existe`);
    if (entry.ler) {
      const ref = parseGlossaryRef(entry.ler);
      assert.ok(ref && books.has(ref.bookId), `${entry.id}: referência ${entry.ler}`);
      assert.ok(verseOf('BPM', entry.ler), `${entry.id}: ${entry.ler} existe na BPM`);
    }
    for (const rule of entry.medida ?? []) {
      assert.ok(['comprimento', 'peso', 'volume', 'dinheiro'].includes(rule.tipo), `${entry.id}: tipo da medida`);
      assert.ok(rule.valor > 0 && rule.equivale, `${entry.id}: valor e equivalência`);
    }
    assert.ok(!(entry.medida && entry.equivale), `${entry.id}: equivalência num lugar só`);
  }
});

test('dados: forma repetida entre palavras só com regra que separa (livro, versículo, maiúscula)', () => {
  const byText = new Map();
  for (const entry of GLOSSARY_ENTRIES) {
    for (const raw of entry.formas) {
      const form = typeof raw === 'string' ? { texto: raw } : raw;
      const key = form.texto.toLowerCase();
      if (!byText.has(key)) byText.set(key, []);
      byText.get(key).push({ entry: entry.id, form });
    }
  }
  for (const [text, uses] of byText) {
    const free = uses.filter(({ form }) => !form.livros && !form.foraDe && !form.versiculos && !form.exceto && !form.pedeNumero);
    const owners = new Set(uses.map((use) => use.entry));
    if (owners.size > 1) assert.ok(free.length <= 1, `"${text}" em ${[...owners].join(', ')} precisa de regra`);
  }
});

test('dados: toda palavra aparece em pelo menos uma das quatro versões', () => {
  const found = new Set();
  for (const verses of Object.values(VERSIONS)) {
    for (const verse of verses) {
      for (const match of findGlossaryTerms(verse.text, verse)) found.add(match.entry.id);
    }
  }
  const missing = GLOSSARY_ENTRIES.filter((entry) => !found.has(entry.id)).map((entry) => entry.id);
  assert.deepEqual(missing, []);
});

test('números por extenso: compostos, milhares, algarismos e grafia de 1911', () => {
  assert.equal(parsePortugueseNumber(['trezentos']), 300);
  assert.equal(parsePortugueseNumber(['cento', 'e', 'vinte']), 120);
  assert.equal(parsePortugueseNumber(['dois', 'mil', 'e', 'quinhentos']), 2500);
  assert.equal(parsePortugueseNumber(['mil', 'e', 'setecentos', 'e', 'setenta', 'e', 'cinco']), 1775);
  assert.equal(parsePortugueseNumber(['dez', 'mil']), 10000);
  assert.equal(parsePortugueseNumber(['cem', 'mil']), 100000);
  assert.equal(parsePortugueseNumber(['cincoenta']), 50);
  assert.equal(parsePortugueseNumber(['dous']), 2);
  assert.equal(parsePortugueseNumber(['1.000']), 1000);
  assert.equal(parsePortugueseNumber(['muitos']), null);
});

test('quantidade antes da medida: meio, e meio, faixas, contração e pontuação', () => {
  const quantity = (text, word) => {
    const start = text.indexOf(word);
    return readQuantity(text, start, start + word.length);
  };
  assert.equal(quantity('de trezentos côvados', 'côvados').value, 300);
  assert.equal(quantity('dois côvados e meio de', 'côvados').value, 2.5);
  assert.equal(quantity('um côvado e meio', 'côvado').value, 1.5);
  assert.equal(quantity('meio homer de cevada', 'homer').value, 0.5);
  assert.deepEqual({ ...quantity('duas ou três metretas', 'metretas') }, { start: 0, end: 21, value: 3, low: 2 });
  assert.equal(quantity('a quarta parte d’um cabo', 'cabo').value, 1);
  // Pontuação grudada encerra a leitura: "trinta," não é a quantidade de "côvados".
  assert.equal(quantity('eram trinta, côvados', 'côvados'), null);
  assert.equal(quantity('côvados', 'côvados'), null);
  // "e" solto não vira parte do número.
  const text = 'dez côvados e cinco côvados';
  const last = text.lastIndexOf('côvados');
  assert.equal(readQuantity(text, last, last + 'côvados'.length).value, 5);
});

test('conversões: unidades de hoje pelo tamanho, faixas e dinheiro em dias de trabalho', () => {
  assert.equal(formatNumber(1234.6), '1.235');
  assert.equal(formatNumber(2.25), '2,3');
  assert.equal(formatMeasure('comprimento', 0.075), '7,5 cm');
  assert.equal(formatMeasure('comprimento', 135), '135 m');
  assert.equal(formatMeasure('comprimento', 2220000), '2.220 km');
  assert.equal(formatMeasure('peso', 11.4), '11,4 g');
  assert.equal(formatMeasure('peso', 34200), '34,2 kg');
  assert.equal(formatMeasure('peso', 342e6), '342 toneladas');
  assert.equal(formatMeasure('volume', 0.3), '300 ml');
  assert.equal(formatMeasure('volume', 1.1), '1,1 litro');
  assert.equal(formatMeasure('volume', 117, 78), '78 a 117 litros');
  assert.equal(formatMeasure('volume', 4.4e6), '4,4 milhões de litros');
  assert.equal(formatMeasure('dinheiro', 1), '1 dia de trabalho');
  assert.equal(formatMeasure('dinheiro', 200), '200 dias de trabalho, uns 8 meses');
  assert.equal(formatMeasure('dinheiro', 6000), '6.000 dias de trabalho, uns 20 anos');
  assert.equal(formatMeasure('dinheiro', 6e7), '60 milhões de dias de trabalho, uns 200 mil anos');
  assert.equal(formatMeasure('dinheiro', 1 / 16), '1/16 do pagamento de um dia de trabalho');
  assert.equal(formatMeasure('dinheiro', 2 / 128), '1/64 do pagamento de um dia de trabalho');
});

test('versículos reais: contas certas nas quatro versões', () => {
  assert.deepEqual(termsIn('BPM', 'GEN.6.15'), [
    'covado[côvados]{trezentos côvados ≈ 135 m}',
    'covado[côvados]{cinquenta côvados ≈ 22,5 m}',
    'covado[côvados]{trinta côvados ≈ 13,5 m}',
  ]);
  assert.deepEqual(termsIn('ARC1911', 'GEN.6.15').map((term) => term.split('{')[1]), ['trezentos covados ≈ 135 m}', 'cincoenta covados ≈ 22,5 m}', 'trinta covados ≈ 13,5 m}']);
  assert.ok(termsIn('BPM', 'EXO.25.10').includes('covado[côvados]{dois côvados e meio ≈ 1,1 m}'));
  assert.ok(termsIn('BPM', 'MAT.18.24').some((term) => term.includes('dez mil talentos ≈ 60 milhões de dias de trabalho')));
  // O talento do Apocalipse é peso (as pedras de granizo), não dinheiro.
  assert.ok(termsIn('BPM', 'REV.16.21').some((term) => term.includes('um talento ≈ 34,2 kg')));
  assert.ok(termsIn('BPM', 'JHN.2.6').includes('metreta[metretas]{duas ou três metretas ≈ 78 a 117 litros}'));
  assert.deepEqual(termsIn('BPM', 'MRK.12.42'), [
    'lepto[pequenas moedas]{duas pequenas moedas ≈ 1/64 do pagamento de um dia de trabalho}',
    'quadrante[quadrante]{um quadrante ≈ 1/64 do pagamento de um dia de trabalho}',
  ]);
  assert.ok(termsIn('ARC1911', '2KI.6.25').includes('cabo[cabo]{um cabo ≈ 1,2 litro}'));
  assert.ok(termsIn('ARC1911', 'HOS.3.2').includes('homer[homer]{meio homer ≈ 110 litros}'));
  assert.ok(termsIn('ARC1911', 'JHN.6.7').some((term) => term.startsWith('denario[dinheiros]{Duzentos dinheiros ≈ 200 dias')));
  assert.ok(termsIn('BPM', 'LUK.24.13').some((term) => term.includes('sessenta estádios ≈ 11,1 km')));
  assert.ok(termsIn('BPM', 'MAT.27.45').includes('horas[sexta hora]{sexta hora: por volta do meio-dia}'));
  assert.ok(termsIn('BPM', 'ACT.23.23').some((term) => term.includes('por volta das 9h da noite')));
  assert.ok(termsIn('BPM', 'MAT.14.25').some((term) => term.includes('das 3h às 6h da manhã')));
  assert.ok(termsIn('BPM', 'LUK.19.16').some((term) => term.includes('dez minas ≈ 1.000 dias de trabalho')));
});

test('palavras com outro sentido não viram medida nem explicação errada', () => {
  // Nomes de pessoa e de cidade.
  assert.deepEqual(termsIn('BPM', 'GEN.25.4'), [], 'Efa, filho de Midiã');
  assert.ok(!termsIn('BPM', 'GEN.10.2').some((term) => term.startsWith('omer')), 'Gomer, filho de Jafé');
  assert.ok(!termsIn('ARC1911', '2KI.14.7').some((term) => term.startsWith('sela')), 'Sela, cidade');
  // Verbos.
  assert.deepEqual(termsIn('BPM', 'REV.3.20'), [], '"estou à porta e bato"');
  assert.ok(!termsIn('BPM', 'EXO.3.8').some((term) => term.startsWith('mana')), '"terra que mana leite e mel"');
  // Outros sentidos.
  assert.ok(!termsIn('BLIVRE', 'NEH.12.31').some((term) => term.startsWith('coro')), 'dois coros de cantores');
  assert.ok(!termsIn('BPM', 'JOB.28.1').some((term) => term.startsWith('mina')), 'minas de prata');
  assert.ok(!termsIn('ONBV', '1CH.20.6').some((term) => term.startsWith('mao')), 'vinte e quatro dedos');
  assert.ok(!termsIn('BPM', '2CO.6.5').some((term) => term.startsWith('vigilia')), 'vigílias = noites sem dormir');
  assert.ok(!termsIn('ARC1911', 'MAT.9.20').some((term) => term.startsWith('aba')), 'a aba (borda) da roupa');
  assert.ok(termsIn('BPM', 'ROM.8.15').some((term) => term.startsWith('aba[Aba]')), '“Aba! Pai!”');
});

test('a mesma palavra muda de medida conforme a versão, o livro ou o versículo', () => {
  // "ômer": em Êxodo 16 é a porção de maná; nas outras passagens, o hômer (dez efas).
  assert.ok(termsIn('BPM', 'EXO.16.16').includes('omer[ômer]{um ômer ≈ 2,2 litros}'));
  assert.ok(termsIn('BLIVRE', 'LEV.27.16').includes('homer[ômer]{um ômer ≈ 220 litros}'));
  assert.ok(termsIn('BLIVRE', 'LEV.23.10').some((term) => term.startsWith('omer[ômer]{aqui, ômer quer dizer o feixe')));
  // "palmo" que traduz a largura da mão.
  assert.ok(termsIn('BPM', '1KI.7.26').some((term) => term.startsWith('mao[palmo]{aqui, palmo é a largura da mão')));
  assert.ok(termsIn('BPM', 'EXO.28.16').includes('palmo[palmo]{um palmo ≈ 22 cm}'));
  // Dracma: dárico em Esdras; moeda de prata em Lucas.
  assert.ok(termsIn('BLIVRE', 'EZR.8.27').includes('dracma[dracmas]{mil dracmas ≈ 8,4 kg}'));
  assert.ok(termsIn('BLIVRE', 'MAT.17.27').includes('dracma[dracmas]{quatro dracmas ≈ 4 dias de trabalho}'));
  assert.equal(measureRule(findGlossaryEntry('talento'), 'MAT').tipo, 'dinheiro');
  assert.equal(measureRule(findGlossaryEntry('talento'), 'EXO').tipo, 'peso');
});

test('o que sublinhar: cada palavra na primeira vez; medida só com conta nova; uma vez por versículo', () => {
  const units = [
    { verse: 1, text: 'Os fariseus e os escribas.' },
    { verse: 2, text: 'Os fariseus de novo, e um denário por dia.' },
    { verse: 3, text: 'Receberam um denário cada um.' },
    { verse: 4, text: 'Dez côvados e trezentos côvados.' },
    { verse: 5, text: 'Dez côvados de altura.' },
    { verse: 6, text: 'Cinco côvados e dez côvados.' },
  ];
  const picked = selectGlossaryLinks(units, { bookId: 'MAT', chapter: 20 }).map((list) => list.map((match) => match.text));
  assert.deepEqual(picked, [['fariseus', 'escribas'], ['denário'], [], ['côvados'], [], ['côvados']]);
  // Num versículo com duas contas, a explicação mostra as duas.
  assert.deepEqual(glossaryVerseDetails('covado', units[3].text, { bookId: 'EXO' }), ['Dez côvados ≈ 4,5 m', 'trezentos côvados ≈ 135 m']);
});

test('lista: procura sem acentos, pelo nome antes da explicação, e por grupo', () => {
  assert.equal(searchGlossary('covado')[0].id, 'covado');
  assert.equal(searchGlossary('FARISEU')[0].id, 'fariseu');
  // Pela grafia antiga também ("phariseo" é forma do verbete).
  assert.equal(searchGlossary('phariseo')[0].id, 'fariseu');
  const money = searchGlossary('dinheiro').map((entry) => entry.id);
  assert.ok(money.includes('denario') && money.includes('talento'), 'explicações que falam de dinheiro');
  const lengths = searchGlossary('', 'comprimento');
  assert.ok(lengths.every((entry) => entry.categoria === 'comprimento') && lengths.length >= 6);
  const names = lengths.map((entry) => entry.termo);
  assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b, 'pt')), 'ordem alfabética');
  assert.deepEqual(searchGlossary('xyzw'), []);
});

test('busca na Bíblia: a forma tocada no singular, depois as outras', () => {
  const covado = findGlossaryEntry('covado');
  assert.deepEqual(glossarySearchWords(covado, 'côvados', wordForms).slice(0, 2), ['côvado', 'côvados']);
  assert.equal(glossarySearchWords(findGlossaryEntry('querubim'), 'querubins', wordForms)[0], 'querubim');
  assert.equal(glossarySearchWords(findGlossaryEntry('horas'), 'nona hora', wordForms)[0], 'nona hora');
  assert.equal(glossarySearchWords(covado, '', wordForms)[0], 'côvado');
});

test('equivalências: a regra do livro aberto, ou todas com o rótulo', () => {
  const talento = findGlossaryEntry('talento');
  assert.deepEqual(glossaryEquivalences(talento, 'MAT'), [{ rotulo: null, texto: 'Uns 6.000 denários: o pagamento de uns 20 anos de trabalho.' }]);
  assert.deepEqual(glossaryEquivalences(talento).map((line) => line.rotulo), ['Nas parábolas', 'Como peso']);
  assert.deepEqual(glossaryEquivalences(findGlossaryEntry('alqueire')), [{ rotulo: null, texto: 'Cabiam uns 8,7 litros.' }]);
  assert.deepEqual(glossaryEquivalences(findGlossaryEntry('fariseu')), []);
});

test('preferência: ligada por padrão, vai no backup e na troca de aparelho', () => {
  assert.equal(resolveGlossaryEnabled(null), true);
  assert.equal(resolveGlossaryEnabled('off'), false);
  assert.equal(glossaryValue(false), 'off');
  const storage = new Map([[GLOSSARY_STORAGE_KEY, 'off']]);
  const fake = { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) };
  assert.deepEqual(collectPreferences(fake), { glossary: false });
  assert.deepEqual(normalizePreferences({ glossary: 'sim' }), {}, 'valor inválido fica de fora');
  const target = new Map();
  const written = applyPreferences({ setItem: (key, value) => target.set(key, value) }, { glossary: true });
  assert.deepEqual(written, ['glossary']);
  assert.equal(target.get(GLOSSARY_STORAGE_KEY), 'on');
});

test('app: chave no painel "Aa", janela, palavra no texto como botão, arquivos guardados offline', () => {
  const html = read('index.html');
  const app = read('src/app.mjs');
  const css = read('styles.css');
  assert.match(html, /<button id="glossary-switch" class="ask-switch glossary-switch" type="button" role="switch" aria-checked="true"/);
  assert.match(html, /<dialog id="glossary-dialog" class="note-dialog mood-sheet glossary-sheet" aria-labelledby="glossary-title">/);
  for (const id of ['glossary-entry', 'glossary-list-view', 'glossary-query', 'glossary-filters', 'glossary-verse-list', 'glossary-back', 'close-glossary']) {
    assert.match(html, new RegExp(`id="${id}"`), id);
  }
  // A palavra é um <span role="button"> (o texto continua fácil de selecionar) e o toque não abre as
  // ações do versículo.
  assert.match(app, /term\.setAttribute\('role', 'button'\);/);
  assert.match(app, /event\.stopPropagation\(\);\s+event\.preventDefault\(\);\s+openGlossaryEntry/);
  // O marca-texto redesenha o texto sem perder as palavras.
  assert.match(app, /const terms = glossaryTerms\.get\(element\);/);
  assert.match(css, /\.glossary-term \{[\s\S]*?text-decoration-style: dotted;/);
  assert.match(css, /:root\[data-theme="dark"\] \.glossary-term \{/);
  const sw = read('sw.js');
  const server = read('src/study-server.mjs');
  for (const file of ['glossary.mjs', 'glossary-data.mjs']) {
    assert.match(sw, new RegExp(`'\\./src/${file.replace('.', '\\.')}'`), `sw.js guarda ${file}`);
    assert.match(server, new RegExp(`'/src/${file.replace('.', '\\.')}'`), `servidor local entrega ${file}`);
  }
});
