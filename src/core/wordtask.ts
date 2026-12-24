// Which task a word card gets (choose → fill → write), and the pieces those tasks need.
// Everything is deterministic (hash of item id + number of reviews), so a card keeps its task on re-render and is
// the same on every device. See openspec/specs/word-cards.
import { State } from 'ts-fsrs';
import type { Level, PackItem, Unit } from './types';
import { LEVELS } from './types';
import type { ItemState } from './engine';
import { expandAnswers, hash, normalize, seededShuffle } from './util';

export type WordTask =
  | { mode: 'intro' }
  | { mode: 'recog' }
  | { mode: 'choose'; dir: 't2s' | 's2t'; options: string[]; answer: number }
  | { mode: 'fill'; masked: string; hidden: number }
  | { mode: 'produce' }
  | { mode: 'listen' };

const LEVEL_FACTOR: Record<Level, number> = { A1: 2, A2: 2, B1: 1, B2: 1, C1: 0.6, C2: 0.6 };

/** 0 = choose, 1 = fill, 2 = write. Course level stretches (A1–A2) or shortens (C1–C2) the steps. */
export function baseTier(st: ItemState, level: Level): 0 | 1 | 2 {
  const f = LEVEL_FACTOR[level];
  const s = st.card.stability;
  if (st.card.state !== State.Review || s < 3 * f) return 0;
  if (s < 15 * f) return 1;
  return 2;
}

/** Base tier, moved one step for about one card in four: up only once the item is in review, otherwise down. */
export function taskTier(st: ItemState, itemId: string, level: Level): 0 | 1 | 2 {
  const base = baseTier(st, level);
  const h = hash(itemId + ':' + st.reviews);
  if (h % 4 !== 0) return base;
  const up = st.card.state === State.Review && (base === 0 || (base === 1 && (h >>> 2) % 2 === 0));
  const t = up ? base + 1 : base - 1;
  return Math.max(0, Math.min(2, t)) as 0 | 1 | 2;
}

export const optionCount = (level: Level) => (LEVELS.indexOf(level) <= 1 ? 4 : 6);

/** The form shown and masked: first variant of t, without "(…)" hints. */
export function mainForm(t: string): string {
  return t.split(/\s*\/\s*/)[0].replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
}

const isLetter = (c: string) => /\p{L}/u.test(c);
export const letterCount = (s: string) => [...s].filter(isLetter).length;

/** Hide a share of letters; the first letter of each word, spaces and punctuation always stay. */
export function maskWord(word: string, share: number, seed: string): { masked: string; hidden: number } {
  const chars = [...word];
  const hideable: number[] = [];
  chars.forEach((c, i) => {
    if (isLetter(c) && i > 0 && isLetter(chars[i - 1])) hideable.push(i);
  });
  if (!hideable.length) return { masked: word, hidden: 0 };
  const n = Math.max(1, Math.min(hideable.length, Math.round(hideable.length * share)));
  const hide = new Set(seededShuffle(hideable, seed).slice(0, n));
  return { masked: chars.map((c, i) => (hide.has(i) ? '_' : c)).join(''), hidden: n };
}

export const fillShare = (stability: number) => (stability < 5 ? 0.3 : stability < 10 ? 0.5 : 0.7);

/**
 * Wrong options from the pack: same kind, never colliding with an accepted answer, then ranked by same part of
 * speech, same unit, nearby level. Returns display texts (meaning for t2s, target word for s2t).
 */
export function pickDistractors(item: PackItem, units: Unit[], dir: 't2s' | 's2t', n: number, seed: string): string[] {
  const shown = (it: PackItem) => (dir === 't2s' ? it.s : mainForm(it.t));
  const accepted = new Set(dir === 't2s' ? expandAnswers(item.s) : expandAnswers(item.t, item.alt));
  const home = units.find((u) => u.items.some((i) => i.id === item.id));
  const homeLvl = home ? LEVELS.indexOf(home.level) : 0;
  const seen = new Set<string>([normalize(shown(item))]);
  const ranked: { text: string; score: number }[] = [];
  for (const u of units) {
    const lvlGap = Math.abs(LEVELS.indexOf(u.level) - homeLvl);
    if (lvlGap > 1) continue;
    for (const it of u.items) {
      if (it.id === item.id || it.kind !== item.kind) continue;
      const answers = dir === 't2s' ? expandAnswers(it.s) : expandAnswers(it.t, it.alt);
      if (answers.some((a) => accepted.has(a))) continue;
      const text = shown(it);
      const key = normalize(text);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const score = (it.pos === item.pos ? 4 : 0) + (u === home ? 2 : 0) + (lvlGap === 0 ? 1 : 0);
      ranked.push({ text, score });
    }
  }
  // shuffle first so equal scores are mixed, then a stable sort by score
  return seededShuffle(ranked, seed + ':d')
    .sort((a, b) => b.score - a.score)
    .slice(0, n)
    .map((r) => r.text);
}

export function pickTask(
  st: ItemState | undefined,
  item: PackItem,
  level: Level,
  units: Unit[],
  ttsAvailable: boolean,
): WordTask {
  if (!st) return { mode: 'intro' };
  const seed = item.id + ':' + st.reviews;
  const h = hash(seed + ':m');
  let tier = taskTier(st, item.id, level);
  const form = mainForm(item.t);
  if (tier === 1 && letterCount(form) < 3) tier = 2;

  if (tier === 0) {
    const dir = h % 2 === 0 ? 't2s' : 's2t';
    const wrong = pickDistractors(item, units, dir, optionCount(level) - 1, seed);
    if (wrong.length < 2) return { mode: 'recog' };
    const right = dir === 't2s' ? item.s : form;
    const options = seededShuffle([right, ...wrong], seed + ':o');
    return { mode: 'choose', dir, options, answer: options.indexOf(right) };
  }
  if (tier === 1) return { mode: 'fill', ...maskWord(form, fillShare(st.card.stability), seed) };
  return h % 3 === 2 && ttsAvailable ? { mode: 'listen' } : { mode: 'produce' };
}
