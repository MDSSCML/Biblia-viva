// IndexedDB falso para os testes dos planos (app e sw.js).
/** IndexedDB falso, só com o que o app e o sw.js usam (open, transaction, get, put, delete). */
export function fakeIndexedDB() {
  const stores = new Map();
  let version = 0;
  const makeDb = () => ({
    objectStoreNames: { contains: (name) => stores.has(name) },
    createObjectStore: (name) => stores.set(name, new Map()),
    close() {},
    transaction(name) {
      const map = stores.get(name);
      if (!map) throw new Error('NotFoundError');
      const transaction = {};
      const respond = (request, run) => {
        queueMicrotask(() => {
          request.result = run();
          request.onsuccess?.();
          queueMicrotask(() => transaction.oncomplete?.());
        });
        return request;
      };
      transaction.objectStore = () => ({
        get: (key) => respond({}, () => (map.has(key) ? structuredClone(map.get(key)) : undefined)),
        put: (value, key) => respond({}, () => { map.set(key, structuredClone(value)); return key; }),
        delete: (key) => respond({}, () => { map.delete(key); }),
      });
      return transaction;
    },
  });
  return {
    stores,
    open(name, wanted) {
      const request = {};
      queueMicrotask(() => {
        request.result = makeDb();
        if (wanted > version) {
          version = wanted;
          request.onupgradeneeded?.();
        }
        request.onsuccess?.();
      });
      return request;
    },
  };
}
