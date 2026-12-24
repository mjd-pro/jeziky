import { useEffect, useMemo, useState } from 'react';
import type { Drill, Grammar } from '../core/types';
import { checkAnswer, expandAnswers, normalize, seededShuffle } from '../core/util';
import { useApp, useT } from './ctx';
import { Rich, Speak } from './common';
import { useKeys } from './Cards';
import { setReportContext } from '../core/report';
import { answerSound } from './sounds';

export function GrammarBody({ g, tts }: { g: Grammar; tts: string }) {
  return (
    <div className="gbody">
      {g.body.map((b, i) => {
        if ('p' in b)
          return (
            <p key={i}>
              <Rich text={b.p} />
            </p>
          );
        if ('tip' in b)
          return (
            <div key={i} className="gtip">
              💡 <Rich text={b.tip} />
            </div>
          );
        if ('table' in b)
          return (
            <div key={i} className="tbl">
              <table>
                <tbody>
                  {b.table.map((r, j) => (
                    <tr key={j}>
                      {r.map((c, k) => (
                        <td key={k}>
                          <Rich text={c} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        return (
          <ul key={i} className="exs">
            {b.ex.map(([sl, cs], j) => (
              <li key={j}>
                <div className="row">
                  <span className="t" style={{ flex: 1 }}>
                    {sl}
                  </span>
                  <Speak text={sl} lang={tts} />
                </div>
                <span className="s">{cs}</span>
              </li>
            ))}
          </ul>
        );
      })}
    </div>
  );
}

export function DrillRunner({ drills, onFinish }: { drills: Drill[]; onFinish: (ok: number, total: number) => void }) {
  const { store, course } = useApp();
  const { t } = useT();
  const [i, setI] = useState(0);
  const [ok, setOk] = useState(0);
  const d = drills[i];
  useEffect(() => {
    setReportContext({ drill: d?.id });
    return () => setReportContext({ drill: undefined });
  }, [d]);

  async function answered(correct: boolean) {
    answerSound(correct, store.meta.sounds !== false);
    if (course) await store.record({ k: 'drill', course: course.id, drill: d.id, ok: correct });
    if (correct) setOk((x) => x + 1);
  }
  function next() {
    if (i + 1 >= drills.length) onFinish(ok, drills.length);
    else setI(i + 1);
  }
  if (!d) return null;
  return (
    <div className="drill" key={d.id}>
      <div className="muted small">
        {i + 1} / {drills.length}
      </div>
      {d.kind === 'choice' ? (
        <ChoiceDrill d={d} onAnswer={answered} onNext={next} />
      ) : d.kind === 'fill' ? (
        <FillDrill d={d} onAnswer={answered} onNext={next} />
      ) : (
        <OrderDrill d={d} onAnswer={answered} onNext={next} />
      )}
      <span hidden>{t('score', { ok, n: drills.length })}</span>
    </div>
  );
}

type DProps<K extends Drill['kind']> = { d: Extract<Drill, { kind: K }>; onAnswer: (ok: boolean) => void; onNext: () => void };

function Explain({ d, ok, onNext }: { d: Drill; ok: boolean; onNext: () => void }) {
  const { t } = useT();
  useKeys({ Enter: onNext });
  return (
    <>
      <div className={'verdict ' + (ok ? 'ok' : 'bad')} style={{ margin: '10px 0' }}>
        {ok ? t('correct') : t('wrong')}
        {!ok && <span className="ans">{d.kind === 'choice' ? d.options[d.answer] : d.kind === 'fill' ? d.answers[0] : d.answer}</span>}
        {d.explain && (
          <div className="small" style={{ color: 'var(--text)', fontWeight: 400, marginTop: 4 }}>
            <Rich text={d.explain} />
          </div>
        )}
      </div>
      <div className="row">
        <span className="spacer" />
        <button className="btn primary" onClick={onNext} autoFocus>
          {t('next')}
        </button>
      </div>
    </>
  );
}

function Prompt({ text, cs }: { text: string; cs?: string }) {
  return (
    <>
      <div className="prompt">{text}</div>
      {cs && !text.toLowerCase().includes(cs.toLowerCase()) && <div className="muted">{cs}</div>}
    </>
  );
}

function ChoiceDrill({ d, onAnswer, onNext }: DProps<'choice'>) {
  const [pick, setPick] = useState<number | null>(null);
  const order = useMemo(() => seededShuffle(d.options.map((_, i) => i), d.id), [d]);
  return (
    <>
      <Prompt text={d.prompt} cs={d.cs} />
      <div className="opts" style={{ marginTop: 10 }}>
        {order.map((oi) => (
          <button
            key={oi}
            className={'btn' + (pick !== null && oi === d.answer ? ' right' : pick === oi ? ' wrongpick' : '')}
            disabled={pick !== null}
            onClick={() => {
              setPick(oi);
              onAnswer(oi === d.answer);
            }}
          >
            {d.options[oi]}
          </button>
        ))}
      </div>
      {pick !== null && <Explain d={d} ok={pick === d.answer} onNext={onNext} />}
    </>
  );
}

function FillDrill({ d, onAnswer, onNext }: DProps<'fill'>) {
  const { t } = useT();
  const [val, setVal] = useState('');
  const [res, setRes] = useState<boolean | null>(null);
  const accepted = useMemo(() => expandAnswers(d.answers), [d]);
  const submit = () => {
    if (!val.trim()) return;
    const v = checkAnswer(val, accepted).verdict;
    const ok = v === 'exact';
    setRes(ok);
    onAnswer(ok);
  };
  return (
    <>
      <Prompt text={d.prompt} cs={d.cs} />
      {res === null ? (
        <form
          className="row"
          style={{ marginTop: 10 }}
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <input value={val} onChange={(e) => setVal(e.target.value)} autoFocus autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} />
          <button className="btn primary" type="submit" disabled={!val.trim()}>
            {t('check')}
          </button>
        </form>
      ) : (
        <Explain d={d} ok={res} onNext={onNext} />
      )}
    </>
  );
}

function OrderDrill({ d, onAnswer, onNext }: DProps<'order'>) {
  const { t } = useT();
  const shuffled = useMemo(() => {
    let s = seededShuffle(d.words.map((w, i) => ({ w, i })), d.id);
    if (s.every((x, k) => x.i === k) && s.length > 1) s = [...s.slice(1), s[0]];
    return s;
  }, [d]);
  const [picked, setPicked] = useState<number[]>([]);
  const [res, setRes] = useState<boolean | null>(null);
  const built = picked.map((k) => shuffled[k].w).join(' ');
  const done = picked.length === shuffled.length;
  return (
    <>
      {d.cs && <div className="prompt">{d.cs}</div>}
      <div className="muted small">{t('orderHint')}</div>
      <div className="tokens">
        {picked.map((k) => (
          <button key={k} className="btn" disabled={res !== null} onClick={() => setPicked(picked.filter((x) => x !== k))}>
            {shuffled[k].w}
          </button>
        ))}
      </div>
      <div className="tokens" style={{ borderStyle: 'solid', background: 'var(--panel-2)' }}>
        {shuffled.map((x, k) =>
          picked.includes(k) ? null : (
            <button key={k} className="btn" disabled={res !== null} onClick={() => setPicked([...picked, k])}>
              {x.w}
            </button>
          ),
        )}
      </div>
      {res === null ? (
        <div className="row">
          <button className="btn ghost" onClick={() => setPicked([])}>
            {t('reset')}
          </button>
          <span className="spacer" />
          <button
            className="btn primary"
            disabled={!done}
            onClick={() => {
              const ok = normalize(built) === normalize(d.answer);
              setRes(ok);
              onAnswer(ok);
            }}
          >
            {t('check')}
          </button>
        </div>
      ) : (
        <Explain d={d} ok={res} onNext={onNext} />
      )}
    </>
  );
}
