import { describe, expect, it } from 'vitest';
import { BUILT_IN_TOOLS, lookupTool, toolHost, toolsForCourse, toolUrl, validToolUrl, type Tool } from '../src/core/tools';

const own: Tool = { id: 'mine', name: 'Termania', lang: 'sl', url: 'https://www.termania.net/iskanje?query={q}', person: 'p1' };

describe('tools', () => {
  it('builds look-up addresses with encoded words', () => {
    const fran = BUILT_IN_TOOLS.find((t) => t.id === 'fran')!;
    expect(toolUrl(fran, ' dober  dan ')).toBe('https://fran.si/iskanje?View=1&Query=dober%20dan');
    const prirucka = BUILT_IN_TOOLS.find((t) => t.id === 'prirucka')!;
    expect(toolUrl(prirucka, 'stůl')).toBe('https://prirucka.ujc.cas.cz/?slovo=st%C5%AFl');
  });

  it('opens an address without {q} as it is', () => {
    expect(toolUrl({ id: 'x', name: 'x', lang: 'sl', url: 'https://example.org/' }, 'miza')).toBe('https://example.org/');
  });

  it('groups tools by target then source language', () => {
    const groups = toolsForCourse('sl', 'cs', [own]);
    expect(groups.map((g) => g.lang)).toEqual(['sl', 'cs']);
    expect(groups[0].tools[0].id).toBe('mine');
    expect(groups[0].tools.map((t) => t.id)).toContain('fran');
    expect(groups[1].tools.map((t) => t.id)).toContain('prirucka');
    expect(groups[1].tools.map((t) => t.id)).not.toContain('seznam-cs-en'); // cs-en dictionary is no use in a cs-sl course
    expect(toolsForCourse('en', 'cs', []).flatMap((g) => g.tools.map((t) => t.id))).toContain('seznam-cs-en');
    expect(groups[1].tools.map((t) => t.id)).not.toContain('fran');
  });

  it('picks the look-up tool: chosen, else a built-in for exactly that language', () => {
    expect(lookupTool('sl', [own], 'mine')?.id).toBe('mine');
    expect(lookupTool('sl', [own])?.id).toBe('fran'); // adding a tool does not take over Look up
    expect(lookupTool('xx', [{ ...own, lang: 'xx' }])?.id).toBe('forvo'); // only the all-languages built-in fits
    expect(lookupTool('sl', [], 'gone')?.id).toBe('fran');
    expect(lookupTool('en', [])?.id).toBe('cambridge');
  });

  it('accepts only http(s) addresses for own tools and shows the host', () => {
    expect(validToolUrl('https://www.termania.net/iskanje?query={q}')).toBe(true);
    expect(validToolUrl('javascript:alert(1)')).toBe(false);
    expect(validToolUrl('not a url')).toBe(false);
    expect(toolHost(own)).toBe('www.termania.net');
  });
});
