/* eslint-disable @typescript-eslint/no-explicit-any -- fake recognizer mirrors the untyped browser handler slots */
import { describe, it, expect } from 'vitest';
import { createSpeechEngine, mapSpeechError, isSpeechSupported, type RecognitionLike, type SpeechEvent } from '@/lib/dictation/speech-engine';
class FakeRec implements RecognitionLike {
  static last: FakeRec; continuous = false; interimResults = false; lang = ''; started = 0; aborted = false;
  onresult: any = null; onerror: any = null; onend: any = null; onstart: any = null;
  constructor() { FakeRec.last = this; }
  start() { this.started++; this.onstart?.(); } stop() { this.onend?.(); } abort() { this.aborted = true; }
}
const result = (texts: [string, boolean][], resultIndex = 0) => ({ resultIndex, results: texts.map(([t, f]) => Object.assign([{ transcript: t }], { isFinal: f })) });

describe('speech engine', () => {
  it('emits final segments with contiguous timestamps', () => {
    let t = 1000; const events: SpeechEvent[] = [];
    const eng = createSpeechEngine({ onEvent: e => events.push(e), clock: () => t, ctor: FakeRec });
    eng.start(); t = 5000; FakeRec.last.onresult(result([['hello world', true]]));
    t = 9000; FakeRec.last.onresult(result([['hello world', true], ['second part', true]], 1));
    const finals = events.filter(e => e.type === 'final');
    expect(finals).toEqual([{ type: 'final', text: 'hello world', startedAt: 1000, endedAt: 5000 }, { type: 'final', text: 'second part', startedAt: 5000, endedAt: 9000 }]);
    expect(FakeRec.last.continuous).toBe(true); expect(FakeRec.last.interimResults).toBe(true);
  });
  it('auto-restarts on end while listening, not after stop', () => {
    const eng = createSpeechEngine({ onEvent: () => {}, ctor: FakeRec });
    eng.start(); FakeRec.last.onend(); expect(FakeRec.last.started).toBe(2);
    eng.stop(); expect(FakeRec.last.started).toBe(2);
  });
  it('maps errors and stops restarting on permission denial', () => {
    const events: SpeechEvent[] = [];
    const eng = createSpeechEngine({ onEvent: e => events.push(e), ctor: FakeRec });
    eng.start(); FakeRec.last.onerror({ error: 'not-allowed' }); FakeRec.last.onend();
    expect(events).toContainEqual(expect.objectContaining({ type: 'error', code: 'not-allowed' }));
    expect(FakeRec.last.started).toBe(1);
    expect(mapSpeechError('weird').code).toBe('unknown');
  });
  it('detects support', () => {
    expect(isSpeechSupported({})).toBe(false);
    expect(isSpeechSupported({ webkitSpeechRecognition: FakeRec })).toBe(true);
  });
});
