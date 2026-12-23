// Small helpers for the direction-B Home and session header (openspec/specs/look).

/** Greeting for the hour of day: before 10 morning, from 18 evening, otherwise day. */
export function greetingKey(hour: number): 'greetMorning' | 'greetDay' | 'greetEvening' {
  return hour < 10 && hour >= 4 ? 'greetMorning' : hour >= 18 || hour < 4 ? 'greetEvening' : 'greetDay';
}

/** "Středa 23. prosince": weekday, day and month in the UI language, first letter capitalised. */
export function dateLabel(lang: string, ts: number): string {
  const s = new Date(ts).toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'long' });
  return s.charAt(0).toLocaleUpperCase(lang) + s.slice(1);
}

/** Session header chips: done steps as checks, the current step, the next one, and "+N" for the rest. */
export function stepChips(total: number, idx: number): { done: number; current: number; next: number | null; more: number } {
  const current = Math.max(0, Math.min(idx, total - 1));
  const next = current + 1 < total ? current + 1 : null;
  return { done: current, current, next, more: Math.max(0, total - current - 2) };
}
