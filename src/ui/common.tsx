import { useEffect, useState, type ReactNode } from 'react';
import { IconBack, IconSpeaker } from './icons';
import { useApp, useSyncState, useT } from './ctx';
import { relTime } from '../i18n';
import { buildReportMail, getReportContext } from '../core/report';
import { openUrl, platform as platformKind, speak, ttsAvailable } from '../platform';

export function TopBar({ title, onBack, right }: { title: ReactNode; onBack?: () => void; right?: ReactNode }) {
  const { t } = useT();
  return (
    <div className="top">
      {onBack && (
        <button className="btn ghost iconbtn" onClick={onBack} aria-label={t('back')}>
          <IconBack />
        </button>
      )}
      <h1>{title}</h1>
      {right}
    </div>
  );
}

/** null while the voice check is still running */
export function useTtsState(lang: string) {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    void ttsAvailable(lang).then((v) => alive && setOk(v));
    return () => {
      alive = false;
    };
  }, [lang]);
  return ok;
}

export function useTts(lang: string) {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    let alive = true;
    void ttsAvailable(lang).then((v) => alive && setOk(v));
    return () => {
      alive = false;
    };
  }, [lang]);
  return ok;
}

export function Speak({ text, lang, auto, rate }: { text: string; lang: string; auto?: boolean; rate?: number }) {
  const ok = useTts(lang);
  const { t } = useT();
  useEffect(() => {
    if (ok && auto) void speak(text, lang, rate);
  }, [ok, auto, text, lang, rate]);
  if (!ok) return null;
  return (
    <button
      className="btn ghost iconbtn speaker"
      onClick={(e) => {
        e.stopPropagation();
        void speak(text, lang, rate);
      }}
      aria-label={t('listen')}
      title={t('listen')}
    >
      <IconSpeaker />
    </button>
  );
}

export function Bar({ total, seen, learned, mastered }: { total: number; seen: number; learned: number; mastered: number }) {
  const pct = (n: number) => `${total ? (100 * n) / total : 0}%`;
  return (
    <div className="bar" role="img" aria-label={`${learned}/${total}`}>
      <i className="seen" style={{ width: pct(seen) }} />
      <i className="learned" style={{ width: pct(learned) }} />
      <i className="mastered" style={{ width: pct(mastered) }} />
    </div>
  );
}

export function Avatar({ name, color, small }: { name: string; color: string; small?: boolean }) {
  return (
    <div className={'avatar' + (small ? ' sm' : '')} style={{ background: color }}>
      {name.trim().charAt(0).toUpperCase() || '?'}
    </div>
  );
}

export function SyncBadge() {
  const { syncer, nav, store } = useApp();
  const s = useSyncState(syncer);
  const { t, lang } = useT();
  if (!store.meta.remotes.length) return null;
  const cls = s.running ? 'run' : s.lastError && !s.lastOk ? 'err' : s.lastError ? 'err' : 'ok';
  return (
    <button className="btn ghost small status-btn" onClick={() => nav({ name: 'sync' })} title={s.lastError ?? ''}>
      <span className={'status ' + cls}>
        <i />
        {s.running ? t('syncing') : s.lastOk ? relTime(lang, s.lastOk) : t('sync')}
      </span>
    </button>
  );
}

/** Splits "**bold**" markup into React nodes. */
export function Rich({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((p, i) => (p.startsWith('**') && p.endsWith('**') ? <b key={i}>{p.slice(2, -2)}</b> : <span key={i}>{p}</span>))}
    </>
  );
}

/** Small "report a bug" link at the bottom of every screen → opens an e-mail with the current location in the app. */
export function ReportFooter() {
  const { store } = useApp();
  const { t } = useT();
  return (
    <div className="report-footer">
      <button
        className="linkbtn"
        onClick={() => {
          const mail = buildReportMail(getReportContext(), {
            platform: platformKind,
            device: `${store.meta.deviceName} · ${navigator.userAgent.replace(/^Mozilla\/5\.0 /, '').slice(0, 120)}`,
            prompt: t('reportPrompt'),
          });
          openUrl(mail.url);
        }}
      >
        ✉ {t('reportBug')}
      </button>
    </div>
  );
}
