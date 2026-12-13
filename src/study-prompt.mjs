/**
 * Monta o pedido de estudo só com a referência e o texto bíblico escolhidos.
 * É usado pelos dois caminhos do estudo por IA: o servidor Node local (gemini-provider.mjs)
 * e o navegador pelo Firebase AI Logic (study-firebase.mjs), para que os dois peçam a mesma coisa.
 * @param {{reference: string, text: string}} passage Passagem autorizada pela pessoa usuária.
 * @returns {string} Texto enviado ao modelo.
 */
export function buildStudyPrompt({ reference, text }) {
  return `Produza um estudo bíblico em português, explicando contexto, significado e aplicação com cautela. Passagem e referência:\n${reference}\n${text}`;
}
