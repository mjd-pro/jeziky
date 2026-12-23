import {
  CODE_ALPHABET, PROTOCOL_VERSION, type HelloResponse, type SyncRequest, type SyncResponse, type WireDoc, type WireEv,
} from './protocol';

/**
 * The hub keeps the union of everything every paired device has pushed.
 * Pure logic — persistence and HTTP live in electron/hubServer.ts.
 */
export interface HubData {
  hubId: string;
  name: string;
  token: string;
  seq: number;
  events: { ev: WireEv; seq: number }[];
  docs: Record<string, { doc: WireDoc; seq: number }>;
  devices: Record<string, { name?: string; lastSeen: number; addr?: string }>;
}

const PAGE = 2000;

function rand(n: number, alphabet = CODE_ALPHABET) {
  const b = new Uint8Array(n);
  globalThis.crypto.getRandomValues(b);
  return [...b].map((x) => alphabet[x % alphabet.length]).join('');
}

export function newHubData(name: string): HubData {
  return { hubId: rand(12, 'abcdefghijkmnpqrstuvwxyz23456789'), name, token: rand(8), seq: 0, events: [], docs: {}, devices: {} };
}

function docWins(a: WireDoc, b?: WireDoc) {
  return !b || a.at > b.at || (a.at === b.at && a.dev > b.dev);
}

export class HubCore {
  private ids = new Set<string>();
  onChange?: () => void;

  constructor(public data: HubData) {
    for (const e of data.events) this.ids.add(e.ev.id);
  }

  checkToken(t: string | undefined | null) {
    return !!t && t.toUpperCase().replace(/[^A-Z0-9]/g, '') === this.data.token;
  }

  regenerateToken() {
    this.data.token = rand(8);
    this.onChange?.();
    return this.data.token;
  }

  hello(): HelloResponse {
    return { app: 'jezik', protocol: PROTOCOL_VERSION, hubId: this.data.hubId, name: this.data.name, seq: this.data.seq };
  }

  sync(req: SyncRequest, addr?: string): SyncResponse {
    const d = this.data;
    let changed = false;
    const pushed = new Set<string>();
    for (const ev of req.events ?? []) {
      if (!ev || typeof ev.id !== 'string') continue;
      pushed.add(ev.id);
      if (this.ids.has(ev.id)) continue;
      this.ids.add(ev.id);
      d.events.push({ ev, seq: ++d.seq });
      changed = true;
    }
    const pushedDocs = new Set<string>();
    for (const doc of req.docs ?? []) {
      if (!doc || typeof doc.key !== 'string') continue;
      pushedDocs.add(doc.key + '@' + doc.at + doc.dev);
      if (!docWins(doc, d.docs[doc.key]?.doc)) continue;
      d.docs[doc.key] = { doc, seq: ++d.seq };
      changed = true;
    }
    if (req.dev) {
      d.devices[req.dev] = { name: req.devName ?? d.devices[req.dev]?.name, lastSeen: Date.now(), addr };
      changed = true;
    }
    if (changed) this.onChange?.();

    // answer with everything newer than `since` that the client did not just send us
    let since = Number(req.since) || 0;
    if (since > d.seq) since = 0; // hub data was reset/restored → resend everything
    const outEv: WireEv[] = [];
    let lastSeq = since;
    let more = false;
    // events are stored in seq order → binary search start
    let lo = 0, hi = d.events.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (d.events[mid].seq <= since) lo = mid + 1;
      else hi = mid;
    }
    for (let i = lo; i < d.events.length; i++) {
      const e = d.events[i];
      if (outEv.length >= PAGE) {
        more = true;
        break;
      }
      lastSeq = e.seq;
      if (!pushed.has(e.ev.id)) outEv.push(e.ev);
    }
    const outDocs: WireDoc[] = [];
    for (const { doc, seq } of Object.values(d.docs)) {
      if (seq > since && (more ? seq <= lastSeq : true) && !pushedDocs.has(doc.key + '@' + doc.at + doc.dev)) outDocs.push(doc);
    }
    const seq = more ? lastSeq : d.seq;
    return { protocol: PROTOCOL_VERSION, hubId: d.hubId, name: d.name, seq, events: outEv, docs: outDocs, more };
  }

  stats() {
    return {
      events: this.data.events.length,
      docs: Object.keys(this.data.docs).length,
      devices: Object.entries(this.data.devices).map(([id, v]) => ({ id, ...v })),
    };
  }
}
