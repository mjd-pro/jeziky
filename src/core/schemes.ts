// Colour schemes (openspec/specs/people-and-settings, Theme). Chosen per device; colours live in styles/app.css.
// a1 = fill under white text, acc = accent for text on the light / dark background (all >= 4.6:1, from the
// "Jeziky 0.2 redesign" canvas). The values here only draw the swatches in Settings.

export const SCHEMES = ['vidra', 'vijolicna', 'gozd', 'zahod', 'sepie', 'cb'] as const;
export type Scheme = (typeof SCHEMES)[number];
export const DEFAULT_SCHEME: Scheme = 'vidra';

export const SCHEME_SWATCH: Record<Scheme, [string, string]> = {
  vidra: ['#007ac1', '#188372'],
  vijolicna: ['#6a4fb8', '#c04a7a'],
  gozd: ['#398425', '#008376'],
  zahod: ['#b35f00', '#c44a59'],
  sepie: ['#7a4a24', '#8c6a3e'],
  cb: ['#1f1e1c', '#4a4740'],
};

/** A stored value from an older or newer app version falls back to the default. */
export function schemeOf(value: unknown): Scheme {
  return (SCHEMES as readonly unknown[]).includes(value) ? (value as Scheme) : DEFAULT_SCHEME;
}
