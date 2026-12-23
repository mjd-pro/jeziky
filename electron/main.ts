import { app, BrowserWindow, ipcMain, Menu, session, shell } from 'electron';
import os from 'node:os';
import path from 'node:path';
import { startHubServer, type HubServer } from './hubServer';
import { migrateUserData } from './migrate';
import { createAppCentre, type OpenCourse, type SessionDone } from './appCentre';
import { manifest } from '../src/plugin/manifest';
import type { SyncRequest } from '../src/sync/protocol';

let win: BrowserWindow | null = null;
let hub: HubServer | null = null;

// Jezik → Jeziky: bring over the 0.1 data folder before anything opens storage (keeps the old folder).
try {
  const result = migrateUserData(path.join(app.getPath('appData'), 'Jezik'), app.getPath('userData'));
  if (result === 'copied') console.log('Copied data from the old Jezik folder');
} catch (e) {
  console.error('Could not copy data from the old Jezik folder', e);
}

function showWindow() {
  if (win) {
    if (win.isMinimized()) win.restore();
    win.focus();
  }
}

// Lutrik App Centre: heartbeat, control pipe, recent courses, open-course action (openspec/specs/app-centre).
// A course to open waits here until the renderer takes it (it may not have loaded yet on a first launch).
let pendingCourse: OpenCourse | null = null;
const appCentre = createAppCentre({
  manifest,
  packaged: app.isPackaged,
  execPath: process.execPath,
  appPath: app.getAppPath(),
  openCourse: (c) => {
    pendingCourse = c;
    showWindow();
    win?.webContents.send('jeziky:openCourse');
  },
  save: () => hub?.flush(),
  quit: () => app.quit(),
});

if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', (_e, argv) => {
  showWindow();
  appCentre.handleArgv(argv.slice(1));
});

function prettyHostName() {
  const h = os.hostname().replace(/\.local$/, '');
  return h || 'Jeziky';
}

async function createWindow() {
  win = new BrowserWindow({
    width: 1100,
    height: 820,
    minWidth: 380,
    minHeight: 560,
    title: 'Jeziky',
    backgroundColor: '#eef1f5',
    icon: path.join(__dirname, '..', 'dist', 'icon-256.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^(https?:\/\/|mailto:)/.test(url)) void shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file://')) {
      e.preventDefault();
      if (/^(https?:\/\/|mailto:)/.test(url)) void shell.openExternal(url);
    }
  });
  await win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
}

app.whenReady().then(async () => {
  Menu.setApplicationMenu(
    process.platform === 'darwin'
      ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'viewMenu' }, { role: 'windowMenu' }])
      : null,
  );
  // microphone for speaking practice; camera is never needed on desktop
  session.defaultSession.setPermissionRequestHandler((_wc, permission, cb, details) => {
    const media = (details as { mediaTypes?: string[] }).mediaTypes ?? [];
    cb(permission === 'media' && !media.includes('video'));
  });

  try {
    hub = await startHubServer({
      dataDir: app.getPath('userData'),
      name: prettyHostName(),
      log: (s) => console.log('[hub]', s),
    });
  } catch (e) {
    console.error('Hub failed to start', e);
  }

  ipcMain.handle('hub:info', () =>
    hub ? { ...hub.pairInfo(), port: hub.port, stats: hub.core.stats() } : { error: 'Hub is not running' },
  );
  ipcMain.handle('hub:sync', (_e, req: SyncRequest) => {
    if (!hub) throw new Error('Hub is not running');
    return hub.core.sync(req, 'local');
  });
  ipcMain.handle('hub:hello', () => hub?.core.hello());
  ipcMain.handle('hub:regenerate', () => hub?.core.regenerateToken());
  ipcMain.handle('hub:rename', (_e, name: string) => {
    if (hub && name.trim()) {
      hub.core.data.name = name.trim().slice(0, 40);
      hub.core.onChange?.();
    }
    return hub?.core.data.name;
  });
  ipcMain.handle('jeziky:sessionDone', (_e, s: SessionDone) => appCentre.sessionDone(s));
  ipcMain.handle('jeziky:takeOpenCourse', () => {
    const c = pendingCourse;
    pendingCourse = null;
    return c;
  });
  ipcMain.handle('app:info', () => ({ version: app.getVersion(), platform: process.platform, arch: process.arch, host: prettyHostName() }));

  appCentre.handleArgv(process.argv.slice(1)); // the renderer takes the course once it has loaded
  await createWindow();
  await appCentre.start();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) void createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
app.on('before-quit', () => {
  hub?.flush();
  appCentre.stop();
});
