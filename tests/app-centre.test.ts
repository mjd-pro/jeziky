// SDK migration (openspec/changes/sdk-migration, spec app-centre): heartbeat, control pipe, recents, open-course.
// Type-checked with tsconfig.node.json (it imports the SDK, which needs Node + Electron types).
import { describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { validateManifest } from '@lutrik/sdk';
import { buildLaunchArgs, controlAddress, readHeartbeat, readRecents, RECENTS_MAX, sendControl } from '@lutrik/sdk/shared';
import { createAppCentre, parseOpenCourse, recentCourseItem } from '../electron/appCentre';
import { manifest, OPEN_COURSE } from '../src/plugin/manifest';

const root = path.join(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'jeziky-lutrik-'));

function centre(rootDir: string, over: Partial<Parameters<typeof createAppCentre>[0]> = {}) {
  const opened: unknown[] = [];
  const save = vi.fn();
  const quit = vi.fn();
  const c = createAppCentre({
    manifest,
    packaged: true,
    platform: 'win32',
    env: {},
    execPath: 'C:\\Program Files\\Jeziky\\Jeziky.exe',
    root: rootDir,
    openCourse: (x) => opened.push(x),
    save,
    quit,
    log: () => {},
    ...over,
  });
  return { c, opened, save, quit };
}

describe('manifest and packaging', () => {
  it('is a valid apiVersion 2 manifest with the package version', () => {
    expect(validateManifest(manifest)).toEqual([]);
    expect(manifest.id).toBe('jeziky');
    expect(manifest.version).toBe(pkg.version);
    expect(OPEN_COURSE).toBe('jeziky/open-course');
  });
  it('requires OpenSpec and checks it before every dist build', () => {
    expect(pkg.lutrik).toEqual({ openspec: 'required' });
    expect(pkg.scripts['check:openspec']).toBe('lutrik-openspec');
    for (const k of ['dist:win', 'dist:mac', 'dist:linux']) expect(pkg.scripts[k]).toMatch(/^npm run check:openspec && /);
    expect(pkg.build.appId).toBe('si.lutrik.jeziky');
  });
});

describe('recent course items', () => {
  it('builds one line items that open the course', () => {
    const it0 = recentCourseItem({ personId: 'p1', courseId: 'c1', title: 'čeština →\nslovinština · A1', detail: ' Kaja ' }, new Date('2026-12-23T10:00:00Z'))!;
    expect(it0).toEqual({
      id: 'p1:c1',
      title: 'čeština → slovinština · A1',
      detail: 'Kaja',
      when: '2026-12-23T10:00:00.000Z',
      open: { action: 'jeziky/open-course', payload: { personId: 'p1', courseId: 'c1' } },
    });
  });
  it('rejects reports without ids or title', () => {
    expect(recentCourseItem({ personId: '', courseId: 'c1', title: 'x' })).toBeNull();
    expect(recentCourseItem({ personId: 'p1', courseId: 'c1', title: '  ' })).toBeNull();
    expect(parseOpenCourse({ personId: 'p1', courseId: '../x' })).toBeNull();
    expect(parseOpenCourse('nope')).toBeNull();
  });
});

describe('app centre glue', () => {
  it('writes the heartbeat on start and stoppedAt on quit', async () => {
    const dir = tmp();
    const { c } = centre(dir);
    await c.start();
    const hb = readHeartbeat('jeziky', dir)!;
    expect(hb).toMatchObject({ id: 'jeziky', version: pkg.version, installKind: 'nsis', platform: 'win32', pid: process.pid });
    expect(hb.stoppedAt).toBeUndefined();
    c.stop();
    expect(readHeartbeat('jeziky', dir)!.stoppedAt).toBeTruthy();
  });

  it('portable exe is reported as portable', async () => {
    const dir = tmp();
    const { c } = centre(dir, { env: { PORTABLE_EXECUTABLE_FILE: 'D:\\Jeziky-0.3.0-portable.exe' } });
    await c.start();
    expect(readHeartbeat('jeziky', dir)).toMatchObject({ installKind: 'portable', exePath: 'D:\\Jeziky-0.3.0-portable.exe' });
    c.stop();
  });

  it('never throws when the shared folder is not writable', async () => {
    const dir = tmp();
    const file = path.join(dir, 'not-a-folder');
    fs.writeFileSync(file, 'x');
    const { c } = centre(file);
    await expect(c.start()).resolves.toBeUndefined();
    expect(c.sessionDone({ personId: 'p1', courseId: 'c1', title: 'x' })).toBe(false);
    expect(() => c.stop()).not.toThrow();
  });

  it('keeps recent courses newest first, once each, at most 10, and republishes them', async () => {
    const dir = tmp();
    const { c } = centre(dir);
    for (let i = 0; i < 12; i++) {
      c.sessionDone({ personId: 'p1', courseId: `c${i}`, title: `Course ${i}`, detail: 'Kaja' });
      await new Promise((r) => setTimeout(r, 2)); // distinct timestamps
    }
    c.sessionDone({ personId: 'p1', courseId: 'c5', title: 'Course 5', detail: 'Kaja' });
    const list = readRecents('jeziky', dir)!.kinds.courses;
    expect(list).toHaveLength(RECENTS_MAX);
    expect(list[0].id).toBe('p1:c5');
    expect(list.filter((x) => x.id === 'p1:c5')).toHaveLength(1);
    c.stop();

    // next start (e.g. after an update): the list is still there and published again
    const again = centre(dir, { manifest: { ...manifest, version: '9.9.9' } });
    await again.c.start();
    expect(readRecents('jeziky', dir)).toMatchObject({ version: '9.9.9' });
    expect(again.c.recents()[0].id).toBe('p1:c5');
    again.c.stop();
  });

  it('runs open-course from launch arguments and refuses other actions', () => {
    const { c, opened } = centre(tmp());
    expect(c.handleArgv(['--foo'])).toBeNull();
    expect(c.handleArgv(buildLaunchArgs('jeziky/open-course', { personId: 'p1', courseId: 'c1' }))).toEqual({ ok: true });
    expect(opened).toEqual([{ personId: 'p1', courseId: 'c1' }]);
    expect(c.handleArgv(buildLaunchArgs('geotagger/geotag-files', { paths: [] }))).toEqual({ ok: false, reason: 'not-installed' });
    expect(c.handleArgv(buildLaunchArgs('jeziky/open-course', { personId: 1 }))).toEqual({ ok: false, reason: 'rejected' });
    expect(opened).toHaveLength(1);
  });

  it('answers ping, actions and before-update on the control pipe', async () => {
    const dir = tmp();
    // unique pipe per test run (named pipes are per user on Windows)
    const m = { ...manifest, id: `jeziky-t${process.pid % 100000}` };
    const { c, opened, save, quit } = centre(dir, { manifest: m, platform: process.platform });
    await c.start();
    const addr = controlAddress(m.id, process.platform, dir);
    expect(readHeartbeat(m.id, dir)!.control).toBe(addr);
    expect(await sendControl(addr, { type: 'ping' })).toMatchObject({ ok: true, id: m.id, version: pkg.version });
    // the action id is checked against jeziky/open-course, so a renamed test app refuses it like any foreign action
    expect(await sendControl(addr, { type: 'action', action: 'jeziky/open-course', payload: { personId: 'p1', courseId: 'c1' } })).toMatchObject({ ok: true });
    expect(opened).toHaveLength(1);
    expect(await sendControl(addr, { type: 'before-update', version: '0.3.0' })).toEqual({ ok: true });
    expect(save).toHaveBeenCalledOnce();
    await new Promise((r) => setTimeout(r, 300));
    expect(quit).toHaveBeenCalledOnce();
    c.stop();
  });
});
