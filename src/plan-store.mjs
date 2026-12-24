/**
 * Onde o andamento dos planos fica guardado.
 *
 * - IndexedDB (banco "biblia-viva", tabela "estado", chave "planos"): o service worker (sw.js) lê daqui
 *   na hora da notificação, porque ele não enxerga o localStorage. sw.js repete os mesmos nomes; há teste.
 * - localStorage ("biblia-viva:planos-v1"): cópia lida na hora, ao abrir o app, para a tela não esperar o
 *   IndexedDB, e reserva para navegadores sem IndexedDB (aba anônima antiga). Sem IndexedDB, a
 *   notificação só não sabe do plano e mostra o versículo do dia.
 *
 * As duas são gravadas juntas, cada uma com "updatedAt"; ao abrir, vale a mais nova (newestPlanState).
 */

/** Nome do banco (o mesmo em sw.js). */
export const PLAN_DB_NAME = 'biblia-viva';
/** Versão do banco: subir só junto com uma mudança de tabelas (e repetir em sw.js). */
export const PLAN_DB_VERSION = 1;
/** Tabela de chave e valor. */
export const PLAN_DB_STORE = 'estado';
/** Chave do estado dos planos. */
export const PLAN_STATE_KEY = 'planos';
/** Cópia no localStorage. */
export const PLAN_STORAGE_KEY = 'biblia-viva:planos-v1';
/** Tempo máximo esperando o IndexedDB (um navegador travado não pode segurar a tela). */
const DB_TIMEOUT_MS = 3000;

/**
 * Abre o banco, criando a tabela na primeira vez.
 * @param {IDBFactory|undefined} indexedDBImpl IndexedDB do navegador (trocável nos testes).
 * @returns {Promise<IDBDatabase|null>} Banco, ou null se não der.
 */
export function openPlanDb(indexedDBImpl = globalThis.indexedDB) {
  return new Promise((resolve) => {
    if (!indexedDBImpl || typeof indexedDBImpl.open !== 'function') {
      resolve(null);
      return;
    }
    let settled = false;
    const finish = (value) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve(value);
      }
    };
    const timer = setTimeout(() => finish(null), DB_TIMEOUT_MS);
    let request;
    try {
      request = indexedDBImpl.open(PLAN_DB_NAME, PLAN_DB_VERSION);
    } catch {
      finish(null);
      return;
    }
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(PLAN_DB_STORE)) db.createObjectStore(PLAN_DB_STORE);
    };
    request.onsuccess = () => {
      const db = request.result;
      // Outra aba pediu versão nova: fecha para não travar a troca.
      db.onversionchange = () => db.close();
      if (settled) db.close();
      finish(db);
    };
    request.onerror = () => finish(null);
    request.onblocked = () => finish(null);
  });
}

/**
 * Lê ou grava uma chave numa transação.
 * @param {IDBDatabase} db Banco.
 * @param {'readonly'|'readwrite'} mode Modo.
 * @param {(store: IDBObjectStore) => IDBRequest} action O que fazer.
 * @returns {Promise<unknown>} Resultado do pedido.
 */
function runTransaction(db, mode, action) {
  return new Promise((resolve, reject) => {
    let result;
    let transaction;
    try {
      transaction = db.transaction(PLAN_DB_STORE, mode);
      const request = action(transaction.objectStore(PLAN_DB_STORE));
      request.onsuccess = () => {
        result = request.result;
      };
    } catch (error) {
      reject(error);
      return;
    }
    transaction.oncomplete = () => resolve(result);
    transaction.onerror = () => reject(transaction.error ?? new Error('Falha no IndexedDB.'));
    transaction.onabort = () => reject(transaction.error ?? new Error('Gravação cancelada no IndexedDB.'));
  });
}

/**
 * Lê a cópia do localStorage (na hora, sem esperar).
 * @param {Storage|undefined} storage localStorage.
 * @returns {object|null} Estado guardado, sem conferir (normalizePlanState confere).
 */
export function readPlanMirror(storage = globalThis.localStorage) {
  try {
    const value = JSON.parse(storage?.getItem(PLAN_STORAGE_KEY) ?? 'null');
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
export async function readPlanDb({ indexedDBImpl = globalThis.indexedDB } = {}) {
  const db = await openPlanDb(indexedDBImpl);
  if (!db) return null;
  try {
    const value = await runTransaction(db, 'readonly', (store) => store.get(PLAN_STATE_KEY));
    return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  } finally {
    db.close();
  }
}

/**
 * Grava o estado nos dois lugares. Uma falha em um não impede o outro.
 * @param {object} state Estado (normalizado), já com updatedAt.
 * @param {{indexedDBImpl?: IDBFactory, storage?: Storage}} [options] Dependências.
 * @returns {Promise<{db: boolean, storage: boolean}>} Onde gravou.
 */
export async function writePlanState(state, { indexedDBImpl = globalThis.indexedDB, storage = globalThis.localStorage } = {}) {
  const saved = { db: false, storage: false };
  try {
    storage?.setItem(PLAN_STORAGE_KEY, JSON.stringify(state));
    saved.storage = Boolean(storage);
  } catch {
    // Armazenamento cheio ou bloqueado: fica só no IndexedDB.
  }
  const db = await openPlanDb(indexedDBImpl);
  if (db) {
    try {
      // Cópia simples (sem protótipos), como o IndexedDB guarda.
      await runTransaction(db, 'readwrite', (store) => store.put(JSON.parse(JSON.stringify(state)), PLAN_STATE_KEY));
      saved.db = true;
    } catch {
      // Sem IndexedDB: a notificação mostra o versículo do dia.
    } finally {
      db.close();
    }
  }
  return saved;
}

/**
 * Lê outra chave do mesmo banco (o grupo de leitura usa a chave "grupo").
 * @param {string} key Chave.
 * @param {{indexedDBImpl?: IDBFactory}} [options] Dependências.
 * @returns {Promise<object|null>} Valor guardado ou null.
 */
export async function readDbKey(key, { indexedDBImpl = globalThis.indexedDB } = {}) {
  const db = await openPlanDb(indexedDBImpl);
  if (!db) return null;
  try {
    const value = await runTransaction(db, 'readonly', (store) => store.get(key));
    return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  } finally {
    db.close();
  }
}

/**
 * Lê e grava uma chave na mesma transação: nenhuma outra aba consegue gravar no meio, então duas
 * mudanças ao mesmo tempo não se apagam (os estudos guardados usam assim).
 * @param {string} key Chave.
 * @param {(current: unknown) => object} change Recebe o valor atual (undefined se não há) e devolve o novo.
 * @param {{indexedDBImpl?: IDBFactory}} [options] Dependências.
 * @returns {Promise<boolean>} true se gravou.
 */
export async function updateDbKey(key, change, { indexedDBImpl = globalThis.indexedDB } = {}) {
  const db = await openPlanDb(indexedDBImpl);
  if (!db) return false;
  try {
    return await new Promise((resolve) => {
      const transaction = db.transaction(PLAN_DB_STORE, 'readwrite');
      const store = transaction.objectStore(PLAN_DB_STORE);
      let written = false;
      transaction.oncomplete = () => resolve(written);
      transaction.onerror = () => resolve(false);
      // Sem espaço no aparelho, o navegador cancela a transação: nada muda.
      transaction.onabort = () => resolve(false);
      const request = store.get(key);
      request.onsuccess = () => {
        try {
          store.put(JSON.parse(JSON.stringify(change(request.result))), key);
          written = true;
        } catch (error) {
          console.warn('[dados] Não foi possível atualizar o que está guardado.', error);
          resolve(false);
        }
      };
    });
  } catch {
    return false;
  } finally {
    db.close();
  }
}

/**
 * Grava (ou apaga, com value null) outra chave do mesmo banco.
 * @param {string} key Chave.
 * @param {object|null} value Valor (cópia simples) ou null para apagar.
 * @param {{indexedDBImpl?: IDBFactory, structured?: boolean}} [options] Dependências; structured: grava
 *   o objeto como está (o IndexedDB copia sozinho), para guardar uma CryptoKey que não pode sair do
 *   navegador (a cópia na nuvem guarda o cadeado assim). Sem ele, grava uma cópia JSON.
 * @returns {Promise<boolean>} true se gravou.
 */
export async function writeDbKey(key, value, { indexedDBImpl = globalThis.indexedDB, structured = false } = {}) {
  const db = await openPlanDb(indexedDBImpl);
  if (!db) return false;
  try {
    const stored = structured ? value : JSON.parse(JSON.stringify(value));
    await runTransaction(db, 'readwrite', (store) => (value === null ? store.delete(key) : store.put(stored, key)));
    return true;
  } catch {
    return false;
  } finally {
    db.close();
  }
}
