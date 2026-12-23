// Wire protocol shared by the app (client) and the hub (desktop app / headless hub).
// Kept free of DOM and Node imports so both sides can use it.

export const PROTOCOL_VERSION = 1;
export const DEFAULT_PORT = 47821;
export const TOKEN_HEADER = 'x-jezik-token';

export interface WireEv {
  id: string;
  ts: number;
  dev: string;
  course: string;
  k: string;
  [x: string]: unknown;
}
export interface WireDoc {
  key: string;
  v: unknown;
  at: number;
  dev: string;
  del?: boolean;
}

export interface HelloResponse {
  app: 'jezik';
  protocol: number;
  hubId: string;
  name: string;
  seq: number;
}

export interface SyncRequest {
  protocol: number;
  dev: string; // client device id
  devName?: string;
  since: number; // last hub seq the client has seen
  events: WireEv[];
  docs: WireDoc[];
}

export interface SyncResponse {
  protocol: number;
  hubId: string;
  name: string;
  seq: number; // client stores this as its new `since`
  events: WireEv[];
  docs: WireDoc[];
  more: boolean; // true → call again with since = seq
}

export interface PairInfo {
  hubId: string;
  name: string;
  token: string;
  addrs: string[]; // "host:port"
}

/** jezik://pair?h=<hubId>&n=<name>&t=<token>&a=<host:port>,<host:port> */
export function pairUri(p: PairInfo): string {
  const q = new URLSearchParams({ h: p.hubId, n: p.name, t: p.token, a: p.addrs.join(',') });
  return `jezik://pair?${q.toString()}`;
}

export function parsePairUri(s: string): PairInfo | null {
  try {
    const m = s.trim().match(/^jezik:\/\/pair\?(.*)$/);
    if (!m) return null;
    const q = new URLSearchParams(m[1]);
    const hubId = q.get('h'), token = q.get('t'), a = q.get('a');
    if (!hubId || !token || !a) return null;
    return { hubId, token, name: q.get('n') ?? 'Jeziky', addrs: a.split(',').filter(Boolean) };
  } catch {
    return null;
  }
}

/** Human-friendly pairing code alphabet (no 0/O/1/I/L). */
export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function formatCode(token: string) {
  return token.length === 8 ? `${token.slice(0, 4)}-${token.slice(4)}` : token;
}
export function normalizeCode(s: string) {
  return s.toUpperCase().replace(/[^A-Z0-9]/g, '');
}
