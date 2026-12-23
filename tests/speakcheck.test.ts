import { describe, expect, it } from 'vitest';
import { compareWithModel } from '../src/core/speakcheck';
import { getPack } from '../src/packs';

// B-001: comparing a spoken or written answer with the model answer
describe('compare with the model answer', () => {
  it('marks matches and near misses, leaves own words alone', () => {
    const r = compareWithModel('Zivim v Kranju', 'Živim v Ljubljani.');
    expect(r.words).toEqual([
      { text: 'Zivim', mark: 'near', suggestion: 'živim' },
      { text: 'v', mark: 'match' },
      { text: 'Kranju', mark: 'own' },
    ]);
    expect(r.modelWords).toBe(3);
    expect(r.usedModelWords).toBe(2);
  });

  it('finds the useful phrases that were used, ignoring the "…" placeholder and accents', () => {
    const r = compareWithModel('Dober dan. Ime mi je Kaja in zivim v Kranju.', 'Ime mi je Jana.', ['Ime mi je …', 'Živim v …', 'Govorim češko.']);
    expect(r.phrases.map((p) => p.used)).toEqual([true, true, false]);
  });

  it('handles an empty answer', () => {
    const r = compareWithModel('', 'Dober dan.', ['Dober dan']);
    expect(r.words).toEqual([]);
    expect(r.usedModelWords).toBe(0);
    expect(r.phrases[0].used).toBe(false);
  });

  it('a model answer compared with itself uses every word and phrase it contains', () => {
    const s = getPack('cs-sl')!.units[0].speaking[0];
    const r = compareWithModel(s.model, s.model, s.useful);
    expect(r.usedModelWords).toBe(r.modelWords);
    expect(r.words.every((w) => w.mark === 'match')).toBe(true);
  });
});
