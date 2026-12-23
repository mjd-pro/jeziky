import { useMemo, type ReactNode } from 'react';
import { useApp, useCourseView, useStoreVersion, useT } from './ctx';
import { Avatar, Bar, SyncBadge } from './common';
import { IconUsers } from './icons';
import { buildSession, levelProgress, streak, weekProgress } from '../core/engine';
import { dateLabel, greetingKey } from '../core/home';
import { ResourceCard } from './ResourceCard';
import { daysLabel } from '../i18n';
import { PACK_METAS } from '../packs';

/** Step icons from the "Jeziky 0.2 redesign" canvas. */
const STEP_ICON = {
  cards: 'M4 6h11v13H4zM9 3h11v13',
  grammar: 'M5 19l4-1L19 8l-3-3L6 15zM14 7l3 3',
  listening: 'M4 15v-3a8 8 0 0 1 16 0v3M4 15h3v5H4zM17 15h3v5h-3z',
  reading: 'M12 6c-2-1.5-5-2-8-1.5v14c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-14c-3-.5-6 0-8 1.5zM12 6v14',
  speaking: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
};
const Ico = ({ d }: { d: string }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);
const Check = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);
const Flame = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22c4 0 7-2.8 7-7 0-4-3-6.5-4-9.5-1.5 2-2 3.5-2 5-1.5-1-2.5-3-2.5-5.5C7 7.5 5 10.5 5 15c0 4.2 3 7 7 7z" />
  </svg>
);
const Play = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
    <path d="M7 4.5v15l12-7.5z" />
  </svg>
);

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
  const finished = !!(todayDone && nothingLeft);

  // today's steps, in the order the session runs them
  const rows: { key: keyof typeof STEP_ICON; title: string; detail: ReactNode; isNew?: boolean }[] = [];
  if (plan.cards.length)
    rows.push({
      key: 'cards',
      title: t('stepCards'),
      detail: [plan.due > 0 && t('planReviews', { n: plan.due }), plan.fresh > 0 && t('planNew', { n: plan.fresh })].filter(Boolean).join(' · '),
    });
  if (plan.grammar)
    rows.push({ key: 'grammar', title: t('stepGrammar'), detail: plan.grammar.mode === 'learn' ? plan.grammar.grammar.title : t('grammarReview'), isNew: plan.grammar.mode === 'learn' });
  if (plan.listening) rows.push({ key: 'listening', title: t('stepListening'), detail: t('listenCount', { n: plan.listening.length }) });
  if (plan.reading) rows.push({ key: 'reading', title: t('stepReading'), detail: plan.reading.reading.title });
  if (plan.speaking) rows.push({ key: 'speaking', title: t('stepSpeaking'), detail: plan.speaking.speaking.task });

  const start = () => nav(finished ? { name: 'session', extra: true } : { name: 'session' });
  const startLabel = finished ? t('practiceMore') : started ? t('continuePractice') : t('startPractice');

  return (
    <div className="home">
      <div className="top home-head">
        <button className="avatar-btn" onClick={() => nav({ name: 'person', personId: person.id })} title={t('edit')}>
          <Avatar name={person.name} color={person.color} small />
        </button>
        <div className="who">
          <b>{person.name}</b>
          <span>
            {meta.sourceName[lang]} → {meta.targetName[lang]} · {course.level}
          </span>
        </div>
        <SyncBadge />
      </div>

      {courses.length > 1 && (
        <div className="course-switch">
          {courses.map((c) => {
            const m = PACK_METAS.find((x) => x.id === c.pack);
            return (
              <button key={c.id} className={c.id === course.id ? 'on' : ''} aria-pressed={c.id === course.id} onClick={() => setCourse(c.id)}>
                {m?.targetName[lang] ?? c.pack} {c.level}
              </button>
            );
          })}
        </div>
      )}

      <div className="home-grid">
        <div className="greet on-glow">
          <h1>{t(greetingKey(new Date(now).getHours()))}</h1>
          <p>{dateLabel(lang, now)}</p>
        </div>

        <section className="ocard streak-card">
          <div className="streak-top">
            <span className="flame-tile">
              <Flame />
            </span>
            <div className="streak-n">
              <b>{daysLabel(t, lang, st.count)}</b>
              <span>
                {t('streak')} · {t('bestStreak', { n: st.best })}
              </span>
            </div>
            <div className="streak-goal">
              <b>{t('weekGoalOf', { n: week.count, g: week.goal })}</b>
              <span>{t('weekGoalLabel')}</span>
            </div>
          </div>
          <div className="week-dots">
            {week.days.map((d, i) => {
              const label = new Date(d + 'T12:00:00').toLocaleDateString(lang, { weekday: 'short' });
              const cls = week.done[i] ? 'done' : restSet.has(d) ? 'rest' : i === week.todayIdx ? 'today' : '';
              return (
                <div key={d} title={week.done[i] ? undefined : restSet.has(d) ? t('restDayUsed') : undefined}>
                  <i className={cls + (i === week.todayIdx && cls !== 'today' ? ' is-today' : '')}>{week.done[i] && <Check />}</i>
                  <span>{label}</span>
                </div>
              );
            })}
          </div>
        </section>

        <button className="btn start-white" onClick={start}>
          <Play /> {startLabel}
          {!finished && <span className="start-min"> · {t('aboutMin', { n: plan.estMinutes })}</span>}
        </button>

        <section className="card plan-card">
          <div className="plan-head">
            <h2>{finished ? t('todayDone') : t('todaysPlan')}</h2>
            <span className="muted small">{finished ? '' : t('aboutMin', { n: plan.estMinutes })}</span>
          </div>
          {finished ? (
            <p className="muted" style={{ margin: '0 0 4px' }}>
              {t('todayDoneSub')}
            </p>
          ) : (
            rows.map((r) => (
              <div key={r.key} className="plan-row">
                <span className="plan-ic">
                  <Ico d={STEP_ICON[r.key]} />
                </span>
                <span className="plan-t">
                  <b>{r.title}</b>
                  {r.isNew && <span className="new-badge">{t('newWord')}</span>}
                  <span className="plan-d">{r.detail}</span>
                </span>
              </div>
            ))
          )}
          <button className="btn primary start-duo" onClick={start}>
            <Play /> {startLabel}
          </button>
        </section>

        <div className="home-tip">
          <ResourceCard view={view} />
        </div>

        <section className="card home-prog">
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
        </section>
      </div>

      <div className="center" style={{ marginTop: 14 }}>
        <button className="btn ghost small" onClick={() => nav({ name: 'people' })}>
          <IconUsers /> {t('switchPerson')}
        </button>
      </div>
    </div>
  );
}
