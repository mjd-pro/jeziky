import type { Screen } from './ctx';

export type MainTab = 'home' | 'library' | 'stats' | 'sync' | 'settings';
export const MAIN_TABS: MainTab[] = ['home', 'library', 'stats', 'sync', 'settings'];

/** Which bottom-bar tab a screen belongs to, or null when the bar is hidden (practice, people, no course yet). */
export function mainTabOf(screen: Screen, hasCourse: boolean): MainTab | null {
  if (!hasCourse) return null;
  switch (screen.name) {
    case 'home':
    case 'library':
    case 'stats':
    case 'sync':
    case 'settings':
      return screen.name;
    case 'tools':
      return 'library';
    default:
      return null;
  }
}
