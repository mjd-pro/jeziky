import { useEffect, useState } from 'react';
import { useApp, useCourseView, useT } from './ctx';
import { Speak, TopBar } from './common';
import { isLearned, isMastered, unitProgress } from '../core/engine';
import { LEVELS } from '../core/types';
import { DrillRunner, GrammarBody } from './Drills';
import { ReadingView } from './Reading';
import { SpeakingView } from './Speaking';
import { gramLine } from './Cards';
import { setReportContext } from '../core/report';
import { LookUp } from './Tools';

export function Library({ unitId }: { unitId?: string }) {
  const { nav } = useApp();
  const view = useCourseView();
  const { t } = useT();
  if (!view) return null;
  const unit = view.pack.units.find((u) => u.id === unitId);
  if (unit) return <UnitView unitId={unit.id} />;

  return (
    <>
      <TopBar
        title={t('library')}
        onBack={() => nav({ name: 'home' })}
        right={
          <button className="btn small" onClick={() => nav({ name: 'tools' })}>
            🧰 {t('tools')}
          </button>
        }
      />
      {LEVELS.map((level) => {
        const units = view.pack.units.filter((u) => u.level === level);
        if (!units.length) return null;
        return (
          <div className="card" key={level}>
            <h2>{level}</h2>
            {units.map((u) => {
              const p = unitProgress(view, u);
              return (
                <div key={u.id} className="unit-row" role="button" tabIndex={0} onClick={() => nav({ name: 'library', unitId: u.id })}>
                  <div className="num">{u.id.toUpperCase().replace('-', '·')}</div>
                  <div style={{ flex: 1 }}>
                    <div className="t">{u.title.t}</div>
                    <div className="muted small">{u.title.s}</div>
                  </div>
                  <div className="muted small" style={{ textAlign: 'right' }}>
                    {p.seen ? t('itemsSeen', { s: p.seen, t: p.total }) : t('notStarted')}
                  </div>
                </div>
              );
            })}
          </div>
        );
      })}
    </>
  );
}

function UnitView({ unitId }: { unitId: string }) {
  const { nav } = useApp();
  const view = useCourseView()!;
  const { t, lang } = useT();
  const [tab, setTab] = useState<'vocab' | 'grammar' | 'reading' | 'speaking'>('vocab');
  const [openG, setOpenG] = useState<string | null>(null);
  const [drillG, setDrillG] = useState<string | null>(null);
  const u = view.pack.units.find((x) => x.id === unitId)!;
  const tts = view.pack.meta.ttsTarget;
  useEffect(() => {
    setReportContext({ unit: `${u.id} ${u.title.t}`, tab, grammar: openG ?? undefined });
    return () => setReportContext({ unit: undefined, tab: undefined, grammar: undefined });
  }, [u, tab, openG]);

  return (
    <>
      <TopBar title={u.title.t} onBack={() => nav({ name: 'library' })} />
      <p className="muted" style={{ marginTop: -6 }}>
        {u.title.s} · {u.level}
      </p>
      <p>{u.intro}</p>
      <div className="tabs">
        {(['vocab', 'grammar', 'reading', 'speaking'] as const).map((k) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>
            {t(k === 'vocab' ? 'vocab' : k === 'grammar' ? 'grammar' : k === 'reading' ? 'readings' : 'speakingTasks')}
          </button>
        ))}
      </div>

      {tab === 'vocab' && (
        <div className="card" style={{ padding: 8 }}>
          <table className="vocab">
            <tbody>
              {u.items.map((it) => {
                const st = view.states.get(it.id);
                const cls = isMastered(st) ? 'mastered' : isLearned(st) ? 'learned' : st ? 'seen' : '';
                return (
                  <tr key={it.id}>
                    <td>
                      <span className={'dot ' + cls} /> {it.t}
                      {it.ff && <span title={it.ff.cs}> ⚠️</span>}
                    </td>
                    <td>
                      {it.s}
                      <div className="muted small">{gramLine(it, lang)}</div>
                    </td>
                    <td style={{ width: 44 }}>
                      <Speak text={it.t} lang={tts} />
                      <LookUp word={it.t} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'grammar' &&
        u.grammar.map((g) => (
          <div className="card" key={g.id}>
            <div className="row" role="button" style={{ cursor: 'pointer' }} onClick={() => setOpenG(openG === g.id ? null : g.id)}>
              <h3 style={{ flex: 1, margin: 0 }}>{g.title}</h3>
              <span className="muted">{openG === g.id ? '▲' : '▼'}</span>
            </div>
            {openG === g.id && (
              <div style={{ marginTop: 10 }}>
                {drillG === g.id ? (
                  <DrillRunner drills={g.drills} onFinish={() => setDrillG(null)} />
                ) : (
                  <>
                    <GrammarBody g={g} tts={tts} />
                    <button className="btn primary" onClick={() => setDrillG(g.id)}>
                      {t('toExercises')}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        ))}

      {tab === 'reading' &&
        u.reading.map((r) => (
          <div className="card" key={r.id}>
            <ReadingView r={r} tts={tts} />
          </div>
        ))}

      {tab === 'speaking' &&
        u.speaking.map((s) => (
          <div className="card" key={s.id}>
            <SpeakingView s={s} tts={tts} />
          </div>
        ))}
    </>
  );
}
