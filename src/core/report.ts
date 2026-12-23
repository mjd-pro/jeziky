// "Prijavi napako" — collects where the user is in the app and opens an e-mail to the developer.
export const REPORT_EMAIL = 'matic@mjd.si';
declare const __APP_VERSION__: string;
export const APP_VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev';

export type ReportCtx = Record<string, string | number | undefined>;

let current: ReportCtx = {};
/** Screens add what they show (screen, unit, item, drill …); keys set to undefined are removed. */
export function setReportContext(patch: ReportCtx, replace = false) {
  current = replace ? { ...patch } : { ...current, ...patch };
  for (const k of Object.keys(current)) if (current[k] === undefined || current[k] === '') delete current[k];
}
export function getReportContext(): ReportCtx {
  return { ...current };
}

const LABELS: Record<string, string> = {
  screen: 'Zaslon',
  step: 'Korak',
  unit: 'Lekcija',
  tab: 'Zavihek',
  item: 'Beseda/fraza',
  itemText: 'Besedilo',
  mode: 'Način kartice',
  grammar: 'Slovnica',
  drill: 'Vaja',
  reading: 'Branje',
  speaking: 'Govorjenje',
  resource: 'Namig',
  course: 'Tečaj',
  level: 'Raven',
  uiLang: 'Jezik vmesnika',
};

export function buildReportMail(ctx: ReportCtx, env: { platform: string; device: string; prompt: string; now?: Date }) {
  const now = env.now ?? new Date();
  const where = [ctx.screen, ctx.step, ctx.unit, ctx.item ?? ctx.drill ?? ctx.reading ?? ctx.speaking ?? ctx.grammar].filter(Boolean).join(' / ');
  const subject = `Jeziky ${APP_VERSION} – napaka: ${where || 'aplikacija'}`;
  const lines = [
    env.prompt,
    '',
    '',
    '',
    '— — — Tehnični podatki (ne briši) — — —',
    ...Object.entries(ctx).map(([k, v]) => `${LABELS[k] ?? k}: ${v}`),
    `Verzija: ${APP_VERSION}`,
    `Platforma: ${env.platform} (${env.device})`,
    `Čas: ${now.toISOString()}`,
  ];
  const body = lines.join('\n');
  return { subject, body, url: `mailto:${REPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` };
}
