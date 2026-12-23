import { useEffect, useState } from 'react';
import { useApp, useCourseView, useT } from './ctx';
import { Speak, TopBar } from './common';
import { actDone, isLearned, isMastered, unitProgress, unitTasks } from '../core/engine';
import type { ActKind } from '../core/types';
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
              const tk = unitTasks(view, u);
              const parts = [p.seen ? t('itemsSeen', { s: p.seen, t: p.total }) : '', tk.done ? t('tasksDone', { d: tk.done, n: tk.total }) : ''].filter(Boolean);
              return (
                <div key={u.id} className="unit-row" role="button" tabIndex={0} onClick={() => nav({ name: 'library', unitId: u.id })}>
                  <div className="num">{u.id.toUpperCase().replace('-', '·')}</div>
                  <div style={{ flex: 1 }}>
                    <div className="t">{u.title.t}</div>
                    <div className="muted small">{u.title.s}</div>
                  </div>
                  <div className="muted small" style={{ textAlign: 'right' }}>
                    {parts.length ? parts.map((x) => <div key={x}>{x}</div>) : t('notStarted')}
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
  const { nav, store, course, toast } = useApp();
  const view = useCourseView()!;
  const { t, lang } = useT();
  const [tab, setTab] = useState<'vocab' | 'grammar' | 'reading' | 'speaking'>('vocab');
  const [openG, setOpenG] = useState<string | null>(null);
  const [drillG, setDrillG] = useState<string | null>(null);
  const u = view.pack.units.find((x) => x.id === unitId)!;
  const tts = view.pack.meta.ttsTarget;
  // B-002: Library work is recorded exactly like the daily practice
  const record = async (a: ActKind, ref: string, score: number, text?: string) => {
    if (!course) return;
    await store.record({ k: 'act', course: course.id, a, ref, score, ...(text ? { text } : {}) });
    toast(t('taskSaved'));
  };
  const isDone = (a: ActKind, ref: string) => actDone(view, a, ref);
  const count = (a: ActKind, list: { id: string }[]) =>
    list.length ? <span className="tab-count">{list.filter((x) => isDone(a, x.id)).length}/{list.length}</span> : null;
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
            {k === 'grammar' ? count('grammar', u.grammar) : k === 'reading' ? count('reading', u.reading) : k === 'speaking' ? count('speaking', u.speaking) : null}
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
              {isDone('grammar', g.id) && <DoneMark />}
              <span className="muted">{openG === g.id ? '▲' : '▼'}</span>
            </div>
            {openG === g.id && (
              <div style={{ marginTop: 10 }}>
                {drillG === g.id ? (
                  <DrillRunner
                    drills={g.drills}
                    onFinish={async (ok, n) => {
                      await record('grammar', g.id, n ? ok / n : 1);
                      setDrillG(null);
                    }}
                  />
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
            {isDone('reading', r.id) && <DoneMark />}
            <ReadingView r={r} tts={tts} finishLabel="done" onFinish={(score) => record('reading', r.id, score)} />
          </div>
        ))}

      {tab === 'speaking' &&
        u.speaking.map((s) => (
          <div className="card" key={s.id}>
            {isDone('speaking', s.id) && <DoneMark />}
            <SpeakingView s={s} tts={tts} onFinish={(score, text) => record('speaking', s.id, score, text)} />
          </div>
        ))}
    </>
  );
}

function DoneMark() {
  const { t } = useT();
  return <span className="done-mark">✓ {t('done')}</span>;
}
