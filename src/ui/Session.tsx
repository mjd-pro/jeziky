import { useEffect, useRef, useState } from 'react';
import { useApp, useCourseView, useT } from './ctx';
import { TopBar } from './common';
import { IconClose } from './icons';
import { buildSession, streak, type SessionPlan } from '../core/engine';
import { CardRunner } from './Cards';
import { DrillRunner, GrammarBody } from './Drills';
import { ReadingView } from './Reading';
import { SpeakingView } from './Speaking';
import { ListeningView } from './Listening';
import { ResourceCard } from './ResourceCard';
import { daysLabel, type TKey } from '../i18n';
import { dayKey } from '../core/util';
import { setReportContext } from '../core/report';
import { stepChips } from '../core/home';
import { recentCourseReport } from '../core/recent';
import { desktop } from '../platform';
import { PACK_METAS } from '../packs';

type Step = 'cards' | 'grammar' | 'listening' | 'reading' | 'speaking' | 'tip';
const STEP_LABEL: Record<Step, TKey> = { cards: 'stepCards', grammar: 'stepGrammar', listening: 'stepListening', reading: 'stepReading', speaking: 'stepSpeaking', tip: 'stepTip' };

export function Session({ extra }: { extra?: boolean }) {
  const { nav, store, course, syncer, person } = useApp();
  const view = useCourseView();
  const { t, lang } = useT();
  const planRef = useRef<SessionPlan | null>(null);
  if (!planRef.current && view) planRef.current = buildSession(view, Date.now(), extra ? { extraNew: 5, includeExtras: false } : {});
  const plan = planRef.current;
  const [stepIdx, setStepIdx] = useState(0);
  const [grammarPhase, setGrammarPhase] = useState<'read' | 'drill'>('read');
  const [cardStats, setCardStats] = useState({ reviewed: 0, fresh: 0 });
  const [finished, setFinished] = useState(false);

  const steps: Step[] = plan
    ? ([
        plan.cards.length ? 'cards' : null,
        plan.grammar ? 'grammar' : null,
        plan.listening ? 'listening' : null,
        plan.reading ? 'reading' : null,
        plan.speaking ? 'speaking' : null,
        plan.resource && !extra ? 'tip' : null,
      ].filter(Boolean) as Step[])
    : [];
  const step = steps[stepIdx];
  useEffect(() => {
    setReportContext({
      step,
      unit: step === 'grammar' ? plan?.grammar?.unit.id : step === 'reading' ? plan?.reading?.unit.id : step === 'speaking' ? plan?.speaking?.unit.id : undefined,
      grammar: step === 'grammar' ? plan?.grammar?.grammar.id : undefined,
      reading: step === 'reading' ? plan?.reading?.reading.id : undefined,
      speaking: step === 'speaking' ? plan?.speaking?.speaking.id : undefined,
      resource: step === 'tip' ? plan?.resource?.id : undefined,
    });
    return () => setReportContext({ step: undefined, unit: undefined, grammar: undefined, reading: undefined, speaking: undefined, resource: undefined });
  }, [step, plan]);

  useEffect(() => {
    if (plan && !finished && stepIdx >= steps.length) void finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIdx, steps.length]);

  async function finish() {
    if (!course || finished) return;
    setFinished(true);
    const today = dayKey(Date.now());
    const already = view?.acts.some((a) => a.a === 'session' && dayKey(a.ts) === today);
    if (!already) await store.record({ k: 'act', course: course.id, a: 'session', ref: today });
    if (store.meta.remotes.length) void syncer.syncAll();
    // desktop: "Recent courses" in the Lutrik App Centre (nothing on Android or the web)
    const recent = person && recentCourseReport(person, course, PACK_METAS);
    if (recent) void desktop?.sessionDone?.(recent).catch(() => undefined);
  }
  const next = () => setStepIdx((i) => i + 1);

  if (!view || !plan || !course) return null;
  const tts = view.pack.meta.ttsTarget;

  if (finished || !steps.length) {
    const st = streak(view, Date.now());
    return (
      <>
        <TopBar title="" onBack={() => nav({ name: 'home' })} />
        <div className="card done-hero">
          <div className="big">🎉</div>
          <h3 style={{ fontSize: 24 }}>{t('sessionDone')}</h3>
          <p className="muted">{t('sessionDoneSub', { r: cardStats.reviewed, n: cardStats.fresh })}</p>
          <p className="stat flame">🔥 {daysLabel(t, lang, st.count)}</p>
          <button className="btn primary big" style={{ marginTop: 16 }} onClick={() => nav({ name: 'home' })}>
            {t('backHome')}
          </button>
        </div>
      </>
    );
  }

  const title = t(STEP_LABEL[step]);
  const chips = stepChips(steps.length, stepIdx);
  return (
    <>
      <div className="top sess-head">
        <h1 className="sr-only">{title}</h1>
        <button className="sess-close" onClick={() => nav({ name: 'home' })} aria-label={t('close')}>
          <IconClose />
        </button>
        <div className="sess-bar" role="progressbar" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={stepIdx + 1}>
          <i style={{ width: `${(100 * (stepIdx + 1)) / steps.length}%` }} />
        </div>
        <span className="sess-count">
          {stepIdx + 1} / {steps.length}
        </span>
        {step !== 'cards' && (
          <button className="sess-skip" onClick={next}>
            {t('skip')}
          </button>
        )}
        <div className="chips">
          {steps.slice(0, chips.done).map((s) => (
            <span key={s} className="done" title={t(STEP_LABEL[s])} aria-label={t(STEP_LABEL[s])}>
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </span>
          ))}
          <span className="cur" aria-current="step">
            {title}
          </span>
          {chips.next !== null && <span>{t(STEP_LABEL[steps[chips.next]])}</span>}
          {chips.more > 0 && <span>+{chips.more}</span>}
        </div>
      </div>

      {step === 'cards' && (
        <CardRunner
          view={view}
          initial={plan.cards}
          onFinish={(s) => {
            setCardStats(s);
            next();
          }}
        />
      )}

      {step === 'grammar' && plan.grammar && (
        <div className="card">
          <div className="muted small">
            {plan.grammar.mode === 'learn' ? t('grammarNew') : t('grammarReview')} · {plan.grammar.unit.title.t}
          </div>
          <h3>{plan.grammar.mode === 'learn' ? plan.grammar.grammar.title : t('grammarReview')}</h3>
          {plan.grammar.mode === 'learn' && grammarPhase === 'read' ? (
            <>
              <GrammarBody g={plan.grammar.grammar} tts={tts} />
              <button className="btn primary block" onClick={() => setGrammarPhase('drill')}>
                {t('toExercises')}
              </button>
            </>
          ) : (
            <DrillRunner
              drills={plan.grammar.drills}
              onFinish={async (ok, n) => {
                await store.record({
                  k: 'act',
                  course: course.id,
                  a: 'grammar',
                  ref: plan.grammar!.mode === 'learn' ? plan.grammar!.grammar.id : 'review',
                  score: n ? ok / n : 1,
                });
                next();
              }}
            />
          )}
        </div>
      )}

      {step === 'listening' && plan.listening && (
        <ListeningView
          tasks={plan.listening}
          tts={tts}
          langName={view.pack.meta.targetName[lang]}
          onFinish={async (score, ids) => {
            await store.record({ k: 'act', course: course.id, a: 'listening', ref: ids.join(','), score });
            next();
          }}
        />
      )}

      {step === 'reading' && plan.reading && (
        <div className="card">
          <div className="muted small">{plan.reading.unit.title.t}</div>
          <ReadingView
            r={plan.reading.reading}
            tts={tts}
            onFinish={async (score) => {
              await store.record({ k: 'act', course: course.id, a: 'reading', ref: plan.reading!.reading.id, score });
              next();
            }}
          />
        </div>
      )}

      {step === 'speaking' && plan.speaking && (
        <div className="card">
          <div className="muted small">{plan.speaking.unit.title.t}</div>
          <SpeakingView
            s={plan.speaking.speaking}
            tts={tts}
            onFinish={async (score, text) => {
              await store.record({ k: 'act', course: course.id, a: 'speaking', ref: plan.speaking!.speaking.id, score, ...(text ? { text } : {}) });
              next();
            }}
          />
        </div>
      )}

      {step === 'tip' && (
        <>
          <ResourceCard view={view} onDone={next} />
          <div className="row">
            <span className="spacer" />
            <button className="btn" onClick={next}>
              {t('resLater')}
            </button>
          </div>
        </>
      )}
    </>
  );
}
