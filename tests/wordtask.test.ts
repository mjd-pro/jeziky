import { describe, expect, it } from 'vitest';
import { createEmptyCard, State, type Card } from 'ts-fsrs';
import { getPack } from '../src/packs';
import type { ItemState } from '../src/core/engine';
import type { PackItem, Unit } from '../src/core/types';
import { baseTier, maskWord, mainForm, pickDistractors, pickTask, taskTier } from '../src/core/wordtask';
import { expandAnswers, normalize } from '../src/core/util';

const pack = getPack('cs-sl')!;

function st(stability: number, state: State = State.Review, reviews = 5): ItemState {
  const card = { ...createEmptyCard(new Date(0)), stability, state } as Card;
  return { card, reviews, lapses: 0, first: 0, last: 0, lastRating: 3 } as ItemState;
}

describe('task tier', () => {
  it('follows stability, shifted by course level', () => {
    expect(baseTier(st(5), 'A1')).toBe(0);
    expect(baseTier(st(5), 'B2')).toBe(1);
    expect(baseTier(st(5), 'C1')).toBe(1);
    expect(baseTier(st(20), 'A2')).toBe(1);
    expect(baseTier(st(20), 'B1')).toBe(2);
    expect(baseTier(st(40), 'A1')).toBe(2);
    expect(baseTier(st(50, State.Learning), 'C2')).toBe(0);
  });
  it('mixes about a quarter of cards by one step, never harder while learning', () => {
    let moved = 0;
    const N = 2000;
    for (let i = 0; i < N; i++) {
      const s = st(8);
      const t = taskTier(s, 'w' + i, 'B1');
      if (t !== 1) moved++;
      expect(Math.abs(t - 1)).toBeLessThanOrEqual(1);
      expect(taskTier(st(1, State.Learning), 'w' + i, 'B1')).toBe(0);
    }
    expect(moved / N).toBeGreaterThan(0.18);
    expect(moved / N).toBeLessThan(0.32);
  });
  it('is deterministic', () => {
    const it = pack.units[0].items[3];
    expect(pickTask(st(2), it, 'A1', pack.units, true)).toEqual(pickTask(st(2), it, 'A1', pack.units, true));
  });
  it('introduces unseen items', () => {
    expect(pickTask(undefined, pack.units[0].items[0], 'A1', pack.units, true).mode).toBe('intro');
  });
});

describe('choice task', () => {
  it('has 4 options at A1–A2 and 6 from B1, with the right one included', () => {
    const items = pack.units[2].items.slice(0, 20);
    for (const it of items) {
      for (const [lvl, n] of [['A1', 4], ['B1', 6]] as const) {
        const t = pickTask(st(1, State.Learning, 2), it, lvl, pack.units, false);
        if (t.mode !== 'choose') continue;
        expect(t.options.length).toBe(n);
        const right = t.dir === 't2s' ? it.s : mainForm(it.t);
        expect(t.options[t.answer]).toBe(right);
        expect(new Set(t.options.map(normalize)).size).toBe(n);
      }
    }
  });
  it('never offers an accepted answer as a wrong option', () => {
    const item: PackItem = { id: 'x1', kind: 'word', t: 'avto / avtomobil', s: 'auto', pos: 'noun' };
    const other = (id: string, t: string, s: string): PackItem => ({ id, kind: 'word', t, s, pos: 'noun' });
    const units: Unit[] = [{
      id: 'u', level: 'A1', order: 1, title: { t: '', s: '' }, intro: '', grammar: [], reading: [], speaking: [],
      items: [item, other('x2', 'avtomobil', 'automobil'), other('x3', 'miza', 'stůl'), other('x4', 'stol', 'židle'), other('x5', 'okno', 'auto')],
    }];
    const s2t = pickDistractors(item, units, 's2t', 3, 'seed');
    expect(s2t).not.toContain('avtomobil');
    expect(s2t).toEqual(expect.arrayContaining(['miza', 'stol']));
    const t2s = pickDistractors(item, units, 't2s', 3, 'seed');
    expect(t2s).not.toContain('auto');
  });
  it('prefers the same part of speech', () => {
    const item = pack.units[0].items.find((i) => i.pos === 'noun')!;
    const wrong = pickDistractors(item, pack.units, 's2t', 5, 'a');
    const byText = new Map(pack.units.flatMap((u) => u.items).map((i) => [mainForm(i.t), i.pos]));
    expect(wrong.every((w) => byText.get(w) === 'noun')).toBe(true);
    const accepted = expandAnswers(item.t, item.alt);
    expect(wrong.some((w) => accepted.includes(normalize(w)))).toBe(false);
  });
});

describe('fill task', () => {
  it('keeps the first letter of each word, spaces and punctuation', () => {
    const { masked, hidden } = maskWord('kava', 0.3, 's');
    expect(masked[0]).toBe('k');
    expect(hidden).toBe(1);
    expect(masked.length).toBe(4);
    const m2 = maskWord('dober dan!', 0.7, 's').masked;
    expect(m2[0]).toBe('d');
    expect(m2[6]).toBe('d');
    expect(m2[5]).toBe(' ');
    expect(m2.endsWith('!')).toBe(true);
  });
  it('hides more as the word gets more stable', () => {
    const w = 'prijateljica';
    expect(maskWord(w, 0.7, 's').hidden).toBeGreaterThan(maskWord(w, 0.3, 's').hidden);
  });
  it('writes short words in full instead', () => {
    const item: PackItem = { id: 'short', kind: 'word', t: 'in', s: 'a', pos: 'conj' };
    for (let r = 0; r < 30; r++) expect(pickTask(st(8, State.Review, r), item, 'B1', pack.units, false).mode).not.toBe('fill');
  });
  it('mainForm takes the first variant without hints', () => {
    expect(mainForm('avto (m) / avtomobil')).toBe('avto');
  });
});
