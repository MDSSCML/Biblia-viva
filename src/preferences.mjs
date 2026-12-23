// Preferências do aparelho que vão no backup e na troca de aparelho: tema, tamanho do texto,
// modo simples, modo de leitura (texto/conversa), a voz do "Ouvir capítulo", a versão da Bíblia e a
// chave das palavras difíceis.
// Módulo puro: recebe o armazenamento (localStorage ou um falso nos testes).
//
// O que NÃO vai: a inscrição da notificação (cada aparelho precisa ligar a sua; só o horário vai,
// para o app lembrar a pessoa), o consentimento da IA (cada aparelho pergunta de novo) e avisos
// já vistos (instalar, dicas).
import { VERSION_STORAGE_KEY, isKnownVersion } from './bible-versions.mjs';
import { GLOSSARY_STORAGE_KEY, glossaryValue, resolveGlossaryEnabled } from './glossary.mjs';
import { READING_MODE_STORAGE_KEY, READING_MODES } from './conversation.mjs';
import { LISTEN_STORAGE_KEY, normalizeListenSettings } from './listen.mjs';
import { NOTIFY_STORAGE_KEY, normalizeNotifyTime, parseNotifySettings } from './notify.mjs';
import { SIMPLE_MODE_STORAGE_KEY, resolveSimpleMode, simpleModeValue } from './simple-mode.mjs';
import { TEXT_SIZE_STORAGE_KEY, TEXT_SIZES } from './text-size.mjs';
import { THEME_STORAGE_KEY } from './theme.mjs';

/** Temas que a pessoa pode ter escolhido (sem escolha, o app segue o celular). */
const THEMES = Object.freeze(['light', 'dark']);

/**
 * Lê um valor do armazenamento sem quebrar (navegador bloqueado vira "sem valor").
 * @param {{getItem: Function}} storage Armazenamento.
 * @param {string} key Chave.
 * @returns {string|null} Valor.
 */
function read(storage, key) {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * Junta as preferências guardadas neste aparelho (só as que a pessoa mudou).
 * @param {{getItem: Function}} storage Armazenamento.
 * @returns {{theme?: string, textSize?: number, simpleMode?: boolean, readingMode?: string, listen?: object, notifyTime?: string, version?: string, glossary?: boolean}} Preferências.
 */
export function collectPreferences(storage) {
  const raw = {
    theme: read(storage, THEME_STORAGE_KEY),
    textSize: read(storage, TEXT_SIZE_STORAGE_KEY),
    simpleMode: read(storage, SIMPLE_MODE_STORAGE_KEY),
    readingMode: read(storage, READING_MODE_STORAGE_KEY),
    version: read(storage, VERSION_STORAGE_KEY),
    glossary: read(storage, GLOSSARY_STORAGE_KEY),
  };
  const preferences = normalizePreferences({
    theme: raw.theme,
    textSize: raw.textSize === null ? undefined : Number(raw.textSize),
    simpleMode: raw.simpleMode === null ? undefined : resolveSimpleMode(raw.simpleMode),
    readingMode: raw.readingMode,
    version: raw.version,
    glossary: raw.glossary === null ? undefined : resolveGlossaryEnabled(raw.glossary),
  });
  const listen = read(storage, LISTEN_STORAGE_KEY);
  if (listen) {
    try {
      preferences.listen = normalizeListenSettings(JSON.parse(listen));
    } catch {
      // Configuração estragada: fica de fora.
    }
  }
  const notify = read(storage, NOTIFY_STORAGE_KEY);
  if (notify) {
    try {
      const settings = parseNotifySettings(JSON.parse(notify));
      if (settings.enabled) preferences.notifyTime = settings.time;
    } catch {
      // Configuração estragada: fica de fora.
    }
  }
  return preferences;
}

/**
 * Confere preferências vindas de um backup ou de outro aparelho: valor inválido é descartado
 * (preferência é coisa pequena; não vale recusar o backup inteiro por ela).
 * @param {unknown} raw Preferências.
 * @returns {{theme?: string, textSize?: number, simpleMode?: boolean, readingMode?: string, listen?: object, notifyTime?: string, version?: string, glossary?: boolean}} Preferências válidas.
 */
export function normalizePreferences(raw) {
  const preferences = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return preferences;
  if (THEMES.includes(raw.theme)) preferences.theme = raw.theme;
  if (TEXT_SIZES.some((size) => size.value === raw.textSize)) preferences.textSize = raw.textSize;
  if (typeof raw.simpleMode === 'boolean') preferences.simpleMode = raw.simpleMode;
  if (READING_MODES.includes(raw.readingMode)) preferences.readingMode = raw.readingMode;
  // Versão da Bíblia: só uma do catálogo (a BPM também vai, para o aparelho novo voltar a ela).
  if (isKnownVersion(raw.version)) preferences.version = raw.version;
  // Palavras difíceis sublinhadas (ligadas ou desligadas).
  if (typeof raw.glossary === 'boolean') preferences.glossary = raw.glossary;
  if (raw.listen && typeof raw.listen === 'object' && !Array.isArray(raw.listen)) preferences.listen = normalizeListenSettings(raw.listen);
  const time = normalizeNotifyTime(raw.notifyTime);
  if (time) preferences.notifyTime = time;
  return preferences;
}

/**
 * Grava as preferências neste aparelho (as que vieram; as outras ficam como estão).
 * O horário da notificação não é gravado: a notificação precisa ser ligada no aparelho novo.
 * @param {{setItem: Function}} storage Armazenamento.
 * @param {unknown} raw Preferências (conferidas aqui).
 * @returns {string[]} Nomes das preferências gravadas.
 */
export function applyPreferences(storage, raw) {
  const preferences = normalizePreferences(raw);
  const written = [];
  const write = (name, key, value) => {
    storage.setItem(key, value);
    written.push(name);
  };
  if (preferences.theme) write('theme', THEME_STORAGE_KEY, preferences.theme);
  if (preferences.textSize) write('textSize', TEXT_SIZE_STORAGE_KEY, String(preferences.textSize));
  if (preferences.simpleMode !== undefined) write('simpleMode', SIMPLE_MODE_STORAGE_KEY, simpleModeValue(preferences.simpleMode));
  if (preferences.readingMode) write('readingMode', READING_MODE_STORAGE_KEY, preferences.readingMode);
  if (preferences.listen) write('listen', LISTEN_STORAGE_KEY, JSON.stringify(preferences.listen));
  if (preferences.version) write('version', VERSION_STORAGE_KEY, preferences.version);
  if (preferences.glossary !== undefined) write('glossary', GLOSSARY_STORAGE_KEY, glossaryValue(preferences.glossary));
  return written;
}
