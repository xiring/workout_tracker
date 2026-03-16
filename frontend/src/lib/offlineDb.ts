const DB_NAME = "workout-offline";
const DB_VERSION = 1;
const CACHE_STORE = "api_cache";
const PENDING_STORE = "pending_writes";

export type CachedResponse = {
  data: unknown;
  timestamp: number;
  etag?: string;
};

export type PendingWrite = {
  id: string;
  method: string;
  path: string;
  body?: string;
  headers?: Record<string, string>;
  createdAt: number;
};

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
    req.onupgradeneeded = (e) => {
      const db = (e.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(CACHE_STORE)) {
        const cache = db.createObjectStore(CACHE_STORE, { keyPath: "key" });
        cache.createIndex("timestamp", "timestamp", { unique: false });
      }
      if (!db.objectStoreNames.contains(PENDING_STORE)) {
        db.createObjectStore(PENDING_STORE, { keyPath: "id" });
      }
    };
  });
  return dbPromise;
}

function cacheKey(method: string, path: string): string {
  return `${method}:${path}`;
}

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

export async function getCached<T>(method: string, path: string): Promise<T | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const key = cacheKey(method, path);
    const tx = db.transaction(CACHE_STORE, "readonly");
    const req = tx.objectStore(CACHE_STORE).get(key);
    req.onsuccess = () => {
      const row = req.result as { key: string; data: unknown; timestamp: number } | undefined;
      if (!row) {
        resolve(null);
        return;
      }
      const age = Date.now() - row.timestamp;
      if (age > CACHE_TTL_MS) {
        resolve(null);
        return;
      }
      resolve(row.data as T);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function setCached(
  method: string,
  path: string,
  data: unknown
): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const key = cacheKey(method, path);
    const tx = db.transaction(CACHE_STORE, "readwrite");
    tx.objectStore(CACHE_STORE).put({ key, data, timestamp: Date.now() });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function invalidateCache(pathPrefix: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(CACHE_STORE, "readwrite");
    const store = tx.objectStore(CACHE_STORE);
    const req = store.openCursor();

    req.onsuccess = () => {
      const cursor = req.result;
      if (cursor) {
        const key = cursor.key as string;
        if (key.includes(pathPrefix)) {
          cursor.delete();
        }
        cursor.continue();
      } else {
        resolve();
      }
    };
    req.onerror = () => reject(req.error);
  });
}

export async function addPendingWrite(write: Omit<PendingWrite, "id" | "createdAt">): Promise<string> {
  const db = await openDb();
  const id = `pw_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  const record: PendingWrite = { ...write, id, createdAt: Date.now() };
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PENDING_STORE, "readwrite");
    tx.objectStore(PENDING_STORE).add(record);
    tx.oncomplete = () => resolve(id);
    tx.onerror = () => reject(tx.error);
  });
}

export async function getPendingWrites(): Promise<PendingWrite[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PENDING_STORE, "readonly");
    const req = tx.objectStore(PENDING_STORE).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

export async function removePendingWrite(id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PENDING_STORE, "readwrite");
    tx.objectStore(PENDING_STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearAllCache(): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([CACHE_STORE, PENDING_STORE], "readwrite");
    tx.objectStore(CACHE_STORE).clear();
    tx.objectStore(PENDING_STORE).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
