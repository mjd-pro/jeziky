import { useEffect, useRef, useState } from 'react';
import { useApp, useCourseView, useT } from './ctx';
import { TopBar } from './common';
import { canExportFile, downloadText, platform, speak, voiceNames } from '../platform';
import { getPack } from '../packs';
import { LANG_NAMES } from '../i18n';
import { SCHEMES, SCHEME_SWATCH, schemeOf } from '../core/schemes';
import { answerSound } from './sounds';
import { APP_VERSION } from '../core/report';
import type { UiLang } from '../core/types';

export function Settings() {
  const { store, nav, person, course, toast } = useApp();
  const view = useCourseView();
  const { t, lang } = useT();
  const [voices, setVoices] = useState<string[] | null>(null);
  const [devName, setDevName] = useState(store.meta.deviceName);
  const file = useRef<HTMLInputElement>(null);
  const pack = course ? getPack(course.pack) : getPack('cs-sl');
  const tts = pack?.meta.ttsTarget ?? 'sl-SI';
  const targetName = pack?.meta.targetName[lang] ?? 'slovenščina';

  useEffect(() => {
    void voiceNames(tts).then(setVoices);
  }, [tts]);

  const theme = store.meta.theme ?? 'auto';
  const scheme = schemeOf(store.meta.scheme);
  const flags = view?.flags ?? [];

  return (
    <>
      <TopBar title={t('settings')} onBack={() => nav(person && course ? { name: 'home' } : { name: 'people' })} />

      <div className="card">
        <h2>{t('appearance')}</h2>
        <div className="seg">
          {(['auto', 'light', 'dark'] as const).map((m) => (
            <button key={m} className={theme === m ? 'on' : ''} onClick={() => void store.saveMeta({ theme: m })}>
              {t(m === 'auto' ? 'themeAuto' : m === 'light' ? 'themeLight' : 'themeDark')}
            </button>
          ))}
        </div>
        <div className="field" style={{ marginTop: 14 }}>
          <span>{t('colours')}</span>
          {/* per device, like the theme */}
          <div className="scheme-cards" role="radiogroup" aria-label={t('colours')}>
            {SCHEMES.map((s) => (
              <button
                key={s}
                role="radio"
                aria-checked={scheme === s}
                className={'scheme-card' + (scheme === s ? ' on' : '')}
                onClick={() => void store.saveMeta({ scheme: s })}
              >
                <span className="sw" style={{ background: `linear-gradient(100deg, ${SCHEME_SWATCH[s][0]}, ${SCHEME_SWATCH[s][1]})` }} />
                <span className="nm">
                  <span>
                    <b>{t(`scheme_${s}`)}</b>
                    <small>{t(`schemeSub_${s}`)}</small>
                  </span>
                  {scheme === s && (
                    <span className="ok">
                      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="var(--panel)" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 12.5l4.5 4.5L19 7.5" />
                      </svg>
                    </span>
                  )}
                </span>
              </button>
            ))}
          </div>
          <div className="scheme-preview" aria-hidden="true">
            <span className="btn primary small">{t('startShort')}</span>
            <span className="track">
              <i />
            </span>
            <b style={{ color: 'var(--acc)', fontSize: 14 }}>62 %</b>
          </div>
        </div>
        {person && (
          <div className="field" style={{ marginTop: 14 }}>
            <span>{t('uiLanguage')}</span>
            {/* the interface language belongs to the person; courses and their content stay as they are */}
            <div className="seg">
              {(Object.keys(LANG_NAMES) as UiLang[]).map((l) => (
                <button key={l} className={person.ui === l ? 'on' : ''} onClick={() => void store.putDoc(`person:${person.id}`, { ...person, ui: l })}>
                  {LANG_NAMES[l]}
                </button>
              ))}
            </div>
          </div>
        )}
        <label className="field" style={{ marginTop: 14, marginBottom: 0 }}>
          <span>{t('deviceName')}</span>
          <input value={devName} onChange={(e) => setDevName(e.target.value)} onBlur={() => devName.trim() && void store.saveMeta({ deviceName: devName.trim() })} maxLength={30} />
        </label>
      </div>

      <div className="card">
        <h2>{t('voice')}</h2>
        {voices === null ? (
          <p className="muted">…</p>
        ) : voices.length ? (
          <p>{t('voiceOk', { lang: targetName, v: voices.slice(0, 3).join(', ') })}</p>
        ) : (
          <p className="muted">{t('voiceMissing', { lang: targetName })}</p>
        )}
        <button className="btn small" onClick={() => void speak(pack?.meta.sample ?? '', tts)}>
          🔊 {t('test')}
        </button>
        <label className="check" style={{ marginTop: 14 }}>
          <input
            type="checkbox"
            checked={store.meta.sounds !== false}
            onChange={(e) => {
              void store.saveMeta({ sounds: e.target.checked });
              answerSound(true, e.target.checked);
            }}
          />{' '}
          {t('answerSounds')}
        </label>
        <p className="muted small">{t('answerSoundsSub')}</p>
        {platform === 'android' && (
          <>
            <label className="check" style={{ marginTop: 14 }}>
              <input type="checkbox" checked={!!store.meta.speechOk} onChange={(e) => void store.saveMeta({ speechOk: e.target.checked })} />{' '}
              {t('speechSetting')}
            </label>
            <p className="muted small">{t('speechNotice', { lang: targetName })}</p>
          </>
        )}
      </div>

      {course && (
        <div className="card">
          <h2>{t('flaggedItems')}</h2>
          {!flags.length && <p className="muted">{t('noFlags')}</p>}
          {flags.map((f, i) => {
            const it = pack?.itemById.get(f.item);
            return (
              <div key={i} className="small" style={{ padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
                <b>{it ? `${it.t} — ${it.s}` : f.item}</b> <span className="muted">({f.item})</span>
                <div>{f.text}</div>
              </div>
            );
          })}
          {flags.length > 0 && (
            <button
              className="btn small"
              style={{ marginTop: 10 }}
              onClick={async () => {
                const txt = flags
                  .map((f) => {
                    const it = pack?.itemById.get(f.item);
                    return `${f.item}\t${it?.t ?? ''}\t${it?.s ?? ''}\t${f.text}`;
                  })
                  .join('\n');
                await navigator.clipboard.writeText(txt);
                toast(t('copied'));
              }}
            >
              {t('exportFlags')}
            </button>
          )}
        </div>
      )}

      <div className="card">
        <h2>{t('backup')}</h2>
        {canExportFile ? (
          <div className="row wrap">
            <button className="btn" onClick={() => downloadText(`jeziky-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(store.exportAll()))}>
              {t('exportBackup')}
            </button>
            <button className="btn" onClick={() => file.current?.click()}>
              {t('importBackup')}
            </button>
            <input
              ref={file}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try {
                  const data = JSON.parse(await f.text());
                  if (data.app !== 'jezik') throw new Error('not a Jezik backup');
                  const n = await store.importAll(data);
                  toast(t('imported', { n }));
                } catch (err) {
                  toast((err as Error).message);
                }
                e.target.value = '';
              }}
            />
          </div>
        ) : (
          <p className="muted">{t('backupMobileHint')}</p>
        )}
      </div>

      {course && view && (
        <div className="card">
          <h2>{t('course')}</h2>
          <button
            className="btn small"
            style={{ color: 'var(--red)' }}
            onClick={async () => {
              if (!confirm(t('resetCourseQ'))) return;
              // progress is an append-only log; a reset creates a fresh course id and archives the old one
              const fresh = { ...course, id: crypto.randomUUID().slice(0, 10), created: Date.now() };
              await store.putDoc(`course:${course.id}`, course, true);
              await store.putDoc(`course:${fresh.id}`, fresh);
              await store.saveMeta({ lastCourse: fresh.id });
              nav({ name: 'home' });
            }}
          >
            {t('resetCourse')}
          </button>
        </div>
      )}

      <div className="card">
        <h2>{t('about')}</h2>
        <p className="small">{t('aboutText')}</p>
        <p className="muted small">Jeziky {APP_VERSION} · {store.meta.deviceId}</p>
      </div>
    </>
  );
}
