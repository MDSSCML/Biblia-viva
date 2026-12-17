// Modelo do estudo por IA. O gemini-2.5-flash-lite só atende projetos que já o usavam antes;
// projetos novos recebem 404 "no longer available to new users". O gemini-3.5-flash-lite é o
// indicado pelo Google para projetos novos e também tem nível gratuito.
import { buildStudyPrompt } from './study-prompt.mjs';

const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent';

function failure(code) {
  const error = new Error('Não foi possível gerar o estudo.');
  if (code) error.code = code;
  return error;
}

/**
 * Isola a chave no servidor e limita o tempo mesmo se o transporte não cooperar.
 * buildPrompt escolhe o pedido: o do estudo (padrão) ou o de "Pergunte sobre o capítulo".
 */
export function createGeminiGenerator({ apiKey, transport = fetch, timeoutMs = 45000, buildPrompt = buildStudyPrompt }) {
  return async (passage, signal) => {
    if (typeof apiKey !== 'string' || !apiKey.trim()) throw failure('NOT_CONFIGURED');
    const controller = new AbortController();
    let timer;
    let cancel;
    const interrupted = new Promise((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(failure('TIMEOUT'));
      }, timeoutMs);
      cancel = () => {
        controller.abort();
        reject(failure('CANCELLED'));
      };
      if (signal?.aborted) cancel();
      else signal?.addEventListener('abort', cancel, { once: true });
    });
    try {
      return await Promise.race([interrupted, (async () => {
        const response = await transport(ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body: JSON.stringify({
            // Mesmo pedido usado pelo caminho do Firebase (study-prompt.mjs ou ask.mjs).
            contents: [{ parts: [{ text: buildPrompt(passage) }] }],
          }),
          signal: controller.signal,
        });
        if (response.status === 429) throw failure('RATE_LIMIT');
        if (!response.ok) throw failure();
        const data = await response.json();
        const parts = data?.candidates?.[0]?.content?.parts;
        if (!Array.isArray(parts)) throw failure();
        const text = parts.filter((part) => !part.thought && typeof part.text === 'string')
          .map((part) => part.text).join('').trim();
        if (!text) throw failure();
        return text;
      })()]);
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', cancel);
    }
  };
}
