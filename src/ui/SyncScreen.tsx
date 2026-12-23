import { useCallback, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { useApp, useStoreVersion, useSyncState, useT } from './ctx';
import { TopBar } from './common';
import { QrScanner } from './QrScanner';
import { canScanQr, desktop, platform, transport, type DesktopBridge } from '../platform';
import { DEFAULT_PORT, formatCode, normalizeCode, pairUri, parsePairUri, type HelloResponse, type PairInfo } from '../sync/protocol';
import { probePair, remoteFromPair } from '../sync/client';
import { relTime } from '../i18n';

type HubInfo = Exclude<Awaited<ReturnType<DesktopBridge['hubInfo']>>, { error: string }>;

function HubPanel() {
  const { t, lang } = useT();
  const { store } = useApp();
  const [info, setInfo] = useState<HubInfo | { error: string } | null>(null);
  const [qr, setQr] = useState<string>('');

  const load = useCallback(async () => {
    if (!desktop) return;
    const i = await desktop.hubInfo();
    setInfo(i);
    if (!('error' in i)) setQr(await QRCode.toDataURL(pairUri(i), { margin: 1, width: 440, errorCorrectionLevel: 'M' }));
  }, []);
  useEffect(() => {
    void load();
    const id = setInterval(load, 5000);
    return () => clearInterval(id);
  }, [load]);

  if (!info) return null;
  if ('error' in info) return <div className="card" style={{ color: 'var(--red)' }}>{info.error}</div>;
  const others = info.stats.devices.filter((d) => d.id !== store.meta.deviceId);
  return (
    <div className="card">
      <h2>{t('thisComputerHub')}</h2>
      <div className="row wrap" style={{ alignItems: 'flex-start', gap: 20 }}>
        {qr && (
          <div className="qr">
            <img src={qr} alt="QR" />
          </div>
        )}
        <div style={{ flex: 1, minWidth: 220 }}>
          <p style={{ marginTop: 0 }}>{t('hubHow')}</p>
          <div className="muted small">{t('pairCode')}</div>
          <div className="code">{formatCode(info.token)}</div>
          <div className="muted small" style={{ marginTop: 8 }}>
            {t('addresses')}
          </div>
          <div style={{ fontFamily: 'ui-monospace, monospace' }}>{info.addrs.join('  ·  ') || '—'}</div>
          {navigator.userAgent.includes('Windows') && <p className="muted small">{t('firewallHint')}</p>}
          <button
            className="btn small"
            onClick={async () => {
              if (confirm(t('newCodeQ'))) {
                await desktop!.hubRegenerate();
                void load();
              }
            }}
          >
            {t('newCode')}
          </button>
        </div>
      </div>
      {others.length > 0 && (
        <>
          <hr />
          <div className="muted small" style={{ fontWeight: 600 }}>
            {t('devices')}
          </div>
          {others.map((d) => (
            <div key={d.id} className="row small" style={{ padding: '4px 0' }}>
              <span style={{ flex: 1 }}>{d.name ?? d.id}</span>
              <span className="muted">{t('lastSeen', { t: relTime(lang, d.lastSeen) })}</span>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

export function SyncScreen() {
  const { store, syncer, nav, person, course, toast } = useApp();
  useStoreVersion(store);
  const sync = useSyncState(syncer);
  const { t, lang } = useT();
  const [mode, setMode] = useState<'idle' | 'scan' | 'manual'>('idle');
  const [addr, setAddr] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const remotes = store.meta.remotes.filter((r) => r.addrs[0] !== 'ipc');

  async function savePair(p: PairInfo) {
    if (desktop) {
      const own = await desktop.hubHello();
      if (own.hubId === p.hubId) return; // pairing with ourselves
    }
    const existing = store.meta.remotes.find((r) => r.id === p.hubId);
    const remotes = existing
      ? store.meta.remotes.map((r) => (r.id === p.hubId ? { ...r, token: p.token, addrs: p.addrs, name: p.name } : r))
      : [...store.meta.remotes, remoteFromPair(p)];
    await store.saveMeta({ remotes });
    toast(t('paired', { name: p.name }));
    setMode('idle');
    await syncer.syncAll();
  }

  async function pairWith(p: PairInfo) {
    setBusy(true);
    setErr(null);
    try {
      const { addr: ok } = await probePair(p, transport);
      await savePair({ ...p, addrs: [ok, ...p.addrs.filter((a) => a !== ok)] });
    } catch (e) {
      setErr(t('syncError', { e: (e as Error).message }) + ' ' + t('syncHintOffline'));
    } finally {
      setBusy(false);
    }
  }

  const onScan = useCallback((text: string) => {
    const p = parsePairUri(text);
    if (!p) {
      setErr('QR?');
      setMode('idle');
      return;
    }
    setMode('idle');
    void pairWith(p);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function manual() {
    const a = addr.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    const full = a.includes(':') ? a : `${a}:${DEFAULT_PORT}`;
    const token = normalizeCode(code);
    setBusy(true);
    setErr(null);
    try {
      const hello = (await transport(full, token, '/api/hello')) as HelloResponse;
      if (hello?.app !== 'jezik') throw new Error('not a Jezik hub');
      await savePair({ hubId: hello.hubId, name: hello.name, token, addrs: [full] });
    } catch (e) {
      setErr(t('syncError', { e: (e as Error).message }) + ' ' + t('syncHintOffline'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <TopBar title={t('syncTitle')} onBack={() => nav(person && course ? { name: 'home' } : { name: 'people' })} />
      <p className="muted" style={{ marginTop: -4 }}>
        {t('syncIntro')}
      </p>

      {platform === 'desktop' && <HubPanel />}

      <div className="card">
        <h2>{t('pairedHubs')}</h2>
        {!remotes.length && <p className="muted">{platform === 'desktop' ? '—' : t('noHubs')}</p>}
        {remotes.map((r) => (
          <div key={r.id} className="row" style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
            <div style={{ flex: 1 }}>
              <b>{r.name}</b>
              <div className="muted small">
                {r.lastAddr ?? r.addrs[0]} · {t('lastSync', { t: r.lastSync ? relTime(lang, r.lastSync) : t('never') })}
              </div>
              {r.lastError && <div className="small" style={{ color: 'var(--red)' }}>{r.lastError}</div>}
            </div>
            <button
              className="btn small ghost"
              onClick={async () => {
                if (confirm(t('removeQ'))) await store.saveMeta({ remotes: store.meta.remotes.filter((x) => x.id !== r.id) });
              }}
            >
              {t('remove')}
            </button>
          </div>
        ))}
        <div className="row wrap" style={{ marginTop: 12 }}>
          <button className="btn primary" disabled={sync.running || !store.meta.remotes.length} onClick={() => void syncer.syncAll()}>
            {sync.running ? t('syncing') : t('syncNow')}
          </button>
          {sync.lastOk && !sync.running && (
            <span className="status ok">
              <i />
              {t('syncOk')} {relTime(lang, sync.lastOk)} {sync.lastResult && <span className="muted">({sync.lastResult})</span>}
            </span>
          )}
        </div>
        {sync.lastError && !sync.running && (
          <p className="small" style={{ color: 'var(--red)' }}>
            {sync.lastError}
          </p>
        )}
      </div>

      <div className="card">
        <h2>{platform === 'desktop' ? t('connectOtherComputer') : t('scanQr')}</h2>
        {mode === 'scan' ? (
          <QrScanner onResult={onScan} onCancel={() => setMode('idle')} />
        ) : mode === 'manual' || !canScanQr ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void manual();
            }}
          >
            <label className="field">
              <span>{t('address')}</span>
              <input value={addr} onChange={(e) => setAddr(e.target.value)} inputMode="url" autoCapitalize="off" autoCorrect="off" placeholder={`192.168.1.20:${DEFAULT_PORT}`} />
            </label>
            <label className="field">
              <span>{t('pairCode')}</span>
              <input value={code} onChange={(e) => setCode(e.target.value)} autoCapitalize="characters" autoCorrect="off" placeholder="ABCD-2345" style={{ fontFamily: 'ui-monospace, monospace', letterSpacing: '.1em' }} />
            </label>
            <div className="row">
              {canScanQr && (
                <button type="button" className="btn ghost" onClick={() => setMode('idle')}>
                  {t('cancel')}
                </button>
              )}
              <span className="spacer" />
              <button className="btn primary" type="submit" disabled={busy || !addr.trim() || normalizeCode(code).length < 8}>
                {busy ? t('connecting') : t('connect')}
              </button>
            </div>
          </form>
        ) : (
          <div className="row wrap">
            <button className="btn primary" disabled={busy} onClick={() => setMode('scan')}>
              {busy ? t('connecting') : t('scanQr')}
            </button>
            <button className="btn" onClick={() => setMode('manual')}>
              {t('manualPair')}
            </button>
          </div>
        )}
        {err && (
          <p className="small" style={{ color: 'var(--red)' }}>
            {err}
          </p>
        )}
      </div>
      <p className="muted small center">
        {t('thisDevice')}: {store.meta.deviceName} · {store.meta.deviceId}
      </p>
    </>
  );
}
