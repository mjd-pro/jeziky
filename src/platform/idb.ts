import type { Backend, Meta, StoredDoc, StoredEv } from '../core/store';

const DB = 'jezik';
const VERSION = 1;

function req<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((res, rej) => {
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((res, rej) => {
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
    tx.onabort = () => rej(tx.error);
  });
}

export class IdbBackend implements Backend {
  private db!: IDBDatabase;

  async open() {
    const r = indexedDB.open(DB, VERSION);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains('events')) db.createObjectStore('events', { keyPath: 'ev.id' });
      if (!db.objectStoreNames.contains('docs')) db.createObjectStore('docs', { keyPath: 'doc.key' });
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta');
    };
    this.db = await req(r);
    // ask the browser not to evict our data
    try {
      await navigator.storage?.persist?.();
    } catch {
      /* ignore */
    }
    return this;
  }

  async load() {
    const tx = this.db.transaction(['events', 'docs', 'meta'], 'readonly');
    const [events, docs, meta] = await Promise.all([
      req(tx.objectStore('events').getAll() as IDBRequest<StoredEv[]>),
      req(tx.objectStore('docs').getAll() as IDBRequest<StoredDoc[]>),
      req(tx.objectStore('meta').get('meta') as IDBRequest<Meta | undefined>),
    ]);
    return { events, docs, meta: meta ?? null };
  }

  private async putMany(store: string, rows: unknown[]) {
    const tx = this.db.transaction(store, 'readwrite');
    const os = tx.objectStore(store);
    for (const r of rows) os.put(r);
    await txDone(tx);
  }

  putEvents(e: StoredEv[]) {
    return this.putMany('events', e);
  }
  putDocs(d: StoredDoc[]) {
    return this.putMany('docs', d);
  }
  async putMeta(m: Meta) {
    const tx = this.db.transaction('meta', 'readwrite');
    tx.objectStore('meta').put(structuredClone(m), 'meta');
    await txDone(tx);
  }
  async clear() {
    const tx = this.db.transaction(['events', 'docs', 'meta'], 'readwrite');
    for (const s of ['events', 'docs', 'meta']) tx.objectStore(s).clear();
    await txDone(tx);
  }
}
