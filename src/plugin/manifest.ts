import type { PluginManifest } from '@lutrik/sdk';
import pkg from '../../package.json';

/**
 * Jeziky as the Lutrik App Centre sees it (SDK 2.12, openspec/specs/app-centre). Used only by the desktop main
 * process; the renderer and the Android app never import the SDK.
 * id = the App Centre id and IPC prefix ("jeziky:…"); never change it. The version always comes from package.json.
 * Kind titles are App Centre metadata (English, like every Lutrik app); recent items carry text in the UI language.
 */
export const manifest: PluginManifest = {
  id: 'jeziky',
  name: 'Jeziky',
  version: pkg.version,
  description: 'Daily language practice — Czech → Slovenian first. Wi-Fi sync between Android and desktop.',
  tagline: 'Language lessons and drills',
  apiVersion: 2,
  category: 'other',
  accent: '#6a4fb8',
  accent2: '#c04a7a',
  icon: 'icon-256.png',
  logoLight: 'logo-light.png',
  logoDark: 'logo-dark.png',
  capabilities: { network: { hosts: [] }, services: [], devices: ['microphone'] },
  contributes: {
    actions: [{ id: 'open-course', title: 'Open a course in Jeziky', accepts: 'none' }],
    recents: { kinds: [{ id: 'courses', title: 'Recent courses' }] },
  },
};

export const OPEN_COURSE = `${manifest.id}/open-course`;
export const RECENT_KIND = 'courses';
