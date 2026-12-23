// Jezik → Jeziky (0.2.0): the rename gives the desktop app a new data folder (%APPDATA%\Jeziky instead of
// %APPDATA%\Jezik). On start, before Chromium opens any storage, copy the old folder over if the new one has no data
// yet. The old folder is never changed, so 0.1 keeps working and nothing is lost if something goes wrong.
// Spec: openspec/specs/app-identity ("Desktop data carries over").
import fs from 'node:fs';
import path from 'node:path';

/** Folders and files that are only caches or locks: rebuilt by Chromium, not worth copying. */
const SKIP = /(^|\s)(Cache|Code Cache|GPUCache|GrShaderCache|ShaderCache|DawnGraphiteCache|DawnWebGPUCache|GPUPersistentCache|Crashpad|blob_storage)$|^Singleton|^lockfile$/;

/** Signs that a data folder already holds the app's data. */
const DATA = ['IndexedDB', 'Local Storage', 'jezik-hub.json'];

export const hasData = (dir: string) => DATA.some((n) => fs.existsSync(path.join(dir, n)));

export type MigrateResult = 'copied' | 'no-old-data' | 'already-has-data';

export function migrateUserData(oldDir: string, newDir: string): MigrateResult {
  if (path.resolve(oldDir) === path.resolve(newDir) || !fs.existsSync(oldDir) || !hasData(oldDir)) return 'no-old-data';
  if (fs.existsSync(newDir) && hasData(newDir)) return 'already-has-data';
  fs.mkdirSync(newDir, { recursive: true });
  for (const name of fs.readdirSync(oldDir)) {
    if (SKIP.test(name)) continue;
    fs.cpSync(path.join(oldDir, name), path.join(newDir, name), { recursive: true, force: false, errorOnExist: false });
  }
  return 'copied';
}
