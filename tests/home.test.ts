import { describe, expect, it } from 'vitest';
import { dateLabel, greetingKey, stepChips } from '../src/core/home';
import { makeT } from '../src/i18n';

describe('home helpers', () => {
  it('greets by the hour', () => {
    expect(greetingKey(7)).toBe('greetMorning');
    expect(greetingKey(10)).toBe('greetDay');
    expect(greetingKey(17)).toBe('greetDay');
    expect(greetingKey(18)).toBe('greetEvening');
    expect(greetingKey(2)).toBe('greetEvening');
  });

  it('writes the date with a capital first letter', () => {
    const ts = new Date(2026, 11, 23, 12).getTime();
    expect(dateLabel('en', ts)).toMatch(/^Wednesday/);
    expect(dateLabel('cs', ts)).toMatch(/^Středa/);
    expect(dateLabel('sl', ts)).toMatch(/^Sreda/);
  });

  it('sums up later steps as +N', () => {
    expect(stepChips(5, 1)).toEqual({ done: 1, current: 1, next: 2, more: 2 });
    expect(stepChips(5, 0)).toEqual({ done: 0, current: 0, next: 1, more: 3 });
    expect(stepChips(5, 4)).toEqual({ done: 4, current: 4, next: null, more: 0 });
    expect(stepChips(1, 0)).toEqual({ done: 0, current: 0, next: null, more: 0 });
  });

  it('has the new texts in cs, en and sl', () => {
    for (const lang of ['cs', 'en', 'sl'] as const) {
      const t = makeT(lang);
      for (const k of ['greetMorning', 'greetDay', 'greetEvening', 'todaysPlan', 'weekGoalLabel', 'listenCount', 'schemeSub_vidra', 'schemeSub_cb'] as const)
        expect(t(k, { n: 4 })).not.toBe(k);
    }
  });
});
