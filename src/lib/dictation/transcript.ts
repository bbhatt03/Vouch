// Pure module shared by client (DictationStudio) and server (submitReview): no DOM / Node APIs.
export type Segment = { id: string; source: 'speech' | 'typed'; originalText: string; text: string; startedAt: number; endedAt: number };
export type TranscriptRules = { minSpeechWords: number; maxTypedRatio: number; maxWordsPerSecond: number; minSpeechSpanMs: number };
export const DEFAULT_RULES: TranscriptRules = { minSpeechWords: 75, maxTypedRatio: 0.3, maxWordsPerSecond: 4, minSpeechSpanMs: 20000 };
export type TranscriptStats = { speechWords: number; typedWords: number; totalWords: number; speechDurationMs: number; speechSpanMs: number };

export function wordList(s: string): string[] {
  return s.toLowerCase().replace(/[^\p{L}\p{N}'-]+/gu, ' ').split(/\s+/).filter(Boolean);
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

function lcsLength(a: string[], b: string[]): number {
  if (a.length === 0 || b.length === 0) return 0;
  let prev = new Array<number>(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    const cur = new Array<number>(b.length + 1).fill(0);
    for (let j = 1; j <= b.length; j++) {
      cur[j] = a[i - 1] === b[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
    }
    prev = cur;
  }
  return prev[b.length];
}

type Internal = TranscriptStats & { originalSpeechWords: number };

function compute(segments: Segment[]): Internal {
  let speechWords = 0, typedWords = 0, originalSpeechWords = 0, speechDurationMs = 0;
  let spanStart = Infinity, spanEnd = -Infinity;
  for (const seg of segments) {
    const current = wordList(seg.text);
    if (seg.source === 'speech') {
      const original = wordList(seg.originalText);
      const kept = lcsLength(original, current);
      speechWords += kept;
      typedWords += current.length - kept;
      if (seg.originalText.trim() !== '') {
        originalSpeechWords += original.length;
        speechDurationMs += Math.max(0, seg.endedAt - seg.startedAt);
        spanStart = Math.min(spanStart, seg.startedAt);
        spanEnd = Math.max(spanEnd, seg.endedAt);
      }
    } else {
      typedWords += current.length;
    }
  }
  const speechSpanMs = spanEnd >= spanStart ? spanEnd - spanStart : 0;
  return { speechWords, typedWords, totalWords: speechWords + typedWords, speechDurationMs, speechSpanMs, originalSpeechWords };
}

export function analyzeTranscript(segments: Segment[]): TranscriptStats {
  const { originalSpeechWords: _omit, ...stats } = compute(segments);
  void _omit;
  return stats;
}

export function validateTranscript(segments: Segment[], rules: TranscriptRules = DEFAULT_RULES): { ok: boolean; stats: TranscriptStats; errors: string[] } {
  const { originalSpeechWords, ...stats } = compute(segments);
  const errors: string[] = [];
  if (stats.speechWords < rules.minSpeechWords) {
    errors.push(`Dictate at least ${rules.minSpeechWords} words (you have ${stats.speechWords}).`);
  }
  if (stats.totalWords > 0 && stats.typedWords / stats.totalWords > rules.maxTypedRatio) {
    errors.push(`Typed text is limited to ${Math.round(rules.maxTypedRatio * 100)}% of the transcript.`);
  }
  if (originalSpeechWords > 0) {
    const implausible = stats.speechDurationMs <= 0
      ? true
      : originalSpeechWords / (stats.speechDurationMs / 1000) > rules.maxWordsPerSecond;
    if (implausible) errors.push('Dictation pace looks implausible — speak your feedback naturally.');
  }
  if (stats.speechSpanMs < rules.minSpeechSpanMs) {
    errors.push(`Dictation must span at least ${Math.round(rules.minSpeechSpanMs / 1000)} seconds.`);
  }
  return { ok: errors.length === 0, stats, errors };
}

export function finalText(segments: Segment[]): string {
  return segments.map(s => s.text.trim()).filter(Boolean).join(' ');
}
