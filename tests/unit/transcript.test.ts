import { describe, it, expect } from 'vitest';
import { MAX_SEGMENTS, MAX_SEGMENT_CHARS, wordList, analyzeTranscript, validateTranscript, finalText, makeSpeechSegment, makeTypedSegment } from '@/lib/dictation/transcript';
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
  it('bounds work: 200 max-size segments validate quickly', () => {
    const big = (k: number) => {
      const w = Array.from({ length: 800 }, (_, i) => `w${k}x${i}`).join(' ').slice(0, MAX_SEGMENT_CHARS);
      const sg = makeSpeechSegment(w, k * 10000, k * 10000 + 9000);
      sg.text = 'edited ' + w.slice(20);
      return sg;
    };
    const segs = Array.from({ length: MAX_SEGMENTS }, (_, k) => big(k));
    const t0 = performance.now();
    const r = validateTranscript(segs);
    expect(performance.now() - t0).toBeLessThan(500);
    expect(r.errors.join()).not.toMatch(/too large/);
  });
  it('rejects oversize transcripts', () => {
    const long = makeSpeechSegment('a '.repeat(MAX_SEGMENT_CHARS), 0, 30000);
    expect(validateTranscript([long]).errors.join()).toMatch(/too large/);
    const many = Array.from({ length: MAX_SEGMENTS + 1 }, () => makeTypedSegment('x', 0));
    expect(validateTranscript(many).ok).toBe(false);
  });
  it('rejects invalid timestamps', () => {
    for (const [a, b] of [[NaN, 1000], [0, Infinity], [5000, 1000]]) {
      const segs = [speech(80, 0, 30000), makeSpeechSegment(words(5, 'q'), a, b)];
      expect(validateTranscript(segs).errors.join()).toMatch(/Invalid dictation timestamps/);
    }
  });
  it('ignores token-less speech segments for span', () => {
    const r = validateTranscript([makeSpeechSegment('... --', 0, 100000), speech(76, 100000, 10000)]);
    expect(r.stats.speechSpanMs).toBe(10000);
    expect(r.errors.join()).toMatch(/20 seconds/);
  });
  it('checks pace per segment, not only in aggregate', () => {
    const fast = makeSpeechSegment(words(200), 0, 500);
    const slow = speech(80, 1000, 100000);
    const r = validateTranscript([fast, slow]);
    expect(r.ok).toBe(false); expect(r.errors.join()).toMatch(/pace/);
    expect(validateTranscript([makeSpeechSegment(words(5), 0, 0), slow]).errors.join()).toMatch(/pace/);
  });
  it('wordList normalizes tokens', () => {
    expect(wordList("it\u2019s - -- ' well-known café")).toEqual(["it's", 'well-known', 'café']);
    expect(wordList('cafe\u0301')).toEqual(['cafe\u0301']);
  });
});
