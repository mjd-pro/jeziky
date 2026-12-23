/**
 * B-001: compare a spoken or written answer with a speaking task's model answer. Speaking tasks are open, so words
 * that are not in the model are not wrong – they are just the learner's own.
 */
import { levenshtein, normalize, stripDiacritics } from './util';

export type SpokenMark = 'match' | 'near' | 'own';
export interface SpeakCheck {
  words: { text: string; mark: SpokenMark; suggestion?: string }[];
  phrases: { phrase: string; used: boolean }[];
  /** distinct model words, and how many of them the answer used (exactly or nearly) */
  modelWords: number;
  usedModelWords: number;
}

const loose = (s: string) => stripDiacritics(normalize(s));
const cleanPhrase = (p: string) => p.replace(/…|\.\.\./g, ' ').trim();

export function compareWithModel(answer: string, model: string, useful: string[] = []): SpeakCheck {
  const modelSet = [...new Set(normalize(model).split(' ').filter(Boolean))];
  const used = new Set<string>();
  const words = answer
    .split(/\s+/)
    .map((text) => ({ text, key: normalize(text) }))
    .filter((w) => w.key)
    .map(({ text, key }) => {
      if (modelSet.includes(key)) {
        used.add(key);
        return { text, mark: 'match' as const };
      }
      const near = modelSet.find((m) => stripDiacritics(m) === stripDiacritics(key) || (Math.min(m.length, key.length) >= 4 && levenshtein(m, key) <= 1));
      if (near) {
        used.add(near);
        return { text, mark: 'near' as const, suggestion: near };
      }
      return { text, mark: 'own' as const };
    });
  const hay = ` ${loose(answer)} `;
  const phrases = useful.map((phrase) => {
    const p = loose(cleanPhrase(phrase));
    return { phrase, used: !!p && hay.includes(` ${p} `) };
  });
  return { words, phrases, modelWords: modelSet.length, usedModelWords: used.size };
}
