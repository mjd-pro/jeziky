// ---------- CEFR ----------
export type Level = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
export const LEVELS: Level[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

// ---------- Pack content (see docs/CONTENT-SPEC.md) ----------
export interface PackItem {
  id: string;
  kind: 'word' | 'phrase';
  t: string; // target language
  s: string; // source language meaning(s)
  pos: string;
  g?: string;
  forms?: string;
  alt?: string[];
  n?: string;
  ex?: { t: string; s: string };
  /** false friend: look-alike word in the SOURCE language (field name kept from cs-sl) and what that word is in the target language */
  ff?: { cs: string; cs_means: string };
  tags?: string[];
}

export type GrammarBlock =
  | { p: string }
  | { table: string[][] }
  | { ex: [string, string][] }
  | { tip: string };

export type Drill =
  | { id: string; kind: 'choice'; prompt: string; cs?: string; options: string[]; answer: number; explain?: string }
  | { id: string; kind: 'fill'; prompt: string; cs?: string; answers: string[]; explain?: string }
  | { id: string; kind: 'order'; words: string[]; answer: string; cs?: string; explain?: string };

export interface Grammar {
  id: string;
  title: string;
  body: GrammarBlock[];
  drills: Drill[];
}

export interface Reading {
  id: string;
  title: string;
  text: string;
  glossary: { t: string; s: string }[];
  questions: { q: string; options: string[]; answer: number }[];
  translation: string;
}

export interface Speaking {
  id: string;
  task: string;
  useful: string[];
  model: string;
}

export interface Unit {
  id: string;
  level: Level;
  order: number;
  title: { t: string; s: string };
  intro: string;
  items: PackItem[];
  grammar: Grammar[];
  reading: Reading[];
  speaking: Speaking[];
}

export type ResourceType = 'listen' | 'watch' | 'read' | 'speak';
export interface Resource {
  id: string;
  type: ResourceType;
  levels: Level[];
  title: string;
  source?: string;
  url?: string;
  desc: string;
  task: string;
  minutes: number;
}

export interface PackMeta {
  id: string; // e.g. "cs-sl"
  source: string; // ISO 639-1 of learner's language
  target: string; // language being learned
  sourceName: Record<string, string>;
  targetName: Record<string, string>;
  ttsTarget: string; // BCP-47 for TTS, e.g. sl-SI
  ttsSource: string;
  /** short sentence in the target language for the voice test */
  sample: string;
  available: boolean;
}

export interface Pack {
  meta: PackMeta;
  units: Unit[];
  resources: Resource[];
  itemById: Map<string, PackItem>;
  unitOfItem: Map<string, Unit>;
}

// ---------- Synced data ----------
export type Rating = 1 | 2 | 3 | 4; // Again, Hard, Good, Easy
export type ReviewMode = 'intro' | 'recog' | 'choose' | 'fill' | 'produce' | 'listen';

interface EvBase {
  id: string; // globally unique
  ts: number; // epoch ms
  dev: string; // device id that created it
  course: string; // course id
}
export type ReviewEv = EvBase & { k: 'rev'; item: string; r: Rating; m: ReviewMode };
export type DrillEv = EvBase & { k: 'drill'; drill: string; ok: boolean };
export type ActKind = 'grammar' | 'reading' | 'speaking' | 'listening' | 'resource' | 'session';
/** `text`: a speaking task's written answer (0.2+; older devices ignore it). */
export type ActEv = EvBase & { k: 'act'; a: ActKind; ref: string; score?: number; text?: string };
export type FlagEv = EvBase & { k: 'flag'; item: string; text: string };
export type Ev = ReviewEv | DrillEv | ActEv | FlagEv;

/** Last-writer-wins documents */
export interface Doc<T = unknown> {
  key: string; // "person:<id>" | "course:<id>"
  v: T;
  at: number;
  dev: string;
  del?: boolean;
}

export type UiLang = 'cs' | 'sl' | 'en';

export interface Person {
  id: string;
  name: string;
  color: string;
  ui: UiLang;
}

export interface Course {
  id: string;
  person: string;
  pack: string;
  level: Level;
  newPerDay: number;
  minutes: number;
  weeklyGoal: number;
  created: number;
}
