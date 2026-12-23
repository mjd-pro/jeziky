// M0 rename Jezik → Jeziky (openspec/changes/m0-rename-jeziky, spec app-identity).
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Store, MemoryBackend } from '../src/core/store';
import { Syncer, fetchTransport, remoteFromPair } from '../src/sync/client';
import { TOKEN_HEADER, pairUri, parsePairUri } from '../src/sync/protocol';
import { startHubServer } from '../electron/hubServer';
import { migrateUserData } from '../electron/migrate';

const root = path.join(__dirname, '..');
const read = (f: string) => fs.readFileSync(path.join(root, f), 'utf8');
const tmp = (p: string) => fs.mkdtempSync(path.join(os.tmpdir(), p));

/** A fake Jezik 0.1 data folder: database, local storage, hub file, plus caches and a lock. */
function oldFolder() {
  const dir = tmp('jezik-old-');
  fs.mkdirSync(path.join(dir, 'IndexedDB', 'file__0.indexeddb.leveldb'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'IndexedDB', 'file__0.indexeddb.leveldb', '000003.log'), 'kaja-progress');
  fs.mkdirSync(path.join(dir, 'Local Storage'));
  fs.writeFileSync(path.join(dir, 'Local State'), '{}');
  fs.mkdirSync(path.join(dir, 'Cache', 'Cache_Data'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'Cache', 'Cache_Data', 'big'), 'x');
  fs.mkdirSync(path.join(dir, 'Code Cache'));
  fs.writeFileSync(path.join(dir, 'lockfile'), '');
  return dir;
}

describe('desktop data folder migration', () => {
  it('copies data (not caches or locks) into an empty new folder and keeps the old one', () => {
    const old = oldFolder();
    const fresh = path.join(tmp('jeziky-'), 'Jeziky');
    expect(migrateUserData(old, fresh)).toBe('copied');
    expect(fs.readFileSync(path.join(fresh, 'IndexedDB', 'file__0.indexeddb.leveldb', '000003.log'), 'utf8')).toBe('kaja-progress');
    expect(fs.existsSync(path.join(fresh, 'Local Storage'))).toBe(true);
    expect(fs.existsSync(path.join(fresh, 'Local State'))).toBe(true);
    for (const n of ['Cache', 'Code Cache', 'lockfile']) expect(fs.existsSync(path.join(fresh, n)), n).toBe(false);
    // old folder untouched
    expect(fs.existsSync(path.join(old, 'IndexedDB', 'file__0.indexeddb.leveldb', '000003.log'))).toBe(true);
    expect(fs.existsSync(path.join(old, 'Cache'))).toBe(true);
  });

  it('never overwrites a folder that already has data', () => {
    const old = oldFolder();
    const fresh = tmp('jeziky-');
    fs.mkdirSync(path.join(fresh, 'IndexedDB'));
    fs.writeFileSync(path.join(fresh, 'IndexedDB', 'mine'), 'newer');
    expect(migrateUserData(old, fresh)).toBe('already-has-data');
    expect(fs.readdirSync(path.join(fresh, 'IndexedDB'))).toEqual(['mine']);
  });

  it('does nothing without old data, and copies into a folder Electron created empty', () => {
    expect(migrateUserData(path.join(tmp('none-'), 'Jezik'), tmp('jeziky-'))).toBe('no-old-data');
    const empty = tmp('jeziky-');
    fs.mkdirSync(path.join(empty, 'Crashpad'));
    expect(migrateUserData(oldFolder(), empty)).toBe('copied');
  });
});

describe('phone recovery through the hub', () => {
  it('a phone synced with Jezik 0.1 gets its data back on a fresh Jeziky install, even after the desktop moved folders', async () => {
    // Jezik 0.1 desktop hub with Kaja's old phone paired to it
    const oldDesk = tmp('jezik-desk-');
    const srv1 = await startHubServer({ dataDir: oldDesk, name: 'Matic PC', port: 47910 });
    const pair = { ...srv1.pairInfo(), addrs: [`127.0.0.1:${srv1.port}`] };
    const oldPhone = await new Store(new MemoryBackend()).init('old phone');
    await oldPhone.saveMeta({ remotes: [remoteFromPair(pair)] });
    await oldPhone.putDoc('person:k', { id: 'k', name: 'Kaja', color: '#3d9aa3', ui: 'cs' });
    await oldPhone.putDoc('course:k:cs-sl', { id: 'k:cs-sl', person: 'k', pack: 'cs-sl', level: 'A2' });
    await oldPhone.record({ k: 'rev', course: 'k:cs-sl', item: 'a1-01-001', r: 3, m: 'recog' } as never);
    await oldPhone.record({ k: 'act', course: 'k:cs-sl', a: 'session', ref: '2026-12-20' } as never);
    expect((await new Syncer(oldPhone, fetchTransport).syncAll()).lastError).toBeUndefined(); // step 1: sync first
    await srv1.close();

    // desktop updated to Jeziky: data folder migrated, hub keeps identity and pairing code
    const newDesk = path.join(tmp('jeziky-desk-'), 'Jeziky');
    expect(migrateUserData(oldDesk, newDesk)).toBe('copied');
    const srv2 = await startHubServer({ dataDir: newDesk, name: 'Matic PC', port: 47911 }); // own port: fetch pools the old socket
    expect(srv2.pairInfo().hubId).toBe(pair.hubId);
    expect(srv2.pairInfo().token).toBe(pair.token);

    // step 2–3: Jeziky installed on the phone (new app, empty), paired again with the same QR code
    const pairAgain = parsePairUri(pairUri({ ...srv2.pairInfo(), addrs: [`127.0.0.1:${srv2.port}`] }))!;
    const newPhone = await new Store(new MemoryBackend()).init('Kaja phone');
    await newPhone.saveMeta({ remotes: [remoteFromPair(pairAgain)] });
    expect((await new Syncer(newPhone, fetchTransport).syncAll()).lastError).toBeUndefined();
    expect(newPhone.persons().map((p) => p.name)).toEqual(['Kaja']);
    expect(newPhone.courses('k').map((c) => c.level)).toEqual(['A2']);
    expect(newPhone.events.size).toBe(2);
    await srv2.close();
  });
});

describe('name and ID', () => {
  it('uses Jeziky and si.lutrik.jeziky everywhere, one version on every platform', () => {
    const pkg = JSON.parse(read('package.json'));
    expect([pkg.productName, pkg.build.productName, pkg.build.appId]).toEqual(['Jeziky', 'Jeziky', 'si.lutrik.jeziky']);
    const v = String(pkg.version).replace(/\./g, '\\.');
    expect(JSON.parse(read('capacitor.config.json'))).toMatchObject({ appId: 'si.lutrik.jeziky', appName: 'Jeziky' });
    expect(read('android/app/build.gradle')).toMatch(new RegExp(`applicationId "si\\.lutrik\\.jeziky"[\\s\\S]*versionName "${v}"`));
    expect(read('android-lite/AndroidManifest.xml')).toMatch(new RegExp(`package="si\\.lutrik\\.jeziky"[\\s\\S]*versionName="${v}"[\\s\\S]*android:label="Jeziky"`));
    expect(read('index.html')).toContain('<title>Jeziky</title>');
  });

  it('keeps the internal jezik names so 0.1 devices and backups still work', () => {
    expect(TOKEN_HEADER).toBe('x-jezik-token');
    expect(pairUri({ hubId: 'h', name: 'n', token: 't', addrs: [] })).toMatch(/^jezik:\/\/pair\?/);
    expect(read('src/platform/idb.ts')).toContain("const DB = 'jezik'");
    expect(read('electron/hubServer.ts')).toContain("'jezik-hub.json'");
    expect(read('electron/preload.ts')).toContain("'jezikDesktop'");
    expect(read('android-lite/src/si/lutrik/jeziky/MainActivity.java')).toContain('"https://jezik.local/"');
    expect(read('src/ui/Settings.tsx')).toContain("data.app !== 'jezik'");
  });
});
