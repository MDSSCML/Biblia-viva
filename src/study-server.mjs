import { readFile } from 'node:fs/promises';
import { createAskHandler, createStudyHandler } from './study-handler.mjs';
import { CROSS_REF_BOOKS } from './cross-refs.mjs';
import { versionFileUrl } from './bible-versions.mjs';

// Rotas da IA: aceitam só POST JSON da própria página (mesma origem).
const API_PATHS = new Set(['/api/study', '/api/ask']);

// Uma lista fechada impede que arquivos de configuração ou código do servidor sejam publicados.
const PUBLIC_FILES = new Map([
  ['/', ['../index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['../index.html', 'text/html; charset=utf-8']],
  ['/styles.css', ['../styles.css', 'text/css; charset=utf-8']],
  ['/src/app.mjs', ['./app.mjs', 'text/javascript; charset=utf-8']],
  ['/src/bible-core.mjs', ['./bible-core.mjs', 'text/javascript; charset=utf-8']],
  ['/src/bible-search.mjs', ['./bible-search.mjs', 'text/javascript; charset=utf-8']],
  ['/src/verse-finder.mjs', ['./verse-finder.mjs', 'text/javascript; charset=utf-8']],
  ['/src/known-passages.mjs', ['./known-passages.mjs', 'text/javascript; charset=utf-8']],
  ['/src/share-card.mjs', ['./share-card.mjs', 'text/javascript; charset=utf-8']],
  ['/src/share-verses.mjs', ['./share-verses.mjs', 'text/javascript; charset=utf-8']],
  ['/src/study-client.mjs', ['./study-client.mjs', 'text/javascript; charset=utf-8']],
  ['/src/study-firebase.mjs', ['./study-firebase.mjs', 'text/javascript; charset=utf-8']],
  ['/src/firebase-config.mjs', ['./firebase-config.mjs', 'text/javascript; charset=utf-8']],
  ['/src/study-prompt.mjs', ['./study-prompt.mjs', 'text/javascript; charset=utf-8']],
  ['/src/devtools-guard.mjs', ['./devtools-guard.mjs', 'text/javascript; charset=utf-8']],
  ['/src/study-ui.mjs', ['./study-ui.mjs', 'text/javascript; charset=utf-8']],
  // Estudos do versículo a fundo guardados no aparelho.
  ['/src/saved-studies.mjs', ['./saved-studies.mjs', 'text/javascript; charset=utf-8']],
  // Mini pregação: tipos de culto, minutos, montagem em partes e o pedido à IA.
  ['/src/sermon.mjs', ['./sermon.mjs', 'text/javascript; charset=utf-8']],
  ['/src/sermon-models.mjs', ['./sermon-models.mjs', 'text/javascript; charset=utf-8']],
  ['/src/sermon-speech.mjs', ['./sermon-speech.mjs', 'text/javascript; charset=utf-8']],
  ['/src/voices.mjs', ['./voices.mjs', 'text/javascript; charset=utf-8']],
  ['/src/sermon-prompt.mjs', ['./sermon-prompt.mjs', 'text/javascript; charset=utf-8']],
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
  // Notificação diária (o servidor de notificações fica na Cloudflare; veja notificacoes/).
  // "Seu momento de hoje": passos, perguntas e orações.
  ['/src/moment.mjs', ['./moment.mjs', 'text/javascript; charset=utf-8']],
  ['/src/moment-texts.mjs', ['./moment-texts.mjs', 'text/javascript; charset=utf-8']],
  ['/src/moment-learning.mjs', ['./moment-learning.mjs', 'text/javascript; charset=utf-8']],
  ['/src/daily-word.mjs', ['./daily-word.mjs', 'text/javascript; charset=utf-8']],
  // Devocionais: regras, textos e as fotos pequenas dos cartões (as grandes ficam em photoFile, logo abaixo).
  ['/src/devotionals.mjs', ['./devotionals.mjs', 'text/javascript; charset=utf-8']],
  ['/data/devocionais.json', ['../data/devocionais.json', 'application/json; charset=utf-8']],
  ['/assets/fotos/mini/duna.webp', ['../assets/fotos/mini/duna.webp', 'image/webp']],
  ['/assets/fotos/mini/mar-agitado.webp', ['../assets/fotos/mini/mar-agitado.webp', 'image/webp']],
  ['/assets/fotos/mini/lago-parado.webp', ['../assets/fotos/mini/lago-parado.webp', 'image/webp']],
  ['/assets/fotos/mini/barcos.webp', ['../assets/fotos/mini/barcos.webp', 'image/webp']],
  ['/assets/fotos/mini/pegadas.webp', ['../assets/fotos/mini/pegadas.webp', 'image/webp']],
  ['/assets/fotos/mini/areia-e-estrelas.webp', ['../assets/fotos/mini/areia-e-estrelas.webp', 'image/webp']],
  ['/assets/fotos/mini/estrelas.webp', ['../assets/fotos/mini/estrelas.webp', 'image/webp']],
  ['/assets/fotos/mini/nilo.webp', ['../assets/fotos/mini/nilo.webp', 'image/webp']],
  ['/assets/fotos/mini/janela.webp', ['../assets/fotos/mini/janela.webp', 'image/webp']],
  ['/assets/fotos/mini/estrada.webp', ['../assets/fotos/mini/estrada.webp', 'image/webp']],
  ['/assets/fotos/mini/capim-dourado.webp', ['../assets/fotos/mini/capim-dourado.webp', 'image/webp']],
  ['/assets/fotos/mini/nao-me-esquecas.webp', ['../assets/fotos/mini/nao-me-esquecas.webp', 'image/webp']],
  ['/assets/fotos/mini/montanha-na-neblina.webp', ['../assets/fotos/mini/montanha-na-neblina.webp', 'image/webp']],
  ['/assets/fotos/mini/janela-fechada.webp', ['../assets/fotos/mini/janela-fechada.webp', 'image/webp']],
  ['/assets/fotos/mini/arvore-ao-entardecer.webp', ['../assets/fotos/mini/arvore-ao-entardecer.webp', 'image/webp']],
  ['/assets/fotos/mini/enseada.webp', ['../assets/fotos/mini/enseada.webp', 'image/webp']],
  ['/assets/fotos/mini/barco-no-cais.webp', ['../assets/fotos/mini/barco-no-cais.webp', 'image/webp']],
  ['/assets/fotos/mini/lago-de-inverno.webp', ['../assets/fotos/mini/lago-de-inverno.webp', 'image/webp']],
  ['/assets/fotos/mini/beira-da-janela.webp', ['../assets/fotos/mini/beira-da-janela.webp', 'image/webp']],
  ['/assets/fotos/mini/caderno-antigo.webp', ['../assets/fotos/mini/caderno-antigo.webp', 'image/webp']],
  ['/assets/fotos/mini/gota-de-agua.webp', ['../assets/fotos/mini/gota-de-agua.webp', 'image/webp']],
  ['/assets/fotos/mini/banco-na-calcada.webp', ['../assets/fotos/mini/banco-na-calcada.webp', 'image/webp']],
  ['/assets/fotos/mini/deserto.webp', ['../assets/fotos/mini/deserto.webp', 'image/webp']],
  ['/assets/fotos/mini/rosa-branca.webp', ['../assets/fotos/mini/rosa-branca.webp', 'image/webp']],
  ['/src/notify.mjs', ['./notify.mjs', 'text/javascript; charset=utf-8']],
  ['/src/notify-config.mjs', ['./notify-config.mjs', 'text/javascript; charset=utf-8']],
  ['/data/versiculos-notificacao.json', ['../data/versiculos-notificacao.json', 'application/json; charset=utf-8']],
  ['/assets/icons/badge-96.png', ['../assets/icons/badge-96.png', 'image/png']],
  // Planos de leitura: regras, armazenamento (IndexedDB), cartão de conclusão e os planos.
  ['/src/plans.mjs', ['./plans.mjs', 'text/javascript; charset=utf-8']],
  ['/src/plan-store.mjs', ['./plan-store.mjs', 'text/javascript; charset=utf-8']],
  ['/src/plan-card.mjs', ['./plan-card.mjs', 'text/javascript; charset=utf-8']],
  ['/src/listen.mjs', ['./listen.mjs', 'text/javascript; charset=utf-8']],
  ['/src/reading-map.mjs', ['./reading-map.mjs', 'text/javascript; charset=utf-8']],
  ['/src/group-rules.mjs', ['./group-rules.mjs', 'text/javascript; charset=utf-8']],
  ['/src/group.mjs', ['./group.mjs', 'text/javascript; charset=utf-8']],
  ['/src/group-store.mjs', ['./group-store.mjs', 'text/javascript; charset=utf-8']],
  ['/src/group-api.mjs', ['./group-api.mjs', 'text/javascript; charset=utf-8']],
  ['/data/planos.json', ['../data/planos.json', 'application/json; charset=utf-8']],
  // Introdução dos livros ("Sobre o livro"): textos e regras.
  ['/data/introducoes.json', ['../data/introducoes.json', 'application/json; charset=utf-8']],
  ['/src/book-intros.mjs', ['./book-intros.mjs', 'text/javascript; charset=utf-8']],
  // Passagens ligadas: o módulo; os 66 arquivos de dados ficam em crossRefFile, logo abaixo.
  ['/src/cross-refs.mjs', ['./cross-refs.mjs', 'text/javascript; charset=utf-8']],
  // Pedaços do "Frase por frase" e notas prontas do "versículo a fundo".
  ['/src/reading-notes.mjs', ['./reading-notes.mjs', 'text/javascript; charset=utf-8']],
  ['/src/verse-pieces.mjs', ['./verse-pieces.mjs', 'text/javascript; charset=utf-8']],
  ['/src/bpm-notes.mjs', ['./bpm-notes.mjs', 'text/javascript; charset=utf-8']],
  // Apoio da Wikipédia no "versículo a fundo": regras e lista de nomes.
  ['/src/wiki.mjs', ['./wiki.mjs', 'text/javascript; charset=utf-8']],
  ['/src/wiki-topics.mjs', ['./wiki-topics.mjs', 'text/javascript; charset=utf-8']],
  // Marca-texto (cores nos versículos e lista "Marcados") e modo simples.
  ['/src/highlights.mjs', ['./highlights.mjs', 'text/javascript; charset=utf-8']],
  ['/src/simple-mode.mjs', ['./simple-mode.mjs', 'text/javascript; charset=utf-8']],
  // Troca de aparelho (código, embaralhamento, regras combinadas com o servidor) e preferências no backup.
  ['/src/device-transfer.mjs', ['./device-transfer.mjs', 'text/javascript; charset=utf-8']],
  ['/src/transfer-rules.mjs', ['./transfer-rules.mjs', 'text/javascript; charset=utf-8']],
  ['/src/cloud-backup.mjs', ['./cloud-backup.mjs', 'text/javascript; charset=utf-8']],
  ['/src/cloud-passkey.mjs', ['./cloud-passkey.mjs', 'text/javascript; charset=utf-8']],
  ['/src/cloud-rules.mjs', ['./cloud-rules.mjs', 'text/javascript; charset=utf-8']],
  ['/src/preferences.mjs', ['./preferences.mjs', 'text/javascript; charset=utf-8']],
  ['/src/bible-versions.mjs', ['./bible-versions.mjs', 'text/javascript; charset=utf-8']],
  ['/src/glossary.mjs', ['./glossary.mjs', 'text/javascript; charset=utf-8']],
  ['/src/glossary-data.mjs', ['./glossary-data.mjs', 'text/javascript; charset=utf-8']],
  ['/sw.js', ['../sw.js', 'text/javascript; charset=utf-8']],
  ['/manifest.webmanifest', ['../manifest.webmanifest', 'application/manifest+json; charset=utf-8']],
  ['/assets/icons/icon-192.png', ['../assets/icons/icon-192.png', 'image/png']],
  ['/assets/icons/icon-512.png', ['../assets/icons/icon-512.png', 'image/png']],
  ['/assets/icons/icon-maskable-512.png', ['../assets/icons/icon-maskable-512.png', 'image/png']],
  ['/assets/icons/apple-touch-icon.png', ['../assets/icons/apple-touch-icon.png', 'image/png']],
  ['/assets/icons/favicon-32.png', ['../assets/icons/favicon-32.png', 'image/png']],
]);

/**
 * Passagens ligadas: data/referencias/<LIVRO>.json. São 66 arquivos, então ficam fora da lista
 * fechada, mas só passa um código de livro conhecido (nada de caminho livre, nem "..").
 * @param {string} path Caminho pedido (sem a query).
 * @returns {[string, string]|null} Arquivo e tipo, ou null se não for um desses arquivos.
 */
function crossRefFile(path) {
  const book = /^\/data\/referencias\/([1-3A-Z][A-Z0-9]{2})\.json$/.exec(path)?.[1];
  return book && CROSS_REF_BOOKS.includes(book)
    ? [`../data/referencias/${book}.json`, 'application/json; charset=utf-8']
    : null;
}

/**
 * Versões da Bíblia: data/versoes/<ID>.json. Só passa o arquivo de uma versão do catálogo
 * (src/bible-versions.mjs), nada de caminho livre.
 * @param {string} path Caminho pedido (sem a query).
 * @returns {[string, string]|null} Arquivo e tipo, ou null se não for um desses arquivos.
 */
function versionFile(path) {
  const id = /^\/data\/versoes\/([A-Z0-9]{2,10})\.json$/.exec(path)?.[1];
  return id && versionFileUrl(id) === `./data/versoes/${id}.json`
    ? [`../data/versoes/${id}.json`, 'application/json; charset=utf-8']
    : null;
}

/**
 * Fotos grandes (assets/fotos/<nome>.webp) e as da prévia do link (assets/fotos/link/<nome>.jpg). O nome só tem letras
 * minúsculas e hífen: nada de caminho livre, nem "..".
 * @param {string} path Caminho pedido (sem a query).
 * @returns {[string, string]|null} Arquivo e tipo, ou null se não for um desses arquivos.
 */
function photoFile(path) {
  const [, name] = /^\/(?:assets\/fotos|assets\/fotos\/link)\/([a-z]+(?:-[a-z]+)*)\.(?:webp|jpg)$/.exec(path) ?? [];
  if (!name) return null;
  const types = {
    [`/assets/fotos/${name}.webp`]: 'image/webp',
    [`/assets/fotos/link/${name}.jpg`]: 'image/jpeg',
  };
  return types[path] ? [`..${path}`, types[path]] : null;
}

/** Páginas para ler e o que elas usam (geradas por tools/gerar-paginas.mjs). Não entram na instalação do app. */
const SITE_FILES = new Map([
  ['/paginas.css', 'text/css; charset=utf-8'],
  ['/paginas.js', 'text/javascript; charset=utf-8'],
  // Folhas para imprimir dos planos: o que monta a do ano novo no aparelho, quando o ano vira.
  ['/folhas/ano.mjs', 'text/javascript; charset=utf-8'],
  ['/folhas/folha.mjs', 'text/javascript; charset=utf-8'],
  ['/folhas/pdf.mjs', 'text/javascript; charset=utf-8'],
  ['/folhas/qr.mjs', 'text/javascript; charset=utf-8'],
  ['/folhas/texto.ttf', 'font/ttf'],
  ['/folhas/forte.ttf', 'font/ttf'],
  ['/folhas/titulo.ttf', 'font/ttf'],
  ['/sitemap.xml', 'application/xml; charset=utf-8'],
  ['/versiculo-do-dia/versiculos.json', 'application/json; charset=utf-8'],
]);

/** Nome de página: letras minúsculas, números e hífen. */
const PAGE_NAME = '[a-z0-9]+(?:-[a-z0-9]+)*';
const PAGE_PATH = new RegExp(`^/(versiculos|passagens|devocional|livros|planos|palavras|versiculo-do-dia|sobre)/(?:(${PAGE_NAME})\\.html)?$`);
/** Folhas dos planos em PDF e a figura pequena de cada uma. */
const SHEET_PATHS = [
  [new RegExp(`^/planos/plano-de-leitura-${PAGE_NAME}\\.pdf$`), 'application/pdf'],
  [new RegExp(`^/folhas/mini/${PAGE_NAME}\\.webp$`), 'image/webp'],
];

/**
 * Páginas para ler: a lista de cada parte (livros/), as páginas dela (livros/genesis.html) e as folhas em PDF dos
 * planos. Só passam as pastas conhecidas e nomes com letras minúsculas, números e hífen: nada de caminho livre, nem "..".
 * @param {string} path Caminho pedido (sem a query).
 * @returns {[string, string]|null} Arquivo e tipo, ou null se não for um desses arquivos.
 */
function pageFile(path) {
  if (SITE_FILES.has(path)) return [`..${path}`, SITE_FILES.get(path)];
  const sheet = SHEET_PATHS.find(([pattern]) => pattern.test(path));
  if (sheet) return [`..${path}`, sheet[1]];
  const [, folder, name = 'index'] = PAGE_PATH.exec(path) ?? [];
  return folder ? [`../${folder}/${name}.html`, 'text/html; charset=utf-8'] : null;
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
  if (!PUBLIC_FILES.has(path) && !crossRefFile(path) && !versionFile(path) && !photoFile(path) && !pageFile(path)) return 404;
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
        const [file, type] = PUBLIC_FILES.get(path) ?? crossRefFile(path) ?? versionFile(path) ?? photoFile(path) ?? pageFile(path);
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
