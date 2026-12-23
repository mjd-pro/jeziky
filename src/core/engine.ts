import { createEmptyCard, fsrs, State, type Card, type Grade } from 'ts-fsrs';
import type {
  ActEv, ActKind, Course, Drill, Ev, Grammar, Level, Pack, PackItem, Rating, Reading, Resource, ResourceType,
  ReviewMode, Speaking, Unit,
} from './types';
import { LEVELS } from './types';
import { addDays, dayKey, endOfDay, hash, seededShuffle, weekday } from './util';
import { pickListening, type ListenTask } from './listening';

// Deterministic scheduler (no fuzz) → every device that replays the same review log gets the same state.
export const scheduler = fsrs({
  enable_fuzz: false,
  enable_short_term: true,
  request_retention: 0.9,
  maximum_interval: 3 * 365,
});

export interface ItemState {
  card: Card;
  reviews: number;
  lapses: number;
  first: number;
  last: number;
  lastRating: Rating;
}

export function applyRating(card: Card, r: Rating, ts: number): Card {
  return scheduler.next(card, new Date(ts), r as Grade).card;
}

/** Rebuild every item's scheduling state from the (time-ordered) review log. */
export function replay(events: Ev[]): Map<string, ItemState> {
  const m = new Map<string, ItemState>();
  for (const e of events) {
    if (e.k !== 'rev') continue;
    let st = m.get(e.item);
    if (!st) {
      st = { card: createEmptyCard(new Date(e.ts)), reviews: 0, lapses: 0, first: e.ts, last: e.ts, lastRating: e.r };
      m.set(e.item, st);
    }
    // a review older than the previous one (clock skew between devices) is applied at the previous time
    const ts = Math.max(e.ts, st.last);
    st.card = applyRating(st.card, e.r, ts);
    st.reviews++;
    if (e.r === 1 && e.m !== 'intro' && st.reviews > 1) st.lapses++;
    st.last = ts;
    st.lastRating = e.r;
  }
  return m;
}

export const isLearned = (st?: ItemState) => !!st && st.card.state === State.Review;
export const isMastered = (st?: ItemState) => !!st && st.card.state === State.Review && st.card.stability >= 21;

// ---------------------------------------------------------------------------
// Course view: everything the UI needs, derived from the event log
// ---------------------------------------------------------------------------
export interface DayStat {
  reviews: number;
  newItems: number;
  acts: number;
  session: boolean;
}

export interface CourseView {
  course: Course;
  pack: Pack;
  states: Map<string, ItemState>;
  drills: Map<string, { ok: boolean; ts: number }[]>;
  acts: ActEv[];
  flags: { item: string; text: string; ts: number }[];
  days: Map<string, DayStat>;
}

export function computeView(course: Course, pack: Pack, events: Ev[]): CourseView {
  const states = replay(events);
  const drills = new Map<string, { ok: boolean; ts: number }[]>();
  const acts: ActEv[] = [];
  const flags: CourseView['flags'] = [];
  const days = new Map<string, DayStat>();
  const day = (ts: number) => {
    const k = dayKey(ts);
    let d = days.get(k);
    if (!d) days.set(k, (d = { reviews: 0, newItems: 0, acts: 0, session: false }));
    return d;
  };
  for (const e of events) {
    if (e.k === 'rev') {
      const d = day(e.ts);
      d.reviews++;
      if (e.m === 'intro') d.newItems++;
    } else if (e.k === 'drill') {
      const a = drills.get(e.drill) ?? [];
      a.push({ ok: e.ok, ts: e.ts });
      drills.set(e.drill, a);
    } else if (e.k === 'act') {
      acts.push(e);
      const d = day(e.ts);
      d.acts++;
      if (e.a === 'session') d.session = true;
    } else if (e.k === 'flag') flags.push({ item: e.item, text: e.text, ts: e.ts });
  }
  return { course, pack, states, drills, acts, flags, days };
}

export function actDone(v: CourseView, a: ActKind, ref: string) {
  return v.acts.some((x) => x.a === a && x.ref === ref);
}
/** The most recent record of a task, e.g. to show a speaking task's saved answer. */
export function lastAct(v: CourseView, a: ActKind, ref: string): ActEv | undefined {
  let best: ActEv | undefined;
  for (const x of v.acts) if (x.a === a && x.ref === ref && (!best || x.ts >= best.ts)) best = x;
  return best;
}
/** Grammar topics, readings and speaking tasks of a unit, and how many are done (Library, B-002). */
export function unitTasks(v: CourseView, u: Unit) {
  const done =
    u.grammar.filter((g) => actDone(v, 'grammar', g.id)).length +
    u.reading.filter((r) => actDone(v, 'reading', r.id)).length +
    u.speaking.filter((s) => actDone(v, 'speaking', s.id)).length;
  return { total: u.grammar.length + u.reading.length + u.speaking.length, done };
}
export function actToday(v: CourseView, a: ActKind, now: number) {
  const today = dayKey(now);
  return v.acts.some((x) => x.a === a && dayKey(x.ts) === today);
}

// ---------------------------------------------------------------------------
// Learning order and progress
// ---------------------------------------------------------------------------
const levelIdx = (l: Level) => LEVELS.indexOf(l);

/** Units in learning order: chosen level first, then the higher ones. */
export function learningUnits(v: CourseView): Unit[] {
  const li = levelIdx(v.course.level);
  return v.pack.units.filter((u) => levelIdx(u.level) >= li);
}

/** The unit the learner is currently working through (first one with unseen items). */
export function frontierUnit(v: CourseView): Unit | undefined {
  const units = learningUnits(v);
  return units.find((u) => u.items.some((i) => !v.states.has(i.id))) ?? units[units.length - 1];
}

export function unitsUpToFrontier(v: CourseView): Unit[] {
  const units = learningUnits(v);
  const f = frontierUnit(v);
  const idx = f ? units.indexOf(f) : units.length - 1;
  return units.slice(0, idx + 1);
}

export function nextNewItems(v: CourseView, n: number): PackItem[] {
  const out: PackItem[] = [];
  for (const u of learningUnits(v)) {
    for (const it of u.items) {
      if (out.length >= n) return out;
      if (!v.states.has(it.id)) out.push(it);
    }
  }
  return out;
}

export interface LevelProgress {
  level: Level;
  total: number;
  seen: number;
  learned: number;
  mastered: number;
}

export function levelProgress(v: CourseView): LevelProgress[] {
  return LEVELS.map((level) => {
    const items = v.pack.units.filter((u) => u.level === level).flatMap((u) => u.items);
    let seen = 0, learned = 0, mastered = 0;
    for (const it of items) {
      const st = v.states.get(it.id);
      if (st) seen++;
      if (isLearned(st)) learned++;
      if (isMastered(st)) mastered++;
    }
    return { level, total: items.length, seen, learned, mastered };
  });
}

export function unitProgress(v: CourseView, u: Unit) {
  let seen = 0, learned = 0;
  for (const it of u.items) {
    const st = v.states.get(it.id);
    if (st) seen++;
    if (isLearned(st)) learned++;
  }
  return { total: u.items.length, seen, learned };
}

// ---------------------------------------------------------------------------
// Daily session
// ---------------------------------------------------------------------------
export interface QueueCard {
  item: PackItem;
  isNew: boolean;
}

export interface SessionPlan {
  cards: QueueCard[];
  due: number;
  fresh: number;
  grammar?: { unit: Unit; grammar: Grammar; mode: 'learn' | 'review'; drills: Drill[] };
  reading?: { unit: Unit; reading: Reading };
  speaking?: { unit: Unit; speaking: Speaking };
  /** F-001: four sentences to hear; ref of the recorded act = their item ids */
  listening?: ListenTask[];
  resource?: Resource;
  estMinutes: number;
}

export function dueItems(v: CourseView, now: number): PackItem[] {
  const horizon = endOfDay(now);
  const due: { it: PackItem; due: number }[] = [];
  for (const [id, st] of v.states) {
    const it = v.pack.itemById.get(id);
    if (!it) continue; // item removed from pack
    const d = st.card.due.getTime();
    if (d <= horizon) due.push({ it, due: d });
  }
  return due.sort((a, b) => a.due - b.due).map((x) => x.it);
}

export function newIntroducedToday(v: CourseView, now: number) {
  return v.days.get(dayKey(now))?.newItems ?? 0;
}

export interface PlanOptions {
  extraNew?: number; // "more practice" after the daily session
  includeExtras?: boolean; // grammar/reading/speaking/resource (default true)
}

export function buildSession(v: CourseView, now: number, opts: PlanOptions = {}): SessionPlan {
  const includeExtras = opts.includeExtras ?? true;
  // reviews capped by the time budget (≈ 8 s per review, new cards ≈ 25 s)
  const budget = v.course.minutes * 60;
  const dueAll = dueItems(v, now);
  const maxReviews = Math.max(20, Math.floor((budget * 0.6) / 8));
  const due = dueAll.slice(0, maxReviews);

  const remainingNew = Math.max(0, v.course.newPerDay - newIntroducedToday(v, now)) + (opts.extraNew ?? 0);
  // if there is a big backlog, slow down new material
  const newCount = dueAll.length > maxReviews ? Math.min(remainingNew, 3) : remainingNew;
  const fresh = nextNewItems(v, newCount);

  // interleave: 1 new card after every 3 reviews (new cards come early if there are few reviews)
  const cards: QueueCard[] = [];
  const reviews = due.map((item) => ({ item, isNew: false }));
  const news = fresh.map((item) => ({ item, isNew: true }));
  while (reviews.length || news.length) {
    for (let i = 0; i < 3 && reviews.length; i++) cards.push(reviews.shift()!);
    if (news.length) cards.push(news.shift()!);
  }

  const plan: SessionPlan = { cards, due: due.length, fresh: fresh.length, estMinutes: 0 };
  if (includeExtras) {
    if (!actToday(v, 'grammar', now)) plan.grammar = pickGrammar(v, now);
    if (!actToday(v, 'listening', now)) plan.listening = pickListening(v, now);
    if (!actToday(v, 'reading', now)) plan.reading = pickReading(v);
    if (!actToday(v, 'speaking', now)) plan.speaking = pickSpeaking(v, now);
    plan.resource = pickResource(v, now);
  }
  plan.estMinutes = Math.max(
    1,
    Math.round(
      (due.length * 8 + fresh.length * 30 + (plan.grammar ? 180 : 0) + (plan.listening ? 120 : 0) + (plan.reading ? 240 : 0) + (plan.speaking ? 150 : 0)) / 60,
    ),
  );
  return plan;
}

export function pickGrammar(v: CourseView, now: number): SessionPlan['grammar'] {
  const units = unitsUpToFrontier(v);
  for (const u of units)
    for (const g of u.grammar) if (!actDone(v, 'grammar', g.id)) return { unit: u, grammar: g, mode: 'learn', drills: g.drills };
  // everything learned → short review of drills: wrong last time first, then the longest ago
  const pool: { unit: Unit; grammar: Grammar; d: Drill; score: number }[] = [];
  for (const u of units)
    for (const g of u.grammar)
      for (const d of g.drills) {
        const h = v.drills.get(d.id);
        const last = h?.[h.length - 1];
        const score = !last ? 0 : last.ok ? last.ts : -1e15 + last.ts;
        pool.push({ unit: u, grammar: g, d, score });
      }
  if (!pool.length) return undefined;
  pool.sort((a, b) => a.score - b.score || hash(a.d.id + dayKey(now)) - hash(b.d.id + dayKey(now)));
  const top = pool.slice(0, 5);
  return { unit: top[0].unit, grammar: top[0].grammar, mode: 'review', drills: top.map((x) => x.d) };
}

export function pickReading(v: CourseView): SessionPlan['reading'] {
  for (const u of unitsUpToFrontier(v)) {
    const p = unitProgress(v, u);
    if (p.seen / p.total < 0.5) continue;
    for (const r of u.reading) if (!actDone(v, 'reading', r.id)) return { unit: u, reading: r };
  }
  return undefined;
}

export function pickSpeaking(v: CourseView, now: number): SessionPlan['speaking'] {
  const units = unitsUpToFrontier(v);
  for (const u of units) {
    if (unitProgress(v, u).seen === 0) continue;
    for (const s of u.speaking) if (!actDone(v, 'speaking', s.id)) return { unit: u, speaking: s };
  }
  // all done → repeat the one done longest ago (at least two weeks)
  let best: { u: Unit; s: Speaking; ts: number } | undefined;
  for (const u of units)
    for (const s of u.speaking) {
      const ts = Math.max(...v.acts.filter((a) => a.a === 'speaking' && a.ref === s.id).map((a) => a.ts));
      if (now - ts > 14 * 86400_000 && (!best || ts < best.ts)) best = { u, s, ts };
    }
  return best && { unit: best.u, speaking: best.s };
}

const TYPE_ROTATION: ResourceType[] = ['listen', 'read', 'watch', 'speak'];

export function resourceCandidates(v: CourseView): Resource[] {
  const li = levelIdx(v.course.level);
  const exact = v.pack.resources.filter((r) => r.levels.includes(v.course.level));
  const near = v.pack.resources.filter(
    (r) => !r.levels.includes(v.course.level) && r.levels.some((l) => Math.abs(levelIdx(l) - li) === 1),
  );
  return [...exact, ...near];
}

/** Today's tip: rotates listen → read → watch → speak; avoids tips done in the last 30 days. `skip` cycles alternatives. */
export function pickResource(v: CourseView, now: number, skip = 0): Resource | undefined {
  const today = dayKey(now);
  const all = resourceCandidates(v);
  if (!all.length) return undefined;
  const recent = new Set(v.acts.filter((a) => a.a === 'resource' && now - a.ts < 30 * 86400_000).map((a) => a.ref));
  const dayNo = Math.floor(new Date(today + 'T12:00:00').getTime() / 86400_000);
  const order: Resource[] = [];
  for (let k = 0; k < TYPE_ROTATION.length; k++) {
    const type = TYPE_ROTATION[(dayNo + k) % TYPE_ROTATION.length];
    const ofType = all.filter((r) => r.type === type);
    const fresh = ofType.filter((r) => !recent.has(r.id));
    order.push(...seededShuffle(fresh, today + v.course.id + type), ...seededShuffle(ofType.filter((r) => recent.has(r.id)), today + type));
  }
  const uniq = [...new Map(order.map((r) => [r.id, r])).values()];
  return uniq[skip % uniq.length];
}

// ---------------------------------------------------------------------------
// Card presentation mode
// ---------------------------------------------------------------------------
export function chooseMode(st: ItemState | undefined, itemId: string, ttsAvailable: boolean): ReviewMode {
  if (!st) return 'intro';
  const c = st.card;
  if (c.state !== State.Review || c.stability < 3) return 'recog';
  const h = hash(itemId + ':' + st.reviews) % 3;
  if (h === 0) return 'produce';
  if (h === 1) return c.stability < 15 ? 'recog' : 'produce';
  return ttsAvailable ? 'listen' : 'produce';
}

/** After a rating: should the card come back in this session? (learning steps of minutes) */
export function comesBackToday(card: Card, now: number): boolean {
  return card.due.getTime() - now < 30 * 60_000;
}

// ---------------------------------------------------------------------------
// Light gamification: streak with rest days, weekly goal, calendar
// ---------------------------------------------------------------------------
export function dayDone(d?: DayStat) {
  return !!d && (d.session || d.reviews >= 10);
}

export interface StreakInfo {
  count: number;
  doneToday: boolean;
  restDays: string[]; // forgiven days inside the current streak
  best: number;
}

/**
 * Streak = consecutive practice days. One missed day per 7 days is forgiven automatically
 * ("rest day") — two missed days in a row, or two within a week, end the streak.
 */
export function streak(v: CourseView, now: number): StreakInfo {
  const today = dayKey(now);
  const done = (k: string) => dayDone(v.days.get(k));
  const doneToday = done(today);
  const walk = (start: string) => {
    let d = start, count = 0, i = 0, lastRest = -100, prevMiss = false;
    const rests: { day: string; i: number }[] = [];
    let lastDoneI = -1;
    for (; i < 5000; i++, d = addDays(d, -1)) {
      if (done(d)) {
        count++;
        prevMiss = false;
        lastDoneI = i;
        continue;
      }
      if (prevMiss || i - lastRest < 7) break;
      rests.push({ day: d, i });
      lastRest = i;
      prevMiss = true;
    }
    return { count, rests: rests.filter((r) => r.i < lastDoneI).map((r) => r.day) };
  };
  const cur = walk(doneToday ? today : addDays(today, -1));
  // best streak ever (scan all practice days)
  let best = cur.count;
  const keys = [...v.days.keys()].filter((k) => done(k)).sort();
  for (const k of keys) {
    if (done(addDays(k, 1))) continue; // only evaluate streak ends
    best = Math.max(best, walk(k).count);
  }
  return { count: cur.count, doneToday, restDays: cur.rests, best };
}

export function weekProgress(v: CourseView, now: number) {
  const today = dayKey(now);
  const monday = addDays(today, -weekday(today));
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const done = days.map((d) => dayDone(v.days.get(d)));
  return { days, done, count: done.filter(Boolean).length, goal: v.course.weeklyGoal, todayIdx: weekday(today) };
}

/** Last `weeks` weeks of activity, Monday-aligned, for a small calendar heatmap. */
export function calendar(v: CourseView, now: number, weeks = 16) {
  const today = dayKey(now);
  const start = addDays(today, -weekday(today) - (weeks - 1) * 7);
  return Array.from({ length: weeks * 7 }, (_, i) => {
    const day = addDays(start, i);
    const s = v.days.get(day);
    const score = s ? s.reviews + s.acts * 5 : 0;
    return { day, score, done: dayDone(s), future: day > today };
  });
}

export function totals(v: CourseView) {
  let learned = 0, mastered = 0, seen = 0;
  for (const st of v.states.values()) {
    seen++;
    if (isLearned(st)) learned++;
    if (isMastered(st)) mastered++;
  }
  let reviews = 0, minutesApprox = 0;
  for (const d of v.days.values()) {
    reviews += d.reviews;
    minutesApprox += d.reviews * 8 + d.acts * 120;
  }
  return { seen, learned, mastered, reviews, minutes: Math.round(minutesApprox / 60) };
}
