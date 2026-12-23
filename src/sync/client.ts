import type { Store, Remote } from '../core/store';
import type { Doc, Ev } from '../core/types';
import {
  PROTOCOL_VERSION, TOKEN_HEADER, type HelloResponse, type PairInfo, type SyncRequest, type SyncResponse,
} from './protocol';

/** Sends a request to one address of a hub. `addr` is "host:port" or "ipc" (desktop app's own hub). */
export type Transport = (addr: string, token: string, path: '/api/hello' | '/api/sync', body?: unknown) => Promise<unknown>;

export class SyncError extends Error {}

async function findAddr(remote: Remote, transport: Transport): Promise<{ addr: string; hello: HelloResponse }> {
  const order = [...new Set([remote.lastAddr, ...remote.addrs].filter(Boolean) as string[])];
  let lastErr: unknown;
  for (const addr of order) {
    try {
      const hello = (await transport(addr, remote.token, '/api/hello')) as HelloResponse;
      if (hello?.app !== 'jezik') throw new SyncError('not a Jezik hub');
      if (hello.hubId !== remote.id) throw new SyncError('different hub at this address');
      return { addr, hello };
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr instanceof Error ? lastErr : new SyncError('unreachable');
}

export async function syncWithRemote(store: Store, remote: Remote, transport: Transport) {
  const { addr } = await findAddr(remote, transport);
  let pulled = 0, pushed = 0;
  for (let round = 0; round < 50; round++) {
    const built = store.meta.lseq;
    const events = store.eventsSince(remote.lastPushed);
    const docs = store.docsSince(remote.lastPushed);
    const req: SyncRequest = {
      protocol: PROTOCOL_VERSION,
      dev: store.meta.deviceId,
      devName: store.meta.deviceName,
      since: remote.lastHubSeq,
      events: events as unknown as SyncRequest['events'],
      docs: docs as SyncRequest['docs'],
    };
    const res = (await transport(addr, remote.token, '/api/sync', req)) as SyncResponse;
    if (!res || res.hubId !== remote.id) throw new SyncError('unexpected response');
    pushed += events.length + docs.length;
    const noLocalWrites = store.meta.lseq === built;
    pulled += await store.addEvents(res.events as unknown as Ev[]);
    pulled += await store.mergeDocs(res.docs as Doc[]);
    remote.lastHubSeq = res.seq;
    // what we just received came from the hub → no need to push it back
    remote.lastPushed = noLocalWrites ? store.meta.lseq : built;
    remote.lastAddr = addr;
    remote.name = res.name;
    if (!res.more) break;
  }
  remote.lastSync = Date.now();
  remote.lastError = undefined;
  return { pulled, pushed };
}

export function remoteFromPair(p: PairInfo): Remote {
  return { id: p.hubId, name: p.name, token: p.token, addrs: p.addrs, lastHubSeq: 0, lastPushed: 0 };
}

/** Try to reach a hub given pairing info; returns its hello (to confirm before saving). */
export async function probePair(p: PairInfo, transport: Transport) {
  return findAddr(remoteFromPair(p), transport);
}

export type SyncState = { running: boolean; lastResult?: string; lastOk?: number; lastError?: string };

export class Syncer {
  state: SyncState = { running: false };
  private listeners = new Set<() => void>();
  private timer?: ReturnType<typeof setInterval>;

  constructor(private store: Store, private transport: Transport) {}

  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  private emit() {
    for (const l of this.listeners) l();
  }

  remotes(): Remote[] {
    return this.store.meta.remotes;
  }

  async syncAll(): Promise<SyncState> {
    if (this.state.running) return this.state;
    this.state = { ...this.state, running: true };
    this.emit();
    let pulled = 0, pushed = 0;
    const errors: string[] = [];
    for (const r of this.remotes()) {
      try {
        const res = await syncWithRemote(this.store, r, this.transport);
        pulled += res.pulled;
        pushed += res.pushed;
      } catch (e) {
        r.lastError = e instanceof Error ? e.message : String(e);
        errors.push(`${r.name}: ${r.lastError}`);
      }
    }
    await this.store.saveMeta({ remotes: this.store.meta.remotes });
    this.state = {
      running: false,
      lastResult: `↓${pulled} ↑${pushed}`,
      lastOk: errors.length < this.remotes().length || !this.remotes().length ? Date.now() : this.state.lastOk,
      lastError: errors.join('; ') || undefined,
    };
    this.emit();
    return this.state;
  }

  start(intervalMs = 60_000) {
    this.stop();
    this.timer = setInterval(() => {
      if (this.remotes().length) void this.syncAll();
    }, intervalMs);
  }
  stop() {
    if (this.timer) clearInterval(this.timer);
  }
}

/** Plain fetch transport (desktop renderer talking to other hubs, dev browser, tests). */
export const fetchTransport: Transport = async (addr, token, path, body) => {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), body ? 20_000 : 3_000);
  try {
    const r = await fetch(`http://${addr}${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { [TOKEN_HEADER]: token, ...(body ? { 'content-type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: ctl.signal,
    });
    if (r.status === 401) throw new SyncError('wrong pairing code');
    if (!r.ok) throw new SyncError(`HTTP ${r.status}`);
    return await r.json();
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw new SyncError('timeout');
    throw e;
  } finally {
    clearTimeout(t);
  }
};
