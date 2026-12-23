// Outside reference tools (dictionaries, pronunciation). Opening one is always the person's own action;
// the app never contacts a tool in the background (openspec/specs/tools).
import type { UiLang } from './types';

export interface Tool {
  id: string;
  name: string;
  /** language the tool is for (ISO 639-1); 'all' = any language */
  lang: string;
  /** address; `{q}` is replaced by the word. Without `{q}` it opens as a plain link. */
  url: string;
  desc?: Partial<Record<UiLang, string>>;
  /** set on a person's own tools */
  person?: string;
}

/** Built-in tools. Look-up addresses checked 2026-12-23 with a test word. */
export const BUILT_IN_TOOLS: Tool[] = [
  {
    id: 'fran',
    name: 'Fran',
    lang: 'sl',
    url: 'https://fran.si/iskanje?View=1&Query={q}',
    desc: {
      cs: 'Slovníky ZRC SAZU: SSKJ, pravopis, jazyková poradna.',
      sl: 'Slovarji ZRC SAZU: SSKJ, Pravopis, Jezikovna svetovalnica.',
      en: 'ZRC SAZU dictionaries: SSKJ, spelling rules, language advice.',
    },
  },
  {
    id: 'prirucka',
    name: 'Internetová jazyková příručka',
    lang: 'cs',
    url: 'https://prirucka.ujc.cas.cz/?slovo={q}',
    desc: {
      cs: 'Ústav pro jazyk český AV ČR: skloňování, časování, pravopis.',
      sl: 'Inštitut za češki jezik: sklanjatve, spregatve, pravopis.',
      en: 'Czech Language Institute: declension, conjugation, spelling.',
    },
  },
  {
    id: 'seznam-cs-en',
    name: 'Seznam Slovník',
    lang: 'cs-en',
    url: 'https://slovnik.seznam.cz/preklad/cesky_anglicky/{q}',
    desc: {
      cs: 'Česko-anglický a anglicko-český slovník.',
      sl: 'Češko-angleški in angleško-češki slovar.',
      en: 'Czech–English and English–Czech dictionary.',
    },
  },
  {
    id: 'cambridge',
    name: 'Cambridge Dictionary',
    lang: 'en',
    url: 'https://dictionary.cambridge.org/dictionary/english/{q}',
    desc: {
      cs: 'Výkladový slovník angličtiny s výslovností.',
      sl: 'Razlagalni slovar angleščine z izgovorjavo.',
      en: 'English dictionary with pronunciation.',
    },
  },
  {
    id: 'oxford-learners',
    name: "Oxford Learner's Dictionaries",
    lang: 'en',
    url: 'https://www.oxfordlearnersdictionaries.com/search/english/?q={q}',
    desc: {
      cs: 'Slovník pro studenty angličtiny.',
      sl: 'Slovar za učence angleščine.',
      en: 'Dictionary for learners of English.',
    },
  },
  {
    id: 'forvo',
    name: 'Forvo',
    lang: 'all',
    url: 'https://forvo.com/word/{q}/',
    desc: {
      cs: 'Výslovnost slov nahraná rodilými mluvčími.',
      sl: 'Izgovorjava besed, ki so jo posneli rojeni govorci.',
      en: 'Pronunciations recorded by native speakers.',
    },
  },
];

/** A two-language tool (e.g. "cs-en") serves a language only when the course's other language is its partner. */
export function toolServes(tool: Tool, lang: string, other?: string): boolean {
  if (tool.lang === 'all' || tool.lang === lang) return true;
  const pair = tool.lang.split('-');
  return pair.length === 2 && pair.includes(lang) && (other === undefined || pair.includes(other));
}

/** Tools for a course, target language first, then source language; own tools before built-ins in each group. */
export function toolsForCourse(target: string, source: string, own: Tool[]): { lang: string; tools: Tool[] }[] {
  const all = [...own, ...BUILT_IN_TOOLS];
  return [
    { lang: target, other: source },
    { lang: source, other: target },
  ].map(({ lang, other }) => ({ lang, tools: all.filter((t) => toolServes(t, lang, other)) }));
}

/** Address to open for a word. Words are URL-encoded; an address without {q} opens as it is. */
export function toolUrl(tool: Tool, word: string): string {
  if (!tool.url.includes('{q}')) return tool.url;
  const w = word.trim().replace(/\s+/g, ' ');
  return tool.url.split('{q}').join(encodeURIComponent(w));
}

/** Host shown in the privacy notice. */
export function toolHost(tool: Tool): string {
  try {
    return new URL(tool.url.split('{q}').join('x')).host;
  } catch {
    return tool.url;
  }
}

/** Only http(s) addresses are accepted for own tools. */
export function validToolUrl(url: string): boolean {
  try {
    const u = new URL(url.trim().split('{q}').join('x'));
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

/** The tool used by "Look up" for a language: the person's choice if it still exists; otherwise a built-in tool
 *  (one for exactly that language first). An own tool is used only once the person chooses it. */
export function lookupTool(lang: string, own: Tool[], chosen?: string): Tool | undefined {
  const fits = (t: Tool) => toolServes(t, lang) && t.url.includes('{q}');
  const picked = [...own, ...BUILT_IN_TOOLS].find((t) => t.id === chosen && fits(t));
  const builtIn = BUILT_IN_TOOLS.filter(fits);
  return picked ?? builtIn.find((t) => t.lang === lang) ?? builtIn[0] ?? own.find(fits);
}
