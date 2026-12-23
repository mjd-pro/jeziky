import { useEffect, useRef, useState } from 'react';
import type { Speaking } from '../core/types';
import { useT } from './ctx';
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

export function SpeakingView({ s, tts, onFinish }: { s: Speaking; tts: string; onFinish?: (score: number) => void }) {
  const { t } = useT();
  const [text, setText] = useState('');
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
      <div className="muted small">{t('orWrite')}</div>
      <textarea value={text} onChange={(e) => setText(e.target.value)} lang="sl" spellCheck={false} />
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
            <button className="btn" onClick={() => onFinish(1)}>
              {t('rateHard')}
            </button>
            <button className="btn" onClick={() => onFinish(2)}>
              {t('rateOk')}
            </button>
            <button className="btn" onClick={() => onFinish(3)}>
              {t('rateEasy')}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
