import { useEffect, useState } from 'react';
import { speak } from '../platform';
import { checkDictation, type DictationResult, type ListenTask } from '../core/listening';
import { setReportContext } from '../core/report';
import { useT } from './ctx';
import { useTtsState } from './common';
import { IconSpeaker } from './icons';

type Mode = 'dictation' | 'meaning';
const SLOW = 0.6;

/** F-001: hear a sentence, then write it down (Diktát) or pick its meaning (Porozumění). */
export function ListeningView({
  tasks,
  tts,
  langName,
  onFinish,
}: {
  tasks: ListenTask[];
  tts: string;
  langName: string;
  onFinish: (score: number, ids: string[]) => void;
}) {
  const { t } = useT();
  const voice = useTtsState(tts);
  const [mode, setMode] = useState<Mode>('dictation');
  const [idx, setIdx] = useState(0);
  const [plays, setPlays] = useState(0);
  const [typed, setTyped] = useState('');
  const [result, setResult] = useState<DictationResult | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [scores, setScores] = useState<number[]>([]);
  const task = tasks[idx];
  const answered = mode === 'dictation' ? !!result : picked !== null;

  useEffect(() => {
    setReportContext({ listen: `${task.item.id} (${mode})` });
    return () => setReportContext({ listen: undefined });
  }, [task, mode]);

  const play = (rate: number) => {
    void speak(task.text, tts, rate);
    setPlays((n) => n + 1);
  };
  // play each new sentence once by itself
  useEffect(() => {
    if (voice) play(0.9);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voice, idx]);

  if (voice === false)
    return (
      <div className="card">
        <p style={{ marginTop: 0 }}>
          <b>{t('listenNoVoice')}</b>
        </p>
        <p className="muted">{t('voiceMissing', { lang: langName })}</p>
      </div>
    );

  const next = () => {
    const score = mode === 'dictation' ? result!.score : picked === task.answer ? 1 : 0;
    const all = [...scores, score];
    if (idx + 1 >= tasks.length) {
      onFinish(all.reduce((a, b) => a + b, 0) / all.length, tasks.map((x) => x.item.id));
      return;
    }
    setScores(all);
    setIdx(idx + 1);
    setPlays(0);
    setTyped('');
    setResult(null);
    setPicked(null);
  };

  return (
    <>
      <div className="card listen">
        <div className="row" style={{ marginBottom: 12 }}>
          <div className="seg listen-modes" role="tablist" aria-label={t('listenModes')}>
            {(['dictation', 'meaning'] as const).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={mode === m}
                className={mode === m ? 'on' : ''}
                disabled={answered}
                onClick={() => setMode(m)}
              >
                {t(m === 'dictation' ? 'listenDictation' : 'listenMeaning')}
              </button>
            ))}
          </div>
          <span className="spacer" />
          <span className="muted small">
            {idx + 1} / {tasks.length}
          </span>
        </div>

        <div className="listen-play">
          <button className="play" onClick={() => play(0.9)} aria-label={t('listenPlay')} title={t('listenPlay')} disabled={!voice}>
            <IconSpeaker />
          </button>
          <div style={{ minWidth: 0 }}>
            <div className="seg">
              <button onClick={() => play(0.9)} disabled={!voice}>
                {t('listenNormal')}
              </button>
              <button onClick={() => play(SLOW)} disabled={!voice}>
                {t('listenSlow')}
              </button>
            </div>
            <div className="muted small" style={{ marginTop: 6 }}>
              {t('listenPlayed', { n: plays, lang: langName })}
            </div>
          </div>
        </div>

        {mode === 'dictation' ? (
          <>
            <label className="field" style={{ marginTop: 14 }}>
              <span>{t('listenType')}</span>
              <textarea
                rows={2}
                value={typed}
                lang={tts.split('-')[0]}
                spellCheck={false}
                autoCapitalize="sentences"
                readOnly={!!result}
                onChange={(e) => setTyped(e.target.value)}
              />
            </label>
            {result && <DictationFeedback result={result} task={task} />}
          </>
        ) : (
          <>
            <div className="muted small" style={{ fontWeight: 600, margin: '14px 0 8px' }}>
              {t('listenChoose')}
            </div>
            <div className="drill">
              <div className="opts">
                {task.options.map((o, i) => (
                  <button
                    key={o}
                    className={'btn' + (picked !== null && i === task.answer ? ' right' : picked === i ? ' wrongpick' : '')}
                    disabled={picked !== null}
                    onClick={() => setPicked(i)}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>
            {picked !== null && (
              <div className="listen-answer">
                <div className="listen-sentence">{task.text}</div>
              </div>
            )}
          </>
        )}
      </div>

      {!answered ? (
        mode === 'dictation' && (
          <button className="btn primary block" disabled={!typed.trim()} onClick={() => setResult(checkDictation(task.text, typed))}>
            {t('check')}
          </button>
        )
      ) : (
        <button className="btn primary block" onClick={next}>
          {t('continue')}
        </button>
      )}
    </>
  );
}

function DictationFeedback({ result, task }: { result: DictationResult; task: ListenTask }) {
  const { t } = useT();
  const msg = result.verdict === 'exact' ? 'listenExact' : result.verdict === 'close' ? 'listenClose' : 'listenWrong';
  return (
    <div className={'listen-answer ' + result.verdict}>
      <div className="listen-verdict">{t(msg)}</div>
      <div className="listen-words">
        {result.words.map((w, i) => (
          <span key={i} className={'w ' + w.mark}>
            {w.text}
          </span>
        ))}
      </div>
      <div className="muted" style={{ marginTop: 8 }}>
        {task.meaning}
      </div>
    </div>
  );
}
