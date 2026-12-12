/**
 * Só envia após consentimento expresso e ignora o filtro visual do capítulo.
 */
export async function runStudy(state, request) {
  if (state.consent !== true) return null;
  const reference = state.verse
    ? `${state.bookName} ${state.chapter}:${state.verse.number}`
    : `${state.bookName} ${state.chapter}`;
  const text = state.verse
    ? state.verse.text
    : state.currentVerses.map((verse) => `${verse.number} ${verse.text}`).join('\n');
  return request({ reference, text });
}
