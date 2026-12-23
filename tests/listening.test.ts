import { describe, expect, it } from 'vitest';
import { getPack } from '../src/packs';
import { Store, MemoryBackend } from '../src/core/store';
import { buildSession, computeView } from '../src/core/engine';
import { checkDictation, pickListening } from '../src/core/listening';
import type { Course } from '../src/core/types';

const pack = getPack('cs-sl')!;
const course: Course = { id: 'c1', person: 'p1', pack: 'cs-sl', level: 'A1', newPerDay: 8, minutes: 15, weeklyGoal: 5, created: Date.parse('2026-09-01T10:00:00') };
const t0 = Date.parse('2026-10-01T09:00:00');
const day = 86400_000;

async function seen(n: number) {
  const s = await new Store(new MemoryBackend()).init();
  const items = pack.units[0].items.slice(0, n);
  let ts = t0;
  for (const it of items) await s.record({ k: 'rev', course: 'c1', item: it.id, r: 3, m: 'intro', ts: (ts += 1000) } as never);
  return s;
}

describe('dictation check', () => {
  it('accepts the sentence regardless of case and punctuation', () => {
    const r = checkDictation('Dober dan, gospa Novak!', 'dober dan gospa novak');
    expect(r.verdict).toBe('exact');
    expect(r.score).toBe(1);
  });
  it('tells a typo from a wrong and a missing word', () => {
    const r = checkDictation('Dober dan, gospa Novak!', 'Dober dan gospa Novk');
    expect(r.words.map((w) => w.mark)).toEqual(['ok', 'ok', 'ok', 'typo']);
    expect(r.verdict).toBe('close');
    const missing = checkDictation('Dober dan, gospa Novak!', 'Dober gospa Novak');
    expect(missing.words.map((w) => w.mark)).toEqual(['ok', 'missing', 'ok', 'ok']);
    expect(missing.verdict).toBe('wrong');
    const wrong = checkDictation('Kje je postaja?', 'Kje je pošta');
    expect(wrong.words[2].mark).toBe('wrong');
  });
  it('counts missing accents as typos and extra words as wrong', () => {
    expect(checkDictation('Živim v Kranju.', 'zivim v kranju').verdict).toBe('close');
    const r = checkDictation('Dober dan.', 'dober dober dan');
    expect(r.extra).toBe(1);
    expect(r.verdict).toBe('wrong');
  });
});

describe('choosing sentences', () => {
  it('needs four seen words with example sentences', async () => {
    const s = await seen(2);
    expect(pickListening(computeView(course, pack, s.courseEvents('c1')), t0 + day)).toBeUndefined();
  });

  it('picks four seen sentences with four distinct options', async () => {
    const s = await seen(20);
    const v = computeView(course, pack, s.courseEvents('c1'));
    const tasks = pickListening(v, t0 + day)!;
    expect(tasks).toHaveLength(4);
    for (const task of tasks) {
      expect(v.states.has(task.item.id)).toBe(true);
      expect(task.options[task.answer]).toBe(task.meaning);
      expect(new Set(task.options).size).toBe(task.options.length);
      expect(task.options.length).toBe(4);
    }
    expect(buildSession(v, t0 + day).listening).toHaveLength(4);
  });

  it('does not repeat last week’s sentences and runs once a day', async () => {
    const s = await seen(20);
    const v1 = computeView(course, pack, s.courseEvents('c1'));
    const first = pickListening(v1, t0 + day)!.map((x) => x.item.id);
    await s.record({ k: 'act', course: 'c1', a: 'listening', ref: first.join(','), score: 1, ts: t0 + day + 60_000 } as never);
    const v2 = computeView(course, pack, s.courseEvents('c1'));
    expect(buildSession(v2, t0 + day + 120_000).listening).toBeUndefined();
    const next = pickListening(v2, t0 + 2 * day)!.map((x) => x.item.id);
    expect(next.some((id) => first.includes(id))).toBe(false);
  });
});

describe('dictation alignment', () => {
  it('pairs words from the start of the sentence', () => {
    const r = checkDictation('Dobro jutro! Kako si?', 'dober dan gospa');
    expect(r.words.map((w) => w.mark)).toEqual(['wrong', 'wrong', 'wrong', 'missing']);
  });
});
