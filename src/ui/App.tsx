import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { desktop, platform } from '../platform';
import type { Store } from '../core/store';
import type { Syncer } from '../sync/client';
import { Ctx, useStoreVersion, type AppCtx, type Screen } from './ctx';
import { People } from './People';
import { PersonSetup } from './PersonSetup';
import { Home } from './Home';
import { Session } from './Session';
import { Library } from './Library';
import { SyncScreen } from './SyncScreen';
import { Settings } from './Settings';
import { ToolsScreen } from './Tools';
import { Stats } from './Stats';
import { ReportFooter } from './common';
import { BottomBar } from './BottomBar';
import { mainTabOf } from './nav';
import { setReportContext } from '../core/report';
import { schemeOf } from '../core/schemes';
import { courseToOpen } from '../core/recent';

function applyTheme(theme: 'auto' | 'light' | 'dark' | undefined, scheme: unknown) {
  const dark = theme === 'dark' || (theme !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.documentElement.dataset.scheme = schemeOf(scheme);
}

export function App({ store, syncer }: { store: Store; syncer: Syncer }) {
  const version = useStoreVersion(store);
  const [screen, setScreen] = useState<Screen>({ name: 'people' });
  const [toastMsg, setToast] = useState<string | null>(null);
  const [booted, setBooted] = useState(false);

  const persons = useMemo(() => store.persons(), [store, version]);
  const person = persons.find((p) => p.id === store.meta.lastPerson);
  const courses = useMemo(() => (person ? store.courses(person.id) : []), [store, person, version]);
  const course = courses.find((c) => c.id === store.meta.lastCourse) ?? courses[0];

  useEffect(() => {
    applyTheme(store.meta.theme, store.meta.scheme);
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const fn = () => applyTheme(store.meta.theme, store.meta.scheme);
    mq.addEventListener('change', fn);
    return () => mq.removeEventListener('change', fn);
  }, [store, version]);

  // Top bar sits on the glow until the page scrolls (navigation spec, sticky top bar).
  useEffect(() => {
    const fn = () => {
      const on = window.scrollY > 8;
      if (on) document.documentElement.dataset.scrolled = '';
      else delete document.documentElement.dataset.scrolled;
    };
    fn();
    window.addEventListener('scroll', fn, { passive: true });
    return () => window.removeEventListener('scroll', fn);
  }, [screen]);

  // start where we left off
  useEffect(() => {
    if (booted) return;
    setBooted(true);
    if (person && course) setScreen({ name: 'home' });
  }, [booted, person, course]);

  // Lutrik App Centre (desktop): a recent course was opened → that person's course; unknown ids are ignored
  useEffect(() => {
    if (!desktop?.onOpenCourse) return;
    return desktop.onOpenCourse((req) => {
      const c = courseToOpen(req, store.persons(), (id) => store.courses(id));
      if (!c) return;
      void store.saveMeta({ lastPerson: c.personId, lastCourse: c.courseId });
      setScreen({ name: 'home' });
      window.scrollTo(0, 0);
    });
  }, [store]);

  useEffect(() => {
    document.documentElement.lang = person?.ui ?? 'cs';
  }, [person]);

  const toast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((m) => (m === msg ? null : m)), 2600);
  }, []);

  const nav = useCallback((s: Screen) => {
    setScreen(s);
    window.scrollTo(0, 0);
  }, []);

  // Android hardware back button: go up one level, leave the app from the top screens
  const screenRef = useRef(screen);
  screenRef.current = screen;
  useEffect(() => {
    if (platform !== 'android') return;
    /** returns 'exit' when the app should go to the background */
    const back = () => {
      const s = screenRef.current;
      if (s.name === 'library' && s.unitId) nav({ name: 'library' });
      else if (s.name === 'people' || (s.name === 'home' && person)) return 'exit';
      else nav(person && course ? { name: 'home' } : { name: 'people' });
      return 'stay';
    };
    window.__jezikBack = back; // android-lite shell
    if (window.JezikAndroid) return;
    const h = CapApp.addListener('backButton', () => {
      if (back() === 'exit') void CapApp.minimizeApp();
    });
    return () => void h.then((x) => x.remove());
  }, [nav, person, course]);

  // where is the user? (used by "report a bug")
  useEffect(() => {
    setReportContext(
      {
        screen: screen.name,
        course: course ? `${course.pack} (${course.id})` : undefined,
        level: course?.level,
        uiLang: person?.ui,
      },
    ); // merged (children's effects run first and add details; they clean up their own keys)
  }, [screen, course, person]);

  const ctx: AppCtx = {
    store,
    syncer,
    nav,
    toast,
    person,
    course,
    setPerson: (id) => void store.saveMeta({ lastPerson: id }),
    setCourse: (id) => void store.saveMeta({ lastCourse: id }),
  };

  // a person disappeared (deleted on another device) → back to the list
  const needsPerson = ['home', 'session', 'library', 'stats', 'tools'].includes(screen.name);
  const view =
    needsPerson && (!person || !course) ? (
      <People />
    ) : screen.name === 'people' ? (
      <People />
    ) : screen.name === 'person' ? (
      <PersonSetup personId={screen.personId} />
    ) : screen.name === 'home' ? (
      <Home />
    ) : screen.name === 'session' ? (
      <Session extra={screen.extra} />
    ) : screen.name === 'library' ? (
      <Library unitId={screen.unitId} />
    ) : screen.name === 'sync' ? (
      <SyncScreen />
    ) : screen.name === 'settings' ? (
      <Settings />
    ) : screen.name === 'tools' ? (
      <ToolsScreen />
    ) : (
      <Stats />
    );

  const tab = mainTabOf(screen, !!person && !!course);

  return (
    <Ctx.Provider value={ctx}>
      <div className={(tab ? 'app has-bar' : 'app') + (screen.name === 'home' && person && course ? ' wide' : '')}>
        <div className={screen.name === 'home' ? 'glow' : 'glow short'} aria-hidden="true" />
        {view}
        <ReportFooter />
      </div>
      {tab && <BottomBar current={tab} />}
      {toastMsg && <div className="toast">{toastMsg}</div>}
    </Ctx.Provider>
  );
}
