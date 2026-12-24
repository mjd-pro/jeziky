import { useEffect, useMemo, useRef, useState } from 'react';
import { LookUp } from './Tools';
import { createEmptyCard, type Card } from 'ts-fsrs';
import type { PackItem, Rating, ReviewMode } from '../core/types';
import { applyRating, comesBackToday, type CourseView, type QueueCard } from '../core/engine';
import { pickTask, type WordTask } from '../core/wordtask';
import { answerSound } from './sounds';
import { checkAnswer, expandAnswers, type Verdict } from '../core/util';
import { useApp, useT } from './ctx';
import { Rich, Speak, useTts } from './common';
import { IconFlag } from './icons';
import { speak } from '../platform';
import { setReportContext } from '../core/report';

const POS: Record<string, Record<string, string>> = {
  cs: { noun: 'podst. jm.', verb: 'sloveso', adj: 'příd. jm.', adv: 'příslovce', pron: 'zájmeno', num: 'číslovka', prep: 'předložka', conj: 'spojka', part: 'částice', interj: 'citoslovce', phrase: 'fráze' },
  sl: { noun: 'samostalnik', verb: 'glagol', adj: 'pridevnik', adv: 'prislov', pron: 'zaimek', num: 'števnik', prep: 'predlog', conj: 'veznik', part: 'členek', interj: 'medmet', phrase: 'fraza' },
  en: { noun: 'noun', verb: 'verb', adj: 'adjective', adv: 'adverb', pron: 'pronoun', num: 'numeral', prep: 'preposition', conj: 'conjunction', part: 'particle', interj: 'interjection', phrase: 'phrase' },
};
const GENDER: Record<string, string> = { m: 'm.', f: 'ž.', n: 's.', pl: 'pl.' };

/** withForms = false on the question side of a task, where the forms would give the answer away. */
export function gramLine(it: PackItem, lang: string, withForms = true) {
  const parts = [POS[lang]?.[it.pos] ?? it.pos];
  if (it.g) parts.push(GENDER[it.g] ?? it.g);
  if (it.forms && withForms) parts.push(it.forms);
  return parts.join(' · ');
}

export function CardRunner({ view, initial, onFinish }: { view: CourseView; initial: QueueCard[]; onFinish: (stats: { reviewed: number; fresh: number }) => void }) {
  const { t } = useT();
  const [queue, setQueue] = useState<QueueCard[]>(initial);
  const [stats, setStats] = useState({ reviewed: 0, fresh: 0 });
  const ttsOk = useTts(view.pack.meta.ttsTarget);
  const cur = queue[0];

  // the task is fixed when a card comes up (not re-chosen after rating)
  const task = useMemo<WordTask | undefined>(
    () => (cur ? pickTask(view.states.get(cur.item.id), cur.item, view.course.level, view.pack.units, ttsOk) : undefined),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cur, ttsOk],
  );
  const mode: ReviewMode | undefined = task?.mode;

  useEffect(() => {
    if (!cur) onFinish(stats);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur]);

  const { store, course } = useApp();

  useEffect(() => {
    setReportContext({ item: cur?.item.id, itemText: cur ? `${cur.item.t} = ${cur.item.s}` : undefined, mode });
    return () => setReportContext({ item: undefined, itemText: undefined, mode: undefined });
  }, [cur, mode]);

  async function rate(r: Rating, m: ReviewMode) {
    if (!cur || !course) return;
    const now = Date.now();
    const prev = view.states.get(cur.item.id)?.card ?? (createEmptyCard(new Date(now)) as Card);
    const next = applyRating(prev, r, now);
    await store.record({ k: 'rev', course: course.id, item: cur.item.id, r, m });
    setStats((s) => ({ reviewed: s.reviewed + (m === 'intro' ? 0 : 1), fresh: s.fresh + (m === 'intro' ? 1 : 0) }));
    setQueue((q) => {
      const rest = q.slice(1);
      if (comesBackToday(next, now)) {
        const pos = Math.min(rest.length, 3 + (rest.length > 6 ? 2 : 0));
        rest.splice(pos, 0, { item: cur.item, isNew: false });
      }
      return rest;
    });
  }

  if (!cur || !mode || !task) return <div className="card center muted">{t('noCards')}</div>;
  return (
    <div className="card flash" key={cur.item.id + ':' + queue.length + ':' + mode}>
      {mode === 'intro' ? (
        <IntroCard item={cur.item} view={view} onRate={(r) => rate(r, 'intro')} />
      ) : task.mode === 'recog' ? (
        <RecogCard item={cur.item} view={view} onRate={(r) => rate(r, 'recog')} />
      ) : task.mode === 'choose' ? (
        <ChooseCard item={cur.item} view={view} task={task} onRate={(r) => rate(r, 'choose')} />
      ) : (
        <TypeCard
          item={cur.item}
          view={view}
          listen={task.mode === 'listen'}
          masked={task.mode === 'fill' ? task.masked : undefined}
          onRate={(r) => rate(r, task.mode)}
        />
      )}
      <div className="cardfoot">
        <span>{t('cardsLeft', { n: queue.length })}</span>
        <FlagButton itemId={cur.item.id} />
      </div>
    </div>
  );
}

function ItemDetails({ item, view, showWord = true }: { item: PackItem; view: CourseView; showWord?: boolean }) {
  const { t, lang } = useT();
  const tts = view.pack.meta.ttsTarget;
  return (
    <>
      {showWord && (
        <div className="row" style={{ justifyContent: 'center' }}>
          <span className="word serif">{item.t}</span>
          <Speak text={item.t} lang={tts} />
        </div>
      )}
      <div className="gram">{gramLine(item, lang)}</div>
      <div className="meaning">{item.s}</div>
      <div className="row" style={{ justifyContent: 'center' }}>
        <LookUp word={item.t} />
      </div>
      {item.ff && (
        <div className="ff">
          <b>{t('falseFriend')}</b> {t('ffLine', { cs: item.ff.cs, means: item.ff.cs_means })}
        </div>
      )}
      {item.ex && (
        <div className="ex">
          <div className="row">
            <span className="t" style={{ flex: 1 }}>
              {item.ex.t}
            </span>
            <Speak text={item.ex.t} lang={tts} />
          </div>
          <div className="s">{item.ex.s}</div>
        </div>
      )}
      {item.n && (
        <div className="note">
          <Rich text={item.n} />
        </div>
      )}
    </>
  );
}

function IntroCard({ item, view, onRate }: { item: PackItem; view: CourseView; onRate: (r: Rating) => void }) {
  const { t } = useT();
  useKeys({ Enter: () => onRate(1), '1': () => onRate(1), '4': () => onRate(4) });
  return (
    <>
      <div className="front">
        <span className="badge new">{t('newWord')}</span>
        <div className="row" style={{ justifyContent: 'center' }}>
          <span className="word serif">{item.t}</span>
          <Speak text={item.t} lang={view.pack.meta.ttsTarget} auto />
        </div>
        <ItemDetails item={item} view={view} showWord={false} />
      </div>
      <div className="grid2">
        <button className="btn" onClick={() => onRate(4)}>
          {t('knowIt')}
        </button>
        <button className="btn primary" onClick={() => onRate(1)}>
          {t('learnIt')}
        </button>
      </div>
    </>
  );
}

function RatingButtons({ onRate }: { onRate: (r: Rating) => void }) {
  const { t } = useT();
  useKeys({ '1': () => onRate(1), '2': () => onRate(2), '3': () => onRate(3), '4': () => onRate(4), Enter: () => onRate(3) });
  return (
    <div className="rate">
      <button className="btn again" onClick={() => onRate(1)}>
        {t('again')}
      </button>
      <button className="btn hard" onClick={() => onRate(2)}>
        {t('hard')}
      </button>
      <button className="btn good" onClick={() => onRate(3)}>
        {t('good')}
      </button>
      <button className="btn easy" onClick={() => onRate(4)}>
        {t('easy')}
      </button>
    </div>
  );
}

function RecogCard({ item, view, onRate }: { item: PackItem; view: CourseView; onRate: (r: Rating) => void }) {
  const { t } = useT();
  const [shown, setShown] = useState(false);
  useKeys(shown ? {} : { ' ': () => setShown(true), Enter: () => setShown(true) });
  return (
    <>
      <div className="front">
        <span className="badge mode">{t('whatMeans')}</span>
        <div className="row" style={{ justifyContent: 'center' }}>
          <span className="word serif">{item.t}</span>
          <Speak text={item.t} lang={view.pack.meta.ttsTarget} auto />
        </div>
        {shown && <ItemDetails item={item} view={view} showWord={false} />}
      </div>
      {shown ? (
        <RatingButtons onRate={onRate} />
      ) : (
        <button className="btn primary big" onClick={() => setShown(true)}>
          {t('showAnswer')}
        </button>
      )}
    </>
  );
}

function ChooseCard({ item, view, task, onRate }: { item: PackItem; view: CourseView; task: Extract<WordTask, { mode: 'choose' }>; onRate: (r: Rating) => void }) {
  const { t, lang } = useT();
  const { store } = useApp();
  const [picked, setPicked] = useState<number | null>(null);
  const tts = view.pack.meta.ttsTarget;
  const targetName = view.pack.meta.targetName[lang] ?? view.pack.meta.target;
  const ok = picked === task.answer;
  function pick(i: number) {
    if (picked !== null) return;
    setPicked(i);
    answerSound(i === task.answer, store.meta.sounds !== false);
    void speak(item.t, tts);
  }
  const keys: Record<string, () => void> = {};
  if (picked === null) task.options.forEach((_, i) => (keys[String(i + 1)] = () => pick(i)));
  else keys.Enter = () => onRate(ok ? 3 : 1);
  useKeys(keys);
  return (
    <>
      <div className="front">
        <span className="badge mode">{task.dir === 't2s' ? t('whatMeans') : t('chooseWord', { lang: targetName })}</span>
        {task.dir === 't2s' ? (
          <div className="row" style={{ justifyContent: 'center' }}>
            <span className="word serif">{item.t}</span>
            <Speak text={item.t} lang={tts} auto />
          </div>
        ) : (
          <>
            <div className="meaning" style={{ fontSize: 26, fontWeight: 600 }}>
              {item.s}
            </div>
            <div className="gram">{gramLine(item, lang, false)}</div>
          </>
        )}
        <div className={'options' + (task.options.length > 4 ? ' six' : '')} role="group" aria-label={t('chooseAnswer')}>
          {task.options.map((o, i) => (
            <button
              key={i}
              className={
                'btn option' +
                (task.dir === 's2t' ? ' serif' : '') +
                (picked !== null && i === task.answer ? ' right' : '') +
                (picked === i && !ok ? ' wrongpick' : '')
              }
              disabled={picked !== null}
              onClick={() => pick(i)}
            >
              <kbd>{i + 1}</kbd>
              <span>{o}</span>
            </button>
          ))}
        </div>
        {picked !== null && (
          <>
            {ok ? <div className="verdict ok">{t('correct')}</div> : <ItemDetails item={item} view={view} showWord={task.dir === 's2t'} />}
          </>
        )}
      </div>
      {picked !== null && (
        <div className="row">
          <span className="spacer" />
          <button className="btn primary" onClick={() => onRate(ok ? 3 : 1)} autoFocus>
            {t('next')}
          </button>
        </div>
      )}
    </>
  );
}

function TypeCard({ item, view, listen, masked, onRate }: { item: PackItem; view: CourseView; listen: boolean; masked?: string; onRate: (r: Rating) => void }) {
  const { t, lang } = useT();
  const { store } = useApp();
  const [val, setVal] = useState('');
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const tts = view.pack.meta.ttsTarget;
  const accepted = useMemo(() => expandAnswers(item.t, item.alt), [item]);
  const targetName = view.pack.meta.targetName[lang] ?? view.pack.meta.target;

  useEffect(() => {
    inputRef.current?.focus();
    if (listen) void speak(item.t, tts, 0.85);
  }, [item, listen, tts]);

  function check(giveUp = false) {
    const v = giveUp ? 'wrong' : checkAnswer(val, accepted).verdict;
    setVerdict(v);
    answerSound(v !== 'wrong', store.meta.sounds !== false);
    if (v !== 'wrong' || listen) void speak(item.t, tts);
  }
  const rating: Rating = verdict === 'exact' ? 3 : verdict === 'close' ? 2 : 1;
  useKeys(verdict ? { Enter: () => onRate(rating) } : {});

  return (
    <>
      <div className="front">
        <span className="badge mode">{listen ? t('listenWrite') : masked ? t('fillWord', { lang: targetName }) : t('writeSl', { lang: targetName })}</span>
        {listen ? (
          <button className="btn" onClick={() => void speak(item.t, tts, 0.8)}>
            🔊 {t('replay')}
          </button>
        ) : (
          <>
            <div className="meaning" style={{ fontSize: 26, fontWeight: 600 }}>
              {item.s}
            </div>
            <div className="gram">{gramLine(item, lang, false)}</div>
            {masked && !verdict && (
              <div className="masked serif" aria-label={t('maskedWord', { n: masked.split('_').length - 1 })}>
                {[...masked].map((c, i) => (c === '_' ? <i key={i} /> : <span key={i}>{c}</span>))}
              </div>
            )}
          </>
        )}
        {!verdict ? (
          <form
            style={{ width: '100%' }}
            onSubmit={(e) => {
              e.preventDefault();
              if (val.trim()) check();
            }}
          >
            <input
              ref={inputRef}
              className="answer-input"
              value={val}
              onChange={(e) => setVal(e.target.value)}
              autoCapitalize="off"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
              lang={view.pack.meta.target}
            />
          </form>
        ) : (
          <>
            <div className={'verdict ' + (verdict === 'exact' ? 'ok' : verdict === 'close' ? 'close' : 'bad')}>
              {verdict === 'exact' ? t('correct') : verdict === 'close' ? t('almost') : t('wrong')}
              {verdict !== 'exact' && <span className="ans">{item.t}</span>}
              {verdict === 'close' && <span className="small">({val})</span>}
            </div>
            <ItemDetails item={item} view={view} showWord={verdict === 'exact'} />
          </>
        )}
      </div>
      {!verdict ? (
        <div className="grid2">
          <button className="btn" onClick={() => check(true)}>
            {t('dontKnow')}
          </button>
          <button className="btn primary" disabled={!val.trim()} onClick={() => check()}>
            {t('check')}
          </button>
        </div>
      ) : (
        <div className="row">
          {verdict !== 'exact' && val.trim() && (
            <button className="btn ghost small" onClick={() => onRate(3)}>
              {t('iWasRight')}
            </button>
          )}
          <span className="spacer" />
          <button className="btn primary" onClick={() => onRate(rating)} autoFocus>
            {t('next')}
          </button>
        </div>
      )}
    </>
  );
}

export function FlagButton({ itemId }: { itemId: string }) {
  const { store, course, toast } = useApp();
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  if (!open)
    return (
      <button className="linkbtn" onClick={() => setOpen(true)} title={t('flag')}>
        <span style={{ display: 'inline-flex', width: 14, height: 14, verticalAlign: -2 }}>
          <IconFlag />
        </span>{' '}
        {t('flag')}
      </button>
    );
  return (
    <div style={{ width: '100%' }}>
      <textarea placeholder={t('flagPrompt')} value={text} onChange={(e) => setText(e.target.value)} autoFocus style={{ minHeight: 60 }} />
      <div className="row" style={{ marginTop: 6 }}>
        <span className="spacer" />
        <button className="btn small ghost" onClick={() => setOpen(false)}>
          {t('cancel')}
        </button>
        <button
          className="btn small primary"
          disabled={!text.trim()}
          onClick={async () => {
            if (!course) return;
            await store.record({ k: 'flag', course: course.id, item: itemId, text: text.trim() });
            setOpen(false);
            setText('');
            toast(t('flagged'));
          }}
        >
          {t('save')}
        </button>
      </div>
    </div>
  );
}

/** Keyboard shortcuts for desktop (ignored while typing in a field). */
export function useKeys(map: Record<string, () => void>) {
  const ref = useRef(map);
  ref.current = map;
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'TEXTAREA' || (tag === 'INPUT' && e.key !== 'Enter')) return;
      if (tag === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) return; // let the focused button handle it
      const f = ref.current[e.key];
      if (f) {
        e.preventDefault();
        f();
      }
    };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, []);
}
