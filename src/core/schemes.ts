// Colour schemes (openspec/specs/people-and-settings, Theme). Chosen per device; colours live in styles/app.css.
// a1 = fill under white text, acc = accent for text on the light / dark background (all >= 4.6:1, from the
// "Jeziky 0.2 redesign" canvas). The values here only draw the swatches in Settings.

export const SCHEMES = ['vidra', 'vijolicna', 'gozd', 'zahod', 'sepie', 'cb'] as const;
export type Scheme = (typeof SCHEMES)[number];
export const DEFAULT_SCHEME: Scheme = 'vidra';

/** Swatches as drawn on the canvas board "Settings" (brighter than the fills, never under text). */
export const SCHEME_SWATCH: Record<Scheme, [string, string]> = {
  vidra: ['#33a8f2', '#63c1ae'],
  vijolicna: ['#6a4fb8', '#c04a7a'],
  gozd: ['#398425', '#008376'],
  zahod: ['#d9822b', '#c94f5d'],
  sepie: ['#7a4a24', '#b08550'],
  cb: ['#1f1e1c', '#8a857c'],
};

/** A stored value from an older or newer app version falls back to the default. */
export function schemeOf(value: unknown): Scheme {
  return (SCHEMES as readonly unknown[]).includes(value) ? (value as Scheme) : DEFAULT_SCHEME;
}
