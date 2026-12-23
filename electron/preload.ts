import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('jezikDesktop', {
  hubInfo: () => ipcRenderer.invoke('hub:info'),
  hubHello: () => ipcRenderer.invoke('hub:hello'),
  hubSync: (req: unknown) => ipcRenderer.invoke('hub:sync', req),
  hubRegenerate: () => ipcRenderer.invoke('hub:regenerate'),
  hubRename: (name: string) => ipcRenderer.invoke('hub:rename', name),
  appInfo: () => ipcRenderer.invoke('app:info'),
});
