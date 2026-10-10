'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createSpeechEngine, isSpeechSupported } from '@/lib/dictation/speech-engine';
import { DEFAULT_RULES, makeSpeechSegment, makeTypedSegment, validateTranscript, type Segment } from '@/lib/dictation/transcript';

const noop = () => () => {};

export function DictationStudio({ segments, onChange }: { segments: Segment[]; onChange: (s: Segment[]) => void }) {
  // null = server render / not yet known
  const supported = useSyncExternalStore(noop, () => isSpeechSupported(), () => null);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [pasteNotice, setPasteNotice] = useState(false);
  const segRef = useRef(segments);
  const onChangeRef = useRef(onChange);
  const engineRef = useRef<ReturnType<typeof createSpeechEngine> | null>(null);

  useEffect(() => {
    segRef.current = segments;
    onChangeRef.current = onChange;
  });

  useEffect(() => {
    if (!supported) return;
    const engine = createSpeechEngine({
      onEvent: (e) => {
        if (e.type === 'final') {
          const next = [...segRef.current, makeSpeechSegment(e.text, e.startedAt, e.endedAt)];
          segRef.current = next;
          setInterim('');
          onChangeRef.current(next);
        } else if (e.type === 'interim') setInterim(e.text);
        else if (e.type === 'state') {
          setListening(e.listening);
          if (!e.listening) setInterim('');
        } else setSpeechError(e.message);
      },
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [supported]);

  if (supported === null) return null;
  if (!supported) {
    return (
      <p data-testid="speech-unsupported" role="alert" className="rounded border border-amber-500 p-3 text-sm">
        The review canvas requires Chrome, Edge, or Safari for dictation.
      </p>
    );
  }

  const check = validateTranscript(segments);
  const { speechWords, typedWords, totalWords } = check.stats;
  const typedPct = totalWords > 0 ? Math.round((typedWords / totalWords) * 100) : 0;

  const blockPaste = (e: React.SyntheticEvent) => {
    e.preventDefault();
    setPasteNotice(true);
  };
  const update = (id: string, text: string) => {
    const next = segments.map((s) => (s.id === id ? { ...s, text } : s));
    segRef.current = next;
    onChange(next);
  };

  let speechN = 0;
  let typedN = 0;
  return (
    <section className="flex flex-col gap-3" aria-labelledby="dictation-h">
      <h2 id="dictation-h" className="text-lg font-semibold">Dictate your feedback</h2>
      <div className="flex flex-wrap items-center gap-3">
        {listening ? (
          <button type="button" onClick={() => engineRef.current?.stop()} className="rounded bg-red-600 px-3 py-1.5 text-white">
            Stop dictation
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setSpeechError(null);
              engineRef.current?.start();
            }}
            className="rounded bg-foreground px-3 py-1.5 text-background"
          >
            Start dictation
          </button>
        )}
        {listening && (
          <span data-testid="listening-indicator" className="flex items-center gap-1 text-sm">
            <span className="h-2 w-2 animate-pulse rounded-full bg-red-600" /> Listening…
          </span>
        )}
        <button
          type="button"
          onClick={() => {
            const next = [...segments, makeTypedSegment('', Date.now())];
            segRef.current = next;
            onChange(next);
          }}
          className="rounded border px-3 py-1.5"
        >
          Add typed note
        </button>
      </div>
      {speechError && (
        <p role="alert" className="text-sm text-red-600">
          {speechError}
        </p>
      )}
      {interim && (
        <p data-testid="interim-text" className="text-sm italic">
          {interim}
        </p>
      )}
      <div className="flex flex-col gap-2">
        {segments.map((s) => {
          const label = s.source === 'speech' ? `Segment ${++speechN}` : `Typed note ${++typedN}`;
          return (
            <textarea
              key={s.id}
              aria-label={label}
              className="rounded border p-2 text-sm"
              rows={2}
              maxLength={5000}
              value={s.text}
              onChange={(e) => update(s.id, e.target.value)}
              onPaste={blockPaste}
              onDrop={blockPaste}
            />
          );
        })}
      </div>
      {pasteNotice && (
        <p role="status" data-testid="paste-notice" className="text-sm text-amber-700">
          Pasting is disabled — dictate your feedback.
        </p>
      )}
      <p data-testid="transcript-stats" className="text-sm">
        Spoken words: {speechWords}/{DEFAULT_RULES.minSpeechWords} · Typed: {typedPct}% (max {Math.round(DEFAULT_RULES.maxTypedRatio * 100)}%)
      </p>
      {check.errors.length > 0 && (
        <ul data-testid="transcript-errors" className="list-disc pl-5 text-sm text-red-700">
          {check.errors.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}
      <p className="text-xs">
        Audio is handled by your browser&apos;s speech service. CampusCue never records or stores audio — only the text transcript.
      </p>
    </section>
  );
}
