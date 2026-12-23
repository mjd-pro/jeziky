import { createContext, useContext, useMemo, useSyncExternalStore } from 'react';
import type { Store } from '../core/store';
import type { Syncer } from '../sync/client';
import type { Course, Person, UiLang } from '../core/types';
import { makeT, type T } from '../i18n';
import { computeView, type CourseView } from '../core/engine';
import { getPack } from '../packs';

export type Screen =
  | { name: 'people' }
  | { name: 'person'; personId?: string }
  | { name: 'home' }
  | { name: 'session'; extra?: boolean }
  | { name: 'library'; unitId?: string }
  | { name: 'sync' }
  | { name: 'settings' }
  | { name: 'stats' }
  | { name: 'tools' };

export interface AppCtx {
  store: Store;
  syncer: Syncer;
  nav: (s: Screen) => void;
  toast: (msg: string) => void;
  person?: Person;
  course?: Course;
  setPerson: (id: string | undefined) => void;
  setCourse: (id: string) => void;
}

export const Ctx = createContext<AppCtx>(null as unknown as AppCtx);
export const useApp = () => useContext(Ctx);

export function useStoreVersion(store: Store) {
  return useSyncExternalStore(
    (cb) => store.subscribe(cb),
    () => store.version,
  );
}

export function useSyncState(syncer: Syncer) {
  return useSyncExternalStore(
    (cb) => syncer.subscribe(cb),
    () => syncer.state,
  );
}

export function useT(): { t: T; lang: UiLang } {
  const { person } = useApp();
  const lang = person?.ui ?? 'cs';
  return useMemo(() => ({ t: makeT(lang), lang }), [lang]);
}

/** Derived course view, recomputed when the store changes. */
export function useCourseView(): CourseView | undefined {
  const { store, course } = useApp();
  const version = useStoreVersion(store);
  return useMemo(() => {
    if (!course) return undefined;
    const pack = getPack(course.pack);
    if (!pack) return undefined;
    return computeView(course, pack, store.courseEvents(course.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course, version]);
}
