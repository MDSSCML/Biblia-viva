/*
 * Bíblia Viva — service worker (aplicativo instalável e leitura sem internet).
 *
 * Guarda no aparelho o app e a Bíblia (arquivo BPM), para abrir e ler sem internet.
 * - Código, página e estilos: REDE PRIMEIRO. Com internet, sempre a versão nova (nada de app
 *   "preso" numa versão velha); sem internet ou com a rede lenta (4 s), a cópia guardada.
 * - Arquivo da Bíblia, imagem e ícones: CÓPIA PRIMEIRO. Abre na hora e atualiza a cópia em
 *   segundo plano (o arquivo da Bíblia tem 5,8 MB e quase nunca muda).
 * - Passagens ligadas (data/referencias/<LIVRO>.json, 66 arquivos): não entram na instalação;
 *   cada livro é guardado na primeira vez que é aberto, e daí em diante vale a CÓPIA PRIMEIRO.
 * - Outras versões da Bíblia (data/versoes/<ID>.json, cerca de 1,3 MB cada): não entram na
 *   instalação; cada uma é guardada quando a pessoa a escolhe (a de 1911, também na primeira vez que ela
 *   procura uma frase que não está no texto), e daí em diante vale a CÓPIA PRIMEIRO (a atualização em
 *   segundo plano pergunta ao servidor e, sem mudança, quase não gasta dados).
 * - Fotos grandes (assets/fotos/<nome>.webp, de 10 a 160 KB): não entram na instalação; cada uma é guardada
 *   quando aparece pela primeira vez. As pequenas, dos cartões, entram e servem de reserva.
 * - Link de devocional (devocional/<nome>.html): quem já tem o app vai direto para o texto, mesmo sem internet.
 * - Páginas para ler (livros/, versiculos/, passagens/, planos/, palavras/, versiculo-do-dia/) e a de quem criou (sobre/):
 *   não entram na instalação; cada uma é guardada quando é aberta. Sem internet e sem cópia, a pessoa vai para o app.
 *   O mesmo vale para as folhas dos planos em PDF (planos/*.pdf) e para o que elas usam (folhas/).
 * - Fora do site (bible-api, Firebase/IA) e a IA local (/api/): o service worker não mexe.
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
  './src/bible-search.mjs',
  './src/verse-finder.mjs',
  './src/known-passages.mjs',
  './src/share-card.mjs',
  './src/share-verses.mjs',
  './src/study-client.mjs',
  './src/study-firebase.mjs',
  './src/firebase-config.mjs',
  './src/study-prompt.mjs',
  './src/devtools-guard.mjs',
  './src/study-ui.mjs',
  './src/saved-studies.mjs',
  './src/sermon.mjs',
  './src/sermon-models.mjs',
  './src/sermon-speech.mjs',
  './src/voices.mjs',
  './src/sermon-prompt.mjs',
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
  './src/moment.mjs',
  './src/moment-texts.mjs',
  './src/moment-learning.mjs',
  './src/daily-word.mjs',
  './src/devotionals.mjs',
  './data/devocionais.json',
  './assets/fotos/mini/duna.webp',
  './assets/fotos/mini/mar-agitado.webp',
  './assets/fotos/mini/lago-parado.webp',
  './assets/fotos/mini/barcos.webp',
  './assets/fotos/mini/pegadas.webp',
  './assets/fotos/mini/areia-e-estrelas.webp',
  './assets/fotos/mini/estrelas.webp',
  './assets/fotos/mini/nilo.webp',
  './assets/fotos/mini/janela.webp',
  './assets/fotos/mini/estrada.webp',
  './assets/fotos/mini/capim-dourado.webp',
  './assets/fotos/mini/nao-me-esquecas.webp',
  './assets/fotos/mini/montanha-na-neblina.webp',
  './assets/fotos/mini/janela-fechada.webp',
  './assets/fotos/mini/arvore-ao-entardecer.webp',
  './assets/fotos/mini/enseada.webp',
  './assets/fotos/mini/barco-no-cais.webp',
  './assets/fotos/mini/lago-de-inverno.webp',
  './assets/fotos/mini/beira-da-janela.webp',
  './assets/fotos/mini/caderno-antigo.webp',
  './assets/fotos/mini/gota-de-agua.webp',
  './assets/fotos/mini/banco-na-calcada.webp',
  './assets/fotos/mini/deserto.webp',
  './assets/fotos/mini/rosa-branca.webp',
  './src/notify.mjs',
  './src/notify-config.mjs',
  './data/versiculos-notificacao.json',
  './assets/icons/badge-96.png',
  './src/plans.mjs',
  './src/plan-store.mjs',
  './src/plan-card.mjs',
  './src/listen.mjs',
  './src/reading-map.mjs',
  './src/group-rules.mjs',
  './src/group.mjs',
  './src/group-store.mjs',
  './src/group-api.mjs',
  './data/planos.json',
  './data/introducoes.json',
  './src/book-intros.mjs',
  './src/cross-refs.mjs',
  './src/wiki.mjs',
  './src/bpm-notes.mjs',
  './src/reading-notes.mjs',
  './src/verse-pieces.mjs',
  './src/wiki-topics.mjs',
  './src/highlights.mjs',
  './src/simple-mode.mjs',
  './src/device-transfer.mjs',
  './src/transfer-rules.mjs',
  './src/cloud-backup.mjs',
  './src/cloud-passkey.mjs',
  './src/cloud-rules.mjs',
  './src/preferences.mjs',
  './src/bible-versions.mjs',
  './src/glossary.mjs',
  './src/glossary-data.mjs',
  './sw.js',
  './manifest.webmanifest',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/apple-touch-icon.png',
  './assets/icons/favicon-32.png',
];

/* ---------- Notificação diária ----------
 * O servidor de notificações (Cloudflare) manda um aviso SEM conteúdo na hora escolhida.
 * Aqui o aviso vira a notificação "Hora da Palavra" com o versículo do dia, tirado de
 * data/versiculos-notificacao.json (guardado no aparelho). Tocar abre o app no versículo.
 */
const NOTIFY_VERSES = './data/versiculos-notificacao.json';
const NOTIFICATION_TITLE = 'Hora da Palavra';
const NOTIFICATION_FALLBACK_BODY = 'Um tempo para a Palavra hoje? Toque para abrir a Bíblia Viva.';

/** Versículo do dia: a mesma conta de pickDailyVerse em src/notify.mjs (há teste conferindo). */
function pickDailyVerse(list, date) {
  if (!Array.isArray(list) || list.length === 0) return null;
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return list[((day % list.length) + list.length) % list.length];
}

/** Lê um JSON do app (da cópia do aparelho; sem ela, da rede). Falhou: null. */
async function readAppJson(url) {
  try {
    const cache = await caches.open(CACHE_NAME);
    const response = (await cache.match(url, { ignoreSearch: true })) || (await fetch(url));
    return await response.json();
  } catch {
    return null;
  }
}

/*
 * Quando o momento já aprendeu com a pessoa, o app deixa marcados os versículos dos próximos dias (chave
 * "momento" do IndexedDB, só dias e versículos, sem nenhum assunto; ver src/moment-learning.mjs). Assim a
 * notificação mostra o mesmo versículo que ela vai encontrar ao abrir o app.
 */
const AGENDA_DB_KEY = 'momento';

/** Versículo do dia: o que o app marcou para hoje ou, sem agenda, o da lista comum. Sem lista: null. */
async function dailyVerse() {
  const [list, agenda] = await Promise.all([readAppJson(NOTIFY_VERSES), readStateKey(AGENDA_DB_KEY)]);
  const today = new Date();
  const code = agenda && agenda.dias && agenda.dias[localDateKey(today)];
  const planned = code && Array.isArray(list) ? list.find((item) => item.code === code) : null;
  return planned || pickDailyVerse(list, today);
}

/* ---------- Plano de leitura na notificação ----------
 * Com um plano em andamento (e a escolha "Leitura do plano"), a notificação traz o dia do plano
 * em vez do versículo, a não ser que a pessoa já tenha concluído um dia do plano hoje.
 * O andamento fica no IndexedDB (src/plan-store.mjs: mesmos nomes abaixo) e os planos em
 * data/planos.json. A regra repete planNotification de src/plans.mjs (há teste conferindo).
 */
const PLAN_DB_NAME = 'biblia-viva';
const PLAN_DB_VERSION = 1;
const PLAN_DB_STORE = 'estado';
const PLAN_STATE_KEY = 'planos';
const PLANS_URL = './data/planos.json';

/** Lê o andamento dos planos no IndexedDB (no máximo 2 s). Sem IndexedDB ou com erro: null. */
function readPlanState() {
  return readStateKey(PLAN_STATE_KEY);
}

/** Lê uma chave da tabela "estado" no IndexedDB (no máximo 2 s). Sem IndexedDB ou com erro: null. */
function readStateKey(key) {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    let done = false;
    const finish = (value) => {
      if (!done) {
        done = true;
        clearTimeout(timer);
        resolve(value);
      }
    };
    const timer = setTimeout(() => finish(null), 2000);
    let request;
    try {
      request = indexedDB.open(PLAN_DB_NAME, PLAN_DB_VERSION);
    } catch {
      finish(null);
      return;
    }
    // Primeira abertura pelo service worker: cria a mesma tabela que o app cria.
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(PLAN_DB_STORE)) request.result.createObjectStore(PLAN_DB_STORE);
    };
    request.onerror = () => finish(null);
    request.onblocked = () => finish(null);
    request.onsuccess = () => {
      const db = request.result;
      try {
        const get = db.transaction(PLAN_DB_STORE, 'readonly').objectStore(PLAN_DB_STORE).get(key);
        get.onsuccess = () => {
          finish(get.result && typeof get.result === 'object' ? get.result : null);
          db.close();
        };
        get.onerror = () => {
          finish(null);
          db.close();
        };
      } catch {
        finish(null);
        db.close();
      }
    };
  });
}

/** Dia local do aparelho (AAAA-MM-DD), a mesma conta do app. */
function localDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/** Dias de calendário de a até b. */
function daysBetween(a, b) {
  const utc = (key) => {
    const [year, month, day] = key.split('-').map(Number);
    return Date.UTC(year, month - 1, day);
  };
  return Math.round((utc(b) - utc(a)) / 86400000);
}

/** Notificação do plano para hoje, ou null para o versículo do dia (regra de planNotification em src/plans.mjs). */
function planNotificationFor(state, plans, today) {
  if (!state || state.notifyMode !== 'plan' || !Array.isArray(plans)) return null;
  const plan = plans.find((item) => item.id === state.activeId);
  const progress = plan && state.progress ? state.progress[plan.id] : null;
  if (!plan || !progress || !Number.isInteger(progress.done) || progress.done >= plan.days.length) return null;
  if (progress.startsOn && daysBetween(today, progress.startsOn) > 0) return null;
  if (progress.lastDoneDate === today) return null;
  const day = plan.days[progress.done];
  return {
    title: `Dia ${progress.done + 1} de ${plan.days.length} · ${plan.title}`,
    body: `${day.label} · ${day.minutes} min.${day.about ? ` ${day.about}.` : ''}`,
    url: `./?leitura=${plan.id}`,
  };
}

/** Notificação do plano de hoje, se houver. Qualquer falha: null (vale o versículo). */
async function todayPlanNotification() {
  try {
    const state = await readPlanState();
    if (!state || state.notifyMode !== 'plan' || !state.activeId) return null;
    const data = await readAppJson(PLANS_URL);
    const notification = planNotificationFor(state, data && data.plans, localDateKey(new Date()));
    if (!notification) return null;
    // Plano do grupo de leitura: o nome do grupo no título e quem já leu hoje no texto.
    const summary = await todayGroupSummary(state.activeId);
    if (!summary) return notification;
    const line = groupLineFor(summary);
    return {
      ...notification,
      title: notification.title.replace(/ · .*$/, ` · ${summary.nome}`),
      body: line ? `${notification.body} ${line}` : notification.body,
    };
  } catch {
    return null;
  }
}

/* ---------- Grupo de leitura na notificação ----------
 * O grupo fica no IndexedDB, na mesma tabela, chave "grupo" (src/group-store.mjs). Com o plano do
 * grupo ativo, a notificação pergunta ao servidor quem já leu hoje (/grupos/resumo, no máximo 3 s).
 * Sem internet ou com erro, a notificação sai igual, sem a linha do grupo.
 */
const GROUP_STATE_KEY = 'grupo';
const GROUP_SUMMARY_TIMEOUT_MS = 3000;

/** Junta nomes do jeito que se fala (regra de joinNames em src/group-rules.mjs). */
function joinNamesFor(names, max = 3) {
  const list = names.filter(Boolean);
  if (list.length <= 1) return list[0] || '';
  if (list.length <= max) return `${list.slice(0, -1).join(', ')} e ${list[list.length - 1]}`;
  return `${list.slice(0, max).join(', ')} e mais ${list.length - max}`;
}

/** Linha do grupo na notificação (regra de groupNotificationLine em src/group.mjs; há teste comparando). */
function groupLineFor(summary) {
  if (!summary || summary.fase !== 'lendo' || summary.voceLeu || !Array.isArray(summary.leramHoje) || !summary.leramHoje.length) return '';
  return `${joinNamesFor(summary.leramHoje)} já ${summary.leramHoje.length === 1 ? 'leu' : 'leram'} hoje.`;
}

/** Resumo do grupo para a notificação, ou null (sem grupo, outro plano, sem internet...). */
async function todayGroupSummary(planId) {
  try {
    const group = await readStateKey(GROUP_STATE_KEY);
    const grupo = group && group.grupo;
    const membro = group && group.membro;
    if (!grupo || !membro || grupo.plano !== planId || !(group.alinhado >= grupo.rodada)) return null;
    const server = typeof group.servidor === 'string' ? group.servidor.replace(/\/+$/, '') : '';
    if (!/^https:\/\//.test(server)) return null;
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = setTimeout(() => controller && controller.abort(), GROUP_SUMMARY_TIMEOUT_MS);
    try {
      const response = await fetch(`${server}/grupos/resumo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ grupo: grupo.id, membro: membro.id, chave: membro.chave }),
        signal: controller ? controller.signal : undefined,
        credentials: 'omit',
        cache: 'no-store',
      });
      if (!response.ok) return null;
      const summary = await response.json();
      return summary && summary.plano === planId && typeof summary.nome === 'string' ? summary : null;
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return null;
  }
}

/** Mostra a notificação do dia. Toda mensagem de push PRECISA virar notificação visível. */
async function showDailyNotification() {
  const options = {
    icon: './assets/icons/icon-192.png',
    badge: './assets/icons/badge-96.png',
    lang: 'pt-BR',
    // Uma por vez: a de hoje substitui a de ontem que ainda estiver na lista.
    tag: 'leitura-diaria',
    renotify: true,
  };
  const plan = await todayPlanNotification();
  if (plan) {
    return self.registration.showNotification(plan.title, { ...options, body: plan.body, data: { url: plan.url } });
  }
  const verse = await dailyVerse();
  return self.registration.showNotification(NOTIFICATION_TITLE, {
    ...options,
    body: verse ? `“${verse.text}” ${verse.reference}` : NOTIFICATION_FALLBACK_BODY,
    data: { url: verse ? `./?versiculo=${verse.code}` : './' },
  });
}

self.addEventListener('push', (event) => {
  event.waitUntil(showDailyNotification());
});

// "Enviar um teste" no app: mostra a mesma notificação na hora (sem passar pelo servidor).
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'notificacao-teste') event.waitUntil(showDailyNotification());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.url) || './', self.registration.scope).href;
  event.waitUntil(openApp(target));
});

/** Abre o app no versículo: usa a janela já aberta, se houver; senão, abre uma nova. */
async function openApp(url) {
  const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  const open = windows.find((client) => client.url.startsWith(self.registration.scope));
  if (open) {
    try {
      const moved = await open.navigate(url);
      return (moved || open).focus();
    } catch {
      return open.focus();
    }
  }
  return self.clients.openWindow(url);
}

/** Arquivos grandes ou que quase não mudam: cópia primeiro (passagens ligadas: um livro por vez; versões: uma por vez). */
function isLongLived(url) {
  return url.pathname.endsWith('/corpus/por-bpm.usfx.xml') || url.pathname.includes('/assets/')
    || url.pathname.includes('/data/referencias/') || url.pathname.includes('/data/versoes/');
}

/** Caminho dentro do site ("devocional/jesus-chorou.html"), ou null se for de fora dele. */
function sitePath(url) {
  const base = new URL(self.registration.scope).pathname;
  return url.pathname.startsWith(base) ? url.pathname.slice(base.length) : null;
}

/**
 * Página de link de um devocional (devocional/<nome>.html). Ela existe para o Google, para a prévia da conversa e para
 * quem ainda não tem o app; quem já tem vai direto para o texto. A lista (devocional/) abre normalmente.
 */
function sharedDevotional(url) {
  const id = /^devocional\/(?!index\.html)([a-z]+(?:-[a-z]+)*)\.html$/.exec(sitePath(url) ?? '');
  return id ? new URL(`./?devocional=${id[1]}`, self.registration.scope).href : null;
}

/** É a página do próprio app? As páginas para ler ficam em pastas (livros/, versiculos/...). */
function isAppPage(url) {
  return ['', 'index.html'].includes(sitePath(url));
}

/** É uma folha em PDF (planos/plano-de-leitura-....pdf)? */
function isPdf(url) {
  return url.pathname.endsWith('.pdf');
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
      .then(dropOldAppPages)
      .then(() => self.clients.claim()),
  );
});

/** Tira as páginas do app que ficaram guardadas com parâmetro no endereço, uma para cada link aberto (veja store). */
async function dropOldAppPages() {
  const cache = await caches.open(CACHE_NAME);
  const old = (await cache.keys()).filter((request) => {
    const url = new URL(request.url);
    return url.search !== '' && isAppPage(url);
  });
  await Promise.all(old.map((request) => cache.delete(request)));
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.includes('/api/')) return;
  const devotional = request.mode === 'navigate' && sharedDevotional(url);
  if (devotional) {
    event.respondWith(Response.redirect(devotional, 302));
    return;
  }
  event.respondWith(isLongLived(url) ? cacheFirst(event) : networkFirst(request));
});

/**
 * Guarda uma resposta boa do próprio site. A página do app é uma só, com qualquer parâmetro no endereço (?versiculo=,
 * ?devocional=...), então vale uma cópia só, sempre a mais nova. Com uma por endereço, uma página antiga ficava
 * esquecida no aparelho e voltava sem internet, no meio dos arquivos novos.
 */
async function store(request, response) {
  if (response && response.ok && response.type === 'basic') {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(isAppPage(new URL(request.url)) ? './' : request, response);
  }
}

/**
 * Cópia guardada; para a página do app, vale a página inicial (o app abre e se vira sem rede). No lugar de uma página
 * para ler, ela não serve: aberta dentro de uma pasta, não acharia os próprios arquivos.
 */
async function cachedCopy(request) {
  const cache = await caches.open(CACHE_NAME);
  const home = isAppPage(new URL(request.url)) && await cache.match('./');
  return home || cache.match(request, { ignoreSearch: true });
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
  if (cached) return cached;
  // Sem cópia, espera a rede mesmo (ou mostra o erro do navegador). Página para ler sem internet: abre o app. Um PDF,
  // não: o app seria salvo no aparelho com nome de PDF.
  const url = new URL(request.url);
  if (request.mode === 'navigate' && !isAppPage(url) && !isPdf(url)) {
    return network.catch(() => Response.redirect(self.registration.scope, 302));
  }
  return network;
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
