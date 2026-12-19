// Ouvir a Bíblia: regras puras da leitura em voz alta do capítulo (sem tela, sem voz e sem armazenamento).
// A voz é a do próprio navegador (Web Speech API), então funciona sem internet e sem custo.
// Aqui ficam: as velocidades, a escolha da voz, a limpeza do texto falado, a divisão em pedaços curtos
// e a fila de falas do capítulo. Quem fala, destaca e rola a tela é o src/app.mjs.

/** Chave do navegador com a voz, a velocidade e as opções escolhidas. */
export const LISTEN_STORAGE_KEY = 'biblia-viva:listen-v1';

/**
 * Velocidades oferecidas. "Calma" é a padrão: a mesma voz calma que o app já usava.
 * O número é o rate da Web Speech API (1 = velocidade normal do aparelho).
 */
export const LISTEN_SPEEDS = Object.freeze([
  Object.freeze({ id: 'devagar', label: 'Bem devagar', rate: 0.7 }),
  Object.freeze({ id: 'calma', label: 'Calma', rate: 0.85 }),
  Object.freeze({ id: 'normal', label: 'Normal', rate: 1 }),
  Object.freeze({ id: 'rapida', label: 'Mais rápida', rate: 1.2 }),
]);

/** Velocidade usada até a pessoa escolher outra. */
export const DEFAULT_LISTEN_SPEED = 'calma';

/** Tom um pouco abaixo do normal, para a voz soar mais calma. */
export const LISTEN_PITCH = 0.95;

/**
 * Tamanho máximo de cada fala, em letras. No Chrome do computador, falas longas com voz do Google
 * podem parar no meio (por volta de 15 segundos); pedaços curtos evitam isso em todos os navegadores.
 */
export const MAX_SPEECH_CHARS = 160;

/** Frase usada no botão "Ouvir exemplo" da janela de voz. */
export const VOICE_SAMPLE_TEXT = 'Esta é a voz que vai ler a Bíblia para você.';

/**
 * Configuração inicial de quem nunca mexeu na voz.
 * @returns {{version: 1, speed: string, voice: string, autoNext: boolean, keepAwake: boolean}} Configuração.
 */
export function defaultListenSettings() {
  return { version: 1, speed: DEFAULT_LISTEN_SPEED, voice: '', autoNext: true, keepAwake: true };
}

/**
 * Aceita só uma configuração salva válida; o que vier estranho volta ao padrão.
 * - speed: id de LISTEN_SPEEDS;
 * - voice: identificador da voz escolhida ('' = a primeira voz em português do aparelho);
 * - autoNext: seguir sozinho para o próximo capítulo;
 * - keepAwake: manter a tela acesa enquanto ouve.
 * @param {unknown} raw Valor lido do navegador.
 * @returns {ReturnType<typeof defaultListenSettings>} Configuração segura.
 */
export function normalizeListenSettings(raw) {
  const settings = defaultListenSettings();
  if (!raw || typeof raw !== 'object') {
    return settings;
  }
  if (LISTEN_SPEEDS.some((speed) => speed.id === raw.speed)) {
    settings.speed = raw.speed;
  }
  if (typeof raw.voice === 'string') {
    // Limite de tamanho: o valor vem do navegador e volta para ele.
    settings.voice = raw.voice.slice(0, 300);
  }
  settings.autoNext = raw.autoNext !== false;
  settings.keepAwake = raw.keepAwake !== false;
  return settings;
}

/**
 * Número da velocidade para a Web Speech API.
 * @param {string} speedId Id da velocidade.
 * @returns {number} rate.
 */
export function speedRate(speedId) {
  const speed = LISTEN_SPEEDS.find((item) => item.id === speedId)
    ?? LISTEN_SPEEDS.find((item) => item.id === DEFAULT_LISTEN_SPEED);
  return speed.rate;
}

/**
 * Idioma da voz no formato "pt-br". O Chrome e o Samsung no Android usam "pt_BR".
 * @param {{lang?: string}} voice Voz.
 * @returns {string} Idioma em minúsculas, com hífen.
 */
function voiceLang(voice) {
  return String(voice?.lang || '').replace(/_/g, '-').toLowerCase();
}

/**
 * Identificador estável de uma voz, para guardar a escolha.
 * @param {{voiceURI?: string, name?: string}} voice Voz.
 * @returns {string} voiceURI ou, sem ele, o nome.
 */
export function voiceId(voice) {
  return String(voice?.voiceURI || voice?.name || '');
}

/**
 * Vozes em português do aparelho, sem repetir: as do Brasil primeiro e depois as outras
 * (Portugal, por exemplo), na ordem em que o navegador entrega.
 * No Android, o Chrome entrega uma "voz" por idioma; a voz de verdade é escolhida nas
 * configurações do celular (veja a dica da janela de voz).
 * @param {Array<object>} voices Lista de speechSynthesis.getVoices().
 * @returns {Array<object>} Vozes em português.
 */
export function portugueseVoices(voices) {
  const seen = new Set();
  const portuguese = (Array.isArray(voices) ? voices : []).filter((voice) => {
    const id = voiceId(voice);
    if (!voiceLang(voice).startsWith('pt') || !id || seen.has(id)) {
      return false;
    }
    seen.add(id);
    return true;
  });
  return [
    ...portuguese.filter((voice) => voiceLang(voice) === 'pt-br'),
    ...portuguese.filter((voice) => voiceLang(voice) !== 'pt-br'),
  ];
}

/**
 * Voz que vai ler: a escolhida, se ainda existir no aparelho; senão, a primeira em português.
 * @param {Array<object>} voices Lista de speechSynthesis.getVoices().
 * @param {string} savedId Identificador guardado ('' = nenhuma escolha).
 * @returns {object|null} Voz, ou null (o navegador usa a voz padrão do idioma).
 */
export function chooseVoice(voices, savedId) {
  const list = portugueseVoices(voices);
  if (savedId) {
    const saved = list.find((voice) => voiceId(voice) === savedId);
    if (saved) {
      return saved;
    }
  }
  return list[0] ?? null;
}

/**
 * Nome curto e explicação de uma voz, para a lista da janela "Voz e velocidade".
 * Ex.: "Microsoft Francisca Online (Natural) - Portuguese (Brazil)" vira
 * { name: 'Francisca', detail: 'Brasil · voz natural, precisa de internet' }.
 * @param {{name?: string, lang?: string, localService?: boolean}} voice Voz.
 * @returns {{name: string, detail: string}} Textos para a tela.
 */
export function describeVoice(voice) {
  const raw = String(voice?.name || '').trim();
  const natural = /\b(natural|neural)\b/i.test(raw);
  const name = raw
    .replace(/^Microsoft\s+/i, '')
    .replace(/\s+-\s+Portuguese\b.*$/i, '')
    .replace(/\s*\((natural|neural)\)/ig, '')
    .replace(/\s+Online\b/i, '')
    .replace(/\s{2,}/g, ' ')
    .trim() || 'Voz do aparelho';
  const lang = voiceLang(voice);
  const region = lang === 'pt-br' ? 'Brasil' : lang === 'pt-pt' ? 'Portugal' : 'Português';
  // localService false = voz que vem da internet (precisa de conexão para falar).
  const where = voice?.localService === false ? 'precisa de internet' : 'funciona sem internet';
  return { name, detail: `${region} · ${natural ? `voz natural, ${where}` : where}` };
}

/**
 * Diz se o aparelho é Android (para mostrar o caminho de trocar a voz nas configurações).
 * @param {string} userAgent navigator.userAgent.
 * @returns {boolean} true no Android.
 */
export function isAndroidDevice(userAgent) {
  return /Android/i.test(String(userAgent || ''));
}

/**
 * Texto do versículo pronto para a voz: "SENHOR" em maiúsculas seria soletrado por algumas vozes,
 * e aspas não se falam. Espaços repetidos viram um só.
 * @param {string} text Texto do versículo.
 * @returns {string} Texto para falar.
 */
export function spokenVerseText(text) {
  return String(text ?? '')
    .replace(/\bSENHOR\b/g, 'Senhor')
    .replace(/[“”"«»]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Onde cortar um texto longo, do melhor lugar para o pior: fim de frase, vírgula e, por último, espaço.
const SPEECH_BREAKS = [/(?<=[.!?;:])\s+/, /(?<=,)\s+/, /\s+/];

/**
 * Corta um texto em pedaços menores que o limite, tentando primeiro os melhores lugares.
 * @param {string} text Texto.
 * @param {number} max Limite de letras.
 * @param {number} level Qual separador tentar (índice de SPEECH_BREAKS).
 * @returns {string[]} Pedaços (um pedaço sem onde cortar pode passar do limite).
 */
function breakText(text, max, level = 0) {
  if (text.length <= max || level >= SPEECH_BREAKS.length) {
    return [text];
  }
  return text.split(SPEECH_BREAKS[level]).filter(Boolean).flatMap((part) => breakText(part, max, level + 1));
}

/**
 * Divide o texto em falas de até MAX_SPEECH_CHARS letras, cortando em fim de frase, vírgula ou espaço,
 * e junta de novo os pedaços vizinhos que couberem numa fala só (menos pausas).
 * @param {string} text Texto já limpo.
 * @param {number} [max] Limite de letras.
 * @returns {string[]} Falas, na ordem.
 */
export function splitForSpeech(text, max = MAX_SPEECH_CHARS) {
  const clean = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (!clean) {
    return [];
  }
  const chunks = [];
  let current = '';
  for (const piece of breakText(clean, max)) {
    if (current && current.length + 1 + piece.length <= max) {
      current = `${current} ${piece}`;
    } else {
      if (current) chunks.push(current);
      current = piece;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

/**
 * Frase que abre o capítulo, como "Gênesis, capítulo 1.".
 * @param {string} bookName Nome do livro.
 * @param {number} chapter Capítulo.
 * @returns {string} Frase falada.
 */
export function chapterAnnouncement(bookName, chapter) {
  return `${bookName}, capítulo ${chapter}.`;
}

/**
 * Fila de falas do capítulo: primeiro o nome do capítulo (verse 0) e depois cada versículo,
 * em uma ou mais falas. Os números dos versículos não são falados.
 * @param {Array<{number: number, text: string}>} verses Versículos do capítulo.
 * @param {string} bookName Nome do livro.
 * @param {number} chapter Capítulo.
 * @returns {Array<{verse: number, text: string}>} Fila.
 */
export function buildListenQueue(verses, bookName, chapter) {
  const queue = [{ verse: 0, text: chapterAnnouncement(bookName, chapter) }];
  for (const verse of Array.isArray(verses) ? verses : []) {
    for (const text of splitForSpeech(spokenVerseText(verse.text))) {
      queue.push({ verse: Number(verse.number), text });
    }
  }
  return queue;
}

/**
 * Primeira fala de um versículo (para começar ou pular até ele).
 * @param {Array<{verse: number}>} queue Fila.
 * @param {number} verse Número do versículo.
 * @returns {number} Posição na fila, ou -1 se o versículo não estiver nela.
 */
export function verseStartIndex(queue, verse) {
  return queue.findIndex((item) => item.verse === Number(verse));
}

/**
 * Para onde vão os botões de versículo anterior e próximo.
 * - Próximo: primeira fala do versículo seguinte (-1 se já está no último).
 * - Anterior: primeira fala do versículo de antes (no primeiro versículo, volta ao nome do capítulo).
 * @param {Array<{verse: number}>} queue Fila.
 * @param {number} index Fala atual.
 * @param {1|-1} direction 1 = próximo; -1 = anterior.
 * @returns {number} Nova posição, ou -1.
 */
export function stepVerse(queue, index, direction) {
  if (!queue.length) {
    return -1;
  }
  const current = queue[Math.min(Math.max(index, 0), queue.length - 1)].verse;
  const start = queue.findIndex((item) => item.verse === current);
  if (direction > 0) {
    return queue.findIndex((item, position) => position > start && item.verse !== current);
  }
  if (start <= 0) {
    return 0;
  }
  return verseStartIndex(queue, queue[start - 1].verse);
}

/**
 * Onde a leitura está, para o player: versículo atual, último versículo e quanto já foi lido.
 * @param {Array<{verse: number}>} queue Fila.
 * @param {number} index Fala atual.
 * @returns {{verse: number, last: number, fraction: number}} verse 0 = ainda no nome do capítulo.
 */
export function listenProgress(queue, index) {
  if (!queue.length) {
    return { verse: 0, last: 0, fraction: 0 };
  }
  const position = Math.min(Math.max(index, 0), queue.length - 1);
  return {
    verse: queue[position].verse,
    last: queue[queue.length - 1].verse,
    fraction: queue.length > 1 ? position / (queue.length - 1) : 1,
  };
}
