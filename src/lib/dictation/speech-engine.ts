// Browser speech wrapper. Never touches window at import time and never accesses raw audio
// (no getUserMedia / MediaRecorder): only the recognizer's text results are used.
export type SpeechErrorCode = 'not-allowed' | 'no-speech' | 'network' | 'audio-capture' | 'aborted' | 'unknown';
export type SpeechEvent =
  | { type: 'final'; text: string; startedAt: number; endedAt: number }
  | { type: 'interim'; text: string }
  | { type: 'error'; code: SpeechErrorCode; message: string }
  | { type: 'state'; listening: boolean };

type ResultAlt = { transcript: string };
type ResultItem = { isFinal: boolean; [index: number]: ResultAlt };
export type RecognitionResultEvent = { resultIndex: number; results: { length: number; [index: number]: ResultItem } };
export type RecognitionErrorEvent = { error?: string };

export interface RecognitionLike {
  continuous: boolean; interimResults: boolean; lang: string;
  start(): void; stop(): void; abort(): void;
  onresult: ((e: RecognitionResultEvent) => void) | null;
  onerror: ((e: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}
export type RecognitionCtor = new () => RecognitionLike;

type WinLike = { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };

export function getRecognitionCtor(win?: WinLike): RecognitionCtor | null {
  const w: WinLike | undefined = win ?? (typeof window !== 'undefined' ? (window as unknown as WinLike) : undefined);
  if (!w) return null;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isSpeechSupported(win?: WinLike): boolean {
  return getRecognitionCtor(win) !== null;
}

export function mapSpeechError(code: string): { code: SpeechErrorCode; message: string } {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return { code: 'not-allowed', message: "Microphone access is blocked. Allow it in your browser's site settings and try again." };
    case 'no-speech':
      return { code: 'no-speech', message: "We didn't hear anything. Try again closer to your mic." };
    case 'network':
      return { code: 'network', message: 'Speech service unreachable. Check your connection.' };
    case 'audio-capture':
      return { code: 'audio-capture', message: 'No microphone found.' };
    case 'aborted':
      return { code: 'aborted', message: 'Dictation stopped.' };
    default:
      return { code: 'unknown', message: 'Dictation error. Try again.' };
  }
}

export function createSpeechEngine(opts: { onEvent: (e: SpeechEvent) => void; lang?: string; clock?: () => number; ctor?: RecognitionCtor | null }): { start(): void; stop(): void; dispose(): void; readonly listening: boolean } {
  const clock = opts.clock ?? (() => Date.now());
  const Ctor = opts.ctor === undefined ? getRecognitionCtor() : opts.ctor;
  let rec: RecognitionLike | null = null;
  let wantListening = false;
  let listening = false;
  let boundary = 0;

  const setListening = (v: boolean) => {
    if (listening === v) return;
    listening = v;
    opts.onEvent({ type: 'state', listening: v });
  };

  function ensure(): RecognitionLike | null {
    if (rec) return rec;
    if (!Ctor) return null;
    const r = new Ctor();
    r.continuous = true;
    r.interimResults = true;
    r.lang = opts.lang ?? 'en-US';
    r.onstart = () => setListening(true);
    r.onresult = e => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        const text = (res[0]?.transcript ?? '').trim();
        if (res.isFinal) {
          if (text) {
            const endedAt = clock();
            opts.onEvent({ type: 'final', text, startedAt: boundary, endedAt });
            boundary = endedAt;
          }
        } else if (text) {
          interim += (interim ? ' ' : '') + text;
        }
      }
      if (interim) opts.onEvent({ type: 'interim', text: interim });
    };
    r.onerror = e => {
      const mapped = mapSpeechError(e.error ?? '');
      if (mapped.code === 'not-allowed' || mapped.code === 'audio-capture') wantListening = false;
      opts.onEvent({ type: 'error', ...mapped });
    };
    r.onend = () => {
      if (wantListening) {
        boundary = clock();
        r.start();
      } else {
        setListening(false);
      }
    };
    rec = r;
    return r;
  }

  return {
    start() {
      const r = ensure();
      if (!r) {
        opts.onEvent({ type: 'error', code: 'unknown', message: 'Dictation error. Try again.' });
        return;
      }
      wantListening = true;
      boundary = clock();
      r.start();
    },
    stop() {
      wantListening = false;
      rec?.stop();
    },
    dispose() {
      wantListening = false;
      if (rec) {
        rec.onresult = null; rec.onerror = null; rec.onend = null; rec.onstart = null;
        rec.abort();
        rec = null;
      }
      listening = false;
    },
    get listening() { return listening; },
  };
}
