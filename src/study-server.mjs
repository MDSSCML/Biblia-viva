import { readFile } from 'node:fs/promises';
import { createAskHandler, createStudyHandler } from './study-handler.mjs';

// Rotas da IA: aceitam só POST JSON da própria página (mesma origem).
const API_PATHS = new Set(['/api/study', '/api/ask']);

// Uma lista fechada impede que arquivos de configuração ou código do servidor sejam publicados.
const PUBLIC_FILES = new Map([
  ['/', ['../index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['../index.html', 'text/html; charset=utf-8']],
  ['/styles.css', ['../styles.css', 'text/css; charset=utf-8']],
  ['/src/app.mjs', ['./app.mjs', 'text/javascript; charset=utf-8']],
  ['/src/bible-core.mjs', ['./bible-core.mjs', 'text/javascript; charset=utf-8']],
  ['/src/share-card.mjs', ['./share-card.mjs', 'text/javascript; charset=utf-8']],
  ['/src/study-client.mjs', ['./study-client.mjs', 'text/javascript; charset=utf-8']],
  ['/src/study-firebase.mjs', ['./study-firebase.mjs', 'text/javascript; charset=utf-8']],
  ['/src/firebase-config.mjs', ['./firebase-config.mjs', 'text/javascript; charset=utf-8']],
  ['/src/study-prompt.mjs', ['./study-prompt.mjs', 'text/javascript; charset=utf-8']],
  ['/src/devtools-guard.mjs', ['./devtools-guard.mjs', 'text/javascript; charset=utf-8']],
  ['/src/study-ui.mjs', ['./study-ui.mjs', 'text/javascript; charset=utf-8']],
  // Modo noturno: regras do tema e script que aplica o tema antes do CSS.
  ['/src/theme.mjs', ['./theme.mjs', 'text/javascript; charset=utf-8']],
  ['/src/theme-boot.js', ['./theme-boot.js', 'text/javascript; charset=utf-8']],
  // Tamanho do texto de leitura (botão "Aa").
  ['/src/text-size.mjs', ['./text-size.mjs', 'text/javascript; charset=utf-8']],
  // Modo conversa do leitor (seletor "Texto" / "Conversa").
  ['/src/conversation.mjs', ['./conversation.mjs', 'text/javascript; charset=utf-8']],
  // "Pergunte sobre o capítulo": pedido guiado à IA e leitura da resposta.
  ['/src/ask.mjs', ['./ask.mjs', 'text/javascript; charset=utf-8']],
  // Ofensiva de leitura (dias seguidos e congelamentos) e registro dos capítulos lidos.
  ['/src/reading-log.mjs', ['./reading-log.mjs', 'text/javascript; charset=utf-8']],
  ['/src/streak.mjs', ['./streak.mjs', 'text/javascript; charset=utf-8']],
  // Curadoria do "Como você está hoje?" (emoções, referências e orações).
  ['/src/emotions.mjs', ['./emotions.mjs', 'text/javascript; charset=utf-8']],
  ['/corpus/por-bpm.usfx.xml', ['../corpus/por-bpm.usfx.xml', 'application/xml; charset=utf-8']],
  ['/assets/paisagem-diaria.jpg', ['../assets/paisagem-diaria.jpg', 'image/jpeg']],
  // Aplicativo instalável e leitura sem internet (PWA). Todo arquivo desta lista também
  // precisa estar em APP_FILES do sw.js (há teste conferindo), senão não abre sem internet.
  ['/src/offline-bible.mjs', ['./offline-bible.mjs', 'text/javascript; charset=utf-8']],
  ['/src/install.mjs', ['./install.mjs', 'text/javascript; charset=utf-8']],
  // Lembrete diário pela agenda do celular.
  ['/src/reminder.mjs', ['./reminder.mjs', 'text/javascript; charset=utf-8']],
  ['/sw.js', ['../sw.js', 'text/javascript; charset=utf-8']],
  ['/manifest.webmanifest', ['../manifest.webmanifest', 'application/manifest+json; charset=utf-8']],
  ['/assets/icons/icon-192.png', ['../assets/icons/icon-192.png', 'image/png']],
  ['/assets/icons/icon-512.png', ['../assets/icons/icon-512.png', 'image/png']],
  ['/assets/icons/icon-maskable-512.png', ['../assets/icons/icon-maskable-512.png', 'image/png']],
  ['/assets/icons/apple-touch-icon.png', ['../assets/icons/apple-touch-icon.png', 'image/png']],
  ['/assets/icons/favicon-32.png', ['../assets/icons/favicon-32.png', 'image/png']],
]);

// Lembrete diário: arquivos .ics fixos, um por horário de 30 em 30 minutos (lembretes/lembrete-HHMM.ics).
// Padrão fechado: só horas 00–23 e minutos 00 ou 30; nada de outros nomes nem subpastas.
const REMINDER_FILE = /^\/lembretes\/lembrete-(?:[01]\d|2[0-3])(?:00|30)\.ics$/;

/**
 * Arquivo público de um caminho: da lista fechada ou um dos arquivos do lembrete.
 * @param {string} path Caminho pedido (sem a query).
 * @returns {[string, string]|undefined} [arquivo relativo a este módulo, tipo], ou nada.
 */
function publicFile(path) {
  if (PUBLIC_FILES.has(path)) return PUBLIC_FILES.get(path);
  if (REMINDER_FILE.test(path)) return [`..${path}`, 'text/calendar; charset=utf-8'];
  return undefined;
}

export function checkRequest({ method, url, headers }, port) {
  const host = headers.host;
  // Os dois nomes locais preservam suas próprias origens sem permitir DNS rebinding.
  if (host !== `127.0.0.1:${port}` && host !== `localhost:${port}`) return 403;
  const path = url.split('?')[0];
  if (API_PATHS.has(path)) {
    if (method !== 'POST') return 405;
    if (headers.origin !== `http://${host}`
        || !/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(headers['content-type'] || '')
        || (headers['sec-fetch-site'] && headers['sec-fetch-site'] !== 'same-origin')) return 403;
    return 200;
  }
  if (!publicFile(path)) return 404;
  return method === 'GET' ? 200 : 405;
}

function sendJson(response, status, body) {
  if (response.destroyed || response.writableEnded) return;
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(body));
}

/**
 * Cria um manipulador injetável sem abrir porta; só o executável inicia o servidor.
 */
export function createRequestListener({ port, generateStudy, generateAnswer }) {
  const handleStudy = createStudyHandler({ generateStudy });
  // Sem generateAnswer (ex.: testes antigos), a pergunta responde como "não configurada".
  const handleAsk = createAskHandler({
    generateAnswer: generateAnswer ?? (async () => {
      const error = new Error('Não configurado');
      error.code = 'NOT_CONFIGURED';
      throw error;
    }),
  });
  return async (request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    const status = checkRequest(request, port);
    if (status !== 200) {
      sendJson(response, status, { error: 'Requisição não permitida.' });
      return;
    }
    const path = request.url.split('?')[0];
    if (!API_PATHS.has(path)) {
      try {
        const [file, type] = publicFile(path);
        const contents = await readFile(new URL(file, import.meta.url));
        response.writeHead(200, { 'Content-Type': type });
        response.end(contents);
      } catch {
        sendJson(response, 404, { error: 'Arquivo indisponível.' });
      }
      return;
    }
    const controller = new AbortController();
    response.on('close', () => {
      if (!response.writableEnded) controller.abort();
    });
    try {
      const chunks = [];
      let size = 0;
      for await (const chunk of request) {
        size += chunk.length;
        if (size > 200000) {
          sendJson(response, 413, { error: 'Passagem muito grande.' });
          return;
        }
        chunks.push(chunk);
      }
      const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      const handler = path === '/api/ask' ? handleAsk : handleStudy;
      const result = await handler({ method: request.method, path, body, signal: controller.signal });
      sendJson(response, result.status, result.body);
    } catch {
      sendJson(response, 400, { error: 'Requisição inválida.' });
    }
  };
}
