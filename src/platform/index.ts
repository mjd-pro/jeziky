import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { fetchTransport, SyncError, type Transport } from '../sync/client';
import { TOKEN_HEADER, type PairInfo } from '../sync/protocol';

export interface DesktopBridge {
  hubInfo(): Promise<(PairInfo & { port: number; stats: { events: number; docs: number; devices: { id: string; name?: string; lastSeen: number }[] } }) | { error: string }>;
  hubHello(): Promise<{ hubId: string; name: string }>;
  hubSync(req: unknown): Promise<unknown>;
  hubRegenerate(): Promise<string>;
  hubRename(name: string): Promise<string>;
  appInfo(): Promise<{ version: string; platform: string; arch: string; host: string }>;
  /** Lutrik App Centre: remember a finished session in "Recent courses" (texts already in the UI language). */
  sessionDone?(s: { personId: string; courseId: string; title: string; detail?: string }): Promise<boolean>;
  /** Lutrik App Centre: a recent course was opened; returns an unsubscribe function. */
  onOpenCourse?(cb: (c: { personId: string; courseId: string }) => void): () => void;
}

/** Native bridge of the lightweight Android shell (android-lite/). */
export interface AndroidLiteBridge {
  http(id: string, method: string, url: string, headersJson: string, body: string, timeoutMs: number): void;
  ttsLanguages(): string;
  ttsSpeak(text: string, lang: string, rate: number): boolean;
  ttsStop(): void;
  openUrl(url: string): void;
  exitApp(): void;
}

declare global {
  interface Window {
    jezikDesktop?: DesktopBridge;
    JezikAndroid?: AndroidLiteBridge;
    __jezikHttpCb?: (id: string, status: number, body: string) => void;
    __jezikBack?: () => string;
  }
}

export type PlatformKind = 'desktop' | 'android' | 'web';
const lite = window.JezikAndroid;
export const platform: PlatformKind = window.jezikDesktop ? 'desktop' : lite || Capacitor.isNativePlatform() ? 'android' : 'web';
export const desktop = window.jezikDesktop;

// ---------------- android-lite HTTP bridge ----------------
const pending = new Map<string, (status: number, body: string) => void>();
let reqNo = 0;
window.__jezikHttpCb = (id, status, body) => {
  const f = pending.get(id);
  pending.delete(id);
  f?.(status, body);
};
const liteTransport: Transport = (addr, token, path, body) =>
  new Promise((resolve, reject) => {
    const id = 'r' + ++reqNo;
    pending.set(id, (status, text) => {
      if (status === 0) return reject(new SyncError(text || 'unreachable'));
      if (status === 401) return reject(new SyncError('wrong pairing code'));
      if (status < 200 || status >= 300) return reject(new SyncError(`HTTP ${status}`));
      try {
        resolve(JSON.parse(text));
      } catch {
        reject(new SyncError('bad response'));
      }
    });
    lite!.http(
      id,
      body ? 'POST' : 'GET',
      `http://${addr}${path}`,
      JSON.stringify({ [TOKEN_HEADER]: token, 'content-type': 'application/json' }),
      body ? JSON.stringify(body) : '',
      body ? 30_000 : 4_000,
    );
  });

// ---------------- transport ----------------
const nativeTransport: Transport = async (addr, token, path, body) => {
  const r = await CapacitorHttp.request({
    url: `http://${addr}${path}`,
    method: body ? 'POST' : 'GET',
    headers: { [TOKEN_HEADER]: token, 'content-type': 'application/json' },
    data: body,
    connectTimeout: body ? 10_000 : 3_000,
    readTimeout: body ? 30_000 : 4_000,
    responseType: 'json',
  });
  if (r.status === 401) throw new SyncError('wrong pairing code');
  if (r.status < 200 || r.status >= 300) throw new SyncError(`HTTP ${r.status}`);
  return typeof r.data === 'string' ? JSON.parse(r.data) : r.data;
};

export const transport: Transport = async (addr, token, path, body) => {
  if (addr === 'ipc') {
    if (!desktop) throw new SyncError('no local hub');
    return path === '/api/hello' ? { app: 'jezik', protocol: 1, ...(await desktop.hubHello()) } : desktop.hubSync(body);
  }
  if (lite) return liteTransport(addr, token, path, body);
  return platform === 'android' ? nativeTransport(addr, token, path, body) : fetchTransport(addr, token, path, body);
};

// ---------------- text to speech ----------------
let webVoices: SpeechSynthesisVoice[] = [];
function loadWebVoices(): Promise<SpeechSynthesisVoice[]> {
  if (!('speechSynthesis' in window)) return Promise.resolve([]);
  webVoices = speechSynthesis.getVoices();
  if (webVoices.length) return Promise.resolve(webVoices);
  return new Promise((res) => {
    const done = () => {
      webVoices = speechSynthesis.getVoices();
      res(webVoices);
    };
    speechSynthesis.addEventListener('voiceschanged', done, { once: true });
    setTimeout(done, 1500);
  });
}

const ttsCache = new Map<string, Promise<boolean>>();

/** Is there a voice for this language (e.g. "sl-SI")? */
export function ttsAvailable(lang: string): Promise<boolean> {
  if (!ttsCache.has(lang)) {
    const base = lang.split('-')[0].toLowerCase();
    const p = (async () => {
      try {
        if (lite) {
          // the TTS engine starts asynchronously → poll for a few seconds
          for (let i = 0; i < 25; i++) {
            const js = lite.ttsLanguages();
            if (js) return (JSON.parse(js) as string[]).some((l) => l.toLowerCase().replace('_', '-').startsWith(base));
            await new Promise((r) => setTimeout(r, 200));
          }
          return false;
        }
        if (platform === 'android') {
          const { languages } = await TextToSpeech.getSupportedLanguages();
          return languages.some((l) => l.toLowerCase().replace('_', '-').startsWith(base));
        }
        const v = await loadWebVoices();
        return v.some((x) => x.lang.toLowerCase().replace('_', '-').startsWith(base));
      } catch {
        return false;
      }
    })();
    ttsCache.set(lang, p);
  }
  return ttsCache.get(lang)!;
}

export async function speak(text: string, lang: string, rate = 0.9) {
  const clean = text.replace(/…|\.\.\./g, ' ').replace(/\s+/g, ' ').trim();
  if (!clean) return;
  if (lite) {
    lite.ttsSpeak(clean, lang, rate);
    return;
  }
  if (platform === 'android') {
    await TextToSpeech.stop().catch(() => {});
    await TextToSpeech.speak({ text: clean, lang, rate, pitch: 1, volume: 1, category: 'playback' });
    return;
  }
  if (!('speechSynthesis' in window)) return;
  const voices = webVoices.length ? webVoices : await loadWebVoices();
  const base = lang.split('-')[0].toLowerCase();
  const voice = voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase()) ?? voices.find((v) => v.lang.toLowerCase().startsWith(base));
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = lang;
  if (voice) u.voice = voice;
  u.rate = rate;
  speechSynthesis.speak(u);
}

export async function voiceNames(lang: string): Promise<string[]> {
  const base = lang.split('-')[0].toLowerCase();
  if (platform === 'android') return (await ttsAvailable(lang)) ? ['Android TTS'] : [];
  return (await loadWebVoices()).filter((v) => v.lang.toLowerCase().startsWith(base)).map((v) => v.name);
}

// ---------------- misc ----------------
export function openUrl(url: string) {
  if (lite) lite.openUrl(url);
  // Capacitor hands navigation to foreign hosts over to the system browser
  else if (platform === 'android') window.location.href = url;
  else window.open(url, '_blank', 'noopener');
}

export const canExportFile = platform !== 'android';

export const canScanQr = platform !== 'desktop' && !!navigator.mediaDevices?.getUserMedia;
export const canRecord = typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

export function defaultDeviceName() {
  if (platform === 'android') return 'Android';
  if (platform === 'desktop') return /Mac/.test(navigator.userAgent) ? 'Mac' : /Win/.test(navigator.userAgent) ? 'Windows PC' : 'Computer';
  return 'Browser';
}

export function downloadText(filename: string, text: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
