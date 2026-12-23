import { describe, expect, it } from 'vitest';
import { getPack } from '../src/packs';
import { Store, MemoryBackend } from '../src/core/store';
import { computeView, lastAct, pickSpeaking, unitTasks, actDone } from '../src/core/engine';
import { loadDraft, saveDraft } from '../src/core/drafts';
import type { Course } from '../src/core/types';

// B-002: work done in the Library counts, and written answers are kept.
const pack = getPack('cs-sl')!;
const course: Course = { id: 'c1', person: 'p1', pack: 'cs-sl', level: 'A1', newPerDay: 8, minutes: 15, weeklyGoal: 5, created: Date.parse('2026-09-01T10:00:00') };
const u1 = pack.units[0];
const t0 = Date.parse('2026-10-01T09:00:00');

async function store() {
  return new Store(new MemoryBackend()).init();
}

describe('Library progress', () => {
  it('counts a unit’s finished tasks', async () => {
    const s = await store();
    const v0 = computeView(course, pack, []);
    expect(unitTasks(v0, u1)).toEqual({ total: u1.grammar.length + u1.reading.length + u1.speaking.length, done: 0 });
    await s.record({ k: 'act', course: 'c1', a: 'reading', ref: u1.reading[0].id, score: 1, ts: t0 } as never);
    await s.record({ k: 'act', course: 'c1', a: 'grammar', ref: u1.grammar[0].id, score: 0.8, ts: t0 + 1 } as never);
    const v = computeView(course, pack, s.courseEvents('c1'));
    expect(unitTasks(v, u1).done).toBe(2);
    expect(actDone(v, 'reading', u1.reading[0].id)).toBe(true);
  });

  it('keeps the latest written answer and hands out another speaking task', async () => {
    const s = await store();
    const sp = u1.speaking[0];
    await s.record({ k: 'rev', course: 'c1', item: u1.items[0].id, r: 3, m: 'intro', ts: t0 } as never);
    await s.record({ k: 'act', course: 'c1', a: 'speaking', ref: sp.id, score: 2, text: 'Dober dan', ts: t0 + 10 } as never);
    await s.record({ k: 'act', course: 'c1', a: 'speaking', ref: sp.id, score: 3, text: 'Dober dan, jaz sem Kaja.', ts: t0 + 20 } as never);
    const v = computeView(course, pack, s.courseEvents('c1'));
    expect(lastAct(v, 'speaking', sp.id)?.text).toBe('Dober dan, jaz sem Kaja.');
    const next = pickSpeaking(v, t0 + 100);
    expect(next).toBeDefined();
    expect(next!.speaking.id).not.toBe(sp.id);
  });

  it('keeps drafts per course and task, and forgets empty ones', () => {
    const m = new Map<string, string>();
    const kv = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
    saveDraft('c1', 's1', 'Živijo', kv);
    expect(loadDraft('c1', 's1', kv)).toBe('Živijo');
    expect(loadDraft('c2', 's1', kv)).toBeUndefined();
    saveDraft('c1', 's1', '   ', kv);
    expect(loadDraft('c1', 's1', kv)).toBeUndefined();
  });
});
