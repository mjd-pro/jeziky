import { describe, expect, it } from 'vitest';
import { getPack } from '../src/packs';
import { Store, MemoryBackend } from '../src/core/store';
import { buildSession, computeView, streak, replay, chooseMode, pickResource, levelProgress } from '../src/core/engine';
import type { Course, Ev } from '../src/core/types';
import { checkAnswer, expandAnswers, dayKey, addDays } from '../src/core/util';

const pack = getPack('cs-sl')!;
const course: Course = { id: 'c1', person: 'p1', pack: 'cs-sl', level: 'A1', newPerDay: 8, minutes: 15, weeklyGoal: 5, created: Date.parse('2026-09-01T10:00:00') };

describe('pack', () => {
  it('loads 30 units (A1–B1) with unique ids', () => {
    expect(pack.units.length).toBe(30);
    const ids = new Set<string>();
    for (const u of pack.units) for (const i of u.items) { expect(ids.has(i.id)).toBe(false); ids.add(i.id); }
    expect(ids.size).toBeGreaterThan(1000);
    expect(pack.resources.length).toBeGreaterThan(30);
  });
  it('drills are well-formed', () => {
    for (const u of pack.units) for (const g of u.grammar) for (const d of g.drills) {
      if (d.kind === 'choice') { expect(d.answer).toBeLessThan(d.options.length); expect(d.prompt).toContain('___'); }
      if (d.kind === 'fill') { expect(d.answers.length).toBeGreaterThan(0); expect(d.prompt).toContain('___'); }
      if (d.kind === 'order') expect(d.words.join(' ').toLowerCase().replace(/[.,!?]/g, '').split(' ').sort()).toEqual(d.answer.toLowerCase().replace(/[.,!?]/g, '').split(' ').sort());
    }
    for (const u of pack.units) for (const r of u.reading) for (const q of r.questions) expect(q.answer).toBeLessThan(q.options.length);
  });
});

describe('answers', () => {
  it('accepts exact, diacritics-close and typos', () => {
    const acc = expandAnswers('Dober dan', ['Dober dan!']);
    expect(checkAnswer('dober dan', acc).verdict).toBe('exact');
    expect(checkAnswer('Dober dan!', acc).verdict).toBe('exact');
    expect(checkAnswer('dobr dan', acc).verdict).toBe('close');
    expect(checkAnswer('zdravo', acc).verdict).toBe('wrong');
    expect(checkAnswer('cas', expandAnswers('čas')).verdict).toBe('close');
    expect(checkAnswer('rad bi', expandAnswers('Rad bi …')).verdict).toBe('exact');
  });
});

describe('session + scheduling', () => {
  it('first day: 8 new cards, grammar, no reading yet', () => {
    const v = computeView(course, pack, []);
    const plan = buildSession(v, Date.parse('2026-10-03T09:00:00'));
    expect(plan.fresh).toBe(8);
    expect(plan.due).toBe(0);
    expect(plan.cards[0].item.id).toBe('a1-01-001');
    expect(plan.grammar?.mode).toBe('learn');
    expect(plan.grammar?.grammar.id).toBe('a1-01-g1');
    expect(plan.reading).toBeUndefined();
    expect(plan.resource).toBeDefined();
  });

  it('replay is deterministic and reviews come back', async () => {
    const s = await new Store(new MemoryBackend()).init();
    const t0 = Date.parse('2026-10-01T09:00:00');
    const items = pack.units[0].items.slice(0, 8);
    let ts = t0;
    for (const it of items) {
      await s.record({ k: 'rev', course: 'c1', item: it.id, r: 1, m: 'intro', ts: ts += 1000 } as never);
      await s.record({ k: 'rev', course: 'c1', item: it.id, r: 3, m: 'recog', ts: ts += 600_000 } as never);
      await s.record({ k: 'rev', course: 'c1', item: it.id, r: 3, m: 'recog', ts: ts += 600_000 } as never);
    }
    const evs = s.courseEvents('c1');
    const a = replay(evs), b = replay([...evs].reverse().sort((x, y) => x.ts - y.ts));
    for (const [k, st] of a) expect(b.get(k)!.card.due.getTime()).toBe(st.card.due.getTime());
    const v = computeView(course, pack, evs);
    expect(buildSession(v, t0 + 3600_000).fresh).toBe(0); // 8 already introduced today
    const later = buildSession(v, t0 + 10 * 86400_000);
    expect(later.due).toBe(8);
    expect(later.fresh).toBe(8);
    expect(chooseMode(undefined, 'x', true)).toBe('intro');
  });

  it('known items (Easy) jump ahead', () => {
    const t0 = Date.parse('2026-10-01T09:00:00');
    const evs: Ev[] = [{ id: 'e1', ts: t0, dev: 'd', course: 'c1', k: 'rev', item: 'a1-01-001', r: 4, m: 'intro' }];
    const st = replay(evs).get('a1-01-001')!;
    expect(st.card.due.getTime() - t0).toBeGreaterThan(2 * 86400_000);
  });
});

describe('streak', () => {
  const mk = (days: string[]): Ev[] => days.map((d, i) => ({ id: 's' + i, ts: Date.parse(d + 'T12:00:00'), dev: 'd', course: 'c1', k: 'act', a: 'session', ref: d }));
  it('counts consecutive days and forgives one rest day per week', () => {
    const now = Date.parse('2026-10-10T15:00:00');
    const today = dayKey(now);
    const days = [0, 1, 2, 4, 5, 6, 7].map((n) => addDays(today, -n)); // day -3 missed
    const st = streak(computeView(course, pack, mk(days)), now);
    expect(st.count).toBe(7);
    expect(st.restDays).toEqual([addDays(today, -3)]);
  });
  it('two missed days in a row break it', () => {
    const now = Date.parse('2026-10-10T15:00:00');
    const today = dayKey(now);
    const days = [0, 1, 4, 5].map((n) => addDays(today, -n));
    expect(streak(computeView(course, pack, mk(days)), now).count).toBe(2);
  });
  it('yesterday counts while today is still open; rest day at the start too', () => {
    const now = Date.parse('2026-10-10T08:00:00');
    const today = dayKey(now);
    expect(streak(computeView(course, pack, mk([addDays(today, -1), addDays(today, -2)])), now).count).toBe(2);
    expect(streak(computeView(course, pack, mk([addDays(today, -2), addDays(today, -3)])), now).count).toBe(2);
  });
});

describe('progress + tips', () => {
  it('levels and resource rotation', () => {
    const v = computeView(course, pack, []);
    const lp = levelProgress(v);
    expect(lp.find((l) => l.level === 'A1')!.total).toBeGreaterThan(300);
    expect(lp.find((l) => l.level === 'B1')!.total).toBeGreaterThan(300);
    expect(lp.find((l) => l.level === 'B2')?.total ?? 0).toBe(0);
    const types = new Set([0, 1, 2, 3].map((d) => pickResource(v, Date.parse('2026-10-03T10:00:00') + d * 86400_000)!.type));
    expect(types.size).toBeGreaterThanOrEqual(3);
  });
});

import { buildReportMail, setReportContext, getReportContext } from '../src/core/report';
describe('report a bug', () => {
  it('builds a mailto with the location in the app', () => {
    setReportContext({ screen: 'library', unit: 'a1-01 Pozdravi in predstavitev', tab: 'speaking' }, true);
    setReportContext({ tab: undefined, speaking: 'a1-01-s1' });
    const ctx = getReportContext();
    expect(ctx.tab).toBeUndefined();
    const m = buildReportMail(ctx, { platform: 'android', device: 'Pixel', prompt: 'Opiši:', now: new Date('2026-10-08T10:00:00Z') });
    expect(m.url.startsWith('mailto:matic@mjd.si?subject=')).toBe(true);
    expect(m.subject).toContain('library / a1-01 Pozdravi in predstavitev / a1-01-s1');
    expect(decodeURIComponent(m.url)).toContain('Govorjenje: a1-01-s1');
  });
});
