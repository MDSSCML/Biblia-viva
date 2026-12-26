import { createServer } from 'node:http';
import { createGeminiGenerator } from './src/gemini-provider.mjs';
import { buildAskPrompt } from './src/ask.mjs';
import { countWords } from './src/sermon.mjs';
import { REST_REASONS } from './src/sermon-models.mjs';
import { createRequestListener } from './src/study-server.mjs';

const port = 4173;
// MODELO_PREGACAO (opcional): usa um modelo só do Gemini na mini pregação, só neste computador, para comparar.
const sermonModel = process.env.MODELO_PREGACAO ?? '';
// VER_PLANO=1 (opcional): mostra aqui no terminal o plano da pregação e a conferência dele, para achar erros.
const showPlan = process.env.VER_PLANO === '1';

/** O que a medida da fala acusou (SPEECH_FAULTS em src/sermon-speech.mjs), em palavras. */
const FAULT_NAMES = { choppy: 'picotada', same: 'começos iguais', distant: 'longe de quem ouve', questions: 'poucas perguntas' };

/** Uma linha por pedido da pregação: o que foi escrito, por qual modelo, em quanto tempo e quem ficou para trás. */
function onSermonModel({ sermon, model, seconds, text: answer, skipped }) {
  const group = `partes ${sermon.part} a ${sermon.until}`;
  const text = sermon.until ? (sermon.rewrite ? `fala das ${group} refeita (${sermon.faults.map((fault) => FAULT_NAMES[fault]).join(', ')})` : `${group} de uma vez`) : `parte ${sermon.part}`;
  const what = sermon.part === 0 ? (sermon.check ? 'conferência do plano' : 'plano') : text;
  const failed = skipped.map((item) => `${item.model}: ${REST_REASONS[item.reason]}`).join('; ');
  const size = sermon.part > 0 && answer ? `, ${countWords(answer)} palavras` : '';
  console.log(`Pregação, ${what}: ${model || 'nenhum modelo respondeu'} (${seconds} s${size})${failed ? ` [${failed}]` : ''}`);
  if (showPlan && sermon.part === 0 && answer) console.log(`${answer}\n`);
}

const generateStudy = createGeminiGenerator({ apiKey: process.env.GEMINI_API_KEY, sermonModel, onSermonModel });
// "Pergunte sobre o capítulo": mesma chave, outro pedido (ask.mjs).
const generateAnswer = createGeminiGenerator({ apiKey: process.env.GEMINI_API_KEY, buildPrompt: buildAskPrompt });
const server = createServer(createRequestListener({ port, generateStudy, generateAnswer }));
server.requestTimeout = 60000;
server.headersTimeout = 15000;
server.on('error', () => {
  // Mensagens internas podem conter dados sensíveis; não as registre.
  console.error('Não foi possível iniciar o servidor local.');
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => {
  console.log(`Bíblia Viva disponível em http://localhost:${port}`);
  if (sermonModel) console.log(`Mini pregação só com o modelo ${sermonModel}`);
});
