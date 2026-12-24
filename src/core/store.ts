import type { Course, Doc, Ev, Person } from './types';
import type { Tool } from './tools';
import { uid } from './util';

/**
 * Local replica of all synced data.
 *  - events: append-only, identified by id → merging is a set union (order-independent).
 *  - docs:   last-writer-wins by (at, dev).
 * Every record gets a local sequence number (lseq) when it enters this replica; sync uses it
 * to know what still has to be pushed to each remote hub.
 */
/** An event before id/ts/dev are assigned (distributes over the Ev union). */
export type NewEv = Ev extends infer E ? (E extends Ev ? Omit<E, 'id' | 'ts' | 'dev'> & { ts?: number } : never) : never;

export interface StoredEv { ev: Ev; lseq: number }
export interface StoredDoc { doc: Doc; lseq: number }

export interface Remote {
  id: string; // hub id
  name: string;
  token: string;
  addrs: string[]; // "host:port"
  lastHubSeq: number;
  lastPushed: number; // local lseq already pushed
  lastSync?: number;
  lastError?: string;
  lastAddr?: string;
}

export interface Meta {
  deviceId: string;
  deviceName: string;
  lseq: number;
  remotes: Remote[];
  theme?: 'auto' | 'light' | 'dark';
  /** colour scheme, per device (src/core/schemes.ts) */
  scheme?: string;
  /** right/wrong answer sounds, per device; missing = on */
  sounds?: boolean;
  lastPerson?: string;
  lastCourse?: string;
  /** chosen Look-up tool per language (device setting) */
  lookup?: Record<string, string>;
  /** tool hosts the person has already been told about (first-use notice) */
  toolsOk?: string[];
  /** speech to text (B-001): undefined = not asked yet on this device, then the person's answer */
  speechOk?: boolean;
}

export interface Backend {
  load(): Promise<{ events: StoredEv[]; docs: StoredDoc[]; meta: Meta | null }>;
  putEvents(evs: StoredEv[]): Promise<void>;
  putDocs(docs: StoredDoc[]): Promise<void>;
  putMeta(meta: Meta): Promise<void>;
  clear?(): Promise<void>;
}

export function docWins(a: Doc, b: Doc | undefined): boolean {
  if (!b) return true;
  return a.at > b.at || (a.at === b.at && a.dev > b.dev);
}

export class Store {
  events = new Map<string, StoredEv>();
  docs = new Map<string, StoredDoc>();
  meta!: Meta;
  private listeners = new Set<() => void>();
  version = 0;

  constructor(private backend: Backend) {}

  async init(defaultDeviceName = 'device') {
    const { events, docs, meta } = await this.backend.load();
    for (const e of events) this.events.set(e.ev.id, e);
    for (const d of docs) this.docs.set(d.doc.key, d);
    this.meta = meta ?? { deviceId: uid(12), deviceName: defaultDeviceName, lseq: 0, remotes: [] };
    if (!meta) await this.backend.putMeta(this.meta);
    return this;
  }

  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  private emit() {
    this.version++;
    for (const l of this.listeners) l();
  }

  // ---------- writes ----------
  /** Add events (local or from a remote). Returns how many were new. */
  async addEvents(evs: Ev[]): Promise<number> {
    const fresh: StoredEv[] = [];
    for (const ev of evs) {
      if (this.events.has(ev.id)) continue;
      const s = { ev, lseq: ++this.meta.lseq };
      this.events.set(ev.id, s);
      fresh.push(s);
    }
    if (fresh.length) {
      await this.backend.putEvents(fresh);
      await this.backend.putMeta(this.meta);
      this.emit();
    }
    return fresh.length;
  }

  async mergeDocs(docs: Doc[]): Promise<number> {
    const changed: StoredDoc[] = [];
    for (const d of docs) {
      const cur = this.docs.get(d.key);
      if (!docWins(d, cur?.doc)) continue;
      const s = { doc: d, lseq: ++this.meta.lseq };
      this.docs.set(d.key, s);
      changed.push(s);
    }
    if (changed.length) {
      await this.backend.putDocs(changed);
      await this.backend.putMeta(this.meta);
      this.emit();
    }
    return changed.length;
  }

  newEvent(partial: NewEv): Ev {
    return { id: uid(), ts: Date.now(), dev: this.meta.deviceId, ...partial } as Ev;
  }

  async record(partial: NewEv): Promise<Ev> {
    const ev = this.newEvent(partial);
    await this.addEvents([ev]);
    return ev;
  }

  async putDoc<T>(key: string, v: T, del = false) {
    const prev = this.docs.get(key)?.doc;
    const at = Math.max(Date.now(), (prev?.at ?? 0) + 1);
    await this.mergeDocs([{ key, v, at, dev: this.meta.deviceId, ...(del ? { del: true } : {}) }]);
  }

  async saveMeta(patch: Partial<Meta>) {
    Object.assign(this.meta, patch);
    await this.backend.putMeta(this.meta);
    this.emit();
  }

  // ---------- sync helpers ----------
  eventsSince(lseq: number): Ev[] {
    const out: Ev[] = [];
    for (const s of this.events.values()) if (s.lseq > lseq) out.push(s.ev);
    return out;
  }
  docsSince(lseq: number): Doc[] {
    const out: Doc[] = [];
    for (const s of this.docs.values()) if (s.lseq > lseq) out.push(s.doc);
    return out;
  }

  // ---------- reads ----------
  persons(): Person[] {
    const out: Person[] = [];
    for (const { doc } of this.docs.values())
      if (doc.key.startsWith('person:') && !doc.del) out.push(doc.v as Person);
    return out.sort((a, b) => a.name.localeCompare(b.name));
  }
  courses(personId?: string): Course[] {
    const out: Course[] = [];
    for (const { doc } of this.docs.values())
      if (doc.key.startsWith('course:') && !doc.del) {
        const c = doc.v as Course;
        if (!personId || c.person === personId) out.push(c);
      }
    return out.sort((a, b) => a.created - b.created);
  }
  /** A person's own reference tools (docs tool:<id>). */
  tools(personId: string): Tool[] {
    const out: Tool[] = [];
    for (const { doc } of this.docs.values())
      if (doc.key.startsWith('tool:') && !doc.del && (doc.v as Tool).person === personId) out.push(doc.v as Tool);
    return out.sort((a, b) => a.name.localeCompare(b.name));
  }
  courseEvents(courseId: string): Ev[] {
    const out: Ev[] = [];
    for (const { ev } of this.events.values()) if (ev.course === courseId) out.push(ev);
    return out.sort((a, b) => a.ts - b.ts || (a.id < b.id ? -1 : 1));
  }

  /** Full export for backups. */
  exportAll() {
    return {
      app: 'jezik',
      format: 1,
      exported: Date.now(),
      events: [...this.events.values()].map((s) => s.ev),
      docs: [...this.docs.values()].map((s) => s.doc),
    };
  }
  async importAll(data: { events: Ev[]; docs: Doc[] }) {
    const a = await this.addEvents(data.events ?? []);
    const b = await this.mergeDocs(data.docs ?? []);
    return a + b;
  }
}

export class MemoryBackend implements Backend {
  events: StoredEv[] = [];
  docs: StoredDoc[] = [];
  meta: Meta | null = null;
  async load() {
    return { events: this.events.slice(), docs: this.docs.slice(), meta: this.meta };
  }
  async putEvents(e: StoredEv[]) {
    this.events.push(...e);
  }
  async putDocs(d: StoredDoc[]) {
    this.docs.push(...d);
  }
  async putMeta(m: Meta) {
    this.meta = structuredClone(m);
  }
}
