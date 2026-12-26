/**
 * Envia somente a passagem escolhida à mesma origem local.
 */
export async function requestStudy(data, transport = fetch, signal) {
  let response;
  try {
    response = await transport('/api/study', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // Capítulo: só referência e texto. Versículo: também o tipo, o trecho ao redor, as passagens ligadas
      // e os resumos da Wikipédia.
      // Nos dois, a versão do texto quando não é a BPM.
      body: JSON.stringify({
        reference: data.reference,
        text: data.text,
        ...(data.kind ? { kind: data.kind } : {}),
        ...(data.context ? { context: data.context } : {}),
        ...(data.links ? { links: data.links } : {}),
        ...(data.wiki ? { wiki: data.wiki } : {}),
        // Nota do app sobre uma palavra ou trecho.
        ...(data.note ? { note: data.note } : {}),
        // Mini pregação: culto, minutos e a parte a escrever.
        ...(data.sermon ? { sermon: data.sermon } : {}),
        ...(data.version ? { version: data.version } : {}),
      }),
      signal,
    });
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
    throw new Error('Servidor local indisponível. Inicie o servidor de estudo e tente novamente.');
  }
  if (!response.ok) {
    const messages = {
      429: 'Limite de uso atingido. Tente novamente mais tarde.',
      503: 'Estudo por IA indisponível ou não configurado.',
      504: 'O estudo demorou demais. Tente novamente.',
    };
    throw new Error(messages[response.status] || 'Não foi possível gerar o estudo.');
  }
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error('O servidor retornou uma resposta inválida.');
  }
  if (!result || typeof result.study !== 'string' || !result.study.trim()) {
    throw new Error('O servidor retornou uma resposta vazia ou inválida.');
  }
  return { study: result.study };
}

/**
 * Envia uma pergunta sobre o capítulo aberto ao servidor local (POST /api/ask).
 * Vai só o capítulo, a pergunta e as duas últimas perguntas da conversa.
 * @param {{reference: string, text: string, question: string, history: Array<{question: string, answer: string}>}} data Pedido.
 * @param {typeof fetch} [transport] fetch (substituível nos testes).
 * @param {AbortSignal} [signal] Cancelamento.
 * @returns {Promise<{answer: string}>} Texto da resposta.
 */
export async function requestAnswer(data, transport = fetch, signal) {
  let response;
  try {
    response = await transport('/api/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reference: data.reference,
        text: data.text,
        question: data.question,
        history: data.history ?? [],
        // Versão do capítulo, quando não é a BPM.
        ...(data.version ? { version: data.version } : {}),
      }),
      signal,
    });
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
    throw new Error('Servidor local indisponível. Inicie o servidor e tente novamente.');
  }
  if (!response.ok) {
    const messages = {
      429: 'Limite de uso atingido. Tente novamente mais tarde.',
      503: 'Perguntas com IA indisponíveis ou não configuradas.',
      504: 'A resposta demorou demais. Tente novamente.',
    };
    throw new Error(messages[response.status] || 'Não foi possível responder agora.');
  }
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error('O servidor retornou uma resposta inválida.');
  }
  if (!result || typeof result.answer !== 'string' || !result.answer.trim()) {
    throw new Error('O servidor retornou uma resposta vazia ou inválida.');
  }
  return { answer: result.answer };
}
