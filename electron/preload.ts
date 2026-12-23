import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('jezikDesktop', {
  hubInfo: () => ipcRenderer.invoke('hub:info'),
  hubHello: () => ipcRenderer.invoke('hub:hello'),
  hubSync: (req: unknown) => ipcRenderer.invoke('hub:sync', req),
  hubRegenerate: () => ipcRenderer.invoke('hub:regenerate'),
  hubRename: (name: string) => ipcRenderer.invoke('hub:rename', name),
  appInfo: () => ipcRenderer.invoke('app:info'),
  // Lutrik App Centre (openspec/specs/app-centre)
  sessionDone: (s: unknown) => ipcRenderer.invoke('jeziky:sessionDone', s),
  /** Calls cb with each course the App Centre asks to open, including one waiting from the launch. */
  onOpenCourse: (cb: (c: { personId: string; courseId: string }) => void) => {
    const take = () =>
      void ipcRenderer.invoke('jeziky:takeOpenCourse').then((c) => {
        if (c) cb(c);
      });
    const listener = () => take();
    ipcRenderer.on('jeziky:openCourse', listener);
    take();
    return () => void ipcRenderer.removeListener('jeziky:openCourse', listener);
  },
});
