import { API_BASE } from "./config";
import {
  getCached,
  setCached,
  addPendingWrite,
  getPendingWrites,
  removePendingWrite,
  invalidateCache,
} from "./offlineDb";

export const OFFLINE_QUEUED = "OFFLINE_QUEUED";

function isOnline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine;
}

export async function offlineRequest<T>(
  method: string,
  path: string,
  options: {
    token?: string;
    body?: string;
  } = {}
): Promise<T> {
  const { token, body } = options;
  const fullUrl = path.startsWith("http") ? path : `${API_BASE}${path}`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  if (isOnline()) {
    try {
      const res = await fetch(fullUrl, {
        method,
        headers,
        body: method !== "GET" ? body : undefined,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: res.statusText }));
        const msg = Array.isArray(err.detail)
          ? err.detail[0]?.msg || "Validation error"
          : err.detail;
        throw new Error(msg || "Request failed");
      }

      if (res.status === 204) return undefined as T;

      const data = await res.json();

      if (method === "GET") {
        await setCached(method, path, data);
      } else {
        const segment = path.replace(/^\//, "").split("/")[0];
        await invalidateCache(segment || path);
      }

      return data;
    } catch (err) {
      if (method === "GET") {
        const cached = await getCached<T>(method, path);
        if (cached) return cached;
      }
      throw err;
    }
  }

  if (method === "GET") {
    const cached = await getCached<T>(method, path);
    if (cached) return cached;
    throw new Error("You're offline and this data isn't cached. Try again when connected.");
  }

  await addPendingWrite({
    method,
    path: fullUrl,
    body,
    headers,
  });
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("offline-queued"));
  }
  const err = new Error("Saved offline. Will sync when you're back online.");
  (err as Error & { code?: string }).code = OFFLINE_QUEUED;
  throw err;
}

export async function syncPendingWrites(
  token: string
): Promise<{ synced: number; failed: number }> {
  const pending = await getPendingWrites();
  let synced = 0;
  let failed = 0;

  for (const write of pending) {
    try {
      const res = await fetch(write.path, {
        method: write.method,
        headers: {
          ...write.headers,
          Authorization: `Bearer ${token}`,
        },
        body: write.body,
      });

      if (res.ok) {
        await removePendingWrite(write.id);
        synced++;
      } else {
        failed++;
      }
    } catch {
      failed++;
    }
  }

  if (synced > 0) {
    await invalidateCache("workouts");
    await invalidateCache("exercises");
    await invalidateCache("measurements");
  }

  return { synced, failed };
}

export async function getPendingCount(): Promise<number> {
  const pending = await getPendingWrites();
  return pending.length;
}
