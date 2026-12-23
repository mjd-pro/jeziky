/**
 * Jeziky ↔ Lutrik App Centre (SDK 2.12, openspec/specs/app-centre).
 *
 * Uses the SDK's shared pieces, not runStandalone (design D1): the same files and protocol as every Lutrik app —
 *   installed/jeziky.json   heartbeat on start, stoppedAt on a clean quit
 *   control pipe            ping · before-update (save, agree, quit) · action
 *   recents/jeziky.json     kind "courses", newest 10, republished on start
 *   --lutrik-action=jeziky/open-course --lutrik-payload=…   at start or on a second launch
 * Nothing here may stop the app from starting: every failure is only logged.
 * Electron-free so it can be tested in Node; electron/main.ts wires it up.
 */
import type { ActionRequest, ActionResult, InstalledHeartbeat, PluginManifest, RecentItem } from '@lutrik/sdk';
import { controlAddress, detectInstall, lutrikHome, parseLaunchArgs, RecentsStore, startControlServer, writeHeartbeat } from '@lutrik/sdk/shared';
import { OPEN_COURSE, RECENT_KIND } from '../src/plugin/manifest';

export interface OpenCourse {
  personId: string;
  courseId: string;
}

/** What the renderer reports after a finished session (texts already in the UI language). */
export interface SessionDone extends OpenCourse {
  title: string;
  detail?: string;
}

const ID = /^[A-Za-z0-9_-]{1,100}$/;

/** The person and course of an open-course payload, or null when it isn't one. */
export function parseOpenCourse(payload: unknown): OpenCourse | null {
  const p = payload as Partial<OpenCourse> | null | undefined;
  if (!p || typeof p !== 'object') return null;
  if (typeof p.personId !== 'string' || !ID.test(p.personId) || typeof p.courseId !== 'string' || !ID.test(p.courseId)) return null;
  return { personId: p.personId, courseId: p.courseId };
}

const oneLine = (s: unknown, max: number) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, max) : '');

/** A recent-courses item for a finished session, or null when the report is unusable. */
export function recentCourseItem(s: SessionDone, when = new Date()): RecentItem | null {
  const ids = parseOpenCourse(s);
  const title = oneLine(s?.title, 120);
  if (!ids || !title) return null;
  const detail = oneLine(s.detail, 160);
  return {
    id: `${ids.personId}:${ids.courseId}`,
    title,
    ...(detail ? { detail } : {}),
    when: when.toISOString(),
    open: { action: OPEN_COURSE, payload: { ...ids } },
  };
}

export interface AppCentreOptions {
  manifest: PluginManifest;
  packaged: boolean;
  platform?: NodeJS.Platform;
  env?: NodeJS.ProcessEnv;
  execPath: string;
  appPath?: string;
  /** Shared Lutrik folder; default lutrikHome() (LUTRIK_HOME overrides it). */
  root?: string;
  /** Open a course in the window (also brings the window to the front). */
  openCourse: (c: OpenCourse) => void;
  /** Save everything before the App Centre closes the app for an update. */
  save: () => void;
  /** Quit the app (after replying to the App Centre). */
  quit: () => void;
  log?: (msg: string, e?: unknown) => void;
}

export interface AppCentre {
  /** Heartbeat, control pipe, recents republish. Never throws. */
  start(): Promise<void>;
  /** Run a launch action from argv (first or second launch). Returns what happened, or null without one. */
  handleArgv(argv: string[]): ActionResult | null;
  /** Remember a finished session in recent courses. */
  sessionDone(s: SessionDone): boolean;
  recents(): RecentItem[];
  /** Clean quit: stoppedAt, close the pipe. Never throws. */
  stop(): void;
}

export function createAppCentre(o: AppCentreOptions): AppCentre {
  const log = o.log ?? ((m: string, e?: unknown) => console.warn(`[app-centre] ${m}`, e ?? ''));
  const root = o.root ?? lutrikHome();
  const platform = o.platform ?? process.platform;
  let heartbeat: InstalledHeartbeat | null = null;
  let control: { close(): void } | null = null;
  let store: RecentsStore | null = null;
  const getStore = () => {
    if (!store) store = new RecentsStore(o.manifest, root);
    return store;
  };

  function runAction(action: string, payload?: ActionRequest['payload']): ActionResult {
    if (action !== OPEN_COURSE) return { ok: false, reason: 'not-installed' }; // R4: only our own declared actions
    const c = parseOpenCourse(payload);
    if (!c) return { ok: false, reason: 'rejected' };
    o.openCourse(c);
    return { ok: true };
  }

  return {
    async start() {
      try {
        const s = getStore();
        s.set(RECENT_KIND, s.get(RECENT_KIND)); // republish with this version (after an update too)
      } catch (e) {
        log('recents not published', e);
      }
      const address = (() => {
        try { return controlAddress(o.manifest.id, platform, root); } catch { return null; }
      })();
      if (address) {
        try {
          control = await startControlServer(address, {
            info: () => ({ id: o.manifest.id, version: o.manifest.version }),
            beforeUpdate: async () => {
              try { o.save(); } catch (e) { log('save before update failed', e); }
              setTimeout(() => o.quit(), 200); // reply first, then close
              return true;
            },
            action: async (action, payload) => runAction(action, payload),
          });
        } catch (e) {
          log('control pipe not available', e);
        }
      }
      try {
        const where = detectInstall({ packaged: o.packaged, platform, env: o.env ?? process.env, execPath: o.execPath, appPath: o.appPath });
        heartbeat = {
          id: o.manifest.id,
          version: o.manifest.version,
          ...where,
          platform,
          startedAt: new Date().toISOString(),
          pid: process.pid,
          ...(control && address ? { control: address } : {}),
        };
        writeHeartbeat(heartbeat, root);
      } catch (e) {
        log('heartbeat not written', e);
      }
    },
    handleArgv(argv) {
      const launch = parseLaunchArgs(argv);
      return launch ? runAction(launch.action, launch.payload) : null;
    },
    sessionDone(s) {
      const item = recentCourseItem(s);
      if (!item) return false;
      try {
        const st = getStore();
        st.set(RECENT_KIND, [item, ...st.get(RECENT_KIND).filter((x) => x.id !== item.id)]);
        return true;
      } catch (e) {
        log('recent course not saved', e);
        return false;
      }
    },
    recents() {
      try { return getStore().get(RECENT_KIND); } catch { return []; }
    },
    stop() {
      try { control?.close(); } catch { /* quitting anyway */ }
      control = null;
      if (heartbeat) {
        try { writeHeartbeat({ ...heartbeat, stoppedAt: new Date().toISOString() }, root); } catch (e) { log('heartbeat not written', e); }
      }
    },
  };
}
