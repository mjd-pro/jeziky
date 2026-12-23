import { useApp, useCourseView, useT } from './ctx';
import { TopBar } from './common';
import { calendar, streak, totals } from '../core/engine';

export function Stats() {
  const { nav } = useApp();
  const view = useCourseView();
  const { t, lang } = useT();
  if (!view) return null;
  const now = Date.now();
  const tot = totals(view);
  const st = streak(view, now);
  const cal = calendar(view, now, 16);
  const level = (s: number) => (s === 0 ? '' : s < 15 ? 'l1' : s < 40 ? 'l2' : 'l3');

  return (
    <>
      <TopBar title={t('stats')} onBack={() => nav({ name: 'home' })} />
      <div className="grid2">
        <div className="card">
          <h2>{t('totalWords')}</h2>
          <div className="stat">{tot.learned}</div>
          <div className="muted small">
            {t('learned')} · {tot.mastered} {t('mastered')} · {tot.seen} {t('seen')}
          </div>
        </div>
        <div className="card">
          <h2>{t('totalReviews')}</h2>
          <div className="stat">{tot.reviews}</div>
          <div className="muted small">
            ≈ {tot.minutes} min · {t('bestStreak', { n: st.best })}
          </div>
        </div>
      </div>
      <div className="card">
        <h2>{t('last16weeks')}</h2>
        <div className="heat">
          {cal.map((d) => (
            <i
              key={d.day}
              className={d.future ? 'fut' : level(d.score)}
              title={`${new Date(d.day + 'T12:00:00').toLocaleDateString(lang)} · ${d.score}`}
            />
          ))}
        </div>
      </div>
    </>
  );
}
