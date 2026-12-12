import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { searchChapter } from '../src/bible-core.mjs';

// Proposta adicional, ainda não implementada: runStudy(state, requestStudy)
// devolve null sem consentimento explícito; caso contrário envia {reference, text}
// ao callback injetado e devolve seu resultado. Não usa DOM nem rede diretamente.
// state contém bookName, chapter, currentVerses e searchMatches (filtro visual).
const uiUrl = new URL('../src/study-ui.mjs', import.meta.url);
const pending = existsSync(uiUrl) ? {} : { todo: 'interface de estudo e contrato runStudy ainda não implementados' };
const scenario = JSON.parse(readFileSync(new URL('./fixtures/estudo-interface.entrada.json', import.meta.url), 'utf8'));
const expected = JSON.parse(readFileSync(new URL('./fixtures/estudo-interface.esperado.json', import.meta.url), 'utf8'));

test('filtro de capítulo preserva a lista completa disponível ao leitor', () => {
  // Prepara um capítulo sintético e registra seu estado inicial.
  const verses = structuredClone(scenario.currentVerses);
  const original = structuredClone(verses);
  // Executa o filtro existente por número.
  const matches = searchChapter(verses, '2');
  // Confere o resultado e que a lista original continua completa.
  assert.deepEqual(matches, scenario.searchMatches);
  assert.deepEqual(verses, original);
});

async function loadUi() {
  const { runStudy } = await import(uiUrl);
  assert.equal(typeof runStudy, 'function', 'runStudy deve ser exportada');
  return runStudy;
}

test('não envia passagem sem consentimento explícito', pending, async () => {
  // Prepara transporte falso e diferentes formas de ausência de consentimento.
  const runStudy = await loadUi();
  let calls = 0;
  const request = async () => { calls += 1; return { study: 'falso' }; };
  // Executa cada tentativa e confere que não houve envio.
  for (const consent of [false, undefined, null, 'sim']) {
    assert.equal(await runStudy({ ...scenario, consent }, request), null);
  }
  assert.equal(calls, 0);
});

test('envia referência e capítulo completo apesar do filtro visual', pending, async () => {
  // Prepara replay sintético e transporte falso.
  const runStudy = await loadUi();
  const calls = [];
  const response = { study: 'Estudo sintético.' };
  const request = async (data) => { calls.push(data); return response; };
  // Executa com consentimento explícito.
  const result = await runStudy({ ...scenario, consent: true }, request);
  // Confere referência, todos os versículos e resposta.
  assert.deepEqual(calls, [expected]);
  assert.deepEqual(result, response);
});
