// Onde o grupo de leitura fica guardado no aparelho (igual aos planos):
// - IndexedDB (banco "biblia-viva", tabela "estado", chave "grupo"): o service worker lê daqui para
//   pôr o resumo do grupo na notificação, porque ele não enxerga o localStorage;
// - localStorage ("biblia-viva:grupo-v1"): cópia lida na hora, ao abrir o app.
// Ao abrir, vale a mais nova (updatedAt). Sair do grupo apaga as duas.

import { readDbKey, writeDbKey } from './plan-store.mjs';
import { GROUP_STATE_KEY, GROUP_STORAGE_KEY } from './group.mjs';

/**
 * Lê a cópia do localStorage (na hora, sem esperar).
 * @param {Storage|undefined} storage localStorage.
 * @returns {object|null} Estado guardado, sem conferir (normalizeGroupState confere).
 */
export function readGroupMirror(storage = globalThis.localStorage) {
  try {
    const value = JSON.parse(storage?.getItem(GROUP_STORAGE_KEY) ?? 'null');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

/**
 * Lê o estado do IndexedDB.
 * @param {{indexedDBImpl?: IDBFactory}} [options] Dependências.
 * @returns {Promise<object|null>} Estado guardado ou null.
 */
export function readGroupDb(options = {}) {
  return readDbKey(GROUP_STATE_KEY, options);
}

/**
 * O mais novo entre as duas cópias (pelo updatedAt).
 * @param {object|null} fromDb Cópia do IndexedDB.
 * @param {object|null} fromStorage Cópia do localStorage.
 * @returns {object|null} Mais nova.
 */
export function newestGroupState(fromDb, fromStorage) {
  if (!fromDb) return fromStorage;
  if (!fromStorage) return fromDb;
  return String(fromStorage.updatedAt ?? '') > String(fromDb.updatedAt ?? '') ? fromStorage : fromDb;
}

/**
 * Grava nos dois lugares (ou apaga dos dois, com state null). Uma falha em um não impede o outro.
 * @param {object|null} state Estado (normalizado, com updatedAt) ou null para apagar.
 * @param {{indexedDBImpl?: IDBFactory, storage?: Storage}} [options] Dependências.
 * @returns {Promise<{db: boolean, storage: boolean}>} Onde gravou.
 */
export async function writeGroupState(state, { indexedDBImpl = globalThis.indexedDB, storage = globalThis.localStorage } = {}) {
  const saved = { db: false, storage: false };
  try {
    if (state === null) storage?.removeItem(GROUP_STORAGE_KEY);
    else storage?.setItem(GROUP_STORAGE_KEY, JSON.stringify(state));
    saved.storage = Boolean(storage);
  } catch {
    // Armazenamento cheio ou bloqueado: fica só no IndexedDB.
  }
  saved.db = await writeDbKey(GROUP_STATE_KEY, state, { indexedDBImpl });
  return saved;
}
