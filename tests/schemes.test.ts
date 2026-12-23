import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { DEFAULT_SCHEME, SCHEMES, schemeOf } from '../src/core/schemes';
import { makeT } from '../src/i18n';

const css = readFileSync(new URL('../src/styles/app.css', import.meta.url), 'utf8');

/** Colours set for a scheme in one theme, read from app.css. */
function colours(scheme: string, dark: boolean): { a1: string; a2: string; acc: string } {
  const out: Record<string, string> = {};
  for (const m of css.matchAll(/^(:root[^{]*)\{([^}]*)\}/gm)) {
    const sel = m[1].split(',').map((s) => s.trim());
    const fits = sel.some((s) => {
      const d = s.includes('data-theme="dark"');
      const sc = /data-scheme="([^"]+)"/.exec(s)?.[1];
      return (!d || dark) && (sc === undefined || sc === scheme);
    });
    if (!fits) continue;
    for (const v of m[2].matchAll(/--(a1|a2|acc):\s*(#[0-9a-f]{6})/gi)) out[v[1]] = v[2];
  }
  return { a1: out.a1, a2: out.a2, acc: out.acc };
}

function lum(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const contrast = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

describe('colour schemes', () => {
  it('falls back to Vydra for unknown or missing values', () => {
    expect(DEFAULT_SCHEME).toBe('vidra');
    expect(schemeOf(undefined)).toBe('vidra');
    expect(schemeOf('neon')).toBe('vidra');
    expect(schemeOf('sepie')).toBe('sepie');
  });

  it('has six schemes, each named in cs, en and sl', () => {
    expect(SCHEMES).toHaveLength(6);
    for (const lang of ['cs', 'en', 'sl'] as const) {
      const t = makeT(lang);
      for (const s of SCHEMES) expect(t(`scheme_${s}`)).not.toBe(`scheme_${s}`);
    }
  });

  it('every scheme is readable in light and dark', () => {
    for (const s of SCHEMES)
      for (const [dark, bg] of [[false, '#eef1f5'], [true, '#121418']] as const) {
        const { a1, a2, acc } = colours(s, dark);
        expect(contrast(a2, '#ffffff'), `${s} ${dark ? 'dark' : 'light'} white on gradient end`).toBeGreaterThanOrEqual(4.5);
        expect(contrast(a1, '#ffffff'), `${s} ${dark ? 'dark' : 'light'} white on fill`).toBeGreaterThanOrEqual(4.5);
        expect(contrast(acc, bg), `${s} ${dark ? 'dark' : 'light'} accent on background`).toBeGreaterThanOrEqual(4.5);
      }
  });
});
