import { createServer } from 'node:http';
import { createGeminiGenerator } from './src/gemini-provider.mjs';
import { buildAskPrompt } from './src/ask.mjs';
import { createRequestListener } from './src/study-server.mjs';

const port = 4173;
const generateStudy = createGeminiGenerator({ apiKey: process.env.GEMINI_API_KEY });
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
});
