import { useEffect, useRef, useState } from 'react';
import type { Speaking } from '../core/types';
import { useApp, useCourseView, useT } from './ctx';
import { lastAct } from '../core/engine';
import { loadDraft, saveDraft } from '../core/drafts';
import { compareWithModel, type SpeakCheck } from '../core/speakcheck';
import { listen, speechAvailable } from '../platform/speech';
import { setReportContext } from '../core/report';
import { Speak } from './common';
import { canRecord } from '../platform';
import { IconMic } from './icons';

function Recorder() {
  const { t } = useT();
  const [rec, setRec] = useState<MediaRecorder | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const chunks = useRef<Blob[]>([]);

  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);

  async function start() {
    setErr(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunks.current = [];
      mr.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      mr.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        setUrl(URL.createObjectURL(new Blob(chunks.current, { type: mr.mimeType || 'audio/webm' })));
      };
      mr.start();
      setRec(mr);
    } catch (e) {
      setErr((e as Error).message);
    }
  }
  function stop() {
    rec?.stop();
    setRec(null);
  }
  if (!canRecord) return null;
  return (
    <div className="row wrap" style={{ margin: '10px 0' }}>
      {rec ? (
        <button className="btn" style={{ borderColor: 'var(--red)', color: 'var(--red)' }} onClick={stop}>
          ■ {t('stopRec')}
        </button>
      ) : (
        <button className="btn" onClick={start}>
          <IconMic /> {t('record')}
        </button>
      )}
      {url && !rec && (
        <span className="row small">
          {t('playMine')}: <audio controls src={url} style={{ height: 36, maxWidth: 240 }} />
        </span>
      )}
      {err && <span className="small" style={{ color: 'var(--red)' }}>{err}</span>}
    </div>
  );
}

export function SpeakingView({ s, tts, onFinish }: { s: Speaking; tts: string; onFinish?: (score: number, text?: string) => void }) {
  const { t, lang } = useT();
  const { course, store } = useApp();
  const view = useCourseView();
  const [check, setCheck] = useState<SpeakCheck | null>(null);
  // B-002: an unfinished draft on this device wins, then the answer saved with the finished task
  const [text, setTextState] = useState(() => (course && loadDraft(course.id, s.id)) ?? (view && lastAct(view, 'speaking', s.id)?.text) ?? '');
  const setText = (v: string) => {
    setTextState(v);
    setCheck(null);
    if (course) saveDraft(course.id, s.id, v);
  };
  const finish = (score: number) => {
    if (course) saveDraft(course.id, s.id, '');
    onFinish?.(score, text.trim() || undefined);
  };
  const [showModel, setShowModel] = useState(false);
  return (
    <div>
      <div className="muted small" style={{ fontWeight: 600 }}>
        {t('speakTask')}
      </div>
      <p style={{ fontSize: 18, margin: '4px 0 12px' }}>{s.task}</p>
      {s.useful.length > 0 && (
        <>
          <div className="muted small" style={{ fontWeight: 600 }}>
            {t('useful')}
          </div>
          <ul className="gbody exs" style={{ listStyle: 'none', padding: 0 }}>
            {s.useful.map((u) => (
              <li key={u} className="row" style={{ padding: '2px 0' }}>
                <span className="t" style={{ flex: 1, fontFamily: 'var(--serif)', fontSize: 17 }}>
                  {u}
                </span>
                <Speak text={u} lang={tts} />
              </li>
            ))}
          </ul>
        </>
      )}
      <Recorder />
      <SpeechToText
        tts={tts}
        langName={view?.pack.meta.targetName[lang] ?? tts}
        consent={store.meta.speechOk}
        setConsent={(ok) => void store.saveMeta({ speechOk: ok })}
        base={text}
        onText={setText}
      />
      <div className="muted small">{t('orWrite')}</div>
      <textarea value={text} onChange={(e) => setText(e.target.value)} lang={tts.split('-')[0]} spellCheck={false} />
      <button
        className="btn small"
        style={{ marginTop: 8 }}
        disabled={!text.trim()}
        onClick={() => {
          setCheck(compareWithModel(text, s.model, s.useful));
          setShowModel(true);
          setReportContext({ speaking: s.id, answer: text.slice(0, 200) });
        }}
      >
        {t('compareModel')}
      </button>
      {check && <CheckView check={check} />}
      <div style={{ margin: '10px 0' }}>
        {!showModel ? (
          <button className="btn small" onClick={() => setShowModel(true)}>
            {t('showModel')}
          </button>
        ) : (
          <div className="ex" style={{ background: 'var(--panel-2)', borderRadius: 10, padding: '10px 14px' }}>
            <div className="row">
              <b className="small muted" style={{ flex: 1 }}>
                {t('model')}
              </b>
              <Speak text={s.model} lang={tts} rate={0.85} />
            </div>
            <div style={{ fontFamily: 'var(--serif)', fontSize: 17 }}>{s.model}</div>
          </div>
        )}
      </div>
      {onFinish && (
        <>
          <div className="muted small" style={{ fontWeight: 600, marginTop: 6 }}>
            {t('selfRate')}
          </div>
          <div className="grid2" style={{ gridTemplateColumns: '1fr 1fr 1fr', marginTop: 6 }}>
            <button className="btn" onClick={() => finish(1)}>
              {t('rateHard')}
            </button>
            <button className="btn" onClick={() => finish(2)}>
              {t('rateOk')}
            </button>
            <button className="btn" onClick={() => finish(3)}>
              {t('rateEasy')}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/** B-001: Android speech recogniser → answer field. Asks once per device before the voice may leave it. */
function SpeechToText({
  tts,
  langName,
  consent,
  setConsent,
  base,
  onText,
}: {
  tts: string;
  langName: string;
  consent: boolean | undefined;
  setConsent: (ok: boolean) => void;
  base: string;
  onText: (v: string) => void;
}) {
  const { t } = useT();
  const [avail, setAvail] = useState<boolean | null>(null);
  const [asking, setAsking] = useState(false);
  const [live, setLive] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const stopRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    void speechAvailable().then(setAvail);
    return () => stopRef.current?.();
  }, []);

  if (avail === null) return null;
  if (!avail) return <p className="muted small">{t('speechDesktop')}</p>;
  if (consent === false) return null;

  const join = (heard: string) => [base.trim(), heard.trim()].filter(Boolean).join(' ');
  const start = async () => {
    setErr(null);
    setLive('');
    try {
      stopRef.current = await listen(tts, {
        onText: (heard, final) => {
          if (!final) return setLive(heard);
          setLive(null);
          stopRef.current = null;
          if (heard.trim()) onText(join(heard));
        },
        onError: (e) => {
          setLive(null);
          setErr(e);
        },
      });
    } catch (e) {
      setLive(null);
      setErr((e as Error).message);
    }
  };

  if (asking)
    return (
      <div className="notice">
        <p style={{ marginTop: 0 }}>{t('speechNotice', { lang: langName })}</p>
        <div className="row wrap">
          <button
            className="btn primary small"
            onClick={() => {
              setConsent(true);
              setAsking(false);
              void start();
            }}
          >
            {t('speechAgree')}
          </button>
          <button
            className="btn small"
            onClick={() => {
              setConsent(false);
              setAsking(false);
            }}
          >
            {t('speechDecline')}
          </button>
        </div>
      </div>
    );

  return (
    <div style={{ margin: '0 0 10px' }}>
      {live === null ? (
        <button className="btn" onClick={() => (consent ? void start() : setAsking(true))}>
          <IconMic /> {t('speakNow')}
        </button>
      ) : (
        <div className="row wrap">
          <button className="btn" style={{ borderColor: 'var(--red)', color: 'var(--red)' }} onClick={() => stopRef.current?.()}>
            ■ {t('speakStop')}
          </button>
          <span className="muted">{live || t('speakListening')}</span>
        </div>
      )}
      {err && <div className="small" style={{ color: 'var(--red)', marginTop: 6 }}>{t('speechError', { e: err })}</div>}
    </div>
  );
}

function CheckView({ check }: { check: SpeakCheck }) {
  const { t } = useT();
  return (
    <div className="listen-answer speak-check">
      <div className="listen-words">
        {check.words.map((w, i) => (
          <span key={i} className={'w ' + (w.mark === 'match' ? 'ok' : w.mark === 'near' ? 'typo' : 'own')}>
            {w.text}
            {w.suggestion && <> → {w.suggestion}</>}
          </span>
        ))}
      </div>
      <div className="muted small" style={{ marginTop: 8 }}>
        {t('compareUsed', { u: check.usedModelWords, n: check.modelWords })} {t('compareLegend')}
      </div>
      {check.phrases.length > 0 && (
        <ul className="speak-phrases">
          {check.phrases.map((p) => (
            <li key={p.phrase} className={p.used ? 'used' : ''}>
              {p.used ? '✓' : '○'} {p.phrase}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
