/**
 * Monta o pedido de estudo só com a referência e o texto bíblico escolhidos.
 * É usado pelos dois caminhos do estudo por IA: o servidor Node local (gemini-provider.mjs)
 * e o navegador pelo Firebase AI Logic (study-firebase.mjs), para que os dois peçam a mesma coisa.
 * @param {{reference: string, text: string}} passage Passagem autorizada pela pessoa usuária.
 * @returns {string} Texto enviado ao modelo.
 */
export function buildStudyPrompt({ reference, text }) {
  return `Produza um estudo bíblico em português, com linguagem clara, acolhedora e cuidadosa. Não invente informações históricas; sinalize incertezas quando houver. Organize a resposta nestas seções, nesta ordem, cada título em uma linha própria e sem formatação Markdown:
CONTEXTO
SENTIDO DA PASSAGEM
LIÇÕES PRINCIPAIS
APLICAÇÃO PRÁTICA
PERGUNTAS PARA REFLEXÃO
ORAÇÃO
Separe as seções com uma linha em branco. Seja conciso, explique a passagem com fidelidade ao texto e não apresente interpretações como fatos incontestáveis. Inclua de duas a três perguntas de reflexão e uma oração breve. Passagem e referência:
${reference}
${text}`;
}
