/**
 * "Seu momento de hoje": cinco passos curtos (Respire, Leia, Pense, Ore, Amém) em volta do versículo do dia.
 *
 * - Aqui ficam só as regras; os textos por tema estão em src/moment-texts.mjs e a tela é montada em app.mjs.
 * - Tudo funciona sem internet e sem IA: o versículo, o trecho, o contexto e a palavra escrita para ele vêm
 *   de data/versiculos-notificacao.json (feito por tools/gerar-versiculos-notificacao.mjs).
 * - O versículo é o mesmo da notificação. Quem escolhe é src/moment-learning.mjs: a lista comum, igual para
 *   todo mundo, ou os assuntos que a pessoa tem procurado.
 */

import { BLESSINGS, BREATHS, PRAYERS, QUESTIONS } from './moment-texts.mjs';

/** Chave do andamento de hoje neste aparelho. */
export const MOMENT_STORAGE_KEY = 'biblia-viva:momento';

/** Passos, na ordem. */
export const MOMENT_STEPS = ['respire', 'leia', 'pense', 'ore', 'amem'];

/**
 * Fotos de cada tema (nomes em assets/fotos): a primeira aparece no cartão, no passo "Respire" e no "Amém"; a
 * segunda fica atrás da oração. Como o tema muda de um dia para o outro, a foto muda junto.
 * Só entram fotos que não pedem crédito à vista (veja assets/fotos/LEIA-ME.md).
 */
export const MOMENT_PHOTOS = {
  amor: ['nao-me-esquecas', 'mar-calmo'],
  esperanca: ['barcos', 'luz-na-mata'],
  confianca: ['vale', 'nuvens-no-mar'],
  coragem: ['canion', 'mar-agitado'],
  graca: ['sol-na-montanha', 'cachoeira'],
  gratidao: ['campo', 'capim-dourado'],
  oracao: ['trapiche', 'estrelas'],
  direcao: ['estrada', 'pegadas'],
  perdao: ['praia', 'clareira'],
  servir: ['duna', 'plantacao'],
  descanso: ['lago-parado', 'janela'],
  palavra: ['areia-e-estrelas', 'sol-na-montanha'],
};

/** Foto que vem na instalação: vale quando a do tema ainda não foi guardada e não há internet. */
export const FALLBACK_PHOTO = './assets/paisagem-diaria.jpg';

/**
 * Textos do dia para um tema: o convite para respirar, a pergunta, a oração e a bênção. As quantidades são
 * diferentes (3, 5, 6 e 3), então a combinação demora a se repetir.
 * @param {string} theme Tema (chave de PRAYERS); tema desconhecido usa "confianca".
 * @param {number} turn Quantas vezes o tema já apareceu para a pessoa (themeTurn, em moment-learning.mjs).
 * @returns {{breath: string, question: string, hint: string, prayer: string[], blessing: string}} Textos.
 */
export function momentTexts(theme, turn) {
  const key = Object.hasOwn(PRAYERS, theme) ? theme : 'confianca';
  const pick = (options) => options[turn % options.length];
  return {
    breath: pick(BREATHS[key]), ...pick(QUESTIONS[key]), prayer: pick(PRAYERS[key]), blessing: pick(BLESSINGS[key]),
  };
}

/**
 * Cumprimento conforme a hora do aparelho.
 * @param {Date} date Agora.
 * @returns {string} "Bom dia", "Boa tarde" ou "Boa noite".
 */
export function greeting(date) {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'Bom dia';
  return hour >= 12 && hour < 18 ? 'Boa tarde' : 'Boa noite';
}

/**
 * Lê o andamento guardado. Só vale para o mesmo dia e o mesmo versículo: amanhã começa do zero.
 * @param {unknown} value Valor guardado ({ day, code, step, done }).
 * @param {string} day Hoje ("AAAA-MM-DD").
 * @param {string} code Versículo do dia ("PHP.4.13").
 * @returns {{day: string, code: string, step: string, done: boolean}} Andamento de hoje.
 */
export function readMoment(value, day, code) {
  const valid = value && typeof value === 'object' && value.day === day && value.code === code;
  return {
    day,
    code,
    step: valid && MOMENT_STEPS.includes(value.step) ? value.step : MOMENT_STEPS[0],
    done: Boolean(valid && value.done === true),
  };
}

/**
 * Passo seguinte ou anterior.
 * @param {string} step Passo atual.
 * @param {1|-1} direction Para a frente ou para trás.
 * @returns {string} Passo (o mesmo, nas pontas).
 */
export function moveStep(step, direction) {
  const index = MOMENT_STEPS.indexOf(step) + direction;
  return MOMENT_STEPS[Math.min(Math.max(index, 0), MOMENT_STEPS.length - 1)];
}

/**
 * Referência do trecho: "Filipenses 4:10–13" (ou "Lucas 12:6–7").
 * @param {{reference: string, passage: Array<{number: number}>}} item Versículo do dia.
 * @returns {string} Referência.
 */
export function passageReference(item) {
  const chapter = item.reference.replace(/:[\d–]+$/, '');
  const first = item.passage[0].number;
  const last = item.passage.at(-1).number;
  return `${chapter}:${first}${last > first ? `–${last}` : ''}`;
}

/**
 * Arruma um versículo solto para a tela: tira o espaço antes da pontuação e fecha (ou abre) as aspas de
 * uma fala que continua fora dele. Não muda nenhuma palavra.
 * @param {string} text Texto da BPM.
 * @returns {string} Texto arrumado.
 */
export function tidyVerse(text) {
  const clean = String(text ?? '').replace(/\s+([,.;:!?])/g, '$1').trim();
  const pairs = { '”': '“', '’': '‘' };
  const open = [];
  let before = '';
  for (const [index, character] of [...clean].entries()) {
    if (character === '“' || character === '‘') open.push(character);
    // Apóstrofo no meio de uma palavra ("d’água") não é aspas.
    else if (character === '’' && /\p{L}/u.test([...clean][index + 1] ?? '')) continue;
    else if (pairs[character]) {
      if (open.at(-1) === pairs[character]) open.pop();
      else before = pairs[character] + before;
    }
  }
  const after = open.reverse().map((character) => (character === '“' ? '”' : '’')).join('');
  return before + clean + after;
}

/**
 * Versículo do dia no formato usado pelos favoritos, pelas anotações, pelo compartilhar e pelo estudo.
 * Quando a frase vai até o versículo seguinte, vem com `endNumber`; `verses` traz cada versículo separado.
 * @param {{code: string, end?: number, reference: string, text: string, passage: Array<{number: number, text: string}>}} item Registro da lista.
 * @returns {{bookId: string, bookName: string, chapter: number, number: number, endNumber?: number, text: string, verses: Array<{number: number, text: string}>}} Versículo.
 */
export function momentVerse(item) {
  const [bookId, chapter, number] = item.code.split('.');
  const last = item.end ?? Number(number);
  return {
    bookId,
    bookName: item.reference.replace(/ \d+:[\d–]+$/, ''),
    chapter: Number(chapter),
    number: Number(number),
    ...(item.end ? { endNumber: item.end } : {}),
    text: item.text,
    verses: item.passage.filter((verse) => verse.number >= Number(number) && verse.number <= last),
  };
}
