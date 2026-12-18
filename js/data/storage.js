const internalTables = new Map();
const internalTableNames = new WeakMap();
const observedValueProxies = new WeakMap();
const internalSaveTimers = new Map();
let internalDatabasePromise;
let internalPersistenceSuspended = 0;
let internalTablesReady = Promise.resolve();
function createPersistentTable(tableName) {
  const table = new Proxy([], {
    get(target, property, receiver) {
      return observePersistentValue(Reflect.get(target, property, receiver), tableName);
    },
    set(target, property, value, receiver) {
      const result = Reflect.set(target, property, observePersistentValue(value, tableName), receiver);
      if (result && !internalPersistenceSuspended) scheduleInternalTableSave(tableName);
      return result;
    },
    deleteProperty(target, property) {
      const result = Reflect.deleteProperty(target, property);
      if (result && !internalPersistenceSuspended) scheduleInternalTableSave(tableName);
      return result;
    }
  });
  internalTables.set(tableName, table);
  internalTableNames.set(table, tableName);
  return table;
}
function observePersistentValue(value, tableName) {
  if (!value || typeof value !== 'object' || value instanceof Date) return value;
  let proxiesByTable = observedValueProxies.get(value);
  if (!proxiesByTable) {
    proxiesByTable = new Map();
    observedValueProxies.set(value, proxiesByTable);
  }
  if (proxiesByTable.has(tableName)) return proxiesByTable.get(tableName);
  const proxy = new Proxy(value, {
    get(target, property, receiver) {
      return observePersistentValue(Reflect.get(target, property, receiver), tableName);
    },
    set(target, property, nextValue, receiver) {
      const result = Reflect.set(target, property, observePersistentValue(nextValue, tableName), receiver);
      if (result && !internalPersistenceSuspended) scheduleInternalTableSave(tableName);
      return result;
    },
    deleteProperty(target, property) {
      const result = Reflect.deleteProperty(target, property);
      if (result && !internalPersistenceSuspended) scheduleInternalTableSave(tableName);
      return result;
    }
  });
  proxiesByTable.set(tableName, proxy);
  return proxy;
}
function openInternalDatabase() {
  if (!window.indexedDB) return Promise.reject(new Error('IndexedDB no está disponible en este navegador.'));
  if (!internalDatabasePromise) {
    internalDatabasePromise = new Promise((resolve, reject) => {
      let request;
      try {
        request = window.indexedDB.open(INTERNAL_DATABASE_NAME, INTERNAL_DATABASE_VERSION);
      } catch (error) {
        reject(error);
        return;
      }
      request.onupgradeneeded = () => {
        const database = request.result;
        INTERNAL_TABLE_NAMES.forEach((name) => {
          if (!database.objectStoreNames.contains(name)) database.createObjectStore(name, { autoIncrement: true });
        });
        if (!database.objectStoreNames.contains(INTERNAL_METADATA_STORE)) database.createObjectStore(INTERNAL_METADATA_STORE, { keyPath: 'key' });
      };
      request.onsuccess = () => {
        const database = request.result;
        database.onversionchange = () => database.close();
        resolve(database);
      };
      request.onerror = () => reject(request.error || new Error('No se pudo abrir IndexedDB.'));
      request.onblocked = () => showToast('IndexedDB está bloqueado por otra pestaña de esta aplicación.');
    }).catch((error) => {
      internalDatabasePromise = null;
      throw error;
    });
  }
  return internalDatabasePromise;
}
function readInternalStore(database, storeName, key) {
  return new Promise((resolve, reject) => {
    let transaction;
    try {
      transaction = database.transaction(storeName, 'readonly');
      const request = key === undefined ? transaction.objectStore(storeName).getAll() : transaction.objectStore(storeName).get(key);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('No se pudieron leer los datos guardados.'));
      transaction.onabort = () => reject(transaction.error || new Error('La lectura de IndexedDB fue cancelada.'));
    } catch (error) {
      reject(error);
    }
  });
}
function toPlainData(value) {
  return JSON.parse(JSON.stringify(value));
}
function persistInternalTable(tableName, records = internalTables.get(tableName), metadata = null) {
  const timer = internalSaveTimers.get(tableName);
  if (timer) clearTimeout(timer);
  internalSaveTimers.delete(tableName);
  let snapshot;
  try {
    snapshot = toPlainData(records);
  } catch (error) {
    return Promise.reject(error);
  }
  let metadataSnapshot;
  if (metadata) {
    try {
      metadataSnapshot = toPlainData(metadata.value);
    } catch (error) {
      return Promise.reject(error);
    }
  }
  return openInternalDatabase().then((database) => new Promise((resolve, reject) => {
    let transaction;
    try {
      transaction = database.transaction(metadata ? [tableName, INTERNAL_METADATA_STORE] : tableName, 'readwrite');
      const store = transaction.objectStore(tableName);
      store.clear();
      snapshot.forEach((record) => store.add(record));
      if (metadata) transaction.objectStore(INTERNAL_METADATA_STORE).put({ key: metadata.key, value: metadataSnapshot });
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error('No se pudieron guardar los datos en IndexedDB.'));
      transaction.onabort = () => reject(transaction.error || new Error('El guardado en IndexedDB fue cancelado.'));
    } catch (error) {
      reject(error);
    }
  }));
}
function persistInternalMetadata(key, value) {
  let snapshot;
  try {
    snapshot = toPlainData(value);
  } catch (error) {
    return Promise.reject(error);
  }
  return openInternalDatabase().then((database) => new Promise((resolve, reject) => {
    try {
      const transaction = database.transaction(INTERNAL_METADATA_STORE, 'readwrite');
      transaction.objectStore(INTERNAL_METADATA_STORE).put({ key, value: snapshot });
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error('No se pudieron guardar los metadatos en IndexedDB.'));
      transaction.onabort = () => reject(transaction.error || new Error('El guardado de metadatos fue cancelado.'));
    } catch (error) {
      reject(error);
    }
  }));
}
function storageErrorMessage(error) {
  return error?.name === 'QuotaExceededError'
    ? 'IndexedDB está lleno. Libera espacio del navegador y vuelve a intentar guardar.'
    : `No se pudieron guardar los datos en IndexedDB: ${error?.message || 'error de almacenamiento'}`;
}
function scheduleInternalTableSave(tableName) {
  if (!tableName || internalPersistenceSuspended) return;
  const timer = internalSaveTimers.get(tableName);
  if (timer) clearTimeout(timer);
  internalSaveTimers.set(tableName, setTimeout(() => {
    internalSaveTimers.delete(tableName);
    persistInternalTable(tableName).catch((error) => showToast(storageErrorMessage(error)));
  }, 150));
}
