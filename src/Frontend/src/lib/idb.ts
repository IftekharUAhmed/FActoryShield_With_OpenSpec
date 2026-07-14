/**
 * Tiny zero-dependency IndexedDB wrapper for the Reporter offline-drafts
 * feature (REPORTER.md §9 — REP-04 / REP-09).
 *
 * We deliberately avoid pulling in a library like `idb` or `dexie` to keep
 * the bundle slim. The Reporter wizard only needs four operations:
 * open-and-migrate, getAll, put, and delete — each with a Promise-shaped
 * API the rest of the codebase already understands.
 *
 * Schema:
 *   database: `factoryshield_drafts_db`
 *   store:    `drafts` (keyPath: 'id')
 *
 * Each row mirrors `OfflineDraftPayload` from OfflineAwareForm.tsx, with
 * additional metadata (`syncStatus`, `lastErrorAtUtc`) used by the
 * /drafts page to render the sync badge.
 */

export type DraftSyncStatus = 'local' | 'synced' | 'failed';

export interface PersistedDraft {
  /** Stable UUID used as the IndexedDB primary key. */
  id: string;
  /** Free-form step label (e.g. "Step 3 of 8 · Details"). */
  stepLabel: string;
  /** Wizard payload snapshot — opaque to this module. */
  payload: unknown;
  /** Optional preview line ("e.g. Needle injury on sewing machine"). */
  preview?: string;
  /** Current step ordinal — used to render the completeness progress bar. */
  step?: number;
  /** Total step count — denormalised so the bar doesn't need the wizard context. */
  totalSteps?: number;
  /** When the draft was first created (UTC ISO). */
  createdAt: string;
  /** Last time the wizard updated this row (UTC ISO). */
  updatedAt: string;
  /** Sync status against the backend. */
  syncStatus: DraftSyncStatus;
  /** If the last sync attempt failed, the error message captured client-side. */
  lastErrorAtUtc?: string;
  /** Stable idempotency key to re-use when retrying a submit. */
  idempotencyKey?: string;
}

const DB_NAME = 'factoryshield_drafts_db';
const DB_VERSION = 1;
const STORE = 'drafts';

/**
 * Open the IDB database with onupgradeneeded migration. Resolves to the
 * `IDBDatabase` instance. The connection is cached so the wizard's
 * auto-save timer doesn't pay the schema-op cost on every keystroke.
 */
let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB is unavailable in this environment.'));
  }
  if (dbPromise) return dbPromise;
  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IDB.'));
    req.onblocked = () => reject(new Error('IndexedDB upgrade blocked by another tab.'));
  });
  return dbPromise;
}

/**
 * Promise-wrap a single IDBRequest. Centralises the success/error plumbing
 * so individual operations read like plain async functions.
 */
function reqToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB request failed.'));
  });
}

/** Return every persisted draft, newest first. */
export async function getAllDrafts(): Promise<PersistedDraft[]> {
  const db = await openDb();
  const tx = db.transaction(STORE, 'readonly');
  const rows = await reqToPromise(tx.objectStore(STORE).getAll());
  const list = (rows as PersistedDraft[]).slice();
  list.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  return list;
}

/** Insert or replace a draft row. */
export async function putDraft(draft: PersistedDraft): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE, 'readwrite');
  await reqToPromise(tx.objectStore(STORE).put(draft));
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IDB transaction failed.'));
    tx.onabort = () => reject(tx.error ?? new Error('IDB transaction aborted.'));
  });
}

/** Delete a draft by id. */
export async function deleteDraft(id: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE, 'readwrite');
  await reqToPromise(tx.objectStore(STORE).delete(id));
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IDB transaction failed.'));
    tx.onabort = () => reject(tx.error ?? new Error('IDB transaction aborted.'));
  });
}

/** Read a single draft by id; returns undefined when missing. */
export async function getDraft(id: string): Promise<PersistedDraft | undefined> {
  const db = await openDb();
  const tx = db.transaction(STORE, 'readonly');
  const row = await reqToPromise(tx.objectStore(STORE).get(id));
  return row as PersistedDraft | undefined;
}