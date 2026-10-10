import { describe, it, expect } from 'vitest';
import { analyzeTranscript, validateTranscript, finalText, makeSpeechSegment, makeTypedSegment } from '@/lib/dictation/transcript';
const words = (n: number, w = 'word') => Array.from({ length: n }, (_, i) => `${w}${i}`).join(' ');
const speech = (n: number, startMs: number, durMs: number) => makeSpeechSegment(words(n), startMs, startMs + durMs);

describe('transcript', () => {
  it('accepts 80 dictated words over 32s', () => {
    const segs = [speech(40, 0, 16000), speech(40, 16000, 16000)];
    const r = validateTranscript(segs);
    expect(r.ok).toBe(true);
    expect(r.stats).toMatchObject({ speechWords: 80, typedWords: 0, totalWords: 80, speechDurationMs: 32000, speechSpanMs: 32000 });
  });
  it('rejects too few speech words', () => {
    const r = validateTranscript([speech(50, 0, 25000)]);
    expect(r.ok).toBe(false); expect(r.errors.join()).toMatch(/at least 75 words/);
  });
  it('counts edits to speech as typed words, keeps unchanged words as speech', () => {
    const s = speech(80, 0, 40000);
    s.text = s.originalText.replace('word3', 'actually improved') ;
    const st = analyzeTranscript([s]);
    expect(st.speechWords).toBe(79); expect(st.typedWords).toBe(2);
  });
  it('caps typed text at 30%', () => {
    const r = validateTranscript([speech(80, 0, 40000), makeTypedSegment(words(40, 't'), 41000)]);
    expect(r.ok).toBe(false); expect(r.errors.join()).toMatch(/30%/);
    expect(validateTranscript([speech(80, 0, 40000), makeTypedSegment(words(30, 't'), 41000)]).ok).toBe(true);
  });
  it('rejects implausible pace (pasted-in speech) and short spans', () => {
    expect(validateTranscript([speech(100, 0, 2000)]).errors.join()).toMatch(/pace/);
    expect(validateTranscript([speech(76, 0, 19000)]).errors.join()).toMatch(/20 seconds/);
  });
  it('joins final text in order', () => {
    expect(finalText([makeSpeechSegment('hello there', 0, 1000), makeTypedSegment('typed bit', 2000)])).toBe('hello there typed bit');
  });
  it('handles empty input', () => {
    expect(validateTranscript([]).ok).toBe(false);
  });
});
