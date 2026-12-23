import { useMemo } from 'react';
import { useApp, useStoreVersion, useT } from './ctx';
import { Avatar, SyncBadge } from './common';
import { IconGear, IconSync, Logo } from './icons';
import { computeView, streak } from '../core/engine';
import { getPack, PACK_METAS } from '../packs';

export function People() {
  const { store, nav, setPerson, setCourse } = useApp();
  const version = useStoreVersion(store);
  const { t, lang } = useT();
  const persons = useMemo(() => store.persons(), [store, version]);

  const info = useMemo(
    () =>
      Object.fromEntries(
        persons.map((p) => {
          const c = store.courses(p.id)[0];
          const pack = c && getPack(c.pack);
          const s = c && pack ? streak(computeView(c, pack, store.courseEvents(c.id)), Date.now()) : undefined;
          const meta = c && PACK_METAS.find((m) => m.id === c.pack);
          return [p.id, { course: c, streak: s?.count ?? 0, label: meta ? `${meta.targetName[p.ui] ?? meta.target} · ${c!.level}` : '' }];
        }),
      ),
    [persons, store, version],
  );

  return (
    <>
      <div className="top">
        <div className="brand">
          <Logo size={40} />
          <div>
            <b>Jezik</b>
            <small>{t('appTagline')}</small>
          </div>
        </div>
        <SyncBadge />
        <button className="btn ghost iconbtn" onClick={() => nav({ name: 'sync' })} aria-label={t('sync')}>
          <IconSync />
        </button>
        <button className="btn ghost iconbtn" onClick={() => nav({ name: 'settings' })} aria-label={t('settings')}>
          <IconGear />
        </button>
      </div>
      <h2 style={{ fontSize: 22, margin: '18px 0 14px' }}>{t('whoPractises')}</h2>
      <div className="people">
        {persons.map((p) => (
          <div
            key={p.id}
            className="person"
            role="button"
            tabIndex={0}
            onClick={() => {
              setPerson(p.id);
              const c = info[p.id]?.course;
              if (c) {
                setCourse(c.id);
                nav({ name: 'home' });
              } else nav({ name: 'person', personId: p.id });
            }}
          >
            <Avatar name={p.name} color={p.color} />
            <b>{p.name}</b>
            <div className="muted small">{info[p.id]?.label}</div>
            {info[p.id]?.streak > 0 && (
              <div className="small flame" style={{ marginTop: 4 }}>
                🔥 {info[p.id].streak}
              </div>
            )}
          </div>
        ))}
        <div className="person" role="button" tabIndex={0} onClick={() => nav({ name: 'person' })} style={{ borderStyle: 'dashed' }}>
          <div className="avatar" style={{ background: 'var(--panel-2)', color: 'var(--accent)', border: '1px solid var(--border)' }}>
            +
          </div>
          <b>{t('addPerson')}</b>
        </div>
      </div>
      {!persons.length && store.meta.remotes.length === 0 && (
        <p className="muted small" style={{ marginTop: 24 }}>
          {lang === 'cs'
            ? 'Tip: Pokud už Jezik používáš na jiném zařízení, nejdřív otevři Synchronizaci – osoby a pokrok se přenesou.'
            : lang === 'sl'
              ? 'Namig: Če Jezik že uporabljaš na drugi napravi, najprej odpri Sinhronizacijo – osebe in napredek se prenesejo.'
              : 'Tip: If you already use Jezik on another device, open Sync first – people and progress will come over.'}
        </p>
      )}
    </>
  );
}
