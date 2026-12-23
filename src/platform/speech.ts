/**
 * Speech to text (B-001). Android only: the Capacitor app uses @capacitor-community/speech-recognition, the lite APK
 * its own bridge. Both use the phone's recogniser (usually Google), which may send the voice to Google unless offline
 * speech is installed – the UI asks before the first use (see Speaking.tsx).
 */
import { Capacitor } from '@capacitor/core';
import { SpeechRecognition } from '@capacitor-community/speech-recognition';

export interface SpeechHandlers {
  /** current text; `final` once the recogniser has stopped */
  onText: (text: string, final: boolean) => void;
  onError: (message: string) => void;
}

interface LiteSpeech {
  sttAvailable?: () => boolean;
  sttStart?: (lang: string) => void;
  sttStop?: () => void;
}

declare global {
  interface Window {
    __jezikSttCb?: (kind: 'partial' | 'final' | 'error', text: string) => void;
  }
}

const lite = (): LiteSpeech | undefined => window.JezikAndroid as LiteSpeech | undefined;

export async function speechAvailable(): Promise<boolean> {
  try {
    const l = lite();
    if (l) return !!l.sttAvailable?.();
    if (Capacitor.isNativePlatform()) return (await SpeechRecognition.available()).available;
  } catch {
    /* no recogniser */
  }
  return false;
}

/** Start listening in `lang` (e.g. "sl-SI"); returns a function that stops early. */
export async function listen(lang: string, h: SpeechHandlers): Promise<() => void> {
  const l = lite();
  if (l?.sttStart) {
    window.__jezikSttCb = (kind, text) => {
      if (kind === 'error') h.onError(text);
      else h.onText(text, kind === 'final');
    };
    l.sttStart(lang);
    return () => l.sttStop?.();
  }
  const perm = await SpeechRecognition.requestPermissions();
  if (perm.speechRecognition !== 'granted') throw new Error('permission');
  let last = '';
  await SpeechRecognition.removeAllListeners();
  await SpeechRecognition.addListener('partialResults', (d) => {
    last = d.matches?.[0] ?? last;
    h.onText(last, false);
  });
  await SpeechRecognition.addListener('listeningState', (d) => {
    if (d.status === 'stopped') {
      h.onText(last, true);
      void SpeechRecognition.removeAllListeners();
    }
  });
  SpeechRecognition.start({ language: lang, partialResults: true, popup: false, maxResults: 1 }).catch((e: Error) => h.onError(e.message));
  return () => void SpeechRecognition.stop();
}
