import { useEffect, useState } from 'react';
import { useApp, useCourseView, useT } from './ctx';
import { TopBar } from './common';
import { openUrl } from '../platform';
import { setReportContext } from '../core/report';
import { lookupTool, toolHost, toolsForCourse, toolUrl, validToolUrl, type Tool } from '../core/tools';
import { uid } from '../core/util';

/** Opens a tool, after a one-time notice per site that the word leaves the device. */
async function openTool(tool: Tool, word: string, ask: (site: string) => boolean, known: string[], remember: (site: string) => Promise<void>) {
  const site = toolHost(tool);
  if (tool.url.includes('{q}') && word && !known.includes(site)) {
    if (!ask(site)) return;
    await remember(site);
  }
  openUrl(toolUrl(tool, word));
}

function useOpenTool() {
  const { store } = useApp();
  const { t } = useT();
  return (tool: Tool, word: string) =>
    openTool(
      tool,
      word,
      (site) => window.confirm(t('toolNotice', { w: word, site })),
      store.meta.toolsOk ?? [],
      (site) => store.saveMeta({ toolsOk: [...(store.meta.toolsOk ?? []), site] }),
    );
}

/** "Look up" button for a target-language word (cards, Library). */
export function LookUp({ word }: { word: string }) {
  const { store, person } = useApp();
  const view = useCourseView();
  const { t } = useT();
  const open = useOpenTool();
  if (!view || !person) return null;
  const lang = view.pack.meta.target;
  const tool = lookupTool(lang, store.tools(person.id), store.meta.lookup?.[lang]);
  if (!tool) return null;
  return (
    <button className="btn small ghost" title={t('lookUpIn', { tool: tool.name })} onClick={() => void open(tool, word)}>
      🔎 {t('lookUp')}
    </button>
  );
}

export function ToolsScreen() {
  const { store, nav, person } = useApp();
  const view = useCourseView();
  const { t, lang } = useT();
  const open = useOpenTool();
  const [name, setName] = useState('');
  const [toolLang, setToolLang] = useState(view?.pack.meta.target ?? 'sl');
  const [url, setUrl] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    setReportContext({ screen: 'tools' });
    return () => setReportContext({ screen: undefined });
  }, []);

  if (!view || !person) return null;
  const meta = view.pack.meta;
  const own = store.tools(person.id);
  const groups = toolsForCourse(meta.target, meta.source, own);
  const langName = (l: string) => (l === meta.target ? meta.targetName[lang] : meta.sourceName[lang]) ?? l;

  async function add() {
    if (!name.trim()) return;
    if (!validToolUrl(url)) return setErr(t('toolBadUrl'));
    const tool: Tool = { id: uid(10), name: name.trim(), lang: toolLang, url: url.trim(), person: person!.id };
    await store.putDoc(`tool:${tool.id}`, tool);
    setName('');
    setUrl('');
    setErr('');
  }

  return (
    <>
      <TopBar title={t('tools')} onBack={() => nav({ name: 'library' })} />
      <p className="muted" style={{ margin: '0 4px 12px' }}>
        {t('toolsIntro')}
      </p>
      {groups.map((g) => {
        const chosen = lookupTool(g.lang, own, store.meta.lookup?.[g.lang]);
        return (
          <div className="card" key={g.lang}>
            <h2 style={{ textTransform: 'capitalize' }}>{langName(g.lang)}</h2>
            {g.tools.map((tool) => (
              <div key={tool.id} className="unit-row">
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="t">{tool.name}</div>
                  <div className="muted small">{tool.person ? toolHost(tool) : (tool.desc?.[lang] ?? toolHost(tool))}</div>
                  {tool.url.includes('{q}') && (
                    <label className="muted small" style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 4 }}>
                      <input
                        type="radio"
                        name={`lookup-${g.lang}`}
                        checked={chosen?.id === tool.id}
                        onChange={() => void store.saveMeta({ lookup: { ...(store.meta.lookup ?? {}), [g.lang]: tool.id } })}
                      />
                      {t('toolForLookup')}
                    </label>
                  )}
                </div>
                <button className="btn small" onClick={() => void open({ ...tool, url: `https://${toolHost(tool)}/` }, '')}>
                  {t('toolOpen')}
                </button>
                {tool.person && (
                  <button className="btn small ghost" onClick={() => void store.putDoc(`tool:${tool.id}`, tool, true)}>
                    {t('toolDelete')}
                  </button>
                )}
              </div>
            ))}
          </div>
        );
      })}

      <div className="card">
        <h2>{t('toolAdd')}</h2>
        <label className="field">
          <span>{t('toolName')}</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
        </label>
        <div className="field">
          <span>{t('toolLang')}</span>
          <div className="seg">
            {[meta.target, meta.source].map((l) => (
              <button key={l} className={toolLang === l ? 'on' : ''} onClick={() => setToolLang(l)}>
                {langName(l)}
              </button>
            ))}
          </div>
        </div>
        <label className="field">
          <span>{t('toolUrl')}</span>
          <input value={url} onChange={(e) => setUrl(e.target.value)} inputMode="url" placeholder="https://…{q}" />
          <span className="muted small">{t('toolUrlHint')}</span>
        </label>
        {err && <p className="small" style={{ color: 'var(--red, #b5322a)' }}>{err}</p>}
        <button className="btn primary" disabled={!name.trim() || !url.trim()} onClick={() => void add()}>
          {t('toolAdd')}
        </button>
      </div>
    </>
  );
}
