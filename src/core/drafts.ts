/**
 * Unfinished written answers (speaking tasks), kept on this device until the task is finished (B-002).
 * Once finished, the text travels with the task's `act` event instead.
 */
type KV = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const key = (course: string, ref: string) => `jeziky:draft:${course}:${ref}`;
const defaultStore = (): KV | undefined => (typeof localStorage === 'undefined' ? undefined : localStorage);

export function loadDraft(course: string, ref: string, kv: KV | undefined = defaultStore()): string | undefined {
  try {
    return kv?.getItem(key(course, ref)) ?? undefined;
  } catch {
    return undefined;
  }
}

export function saveDraft(course: string, ref: string, text: string, kv: KV | undefined = defaultStore()) {
  try {
    if (text.trim()) kv?.setItem(key(course, ref), text);
    else kv?.removeItem(key(course, ref));
  } catch {
    /* storage full or blocked: the text stays on screen */
  }
}
