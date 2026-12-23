import { createRoot } from 'react-dom/client';
import './styles/app.css';
import { Store, MemoryBackend } from './core/store';
import { IdbBackend } from './platform/idb';
import { Syncer } from './sync/client';
import { defaultDeviceName, desktop, transport } from './platform';
import { App } from './ui/App';

async function boot() {
  let backend;
  try {
    backend = await new IdbBackend().open();
  } catch (e) {
    console.error('IndexedDB unavailable, using memory', e);
    backend = new MemoryBackend();
  }
  const store = await new Store(backend).init(defaultDeviceName());

  // desktop: our own hub is always a sync target (over IPC)
  if (desktop) {
    try {
      const info = await desktop.hubInfo();
      if (!('error' in info)) {
        const remotes = store.meta.remotes.filter((r) => !(r.addrs[0] === 'ipc' && r.id !== info.hubId));
        if (!remotes.some((r) => r.id === info.hubId))
          remotes.unshift({ id: info.hubId, name: info.name, token: info.token, addrs: ['ipc'], lastHubSeq: 0, lastPushed: 0 });
        await store.saveMeta({ remotes });
      }
    } catch (e) {
      console.error(e);
    }
  }

  const syncer = new Syncer(store, transport);
  syncer.start(60_000);
  if (store.meta.remotes.length) void syncer.syncAll();
  // push local changes a few seconds after they happen (debounced; only when data actually changed)
  let seenLseq = store.meta.lseq;
  let debounce: ReturnType<typeof setTimeout> | undefined;
  store.subscribe(() => {
    if (store.meta.lseq === seenLseq || !store.meta.remotes.length) return;
    seenLseq = store.meta.lseq;
    clearTimeout(debounce);
    debounce = setTimeout(() => void syncer.syncAll().then(() => (seenLseq = store.meta.lseq)), 4000);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && store.meta.remotes.length) void syncer.syncAll();
  });

  createRoot(document.getElementById('root')!).render(<App store={store} syncer={syncer} />);
}

void boot();
