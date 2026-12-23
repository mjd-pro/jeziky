import { useState, type ReactElement } from 'react';
import type { Resource } from '../core/types';
import type { CourseView } from '../core/engine';
import { pickResource } from '../core/engine';
import { dayKey } from '../core/util';
import { useApp, useT } from './ctx';
import { IconBook, IconExternal, IconHeadphones, IconMic, IconPlay } from './icons';
import { openUrl } from '../platform';
import type { TKey } from '../i18n';

const TYPE: Record<Resource['type'], { icon: () => ReactElement; key: TKey }> = {
  listen: { icon: IconHeadphones, key: 'resListen' },
  watch: { icon: IconPlay, key: 'resWatch' },
  read: { icon: IconBook, key: 'resRead' },
  speak: { icon: IconMic, key: 'resSpeak' },
};

export function ResourceCard({ view, onDone, compact }: { view: CourseView; onDone?: () => void; compact?: boolean }) {
  const { store, course } = useApp();
  const { t } = useT();
  const [skip, setSkip] = useState(0);
  const now = Date.now();
  const res = pickResource(view, now, skip);
  if (!res || !course) return null;
  const doneToday = view.acts.some((a) => a.a === 'resource' && a.ref === res.id && dayKey(a.ts) === dayKey(now));
  const T = TYPE[res.type];
  const Icon = T.icon;

  async function markDone() {
    await store.record({ k: 'act', course: course!.id, a: 'resource', ref: res!.id });
    onDone?.();
  }

  return (
    <div className="card tip">
      {!compact && <h2>{t('tipOfDay')}</h2>}
      <div className="row">
        <span className="type">
          <Icon /> {t(T.key)}
        </span>
        <span className="spacer" />
        <span className="muted small">
          {res.levels.join('–').replace(/^(\w\d)–.*–(\w\d)$/, '$1–$2')} · {t('resMinutes', { n: res.minutes })}
        </span>
      </div>
      <h3>{res.title}</h3>
      {res.source && <div className="muted small">{res.source}</div>}
      <p style={{ margin: '8px 0 0' }}>{res.desc}</p>
      <div className="task">{res.task}</div>
      <div className="row wrap">
        {res.url && (
          <button className="btn primary" onClick={() => openUrl(res.url!)}>
            <IconExternal /> {t('open')}
          </button>
        )}
        {doneToday ? (
          <span className="chip">{t('tipDone')}</span>
        ) : (
          <button className="btn green" onClick={markDone}>
            {t('markDone')}
          </button>
        )}
        <span className="spacer" />
        <button className="btn ghost small" onClick={() => setSkip((s) => s + 1)}>
          {t('otherTip')}
        </button>
      </div>
    </div>
  );
}
