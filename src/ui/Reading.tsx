import { useState } from 'react';
import type { Reading } from '../core/types';
import { useT } from './ctx';
import { Speak } from './common';

export function ReadingView({ r, tts, onFinish, finishLabel = 'continue' }: { r: Reading; tts: string; onFinish?: (score: number) => void; finishLabel?: 'continue' | 'done' }) {
  const { t } = useT();
  const [showTr, setShowTr] = useState(false);
  // F-001: answer the questions by ear first
  const [earOnly, setEarOnly] = useState(false);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const correct = r.questions.filter((q, i) => answers[i] === q.answer).length;
  const allAnswered = Object.keys(answers).length === r.questions.length;

  return (
    <div className="reading">
      <div className="row">
        <h3 style={{ flex: 1, margin: 0 }}>{r.title}</h3>
        <Speak text={r.text.replace(/^[AB]: /gm, '')} lang={tts} rate={0.85} />
      </div>
      <label className="check small" style={{ marginTop: 6 }}>
        <input type="checkbox" checked={earOnly} onChange={(e) => setEarOnly(e.target.checked)} /> {t('listenFirst')}
      </label>
      {earOnly ? (
        <button className="btn small" style={{ marginTop: 8 }} onClick={() => setEarOnly(false)}>
          {t('showText')}
        </button>
      ) : (
        <div className="text" style={{ marginTop: 8 }}>
          {r.text}
        </div>
      )}
      {!earOnly && r.glossary.length > 0 && (
        <>
          <hr />
          <div className="muted small" style={{ fontWeight: 600, marginBottom: 6 }}>
            {t('glossary')}
          </div>
          <div className="gloss">
            {r.glossary.map((g) => (
              <span key={g.t} style={{ display: 'contents' }}>
                <b>{g.t}</b>
                <span>{g.s}</span>
              </span>
            ))}
          </div>
        </>
      )}
      <div style={{ marginTop: 12 }}>
        <button className="btn small" onClick={() => setShowTr(!showTr)}>
          {showTr ? t('hideTranslation') : t('showTranslation')}
        </button>
        {showTr && (
          <p className="muted" style={{ whiteSpace: 'pre-wrap' }}>
            {r.translation}
          </p>
        )}
      </div>
      <hr />
      <div className="muted small" style={{ fontWeight: 600 }}>
        {t('questions')}
      </div>
      {r.questions.map((q, i) => (
        <div key={i} className="q">
          <b>{q.q}</b>
          <div className="opts drill">
            {q.options.map((o, k) => {
              const picked = answers[i];
              const cls = picked === undefined ? '' : k === q.answer ? ' right' : picked === k ? ' wrongpick' : '';
              return (
                <button key={k} className={'btn small' + cls} style={{ justifyContent: 'flex-start' }} disabled={picked !== undefined} onClick={() => setAnswers({ ...answers, [i]: k })}>
                  {o}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      {onFinish && (
        <div className="row">
          {allAnswered && <span className="muted">{t('score', { ok: correct, n: r.questions.length })}</span>}
          <span className="spacer" />
          <button className="btn primary" disabled={!allAnswered} onClick={() => onFinish(correct / Math.max(1, r.questions.length))}>
            {t(finishLabel)}
          </button>
        </div>
      )}
    </div>
  );
}
