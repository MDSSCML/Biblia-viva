// Modelo do estudo por IA. O gemini-2.5-flash-lite só atende projetos que já o usavam antes;
// projetos novos recebem 404 "no longer available to new users". O gemini-3.5-flash-lite é o
// indicado pelo Google para projetos novos e também tem nível gratuito.
import { buildPassagePrompt } from './sermon-prompt.mjs';
import { askSermonModels, createModelQueue, restReason, sermonTimeout } from './sermon-models.mjs';

const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const endpointOf = (model) => `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

function failure(code, rest) {
  const error = new Error('Não foi possível gerar o estudo.');
  if (code) error.code = code;
  // Motivo para a fila de modelos da pregação tentar o próximo (src/sermon-models.mjs).
  if (rest) error.rest = rest;
  return error;
}

/**
 * Isola a chave no servidor e limita o tempo mesmo se o transporte não cooperar.
 * buildPrompt escolhe o pedido: o do estudo e da mini pregação (padrão) ou o de "Pergunte sobre o capítulo".
 * A mini pregação põe antes os modelos melhores do nível gratuito (src/sermon-models.mjs); o estudo e as
 * perguntas continuam no modelo de sempre. sermonModel (opcional, só no servidor local) usa um modelo só na
 * pregação, para comparar. onSermonModel avisa qual modelo respondeu a cada pedido dela.
 */
export function createGeminiGenerator({
  apiKey, transport = fetch, timeoutMs = 45000, buildPrompt = buildPassagePrompt, sermonModel = '', queue = createModelQueue(), onSermonModel = () => {},
}) {
  // O nome vai no endereço: só letras, números, ponto e hífen.
  const onlyModel = /^[a-z0-9.-]+$/i.test(sermonModel) ? sermonModel : '';

  /** Um pedido a um modelo. thinking: quanto ele raciocina (vazio = o padrão dele). stop: outro já respondeu. */
  async function call({ passage, signal, stop, model, thinking = '', limitMs }) {
    const controller = new AbortController();
    let timer;
    let cancel;
    const interrupted = new Promise((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(failure('TIMEOUT', 'slow'));
      }, limitMs);
      cancel = () => {
        controller.abort();
        reject(failure('CANCELLED'));
      };
      for (const source of [signal, stop]) {
        if (source?.aborted) cancel();
        else source?.addEventListener('abort', cancel, { once: true });
      }
    });
    const send = (level) => transport(endpointOf(model), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        // Mesmo pedido usado pelo caminho do Firebase (study-prompt.mjs, sermon-prompt.mjs ou ask.mjs).
        contents: [{ parts: [{ text: buildPrompt(passage) }] }],
        ...(level ? { generationConfig: { thinkingConfig: { thinkingLevel: level } } } : {}),
      }),
      signal: controller.signal,
    });
    try {
      return await Promise.race([interrupted, (async () => {
        let response = await send(thinking);
        // Se um dia o Google mudar o nome desse ajuste, o pedido vai sem ele em vez de falhar.
        if (response.status === 400 && thinking) response = await send('');
        if (!response.ok) {
          const detail = response.status === 429 && typeof response.text === 'function' ? await response.text().catch(() => '') : '';
          throw failure(response.status === 429 ? 'RATE_LIMIT' : undefined, restReason(response.status, detail));
        }
        const data = await response.json();
        const parts = data?.candidates?.[0]?.content?.parts;
        if (!Array.isArray(parts)) throw failure(undefined, 'busy');
        const text = parts.filter((part) => !part.thought && typeof part.text === 'string')
          .map((part) => part.text).join('').trim();
        if (!text) throw failure(undefined, 'busy');
        return text;
      })()]);
    } catch (error) {
      if (error?.rest || error?.code === 'CANCELLED') throw error;
      // A conexão caiu ou a resposta veio estragada: outro modelo ainda pode atender.
      throw failure(undefined, 'busy');
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', cancel);
      stop?.removeEventListener('abort', cancel);
    }
  }

  return async (passage, signal) => {
    if (typeof apiKey !== 'string' || !apiKey.trim()) throw failure('NOT_CONFIGURED');
    const sermon = passage?.sermon;
    if (!sermon) return call({ passage, signal, model: DEFAULT_MODEL, limitMs: timeoutMs });
    const limitMs = Math.max(timeoutMs, sermonTimeout(sermon));
    // Testando um modelo: só ele, sem trocar por outro. O texto inteiro de uma vez é só para os melhores.
    const only = onlyModel ? { order: () => [], rest: () => {} } : queue;
    return askSermonModels({
      queue: only, sermon, base: onlyModel || (sermon.until ? '' : DEFAULT_MODEL),
      call: ({ model, thinking, stop }) => call({ passage, signal, stop, model, thinking: onlyModel ? '' : thinking, limitMs }),
      onUsed: (used) => onSermonModel({ ...used, sermon }),
    });
  };
}
