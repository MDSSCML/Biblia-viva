/**
 * Envia somente a passagem escolhida à mesma origem local.
 */
export async function requestStudy(data, transport = fetch, signal) {
  let response;
  try {
    response = await transport('/api/study', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reference: data.reference, text: data.text }),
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
