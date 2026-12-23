// Builds a debug APK (installable on your own phone) — needs Android Studio / JDK 21 + Android SDK.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
const win = process.platform === 'win32';
const cwd = path.resolve(import.meta.dirname, '..', 'android');
const r = spawnSync(win ? 'gradlew.bat' : './gradlew', ['assembleDebug'], { cwd, stdio: 'inherit', shell: win });
if (r.status === 0) console.log('\nAPK: android/app/build/outputs/apk/debug/app-debug.apk');
process.exit(r.status ?? 1);
