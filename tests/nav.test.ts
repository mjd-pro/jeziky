import { describe, expect, it } from 'vitest';
import { mainTabOf, MAIN_TABS } from '../src/ui/nav';

describe('bottom bar', () => {
  it('shows on the main screens and marks the right tab', () => {
    for (const tab of MAIN_TABS) expect(mainTabOf({ name: tab }, true)).toBe(tab);
    expect(mainTabOf({ name: 'library', unitId: 'a1-01' }, true)).toBe('library');
    expect(mainTabOf({ name: 'tools' }, true)).toBe('library');
  });

  it('hides during practice and on the people screens', () => {
    expect(mainTabOf({ name: 'session' }, true)).toBeNull();
    expect(mainTabOf({ name: 'session', extra: true }, true)).toBeNull();
    expect(mainTabOf({ name: 'people' }, true)).toBeNull();
    expect(mainTabOf({ name: 'person', personId: 'p1' }, true)).toBeNull();
  });

  it('hides when no person with a course is chosen', () => {
    expect(mainTabOf({ name: 'settings' }, false)).toBeNull();
    expect(mainTabOf({ name: 'sync' }, false)).toBeNull();
  });
});
