/**
 * Valida apenas a passagem autorizada antes de chamar o provedor.
 */
export function createStudyHandler({ generateStudy }) {
  return async ({ method, path, body, signal }) => {
    if (path !== '/api/study') return { status: 404, body: { error: 'Não encontrado.' } };
    if (method !== 'POST') return { status: 405, body: { error: 'Método não permitido.' } };
    if (!body || typeof body !== 'object' || Array.isArray(body)
        || Object.keys(body).some((key) => !['reference', 'text'].includes(key))
        || typeof body.reference !== 'string' || !body.reference.trim() || body.reference.length > 200
        || typeof body.text !== 'string' || !body.text.trim() || body.text.length > 100000) {
      return { status: 400, body: { error: 'Passagem inválida.' } };
    }
    try {
      const study = await generateStudy({ reference: body.reference, text: body.text }, signal);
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
