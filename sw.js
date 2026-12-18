/*
 * Bíblia Viva — service worker (aplicativo instalável e leitura sem internet).
 *
 * Guarda no aparelho o app e a Bíblia (arquivo BPM), para abrir e ler sem internet.
 * - Código, página e estilos: REDE PRIMEIRO. Com internet, sempre a versão nova (nada de app
 *   "preso" numa versão velha); sem internet ou com a rede lenta (4 s), a cópia guardada.
 * - Arquivo da Bíblia, imagem e ícones: CÓPIA PRIMEIRO. Abre na hora e atualiza a cópia em
 *   segundo plano (o arquivo da Bíblia tem 5,8 MB e quase nunca muda).
 * - Fora do site (bible-api, Firebase/IA), a IA local (/api/) e os arquivos .ics do lembrete:
 *   o service worker não mexe.
 *   Sem internet, a leitura usa o arquivo BPM pelo app (offline-bible.mjs).
 *
 * APP_FILES precisa ter os mesmos arquivos de PUBLIC_FILES (src/study-server.mjs); há teste conferindo.
 * Trocar CACHE_VERSION apaga as cópias antigas na próxima visita.
 */
const CACHE_VERSION = 'v1';
const CACHE_PREFIX = 'biblia-viva-';
const CACHE_NAME = `${CACHE_PREFIX}${CACHE_VERSION}`;
const NETWORK_TIMEOUT_MS = 4000;

const APP_FILES = [
  './',
  './index.html',
  './styles.css',
  './src/app.mjs',
  './src/bible-core.mjs',
  './src/share-card.mjs',
  './src/study-client.mjs',
  './src/study-firebase.mjs',
  './src/firebase-config.mjs',
  './src/study-prompt.mjs',
  './src/devtools-guard.mjs',
  './src/study-ui.mjs',
  './src/theme.mjs',
  './src/theme-boot.js',
  './src/text-size.mjs',
  './src/conversation.mjs',
  './src/ask.mjs',
  './src/reading-log.mjs',
  './src/streak.mjs',
  './src/emotions.mjs',
  './corpus/por-bpm.usfx.xml',
  './assets/paisagem-diaria.jpg',
  './src/offline-bible.mjs',
  './src/install.mjs',
  './src/reminder.mjs',
  './sw.js',
  './manifest.webmanifest',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/apple-touch-icon.png',
  './assets/icons/favicon-32.png',
];

/** Arquivos grandes ou que quase não mudam: cópia primeiro. */
function isLongLived(url) {
  return url.pathname.endsWith('/corpus/por-bpm.usfx.xml') || url.pathname.includes('/assets/');
}

self.addEventListener('install', (event) => {
  // Guarda tudo de uma vez; se algum arquivo faltar, tenta de novo na próxima visita.
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  // Apaga cópias de versões anteriores e passa a cuidar das abas já abertas.
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.includes('/api/')) return;
  // Arquivos da agenda (lembrete diário) vão direto da rede para o Calendário, sem cópia.
  if (url.pathname.endsWith('.ics')) return;
  event.respondWith(isLongLived(url) ? cacheFirst(event) : networkFirst(request));
});

/** Guarda uma resposta boa do próprio site. */
async function store(request, response) {
  if (response && response.ok && response.type === 'basic') {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(request, response);
  }
}

/** Cópia guardada; para a página, vale a página inicial (o app abre e se vira sem rede). */
async function cachedCopy(request) {
  const cache = await caches.open(CACHE_NAME);
  const found = await cache.match(request, { ignoreSearch: true });
  if (found || request.mode !== 'navigate') return found;
  return cache.match('./', { ignoreSearch: true });
}

async function networkFirst(request) {
  const network = fetch(request).then(async (response) => {
    await store(request, response.clone());
    return response;
  });
  // Evita "erro não tratado" quando a cópia já respondeu e a rede falha depois.
  network.catch(() => {});
  const timeout = new Promise((resolve) => { setTimeout(resolve, NETWORK_TIMEOUT_MS, null); });
  try {
    const response = await Promise.race([network, timeout]);
    if (response) return response;
  } catch {
    // Sem rede: segue para a cópia.
  }
  const cached = await cachedCopy(request);
  // Sem cópia, espera a rede mesmo (ou mostra o erro do navegador).
  return cached || network;
}

async function cacheFirst(event) {
  const { request } = event;
  const cached = await cachedCopy(request);
  const update = fetch(request).then(async (response) => {
    await store(request, response.clone());
    return response;
  });
  if (cached) {
    // Atualiza a cópia em segundo plano, sem atrasar a abertura.
    event.waitUntil(update.catch(() => {}));
    return cached;
  }
  return update;
}
