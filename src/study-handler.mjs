import { MAX_HISTORY_ANSWER_LENGTH, MAX_HISTORY_TURNS, MAX_QUESTION_LENGTH } from './ask.mjs';
import { isKnownVersion } from './bible-versions.mjs';
import { isValidSermonRequest } from './sermon.mjs';
import { MAX_VERSE_CONTEXT_LENGTH, MAX_VERSE_LINKS_LENGTH, MAX_VERSE_WIKI_LENGTH, MAX_VERSE_NOTE_LENGTH } from './study-prompt.mjs';

/**
 * Valida apenas a passagem autorizada antes de chamar o provedor.
 */
export function createStudyHandler({ generateStudy }) {
  return async ({ method, path, body, signal }) => {
    if (path !== '/api/study') return { status: 404, body: { error: 'Não encontrado.' } };
    if (method !== 'POST') return { status: 405, body: { error: 'Método não permitido.' } };
    if (!body || typeof body !== 'object' || Array.isArray(body)
        || Object.keys(body).some((key) => !['reference', 'text', 'kind', 'context', 'links', 'wiki', 'note', 'version', 'sermon'].includes(key))
        || typeof body.reference !== 'string' || !body.reference.trim() || body.reference.length > 200
        || typeof body.text !== 'string' || !body.text.trim() || body.text.length > 100000
        // kind: 'chapter' (padrão) ou 'verse'. O trecho ao redor só existe no estudo de versículo.
        || (body.kind !== undefined && !['chapter', 'verse'].includes(body.kind))
        || (body.context !== undefined && (body.kind !== 'verse' || typeof body.context !== 'string'
          || !body.context.trim() || body.context.length > MAX_VERSE_CONTEXT_LENGTH))
        // Passagens ligadas (referências cruzadas): também só no estudo de versículo.
        || (body.links !== undefined && (body.kind !== 'verse' || typeof body.links !== 'string'
          || !body.links.trim() || body.links.length > MAX_VERSE_LINKS_LENGTH))
        // Resumos da Wikipédia (src/wiki.mjs): também só no estudo de versículo.
        || (body.wiki !== undefined && (body.kind !== 'verse' || typeof body.wiki !== 'string'
          || !body.wiki.trim() || body.wiki.length > MAX_VERSE_WIKI_LENGTH))
        // Nota do app sobre uma palavra ou trecho (src/bpm-notes.mjs): só no estudo de versículo.
        || (body.note !== undefined && (body.kind !== 'verse' || typeof body.note !== 'string'
          || !body.note.trim() || body.note.length > MAX_VERSE_NOTE_LENGTH))
        // Mini pregação (src/sermon.mjs): culto, minutos e a parte a escrever; só com um versículo.
        || (body.sermon !== undefined && (body.kind !== 'verse' || !isValidSermonRequest(body.sermon)))
        // Versão do texto (src/bible-versions.mjs): opcional, só uma do catálogo.
        || (body.version !== undefined && !isKnownVersion(body.version))) {
      return { status: 400, body: { error: 'Passagem inválida.' } };
    }
    try {
      const passage = { reference: body.reference, text: body.text };
      if (body.kind === 'verse') {
        passage.kind = 'verse';
        if (body.context !== undefined) passage.context = body.context;
        if (body.links !== undefined) passage.links = body.links;
        if (body.wiki !== undefined) passage.wiki = body.wiki;
        if (body.note !== undefined) passage.note = body.note;
        if (body.sermon !== undefined) passage.sermon = body.sermon;
      }
      if (body.version !== undefined) passage.version = body.version;
      const study = await generateStudy(passage, signal);
      if (typeof study !== 'string' || !study.trim()) throw new Error('Resposta vazia');
      return { status: 200, body: { study } };
    } catch (error) {
      // Nunca devolve detalhes externos: eles podem conter a chave ou a passagem.
      if (error?.code === 'RATE_LIMIT') return { status: 429, body: { error: 'Limite de uso atingido. Tente novamente mais tarde.' } };
      if (error?.code === 'NOT_CONFIGURED') return { status: 503, body: { error: 'Estudo por IA não configurado.' } };
      if (error?.code === 'TIMEOUT') return { status: 504, body: { error: 'O estudo demorou demais. Tente novamente.' } };
      return { status: 502, body: { error: 'Não foi possível gerar o estudo.' } };
    }
  };
}

/**
 * Confere o pedido de pergunta: só o capítulo aberto, a pergunta e a conversa recente.
 * Qualquer campo a mais, ou tamanho fora do limite, é recusado antes de chamar a IA.
 * @param {unknown} body Corpo JSON recebido.
 * @returns {boolean} true quando o pedido é válido.
 */
function isValidAsk(body) {
  const text = (value, max) => typeof value === 'string' && value.trim() !== '' && value.length <= max;
  if (!body || typeof body !== 'object' || Array.isArray(body)
      || Object.keys(body).some((key) => !['reference', 'text', 'question', 'history', 'version'].includes(key))
      // Versão do capítulo (src/bible-versions.mjs): opcional, só uma do catálogo.
      || (body.version !== undefined && !isKnownVersion(body.version))) {
    return false;
  }
  if (!text(body.reference, 200) || !text(body.text, 100000) || !text(body.question, MAX_QUESTION_LENGTH)) {
    return false;
  }
  const history = body.history ?? [];
  return Array.isArray(history) && history.length <= MAX_HISTORY_TURNS && history.every((turn) => (
    turn && typeof turn === 'object' && !Array.isArray(turn)
    && Object.keys(turn).every((key) => ['question', 'answer'].includes(key))
    && text(turn.question, MAX_QUESTION_LENGTH)
    && text(turn.answer, MAX_HISTORY_ANSWER_LENGTH)
  ));
}

/**
 * Manipulador de "Pergunte sobre o capítulo" (POST /api/ask) no servidor local.
 * @param {{generateAnswer: Function}} options Função que chama a IA com o pedido validado.
 * @returns {Function} Manipulador no mesmo formato do estudo.
 */
export function createAskHandler({ generateAnswer }) {
  return async ({ method, path, body, signal }) => {
    if (path !== '/api/ask') return { status: 404, body: { error: 'Não encontrado.' } };
    if (method !== 'POST') return { status: 405, body: { error: 'Método não permitido.' } };
    if (!isValidAsk(body)) return { status: 400, body: { error: 'Pergunta inválida.' } };
    try {
      const answer = await generateAnswer({
        reference: body.reference,
        text: body.text,
        question: body.question,
        history: body.history ?? [],
        ...(body.version !== undefined ? { version: body.version } : {}),
      }, signal);
      if (typeof answer !== 'string' || !answer.trim()) throw new Error('Resposta vazia');
      return { status: 200, body: { answer } };
    } catch (error) {
      // Nunca devolve detalhes externos: eles podem conter a chave ou o texto enviado.
      if (error?.code === 'RATE_LIMIT') return { status: 429, body: { error: 'Limite de uso atingido. Tente novamente mais tarde.' } };
      if (error?.code === 'NOT_CONFIGURED') return { status: 503, body: { error: 'Perguntas com IA não configuradas.' } };
      if (error?.code === 'TIMEOUT') return { status: 504, body: { error: 'A resposta demorou demais. Tente novamente.' } };
      return { status: 502, body: { error: 'Não foi possível responder agora.' } };
    }
  };
}
