// Pure module shared by client (DictationStudio) and server (submitReview): no DOM / Node APIs.
export type Segment = { id: string; source: 'speech' | 'typed'; originalText: string; text: string; startedAt: number; endedAt: number };
export type TranscriptRules = { minSpeechWords: number; maxTypedRatio: number; maxWordsPerSecond: number; minSpeechSpanMs: number };
export const DEFAULT_RULES: TranscriptRules = { minSpeechWords: 75, maxTypedRatio: 0.3, maxWordsPerSecond: 4, minSpeechSpanMs: 20000 };
export type TranscriptStats = { speechWords: number; typedWords: number; totalWords: number; speechDurationMs: number; speechSpanMs: number };

export const MAX_SEGMENT_CHARS = 5000;
export const MAX_SEGMENTS = 200;
const LCS_CELL_LIMIT = 250_000;

export function wordList(s: string): string[] {
  return s
    .replace(/\u2019/g, "'")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}'-]+/gu, ' ')
    .split(/\s+/)
    .filter(t => /[\p{L}\p{N}]/u.test(t));
}

let counter = 0;
function nextId(prefix: string): string {
  counter += 1;
  return `${prefix}-${counter}`;
}

export function makeSpeechSegment(text: string, startedAt: number, endedAt: number, id?: string): Segment {
  return { id: id ?? nextId('s'), source: 'speech', originalText: text, text, startedAt, endedAt };
}

export function makeTypedSegment(text: string, at: number, id?: string): Segment {
  return { id: id ?? nextId('t'), source: 'typed', originalText: '', text, startedAt: at, endedAt: at };
}

function multisetOverlap(a: string[], b: string[]): number {
  const counts = new Map<string, number>();
  for (const w of a) counts.set(w, (counts.get(w) ?? 0) + 1);
  let n = 0;
  for (const w of b) {
    const c = counts.get(w) ?? 0;
    if (c > 0) { n++; counts.set(w, c - 1); }
  }
  return n;
}

function lcsLength(a: string[], b: string[]): number {
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length, endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) { endA--; endB--; }
  const common = start + (a.length - endA);
  const x = a.slice(start, endA), y = b.slice(start, endB);
  if (x.length === 0 || y.length === 0) return common;
  // Fallback for large inputs: O(n) multiset overlap (an upper bound on the LCS).
  if (x.length * y.length > LCS_CELL_LIMIT) return common + multisetOverlap(x, y);
  let prev = new Array<number>(y.length + 1).fill(0);
  let cur = new Array<number>(y.length + 1).fill(0);
  for (let i = 1; i <= x.length; i++) {
    cur[0] = 0;
    for (let j = 1; j <= y.length; j++) {
      cur[j] = x[i - 1] === y[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
    }
    [prev, cur] = [cur, prev];
  }
  return common + prev[y.length];
}

type Computed = { stats: TranscriptStats; originalSpeechWords: number; badTimestamps: boolean; fastSegment: boolean };

function compute(segments: Segment[], maxWps: number): Computed {
  let speechWords = 0, typedWords = 0, originalSpeechWords = 0, speechDurationMs = 0;
  let spanStart = Infinity, spanEnd = -Infinity;
  let badTimestamps = false, fastSegment = false;
  for (const seg of segments) {
    const current = wordList(seg.text);
    if (seg.source === 'speech') {
      const original = wordList(seg.originalText);
      const kept = seg.text === seg.originalText ? original.length : lcsLength(original, current);
      speechWords += kept;
      typedWords += current.length - kept;
      const validTs = Number.isFinite(seg.startedAt) && Number.isFinite(seg.endedAt) && seg.endedAt >= seg.startedAt;
      if (!validTs) badTimestamps = true;
      if (original.length > 0 && validTs) {
        const dur = seg.endedAt - seg.startedAt;
        originalSpeechWords += original.length;
        speechDurationMs += dur;
        spanStart = Math.min(spanStart, seg.startedAt);
        spanEnd = Math.max(spanEnd, seg.endedAt);
        if (dur <= 0 || original.length / (dur / 1000) > maxWps) fastSegment = true;
      }
    } else {
      typedWords += current.length;
    }
  }
  const speechSpanMs = spanEnd >= spanStart ? spanEnd - spanStart : 0;
  return { stats: { speechWords, typedWords, totalWords: speechWords + typedWords, speechDurationMs, speechSpanMs }, originalSpeechWords, badTimestamps, fastSegment };
}

const EMPTY_STATS: TranscriptStats = { speechWords: 0, typedWords: 0, totalWords: 0, speechDurationMs: 0, speechSpanMs: 0 };

function oversize(segments: Segment[]): boolean {
  return segments.length > MAX_SEGMENTS || segments.some(s => s.text.length > MAX_SEGMENT_CHARS || s.originalText.length > MAX_SEGMENT_CHARS);
}

export function analyzeTranscript(segments: Segment[]): TranscriptStats {
  if (oversize(segments)) return { ...EMPTY_STATS };
  return compute(segments, DEFAULT_RULES.maxWordsPerSecond).stats;
}

export function validateTranscript(segments: Segment[], rules: TranscriptRules = DEFAULT_RULES): { ok: boolean; stats: TranscriptStats; errors: string[] } {
  if (oversize(segments)) {
    return { ok: false, stats: { ...EMPTY_STATS }, errors: [`Transcript is too large (max ${MAX_SEGMENTS} segments of ${MAX_SEGMENT_CHARS} characters).`] };
  }
  const { stats, originalSpeechWords, badTimestamps, fastSegment } = compute(segments, rules.maxWordsPerSecond);
  const errors: string[] = [];
  if (badTimestamps) errors.push('Invalid dictation timestamps.');
  if (stats.speechWords < rules.minSpeechWords) {
    errors.push(`Dictate at least ${rules.minSpeechWords} words (you have ${stats.speechWords}).`);
  }
  if (stats.totalWords > 0 && stats.typedWords / stats.totalWords > rules.maxTypedRatio) {
    errors.push(`Typed text is limited to ${Math.round(rules.maxTypedRatio * 100)}% of the transcript.`);
  }
  if (originalSpeechWords > 0) {
    const aggregateBad = stats.speechDurationMs <= 0 || originalSpeechWords / (stats.speechDurationMs / 1000) > rules.maxWordsPerSecond;
    if (aggregateBad || fastSegment) errors.push('Dictation pace looks implausible — speak your feedback naturally.');
  }
  if (stats.speechSpanMs < rules.minSpeechSpanMs) {
    errors.push(`Dictation must span at least ${Math.round(rules.minSpeechSpanMs / 1000)} seconds.`);
  }
  return { ok: errors.length === 0, stats, errors };
}

export function finalText(segments: Segment[]): string {
  return segments.map(s => s.text.trim()).filter(Boolean).join(' ');
}
