import { useMemo, useState } from 'react';
import { useApp, useStoreVersion } from './ctx';
import { TopBar } from './common';
import { LEVELS, type Course, type Level, type Person, type UiLang } from '../core/types';
import { uid } from '../core/util';
import { getPack, PACK_METAS } from '../packs';
import { LANG_NAMES, makeT } from '../i18n';

const COLORS = ['#2f6db3', '#4f9f47', '#b0652f', '#7b74c9', '#c86a7a', '#3d9aa3', '#d08a50', '#5c6b7a'];

export function PersonSetup({ personId }: { personId?: string }) {
  const { store, nav, setPerson, setCourse } = useApp();
  const version = useStoreVersion(store);
  const existing = useMemo(() => store.persons().find((p) => p.id === personId), [store, personId, version]);
  const existingCourse = useMemo(() => {
    if (!personId) return undefined;
    const cs = store.courses(personId);
    return cs.find((c) => c.id === store.meta.lastCourse) ?? cs[0];
  }, [store, personId, version]);

  const [name, setName] = useState(existing?.name ?? '');
  const [ui, setUi] = useState<UiLang>(existing?.ui ?? 'cs');
  const [color, setColor] = useState(existing?.color ?? COLORS[store.persons().length % COLORS.length]);
  const [pack, setPack] = useState(existingCourse?.pack ?? 'cs-sl');
  const [level, setLevel] = useState<Level>(existingCourse?.level ?? 'A1');
  const [newPerDay, setNew] = useState(existingCourse?.newPerDay ?? 8);
  const [minutes, setMinutes] = useState(existingCourse?.minutes ?? 15);
  const [weeklyGoal, setGoal] = useState(existingCourse?.weeklyGoal ?? 5);
  const t = makeT(ui);

  const p = getPack(pack);
  const levelHasContent = (l: Level) => !!p?.units.some((u) => u.level === l);

  async function save() {
    if (!name.trim()) return;
    const person: Person = { id: existing?.id ?? uid(10), name: name.trim(), color, ui };
    await store.putDoc(`person:${person.id}`, person);
    const course: Course = {
      id: existingCourse?.pack === pack ? existingCourse.id : uid(10),
      person: person.id,
      pack,
      level,
      newPerDay,
      minutes,
      weeklyGoal,
      created: existingCourse?.pack === pack ? existingCourse.created : Date.now(),
    };
    // switching to another language pair keeps the old course (and its progress) in the data
    if (existingCourse && existingCourse.pack !== pack) {
      const other = store.courses(person.id).find((c) => c.pack === pack);
      if (other) course.id = other.id;
    }
    await store.putDoc(`course:${course.id}`, course);
    setPerson(person.id);
    setCourse(course.id);
    nav({ name: 'home' });
  }

  async function remove() {
    if (!existing || !confirm(t('deletePersonQ'))) return;
    await store.putDoc(`person:${existing.id}`, existing, true);
    for (const c of store.courses(existing.id)) await store.putDoc(`course:${c.id}`, c, true);
    setPerson(undefined);
    nav({ name: 'people' });
  }

  return (
    <>
      <TopBar title={existing ? existing.name : t('addPerson')} onBack={() => nav(existing && existingCourse ? { name: 'home' } : { name: 'people' })} />
      <div className="card">
        <label className="field">
          <span>{t('name')}</span>
          <input value={name} onChange={(e) => setName(e.target.value)} autoFocus={!existing} maxLength={30} />
        </label>
        <div className="field">
          <span className="muted small" style={{ fontWeight: 550 }}>
            &nbsp;
          </span>
          <div className="seg">
            {COLORS.map((c) => (
              <button key={c} className={c === color ? 'on' : ''} style={{ background: c, borderColor: c === color ? 'var(--text)' : c, minWidth: 40 }} onClick={() => setColor(c)} aria-label={c} />
            ))}
          </div>
        </div>
        <label className="field">
          <span>{t('uiLanguage')}</span>
          <div className="seg">
            {(Object.keys(LANG_NAMES) as UiLang[]).map((l) => (
              <button key={l} className={l === ui ? 'on' : ''} onClick={() => setUi(l)}>
                {LANG_NAMES[l]}
              </button>
            ))}
          </div>
        </label>
      </div>

      <div className="card">
        <h2>{t('course')}</h2>
        <div className="seg" style={{ marginBottom: 14 }}>
          {PACK_METAS.map((m) => (
            <button key={m.id} className={m.id === pack ? 'on' : ''} disabled={!m.available} onClick={() => setPack(m.id)}>
              {m.sourceName[ui]} → {m.targetName[ui]}
              {!m.available && <small>{t('comingSoon')}</small>}
            </button>
          ))}
        </div>
        <label className="field">
          <span>{t('level')}</span>
          <div className="seg">
            {LEVELS.map((l) => (
              <button key={l} className={l === level ? 'on' : ''} disabled={!levelHasContent(l)} onClick={() => setLevel(l)} title={levelHasContent(l) ? '' : t('noContentYet')}>
                {l}
                {!levelHasContent(l) && <small>{t('comingSoon')}</small>}
              </button>
            ))}
          </div>
          <p className="muted small" style={{ margin: '6px 0 0' }}>
            {t('levelHint')}
          </p>
        </label>
        <label className="field">
          <span>{t('newPerDay')}</span>
          <div className="seg">
            {[5, 8, 12, 15, 20].map((n) => (
              <button key={n} className={n === newPerDay ? 'on' : ''} onClick={() => setNew(n)}>
                {n}
              </button>
            ))}
          </div>
        </label>
        <label className="field">
          <span>{t('minutesPerDay')}</span>
          <div className="seg">
            {[10, 15, 20, 30].map((n) => (
              <button key={n} className={n === minutes ? 'on' : ''} onClick={() => setMinutes(n)}>
                {n}
              </button>
            ))}
          </div>
        </label>
        <label className="field" style={{ marginBottom: 0 }}>
          <span>{t('weeklyGoal')}</span>
          <div className="seg">
            {[3, 4, 5, 6, 7].map((n) => (
              <button key={n} className={n === weeklyGoal ? 'on' : ''} onClick={() => setGoal(n)}>
                {n}
              </button>
            ))}
          </div>
        </label>
      </div>
      <div className="row">
        {existing && (
          <button className="btn ghost" style={{ color: 'var(--red)' }} onClick={remove}>
            {t('delete')}
          </button>
        )}
        <div className="spacer" />
        <button className="btn primary" disabled={!name.trim()} onClick={save}>
          {t('save')}
        </button>
      </div>
    </>
  );
}
