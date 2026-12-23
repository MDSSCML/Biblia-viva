// "Pergunte sobre o capítulo": perguntas rápidas à IA enquanto a pessoa lê.
// Este módulo não mexe na tela nem na rede: monta o pedido, lê a resposta e guarda as regras.
// O pedido leva SÓ o capítulo aberto (e as duas últimas perguntas da conversa, para entender
// perguntas como "e por quê?"). Nenhum outro capítulo, anotação ou favorito vai junto.

import { versionPromptName } from './bible-versions.mjs';

/** Chave do navegador que guarda se o recurso está ligado ("on") ou desligado ("off"). */
export const ASK_ENABLED_STORAGE_KEY = 'biblia-viva:ask-enabled';

/** Chave do navegador que guarda que a pessoa concordou em enviar perguntas à IA. */
export const ASK_CONSENT_STORAGE_KEY = 'biblia-viva:ask-consent';

/** Perguntas prontas, iguais em todo capítulo: aparecem na hora e não gastam IA. */
export const FIXED_QUESTIONS = Object.freeze([
  'Explique este capítulo em poucas palavras',
  'Quem são as pessoas aqui?',
  'O que isso significa hoje?',
]);

/** Tamanho máximo de uma pergunta (caracteres). */
export const MAX_QUESTION_LENGTH = 300;

/** Quantas perguntas anteriores vão junto, para a IA entender a conversa (economiza tokens). */
export const MAX_HISTORY_TURNS = 2;

/** Cada resposta anterior vai resumida a este tamanho (caracteres). */
export const MAX_HISTORY_ANSWER_LENGTH = 600;

/** Quantas sugestões da IA aparecem depois de cada resposta. */
export const MAX_SUGGESTIONS = 3;

/** Sugestão maior que isso é descartada (a IA foi orientada a escrever até 60). */
const MAX_SUGGESTION_LENGTH = 90;

// Títulos de seção que a IA usa, já com o nome mostrado na tela.
const SECTION_TITLES = new Map([
  ['NO TEXTO', 'No texto'],
  ['CONTEXTO', 'Contexto'],
  ['PARA PENSAR', 'Para pensar'],
]);

// Versículo citado entre colchetes: [4:2] ou [4:1-3].
const REFERENCE = /\[(\d{1,3}):(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?\]/g;

/**
 * O recurso começa ligado; só fica desligado quando a pessoa desligou na chave.
 * @param {unknown} saved Valor guardado no navegador.
 * @returns {boolean} true quando ligado.
 */
export function resolveAskEnabled(saved) {
  return saved !== 'off';
}

/**
 * Limpa a pergunta: espaços repetidos viram um só e o tamanho fica no limite.
 * @param {unknown} question Texto digitado.
 * @returns {string} Pergunta pronta (vazia quando não há nada para perguntar).
 */
export function normalizeQuestion(question) {
  return String(question ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_QUESTION_LENGTH).trim();
}

/**
 * Pega só as últimas perguntas e respostas da conversa, com as respostas resumidas.
 * @param {Array<{question: string, answerText?: string}>} turns Conversa até aqui.
 * @returns {Array<{question: string, answer: string}>} Histórico enviado à IA.
 */
export function buildAskHistory(turns) {
  return (Array.isArray(turns) ? turns : [])
    .filter((turn) => turn && typeof turn.answerText === 'string' && turn.answerText.trim())
    .slice(-MAX_HISTORY_TURNS)
    .map((turn) => {
      const answer = turn.answerText.replace(/\s+/g, ' ').trim();
      return {
        question: normalizeQuestion(turn.question),
        answer: answer.length > MAX_HISTORY_ANSWER_LENGTH ? `${answer.slice(0, MAX_HISTORY_ANSWER_LENGTH - 1).trim()}…` : answer,
      };
    });
}

/**
 * Monta o pedido guiado. Usado pelos dois caminhos da IA (servidor local e Firebase),
 * para que os dois peçam exatamente a mesma coisa.
 * @param {{reference: string, text: string, question: string, history?: Array<{question: string, answer: string}>, version?: string}} input
 *   Capítulo aberto (referência e texto com números de versículo), pergunta, conversa recente e a
 *   versão do texto (sem ela, a BPM, com o mesmo pedido de antes das versões).
 * @returns {string} Texto enviado ao modelo.
 */
export function buildAskPrompt({ reference, text, question, history = [], version }) {
  const conversation = history.length
    ? `Conversa até aqui (use só para entender a pergunta nova):\n${history
      .map((turn) => `Pergunta: ${turn.question}\nResposta: ${turn.answer}`)
      .join('\n\n')}\n\n`
    : '';
  return `Você ajuda uma pessoa que está lendo a Bíblia (tradução ${versionPromptName(version, 'pergunta')}) e fez uma pergunta sobre o capítulo aberto. Responda em português do Brasil, com linguagem simples, acolhedora e direta. Escreva como alguém que conhece bem a Bíblia explicando a um amigo: frases naturais, sem fórmulas, sem elogiar a pergunta (nada de "Ótima pergunta"), sem repeti-la e sem terminar com lição de moral pronta.

Regras:
- Baseie a resposta no capítulo abaixo. Se ele não responder à pergunta, diga isso com honestidade e, se souber, diga em que parte da Bíblia o assunto aparece, sem inventar.
- Não invente fatos. Deixe claro quando algo for interpretação, debate ou incerto. Em temas em que as igrejas protestantes discordam, apresente as leituras principais entre elas, sem escolher um lado. Não compare com outras tradições cristãs nem as critique, a não ser que a pessoa pergunte sobre uma delas; nesse caso, responda com respeito e sem julgar.
- Responda à pergunta já na primeira frase. Não faça introdução e não sermoneie.
- Se a pergunta afirmar algo que o texto não diz, corrija com gentileza já na primeira frase, citando o versículo.
- Use no máximo 120 palavras, sem contar as sugestões.
- Se a pessoa contar uma dor ou um momento difícil, acolha com uma frase antes de responder. Se houver risco à vida, recomende procurar ajuda imediata de alguém de confiança ou de um serviço de apoio emocional.
- Cite os versículos deste capítulo entre colchetes, assim: [4:2] ou [4:1-3] (capítulo:versículo). Use colchetes só para essas citações.

Formato, sem Markdown e sem asteriscos:
- Pergunta simples: responda em 2 a 4 frases corridas, sem nenhum título.
- Use títulos só quando a resposta tiver duas partes de verdade (por exemplo, o que o texto diz e o fundo histórico). Nesse caso, use só os que servirem, cada um sozinho em uma linha, em maiúsculas:
NO TEXTO (o que o capítulo diz)
CONTEXTO (fatos históricos ou culturais que ajudam a entender)
PARA PENSAR (reflexão para a vida hoje, só quando a pergunta pedir aplicação ou sentido para hoje)
- No fim, escreva SUGESTÕES sozinho em uma linha e, abaixo, duas ou três perguntas curtas (até 60 caracteres) que a pessoa poderia fazer em seguida sobre este capítulo, uma por linha, começando com "- ".

${conversation}Capítulo aberto: ${reference}
${text}

Pergunta da pessoa: ${question}`;
}

/**
 * Remove marcas de Markdown simples que o modelo às vezes coloca mesmo sem pedir.
 * @param {string} line Linha da resposta.
 * @returns {string} Linha limpa.
 */
function cleanLine(line) {
  return line
    .replace(/^\s*#{1,6}\s*/, '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/__(.+?)__/g, '$1')
    .replace(/(^|\s)\*([^*\s][^*]*)\*/g, '$1$2')
    .replace(/`([^`]+)`/g, '$1')
    .trimEnd();
}

/**
 * Diz se a linha é um título de seção (ou o início das sugestões).
 * Aceita "NO TEXTO", "No texto:", "CONTEXTO: o texto continua aqui" etc.
 * @param {string} line Linha limpa.
 * @returns {{title: string|null, suggestions: boolean, rest: string}|null} Título encontrado ou null.
 */
function matchHeading(line) {
  const trimmed = line.trim();
  // Em maiúsculas pode vir com texto na mesma linha; em outro formato, só a palavra sozinha.
  const upper = trimmed.match(/^(NO TEXTO|CONTEXTO|PARA PENSAR|SUGESTÕES|SUGESTOES)\b\s*[:\-–—]?\s*(.*)$/);
  const plain = trimmed.match(/^(no texto|contexto|para pensar|sugestões|sugestoes)\s*:?\s*$/i);
  const found = upper ?? plain;
  if (!found) {
    return null;
  }
  const key = found[1].toUpperCase().replace('SUGESTOES', 'SUGESTÕES');
  return {
    title: SECTION_TITLES.get(key) ?? null,
    suggestions: key === 'SUGESTÕES',
    rest: upper ? found[2].trim() : '',
  };
}

/**
 * Separa o texto de um parágrafo em pedaços de texto e versículos citados.
 * @param {string} text Parágrafo.
 * @returns {Array<{type: 'text', text: string}|{type: 'ref', label: string, chapter: number, verse: number, end: number|null}>} Pedaços.
 */
export function splitReferences(text) {
  const segments = [];
  let last = 0;
  for (const match of text.matchAll(REFERENCE)) {
    if (match.index > last) {
      segments.push({ type: 'text', text: text.slice(last, match.index) });
    }
    const [, chapter, verse, end] = match;
    const endVerse = end && Number(end) > Number(verse) ? Number(end) : null;
    segments.push({
      type: 'ref',
      label: endVerse ? `${chapter}:${verse}-${endVerse}` : `${chapter}:${verse}`,
      chapter: Number(chapter),
      verse: Number(verse),
      end: endVerse,
    });
    last = match.index + match[0].length;
  }
  if (last < text.length) {
    segments.push({ type: 'text', text: text.slice(last) });
  }
  return segments.filter((segment) => segment.type === 'ref' || segment.text);
}

/**
 * Transforma as linhas de uma seção em parágrafos: linha em branco separa parágrafos,
 * e itens de lista ("- ", "• ", "1. ") viram um parágrafo cada.
 * @param {string[]} lines Linhas da seção.
 * @returns {string[]} Parágrafos.
 */
function toParagraphs(lines) {
  const paragraphs = [];
  let current = [];
  const flush = () => {
    if (current.length) {
      paragraphs.push(current.join(' ').replace(/\s+/g, ' ').trim());
    }
    current = [];
  };
  for (const line of lines) {
    if (!line.trim()) {
      flush();
      continue;
    }
    const item = line.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)$/);
    if (item) {
      flush();
      paragraphs.push(`• ${item[1].trim()}`);
      continue;
    }
    current.push(line.trim());
  }
  flush();
  return paragraphs.filter(Boolean);
}

/**
 * Limpa uma sugestão: tira marcador, aspas e numeração; garante o ponto de interrogação.
 * @param {string} line Linha da lista de sugestões.
 * @returns {string} Sugestão pronta ou '' para descartar.
 */
function cleanSuggestion(line) {
  const text = line
    .replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '')
    .replace(/^["“'‘]+|["”'’]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!/\p{L}/u.test(text) || text.length > MAX_SUGGESTION_LENGTH) {
    return '';
  }
  return /[?？]$/.test(text) ? text : `${text.replace(/[.!…:;]+$/, '')}?`;
}

/**
 * Lê a resposta da IA: seções (No texto, Contexto, Para pensar), versículos citados e sugestões.
 * Funciona também quando o modelo não segue o formato à risca (sem títulos, com Markdown etc.).
 * @param {string} raw Texto devolvido pela IA.
 * @returns {{sections: Array<{title: string|null, paragraphs: Array<Array<object>>}>, suggestions: string[]}} Resposta organizada.
 */
export function parseAskAnswer(raw) {
  const sections = [];
  const suggestions = [];
  let current = { title: null, lines: [] };
  let inSuggestions = false;

  for (const rawLine of String(raw ?? '').replace(/\r\n?/g, '\n').split('\n')) {
    const line = cleanLine(rawLine);
    if (/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      continue; // linha divisória do Markdown
    }
    const heading = matchHeading(line);
    if (heading) {
      sections.push(current);
      inSuggestions = heading.suggestions;
      current = { title: heading.title, lines: heading.rest && !inSuggestions ? [heading.rest] : [] };
      if (inSuggestions && heading.rest) {
        // "SUGESTÕES: pergunta 1? pergunta 2?" numa linha só.
        for (const part of heading.rest.split(/(?<=\?)\s+/)) {
          const suggestion = cleanSuggestion(part);
          if (suggestion) suggestions.push(suggestion);
        }
      }
      continue;
    }
    if (inSuggestions) {
      const suggestion = cleanSuggestion(line);
      if (suggestion) suggestions.push(suggestion);
      continue;
    }
    current.lines.push(line);
  }
  sections.push(current);

  return {
    sections: sections
      .map((section) => ({ title: section.title, paragraphs: toParagraphs(section.lines).map(splitReferences) }))
      .filter((section) => section.paragraphs.length),
    suggestions: [...new Set(suggestions)].slice(0, MAX_SUGGESTIONS),
  };
}

/**
 * Converte a resposta organizada de volta em texto simples, para mandar como histórico.
 * @param {{sections: Array<{title: string|null, paragraphs: Array<Array<object>>}>}} answer Resposta lida.
 * @returns {string} Texto simples.
 */
export function answerToPlainText(answer) {
  return (answer?.sections ?? [])
    .map((section) => {
      const body = section.paragraphs
        .map((segments) => segments.map((segment) => (segment.type === 'ref' ? `[${segment.label}]` : segment.text)).join(''))
        .join(' ');
      return section.title ? `${section.title}: ${body}` : body;
    })
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Sugestões para mostrar agora: as da IA depois de uma resposta; senão, as perguntas fixas
 * (sem repetir uma que a pessoa acabou de fazer).
 * @param {string[]} aiSuggestions Sugestões da última resposta.
 * @param {string[]} askedQuestions Perguntas já feitas neste capítulo.
 * @returns {string[]} Sugestões.
 */
export function pickSuggestions(aiSuggestions, askedQuestions = []) {
  const asked = new Set(askedQuestions.map((question) => normalizeQuestion(question).toLocaleLowerCase('pt-BR')));
  const fresh = (list) => list.filter((question) => !asked.has(normalizeQuestion(question).toLocaleLowerCase('pt-BR')));
  const fromAi = fresh(Array.isArray(aiSuggestions) ? aiSuggestions : []);
  return (fromAi.length ? fromAi : fresh(FIXED_QUESTIONS)).slice(0, MAX_SUGGESTIONS);
}
