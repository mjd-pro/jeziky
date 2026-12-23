/**
 * Listening exercises (F-001): sentences the learner hears, then writes down (dictation) or picks the meaning of.
 * Sentences are the course's own example sentences of words already seen, so no new content is needed.
 */
import type { CourseView } from './engine';
import type { PackItem } from './types';
import { dayKey, levenshtein, normalize, seededShuffle, stripDiacritics } from './util';

export interface ListenTask {
  item: PackItem;
  /** the sentence that is played (target language) */
  text: string;
  /** its translation (source language) */
  meaning: string;
  /** four meanings for "understanding" mode; `answer` is the right one */
  options: string[];
  answer: number;
}

export const LISTEN_COUNT = 4;
const WEEK = 7 * 86400_000;
const wordCount = (s: string) => s.split(/\s+/).filter((w) => normalize(w)).length;

/** Sentence ids heard within the last week. */
export function recentlyHeard(v: CourseView, now: number): Set<string> {
  const out = new Set<string>();
  for (const a of v.acts) if (a.a === 'listening' && now - a.ts < WEEK) for (const id of a.ref.split(',')) out.add(id);
  return out;
}

/** Four sentences for today's listening step, or undefined when too few seen words have example sentences. */
export function pickListening(v: CourseView, now: number, n = LISTEN_COUNT): ListenTask[] | undefined {
  const cands: PackItem[] = [];
  for (const id of v.states.keys()) {
    const it = v.pack.itemById.get(id);
    if (it?.ex && wordCount(it.ex.t) >= 2 && wordCount(it.ex.t) <= 12) cands.push(it);
  }
  if (cands.length < n) return undefined;
  const seed = `${v.course.id}:${dayKey(now)}`;
  const recent = recentlyHeard(v, now);
  const sorted = [
    ...seededShuffle(cands.filter((c) => !recent.has(c.id)), seed),
    ...seededShuffle(cands.filter((c) => recent.has(c.id)), seed + ':r'),
  ];
  return sorted.slice(0, n).map((item) => {
    const meaning = item.ex!.s;
    const seen = new Set([normalize(meaning)]);
    const wrong: string[] = [];
    for (const c of seededShuffle(cands, seed + item.id)) {
      const m = c.ex!.s;
      if (seen.has(normalize(m))) continue;
      seen.add(normalize(m));
      wrong.push(m);
      if (wrong.length === 3) break;
    }
    const options = seededShuffle([meaning, ...wrong], seed + ':o:' + item.id);
    return { item, text: item.ex!.t, meaning, options, answer: options.indexOf(meaning) };
  });
}

// ---------------------------------------------------------------------------
// Dictation check
// ---------------------------------------------------------------------------

export type WordMark = 'ok' | 'typo' | 'wrong' | 'missing';
export interface DictationResult {
  words: { text: string; mark: WordMark }[];
  /** typed words that are not in the sentence */
  extra: number;
  verdict: 'exact' | 'close' | 'wrong';
  /** 0–1: right words count 1, typos ½ */
  score: number;
}

function compare(a: string, b: string): WordMark {
  if (a === b) return 'ok';
  if (stripDiacritics(a) === stripDiacritics(b)) return 'typo';
  if (Math.max(a.length, b.length) >= 4 && levenshtein(a, b) <= 1) return 'typo';
  return 'wrong';
}

/** Word-by-word comparison of what was heard (`expected`) and what was written, ignoring case and punctuation. */
export function checkDictation(expected: string, typed: string): DictationResult {
  const words = expected
    .split(/\s+/)
    .map((text) => ({ text, key: normalize(text) }))
    .filter((w) => w.key);
  // aligned back to front, so on reversed lists ties pair the first words of the sentence with what was typed first
  const exp = [...words].reverse();
  const got = normalize(typed).split(' ').filter(Boolean).reverse();
  const n = exp.length, m = got.length;
  const cost = (k: WordMark) => (k === 'ok' ? 0 : k === 'typo' ? 0.5 : 1);
  // edit distance over words: substitute (ok/typo/wrong), drop an expected word (missing), or an extra typed word
  const dp = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++)
      dp[i][j] = Math.min(dp[i - 1][j - 1] + cost(compare(exp[i - 1].key, got[j - 1])), dp[i - 1][j] + 1, dp[i][j - 1] + 1);
  const marks: WordMark[] = new Array(n).fill('missing');
  let extra = 0;
  for (let i = n, j = m; i > 0 || j > 0; ) {
    if (i > 0 && j > 0) {
      const k = compare(exp[i - 1].key, got[j - 1]);
      if (dp[i][j] === dp[i - 1][j - 1] + cost(k)) {
        marks[i - 1] = k;
        i--, j--;
        continue;
      }
    }
    if (i > 0 && dp[i][j] === dp[i - 1][j] + 1) {
      marks[i - 1] = 'missing';
      i--;
    } else {
      extra++;
      j--;
    }
  }
  const ok = marks.filter((k) => k === 'ok').length;
  const typos = marks.filter((k) => k === 'typo').length;
  const verdict = ok === n && !extra ? 'exact' : ok + typos === n && !extra ? 'close' : 'wrong';
  marks.reverse();
  return { words: words.map((w, i) => ({ text: w.text, mark: marks[i] })), extra, verdict, score: n ? (ok + typos / 2) / n : 1 };
}
