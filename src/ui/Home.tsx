import { useMemo } from 'react';
import { useApp, useCourseView, useStoreVersion, useT } from './ctx';
import { Avatar, Bar, SyncBadge } from './common';
import { IconBook, IconChart, IconGear, IconSync, IconUsers } from './icons';
import { buildSession, levelProgress, streak, weekProgress } from '../core/engine';
import { ResourceCard } from './ResourceCard';
import { daysLabel } from '../i18n';
import { PACK_METAS } from '../packs';

export function Home() {
  const { person, course, nav, store, setCourse } = useApp();
  const version = useStoreVersion(store);
  const view = useCourseView();
  const { t, lang } = useT();
  const now = Date.now();
  const plan = useMemo(() => (view ? buildSession(view, now) : undefined), [view]); // eslint-disable-line react-hooks/exhaustive-deps
  const courses = useMemo(() => (person ? store.courses(person.id) : []), [person, store, version]);
  if (!person || !course || !view || !plan) return null;

  const st = streak(view, now);
  const week = weekProgress(view, now);
  const levels = levelProgress(view);
  const meta = PACK_METAS.find((m) => m.id === course.pack)!;
  const todayDone = st.doneToday && view.days.get(week.days[week.todayIdx])?.session;
  const nothingLeft = plan.cards.length === 0 && !plan.grammar && !plan.reading && !plan.speaking;
  const restSet = new Set(st.restDays);
  const started = (view.days.get(week.days[week.todayIdx])?.reviews ?? 0) > 0;

  return (
    <>
      <div className="top">
        <button className="btn ghost" style={{ padding: '0 6px' }} onClick={() => nav({ name: 'person', personId: person.id })} title={t('edit')}>
          <Avatar name={person.name} color={person.color} small />
        </button>
        <h1>
          {person.name}
          <div className="muted small" style={{ fontWeight: 400 }}>
            {meta.sourceName[lang]} → {meta.targetName[lang]} · {course.level}
          </div>
        </h1>
        <SyncBadge />
      </div>

      {courses.length > 1 && (
        <div className="seg" style={{ marginBottom: 12 }}>
          {courses.map((c) => {
            const m = PACK_METAS.find((x) => x.id === c.pack);
            return (
              <button key={c.id} className={c.id === course.id ? 'on' : ''} onClick={() => setCourse(c.id)}>
                {m?.targetName[lang] ?? c.pack} {c.level}
              </button>
            );
          })}
        </div>
      )}

      <div className="card hero">
        <h2>{t('today')}</h2>
        {todayDone && nothingLeft ? (
          <>
            <h3 style={{ fontSize: 22 }}>{t('todayDone')}</h3>
            <p style={{ opacity: 0.9, marginTop: 4 }}>{t('todayDoneSub')}</p>
            <button className="btn big" onClick={() => nav({ name: 'session', extra: true })}>
              {t('practiceMore')}
            </button>
          </>
        ) : (
          <>
            <div className="plan">
              {plan.due > 0 && <span className="chip">{t('planReviews', { n: plan.due })}</span>}
              {plan.fresh > 0 && <span className="chip">{t('planNew', { n: plan.fresh })}</span>}
              {plan.grammar && <span className="chip">{t('planGrammar')}</span>}
              {plan.reading && <span className="chip">{t('planReading')}</span>}
              {plan.speaking && <span className="chip">{t('planSpeaking')}</span>}
              <span className="chip">{t('aboutMin', { n: plan.estMinutes })}</span>
            </div>
            <button className="btn big" onClick={() => nav({ name: 'session' })}>
              {started ? t('continuePractice') : t('startPractice')}
            </button>
          </>
        )}
      </div>

      <div className="grid2">
        <div className="card">
          <h2>{t('streak')}</h2>
          <div className="row">
            <span className="stat flame">🔥 {daysLabel(t, lang, st.count)}</span>
          </div>
          <div className="muted small">
            {t('bestStreak', { n: st.best })}
            {st.restDays.length > 0 && ` · ${t('restDayUsed')}`}
          </div>
          <div className="muted small" style={{ marginTop: 6 }}>
            {t('restDayInfo')}
          </div>
        </div>
        <div className="card">
          <h2>{t('thisWeek')}</h2>
          <div className="stat">{t('weekGoalOf', { n: week.count, g: week.goal })}</div>
          <div className="week">
            {week.days.map((d, i) => {
              const label = new Date(d + 'T12:00:00').toLocaleDateString(lang, { weekday: 'short' });
              return (
                <div key={d}>
                  <i className={(week.done[i] ? 'on' : restSet.has(d) ? 'rest' : '') + (i === week.todayIdx ? ' today' : '')} />
                  {label}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <ResourceCard view={view} />

      <div className="card">
        <h2>{t('progress')}</h2>
        {levels.map((l) => (
          <div key={l.level} className={'lvl' + (l.total ? '' : ' off')}>
            <b>{l.level}</b>
            <Bar {...l} />
            <span className="muted small">{l.total ? `${l.learned}/${l.total}` : t('noContentYet')}</span>
          </div>
        ))}
        <div className="legend">
          <span>
            <i style={{ background: 'var(--accent-soft)', border: '1px solid var(--accent)' }} />
            {t('seen')}
          </span>
          <span>
            <i style={{ background: 'var(--accent)', opacity: 0.65 }} />
            {t('learned')}
          </span>
          <span>
            <i style={{ background: 'var(--green)' }} />
            {t('mastered')}
          </span>
        </div>
      </div>

      <div className="navgrid">
        <button className="btn" onClick={() => nav({ name: 'library' })}>
          <IconBook />
          {t('library')}
        </button>
        <button className="btn" onClick={() => nav({ name: 'stats' })}>
          <IconChart />
          {t('stats')}
        </button>
        <button className="btn" onClick={() => nav({ name: 'sync' })}>
          <IconSync />
          {t('sync')}
        </button>
        <button className="btn" onClick={() => nav({ name: 'settings' })}>
          <IconGear />
          {t('settings')}
        </button>
      </div>
      <div className="center" style={{ marginTop: 14 }}>
        <button className="btn ghost small" onClick={() => nav({ name: 'people' })}>
          <IconUsers /> {t('switchPerson')}
        </button>
      </div>
    </>
  );
}
