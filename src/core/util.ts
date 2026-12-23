/** Random id (url-safe, 16 chars). */
export function uid(len = 16): string {
  const a = 'abcdefghijkmnopqrstuvwxyz23456789';
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  let s = '';
  for (const b of bytes) s += a[b % a.length];
  return s;
}

/** Learning day: days roll over at 04:00 local time (late-night practice counts for the previous day). */
export const DAY_ROLLOVER_H = 4;

export function dayKey(ts: number): string {
  const d = new Date(ts - DAY_ROLLOVER_H * 3600_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Epoch ms of the end of the learning day containing ts. */
export function endOfDay(ts: number): number {
  const d = new Date(ts - DAY_ROLLOVER_H * 3600_000);
  d.setHours(24 + DAY_ROLLOVER_H, 0, 0, 0);
  return d.getTime();
}

export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(y, m - 1, d + n, 12);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

/** Monday-based weekday 0..6 of a day key. */
export function weekday(key: string): number {
  const [y, m, d] = key.split('-').map(Number);
  return (new Date(y, m - 1, d, 12).getDay() + 6) % 7;
}

/** Small deterministic string hash (FNV-1a). */
export function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function seededShuffle<T>(arr: T[], seed: string): T[] {
  const a = arr.slice();
  let h = hash(seed);
  for (let i = a.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
    const j = h % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------- answer checking ----------
const STRIP = /[.,!?¿¡;:»«„“”"'’‚‘…()\[\]–—-]/g;

export function normalize(s: string): string {
  return s.toLocaleLowerCase('sl').replace(STRIP, ' ').replace(/\s+/g, ' ').trim();
}

export function stripDiacritics(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++)
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}

export type Verdict = 'exact' | 'close' | 'wrong';

/** Expand "a / b" alternatives written in a single field, and drop "(…)" hints. */
export function expandAnswers(...vals: (string | string[] | undefined)[]): string[] {
  const out = new Set<string>();
  for (const v of vals.flat()) {
    if (!v) continue;
    const base = v.replace(/\([^)]*\)/g, ' ');
    out.add(normalize(base));
    for (const part of base.split(/\s*\/\s*/)) if (part.trim()) out.add(normalize(part));
  }
  out.delete('');
  return [...out];
}

export function checkAnswer(input: string, accepted: string[]): { verdict: Verdict; best: string } {
  const x = normalize(input);
  if (!x) return { verdict: 'wrong', best: accepted[0] ?? '' };
  for (const a of accepted) if (a === x) return { verdict: 'exact', best: a };
  for (const a of accepted) if (stripDiacritics(a) === stripDiacritics(x)) return { verdict: 'close', best: a };
  for (const a of accepted) if (a.length >= 5 && levenshtein(a, x) <= 1) return { verdict: 'close', best: a };
  return { verdict: 'wrong', best: accepted[0] ?? '' };
}
